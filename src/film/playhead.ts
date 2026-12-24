// 放映机：掌握「演到第几拍第几秒」，以台词音频为主时钟。不含任何界面。
import { PICKED, allLines, buildPlan, isAsk, locate, type Plan } from './engine.ts'
import { ASK_SFX, ducked, talkOf, type Talk } from './mix.ts'
import { FilmSound, isWarm, warm } from './sound.ts'
import type { Ask, Film, Vars, VoiceManifest } from './types.ts'

export class Playhead {
  plan: Plan; index = 0; t = 0; picks: Vars = {}; live?: number | string; picked = -1
  playing = false; started = false; ended = false; rate = 1; readonly sound = new FilmSound()
  private voice: VoiceManifest = {}; private subs = new Set<() => void>(); private raf = 0; private last = 0; private stall = 0; private v = 0
  private talk: Talk = []; private waited = 0
  readonly film: Film; private onEnd?: () => void
  constructor(film: Film, onEnd?: () => void) { this.film = film; this.onEnd = onEnd; this.plan = buildPlan(film); this.talk = talkOf(this.plan) }

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  version = () => this.v
  private emit() { this.v++; this.subs.forEach(f => f()) }
  setVoice(v: VoiceManifest) { this.voice = v; this.replan(); this.warmAround() }
  private replan() { this.plan = buildPlan(this.film, this.picks, this.voice); this.talk = talkOf(this.plan); this.emit() }
  get beat() { return this.plan.beats[this.index] }
  get ask(): Ask | undefined { return isAsk(this.beat.beat) ? this.beat.beat : undefined }
  /** 停在互动点上，等人动手 */
  get waiting() { return !!this.ask && this.t >= this.beat.dur - .001 }
  get time() { return Math.min(this.beat.start + Math.min(this.t, this.beat.dur), this.plan.total) }

  play() {
    this.sound.unlock(this.film.music ?? 'yuan'); if (this.ended) { this.index = 0; this.t = 0; this.live = undefined; this.picked = -1 }
    this.started = this.playing = true; this.ended = false; this.last = performance.now(); this.stall = 0
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop); this.warmAround(); this.emit()
  }
  pause() { this.playing = false; cancelAnimationFrame(this.raf); this.syncSound(); this.sound.setBed(false, false); this.emit() }
  toggle() { if (this.playing) this.pause(); else this.play() }
  setRate(r: number) { this.rate = r; this.emit() }
  seek(T: number) {
    const p = locate(this.plan, T); if (p.index !== this.index) this.live = undefined
    this.index = p.index; this.t = p.t; this.picked = -1; this.ended = false; this.started = true; this.stall = 0; this.syncSound(); this.warmAround(); this.emit()
  }
  /** 跳到某一拍；用于从互动点标记跳回去重选 */
  goto(index: number) { this.seek(this.plan.beats[index].start + (isAsk(this.plan.beats[index].beat) ? this.plan.beats[index].dur - .002 : 0)) }
  setLive(v: number | string | undefined) { this.live = v; this.emit() }
  /** 定下来。画面给一下反馈，再接着演 */
  pick(v: number | string) {
    const a = this.ask; if (!a || this.picked >= 0) return
    this.picks = { ...this.picks, [a.id]: v }; this.live = v; this.picked = 0; this.replan(); this.sound.unlock(this.film.music ?? 'yuan'); this.sound.sfx('pluck', ASK_SFX.pick); this.warmAround(); if (!this.playing) this.play()
  }
  /** 互动点上画面该用的值：正在拨的 > 上次选的 > 起点（选择题还没选是空） */
  get shown(): number | string | undefined { const a = this.ask; return !a ? undefined : this.live ?? this.picks[a.id] ?? (a.kind === 'choose' ? '' : a.start) }

  private warmAround() {
    for (const i of [this.index, this.index + 1, this.index + 2]) { const b = this.film.beats[i]; if (b) for (const l of allLines({ ...this.film, beats: [...this.film.beats.filter(x => isAsk(x) && x !== b), b] })) if (l.beat === b) { const f = this.voice[l.key]?.file; if (f && !isWarm(f)) warm(f) } }
  }
  private syncSound(): number | undefined {
    const b = this.beat, l = b.lines.find(x => this.t >= x.at && this.t < x.at + x.dur - .02)
    const a = this.sound.sync(l?.file, l ? this.t - l.at : 0, this.rate, this.playing)
    return a === undefined || !l ? undefined : l.at + a
  }
  private loop = (now: number) => {
    if (!this.playing) return
    const dt = Math.min(.1, Math.max(0, (now - this.last) / 1000)); this.last = now
    const before = this.t, b = this.beat
    if (this.waiting) {
      if (this.t === before && this.picked < 0 && this.live === undefined && this.picks[this.ask!.id] === undefined && this.t < b.dur + .001) this.sound.sfx('drop', ASK_SFX.stop)
      this.t += dt; this.waited += dt; this.sound.setBed(true, this.waited < .3)
      if (this.picked >= 0 && (this.picked += dt) > PICKED) this.next()
    } else {
      this.waited = 0; const heard = this.syncSound(), l = b.lines.find(x => this.t >= x.at && this.t < x.at + x.dur - .02)
      if (heard !== undefined) { this.stall = 0; this.t = heard > this.t - .5 ? Math.max(this.t, heard) : this.t }
      else if (l?.file && this.t < l.at + l.dur - .12 && this.stall < 1.5) this.stall += dt // 声音还没到，等它一下，但不死等
      else this.t += dt * this.rate
      for (const c of b.cues) if (c.at >= before && c.at < this.t) this.sound.sfx(c.sfx, c.gain)
      this.sound.setBed(true, ducked(this.talk, b.start + this.t))
      if (this.t >= b.dur && !isAsk(b.beat)) this.next()
    }
    this.emit()
    if (this.playing) this.raf = requestAnimationFrame(this.loop)
  }
  private next() {
    const over = isAsk(this.beat.beat) ? 0 : this.t - this.beat.dur
    this.picked = -1; this.live = undefined; this.stall = 0
    if (this.index >= this.plan.beats.length - 1) { this.t = this.beat.dur - .001; this.ended = true; this.pause(); this.onEnd?.(); return }
    this.index++; this.t = Math.min(over, .05); this.warmAround()
  }
  destroy() { this.playing = false; cancelAnimationFrame(this.raf); this.subs.clear(); this.sound.destroy() }
}

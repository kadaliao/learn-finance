// 放映机：掌握「演到第几拍第几秒」，以台词音频为主时钟。不含任何界面。
import { PICKED, allLines, buildPlan, isAsk, locate, type Plan } from './engine.ts'
import { ASK_SFX, ducked, talkOf, type Talk } from './mix.ts'
import { Pics } from './pics.tsx'
import { FilmSound, isWarm, warm } from './sound.ts'
import type { Ask, Film, Vars, VoiceManifest } from './types.ts'

export class Playhead {
  plan: Plan; index = 0; t = 0; picks: Vars = {}; live?: number | string; picked = -1
  playing = false; started = false; ended = false; rate = 1; readonly sound = new FilmSound()
  private voice: VoiceManifest = {}; private subs = new Set<() => void>(); private raf = 0; private last = 0; private stall = 0; private v = 0
  private talk: Talk = []; private waited = 0; private held = 0; private tired = -1; private debt = 0; private cued = 0; private pics: Pics
  /** 这一拍要用的图到齐了没有。没到齐就停在上一帧等 */ pictured = false
  /** 封面用哪一拍 */ readonly cover: number
  readonly film: Film; private onEnd?: () => void
  constructor(film: Film, onEnd?: () => void) { this.film = film; this.onEnd = onEnd; this.plan = buildPlan(film); this.talk = talkOf(this.plan); this.cover = Math.max(0, film.poster ? film.beats.findIndex(b => b.id === film.poster!.beat) : 0)
    this.pics = new Pics(film, () => { if (this.pictured) return; this.look(); if (this.pictured) this.emit() }) }

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  version = () => this.v
  private emit() { this.v++; this.subs.forEach(f => f()) }
  setVoice(v: VoiceManifest) { this.voice = v; this.replan(); this.warmAround(); this.look(); this.emit() }
  /** 画好一帧、还没给人看之前问一声：图都在吗。不在就先停住，播放器把画面换回上一帧 */
  settled(stage: Element) { const i = this.started ? this.index : this.cover; if (!this.pictured || this.tired === i || this.pics.covers(stage, this.plan, i)) return true; this.pictured = false; this.emit(); return false }
  /** 看看图到齐没有。刚跳过来时转场里还露着上一拍，也要等它 */
  private look() { const i = this.started ? this.index : this.cover; this.pictured = this.pics.ready(this.plan, i) && (!i || this.t > 1.2 || !this.started || this.pics.ready(this.plan, i - 1)) }
  private replan() { this.plan = buildPlan(this.film, this.picks, this.voice); this.talk = talkOf(this.plan); this.emit() }
  get beat() { return this.plan.beats[this.index] }
  get ask(): Ask | undefined { return isAsk(this.beat.beat) ? this.beat.beat : undefined }
  /** 停在互动点上，等人动手 */
  get waiting() { return !!this.ask && this.t >= this.beat.dur - .001 }
  get time() { return Math.min(this.beat.start + Math.min(this.t, this.beat.dur), this.plan.total) }

  play() {
    this.sound.unlock(this.film.music ?? 'yuan'); if (this.ended) { this.index = 0; this.t = 0; this.live = undefined; this.picked = -1; this.cued = 0 }
    this.started = this.playing = true; this.ended = false; this.last = performance.now(); this.stall = this.held = 0; this.look()
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop); this.warmAround(); this.emit()
  }
  pause() { this.playing = false; cancelAnimationFrame(this.raf); this.syncSound(); this.sound.setBed(false, false); this.emit() }
  toggle() { if (this.playing) this.pause(); else this.play() }
  setRate(r: number) { this.rate = r; this.emit() }
  seek(T: number) {
    const p = locate(this.plan, T); if (p.index !== this.index) this.live = undefined
    this.index = p.index; this.t = p.t; this.picked = -1; this.ended = false; this.started = true; this.stall = this.held = this.debt = 0; this.cued = this.t; this.sound.cut(); this.look(); if (this.pictured) this.syncSound(); this.warmAround(); this.emit()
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
    this.pics.around(this.started ? this.index : 0, this.picks, this.voice)
    for (const i of [this.index, this.index + 1, this.index + 2]) { const b = this.film.beats[i]; if (b) for (const l of allLines({ ...this.film, beats: [...this.film.beats.filter(x => isAsk(x) && x !== b), b] })) if (l.beat === b) { const f = this.voice[l.key]?.file; if (f && !isWarm(f)) warm(f) } }
  }
  private syncSound(): number | undefined {
    const b = this.beat, l = b.lines.find(x => this.t >= x.at && this.t < x.at + x.dur - .02)
    const a = this.sound.sync(l?.file, l ? this.t - l.at : 0, this.rate, this.playing)
    return a === undefined || !l ? undefined : l.at + a
  }
  private loop = (now: number) => {
    if (!this.playing) return
    // 走多少看真实过了多久：掉帧只是少画几张，不拖慢。切到后台会先暂停，所以一帧超过一秒只会是卡死，按一秒算
    const dt = Math.min(1, Math.max(0, (now - this.last) / 1000)); this.last = now
    if (!this.pictured) { // 图还没到齐：时间停住，画面留在上一帧
      this.held += dt; this.look(); if (this.held > 30) { this.pictured = true; this.tired = this.index } // 三十秒还不来，不等了
      if (!this.pictured) { this.sound.sync(undefined, 0, this.rate, false); this.sound.setBed(true, false); if (this.held > .5) this.emit(); this.raf = requestAnimationFrame(this.loop); return }
      this.held = 0
    }
    const before = this.t, b = this.beat
    if (this.waiting) {
      if (this.t === before && this.picked < 0 && this.live === undefined && this.picks[this.ask!.id] === undefined && this.t < b.dur + .001) this.sound.sfx('drop', ASK_SFX.stop)
      this.t += dt; this.waited += dt; this.sound.setBed(true, this.waited < .3)
      if (this.picked >= 0 && (this.picked += dt) > PICKED) this.next()
    } else {
      this.waited = 0; const l = b.lines.find(x => this.t >= x.at && this.t < x.at + x.dur - .02)
      // 一句刚开口：掉帧会晚到一点，从头放，别吃掉第一个字；晚的这点在没人说话时赶回来
      if (l?.file && !this.sound.on(l.file) && this.t - l.at < 1 && l.at >= this.cued - 1e-6) { this.debt += this.t - l.at; this.t = l.at }
      const heard = this.syncSound()
      if (heard !== undefined) { this.stall = 0; this.t = heard > this.t - .5 ? Math.max(this.t, heard) : this.t }
      else if (l?.file && this.t < l.at + l.dur - .12 && this.stall < 1.5) { this.stall += dt; this.debt = Math.min(1.5, this.debt + dt) } // 声音还没到，等它一下，但不死等
      else { const pay = Math.min(this.debt, dt * .4); this.debt -= pay; this.t += dt * this.rate + pay }
      for (const c of b.cues) if (c.at >= this.cued && c.at < this.t) this.sound.sfx(c.sfx, c.gain)
      this.cued = Math.max(this.cued, this.t);
      // 预装下一句。刚跨进一句、它还没开始放时别装：备用的那个 <audio> 里正是这一句，装了就把它挤掉，这句会短念甚至没声
      const said = b.lines.find(x => this.t >= x.at && this.t < x.at + x.dur - .02), next = said?.file && !this.sound.on(said.file) ? said : b.lines.find(x => x.at > this.t) ?? this.plan.beats[this.index + 1]?.lines[0]
      if (next?.file) this.sound.prime(next.file)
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
    this.index++; this.cued = 0; this.look(); this.t = this.pictured ? Math.min(over, 1) : 0; this.warmAround()
  }
  destroy() { this.playing = false; cancelAnimationFrame(this.raf); this.subs.clear(); this.pics.destroy(); this.sound.destroy() }
}

// 预载图片。演到哪一拍，就把这一拍和后两拍要用的图先取回来、解好码；中间有互动点，每条分支都算上。
// 用哪些图不用谁来报：在台下把那一拍按时间走一遍，看它画了什么（kit 里 artUrl 会记账）。
import { createRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { bandOf, bandIds, buildPlan, ctxAt, isAsk, type Plan } from './engine.ts'
import { EnvCtx, artLog, artUrl } from './kit/stage.tsx'
import type { Ask, Film, Vars, VoiceManifest } from './types.ts'

interface Pic { done: boolean; img?: HTMLImageElement }
const pics = new Map<string, Pic>()
/** 取一张图。hot 是眼下这一拍等着用的，先取。失败隔 1.5 秒再试一次，还不行就报出来，不再为它停着 */
function fetchPic(key: string, hot: boolean, then: () => void, again = false) {
  const p = pics.get(key) ?? { done: false }; pics.set(key, p); const img = p.img = new Image(); img.fetchPriority = hot ? 'high' : 'low'; img.src = artUrl(key)
  img.decode().catch(() => { if (!img.naturalWidth) throw 0 }).then(() => { p.done = true; then() }, () => { if (!again) { setTimeout(() => fetchPic(key, hot, then, true), 1500); return } console.error('图片没有取到：' + img.src); p.done = true; then() })
}

type Shot = [t: number, live?: number | string, picked?: number]
interface Job { plan: Plan; index: number; keys: Set<string>; todo: Shot[] }
/** 互动点上要试的值：每个选项，或每一档一个，没分档就取几处 */
function tries(a: Ask): (number | string)[] {
  if (a.kind === 'choose') return a.options.map(o => o.id)
  const vs = [a.auto, a.start, ...a.kind === 'guess' ? [a.truth] : [], ...spread(a, 24)]; if (!bandIds(a).length) return [...new Set([a.auto, a.start, a.min, a.max])]
  const by = new Map<string, number>(); for (const v of vs) { const b = bandOf(a, v); if (!by.has(b)) by.set(b, v) } return [...by.values()]
}
const spread = (a: Exclude<Ask, { kind: 'choose' }>, n: number) => Array.from({ length: n + 1 }, (_, i) => +(a.min + Math.round((a.max - a.min) * i / n / a.step) * a.step).toFixed(6))
const idle = (f: (left: () => number) => void) => 'requestIdleCallback' in window ? requestIdleCallback(d => f(() => d.timeRemaining()), { timeout: 250 }) : setTimeout(() => { const t = performance.now(); f(() => 6 - (performance.now() - t)) }, 30)

export class Pics {
  private root?: Root; private jobs = new Map<string, Job>(); private queue: Job[] = []; private busy = false; private fine = new Set<string>(); private dead = false; private n = 0
  private film: Film; private changed: () => void
  constructor(film: Film, changed: () => void) { this.film = film; this.changed = changed }

  private job(plan: Plan, index: number): Job {
    const b = plan.beats[index], own = isAsk(b.beat) ? b.beat.id : '', vars = Object.entries(plan.vars).filter(([k]) => !own || k !== own && k !== own + '.band'), key = `${index}|${b.dur.toFixed(2)}|${JSON.stringify(vars)}`
    let j = this.jobs.get(key)
    if (!j) {
      const todo: Shot[] = [], a = isAsk(b.beat) ? b.beat : undefined, rest = a ? a.kind === 'choose' ? '' : a.start : undefined
      for (let t = 0; t < b.dur; t += .3) todo.push([t, rest]); for (const l of b.lines) todo.push([l.at + .02, rest]); todo.push([b.dur, rest])
      if (a) { todo.push([b.dur + 1]); for (const v of a.kind === 'choose' ? ['', ...a.options.map(o => o.id)] : [...new Set([a.start, a.auto, ...spread(a, 12)])]) todo.push([b.dur + .6, v], [b.dur + 1, v, 1]) }
      this.jobs.set(key, j = { plan, index, keys: new Set(), todo })
    }
    return j
  }
  /** 在台下画一帧，记下用到的图，马上去取 */
  private step(j: Job, hot = false) {
    const s = j.todo.shift(); if (!s || this.dead) return
    this.root ??= createRoot(document.createElement('div'), { onUncaughtError: () => {} }); const had = j.keys.size
    artLog.on = j.keys
    try { const scene = j.plan.beats[j.index].beat.scene(ctxAt(j.plan, j.index, s[0], s[1], s[2] ?? -1)); flushSync(() => this.root!.render(<EnvCtx key={this.n++} value={{ reduced: false, overlay: null, scale: 1 }}><svg>{scene}</svg></EnvCtx>)) } catch { /* 画错了台上自然会报 */ } finally { artLog.on = undefined }
    if (j.keys.size > had) for (const k of j.keys) if (!pics.has(k)) fetchPic(k, hot, () => this.dead || this.changed())
  }
  /** 这一拍的图都到了没有。不要在 React 渲染过程里调 */
  ready(plan: Plan, index: number): boolean { const j = this.job(plan, index); while (j.todo.length && !this.dead) this.step(j, true); return [...j.keys].every(k => pics.get(k)?.done) }
  /** 兜底：台下是隔一会儿看一眼，一晃而过的姿势会漏。画好的这一帧里要是还有没到的图，记到这一拍名下马上去取，返回 false */
  covers(stage: Element, plan: Plan, index: number): boolean {
    let ok = true; const j = this.job(plan, index)
    for (const e of stage.querySelectorAll('image')) { const u = e.getAttribute('href') ?? ''; if (this.fine.has(u)) continue
      const k = u.match(/art\/(.+)\.webp$/)?.[1]; if (!k || pics.get(k)?.done) { this.fine.add(u); continue }
      ok = false; j.keys.add(k); if (!pics.has(k)) fetchPic(k, true, () => this.dead || this.changed()) }
    return ok
  }
  /** 排队预载 index 和后两拍 */
  around(index: number, picks: Vars, voice: VoiceManifest) {
    const out: Job[] = []; let ways: Vars[] = [picks]
    for (let i = index; i <= index + 2 && i < this.film.beats.length; i++) {
      for (const w of ways) out.push(this.job(buildPlan(this.film, w, voice), i))
      const b = this.film.beats[i]; if (isAsk(b)) ways = [...new Map(ways.flatMap(w => [...picks[b.id] === undefined ? [] : [w], ...tries(b).map(v => ({ ...w, [b.id]: v }))]).map(w => [JSON.stringify(w), w])).values()].slice(0, 24)
    }
    this.queue = [...new Set(out)].filter(j => j.todo.length); this.run()
  }
  private run() {
    if (this.busy || this.dead || !this.queue.length) return; this.busy = true
    idle(left => { this.busy = false; do { const j = this.queue[0]; if (!j) return; this.step(j); if (!j.todo.length) this.queue.shift() } while (left() > 5); this.run() })
  }
  destroy() { this.dead = true; this.queue = []; const r = this.root; this.root = undefined; if (r) setTimeout(() => r.unmount()) }
}

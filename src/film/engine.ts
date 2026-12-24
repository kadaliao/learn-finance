// 时间轴：把一部片子、一组选择、一份配音清单摊成可以定位到任意一帧的计划。全是纯函数，浏览器和 node 脚本共用。
import { placeCue } from './mix.ts'
import type { Ask, Beat, Cue, Film, FrameCtx, Line, Sfx, VariantLines, Vars, VoiceManifest } from './types.ts'

export const GAP = .2, LEAD = .28, PAD = .45, ASK_TAIL = .25, ASK_HOLD = 3, PICKED = 1.1
export const ENTER_DUR = { cut: 0, fade: .45, scroll: 1.05, ink: 1.1, fan: 1 } as const

/** 没有配音时按字数估时长 */
export function guessDur(l: Line): number {
  const s = l.read ?? l.text, han = (s.match(/[\u4e00-\u9fff]/g) ?? []).length, num = (s.match(/\d/g) ?? []).length, latin = (s.match(/[A-Za-z]+/g) ?? []).length
  return Math.max(.7, han * .205 + num * .2 + latin * .35 + (s.match(/[，、：；]/g) ?? []).length * .18 + (s.match(/[。！？…]/g) ?? []).length * .3)
}
export const isAsk = (b: Beat): b is Ask => b.kind !== 'shot'
export const isVariant = (l: Line[] | VariantLines): l is VariantLines => !Array.isArray(l)

/** 一个值落在哪一档 */
export function bandOf(a: Ask, v: number | string): string {
  if (a.kind === 'choose') return String(v)
  const x = +v, bands = a.bands
  if (bands) return (bands.find(b => x <= b.max) ?? bands[bands.length - 1]).id
  return a.kind === 'guess' ? Math.abs(x / a.truth - 1) <= .15 ? 'near' : x < a.truth ? 'low' : 'high' : ''
}
export const bandIds = (a: Ask): string[] => a.kind === 'choose' ? a.options.map(o => o.id) : a.bands ? [...new Set(a.bands.map(b => b.id))] : a.kind === 'guess' ? ['low', 'near', 'high'] : []
export function withBand(a: Ask, v: number | string): Vars {
  return a.kind === 'choose' ? { [a.id]: v } : { [a.id]: v, [a.id + '.band']: bandOf(a, v) }
}
/** 全部互动点的默认值，再盖上已经做出的选择 */
export function fullVars(film: Film, picks: Vars = {}): Vars {
  const v: Vars = {}
  for (const b of film.beats) if (isAsk(b)) Object.assign(v, withBand(b, picks[b.id] ?? b.auto))
  return v
}
export function linesOf(b: Beat, vars: Vars): { lines: Line[]; prefix: string } {
  if (!isVariant(b.lines)) return { lines: b.lines, prefix: b.id }
  const k = String(vars[b.lines.by + '.band'] ?? vars[b.lines.by] ?? ''), c = b.lines.cases[k]
  return c ? { lines: c, prefix: `${b.id}.${k}` } : { lines: b.lines.fallback, prefix: `${b.id}.fallback` }
}
/** 一部片子里所有要配音的台词，含全部分支。走不到的 fallback 不配 */
export function allLines(film: Film): { key: string; line: Line; beat: Beat }[] {
  const out: { key: string; line: Line; beat: Beat }[] = []
  const add = (beat: Beat, prefix: string, ls: Line[]) => ls.forEach((line, i) => out.push({ key: `${prefix}#${i}`, line, beat }))
  for (const b of film.beats) {
    if (!isVariant(b.lines)) { add(b, b.id, b.lines); continue }
    const v = b.lines
    for (const [k, ls] of Object.entries(v.cases)) add(b, `${b.id}.${k}`, ls)
    const ask = film.beats.find(x => isAsk(x) && x.id === v.by) as Ask | undefined
    if (!ask || !bandIds(ask).length || bandIds(ask).some(k => !v.cases[k])) add(b, `${b.id}.fallback`, v.fallback)
  }
  return out
}

export interface LinePlan { line: Line; key: string; at: number; dur: number; file?: string; env?: string }
export interface BeatPlan { beat: Beat; index: number; start: number; dur: number; lines: LinePlan[]; cues: { at: number; sfx: Sfx; gain: number }[] }
export interface Plan { film: Film; vars: Vars; beats: BeatPlan[]; total: number }

export function buildPlan(film: Film, picks: Vars = {}, voice: VoiceManifest = {}): Plan {
  const vars = fullVars(film, picks); let T = 0
  const beats = film.beats.map((beat, index): BeatPlan => {
    const { lines, prefix } = linesOf(beat, vars)
    let t = beat.lead ?? (beat.enter && beat.enter !== 'cut' && beat.enter !== 'fade' ? .8 : LEAD)
    const lp = lines.map((line, i): LinePlan => {
      const key = `${prefix}#${i}`, m = voice[key], dur = m?.dur ?? guessDur(line), at = t
      t += dur + (i < lines.length - 1 ? GAP : 0) + Math.max(-.2, line.rest ?? 0)
      return { line, key, at, dur, file: m?.file, env: m?.env }
    })
    const dur = isAsk(beat) ? t + ASK_TAIL : Math.max(beat.min ?? 0, lines.length ? t + (beat.pad ?? PAD) : beat.min ?? 4)
    const raw: Cue[] = typeof beat.cues === 'function' ? beat.cues(vars) : beat.cues ?? []
    const cues = raw.map(c => ({ sfx: c.sfx, ...placeCue(typeof c.at === 'number' ? c.at : (lp[c.at.line]?.at ?? 0) + (lp[c.at.line]?.dur ?? 0) * (c.at.f ?? 0) + (c.at.dt ?? 0), c.gain ?? .6, lp) }))
    const out = { beat, index, start: T, dur, lines: lp, cues }
    T += dur; return out
  })
  return { film, vars, beats, total: T }
}

/** 第 index 拍第 t 秒的上下文。live 是互动点上正在拨动的值；picked 是按下之后的秒数 */
export function ctxAt(plan: Plan, index: number, t: number, live?: number | string, picked = -1): FrameCtx {
  const b = plan.beats[index], ls = b.lines, vars = live === undefined || !isAsk(b.beat) ? plan.vars : { ...plan.vars, ...withBand(b.beat, live) }
  const cur = ls.find(l => t >= l.at && t < l.at + l.dur)
  let loud = 0
  if (cur) {
    const x = (t - cur.at) * 12, i = Math.floor(x), at = (k: number) => cur.env ? +(cur.env[k] ?? 0) / 9 : .5 + .4 * Math.sin(k * 2.4) * Math.cos(k * .9)
    loud = Math.max(0, Math.min(1, at(i) + (at(i + 1) - at(i)) * (x - i)))
  }
  return {
    t, dur: b.dur, p: Math.max(0, Math.min(1, t / b.dur)), vars, picked,
    said: i => !!ls[i] && t >= ls[i].at, done: i => !!ls[i] && t >= ls[i].at + ls[i].dur, since: i => ls[i] ? t - ls[i].at : -1, at: (i, f = 0) => ls[i] ? ls[i].at + ls[i].dur * f : b.dur,
    who: cur?.line.who, loud,
  }
}

/** 一句台词切成几条字幕，按字数分时间。每条不超过 max 个字 */
export function captions(l: Line, dur: number, max = 24): { text: string; from: number; to: number }[] {
  const parts = l.text.match(/[^，。！？；：…—]+[，。！？；：…—”」]*|[，。！？；：…—”」]+/g) ?? [l.text], rows: string[] = []
  for (const p of parts) {
    const last = rows[rows.length - 1]
    if (last !== undefined && !/[。！？]”?$/.test(last) && last.length + p.length <= max || last !== undefined && last.length + p.length <= 13) rows[rows.length - 1] = last + p
    else rows.push(p)
  }
  const w = rows.map(r => r.length + 1), sum = w.reduce((a, x) => a + x, 0); let acc = 0
  return rows.map((r, i) => { const from = acc / sum * dur; acc += w[i]; return { text: r.replace(/[，。；：]$/, ''), from, to: acc / sum * dur } })
}
export function captionAt(b: BeatPlan, t: number): { who: Line['who']; text: string } | undefined {
  const l = b.lines.find((x, i) => t >= x.at - .05 && t < Math.min(x.at + x.dur + .5, b.lines[i + 1]?.at ?? Infinity))
  if (!l) return
  const c = captions(l.line, l.dur), k = c.find(x => t - l.at < x.to) ?? c[c.length - 1]
  return { who: l.line.who, text: k.text }
}
/** 全局秒数 ↔ 第几拍第几秒 */
export function locate(plan: Plan, T: number): { index: number; t: number } {
  const x = Math.max(0, Math.min(plan.total - .001, T)), i = Math.max(0, plan.beats.findLastIndex(b => b.start <= x))
  return { index: i, t: x - plan.beats[i].start }
}
export const showVal = (a: Ask, v: number | string) => a.kind === 'choose' ? a.options.find(o => o.id === v)?.text ?? '' : a.show.replace('{}', (+v).toLocaleString('en-US', { maximumFractionDigits: 4 }))

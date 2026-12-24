// 混音的规矩：垫乐什么时候压低、压多少、音效多响。网页播放和 mp4 导出都用这一份，所以两边听起来一样。
import { ASK_HOLD, PICKED, isAsk, type Plan } from './engine.ts'

/** 垫乐文件都归一到 −23 LUFS，台词 −17 LUFS。open 是没人说话时的倍数，duck 是说话时的 */
export const BED = { open: .4, duck: .15 }
/** 垫乐升降的快慢（秒，指数趋近的时间常数）：开口前就压下去，说完慢慢抬回来 */
export const TAU = { down: .1, up: .9, stop: .25 }
const BEFORE = .32, AFTER = .3, BRIDGE = 1.3
/** 台词的起止，已按先后排好 */
export type Talk = readonly (readonly [number, number])[]
/** 这一刻垫乐要不要压着。两句之间空得不久就一直压着，免得忽大忽小 */
export function ducked(talk: Talk, t: number): boolean {
  for (let i = 0; i < talk.length; i++) { const [a, b] = talk[i]; if (t < a - BEFORE) return false; if (t < b + AFTER) return true; const n = talk[i + 1]; if (n && n[0] - b < BRIDGE && t < n[0]) return true }
  return false
}
export const talkOf = (plan: Plan): Talk => plan.beats.flatMap(b => b.lines.map(l => [b.start + l.at, b.start + l.at + l.dur] as const))

export interface Track { total: number; starts: number[]; durs: number[]; audio: { file?: string; key: string; at: number; dur: number }[]; cues: { sfx: string; gain: number; at: number }[] }
/** 成片的时间轴：互动点后面多出「停下来等」和「选完」的时间 */
export function trackOf(plan: Plan, hold = ASK_HOLD): Track {
  const durs = plan.beats.map(b => b.dur + (isAsk(b.beat) ? hold + PICKED : 0)), starts: number[] = []; let T = 0; for (const d of durs) { starts.push(T); T += d }
  return { total: T, starts, durs, audio: plan.beats.flatMap((b, i) => b.lines.map(l => ({ file: l.file, key: l.key, at: starts[i] + l.at, dur: l.dur }))),
    cues: plan.beats.flatMap((b, i) => [...b.cues.map(c => ({ ...c, at: starts[i] + c.at })), ...(isAsk(b.beat) ? [{ sfx: 'drop', gain: ASK_SFX.stop, at: starts[i] + b.dur }, { sfx: 'pluck', gain: ASK_SFX.pick, at: starts[i] + b.dur + hold }] : [])]) }
}
export const ASK_SFX = { stop: .4, pick: .4 }
/** 音效躲开句首句尾：正好撞上就挪开一点点，压在话里的再轻一些 */
export function placeCue(at: number, gain: number, lines: readonly { at: number; dur: number }[]): { at: number; gain: number } {
  let t = at
  lines.forEach((l, i) => {
    const before = i ? lines[i - 1].at + lines[i - 1].dur : 0, after = lines[i + 1]?.at ?? Infinity
    if (Math.abs(at - l.at) < .14) t = Math.max(0, l.at - .16, (before + l.at) / 2); else if (Math.abs(at - l.at - l.dur) < .14) t = Math.min(l.at + l.dur + .14, (l.at + l.dur + after) / 2)
  })
  return { at: t, gain: lines.some(l => t > l.at - .1 && t < l.at + l.dur) ? gain * .6 : gain }
}

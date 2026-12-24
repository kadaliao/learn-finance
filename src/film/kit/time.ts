// 时间与数值：全是纯函数
export type Ease = (x: number) => number
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p
export const E = {
  lin: (x => x) as Ease,
  in: (x => x * x * x) as Ease,
  out: (x => 1 - (1 - x) ** 3) as Ease,
  io: (x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2) as Ease,
  /** 冲过头再回来一点 */ back: (x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2) as Ease,
  /** 落地弹两下 */ drop: (x => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375 }) as Ease,
}
/** t 从 a 走到 b 时，返回 0→1。之前是 0，之后是 1 */
export const ramp = (t: number, a: number, b: number, e: Ease = E.io) => b <= a ? +(t >= a) : e(clamp((t - a) / (b - a)))
export type Key = [t: number, v: number, ease?: Ease]
/** 关键帧：track(t, [[0, 100], [2, 400], [3, 380, E.out]])。第三项是走到这一帧用的缓动 */
export function track(t: number, keys: readonly Key[], ease: Ease = E.io): number {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, u] = keys[i - 1], [b, v, e] = keys[i]; return lerp(u, v, (e ?? ease)(clamp((t - a) / (b - a)))) }
  return keys[keys.length - 1][1]
}
export type Num = number | readonly Key[]
export const at = (t: number, v: Num, ease?: Ease) => typeof v === 'number' ? v : track(t, v, ease)
/** 阶梯：到点就换成下一个值，用于姿势、文字、表情 */
export function step<T>(t: number, keys: readonly (readonly [number, T])[]): T { let v = keys[0][1]; for (const k of keys) if (t >= k[0]) v = k[1]; return v }
/** 在 at 时刻鼓一下：0→1→0 */
export const pulse = (t: number, at: number, d = .5) => { const x = (t - at) / d; return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) }
/** 慢慢晃。seed 错开相位 */
export const sway = (t: number, amp = 1, period = 4, seed = 0) => amp * Math.sin((t / period + seed * .37) * Math.PI * 2)
/** 稳定的伪随机 0..1：hash(3, 7) 永远是同一个数 */
export function hash(a: number, b = 0): number { let h = Math.imul(a * 374761393 + b * 668265263 | 0, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296 }

export const C = {
  touqing: '#0f3350', shiqing: '#1d5c87', shilv: '#3f8f7a', silv: '#a9cdb8', zheshi: '#a0653a', nijin: '#d8ae56', zhusha: '#bd3a2a',
  juan: '#bfa677', juanLight: '#d9c69c', paper: '#ecd9ae', yuebai: '#e2ebe9', mo: '#14262e', mo2: '#43585f', zhe: '#5a3318',
} as const

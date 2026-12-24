export interface Rng {
  /** [0,1) */
  next(): number
  /** 含两端的整数，可指定步长：int(5, 30, 5) → 5,10,…,30 */
  int(min: number, max: number, step?: number): number
  pick<T>(xs: readonly T[]): T
  shuffle<T>(xs: readonly T[]): T[]
  /** 标准正态 */
  normal(): number
}
export function rng(seed: number): Rng {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min, max, step = 1) => min + step * Math.floor(next() * (Math.floor((max - min) / step) + 1)),
    pick: xs => xs[Math.floor(next() * xs.length)],
    shuffle: xs => { const o = [...xs]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o },
    normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
  }
}

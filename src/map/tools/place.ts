// 第一步：给 72 眼泉找位置。模拟退火：少交叉、短河道、八条水系各占一片。
// 固定随机种子，同样的图谱永远得到同样的地图。由 bake.ts 调用。
import { NODES, EDGES, RIVERS, depth, type RiverId } from '../../content/graph.ts'
import { mulberry } from '../math.ts'

export interface Placed { id: string; x: number; z: number }
export const Z0 = 9, DZ = 10.4, HALF = 104
export const zOf = (d: number) => Z0 + d * DZ
/** 海湾：中央从南岸探进来的一道海口，势海的泉沿着它两岸 */
export const SHORE = 131
export function inletHalf(z: number) { return z < 101 ? 0 : 3 + (z - 101) * 0.95 + Math.max(0, z - 116) * 0.8 }

const idx = Object.fromEntries(NODES.map((n, i) => [n.id, i]))
const riverIdx = Object.fromEntries(RIVERS.map((r, i) => [r.id, i])) as Record<RiverId, number>

function solve(seed: number, iters: number) {
  const R = mulberry(seed), N = NODES.length
  const riv = NODES.map(n => riverIdx[n.river]), dep = NODES.map(n => depth(n.id))
  const E = EDGES.map(e => [idx[e.from], idx[e.to]])
  const inc: number[][] = NODES.map((_, i) => E.flatMap((e, k) => e[0] === i || e[1] === i ? [k] : []))
  // 起点：随机排列的水系条带（时泉、势海居中）
  const sides = ['zhang', 'heng', 'zhai', 'gu', 'si', 'yan'].map(id => riverIdx[id as RiverId])
  for (let i = sides.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[sides[i], sides[j]] = [sides[j], sides[i]] }
  const slot: number[] = []; const xs = [-86, -56, -28, 28, 56, 86]; sides.forEach((r, i) => slot[r] = xs[i])
  slot[riverIdx.shi] = 0; slot[riverIdx.hai] = 0
  const X = NODES.map((_, i) => slot[riv[i]] + (R() - .5) * 26), Z = NODES.map((_, i) => zOf(dep[i]) + (R() - .5) * 5)
  const cx = new Float64Array(8), cz = new Float64Array(8), cn = new Float64Array(8)
  const cent = () => { cx.fill(0); cz.fill(0); cn.fill(0); for (let i = 0; i < N; i++) { const r = riv[i]; cx[r] += X[i]; cz[r] += Z[i]; cn[r]++ } for (let r = 0; r < 8; r++) { cx[r] /= cn[r]; cz[r] /= cn[r] } }
  const cross = (a: number, b: number, c: number, d: number) => {
    if (a === c || a === d || b === c || b === d) return false
    const o = (p: number, q: number, r: number) => (X[q] - X[p]) * (Z[r] - Z[p]) - (Z[q] - Z[p]) * (X[r] - X[p])
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
  }
  const segD = (p: number, a: number, b: number) => {
    const dx = X[b] - X[a], dz = Z[b] - Z[a]; let t = ((X[p] - X[a]) * dx + (Z[p] - Z[a]) * dz) / (dx * dx + dz * dz); t = Math.max(0, Math.min(1, t))
    return Math.hypot(X[p] - X[a] - t * dx, Z[p] - Z[a] - t * dz)
  }
  const cost = (i: number) => {
    let c = 0
    const dz = Z[i] - zOf(dep[i]); c += Math.max(0, Math.abs(dz) - 4.4) ** 2 * 4
    c += Math.max(0, Math.abs(X[i]) - HALF) ** 2 * 6
    const ih = inletHalf(Z[i]); if (ih) c += Math.max(0, ih + 7 - Math.abs(X[i])) ** 2 * 3
    if (riv[i] === riverIdx.hai) c += Math.max(0, Math.abs(X[i]) - (ih + 14)) * 1.2
    // 间距：竖题签高，横向更要拉开
    for (let j = 0; j < N; j++) if (j !== i) { const d = Math.hypot((X[i] - X[j]), (Z[i] - Z[j]) * 1.15); if (d < 14.5) c += (14.5 - d) ** 2 * 1.6 }
    // 水系领地
    const own = Math.hypot(X[i] - cx[riv[i]], (Z[i] - cz[riv[i]]) * .5)
    for (let r = 0; r < 8; r++) if (r !== riv[i]) { const d = Math.hypot(X[i] - cx[r], (Z[i] - cz[r]) * .5); if (d < own + 3) c += (own + 3 - d) * 5 }
    c += own * .35
    for (const k of inc[i]) {
      const [a, b] = E[k]; const dx = X[b] - X[a], L = Math.hypot(dx, Z[b] - Z[a]); c += L * .4 + dx * dx * .006
      for (let m = 0; m < E.length; m++) if (m !== k && cross(a, b, E[m][0], E[m][1])) c += 85
      for (let p = 0; p < N; p++) if (p !== a && p !== b) { const d = segD(p, a, b); if (d < 5) c += (5 - d) * 4 }
    }
    for (let m = 0; m < E.length; m++) if (E[m][0] !== i && E[m][1] !== i) { const d = segD(i, E[m][0], E[m][1]); if (d < 5) c += (5 - d) * 4 }
    return c
  }
  cent()
  for (let t = 0; t < iters; t++) {
    const T = 110 * (1 - t / iters) ** 2 + .15, i = Math.floor(R() * N), s = 34 * (1 - t / iters) + 1.2
    const ox = X[i], oz = Z[i], c0 = cost(i)
    if (R() < .12) { // 同水系整体平移，好让水系互相换位
      const r = riv[i], dx = (R() - .5) * s * 2; const ids = riv.flatMap((q, k) => q === r ? [k] : [])
      let a = 0, b = 0; for (const k of ids) a += cost(k); for (const k of ids) X[k] += dx; cent(); for (const k of ids) b += cost(k)
      if (b > a && R() > Math.exp((a - b) / (T * 3))) { for (const k of ids) X[k] -= dx; cent() }
      continue
    }
    X[i] += (R() - .5) * s; Z[i] += (R() - .5) * Math.min(s, 5); const c1 = cost(i)
    if (c1 > c0 && R() > Math.exp((c0 - c1) / T)) { X[i] = ox; Z[i] = oz } else if (t % 40 === 0) cent()
  }
  let nc = 0; for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) if (cross(E[a][0], E[a][1], E[b][0], E[b][1])) nc++
  let tot = 0; for (let i = 0; i < N; i++) tot += cost(i)
  return { tot, nc, pts: NODES.map((n, i) => ({ id: n.id, x: +X[i].toFixed(2), z: +Z[i].toFixed(2) })) }
}
/** offset 换一批种子；返回值里 nc 是直线意义下的交叉数 */
export function place(tries = 64, offset = 0) {
  // 先粗排很多种水系次序，再把最好的几种细磨
  const rough = Array.from({ length: tries }, (_, s) => ({ s: (s + 1 + offset) * 7919, ...solve((s + 1 + offset) * 7919, 30000) })).sort((a, b) => a.tot - b.tot)
  console.log('粗排', rough.slice(0, 6).map(r => `${r.s}:${r.tot.toFixed(0)}/${r.nc}`).join(' '))
  const fine = rough.slice(0, 4).map(r => solve(r.s, 450000)).sort((a, b) => a.tot - b.tot)
  console.log('细磨', fine.map(r => `${r.tot.toFixed(0)}/${r.nc}`).join(' '))
  return fine[0]
}

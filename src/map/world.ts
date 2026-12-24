import { NODES, EDGES, depth } from '../content/graph.ts'
import { GRID, SPRINGS, SEA_LINKS, CHAINS, ROUTES, CROSSINGS, HEIGHT_B64, DIST_B64 } from './layout.gen.ts'
import { ATLAS_W, ATLAS_H, CELLS, PROFILE } from './atlas.gen.ts'
import { mulberry, noise, fbm, clamp, lerp, smooth } from './math.ts'

export { GRID, ATLAS_W, ATLAS_H, CROSSINGS }
const bytes = (b: string) => Uint8Array.from(atob(b), c => c.charCodeAt(0))
export const N = NODES.length
export const INDEX: Record<string, number> = Object.fromEntries(NODES.map((n, i) => [n.id, i]))
export const springs = SPRINGS.map(([x, z, y]) => ({ x, z, y }))
/** 所有河：先是图谱里的边，再是末梢入海的细流 */
export const links = [...EDGES.map(e => ({ from: INDEX[e.from], to: INDEX[e.to] })), ...SEA_LINKS.map(s => ({ from: INDEX[s], to: -1 }))]
export const linkOf = new Map(links.map((l, i) => [l.from + '>' + l.to, i]))
export { ROUTES as routes }

/** 图谱所在的半宽，和续画出去以后的半宽 */
export const INNER = 126, WIDE = 252
export interface World {
  height(x: number, z: number): number      // 细：地面
  broad(x: number, z: number): number       // 粗：给镜头用，不随小丘颠簸
  dist(x: number, z: number): number        // 离最近的河道
  raw: Float32Array
}
export function buildWorld(): World {
  const q = new Uint16Array(bytes(HEIGHT_B64).buffer), d = bytes(DIST_B64), { w: W, h: H, x0, z0, hmin, hmax } = GRID
  const raw = Float32Array.from(q, v => hmin + v / 65535 * (hmax - hmin))
  // 盒式模糊三遍，得到缓慢起伏的底
  let a = Float32Array.from(raw, v => Math.max(0, v)), b = new Float32Array(W * H); const R = 9
  for (let p = 0; p < 2; p++) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -R; k <= R; k++) s += a[j * W + clamp(i + k, 0, W - 1)]; b[j * W + i] = s / (2 * R + 1) }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -R; k <= R; k++) s += b[clamp(j + k, 0, H - 1) * W + i]; a[j * W + i] = s / (2 * R + 1) }
  }
  const lin = (g: ArrayLike<number>, x: number, z: number) => {
    const u = clamp(x - x0, 0, W - 1.001), v = clamp(z - z0, 0, H - 1.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * W + i
    return lerp(lerp(g[k], g[k + 1], fu), lerp(g[k + W], g[k + W + 1], fu), fv)
  }
  // Catmull-Rom 双三次，山坡才圆润
  const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
  const cub = (x: number, z: number) => {
    const u = clamp(x - x0, 1, W - 2.001), v = clamp(z - z0, 1, H - 2.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j
    const row = (n: number) => { const k = (j + n) * W + i; return cr(raw[k - 1], raw[k], raw[k + 1], raw[k + 2], fu) }
    return cr(row(-1), row(0), row(1), row(2), fv)
  }
  const ground = (x: number, z: number) => cub(x, z) - smooth(1.5, .1, lin(d, x, z) / 10) * .3 * smooth(-.2, .8, cub(x, z))
  // 图谱只占中间一段。两翼照着边上的岸线和坡势续画出去，镜头跟到最靠边的泉时画面外也还有山有海
  const wing = (x: number) => smooth(0, 26, Math.abs(x) - INNER)
  const dist = (x: number, z: number) => lerp(lin(d, x, z) / 10, 9, wing(x))
  const height = (x: number, z: number) => {
    const t = wing(x); if (!t) return ground(x, z)
    const b = ground(Math.sign(x) * Math.min(Math.abs(x), INNER + 4), z + (fbm(x * .03 + 5, z * .03, 3) - .5) * 30 * t)
    return b + t * (fbm(x * .045, z * .045 + 9, 3) - .42) * 12 * smooth(.2, 4, b)
  }
  return { raw, dist, broad: (x, z) => lin(a, x, z), height }
}

// ---------- 河段几何 ----------
export interface ChainGeo { pts: Float32Array; tan: Float32Array; s: Float32Array; len: number; edges: number[]; sea: boolean; half: number; slope: number }
export function buildChains(w: World): ChainGeo[] {
  const P = CHAINS.map(c => { const a: [number, number][] = []; for (let i = 0; i < c.pts.length; i += 3) a.push([c.pts[i], c.pts[i + 1]]); return a })
  // 接头处的切线：顺着流经它的河取平均，汇流和分流都顺滑
  const ends = CHAINS.map(() => ({ a: [0, 0], b: [0, 0] }))
  ROUTES.forEach(r => r.forEach((c, k) => {
    const p = P[c], n = p.length, prev = k ? P[r[k - 1]] : undefined, next = k < r.length - 1 ? P[r[k + 1]] : undefined
    const q0 = prev ? prev[prev.length - 2] : p[0], q1 = next ? next[1] : p[n - 1]
    ends[c].a[0] += p[1][0] - q0[0]; ends[c].a[1] += p[1][1] - q0[1]; ends[c].b[0] += q1[0] - p[n - 2][0]; ends[c].b[1] += q1[1] - p[n - 2][1]
  }))
  return CHAINS.map((c, ci) => {
    const p = P[ci], n = p.length, sea = c.edges.every(e => e >= EDGES.length), mouth = sea && ROUTES.some(r => r[r.length - 1] === ci && c.edges.includes(ROUTES.indexOf(r)))
    const T = p.map((_, i) => { let x: number, z: number; if (i === 0) [x, z] = ends[ci].a; else if (i === n - 1) [x, z] = ends[ci].b; else { x = p[i + 1][0] - p[i - 1][0]; z = p[i + 1][1] - p[i - 1][1] } const l = Math.hypot(x, z) || 1; return [x / l, z / l] })
    const X: number[] = [], Z: number[] = []
    for (let i = 0; i < n - 1; i++) { // Hermite，每格三段
      const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), K = 3
      for (let k = 0; k < K; k++) { const t = k / K, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2; X.push(h0 * p[i][0] + h1 * L * T[i][0] + h2 * p[i + 1][0] + h3 * L * T[i + 1][0]); Z.push(h0 * p[i][1] + h1 * L * T[i][1] + h2 * p[i + 1][1] + h3 * L * T[i + 1][1]) }
    }
    X.push(p[n - 1][0]); Z.push(p[n - 1][1])
    if (mouth) { const [tx, tz] = T[n - 1]; let dx = tx, dz = tz; for (let k = 1; k <= 7; k++) { dz = lerp(dz, 1, .1); X.push(X[X.length - 1] + dx * .8); Z.push(Z[Z.length - 1] + dz * .8) } }
    const m = X.length, pts = new Float32Array(m * 3), tan = new Float32Array(m * 2), s = new Float32Array(m); let len = 0
    for (let i = 0; i < m; i++) {
      if (i) len += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); s[i] = len
      const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); let tx = X[b] - X[a], tz = Z[b] - Z[a]; if (i === 0) [tx, tz] = T[0]; else if (i === m - 1 && !mouth) [tx, tz] = T[n - 1]
      const l = Math.hypot(tx, tz) || 1; tan[i * 2] = tx / l; tan[i * 2 + 1] = tz / l; pts[i * 3] = X[i]; pts[i * 3 + 1] = Math.max(.05, w.height(X[i], Z[i]) + .1); pts[i * 3 + 2] = Z[i]
    }
    return { pts, tan, s, len, edges: c.edges, sea, half: sea ? .2 : .3 + .07 * Math.min(5, c.edges.length), slope: (CHAINS[ci].pts[2] - CHAINS[ci].pts[CHAINS[ci].pts.length - 1]) / Math.max(1, len) }
  })
}

// ---------- 摆山 ----------
/** x y z 宽(负为镜像) | u v w h | 种类 渐隐 色相 远淡或雾高 */
export const STRIDE = 12
export interface Card { x: number; y: number; z: number; w: number; cell: string; kind: number; a: number; tint: number; k: number; h: number }
const TAN = .42 // 镜头最低时视线的坡度，按它判断谁挡住谁
export function plantCards(w: World, quality: number): Card[] {
  const R = mulberry(20241), out: Card[] = [], big: Card[] = []
  const asp = (c: string) => CELLS[c][3] / CELLS[c][2]
  const chainPts: [number, number, number][] = []; CHAINS.forEach(c => { if (c.edges.every(e => e >= EDGES.length)) return; for (let i = 0; i < c.pts.length; i += 6) chainPts.push([c.pts[i], c.pts[i + 1], w.height(c.pts[i], c.pts[i + 1])]) })
  /** 立在 (x,z) 的山会挡住多少：泉一眼都不能挡，河可以挡一小截 */
  const hides = (cell: string, x: number, z: number, y: number, W: number, flip: boolean, rivers: number) => {
    const pr = PROFILE[cell], H = W * asp(cell)
    const top = (dx: number) => { const u = (flip ? -dx : dx) / W + .5; return u < 0 || u >= 1 ? 0 : pr[Math.min(23, u * 24 | 0)] * H }
    for (const s of springs) {
      const dx = s.x - x, dz = z - s.z; if (Math.abs(dx) > W / 2 + 2) continue
      if (dz > -2.2 && dz < 2.4 && Math.abs(dx) < W * .5 + 1) return true
      if (dz > 0 && dz < H / .3) { const hh = Math.max(top(dx - 1.6), top(dx), top(dx + 1.6)); if (hh > .1 && s.y - .4 < y + hh - dz * .34) return true }
    }
    let n = 0; for (const p of chainPts) { const dx = p[0] - x, dz = z - p[1]; if (Math.abs(dx) < W / 2 && dz > -.5 && dz < H / TAN && p[2] < y + top(dx) - dz * TAN && ++n > rivers) return true }
    return false
  }
  const base = (x: number, z: number, W: number) => { let lo = 1e9; for (let k = -4; k <= 4; k++) lo = Math.min(lo, w.height(x + k / 4 * W * .4, z)); return lo }
  const put = (cell: string, x: number, y: number, z: number, W: number, kind: number, a = 1, k = 0, tint = (R() - .5) * 1.2) => { const c = { x, y, z, w: W, cell, kind, a, tint, k, h: Math.abs(W) * asp(cell) }; out.push(c); return c }

  // 1. 远山：源头背后一层层淡进绢里
  for (let row = 0; row < 5; row++) for (let i = -6; i <= 6; i++) {
    const z = -6 - row * 9, x = i * (34 + row * 5) + (R() - .5) * 16 + (row % 2) * 15, cell = ['m3', 'm2', 'm7', 'm3', 'm1', 'm6'][Math.floor(R() * 6)]
    const W = (cell === 'm3' ? 62 : cell === 'm1' ? 34 : 46) * (.85 + R() * .4) * (1 + row * .06); if (hides(cell, x, z, w.broad(x, z) - 1, W, false, 0)) continue
    put(cell, x, w.broad(x, Math.max(z, -30)) - 2.5 + row * 1.6, z, W * (R() < .5 ? -1 : 1), 0, 1, .1 + row * .16)
  }
  // 2. 群山：先大后小，能放多大放多大
  const cand: [number, number, number][] = []
  for (let z = 0; z < 158; z += 2.6) for (let x = -122; x <= 122; x += 3.4) { const X = x + (R() - .5) * 3, Z = z + (R() - .5) * 2.4; if (w.height(X, Z) > .35) cand.push([X, Z, R()]) }
  for (let z = -4; z < 150; z += 4.4) for (let x = 126; x < 244; x += 6) for (const sg of [-1, 1]) { const X = sg * (x + (R() - .5) * 5), Z = z + (R() - .5) * 4; if (w.height(X, Z) > .35) cand.push([X, Z, R()]) }
  cand.sort((a, b) => a[2] - b[2])
  const SETS: [string[], number, number, number][] = [ // 图样、宽、允许挡河的点数、同层间距
    [['m1', 'm2', 'm7', 'm5', 'm2'], 42, 9, .56], [['m1', 'm6', 'm2', 'm4', 'm5'], 32, 6, .58], [['m4', 'm1', 'm6', 'm2', 'm7'], 24, 5, .55], [['m4', 'm6', 'm1', 'm2'], 18, 3, .52],
    [['m4', 'm8', 'm6', 'm1'], 13.5, 2, .5], [['m8', 'm4', 'm8', 'm3'], 10, 0, .6]]
  for (const [x, z, W, c] of [[62, 117, 40, 'm6'], [80, 125, 30, 'm4'], [-92, 118, 34, 'm1'], [40, 121, 22, 'm4']] as [number, number, number, string][]) big.push(put(c, x, base(x, z, W) - 1, z, W, 0))
  for (const [cells, W0, riv, gap] of SETS) for (const [x, z, r] of cand) {
    const cell = cells[Math.floor(noise(x * .4 + W0, z * .4) * 1.4 * cells.length) % cells.length], W = W0 * (.82 + r * .36) * (cell === 'm5' ? .5 : cell === 'm8' || cell === 'm3' ? 1.15 : 1)
    let ok = true; for (const o of big) { const ww = (W + Math.abs(o.w)) / 2; if (Math.abs(o.x - x) < ww * gap && Math.abs(o.z - z) < 1.6 + Math.min(W, Math.abs(o.w)) * .16) { ok = false; break } } if (!ok) continue
    let same = false; for (const o of big) if (o.cell === cell && Math.hypot(o.x - x, (o.z - z) * 1.4) < (cell === 'm5' ? 70 : (W + Math.abs(o.w)) * .52)) { same = true; break } if (same) continue
    if (w.dist(x, z) < 1.2 || w.dist(x - W * .28, z) < .8 || w.dist(x + W * .28, z) < .8) continue
    const y = base(x, z, W); if (y < -.6) continue; const flip = R() < .5
    if (hides(cell, x, z, y, W, flip, riv)) continue
    big.push(put(cell, x, y - W * .012, z, flip ? -W : W, 0))
  }
  // 3. 前景与两翼的岛
  for (const [x, z, W, c] of [[-88, 150, 44, 'm4'], [-120, 143, 34, 'm1'], [116, 146, 46, 'm2'], [84, 157, 34, 'm8'], [-54, 158, 26, 'm8'], [-13, 118, 9, 'm8'], [18, 139, 13, 'm4']] as [number, number, number, string][]) put(c, x, -.6, z, W, 0)
  // 4. 树：成组，傍着山脚与河岸
  const T = ['pine0', 'pine1', 'grove', 'leafy', 'grove', 'leafy'], many = quality > .6 ? 1 : .55
  for (const [x, z, r] of cand) {
    if (r > .5 * many) continue; const d = w.dist(x, z), n = fbm(x * .09 + 70, z * .09, 3); if (d < 1.3 || n < .42) continue
    const cell = T[Math.floor(noise(x * 1.7, z * 1.7 + 8) * 6)], W = (cell === 'grove' ? 3.5 : cell === 'leafy' ? 2.8 : 2.6) * (.7 + R() * .5), y = w.height(x, z), h = W * asp(cell)
    if (y < .3) continue; let ok = true
    for (const s of springs) { const dz = z - s.z, dx = Math.abs(s.x - x); if (dx < W * .5 + 1.7 && dz > -1.8 && dz < h / .2 + 1 && s.y < y + h - dz * .2 + .4) { ok = false; break } } if (!ok) continue
    put(cell, x, y - .12, z, R() < .5 ? -W : W, 1)
  }
  // 5. 人家：泉通了才有炊烟
  springs.forEach((s, i) => { for (let k = 0; k < 26; k++) { const a = R() * 6.28, q = 3.6 + R() * 5.5, x = s.x + Math.cos(a) * q, z = s.z + Math.sin(a) * q * .8, cell = ['pavilion', 'village', 'tower', 'village', 'pavilion'][i % 5], W = cell === 'village' ? 4.6 : cell === 'tower' ? 3.1 : 2.1
    if (w.dist(x, z) < 1.7 || w.height(x, z) < .6) continue; const y = base(x, z, W); if (Math.max(w.height(x - W * .4, z), w.height(x + W * .4, z), w.height(x, z + 1)) - y > 1.1) continue; if (springs.some(p => Math.abs(p.x - x) < W * .5 + 1.8 && z - p.z > -1.5 && z - p.z < 5.5)) continue
    put(cell, x, y - .05, z, W, 2); break } })
  // 6. 海上的船
  for (const [x, z, W, c] of [[6, 128, 5.2, 'junk'], [-16, 137, 4.4, 'junk'], [34, 154, 3, 'punt'], [-4, 116, 2.6, 'punt'], [-36, 147, 3, 'punt'], [52, 152, 2.6, 'skiff'], [11, 119, 2.2, 'skiff'], [-2, 146, 3, 'punt']] as [number, number, number, string][]) if (w.height(x, z) < -.3) put(c, x, -.08, z, R() < .5 ? -W : W, 3)
  // 7. 雾：横在山谷间
  const fog = quality > .6 ? 110 : 60
  for (let i = 0; i < fog; i++) { const x = (R() - .5) * 236, z = -14 + R() * 138; const W = 20 + R() * 30; if (springs.some(s => Math.abs(s.x - x) < W * .46 && z - s.z > -1.5 && z - s.z < 11) || (z > 8 && w.dist(x, z) < 4.5)) continue; put('m3', x, Math.max(0, w.broad(x, z)) - .8, z, W, 5, .4 + R() * .3, .14 + R() * .07) }
  for (let i = 0; i < 22; i++) { const x = (i % 2 ? 1 : -1) * (134 + R() * 104), z = -10 + R() * 128; put('m3', x, Math.max(0, w.broad(x, z)) - .8, z, 34 + R() * 34, 5, .5 + R() * .3, .18) }
  for (let i = 0; i < 12; i++) put('m3', (i - 5.5) * 24, w.broad(0, -20) + 1, -8 - (i % 4) * 9, 60, 5, .62, .16)
  return out
}
export function cardData(cards: Card[], extra = 0) {
  const a = new Float32Array((cards.length + extra) * STRIDE)
  cards.forEach((c, i) => { const [x, y, w, h] = CELLS[c.cell]; a.set([c.x, c.y, c.z, c.w, x / ATLAS_W, y / ATLAS_H, w / ATLAS_W, h / ATLAS_H, c.kind, c.a, c.tint, c.k], i * STRIDE) })
  return a
}
export const cellUv = (c: string) => { const [x, y, w, h] = CELLS[c]; return [x / ATLAS_W, y / ATLAS_H, w / ATLAS_W, h / ATLAS_H] }
export const DEPTH = NODES.map(n => depth(n.id))

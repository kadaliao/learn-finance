/**
 * 离线算好整幅地图的骨架，写到 ../layout.gen.ts。图谱改了以后重跑：
 *   node src/map/tools/bake.ts            （只重算河道和地形，布点沿用上次的）
 *   node src/map/tools/bake.ts --place    （连布点一起重算，几分钟）
 * 1 布点（place.ts） 2 河道寻路：同源或同归的边可以并流，别的边只许交叉不许混流 3 海拔：沿每条河严格下降 4 地形高度图
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { NODES, EDGES, NODE_BY_ID, CHILDREN, depth } from '../../content/graph.ts'
import { place, zOf, inletHalf, SHORE, type Placed } from './place.ts'
import { fbm, noise, smooth, clamp, lerp } from '../math.ts'

const OUT = new URL('../layout.gen.ts', import.meta.url), CACHE = new URL('./placed.json', import.meta.url)
let placed: Placed[]
if (process.argv.includes('--place') || !existsSync(CACHE)) { placed = place(64, 100).pts.map(p => ({ ...p, x: +(p.x * 1.15).toFixed(2) })); writeFileSync(CACHE, JSON.stringify(placed)) } else placed = JSON.parse(readFileSync(CACHE, 'utf8'))
const P = Object.fromEntries(placed.map(p => [p.id, p]))

// ---------- 陆与海 ----------
const X0 = -132, Z00 = -34, GW = 265, GH = 200 // 1 单位一格
/** 正数是陆地，负数是海，数值约等于离岸距离 */
function land(x: number, z: number) {
  const wob = (fbm(x * .06 + 3, z * .06 + 8, 4) - .47) * 15, s1 = SHORE + 3 + (noise(x * .035, 5) - .5) * 14 - z
  const ih = inletHalf(z), s2 = ih > 0 ? (Math.abs(x + (noise(z * .05, 2) - .5) * 5) - ih) * .85 : 60
  let L = Math.min(s1, s2) + wob * (ih > 0 || z > 110 ? .55 : .3)
  // 泉脚下一定是陆地，并且和北边的山连着
  for (const p of placed) { const dz = z > p.z ? z - p.z : Math.max(0, p.z - 14 - z); L = Math.max(L, Math.min(6, 9 - Math.hypot(x - p.x, dz * 1.1))) }
  return L
}

// ---------- 河道寻路 ----------
// 几个分寸：回头（往北流）的代价、横穿别的河的代价、贴着海湾走的代价、河湾幅度。用环境变量可以试别的，DRY=1 只算不写
const E = (k: string, d: number) => +(process.env[k] ?? d), BACK = E('BACK', 5), CROSS = E('CROSS', 12), COAST = E('COAST', 1.4), COASTW = E('COASTW', 12), MEANDER = E('MEANDER', 7)
interface Link { from: string; to: string }
const SEA = '~sea'
const links: Link[] = [...EDGES, ...NODES.filter(n => !CHILDREN[n.id].length).map(n => ({ from: n.id, to: SEA }))]
const H0 = 38, H1 = 4.6
const altBase = (d: number) => lerp(H0, H1, (d / 11) ** .88)
const alt: Record<string, number> = { [SEA]: 0 }
for (const n of NODES) { const d = depth(n.id), step = altBase(d) - altBase(d + 1); alt[n.id] = altBase(d) - clamp((P[n.id].z - zOf(d)) / 5, -1, 1) * step * .3 }
const id = (i: number, j: number) => j * GW + i
const cellOf = (n: string) => id(Math.round(P[n].x - X0), Math.round(P[n].z - Z00))
const NCELL = GW * GH
const wander = new Float32Array(NCELL), sea = new Uint8Array(NCELL), shoreD = new Float32Array(NCELL), nearNode = new Float32Array(NCELL).fill(1e9), nearId = new Int32Array(NCELL)
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const x = X0 + i, z = Z00 + j, k = id(i, j); wander[k] = 1 + 2.2 * fbm(x * .085 + 40, z * .085, 3); shoreD[k] = land(x, z); sea[k] = shoreD[k] < 0 ? 1 : 0
  NODES.forEach((n, q) => { const d = Math.hypot(x - P[n.id].x, z - P[n.id].z); if (d < nearNode[k]) { nearNode[k] = d; nearId[k] = q } })
}
const occ: Set<number>[] = Array.from({ length: NCELL }, () => new Set()) // 每格被哪些边占用
const linkUse = new Map<string, Set<number>>()
const lk = (a: number, b: number) => a < b ? a + ',' + b : b + ',' + a
const uniform = (set: Iterable<number>, e: number) => { let s = true, t = true; for (const o of set) if (o !== e) { if (links[o].from !== links[e].from) s = false; if (links[o].to !== links[e].to) t = false } return s || t }
/** 两股水在这里相交，海拔区间差多少才对得上。0 是正好，差得小就让上面那条架高一点过去 */
const GAP = E('GAP', 3), gapOf = (set: Set<number>, e: number) => { let g = 0; for (const o of set) g = Math.max(g, Math.max(alt[links[o].to], alt[links[e].to]) - Math.min(alt[links[o].from], alt[links[e].from]) + .8); return g }
const crossCost = (g: number) => g <= 0 ? CROSS : g < GAP ? CROSS + 10 + g * 14 : 500
const paths: number[][] = []
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]
class Heap {
  a: number[] = []; k: number[] = []
  push(v: number, p: number) { const { a, k } = this; let i = a.length; a.push(v); k.push(p); while (i) { const q = (i - 1) >> 1; if (k[q] <= p) break; a[i] = a[q]; k[i] = k[q]; i = q } a[i] = v; k[i] = p }
  pop() { const { a, k } = this, r = a[0], v = a.pop()!, p = k.pop()!, n = a.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= p) break; a[i] = a[c]; k[i] = k[c]; i = c } a[i] = v; k[i] = p } return r }
}
function route(e: number) {
  const { from, to } = links[e], s = cellOf(from), t = to === SEA ? -1 : cellOf(to)
  const D = new Float32Array(NCELL).fill(1e9), prev = new Int32Array(NCELL).fill(-1), done = new Uint8Array(NCELL), h = new Heap()
  D[s] = 0; h.push(s, 0); let end = -1
  while (h.a.length) {
    const u = h.pop(); if (done[u]) continue; done[u] = 1
    if (u === t || (t < 0 && sea[u])) { end = u; break }
    const ui = u % GW, uj = u / GW | 0
    for (const [dx, dy, dl] of DIRS) {
      const i = ui + dx, j = uj + dy; if (i < 2 || j < 2 || i >= GW - 2 || j >= GH - 2) continue
      const v = id(i, j); if (done[v]) continue
      if (sea[v] && t >= 0) continue
      const nn = NODES[nearId[v]].id; let c = wander[v]
      if (nn !== from && nn !== to) { const d = nearNode[v]; if (d < 6.5) c += (6.5 - d) * (d < 3.6 ? 60 : 2.6) }
      if (t >= 0 && shoreD[v] < COASTW) c += (COASTW - shoreD[v]) * COAST
      if (dy < 0) c += BACK; if (dy === 0) c += .35
      const lu = linkUse.get(lk(u, v)); let share = false
      if (lu?.size) { if (uniform(lu, e)) share = true; else c += 70 }
      if (dx && dy) { const x = linkUse.get(lk(id(ui + dx, uj), id(ui, uj + dy))); if (x?.size) c += uniform(x, e) ? 6 : 400 }
      const o = occ[v]
      if (o.size && v !== t) { if (!share) c += uniform(o, e) ? .3 : crossCost(gapOf(o, e)) }
      else if (!o.size) { let near = 0; for (let q = 0; q < 4; q++) { const w = id(i + DIRS[q][0] * 2, j + DIRS[q][1] * 2); if (occ[w]?.size && !uniform(occ[w], e)) near++ } c += near * .8 }
      if (share) c *= .3
      const nd = D[u] + c * dl; if (nd < D[v]) { D[v] = nd; prev[v] = u; h.push(v, nd) }
    }
  }
  if (end < 0) throw new Error('走不通 ' + from + '→' + to)
  const path: number[] = []; for (let u = end; u >= 0; u = prev[u]) path.push(u); return path.reverse()
}
const add = (e: number, p: number[]) => { paths[e] = p; p.forEach((c, i) => { occ[c].add(e); if (i) { const k = lk(p[i - 1], c); let s = linkUse.get(k); if (!s) linkUse.set(k, s = new Set()); s.add(e) } }) }
const del = (e: number) => { const p = paths[e]; p?.forEach((c, i) => { occ[c].delete(e); if (i) linkUse.get(lk(p[i - 1], c))?.delete(e) }) }
const order = links.map((l, i) => ({ i, d: l.to === SEA ? 1e3 : Math.hypot(P[l.from].x - P[l.to].x, P[l.from].z - P[l.to].z) })).sort((a, b) => a.d - b.d).map(x => x.i)
const springCells = new Set(NODES.map(n => cellOf(n.id)))
const mixed = (s: Set<number>) => { const f = [...s]; return f.length > 1 && !f.every(e => links[e].from === links[f[0]].from) && !f.every(e => links[e].to === links[f[0]].to) }
const crossings = () => { let n = 0; occ.forEach((s, c) => { if (!springCells.has(c) && mixed(s)) n++ }); return n }
for (let pass = 0; pass < 6; pass++) { for (const e of order) { if (pass) del(e); add(e, route(e)) } console.log('寻路第', pass + 1, '遍，交叉格', crossings()) }

// ---------- 河网 → 平滑 ----------
const vid = new Map<number, number>(), VX: number[] = [], VZ: number[] = [], fixed: boolean[] = [], nb: Set<number>[] = [], cellBack: number[] = []
const V = (c: number) => { let v = vid.get(c); if (v === undefined) { v = VX.length; vid.set(c, v); cellBack.push(c); VX.push(X0 + c % GW); VZ.push(Z00 + (c / GW | 0)); fixed.push(false); nb.push(new Set()) } return v }
const vp = paths.map(p => p.map(V)); vp.forEach(p => p.forEach((v, i) => { if (i) { nb[v].add(p[i - 1]); nb[p[i - 1]].add(v) } }))
for (const n of NODES) { const v = V(cellOf(n.id)); VX[v] = P[n.id].x; VZ[v] = P[n.id].z; fixed[v] = true }
const seaEnd = new Set(links.flatMap((l, i) => l.to === SEA ? [vp[i][vp[i].length - 1]] : []))
const OX = [...VX], OZ = [...VZ]
for (let it = 0; it < 46; it++) for (let v = 0; v < VX.length; v++) {
  if (fixed[v] || seaEnd.has(v)) continue; let x = 0, z = 0; for (const u of nb[v]) { x += VX[u]; z += VZ[u] } const k = nb[v].size
  VX[v] = lerp(VX[v], x / k, .6) * .97 + OX[v] * .03; VZ[v] = lerp(VZ[v], z / k, .6) * .97 + OZ[v] * .03
}
// 河湾：整张河网按同一个噪声场错动，拓扑不变
for (let v = 0; v < VX.length; v++) {
  if (fixed[v]) continue; let d = 1e9; for (const p of placed) d = Math.min(d, Math.hypot(VX[v] - p.x, VZ[v] - p.z))
  const k = smooth(2.2, 7, d) * MEANDER, x = VX[v], z = VZ[v]; VX[v] += (noise(x * .15, z * .15 + 60) - .5) * k; VZ[v] += (noise(x * .15 + 90, z * .15) - .5) * k * .7
}

for (let it = 0; it < 9; it++) { const px = [...VX], pz = [...VZ]; for (let v = 0; v < VX.length; v++) { if (fixed[v] || seaEnd.has(v)) continue; let x = 0, z = 0; for (const u of nb[v]) { x += px[u]; z += pz[u] } VX[v] = lerp(px[v], x / nb[v].size, .5); VZ[v] = lerp(pz[v], z / nb[v].size, .5) } }

// ---------- 海拔：每条河都真的往低处流 ----------
// 交叉处两股水各有各的海拔（一条从另一条上面过），其余地方同一个点只有一个海拔
const key = new Map<string, number>(), A: number[] = [], cnt: number[] = [], kv: number[] = []
const cls = (v: number, e: number) => { const s = occ[cellBack[v]]; if (springCells.has(cellBack[v]) || !mixed(s)) return ''; const g = new Set([e]); for (let k = 0; k < 3; k++) for (const o of s) for (const q of [...g]) if (links[o].from === links[q].from || links[o].to === links[q].to) g.add(o); return ':' + Math.min(...g) }
const K = (v: number, e: number) => { const s = v + cls(v, e); let k = key.get(s); if (k === undefined) { k = A.length; key.set(s, k); A.push(0); cnt.push(0); kv.push(v) } return k }
const kp = vp.map((p, e) => p.map(v => K(v, e)))
// 入海的细流一路守着高处，到岸边才跌下去；要是匀着降，会在干流底下冲出深沟
kp.forEach((p, e) => p.forEach((k, i) => { const t = i / (p.length - 1), a = alt[links[e].from]
  if (links[e].to === SEA) { const L = Math.max(0, shoreD[cellBack[vp[e][i]]]); A[k] += Math.min(lerp(a, 0, t ** 5), .2 + L * .5 + L * L * .05) } else A[k] += lerp(a, alt[links[e].to], t); cnt[k]++ }))
for (let k = 0; k < A.length; k++) A[k] /= cnt[k]
const fixAlt = new Map<number, number>(); const nodeAt = new Map(NODES.map(n => [V(cellOf(n.id)), alt[n.id]]))
kv.forEach((v, k) => { if (nodeAt.has(v)) fixAlt.set(k, nodeAt.get(v)!); else if (seaEnd.has(v)) fixAlt.set(k, -.1) }); for (const [k, a] of fixAlt) A[k] = a
const DL = [...new Set(kp.flatMap(p => p.slice(1).map((v, i) => p[i] + '>' + v)))].map(s => s.split('>').map(Number))
let bad = 0
for (let it = 0; it < 20000; it++) {
  bad = 0
  for (const [u, v] of DL) { const need = A[v] + .02 - A[u]; if (need > 1e-7) { bad++; const fu = fixAlt.has(u), fv = fixAlt.has(v); if (fu && fv) continue; if (fu) A[v] -= need; else if (fv) A[u] += need; else { A[u] += need / 2; A[v] -= need / 2 } } }
  if (!bad) break
}
console.log('海拔违例', bad)

// ---------- 切成河段 ----------
const setOf = (u: number, v: number) => [...linkUse.get(lk(cellBack[u], cellBack[v]))!].sort((a, b) => a - b).join(' ')
interface Chain { edges: number[]; pts: number[] }
const chains: Chain[] = [], chainAt = new Map<string, number>(), routes: number[][] = links.map(() => [])
const breakAt = (v: number) => springCells.has(cellBack[v]) || nb[v].size !== 2
vp.forEach((p, e) => {
  let i = 0
  while (i < p.length - 1) {
    const key0 = setOf(p[i], p[i + 1]); let j = i + 1
    while (j < p.length - 1 && !breakAt(p[j]) && setOf(p[j], p[j + 1]) === key0) j++
    const k = p[i] + '>' + p[i + 1] + '>' + p[j]; let c = chainAt.get(k)
    if (c === undefined) { c = chains.length; chainAt.set(k, c); chains.push({ edges: key0.split(' ').map(Number), pts: p.slice(i, j + 1).flatMap(v => [+VX[v].toFixed(2), +VZ[v].toFixed(2), +A[kp[e][p.indexOf(v)]].toFixed(2)]) }) }
    routes[e].push(c); i = j
  }
})
// 交叉点：两股不相干的水在这里相遇，横着走的那条从渡槽上过
const cross: [number, number, number, number, number][] = []
occ.forEach((s, c) => {
  if (springCells.has(c) || !mixed(s)) return
  const v = vid.get(c)!, best = [...s].map(e => { const p = vp[e], i = p.indexOf(v), a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return { e, dx: VX[b] - VX[a], dz: VZ[b] - VZ[a] } }).sort((a, b) => Math.abs(b.dx) - Math.abs(a.dx))[0]
  const L = Math.hypot(best.dx, best.dz) || 1; cross.push([+VX[v].toFixed(2), +VZ[v].toFixed(2), +(best.dx / L).toFixed(3), +(best.dz / L).toFixed(3), best.e])
})
console.log('河段', chains.length, '交叉', cross.length, '全长', chains.reduce((s, c) => s + c.pts.length / 3, 0))

// 回环度：河上两点之间走的路是直线距离的几倍，越大越像 U 形弯
{ const rows = vp.map((p, e) => { let u = 0, at = 0; for (let i = 0; i < p.length; i++) { let s = 0; for (let j = i + 1; j < p.length; j++) { s += Math.hypot(VX[p[j]] - VX[p[j - 1]], VZ[p[j]] - VZ[p[j - 1]]); if (s > 60) break; const c = s / (Math.hypot(VX[p[j]] - VX[p[i]], VZ[p[j]] - VZ[p[i]]) + 3); if (s > 10 && c > u) { u = c; at = p[(i + j) >> 1] } } } return { u, n: `${links[e].from}→${links[e].to} (${VX[at].toFixed(0)},${VZ[at].toFixed(0)}) ${u.toFixed(2)}` } }).sort((a, b) => b.u - a.u)
  console.log('回环合计', rows.reduce((s, r) => s + Math.max(0, r.u - 1.2), 0).toFixed(2), '最弯：', rows.slice(0, 5).map(r => r.n).join('，')) }
if (process.env.DRY) process.exit()

// ---------- 地形高度 ----------
const samp: number[] = []; chains.forEach(c => { for (let i = 0; i + 5 < c.pts.length; i += 3) for (let k = 0; k < 2; k++) samp.push(lerp(c.pts[i], c.pts[i + 3], k / 2), lerp(c.pts[i + 1], c.pts[i + 4], k / 2), lerp(c.pts[i + 2], c.pts[i + 5], k / 2)) })
for (const n of NODES) for (let k = 0; k < 6; k++) samp.push(P[n.id].x + Math.cos(k * 1.05) * 1.5, P[n.id].z + Math.sin(k * 1.05) * 1.5, alt[n.id])
const inland = new Float32Array(NCELL).fill(1e9); chains.forEach(c => { if (c.edges.every(e => links[e].to === SEA)) return; for (let q = 0; q < c.pts.length; q += 3) { const ci = Math.round(c.pts[q] - X0), cj = Math.round(c.pts[q + 1] - Z00); for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const k = id(ci + a, cj + b); if (k >= 0 && k < NCELL) inland[k] = Math.min(inland[k], Math.hypot(X0 + ci + a - c.pts[q], Z00 + cj + b - c.pts[q + 1])) } } })
const hgt = new Float32Array(NCELL), dist = new Float32Array(NCELL)
let hmin = 1e9, hmax = -1e9
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const x = X0 + i, z = Z00 + j; let sw = 0, sh = 0, dm = 1e9
  for (let q = 0; q < samp.length; q += 3) { const d2 = (samp[q] - x) ** 2 + (samp[q + 1] - z) ** 2; if (d2 < dm) dm = d2; const w = 1 / (d2 ** 1.7 + .2); sw += w; sh += w * samp[q + 2] }
  dm = Math.sqrt(dm); let h = sh / sw
  // 两条河之间隆起圆缓的丘：离水越远越高，坡脚贴着河岸
  const dome = 1 - Math.exp(-((Math.max(0, dm - .9) / 5.2) ** 1.5)), north = smooth(4, -30, z) * 9
  h += dome * (2.6 + 6.2 * fbm(x * .055, z * .055 + 30, 3)) + north * smooth(3, 14, dm)
  h += smooth(1.8, 6, dm) * (fbm(x * .11 + 9, z * .11, 2) - .4) * 2.6
  // 岸：近海收低，水下继续往下。河与泉的两侧不许塌
  const L = shoreD[id(i, j)], shore = L > 0 ? .25 + L * .5 + L * L * .05 : L * .35 - .1
  const keep = L > 0 ? Math.max(L > 1 ? smooth(7, 2.6, nearNode[id(i, j)]) : 0, smooth(4.5, 1.2, inland[id(i, j)]) * smooth(0, 2.5, L)) : 0; h = Math.min(h, lerp(shore, Math.max(shore, h), keep))
  hgt[id(i, j)] = h; dist[id(i, j)] = Math.min(dm, 25); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h)
}
const q16 = new Uint16Array(NCELL), d8 = new Uint8Array(NCELL)
for (let k = 0; k < NCELL; k++) { q16[k] = Math.round((hgt[k] - hmin) / (hmax - hmin) * 65535); d8[k] = Math.round(dist[k] * 10) }
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
let up = 0, tot = 0
vp.forEach((p, e) => { if (alt[links[e].from] <= alt[links[e].to]) throw new Error('逆流 ' + links[e].from + '→' + links[e].to); for (let i = 1; i < p.length; i++) { tot++; if (A[kp[e][i]] > A[kp[e][i - 1]] + 1e-6) up++ } })
console.log('逐点核对：', tot, '段里逆流', up, '段；高度', hmin.toFixed(1), '到', hmax.toFixed(1))

writeFileSync(OUT, `// 由 src/map/tools/bake.ts 生成，不要手改。
export const GRID = { x0: ${X0}, z0: ${Z00}, w: ${GW}, h: ${GH}, hmin: ${hmin}, hmax: ${hmax} }
/** [x, z, 海拔]，顺序同 NODES */
export const SPRINGS: [number, number, number][] = ${JSON.stringify(NODES.map(n => [P[n.id].x, P[n.id].z, +alt[n.id].toFixed(2)]))}
/** 河：0..${EDGES.length - 1} 与 EDGES 同序，其后是末梢入海的细流，起点在这里 */
export const SEA_LINKS: string[] = ${JSON.stringify(links.slice(EDGES.length).map(l => l.from))}
/** 河段：edges 是共用这段河道的河；pts 是 x,z,海拔 平铺 */
export const CHAINS: { edges: number[]; pts: number[] }[] = ${JSON.stringify(chains)}
/** 每条河依次经过哪些河段 */
export const ROUTES: number[][] = ${JSON.stringify(routes)}
/** 不相干的两股水相交处 [x, z, 方向x, 方向z, 从上面过的河] */
export const CROSSINGS: [number, number, number, number, number][] = ${JSON.stringify(cross)}
export const HEIGHT_B64 = '${b64(q16)}'
/** 离最近河道的距离 ×10 */
export const DIST_B64 = '${b64(d8)}'
`)
// 调试图：--svg <文件>
const si = process.argv.indexOf('--svg')
if (si > 0) {
  const C: Record<string, string> = { shi: '#1d5c87', zhang: '#2f7f6b', heng: '#7a4a8c', zhai: '#8a5a2b', gu: '#a8402f', si: '#4a6b2a', yan: '#3d4f9e', hai: '#0f6b7c' }
  const f = 6.2, X = (x: number) => ((x + 125) * f).toFixed(1), Y = (z: number) => ((z + 5) * f).toFixed(1); let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="960"><rect width="1560" height="960" fill="#efe6cf"/>`
  for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) if (sea[id(i, j)]) s += `<rect x="${X(X0 + i)}" y="${Y(Z00 + j)}" width="12.6" height="12.6" fill="#a9c4b8"/>`
  for (const c of chains) { let d = ''; for (let i = 0; i < c.pts.length; i += 3) d += (i ? 'L' : 'M') + X(c.pts[i]) + ' ' + Y(c.pts[i + 1]); const l = links[c.edges[0]]; s += `<path d="${d}" fill="none" stroke="${l.to === SEA ? '#999' : C[NODE_BY_ID[c.edges.length > 1 && c.edges.every(e => links[e].to === l.to) ? l.to : l.from].river]}" stroke-width="${2 + Math.min(4, c.edges.length)}" opacity=".75"/>` }
  for (const c of cross) s += `<circle cx="${X(c[0])}" cy="${Y(c[1])}" r="5" fill="none" stroke="red" stroke-width="1.5"/>`
  for (const n of NODES) s += `<circle cx="${X(P[n.id].x)}" cy="${Y(P[n.id].z)}" r="9" fill="${C[n.river]}" stroke="#fff" stroke-width="2"/><text x="${+X(P[n.id].x) + 10}" y="${+Y(P[n.id].z) - 6}" font-size="12">${n.id} ${depth(n.id)}</text>`
  writeFileSync(process.argv[si + 1], s + '</svg>')
}

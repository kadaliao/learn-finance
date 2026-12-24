// 毛笔：粗细有变化的线、箭头、圈、曲线。p 是画出来的比例 0..1
import { useId, type ReactNode } from 'react'
import { artInfo, artUrl, T } from './stage.tsx'
import { C, clamp, hash, lerp } from './time.ts'

export type Pt = readonly [number, number]
const f1 = (n: number) => Math.round(n * 10) / 10
/** 一笔：沿 pts 画一条有粗细的墨线，两头收尖 */
export function Stroke({ pts, w = 7, p = 1, color = C.mo, o = 1, taper = .12, seed = 1 }: { pts: Pt[]; w?: number; p?: number; color?: string; o?: number; /** 两头收尖的比例，0 不收 */ taper?: number; seed?: number }) {
  const n = pts.length; if (n < 2 || p <= 0) return null
  const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const L = len[n - 1], end = L * clamp(p), up: string[] = [], dn: string[] = []
  if (L <= 0) return null
  const cut: { x: number; y: number; s: number }[] = []
  for (let i = 0; i < n && len[i] <= end; i++) cut.push({ x: pts[i][0], y: pts[i][1], s: len[i] })
  const i = cut.length; if (i < n && i > 0) { const q = (end - len[i - 1]) / (len[i] - len[i - 1]); cut.push({ x: lerp(pts[i - 1][0], pts[i][0], q), y: lerp(pts[i - 1][1], pts[i][1], q), s: end }) }
  if (cut.length < 2) return null
  cut.forEach((q, j) => {
    const a = cut[Math.max(0, j - 1)], b = cut[Math.min(cut.length - 1, j + 1)], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1
    const u = q.s / L, edge = taper ? Math.min(1, .25 + .75 * Math.min(u, end / L - u) / taper) : 1, ww = w / 2 * edge * (.82 + .36 * hash(j, seed))
    up.push(`${f1(q.x - dy / m * ww)} ${f1(q.y + dx / m * ww)}`); dn.push(`${f1(q.x + dy / m * ww)} ${f1(q.y - dx / m * ww)}`)
  })
  return <path d={`M${up.join('L')}L${dn.reverse().join('L')}Z`} fill={color} opacity={o < 1 ? o : undefined} strokeLinejoin="round" stroke={color} strokeWidth=".8" />
}
export function arc(a: Pt, b: Pt, bend = .2, n = 28): Pt[] {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]] as const })
}
/** 穿过这些点的平滑曲线，返回 path 的 d，给 Flow 用 */
export function through(pts: readonly Pt[]): string {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]; d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}` }
  return d
}
/** 毛笔箭头。bend 弯多少，正负两个方向 */
export function Arrow({ from, to, bend = .2, w = 8, p = 1, color = C.zhusha, o }: { from: Pt; to: Pt; bend?: number; w?: number; p?: number; color?: string; o?: number }) {
  const pts = arc(from, to, bend), q = clamp(p * 1.15), [x, y] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 4], a = Math.atan2(y - y0, x - x0), h = clamp((p - .8) / .2) * w * 3.6
  const barb = (d: number): Pt[] => [[x, y], [x - Math.cos(a + d) * h * .5, y - Math.sin(a + d) * h * .5], [x - Math.cos(a + d) * h, y - Math.sin(a + d) * h]]
  return <g opacity={o}><Stroke pts={pts} w={w} p={q} color={color} />{h > 1 && <><Stroke pts={barb(.5)} w={w} color={color} /><Stroke pts={barb(-.5)} w={w} color={color} /></>}</g>
}
/** 朱笔圈：把要紧的地方圈出来 */
export function Ring({ x, y, rx, ry = rx, p = 1, w = 8, color = C.zhusha }: { x: number; y: number; rx: number; ry?: number; p?: number; w?: number; color?: string }) {
  const n = 56; return <Stroke w={w} p={p} color={color} taper={.08} pts={Array.from({ length: n + 1 }, (_, i) => { const a = -2.2 + i / n * 6.75, r = 1 + .035 * Math.sin(a * 2.1) - .04 * i / n; return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r] as const })} />
}
/** 一笔下划线 */
export const Underline = ({ x, y, w, p = 1, color = C.zhusha, size = 8 }: { x: number; y: number; w: number; p?: number; color?: string; size?: number }) => <Stroke w={size} p={p} color={color} pts={Array.from({ length: 13 }, (_, i) => [x + w * i / 12, y + Math.sin(i / 12 * Math.PI) * -5 + hash(i, 4) * 2] as const)} />

export interface Frame { x: number; y: number; w: number; h: number; /** 横轴范围 */ x0: number; x1: number; /** 纵轴范围 */ y0?: number; y1: number }
export const fx = (f: Frame, v: number) => f.x + (v - f.x0) / (f.x1 - f.x0) * f.w
export const fy = (f: Frame, v: number) => f.y + f.h - (v - (f.y0 ?? 0)) / (f.y1 - (f.y0 ?? 0)) * f.h
/** 坐标轴：左下角两笔。标签自己用 T 写，或给 xt / yt */
export function Axes({ f, p = 1, xt = [], yt = [], color = C.mo, size = 34 }: { f: Frame; p?: number; xt?: [number, string][]; yt?: [number, string][]; color?: string; size?: number }) {
  const seg = (a: Pt, b: Pt): Pt[] => Array.from({ length: 21 }, (_, i) => [lerp(a[0], b[0], i / 20), lerp(a[1], b[1], i / 20)] as const)
  return <g><Stroke pts={seg([f.x - 14, f.y + f.h], [f.x + f.w + 26, f.y + f.h])} w={6} p={p} color={color} taper={.03} /><Stroke pts={seg([f.x, f.y + f.h + 14], [f.x, f.y - 22])} w={6} p={p} color={color} taper={.05} seed={5} />
    {p > .6 && xt.map(([v, s]) => <g key={v}><path d={`M${fx(f, v)} ${f.y + f.h}v11`} stroke={color} strokeWidth="3" /><T x={fx(f, v)} y={f.y + f.h + 14 + size} size={size} color={color}>{s}</T></g>)}
    {p > .6 && yt.map(([v, s]) => <g key={v}><path d={`M${f.x} ${fy(f, v)}h-11`} stroke={color} strokeWidth="3" /><T x={f.x - 20} y={fy(f, v) + size * .36} size={size} anchor="end" color={color}>{s}</T></g>)}</g>
}
/** 函数曲线：y = fn(x)，画到 to 为止。to 用动画值就是一笔笔长出来 */
export function Curve({ f, fn, from = f.x0, to = f.x1, color = C.shiqing, w = 10, dash, n = 90 }: { f: Frame; fn: (x: number) => number; from?: number; to?: number; color?: string; w?: number; dash?: boolean; n?: number }) {
  if (to <= from) return null
  const pts = Array.from({ length: n + 1 }, (_, i) => { const x = lerp(from, to, i / n); return [fx(f, x), fy(f, fn(x))] as const })
  return dash ? <path d={'M' + pts.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L')} fill="none" stroke={color} strokeWidth={w * .6} strokeDasharray="4 16" strokeLinecap="round" /> : <Stroke pts={pts} w={w} color={color} taper={.02} />
}
/** 曲线下面填色 */
export function Area({ f, fn, from = f.x0, to = f.x1, color = C.shilv, o = .3, base = () => f.y0 ?? 0, n = 60 }: { f: Frame; fn: (x: number) => number; from?: number; to?: number; color?: string; o?: number; base?: (x: number) => number; n?: number }) {
  if (to <= from) return null
  const xs = Array.from({ length: n + 1 }, (_, i) => lerp(from, to, i / n)), q = (x: number, y: number) => `${f1(fx(f, x))} ${f1(fy(f, y))}`
  return <path d={`M${xs.map(x => q(x, fn(x))).join('L')}L${xs.reverse().map(x => q(x, base(x))).join('L')}Z`} fill={color} opacity={o} />
}
/** 一根矿物颜料刷出来的柱子，底边在 y，向上长 h（可以为负，向下长） */
export function Bar({ x, y, w, h, color = C.shiqing, label, value, size = 34 }: { x: number; y: number; w: number; h: number; color?: string; label?: ReactNode; value?: ReactNode; size?: number }) {
  const s = Math.sign(h) || 1, e = (i: number) => (hash(i, Math.round(x)) - .5) * 5, top = y - h
  return <g><path d={`M${x + e(1)} ${y}L${x + e(2)} ${top + e(3)}Q${x + w / 2} ${top - 4 * s} ${x + w + e(4)} ${top + e(5)}L${x + w + e(6)} ${y}Z`} fill={color} />
    <path d={`M${x + 6} ${top + 5 * s}L${x + w - 6} ${top + 5 * s}`} stroke={C.nijin} strokeWidth="3" opacity=".8" />{Math.abs(h) > 30 && <path d={`M${x + w * .22} ${y - 8 * s}V${top + 16 * s}M${x + w * .7} ${y - 14 * s}V${top + 22 * s}`} stroke="#fff" strokeWidth={w * .07} opacity=".1" />}
    {value !== undefined && <T x={x + w / 2} y={top - 16 * s + (s < 0 ? size * .7 : 0)} size={size} color={color}>{value}</T>}{label !== undefined && <T x={x + w / 2} y={y + (s < 0 ? -14 : size + 10)} size={size}>{label}</T>}</g>
}
/** 时间轴：一条墨线，走到 now 的那段变泥金，头上顶一枚铜钱 */
export function Timeline({ x, y, w, from = 0, to, now = from, ticks = [], color = C.mo, coin = true, size = 34, p = 1 }: { x: number; y: number; w: number; from?: number; to: number; now?: number; ticks?: [number, string][]; color?: string; coin?: boolean; size?: number; p?: number }) {
  const X = (v: number) => x + (v - from) / (to - from) * w, seg = (a: number, b: number): Pt[] => Array.from({ length: 25 }, (_, i) => [lerp(a, b, i / 24), y] as const), nx = X(clamp(now, from, to))
  return <g><Stroke pts={seg(x - 16, x + w + 16)} w={7} color={color} taper={.02} p={p} />{nx > x + 1 && <Stroke pts={seg(x, nx)} w={11} color={C.nijin} taper={.02} />}
    {ticks.map(([v, s]) => <g key={v} opacity={p >= 1 ? 1 : clamp(p * 1.2 - (v - from) / (to - from)) * 5}><path d={`M${X(v)} ${y - 9}v18`} stroke={color} strokeWidth="4" strokeLinecap="round" /><T x={X(v)} y={y + size + 18} size={size} color={color}>{s}</T></g>)}
    {coin && <Coin x={nx} y={y} w={46} rot={(nx - x) * 1.6} />}</g>
}
/** 一枚正面的铜钱，(x,y) 是中心 */
export function Coin({ x, y, w = 90, rot = 0, turn = 1, o }: { x: number; y: number; w?: number; rot?: number; /** 横向压扁 -1..1，做翻转 */ turn?: number; o?: number }) {
  const a = artInfo('props/coin'), h = w * a.h / a.w
  return <image href={artUrl('props/coin')} x={-w / 2} y={-h / 2} width={w} height={h} opacity={o} transform={`translate(${x} ${y}) rotate(${rot}) scale(${Math.abs(turn) < .06 ? .06 : turn} 1)`} />
}
/** 裁切：children 只在这个矩形里看得见 */
export function Clip({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  const id = useId(); return <><clipPath id={id}><rect x={x} y={y} width={Math.max(0, w)} height={Math.max(0, h)} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></>
}

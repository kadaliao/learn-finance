// 衡水几部共用的零件：天气、绳子、水面
import { C, Prop, clamp, hash, type FrameCtx, type Pt } from '../../kit/index.ts'

/** 雨 */
export function Rain({ c, o = .5, n = 90, x0 = -100, x1 = 1700, y1 = 920 }: { c: FrameCtx; o?: number; n?: number; x0?: number; x1?: number; y1?: number }) {
  return <g stroke="#e4eee9" strokeLinecap="round" opacity={o}>{Array.from({ length: n }, (_, i) => { const l = 34 + hash(i, 3) * 40, q = (hash(i, 1) + c.t * (1.1 + hash(i, 2) * .5)) % 1, x = x0 + hash(i, 5) * (x1 - x0) - q * 70, y = -80 + q * (y1 + 80); return <path key={i} d={`M${x} ${y}l${-l * .1} ${l}`} strokeWidth={2 + hash(i, 4) * 2} opacity={.4 + hash(i, 6) * .6} /> })}</g>
}
/** 一个日头 */
export const Sun = ({ x, y, r = 34, t = 0, o = 1 }: { x: number; y: number; r?: number; t?: number; o?: number }) => <g opacity={o}>{Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + t * .15; return <path key={i} d={`M${x + Math.cos(a) * r * 1.22} ${y + Math.sin(a) * r * 1.22}L${x + Math.cos(a) * r * (i % 2 ? 1.5 : 1.66)} ${y + Math.sin(a) * r * (i % 2 ? 1.5 : 1.66)}`} stroke={C.zhusha} strokeWidth={r * .13} strokeLinecap="round" /> })}<circle cx={x} cy={y} r={r} fill={C.zhusha} stroke={C.nijin} strokeWidth={r * .1} /></g>
/** 一个雨天：小伞底下几道雨 */
export const Wet = ({ x, y, s = 1, t = 0, o = 1 }: { x: number; y: number; s?: number; t?: number; o?: number }) => <g opacity={o}>{[-34, -14, 12, 34].map((d, i) => { const q = (t * 1.3 + hash(i, 8)) % 1; return <path key={d} d={`M${x + d * s} ${y + (4 + q * 34) * s}l${-3 * s} ${15 * s}`} stroke={C.shiqing} strokeWidth={5 * s} strokeLinecap="round" opacity={1 - q * .7} /> })}<Prop name="umbrella" x={x} y={y + 56 * s} h={104 * s} /></g>

/** 一根麻绳，沿 pts 走 */
export function Rope({ pts, w = 22, color = '#c99c5c', o = 1, ends = true }: { pts: readonly Pt[]; w?: number; color?: string; o?: number; ends?: boolean }) {
  if (pts.length < 2) return null
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const L = len[len.length - 1]; if (L < 2) return null
  let tw = '', j = 1; const step = w * .62
  for (let s = step * .7; s < L - step * .3; s += step) { while (j < len.length - 1 && len[j] < s) j++; const a = pts[j - 1], b = pts[j], q = (s - len[j - 1]) / (len[j] - len[j - 1] || 1), x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, m = len[j] - len[j - 1] || 1, tx = (b[0] - a[0]) / m, ty = (b[1] - a[1]) / m, h = w * .42, k = w * .3; tw += `M${(x - ty * h - tx * k).toFixed(1)} ${(y + tx * h - ty * k).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + ty * h + tx * k).toFixed(1)} ${(y - tx * h + ty * k).toFixed(1)}` }
  const d = 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'), cap = (p: Pt, i: number) => <g key={i} stroke="#7a4d22" strokeWidth={w * .12} strokeLinecap="round">{[-1, 0, 1].map(k => <path key={k} d={`M${p[0]} ${p[1] + k * w * .26}l${(i ? 1 : -1) * w * .55} ${k * w * .3}`} />)}</g>
  return <g opacity={o} fill="none" strokeLinejoin="round">{ends && [cap(pts[0], 0), cap(pts[pts.length - 1], 1)]}<path d={d} stroke="#5a3318" strokeWidth={w + 5} /><path d={d} stroke={color} strokeWidth={w} /><path d={tw} stroke="#7a4d22" strokeWidth={w * .13} strokeLinecap="round" /><path d={d} stroke="#fff3d0" strokeWidth={w * .16} opacity=".35" transform={`translate(0 ${-w * .24})`} /></g>
}
/** 一条横着的绳，微微起伏 */
export const flat = (x0: number, x1: number, y: number, wob = 3): Pt[] => { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 24)); return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, y + Math.sin(x / 90) * wob] as const }) }

/** 一片水，surf(x) 是水面的 y。front 画在人前面时把 o 调低 */
export function Sea({ surf, t, x0 = -300, x1 = 1900, o = .9, bottom = 1300, lines = 4, id = 'heng-sea', y = 500 }: { surf: (x: number) => number; t: number; x0?: number; x1?: number; o?: number; bottom?: number; lines?: number; id?: string; /** 渐变从哪里起 */ y?: number }) {
  const n = Math.round((x1 - x0) / 22), row = (dy: number, k: number) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return `${x.toFixed(1)} ${(surf(x) * k + (1 - k) * y + dy + Math.sin(x / 74 + t * 1.7 + dy) * 4.5).toFixed(1)}` }).join('L')
  return <g><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y} y2={y + 380}><stop offset="0" stopColor="#4f8f86" /><stop offset=".4" stopColor="#2f7480" /><stop offset="1" stopColor="#1d4f60" /></linearGradient>
    <path d={`M${row(0, 1)}V${bottom}H${x0}Z`} fill={`url(#${id})`} opacity={o} />
    {Array.from({ length: lines }, (_, i) => <path key={i} d={`M${row(42 + i * 52, .7 - i * .15)}`} fill="none" stroke="#d5e3cf" strokeWidth="3" strokeDasharray={`${70 + i * 40} ${46 + i * 30} ${24 + i * 9} ${60 + i * 22}`} opacity={clamp(.4 - i * .07)} />)}
    <path d={`M${row(0, 1)}`} fill="none" stroke="#f0e6c4" strokeWidth="4.5" opacity=".8" /></g>
}
/** 只剩一个黑影的人 */

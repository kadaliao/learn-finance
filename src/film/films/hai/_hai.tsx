// 势海几部片子共用的小东西
import type { ReactNode } from 'react'
import { C, T, hash } from '../../kit/index.ts'

/** 雪。t 往回走，雪就往天上飘 */
export function Snow({ t, n = 90, o = .9, size = 1, edge }: { t: number; n?: number; o?: number; size?: number; edge?: boolean }) {
  return <g fill="#fffdf6" stroke={edge ? '#a79f8c' : undefined} strokeWidth="1.1" opacity={o}>{Array.from({ length: n }, (_, i) => { const v = 60 + hash(i, 1) * 90, y = ((hash(i, 2) * 960 + t * v) % 960 + 960) % 960 - 30, x = hash(i, 3) * 1700 - 50 + Math.sin(t * .7 + i) * 26; return <circle key={i} cx={x} cy={y} r={(2.4 + hash(i, 4) * 4.4) * size} opacity={.55 + hash(i, 5) * .45} /> })}</g>
}
/** 地上一层雪 */
export const White = ({ y, o = .62 }: { y: number; o?: number }) => <path d={`M-200 ${y + 16}Q200 ${y - 10} 620 ${y + 8}T1240 ${y}T1800 ${y + 10}V1000H-200Z`} fill="#f4efe2" opacity={o} />
/** 夜色 */
export const Night = ({ o = .4, color = '#0a1c2e' }: { o?: number; color?: string }) => o > 0 ? <rect x={-300} y={-300} width={2200} height={1500} fill={color} opacity={o} /> : null
/** 一道水波线 */
export const wave = (x0: number, x1: number, y: number, t: number, amp = 4, n = 30) => Array.from({ length: n + 1 }, (_, i) => `${(x0 + (x1 - x0) * i / n).toFixed(1)} ${(y + Math.sin(i * .9 + t * 2.1) * amp + Math.sin(i * .37 - t * 1.3) * amp * .7).toFixed(1)}`).join('L')
/** 石砌的墙面 */
export function Stone({ x, y, w, h, seed = 1, fill = '#93805f' }: { x: number; y: number; w: number; h: number; seed?: number; fill?: string }) {
  if (w <= 0 || h <= 0) return null
  const rows = Math.ceil(h / 44)
  return <g><rect x={x} y={y} width={w} height={h} fill={fill} />{Array.from({ length: rows }, (_, r) => { const cols: ReactNode[] = []; let cx = -hash(r, seed) * 70, k = 0
    while (cx < w) { const bw = 72 + hash(r * 31 + k, seed) * 54, a = Math.max(0, cx), b = Math.min(w, cx + bw), v = hash(r * 7 + k, seed + 3), hh = Math.min(44, h - r * 44); if (b - a > 2) cols.push(<rect key={k} x={x + a} y={y + r * 44} width={b - a} height={hh} fill={v > .5 ? '#fff3d0' : '#2b1c0c'} opacity={.03 + Math.abs(v - .5) * .26} />, <path key={'l' + k} d={`M${x + b} ${y + r * 44}v${hh}`} stroke={C.zhe} strokeWidth="2.4" opacity=".5" />); cx += bw; k++ }
    return <g key={r}>{cols}<path d={`M${x} ${y + r * 44}h${w}`} stroke={C.zhe} strokeWidth="2.6" opacity=".55" /></g> })}</g>
}
/** 写在牌子上的字，一行一行居中 */
export const Lines = ({ x, y, s, rows, color }: { x: number; y: number; s: number; rows: string[]; color?: string }) => <>{rows.map((r, i) => <T key={i} x={x} y={y + i * s * 1.3} size={s} color={color}>{r}</T>)}</>

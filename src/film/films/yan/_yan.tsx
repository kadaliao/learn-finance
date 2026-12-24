// 衍峡几部片子共用的小道具
import { Actor, C, Layer, Seal, T, clamp, fmt, hash, type FrameCtx } from '../../kit/index.ts'

export const signed = (v: number, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), d)
export const tone = (v: number) => v < 0 ? C.zhusha : v > 0 ? C.shilv : C.mo

/** 茶楼梁上七块空木牌，一块写一个字。flip 是第几块翻到新字（可带小数） */
const PLAQUE = [[635, 157], [758, 148], [885, 139], [1015, 129], [1153, 118], [1290, 108], [1429, 98]].map(([x, y]) => [-32 + x / 1672 * 1664, -18 + y / 941 * 936])
export function Plaques({ from, to, flip }: { from?: string; to: string; flip: number }) {
  return <Layer depth={.8}>{PLAQUE.map(([px, py], i) => {
    const k = clamp(flip - i), ch = k < .5 ? from?.[i] ?? '' : to[i], sx = from?.[i] === to[i] ? 1 : Math.max(.05, Math.abs(1 - 2 * k))
    return <g key={i} transform={`translate(${px} ${py}) scale(${sx} 1)`}><T x={0} y={17} size={46} color="#f3dca4">{ch}</T></g>
  })}</Layer>
}
/** 观众押的那一边：一方「你」印 */
export const You = ({ x, y, size = 74, o }: { x: number; y: number; size?: number; o?: number }) => <g opacity={o}><Seal x={x} y={y} text="你" size={size} rot={-5} /></g>
/** 风雨。slant 是斜多少，0 就是直着下 */
export function Rain({ t, o = 1, n = 70, slant = .35, x = 0, w = 1900 }: { t: number; o?: number; n?: number; slant?: number; x?: number; w?: number }) {
  return <g stroke="#e6efe9" strokeWidth="3" strokeLinecap="round" opacity={o * .5}>{Array.from({ length: n }, (_, i) => {
    const y = (hash(i, 2) * 1100 + t * (900 + hash(i, 1) * 500)) % 1100 - 100, l = 46 + hash(i, 4) * 40
    return <path key={i} d={`M${x + hash(i, 3) * w - y * slant} ${y}l${-l * slant} ${l}`} />
  })}</g>
}
/** 第 i 个街坊：四种路人轮着来 */
export function Passer({ i, ...q }: { c: FrameCtx; i: number; x: number | [number, number, ((t: number) => number)?][]; y: number; h: number; face?: 'L' | 'R'; o?: number }) {
  const k = ((i % 4) + 4) % 4
  return k === 0 ? <Actor {...q} who="nong" pose="wait" /> : k === 1 ? <Actor {...q} who="sao" pose="gossip" /> : k === 2 ? <Actor {...q} who="sheng" pose="peer" /> : <Actor {...q} who="lu" pose="back" />
}

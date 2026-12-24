// 账溪几部片子共用的道具
import { useId, type ReactNode } from 'react'
import { C, hash } from '../../kit/index.ts'

/** 把里面画的东西变成一个颜色的剪影，边缘略虚，像灯照出来的影子 */
export const INK = [44, 26, 16]
export function Tint({ rgb = INK, blur = 1.2, o = .86, children }: { rgb?: number[]; blur?: number; o?: number; children: ReactNode }) {
  const id = useId(), [r, g, b] = rgb.map(v => (v / 255).toFixed(3))
  return <g opacity={o}><filter id={id} colorInterpolationFilters="sRGB" x="-20%" y="-10%" width="140%" height="120%"><feColorMatrix values={`0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 1 0`} /><feGaussianBlur stdDeviation={blur} /></filter><g filter={`url(#${id})`}>{children}</g></g>
}

const DYE = [C.shiqing, C.zhusha, C.shilv, '#b98a3a']
/** 一匹布，h 是厚度。值 5,000 */
export function Bolt({ x, y, w, h, i = 0, o = 1 }: { x: number; y: number; w: number; h: number; i?: number; o?: number }) {
  const off = (hash(i, 3) - .5) * w * .08, X = x - w / 2 + off, col = DYE[i % 4], r = h * .5
  return <g opacity={o}><rect x={X} y={y - h} width={w} height={h} rx={r * .8} fill={col} stroke="#1c120c" strokeWidth={h * .06} /><path d={`M${X + w * .1} ${y - h * .72}H${X + w * .8}M${X + w * .06} ${y - h * .3}H${X + w * .74}`} stroke="#fff" strokeWidth={h * .05} opacity=".22" />
    <path d={`M${X + w * .3} ${y - h}v${h}M${X + w * .34} ${y - h}v${h}`} stroke={C.nijin} strokeWidth={h * .09} opacity=".85" />
    <ellipse cx={X + w - r * .55} cy={y - r} rx={r * .62} ry={r * .94} fill="#ead3a0" stroke="#1c120c" strokeWidth={h * .06} /><path d={`M${X + w - r * .55} ${y - r}m${-r * .3} 0a${r * .3} ${r * .45} 0 1 1 ${r * .34} ${r * .4}`} fill="none" stroke={col} strokeWidth={h * .09} /></g>
}
/** 印花机和缝纫机，合起来 36,000。local 坐标 240×126 */
export function Machines({ x, y, h, w, one }: { x: number; y: number; h: number; w: number; /** 只画印花机 */ one?: boolean }) {
  const wood = '#7b4a28', dark = '#2b170c', brass = '#d3a24a'
  return <g transform={`translate(${x - w / 2} ${y - h}) scale(${w / (one ? 114 : 240)} ${h / 126})`} stroke={dark} strokeWidth="2.6" strokeLinejoin="round">
    <path d="M10 14H22V126H10ZM92 14H104V126H92Z" fill={wood} /><path d="M2 2H112V18H2Z" fill="#8f5a31" /><path d="M6 96H108V108H6Z" fill="#8f5a31" />
    <path d="M52 0H62V58H52Z" fill={brass} /><path d="M52 8l10 5M52 18l10 5M52 28l10 5M52 38l10 5" strokeWidth="2" /><path d="M30 26H84" stroke={brass} strokeWidth="7" strokeLinecap="round" /><path d="M24 56H90V70H24Z" fill="#a56b3b" />
    <path d="M22 80H92V96H22Z" fill={C.shiqing} /><path d="M30 88h8m8 0h8m8 0h8m8 0h8" stroke="#f0dba6" strokeWidth="5" strokeLinecap="round" />
    {!one && <><path d="M124 58H238V70H124Z" fill="#8f5a31" /><path d="M132 70H142V126H132ZM220 70H230V126H220Z" fill={wood} /><path d="M132 114H230" stroke={wood} strokeWidth="7" />
    <circle cx="181" cy="96" r="20" fill="none" stroke={brass} strokeWidth="6" /><path d="M181 76V116M161 96H201" stroke={brass} strokeWidth="3.4" />
    <path d="M140 58V22Q140 6 158 6H204Q222 6 222 24V58H206V32Q206 26 200 26H160Q156 26 156 32V44H148V58Z" fill="#25506e" /><path d="M152 16H208" stroke={brass} strokeWidth="3" /><circle cx="228" cy="24" r="10" fill={brass} /><path d="M126 58q14-14 34-6" stroke={C.zhusha} strokeWidth="6" fill="none" /></>}</g>
}

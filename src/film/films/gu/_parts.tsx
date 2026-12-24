import { useId } from 'react'
import { C, T, fmt, hash, sway, type FrameCtx } from '../../kit/index.ts'
import { artInfo, artUrl } from '../../kit/stage.tsx'

/** 茶楼梁上的木牌，木纹直接取自布景。(x,y) 是牌顶中点。foot 是脚印的浓淡：上一笔在这儿成交 */
export function Plaque({ x, y, w = 140, h = w * 1.36, price, text, size = .315, foot = 0, o = 1, lit = 0, c, tone }: { x: number; y: number; w?: number; h?: number; price?: number; /** 不写价钱，写别的 */ text?: string; size?: number; foot?: number; o?: number; lit?: number; c?: FrameCtx; tone?: string }) {
  const id = useId(), a = artInfo('sets/tea'), sx = 990 / 1672 * a.w, sy = 86 / 941 * a.h, sw = 49 / 1672 * a.w, sh = 92 / 941 * a.h, r = w * .09
  const d = `M${-w / 2} ${h * .13 + r}q0 ${-r} ${r} ${-r}h${w * .1}C${-w * .2} ${h * .02} ${-w * .1} 0 0 0S${w * .2} ${h * .02} ${w / 2 - r - w * .1} ${h * .13}h${w * .1}q${r} 0 ${r} ${r}V${h - r}q0 ${r} ${-r} ${r}H${-w / 2 + r}q${-r} 0 ${-r} ${-r}Z`
  return <g transform={`translate(${x} ${y}) rotate(${c ? sway(c.t, .9, 4.6, hash(Math.round(x))) : 0} 0 ${-w * .5})`} opacity={o}>
    <path d={`M0 ${-w * .5}V${h * .06}`} stroke="#3f2715" strokeWidth={w * .055} /><path d={`M0 ${-w * .5}V${h * .06}`} stroke={C.nijin} strokeWidth={w * .022} strokeDasharray={`${w * .07} ${w * .05}`} />
    <path d={d} transform={`translate(${w * .035} ${w * .045})`} fill="#1a1008" opacity=".45" />
    <clipPath id={id}><path d={d} /></clipPath><g clipPath={`url(#${id})`}><svg x={-w / 2} y={0} width={w} height={h} viewBox={`${sx} ${sy} ${sw} ${sh}`} preserveAspectRatio="none"><image href={artUrl('sets/tea')} width={a.w} height={a.h} /></svg><rect x={-w / 2} width={w} height={h} fill="#3b1f0e" opacity=".34" /></g>
    <path d={d} fill="none" stroke={lit > 0 ? '#f3cf74' : '#c89a55'} strokeWidth={w * (.022 + .022 * lit)} /><circle cy={h * .075} r={w * .03} fill="#241309" />
    {foot > 0 && <Sole x={0} y={h * .75} s={w * .17} o={foot} />}
    {(text !== undefined || price !== undefined) && <T x={0} y={h * (foot > 0 || price !== undefined ? .47 : .6)} size={w * size} color={tone ?? '#f8e7bd'}>{text ?? fmt(price! / 100, 2)}</T>}
  </g>
}
/** 一双鞋印：上一笔成交踩过的地方 */
const SOLE = 'M-9 -26C-15 -10 -8 2 -7 12C-7 24 7 25 8 12C9 0 14 -14 8 -27C4 -36 -5 -35 -9 -26Z'
export const Sole = ({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(14) scale(${s / 26})`} opacity={o}>{([[-17, 7, 1], [17, -9, -1]] as const).map(([dx, dy, f]) => <g key={f} transform={`translate(${dx} ${dy}) scale(${f} 1)`}><path d={SOLE} fill="#f3d9a2" stroke="#2a130a" strokeWidth="2.5" /><path d="M-5 -20L4 -24M-7 -13L7 -17M-6 13L6 13" stroke="#6b3d1c" strokeWidth="3" /></g>)}</g>

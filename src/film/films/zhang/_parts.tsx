// 账溪几部片子共用的道具
import { artUrl } from '../../kit/stage.tsx'
import { useId, type ReactNode } from 'react'
import { C, Clip, Coin, clamp, hash, lerp, type FrameCtx } from '../../kit/index.ts'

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

const WOOD = ['#5b3420', '#6a3e26', '#4e2b1a', '#623823']
export const DARK = '#22110a'
/** 一面木板墙：竖板或横板，带木纹 */
export function Planks({ x, y, w, h, n, seed = 0, tone = 0 }: { x: number; y: number; w: number; h: number; n: number; seed?: number; tone?: number }) {
  const s = h / n
  return <Clip x={x} y={y} w={w} h={h}>{Array.from({ length: n }, (_, i) => <g key={i}><rect x={x} y={y + i * s} width={w} height={s + 1} fill={WOOD[Math.floor(hash(i, seed) * 4)]} />
    {Array.from({ length: 5 }, (_, j) => { const yy = y + (i + .15 + j * .17) * s, a = hash(i * 7 + j, seed) * 14; return <path key={j} d={`M${x} ${yy}C${x + w * .3} ${yy - a} ${x + w * .6} ${yy + a} ${x + w} ${yy - a * .4}`} stroke={j % 2 ? '#7d4d30' : DARK} strokeWidth="2.2" fill="none" opacity=".38" /> })}
    <path d={`M${x} ${y + i * s}H${x + w}`} stroke={DARK} strokeWidth="4" /></g>)}{tone > 0 && <rect x={x} y={y} width={w} height={h} fill="#120804" opacity={tone} />}</Clip>
}
/** 一串铜钱沿着弧线走。from→to，n 枚，t0 起 */
export function March({ c, from, to, t0, n, w = 54, up = 90, gap = .16 }: { c: FrameCtx; from: readonly [number, number]; to: readonly [number, number]; t0: number; n: number; w?: number; up?: number; gap?: number }) {
  return <>{Array.from({ length: n }, (_, i) => { const q = clamp((c.t - t0 - i * gap) / 1.1); return q > 0 && q < 1 && <Coin key={i} x={lerp(from[0], to[0], q)} y={lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * up} w={w} rot={q * 400} /> })}</>
}

/** 一块印着小伞花的布。x 是左边，y 是上边；grid 每隔多少像素压一道格线 */
export function Cloth({ x, y, w, h, grid, tone = 0, o = 1, wave = 0 }: { x: number; y: number; w: number; h: number; grid?: number; tone?: number; o?: number; /** 下摆的飘动，像素 */ wave?: number }) {
  const id = useId(), base = ['#1f5f86', '#bd3a2a', '#8d7a52'][tone] ?? '#1f5f86'
  if (w < 1) return null
  const d = `M${x} ${y}H${x + w}V${y + h}Q${x + w * .75} ${y + h + wave} ${x + w / 2} ${y + h}T${x} ${y + h}Z`
  return <g opacity={o}><pattern id={id} x={x} y={y} width="58" height="62" patternUnits="userSpaceOnUse"><path d="M14 30Q29 6 44 30Q36.5 25 29 30Q21.5 25 14 30ZM29 12v30q0 5 -5 4" fill="none" stroke="#e8c777" strokeWidth="2.6" opacity=".72" /><circle cx="2" cy="56" r="2.6" fill="#e8c777" opacity=".6" /></pattern>
    <path d={d} fill={base} /><path d={d} fill={`url(#${id})`} />
    <path d={`M${x} ${y + 9}H${x + w}M${x} ${y + h - 9}H${x + w}`} stroke={C.nijin} strokeWidth="5" opacity=".9" />
    {grid && Array.from({ length: Math.ceil(w / grid - .001) - 1 }, (_, i) => <path key={i} d={`M${x + (i + 1) * grid} ${y + 3}V${y + h - 3}`} stroke="#f4e4b8" strokeWidth="2.5" strokeDasharray="8 7" opacity=".75" />)}
    <path d={d} fill="none" stroke="#1a1008" strokeWidth="3.5" opacity=".75" /></g>
}
/** 一把裁布剪，刀尖朝上，(x,y) 是刀尖。open 0..1 */
export function Shears({ x, y, h = 300, open = .5, rot = 0 }: { x: number; y: number; h?: number; open?: number; rot?: number }) {
  const k = h / 300, half = (s: number) => <g transform={`translate(0 150) rotate(${s * open * 13}) translate(0 -150)`}><path d={`M0 0Q${s * 20} 70 ${s * 13} 158L${-s * 5} 162Z`} fill={s > 0 ? '#c9d2d0' : '#9fb0b1'} stroke="#1c1a18" strokeWidth="4" strokeLinejoin="round" /><path d={`M${-s * 4} 154Q${-s * 20} 190 ${-s * 26} 214`} stroke="#2b2a2a" strokeWidth="15" fill="none" strokeLinecap="round" /><ellipse cx={-s * 40} cy="252" rx="26" ry="42" fill="none" stroke="#7a2a1c" strokeWidth="15" transform={`rotate(${s * 10} ${-s * 40} 252)`} /></g>
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>{half(-1)}{half(1)}<circle cx="0" cy="152" r="9" fill={C.nijin} stroke="#1c1a18" strokeWidth="3" /></g>
}
/** 雨。t 是雨自己的时间：不走，雨就停在半空 */
export function Rain({ t, n = 150, o = .75, x0 = -100, w = 1800, h = 1000, drop = 0, back }: { t: number; n?: number; o?: number; x0?: number; w?: number; h?: number; /** 0 是雨丝，1 缩成一粒粒珠子 */ drop?: number; /** 细一号，放在远处 */ back?: boolean }) {
  // 分四档粗细，每档合成一条路径：一两百根雨丝分开画，低配机器会掉帧
  const paths = ['', '', '', ''], hi = ['', '', '', ''], size = (b: number) => back ? .55 : .8 + b * .23
  for (let i = 0; i < n; i++) { const b = i % 4, s = size(b), x = x0 + hash(i, 1) * w, y = ((hash(i, 2) * h + t * 1050 * s) % h + h) % h - 60, L = lerp(46 * s, 5, drop); paths[b] += `M${x.toFixed(1)} ${y.toFixed(1)}l${(-L * .12).toFixed(1)} ${(-L).toFixed(1)}`; if (drop > .5) hi[b] += `M${(x - 1.5).toFixed(1)} ${(y - L * .6).toFixed(1)}h.1` }
  return <g opacity={o} strokeLinecap="round">{paths.map((d, b) => <g key={b}><path d={d} fill="none" stroke="#eaf3f0" strokeWidth={lerp(3, 8, drop) * size(b)} opacity={.55 + b * .13} />{hi[b] && <path d={hi[b]} fill="none" stroke="#fff" strokeWidth={4 * size(b)} opacity={drop} />}</g>)}</g>
}
/** 提灯，(x,y) 是提手 */
export function Lantern({ x, y, h = 130, glow = 1, rot = 0 }: { x: number; y: number; h?: number; glow?: number; rot?: number }) {
  const id = useId(), k = h / 130
  return <g><radialGradient id={id}><stop offset="0" stopColor="#ffe9b0" stopOpacity=".75" /><stop offset=".35" stopColor="#ffd98a" stopOpacity=".3" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient><circle cx={x} cy={y + 80 * k} r={300 * k} fill={`url(#${id})`} opacity={glow} />
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} stroke="#3a1a0c" strokeWidth="3"><path d="M0 0V34" stroke="#5a3318" strokeWidth="5" /><path d="M-24 34H24V44H-24ZM-24 110H24V120H-24Z" fill="#7b4a28" /><ellipse cx="0" cy="77" rx="42" ry="35" fill="#e9613a" /><ellipse cx="0" cy="77" rx="22" ry="35" fill="#ffc163" stroke="#b5402a" /><path d="M0 120v26" stroke={C.zhusha} strokeWidth="6" /></g></g>
}
/** 一捆没解绳的伞，竖着，中心在原点，高约 340 */
export const Bundle = ({ n = 7 }: { n?: number }) => <g>{Array.from({ length: n }, (_, i) => <image key={i} href={artUrl('props/umbrella-shut')} x={-70 + i * 18} y={-190 + hash(i, 2) * 20} width={62} height={338} />)}<path d={`M-66 -30H${n * 18 - 34}M-66 30H${n * 18 - 34}`} stroke="#d8ae56" strokeWidth="13" /></g>

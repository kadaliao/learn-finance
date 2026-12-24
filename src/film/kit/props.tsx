import { memo, useId, type ReactNode } from 'react'
import type { FrameCtx } from '../types.ts'
import { T, VT, artInfo, artUrl, useEnv } from './stage.tsx'
import { Actor, Shadow, spot, type Folk, type PoseOf, type Who } from './actor.tsx'
import { Clip } from './brush.tsx'
import { C, E, clamp, hash, lerp, ramp, sway } from './time.ts'

export type PropName = 'coin' | 'coin-flat' | 'string' | 'heap' | 'slip' | 'ledger' | 'abacus' | 'board' | 'umbrella' | 'umbrella-red' | 'umbrella-shut' | 'chest' | 'jar' | 'sack' | 'scale-post' | 'scale-beam' | 'scale-pan' | 'scroll'
  | 'boat' | 'ship' | 'skiff' | 'crane-up' | 'crane-down' | 'pavilion' | 'village' | 'tower' | 'bridge' | 'pine' | 'pines' | 'grove' | 'trees' | 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7' | 'm8'
interface PropProps { name: PropName; x: number; y: number; /** 宽或高给一个就行 */ w?: number; h?: number; rot?: number; flip?: boolean; o?: number; /** (x,y) 是中心还是底边中点。默认 base：东西是放在地上的 */ anchor?: 'base' | 'center' | 'top'; shadow?: boolean }
/** 画好的器物和点景，名字见 PropName */
export function Prop({ name, x, y, w, h, rot = 0, flip, o, anchor = 'base', shadow }: PropProps) {
  const a = artInfo('props/' + name), W = w ?? (h ?? 200) * a.w / a.h, H = h ?? W * a.h / a.w
  return <g opacity={o}>{shadow && <Shadow x={x} y={y - 2} rx={W * .5} />}<image href={artUrl('props/' + name)} x={-W / 2} y={anchor === 'base' ? -H : anchor === 'top' ? 0 : -H / 2} width={W} height={H} transform={`translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${flip ? ' scale(-1 1)' : ''}`} /></g>
}
export const propH = (name: PropName, w: number) => { const a = artInfo('props/' + name); return w * a.h / a.w }

/* —— 钱 —— 一枚代表多少由你定，数量必须来自数值 */
const FLAT = .105 // 每枚钱叠上去高多少（相对宽度）
const StackBody = memo(({ n, w, seed }: { n: number; w: number; seed: number }) => {
  const a = artInfo('props/coin-flat'), h = w * a.h / a.w, href = artUrl('props/coin-flat')
  return <>{Array.from({ length: n }, (_, i) => <image key={i} href={href} x={-w / 2 + (hash(i, seed) - .5) * w * .07} y={-h - i * w * FLAT} width={w} height={h} />)}</>
})
/** 一摞钱，底在 (x,y)。n 可以带小数：不足一枚的画成半透明；drop 时画成正在从上面落下来（只在数目一直在涨时用） */
export function Stack({ x, y, n, w = 90, seed = 1, shadow = true, gap, drop }: { x: number; y: number; n: number; w?: number; seed?: number; shadow?: boolean; drop?: boolean; /** 压扁厚度，钱太多时用，默认每枚 .105w */ gap?: number }) {
  const m = Math.floor(n + 1e-6), f = n - m, a = artInfo('props/coin-flat'), h = w * a.h / a.w, sy = gap === undefined ? 1 : gap / (w * FLAT)
  if (n <= 0) return null
  return <g>{shadow && <Shadow x={x} y={y - h * .22} rx={w * .56} />}
    {sy === 1 ? <g transform={`translate(${x} ${y})`}><StackBody n={m} w={w} seed={seed} /></g>
      : <g>{Array.from({ length: m }, (_, i) => <image key={i} href={artUrl('props/coin-flat')} x={x - w / 2 + (hash(i, seed) - .5) * w * .07} y={y - h - i * gap!} width={w} height={h} />)}</g>}
    {f > .02 && <image href={artUrl('props/coin-flat')} x={x - w / 2} y={y - h - m * w * FLAT * sy - (drop ? (1 - E.in(f)) * w * 1.6 : 0)} width={w} height={h} opacity={drop ? clamp(f * 3) : f * .8} />}</g>
}
/** 一摞 n 枚有多高 */
export const stackH = (n: number, w = 90, gap?: number) => { const a = artInfo('props/coin-flat'); return w * a.h / a.w + Math.max(0, n - 1) * (gap ?? w * FLAT) }
/** 一堆钱：排成前后几排的许多摞，越靠中间越高。小数同 Stack */
export function Pile({ x, y, n, w = 90, per = 12, cols = 5, drop }: { x: number; y: number; n: number; w?: number; drop?: boolean; /** 每摞最多几枚 */ per?: number; /** 前排几摞 */ cols?: number }) {
  if (n <= 0) return null
  // 位置：从中间往两边、从后往前。先定好全部座位，再按同一顺序往上码
  const need = Math.max(1, Math.ceil(n / per)), seats: { x: number; y: number; z: number; s: number }[] = []
  for (let r = 0, s = 0; s < need; r++) for (let i = 0; i < Math.max(1, cols - r % 2) && s < need; i++, s++) {
    const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2), odd = (cols - r % 2) % 2 === 0 ? .5 : 0
    seats.push({ x: (k + odd) * w * 1.02, y: -r * w * .3, z: r, s })
  }
  const left = n
  // 每摞的目标高度：中间的高
  const cap = (q: { x: number; s: number }) => per * (1 - .1 * Math.abs(q.x) / w)
  const tot = seats.reduce((a, q) => a + cap(q), 0), whole = Math.floor(left + 1e-6), h = seats.map(q => Math.floor(cap(q) / tot * whole)); let rest = whole - h.reduce((a, b) => a + b, 0)
  for (let i = 0; rest > 0; i = (i + 1) % h.length, rest--) h[i]++
  const f = left - whole
  return <g>{seats.map((q, i) => ({ ...q, n: h[i] + (i === 0 ? f : 0) })).sort((a, b) => b.z - a.z || Math.abs(b.x) - Math.abs(a.x)).map(q => <Stack key={q.s} x={x + q.x} y={y + q.y} n={q.n} w={w} seed={q.s + 1} drop={drop} />)}</g>
}
/** 从天上撒下来的一把钱：t0 开始，n 枚，落到 y 附近 */
export function CoinRain({ c, from, x, y, n = 14, w = 60, spread = 300, d = 1 }: { c: FrameCtx; from: number; x: number; y: number; n?: number; w?: number; spread?: number; d?: number }) {
  return <>{Array.from({ length: n }, (_, i) => { const t0 = from + hash(i, 2) * d, q = clamp((c.t - t0) / .7); if (q <= 0) return null
    const X = x + (hash(i, 3) - .5) * spread, Y = lerp(-80, y + (hash(i, 5) - .5) * 26, E.drop(q))
    return <Prop key={i} name={q < .8 ? 'coin' : 'coin-flat'} anchor="center" x={X} y={Y} w={w} rot={q < .8 ? q * 500 * (hash(i, 7) - .5) : 0} /> })}</>
}

/* —— 纸 —— */
/** 一张契纸，上面竖排几列字（从右往左）。chars 控制写到第几个字，做「写上去」 */
export function Slip({ x, y, h = 560, cols = [], size = 46, rot = 0, chars, children, top = .13 }: { x: number; y: number; h?: number; cols?: (string | { text: string; size?: number; color?: string; o?: number })[]; size?: number; rot?: number; chars?: number; children?: ReactNode; /** 字从纸的几成高处写起 */ top?: number }) {
  const a = artInfo('props/slip'), w = h * a.w / a.h; let used = 0
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x={-w / 2 + 10} y={-h / 2 + 12} width={w} height={h} fill="#1a1008" opacity=".22" /><Prop name="slip" x={0} y={0} h={h} anchor="center" />
    {cols.map((c, i) => { const o = typeof c === 'string' ? { text: c } : c, s = o.size ?? size, k = chars === undefined ? Infinity : chars - used; used += o.text.length
      return <VT key={i} x={(cols.length - 1) / 2 * size * 1.6 - i * size * 1.6} y={-h / 2 + h * top + s * .5} text={o.text} size={s} color={o.color} o={o.o} chars={k} /> })}{children}</g>
}
/** 告示牌 */
export function Board({ x, y, h = 420, lines, size = 48, color }: { x: number; y: number; h?: number; lines: string[]; size?: number; color?: string }) {
  return <g><Prop name="board" x={x} y={y} h={h} shadow />{lines.map((s, i) => <T key={i} x={x} y={y - h * .635 + (i - (lines.length - 1) / 2) * size * 1.3 + size * .35} size={size} color={color}>{s}</T>)}</g>
}
/** 摊开的账册。rows 是 [左页, 右页] 的若干行，show 到第几行（可带小数） */
export function Ledger({ x, y, w = 760, rows, size = 38, show = Infinity, rot = 0 }: { x: number; y: number; w?: number; rows: [ReactNode, ReactNode][]; size?: number; show?: number; rot?: number }) {
  const h = propH('ledger', w), top = y - h * .3, step = Math.min(size * 1.75, h * .7 / Math.max(rows.length, 1))
  return <g transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}><Prop name="ledger" x={x} y={y} w={w} anchor="center" />
    {rows.map(([l, r], i) => { const o = clamp(show - i); return o <= 0 ? null : <g key={i} opacity={o}><T x={x - w * .25} y={top + i * step + size * .4} size={size}>{l}</T><T x={x + w * .24} y={top + i * step + size * .4} size={size}>{r}</T></g> })}</g>
}
/** 展开的手卷，当图表和公式的底板。open 0..1 从中间往两边展开；children 用舞台坐标，画在绢面上 */
/** 画轴里能放心写字的范围（躲开轴杆和绫边）。写在里面的字、刻度、公式都不要越过它 */
export function scrollInner({ x, y, w = 1300, h = 560 }: { x: number; y: number; w?: number; h?: number }) {
  const a = artInfo('props/scroll'), half = w / 2 - a.w * .042 * (h / a.h) - 30
  return { x0: x - half, x1: x + half, y0: y - h * .29, y1: y + h * .31, w: half * 2, h: h * .6 }
}
export function Scroll({ x, y, w = 1300, h = 560, open = 1, children }: { x: number; y: number; w?: number; h?: number; open?: number; children?: ReactNode }) {
  const a = artInfo('props/scroll'), rod = a.w * .042, rh = h, rw = rod * (rh / a.h), full = w - rw * 2, cw = full * clamp(open), l = x - cw / 2, href = artUrl('props/scroll')
  const top = y - h / 2, slice = (key: string, sx: number, sw: number, X: number, W: number) => W > 0 && <svg key={key} x={X} y={top} width={W} height={rh} viewBox={`${sx} 0 ${sw} ${a.h}`} preserveAspectRatio="none"><image href={href} width={a.w} height={a.h} /></svg>
  return <g><rect x={l + 8} y={top + rh * .12 + 16} width={cw} height={rh * .8} fill="#1a1008" opacity=".25" />
    {slice('m', rod + 6, a.w - rod * 2 - 12, l, cw)}
    <Clip x={l} y={top} w={cw} h={rh}>{children}</Clip>
    {slice('l', 0, rod, l - rw + 2, rw)}{slice('r', a.w - rod, rod, l + cw - 2, rw)}</g>
}
/** 朱砂印。at 是盖下去的时刻；不给就是已经盖好 */
export function Seal({ c, at, x, y, text, size = 120, rot = -4, color = C.zhusha }: { c?: FrameCtx; at?: number; x: number; y: number; /** 1、2 或 4 个字，右起竖读 */ text: string; size?: number; rot?: number; color?: string }) {
  const k = c && at !== undefined ? ramp(c.t, at, at + .22, E.in) : 1; if (k <= 0) return null
  const ch = [...text], two = ch.length <= 2, s = size, cw = two ? s * .62 : s, f = two && ch.length === 2 ? s * .46 : ch.length === 1 ? s * .7 : s * .42, z = 1 + (1 - k) * 1.4
  const pos: [number, number][] = ch.length === 1 ? [[0, 0]] : two ? [[0, -s * .23], [0, s * .23]] : [[s * .22, -s * .22], [s * .22, s * .22], [-s * .22, -s * .22], [-s * .22, s * .22]]
  const W = ch.length === 1 ? s : cw, e = (i: number) => (hash(i, 9) - .5) * s * .035
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${z})`} opacity={k}>
    <path d={`M${-W / 2 + e(1)} ${-s / 2 + e(2)}L${W / 2 + e(3)} ${-s / 2 + e(4)}L${W / 2 + e(5)} ${s / 2 + e(6)}L${-W / 2 + e(7)} ${s / 2 + e(8)}Z`} fill={color} stroke={color} strokeWidth={s * .03} strokeLinejoin="round" />
    <rect x={-W / 2 + s * .045} y={-s / 2 + s * .045} width={W - s * .09} height={s * .91} fill="none" stroke="#f3dfc0" strokeWidth={s * .018} />
    {pos.map(([px, py], i) => <T key={i} x={px} y={py + f * .36} size={f} color="#f6e6c8">{ch[i]}</T>)}</g>
}
/** 一张小纸签，写一两个词，可带一根线指向 to */
export function Tag({ x, y, children, size = 38, w, to, color = C.mo, bg = '#f0e0b8', o }: { x: number; y: number; children: string; size?: number; w?: number; to?: readonly [number, number]; color?: string; bg?: string; o?: number }) {
  const W = w ?? [...children].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 1.03 : .56), 0) * size + size * .9, H = size * 1.62
  return <g opacity={o}>{to && <><path d={`M${x} ${y}L${to[0]} ${to[1]}`} stroke={color} strokeWidth="3" /><circle cx={to[0]} cy={to[1]} r="7" fill={color} /></>}
    <path d={`M${x - W / 2 + 2} ${y - H / 2}L${x + W / 2 - 1} ${y - H / 2 + 2}L${x + W / 2 + 1} ${y + H / 2 - 1}L${x - W / 2} ${y + H / 2 + 1}Z`} fill={bg} stroke={color} strokeWidth="2.5" /><T x={x} y={y + size * .36} size={size} color={color}>{children}</T></g>
}

/** 圆框里的半身像：谁欠谁、谁给谁钱的关系图上用。(x,y) 是圆心 */
export function Face<W extends Who | Folk>({ c, who, pose, x, y, r = 90, face, ring = C.nijin, name, o }: { c: FrameCtx; who: W; pose: PoseOf<W>; x: number; y: number; r?: number; face?: 'L' | 'R'; /** 框的颜色 */ ring?: string; /** 框下的名签 */ name?: string; o?: number }) {
  const id = useId(), h = r * 5.6, [hx, hy] = spot(who, pose, 'head', { x: 0, y: 0, h, face, real: true })
  return <g opacity={o}><clipPath id={id}><circle cx={x} cy={y} r={r} /></clipPath><circle cx={x + 5} cy={y + 9} r={r + 7} fill="#1a1008" opacity=".3" /><circle cx={x} cy={y} r={r} fill="#d9c08a" />
    <g clipPath={`url(#${id})`}><Actor c={c} who={who} pose={pose} x={x - hx} y={y - hy + r * .06} h={h} real face={face} shadow={false} /></g>
    <circle cx={x} cy={y} r={r + 3} fill="none" stroke={C.zhe} strokeWidth="13" /><circle cx={x} cy={y} r={r + 3} fill="none" stroke={ring} strokeWidth="7" />
    {name && <Tag x={x} y={y + r + 12} size={36}>{name}</Tag>}</g>
}

/* —— 雨 —— */
/** 风雨，铺满一块地方。slant 是斜多少，0 直着下；只下一角就给 x、w、h */
export function Rain({ c, o = .5, n = 80, slant = .2, x = -60, w = 1900, h = 900 }: { c: FrameCtx; o?: number; n?: number; slant?: number; x?: number; w?: number; h?: number }) {
  const { reduced } = useEnv(), t = reduced ? 0 : c.t, H = h + 120
  return <g stroke="#e6efe9" strokeWidth="3" strokeLinecap="round" opacity={o}>{Array.from({ length: n }, (_, i) => { const y = (hash(i, 2) * H + t * (900 + hash(i, 1) * 500)) % H - 100, l = Math.min(46 + hash(i, 4) * 40, h - y); return l > 4 && <path key={i} d={`M${x + hash(i, 3) * w - y * slant} ${y}l${-l * slant} ${l}`} /> })}</g>
}
/** 一滴钱：水滴中间有方孔。一滴代表多少由你定。(x,y) 是水滴中心 */
export const Drip = ({ x, y, s = 40, o, color = C.shiqing }: { x: number; y: number; s?: number; o?: number; color?: string }) => <g transform={`translate(${x} ${y}) scale(${s / 40})`} opacity={o}>
  <path d="M0 -26C4 -12 15 -3 15 9A15 15 0 0 1 -15 9C-15 -3 -4 -12 0 -26Z" fill={color} stroke="#e9dcb4" strokeWidth="2.5" /><rect x="-4.5" y="4.5" width="9" height="9" fill="#f0e0b8" /></g>
/** 落地溅开的一圈，p 0..1 */
export const Splash = ({ x, y, p, r = 26 }: { x: number; y: number; p: number; r?: number }) => p > 0 && p < 1 ? <g fill="none" stroke="#e6efe6" strokeWidth="3" opacity={1 - p}><ellipse cx={x} cy={y} rx={6 + r * p} ry={2 + r * .3 * p} /><path d={`M${x - 10 - 14 * p} ${y - 10 - 18 * p}l-4 -7M${x + 10 + 14 * p} ${y - 10 - 18 * p}l4 -7`} /></g> : null

/* —— 秤、伞、水、船 —— */
interface ScaleAt { x: number; y: number; h?: number; l?: number; r?: number; /** 秤有多灵敏，默认 1；两边只差几个百分点也想看出歪，写 10–25 */ keen?: number }
function scaleGeo({ x, y, h = 560, l = 1, r = 1, keen = 1 }: ScaleAt) {
  const pa = artInfo('props/scale-post'), ba = artInfo('props/scale-beam'), k = h / pa.h, post = pa.w * k, bw = h * 1.5, bh = bw * ba.h / ba.w, tilt = clamp((r - l) / Math.max(1e-9, Math.abs(l) + Math.abs(r)) * keen, -1, 1) * 15
  const py = y - h + h * .035, rad = tilt * Math.PI / 180, arm = bw * .487, drop = bh * .5, pan = h * .62
  const end = (s: number) => [x + Math.cos(rad) * arm * s - Math.sin(rad) * drop, py + Math.sin(rad) * arm * s + Math.cos(rad) * drop + bh * .28] as const
  return { post, bw, bh, tilt, py, pan, end }
}
/** 两个盘心在舞台上的位置：数字、箭头要跟着盘子走时用。参数和 Scale 写一样的 */
export function scalePans(p: ScaleAt): { l: [number, number]; r: [number, number] } { const g = scaleGeo(p), at = (s: number): [number, number] => { const [a, b] = g.end(s); return [a, b + g.pan * .9] }; return { l: at(-1), r: at(1) } }
/** 天平。l、r 是两边的重量，自己歪；children 位置用 left/right 给，画在盘心（局部坐标，盘面是 y=0） */
export function Scale({ x, y, h = 560, l = 1, r = 1, keen, left, right }: ScaleAt & { left?: ReactNode; right?: ReactNode }) {
  const { post, bw, bh, tilt, py, pan, end } = scaleGeo({ x, y, h, l, r, keen }), pn = artInfo('props/scale-pan'), pw = pan * pn.w / pn.h
  return <g><Shadow x={x} y={y - 3} rx={post * .5} /><Prop name="scale-post" x={x} y={y} h={h} />
    <image href={artUrl('props/scale-beam')} x={-bw / 2} y={-bh * .16} width={bw} height={bh} transform={`translate(${x} ${py}) rotate(${tilt})`} />
    {([[-1, left], [1, right]] as const).map(([s, kid]) => { const [ex, ey] = end(s); return <g key={s} transform={`translate(${ex} ${ey})`}><image href={artUrl('props/scale-pan')} x={-pw / 2} y={-4} width={pw} height={pan} /><g transform={`translate(0 ${pan * .9})`}>{kid}</g></g> })}</g>
}
/** 油纸伞。open 0..1 撑开；(x,y) 是伞柄末端。立在地上的大伞：写 stand，(x,y) 就是地面，伞柄离地 stand 高，下面接一截竹竿 */
export function Umbrella({ x, y, h = 360, open = 1, red, rot = 0, o, stand }: { x: number; y: number; h?: number; open?: number; red?: boolean; rot?: number; o?: number; stand?: number }) {
  if (stand !== undefined) return <g transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} opacity={o}><path d={`M${x - 8} ${y - stand - 24}V${y}h16V${y - stand - 24}Z`} fill="#c9a05a" stroke={C.zhe} strokeWidth="3" /><Umbrella x={x} y={y - stand} h={h} open={open} red={red} /></g>
  const n = red ? 'umbrella-red' : 'umbrella', a = artInfo('props/' + n), k = E.back(clamp(open)), W = h * a.w / a.h
  return <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>{open < .12 ? <Prop name="umbrella-shut" x={0} y={0} h={h * 1.04} />
    : <image href={artUrl('props/' + n)} x={-W / 2} y={-h} width={W} height={h} transform={`scale(${lerp(.18, 1, k)} ${lerp(1.06, 1, k)})`} />}</g>
}
const wavy = (x: number, w: number, y: number, t: number, amp: number, n = 24) => Array.from({ length: n + 1 }, (_, i) => `${(x + w * i / n).toFixed(1)} ${(y + Math.sin(i * .9 + t * 2.1) * amp + Math.sin(i * .37 - t * 1.3) * amp * .7).toFixed(1)}`).join('L')
/** 一池水：石砌的池子剖面，level 0..1 是水位。(x,y) 是池底左角，w×h 是池内尺寸 */
export function Pool({ c, x, y, w, h, level, color = '#2f7f8f', label, inflow = 0, outflow = 0 }: { c: FrameCtx; x: number; y: number; w: number; h: number; level: number; color?: string; label?: ReactNode; /** 从左上角灌进来的水流粗细（像素） */ inflow?: number; /** 从右下角漏出去的水流粗细 */ outflow?: number }) {
  const { reduced } = useEnv(), t = reduced ? 0 : c.t, top = y - h * clamp(level, 0, 1.04), b = 26, rows = Math.ceil((h + b) / 30)
  return <g>
    {inflow > .5 && <path d={`M${x - 70} ${y - h - 56}Q${x + 44} ${y - h - 60} ${x + 52} ${top + 8}`} fill="none" stroke="#8fc7c9" strokeWidth={inflow} strokeLinecap="round" />}
    {inflow > .5 && <path d={`M${x - 70} ${y - h - 56}Q${x + 44} ${y - h - 60} ${x + 52} ${top + 8}`} fill="none" stroke="#f2f7ef" strokeWidth={inflow * .3} strokeDasharray="26 18" strokeDashoffset={-t * 260} />}
    {level > .004 && <><path d={`M${wavy(x, w, top, t, 3.5)}L${x + w} ${y}L${x} ${y}Z`} fill={color} opacity=".93" />
      {Array.from({ length: 5 }, (_, i) => top + 22 + i * 34).filter(q => q < y - 12).map((q, i) => <path key={i} d={`M${wavy(x + 14 + i * 9, w - 50 - i * 12, q, t + i, 2.4)}`} fill="none" stroke="#cfe6dc" strokeWidth="2.5" opacity={.34 - i * .05} />)}
      <path d={`M${wavy(x, w, top, t, 3.5)}`} fill="none" stroke={C.nijin} strokeWidth="5" /></>}
    <path d={`M${x - b} ${y - h - 12}H${x}V${y}H${x + w}V${y - h - 12}H${x + w + b}V${y + b}H${x - b}Z`} fill="#8c7352" stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" />
    <g stroke={C.zhe} strokeWidth="2.5" opacity=".55">{Array.from({ length: rows }, (_, i) => <path key={i} d={`M${x - b} ${y - i * 30 + 2}h${b}M${x + w} ${y - i * 30 + 2}h${b}`} />)}{Array.from({ length: Math.floor(w / 64) }, (_, i) => <path key={i} d={`M${x + 32 + i * 64} ${y}v${b}`} />)}</g>
    {outflow > .5 && <><path d={`M${x + w + b - 2} ${y - 12}q34 0 40 60`} fill="none" stroke="#8fc7c9" strokeWidth={outflow} strokeLinecap="round" /><path d={`M${x + w + b - 2} ${y - 12}q34 0 40 60`} fill="none" stroke="#f2f7ef" strokeWidth={outflow * .3} strokeDasharray="18 14" strokeDashoffset={-t * 200} /></>}
    {label && <g transform={`translate(${x + w / 2} ${Math.max(top + 58, y - h + 58)})`}>{label}</g>}</g>
}
/** 一条河道：d 是 path。p 0..1 是水头流到哪；没水的部分是干河床 */
export function Flow({ c, d, p = 1, w = 22, bed = true, color = '#2f8f9b' }: { c: FrameCtx; d: string; p?: number; w?: number; bed?: boolean; color?: string }) {
  const { reduced } = useEnv(), q = clamp(p)
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">{bed && <><path d={d} stroke="#6b4526" strokeWidth={w + 8} opacity=".75" /><path d={d} stroke="#b98a56" strokeWidth={w * .8} opacity=".8" /></>}
    {q > 0 && <><path d={d} pathLength={1} stroke={color} strokeWidth={w} strokeDasharray={`${q} 2`} /><path d={d} pathLength={1} stroke={C.nijin} strokeWidth={w * .36} strokeDasharray={`${q} 2`} />
      {q > .06 && <path d={d} pathLength={100} stroke="#fdf3d0" strokeWidth={w * .16} strokeDasharray={dashes(q * 100, reduced ? 0 : c.t * 9)} />}</>}</g>
}
/** 河上流动的光点：在 0..end 内的虚线，随 off 往前走 */
function dashes(end: number, off: number) { const out: number[] = []; const o = off % 7; let x = o - 7, pos = 0
  for (; x < end; x += 7) { const a = Math.max(0, x), b = Math.min(end, x + 2.4); if (b <= a) continue; out.push(out.length ? a - pos : 0, ...(out.length ? [] : [a]), b - a); pos = b }
  return [...out, 300].map(v => v.toFixed(2)).join(' ') }
/** 船：自己随水起伏。x 给关键帧的值就能开。children 是站在船上的人、装的货：用舞台坐标，画在船身后面（船舷挡住腿），跟着船一起晃。
 *  ship 的船头甲板约在 (x+w*.33, y-w*.12)，skiff 的舱里约在 (x, y-w*.1) */
export function Boat({ c, x, y, w = 260, kind = 'boat', flip, wake = true, tilt = 0, children }: { children?: ReactNode; c: FrameCtx; x: number; y: number; w?: number; kind?: 'boat' | 'ship' | 'skiff'; flip?: boolean; wake?: boolean; tilt?: number }) {
  const { reduced } = useEnv(), t = reduced ? 0 : c.t, bob = sway(t, w * .012, 3.1), rot = sway(t, 1.3, 4.3, .3) + tilt
  return <g>{children && <g transform={`translate(0 ${bob}) rotate(${rot} ${x} ${y})`}>{children}</g>}{wake && <g fill="none" stroke="#f0e6c4" strokeWidth="3" strokeLinecap="round" opacity=".6">{[0, 1, 2].map(i => <path key={i} d={`M${x - w * (.5 - i * .06)} ${y + 4 + i * 9}q${w * .25} ${6 + Math.sin(t * 2 + i) * 2} ${w * (1 - i * .12)} 0`} />)}</g>}
    <Prop name={kind} x={x} y={y + bob} w={w} rot={rot} flip={flip} /></g>
}
/** 泉眼：铜钱似的圆井，water 0..1 是满了多少 */
export function Spring({ c, x, y, r = 46, water = 0, label, side = 'right', size = 38 }: { c: FrameCtx; x: number; y: number; r?: number; water?: number; label?: string; side?: 'left' | 'right' | 'below'; size?: number }) {
  const { reduced } = useEnv(), q = clamp(water), t = reduced ? 0 : c.t
  return <g><ellipse cx={x} cy={y} rx={r} ry={r * .5} fill={q > .02 ? '#0f3f4d' : '#5a3a20'} stroke={C.zhe} strokeWidth="4" /><ellipse cx={x} cy={y} rx={r * 1.18} ry={r * .62} fill="none" stroke={q > .5 ? C.nijin : '#a98254'} strokeWidth="9" />
    {q > .02 && <><ellipse cx={x} cy={y} rx={r * .92 * q} ry={r * .45 * q} fill="#4fb0ae" />{[0, .5].map(o => { const k = (t * .55 + o) % 1; return <ellipse key={o} cx={x} cy={y} rx={r * .9 * k * q} ry={r * .44 * k * q} fill="none" stroke="#f7efcf" strokeWidth="3" opacity={(1 - k) * .9} /> })}</>}
    {label && <T x={side === 'below' ? x : side === 'right' ? x + r * 1.4 + 14 : x - r * 1.4 - 14} y={side === 'below' ? y + r * .62 + size + 8 : y + size * .36} anchor={side === 'below' ? 'middle' : side === 'right' ? 'start' : 'end'} size={size} halo color={q > .5 ? C.touqing : C.zhe}>{label}</T>}</g>
}

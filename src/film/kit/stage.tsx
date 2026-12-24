import { createContext, use, type ReactNode } from 'react'
import type { FrameCtx } from '../types.ts'
import { ART, type ArtInfo, type ArtKey } from './art.gen.ts'
import { C, E, clamp, ramp, track, type Ease } from './time.ts'

/** 引擎给的环境：是否减少动态、公式用的 HTML 覆盖层 */
export interface FilmEnv { reduced: boolean; overlay: HTMLElement | null; scale: number }
export const EnvCtx = createContext<FilmEnv>({ reduced: false, overlay: null, scale: 1 })
export const useEnv = () => use(EnvCtx)

/** 预载时打开，记下画过哪些图（src/film/pics.tsx） */
export const artLog: { on?: Set<string> } = {}
export const artUrl = (k: string) => { artLog.on?.add(k); return `${import.meta.env.BASE_URL}art/${k}.webp` }
export const artInfo = (k: string): ArtInfo => (ART as Record<string, ArtInfo>)[k] ?? { w: 100, h: 100 }
export const hasArt = (k: string): k is ArtKey => k in ART

interface View { x: number; y: number; z: number }
const CamCtx = createContext<View>({ x: 800, y: 450, z: 1 })
const place = (v: View, d: number) => { const z = 1 + (v.z - 1) * d; return { z, x: 800 + (v.x - 800) * d, y: 450 + (v.y - 450) * d } }

export type CamKey = [t: number, x: number, y: number, zoom: number, ease?: Ease]
/** 镜头：path 是 [秒, 看向 x, 看向 y, 放大倍数]。默认 [0,800,450,1]。减少动态时直接停在每段的终点。
 *  直接放在里面的东西算 depth 1；想要前后层视差就包 <Layer depth>；Backdrop 自带 depth。 */
export function Cam({ c, path, children }: { c: FrameCtx; path: CamKey[]; children: ReactNode }) {
  const { reduced } = useEnv()
  let t = c.t
  if (reduced) t = path.find(k => k[0] >= t)?.[0] ?? path[path.length - 1][0]
  const f = (i: 1 | 2 | 3) => track(t, path.map(k => [k[0], k[i], k[4]]))
  const v = { x: f(1), y: f(2), z: f(3) }
  return <CamCtx value={v}><Layer depth={1}>{children}</Layer></CamCtx>
}
const InLayer = createContext<number | undefined>(undefined)
/** 视差层。depth < 1 在远处（动得少），> 1 在近处（动得多） */
export function Layer({ depth, children }: { depth: number; children: ReactNode }) {
  const v = use(CamCtx), outer = use(InLayer), b = place(v, depth)
  // 已经在某层里：先抵消外层再套自己的
  const undo = outer === undefined ? '' : (() => { const a = place(v, outer); return `translate(${a.x} ${a.y}) scale(${1 / a.z}) translate(-800 -450) ` })()
  return <InLayer value={depth}><g transform={`${undo}translate(800 450) scale(${b.z}) translate(${-b.x} ${-b.y})`}>{children}</g></InLayer>
}

type SetName = 'shop' | 'bank' | 'tea' | 'market' | 'river' | 'study' | 'silk'
type SceneName = 'cover' | 'shi' | 'zhang' | 'heng' | 'zhai' | 'gu' | 'si' | 'yan' | 'hai' | 'sea'
interface BackdropProps {
  /** 室内外布景，16:9 */ set?: SetName
  /** 画卷。cover 是 3:2，其余是 3:1 的长卷，用 pan 横移 */ scene?: SceneName
  /** 长卷的横向位置 0..1（0 最左，1 最右） */ pan?: number
  /** 长卷竖向位置 0..1，只对 cover 或 zoom>1 有用 */ tilt?: number
  /** 画本身再放大几倍（≥1） */ zoom?: number
  /** 0..1 压暗，图形演示时用 .35–.6 */ dim?: number
  /** 0..1 虚焦，人物近景时用 1 */ soft?: number
  /** 0..1 枯荣：0 是青绿，1 是赭色荒山。只有画卷有 */ dry?: number
  /** 压暗用的颜色，默认墨青 */ shade?: string
  depth?: number
}
/** 布景。无论镜头怎么走，画边都不会露出来 */
export function Backdrop({ set, scene, pan = .5, tilt = .5, zoom = 1, dim = 0, soft = 0, dry = 0, shade = '#0b2233', depth = .8 }: BackdropProps) {
  const v = use(CamCtx), key = scene ? `scenes/${scene}` : `sets/${set ?? 'silk'}`, a = artInfo(key)
  const k = Math.max(1600 / a.w, 900 / a.h) * 1.04 * zoom, cam = place(v, depth), s = k * cam.z, w = a.w * s, h = a.h * s
  const slackX = a.w * k - 1600, slackY = a.h * k - 900, left = -slackX * (scene ? pan : .5), top = -slackY * tilt
  const x = clamp(800 + (left - cam.x) * cam.z, 1600 - w, 0), y = clamp(450 + (top - cam.y) * cam.z, 900 - h, 0)
  const undo = use(InLayer), o = place(v, undo ?? 0), im = (href: string, op = 1) => op > .003 && <image href={artUrl(href)} x={x} y={y} width={w} height={h} opacity={op} preserveAspectRatio="none" />
  return <g transform={undo === undefined ? undefined : `translate(${o.x} ${o.y}) scale(${1 / o.z}) translate(-800 -450)`}>
    {(soft < 1 || scene) && im(key)}
    {scene && im(`scenes-dry/${scene}`, dry)}
    {!scene && set !== 'silk' && im(`${key}-soft`, soft)}
    {set === 'shop' && <g data-loose="" opacity={1 - soft}><T x={x + w * .655} y={y + h * .368} size={h * .062} color="#e3c26f">满记伞铺</T></g>}
    {dim > 0 && <rect width="1600" height="900" fill={shade} opacity={dim} />}
  </g>
}

/** 画卷上某一点（相对位置 0..1）落在舞台的哪里。Backdrop 要用同样的 pan/tilt/zoom，并且 depth={1} */
export function onScene(scene: SceneName, rx: number, ry: number, { pan = .5, tilt = .5, zoom = 1 } = {}): [number, number] {
  const a = artInfo('scenes/' + scene), k = Math.max(1600 / a.w, 900 / a.h) * 1.04 * zoom
  return [rx * a.w * k - (a.w * k - 1600) * pan, ry * a.h * k - (a.h * k - 900) * tilt]
}

/** 淡入（和淡出）。from/to 是秒；dy 是进来时从下方升起多少 */
export function Fade({ c, from = 0, to = Infinity, d = .45, dy = 0, children }: { c: FrameCtx; from?: number; to?: number; d?: number; dy?: number; children: ReactNode }) {
  const o = Math.min(ramp(c.t, from, from + d, E.out), to === Infinity ? 1 : 1 - ramp(c.t, to, to + d, E.lin))
  return o <= 0 ? null : <g opacity={o} transform={dy ? `translate(0 ${(1 - ramp(c.t, from, from + d, E.out)) * dy})` : undefined}>{children}</g>
}

interface TextProps {
  x: number; y: number; children: ReactNode
  size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'
  /** 描一圈底色，压在画上时用。true 是绢色，也可以给颜色 */ halo?: boolean | string
  font?: 'display' | 'body'; o?: number; rot?: number
}
/** 一行字。size ≥ 34 */
export function T({ x, y, children, size = 40, color = C.mo, anchor = 'middle', halo, font = 'display', o = 1, rot }: TextProps) {
  return <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} opacity={o < 1 ? o : undefined} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
    style={{ fontFamily: `var(--font-${font})`, fontVariantNumeric: 'tabular-nums', letterSpacing: '.02em' }}
    stroke={halo ? halo === true ? '#f0e0b8' : halo : undefined} strokeWidth={halo ? size * .16 : undefined} strokeLinejoin="round" paintOrder="stroke">{children}</text>
}
/** 竖排一列字，(x,y) 是第一个字的中心 */
export function VT({ x, y, text, size = 44, color = C.mo, gap = 1.16, o = 1, halo, chars = Infinity }: { x: number; y: number; text: string; size?: number; color?: string; gap?: number; o?: number; halo?: boolean; /** 已经写出几个字（可带小数），做「写字」效果 */ chars?: number }) {
  return <g opacity={o < 1 ? o : undefined}>{[...text].map((ch, i) => { const k = clamp(chars - i); return k <= 0 ? null : <T key={i} x={x} y={y + i * size * gap + size * .36} size={size} color={color} halo={halo} o={k}>{ch}</T> })}</g>
}
/** 大数字。v 直接给动画中的值，fmt 决定怎么写 */
export function BigNum({ v, x, y, size = 120, fmt = (n: number) => Math.round(n).toLocaleString('en-US'), unit, color = C.mo, halo = true, anchor = 'middle', o }: { v: number; x: number; y: number; size?: number; fmt?: (n: number) => string; unit?: string; color?: string; halo?: boolean | string; anchor?: 'start' | 'middle' | 'end'; o?: number }) {
  return <T x={x} y={y} size={size} color={color} halo={halo} anchor={anchor} o={o}>{fmt(v)}{unit && <tspan fontSize={size * .42} dx={size * .08}>{unit}</tspan>}</T>
}

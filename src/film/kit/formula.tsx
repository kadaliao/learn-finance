import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import katex from 'katex'
import type { FrameCtx } from '../types.ts'
import { T, useEnv } from './stage.tsx'
import { C, E, clamp, ramp } from './time.ts'
import { Stroke, arc } from './brush.tsx'

export interface Part { /** 第几秒写出来 */ at?: number; color?: string; /** 从这个符号拉一条线到舞台上的一点 */ to?: readonly [number, number]; /** 线什么时候拉出来，默认写出来后 .3 秒 */ toAt?: number; /** 线弯多少 */ bend?: number; /** 线头写什么 */ say?: string; /** 强调 0..1，会放亮成朱砂 */ em?: number }
/**
 * 一条公式。用 \k{名字}{内容} 给要单独控制的部分起名，再用 parts 说它什么时候出现、什么颜色、指向画面里的什么。颜色一律写 #rrggbb。
 * 没起名的部分在 at 出现。(x,y) 是公式中心。它画在 SVG 之上，不受镜头影响。
 */
export function Formula({ c, tex, x, y, size = 72, at = 0, parts = {}, color = C.mo, o = 1 }: { c: FrameCtx; tex: string; x: number; y: number; size?: number; at?: number; parts?: Record<string, Part>; color?: string; o?: number }) {
  const { overlay, scale } = useEnv(), id = 'fx' + useId().replace(/[^a-zA-Z0-9]/g, ''), box = useRef<HTMLDivElement>(null), [pos, setPos] = useState<Record<string, [number, number, number]>>({})
  const html = useMemo(() => katex.renderToString(tex.replace(/\\k\{(\w+)\}/g, (_, n) => `\\htmlClass{k-${n}}`), { displayMode: false, throwOnError: true, trust: true, strict: false }), [tex])
  const names = Object.keys(parts).join()
  useLayoutEffect(() => {
    const el = box.current; if (!el || !overlay) return
    const measure = () => { const base = overlay.getBoundingClientRect(), k = base.width / 1600 || 1, out: typeof pos = {}
      for (const n of names.split(',')) { const r = el.querySelector('.k-' + n)?.getBoundingClientRect(); if (r) out[n] = [(r.left + r.width / 2 - base.left) / k, (r.top - base.top) / k, (r.bottom - base.top) / k] }
      setPos(out) }
    measure(); let live = true; void document.fonts?.ready.then(() => live && measure()); return () => { live = false }
  }, [overlay, scale, tex, x, y, size, names])
  const op = (a = at) => ramp(c.t, a, a + .4, E.out)
  const rgba = color + Math.round(op(at) * 255).toString(16).padStart(2, '0'), css = `.${id}{color:${rgba}}.${id} .katex{color:inherit}` + Object.entries(parts).map(([n, p]) => `.${id} .k-${n}{opacity:${op(p.at).toFixed(3)};color:${(p.em ?? 0) > .5 ? C.zhusha : p.color ?? color}}`).join('')
  return <>
    {Object.entries(parts).map(([n, p]) => { const q = pos[n]; if (!q || !p.to) return null; const k = ramp(c.t, p.toAt ?? (p.at ?? at) + .3, (p.toAt ?? (p.at ?? at) + .3) + .5), down = p.to[1] > q[2]; if (k <= 0) return null
      const pts = arc([q[0], down ? q[2] + 6 : q[1] - 6], p.to, p.bend ?? .12)
      return <g key={n} opacity={o}><Stroke pts={pts} w={6} p={k} color={p.color ?? C.zhusha} /><circle cx={p.to[0]} cy={p.to[1]} r={8 * clamp(k * 3 - 2)} fill={p.color ?? C.zhusha} />{p.say && <T x={p.to[0]} y={p.to[1] + (down ? 48 : -20)} size={38} halo color={p.color ?? C.zhusha} o={clamp(k * 2 - 1)}>{p.say}</T>}</g> })}
    {overlay && createPortal(<div ref={box} className={id} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%)`, fontSize: size, lineHeight: 1.2, whiteSpace: 'nowrap', opacity: o }}><style>{css}</style><span dangerouslySetInnerHTML={{ __html: html }} /></div>, overlay)}
  </>
}

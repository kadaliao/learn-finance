import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ENTER_DUR, ctxAt, isAsk, type Plan } from './engine.ts'
import { EnvCtx } from './kit/stage.tsx'
import { C, E, clamp, hash, ramp } from './kit/time.ts'
import 'katex/dist/katex.min.css'
import './film.css'

export interface StageProps {
  plan: Plan; index: number; t: number
  /** 互动点上正在拨动的值 */ live?: number | string; picked?: number
  reduced?: boolean
  /** 字幕等叠在画面上的 HTML */ children?: ReactNode
}
/** 1600×900 的舞台：同样的参数画出同样的一帧 */
export function Stage({ plan, index, t, live, picked = -1, reduced = false, children }: StageProps) {
  const root = useRef<HTMLDivElement>(null), [overlay, setOverlay] = useState<HTMLElement | null>(null), [prevOverlay, setPrev] = useState<HTMLElement | null>(null), [scale, setScale] = useState(1)
  useLayoutEffect(() => { const el = root.current!; const f = () => setScale(el.clientWidth / 1600 || 1); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect() }, [])
  const b = plan.beats[index], kind = index ? b.beat.enter ?? 'fade' : 'cut', d = ENTER_DUR[reduced && kind !== 'cut' ? 'fade' : kind], moving = t < d, k = d ? clamp(t / d) : 1
  const env = useMemo(() => ({ reduced, overlay, scale }), [reduced, overlay, scale]), envPrev = useMemo(() => ({ reduced, overlay: prevOverlay, scale }), [reduced, prevOverlay, scale])
  const cur = b.beat.scene(ctxAt(plan, index, t, live, picked)), prev = moving ? plan.beats[index - 1] : undefined
  const old = prev && prev.beat.scene(ctxAt(plan, index - 1, prev.dur + (isAsk(prev.beat) ? 1 : 0), undefined, isAsk(prev.beat) ? 1 : -1))
  const over = (s: Record<string, unknown>) => ({ transform: `scale(${scale})`, ...s }), how = reduced ? 'fade' : kind
  return <div className="film-stage" ref={root}>
    <svg viewBox="0 0 1600 900" role="img" aria-label={plan.film.title}>
      {prev ? <Wipe kind={how} k={k} old={<EnvCtx value={envPrev}>{old}</EnvCtx>}><EnvCtx value={env}>{cur}</EnvCtx></Wipe> : <EnvCtx value={env}>{cur}</EnvCtx>}
      <Vignette />
    </svg>
    {/* 公式层：用 HTML 排，避开 Safari 的 foreignObject 毛病 */}
    <div className="film-over" ref={setPrev} style={over({ opacity: prev ? 1 - ramp(k, 0, .3) : 0 })} />
    <div className="film-over" ref={setOverlay} style={over({ opacity: prev ? ramp(k, .75, 1) : 1 })} />
    {children}
  </div>
}
const Vignette = memo(() => { const id = useId(); return <><radialGradient id={id} cx=".5" cy=".46" r=".78"><stop offset=".62" stopColor="#1a0d04" stopOpacity="0" /><stop offset="1" stopColor="#1a0d04" stopOpacity=".34" /></radialGradient><rect width="1600" height="900" fill={`url(#${id})`} /></> })

/** 转场：old 是上一拍的定格，children 是这一拍 */
function Wipe({ kind, k, old, children }: { kind: string; k: number; old: ReactNode; children: ReactNode }) {
  const id = useId()
  if (kind === 'scroll') { // 手卷横移：两幅画之间隔一道绫边
    const x = -1690 * E.io(k); return <><g transform={`translate(${x} 0)`}>{old}</g><g transform={`translate(${x + 1690} 0)`}><clipPath id={id}><rect width="1600" height="900" /></clipPath><g clipPath={`url(#${id})`}>{children}</g>
      <rect x="-90" width="90" height="900" fill="#24506b" /><path d="M-84 0V900M-6 0V900" stroke={C.nijin} strokeWidth="4" />{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M-66 ${i * 96 + 20}q21 -24 42 0t-42 48`} fill="none" stroke="#8db3a5" strokeWidth="4" opacity=".7" />)}</g></>
  }
  if (kind === 'ink') { // 墨晕：几滴墨洇开，新画从墨里出来
    const drops = [[800, 450, 1], [420, 300, .8], [1230, 330, .85], [560, 720, .75], [1130, 700, .8], [140, 620, .7], [1480, 560, .7], [860, 120, .6], [120, 100, .6], [1500, 80, .6]]
    const blob = (grow: number) => drops.map(([x, y, s], j) => { const r = Math.max(0, E.io(clamp((k * 1.25 - (1 - s) * .5))) * 820 * s + grow); if (r <= 0) return ''
      return 'M' + Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2, q = r * (1 + .1 * Math.sin(a * 5 + j) + .07 * Math.sin(a * 11 + j * 2) + .04 * (hash(i, j) - .5)); return `${(x + Math.cos(a) * q).toFixed(0)} ${(y + Math.sin(a) * q * .8).toFixed(0)}` }).join('L') + 'Z' }).join('')
    const edge = clamp(k * 6) * clamp((1 - k) * 3)
    return <>{old}<path d={blob(46)} fill="#122a35" opacity={.35 * edge} /><path d={blob(20)} fill="#0c1d26" opacity={.8 * edge} /><clipPath id={id}><path d={blob(0)} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></>
  }
  if (kind === 'fan') { // 开扇：扇骨从左扫到右
    const q = E.io(k), a0 = Math.PI, a1 = Math.PI + Math.PI * q, cx = 800, cy = 1010, R = 1420, p = (a: number, r = R) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
    const ribs = Array.from({ length: 15 }, (_, i) => a0 + Math.PI * i / 14).filter(a => a <= a1 + .001), fade = clamp((1 - k) * 4)
    return <>{old}<clipPath id={id}><path d={`M${cx} ${cy}L${p(a0)}A${R} ${R} 0 0 1 ${p(a1)}Z${k > .97 ? 'M0 0H1600V900H0Z' : ''}`} /></clipPath><g clipPath={`url(#${id})`}>{children}</g>
      <g opacity={fade}>{ribs.map(a => <path key={a} d={`M${cx} ${cy}L${p(a)}`} stroke="#5a2f1a" strokeWidth="5" opacity=".45" />)}<path d={`M${cx} ${cy}L${p(a1)}`} stroke="#4a2413" strokeWidth="26" /><path d={`M${cx} ${cy}L${p(a1)}`} stroke={C.nijin} strokeWidth="3" /></g></>
  }
  return <>{old}<g opacity={E.lin(k)}>{children}</g></>
}

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import './kit.css'

/** 机关的外框。children 依次放 Stage / Controls / Readouts / Say */
export const Lab = ({ children }: { children: ReactNode }) => <div className="lab">{children}</div>
export const Stage = ({ children, style }: { children: ReactNode; style?: React.CSSProperties }) => <div className="lab-stage" style={style}>{children}</div>
export const Controls = ({ children }: { children: ReactNode }) => <div className="lab-controls">{children}</div>
export const Readouts = ({ children }: { children: ReactNode }) => <div className="lab-readouts">{children}</div>
export const Readout = ({ label, value, tone }: { label: string; value: ReactNode; tone?: 'good' | 'bad' }) =>
  <div className={`lab-readout ${tone ?? ''}`}><b>{value}</b><span>{label}</span></div>
/** 随操作变化的一句解说：说现在发生了什么、为什么 */
export const Say = ({ children }: { children: ReactNode }) => <p className="lab-say" aria-live="polite">{children}</p>
export function Slider({ label, value, min, max, step = 1, onChange, show }: { label: string; value: number; min: number; max: number; step?: number; onChange(v: number): void; show?: (v: number) => string }) {
  const id = useId(); const text = show ? show(value) : String(value)
  return <div className="lab-slider" style={{ '--p': `${(value - min) / (max - min) * 100}%` } as React.CSSProperties}>
    <label htmlFor={id}>{label}</label><output htmlFor={id}>{text}</output>
    <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={e => onChange(+e.target.value)} />
  </div>
}
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; text: string }[]; onChange(v: T): void }) {
  return <div className="lab-seg" role="group" aria-label={label}>{options.map(o => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.text}</button>)}</div>
}
export const Button = ({ quiet, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { quiet?: boolean }) => <button type="button" className={`lab-btn ${quiet ? 'quiet' : ''}`} {...p} />

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 每帧回调；离开视口自动停。dt 单位秒，上限 0.05 */
export function useFrame(cb: (dt: number, t: number) => void, on = true) {
  const f = useRef(cb); f.current = cb
  useEffect(() => { if (!on) return; let h = 0, last = performance.now(); const t0 = last
    const loop = (n: number) => { f.current(Math.max(0, Math.min(.05, (n - last) / 1000)), (n - t0) / 1000); last = n; h = requestAnimationFrame(loop) }
    h = requestAnimationFrame(loop); return () => cancelAnimationFrame(h) }, [on])
}
/** 平滑追踪目标值，用于让图形「流」过去而不是跳过去 */
export function useSmooth(target: number, speed = 10): number {
  const [v, set] = useState(target); const r = useRef(target)
  useEffect(() => { if (reducedMotion()) { r.current = target; set(target); return } let h = 0, last = performance.now()
    const loop = (n: number) => { const dt = Math.max(0, Math.min(.05, (n - last) / 1000)); last = n; const d = target - r.current
      if (Math.abs(d) < Math.max(1e-4, Math.abs(target) * 1e-4)) { r.current = target; set(target); return }
      r.current += d * (1 - Math.exp(-speed * dt)); set(r.current); h = requestAnimationFrame(loop) }
    h = requestAnimationFrame(loop); return () => cancelAnimationFrame(h) }, [target, speed])
  return v
}
export const scale = (d0: number, d1: number, r0: number, r1: number) => { const f = (x: number) => r0 + (x - d0) / (d1 - d0) * (r1 - r0); return Object.assign(f, { invert: (y: number) => d0 + (y - r0) / (r1 - r0) * (d1 - d0) }) }
export const linePath = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('')
/** 把指针坐标换成 SVG viewBox 坐标 */
export function svgPoint(e: { clientX: number; clientY: number }, svg: SVGSVGElement) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()); return { x: p.x, y: p.y } }
/* ---- 画布 + SVG 叠层、可拖的把手 ---- */
const inkCache: Record<string, string> = {}
/** 给 canvas 用的颜料：ink('--shiqing') → 实际色值 */
export const ink = (name: string) => inkCache[name] ??= getComputedStyle(document.documentElement).getPropertyValue(name).trim()
/** 画面：viewBox 宽 = 真实像素宽，所以窄屏上字不会缩小。可选 draw 画在底下的 canvas 上（每次渲染后重画）；children 画在上面的 SVG 里 */
export function Plot({ height, draw, label, onView, children, ...p }: { height: number | ((w: number) => number); draw?(c: CanvasRenderingContext2D, w: number, h: number): void; label: string; onView?(v: boolean): void; children?(w: number, h: number): ReactNode } & Omit<React.SVGProps<SVGSVGElement>, 'height' | 'children'>) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [w, setW] = useState(0), view = useRef(onView); view.current = onView
  useLayoutEffect(() => { const el = box.current!; setW(Math.round(el.clientWidth))
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth))); ro.observe(el)
    const io = new IntersectionObserver(es => view.current?.(es[es.length - 1].isIntersecting), { threshold: .15 }); io.observe(el)
    return () => { ro.disconnect(); io.disconnect() } }, [])
  const h = Math.round(typeof height === 'number' ? height : height(w || 800))
  useLayoutEffect(() => { const c = cv.current; if (!c || w < 140 || !draw) return; const d = Math.min(2, devicePixelRatio || 1)
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    const g = c.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); draw(g, w, h) })
  return <div ref={box} className="lab-plot" style={{ height: h }}>{draw && <canvas ref={cv} aria-hidden="true" />}
    {w >= 140 && <svg {...p} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label}>{children?.(w, h)}</svg>}</div>
}
/** SVG 里可拖、可用方向键推的把手。onDrag 收到把手中心的新位置；onNudge 收到方向（上、右为正，按住 Shift 为 5 倍）。axis 决定触屏上哪个方向仍可滚动页面 */
export function Grip({ x, y, label, text, value, min, max, hit = 24, axis = 'both', onDrag, onNudge, onStart, onEnd, children }: { x: number; y: number; label: string; text: string; value: number; min: number; max: number; hit?: number; axis?: 'x' | 'y' | 'both'; onDrag(p: { x: number; y: number }): void; onNudge(dx: number, dy: number): void; onStart?(): void; onEnd?(): void; children?: ReactNode }) {
  const off = useRef<{ x: number; y: number } | null>(null)
  const end = () => { if (off.current) { off.current = null; onEnd?.() } }
  return <g className="lab-grip" transform={`translate(${x},${y})`} style={{ touchAction: axis === 'x' ? 'pan-y' : 'none', cursor: axis === 'x' ? 'ew-resize' : axis === 'y' ? 'ns-resize' : 'grab' }}
    role="slider" tabIndex={0} aria-label={label} aria-valuenow={+value.toFixed(4)} aria-valuemin={min} aria-valuemax={max} aria-valuetext={text} aria-orientation={axis === 'y' ? 'vertical' : undefined}
    onPointerDown={e => { if (e.button) return; const p = svgPoint(e, e.currentTarget.ownerSVGElement!); off.current = { x: p.x - x, y: p.y - y }; e.currentTarget.setPointerCapture(e.pointerId); onStart?.() }}
    onPointerMove={e => { if (!off.current) return; const p = svgPoint(e, e.currentTarget.ownerSVGElement!); onDrag({ x: p.x - off.current.x, y: p.y - off.current.y }) }}
    onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
    onKeyDown={e => { const k = e.shiftKey ? 5 : 1, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, k], ArrowDown: [0, -k] }[e.key]; if (d) { e.preventDefault(); onNudge(d[0], d[1]) } }}>
    <circle className="lab-grip-hit" r={hit} />{children ?? <Bead />}</g>
}
/** 泥金珠子：凡是能拖的地方都长这样 */
export const Bead = ({ r = 10 }: { r?: number }) => <><circle r={r} className="lab-bead" /><circle r={r * .3} className="lab-bead-eye" /></>
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))


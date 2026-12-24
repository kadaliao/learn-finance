import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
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
    const loop = (n: number) => { f.current(Math.min(.05, (n - last) / 1000), (n - t0) / 1000); last = n; h = requestAnimationFrame(loop) }
    h = requestAnimationFrame(loop); return () => cancelAnimationFrame(h) }, [on])
}
/** 平滑追踪目标值，用于让图形「流」过去而不是跳过去 */
export function useSmooth(target: number, speed = 10): number {
  const [v, set] = useState(target); const r = useRef(target)
  useEffect(() => { if (reducedMotion()) { r.current = target; set(target); return } let h = 0, last = performance.now()
    const loop = (n: number) => { const dt = Math.min(.05, (n - last) / 1000); last = n; const d = target - r.current
      if (Math.abs(d) < Math.max(1e-4, Math.abs(target) * 1e-4)) { r.current = target; set(target); return }
      r.current += d * (1 - Math.exp(-speed * dt)); set(r.current); h = requestAnimationFrame(loop) }
    h = requestAnimationFrame(loop); return () => cancelAnimationFrame(h) }, [target, speed])
  return v
}
export const scale = (d0: number, d1: number, r0: number, r1: number) => { const f = (x: number) => r0 + (x - d0) / (d1 - d0) * (r1 - r0); return Object.assign(f, { invert: (y: number) => d0 + (y - r0) / (r1 - r0) * (d1 - d0) }) }
export const linePath = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('')
/** 把指针坐标换成 SVG viewBox 坐标 */
export function svgPoint(e: { clientX: number; clientY: number }, svg: SVGSVGElement) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()); return { x: p.x, y: p.y } }

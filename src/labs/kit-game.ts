// options / binomial / greeks / order-book / bubbles / money-creation / bank-run / asset-allocation 共用的小工具
import { useEffect, useState } from 'react'
import { svgPoint } from './kit.tsx'
/** 量元素宽度：让 viewBox 等于真实像素，手机上文字不会被缩小 */
export function useWidth<T extends Element>(ref: React.RefObject<T | null>, first = 820): number {
  const [w, set] = useState(first)
  useEffect(() => { const el = ref.current; if (!el) return
    const read = () => { const n = Math.round(el.getBoundingClientRect().width); if (n > 160) set(n) }
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect() }, [ref])
  return w
}
/** 元素在不在视口里：游戏滚出屏幕时用它暂停 */
export function useOnScreen<T extends Element>(ref: React.RefObject<T | null>): boolean {
  const [on, set] = useState(true)
  useEffect(() => { const el = ref.current; if (!el) return
    const o = new IntersectionObserver(([e]) => set(e.isIntersecting)); o.observe(el); return () => o.disconnect() }, [ref])
  return on
}
/** 在 svg 里拖东西：把返回值摊到可拖的元素上，move 收到 viewBox 坐标 */
export const dragProps = (svg: React.RefObject<SVGSVGElement | null>, move: (p: { x: number; y: number }) => void, end?: () => void) => ({
  onPointerDown(e: React.PointerEvent) { e.currentTarget.setPointerCapture(e.pointerId); if (svg.current) move(svgPoint(e, svg.current)) },
  onPointerMove(e: React.PointerEvent) { if (e.currentTarget.hasPointerCapture(e.pointerId) && svg.current) move(svgPoint(e, svg.current)) },
  onPointerUp() { end?.() }, onPointerCancel() { end?.() },
})

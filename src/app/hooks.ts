import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { loadLesson } from '../content/load.ts'
import type { Lesson } from '../content/types.ts'
import { useStore, waterMap, type Water } from '../state/store.ts'
import { moved, restoreY } from '../lib/router.ts'

const ready = new Map<string, Lesson | null>()
export const prefetch = (id: string) => { if (!ready.has(id)) loadLesson(id).then(l => ready.set(id, l), () => {}) }
/** undefined 还在路上；null 还没写好 */
export function useLesson(id: string | undefined): Lesson | null | undefined {
  const [, bump] = useState(0)
  useEffect(() => { if (!id || ready.get(id)) return; let live = true
    loadLesson(id).then(l => ready.set(id, l), () => ready.set(id, null)).then(() => { if (live) bump(x => x + 1) })
    return () => { live = false } }, [id])
  return id ? ready.get(id) : undefined
}

export function useWater(): Record<string, Water> {
  const progress = useStore(s => s.progress), preview = useStore(s => s.preview)
  return useMemo(() => waterMap({ progress, preview }), [progress, preview])
}
export const useTitle = (t: string) => useEffect(() => { document.title = t ? `${t} | 泉脉` : '泉脉' }, [t])

/** 换页：滚到该在的位置，把焦点交给这一页的标题 */
export function useArrive(dep: unknown): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { scrollTo({ top: restoreY ?? 0, behavior: 'instant' }); if (moved) ref.current?.focus({ preventScroll: true }) }, [dep])
  return ref
}
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null), [s, set] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => { const el = ref.current; if (!el) return
    const f = () => set(p => p.w === el.offsetWidth && p.h === el.offsetHeight ? p : { w: el.offsetWidth, h: el.offsetHeight })
    f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect() }, [])
  return [ref, s]
}
export function useMedia(q: string) {
  const [m, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const l = matchMedia(q), f = () => set(l.matches); f(); l.addEventListener('change', f); return () => l.removeEventListener('change', f) }, [q])
  return m
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const day = (t: number) => { const d = new Date(t); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日` }
export const CN = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十']

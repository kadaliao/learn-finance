import { useEffect, useRef, type JSX } from 'react'
import { NODE_BY_ID, type RiverId } from '../content/graph.ts'
import type { Water } from '../state/store.ts'
import { Engine } from './engine.ts'
import './map.css'

export interface WatershedProps {
  water: Record<string, Water>          // 来自 store.waterMap
  selected?: string                     // 选中的泉
  focusRiver?: RiverId                  // 只看某条水系
  route?: string[]                      // 高亮的一条学习路线
  active: boolean                       // false 时暂停渲染（被别的页面盖住）
  intro?: 'hold' | 'fly' | 'done'       // hold 停在开场机位；fly 从海口逆流飞到源头，飞完调 onIntroEnd
  onIntroEnd?(): void
  onSelect(id: string | undefined): void
  onOpen(id: string): void              // 双击或在选中时按回车
  onHover?(id: string | undefined): void
}

let ok: boolean | undefined
/** 能不能跑 WebGL2。结果记住，不反复开上下文 */
export function webglOk(): boolean {
  if (ok !== undefined) return ok
  try { const g = document.createElement('canvas').getContext('webgl2'); ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext() } catch { ok = false }
  return ok
}

/** 一幅可以飞越的《千里江山图》。画面全在 Engine 里，这层只负责把 React 的状态递进去 */
export default function Watershed(props: WatershedProps): JSX.Element {
  const host = useRef<HTMLDivElement>(null), live = useRef<HTMLDivElement>(null), wait = useRef<HTMLDivElement>(null), eng = useRef<Engine>(null), p = useRef(props)
  p.current = props
  useEffect(() => {
    const h = host.current!, reveal = () => { if (wait.current) wait.current.style.opacity = '0' }
    h.addEventListener('wm-ready', reveal)
    let e: Engine
    try {
      e = new Engine(h, {
        select: id => p.current.onSelect(id), open: id => p.current.onOpen(id), hover: id => p.current.onHover?.(id), introEnd: () => p.current.onIntroEnd?.(),
        say: s => { if (live.current) live.current.textContent = s },
      })
    } catch (err) { console.warn('地图没有起来', err); h.removeEventListener('wm-ready', reveal); return }
    eng.current = e
    if (import.meta.env.DEV) (window as unknown as { __map?: Engine }).__map = e
    e.setIntro(p.current.intro ?? 'done'); e.setWater(p.current.water); e.setRoute(p.current.route); e.setRiver(p.current.focusRiver); e.setSelected(p.current.selected); e.setActive(p.current.active)
    return () => { h.removeEventListener('wm-ready', reveal); eng.current = null; e.dispose() }
  }, [])
  const { water, selected, focusRiver, route, active, intro } = props
  // 顺序要紧：先让画面醒来，再告诉它水变了，通水才会当场播出来
  useEffect(() => { eng.current?.setActive(active) }, [active])
  useEffect(() => { eng.current?.setIntro(intro ?? 'done') }, [intro])
  useEffect(() => { eng.current?.setRoute(route) }, [route])
  useEffect(() => { eng.current?.setRiver(focusRiver) }, [focusRiver])
  useEffect(() => { eng.current?.setSelected(selected); const n = selected && NODE_BY_ID[selected]; if (n && live.current) live.current.textContent = `${n.title}。${n.gist}` }, [selected])
  useEffect(() => { eng.current?.setWater(water) }, [water])
  return (
    <div ref={host} className="wm" tabIndex={0} role="application" aria-label="山水地图。方向键在相邻的泉之间走，上下是上游和下游，回车打开。">
      <div ref={live} className="wm-live" aria-live="polite" />
      <div ref={wait} className="wm-wait" />
    </div>
  )
}

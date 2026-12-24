import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
// 约定：src/labs/<nodeId>.tsx 默认导出一个无参组件，图谱里 lab: true 的节点必须有
const mods = import.meta.glob<{ default: ComponentType }>('./*.tsx')
const cache: Record<string, LazyExoticComponent<ComponentType>> = {}
export function labFor(id: string) {
  const m = mods[`./${id}.tsx`]
  if (!m || id === 'kit') return undefined
  return cache[id] ??= lazy(m)
}

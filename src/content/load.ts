import type { Lesson } from './types.ts'
import { NODE_BY_ID } from './graph.ts'
const mods = import.meta.glob<{ default: Lesson }>('./lessons/*/*.ts')
const cache = new Map<string, Promise<Lesson>>()
/** 按需加载一眼泉的讲解和题目 */
export function loadLesson(id: string): Promise<Lesson> {
  let p = cache.get(id)
  if (!p) {
    const m = mods[`./lessons/${NODE_BY_ID[id].river}/${id}.ts`]
    p = m ? m().then(x => x.default) : Promise.reject(new Error(`「${id}」的内容还没写好`))
    p.catch(() => cache.delete(id)); cache.set(id, p)
  }
  return p
}

// 影片注册：按知识点 id 懒加载。界面这样接：
//   if (hasFilm(id)) <Suspense fallback={…}><FilmById id={id} onJump={…} /></Suspense>
import { createElement, lazy, use, type ComponentProps } from 'react'
import type { Film } from './types.ts'

const mods = import.meta.glob<{ default: Film }>(['./films/**/*.tsx', '!./films/**/_*.tsx'])
const byId: Record<string, () => Promise<{ default: Film }>> = {}
for (const [path, load] of Object.entries(mods)) { const name = path.split('/').pop()!.replace('.tsx', ''); if (!name.startsWith('_')) byId[name] = load }

export const FILM_IDS = Object.keys(byId)
export const hasFilm = (id: string) => id in byId
const cache = new Map<string, Promise<Film>>()
export function loadFilm(id: string): Promise<Film> {
  let p = cache.get(id)
  if (!p) cache.set(id, p = byId[id] ? byId[id]().then(m => m.default) : Promise.reject(new Error(`没有影片 ${id}`)))
  return p
}
/** 播放器本体，懒加载 */
export const FilmPlayer = lazy(() => import('./FilmPlayer.tsx'))
/** 给 id 就能放。外面包一层 Suspense */
export function FilmById({ id, ...rest }: { id: string } & Omit<ComponentProps<typeof FilmPlayer>, 'film'>) {
  return createElement(FilmPlayer, { film: use(loadFilm(id)), ...rest, key: id })
}

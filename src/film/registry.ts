// 影片注册：按知识点 id 懒加载。界面这样接：
//   if (hasFilm(id)) <Suspense fallback={…}><FilmById id={id} onJump={…} /></Suspense>
import { createElement, lazy, use, type ComponentProps } from 'react'
import type { Film } from './types.ts'

const mods = import.meta.glob<{ default: Film }>(['./films/**/*.tsx', '!./films/**/_*.tsx'])
const byId: Record<string, () => Promise<{ default: Film }>> = {}
for (const [path, load] of Object.entries(mods)) { const name = path.split('/').pop()!.replace('.tsx', ''); if (!name.startsWith('_')) byId[name] = load }

export const FILM_IDS = Object.keys(byId)
export const hasFilm = (id: string) => id in byId
/** 封面静态图（scripts/film-poster.mjs 生成）。列表、占位用它，不必为了一张封面把影片模块、画布和人物大图都拉下来 */
export const posterUrl = (id: string) => `${import.meta.env.BASE_URL}film/${id}/poster.webp`
export interface Card { title: string; logline: string; sec: number }
let cards: Promise<Record<string, Card>> | undefined
/** 所有影片的片名、一句话、时长，一个小文件。也由 film-poster.mjs 生成 */
export const loadCards = () => cards ??= fetch(`${import.meta.env.BASE_URL}film/cards.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))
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

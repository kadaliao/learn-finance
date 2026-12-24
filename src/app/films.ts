import { use } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Film } from '../film/types.ts'
import * as reg from '../film/registry.ts'

export const { hasFilm, FILM_IDS, FilmPlayer, posterUrl } = reg
/** 片名、一句话、时长。只读一个小文件，不必为了标题把影片模块拉下来 */
export const useCard = (id: string) => (use(reg.loadCards()) as Partial<Record<string, reg.Card>>)[id]
const cache = new Map<string, Promise<Film | null>>()
/** 坏掉的片子当作没有，不连累页面 */
export function loadFilm(id: string) {
  let p = cache.get(id); if (!p) cache.set(id, p = reg.loadFilm(id).catch(e => { console.warn('影片没有读出来', id, e); return null })); return p
}
export const useFilm = (id: string) => use(loadFilm(id))

interface Seen { seen: Record<string, number>; prologue: boolean; mark(id: string): void; skipPrologue(): void; forget(): void }
/** 看过哪些片子。和学习进度分开存 */
export const useFilms = create<Seen>()(persist((set, get) => ({
  seen: {}, prologue: false,
  mark: id => set({ seen: { ...get().seen, [id]: Date.now() }, prologue: get().prologue || id === 'prologue' }),
  skipPrologue: () => set({ prologue: true }), forget: () => set({ seen: {} }),
}), { name: 'quanmai-films', partialize: ({ seen, prologue }) => ({ seen, prologue }) }))

import { useSyncExternalStore } from 'react'
import { NODE_BY_ID } from '../content/graph.ts'

export type Route =
  | { name: 'map' }
  | { name: 'lesson'; id: string; section?: number }
  | { name: 'trial' | 'film'; id: string }
  | { name: 'shuijing' | 'qianpu' | 'wengu' | 'xunqi' | 'yingxi' }
  | { name: 'lost' }

export const to = {
  map: '#/',
  lesson: (id: string, section?: number) => `#/n/${id}${section === undefined ? '' : `?s=${section}`}`,
  trial: (id: string) => `#/n/${id}/trial`,
  film: (id: string) => `#/n/${id}/film`,
  yingxi: '#/yingxi', shuijing: '#/shuijing', qianpu: '#/qianpu', wengu: '#/wengu', xunqi: '#/xunqi',
}

export function parse(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [a, b, c] = path.split('/').filter(Boolean)
  if (!a) return { name: 'map' }
  if (a === 'n' && b === 'prologue' && c === 'film') return { name: 'film', id: b }
  if (a === 'n' && b && NODE_BY_ID[b]) {
    if (c === 'film') return { name: 'film', id: b }
    if (c === 'trial') return { name: 'trial', id: b }
    const s = new URLSearchParams(query).get('s')
    return { name: 'lesson', id: b, section: s === null ? undefined : +s }
  }
  if (a === 'shuijing' || a === 'qianpu' || a === 'wengu' || a === 'xunqi' || a === 'yingxi') return { name: a }
  return { name: 'lost' }
}

// 后退、前进时回到原来的滚动位置；新打开的页从头开始
history.scrollRestoration = 'manual'
const scrolls = new Map<number, number>()
let seq = Date.now()
const key = () => (history.state as { k?: number } | null)?.k
if (key() === undefined) history.replaceState({ k: seq++ }, '')
let current = key()!, last = location.hash, route = parse(last)
const subs = new Set<() => void>()
/** 刚完成的这次跳转该滚到哪：undefined 表示新页面 */
export let restoreY: number | undefined
/** 打开网站以后有没有跳转过。没跳转过就不抢焦点 */
export let moved = false

addEventListener('scroll', () => { scrolls.set(current, scrollY) }, { passive: true })
function sync() {
  if (location.hash === last) return
  moved = true
  last = location.hash
  const k = key()
  if (k === undefined) { history.replaceState({ k: current = seq++ }, ''); restoreY = undefined }
  else { current = k; restoreY = scrolls.get(k) }
  route = parse(last); subs.forEach(f => f())
}
addEventListener('popstate', sync); addEventListener('hashchange', sync)

export const go = (href: string, replace = false) => {
  if (href === location.hash) return
  if (replace) { history.replaceState({ k: current }, '', href); last = href; restoreY = undefined; route = parse(href); subs.forEach(f => f()) }
  else location.hash = href
}
export const useRoute = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => route)

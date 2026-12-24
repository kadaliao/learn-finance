/** 每道题最近一次的对错，只用来挑下一次出哪几题 */
const KEY = 'quanmai-seen'
let seen: Record<string, 0 | 1> = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } })()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)) } catch { /* 无痕模式存不了，不影响答题 */ } }
export const markSeen = (qid: string, ok: boolean) => { seen = { ...seen, [qid]: ok ? 1 : 0 }; save() }
export const seenOf = (qid: string) => seen[qid]
export const forgetSeen = () => { seen = {}; save() }

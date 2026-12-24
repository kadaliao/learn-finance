import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { NODES, NODE_BY_ID, STUDY_ORDER } from '../content/graph.ts'

/**
 * 水况：
 *  dry      上游还有没通的，河床是干的（仍然可以点进去学，只是提醒）
 *  ready    上游全通，这里可以开挖
 *  trickle  已经读过或做过题，还没通
 *  flowing  通了（一次试水 5 题至少对 4 题）
 */
export type Water = 'dry' | 'ready' | 'trickle' | 'flowing'
export interface NodeProgress { best: number; tries: number; read: boolean; flowingAt?: number }
export interface WrongItem { qid: string; node: string; seed: number; times: number; due: number; gap: number }

interface State {
  progress: Record<string, NodeProgress>
  wrong: Record<string, WrongItem>
  days: string[]            // 有学习记录的日期 YYYY-MM-DD
  answered: number; correct: number
  stormBest: number         // 汛期挑战最高分
  sound: boolean
  entered: boolean          // 看过开场没有
  preview: boolean          // 「看看全部通水的样子」，不落盘、不改进度
  markRead(id: string): void
  recordAnswer(a: { qid: string; node: string; seed: number; ok: boolean }): void
  /** 试水结束。返回是否是第一次通水 */
  finishTrial(id: string, right: number, total: number): boolean
  setStormBest(score: number): void
  setSound(on: boolean): void
  setEntered(): void
  setPreview(on: boolean): void
  reset(): void
}
const DAY = 86400e3
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const blank = { progress: {}, wrong: {}, days: [], answered: 0, correct: 0, stormBest: 0 }
const EMPTY: NodeProgress = { best: 0, tries: 0, read: false }
export const PASS = 0.8

export const useStore = create<State>()(persist((set, get) => ({
  ...blank, sound: false, entered: false, preview: false,
  markRead: id => { const p = get().progress[id] ?? EMPTY; if (!p.read) set({ progress: { ...get().progress, [id]: { ...p, read: true } } }) },
  recordAnswer: ({ qid, node, seed, ok }) => {
    const s = get(); const wrong = { ...s.wrong }; const w = wrong[qid]
    if (!ok) wrong[qid] = { qid, node, seed, times: (w?.times ?? 0) + 1, due: Date.now(), gap: 1 }
    else if (w) { if (w.gap >= 7) delete wrong[qid]; else wrong[qid] = { ...w, gap: w.gap * 3, due: Date.now() + w.gap * DAY } } // 隔 1、3 天再对一次就出队
    const t = today()
    set({ wrong, answered: s.answered + 1, correct: s.correct + (ok ? 1 : 0), days: s.days.includes(t) ? s.days : [...s.days, t] })
  },
  finishTrial: (id, right, total) => {
    const p = get().progress[id] ?? EMPTY; const score = total ? right / total : 0
    const first = score >= PASS && !p.flowingAt
    set({ progress: { ...get().progress, [id]: { ...p, tries: p.tries + 1, best: Math.max(p.best, score), flowingAt: p.flowingAt ?? (first ? Date.now() : undefined) } } })
    return first
  },
  setStormBest: score => { if (score > get().stormBest) set({ stormBest: score }) },
  setSound: sound => set({ sound }), setEntered: () => set({ entered: true }), setPreview: preview => set({ preview }),
  reset: () => set(blank),
}), { name: 'quanmai-v1', partialize: ({ preview, ...s }) => { void preview; return s } }))

type P = Pick<State, 'progress' | 'preview'>
export const isFlowing = (s: P, id: string) => s.preview || !!s.progress[id]?.flowingAt
export function waterOf(s: P, id: string): Water {
  if (isFlowing(s, id)) return 'flowing'
  const p = s.progress[id]
  if (p?.read || p?.tries) return 'trickle'
  return NODE_BY_ID[id].prereqs.every(x => isFlowing(s, x)) ? 'ready' : 'dry'
}
/** 全图水况快照：key 顺序与 NODES 一致。地图用它决定河流与青绿。 */
export const waterMap = (s: P): Record<string, Water> => Object.fromEntries(NODES.map(n => [n.id, waterOf(s, n.id)]))
/** 接下来最该学的一眼泉 */
export const nextUp = (s: P): string | undefined => STUDY_ORDER.find(id => { const w = waterOf(s, id); return w === 'trickle' && NODE_BY_ID[id].prereqs.every(x => isFlowing(s, x)) || w === 'ready' })
export const dueWrong = (s: Pick<State, 'wrong'>) => Object.values(s.wrong).filter(w => w.due <= Date.now()).sort((a, b) => a.due - b.due)

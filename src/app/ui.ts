import { create } from 'zustand'
import type { RiverId } from '../content/graph.ts'

/** 只活在这次打开里的界面状态 */
interface Ui {
  selected?: string
  route?: string[]          // 标在山水里的学习路线
  focusRiver?: RiverId
  search: boolean
  settings: boolean
  tip?: { id: string; x: number; y: number; below: boolean }
  /** 刚通的一眼泉：等人回到地图上，再放水 */
  fresh?: string
  stream: boolean           // 流水底噪
  noMap: boolean            // 没有 WebGL 或地图出错
  set(p: Partial<Omit<Ui, 'set'>>): void
}
export const useUi = create<Ui>(set => ({
  search: false, settings: false, noMap: false,
  stream: (() => { try { return localStorage.getItem('quanmai-stream') === '1' } catch { return false } })(),
  set: p => set(p),
}))
export const ui = () => useUi.getState()

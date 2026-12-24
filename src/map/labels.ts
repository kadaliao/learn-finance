import { NODES, RIVERS, CHILDREN, NODE_BY_ID, type RiverId } from '../content/graph.ts'
import type { Water } from '../state/store.ts'
import { springs, INDEX, DEPTH } from './world.ts'
import { clamp } from './math.ts'

const MARK: Record<Water, string> = { dry: '河床还干着', ready: '上游已通，可以开挖', trickle: '有细流，还没通', flowing: '通了' }
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const cn = (n: number) => n <= 10 ? NUM[n - 1] : n < 20 ? '十' + NUM[n - 11] : NUM[Math.floor(n / 10) - 1] + '十' + (n % 10 ? NUM[n % 10 - 1] : '')
interface L { el: HTMLElement; i: number; river?: RiverId; w: number; h: number; score: number; on: boolean; x: number; y: number; a: number; since: number }

/** 竖排题签。DOM 做字，保证任何缩放下都清楚；每帧只改 transform 和透明度 */
export class Labels {
  root = document.createElement('div'); nodes: L[] = []; rivers: L[] = []
  hover = -1; force = new Set<number>(); soft = new Set<number>(); dimmed = false; water: Record<string, Water> = {}
  private measured = false
  constructor(host: HTMLElement, cb: { click(i: number): void; dbl(i: number): void; hover(i: number): void; river(r: RiverId): void }) {
    this.root.className = 'wm-labels'; host.append(this.root)
    NODES.forEach((n, i) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'wm-l'; el.tabIndex = -1; el.dataset.id = n.id; el.style.setProperty('--rc', `var(--r-${n.river})`)
      const mark = document.createElement('i'), t = document.createElement('span'), no = document.createElement('b'); t.textContent = n.title.replace('–', '·'); if (n.title.length > 7) el.classList.add('long'); el.append(no, mark, t)
      el.onclick = e => { e.stopPropagation(); cb.click(i) }; el.ondblclick = e => { e.stopPropagation(); cb.dbl(i) }; el.onpointerenter = e => { if (e.pointerType === 'mouse') cb.hover(i) }; el.onpointerleave = () => cb.hover(-1)
      this.root.append(el)
      const deg = n.prereqs.length + CHILDREN[n.id].length
      this.nodes.push({ el, i, w: 28, h: 90, score: deg + (n.lab ? 1 : 0) + (DEPTH[i] === 0 ? 6 : 0), on: false, x: 0, y: 0, a: -1, since: -9 })
    })
    RIVERS.forEach(r => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'wm-r'; el.tabIndex = -1; el.style.setProperty('--rc', `var(--r-${r.id})`)
      const a = document.createElement('span'), b = document.createElement('small'); a.textContent = r.name; b.textContent = r.field; el.append(a, b); el.setAttribute('aria-label', `${r.name}，${r.field}`)
      el.onclick = e => { e.stopPropagation(); cb.river(r.id) }; this.root.append(el)
      this.rivers.push({ el, i: -1, river: r.id, w: 60, h: 120, score: 99, on: false, x: 0, y: 0, a: -1, since: -9 })
    })
    document.fonts?.ready.then(() => this.measure()); this.measure()
  }
  measure() { for (const l of [...this.nodes, ...this.rivers]) { l.w = l.el.offsetWidth || l.w; l.h = l.el.offsetHeight || l.h } this.measured = this.nodes[0].el.offsetWidth > 0 }
  setWater(w: Record<string, Water>) {
    this.water = w; NODES.forEach((n, i) => { const s = w[n.id] ?? 'dry', el = this.nodes[i].el; if (el.dataset.w !== s) { el.dataset.w = s; el.setAttribute('aria-label', `${n.title}，${MARK[s]}`) } })
  }
  setRoute(route?: string[]) { this.nodes.forEach(l => { const k = route?.indexOf(NODES[l.i].id) ?? -1, b = l.el.firstChild as HTMLElement; b.textContent = k >= 0 ? cn(k + 1) : ''; l.el.classList.toggle('no', k >= 0) }) }
  setSelected(i: number) { this.nodes.forEach(l => l.el.classList.toggle('sel', l.i === i)) }
  /** 排优先级、剔除重叠。project 把世界坐标变成 css 像素 */
  update(project: (x: number, y: number, z: number, out: number[]) => boolean, W: number, H: number, dist: number, t: number, show: number, pxScale: (d: number) => number) {
    if (!this.measured) this.measure()
    const o = [0, 0, 0], boxes: number[][] = [], hit = (b: number[]) => boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])
    const place = (l: L, want: boolean, must: boolean, x: number, y: number, pad: number) => {
      const b = [x - l.w / 2 - pad, y - l.h - pad, x + l.w / 2 + pad, y + pad]
      const inside = b[2] > 0 && b[0] < W && b[3] > 0 && b[1] < H + 40
      let on = show > .02 && want && inside && (must || !hit(b))
      if (on !== l.on && !must && t - l.since < .18) on = l.on && inside; if (on !== l.on) { l.on = on; l.since = t }
      if (on) boxes.push(b)
      const a = on ? show : 0
      if (on) { l.x = x; l.y = y; l.el.style.transform = `translate(${(x - l.w / 2).toFixed(1)}px,${(y - l.h).toFixed(1)}px)` }
      if (a !== l.a) { l.a = a; l.el.style.opacity = String(a); l.el.classList.toggle('on', on) }
    }
    // 水系名：远看才出现，拉近就让位给泉名
    const far = clamp((dist - 118) / 30), first = [...this.force].map(i => this.nodes[i]); if (this.hover >= 0) first.unshift(this.nodes[this.hover])
    const at = (l: L) => { const s = springs[l.i]; const ok = project(s.x, s.y + .9, s.z, o); return ok ? pxScale(o[2]) : -1 }
    const seen = new Set<number>()
    for (const l of first) { if (seen.has(l.i)) continue; seen.add(l.i); const r = at(l); place(l, r > 0, true, o[0], o[1] - r, 1) }
    for (const l of this.rivers) {
      const m = NODES.flatMap((n, i) => n.river === l.river ? [springs[i]] : []), cx = m.reduce((s, p) => s + p.x, 0) / m.length, cz = m.reduce((s, p) => s + p.z, 0) / m.length
      const q = this.anchor[l.river!] ??= [cx, cz]; const y = m.reduce((s, p) => s + p.y, 0) / m.length; const ok = project(q[0], y + 5, q[1], o); place(l, ok && far > .5 && !this.dimmed, false, o[0], o[1], 3)
    }
    const th = dist > 230 ? 7 : dist > 175 ? 5 : dist > 125 ? 3.5 : 0
    // 「可以开挖」的泉最要紧，远看也尽量留着名字
    const sc = (l: L) => (this.soft.has(l.i) ? 50 : 0) + l.score + (l.on ? 1.5 : 0) + (l.el.dataset.w === 'ready' ? 5 : 0)
    const rest = this.nodes.filter(l => !seen.has(l.i)).sort((a, b) => sc(b) - sc(a))
    for (const l of rest) { const r = at(l), s = this.soft.has(l.i); place(l, r > 0 && (s || (!this.dimmed && sc(l) >= th)), false, o[0], o[1] - r, 3) }
  }
  anchor: Partial<Record<RiverId, [number, number]>> = {}
  dispose() { this.root.remove() }
}
export const neighbor = (id: string, dir: 'up' | 'down' | 'left' | 'right'): string | undefined => {
  const n = NODE_BY_ID[id], s = springs[INDEX[id]], list = dir === 'up' ? n.prereqs : dir === 'down' ? CHILDREN[id] : []
  if (dir === 'up' || dir === 'down') return [...list].sort((a, b) => Math.hypot(springs[INDEX[a]].x - s.x, springs[INDEX[a]].z - s.z) - Math.hypot(springs[INDEX[b]].x - s.x, springs[INDEX[b]].z - s.z))[0]
  let best: string | undefined, bd = 1e9; const sg = dir === 'right' ? 1 : -1
  NODES.forEach((m, i) => { const p = springs[i], dx = (p.x - s.x) * sg, dz = Math.abs(p.z - s.z); if (m.id === id || dx < 1.5 || dz > dx * 1.3) return; const d = dx + dz * 1.8; if (d < bd) { bd = d; best = m.id } }); return best
}

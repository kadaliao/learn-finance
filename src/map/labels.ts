import { NODES, RIVERS, CHILDREN, NODE_BY_ID, type RiverId } from '../content/graph.ts'
import type { Water } from '../state/store.ts'
import { springs, INDEX, DEPTH } from './world.ts'
import { clamp } from './math.ts'

const MARK: Record<Water, string> = { dry: '河床还干着', ready: '上游已通，可以开挖', trickle: '有细流，还没通', flowing: '通了' }
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const cn = (n: number) => n <= 10 ? NUM[n - 1] : n < 20 ? '十' + NUM[n - 11] : NUM[Math.floor(n / 10) - 1] + '十' + (n % 10 ? NUM[n % 10 - 1] : '')
interface L { el: HTMLElement; i: number; river?: RiverId; w: number; h: number; score: number; on: boolean; dn: boolean; k: number; x: number; y: number; a: number; since: number }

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
      this.nodes.push({ el, i, w: 28, h: 90, score: deg + (n.lab ? 1 : 0) + (DEPTH[i] === 0 ? 6 : 0), on: false, dn: false, k: 0, x: 0, y: 0, a: -1, since: -9 })
    })
    RIVERS.forEach(r => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'wm-r'; el.tabIndex = -1; el.style.setProperty('--rc', `var(--r-${r.id})`)
      const a = document.createElement('span'), b = document.createElement('small'); a.textContent = r.name; b.textContent = r.field; el.append(a, b); el.setAttribute('aria-label', `${r.name}，${r.field}`)
      el.onclick = e => { e.stopPropagation(); cb.river(r.id) }; this.root.append(el)
      this.rivers.push({ el, i: 0, river: r.id, w: 60, h: 120, score: 99, on: false, dn: false, k: 0, x: 0, y: 0, a: -1, since: -9 })
    })
    document.fonts?.ready.then(() => this.measure()); this.measure()
  }
  measure() { for (const l of [...this.nodes, ...this.rivers]) { l.w = l.el.offsetWidth || l.w; l.h = l.el.offsetHeight || l.h } this.measured = this.nodes[0].el.offsetWidth > 0 }
  setWater(w: Record<string, Water>) {
    this.water = w; NODES.forEach((n, i) => { const s = w[n.id] ?? 'dry', el = this.nodes[i].el; if (el.dataset.w !== s) { el.dataset.w = s; el.setAttribute('aria-label', `${n.title}，${MARK[s]}`) } })
  }
  setRoute(route?: string[]) { this.nodes.forEach(l => { const k = route?.indexOf(NODES[l.i].id) ?? -1, b = l.el.firstChild as HTMLElement; b.textContent = k >= 0 ? cn(k + 1) : ''; l.el.classList.toggle('no', k >= 0) }) }
  setSelected(i: number) { this.nodes.forEach(l => l.el.classList.toggle('sel', l.i === i)) }
  /** 排优先级、剔除重叠。project 把世界坐标变成 css 像素；free 是没被界面盖住的范围，ob 是另外要躲开的几块 */
  update(project: (x: number, y: number, z: number, out: number[]) => boolean, W: number, H: number, free: { l: number; t: number; r: number; b: number }, ob: number[][], dist: number, t: number, show: number, pxScale: (d: number) => number) {
    if (!this.measured) this.measure()
    const o = [0, 0, 0], boxes: number[][] = []
    const over = (b: number[], q: number[]) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]
    const clear = (b: number[]) => b[0] >= free.l && b[2] <= free.r && b[1] >= free.t && b[3] <= free.b && !ob.some(q => over(b, q))
    // 每眼泉在屏幕上的位置和半径：题签不许压在别的泉上，不然点泉会点到牌子
    const at = springs.map(s => project(s.x, s.y, s.z, o) ? [o[0], o[1], pxScale(o[2]) - 6] : undefined), pool = at.map(p => p && [p[0] - p[2], p[1] - p[2] * .6, p[0] + p[2], p[1] + p[2] * .6])
    const put = (l: L, on: boolean, b?: number[], must = false) => {
      if (on !== l.on && !must && t - l.since < .18 && !(l.on && !b)) on = l.on && !!b; if (on !== l.on) { l.on = on; l.since = t }
      if (on && b) { boxes.push(b); l.el.style.transform = `translate(${((b[0] + b[2] - l.w) / 2).toFixed(1)}px,${((b[1] + b[3] - l.h) / 2).toFixed(1)}px)` }
      const a = on ? show : 0; if (a !== l.a) { l.a = a; l.el.style.opacity = String(a); l.el.classList.toggle('on', on) }
    }
    /** 泉名：先试泉的上方，被工具栏或屏幕边截断就挂到下方，两边都放不下就不出 */
    const tag = (l: L, want: boolean, must: boolean, pad: number) => {
      const p = at[l.i]; let best: number[] | undefined, dn = false, off = 0, cost = 1e9
      if (want && show > .02 && p && p[0] > free.l && p[0] < free.r && p[1] > free.t - 20 && p[1] < free.b) for (const d of [l.dn, !l.dn]) for (const sx of must ? [0, -1, 1] : [0]) {
        const r = p[2] + 8, w = l.w / 2 + pad, x = must ? clamp(p[0] + sx * 34, free.l + w, free.r - w) : p[0], b = d ? [x - w, p[1] + r * .7, x + w, p[1] + r * .7 + l.h + pad] : [x - w, p[1] - r - l.h - pad, x + w, p[1] - r]
        if (!clear(b)) continue; const c = boxes.filter(q => over(b, q)).length * 4 + pool.filter((q, i) => q && i !== l.i && over(b, q)).length + (d ? .5 : 0) + (sx ? .7 : 0); if (!must && c >= 1) continue
        if (c < cost) { cost = c; best = b; dn = d; off = p[0] - x } }
      // 选中的那块无论如何要在：上下都放不下就立在泉边
      if (!best && must && p && l.el.classList.contains('sel')) for (const sg of [-1, 1]) { const x = p[0] + sg * (p[2] + 10 + l.w / 2), y = clamp(p[1] - l.h / 2, free.t, Math.max(free.t, free.b - l.h)), b = [x - l.w / 2, y, x + l.w / 2, y + l.h]; if (!best && b[0] >= free.l && b[2] <= free.r) { best = b; off = p[0] - x } }
      if (best && dn !== l.dn) { l.dn = dn; l.el.classList.toggle('dn', dn) } if (best && off !== l.k) { l.k = off; l.el.style.setProperty('--off', off.toFixed(1) + 'px') } put(l, !!best, best, must)
    }
    const seen = new Set<number>(), first = [...this.force].map(i => this.nodes[i]); first.sort((a, b) => +b.el.classList.contains('sel') - +a.el.classList.contains('sel')); if (this.hover >= 0) first.unshift(this.nodes[this.hover])
    for (const l of first) { if (seen.has(l.i)) continue; seen.add(l.i); tag(l, true, true, 1) }
    // 水系名：远看才出现，拉近就让位给泉名。先放水系正中，挤了就挪到自家别的泉旁边；窄屏装不下全图，画外的几条贴在边上指方向
    const far = dist > 133 && !this.dimmed && show > .02, narrow = W <= 760
    for (const l of this.rivers) {
      const m = NODES.flatMap((n, i) => n.river === l.river ? [springs[i]] : []), c = m.reduce((s, p) => ({ x: s.x + p.x / m.length, y: s.y + p.y / m.length, z: s.z + p.z / m.length }), { x: 0, y: 0, z: 0 })
      const spot = [c, ...[...m].sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))]; let best: number[] | undefined, pin = 0
      if (far) for (const k of [l.k, ...Array.from({ length: spot.length * 3 }, (_, i) => i)]) { const s = spot[k / 3 | 0], dy = [0, 46, -46][k % 3]; if (!project(s.x, s.y + 5, s.z, o)) continue; const b = [o[0] - l.w / 2, o[1] + dy - l.h, o[0] + l.w / 2, o[1] + dy]; if (clear(b) && !boxes.some(q => over(b, q))) { best = b; l.k = k; break } }
      if (far && !best && narrow) { project(c.x, c.y, c.z, o); pin = o[0] < W / 2 ? -1 : 1
        const y0 = clamp(o[1], free.t + 72, H - 240); for (let k = 0; k < 60 && !best; k++) { const y = y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9, x = pin < 0 ? 25 : W - 25, b = [x - 18, y - 68, x + 18, y]; if (clear(b) && !boxes.some(q => over(b, q))) best = b } }
      if (pin !== l.i) { l.i = pin; l.el.classList.toggle('pin', !!pin); l.el.classList.toggle('east', pin > 0); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight }
      put(l, !!best, best)
    }
    const th = dist > 230 ? 7 : dist > 175 ? 5 : dist > 125 ? 3.5 : 0
    // 「可以开挖」的泉最要紧，远看也尽量留着名字
    const sc = (l: L) => (this.soft.has(l.i) ? 50 : 0) + l.score + (l.on ? 1.5 : 0) + (l.el.dataset.w === 'ready' ? 5 : 0)
    for (const l of this.nodes.filter(l => !seen.has(l.i)).sort((a, b) => sc(b) - sc(a))) tag(l, this.soft.has(l.i) || (!this.dimmed && sc(l) >= th), false, 3)
  }
  dispose() { this.root.remove() }
}
export const neighbor = (id: string, dir: 'up' | 'down' | 'left' | 'right'): string | undefined => {
  const n = NODE_BY_ID[id], s = springs[INDEX[id]], list = dir === 'up' ? n.prereqs : dir === 'down' ? CHILDREN[id] : []
  if (dir === 'up' || dir === 'down') return [...list].sort((a, b) => Math.hypot(springs[INDEX[a]].x - s.x, springs[INDEX[a]].z - s.z) - Math.hypot(springs[INDEX[b]].x - s.x, springs[INDEX[b]].z - s.z))[0]
  let best: string | undefined, bd = 1e9; const sg = dir === 'right' ? 1 : -1
  NODES.forEach((m, i) => { const p = springs[i], dx = (p.x - s.x) * sg, dz = Math.abs(p.z - s.z); if (m.id === id || dx < 1.5 || dz > dx * 1.3) return; const d = dx + dz * 1.8; if (d < bd) { bd = d; best = m.id } }); return best
}

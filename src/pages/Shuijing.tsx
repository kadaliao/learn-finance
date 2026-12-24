import { useMemo, useState, type CSSProperties } from 'react'
import { ancestors, CHILDREN, depth, NODE_BY_ID, NODES, RIVERS, type River } from '../content/graph.ts'
import { nextUp, useStore, type Water } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { Scene, Spring, WATER_WORD } from '../app/art.tsx'
import { findNodes } from '../app/Tools.tsx'
import { prefetch, useArrive, useTitle, useWater } from '../app/hooks.ts'
import './shuijing.css'

const ROW = 92, LANE = 30
interface Chart { ids: string[]; lane: Record<string, number>; edges: { from: string; to: string; d: string }[]; lanes: number }
/** 把一条水系排成一张河道图：每眼泉占一行，从高到低；同一条河走同一股水道 */
function chart(r: River): Chart {
  const ids = NODES.filter(n => n.river === r.id).map((n, i) => [n.id, depth(n.id), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0])
  const row = Object.fromEntries(ids.map((x, i) => [x, i])), lane: Record<string, number> = {}, held: (string | undefined)[] = [], edges: Chart['edges'] = []
  let lanes = 1
  const free = (from = 0) => { let i = from; while (held[i]) i++; return i }
  for (const id of ids) {
    let L = held.indexOf(id); if (L < 0) L = free(); lane[id] = L; held[L] = undefined
    const kids = CHILDREN[id].filter(c => row[c] !== undefined).sort((a, b) => row[a] - row[b]); let used = false
    for (const c of kids) {
      let M = held.indexOf(c); if (M < 0) { M = !used ? L : free(L + 1); if (M === L) used = true; held[M] = c } lanes = Math.max(lanes, M + 1)
      const x0 = L * LANE + 24, x1 = M * LANE + 24, y0 = (row[id] + .5) * ROW, y1 = (row[c] + .5) * ROW, w = 5
      edges.push({ from: id, to: c, d: x0 === x1 ? `M${x0},${y0}` + Array.from({ length: row[c] - row[id] }, (_, i) => `q${i % 2 ? -w : w},${ROW / 2} 0,${ROW}`).join('') : `M${x0},${y0}C${x0},${y0 + ROW * .55} ${x1},${y0 + ROW * .4} ${x1},${y0 + ROW * .95}L${x1},${y1}` })
    }
    lanes = Math.max(lanes, L + 1)
  }
  return { ids, lane, edges, lanes }
}
const CHARTS = RIVERS.map(r => [r, chart(r)] as const)

export function Shuijing({ home = false }: { home?: boolean }) {
  useTitle('水经'); const h1 = useArrive(0), water = useWater(), [q, setQ] = useState(''), progress = useStore(s => s.progress), next = nextUp({ progress, preview: false })
  const hits = useMemo(() => q.trim() ? new Set(findNodes(q).map(n => n.id)) : undefined, [q])
  const cnt = (w: Water) => NODES.filter(n => water[n.id] === w).length
  return <main className="sj">
    <header className="sj-head"><Scene name="cover" className="unroll" /><div className="label"><h1 ref={h1} tabIndex={-1}><span>水经</span></h1></div></header>
    <div className="sj-top"><div><p className="sj-lead">八条水系，七十二眼泉，由高到低排好。先学上面的，水才淌得到下面。</p>
      <p className="sj-count">{cnt('flowing') ? `通了 ${cnt('flowing')} 眼，` : '一眼还没通，'}现在能开挖的有 {cnt('ready') + cnt('trickle')} 眼。{home && '这台设备画不出立体山水，从这里学也一样。'}</p></div>
      {next && <a className="btn big" href={to.lesson(next)}>{cnt('flowing') ? '接着学' : '从源头开始'}：{NODE_BY_ID[next].title}</a>}</div>
    <div className="sj-bar"><label className="sj-q"><span className="sr">筛选泉名</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="在水经里找" /></label>
      {!hits && <nav aria-label="八条水系">{RIVERS.map(r => <button key={r.id} style={{ '--rc': `var(--r-${r.id})` } as CSSProperties} onClick={() => { const e = document.getElementById(`r-${r.id}`); e?.scrollIntoView({ behavior: 'smooth' }); e?.querySelector('h2')?.focus({ preventScroll: true }) }}>{r.name}</button>)}</nav>}</div>
    {hits ? <section className="sj-hits" aria-live="polite"><p>{hits.size ? `找到 ${hits.size} 眼` : '没有找到。试试别的说法，或者用英文缩写，比如 npv、capm。'}</p><ul>{NODES.filter(n => hits.has(n.id)).map(n => <Row key={n.id} id={n.id} water={water} solo />)}</ul></section>
      : CHARTS.map(([r, c]) => <RiverPart key={r.id} r={r} c={c} water={water} />)}
  </main>
}

function RiverPart({ r, c, water }: { r: River; c: Chart; water: Record<string, Water> }) {
  const [hot, setHot] = useState<string>(), up = useMemo(() => hot ? ancestors(hot) : undefined, [hot]), done = c.ids.filter(x => water[x] === 'flowing').length, W = c.lanes * LANE + 18
  return <section className="sj-river" id={`r-${r.id}`} aria-label={r.name} style={{ '--rc': `var(--r-${r.id})`, '--gw': `${W}px` } as CSSProperties}>
    <header><h2 tabIndex={-1}><span>{r.name}</span></h2><div><b>{r.field}</b><p>{r.line}</p><p className="num">{done === 9 ? '九眼全通' : done ? `通了 ${done} 眼，还有 ${9 - done} 眼` : '还没开始'}</p></div></header>
    <div className="sj-chart"><svg width={W} height={c.ids.length * ROW} aria-hidden="true">{c.edges.map(e => <g key={e.from + e.to} className={`${water[e.from] === 'flowing' ? 'wet' : 'dry'} ${hot && (e.to === hot || up!.has(e.to)) ? 'hot' : ''}`}><path className="bed" d={e.d} /><path className="run" d={e.d} /></g>)}</svg>
      <ul onPointerLeave={() => setHot(undefined)}>{c.ids.map(id => <Row key={id} id={id} water={water} lane={c.lane[id]} onHot={setHot} dim={!!hot && hot !== id && !up!.has(id)} />)}</ul></div>
  </section>
}
function Row({ id, water, lane = 0, solo, onHot, dim }: { id: string; water: Record<string, Water>; lane?: number; solo?: boolean; onHot?(id: string): void; dim?: boolean }) {
  const n = NODE_BY_ID[id], far = n.prereqs.filter(x => solo || NODE_BY_ID[x].river !== n.river), out = CHILDREN[id].filter(x => solo || NODE_BY_ID[x].river !== n.river)
  const ref = (x: string) => <a key={x} href={to.lesson(x)} style={{ color: `var(--r-${NODE_BY_ID[x].river})` }}>{NODE_BY_ID[x].title}</a>
  return <li className={`sj-row ${water[id]} ${dim ? 'dim' : ''}`} style={{ '--x': `${lane * LANE + 24}px`, height: solo ? undefined : ROW } as CSSProperties} onPointerEnter={() => { onHot?.(id); prefetch(id) }}>
    <i className="dot"><Spring water={water[id]} size={26} /></i>
    <div className="sj-name"><a href={to.lesson(id)}>{n.title}</a><p>{n.gist}</p></div>
    <p className="sj-link">{far.length > 0 && <span>水从{far.map(ref)}来</span>}{out.length > 0 && <span>流去{out.map(ref)}</span>}</p>
    <em>{WATER_WORD[water[id]]}</em></li>
}

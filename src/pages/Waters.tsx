import { useId } from 'react'
import { NODE_BY_ID, RIVER_BY_ID } from '../content/graph.ts'
import type { Water } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { Seal, Spring } from '../app/art.tsx'
import { RichText } from '../app/RichText.tsx'
import { useSize, prefetch } from '../app/hooks.ts'

interface Stream { id: string; text: string }
interface P { self: string; streams: Stream[]; water: Record<string, Water>; dir: 'in' | 'out' }

/**
 * 一小段真实的水系。in：几条上游汇进这眼泉；out：这眼泉分流给下游。
 * 宽处每条河是一条竖着的水带，话就写在水面上；窄处主河贴着左边走，支流从右边进来。
 */
export function Waters({ self, streams, water, dir }: P) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), uid = useId().replace(/:/g, '')
  const n = streams.length, wide = w >= n * 210 && n <= 4 || (n === 1 && w >= 460)
  const color = (id: string) => `var(--r-${NODE_BY_ID[id].river})`
  const wetOf = (id: string) => dir === 'in' ? water[id] === 'flowing' : water[self] === 'flowing'
  const JOIN = 120, pool = 44
  const ribbons = wide && w ? streams.map((s, i) => {
    const col = Math.min(w / n, 420), left = (w - col * n) / 2, c = left + col * (i + .5), half = Math.min(col * .43, 176), mid = w / 2, end = 15, k = (i - (n - 1) / 2) * 20
    // 一岸一条三次曲线：上半截是宽水面，下半截收窄汇进潭里
    const y = (v: number) => dir === 'in' ? v : h - v, y1 = h - JOIN - pool, y2 = h - pool
    const wob = i % 2 ? 7 : -7
    const bank = (sg: number) => ({ x0: c + sg * (half - 6), x1: c + sg * half + wob, x2: mid + k + sg * end })
    const L = bank(-1), R = bank(1)
    const d = `M${L.x0},${y(0)}C${L.x0 - 8},${y(y1 * .35)} ${L.x1 + 10},${y(y1 * .7)} ${L.x1},${y(y1)}C${L.x1 - 4},${y(y1 + JOIN * .62)} ${L.x2},${y(y2 - JOIN * .5)} ${L.x2},${y(y2)}L${R.x2},${y(y2)}C${R.x2},${y(y2 - JOIN * .5)} ${R.x1 + 4},${y(y1 + JOIN * .62)} ${R.x1},${y(y1)}C${R.x1 + 10},${y(y1 * .7)} ${R.x0 - 8},${y(y1 * .35)} ${R.x0},${y(0)}Z`
    // 贴岸的两股一路流下来，中间几股从字的下面才露头，不压字
    const thread = [-.92, -.5, -.05, .42, .92].map(t => { const a = c + t * half, b = a + wob * .8, e = mid + k + t * end, edge = Math.abs(t) > .9
      return (edge ? `M${a},${y(0)}C${a - 6},${y(y1 * .35)} ${b + 8},${y(y1 * .7)} ${b},${y(y1)}` : `M${b},${y(y1 + 8)}`) + `C${b},${y(y1 + JOIN * .62)} ${e},${y(y2 - JOIN * .5)} ${e},${y(y2)}` })
    return { s, d, thread, wet: wetOf(s.id), col, left: left + col * i, half }
  }) : []
  const text = (s: Stream) => <a href={to.lesson(s.id)} onPointerEnter={() => prefetch(s.id)} className="w-text"><b><Spring water={water[s.id]} size={22} />{NODE_BY_ID[s.id].title}</b><span><RichText links={false}>{s.text}</RichText></span>
    {dir === 'in' && water[s.id] !== 'flowing' && <small>{RIVER_BY_ID[NODE_BY_ID[s.id].river].name}这一眼还没通</small>}</a>
  const me = <div className="w-self"><Seal text={NODE_BY_ID[self].title} size={76} /></div>
  return <div ref={ref} className={`waters ${dir} ${wide ? 'wide' : 'slim'}`}>
    {wide ? <><svg width={w} height={h} className="w-svg" aria-hidden="true">
      <defs>{ribbons.map((r, i) => <linearGradient key={i} id={`${uid}${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={dir === 'in' ? 0 : h} y2={dir === 'in' ? h : 0}><stop offset="0" style={{ stopColor: r.wet ? color(r.s.id) : 'var(--zheshi)', stopOpacity: .1 }} /><stop offset=".6" style={{ stopColor: r.wet ? color(r.s.id) : 'var(--zheshi)', stopOpacity: .2 }} /><stop offset="1" style={{ stopColor: r.wet ? color(dir === 'in' ? self : self) : 'var(--zheshi)', stopOpacity: r.wet ? .78 : .34 }} /></linearGradient>)}</defs>
      {ribbons.map((r, i) => <g key={i} className={r.wet ? 'wet' : 'dry'}><path d={r.d} fill={`url(#${uid}${i})`} />{r.thread.map((t, j) => <path key={j} className="thread" d={t} style={{ animationDelay: `${-j * 1.7}s` }} />)}</g>)}
    </svg>
      {dir === 'out' && me}
      <div className="w-cols" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 420px))`, [dir === 'in' ? 'paddingBottom' : 'paddingTop']: JOIN - 26 }}>{streams.map(s => <div key={s.id}>{text(s)}</div>)}</div>
      {dir === 'in' && me}</>
      : <>{dir === 'out' && me}<ul className="w-list">{streams.map(s => <li key={s.id} className={wetOf(s.id) ? 'wet' : 'dry'} style={{ '--rc': color(s.id) } as React.CSSProperties}><svg className="w-branch" viewBox="0 0 48 60" preserveAspectRatio="none" aria-hidden="true"><path d={dir === 'in' ? 'M48 24C22 24 17 34 14 60' : 'M14 0C15 18 22 24 48 24'} /></svg>{text(s)}</li>)}</ul>{dir === 'in' && me}</>}
  </div>
}

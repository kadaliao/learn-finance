import { useEffect, useRef, useState } from 'react'
import { fmt } from '../lib/fmt.ts'
import { rng, type Rng } from '../lib/rng.ts'
import { Button, Controls, Lab, linePath, Readout, Readouts, reducedMotion, Say, scale, Segmented, Slider, Stage, svgPoint, useFrame } from './kit.tsx'
import { dragProps, useOnScreen, useWidth } from './kit-game.ts'
import './order-book.css'

/* 价格一律用「分」的整数，数量用「手」（100 股）。1 手动 1 分正好是 1 元。 */
type Book = Record<number, number>
const START: { ask: Book; bid: Book } = {
  ask: { 1002: 3, 1003: 5, 1005: 10, 1006: 6, 1008: 14, 1010: 20 }, bid: { 1000: 4, 999: 6, 998: 9, 996: 12, 995: 7, 993: 16 },
}
const yuan = (p: number) => fmt(p / 100, 2)
export function sweep(book: Book, side: 1 | -1, lots: number) {
  const left: Book = { ...book }, fills: [number, number][] = []; let rest = lots
  for (const p of Object.keys(book).map(Number).sort((a, b) => side * (a - b))) { if (rest <= 0) break; const q = Math.min(rest, left[p]); if (q <= 0) continue; fills.push([p, q]); left[p] -= q; rest -= q; if (!left[p]) delete left[p] }
  const done = lots - rest, cost = fills.reduce((a, [p, q]) => a + p * q, 0)
  return { left, fills, done, avg: done ? cost / done : 0 }
}
const best = (b: Book, side: 1 | -1) => { const ks = Object.keys(b).map(Number); return ks.length ? (side > 0 ? Math.min(...ks) : Math.max(...ks)) : undefined }

function Column({ x, w, base, h, fill, eaten = 0 }: { x: number; w: number; base: number; h: number; fill: string; eaten?: number }) {
  return <g><rect x={x} y={base - h} width={w} height={h} fill={fill} />{eaten > 0 && <rect x={x} y={base - h} width={w} height={eaten} fill="var(--nijin)" />}<path d={`M${x},${base - h}h${w}`} stroke="var(--yuebai-hi)" strokeWidth="2" /></g>
}

/* ───────── 一、丢一个大市价单 ───────── */
function Sweep() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [book, setBook] = useState(START), [side, setSide] = useState<1 | -1>(1), [lots, setLots] = useState(10)
  const [last, setLast] = useState<{ side: 1 | -1; done: number; avg: number; mid: number; after?: number; want: number; end: number } | null>(null)
  const narrow = W < 520, H = 290, base = H - 34, lo = 992, n = 20, cw = (W - 12) / n, X = (p: number) => 6 + (p - lo) * cw, hh = (q: number) => q * 10
  const live = side > 0 ? book.ask : book.bid, r = sweep(live, side, lots), a = best(book.ask, 1), b = best(book.bid, -1), mid = a && b ? (a + b) / 2 : undefined
  const depth = Object.values(live).reduce((x, y) => x + y, 0), slip = mid && r.done ? side * (r.avg - mid) : 0
  const fire = () => { if (!r.done || !mid) return; const next = side > 0 ? { ...book, ask: r.left } : { ...book, bid: r.left }; setBook(next); setLast({ side, done: r.done, avg: r.avg, mid, after: best(r.left, side), want: lots, end: r.fills.at(-1)![0] }) }
  const upto = (p: number) => { const s = p >= 1001 ? 1 : -1, bk = s > 0 ? book.ask : book.bid; setSide(s); setLast(null); const q = Object.entries(bk).filter(([k]) => s * (+k - p) <= 0).reduce((x, [, v]) => x + v, 0); if (q) setLots(Math.min(50, q)) }
  const name = side > 0 ? '买' : '卖'
  return <>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`订单簿。买一 ${b ? yuan(b) : '空'}，卖一 ${a ? yuan(a) : '空'}`} className="order-book-svg" onPointerDown={e => upto(Math.floor((svgPoint(e, svg.current!).x - 6) / cw) + lo)}>
        <rect width={W} height={H} fill="var(--juan-light)" opacity=".3" />
        {mid && <><line x1={X(mid) + cw / 2} x2={X(mid) + cw / 2} y1="40" y2={base} stroke="var(--mo)" strokeDasharray="2 5" /><text x={X(mid) + cw / 2} y="30" textAnchor="middle">中间价 {fmt(mid / 100, 3)}</text></>}
        {Array.from({ length: n }, (_, i) => lo + i).map(p => { const q = book.ask[p] ?? book.bid[p] ?? 0, ask = p >= 1001, f = r.fills.find(z => z[0] === p)?.[1] ?? 0
          return <g key={p}>{q > 0 && <><Column x={X(p) + 1.5} w={cw - 3} base={base} h={hh(q)} eaten={hh(f)} fill={ask ? 'var(--r-gu)' : 'var(--shiqing)'} /><text x={X(p) + cw / 2} y={base - hh(q) - 7} textAnchor="middle" style={{ fontSize: narrow ? 11 : 13 }}>{narrow ? q : q * 100}</text></>}
            {(!narrow || (p - 1000) % 5 === 0 || p === 1002) && !(narrow && p === 1000 ? false : narrow && p === 1002) && <text x={X(p) + cw / 2} y={base + 20} textAnchor="middle" style={{ fontSize: narrow ? 12 : 11.5 }}>{yuan(p)}</text>}</g> })}
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--zheshi)" strokeWidth="3" />
        <text x="10" y="24" style={{ fill: 'var(--shiqing)', fontWeight: 600 }}>想买的人</text><text x={W - 10} y="24" textAnchor="end" style={{ fill: 'var(--r-gu)', fontWeight: 600 }}>想卖的人</text>
        {last && <text className="order-book-big" x={W / 2} y="68" textAnchor="middle">均价 {fmt(last.avg / 100, 3)}</text>}
      </svg>
    </Stage>
    <div className="order-book-row"><Segmented label="方向" value={side > 0 ? 'b' : 's'} onChange={v => { setSide(v === 'b' ? 1 : -1); setLast(null) }} options={[{ id: 'b', text: '市价买' }, { id: 's', text: '市价卖' }]} /><Button onClick={fire} disabled={!r.done || !mid}>丢进去</Button><Button quiet onClick={() => { setBook(START); setLast(null) }}>等新单子补上</Button></div>
    <Say>{last ? <>一口气{last.side > 0 ? '买' : '卖'}了 {fmt(last.done * 100, 0)} 股，均价 {fmt(last.avg / 100, 3)} 元，比中间价 {fmt(last.mid / 100, 3)} 每股{last.side > 0 ? '多付' : '少收'} {fmt(Math.abs(last.avg - last.mid) / 100, 3)} 元。{last.done < last.want ? '对面的水全抽干了，剩下的没处成交。' : last.after ? `现在${last.side > 0 ? '卖一' : '买一'}退到了 ${yuan(last.after)}，后来的人面对的就是这个价。` : '这一边的挂单刚好吃空了。'}</>
      : !r.done || !mid ? <>有一边的水已经干了，没有对手就没有价格。等新单子补上来再试。</>
      : r.fills.length === 1 ? <>你想{name} {fmt(lots * 100, 0)} 股，{side > 0 ? '卖一' : '买一'}那一格就够，全按 {yuan(r.fills[0][0])} 成交。每股只付半个价差的过路费。</>
      : <>你想{name} {fmt(lots * 100, 0)} 股，第一格不够吃，得一格格往{side > 0 ? '上' : '下'}够，最后一口吃到 {yuan(r.fills.at(-1)![0])}。金色是会被你抽走的水。</>}</Say>
    <Readouts><Readout label="预计均价" value={r.done ? fmt(r.avg / 100, 3) : '—'} /><Readout label="每股滑点（相对中间价）" value={r.done && mid ? fmt(slip / 100, 3) : '—'} /><Readout label="滑点总共花掉" value={r.done && mid ? `${fmt(slip * r.done, 0)} 元` : '—'} tone={slip * r.done > 100 ? 'bad' : undefined} /><Readout label={`这一边还挂着`} value={`${fmt(depth * 100, 0)} 股`} /></Readouts>
    <Controls><Slider label="下单数量（也可以直接点水柱，吃到那一格为止）" value={lots} min={1} max={60} onChange={v => { setLots(v); setLast(null) }} show={v => `${fmt(v * 100, 0)} 股`} /></Controls>
  </>
}

/* ───────── 二、做市六十秒 ───────── */
const LEN = 60, SIZE = 5, CAP = 40, FAR = 3
interface Drop { p: number; side: 1 | -1; q: number; bad: boolean; age: number }
export interface Game { t: number; m: number; v: number; view: number; bid: number; ask: number; qb: number; qa: number; rb: number; ra: number; inv: number; cash: number; edge: number; info: number; hits: number; trades: number; quiet: number; drops: Drop[]; path: [number, number][]; note: string; on: boolean; exit: number; over: boolean; r: Rng }
export const fresh = (seed: number): Game => ({ t: 0, m: 1000, v: 1000, view: 1000, bid: 998, ask: 1002, qb: SIZE, qa: SIZE, rb: 0, ra: 0, inv: 0, cash: 0, edge: 0, info: 0, hits: 0, trades: 0, quiet: 5, drops: [], path: [[0, 0]], note: '', on: true, exit: 0, over: false, r: rng(seed) })
const crowd = (p: number, m: number) => { const d = Math.abs(p - m); return d < FAR - .5 ? 0 : 5 + (d - FAR) * 1.4 + (Math.abs(Math.sin(p * 12.9898) * 43758.5453) % 1) * 5 }
const mark = (g: Game) => g.cash + g.inv * g.m
/** 玩家在 side 方向成交 q 手：side=1 是玩家卖出（被买走） */
function fill(g: Game, side: 1 | -1, q: number, bad: boolean) {
  const p = side > 0 ? g.ask : g.bid; g.inv -= side * q; g.cash += side * p * q; g.trades++
  if (side > 0) { g.qa -= q; if (g.qa <= 0) g.ra = .8 } else { g.qb -= q; if (g.qb <= 0) g.rb = .8 }
  if (bad) { g.info += side * (p - g.v) * q; g.hits++ } else g.edge += side * (p - g.m) * q
  g.drops.push({ p, side, q, bad, age: 0 })
}
const canAsk = (g: Game) => g.on && g.qa > 0 && g.inv > -CAP, canBid = (g: Game) => g.on && g.qb > 0 && g.inv < CAP
export function step(g: Game, dt: number) {
  if (g.over) return; const r = g.r; g.t += dt; g.quiet -= dt
  g.v += r.normal() * .55 * Math.sqrt(dt); g.m += (g.v - g.m) * (1 - Math.exp(-2.2 * dt))
  if (g.ra > 0 && (g.ra -= dt) <= 0) g.qa = SIZE; if (g.rb > 0 && (g.rb -= dt) <= 0) g.qb = SIZE
  // 知道消息的人：真价先跳，他先动手，盘口随后才跟上
  if (g.quiet <= 0 && g.t < LEN - 3 && r.next() < .13 * dt) {
    const j = (r.next() < .5 ? -1 : 1) * r.int(4, 8); g.v += j; g.quiet = 4
    if (j > 0 && canAsk(g) && g.ask < g.v) { const p = g.ask, q = g.qa; fill(g, 1, q, true); g.note = `有人知道好消息，抢在你前面把你的 ${q * 100} 股卖单全买走了。你在 ${yuan(p)} 卖掉的货，转眼值 ${yuan(g.v)}。` }
    else if (j < 0 && canBid(g) && g.bid > g.v) { const p = g.bid, q = g.qb; fill(g, -1, q, true); g.note = `有人知道坏消息，把 ${q * 100} 股全倒给了你。你在 ${yuan(p)} 接的货，转眼只值 ${yuan(g.v)}。` }
    else g.note = `刚才${j > 0 ? '利好' : '利空'}传开，价格跳了一截，你的单子没被捞到。`
  }
  // 你的报价已经落在盘口外：立刻被捡漏
  const bb = Math.round(g.m) - FAR, ba = Math.round(g.m) + FAR
  if (canAsk(g) && g.ask <= bb) { const q = g.qa; fill(g, 1, q, true); g.note = `价格已经走了，你的卖单还挂在 ${yuan(g.ask)}，被人捡了便宜。快挪。` }
  if (canBid(g) && g.bid >= ba) { const q = g.qb; fill(g, -1, q, true); g.note = `价格已经走了，你的买单还挂在 ${yuan(g.bid)}，被人捡了便宜。快挪。` }
  // 散单：急着成交，嫌贵也会走
  if (r.next() < 3 * dt) { const buy = r.next() < .5, w = .6 - Math.log(1 - r.next()) * 1.9, want = r.int(1, 3)
    if (buy && canAsk(g) && g.ask < ba && g.ask - g.m <= w) fill(g, 1, Math.min(want, g.qa), false)
    if (!buy && canBid(g) && g.bid > bb && g.m - g.bid <= w) fill(g, -1, Math.min(want, g.qb), false) }
  g.view += (g.m - g.view) * (1 - Math.exp(-3 * dt)); g.drops = g.drops.filter(d => (d.age += dt) < 1.1)
  if (g.t - g.path.at(-1)![0] > .4) g.path.push([g.t, mark(g)])
  if (g.t >= LEN) { g.t = LEN; let q = Math.abs(g.inv), d = FAR; while (q > 0) { const x = Math.min(q, 6); g.exit += x * d; q -= x; d++ } g.path.push([LEN, mark(g)], [LEN, mark(g) - g.exit]); g.over = true }
}
export const total = (g: Game) => mark(g) - g.exit
const cash = (x: number) => `${x < -.5 ? '−' : x > .5 ? '+' : ''}${fmt(Math.abs(x), 0)}`

function Maker() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg), seen = useOnScreen(svg)
  const g = useRef<Game>(fresh(7)), [, paint] = useState(0), [mode, setMode] = useState<'idle' | 'run' | 'pause' | 'over'>('idle'), [high, setHigh] = useState<number | null>(null)
  const redraw = () => paint(x => x + 1), s = g.current
  useEffect(() => { if (!seen && mode === 'run') setMode('pause') }, [seen, mode])
  useFrame(dt => { step(g.current, dt); if (g.current.over) { setMode('over'); const v = total(g.current); setHigh(h => h === null ? v : Math.max(h, v)) } redraw() }, mode === 'run')
  const start = () => { g.current = fresh(Date.now() & 0xffffff); setMode('run') }
  const quote = (bid: number, ask: number) => { const c = Math.round(s.m); bid = Math.max(c - 11, Math.min(c + 9, bid)); ask = Math.max(bid + 1, Math.min(c + 11, ask)); s.bid = bid; s.ask = ask; redraw() }
  const act = { left: () => quote(s.bid - 1, s.ask - 1), right: () => quote(s.bid + 1, s.ask + 1), tight: () => s.ask - s.bid > 2 ? quote(s.bid + 1, s.ask - 1) : undefined, wide: () => quote(s.bid - 1, s.ask + 1), pull: () => { s.on = !s.on; redraw() } }
  const toggle = () => setMode(mode === 'run' ? 'pause' : 'run')
  const key = (e: React.KeyboardEvent) => { const f = { ArrowLeft: act.left, ArrowRight: act.right, ArrowUp: act.wide, ArrowDown: act.tight, c: act.pull }[e.key] ?? (e.key === ' ' ? (mode === 'run' || mode === 'pause' ? toggle : start) : undefined); if (f) { e.preventDefault(); f() } }
  const narrow = W < 520, H = 340, base = H - 30, R = narrow ? 8 : 11, cw = W / (2 * R + 1), X = (p: number) => W / 2 + (p - s.view) * cw, on = mode === 'run' || mode === 'pause'
  const cols: number[] = []; for (let p = Math.floor(s.view - R - 1); p <= s.view + R + 1; p++) cols.push(p)
  const val = mark(s), calm = reducedMotion()
  const flag = (p: number, kind: 'bid' | 'ask') => { const k = kind === 'ask', q = k ? s.qa : s.qb, dead = !s.on || (k ? s.inv <= -CAP : s.inv >= CAP), x = X(p), top = base - 118, col = k ? 'var(--r-gu)' : 'var(--shiqing)'
    return <g className="order-book-flag" {...dragProps(svg, z => { const v = Math.round(s.view + (z.x - W / 2) / cw); k ? quote(Math.min(s.bid, v - 1), v) : quote(v, Math.max(s.ask, v + 1)) })} opacity={dead ? .35 : 1}>
      <rect x={x - 28} y={top - 34} width="56" height={base - top + 34} fill="transparent" />
      <rect x={x - cw / 2 + 1} y={base - q * 13} width={cw - 2} height={q * 13} fill="var(--nijin)" stroke={col} strokeWidth="2" />
      <line x1={x} x2={x} y1={top} y2={base} stroke={col} strokeWidth="2.5" /><path d={k ? `M${x},${top - 30}h50v26h-50z` : `M${x},${top - 30}h-50v26h50z`} fill={col} /><text x={x + (k ? 25 : -25)} y={top - 12} textAnchor="middle" style={{ fill: 'var(--yuebai-hi)', fontWeight: 600 }}>{yuan(p)}</text></g> }

  const parts: [string, number, string][] = [['散单付的价差', s.edge, '一买一卖之间赚到的过路费'], ['知情者赚走的', s.info, `${s.hits} 次被人抢先`], ['存货涨跌', mark(s) - s.edge - s.info, '手里压着货，价格自己在动'], ['收摊时抛掉存货', -s.exit, `剩 ${Math.abs(s.inv) * 100} 股，付市价单的代价`]]
  const big = Math.max(20, ...parts.map(p => Math.abs(p[1]))), fin = total(s)
  let say: React.ReactNode
  if (mode === 'idle') say = <><b>在中间价两边挂一个买价、一个卖价，等散单来成交，赚中间的差。</b>价格会走，偶尔还有人比你先知道消息；别让手里压太多货，六十秒后按市价清仓结算。</>
  else if (mode === 'over') say = fin >= 0 ? <>这一局净赚 {fmt(fin, 0)} 元。价差收了 {fmt(s.edge, 0)} 元，其中 {fmt(Math.max(0, -s.info), 0)} 元又交给了知道消息的人。报得越宽越不怕他们，可散单也就不来找你了。</>
    : <>这一局亏了 {fmt(-fin, 0)} 元。{-s.info > Math.abs(parts[2][1]) + s.exit ? '主要是喂给了知道消息的人。你分不清来的是谁，只能把价差开得宽一点，让散单替他们买单。' : '主要亏在存货上。货压多了，就该把两边报价一起往外挪，让别人愿意把它拿走。'}</>
  else if (s.note && s.drops.some(d => d.bad)) say = s.note
  else if (Math.abs(s.inv) >= 20) say = <>你手里{s.inv > 0 ? `压着 ${s.inv * 100} 股` : `欠着 ${-s.inv * 100} 股`}，价格每动一分就是 {Math.abs(s.inv)} 元。把两面旗一起往{s.inv > 0 ? '左' : '右'}挪，{s.inv > 0 ? '少收货、快出货' : '少出货、快补货'}。</>
  else if (!s.on) say = <>单子撤了，没人能占你便宜，也没人给你钱。</>
  else if (s.ask - s.m >= FAR - .5 && s.m - s.bid >= FAR - .5) say = <>你的两边都不比别人的报价好，散单轮不到你。收窄一点。</>
  else if (s.ask < s.m || s.bid > s.m) say = <>中间价跑到你报价的外面去了，正在赔本成交，赶紧把旗挪过来。</>
  else say = s.note || <>散单一笔笔来，买的卖的都付你一点价差。买卖差不多的时候，你手里不剩货，最踏实。</>

  return <>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="order-book-svg" tabIndex={0} role="application" aria-label={`做市。左右键一起挪报价，上下键放宽或收窄，C 撤单，空格暂停。买价 ${yuan(s.bid)}，卖价 ${yuan(s.ask)}`} onKeyDown={key}>
        <rect width={W} height={H} fill="var(--juan-light)" opacity=".3" />
        {cols.map(p => { const q = mode === 'over' ? 0 : crowd(p, s.m); return <g key={p}>{q > 0 && <Column x={X(p) - cw / 2 + 1} w={cw - 2} base={base} h={q * 9} fill={p > s.m ? 'color-mix(in srgb, var(--r-gu) 62%, var(--yuebai-hi))' : 'color-mix(in srgb, var(--shiqing) 62%, var(--yuebai-hi))'} />}{p % (narrow ? 4 : 2) === 0 && mode !== 'over' && <text x={X(p)} y={base + 19} textAnchor="middle" style={{ fontSize: 12 }}>{yuan(p)}</text>}</g> })}
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--zheshi)" strokeWidth="3" />
        {mode !== 'over' && <><line x1={X(s.m)} x2={X(s.m)} y1="64" y2={base} stroke="var(--mo)" strokeDasharray="2 5" />{flag(s.bid, 'bid')}{flag(s.ask, 'ask')}
          {s.drops.map((d, i) => <text key={i} className="order-book-drop" x={X(d.p) + d.side * 26} y={base - 70 - (calm ? 0 : d.age * 46)} textAnchor="middle" opacity={1 - d.age / 1.2} style={{ fill: d.bad ? 'var(--zhusha)' : 'var(--mo)', fontSize: d.bad ? 26 : 19 }}>{d.side > 0 ? '卖' : '买'}{d.q * 100}</text>)}
          {/* 顶上：时辰与存货秤 */}
          <rect x="0" y="0" width={W} height="6" fill="var(--line)" /><rect x="0" y="0" width={W * s.t / LEN} height="6" fill="var(--nijin)" />
          <text x="10" y="28">还剩 {Math.ceil(LEN - s.t)} 秒</text><text x={W / 2} y="28" textAnchor="middle">{s.inv === 0 ? '手里没货' : s.inv > 0 ? `存货 ${s.inv * 100} 股` : `欠货 ${-s.inv * 100} 股`}</text>
          <path d={`M${W / 2},36v14`} stroke="var(--mo)" /><rect x={s.inv > 0 ? W / 2 : W / 2 + s.inv / CAP * W * .3} y="38" width={Math.abs(s.inv) / CAP * W * .3} height="10" fill={Math.abs(s.inv) >= 20 ? 'var(--zhusha)' : 'var(--shilv)'} />
          <text x={W - 10} y="28" textAnchor="end" className="order-book-cash">{cash(val)} 元</text></>}
        {(mode === 'idle' || mode === 'pause') && <g className="order-book-veil"><rect y={H / 2 - 74} width={W} height="60" fill="var(--touqing)" opacity=".9" /><text x={W / 2} y={H / 2 - 36} textAnchor="middle">{mode === 'idle' ? '拖两面旗，定你的买价和卖价' : '停在这里'}</text></g>}
        {mode === 'over' && (() => { const ys = s.path.map(p => p[1]), lo = Math.min(0, ...ys), hi = Math.max(10, ...ys), y = scale(lo, hi, base - 14, 74), x = scale(0, LEN, 14, W - 14); return <><text className="order-book-big" x={W / 2} y="46" textAnchor="middle" style={{ fill: fin >= 0 ? 'var(--r-zhang)' : 'var(--zhusha)' }}>{cash(fin)} 元</text><line x1="14" x2={W - 14} y1={y(0)} y2={y(0)} stroke="var(--mo-2)" strokeDasharray="4 4" /><path d={linePath(s.path.map(([t, v]) => [x(t), y(v)] as const))} fill="none" stroke="var(--touqing)" strokeWidth="2.5" /><text x="14" y={base + 19}>开市</text><text x={W - 14} y={base + 19} textAnchor="end">收摊清仓</text></> })()}
      </svg>
    </Stage>
    <div className="order-book-row">
      {!on ? <Button onClick={start}>{mode === 'over' ? '再来一局' : '开市'}</Button> : <><Button onClick={toggle}>{mode === 'run' ? '停一停' : '接着做'}</Button><Button quiet onClick={start}>重来</Button></>}
      <span className="order-book-pad"><Button quiet onClick={act.left} disabled={!on}>都往左</Button><Button quiet onClick={act.right} disabled={!on}>都往右</Button><Button quiet onClick={act.tight} disabled={!on}>收窄</Button><Button quiet onClick={act.wide} disabled={!on}>放宽</Button><Button quiet onClick={act.pull} disabled={!on}>{s.on ? '撤单' : '挂回去'}</Button></span>
    </div>
    <Say>{say}</Say>
    {mode === 'over' ? <div className="order-book-bill">{parts.map(([n, v, why]) => <div key={n}><b>{n}</b><i><u style={{ width: `${Math.abs(v) / big * 50}%`, [v < 0 ? 'right' : 'left']: '50%', background: v < 0 ? 'var(--zhusha)' : 'var(--shilv)' }} /></i><output>{cash(v)}</output><small>{why}</small></div>)}{high !== null && <p>你最好的一局：{cash(high)} 元</p>}</div>
      : <Readouts><Readout label="你的价差" value={`${s.ask - s.bid} 分`} /><Readout label="赚到的价差" value={`${cash(s.edge)} 元`} /><Readout label="被知情者赚走" value={`${cash(s.info)} 元`} tone={s.info < -1 ? 'bad' : undefined} /><Readout label="成交" value={`${s.trades} 笔`} /></Readouts>}
  </>
}

export default function OrderBook() {
  const [tab, setTab] = useState<'sweep' | 'maker'>('sweep')
  return <Lab>
    <Segmented<"sweep" | "maker"> label="玩法" value={tab} onChange={setTab} options={[{ id: 'sweep', text: '丢一个大市价单' }, { id: 'maker', text: '做市六十秒' }]} />
    {tab === 'sweep' ? <Sweep /> : <Maker />}
    <small className="order-book-note">盘口和来客都是编的。1 手 = 100 股，价格动 1 分，1 手就是 1 元；没算手续费。</small>
  </Lab>
}

import { useRef, useState } from 'react'
import { fmt, normCdf } from '../lib/fmt.ts'
import { Button, Controls, Lab, linePath, Readout, Readouts, Say, scale, Stage } from './kit.tsx'
import { dragProps, useWidth } from './kit-game.ts'
import './options.css'

type Kind = 'C' | 'P' | 'S'
interface Leg { id: number; kind: Kind; side: 1 | -1; k: number }
const S0 = 100, SIG = 0.25, T = 0.25, LO = 60, HI = 140, MAX = 6
/** 利率设为 0 的 BSM，看跌价由平价推出，保证手算对得上 */
export const premium = (kind: 'C' | 'P', k: number) => {
  const sd = SIG * Math.sqrt(T), d1 = Math.log(S0 / k) / sd + sd / 2
  const c = Math.round((S0 * normCdf(d1) - k * normCdf(d1 - sd)) * 100) / 100
  return kind === 'C' ? c : Math.round((c - S0 + k) * 100) / 100
}
type L = Pick<Leg, 'kind' | 'side' | 'k'>
const one = (l: L, s: number) => l.side * (l.kind === 'S' ? s - S0 : Math.max(0, l.kind === 'C' ? s - l.k : l.k - s) - premium(l.kind, l.k))
export const total = (legs: readonly L[], s: number) => legs.reduce((a, l) => a + one(l, s), 0)
/** 从左到右每一段的斜率，去掉没有拐弯的行权价 */
function shape(legs: readonly L[]) {
  const ks = [...new Set(legs.filter(l => l.kind !== 'S').map(l => l.k))].sort((a, b) => a - b)
  let cur = legs.reduce((a, l) => a + (l.kind === 'S' ? l.side : l.kind === 'P' ? -l.side : 0), 0)
  const slopes = [cur], kinks: number[] = []
  for (const k of ks) { const d = legs.reduce((a, l) => a + (l.kind !== 'S' && l.k === k ? l.side : 0), 0); if (d) { cur += d; slopes.push(cur); kinks.push(k) } }
  return { slopes, kinks }
}
export function stats(legs: readonly L[]) {
  const { slopes, kinks } = shape(legs), right = slopes.at(-1)!
  const xs = [0, ...kinks], ys = xs.map(x => total(legs, x)), zeros: number[] = []
  xs.forEach((x, i) => { const y = ys[i], s = slopes[i], z = x - y / s, next = xs[i + 1] ?? Infinity
    if (Math.abs(y) < 1e-9) { if (x > 0) zeros.push(x) } else if (s && z > x + 1e-9 && z < next - 1e-9) zeros.push(z) })
  return { max: right > 0 ? Infinity : Math.max(...ys), min: right < 0 ? -Infinity : Math.min(...ys), zeros }
}
function nameOf(legs: readonly L[]): string | undefined {
  const { slopes } = shape(legs), stock = legs.some(l => l.kind === 'S')
  return ({
    '1': '持有标的', '-1': '做空标的', '0,1': stock ? '保护性看跌' : '买入看涨', '-1,0': stock ? '空头加看涨保险' : '买入看跌', '0,-1': '卖出看涨',
    '1,0': stock ? '备兑看涨' : '卖出看跌', '-1,1': '跨式', '-1,0,1': '宽跨式', '1,-1': '卖出跨式', '1,0,-1': '卖出宽跨式',
    '0,1,0': '牛市价差', '0,-1,0': '熊市价差', '0,1,-1,0': '蝶式', '0,1,0,-1,0': '鹰式', '0,-1,1,0': '卖出蝶式', '1,0,1': '领口的反面', '0,1,2': '两档看涨', '0,2': '两份看涨', '0': '全部抵消',
  } as Record<string, string>)[slopes.join()]
}
const GOALS: { name: string; ask: string; legs: L[]; why: string }[] = [
  { name: '保护性看跌', ask: '手里有股票，不想卖，只怕它大跌。', legs: [{ kind: 'S', side: 1, k: 100 }, { kind: 'P', side: 1, k: 95 }], why: '跌破 95 的部分由看跌期权赔给你，权利金就是保费。' },
  { name: '跨式', ask: '财报明天出。会大动，但不知道往哪边。', legs: [{ kind: 'C', side: 1, k: 100 }, { kind: 'P', side: 1, k: 100 }], why: '两边都买，付两份权利金。最怕的是什么都没发生。' },
  { name: '牛市价差', ask: '觉得会涨，但涨不了太多，想少花点权利金。', legs: [{ kind: 'C', side: 1, k: 100 }, { kind: 'C', side: -1, k: 110 }], why: '把 110 以上的涨幅卖给别人，换回一部分权利金。' },
  { name: '蝶式', ask: '赌它哪儿也不去，就停在 100 附近。赌错了只想亏一点。', legs: [{ kind: 'C', side: 1, k: 90 }, { kind: 'C', side: -1, k: 100 }, { kind: 'C', side: -1, k: 100 }, { kind: 'C', side: 1, k: 110 }], why: '中间卖两份，两翼各买一份，亏损被夹在很小的范围里。' },
]
const same = (a: readonly L[], b: readonly L[]) => { for (let s = 0; s <= 200; s += 5) if (Math.abs(total(a, s) - total(b, s)) > 0.03) return false; return true }
const canonical = (a: readonly L[], b: readonly L[]) => { const f = (x: readonly L[]) => x.map(l => l.kind + l.side + (l.kind === 'S' ? '' : l.k)).sort().join(); return f(a) === f(b) }
const word = (l: L) => (l.side > 0 ? '买' : '卖') + (l.kind === 'S' ? '标的' : l.kind === 'C' ? '看涨' : '看跌')
const TONE: Record<Kind, string> = { C: 'var(--r-shi)', P: 'var(--r-heng)', S: 'var(--r-zhai)' }
const signed = (x: number) => (x > 0.004 ? '+' : x < -0.004 ? '−' : '') + fmt(Math.abs(x), 2)
const money = (x: number) => x === Infinity ? '没有上限' : x === -Infinity ? '没有上限' : signed(x)
const TRAY: { kind: Kind; side: 1 | -1 }[] = [{ kind: 'C', side: 1 }, { kind: 'P', side: 1 }, { kind: 'S', side: 1 }, { kind: 'C', side: -1 }, { kind: 'P', side: -1 }, { kind: 'S', side: -1 }]
const Icon = ({ kind, side }: { kind: Kind; side: 1 | -1 }) => {
  const p = kind === 'S' ? 'M4,22L44,4' : kind === 'C' ? 'M4,18H24L42,4' : 'M6,4L24,18H44'
  return <svg viewBox="0 0 48 26" width="48" height="26" aria-hidden><path d="M2,13H46" stroke="var(--line)" /><path d={p} transform={side < 0 ? 'translate(0 26) scale(1 -1)' : undefined} fill="none" stroke={TONE[kind]} strokeWidth="3" strokeLinejoin="round" /></svg>
}

let uid = 1
const make = (l: L): Leg => ({ ...l, id: uid++ })
export default function Options() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [goal, setGoal] = useState<number>(0), [done, setDone] = useState<string[]>([])
  const [legs, setLegs] = useState<Leg[]>(() => [make({ kind: 'S', side: 1, k: 100 })])
  const [end, setEnd] = useState(82)
  const target = GOALS[goal] as (typeof GOALS)[number] | undefined
  const hit = !!target && same(legs, target.legs)
  const solved = done.concat(hit && !done.includes(target.name) ? [target.name] : [])
  if (solved.length !== done.length) setDone(solved)

  const narrow = W < 520, mL = 44, mR = 14, H = narrow ? 270 : 330, ROW = 44
  const reach = Math.max(...Array.from({ length: 13 }, (_, i) => Math.abs(total(legs, 70 + i * 5))), 0)
  const Y = reach > 45 ? 90 : reach > 12 || !legs.length && goal !== 3 ? 34 : 16
  const x = scale(LO, HI, mL, W - mR), y = scale(Y, -Y, 14, H - 30)
  const samples = [LO, ...new Set(legs.filter(l => l.kind !== 'S').map(l => l.k)), HI].sort((a, b) => a - b)
  const line = (f: (s: number) => number, ks = samples) => linePath(ks.map(s => [x(s), y(f(s))] as const))
  const area = `${line(s => total(legs, s))}L${x(HI)},${y(0)}L${x(LO)},${y(0)}Z`
  const now = total(legs, end), st = stats(legs), name = nameOf(legs)
  const fullH = H + Math.max(1, legs.length) * ROW + 8
  const setK = (id: number, k: number) => setLegs(ls => ls.map(l => l.id === id ? { ...l, k: Math.max(70, Math.min(130, Math.round(k / 5) * 5)) } : l))
  const choose = (i: number) => { setGoal(i); setLegs(i === 0 ? [make({ kind: 'S', side: 1, k: 100 })] : []) }
  const boatY = y(0)

  let say: React.ReactNode
  if (!legs.length) say = target ? <><b>{target.ask}</b>照着金色虚线的山形，从下面挑积木来拼。</> : <>台面是空的，水面就是不赚不亏。放一块积木上去看看。</>
  else if (hit) say = <>对上了，这叫<b>{target.name}</b>。{target.why}{!canonical(legs, target.legs) && '你用的不是教科书上那几块，形状却分毫不差：将来的钱一样，今天的价钱就得一样。'}</>
  else {
    const what = name ? `你现在搭的是「${name}」。` : ''
    const opt = legs.length === 1 ? legs[0] : undefined
    say = <>{target && <b>{target.ask}</b>}{what}到期时标的停在 {end}，这一摞积木{now > 0.004 ? '赚' : now < -0.004 ? '亏' : '不赚不亏'}{Math.abs(now) > 0.004 && ` ${fmt(Math.abs(now), 2)} 元`}。
      {st.min === -Infinity ? '右边一直往水下走：标的能涨多高，亏损就能有多深。' : opt && opt.kind !== 'S' && opt.side > 0 ? `最坏也就是丢掉 ${fmt(premium(opt.kind, opt.k), 2)} 元权利金，这份权利可以不用。` : opt && opt.kind !== 'S' ? '你收了权利金，用不用却由对方说了算。' : `最坏的情形亏 ${fmt(Math.max(0, -st.min), 2)} 元。`}</>
  }

  return <Lab>
    <div className="options-goals" role="group" aria-label="选一个形状来拼">
      {GOALS.map((g, i) => { const ok = solved.includes(g.name); return <button key={g.name} type="button" aria-pressed={goal === i} className={ok ? 'ok' : ''} onClick={() => choose(i)}>
        <svg viewBox="0 0 80 34" aria-hidden><path d="M0,20H80" stroke="var(--line)" /><path d={linePath(Array.from({ length: 41 }, (_, j) => { const s = 80 + j; return [j * 2, 20 - total(g.legs, s) * (i === 0 ? .8 : 1.7)] as const }))} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /></svg>
        <span>{ok ? g.name : '这是什么？'}</span></button> })}
      <button type="button" aria-pressed={goal < 0} onClick={() => setGoal(-1)}><svg viewBox="0 0 80 34" aria-hidden><path d="M0,20H80" stroke="var(--line)" /><path d="M22,20v-12h16v12M42,20v-7h14v7" fill="none" stroke="currentColor" strokeWidth="2" /></svg><span>自己搭</span></button>
    </div>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${fullH}`} role="group" aria-label="到期损益图">
        <defs>
          <clipPath id="options-up"><rect x={mL} y="0" width={W - mL - mR} height={y(0)} /></clipPath>
          <clipPath id="options-down"><rect x={mL} y={y(0)} width={W - mL - mR} height={H - 30 - y(0)} /></clipPath>
          <clipPath id="options-all"><rect x={mL} y="4" width={W - mL - mR} height={H - 34} /></clipPath>
          <linearGradient id="options-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--shiqing)" /><stop offset=".45" stopColor="var(--shilv)" /><stop offset="1" stopColor="var(--silv)" /></linearGradient>
          <linearGradient id="options-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--zheshi)" stopOpacity=".28" /><stop offset="1" stopColor="var(--r-gu)" stopOpacity=".75" /></linearGradient>
        </defs>
        <rect x={mL} y={y(0)} width={W - mL - mR} height={H - 30 - y(0)} fill="var(--silv)" opacity=".28" />
        {(Y > 50 ? [-60, 60] : Y > 20 ? [-20, 20] : [-10, 10]).map(v => <g key={v}><line x1={mL} x2={W - mR} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={mL - 6} y={y(v) + 4} textAnchor="end">{signed(v).replace('.00', '')}</text></g>)}
        <text x={mL - 6} y={y(0) + 4} textAnchor="end">0</text>
        <path d={area} clipPath="url(#options-up)" fill="url(#options-hill)" opacity=".9" />
        <path d={area} clipPath="url(#options-down)" fill="url(#options-deep)" />
        <line x1={mL} x2={W - mR} y1={y(0)} y2={y(0)} stroke="var(--shiqing)" strokeWidth="1.5" />
        <g clipPath="url(#options-all)">
          {legs.length > 1 && legs.map(l => <path key={l.id} d={line(s => one(l, s), l.kind === 'S' ? [LO, HI] : [LO, l.k, HI])} fill="none" stroke={TONE[l.kind]} strokeWidth="1.5" strokeDasharray={l.side < 0 ? '5 4' : undefined} opacity=".75" />)}
          {target && <path d={linePath([LO, 90, 95, 100, 110, HI].map(s => [x(s), y(total(target.legs, s))] as const))} fill="none" stroke="var(--nijin)" strokeWidth={hit ? 9 : 5} strokeDasharray={hit ? undefined : '2 9'} strokeLinecap="round" />}
          {legs.length > 0 && <path d={line(s => total(legs, s))} fill="none" stroke="var(--touqing)" strokeWidth="3" strokeLinejoin="round" />}
        </g>
        {[70, 80, 90, 100, 110, 120, 130].filter(v => !narrow || v % 20 === 0 || v === 100).map(v => <text key={v} x={x(v)} y={H - 12} textAnchor="middle">{v}</text>)}
        {/* 小船：到期时标的停在哪 */}
        <line x1={x(end)} x2={x(end)} y1="14" y2={H - 30} stroke="var(--mo)" strokeDasharray="1 4" />
        {Math.abs(now) <= Y && <circle cx={x(end)} cy={y(now)} r="5" fill="var(--yuebai-hi)" stroke="var(--mo)" strokeWidth="2" />}
        <g className="options-boat" tabIndex={0} role="slider" aria-label="到期时标的价格，拖动小船" aria-valuemin={62} aria-valuemax={138} aria-valuenow={end} aria-valuetext={`${end} 元，损益 ${signed(now)}`}
          {...dragProps(svg, p => setEnd(Math.round(Math.max(62, Math.min(138, x.invert(p.x))))))}
          onKeyDown={e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); setEnd(v => Math.max(62, Math.min(138, v + d))) } }}>
          <rect x={x(end) - 24} y={boatY - 36} width="48" height="52" fill="transparent" />
          <g transform={`translate(${x(end)} ${boatY})`}><path d="M-1,-5V-30C8,-27 14,-18 14,-9H1Z" fill="var(--juan-light)" stroke="var(--mo)" strokeWidth="1.2" /><path d="M-19,-5H19L12,5H-12Z" fill="var(--zheshi)" stroke="var(--mo)" strokeWidth="1.2" /></g>
        </g>
        {legs.length > 0 && (() => { const right = x(end) < W - 120, up = now >= 0; const ty = Math.max(22, Math.min(H - 44, up ? y(now) - 12 : y(now) + 22)); return <text className="options-now" x={x(end) + (right ? 12 : -12)} y={Math.abs(y(0) - ty) < 34 ? y(0) + (up ? -40 : 30) : ty} textAnchor={right ? 'start' : 'end'}>{signed(now)}</text> })()}
        {hit && <g transform={`translate(${W - (narrow ? 52 : 70)} ${narrow ? 46 : 54}) rotate(-6)`}><g className="options-seal"><rect x="-30" y="-30" width="60" height="60" fill="var(--zhusha)" /><text textAnchor="middle" y="9">对了</text></g></g>}
        {/* 算盘：一根杆一块积木，珠子就是行权价 */}
        {!legs.length && <text x={W / 2} y={H + 28} textAnchor="middle">还没有积木</text>}
        {legs.map((l, i) => { const cy = H + i * ROW + 28; const drag = l.kind !== 'S' ? dragProps(svg, p => setK(l.id, x.invert(p.x))) : {}
          return <g key={l.id}>
            {l.kind !== 'S' && <line x1={x(l.k)} x2={x(l.k)} y1={H - 30} y2={cy} stroke={TONE[l.kind]} strokeDasharray="2 3" opacity=".6" />}
            <text x="10" y={cy - 9} style={{ fill: TONE[l.kind], fontWeight: 600 }}>{word(l)}<tspan style={{ fontWeight: 400, fill: 'var(--mo-2)' }}>{l.kind === 'S' ? '  按 100 成交' : `  ${l.side > 0 ? '付' : '收'} ${fmt(premium(l.kind, l.k), 2)}`}</tspan></text>
            <line x1={x(68)} x2={x(132)} y1={cy + 4} y2={cy + 4} stroke="var(--zheshi)" strokeWidth="2" opacity={l.kind === 'S' ? .25 : 1} />
            {l.kind !== 'S' && <g className="options-bead" tabIndex={0} role="slider" aria-label={`${word(l)}的行权价`} aria-valuemin={70} aria-valuemax={130} aria-valuenow={l.k} {...drag}
              onKeyDown={e => { const d = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); setK(l.id, l.k + d) } }}>
              <rect x={x(l.k) - 26} y={cy - 16} width="52" height="40" fill="transparent" /><path d={`M${x(l.k) - 21},${cy + 4}l9,-11h24l9,11l-9,11h-24z`} fill={TONE[l.kind]} stroke="var(--yuebai-hi)" /><text x={x(l.k)} y={cy + 9} textAnchor="middle" style={{ fill: 'var(--yuebai-hi)', fontWeight: 600 }}>{l.k}</text></g>}
            <g className="options-x" tabIndex={0} role="button" aria-label={`拿掉${word(l)}`} onClick={() => setLegs(ls => ls.filter(a => a.id !== l.id))} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Delete') { e.preventDefault(); setLegs(ls => ls.filter(a => a.id !== l.id)) } }}>
              <rect x={W - 42} y={cy - 18} width="40" height="40" fill="transparent" /><path d={`M${W - 27},${cy - 3}l11,11m0,-11l-11,11`} stroke="var(--mo-2)" strokeWidth="2" /></g>
          </g> })}
      </svg>
    </Stage>
    <div className="options-tray" role="group" aria-label="积木">
      {TRAY.map(t => <button key={t.kind + t.side} type="button" disabled={legs.length >= MAX} onClick={() => setLegs(ls => [...ls, make({ ...t, k: 100 })])}><Icon {...t} /><span>{word({ ...t, k: 0 })}</span></button>)}
    </div>
    <Say>{say}{legs.length >= MAX && '台面放满了，先拿掉一块。'}</Say>
    <Readouts>
      <Readout label="最多赚" value={legs.length ? money(st.max) : '—'} tone={st.max > 0 && legs.length ? 'good' : undefined} />
      <Readout label="最多亏" value={legs.length ? money(st.min) : '—'} tone={st.min < 0 && legs.length ? 'bad' : undefined} />
      <Readout label="打平的价格" value={st.zeros.length && legs.length ? st.zeros.slice(0, 3).map(z => fmt(z, 2)).join('，') : '—'} />
    </Readouts>
    <Controls><div className="options-foot"><Button quiet onClick={() => setLegs([])} disabled={!legs.length}>清空台面</Button><small>标的现价 100 元，三个月到期，年波动率 25%，利率按 0 算。权利金由布莱克–斯科尔斯公式得出，损益按每股计，略去权利金的利息。</small></div></Controls>
  </Lab>
}

import { useRef, useState } from 'react'
import { fmt, pct } from '../lib/fmt.ts'
import { rng } from '../lib/rng.ts'
import { Button, Lab, linePath, Readout, Readouts, Say, scale, Stage, svgPoint } from './kit.tsx'
import { useWidth } from './kit-game.ts'
import './bubbles.css'

type Side = 'long' | 'flat' | 'short'
export const V = 60, N = 12, KEEP = 0.3
/** 一条价格路：跟风者看上一轮涨多少就追多少；越贵越容易破，但哪一轮破是抽签 */
export function road(seed: number) {
  const r = rng(seed), p = [66]; let g = .07, pop = -1
  for (let t = 1; t <= N; t++) {
    const x = p[t - 1], m = x / V
    if (pop < 0 && t > 4 && r.next() < Math.max(.03, Math.min(.45, .03 + .13 * (m - 1.5) + .04 * Math.max(0, t - 7)))) pop = t
    if (pop < 0) { g = Math.max(-.12, Math.min(.38, .075 + .5 * g + r.normal() * .085)); p.push(x * (1 + g)) }
    else { const k = t - pop; p.push(k === 0 ? x * (.62 + r.normal() * .04) : k === 1 ? Math.max(V * .8, x * .72) : x + (V * .92 - x) * .5 + r.normal() * 3) }
  }
  return { p, pop }
}
export const fee = (price: number) => price / V > 2 ? .05 : .03
export interface Purse { free: number; side: Side; q: number; p0: number; margin: number }
const START: Purse = { free: 50, side: 'long', q: 50 / 66, p0: 66, margin: 0 }
/** 单位：万元；q 为万股。做空时每股保证金 = margin */
export const worth = (a: Purse, p: number) => a.free + (a.side === 'long' ? a.q * p : a.side === 'short' ? a.q * (a.p0 + a.margin - p) : 0)
export const trigger = (a: Purse) => (a.p0 + a.margin) / (1 + KEEP)
export const topUp = (a: Purse, p: number) => a.q * ((1.5 * p) - a.p0 - a.margin)   // 补到净值等于市值的一半
const close = (a: Purse, p: number): Purse => ({ free: Math.max(0, worth(a, p)), side: 'flat', q: 0, p0: 0, margin: 0 })
export function turn(a: Purse, to: Side, p: number): Purse {
  if (a.side === to) return a
  const c = close(a, p), bet = c.free / 2
  return to === 'flat' || bet <= 0 ? c : { free: bet, side: to, q: bet / p, p0: p, margin: to === 'short' ? p : 0 }
}
export const charge = (a: Purse, p: number): Purse => a.side === 'short' ? { ...a, free: Math.max(0, a.free - a.q * p * fee(p)) } : a
/** 从第 k 轮开始做空，保证金能补就补，拿到最后。返回终值和被扫地出门的轮次 */
export function stubborn(p: number[], k: number) {
  let a: Purse = turn({ free: 100, side: 'flat', q: 0, p0: 0, margin: 0 }, 'short', p[k]), out = -1, topped = 0
  for (let t = k + 1; t <= N; t++) { a = charge(a, p[t]); if (a.side === 'short' && p[t] > trigger(a)) { const need = topUp(a, p[t]); if (need <= a.free) { a = { ...a, free: a.free - need, margin: a.margin + need / a.q }; topped++ } else { a = close(a, p[t]); out = t; break } } }
  return { end: worth(a, p[N]), out, topped }
}
const TALK = ['茶馆里有人提了一句，没几个人当真。', '邻居老王赚了钱，请整条街吃饭。', '理发师剪到一半，开始给你推荐。', '老王辞了工作，专职干这个。', '专家说这次不一样。老王也这么说。']
const wan = (x: number) => fmt(x, 1)
const Man = ({ x, y, hot }: { x: number; y: number; hot: boolean }) => <path transform={`translate(${x} ${y})`} d={hot ? 'M0,-15a3,3 0 1 1 .1,0M0,-15V-6M0,-6L-3,0M0,-6L3,0M0,-12L-7,-16M0,-12L7,-16' : 'M0,-15a3,3 0 1 1 .1,0M0,-15V-6M0,-6L-3,0M0,-6L3,0M0,-12L-4,-7M0,-12L4,-7'} fill="none" stroke="var(--mo)" strokeWidth="1.6" strokeLinecap="round" />

export default function Bubbles() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [seed, setSeed] = useState(43), [t, setT] = useState(3), [a, setA] = useState<Purse>(START)
  const [log, setLog] = useState<Side[]>(['long', 'long', 'long']), [wealth, setWealth] = useState<number[]>(() => road(43).p.slice(0, 4).map(p => worth(START, p)))
  const [intro, setIntro] = useState(true), [call, setCall] = useState(false), [note, setNote] = useState(''), [look, setLook] = useState<number | null>(null)
  const { p, pop } = road(seed), now = p[t], over = t >= N && !call, m = now / V, burst = pop > 0 && t >= pop, w = worth(a, now)
  const reset = () => { const s = Math.floor(Math.random() * 1e6); setSeed(s); setT(0); setIntro(true); setA(START); setLog([]); setWealth([100]); setCall(false); setNote(''); setLook(null) }
  const go = (to: Side) => {
    if (over || call) return
    setIntro(false)
    const b = turn(a, to, now), nt = t + 1, np = p[nt]; let c = charge(b, np), msg = ''
    const paid = b.free - c.free
    if (c.side === 'short' && np > trigger(c)) {
      if (topUp(c, np) <= c.free) { setCall(true); msg = '' } else { const lost = c.q * (np - c.p0); c = close(c, np); msg = `涨过了追保线 ${fmt(trigger(b), 1)}，你补不起保证金，券商按 ${fmt(np, 1)} 强行买回，这一把亏掉 ${wan(lost)} 万。` }
    } else if (c.side === 'short') msg = `借券费这一轮收走 ${wan(paid)} 万。`
    setA(c); setT(nt); setLog(l => [...l, to]); setWealth(x => [...x, worth(c, np)]); setNote(msg)
  }
  const answer = (pay: boolean) => { const need = topUp(a, now); setCall(false)
    if (pay) { const c = { ...a, free: a.free - need, margin: a.margin + need / a.q }; setA(c); setNote(`你又搬来 ${wan(need)} 万，追保线抬到 ${fmt(trigger(c), 1)}。看法一个字没变，闲钱只剩 ${wan(c.free)} 万。`) }
    else { const lost = a.q * (now - a.p0); setA(close(a, now)); setNote(`你认赔平仓，亏 ${wan(lost)} 万。看法也许没错，只是钱先用完了耐心。`) } }

  const narrow = W < 520, H = narrow ? 330 : 380, mL = 40, mR = 16, hist = p.slice(0, t + 1), top = Math.max(150, ...hist.map(x => x * 1.18), a.side === 'short' && !over ? trigger(a) * 1.08 : 0)
  const x = scale(0, N, mL + 10, W - mR - 12), y = scale(0, top, H - 26, 18), ground = y(V), rad = Math.max(0, (ground - y(now)) / 2)
  const men = burst ? 3 : Math.min(narrow ? 9 : 20, Math.round(2 + (m - 1) * 8)), tick = top > 320 ? 100 : 50
  const shorts = over ? p.slice(0, N).map((_, k) => ({ k, ...stubborn(p, k) })) : [], lost = shorts.filter(s => p[s.k] > V * 1.1 && s.end < 100), rich = shorts.filter(s => p[s.k] > V * 1.1)
  const Hb = 178, sy = Math.max(20, ...shorts.map(s => Math.abs(s.end - 100))), by = scale(-sy, sy, Hb - 42, 18), pick = look === null ? undefined : shorts[look]
  const hold = 50 + 50 * p[N] / 66, end = wealth.at(-1)!

  let say: React.ReactNode
  if (over) say = <>{pop < 0 ? `十二轮走完，它还是没破，价格 ${fmt(now, 0)}，价值 ${V}。` : `第 ${pop} 轮破了，最高到过 ${fmt(Math.max(...p), 0)}。`}你最后有 {wan(w)} 万。{rich.length > 0 && <>价格明显高过价值的轮次有 {rich.length} 个，从那里开始做空、死扛到底，有 {lost.length} 个是亏的。{lost.length ? '看出它贵，这些人都没看错，差的是钱和时间。' : '这一局做空的人运气不错，再来几局看看。'}</>}</>
  else if (call) say = <><b>券商来电话了。</b>价格 {fmt(now, 1)}，涨过追保线 {fmt(trigger(a), 1)}。要么现在补 {wan(topUp(a, now))} 万保证金，要么认赔平仓。</>
  else if (intro) say = <><b>这东西值 60 元，图上看得清清楚楚；价格却由跟风的人说了算。每轮选持有、空仓或做空，十二轮后看剩多少钱。</b>你有 100 万，一半已经买了它。做空要付借券费，涨过追保线还得补钱。</>
  else say = <>{note}{note && a.side !== 'short' ? '' : burst ? (t === pop ? `一轮跌掉 ${pct(1 - now / p[t - 1], 0)}。跟风的人靠涨价才来，价格一停，他们同时往外走。` : '人散了，价格往 60 元那边找。') : <>{TALK[m < 1.3 ? 0 : m < 1.8 ? 1 : m < 2.4 ? 2 : m < 3.2 ? 3 : 4]}价格是价值的 {fmt(m, 1)} 倍{now > p[t - 1] ? '，这一轮又涨了 ' + pct(now / p[t - 1] - 1, 0) : '，这一轮跌了 ' + pct(1 - now / p[t - 1], 0) + '，是破了还是歇口气，看不出来'}。</>}</>

  return <Lab>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`第 ${t} 轮，价格 ${fmt(now, 1)}，价值 ${V}`}>
        <defs>
          <radialGradient id="bubbles-film" cx=".36" cy=".3" r=".78"><stop offset="0" stopColor="var(--yuebai-hi)" stopOpacity=".95" /><stop offset=".45" stopColor="var(--silv)" stopOpacity=".5" /><stop offset=".78" stopColor="var(--nijin)" stopOpacity=".5" /><stop offset=".93" stopColor="var(--r-gu)" stopOpacity=".6" /><stop offset="1" stopColor="var(--shiqing)" stopOpacity=".7" /></radialGradient>
          <linearGradient id="bubbles-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--shiqing)" /><stop offset=".4" stopColor="var(--shilv)" /><stop offset="1" stopColor="var(--juan)" /></linearGradient>
          <linearGradient id="bubbles-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--juan-light)" stopOpacity=".7" /><stop offset="1" stopColor="var(--yuebai-hi)" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#bubbles-sky)" />
        {Array.from({ length: Math.floor(top / tick) }, (_, i) => (i + 1) * tick).map(v => <g key={v}><line x1={mL} x2={W} y1={y(v)} y2={y(v)} stroke="var(--juan)" opacity=".5" /><text x={mL - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {hist.slice(0, -1).map((v, i) => v > V && <circle key={i} cx={x(i)} cy={(ground + y(v)) / 2} r={(ground - y(v)) / 2} fill="url(#bubbles-film)" opacity={.16 + .3 * i / t} />)}
        {now > V && <circle key={`b${t}`} className="bubbles-now" cx={x(t)} cy={ground - rad} r={rad} fill="url(#bubbles-film)" stroke="var(--yuebai-hi)" strokeWidth="1.5" />}
        {t === pop && <g key="pop" className="bubbles-pop">{Array.from({ length: 16 }, (_, i) => { const c = Math.cos(i / 8 * Math.PI), s = Math.sin(i / 8 * Math.PI), r = (ground - y(p[t - 1])) / 2, cy = ground - r; return <path key={i} d={`M${x(t - 1) + c * r * 1.04},${cy + s * r * 1.04}L${x(t - 1) + c * r * 1.22},${cy + s * r * 1.22}`} stroke="var(--r-gu)" strokeWidth="3" strokeLinecap="round" /> })}</g>}
        <path d={`M0,${ground}H${W}V${H}H0Z`} fill="url(#bubbles-rock)" />
        <path d={`M0,${H}${Array.from({ length: 15 }, (_, i) => `L${(i + .5) * W / 14},${ground + 26 + ((i * 37) % 23)}`).join('')}L${W},${H}Z`} fill="var(--touqing)" opacity=".2" />
        <line x1="0" x2={W} y1={ground} y2={ground} stroke="var(--nijin)" strokeWidth="2.5" />
        <text x="10" y={ground + 20} style={{ fill: 'var(--yuebai-hi)', fontWeight: 600 }}>内在价值 {V}</text>
        {Array.from({ length: men }, (_, i) => { const right = i % 2 === 0, k = Math.floor(i / 2) + 1, mx = x(t) + (right ? 1 : -1) * (10 + k * 13); return mx > 8 && mx < W - 8 ? <Man key={i} x={mx} y={ground - 1} hot={!burst && t > 0 && now > p[Math.max(0, t - 1)]} /> : null })}
        {a.side === 'short' && !over && <><line x1={mL} x2={W} y1={y(trigger(a))} y2={y(trigger(a))} stroke="var(--zhusha)" strokeWidth="2" strokeDasharray="7 5" /><text x={mL + 4} y={y(trigger(a)) - 7} style={{ fill: 'var(--zhusha)' }}>追保线 {fmt(trigger(a), 1)}</text></>}
        <path d={linePath(hist.map((v, i) => [x(i), y(v)] as const))} fill="none" stroke="var(--touqing)" strokeWidth="3" strokeLinejoin="round" />
        {hist.map((v, i) => { const s = log[i], X = x(i), Y = y(v); return s === 'long' ? <path key={i} d={`M${X - 6},${Y + 4}h12l-6,-10z`} fill="var(--shilv)" stroke="var(--yuebai-hi)" /> : s === 'short' ? <path key={i} d={`M${X - 6},${Y - 4}h12l-6,10z`} fill="var(--zhusha)" stroke="var(--yuebai-hi)" /> : <circle key={i} cx={X} cy={Y} r="4.5" fill={i === t ? 'var(--nijin)' : 'var(--yuebai-hi)'} stroke="var(--touqing)" strokeWidth="1.5" /> })}
        <text className="bubbles-price" x={Math.min(W - 12, x(t) + (t > N - 3 ? 12 : 14))} y={Math.max(30, y(now) - 12)} textAnchor={t > N - 3 ? 'end' : 'start'}>{fmt(now, 0)}</text>
        {[0, 3, 6, 9, 12].map(i => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" style={{ fill: 'var(--mo)' }}>{i === 0 ? '开局' : `${i} 轮`}</text>)}
      </svg>
    </Stage>
    <div className="bubbles-acts" onKeyDown={e => { const k = ({ 1: 'long', 2: 'flat', 3: 'short' } as Record<string, Side>)[e.key]; if (k) go(k) }}>
      {over ? <Button onClick={reset}>再来一局</Button> : call ? <><Button onClick={() => answer(true)}>补 {wan(topUp(a, now))} 万</Button><Button quiet onClick={() => answer(false)}>认赔平仓</Button></> : <>
        <button type="button" className={`long ${a.side === 'long' ? 'on' : ''}`} onClick={() => go('long')}><b>{a.side === 'long' ? '接着持有' : '买入'}</b><span>坐在泡上</span></button>
        <button type="button" className={`flat ${a.side === 'flat' ? 'on' : ''}`} onClick={() => go('flat')}><b>{a.side === 'flat' ? '接着看' : a.side === 'long' ? '卖出' : '平仓'}</b><span>站在岸上</span></button>
        <button type="button" className={`short ${a.side === 'short' ? 'on' : ''}`} onClick={() => go('short')}><b>{a.side === 'short' ? '接着空' : '做空'}</b><span>借券费每轮 {pct(fee(now), 0)}</span></button></>}
    </div>
    <Say>{say}</Say>
    <Readouts><Readout label="你的总资产" value={`${wan(w)} 万`} tone={w > 100.05 ? 'good' : w < 99.95 ? 'bad' : undefined} /><Readout label="其中闲钱" value={`${wan(a.free)} 万`} /><Readout label="价格是价值的" value={`${fmt(m, 2)} 倍`} /><Readout label="轮次" value={`${t} / ${N}`} /></Readouts>
    {over && <><div className="bubbles-recap"><h4>如果你从某一轮起做空，死扛到底</h4><p>{pick ? <>第 {pick.k} 轮、价格 {fmt(p[pick.k], 0)} 时做空：{pick.topped ? `补了 ${pick.topped} 次保证金，` : ''}{pick.out > 0 ? `第 ${pick.out} 轮被强行平仓，` : '撑到了最后，'}100 万变成 {wan(pick.end)} 万。</> : '点一根柱子看那一轮的下场。红的是亏，绿的是赚。'}</p></div>
      <Stage><svg viewBox={`0 0 ${W} ${Hb}`} role="group" aria-label="各轮做空的结局" onPointerDown={e => { const k = Math.round(x.invert(svgPoint(e, e.currentTarget).x)); setLook(Math.max(0, Math.min(N - 1, k))) }}>
        <line x1={mL} x2={W - 8} y1={by(0)} y2={by(0)} stroke="var(--mo-2)" /><text x={mL - 6} y={by(0) + 4} textAnchor="end">0</text>
        {shorts.map(s => { const d = s.end - 100, bw = Math.min(34, (x(1) - x(0)) * .72); return <g key={s.k} tabIndex={0} role="button" aria-label={`第 ${s.k} 轮做空，终值 ${wan(s.end)} 万`} className="bubbles-bar" onFocus={() => setLook(s.k)}><rect x={x(s.k) - bw / 2} y={Math.min(by(0), by(d))} width={bw} height={Math.max(2, Math.abs(by(d) - by(0)))} fill={d < 0 ? 'var(--zhusha)' : 'var(--shilv)'} opacity={look === null || look === s.k ? 1 : .45} />{!narrow && <text x={x(s.k)} y={d < 0 ? by(d) + 15 : by(d) - 5} textAnchor="middle">{d > 0 ? '+' : ''}{fmt(d, 0)}</text>}<text x={x(s.k)} y={Hb - 6} textAnchor="middle">{s.k}</text></g> })}
      </svg></Stage>
      <Readouts><Readout label="你" value={`${wan(end)} 万`} /><Readout label="开局那一半一直拿着不动" value={`${wan(hold)} 万`} /><Readout label="全程空仓" value="100.0 万" /></Readouts></>}
    <div className="bubbles-foot">{!over && t > 0 && <Button quiet onClick={reset}>从头来一局</Button>}<small>价格是随机编出来的，不对应任何真实资产。每次建仓用总资产的一半；做空时每股保证金 M 等于建仓价 P₀，追保线按课文的式子算：(P₀ + M) ÷ (1 + 30%)。</small></div>
  </Lab>
}

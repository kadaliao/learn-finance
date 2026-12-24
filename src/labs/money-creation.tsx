import { useEffect, useRef, useState } from 'react'
import { fmt, pct } from '../lib/fmt.ts'
import { Button, Controls, Grip, Lab, Readout, Readouts, reducedMotion, Say, Segmented, Slider, Stage, useSmooth } from './kit.tsx'
import { useWidth } from './kit-game.ts'
import './money-creation.css'

const B = 100
/** c 现金存款比，rr 法定准备金率，e 超额准备金率。第 i 级：存款 dep、留下 kept、贷出 loan；贷出的钱里 c/(1+c) 被人揣走 */
export function chain(rr: number, c: number, e: number, n: number) {
  const out: { dep: number; kept: number; loan: number; cash: number }[] = []; let got = B
  for (let i = 0; i <= n; i++) { const dep = got / (1 + c), kept = dep * (rr + e), loan = dep - kept; out.push({ dep, kept, loan, cash: got - dep }); got = loan }
  return out
}
export const multiplier = (rr: number, c: number, e: number) => (1 + c) / (c + rr + e)
const LAST = 60

function Fountain() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [rr, setRr] = useState(.1), [c, setC] = useState(0), [e, setE] = useState(0), [k, setK] = useState(3), [auto, setAuto] = useState(false)
  const t = chain(rr, c, e, LAST), m = multiplier(rr, c, e), lim = B * m, done = k >= LAST, upto = t.slice(0, k + 1)
  const dep = done ? B / (c + rr + e) : upto.reduce((a, x) => a + x.dep, 0), cash = done ? dep * c : upto.reduce((a, x) => a + x.cash, 0), M = dep + cash
  useEffect(() => { if (!auto) return; if (k >= LAST) { setAuto(false); return } const h = setTimeout(() => setK(x => x + (x < 8 ? 1 : 6)), reducedMotion() ? 0 : k < 8 ? 260 : 90); return () => clearTimeout(h) }, [auto, k])
  const narrow = W < 520, H = narrow ? 430 : 470, gw = narrow ? 62 : 110, gx = W - gw - (narrow ? 8 : 24), room = gx - (narrow ? 70 : 90), SHOW = 7, w0 = narrow ? Math.min(150, room * .72) : Math.min(400, room * .74), bh = narrow ? 26 : 30, gap = (H - 110) / (SHOW + 1)
  const tiers: { x: number; y: number; w: number }[] = []
  for (let i = 0, x = narrow ? 10 : 24; i <= SHOW; i++) { const w = Math.max(5, w0 * t[i].dep / B), nw = Math.max(5, w0 * t[i + 1].dep / B); tiers.push({ x, y: 44 + i * gap, w }); x += Math.max(narrow ? 8 : 16, w - nw + 6) }
  const ground = H - 28, cap = Math.max(1000, lim), gh = H - 90, gy = (v: number) => H - 34 - v / cap * gh, lvl = useSmooth(M, 9), t0 = tiers[0], shown = Math.min(k, SHOW), keep = rr + e
  const say = done ? <>流到底了。{B} 元基础货币，撑出了 {fmt(lim, 0)} 元的存款加现金，正好是 {fmt(m, 2)} 倍。{c > 0 ? '有人把现金揣在兜里，每一级都漏掉一点，水就流不远。' : keep > 0 ? `每一级都留下 ${pct(keep, 0)}，剩下的再往下淌，越淌越细，所以总数有个头。` : ''}</>
    : k === 0 ? <>有人存进 {B} 元现金。银行留下 {pct(keep, 0)}（金色那格），剩下的可以贷出去。点水盘边的金珠放一轮。</>
    : <>贷了 {k} 轮，第 {k + 1} 级又多出 {fmt(t[k].dep, 1)} 元存款。谁的存款都没少，钱却已经有 {fmt(M, 0)} 元，离顶上那条线还差 {fmt(lim - M, 0)} 元。</>
  return <>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`存款一级级往下流，货币总额 ${fmt(M, 0)}，上限 ${fmt(lim, 0)}`}>
        <defs><linearGradient id="mc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--juan-light)" stopOpacity=".6" /><stop offset="1" stopColor="var(--yuebai-hi)" /></linearGradient><linearGradient id="mc-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--shiqing)" /><stop offset="1" stopColor="var(--r-hai)" /></linearGradient></defs>
        <rect width={W} height={H} fill="url(#mc-sky)" />
        {/* 山阶 */}
        <path d={`M0,${t0.y + bh + 14}${tiers.map(q => `H${q.x + q.w * .5 + 8}V${q.y + bh + 14}`).join('')}H${gx - 14}V${ground}H0Z`} fill="var(--shilv)" opacity=".2" />
        <path d={`M0,${ground}H${W}V${H}H0Z`} fill="var(--zheshi)" opacity=".35" />
        <path d={`M${t0.x + 18},0V${t0.y + 6}`} stroke="var(--nijin)" strokeWidth="9" /><text x={t0.x + 32} y="24" style={{ fill: 'var(--mo)' }}>存进 {B} 元现金</text>
        {tiers.slice(0, shown + 1).map((q, i) => { const d = t[i], g = q.w * keep, fallen = i < k, nx = tiers[i + 1], lip = q.x + q.w
          return <g key={i}>
            {fallen && <path className="mc-fall" d={`M${lip - 2},${q.y + 8}c10,0 10,6 10,${gap * .4}V${nx ? nx.y + 8 : q.y + gap}`} fill="none" stroke="var(--r-hai)" strokeWidth={Math.max(1.2, d.loan / B * (narrow ? 12 : 20))} opacity=".8" />}
            {fallen && nx && c > 0 && <path className="mc-drip" d={`M${nx.x - 3},${nx.y + 6}V${ground}`} stroke="var(--zheshi)" strokeWidth={Math.max(1, t[i + 1].cash / B * 26)} strokeDasharray="3 7" />}
            <rect x={q.x} y={q.y + 5} width={q.w} height={bh - 5} fill="url(#mc-water)" /><rect x={q.x} y={q.y + 5} width={g} height={bh - 5} fill="var(--nijin)" />
            <path d={`M${q.x - 5},${q.y - 2}q2,${bh + 6} 12,${bh + 6}H${lip - 7 > q.x + 7 ? lip - 7 : q.x + 7}q10,0 12,-${bh + 6}`} fill="none" stroke="var(--touqing)" strokeWidth="3" strokeLinecap="round" />
            {q.w > (narrow ? 72 : 90) ? <text x={q.x + Math.max(g + 8, 10)} y={q.y + bh / 2 + 7} style={{ fill: 'var(--yuebai-hi)', fontWeight: 600 }}>{narrow ? '' : '存款 '}{fmt(d.dep, 1)}</text> : <text x={lip + (narrow ? 16 : 24)} y={q.y + bh / 2 + 7}>{fmt(d.dep, 1)}</text>}
          </g> })}
        {k > SHOW && <text x={tiers[SHOW].x + tiers[SHOW].w / 2} y={ground - 10} textAnchor="middle">{`后面还有${done ? '无数' : ` ${k - SHOW} `}级`}</text>}
        <text x="10" y={H - 9} style={{ fill: 'var(--mo)' }}>{c > 0 ? `大家兜里的现金 ${fmt(cash, 1)}` : '没有人留现金'}</text>
        {/* 总量水塔 */}
        <rect x={gx} y={gy(cap)} width={gw} height={gh} fill="var(--yuebai-hi)" stroke="var(--touqing)" strokeWidth="2" /><rect x={gx + 1} y={gy(lvl)} width={gw - 2} height={Math.max(0, gy(0) - gy(lvl))} fill="url(#mc-water)" /><rect x={gx + 1} y={gy(B)} width={gw - 2} height={gy(0) - gy(B)} fill="var(--nijin)" />
        <line x1={gx - 10} x2={gx + gw + 6} y1={gy(lim)} y2={gy(lim)} stroke="var(--zhusha)" strokeWidth="2.5" strokeDasharray="6 4" /><text x={gx + gw} y={Math.max(16, gy(lim) - 9)} textAnchor="end" style={{ fill: 'var(--zhusha)' }}>上限 {fmt(lim, 0)}</text>
        <text className="mc-total" x={gx + gw / 2} y={Math.min(gy(B) - 10, Math.max(gy(lvl) + 32, gy(lim) + 32))} textAnchor="middle" style={{ fill: lvl / cap * gh > 80 ? 'var(--yuebai-hi)' : 'var(--touqing)' }}>{fmt(M, 0)}</text><text x={gx + gw / 2} y={gy(0) - 5} textAnchor="middle" style={{ fill: 'var(--mo)', fontSize: 12 }}>{narrow ? '基础 100' : '基础货币 100'}</text>
        <text x={gx + gw / 2} y={H - 9} textAnchor="middle" style={{ fill: 'var(--mo)' }}>{narrow ? '货币' : '货币总额'}</text>
        <Grip x={t0.x + t0.w * keep} y={t0.y + 5 + bh / 2} axis="x" hit={22} label="准备金率，拖动闸板" text={pct(rr, 0)} value={rr} min={.02} max={.5} onDrag={p => setRr(Math.max(.02, Math.min(.5, Math.round(((p.x - t0.x) / t0.w - e) * 100) / 100)))} onNudge={(dx, dy) => setRr(v => Math.max(.02, Math.min(.5, +(v + (dx + dy) / 100).toFixed(2))))}><rect x="-4" y={-bh / 2 - 6} width="8" height={bh + 10} fill="var(--zheshi)" stroke="var(--yuebai-hi)" /></Grip>
        {k <= SHOW && !auto && (() => { const q = tiers[k]; return <g className="mc-valve" role="button" tabIndex={0} aria-label="再贷出一轮" transform={`translate(${q.x + q.w} ${q.y + 4})`} onClick={() => setK(k + 1)} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setK(k + 1) } }}><circle r="22" fill="transparent" /><circle r="10" fill="var(--nijin)" stroke="var(--zheshi)" strokeWidth="1.5" /><path d="M-3,-4L4,0L-3,4Z" fill="var(--mo)" /></g> })()}
      </svg>
    </Stage>
    <div className="mc-acts"><Button onClick={() => setK(Math.min(LAST, k + 1))} disabled={auto || done}>再贷一轮</Button><Button quiet onClick={() => setAuto(true)} disabled={auto || done}>一口气流到底</Button><Button quiet onClick={() => { setAuto(false); setK(0) }} disabled={k === 0}>从头来</Button></div>
    <Say>{say}</Say>
    <Readouts><Readout label="存款" value={fmt(dep, 1)} /><Readout label="兜里的现金" value={fmt(cash, 1)} /><Readout label="货币总额 M" value={fmt(M, 1)} /><Readout label="乘数上限 (1+c)/(c+rr+e)" value={fmt(m, 2)} /></Readouts>
    <Controls>
      <Slider label="法定准备金率 rr（也可拖顶上的闸板）" value={rr} min={.02} max={.5} step={.01} onChange={setRr} show={v => pct(v, 0)} />
      <Slider label="现金与存款之比 c" value={c} min={0} max={.5} step={.01} onChange={setC} show={v => pct(v, 0)} />
      <Slider label="银行多留的超额准备 e" value={e} min={0} max={.3} step={.01} onChange={setE} show={v => pct(v, 0)} />
    </Controls>
    <small className="mc-note">这是教科书的讲法，假设银行有多少就贷多少、也总有人来借。</small>
  </>
}

const KAP = .08, RES = 60
export const capacity = (eq: number, want: number) => { const byCap = eq / KAP; return { byCap, limit: Math.min(byCap, want), binds: byCap <= want ? 'cap' as const : 'want' as const } }
function Ledger() {
  const svg = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [loan, setLoan] = useState(400), [eq, setEq] = useState(80), [want, setWant] = useState(700), [last, setLast] = useState<'' | 'lend' | 'repay' | 'stop' | 'cb'>('')
  // 资产：贷款 + 准备金；负债与权益：存款 + 央行借款 + 股本。准备金要求按存款的 10%，不够就找央行借
  const book = (L: number, E: number) => { const dep = L + RES - E, need = Math.max(RES, dep * .1); return { dep, res: need, cb: need - RES } }
  const b = book(loan, eq), k = capacity(eq, want), can = loan + 50 <= k.limit + 1e-9, over = loan > k.byCap + 1e-9
  const lend = () => { if (!can) return setLast('stop'); const n = book(loan + 50, eq); setLast(n.cb > b.cb + 1e-9 ? 'cb' : 'lend'); setLoan(loan + 50) }
  const repay = () => { if (loan < 100) return; setLoan(loan - 50); setLast('repay') }
  const narrow = W < 520, H = narrow ? 410 : 440, base = H - 42, MAX = 1360, sc = (base - 40) / MAX, col = narrow ? 104 : 170, x1 = W / 2 - col - (narrow ? 5 : 8), x2 = W / 2 + (narrow ? 5 : 8)
  const sL = useSmooth(loan, 9), s = book(sL, eq), Y = (v: number) => base - v * sc
  const stack = (x: number, parts: [string, number, number, string][]) => { let at = 0; return parts.map(([name, v, real, fill]) => { const y = Y(at + v), h = v * sc; at += v; return v > 1 ? <g key={name}><rect x={x} y={y} width={col} height={h} fill={fill} stroke="var(--yuebai-hi)" />{h > 15 ? <text x={x + col / 2} y={y + h / 2 + 5} textAnchor="middle" style={{ fill: fill.includes('nijin') || fill.includes('silv') ? 'var(--mo)' : 'var(--yuebai-hi)', fontWeight: 600 }}>{name} {fmt(real, 0)}</text> : null}</g> : null }) }
  const lineY = (v: number) => Y(s.res + v)
  const line = (v: number, name: string, left: boolean, tone: string, label: string, set: (v: number) => void, max: number, step: number, val: number) => { const y = lineY(v), x = left ? x1 - (narrow ? 26 : 60) : x2 + col + (narrow ? 26 : 60); return <g>
    <line x1={left ? x : x1} x2={left ? x1 + col : x} y1={y} y2={y} stroke={tone} strokeWidth="2.5" strokeDasharray="7 4" /><text x={narrow ? (left ? 6 : W - 6) : x + (left ? 14 : -14)} y={y - 16} textAnchor={left === narrow ? 'start' : 'end'} style={{ fill: tone, fontWeight: 600 }}>{name}</text>
    <Grip x={x} y={y} axis="y" label={label} text={`${fmt(val, 0)} 万`} value={val} min={0} max={max} onDrag={p => set((base - p.y) / sc - s.res)} onNudge={(dx, dy) => set(v + (dx + dy) * step)} /></g> }
  const setE2 = (loans: number) => { setEq(Math.max(20, Math.min(100, Math.round(loans * KAP / 4) * 4))); setLast('') }, setW2 = (v: number) => { setWant(Math.max(100, Math.min(1250, Math.round(v / 50) * 50))); setLast('') }
  const say = over ? <>资本只有 {eq} 万，按 {pct(KAP, 0)} 的要求最多撑得起 {fmt(k.byCap, 0)} 万贷款，现在已经超了。这家银行得补资本，或者收回贷款，新的一笔也放不出去。</>
    : last === 'stop' || !can ? (k.binds === 'cap' ? <>停在这里的是资本：{eq} 万资本除以 {pct(KAP, 0)}，最多放 {fmt(k.byCap, 0)} 万。万一贷款收不回来，得有这么厚的垫子。准备金从头到尾没拦过它。</> : <>停在这里的是需求：想借又还得起的人，一共只要 {fmt(want, 0)} 万。银行资本还有富余，央行再多给准备金，也变不出借钱的人。</>)
    : last === 'cb' ? <>先放了贷，存款跟着多出来，准备金才显得不够，于是找央行补到 {fmt(b.res, 0)} 万。顺序和左边那种讲法正好反过来。</>
    : last === 'lend' ? <>敲下 50 万，资产多一笔贷款，负债同时多一笔存款，两根柱子一起长。没有任何储户的钱被挪走，世上的钱多了 50 万。</>
    : last === 'repay' ? <>还了 50 万本金，贷款和存款同时划掉，这 50 万货币就没了。</>
    : <>银行不用等谁先来存款。点「放一笔贷款」，看两边怎么同时长出来；再拖两条线，看它会被哪一条拦住。</>
  return <>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`银行的账。贷款 ${loan}，存款 ${fmt(b.dep, 0)}，准备金 ${fmt(b.res, 0)}，股本 ${eq}，单位万元`}>
        <rect width={W} height={H} fill="url(#mc-sky2)" /><defs><linearGradient id="mc-sky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--juan-light)" stopOpacity=".6" /><stop offset="1" stopColor="var(--yuebai-hi)" /></linearGradient></defs>
        {stack(x1, [['准备金', s.res, b.res, 'var(--nijin)'], ['贷款', sL, loan, 'var(--shiqing)']])}
        {stack(x2, [['股本', eq, eq, 'var(--zheshi)'], ['央行借款', s.cb, b.cb, 'var(--silv)'], ['存款', s.dep, b.dep, 'var(--r-hai)']])}
        {(last === 'lend' || last === 'cb' || last === 'repay') && [x1, x2].map((x, i) => <text key={`${x}${loan}`} className="mc-pop" x={x + col / 2} y={(i ? Y(eq + b.cb + b.dep) : Y(b.res + loan)) - 12} textAnchor="middle">{last === 'repay' ? '−50' : '+50'}</text>)}
        <path d={`M0,${base}H${W}`} stroke="var(--touqing)" strokeWidth="3" /><text x={x1 + col / 2} y={base + 24} textAnchor="middle" style={{ fill: 'var(--mo)' }}>银行有的</text><text x={x2 + col / 2} y={base + 24} textAnchor="middle" style={{ fill: 'var(--mo)' }}>银行欠的</text>
        {line(k.byCap, narrow ? '资本线' : '资本撑得起', true, 'var(--zheshi)', '资本', setE2, 100, 50, eq)}
        {line(want, narrow ? '需求线' : '有人想借', false, 'var(--r-heng)', '贷款需求', setW2, 1250, 50, want)}
      </svg>
    </Stage>
    <div className="mc-acts"><Button onClick={lend}>放一笔贷款 50 万</Button><Button quiet onClick={repay} disabled={loan < 100}>有人还款 50 万</Button></div>
    <Say>{say}</Say>
    <Readouts><Readout label="存款（新造的钱在这里）" value={`${fmt(b.dep, 0)} 万`} /><Readout label="资本 ÷ 贷款" value={pct(eq / loan, 1)} tone={over ? 'bad' : undefined} /><Readout label="还能再放" value={`${fmt(Math.max(0, k.limit - loan), 0)} 万`} /><Readout label="拦住它的是" value={k.binds === 'cap' ? '资本' : '需求'} /></Readouts>
    <Controls><Slider label="银行资本" value={eq} min={20} max={100} step={4} onChange={v => { setEq(v); setLast('') }} show={v => `${v} 万`} /><Slider label="有多少人想借、也还得起" value={want} min={100} max={1250} step={50} onChange={setW2} show={v => `${fmt(v, 0)} 万`} /></Controls>
    <small className="mc-note">简化的账：资本要求按贷款的 8% 算，准备金要求按存款的 10% 算。真实的规则按风险加权，细得多。</small>
  </>
}

export default function MoneyCreation() {
  const [tab, setTab] = useState<'old' | 'new'>('old')
  return <Lab><Segmented<'old' | 'new'> label="讲法" value={tab} onChange={setTab} options={[{ id: 'old', text: '教科书：先存后贷' }, { id: 'new', text: '实际：放贷写出存款' }]} />{tab === 'old' ? <Fountain /> : <Ledger />}</Lab>
}

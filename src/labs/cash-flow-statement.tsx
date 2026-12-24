import { useEffect, useState } from 'react'
import { Lab, Stage, Say, Button, Grip, Bead, Plot, useSmooth, clamp, scale } from './kit.tsx'
import { fmt } from '../lib/fmt.ts'
import './cash-flow-statement.css'

// 单位：元。数字全部来自课文里的满记伞铺；卖伞的成本按售价六成算
interface S { cash: number; ar: number; inv: number; eq: number; ap: number; debt: number; cap: number; re: number; ni: number; cfo: number; cfi: number; cff: number; dep: number; int: number }
type Flow = Partial<Record<'rev' | 'exp' | 'op' | 'inv' | 'fin' | 'pb' | 'cb', number>>
type Act = 'sale' | 'buy' | 'collect' | 'supplier' | 'cost' | 'equip' | 'dep' | 'borrow' | 'repay' | 'div'
interface Deal { go(s: S, x: number): Partial<S>; flow(x: number): Flow; say(x: number): string }
const OPEN: S = { cash: 57500, ar: 30000, inv: 40000, eq: 30000, ap: 24000, debt: 40000, cap: 80000, re: 13500, ni: 0, cfo: 0, cfi: 0, cff: 0, dep: 0, int: 0 }
const yuan = (x: number) => `${x < 0 ? '−' : ''}${fmt(Math.abs(x), 0)}`
const wan = (x: number) => x === 0 ? '0' : `${x < 0 ? '−' : '+'}${+(Math.abs(x) / 1e4).toFixed(2)}万`

const ACTS: Record<Act, Deal & { name: string; max(s: S): number; why: string }> = {
  sale: { name: '赊账卖伞', max: s => Math.min(4e5 - s.ar, Math.floor(s.inv / .6 / 100) * 100), why: '仓库空了', go: (s, x) => ({ ar: s.ar + x, inv: s.inv - x * .6, re: s.re + x * .4, ni: s.ni + x * .4 }), flow: x => ({ rev: x, exp: -x * .6, pb: x * .4 }), say: x => `卖出 ${yuan(x)} 元的伞，客栈说年后付。伞的成本是 ${yuan(x * .6)} 元，利润多了 ${yuan(x * .4)}。左边涨的是应收账款，现金一滴没进来。` },
  buy: { name: '赊账进货', max: s => 4e5 - s.inv, why: '仓库满了', go: (s, x) => ({ inv: s.inv + x, ap: s.ap + x }), flow: () => ({}), say: x => `进了 ${yuan(x)} 元的货，先欠着供应商。存货和应付一起涨，左右照样齐平。利润和现金都没动，因为货还没卖，钱也还没付。` },
  collect: { name: '收回货款', max: s => s.ar, why: '没有人欠钱', go: (s, x) => ({ ar: s.ar - x, cash: s.cash + x, cfo: s.cfo + x }), flow: x => ({ op: x, cb: x }), say: x => `客户付来 ${yuan(x)} 元。现金涨、应收落，资产总数没变。利润毫无动静，它在卖出那天就记过了。` },
  supplier: { name: '付供应商', max: s => Math.min(s.cash, s.ap), why: '现金或欠款为零', go: (s, x) => ({ cash: s.cash - x, ap: s.ap - x, cfo: s.cfo - x }), flow: x => ({ op: -x, cb: -x }), say: x => `还给供应商 ${yuan(x)} 元。现金和应付一起落，利润不动：伞的成本在卖掉那天才算费用，和哪天付钱无关。` },
  cost: { name: '付房租工资', max: s => Math.min(s.cash, s.cap + s.re), why: '现金不够', go: (s, x) => ({ cash: s.cash - x, re: s.re - x, ni: s.ni - x, cfo: s.cfo - x }), flow: x => ({ exp: -x, op: -x, pb: -x, cb: -x }), say: x => `房租、工资付出去 ${yuan(x)} 元。这一笔利润和现金一起掉，是两边少有的同步。` },
  equip: { name: '买机器', max: s => s.cash, why: '现金不够', go: (s, x) => ({ cash: s.cash - x, eq: s.eq + x, cfi: s.cfi - x }), flow: x => ({ inv: -x, cb: -x }), say: x => `花 ${yuan(x)} 元买机器。现金从投资这根管子流走，换来等值的设备，利润一分没少。它会在以后的折旧里慢慢变成费用。` },
  dep: { name: '提折旧', max: s => Math.min(s.eq, s.cap + s.re), why: '没有设备可折', go: (s, x) => ({ eq: s.eq - x, re: s.re - x, ni: s.ni - x, dep: s.dep + x }), flow: x => ({ exp: -x, pb: -x }), say: x => `机器旧了 ${yuan(x)} 元，记成费用，利润跟着少。没有人来收这笔钱，现金池纹丝不动。` },
  borrow: { name: '借款', max: s => 2e5 - s.debt, why: '银行不肯再借', go: (s, x) => ({ cash: s.cash + x, debt: s.debt + x, cff: s.cff + x }), flow: x => ({ fin: x, cb: x }), say: x => `银行放来 ${yuan(x)} 元。现金涨了，右边的借款同样涨。这是欠来的，不是赚来的，利润池没有反应。` },
  repay: { name: '还借款', max: s => Math.min(s.cash, s.debt), why: '无款可还', go: (s, x) => ({ cash: s.cash - x, debt: s.debt - x, cff: s.cff - x }), flow: x => ({ fin: -x, cb: -x }), say: x => `还掉 ${yuan(x)} 元本金。现金和借款一起落，利润不动：还本金不算费用。` },
  div: { name: '分红', max: s => Math.min(s.cash, Math.max(0, s.re)), why: '无钱可分', go: (s, x) => ({ cash: s.cash - x, re: s.re - x, cff: s.cff - x }), flow: x => ({ fin: -x, cb: -x }), say: x => `分给股东 ${yuan(x)} 元。现金和留存收益一起落，利润不减：这是分利润，不是花成本。` },
}
const INTEREST: Deal = { go: (s, x) => ({ cash: s.cash - x, re: s.re - x, ni: s.ni - x, int: s.int + x, cff: s.cff - x }), flow: x => ({ exp: -x, fin: -x, pb: -x, cb: -x }), say: x => `付利息 ${yuan(x)} 元。它是费用，利润要扣；可按中国准则，这笔现金归筹资，不算经营。` }
const YEAR: { name: string; x: number; d: Deal; note?: string }[] = [
  { name: '赊账进货', x: 284000, d: ACTS.buy }, { name: '卖伞', x: 400000, d: ACTS.sale },
  { name: '收回货款', x: 340000, d: ACTS.collect, note: '客户还欠着 90,000，比年初多 60,000。' },
  { name: '付供应商', x: 262000, d: ACTS.supplier }, { name: '付房租、工资、其他和税', x: 116000, d: ACTS.cost, note: '经营这根管子一年合计流走 38,000。' },
  { name: '提折旧', x: 10000, d: ACTS.dep }, { name: '借款', x: 40000, d: ACTS.borrow }, { name: '买机器', x: 24000, d: ACTS.equip },
  { name: '付利息', x: 4000, d: INTEREST }, { name: '分红', x: 6000, d: ACTS.div, note: '一年演完：赚 30,000，现金却从 57,500 掉到 25,500。钱在客栈的欠条和仓库里。' },
]
const apply = (s: S, d: Deal, x: number): S => ({ ...s, ...d.go(s, x) })
const END = YEAR.reduce((s, y) => apply(s, y.d, y.x), OPEN)

export default function CashFlowStatement() {
  const [s, setS] = useState(END), [amt, setAmt] = useState(2), [flow, setFlow] = useState<Flow>({}), [n, setN] = useState(0), [step, setStep] = useState(-1)
  const [msg, setMsg] = useState('满记伞铺第二年末：利润池里有 30,000 元，现金却比年初少了 32,000 元。没丢钱，没被骗。从头演一遍，看水流去了哪。')
  useEffect(() => { if (!n) return; const t = setTimeout(() => setFlow({}), 2200); return () => clearTimeout(t) }, [n])
  const run = (from: S, d: Deal, x: number, note = '') => { const t = apply(from, d, x); setS(t); setFlow(d.flow(x)); setN(k => k + 1); setMsg(d.say(x) + note); return t }
  const act = (a: Act) => { const x = Math.min(amt * 1e4, ACTS[a].max(s)); if (x <= 0) return; setStep(-1); const t = apply(s, ACTS[a], x)
    run(s, ACTS[a], x, t.ni > 0 && t.cash === 0 ? `现在账上赚着 ${yuan(t.ni)}，现金却是零，工资发不出来。不少公司就是这样在盈利里倒下的。` : '') }
  const next = () => { if (step < 0 || step >= YEAR.length) { setStep(0); setS(OPEN); setFlow({}); setMsg('回到年初：现金 57,500，利润从零算起。一年并成十笔，一笔一笔来。'); return }
    const y = YEAR[step]; run(s, y.d, y.x, y.note); setStep(step + 1) }
  const total = s.cash + s.ar + s.inv + s.eq
  const cap = useSmooth(Math.max(180000, total * 1.14, Math.abs(s.ni) * 2.3), 6)
  const cash = useSmooth(s.cash, 6), ar = useSmooth(s.ar, 6), inv = useSmooth(s.inv, 6), eq = useSmooth(s.eq, 6), ap = useSmooth(s.ap, 6), debt = useSmooth(s.debt, 6), eqty = useSmooth(s.cap + s.re, 6), re = useSmooth(Math.max(0, s.re), 6), ni = useSmooth(s.ni, 6)
  const dAr = s.ar - OPEN.ar, dInv = s.inv - OPEN.inv, dAp = s.ap - OPEN.ap
  const terms: [number, string][] = [[s.ni, '利润'], [s.dep, '折旧，没花现金'], [s.int, '利息，归筹资'], [-dAr, dAr < 0 ? '应收减少' : '应收增加'], [-dInv, dInv < 0 ? '存货减少' : '存货增加'], [dAp, dAp < 0 ? '应付减少' : '应付增加']]

  return <Lab>
    <div className="lab-row"><Button onClick={next} style={{ minWidth: 232 }}>{step < 0 ? '演一遍满记的第二年' : step >= YEAR.length ? '再演一遍' : `下一笔（${step + 1}/${YEAR.length}）：${YEAR[step].name}`}</Button><Button quiet onClick={() => { setStep(-1); setS(OPEN); setFlow({}); setMsg('回到第一年末，账随你记。试一个局面：让利润是正的，现金却见了底。') }}>清空，自己记账</Button></div>
    <Stage><Plot height={w => w < 560 ? 660 : 450} label="三张报表连成的水机">{(w, h) => {
      const nar = w < 560, H = nar ? 200 : 268, tw = nar ? w * .43 : w * .205, mx = nar ? 12 : 20
      const C = { x: mx, y: 92 }, F = { x: w - mx - tw, y: 92 }, bw = nar ? w - 56 : w * .37, B = { x: (w - bw) / 2, y: nar ? 382 : 92 }, col = bw * (nar ? .42 : .43)
      const u = H / cap, bL = B.x, bR = B.x + bw - col, bot = B.y + H, zero = F.y + H * .5
      const pipe = (key: keyof Flow, d: string, lx: number, ly: number, anchor: 'start' | 'middle' | 'end' = 'start') => { const v = flow[key]
        return <g key={key + (v ? n : '')}><path d={d} className="cash-flow-statement-pipe" /><path d={d} className="cash-flow-statement-bore" />{!!v && <><path d={d} className={`cash-flow-statement-run ${v < 0 ? 'back' : ''}`} />{ly > 0 && <text x={lx} y={ly} textAnchor={anchor} className="cash-flow-statement-amt num halo">{wan(v)}</text>}</>}</g> }
      const block = (x: number, y0: number, v: number, cls: string, name: string, num: number) => { const hh = v * u; return hh > .3 ? <g><rect x={x} y={y0 - hh} width={col} height={hh} className={`cash-flow-statement-${cls}`} />{hh > 17 && <text x={x + col / 2} y={y0 - hh / 2 + 5} textAnchor="middle" className={`cash-flow-statement-${cls}-t num`}>{name} {yuan(num)}</text>}</g> : null }
      const cx = (k: number) => C.x + tw * (k + .5) / 3
      const heads: [keyof Flow, string, number, number][] = [['op', '经营', s.cfo, 0], ['inv', '投资', s.cfi, 1], ['fin', '筹资', s.cff, 2]]
      const cb = nar ? `M${C.x + tw / 2},${C.y + H}V${B.y - 20}H${bL + col * .5}V${B.y}` : `M${C.x + tw},${C.y + H - 22}H${bL}`
      const pb = nar ? `M${F.x + tw / 2},${F.y + H}V${B.y - 20}H${bR + col * .5}V${B.y}` : `M${F.x},${F.y + H - 22}H${bR + col}`
      const lvl = bot - (cash + ar + inv + eq) * u, gx = scale(1, 5, w / 2 - (nar ? 90 : 130), w / 2 + (nar ? 90 : 130)), gy = h - 34
      const glass = (x: number, y: number, ww: number) => <path d={`M${x},${y - 10}V${y + H}H${x + ww}V${y - 10}`} className="cash-flow-statement-glass" />
      return <>
        {pipe('cb', cb, nar ? C.x + tw / 2 + 12 : (C.x + tw + bL) / 2, nar ? C.y + H + 26 : C.y + H - 38, nar ? 'start' : 'middle')}
        {pipe('pb', pb, nar ? F.x + tw / 2 - 12 : (F.x + bR + col) / 2, nar ? F.y + H + 26 : F.y + H - 38, nar ? 'end' : 'middle')}
        {heads.map(([k, name, v, i]) => <g key={k}>{pipe(k, `M${cx(i)},58V${C.y + 4}`, 0, 0)}<text x={cx(i)} y={22} textAnchor="middle">{name}</text><text x={cx(i)} y={42} textAnchor="middle" className="hi num" style={{ fontSize: nar ? 11 : 13 }}>{wan(v)}</text></g>)}
        {pipe('rev', `M${F.x + tw * .28},58V${F.y + 4}`, F.x + tw * .28, 22, 'middle')}{pipe('exp', `M${F.x + tw * .72},58V${F.y + 4}`, F.x + tw * .72, 22, 'middle')}
        <text x={F.x + tw * .28} y={42} textAnchor="middle">收入</text><text x={F.x + tw * .72} y={42} textAnchor="middle">费用</text>
        <rect x={C.x} y={C.y} width={tw} height={H} className="cash-flow-statement-in" /><rect x={C.x} y={C.y + H - cash * u} width={tw} height={cash * u} className="cash-flow-statement-cash" />
        <path d={`M${C.x},${C.y + H - OPEN.cash * u}h${tw}`} className="cash-flow-statement-mark" /><text x={C.x + tw - 6} y={C.y + H - OPEN.cash * u - 6} textAnchor="end" className="halo">年初 {yuan(OPEN.cash)}</text>
        {glass(C.x, C.y, tw)}
        <text x={C.x + tw / 2} y={C.y + 34} textAnchor="middle" className="big halo">现金 {yuan(s.cash)}</text>
        <rect x={F.x} y={F.y} width={tw} height={H} className="cash-flow-statement-in" /><rect x={F.x} y={ni >= 0 ? zero - ni * u : zero} width={tw} height={Math.abs(ni) * u} className={`cash-flow-statement-${ni >= 0 ? 're' : 'loss'}`} />
        <path d={`M${F.x},${zero}h${tw}`} className="cash-flow-statement-mark" /><text x={F.x + tw - 6} y={zero + 17} textAnchor="end" className="halo">不赚不亏</text>
        {glass(F.x, F.y, tw)}
        <text x={F.x + tw / 2} y={F.y + 34} textAnchor="middle" className="big halo">利润 {yuan(s.ni)}</text>
        <path d={`M${bL},${B.y - 10}V${bot + 16}H${bR + col}V${B.y - 10}M${bL + col},${B.y - 10}V${bot}H${bR}V${B.y - 10}`} className="cash-flow-statement-u" />
        {block(bL, bot, cash, 'cash', '现金', s.cash)}{block(bL, bot - cash * u, ar, 'ar', '应收', s.ar)}{block(bL, bot - (cash + ar) * u, inv, 'inv', '存货', s.inv)}{block(bL, bot - (cash + ar + inv) * u, eq, 'eq', '机器', s.eq)}
        {block(bR, bot, ap, 'ap', '应付', s.ap)}{block(bR, bot - ap * u, debt, 'debt', '借款', s.debt)}{block(bR, bot - (ap + debt) * u, eqty - re, 'cap', s.re < 0 ? '股本剩' : '股本', s.cap + Math.min(0, s.re))}{block(bR, bot - (ap + debt + eqty - re) * u, re, 're', '留存', Math.max(0, s.re))}
        <path d={`M${bL - 8},${lvl}H${bR + col + 8}`} className="cash-flow-statement-level" />
        <text x={bL + col / 2} y={Math.min(lvl, bot) - 9} textAnchor="middle" className="hi halo">资产 {yuan(total)}</text><text x={bR + col / 2} y={Math.min(lvl, bot) - 9} textAnchor="middle" className="hi halo">来源 {yuan(s.ap + s.debt + s.cap + s.re)}</text>
        <path d={`M${gx(1)},${gy}H${gx(5)}`} className="cash-flow-statement-gauge" />{[1, 2, 3, 4, 5].map(v => <g key={v}><path d={`M${gx(v)},${gy - 6}v12`} className="cash-flow-statement-tick" /><text x={gx(v)} y={gy + 26} textAnchor="middle" className={v === amt ? 'hi num' : 'num'}>{v}</text></g>)}
        <text x={gx(1) - 18} y={gy + 5} textAnchor="end">{nar ? '每笔' : '每笔多大（万元）'}</text>{nar && <text x={gx(5) + 18} y={gy + 5}>万</text>}
        <Grip x={gx(amt)} y={gy} axis="x" label="每笔交易的金额" text={`${amt} 万元`} value={amt} min={1} max={5} onDrag={p => setAmt(clamp(Math.round(gx.invert(p.x)), 1, 5))} onNudge={(a, b) => setAmt(v => clamp(v + a + b, 1, 5))}><Bead r={11} /></Grip>
      </> }}</Plot></Stage>
    <Say>{msg}</Say>
    <div className="cash-flow-statement-acts">{(Object.keys(ACTS) as Act[]).map(a => { const x = Math.min(amt * 1e4, ACTS[a].max(s)); return <button key={a} type="button" disabled={x <= 0} onClick={() => act(a)}><b>{ACTS[a].name}</b><span>{x > 0 ? yuan(x) : ACTS[a].why}</span></button> })}</div>
    <div className="cash-flow-statement-eq num">{terms.map(([v, t], i) => <span key={i}><b>{i ? `${v < 0 ? '−' : '+'} ${fmt(Math.abs(v), 0)}` : yuan(v)}</b>{t}</span>)}<span className={s.cfo < 0 ? 'bad' : 'good'}><b>= {yuan(s.cfo)}</b>经营现金流</span></div>
    <p className="cash-flow-statement-note">这台水机仿的是菲利普斯 1949 年造的 MONIAC，他用水泵和水箱演示一国经济。</p>
  </Lab>
}

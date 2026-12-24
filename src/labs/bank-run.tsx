import { useEffect, useRef, useState } from 'react'
import { fmt, normCdf, pct } from '../lib/fmt.ts'
import { rng } from '../lib/rng.ts'
import { Button, Controls, Grip, Lab, linePath, Readout, Readouts, Say, scale, Segmented, Slider, Stage, useFrame } from './kit.tsx'
import { useOnScreen, useWidth } from './kit-game.ts'
import './bank-run.css'

export interface Bank { c: number; lam: number; ins: number; rumor: number }
const NEED = .04, SD = .1, EARLY = .7
/** 课文的挤兑线：现金比例 c，其余资产急卖收回 λ，没有资本垫底 */
export const line = (b: Bank) => b.c + (1 - b.c) * b.lam
/** 眼看着有 q 的人在排队时，会想去取钱的人有多少。每人心里的忍耐线围着 0.7·w* 上下 */
export const pull = (b: Bank, q: number) => NEED + (1 - NEED) * (1 - b.ins) * (b.rumor + (1 - b.rumor) * normCdf((q - EARLY * line(b)) / SD))
/** 停得住的地方（谷底）和分水岭（坡顶） */
export function rests(b: Bank) {
  const low: number[] = [], top: number[] = [], n = 1000; let a = pull(b, 0)
  for (let i = 1; i <= n; i++) { const q = i / n, d = pull(b, q) - q; if (a > 0 && d <= 0) low.push(q); if (a <= 0 && d > 0) top.push(q); a = d }
  return { low, top }
}
/** 坡的高度：球往低处滚，正好就是人数往平衡点走 */
export function hill(b: Bank, n = 100) { const u = [0]; for (let i = 1; i <= n; i++) { const q = (i - .5) / n; u.push(u[i - 1] + (q - pull(b, q)) / n) } return u }
const DAY = 14, GAIN = .34
const stepQ = (b: Bank, q: number, dt: number, kick = 0) => Math.max(0, Math.min(1, q + (pull(b, q) - q) * GAIN * dt + kick))
/** 提走 q 之后资产还剩什么：现金、贷款、贱卖蒸发掉的 */
export function vault(b: Bank, q: number) { const cash = Math.max(0, b.c - q), sold = Math.min(1 - b.c, Math.max(0, q - b.c) / Math.max(.01, b.lam)); return { cash, loan: 1 - b.c - sold, burnt: sold * (1 - b.lam) } }

const PERSON = 'M0,-13a2.8,2.8 0 1 1 .1,0M-4,0L-3,-10Q0,-13 3,-10L4,0Z'
function Hall({ W, b, q, me, open, clock }: { W: number; b: Bank; q: number; me: 'home' | 'out' | 'none'; open: boolean; clock?: number }) {
  const narrow = W < 520, H = narrow ? 262 : 214, bw = narrow ? 112 : 170, n = Math.round(q * 100), v = vault(b, q), cols = narrow ? 10 : 20, rows = 100 / cols, x0 = bw + (narrow ? 26 : 44), sx = (W - x0 - 14) / cols, sy = (H - (narrow ? 70 : 60)) / rows, bx = 10, top = 74, vh = H - top - 32
  const seg = (at: number, h: number, fill: string) => h > .002 ? <rect x={bx + 24} y={top + vh - (at + h) * vh} width={bw - 48} height={h * vh} fill={fill} /> : null
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`一百个储户里有 ${n} 个在排队`}>
    <rect width={W} height={H} fill="var(--juan-light)" opacity=".45" /><rect y={H - 18} width={W} height="18" fill="var(--zheshi)" opacity=".4" />
    <path d={`M${bx - 6},58Q${bx + 22},52 ${bx + 30},28H${bx + bw - 30}Q${bx + bw - 22},52 ${bx + bw + 6},58L${bx + bw - 4},66H${bx + 4}Z`} fill={open ? 'var(--shiqing)' : 'var(--mo-2)'} stroke="var(--nijin)" strokeWidth="1.5" /><path d={`M${bx + 28},28H${bx + bw - 28}`} stroke="var(--nijin)" strokeWidth="4" />
    <path d={`M${bx + 14},66V${H - 18}M${bx + bw - 14},66V${H - 18}`} stroke="var(--r-gu)" strokeWidth="8" />
    <rect x={bx + 24} y={top} width={bw - 48} height={vh} fill="var(--yuebai-hi)" />{seg(0, v.loan, 'var(--shilv)')}{seg(v.loan, v.cash, 'var(--nijin)')}
    {v.burnt > .01 && <text x={bx + bw / 2} y={top + 18} textAnchor="middle" style={{ fill: 'var(--zhusha)', fontSize: 12 }}>贱卖亏 {fmt(v.burnt * 100, 0)}</text>}
    {v.loan * vh > 20 && <text x={bx + bw / 2} y={top + vh - 8} textAnchor="middle" style={{ fill: 'var(--yuebai-hi)', fontSize: 12 }}>贷款 {fmt(v.loan * 100, 0)}</text>}{v.cash * vh > 13 && <text x={bx + bw / 2} y={top + vh - v.loan * vh - 4} textAnchor="middle" style={{ fill: 'var(--mo)', fontSize: 12 }}>现金 {fmt(v.cash * 100, 0)}</text>}
    {!open && <g transform={`translate(${bx + bw / 2} ${top + vh / 2}) rotate(-7)`}><rect x="-32" y="-18" width="64" height="36" fill="var(--zhusha)" /><text className="bank-run-shut" textAnchor="middle" y="8">关门</text></g>}
    <text x={x0 - 6} y="22" style={{ fill: 'var(--mo)' }}><tspan className="bank-run-n">{n}</tspan> 人在排队</text>{clock !== undefined && <text x={W - 12} y="22" textAnchor="end" style={{ fill: 'var(--mo)' }}>{`${9 + Math.floor(clock * 8)}:${String(Math.floor((clock * 8 % 1) * 6) * 10).padStart(2, '0')}`}</text>}
    {Array.from({ length: 100 }, (_, i) => { const row = i % rows, col = Math.floor(i / rows), px = x0 + (col + .5) * sx, py = 48 + (row + .55) * sy, out = i < n, mine = me !== 'none' && i === (me === 'out' ? Math.max(0, Math.min(n - 1, Math.floor(n / 2))) : 99)
      return <g key={i} transform={`translate(${px} ${py}) scale(${narrow ? .95 : 1.05})`}><path d={PERSON} fill={mine ? 'var(--zhusha)' : out ? 'var(--touqing)' : 'none'} stroke={mine ? 'var(--zhusha)' : out ? 'var(--touqing)' : 'var(--zheshi)'} strokeWidth="1" opacity={mine || out ? 1 : .55} />{mine && <text y="-19" textAnchor="middle" style={{ fill: 'var(--zhusha)', fontWeight: 600, paintOrder: 'stroke', stroke: 'var(--yuebai-hi)', strokeWidth: 3 }}>你</text>}</g> })}
  </svg>
}

function Slope({ W, b, q, trail, onDrag, onEnd }: { W: number; b: Bank; q: number; trail?: number; onDrag?: (q: number) => void; onEnd?: () => void }) {
  const H = 210, u = hill(b), lo = Math.min(...u), span = Math.max(.05, Math.max(...u) - lo), x = scale(0, 1, 18, W - 18), y = (i: number) => H - 52 - (u[i] - lo) / span * 116
  const at = (v: number) => { const f = Math.max(0, Math.min(100, v * 100)), i = Math.min(99, Math.floor(f)); return y(i) + (y(i + 1) - y(i)) * (f - i) }
  const w = line(b), { low, top } = rests(b), land = linePath(u.map((_, i) => [x(i / 100), y(i)] as const)), narrow = W < 520
  return <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`信心的坡。${low.length} 处谷底${top.length ? `，分水岭在 ${pct(top[0], 0)}` : ''}`}>
    <defs><linearGradient id="bank-run-land" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="var(--shilv)" /><stop offset={Math.max(.02, (top[0] ?? 1) - .06)} stopColor="var(--shilv)" /><stop offset={Math.min(1, (top[0] ?? 1) + .1)} stopColor={top.length ? 'var(--zheshi)' : 'var(--shilv)'} /><stop offset="1" stopColor={low.at(-1)! > w ? 'var(--r-gu)' : 'var(--shilv)'} /></linearGradient></defs>
    <rect width={W} height={H} fill="var(--juan-light)" opacity=".3" /><rect x={x(w)} width={W - x(w)} height={H} fill="var(--r-gu)" opacity=".12" />
    <path d={`${land}V${H - 26}H${x(0)}Z`} fill="url(#bank-run-land)" /><path d={land} fill="none" stroke="var(--nijin)" strokeWidth="2.5" />
    <line x1={x(w)} x2={x(w)} y1="8" y2={H - 26} stroke="var(--zhusha)" strokeWidth="2" strokeDasharray="6 4" /><text x={x(w) + (w > .72 ? -7 : 7)} y="22" textAnchor={w > .72 ? 'end' : 'start'} style={{ fill: 'var(--zhusha)' }}>{narrow ? '' : '付不出的线 '}w* = {pct(w, 0)}</text>
    {top.map(t => <text key={t} x={x(t)} y={at(t) + 24} textAnchor="middle" style={{ fill: 'var(--yuebai-hi)', fontWeight: 600 }}>分水岭 {fmt(t * 100, 0)} 人</text>)}
    {trail !== undefined && <circle cx={x(trail)} cy={at(trail) - 11} r="9" fill="none" stroke="var(--mo-2)" strokeDasharray="3 3" />}
    {[0, .25, .5, .75, 1].filter(v => !narrow || v !== .75).map(v => <text key={v} x={x(v)} y={H - 8} textAnchor={v === 0 ? 'start' : v === 1 ? 'end' : 'middle'}>{v * 100}{v === 1 ? ' 人在排队' : ''}</text>)}
    {onDrag ? <Grip x={x(q)} y={at(q) - 12} axis="x" label="排队的人数，把球推过坡试试" text={`${fmt(q * 100, 0)} 人`} value={q * 100} min={0} max={100} onDrag={p => onDrag(Math.max(0, Math.min(1, x.invert(p.x))))} onEnd={onEnd} onNudge={dx => { onDrag(Math.max(0, Math.min(1, q + dx * .03))); onEnd?.() }}><circle r="12" className="lab-bead" /></Grip> : <circle cx={x(q)} cy={at(q) - 12} r="12" className="lab-bead" />}
  </svg>
}

/* ───────── 行长 ───────── */
function Banker() {
  const box = useRef<HTMLDivElement>(null), W = useWidth(box), seen = useOnScreen(box)
  const [b, setB] = useState<Bank>({ c: .2, lam: .5, ins: 0, rumor: .02 }), [q, setQ] = useState(.06), [held, setHeld] = useState(false), [cb, setCb] = useState(false)
  const real = cb ? { ...b, lam: 1 } : b, d = pull(real, q) - q, still = Math.abs(d) < .002, w = line(real), { low, top } = rests(real), ref = useRef(q); ref.current = q
  useFrame(dt => { const n = stepQ(real, ref.current, dt * 2.2); ref.current = n; setQ(n) }, seen && !held && !still)
  const set = (p: Partial<Bank>) => setB(x => ({ ...x, ...p })), bad = low.at(-1)! > w, two = top.length > 0
  const say = held ? <>松手，看它往哪边滚。</>
    : cb && !bad ? <>央行放话：贷款是好的就按账面借钱给你，不用贱卖。付不出的线被推到 {pct(w, 0)}，抢跑没了意义，人自己就散了。</>
    : !bad && b.ins > .3 ? <>{pct(b.ins, 0)} 的存款有保险，这些人看见排队也不动。剩下的人全来取也到不了 {pct(w, 0)}，右边那个谷填平了。</>
    : !bad ? <>现在只有一个停得住的地方。就算一时来了很多人，银行也付得出，球总会滚回左边。</>
    : !two ? <>谣言太响，左边的谷已经没了。不用谁推，球自己就往右滚：{fmt(b.rumor * 100, 0)} 个人先慌，剩下的人看见他们，跟着慌。</>
    : q > w ? <>{fmt(q * 100, 0)} 个人都来取，现金早付完了，贷款贱卖只收回 {pct(b.lam, 0)}，账面上好好的银行就这么没了。贷款没变坏，变的是大家以为别人会怎么做。</>
    : q > top[0] ? <>过了分水岭。每多一个人排队，就有不止一个人跟着出门，现在谁也拦不住自己人。</>
    : <>同一家银行，两个停得住的地方：{fmt(low[0] * 100, 0)} 个人排队的平常日子，和人人都来的坏日子。中间只隔着一道坡，坡顶在 {fmt(top[0] * 100, 0)} 人。把球推过去试试。</>
  return <>
    <div ref={box}><Stage><Hall W={W} b={real} q={q} me="none" open={q <= w} /><Slope W={W} b={real} q={q} onDrag={v => { setHeld(true); setQ(v) }} onEnd={() => setHeld(false)} /></Stage></div>
    <div className="bank-run-acts"><Button onClick={() => setQ(Math.min(1, q + .15))}>街上传一句闲话</Button><Button quiet aria-pressed={cb} onClick={() => setCb(!cb)}>{cb ? '央行撤手' : '请央行出手'}</Button><Button quiet onClick={() => setQ(low[0])}>重新开门</Button></div>
    <Say>{say}</Say>
    <Readouts><Readout label="付不出的线 w* = c+(1−c)λ" value={pct(w, 0)} /><Readout label="分水岭" value={two ? `${fmt(top[0] * 100, 0)} 人` : '没有'} /><Readout label="正在排队" value={`${fmt(q * 100, 0)} 人`} tone={q > w ? 'bad' : undefined} /></Readouts>
    <Controls>
      <Slider label="现金和准备金占比 c" value={b.c} min={.02} max={.8} step={.02} onChange={c => set({ c })} show={v => pct(v, 0)} />
      <Slider label="贷款急卖能收回 λ" value={b.lam} min={.1} max={.95} step={.05} onChange={lam => set({ lam })} show={v => pct(v, 0)} />
      <Slider label="有存款保险的比例" value={b.ins} min={0} max={1} step={.05} onChange={ins => set({ ins })} show={v => pct(v, 0)} />
      <Slider label="谣言多响（先慌的人）" value={b.rumor} min={0} max={.4} step={.02} onChange={rumor => set({ rumor })} show={v => pct(v, 0)} />
    </Controls>
  </>
}

/* ───────── 储户 ───────── */
interface Day { b: Bank; q: number; q0: number; t: number; took: number; safe: boolean; seed: number }
export function newDay(seed: number): Day {
  const r = rng(seed); for (let i = 0; ; i++) {
    const b = { c: r.int(10, 30, 5) / 100, lam: r.int(30, 60, 5) / 100, ins: r.pick([0, 0, 0, .1, .2, .6]), rumor: r.int(0, 8, 2) / 100 }, { top } = rests(b)
    if (top.length || b.ins > .5 || i > 20) { const q0 = Math.max(.05, Math.min(.6, (top[0] ?? .25) + r.normal() * .05)); return { b, q: q0, q0, t: 0, took: -1, safe: r.next() < b.ins, seed } }
  }
}
export function tick(d: Day, dt: number, z: number): Day { return { ...d, t: Math.min(DAY, d.t + dt), q: stepQ(d.b, d.q, dt, z * .018 * Math.sqrt(dt)) } }
export const payout = (d: Day) => { const fell = d.q > line(d.b); return d.took >= 0 ? (d.took <= line(d.b) ? 10 : d.safe ? 10 : 0) : fell ? (d.safe ? 10 : 0) : 10.5 }
function Saver() {
  const box = useRef<HTMLDivElement>(null), W = useWidth(box), seen = useOnScreen(box)
  const [d, setD] = useState<Day>(() => newDay(5)), [mode, setMode] = useState<'idle' | 'run' | 'pause' | 'over'>('idle'), [book, setBook] = useState<number[]>([])
  const ref = useRef(d), noise = useRef(rng(1)); ref.current = d
  useEffect(() => { if (!seen && mode === 'run') setMode('pause') }, [seen, mode])
  useFrame(dt => { const n = tick(ref.current, dt * (ref.current.took >= 0 ? 2.5 : 1), noise.current.normal()); ref.current = n; setD(n); if (n.t >= DAY) { setMode('over'); setBook(x => [...x, payout(n)]) } }, mode === 'run')
  const start = () => { const s = Date.now() & 0xffffff; noise.current = rng(s + 1); setD(newDay(s)); setMode('run') }
  const take = () => { if (mode === 'run' && d.took < 0) setD({ ...d, took: d.q }) }
  const w = line(d.b), fell = d.q > w, { top } = rests(d.b), pay = payout(d), sum = book.reduce((a, x) => a + x, 0), over = mode === 'over', gap = top.length ? Math.abs(d.q0 - top[0]) * 100 : 0
  const say = mode === 'idle' ? <><b>你有 10 万存在这家银行。守到关门，银行没倒就拿 10.5 万；倒了，没保险就一分不剩。</b>随时可以去取，拿回 10 万；去晚了，柜台可能已经空了。你看不到账本，只看得到街上的人。</>
    : over ? <>{fell ? '银行倒了。' : '银行撑过来了。'}{d.took >= 0 ? (pay ? `你在第 ${fmt(d.took * 100, 0)} 个人时取走 10 万，${fell ? '跑得及时。可你也是把它挤倒的人之一。' : '白跑一趟，少赚 5,000 元。'}` : '你去得太晚，柜台空了。') : fell ? (d.safe ? '你有保险，10 万照赔。' : '你守到了最后，钱没了。') : '你坐住了，多拿 5,000 元。'}{top.length > 0 && <>早上开门时有 {fmt(d.q0 * 100, 0)} 人在排，分水岭是 {fmt(top[0] * 100, 0)} 人，{gap < 1.5 ? '几乎就站在坡顶上' : `只差 ${fmt(gap, 0)} 个人`}。</>}</>
    : d.took >= 0 ? <>你把钱取出来了，站在街对面往回看。你身后的人看见的，是队伍又长了一个。</>
    : d.q > w ? <>柜台前乱成一团，有人说已经付不出了。</>
    : pull(d.b, d.q) - d.q > .06 ? <>队伍越来越长，刚才还在喝茶的人也站了起来。他们不知道账本，他们看的是你旁边那条队。</>
    : pull(d.b, d.q) - d.q < -.05 ? <>有人等得不耐烦，走了。队伍短了一点。</>
    : <>队伍不长也不短，每个人都在偷看别人。你去，还是不去？</>
  return <>
    <div ref={box}><Stage><Hall W={W} b={d.b} q={d.q} me={d.took >= 0 ? 'out' : 'home'} open={!fell} clock={d.t / DAY} />
      {over || mode === 'idle' ? <Slope W={W} b={d.b} q={d.q} trail={over ? d.q0 : undefined} /> : <div className="bank-run-fog"><b>{mode === 'pause' ? '停在这里' : `听说金库里现金只有存款的 ${pct(d.b.c, 0)}`}</b><span>{d.safe ? '你的存款有保险' : '你的存款没有保险'}。脚下的坡长什么样，关门以后才看得见。</span></div>}</Stage></div>
    <div className="bank-run-acts">{mode === 'run' || mode === 'pause' ? <><Button onClick={take} disabled={d.took >= 0 || mode === 'pause'}>去取钱</Button><Button quiet onClick={() => setMode(mode === 'run' ? 'pause' : 'run')}>{mode === 'run' ? '停一停' : '接着看'}</Button></> : <Button onClick={start}>{mode === 'over' ? '再来一天' : '开门营业'}</Button>}{book.length > 0 && mode !== 'run' && <Button quiet onClick={() => { setBook([]); setD(newDay(5)); setMode('idle') }}>清零重来</Button>}</div>
    <Say>{say}</Say>
    <Readouts><Readout label="这一天拿回" value={over ? `${fmt(pay, 1)} 万` : '—'} tone={over ? (pay >= 10 ? 'good' : 'bad') : undefined} /><Readout label={`平均每天拿回（${book.length} 天）`} value={book.length ? `${fmt(sum / book.length, 2)} 万` : '—'} /><Readout label="一开门就取" value="10.0 万" /></Readouts>
  </>
}

export default function BankRun() {
  const [role, setRole] = useState<'saver' | 'banker'>('saver')
  return <Lab><Segmented<'saver' | 'banker'> label="身份" value={role} onChange={setRole} options={[{ id: 'saver', text: '我是储户' }, { id: 'banker', text: '我是行长' }]} />{role === 'saver' ? <Saver /> : <Banker />}
    <small className="bank-run-note">一百个储户，每人存得一样多，银行没有股东资本垫底。假设每人心里有一条忍耐线，平均在 w* 的七成处：看不清账，所以提前就慌。金库里画的，是把正在排队的人全付清以后还剩什么。人物和数字都是编的。</small></Lab>
}

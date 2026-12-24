import { useEffect, useRef, useState } from 'react'
import { fmt, normCdf, pct } from '../lib/fmt.ts'
import { Button, Controls, Lab, linePath, reducedMotion, Say, scale, Segmented, Slider, Stage } from './kit.tsx'
import { dragProps, useWidth } from './kit-game.ts'
import './binomial.css'

type Kind = 'C' | 'P'
type Mode = 'book' | 'fine'
const S0 = 100, R = 0.05, T = 1, MAXN = 40
/** book：课文的树，每步一年，×1.2 或 ×0.9，年复利 5%；fine：把一年切成 n 步，u=e^{σ√Δt}，连续复利 5% */
export function build(mode: Mode, n: number, sig: number, k: number, kind: Kind) {
  const dt = T / n, book = mode === 'book', u = book ? 1.2 : Math.exp(sig * Math.sqrt(dt)), d = book ? .9 : 1 / u, g = book ? 1 + R : Math.exp(R * dt), q = (g - d) / (u - d)
  const S = (i: number, j: number) => S0 * u ** j * d ** (i - j)            // 第 i 步、涨了 j 次
  const V: number[][] = []
  V[n] = Array.from({ length: n + 1 }, (_, j) => Math.max(0, kind === 'C' ? S(n, j) - k : k - S(n, j)))
  for (let i = n - 1; i >= 0; i--) V[i] = Array.from({ length: i + 1 }, (_, j) => (q * V[i + 1][j + 1] + (1 - q) * V[i + 1][j]) / g)
  const hedge = (i: number, j: number) => { const vu = V[i + 1][j + 1], vd = V[i + 1][j], su = S(i + 1, j + 1), sd = S(i + 1, j), delta = (vu - vd) / (su - sd); return { delta, cash: (vd - delta * sd) / g, vu, vd, su, sd } }
  return { u, d, g, q, S, V, hedge }
}
export function bsm(sig: number, k: number, kind: Kind) {
  const sd = sig * Math.sqrt(T), d1 = (Math.log(S0 / k) + R * T) / sd + sd / 2, c = S0 * normCdf(d1) - k * Math.exp(-R * T) * normCdf(d1 - sd)
  return kind === 'C' ? c : c - S0 + k * Math.exp(-R * T)
}
/** 按「你猜的概率」分水：走到每个节点的概率 */
function flow(n: number, p: number) {
  const f: number[][] = [[1]]
  for (let i = 1; i <= n; i++) f[i] = Array.from({ length: i + 1 }, (_, j) => (f[i - 1][j - 1] ?? 0) * p + (f[i - 1][j] ?? 0) * (1 - p))
  return f
}
const n0 = (x: number) => fmt(Math.abs(x) < 0.005 ? 0 : x, 2)

export default function Binomial() {
  const svg = useRef<SVGSVGElement>(null), svg2 = useRef<SVGSVGElement>(null), W = useWidth(svg)
  const [mode, setMode] = useState<Mode>('book'), [n, setN0] = useState(2), [sig, setSig] = useState(.2), [k, setK] = useState(100), [kind, setKind] = useState<Kind>('C'), [guess, setGuess] = useState(.6)
  const [open, setOpen] = useState(1), [sel, setSel] = useState<[number, number]>([1, 1]), [auto, setAuto] = useState(false)
  const t = build(mode, n, sig, k, kind), f = flow(n, guess), narrow = W < 520
  const setN = (v: number) => { setN0(v); setOpen(0); setSel([0, 0]); setAuto(false) }
  useEffect(() => { if (!auto) return; if (open <= 0) { setAuto(false); return }
    const h = setTimeout(() => { setOpen(o => o - 1); setSel([open - 1, Math.floor((open - 1) / 2)]) }, reducedMotion() ? 0 : Math.min(700, 2400 / n)); return () => clearTimeout(h) }, [auto, open, n])

  const big = n <= (narrow ? 4 : 6), H = narrow ? 380 : 420, r = big ? (narrow ? 25 : 29) : Math.max(2.5, 60 / n)
  const px = (i: number) => (big ? r + 8 : 24) + i * (W - 2 * (big ? r + 8 : 24)) / n
  const py = (i: number, j: number) => H / 2 - (2 * j - i) * Math.min(n <= 2 ? 84 : narrow ? 45 : 62, (H / 2 - r - 10) / n)
  const ns = scale(1, MAXN, 44, W - 14), curve = Array.from({ length: MAXN }, (_, i) => build('fine', i + 1, sig, k, kind).V[0][0]), exact = bsm(sig, k, kind)
  const lo = Math.min(...curve, exact), hi = Math.max(...curve, exact), vy = scale(lo - (hi - lo) * .1 - .01, hi + (hi - lo) * .1 + .01, 118, 14)
  const [si, sj] = sel, leaf = si === n, shown = si >= open, h = !leaf && shown ? t.hedge(si, sj) : undefined
  const pick = (i: number, j: number) => { setSel([i, j]); setOpen(o => Math.min(o, i)); setAuto(false) }
  const key = (e: React.KeyboardEvent) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, sj === si ? 1 : 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!m) return; e.preventDefault()
    const i = Math.max(0, Math.min(n, si + m[0])), j = Math.max(0, Math.min(i, sj + m[1])); pick(i, j); svg.current?.querySelector<SVGElement>(`[data-n="${i}-${j}"]`)?.focus() }
  const strand = (i: number, j: number, up: number) => { const x0 = px(i), y0 = py(i, j), x1 = px(i + 1), y1 = py(i + 1, j + up), m = (x0 + x1) / 2; return `M${x0},${y0}C${m},${y0} ${m},${y1} ${x1},${y1}` }
  const word = kind === 'C' ? '看涨' : '看跌', ev = f[n].reduce((a, p, j) => a + p * t.V[n][j], 0) / t.g ** n

  let say: React.ReactNode
  if (leaf) say = <>这是到期那天的一种结局：股价 {fmt(t.S(si, sj), 2)}，行权价 {k}，{word}期权值 {n0(t.V[si][sj])}。末端不用猜，照合同算就行。点它左边的潭，把价格往回推。</>
  else if (h) { const base = <>站在这里不知道下一步涨还是跌，但{Math.abs(h.delta) < .005 && Math.abs(h.cash) < .005 ? '两种结局期权都是一文不值，所以现在也值 0。' : <>{h.delta >= 0 ? '买' : '卖空'} {fmt(Math.abs(h.delta), 3)} 股、{h.cash <= 0 ? '借' : '存'} {fmt(Math.abs(h.cash), 2)} 元，涨跌两头都和期权一分不差。将来一模一样的两样东西，今天的价钱也得一样，所以它现在值 {n0(t.V[si][sj])}。</>}</>
    say = si === 0 ? <>{base}你猜上涨概率是 {pct(guess, 0)}，水会往那边多流，可源头的价钱一动不动。</> : base }
  else say = <>这个潭还没有价钱，点它，从右边往回推。</>

  return <Lab>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="股价二叉树，方向键在节点间走" onKeyDown={key}>
        <defs><linearGradient id="binomial-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--juan-light)" stopOpacity=".55" /><stop offset="1" stopColor="var(--yuebai-hi)" stopOpacity="0" /></linearGradient></defs>
        <rect width={W} height={H} fill="url(#binomial-sky)" />
        {/* 两侧的崖 */}
        <path d={`M0,${py(0, 0) - r - 16}${Array.from({ length: 2 * n }, (_, i) => { const a = (i + 1) / 2; return `L${px(a)},${py(a, a) - r - 14 + (i % 2 ? 0 : -12)}` }).join('')}L${W},${py(n, n) - r - 20}V0H0Z`} fill="var(--shilv)" opacity=".34" />
        <path d={`M0,${py(0, 0) + r + 16}${Array.from({ length: 2 * n }, (_, i) => { const a = (i + 1) / 2; return `L${px(a)},${py(a, 0) + r + 14 + (i % 2 ? 0 : 12)}` }).join('')}L${W},${py(n, 0) + r + 20}V${H}H0Z`} fill="var(--zheshi)" opacity=".26" />
        {f.slice(0, n).map((row, i) => row.map((p, j) => [1, 0].map(up => { const w = p * (up ? guess : 1 - guess), on = si === i && sj === j && !!h
          return <g key={`${i}-${j}-${up}`}><path d={strand(i, j, up)} fill="none" stroke={on ? 'var(--nijin)' : 'var(--shiqing)'} strokeWidth={Math.max(big ? 1 : .35, w * (narrow ? 26 : 38))} opacity={on ? 1 : .62} />
            {big && w > .06 && <path className="binomial-run" d={strand(i, j, up)} fill="none" stroke="var(--yuebai-hi)" strokeWidth="1.4" strokeDasharray="10 22" opacity=".75" />}</g> })))}
        {t.V.map((row, i) => row.map((v, j) => { const on = si === i && sj === j, known = i >= open, live = known && v > .005
          return <g key={`${i}-${j}`} data-n={`${i}-${j}`} className="binomial-node" tabIndex={on ? 0 : -1} role="button" aria-pressed={on} aria-label={`第 ${i} 步，股价 ${fmt(t.S(i, j), 1)}，期权 ${known ? n0(v) : '还没推出来'}`} transform={`translate(${px(i)} ${py(i, j)})`} onClick={() => pick(i, j)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i, j) } }}>
            <circle r={Math.max(r, 12)} fill="transparent" />
            <circle r={on && !big ? r + 4 : r} fill={!known ? 'var(--yuebai-hi)' : live ? (big ? 'var(--touqing)' : 'var(--shiqing)') : 'var(--zheshi)'} stroke={on ? 'var(--nijin)' : known ? 'var(--yuebai-hi)' : 'var(--shiqing)'} strokeWidth={on ? 4 : big ? 1.5 : .8} strokeDasharray={known ? undefined : '3 3'} />
            {big && <><text textAnchor="middle" y={-3} style={{ fill: known ? 'var(--silv)' : 'var(--mo-2)', fontSize: 12 }}>{fmt(t.S(i, j), narrow ? 0 : 1)}</text><text className="binomial-v" textAnchor="middle" y={15} style={{ fill: known ? 'var(--yuebai-hi)' : 'var(--mo-2)', fontSize: narrow ? 15 : 18 }}>{known ? n0(v) : '？'}</text></>}
          </g> }))}
        <text className="binomial-key" x="10" y={H - 12}>{big ? '小字是股价，大字是期权价' : '点任意一个潭，看它的价钱'}</text>
      </svg>
    </Stage>
    <div className="binomial-acts">
      <Segmented<Mode> label="哪棵树" value={mode} onChange={m => { setMode(m); setN0(m === 'book' ? 2 : 3); setOpen(m === 'book' ? 1 : 0); setSel(m === 'book' ? [1, 1] : [0, 0]); setAuto(false) }} options={[{ id: 'book', text: '课文那棵树' }, { id: 'fine', text: '把一年切细' }]} />
      {mode === 'book' && <Segmented label="走几步" value={String(n)} onChange={v => setN(+v)} options={[1, 2, 3, 4].map(v => ({ id: String(v), text: `${v} 步` }))} />}
      <Button onClick={() => { if (open > 0) { setAuto(true) } else { setOpen(n); setSel([n, n]) } }}>{open > 0 ? '往回推到底' : '盖上重推'}</Button>
      <Button quiet disabled={open <= 0} onClick={() => { setOpen(open - 1); setSel([open - 1, Math.min(open - 1, sj)]) }}>只推一列</Button>
      <Segmented<Kind> label="期权种类" value={kind} onChange={setKind} options={[{ id: 'C', text: '看涨' }, { id: 'P', text: '看跌' }]} />
    </div>
    <Say>{say}</Say>
    <div className="binomial-rep">
      {h ? <table><caption>复制组合：{h.delta >= 0 ? '持有' : '卖空'} {fmt(Math.abs(h.delta), 3)} 股，{h.cash <= 0 ? '借入' : '存入'} {fmt(Math.abs(h.cash), 2)} 元</caption>
        <thead><tr><th></th><th>股票</th><th>{h.cash <= 0 ? '还债' : '取出存款'}</th><th>合计</th><th>期权</th></tr></thead>
        <tbody>{[['现在', t.S(si, sj), 1, t.V[si][sj]], ['涨了', h.su, t.g, h.vu], ['跌了', h.sd, t.g, h.vd]].map(([a, s, g, v]) => { const x = h.delta * (s as number), c = h.cash * (g as number); return <tr key={a as string}><th>{a}</th><td>{n0(x)}</td><td>{n0(c)}</td><td><b>{n0(x + c)}</b></td><td><b>{n0(v as number)}</b></td></tr> })}</tbody></table>
        : <p>{leaf ? '到期了，不用再复制。' : '还没推到这里。'}</p>}
      <dl><div><dt>源头价</dt><dd>{open <= 0 ? n0(t.V[0][0]) : '？'}</dd></div>{mode === 'fine' && <div><dt>BSM</dt><dd>{n0(exact)}</dd></div>}<div><dt>按你猜的概率算期望</dt><dd className="off">{n0(ev)}</dd></div></dl>
    </div>
    {mode === 'fine' && <Stage>
      <svg ref={svg2} viewBox={`0 0 ${W} 150`} className="binomial-conv" role="slider" tabIndex={0} aria-label="步数" aria-valuemin={1} aria-valuemax={MAXN} aria-valuenow={n} aria-valuetext={`${n} 步，价格 ${n0(t.V[0][0])}`}
        {...dragProps(svg2, p => { const v = Math.max(1, Math.min(MAXN, Math.round(ns.invert(p.x)))); if (v !== n) setN(v) })}
        onKeyDown={e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); setN(Math.max(1, Math.min(MAXN, n + d))) } }}>
        <line x1={ns(1)} x2={ns(MAXN)} y1={vy(exact)} y2={vy(exact)} stroke="var(--nijin)" strokeWidth="3" /><text x={ns(MAXN)} y={vy(exact) + 22} textAnchor="end">BSM {n0(exact)}</text>
        <path d={linePath(curve.map((v, i) => [ns(i + 1), vy(v)] as const))} fill="none" stroke="var(--shiqing)" strokeWidth="1.5" />
        {curve.map((v, i) => <circle key={i} cx={ns(i + 1)} cy={vy(v)} r={i + 1 === n ? 8 : 2.5} fill={i + 1 === n ? 'var(--nijin)' : 'var(--shiqing)'} stroke={i + 1 === n ? 'var(--zheshi)' : 'none'} />)}
        {[1, 10, 20, 30, 40].map(v => <text key={v} x={ns(v)} y="142" textAnchor="middle">{v}</text>)}<text x="6" y="142">步数</text>
        <text x={ns(n) + (n > 30 ? -12 : 12)} y={Math.max(24, vy(curve[n - 1]) - 12)} textAnchor={n > 30 ? 'end' : 'start'} style={{ fill: 'var(--mo)', fontWeight: 600 }}>{n} 步 {n0(curve[n - 1])}</text>
      </svg>
    </Stage>}
    <Controls>
      <Slider label="你猜上涨的概率" value={guess} min={.05} max={.95} step={.05} onChange={setGuess} show={v => pct(v, 0)} />
      {mode === 'fine' && <Slider label="年波动率" value={sig} min={.1} max={.6} step={.05} onChange={setSig} show={v => pct(v, 0)} />}
      <Slider label="行权价" value={k} min={80} max={120} step={5} onChange={setK} />
    </Controls>
    <small className="binomial-note">{mode === 'book' ? <>股价 100 元，每步一年，涨到 1.2 倍或跌到 0.9 倍，利率每年 5%，按年复利。</> : <>股价 100 元，一年到期，切成 {n} 步。这里换了一套写法：u = e^(σ√Δt) = {fmt(t.u, 4)}，d = 1/u = {fmt(t.d, 4)}，利率 5% 按连续复利。步数越多越接近布莱克–斯科尔斯。</>}风险中性概率 {pct(t.q, 1)}，由 u、d 和利率定出来，和你猜多少无关。</small>
  </Lab>
}

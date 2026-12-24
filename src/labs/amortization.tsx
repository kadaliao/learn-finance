import { useState } from 'react'
import { Lab, Stage, Controls, Readouts, Readout, Say, Slider, Segmented, Grip, Plot, useSmooth, clamp, scale, linePath } from './kit.tsx'
import { fmt } from '../lib/fmt.ts'
import './amortization.css'

const P = 1_000_000
type Mode = 'level' | 'linear'; type After = 'term' | 'pay'
const annuity = (b: number, i: number, n: number) => i === 0 ? b / n : b * i / (1 - (1 + i) ** -n)
/** 逐月推：第 m 个月还完月供后，再提前还 X 元 */
function run(mode: Mode, after: After, N: number, i: number, m = 0, X = 0) {
  const int: number[] = [], prin: number[] = []; let b = P, pay = annuity(P, i, N), piece = P / N, sum = 0
  for (let t = 1; t <= N && b > .005; t++) {
    const it = b * i; let p = mode === 'level' ? pay - it : piece; if (p > b || t === N) p = b
    int.push(it); prin.push(p); sum += it; b -= p
    if (t === m && X > 0) { b = Math.max(0, b - X); if (after === 'pay' && t < N) { pay = annuity(b, i, N - t); piece = b / (N - t) } }
  }
  return { int, prin, sum, n: int.length }
}
const months = (n: number) => n < 12 ? `${n} 个月` : n % 12 ? `${Math.floor(n / 12)} 年 ${n % 12} 个月` : `${n / 12} 年`
const wan = (x: number) => `${fmt(x / 1e4, 1).replace(/\.0$/, '')} 万`

export default function Amortization() {
  const [mode, setMode] = useState<Mode>('level'), [after, setAfter] = useState<After>('term')
  const [rp, setRp] = useState(3.6), [yrs, setYrs] = useState(30), [m0, setM] = useState(60), [X, setX] = useState(200_000)
  const N = yrs * 12, i = rp / 1200, m = clamp(m0, 1, N - 1)
  const base = run(mode, after, N, i), cut = run(mode, after, N, i, m, X)
  const sm = useSmooth(m, 18), sX = useSmooth(X, 14), si = useSmooth(i, 14)
  const vb = run(mode, after, N, si), vc = run(mode, after, N, si, Math.round(sm), sX)
  const saved = base.sum - cut.sum, less = N - cut.n, it = base.int[m - 1], pr = base.prin[m - 1]
  const flip = base.prin.findIndex((p, k) => p > base.int[k]) + 1
  const nextPay = m < cut.n ? cut.int[m] + cut.prin[m] : 0
  const first = `第 ${m} 个月交 ${fmt(it + pr, 0)} 元，利息占 ${fmt(it, 0)} 元，本金只还掉 ${fmt(pr, 0)} 元。`
  const say = X === 0 ? `${it > pr ? first : `第 ${m} 个月交 ${fmt(it + pr, 0)} 元，利息只剩 ${fmt(it, 0)} 元，其余都在还本金。`}${flip > 1 ? `要到第 ${flip} 个月，本金才开始比利息多。` : ''}利息按还欠着的本金算，欠得越少，上面那层越薄。把石头往上提，提前还一笔试试。`
    : cut.n === m ? `这一砸把剩下的本金全还清了，后面的地层整片消失，省下 ${wan(saved)}利息。`
    : after === 'term' ? `第 ${m} 个月多还 ${wan(X)}，从此这笔钱不再生利息。月供照旧，后面塌掉 ${months(less)}，少付 ${wan(saved)}利息。${m > N / 3 ? '把石头往左拖，看早几年砸下去能塌多少。' : '再往右拖，同一块石头，越晚越砸不动。'}`
    : `第 ${m} 个月多还 ${wan(X)}，年限不变，地面整体下沉：下个月月供降到 ${fmt(nextPay, 0)} 元，总共少付 ${wan(saved)}利息。换成「缩短年限」会省得更多，因为本金还得更快。`

  return <Lab>
    <div className="lab-row">
      <Segmented<Mode> label="还款方式" value={mode} onChange={setMode} options={[{ id: 'level', text: '等额本息' }, { id: 'linear', text: '等额本金' }]} />
      <Segmented<After> label="提前还款之后" value={after} onChange={setAfter} options={[{ id: 'term', text: '缩短年限' }, { id: 'pay', text: '减少月供' }]} />
    </div>
    <Stage><Plot height={w => w < 560 ? 390 : 420} label="月供的地层剖面，横向是月份，纵向是每月交的钱">{(w, h) => {
      const nar = w < 560, x = scale(.5, N + .5, nar ? 14 : 26, w - (nar ? 14 : 26)), bot = h - 38, top = 134
      const yMax = P / N + P * si, y = scale(0, yMax, bot, top), X1 = 500_000
      const area = (hi: number[], lo: number[]) => { const a: [number, number][] = [], b: [number, number][] = []; hi.forEach((v, k) => { a.push([x(k + .5), y(v)], [x(k + 1.5), y(v)]); b.push([x(k + .5), y(lo[k])], [x(k + 1.5), y(lo[k])]) }); return a.length ? linePath([...a, ...b.reverse()]) + 'Z' : '' }
      const seam = (s: typeof vc, f: number, inInt: boolean) => linePath(s.int.map((v, k) => { const a = inInt ? s.prin[k] : 0, t = inInt ? v : s.prin[k]; return [x(k + 1), y(a + t * clamp(f + Math.sin(k / N * 23 + f * 9) * .035, 0, 1))] as const }))
      const zero = vb.int.map(() => 0), all = vb.int.map((v, k) => v + vb.prin[k]), cAll = vc.int.map((v, k) => v + vc.prin[k])
      const xm = x(m), gnd = y(all[clamp(Math.round(sm), 1, N) - 1]), lift = scale(0, X1, 0, 88), sy = gnd - 14 - lift(sX), sr = 9 + 17 * Math.sqrt(sX / X1)
      const stone = `M${-sr},${sr * .35}L${-sr * .72},${-sr * .5}L${-sr * .1},${-sr}L${sr * .7},${-sr * .62}L${sr},${sr * .2}L${sr * .55},${sr * .9}L${-sr * .5},${sr * .95}Z`
      const right = xm < w / 2, tx = xm + (right ? 1 : -1) * (sr + 12)
      const endX = x(vc.n + .5), gone = N - vc.n
      return <>
        <defs><pattern id="amortization-gone" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" className="amortization-hatch" /></pattern></defs>
        <path d={`M0,${bot}V${gnd - 6}Q${w * .08},${gnd - 58} ${w * .17},${gnd - 24}T${w * .36},${gnd - 30}T${w * .56},${gnd - 20}T${w * .78},${gnd - 34}T${w},${gnd - 16}V${bot}Z`} className="amortization-hill" />
        <path d={area(all, zero)} className="amortization-paper" /><path d={area(all, zero)} fill="url(#amortization-gone)" className="amortization-ghost" />
        <path d={area(cAll, vc.prin)} className="amortization-int" /><path d={area(vc.prin, vc.prin.map(() => 0))} className="amortization-prin" />
        {[.3, .62].map(f => <path key={f} d={seam(vc, f, true)} className="amortization-seam" />)}{[.22, .46, .72].map(f => <path key={f} d={seam(vc, f, false)} className="amortization-seam lo" />)}
        <path d={area(cAll, cAll)} className="amortization-ground" />
        {(vb.int[0] / yMax) * (bot - top) > 40 && <text x={x(1) + 10} y={y(vb.prin[0] + vb.int[0] / 2) + 5} className="amortization-on">利息层</text>}
        {vb.prin[0] / yMax * (bot - top) > 26 && <text x={x(1) + 10} y={bot - 10} className="amortization-on">本金层</text>}
        {gone > N * .09 && <text x={(endX + x(N)) / 2} y={(bot + y(all[N - 1])) / 2 + 5} textAnchor="middle" className="hi halo">{nar ? '塌掉' : `塌掉 ${months(gone)}`}</text>}
        {gone > N * .09 && nar && <text x={(endX + x(N)) / 2} y={(bot + y(all[N - 1])) / 2 + 24} textAnchor="middle" className="hi halo">{gone} 个月</text>}
        <path d={`M${xm},${sy}V${bot}`} className="amortization-core" />
        <text x={tx} y={sy - 3} textAnchor={right ? 'start' : 'end'} className="hi halo">第 {m} 个月</text>
        <text x={tx} y={sy + 16} textAnchor={right ? 'start' : 'end'} className="hi halo">{X ? `提前还 ${wan(X)}` : '把石头往上提'}</text>
        <path d={`M${x(.5)},${bot}H${x(N + .5)}`} className="amortization-axis" />
        {[0, 1, 2, 3, 4, 5, 6].filter(k => k * 5 <= yrs).map(k => <text key={k} x={x(k * 60 + .5)} y={h - 13} textAnchor={k === 0 ? 'start' : k * 5 === yrs ? 'end' : 'middle'} className="num">{k ? `${k * 5} 年` : '放款'}</text>)}
        <Grip x={xm} y={sy} hit={Math.max(24, sr)} label="提前还款的石头：左右换月份，上下换金额" text={`第 ${m} 个月，提前还 ${wan(X)}`} value={m} min={1} max={N - 1}
          onDrag={p => { setM(clamp(Math.round(x.invert(p.x)), 1, N - 1)); setX(clamp(Math.round(lift.invert(gnd - 14 - p.y) / 1e4) * 1e4, 0, X1)) }}
          onNudge={(a, b) => { if (a) setM(clamp(m + a, 1, N - 1)); if (b) setX(v => clamp(v + b * 1e4, 0, X1)) }}><path d={stone} className="amortization-stone" /><path d={`M${-sr * .72},${-sr * .5}L${-sr * .05},${-sr * .1}L${sr * .7},${-sr * .62}M${-sr * .05},${-sr * .1}L${-sr * .5},${sr * .95}`} className="amortization-facet" /></Grip>
      </> }}</Plot></Stage>
    <Controls>
      <Slider label="年利率" value={rp} min={1} max={8} step={.1} onChange={setRp} show={v => `${v.toFixed(1)}%`} />
      <Slider label="贷 100 万，分多少年还" value={yrs} min={5} max={30} step={5} onChange={setYrs} show={v => `${v} 年`} />
    </Controls>
    <Readouts>
      <Readout label={`第 ${m} 个月的利息`} value={`${fmt(it, 0)} 元`} /><Readout label="同一个月还的本金" value={`${fmt(pr, 0)} 元`} />
      <Readout label="原本总共付的利息" value={wan(base.sum)} /><Readout label="提前还款省下的利息" value={wan(saved)} tone={saved > 0 ? 'good' : undefined} />
    </Readouts>
    <Say>{say}</Say>
  </Lab>
}

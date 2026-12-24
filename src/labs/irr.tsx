import { useId, useState } from 'react'
import { Lab, Stage, Readouts, Readout, Say, Segmented, Grip, Bead, Plot, useSmooth, clamp, scale, linePath } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './irr.css'

// 单位：万元。现金流发生在第 0、1、2、3 年末
type Id = 'plain' | 'two' | 'none' | 'loan' | 'pick'
const PRE: Record<Id, { text: string; cfs: number[][]; span: number; step: number; rmax: number; k: number }> = {
  plain: { text: '先付后收', cfs: [[-100, 40, 50, 40]], span: 260, step: 2, rmax: .4, k: .1 },
  two: { text: '两个 IRR', cfs: [[-100, 230, -132, 0]], span: 260, step: 2, rmax: .3, k: .15 },
  none: { text: '没有 IRR', cfs: [[-100, 150, -80, 0]], span: 260, step: 2, rmax: .4, k: .1 },
  loan: { text: '先收后付', cfs: [[100, -120, 0, 0]], span: 260, step: 2, rmax: .4, k: .1 },
  pick: { text: '两个选一个', cfs: [[-1000, 900, 300, 100], [-1000, 100, 300, 1100]], span: 1600, step: 20, rmax: .3, k: .05 },
}
const npv = (cf: number[], r: number) => cf.reduce((s, c, t) => s + c / (1 + r) ** t, 0)
/** −50% 到 500% 之间所有让净现值变号的折现率 */
function roots(cf: number[]): number[] {
  if (cf.every(c => c === 0)) return []
  const N = 3000, out: number[] = [], at = (i: number) => .5 * 12 ** (i / N) - 1
  let a = at(0), fa = npv(cf, a)
  for (let i = 1; i <= N; i++) { const b = at(i), fb = npv(cf, b)
    if (fb === 0) out.push(b)
    else if (fa * fb < 0) { let lo = a, hi = b, fl = fa; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2, fm = npv(cf, m); if (fl * fm <= 0) hi = m; else { lo = m; fl = fm } } out.push((lo + hi) / 2) }
    a = b; fa = fb }
  return out
}
const money = (x: number) => { const a = Math.abs(x), d = a < 10 ? 2 : a < 1000 ? 1 : 0, s = fmt(a, d); return `${x < 0 && +s.replace(/,/g, '') ? '−' : ''}${s}` }
const rate = (r: number) => `${r < 0 ? '−' : ''}${pct(Math.abs(r), 1)}`
const NAME = ['快项目', '慢项目']

export default function Irr() {
  const uid = useId().replace(/\W/g, ''), [id, setId] = useState<Id>('two'), [cfs, setCfs] = useState(PRE.two.cfs), [k, setK] = useState(PRE.two.k)
  const { span, step, rmax } = PRE[id], pick = cfs.length === 2
  const rs = cfs.map(roots), v = cfs.map(c => npv(c, k)), cross = pick ? roots(cfs[0].map((c, t) => cfs[1][t] - c)).filter(r => r >= 0) : []
  const grid = Array.from({ length: 121 }, (_, i) => i / 120 * rmax), all = cfs.flatMap(c => grid.map(r => npv(c, r)))
  let up = Math.max(0, ...all), lo = Math.max(0, -Math.min(...all)); if (up < 1e-9 && lo < 1e-9) up = lo = 1
  up = Math.max(up, lo * .16); lo = clamp(lo, up * .22, up * 5); if (Math.max(...all) <= 0) { lo = -Math.min(...all) * 1.3; up = lo * .35 }
  const su = useSmooth(up * 1.12, 8), sl = useSmooth(lo * 1.1, 8)
  const move = (p: number, t: number, x: number) => setCfs(cs => cs.map((c, i) => i === p ? c.map((y, j) => j === t ? clamp(Math.round(x / step) * step, -span, span) : y) : c))
  const nudgeK = (d: number) => setK(x => clamp(Math.round((x + d * .005) * 1000) / 1000, 0, rmax))
  const flips = cfs[0].filter(c => c).reduce((n, c, i, a) => n + (i && c * a[i - 1] < 0 ? 1 : 0), 0)

  const go = v[0] > 0 ? '净现值是正的，值得做' : '净现值是负的，别做', r0 = rs[0]
  let say: string
  if (pick) { const w = v[0] > v[1] ? 0 : 1, best = rs[0].length === 1 && rs[1].length === 1 ? (rs[0][0] > rs[1][0] ? 0 : 1) : -1
    say = Math.max(...v) <= 0 ? `资本成本 ${rate(k)} 时两座山都沉在水下，一个都别做。`
      : `资本成本 ${rate(k)}，${NAME[w]}的净现值高出 ${money(Math.abs(v[0] - v[1]))} 万，选${NAME[w]}。${best >= 0 ? best === w ? `这时 IRR 的排名碰巧也对。${cross.length ? `把珠子拖过 ${rate(cross[0])} 再看。` : ''}` : `可 IRR 排第一的是${NAME[best]}。${cross.length ? `两条山脊在 ${rate(cross[0])} 交叉，换个资本成本，答案就反过来，IRR 却从来不提这件事。` : ''}` : ''}`
  } else if (!r0.length) say = `曲线从头到尾没碰到水面，${v[0] < 0 ? '折现率取多少都是亏' : '折现率取多少都赚'}，IRR 这个数不存在。净现值照样算得出来：${money(v[0])} 万。${v[0] < 0 && flips > 1 ? '把第 1 年的柱子往上拉，让山顶冒出水面，会一下子冒出两个 IRR。' : ''}`
  else if (r0.length > 1) say = `水面和山坡碰了 ${r0.length} 次，${r0.map(rate).join('、')} 都是 IRR，问哪个是真的没有意义。看资本成本就行：${rate(k)} 时${go}。把第 2 年那根再往下拖，水会漫过山顶，两个 IRR 一起消失。`
  else if (npv(cfs[0], r0[0] + .01) > 0) say = `这是先拿钱、以后再还，IRR ${rate(r0[0])} 是你付出的利率，越低越好。资本成本 ${rate(k)}，${k < r0[0] ? '别处借钱更便宜' : '比从别处借钱便宜'}，${go}。山坡是往上走的，规则也跟着反过来。`
  else say = `岸线在 ${rate(r0[0])}，这就是 IRR。资本成本 ${rate(k)} ${k < r0[0] ? '在岸线左边，山还露在水面上' : '已经过了岸线，脚下是水'}：${go}。先付后收的单个项目，IRR 和净现值说的是同一件事。`

  return <Lab>
    <Segmented<Id> label="现金流的样子" value={id} onChange={x => { setId(x); setCfs(PRE[x].cfs); setK(PRE[x].k) }} options={(Object.keys(PRE) as Id[]).map(x => ({ id: x, text: PRE[x].text }))} />
    <Stage><Plot height={w => w < 620 ? 540 : 400} label="左边是现金流柱子，右边是净现值随折现率变化的地形">{(w, h) => {
      const nar = w < 620, bw = nar ? w : w * .36, bh = nar ? 216 : h, by = bh / 2 + 4, bs = scale(0, span, 0, bh / 2 - 38)
      const ax = nar ? 0 : bw, ay = nar ? bh : 0, aw = w - ax, ah = h - ay, x = scale(0, rmax, ax + 22, w - 26), floor = ay + ah - 32, y = scale(su, -sl, ay + 34, floor)
      const y0 = y(0), cw = (bw - 36) / 4, bx = (t: number, p: number) => 18 + cw * (t + .5) + (pick ? (p - .5) * (cw * .44) : 0), bWid = pick ? cw * .36 : cw * .46
      const land = (c: number[]) => linePath(Array.from({ length: 121 }, (_, i) => { const px = ax + aw * i / 120; return [px, y(npv(c, x.invert(px)))] as const }))
      const label = (px: number) => clamp(px, ax + 46, w - 46)
      const nl = pick && Math.abs(y(v[0]) - y(v[1])) < 20 ? (v[0] > v[1] ? [-10, 12] : [12, -10]) : [0, 0]
      return <>
        <defs><clipPath id={`irr-c${uid}`}><rect x={ax} y={ay} width={aw} height={floor - ay} /></clipPath>
          <linearGradient id={`irr-g${uid}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={ay} y2={floor}>{[[0, 'a'], [(y0 - ay) / (floor - ay), 'b'], [(y0 - ay) / (floor - ay), 'c'], [1, 'd']].map(([o, c], i) => <stop key={i} offset={clamp(+o, 0, 1)} className={`irr-stop-${c}`} />)}</linearGradient></defs>
        <g clipPath={`url(#irr-c${uid})`}>
          <rect x={ax} y={y0} width={aw} height={Math.max(0, floor - y0)} className="irr-sea" />
          {pick ? cfs.map((c, i) => <path key={i} d={`${land(c)}L${w},${floor + 9999}L${ax},${floor + 9999}Z`} className={`irr-ridge irr-ridge${i}`} />)
            : <><path d={`${land(cfs[0])}L${w},${floor + 9999}L${ax},${floor + 9999}Z`} fill={`url(#irr-g${uid})`} /><path d={land(cfs[0])} className="irr-line" /></>}
          {pick && <rect x={ax} y={y0} width={aw} height={Math.max(0, floor - y0)} className="irr-sea over" />}
          {pick && cfs.map((c, i) => <path key={i} d={land(c)} className={`irr-line irr-line${i}`} />)}
        </g>
        <path d={`M${ax},${y0}H${w}`} className="irr-level" /><text x={ax + 8} y={y0 + 17} className="irr-wet">净现值 0</text>
        {Array.from({ length: Math.round(rmax * 10) + 1 }, (_, i) => i / 10).map(r => <text key={r} x={x(r)} y={h - 11} textAnchor="middle" className="num">{pct(r, 0)}</text>)}
        <text x={x(.05)} y={h - 11} textAnchor="middle">折现率</text>
        {cross.filter(r => r <= rmax).map(r => <g key={r}><path d={`M${x(r)},${y(npv(cfs[0], r))}V${floor}`} className="irr-cross" /><circle cx={x(r)} cy={y(npv(cfs[0], r))} r="5" className="irr-crossdot" /><text x={label(x(r))} y={floor - 10} textAnchor="middle" className="irr-wet">{rate(r)} 交叉</text></g>)}
        {rs.map((l, p) => l.filter(r => r >= 0 && r <= rmax).map((r, i) => <g key={`${p}${i}`}><path d={`M${x(r)},${y0}v-26`} className="irr-pole" /><path d={`M${x(r)},${y0 - 26}l14,5l-14,5z`} className="irr-flag" /><text x={label(x(r) + (l.length > 1 ? (i ? 12 : -12) : 0))} y={y0 - 33 - (pick && p === 0 ? 16 : 0)} textAnchor="middle" className="hi halo num">{pick ? NAME[p][0] : 'IRR'} {rate(r)}</text></g>))}
        <path d={`M${x(k)},${ay + 18}V${floor}`} className="irr-k" /><text x={label(x(k))} y={ay + 15} textAnchor="middle" className="hi halo num">资本成本 {rate(k)}</text>
        {v.map((val, p) => { const cy = clamp(y(val), ay + 34, floor - 6), right = x(k) < ax + aw * .62; return <text key={p} x={x(k) + (right ? 16 : -16)} y={cy + (pick ? 5 : val < 0 ? 22 : 24) + nl[p]} textAnchor={right ? 'start' : 'end'} className="hi halo num">{pick ? NAME[p][0] + ' ' : '净现值 '}{money(val)}</text> })}
        <Grip x={x(k)} y={clamp(y(Math.max(...v)), ay + 34, floor - 6)} axis="x" label="资本成本" text={`${rate(k)}，净现值 ${v.map(money).join('、')} 万`} value={k * 100} min={0} max={rmax * 100} onDrag={p => setK(clamp(Math.round(x.invert(p.x) * 1000) / 1000, 0, rmax))} onNudge={(a, b) => nudgeK(a + b)}><Bead r={11} /></Grip>
        <rect x={0} y={0} width={bw} height={bh} className="irr-panel" /><path d={`M14,${by}H${bw - 14}`} className="irr-base" />
        {cfs.map((c, p) => c.map((cv, t) => { const cx = bx(t, p), hh = bs(cv), pos = cv >= 0, o = pick ? cfs[1 - p][t] : NaN, eq = o === cv, near = pick && p === 1 && !eq && o * cv > 0 && Math.abs(bs(o) - hh) < 14
          return <g key={`${p}${t}`}><rect x={cx - bWid / 2} y={pos ? by - hh : by} width={bWid} height={Math.abs(hh)} className={`irr-bar ${pos ? 'in' : 'out'} p${pick ? p : ''}`} />
            {!(eq && p) && <text x={eq ? 18 + cw * (t + .5) : cx} y={by - hh + (pos ? -14 - (near ? 14 : 0) : 25 + (near ? 14 : 0))} textAnchor="middle" className="hi halo num" style={pick ? { fontSize: nar ? 11 : 12 } : undefined}>{cv < 0 ? '−' : ''}{Math.abs(cv)}</text>}
            <Grip x={cx} y={by - hh} hit={pick ? 18 : 22} axis="y" label={`${pick ? NAME[p] : ''}第 ${t} 年现金流`} text={`${cv} 万元`} value={cv} min={-span} max={span} onDrag={q => move(p, t, bs.invert(by - q.y))} onNudge={(a, b) => move(p, t, cv + (a + b) * step)}><rect x={-bWid / 2 - 2} y={-4} width={bWid + 4} height={8} className="irr-cap" /></Grip></g> }))}
        {[0, 1, 2, 3].map(t => <text key={t} x={18 + cw * (t + .5)} y={cfs.every(c => c[t] >= 0) ? by + 17 : by - 7} textAnchor="middle" className="halo">{t ? `${t} 年` : '今天'}</text>)}
        <text x={12} y={20}>{pick ? '现金流，拖柱子改（万元）' : '拖柱子改现金流（万元）'}</text>
      </> }}</Plot></Stage>
    <Readouts>{cfs.map((_, p) => <Readout key={p} label={`${pick ? NAME[p] : ''}净现值，按 ${rate(k)} 折`} value={`${money(v[p])} 万`} tone={v[p] > 0 && (!pick || v[p] === Math.max(...v)) ? 'good' : v[p] < 0 ? 'bad' : undefined} />)}
      {rs.map((l, p) => <Readout key={`r${p}`} label={`${pick ? NAME[p] + ' ' : ''}IRR${l.length > 1 ? `，有 ${l.length} 个` : ''}`} value={l.length ? l.map(rate).join(' / ') : '不存在'} tone={l.length === 1 ? undefined : 'bad'} />)}</Readouts>
    <Say>{say}</Say>
  </Lab>
}

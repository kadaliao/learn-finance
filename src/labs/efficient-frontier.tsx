import { useMemo, useState } from 'react'
import { rng } from '../lib/rng.ts'
import { pct } from '../lib/fmt.ts'
import { Button, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Segmented, Slider, Stage, clamp, ink, linePath, scale, useSmooth } from './kit.tsx'
import './efficient-frontier.css'

/* 只做多。最多四种资产，十五种「持有哪几样」逐一解 KKT 方程，取可行解里方差最小的，得到的是精确前沿 */
const NAMES = ['债券', '房产基金', '股票', '小盘股'], HUES = ['--shiqing', '--shilv', '--nijin', '--zheshi'], HEAD = [[.06, .04], [.12, .06], [.2, .1], [.27, .12]]
const RHO_MIN: Record<number, number> = { 2: -1, 3: -.48, 4: -.32 }, SMAX = .34, MMAX = .15
type Pt = { s: number; m: number; w: number[] }
function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i
    if (Math.abs(M[p][c]) < 1e-11) return null; [M[c], M[p]] = [M[p], M[c]]
    for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j] } }
  return M.map((r, i) => r[n] / r[i])
}
export function market(stones: number[][], rho: number) {
  const n = stones.length, mu = stones.map(s => s[1]), C = stones.map((a, i) => stones.map((b, j) => (i === j ? 1 : rho) * a[0] * b[0]))
  const point = (w: number[]): Pt => ({ w, m: w.reduce((a, v, i) => a + v * mu[i], 0), s: Math.sqrt(Math.max(0, w.reduce((a, v, i) => a + v * w.reduce((q, u, j) => q + u * C[i][j], 0), 0))) })
  const subsets = Array.from({ length: 2 ** n - 1 }, (_, k) => mu.map((_, i) => i).filter(i => (k + 1) >> i & 1))
  const spread = (S: number[], x: number[]) => { const w = new Array(n).fill(0); S.forEach((i, k) => w[i] = Math.max(0, x[k])); const t = w.reduce((a, b) => a + b, 0); return w.map(v => v / t) as number[] }
  /** 给定目标收益（或不限）时方差最小的组合 */
  const minVar = (target?: number): Pt | null => { let best: Pt | null = null
    for (const S of subsets) { const k = S.length, cons = target === undefined ? [S.map(() => 1)] : [S.map(() => 1), S.map(i => mu[i])]
      let x: number[] | null
      if (k === 1) { if (target !== undefined && Math.abs(mu[S[0]] - target) > 1e-9) continue; x = [1] }
      else { const A = [...S.map((i, a) => [...S.map(j => C[i][j]), ...cons.map(c => c[a])]), ...cons.map(c => [...c, ...cons.map(() => 0)])]; x = solve(A, [...S.map(() => 0), 1, ...(target === undefined ? [] : [target])]) }
      if (!x || x.slice(0, k).some(v => v < -1e-9 || !Number.isFinite(v))) continue
      const p = point(spread(S, x)); if (!best || p.s < best.s) best = p }
    return best }
  const gmv = minVar()!, hi = Math.max(...mu), lo = Math.min(...mu)
  /* 收益相近的两块石子之间，前沿几乎是竖着走的，所以在每块石子的收益附近多取几个点 */
  const line = (a: number, b: number) => { const ts = Array.from({ length: 61 }, (_, i) => a + (b - a) * i / 60)
    for (const m of mu) for (const e of [0, .0004, .0015, .004, .009]) for (const v of [m - e * (hi - lo), m + e * (hi - lo)]) if (v > a && v < b) ts.push(v)
    return ts.sort((p, q) => p - q).flatMap(t => minVar(t) ?? []) }
  /** 夏普比率最大的组合 */
  const tangent = (rf: number): Pt | null => { let best: Pt | null = null, q = 0
    for (const S of subsets) { const z = S.length === 1 ? [1] : solve(S.map(i => S.map(j => C[i][j])), S.map(i => mu[i] - rf)); if (!z || z.some(v => v < 0 || !Number.isFinite(v)) || z.every(v => v === 0)) continue
      const p = point(spread(S, z)), k = p.s > 1e-6 ? (p.m - rf) / p.s : 0; if (k > q + 1e-12) { q = k; best = p } }
    return best }
  return { point, gmv, upper: line(gmv.m, hi), lower: line(lo, gmv.m), tangent }
}
const CLOUD = 5000
const weights = (n: number) => { const r = rng(5 + n); return Array.from({ length: CLOUD }, () => { const a = 1 + 2.2 * r.next(), e = Array.from({ length: n }, () => (-Math.log(1 - r.next())) ** a), t = e.reduce((x, y) => x + y, 0); return e.map(v => v / t) }) }
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))

export default function EfficientFrontier() {
  const [n, setN] = useState<'2' | '3' | '4'>('4'), k = +n, [all, setAll] = useState(HEAD), [rho, setRho] = useState(.1)
  const [rfOn, setRfOn] = useState(false), [rf, setRf] = useState(.02), [probe, setProbe] = useState<Pt | null>(null)
  const pull = useSmooth(rfOn ? 1 : 0, 5)
  /* 两块就是课文里的债券和股票 */
  const idx = k === 2 ? [0, 2] : k === 3 ? [0, 2, 3] : [0, 1, 2, 3], stones = idx.map(i => all[i])
  const r = Math.max(rho, RHO_MIN[k])
  const mk = useMemo(() => market(stones, r), [all, n, r])
  const W = useMemo(() => weights(k), [k])
  const cloud = useMemo(() => W.map(mk.point), [W, mk])
  const tints = useMemo(() => { const c = idx.map(i => rgb(ink(HUES[i]))); return W.map(w => `rgb(${[0, 1, 2].map(ch => Math.round(w.reduce((a, v, i) => a + v * c[i][ch], 0))).join()})`) }, [W])
  const tan = rfOn ? mk.tangent(rf) : null, free = mk.gmv.s < 1e-4
  const sharpe = tan && !(free && mk.gmv.m > rf) ? (tan.m - rf) / tan.s : null
  const move = (i: number, s: number, m: number) => { setProbe(null); setAll(a => a.map((v, j) => j === i ? [clamp(Math.round(s * 1000) / 1000, .02, .32), clamp(Math.round(m * 1000) / 1000, 0, .14)] : v)) }
  const shown = probe ?? (sharpe !== null ? tan! : mk.gmv), shownName = probe ? '你点中的组合' : sharpe !== null ? '切点组合' : '最小方差组合'

  const calm = stones.reduce((a, b, i) => b[0] < stones[a][0] ? i : a, 0), gain = stones[calm][0] - mk.gmv.s
  const outcast = stones.findIndex((a, i) => stones.some((b, j) => j !== i && b[0] < a[0] && b[1] > a[1]) && shown.w[i] > .04)
  const say = probe ? `这一点收益 ${pct(probe.m, 1)}、波动 ${pct(probe.s, 1)}。同样的波动，金线上能拿到 ${pct(best(mk.upper, probe.s), 1)}。落在云肚子里的组合，都是多担了没人付钱的风险。`
    : free ? `两块石子各自都在颠，合起来却碰到了左边那根竖轴：波动是零。相关性 −1 时，一个涨多少另一个就按比例跌多少。${rfOn ? '这时它比无风险利率还高，等于白捡钱，资本市场线画不出来。真市场里见不到。' : '真市场里找不到这样一对。'}`
    : rfOn && sharpe === null ? '没有一种搭配的收益高过无风险利率，这时最好的办法是全放国库，线拉不出来。把左边的金珠往下拖。'
    : outcast >= 0 ? `${NAMES[idx[outcast]]}单看是块废石：有别的资产比它稳，收益还更高。可${shownName}里仍然给它留了 ${pct(shown.w[outcast], 0)}，因为它跟别人不同步，能替整体压住颠簸。`
    : sharpe !== null ? `从无风险利率 ${pct(rf, 1)} 拉一根绳，绕上去刚好贴住金线，贴住的地方就是切点。每多担 1 个百分点波动，多拿 ${sharpe.toFixed(2)} 个百分点收益，云里谁也比不过这根绳。`
    : r > .85 ? `相关性 ${r.toFixed(2)}，几块石子几乎同步，混在一起也抵不掉什么，云被压成了一条带子。`
    : gain > .0002 ? `最左边的白珠波动是 ${pct(mk.gmv.s, gain < .001 ? 2 : 1)}，比最稳的${NAMES[idx[calm]]}还低 ${(gain * 100).toFixed(gain < .001 ? 2 : 1)} 个百分点。往稳的里面掺一点颠的，反而更稳。拖一块石子到云的肚子里，看它还有没有用。`
    : `现在最稳的办法就是全拿${NAMES[idx[calm]]}，掺别的只会更颠。把相关性调低，看云的左边鼓出来。`

  return <Lab>
    <div className="lab-row"><Segmented label="几块石子" value={n} options={[{ id: '2', text: '两块' }, { id: '3', text: '三块' }, { id: '4', text: '四块' }]} onChange={v => { setN(v); setProbe(null) }} />
      <Button quiet={rfOn} onClick={() => { setRfOn(v => !v); setProbe(null) }}>{rfOn ? '收起无风险利率' : '加入无风险利率'}</Button>
      <Button quiet onClick={() => { setAll(HEAD); setRho(.1); setRf(.02); setProbe(null) }}>石子归位</Button></div>
    <Stage>
      <Plot height={w => w < 520 ? 380 : 470} label="资产、组合与有效前沿"
        onClick={e => { const el = e.target as Element; if (el.closest('.lab-grip')) return; const b = e.currentTarget.getBoundingClientRect(), { x, y } = geo(b.width, b.height), px = e.clientX - b.left, py = e.clientY - b.top
          let hit: Pt | null = null, d = 18 ** 2; for (const p of cloud) { const q = (x(p.s) - px) ** 2 + (y(p.m) - py) ** 2; if (q < d) { d = q; hit = p } } setProbe(hit) }}
        draw={(g, w, h) => { const { x, y } = geo(w, h), z = w < 520 ? 2 : 2.6; g.globalAlpha = .7; cloud.forEach((p, i) => { g.fillStyle = tints[i]; g.fillRect(x(p.s) - z / 2, y(p.m) - z / 2, z, z) }); g.globalAlpha = 1 }}>
        {(w, h) => { const { x, y } = geo(w, h), P = (p: Pt) => [x(p.s), y(p.m)] as const, narrow = w < 520
          const end = tan && sharpe !== null ? Math.min(SMAX, (MMAX - rf) / Math.max(sharpe, 1e-6)) * pull : 0
          return <>
            {[0, .05, .1, .15].map(v => <g key={v}><line x1={x(0)} x2={w - 10} y1={y(v)} y2={y(v)} className="efficient-frontier-grid" /><text x={x(0) - 9} y={y(v) + 4} textAnchor="end">{pct(v, 0)}</text></g>)}
            {[.1, .2, .3].map(v => <text key={v} x={x(v)} y={h - 9} textAnchor="middle">{pct(v, 0)}</text>)}
            <line x1={x(0)} x2={x(0)} y1={8} y2={h - 28} className="efficient-frontier-axis" /><text x={x(0) + 6} y={18}>年化收益</text><text x={w - 10} y={h - 34} textAnchor="end">波动率</text>
            <path d={linePath(mk.lower.map(P))} className="efficient-frontier-low" /><path d={linePath(mk.upper.map(P))} className="efficient-frontier-under" /><path d={linePath(mk.upper.map(P))} className="efficient-frontier-gold" />
            {end > 0 && <line x1={x(0)} y1={y(rf)} x2={x(end)} y2={y(rf + sharpe! * end)} className="efficient-frontier-cml" />}
            <circle cx={x(mk.gmv.s)} cy={y(mk.gmv.m)} r={7} className="efficient-frontier-gmv" />
            {!narrow && <text x={x(mk.gmv.s) - 12} y={y(mk.gmv.m) + 5} textAnchor="end" className="halo" opacity={x(mk.gmv.s) > x(0) + 105 ? 1 : 0}>最小方差</text>}
            {sharpe !== null && pull > .6 && <g transform={`translate(${P(tan!).join()})`}><rect x={-7} y={-7} width={14} height={14} transform="rotate(45)" className="efficient-frontier-tan" /><text x={-14} y={-12} textAnchor="end" className="hi halo">切点</text></g>}
            {probe && <circle cx={x(probe.s)} cy={y(probe.m)} r={9} className="efficient-frontier-probe" />}
            {rfOn && <Grip x={x(0)} y={y(rf)} axis="y" label="无风险利率" text={pct(rf, 1)} value={rf} min={0} max={.08} onDrag={p => setRf(clamp(Math.round(y.invert(p.y) * 1000) / 1000, 0, .08))} onNudge={(dx, dy) => setRf(v => clamp(+(v + .001 * (dx + dy)).toFixed(3), 0, .08))} />}
            {stones.map((s, i) => <Grip key={idx[i]} x={x(s[0])} y={y(s[1])} label={`${NAMES[idx[i]]}，方向键左右改波动，上下改收益`} text={`波动 ${pct(s[0], 1)}，收益 ${pct(s[1], 1)}`} value={s[1]} min={0} max={.14} onDrag={p => move(idx[i], x.invert(p.x), y.invert(p.y))} onNudge={(dx, dy) => move(idx[i], s[0] + dx * .005, s[1] + dy * .0025)}>
              <path d="M-15,5 C-17,-6 -7,-13 3,-12 C13,-11 17,-2 14,6 C11,12 -11,13 -15,5Z" fill={`var(${HUES[idx[i]]})`} className="efficient-frontier-stone" /><path d="M-9,-1 C-6,-7 0,-8 6,-7" className="efficient-frontier-shine" />
              <text y={31} textAnchor="middle" className="hi halo">{NAMES[idx[i]]}</text></Grip>)}
          </> }}
      </Plot>
    </Stage>
    <div className="efficient-frontier-mix">
      <div>{shownName}：收益 {pct(shown.m, 1)}，波动 {pct(shown.s, 1)}</div>
      <div className="efficient-frontier-bar" role="img" aria-label={shown.w.map((v, i) => `${NAMES[idx[i]]} ${pct(v, 0)}`).join('，')}>{shown.w.map((v, i) => v > .004 && <span key={i} style={{ width: `${v * 100}%`, background: `var(${HUES[idx[i]]})` }} />)}</div>
      <div className="efficient-frontier-legend">{shown.w.map((v, i) => <span key={i}><i style={{ background: `var(${HUES[idx[i]]})` }} />{NAMES[idx[i]]} {pct(v, 0)}</span>)}</div>
    </div>
    <Controls><Slider label="两两相关系数" value={r} min={RHO_MIN[k]} max={.95} step={.01} onChange={v => { setRho(v); setProbe(null) }} show={v => v.toFixed(2)} />
      {rfOn && <Slider label="无风险利率" value={rf} min={0} max={.08} step={.001} onChange={setRf} show={v => pct(v, 1)} />}</Controls>
    <Readouts><Readout label="能做到的最低波动" value={pct(mk.gmv.s, 1)} />{rfOn && <Readout label="切点的夏普比率" value={sharpe === null ? '没有' : sharpe.toFixed(2)} />}</Readouts>
    <Say>{say}</Say>
    <p className="lab-note">云里每一粒是一种搭配，颜色由各块石子的分量调出来，点一粒可以看配方。只许买入，不许卖空。收益和波动都是编的数。</p>
  </Lab>
}
const geo = (w: number, h: number) => ({ x: scale(0, SMAX, 46, w - 14), y: scale(-.012, MMAX, h - 28, 10) })
/** 金线在给定波动下的最高收益 */
function best(up: Pt[], s: number) { let i = up.findIndex(p => p.s >= s); if (i < 0) return up.at(-1)!.m; if (!i) return up[0].m; const a = up[i - 1], b = up[i]; return a.m + (b.m - a.m) * (s - a.s) / Math.max(1e-9, b.s - a.s) }

import { useMemo, useState } from 'react'
import { rng } from '../lib/rng.ts'
import { normCdf, pct } from '../lib/fmt.ts'
import { Button, Controls, Lab, Plot, Readout, Readouts, Say, Slider, Stage, clamp, reducedMotion, scale, useFrame } from './kit.tsx'
import './securitization.css'

/* 200 笔等额贷款，违约就亏掉 60%。单因子高斯模型：每笔的运气 = √ρ·大环境 + √(1−ρ)·自己的运气，低于门槛就违约。
   随机数只抽一次，拖滑块时比较的是同一批「可能的年份」；大环境用分位数铺匀，平均违约率不会因为抽样而漂 */
const LOANS = 200, RUNS = 4000, LGD = .6, LAYERS = [{ id: 'senior', name: '优先层', a: .15, d: 1 }, { id: 'mezz', name: '夹层', a: .05, d: .15 }, { id: 'equity', name: '权益层', a: 0, d: .05 }]
export function invNorm(p: number) { if (p <= 0) return -9; if (p >= 1) return 9; let a = -9, b = 9; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m } return (a + b) / 2 }
let cache: { z: Float32Array; e: Float32Array } | undefined
const draws = () => cache ??= (() => { const r = rng(2006), z = Float32Array.from(r.shuffle(Array.from({ length: RUNS }, (_, i) => invNorm((i + .5) / RUNS)))), e = new Float32Array(RUNS * LOANS); for (let i = 0; i < e.length; i++) e[i] = r.normal(); return { z, e } })()
export const trancheLoss = (L: number, a: number, d: number) => clamp((L - a) / (d - a), 0, 1)
export function simulate(p: number, rho: number) {
  const { z, e } = draws(), c = invNorm(p), s = Math.sqrt(1 - rho), loss = new Float32Array(RUNS)
  for (let i = 0; i < RUNS; i++) { const t = (c - Math.sqrt(rho) * z[i]) / s; let n = 0; for (let j = i * LOANS, k = j + LOANS; j < k; j++) if (e[j] < t) n++; loss[i] = n / LOANS * LGD }
  const mean = (f: (L: number) => number) => { let t = 0; for (const L of loss) t += f(L); return t / RUNS }
  return { loss, pool: mean(L => L), layers: LAYERS.map(l => ({ hit: mean(L => +(L > l.a + 1e-6)), el: mean(L => trancheLoss(L, l.a, l.d)) })) }
}
const badLoans = (i: number, p: number, rho: number) => { const { z, e } = draws(), t = (invNorm(p) - Math.sqrt(rho) * z[i]) / Math.sqrt(1 - rho); return Array.from({ length: LOANS }, (_, j) => e[i * LOANS + j] < t) }

export default function Securitization() {
  const [p, setP] = useState(.05), [rho, setRho] = useState(.05), [run, setRun] = useState<number | null>(null), [t, setT] = useState(reducedMotion() ? 1 : 0), [seen, setSeen] = useState(false)
  const sim = useMemo(() => simulate(p, rho), [p, rho]), base = useMemo(() => simulate(p, 0), [p])
  const rank = useMemo(() => Array.from(sim.loss.keys()).sort((a, b) => sim.loss[a] - sim.loss[b]), [sim])
  const [first] = useState(() => rank[Math.floor(RUNS * .9)]), cur = run ?? first, L = sim.loss[cur], bad = useMemo(() => badLoans(cur, p, rho), [cur, p, rho])
  useFrame(dt => setT(v => Math.min(1, v + dt / 2.6)), seen && t < 1)
  const year = (i: number) => { setRun(i); setT(reducedMotion() ? 1 : 0) }
  const draw = () => year(Math.floor(Math.random() * RUNS)), worst = () => year(rank[Math.floor(RUNS * (.99 + .01 * Math.random()))])
  const [S, M, Eq] = sim.layers, moved = Math.abs(Eq.el - base.layers[2].el)

  const count = bad.filter(Boolean).length, lost = LAYERS.map(l => trancheLoss(L, l.a, l.d))
  const story = L > .15 ? `这一年坏了 ${count} 笔，池子亏 ${pct(L, 1)}。下面两层都被冲干，优先层的水也没灌满，亏掉本层的 ${pct(lost[0], 1)}。` : L > .05 ? `这一年坏了 ${count} 笔，池子亏 ${pct(L, 1)}。权益层一滴没分到，夹层少了 ${pct(lost[1], 0)}，优先层满满的。` : L > 0 ? `这一年坏了 ${count} 笔，池子亏 ${pct(L, 1)}，全由最下面的权益层吞下，它少了 ${pct(lost[2], 0)}。` : '这一年一笔没坏，三个潭全灌满。'
  const say = t < 1 && seen ? '水先灌优先层，灌满了才漫到夹层，最后剩下的归权益层。'
    : S.hit > .01 && moved > .02 ? `每笔贷款还是 ${pct(p, 1)} 的违约率，池子平均亏损也还是 ${pct(sim.pool, 1)}。只因为它们更爱一起坏，优先层受伤的年份从 ${pct(base.layers[0].hit, 1)} 变成 ${pct(S.hit, 1)}；权益层的平均亏损反倒从 ${pct(base.layers[2].el, 0)} 降到 ${pct(Eq.el, 0)}。风险没多没少，换了人扛。`
    : rho < .02 ? `贷款各坏各的，两百笔一平均，年年都差不多亏 ${pct(sim.pool, 1)}，优先层${S.hit < .0005 ? '四千年里一次都没碰着' : `也有 ${pct(S.hit, 1)} 的年份受伤`}。违约率别动，只推相关性，看下面那堆年份怎么拖出一条长尾巴。`
    : `${story}四千个可能的年份里，优先层${S.hit ? `受伤的占 ${pct(S.hit, S.hit < .01 ? 2 : 1)}` : '一次都没受伤'}。违约率不动，只把相关性往右推，看它几时超过 1%。`

  return <Lab>
    <Stage>
      <Plot height={w => w < 520 ? 412 : 420} label="还款瀑布" onView={v => v && setSeen(true)}>
        {(w, h) => { const narrow = w < 520, cols = narrow ? 25 : 50, rows = LOANS / cols, gx = 16, cell = Math.max(3, Math.min((w - 32) / cols, 17)), gy = 34, gridB = gy + rows * cell
          // 三个阶段依次灌满：先优先，再夹层，再权益
          const paid = 1 - L, q = t < .5 ? t / .5 * .85 : t < .75 ? .85 + (t - .5) / .25 * .1 : .95 + (t - .75) / .25 * .05, got = Math.min(q, paid)
          const fill = [clamp(got / .85, 0, 1), clamp((got - .85) / .1, 0, 1), clamp((got - .95) / .05, 0, 1)], flowing = t < 1 && q < paid && seen
          const X = [12, w * .5, w * .77], W = [w * .46, w * .245, w * .23 - 12], ph = narrow ? 62 : 72, Y = [gridB + 38, gridB + 98, gridB + 158], surf = (i: number) => Y[i] + 6 + (ph - 6) * (1 - fill[i])
          const stage = got < .85 ? 0 : got < .95 ? 1 : 2
          const fall = (x1: number, y1: number, x2: number, y2: number, k: string) => { const d = `M${x1},${y1} C${x2},${y1} ${x2},${y1 + 6} ${x2},${y2}`; return <g key={k}><path d={d} className="securitization-fall" /><path d={d} className="securitization-foam" style={{ strokeDashoffset: -t * 900 }} /></g> }
          return <>
            <defs><linearGradient id="securitization-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--shilv)" /><stop offset="1" stopColor="var(--touqing)" /></linearGradient></defs>
            <text x={gx} y={22} className="hi">两百笔贷款，坏了 {count} 笔</text>
            {bad.map((b, i) => <rect key={i} x={gx + i % cols * cell + 1} y={gy + Math.floor(i / cols) * cell + 1} width={cell - 2} height={cell - 2} className={b ? 'securitization-loan bad' : 'securitization-loan'} />)}
            {LAYERS.map((l, i) => { const x = X[i], y = Y[i], wd = W[i], done = t >= 1
              return <g key={l.id}><path d={`M${x - 7},${y - 3} h7 V${y + ph} h${wd} V${y + 3} h${i < 2 ? 8 : 5} V${h - 12} H${x - 7}Z`} className="securitization-rock" /><rect x={x} y={y} width={wd} height={ph} className="securitization-basin" />
                <rect x={x} y={surf(i)} width={wd} height={y + ph - surf(i)} className={`securitization-water ${l.id}`} />{fill[i] > .02 && <line x1={x} x2={x + wd} y1={surf(i)} y2={surf(i)} className="securitization-shine" />}
                {done && lost[i] > .001 && <text x={x + wd / 2} y={surf(i) - y > 30 ? y + (surf(i) - y) / 2 + 5 : surf(i) + 19} textAnchor="middle" className={surf(i) - y > 30 ? 'securitization-lost' : 'securitization-lost wet'}>{lost[i] >= .999 ? '亏光' : `亏 ${pct(lost[i], i ? 0 : 1)}`}</text>}
                <text x={x + wd / 2} y={y + ph + 20} textAnchor="middle" className="securitization-name">{l.name}</text><text x={x + wd / 2} y={y + ph + 37} textAnchor="middle" className="securitization-sub">占 {pct(l.d - l.a, 0)}</text></g> })}
            {flowing && fall(X[0] + 14, gridB + 6, X[0] + 34, surf(0), 'a')}
            {flowing && stage >= 1 && fall(X[0] + W[0] - 4, Y[0] + 7, X[1] + 16, surf(1), 'b')}
            {flowing && stage >= 2 && fall(X[1] + W[1] - 4, Y[1] + 7, X[2] + 14, surf(2), 'c')}
          </> }}
      </Plot>
    </Stage>
    <div className="lab-row"><Button onClick={draw} disabled={t < 1 && seen}>抽一年</Button><Button quiet onClick={worst} disabled={t < 1 && seen}>抽最坏的百分之一</Button></div>
    <Stage>
      <Plot height={w => w < 520 ? 230 : 240} label="四千个可能年份的池子亏损分布，可左右拖动选一年" onPointerDown={e => pick(e, rank, sim.loss, year)} style={{ cursor: 'pointer' }}>
        {(w, h) => { const x = scale(0, .6, 14, w - 14), bot = h - 32, bins = new Array(60).fill(0); for (const v of sim.loss) bins[Math.min(59, Math.floor(v * 100 + 1e-4))]++
          const y = scale(0, Math.sqrt(Math.max(1500, ...bins)), bot, 50), lx = x(Math.min(L, .6))
          return <>
            {LAYERS.map(l => <g key={l.id}><rect x={x(l.a)} width={x(Math.min(.6, l.d)) - x(l.a)} y={24} height={bot - 24} className={`securitization-zone ${l.id}`} /></g>)}
            <text x={x(.025)} y={17} textAnchor="middle">{w < 520 ? '权' : '权益层'}</text><text x={x(.1)} y={17} textAnchor="middle">夹层</text><text x={x(.16)} y={17}>亏到这里，优先层开始受伤</text>
            {bins.map((n, i) => n > 0 && <rect key={i} x={x(i / 100) + .5} width={Math.max(1, x(.01) - x(0) - 1)} y={Math.min(bot - 2, y(Math.sqrt(n)))} height={Math.max(2, bot - y(Math.sqrt(n)))} className={`securitization-bin ${i < 5 ? 'equity' : i < 15 ? 'mezz' : 'senior'}`} />)}
            <line x1={x(0)} x2={x(.6)} y1={bot} y2={bot} className="securitization-axis" />
            {[0, .15, .3, .45, .6].map(v => <text key={v} x={x(v)} y={h - 11} textAnchor={v === 0 ? 'start' : v === .6 ? 'end' : 'middle'}>{pct(v, 0)}</text>)}
            <line x1={lx} x2={lx} y1={30} y2={bot} className="securitization-now" /><text x={clamp(lx + 6, 0, w - 60)} y={41} className="hi halo">这一年</text>
          </> }}
      </Plot>
    </Stage>
    <Controls>
      <Slider label="单笔违约率" value={p} min={.01} max={.15} step={.005} onChange={setP} show={v => pct(v, 1)} />
      <Slider label="贷款之间的相关性 ρ" value={rho} min={0} max={.8} step={.01} onChange={setRho} show={v => v.toFixed(2)} />
    </Controls>
    <table className="securitization-table num"><thead><tr><th>四千年下来</th><th>受伤的年份</th><th>平均亏掉本层</th></tr></thead><tbody>{LAYERS.map((l, i) => <tr key={l.id}><td><i className={l.id} />{l.name}</td><td className={i === 0 && S.hit > .01 ? 'hurt' : ''}>{pct(sim.layers[i].hit, i ? 1 : 2)}</td><td>{pct(sim.layers[i].el, i ? 1 : 2)}</td></tr>)}</tbody></table>
    <Readouts><Readout label="池子平均亏损" value={pct(sim.pool, 1)} /><Readout label="优先层受伤的年份" value={pct(S.hit, 1)} tone={S.hit > .01 ? 'bad' : undefined} /></Readouts>
    <Say>{say}</Say>
    <p className="lab-note">违约一笔亏掉六成本金，利息不计。柱高按年份数的平方根画，好让稀少的坏年份也看得见，点图上任意位置可以挑一个那样的年份。这里的相关性说的是每笔贷款背后的运气有多同步，和课文里违约事件的相关系数不是同一个数。</p>
  </Lab>
}
function pick(e: React.PointerEvent<SVGSVGElement>, rank: number[], loss: Float32Array, go: (i: number) => void) {
  const b = e.currentTarget.getBoundingClientRect(), v = scale(14, b.width - 14, 0, .6)(e.clientX - b.left); let best = rank[0]; for (const i of rank) if (Math.abs(loss[i] - v) < Math.abs(loss[best] - v)) best = i; go(best)
}

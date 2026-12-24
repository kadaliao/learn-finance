import { useMemo, useState } from 'react'
import { rng } from '../lib/rng.ts'
import { pct } from '../lib/fmt.ts'
import { Bead, Button, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Slider, Stage, clamp, ink, linePath, reducedMotion, scale, useFrame } from './kit.tsx'
import './volatility.css'

/* 对数价格 ln(S/100) = σ·W(t)，没有趋势。W 只抽一次，改 σ 只是把同一批路径拉宽或收窄 */
const N = 360, STEPS = 240, YEARS = 5, YMAX = 1.3, BW = .25
const walk = (r: ReturnType<typeof rng>) => { const w = new Float32Array(STEPS + 1), s = Math.sqrt(YEARS / STEPS); for (let k = 1; k <= STEPS; k++) w[k] = w[k - 1] + s * r.normal(); return w }
const bundle = (seed: number) => { const r = rng(seed); return Array.from({ length: N }, () => walk(r)) }
const TICKS = [30, 50, 70, 100, 140, 200, 330]

export default function Volatility() {
  const [vol, setVol] = useState(.25), [T, setT] = useState(4), [seed, setSeed] = useState(7)
  const [flow, setFlow] = useState(() => reducedMotion() ? 1 : 0), [seen, setSeen] = useState(false)
  const [singles, setSingles] = useState<Float32Array[]>([]), [run, setRun] = useState(1)
  const paths = useMemo(() => bundle(seed), [seed])
  useFrame(dt => setFlow(f => Math.min(1, f + dt / 1.7)), seen && flow < 1)
  useFrame(dt => setRun(r => Math.min(1, r + dt / 1.5)), run < 1)

  const kT = Math.round(T / YEARS * STEPS), sd = Math.sqrt(T), band = vol * sd
  const inBand = useMemo(() => paths.filter(p => Math.abs(p[kT]) <= sd).length / N, [paths, kT, sd])
  const bins = useMemo(() => { const b = new Array(28).fill(0); for (const p of paths) { const i = Math.floor(p[kT] / sd / BW + 14); if (i >= 0 && i < 28) b[i]++ } return b as number[] }, [paths, kT, sd])
  const landed = run < 1 ? singles.slice(0, -1) : singles
  const hits = landed.filter(p => Math.abs(p[kT]) <= sd).length
  const last = singles.at(-1), lastEnd = last && 100 * Math.exp(vol * last[kT])

  const release = (n: number) => { const r = rng((seed * 7919 + singles.length * 104729 + 18) >>> 0); setSingles(s => [...s, ...Array.from({ length: n }, () => walk(r))].slice(-200)); setRun(n > 1 || reducedMotion() ? 1 : 0) }
  const price = (x: number) => (100 * Math.exp(x)).toFixed(0)

  const say = run < 1 ? '这一条正在走。每一步往上还是往下，它自己也不知道。'
    : landed.length >= 10 ? `你放了 ${landed.length} 条，${hits} 条落在金色带子里，占 ${pct(hits / landed.length, 0)}。放得越多，这个数越靠近 68%。单独一条往哪儿去，谁也说不准；一大群的宽窄，却算得出来。`
    : landed.length ? `这一条停在 ${lastEnd!.toFixed(0)} 元，${Math.abs(last![kT]) <= sd ? '在带子里面' : '跑到带子外面去了'}。先猜一猜：连放十条，会有几条落在带子里？`
    : band > .8 ? `波动率 ${pct(vol, 0)}，过了 ${T} 年，约三分之二的价格还散在 ${price(-band)} 到 ${price(band)} 元之间。宽成这样，「平均不涨不跌」这句话对你手里的那一条几乎没有用。`
    : T >= 2 ? `把 ${pct(vol, 0)} 直接乘上 ${T} 年是 ${pct(vol * T, 0)}，实际的半宽只有 ${pct(band, 0)}。涨跌会互相抵掉一部分，所以带子按时间的平方根张开：时间变成 4 倍，宽度只变成 2 倍。`
    : `时间短，水还没来得及散开，约三分之二的价格留在 ${price(-band)} 到 ${price(band)} 元。把闸门往右推到四倍远，看带子是不是只宽一倍。`

  return <Lab>
    <Stage>
      <Plot height={w => w < 520 ? 340 : 420} label="几百条随机价格路径" onView={v => v && setSeen(true)}
        draw={(g, w, h) => {
          const { x, y } = geo(w, h), end = Math.floor(kT * flow)
          const step = w < 520 ? 3 : 2
          g.lineWidth = 1; g.lineJoin = 'round'
          for (const inside of [false, true]) {
            g.strokeStyle = ink(inside ? '--shiqing' : '--zheshi'); g.globalAlpha = (inside ? .3 : .38) * (singles.length ? .45 : 1)
            // 一条一条描，重叠处颜色才会积深
            for (const p of paths) { if (Math.abs(p[kT]) <= sd !== inside) continue
              g.beginPath(); g.moveTo(x(0), y(0)); for (let k = step; k < end; k += step) g.lineTo(x(k / STEPS * YEARS), y(vol * p[k])); g.lineTo(x(end / STEPS * YEARS), y(vol * p[end])); g.stroke() }
          }
          const gx = x(T), hw = histW(w), mx = Math.max(...bins), grow = clamp((flow - .75) * 4, 0, 1)
          bins.forEach((b, i) => { const z0 = (i - 14) * BW, a = y(vol * sd * (z0 + BW)), c = y(vol * sd * z0), inside = z0 >= -1 && z0 < 1
            g.globalAlpha = inside ? .85 : .6; g.fillStyle = ink(inside ? '--shiqing' : '--zheshi'); g.fillRect(gx + 5, a + .5, hw * .9 * b / mx * grow, Math.max(1, c - a - 1)) })
          g.globalAlpha = 1
        }}>
        {(w, h) => {
          const { x, y } = geo(w, h), gx = x(T), top = y(band), bot = y(-band), hw = histW(w)
          const env = (sg: number, a: number, b: number) => linePath(Array.from({ length: 41 }, (_, i) => { const t = a + (b - a) * i / 40; return [x(t), y(sg * vol * Math.sqrt(t))] as const }))
          const bell = linePath(Array.from({ length: 57 }, (_, i) => { const z = -3.5 + i / 8; return [gx + 5 + hw * .9 * bellPeak(bins) * Math.exp(-z * z / 2), y(band * z)] as const }).filter(p => p[1] > 0 && p[1] < h - 40))
          const kr = Math.floor(kT * run)
          return <>
            {TICKS.map(p => <g key={p}><line x1={x(0)} x2={w} y1={y(Math.log(p / 100))} y2={y(Math.log(p / 100))} className={p === 100 ? 'volatility-mid' : 'volatility-grid'} /><text x={x(0) - 8} y={y(Math.log(p / 100)) + 4} textAnchor="end">{p}</text></g>)}
            <path d={env(1, 0, T)} className="volatility-band" /><path d={env(-1, 0, T)} className="volatility-band" />
            <path d={env(1, T, YEARS)} className="volatility-band next" /><path d={env(-1, T, YEARS)} className="volatility-band next" />
            {flow >= 1 && <path d={bell} className="volatility-bell" />}
            {landed.slice(-60).map((p, i) => <circle key={i} cx={gx} cy={y(vol * p[kT])} r={4} className={`volatility-drop ${Math.abs(p[kT]) <= sd ? '' : 'out'}`} />)}
            {last && <path d={linePath(Array.from({ length: kr + 1 }, (_, k) => [x(k / STEPS * YEARS), y(vol * last[k])] as const))} className="volatility-one" />}
            {last && run < 1 && <circle cx={x(kr / STEPS * YEARS)} cy={y(vol * last[kr])} r={6} className="volatility-head" />}
            <line x1={gx} x2={gx} y1={12} y2={h - 30} className="volatility-gate" />
            {[1, 2, 3, 4, 5].map(t => <text key={t} x={x(t)} y={h - 8} textAnchor="middle" opacity={Math.abs(x(t) - gx) < 30 ? 0 : 1}>{t} 年</text>)}
            <Grip x={gx} y={h - 30} axis="x" label="闸门：时间" text={`${T} 年`} value={T} min={.25} max={YEARS} onDrag={p => setT(clamp(Math.round(x.invert(p.x) * 4) / 4, .25, YEARS))} onNudge={(dx, dy) => setT(t => clamp(t + .25 * (dx + dy), .25, YEARS))} />
            <text x={gx} y={h - 4} textAnchor="middle" className="hi halo">{T} 年</text>
            <Grip x={gx} y={top} axis="y" label="带子上沿：年化波动率" text={pct(vol, 0)} value={vol} min={.05} max={.5} onDrag={p => setVol(clamp(Math.round(y.invert(p.y) / sd * 100) / 100, .05, .5))} onNudge={(dx, dy) => setVol(v => clamp(+(v + .01 * (dx + dy)).toFixed(2), .05, .5))} />
            <text x={gx - 15} y={top - 9} textAnchor="end" className="hi halo">+1σ：{price(band)} 元</text>
            <text x={gx - 15} y={bot + 21} textAnchor="end" className="hi halo">−1σ：{price(-band)} 元</text>
          </>
        }}
      </Plot>
    </Stage>
    <Controls>
      <Slider label="年化波动率 σ" value={vol} min={.05} max={.5} step={.01} onChange={setVol} show={v => pct(v, 0)} />
      <Slider label="时间 T" value={T} min={.25} max={YEARS} step={.25} onChange={setT} show={v => `${v} 年`} />
    </Controls>
    <div className="lab-row">
      <Button onClick={() => release(1)} disabled={run < 1}>放一条</Button>
      <Button quiet onClick={() => release(10)} disabled={run < 1}>连放十条</Button>
      <Button quiet onClick={() => { setSingles([]); setRun(1); setSeed(s => s + 1); setFlow(reducedMotion() ? 1 : 0) }}>换一河水</Button>
    </div>
    <Readouts>
      <Readout label="带子半宽 σ√T" value={pct(band, 1)} />
      <Readout label="这河水里落在带内的" value={pct(inBand, 0)} />
      <Readout label="折成每个交易日的波动 σ/√252" value={pct(vol / Math.sqrt(252), 2)} />
    </Readouts>
    <Say>{say}</Say>
    <p className="lab-note">起点都是 100 元，假定没有涨跌趋势，只看波动。纵轴按对数画，涨一倍和跌一半离中线一样远。</p>
  </Lab>
}
const histW = (w: number) => clamp(w * .17, 52, 140)
const geo = (w: number, h: number) => ({ x: scale(0, YEARS, 38, w - histW(w) - 8), y: scale(-YMAX, YMAX, h - 44, 14) })
/** 理论密度的峰，用和直方图相同的刻度 */
const bellPeak = (bins: number[]) => N * BW * .39894 / Math.max(...bins)

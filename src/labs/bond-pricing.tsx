import { useState } from 'react'
import { fmt, pct } from '../lib/fmt.ts'
import { Bead, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Segmented, Slider, Stage, clamp, linePath, scale, useSmooth } from './kit.tsx'
import './bond-pricing.css'

/* 面值 100，票面利率 3%，一年付一次。T 可以取小数，只在动画中途用到 */
const C = 3, YMIN = .005, YMAX = .08
export const priceOf = (y: number, T: number) => { const v = (1 + y) ** -T; return C * (1 - v) / y + 100 * v }
const yieldOf = (p: number, T: number) => { let a = YMIN, b = YMAX; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (priceOf(m, T) > p) a = m; else b = m } return (a + b) / 2 }
const round = (y: number) => clamp(Math.round(y * 1000) / 1000, YMIN, YMAX)
const LIFT = 1500, DROP = 1.25  // 左端每 1 的利率、右端每 1 元价格抬高多少像素

export default function BondPricing() {
  const [y, setY] = useState(.04), [T, setT] = useState(30), [year, setYear] = useState(10)
  const sy = useSmooth(y, 14), sT = useSmooth(T, 9), k = Math.min(year, T)
  const P = priceOf(y, T), dy = y - .03, per = dy ? (P - 100) / (dy * 100) : 0
  const df = (1 + y) ** -k, up = priceOf(.04, T) - 100, down = priceOf(.02, T) - 100

  const say = Math.abs(dy) < .0004 ? `市场利率正好等于票面利率 3%，谁也不用补谁，板子是平的，价格 100 元。往上或往下拨一拨左边的石头。`
    : T <= 3 ? `只剩 ${T} 年，支点几乎贴着价格那一头：利率${dy > 0 ? '涨' : '跌'}了 ${fmt(Math.abs(dy) * 100, 1)} 个百分点，价格才动 ${fmt(Math.abs(P - 100), 2)} 元。差价补不了几次就到期了。把期限拨到 30 年，看支点往哪儿跑。`
    : dy < 0 ? `外面只给 ${pct(y, 1)}，你这张每年仍付 3 元，大家抢着要，抬到 ${fmt(P)} 元。留心一件怪事：从 3% 起，利率降 1 个百分点能涨 ${fmt(down)} 元，升 1 个百分点只跌 ${fmt(-up)} 元，板子两边不对称。`
    : T >= 20 ? `外面给 ${pct(y, 1)}，这张只付 3 元，每年少的那一截要补 ${T} 次，价格压到 ${fmt(P)} 元。支点靠近利率那一头，利率动一点，价格那头就甩出一大截。付息和还本一分没少，少的是今天的价钱。`
    : `市场利率 ${pct(y, 1)} 高过票面利率，每年少拿的 ${fmt(dy * 100, 1)} 元要在价格里补回来，补 ${T} 年，折成今天就是便宜 ${fmt(100 - P)} 元。`

  return <Lab>
    <Stage>
      <Plot height={w => w < 520 ? 290 : 320} label="利率与价格的跷跷板">
        {(w, h) => {
          const y0 = 158, ground = h - 34, xL = w < 520 ? 48 : 92, xR = w - (w < 520 ? 52 : 100), Ps = priceOf(sy, sT), d = sy - .03
          const hl = d * LIFT, hr = (Ps - 100) * DROP
          // 支点就是板子穿过水平线的地方。靠近 3% 时用极限斜率，免得 0/0
          const slope = Math.abs(d) > 2e-4 ? -(Ps - 100) / d : (100 - priceOf(.0301, sT)) / .0001
          const fx = xL + (xR - xL) * LIFT / (LIFT + slope * DROP), ang = Math.atan2(-hr + hl, xR - xL) * 180 / Math.PI
          return <>
            <path d={`M0,${ground} C${w * .2},${ground - 9} ${w * .4},${ground + 7} ${w * .6},${ground - 3} S${w * .9},${ground + 6} ${w},${ground - 5} V${h} H0Z`} className="bond-pricing-ground" />
            <line x1={14} x2={w - 14} y1={y0} y2={y0} className="bond-pricing-level" />
            <path d={`M${fx},${y0 + 4} C${fx + 10},${y0 + 30} ${fx + 16},${ground - 22} ${fx + 34},${ground + 3} H${fx - 34} C${fx - 20},${ground - 26} ${fx - 8},${y0 + 34} ${fx},${y0 + 4}Z`} className="bond-pricing-rock" />
            <path d={`M${fx - 2},${y0 + 14} L${fx - 13},${ground - 6} M${fx + 5},${y0 + 38} L${fx + 14},${ground - 8}`} className="bond-pricing-vein" />
            <line x1={xL - 30} y1={y0 - hl - 30 * (hl + -hr) / (xR - xL)} x2={xR + 30} y2={y0 - hr + 30 * (hl - hr) / (xR - xL)} className="bond-pricing-plank" />
            <circle cx={fx} cy={y0} r={5} className="bond-pricing-pin" /><text x={w / 2} y={h - 11} textAnchor="middle" className="bond-pricing-note">虚线：利率 3%，价格 100 元</text>
            <Grip x={xL} y={y0 - hl} hit={34} axis="y" label="市场利率" text={pct(y, 1)} value={y} min={YMIN} max={YMAX} onDrag={p => setY(round(.03 + (y0 - p.y) / LIFT))} onNudge={(dx, dy2) => setY(v => round(v + .001 * (dx + dy2)))}>
              <g transform={`rotate(${ang})`}><path d="M-24,-5 C-27,-22 -14,-34 2,-33 C19,-33 28,-20 23,-5Z" className="bond-pricing-stone" /><path d="M-14,-18 C-10,-25 -2,-28 6,-27" className="bond-pricing-shine" /></g><g transform="translate(0,-16)"><Bead r={7} /></g>
              <text y={-58} textAnchor="middle">市场利率</text><text y={-39} textAnchor="middle" className="big">{pct(sy, 1)}</text></Grip>
            <Grip x={xR} y={y0 - hr} hit={34} axis="y" label="债券价格" text={`${fmt(P)} 元`} value={P} min={priceOf(YMAX, T)} max={priceOf(YMIN, T)} onDrag={p => setY(round(yieldOf(100 + (y0 - p.y) / DROP, T)))} onNudge={(dx, dy2) => setY(v => round(v - .001 * (dx + dy2)))}>
              <g transform={`rotate(${ang})`}><circle cy={-26} r={21} className="bond-pricing-coin" /><circle cy={-26} r={17} className="bond-pricing-rim" /><rect x={-6} y={-32} width={12} height={12} className="bond-pricing-hole" /></g>
              <text y={-73} textAnchor="middle">今天的价格</text><text y={-53} textAnchor="middle" className="big">{fmt(Ps)}</text></Grip>
          </> }}
      </Plot>
    </Stage>
    <Stage>
      <Plot height={w => w < 520 ? 212 : 224} label="每期现金流的现值">
        {(w, h) => { const x0 = 40, pw = w < 520 ? 44 : 76, xe = w - 14 - pw - 14, top = 44, bot = h - 40, x = scale(0, T, x0, xe), lvl = scale(0, 1, bot, top), cw = (xe - x0) / T, g = Math.min(4, cw * .2), last = (1 + sy) ** -T
          return <>
            <text x={x0} y={20} className="hi">每年的钱折到今天，还剩几成</text>
            {[0, .5, 1].map(v => <text key={v} x={x0 - 7} y={lvl(v) + 4} textAnchor="end">{v * 10}{v === 1 ? ' 成' : ''}</text>)}
            {Array.from({ length: T }, (_, i) => { const l = lvl((1 + sy) ** -(i + 1)); return <g key={i} onPointerEnter={() => setYear(i + 1)} onClick={() => setYear(i + 1)}>
              <rect x={x(i)} y={top} width={cw} height={bot - top} fill="transparent" /><rect x={x(i) + g} y={top} width={cw - 2 * g} height={bot - top} className="bond-pricing-jar" /><rect x={x(i) + g} y={l} width={cw - 2 * g} height={bot - l} className={i + 1 === k ? 'bond-pricing-water on' : 'bond-pricing-water'} /></g> })}
            <rect x={xe + 14} y={top} width={pw} height={bot - top} className="bond-pricing-jar" /><rect x={xe + 14} y={lvl(last)} width={pw} height={bot - lvl(last)} className="bond-pricing-water big" />
            <text x={xe + 14 + pw / 2} y={bot + 18} textAnchor="middle">本金</text><text x={xe + 14 + pw / 2} y={lvl(last) - 7} textAnchor="middle" className="hi halo">{fmt(100 * last, 1)}</text>
            <path d={linePath(Array.from({ length: 41 }, (_, i) => [x(T * i / 40), lvl((1 + sy) ** -(T * i / 40))] as const))} className="bond-pricing-curve" />
            <Grip x={x(k - .5)} y={bot + 13} axis="x" hit={20} label="看第几年的钱" text={`第 ${k} 年的 3 元，今天值 ${fmt(3 * df)} 元`} value={k} min={1} max={T} onDrag={p => setYear(clamp(Math.ceil(x.invert(p.x)), 1, T))} onNudge={(dx, dy2) => setYear(clamp(k + dx + dy2, 1, T))}><path d="M0,-9 L9,7 L-9,7Z" className="bond-pricing-tick" /></Grip>
          </> }}
      </Plot>
    </Stage>
    <p className="bond-pricing-one num">第 {k} 年收的 3 元，今天值 {fmt(3 * df)} 元。{T} 笔票息合计 {fmt(P - 100 * (1 + y) ** -T)} 元，加上本金的 {fmt(100 * (1 + y) ** -T)} 元，就是价格 {fmt(P)} 元。</p>
    <Controls>
      <Slider label="剩余期限" value={T} min={1} max={30} onChange={setT} show={v => `${v} 年`} />
      <Slider label="市场利率" value={y} min={YMIN} max={YMAX} step={.001} onChange={v => setY(round(v))} show={v => pct(v, 1)} />
    </Controls>
    <div className="lab-row"><Segmented label="常见期限" value={String(T)} options={['1', '5', '10', '30'].map(id => ({ id, text: `${id} 年` }))} onChange={v => setT(+v)} /></div>
    <Readouts><Readout label="比面值" value={`${P >= 100 ? '+' : '−'}${fmt(Math.abs(P - 100))}`} tone={P > 100.005 ? 'good' : P < 99.995 ? 'bad' : undefined} /><Readout label="平均每 1 个百分点撬动" value={dy ? `${fmt(Math.abs(per))} 元` : '—'} /></Readouts>
    <Say>{say}</Say>
    <p className="lab-note">面值 100 元，票面利率 3%，每年付息一次。两头都能拖：拖石头改利率，拖铜钱就是从价格倒推利率。</p>
  </Lab>
}

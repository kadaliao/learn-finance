import { useState } from 'react'
import { Lab, Stage, Controls, Readouts, Readout, Say, Slider, Grip, Bead, Plot, useSmooth, clamp, scale, linePath } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './capital-structure.css'

// 单位：万元。和课文同一家公司：无负债价值 1000，困境概率按课文表格的五档，用单调三次插值连起来
const VU = 1000, KU = .1, RF = .04, PS = [0, .01, .05, .2, .45], STEP = 200, MAX = 800
const DL = PS.slice(1).map((p, i) => p - PS[i])
const SL = PS.map((_, i) => i === 0 ? Math.max(0, (3 * DL[0] - DL[1]) / 2) : i === 4 ? (3 * DL[3] - DL[2]) / 2 : 2 * DL[i - 1] * DL[i] / (DL[i - 1] + DL[i]))
function prob(d: number) { const D = clamp(d, 0, MAX), i = Math.min(3, Math.floor(D / STEP)), t = D / STEP - i, a = t * t * t, b = t * t
  return (2 * a - 3 * b + 1) * PS[i] + (a - 2 * b + t) * SL[i] + (3 * b - 2 * a) * PS[i + 1] + (a - b) * SL[i + 1] }
function at(D: number, T: number, L: number) {
  const p = prob(D), shield = T * D, loss = p * L, V = VU + shield - loss, E = V - D, rd = RF + .13 * p
  const wacc = VU * KU / V, re = E > V * .04 ? (VU * KU - rd * (1 - T) * D) / E : NaN
  return { p, shield, loss, V, E, rd, wacc, re }
}
const GRID = Array.from({ length: MAX / 10 + 1 }, (_, i) => i * 10)

export default function CapitalStructure() {
  const [D, setD] = useState(200), [tp, setTp] = useState(25), [L, setL] = useState(400)
  const T = tp / 100, m = at(D, T, L), top = GRID.reduce((b, d) => at(d, T, L).V > at(b, T, L).V + 1e-9 ? d : b, 0), best = at(top, T, L)
  const sT = useSmooth(T, 12), sL = useSmooth(L, 12), sD = useSmooth(D, 20), c = at(sD, sT, sL)
  const found = D === top, next = at(Math.min(MAX, D + 10), T, L), ds = T * 10, dl = next.loss - m.loss, broke = Number.isNaN(m.re)
  const go = (x: number) => setD(clamp(Math.round(x / 10) * 10, 0, MAX))
  const say = T === 0 ? D === 0 ? '税率是零，借钱没有税可省，只剩下惹麻烦的可能。山顶就在不借钱的地方。' : `没有税，税盾也就没有了。借 ${D} 万只换来 ${pct(m.p, 1)} 的困境概率，价值比不借时低 ${fmt(VU - m.V, 1)} 万。`
    : found ? `到顶了。债务 ${D} 万，公司值 ${fmt(m.V, 1)} 万，下面那条 WACC 也正好最低，${pct(m.wacc, 2)}。这里的困境概率是 ${pct(m.p, 1)}，不是零：再多借一点，省的税刚好被添的险吃掉。`
    : broke ? `债务 ${D} 万，公司总共才值 ${fmt(m.V, 0)} 万，股东那份快没了，股权成本已经算不出有意义的数。`
    : D < top ? `还在上坡。再借 10 万，税盾多 ${fmt(ds, 2)} 万，困境成本只多 ${fmt(dl, 2)} 万，划算。${D >= 100 ? '债务便宜，但股东的风险也在加，股权成本跟着往上爬，所以 WACC 降得很慢。' : ''}继续往右推，找到山顶。`
    : `过了山顶。再借 10 万，税盾还是多 ${fmt(ds, 2)} 万，困境成本却要多 ${fmt(D === MAX ? m.loss - at(D - 10, T, L).loss : dl, 2)} 万。困境概率已经 ${pct(m.p, 0)}，债主也在加价。往回退一点。`

  return <Lab>
    <Stage><Plot height={w => w < 560 ? 540 : 540} label="上面是公司价值的山，下面是三种资本成本，横向都是债务">{(w, h) => {
      const nar = w < 560, x = scale(0, MAX, nar ? 40 : 58, w - (nar ? 16 : 30)), y1 = 318, vals = GRID.map(d => at(d, sT, sL))
      const hi = Math.max(1100, VU + sT * MAX) + 24, lo = Math.min(940, Math.min(...vals.map(v => v.V)) - 20), y = scale(lo, hi, y1, 46)
      const kMax = .24, q0 = 372, q1 = h - 38, q = scale(0, kMax, q1, q0), pt = (f: (v: ReturnType<typeof at>, d: number) => number) => GRID.map((d, i) => [x(d), f(vals[i], d)] as const)
      const V = pt(v => y(v.V)), S = pt((_, d) => y(VU + sT * d)), re = GRID.map((d, i) => [x(d), vals[i].re] as const).filter(([, v]) => v <= kMax), px = x(sD), py = y(c.V), bricks = Math.round(D / 100)
      const low = py + 46 > y1, right = px < w * .55, tx = px + (right ? 20 : -20), an = right ? 'start' : 'end', steps = [900, 1000, 1100, 1200, 1300].filter(v => v > lo + 6 && v < hi - 6)
      const last = re[re.length - 1], tagX = x(nar ? 120 : 60), kAt = at(nar ? 120 : 60, sT, sL)
      return <>
        <defs><pattern id="capital-structure-fall" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M1 3l4 -2l3 3l-4 3zM7 9l3 -2l1 3z" className="capital-structure-rock" /></pattern></defs>
        <path d={`${linePath(S)}${linePath([...V].reverse()).replace('M', 'L')}Z`} className="capital-structure-loss" /><path d={`${linePath(S)}${linePath([...V].reverse()).replace('M', 'L')}Z`} fill="url(#capital-structure-fall)" />
        <path d={`${linePath(V)}L${x(MAX)},${y1}L${x(0)},${y1}Z`} className="capital-structure-hill" />
        <path d={`${linePath(V.map(([a, b]) => [a, Math.max(b, y(VU))] as const))}L${x(MAX)},${y1}L${x(0)},${y1}Z`} className="capital-structure-base" />
        <path d={linePath(V)} className="capital-structure-ridge" /><path d={linePath(S)} className="capital-structure-sky" />
        {steps.map(v => <text key={v} x={x(0) - 7} y={y(v) + 5} textAnchor="end" className="num">{v}</text>)}
        <text x={x(0) + 10} y={(y(VU) + y1) / 2 + 5} className="capital-structure-on">不借钱时的价值 {VU} 万</text>
        <text x={8} y={20}>公司价值（万元）</text>{sT > .1 && <text x={x(690)} y={y(VU + sT * 690) - 14} textAnchor="end" className="hi halo">只算税盾</text>}
        {vals[80].loss / (hi - lo) * 270 > 64 && <text x={x(MAX) - 8} y={(y(VU + sT * 770) + y(at(770, sT, sL).V)) / 2 + 5} textAnchor="end" className="hi halo">困境成本</text>}
        <path d={`M${px},${low ? py + 12 : py + 46}V${q1}`} className="capital-structure-drop" />
        {found && T > 0 && <g><path d={`M${px},${py - 14 - bricks * 7}v-30`} className="capital-structure-pole" /><path d={`M${px},${py - 44 - bricks * 7}l20,7l-20,7z`} className="capital-structure-flag" /></g>}
        {Array.from({ length: bricks }, (_, i) => <rect key={i} x={px - 11 + (i % 2) * 2} y={py - 19 - i * 7} width={20} height={6} className="capital-structure-brick" />)}
        <text x={low ? tx : clamp(px, x(0) + 56, w - 60)} y={low ? py + 6 : py + 38} textAnchor={low ? an : 'middle'} className="capital-structure-on capital-structure-num num">{fmt(m.V, 1)} 万</text>
        <text x={8} y={q0 - 22}>资本成本</text>{[0, .1, .2].map(v => <g key={v}><path d={`M${x(0)},${q(v)}H${x(MAX)}`} className="capital-structure-gridln" /><text x={x(0) - 7} y={q(v) + 5} textAnchor="end" className="num">{pct(v, 0)}</text></g>)}
        <path d={linePath(re.map(([a, b]) => [a, q(b)] as const))} className="capital-structure-re" /><path d={linePath(pt(v => q(v.wacc)))} className="capital-structure-wacc" /><path d={linePath(pt(v => q(v.rd)))} className="capital-structure-rd" />
        {last && <text x={Math.min(last[0], x(MAX) - 4) - 10} y={Math.max(q(last[1]), q0 - 4) + 4} textAnchor="end" className="capital-structure-tre halo">股权成本</text>}
        <text x={tagX} y={q(kAt.wacc) + 18} className="capital-structure-tw halo">WACC</text><text x={tagX} y={q(kAt.rd) + 16} className="capital-structure-trd halo">借款利率</text>
        <circle cx={px} cy={q(c.wacc)} r="5" className="capital-structure-dw" /><circle cx={px} cy={q(c.rd)} r="4" className="capital-structure-dd" />{c.re <= kMax && <circle cx={px} cy={q(c.re)} r="4" className="capital-structure-de" />}
        {[0, 200, 400, 600, 800].map(d => <text key={d} x={x(d)} y={h - 14} textAnchor={d === 800 ? 'end' : 'middle'} className="num">{d === 0 ? '不借' : d === 800 && !nar ? '债务 800 万' : d}</text>)}
        <Grip x={px} y={py} axis="x" hit={26} label="债务" text={`${D} 万元，公司值 ${fmt(m.V, 1)} 万元`} value={D} min={0} max={MAX} onDrag={p => go(x.invert(p.x))} onNudge={(a, b) => go(D + (a + b) * 10)}><Bead r={12} /></Grip>
      </> }}</Plot></Stage>
    <Controls>
      <Slider label="所得税率" value={tp} min={0} max={40} onChange={setTp} show={v => `${v}%`} />
      <Slider label="一旦陷入困境，损失多少" value={L} min={100} max={800} step={50} onChange={setL} show={v => `${v} 万`} />
    </Controls>
    <Readouts>
      <Readout label={`债务，占公司价值 ${pct(D / m.V, 0)}`} value={`${D} 万`} /><Readout label="省税的价值" value={`+${fmt(m.shield, 1)} 万`} tone="good" /><Readout label={`困境成本 = ${pct(m.p, 1)} × ${L}`} value={`−${fmt(m.loss, 1)} 万`} tone="bad" />
      <Readout label="WACC" value={pct(m.wacc, 2)} tone={found ? 'good' : undefined} /><Readout label="股权成本" value={broke ? '无意义' : pct(m.re, 1)} /><Readout label="借款利率" value={pct(m.rd, 1)} />
    </Readouts>
    <Say>{say}</Say>
    <p className="capital-structure-note">假设：不借钱时股东要求 10%；借款利率 4% 起，困境概率越高越贵；债务永久不还。山的纵轴没有从零开始。</p>
  </Lab>
}

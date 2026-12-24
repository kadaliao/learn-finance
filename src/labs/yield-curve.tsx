import { useMemo, useRef, useState } from 'react'
import { pct } from '../lib/fmt.ts'
import { Bead, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Segmented, Slider, Stage, clamp, linePath, reducedMotion, scale, useFrame } from './kit.tsx'
import './yield-curve.css'

/* 六颗珠子上的即期利率（同期限零息债的收益率），中间用自然三次样条连起来 */
const KNOTS = [1, 2, 3, 5, 7, 10], LO = 0, HI = .08
const PRESETS = { normal: [.02, .03, .035, .04, .043, .045], flat: [.035, .035, .035, .035, .035, .035], inverted: [.05, .045, .041, .036, .033, .031], hump: [.025, .036, .042, .044, .039, .031] }
type Preset = keyof typeof PRESETS
export function spline(ys: number[]) {
  const n = KNOTS.length, h = KNOTS.slice(1).map((x, i) => x - KNOTS[i]), M = new Array(n).fill(0), c = new Array(n).fill(0), d = new Array(n).fill(0)
  for (let i = 1; i < n - 1; i++) { const r = 6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]), b = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1]; c[i] = h[i] / b; d[i] = (r - h[i - 1] * d[i - 1]) / b }
  for (let i = n - 2; i > 0; i--) M[i] = d[i] - c[i] * M[i + 1]
  return (x: number) => { let i = KNOTS.findIndex((k, j) => j < n - 1 && x <= KNOTS[j + 1]); if (i < 0) i = n - 2; const a = KNOTS[i + 1] - x, b = x - KNOTS[i], q = h[i]
    return (M[i] * a ** 3 + M[i + 1] * b ** 3) / (6 * q) + (ys[i] / q - M[i] * q / 6) * a + (ys[i + 1] / q - M[i + 1] * q / 6) * b }
}
/** 第 t 年那一年的远期利率：(1+s_t)^t ÷ (1+s_{t−1})^{t−1} − 1 */
export const forwards = (s: (t: number) => number) => Array.from({ length: 10 }, (_, i) => i === 0 ? s(1) : (1 + s(i + 1)) ** (i + 1) / (1 + s(i)) ** i - 1)
type Lens = 'expect' | 'premium' | 'segment'

export default function YieldCurve() {
  const [ys, setYs] = useState(PRESETS.normal), [lens, setLens] = useState<Lens>('expect'), [tp, setTp] = useState(.002)
  const [pluck, setPluck] = useState<{ x: number; a: number; t: number } | null>(null), [goal, setGoal] = useState<number[] | null>(null)
  const from = useRef(ys), grab = useRef(0)
  const s = useMemo(() => spline(ys), [ys]), f = useMemo(() => forwards(s), [s])
  useFrame(dt => setPluck(p => p && p.t + dt < 1.1 ? { ...p, t: p.t + dt } : null), !!pluck)
  useFrame(dt => { const n = ys.map((v, i) => v + (goal![i] - v) * (1 - Math.exp(-9 * dt))); if (n.every((v, i) => Math.abs(v - goal![i]) < 2e-5)) { setYs(goal!); setGoal(null) } else setYs(n) }, !!goal)
  const load = (k: Preset) => { if (reducedMotion()) setYs(PRESETS[k]); else setGoal(PRESETS[k]) }
  /* 弦是连着的：拨一点，邻近的跟着动，越远动得越少 */
  const pull = (base: number[], i: number, d: number) => base.map((v, j) => clamp(v + d * Math.exp(-(((Math.log(KNOTS[j]) - Math.log(KNOTS[i])) / .55) ** 2)), LO, HI))
  const active = (Object.keys(PRESETS) as Preset[]).find(k => PRESETS[k].every((v, i) => Math.abs(v - (goal ?? ys)[i]) < 5e-5))

  const slope = ys[5] - ys[1], end = ys[5] - ys[0], top = Math.max(...ys.slice(1, 5)), bottom = Math.min(...ys.slice(1, 5))
  const shape = top - Math.max(ys[0], ys[5]) > .003 ? 'hump' : Math.min(ys[0], ys[5]) - bottom > .003 ? 'dip' : end > .004 ? 'up' : end < -.004 ? 'down' : 'flat'
  const neg = f.some(v => v < 0), prem = (i: number) => lens === 'premium' ? tp * i : 0, exp10 = f[9] - prem(9)
  const wild = Math.min(...f) < 0 ? `第 ${f.indexOf(Math.min(...f)) + 1} 年的远期利率掉到了零下：多存那一年，到手的反而变少，不如早一年取出来压箱底。只要现金能白放着，这种曲线就有人来套利抹平。` : ''
  const says: Record<Lens, Record<typeof shape, string>> = {
    expect: {
      up: `照预期理论读：明年起借一年要 ${pct(f[1], 2)}，比今天的 ${pct(ys[0], 2)} 高，说明大家觉得短期利率会往上走。换一副眼镜，看同一根弦会不会讲出别的话。`,
      down: `照预期理论读：远期利率一路降到第 10 年的 ${pct(f[9], 2)}，市场像是在等降息。美国历史上倒挂后常跟着衰退，可样本只有几次，时间差也不固定。`,
      flat: `照预期理论读：每一年的远期利率都在 ${pct(f[4], 2)} 上下，市场觉得往后跟今天差不多。`,
      hump: `照预期理论读：先升后降。最高的远期利率在第 ${f.indexOf(Math.max(...f)) + 1} 年，之后跌得比弦本身快得多，像是在等一轮加息走完再掉头。`,
      dip: '照预期理论读：先降后升，市场像是觉得眼前会松一阵，过几年再紧回来。' },
    premium: {
      up: `照流动性溢价理论读：若每多锁一年要补 ${(tp * 100).toFixed(2)} 个百分点，第 10 年的远期 ${pct(f[9], 2)} 里有 ${pct(prem(9), 2)} 是辛苦费，真正的预期只有 ${pct(exp10, 2)}。${exp10 < ys[0] + .002 ? '弦往上翘，大家却未必在等加息。' : '扣掉以后还是比今天高，只是没那么高。'}`,
      down: `照流动性溢价理论读：长的本该多给，现在反而少给。扣掉补偿，第 10 年的预期利率只剩 ${pct(exp10, 2)}，大家等的降息比曲线看上去还要深。`,
      flat: `照流动性溢价理论读：平的并不等于不变。扣掉补偿以后，预期利率从 ${pct(f[0], 2)} 降到 ${pct(exp10, 2)}，其实藏着一点降息的意思。`,
      hump: `照流动性溢价理论读：中段的高远期里掺了补偿，扣掉以后，预期的加息没那么猛，后面的降息更深。`,
      dip: '照流动性溢价理论读：远端翘起来的部分，有一块只是锁得久的补偿，未必是大家在等加息。' },
    segment: {
      up: '照市场分割理论读：短的抢手，长的没什么人要，所以长的得多给利息。这里头不必有谁对未来作了判断，远期利率只是算术。',
      down: '照市场分割理论读：寿险和养老金抢着买长债配将来的赔付，把长端压低了；短端由央行按得高高的。各管各的，不必读成大家在等衰退。',
      flat: '照市场分割理论读：几段的供求碰巧差不多，弦就平了，背后没有统一的看法。',
      hump: '照市场分割理论读：中间这几年的债发得多、买的人少，得多给点利息才卖得掉。两头各有老主顾。',
      dip: '照市场分割理论读：中段正好有人抢着买，利息就压低了，两头没这个待遇。' },
  }

  return <Lab>
    <div className="lab-row"><Segmented label="曲线形状" value={active ?? 'none' as Preset} options={[{ id: 'normal', text: '正常' }, { id: 'flat', text: '平坦' }, { id: 'inverted', text: '倒挂' }, { id: 'hump', text: '驼峰' }]} onChange={load} /></div>
    <Stage>
      <Plot height={w => w < 520 ? 350 : 410} label="收益率曲线与远期利率">
        {(w, h) => { const x = scale(0, 10, 40, w - 16), y = scale(-.009, .092, h - 28, 12), y0 = y(0)
          const amp = (t: number) => { if (!pluck) return 0; const near = Math.exp(-(((t - pluck.x) / 3.2) ** 2)), hold = Math.min(1, (t - 1) / 1.2, (10 - t) / 1.2 + .25); return pluck.a * near * Math.max(.1, hold) * Math.exp(-4 * pluck.t) * Math.sin(pluck.t * 52) }
          const pts = Array.from({ length: 91 }, (_, i) => { const t = 1 + i / 10; return [x(t), y(s(t)) + amp(t)] as const })
          return <>
            {[0, .02, .04, .06, .08].map(v => <g key={v}><line x1={x(0)} x2={x(10)} y1={y(v)} y2={y(v)} className="yield-curve-grid" /><text x={x(0) - 7} y={y(v) + 4} textAnchor="end">{pct(v, 0)}</text></g>)}
            {f.map((v, i) => { const a = clamp(v, -.009, .092), b = clamp(v - prem(i), -.009, .092), X = x(i) + 1.5, W = x(1) - x(0) - 3, bar = (p: number, q: number, c: string) => <rect x={X} width={W} y={Math.min(y(p), y(q))} height={Math.abs(y(p) - y(q))} className={c} />
              const seg = lens === 'segment' ? (i < 3 ? 's1' : i < 7 ? 's2' : 's3') : ''
              return <g key={i}>{bar(0, b, `yield-curve-bar ${seg} ${v < 0 ? 'neg' : ''}`)}{prem(i) > 0 && bar(b, a, 'yield-curve-prem')}
                {(w >= 520 || i === 1 || i === 9 || i === 5) && <text x={X + W / 2} y={y0 - (lens === 'segment' ? 27 : 9)} textAnchor="middle" className={y0 - y(b) > (lens === 'segment' ? 40 : 22) ? 'yield-curve-in' : 'yield-curve-out'}>{(v * 100).toFixed(w < 520 ? 1 : 2)}</text>}</g> })}
            {lens === 'segment' && [['银行、货币基金', 1.5], ['各类基金', 5], ['寿险、养老金', 8.5]].map(([t, c]) => <text key={t} x={x(c as number)} y={y0 - 9} textAnchor="middle" className="yield-curve-in">{w < 520 ? (t as string).split('、').at(-1) : t}</text>)}
            {[1, 2, 3, 5, 7, 10].map(k => <g key={k}><line x1={x(k)} x2={x(k)} y1={y0} y2={y0 + 6} className="yield-curve-axis" /><text x={Math.min(x(k), w - 24)} y={h - 9} textAnchor="middle">{k} 年</text></g>)}
            <line x1={x(0)} x2={x(10)} y1={y0} y2={y0} className="yield-curve-axis" />
            <path d={linePath(pts)} className="yield-curve-silk" /><path d={linePath(pts)} className="yield-curve-string" />
            {KNOTS.map((k, i) => <Grip key={k} x={x(k)} y={y(ys[i])} axis="y" hit={i < 3 && w < 520 ? 17 : 22} label={`${k} 年期即期利率`} text={pct(ys[i], 2)} value={ys[i]} min={LO} max={HI}
              onStart={() => { setGoal(null); setPluck(null); from.current = ys; grab.current = ys[i] }} onDrag={p => setYs(pull(from.current, i, clamp(y.invert(p.y), LO, HI) - from.current[i]))}
              onEnd={() => { const d = ys[i] - grab.current; if (!reducedMotion() && Math.abs(d) > .001) setPluck({ x: k, a: clamp(d * 900, -11, 11), t: 0 }) }}
              onNudge={(dx, dy) => { setGoal(null); setYs(v => pull(v, i, .0005 * (dx + dy))) }}><g transform={`translate(0,${amp(k)})`}><Bead r={w < 520 ? 8 : 9} /></g></Grip>)}
          </> }}
      </Plot>
    </Stage>
    <div className="yield-curve-key"><span><i className="a" />弦：从今天直达那一年的即期利率</span><span><i className="b" />柱：今天约好、只借那一年的远期利率</span>{lens === 'premium' && <span><i className="c" />其中的期限补偿</span>}</div>
    <div className="lab-row"><span>换一副眼镜读它</span><Segmented label="用哪种理论解读" value={lens} options={[{ id: 'expect' as Lens, text: '预期' }, { id: 'premium' as Lens, text: '流动性溢价' }, { id: 'segment' as Lens, text: '市场分割' }]} onChange={v => setLens(v)} /></div>
    {lens === 'premium' && <Controls><Slider label="假设每多一年要补多少" value={tp} min={0} max={.005} step={.0005} onChange={setTp} show={v => `${(v * 100).toFixed(2)} 个百分点`} /></Controls>}
    <Readouts><Readout label="一年后的一年期远期利率" value={pct(f[1], 2)} /><Readout label="10 年减 2 年" value={`${slope >= 5e-5 ? '+' : slope <= -5e-5 ? '−' : ''}${pct(Math.abs(slope), 2)}`} tone={slope < -5e-5 ? 'bad' : undefined} /><Readout label="第 10 年的远期利率" value={pct(f[9], 2)} tone={f[9] < 0 ? 'bad' : undefined} /></Readouts>
    <Say>{neg ? wild : says[lens][shape]}</Say>
    <p className="lab-note">试试只把 10 年那颗珠子往下拉一点点，看最后几根柱子。即期利率是一路的平均，平均数要动一点，最后那一年得动一大截。</p>
  </Lab>
}

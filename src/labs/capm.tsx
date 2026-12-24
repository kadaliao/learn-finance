import { useMemo, useState } from 'react'
import { rng } from '../lib/rng.ts'
import { pct } from '../lib/fmt.ts'
import { Bead, Button, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Slider, Stage, clamp, linePath, reducedMotion, scale, useFrame } from './kit.tsx'
import './capm.css'

/* 四十个「年头」的市场超额收益 z 和三只股票各自的杂音 e。z、e 都标准化过，e 又和 z 正交，所以散点的回归斜率正好是 β、截距正好是 α */
const YEARS = 40, SM = .2
const std = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length, c = v.map(x => x - m), s = Math.sqrt(c.reduce((a, b) => a + b * b, 0) / v.length); return c.map(x => x / s) }
const Z = (() => { const r = rng(31); return std(Array.from({ length: YEARS }, () => r.normal())) })()
const E = [3, 8, 14].map(s => { const r = rng(s), e = std(Array.from({ length: YEARS }, () => r.normal())), b = e.reduce((a, v, i) => a + v * Z[i], 0) / YEARS; return std(e.map((v, i) => v - b * Z[i])) })
const NAMES = ['找矿股', '茶庄', '券商'], HUES = ['--shilv', '--shiqing', '--r-heng']
type Shop = { b: number; a: number; s: number }
const HEAD: Shop[] = [{ b: .2, a: 0, s: .4 }, { b: .7, a: .03, s: .12 }, { b: 1.2, a: 0, s: .32 }]

export default function Capm() {
  const [shops, setShops] = useState(HEAD), [sel, setSel] = useState(2), [rf, setRf] = useState(.02), [prem, setPrem] = useState(.06), [settling, setSettling] = useState(false), [noisy, setNoisy] = useState(false)
  const cur = shops[sel], req = (b: number) => rf + b * prem
  const patch = (i: number, p: Partial<Shop>) => { setSettling(false); setShops(v => v.map((s, j) => j === i ? { ...s, ...p } : s)) }
  const drag = (i: number, b: number, er: number) => { const nb = clamp(Math.round(b * 100) / 100, -.3, 2.1), e = clamp(er, -.02, .2); setNoisy(false); let a = Math.round((e - req(nb)) * 1000) / 1000; if (Math.abs(a) < .004) a = 0; patch(i, { b: nb, a: clamp(a, -.12, .12) }) }
  useFrame(dt => { const next = shops.map(s => ({ ...s, a: Math.abs(s.a) < .0004 ? 0 : s.a * Math.exp(-4.5 * dt) })); setShops(next); if (next.every(s => s.a === 0)) setSettling(false) }, settling)
  const pts = useMemo(() => Z.map((z, i) => { const m = prem + SM * z; return [m, cur.a + cur.b * m + cur.s * E[sel][i]] as const }), [cur, sel, prem])
  const total = Math.sqrt((cur.b * SM) ** 2 + cur.s ** 2), r2 = total ? (cur.b * SM) ** 2 / total ** 2 : 0
  const name = NAMES[sel], A = Math.abs(cur.a)

  const say = settling ? '买家卖家都动起来了。便宜的被抢，价格一涨，往后的预期收益就低下来；贵的被抛，正好反过来。绳子就是这样绷直的。'
    : noisy ? `${name}自己的杂音调到 ${pct(cur.s, 0)}，总波动 ${pct(total, 0)}，右边的点散得${cur.s > .25 ? '满天都是' : cur.s < .08 ? '紧紧贴住线' : '稍开一些'}。可它在左图里一步没动，该给的收益还是 ${pct(req(cur.b), 1)}。这份险买一篮子股票就能抵掉，市场不为它付钱。`
    : A >= .004 ? cur.a > 0 ? `${name}的预期收益 ${pct(req(cur.b) + cur.a, 1)}，按 β=${cur.b.toFixed(2)} 只该给 ${pct(req(cur.b), 1)}。悬在绳子上面的 ${pct(cur.a, 1)} 就是 α：同样躲不掉的风险，它给得多，说明现在价格偏低。`
      : `${name}掉到绳子下面 ${pct(A, 1)}。担着 β=${cur.b.toFixed(2)} 的风险，该拿 ${pct(req(cur.b), 1)}，只拿到 ${pct(req(cur.b) + cur.a, 1)}，说明现在价格偏高。`
    : cur.b < -.02 ? `β 是负的：大盘跌时它多半在涨，像一份保险。所以它的合理收益 ${pct(req(cur.b), 1)} 比无风险利率还低，人们愿意为此少拿一点。`
    : sel === 0 && total > .3 && cur.b < .4 ? `找矿股一年波动 ${pct(total, 0)}，颠得和券商差不多，合理收益却只有 ${pct(req(cur.b), 1)}。它的起伏大半来自地下有没有矿，跟大盘不相干，散开持有就抵掉了。`
    : cur.b < .1 ? `β 接近零，大盘涨跌都与它无关。哪怕它自己颠得厉害，合理收益也就跟无风险利率差不多。`
    : `${name}正好挂在绳子上：无风险利率 ${pct(rf, 1)}，加上 ${cur.b.toFixed(2)} 份市场溢价 ${pct(prem, 1)}，等于 ${pct(req(cur.b), 1)}。大盘多涨 10 个百分点，它平均多涨 ${(cur.b * 10).toFixed(0)} 个。${sel === 2 && Math.abs(total - .4) < .005 ? '旁边找矿股的波动也是 40%，点它一下，看该给多少。' : ''}`

  return <Lab>
    <div className="capm-pair">
      <Stage><Plot height={w => w < 370 ? 330 : 380} label="证券市场线">
        {(w, h) => { const x = scale(-.35, 2.2, 44, w - 12), y = scale(-.03, .21, h - 30, 12)
          return <>
            {[0, .05, .1, .15, .2].map(v => <g key={v}><line x1={x(-.35)} x2={w} y1={y(v)} y2={y(v)} className="capm-grid" /><text x={x(-.35) - 7} y={y(v) + 4} textAnchor="end">{pct(v, 0)}</text></g>)}
            {[0, 1, 2].map(v => <text key={v} x={x(v)} y={h - 9} textAnchor="middle">β={v}</text>)}
            <text x={x(-.35) + 6} y={22}>预期收益</text>
            <line x1={x(-.35)} y1={y(req(-.35))} x2={x(2.2)} y2={y(req(2.2))} className="capm-rope-edge" /><line x1={x(-.35)} y1={y(req(-.35))} x2={x(2.2)} y2={y(req(2.2))} className="capm-rope" />
            <circle cx={x(0)} cy={y(rf)} r={4.5} className="capm-post" /><text x={x(0) + 8} y={y(rf) + 19} className="halo">无风险</text>
            <circle cx={x(1)} cy={y(req(1))} r={4.5} className="capm-post" /><text x={x(1) + 4} y={y(req(1)) + 21} className="halo">市场</text>
            {shops.map((s, i) => Math.abs(s.a) > .0005 && <g key={i}><line x1={x(s.b)} x2={x(s.b)} y1={y(req(s.b))} y2={y(req(s.b) + s.a)} className={`capm-alpha ${s.a > 0 ? '' : 'neg'}`} /></g>)}
            {[...shops.keys()].sort((a, b) => +(a === sel) - +(b === sel)).map(i => { const s = shops[i], er = req(s.b) + s.a, up = s.a >= 0
              return <Grip key={i} x={x(s.b)} y={y(er)} label={`${NAMES[i]}，方向键左右改贝塔，上下改预期收益`} text={`β ${s.b.toFixed(2)}，预期收益 ${pct(er, 1)}，α ${pct(s.a, 1)}`} value={er} min={-.02} max={.2} onStart={() => { setSel(i); setNoisy(false) }} onDrag={p => drag(i, x.invert(p.x), y.invert(p.y))} onNudge={(dx, dy) => { setSel(i); setNoisy(false); patch(i, { b: clamp(+(s.b + dx * .05).toFixed(2), -.3, 2.1), a: clamp(+(s.a + dy * .005).toFixed(3), -.12, .12) }) }}>
                <path d="M-5,-15 h10 v4 h-10z M-5,11 h10 v4 h-10z" className="capm-cap" /><ellipse rx={15} ry={12} fill={`var(${HUES[i]})`} className={i === sel ? 'capm-lamp on' : 'capm-lamp'} /><path d="M-5,-11 Q-9,0 -5,11 M5,-11 Q9,0 5,11" className="capm-rib" />
                <text y={up ? -22 : 32} textAnchor="middle" className="hi halo">{NAMES[i]}{Math.abs(s.a) >= .0005 && i === sel ? ` α ${s.a > 0 ? '+' : '−'}${pct(Math.abs(s.a), 1)}` : ''}</text></Grip> })}
          </> }}
      </Plot></Stage>
      <Stage><Plot height={w => w < 370 ? 330 : 380} label={`${name}收益对市场收益的散点`}>
        {(w, h) => { const x = scale(-.42, .56, 12, w - 12), y = scale(-.95, 1.15, h - 12, 12), at = (m: number) => cur.a + cur.b * m, hx = .44
          return <>
            <line x1={0} x2={w} y1={y(0)} y2={y(0)} className="capm-axis" /><line x1={x(0)} x2={x(0)} y1={0} y2={h} className="capm-axis" />
            <text x={x(0) + 7} y={22}>{name}超额收益</text><text x={w - 8} y={y(0) + 19} textAnchor="end">市场超额收益</text>
            {pts.map(([m, r], i) => { const Y = y(clamp(r, -.94, 1.14)); return <g key={i}><line x1={x(m)} x2={x(m)} y1={y(at(m))} y2={Y} className="capm-noise" /><circle cx={x(m)} cy={Y} r={4.5} fill={`var(${HUES[sel]})`} className="capm-dot" /></g> })}
            <path d={linePath([[x(-.42), y(at(-.42))], [x(.56), y(at(.56))]])} className="capm-rope-edge" /><path d={linePath([[x(-.42), y(at(-.42))], [x(.56), y(at(.56))]])} className="capm-rope" />
            <Grip x={x(hx)} y={y(at(hx))} axis="y" label={`转动斜率：${name}的贝塔`} text={`β ${cur.b.toFixed(2)}`} value={cur.b} min={-.3} max={2.1} onStart={() => setNoisy(false)} onDrag={p => patch(sel, { b: clamp(Math.round((y.invert(p.y) - cur.a) / hx * 100) / 100, -.3, 2.1) })} onNudge={(dx, dy) => { setNoisy(false); patch(sel, { b: clamp(+(cur.b + .05 * (dx + dy)).toFixed(2), -.3, 2.1) }) }}><Bead /></Grip>
            <text x={x(hx) - 14} y={y(at(hx)) - 14} textAnchor="end" className="hi halo">斜率 β={cur.b.toFixed(2)}</text>
          </> }}
      </Plot></Stage>
    </div>
    <div className="lab-row"><Button disabled={settling || shops.every(s => s.a === 0)} onClick={() => { setNoisy(false); if (reducedMotion()) setShops(v => v.map(s => ({ ...s, a: 0 }))); else setSettling(true) }}>让市场动手</Button><Button quiet onClick={() => { setShops(HEAD); setSel(2); setRf(.02); setPrem(.06); setSettling(false); setNoisy(false) }}>重新挂灯</Button></div>
    <Controls>
      <Slider label={`${name}自己的杂音`} value={cur.s} min={0} max={.45} step={.01} onChange={v => { patch(sel, { s: v }); setNoisy(true) }} show={v => pct(v, 0)} />
      <Slider label="市场风险溢价" value={prem} min={0} max={.09} step={.005} onChange={v => { setNoisy(false); setPrem(v) }} show={v => pct(v, 1)} />
      <Slider label="无风险利率" value={rf} min={0} max={.05} step={.005} onChange={v => { setNoisy(false); setRf(v) }} show={v => pct(v, 1)} />
    </Controls>
    <Readouts><Readout label={`${name}的 β`} value={cur.b.toFixed(2)} /><Readout label="合理收益" value={pct(req(cur.b), 1)} /><Readout label="α" value={`${cur.a > .0005 ? '+' : cur.a < -.0005 ? '−' : ''}${pct(A, 1)}`} tone={cur.a > .0005 ? 'good' : cur.a < -.0005 ? 'bad' : undefined} /><Readout label="总波动率" value={pct(total, 0)} /><Readout label="波动里由大盘解释的" value={pct(r2, 0)} /></Readouts>
    <Say>{say}</Say>
    <p className="lab-note">三只股票和右图的四十个年头都是模拟的。右图每一点是一年，都减去了无风险利率；线到点的竖线是它自己的杂音。</p>
  </Lab>
}

import { useMemo, useState } from 'react'
import { Lab, Stage, Readouts, Readout, Say, Button, Grip, Bead, Plot, useSmooth, clamp, scale, linePath } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './dcf.css'

// 单位：亿元。和课文例题同一家公司：债 5 亿、现金 2 亿、1 亿股
const F = [1, 1.1, 1.2, 1.3, 1.4], NET = 3, R0 = .05, R1 = .15, G1 = .06, RIM = 34
const df = (r: number, t: number) => (1 + r) ** -t
function value(r: number, g: number) {
  const pv = F.map((f, i) => f * df(r, i + 1)), sum = pv.reduce((a, b) => a + b, 0), ok = r - g > 1e-9
  const tv = ok ? F[4] * (1 + g) / (r - g) : Infinity, ptv = ok ? tv * df(r, 5) : Infinity
  return { ok, pv, sum, tv, ptv, ev: sum + ptv, px: sum + ptv - NET }
}
/** 给定 g 和每股价，反解 WACC（价格随 WACC 单调下降） */
function solve(g: number, px: number) { let a = g + 1e-7, b = 5; if (value(b, g).px > px) return NaN; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (value(m, g).px > px) a = m; else b = m } return (a + b) / 2 }
const STOPS: [number, string][] = [[5, '--juan-light'], [9, '--silv'], [15, '--shilv'], [26, '--shiqing'], [48, '--touqing'], [90, '--zhusha']]
function tint(px: number) { if (px <= STOPS[0][0]) return `var(${STOPS[0][1]})`
  for (let i = 1; i < STOPS.length; i++) if (px < STOPS[i][0]) { const t = Math.log(px / STOPS[i - 1][0]) / Math.log(STOPS[i][0] / STOPS[i - 1][0]); return `color-mix(in srgb, var(${STOPS[i][1]}) ${(t * 100).toFixed(0)}%, var(${STOPS[i - 1][1]}))` }
  return 'var(--zhusha)' }
const p1 = (x: number) => pct(x, 1), yi = (x: number) => x >= 1000 ? '上千' : fmt(x, x >= 100 ? 0 : 2)

export default function Dcf() {
  const [r, setR] = useState(.1), [g, setG] = useState(.03)
  const v = value(r, g), sr = useSmooth(r, 14), sg = useSmooth(g, 14), u = value(sr, Math.min(sg, sr - .0012))
  const share = v.ok ? v.ptv / v.ev : 1, spread = r - g, less = value(r - .005, g)
  const go = (a: number, b: number) => { setR(clamp(Math.round(a * 1000) / 1000, R0, R1)); setG(clamp(Math.round(b * 1000) / 1000, 0, G1)) }
  const cells = useMemo(() => Array.from({ length: 240 }, (_, i) => { const cx = i % 20, cy = Math.floor(i / 20), q = value(R0 + (cx + .5) * .005, (cy + .5) * .005); return { cx, cy, fill: q.ok ? tint(q.px) : '' } }), [])
  const say = !v.ok ? `增长率 ${p1(g)} 追上了折现率 ${p1(r)}。公式假设公司永远这么长下去，每往后一年，折回来的钱都不比前一年少，加起来没有尽头。缸碎了，这个数不能用。没有公司能一直长得比资本成本还快。`
    : spread < .02 ? `WACC 只比增长率高 ${fmt(spread * 100, 1)} 个百分点，分母快没了，每股冲到 ${yi(v.px)} 元，终值占 ${pct(share, 0)}。这时候算出来的不是公司的价值，是你对两个小数点的信心。`
    : v.ev > RIM ? `今天的缸已经装不下了：企业价值 ${yi(v.ev)} 亿，${pct(share, 0)} 来自第 5 年以后。WACC 再少半个点，每股就从 ${yi(v.px)} 变成 ${less.ok ? yi(less.px) + ' 元' : '无解'}。`
    : `一桶桶抬回今天，路上越远漏得越多。五年现金流只剩 ${fmt(v.sum, 2)} 亿，终值还有 ${fmt(v.ptv, 2)} 亿，占 ${pct(share, 0)}。${less.ok ? `WACC 只要少半个点，每股就从 ${fmt(v.px, 2)} 变成 ${fmt(less.px, 2)} 元。` : ''}沿着金色虚线拖，每股价一分不变，可背后的假设完全不同。`

  return <Lab>
    <Stage><Plot height={w => w < 560 ? 300 : 316} label="未来的现金流一桶桶抬回今天">{(w, h) => {
      const nar = w < 560, base = h - 46, H = h - 96, VW = nar ? 66 : 132, bw = nar ? 21 : 42, unit = VW * H / RIM, vx = nar ? 14 : 34, jx = w - VW - (nar ? 10 : 34)
      const x = (i: number) => vx + VW + (jx - vx - VW) * (i + .5) / 5, hgt = (val: number, wid: number) => Math.min(val * unit / wid, 2000)
      const over = u.ev > RIM, ground = base + 1
      let acc = 0
      const cols = ['--touqing', '--shiqing', '--touqing', '--shiqing', '--touqing']
      return <>
        <path d={`M0,${ground}V${base - 60}Q${w * .1},${base - 130} ${w * .24},${base - 78}T${w * .5},${base - 92}T${w * .76},${base - 70}T${w},${base - 104}V${ground}Z`} className="dcf-hill" />
        <path d={`M0,${ground}H${w}V${h}H0Z`} className="dcf-ground" />
        {over && <path d={`M${vx - 22},${ground + 5}Q${vx + VW / 2},${ground - 7} ${vx + VW + clamp((u.ev - RIM) * 1.5, 14, nar ? 60 : 200)},${ground + 5}Z`} className="dcf-spill" />}
        <rect x={vx} y={base - H} width={VW} height={H} className="dcf-empty" />
        {u.pv.map((q, i) => { const hh = hgt(q, VW), y = base - hgt(acc, VW) - hh; acc += q; return <rect key={i} x={vx} y={y} width={VW} height={hh + .4} fill={`var(${cols[i]})`} /> })}
        <rect x={vx} y={base - hgt(u.ev, VW)} width={VW} height={hgt(u.ptv, VW)} className="dcf-tv" />
        {over && [0, 1].map(k => <path key={k} d={k ? `M${vx + VW},${base - H}q14,4 14,30V${ground}h-9V${base - H + 34}q0,-12 -5,-14z` : `M${vx},${base - H}q-14,4 -14,30V${ground}h9V${base - H + 34}q0,-12 5,-14z`} className="dcf-tv" />)}
        <path d={`M${vx - 7},${base - H - 4}h7V${base}h${VW}V${base - H - 4}h7`} className="dcf-vat" />
        {!v.ok && <path d={`M${vx + VW * .5},${base - H}l-9,34l16,26l-20,40l14,30l-9,${H - 130}M${vx + VW * .5 + 7},${base - H + 60}l22,18l6,30M${vx + VW * .5 - 13},${base - H + 100}l-18,16`} className="dcf-crack" />}
        <text x={vx + VW / 2} y={base + 20} textAnchor="middle" className="hi">今天</text><text x={vx + VW / 2} y={base + 38} textAnchor="middle" className="hi num">{v.ok ? `${yi(v.ev)} 亿` : '无解'}</text>
        <text x={vx + VW / 2} y={base - hgt(u.ev, VW) + Math.max(18, over ? hgt(u.ev, VW) - H + 24 : 18)} textAnchor="middle" className="dcf-ink num">{nar ? '' : '终值 '}{pct(share, 0)}</text>
        {F.map((f, i) => { const X = x(i), oh = hgt(f, bw), ph = hgt(u.pv[i], bw); return <g key={i}>
          <path d={`M${X - bw / 2 + 2},${base - oh - 3}Q${X},${base - oh - (nar ? 18 : 26)} ${X + bw / 2 - 2},${base - oh - 3}`} className="dcf-handle" /><rect x={X - bw / 2} y={base - oh} width={bw} height={oh} className="dcf-lost" /><rect x={X - bw / 2} y={base - ph} width={bw} height={ph} fill={`var(${cols[i]})`} /><rect x={X - bw / 2} y={base - oh} width={bw} height={oh} className="dcf-rim" />
          <text x={X} y={base + 20} textAnchor="middle">{nar ? i + 1 : `${i + 1} 年`}</text>{!nar && <text x={X} y={base + 38} textAnchor="middle" className="num">{fmt(f, 1)} → {fmt(v.pv[i], 2)}</text>}</g> })}
        {nar && <text x={x(2)} y={base + 38} textAnchor="middle">年末收到的现金流</text>}
        <rect x={jx} y={base - hgt(u.tv, VW)} width={VW} height={hgt(u.tv, VW)} className="dcf-lost" /><rect x={jx} y={base - hgt(u.ptv, VW)} width={VW} height={hgt(u.ptv, VW)} className="dcf-tv" /><rect x={jx} y={base - hgt(u.tv, VW)} width={VW} height={hgt(u.tv, VW)} className="dcf-rim" />
        <text x={jx + VW / 2} y={base + 20} textAnchor="middle" className="hi">{nar ? '5 年以后' : '5 年以后全部'}</text><text x={jx + VW / 2} y={base + 38} textAnchor="middle" className="hi num">{v.ok ? nar ? `${yi(v.ptv)}` : `${yi(v.tv)} → ${yi(v.ptv)}` : '无穷大'}</text>
        {v.ok && hgt(u.tv, VW) - hgt(u.ptv, VW) > 18 && hgt(u.tv, VW) < H + 40 && <text x={jx + VW / 2} y={base - hgt(u.tv, VW) + 15} textAnchor="middle">折掉的</text>}
        <text x={w / 2} y={24} textAnchor="middle" className="halo">{nar ? '面积就是钱数' : '桶的面积就是钱数（亿元），空的那截是折掉的'}</text>
      </> }}</Plot></Stage>
    <Stage><Plot height={w => w < 560 ? 290 : 320} label="敏感性图：横向折现率，纵向永续增长率，颜色是每股价值" onClick={e => { const el = e.currentTarget, b = el.getBoundingClientRect(), nar = b.width < 560, L = nar ? 40 : 58; if ((e.target as Element).closest('.lab-grip')) return; go(R0 + (e.clientX - b.left - L) / (b.width - L - 14) * (R1 - R0), G1 - (e.clientY - b.top - 34) / (b.height - 34 - 34) * G1) }}>{(w, h) => {
      const nar = w < 560, L = nar ? 40 : 58, x = scale(R0, R1, L, w - 14), y = scale(0, G1, h - 34, 34), cw = (x(R1) - L) / 20, ch = (y(0) - y(G1)) / 12
      const iso = (px: number) => linePath(Array.from({ length: 41 }, (_, i) => { const gg = i / 40 * G1; return [solve(gg, px), gg] as const }).filter(([a]) => a >= R0 && a <= R1).map(([a, b]) => [x(a), y(b)] as const))
      return <>
        <defs><pattern id="dcf-void" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" className="dcf-voidbg" /><path d="M0 0V8" className="dcf-voidln" /></pattern></defs>
        {cells.map((c, i) => <rect key={i} x={x(R0 + c.cx * .005)} y={y((c.cy + 1) * .005)} width={cw + .5} height={ch + .5} fill={c.fill || 'url(#dcf-void)'} />)}
        {[10, 20, 40, 80].map(q => { const d = iso(q), gg = q === 10 ? .008 : q === 20 ? .016 : q === 40 ? .026 : .034, a = solve(gg, q); return <g key={q}><path d={d} className="dcf-iso" />{a > R0 && a < R1 && <text x={x(a)} y={y(gg) + 4} textAnchor="middle" className="dcf-isot num">{q}{nar ? '' : ' 元'}</text>}</g> })}
        <path d={`M${x(R0)},${y(R0)}L${x(G1)},${y(G1)}`} className="dcf-wall" />
        {v.ok && <path d={iso(v.px)} className="dcf-same" />}
        {[.05, .07, .09, .11, .13, .15].map(t => <text key={t} x={x(t)} y={h - 13} textAnchor={t === .15 ? 'end' : 'middle'} className="num">{pct(t, 0)}</text>)}
        {[0, .02, .04, .06].map(t => <text key={t} x={L - 7} y={y(t) + 5} textAnchor="end" className="num">{pct(t, 0)}</text>)}
        <text x={8} y={21}>永续增长率 g</text><text x={w - 14} y={21} textAnchor="end">横轴 WACC，颜色是每股价值</text>
        <Grip x={x(r)} y={y(g)} label="WACC 和永续增长率" text={`WACC ${p1(r)}，g ${p1(g)}，每股 ${v.ok ? yi(v.px) + ' 元' : '无解'}`} value={r * 100} min={R0 * 100} max={R1 * 100} onDrag={p => go(x.invert(p.x), y.invert(p.y))} onNudge={(a, b) => go(r + a * .001, g + b * .001)}><Bead r={12} /></Grip>
        <text x={clamp(x(r), L + 70, w - 84)} y={y(g) + (g > .045 ? 34 : -22)} textAnchor="middle" className="dcf-tag num">{p1(r)} / {p1(g)}，{v.ok ? `${yi(v.px)} 元` : '无解'}</text>
      </> }}</Plot></Stage>
    <Readouts>
      <Readout label="企业价值" value={v.ok ? `${yi(v.ev)} 亿` : '无解'} /><Readout label="终值占多少" value={v.ok ? pct(share, 0) : '全部'} tone={share > .85 ? 'bad' : undefined} />
      <Readout label="减净债务 3 亿，除以 1 亿股" value={v.ok ? `每股 ${yi(v.px)} 元` : '无解'} tone={v.ok ? undefined : 'bad'} /><Readout label="WACC 与 g 的差（终值的分母）" value={`${spread < -1e-9 ? '−' : ''}${fmt(Math.abs(spread) * 100, 1)} 个点`} tone={spread < .02 ? 'bad' : undefined} />
    </Readouts>
    <Say>{say}</Say>
    <div className="lab-row"><Button quiet onClick={() => go(.1, .03)}>回到例题</Button><Button quiet onClick={() => go(.1, .04)}>g 加 1 个点</Button><Button quiet onClick={() => go(.06, .05)}>走到悬崖边</Button></div>
  </Lab>
}

import { useState } from 'react'
import { Lab, Stage, Controls, Readouts, Readout, Say, Slider, Button, Grip, Plot, useSmooth, clamp, scale } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './tvm.css'

const T = 20, A = 10000
const yuan = (x: number) => `${fmt(x, 0)} 元`
const day = (t: number) => t === 0 ? '今天' : `第 ${t} 年`

export default function Tvm() {
  const [rp, setRp] = useState(4), [amt, setAmt] = useState(11000), [home, setHome] = useState(3)
  const [ta, setTa] = useState(0), [tb, setTb] = useState(3)
  const r = rp / 100, g = 1 + r
  const va = A * g ** ta, vb = amt * g ** (tb - home), same = ta === tb
  const sr = useSmooth(r, 12), sa = useSmooth(ta, 16), sb = useSmooth(tb, 16)
  const even = (amt / A) ** (1 / home) - 1
  const level = Math.abs(vb - va) / va < .004
  const tilt = useSmooth(same ? (level ? 0 : clamp((vb - va) / Math.max(va, vb) * 60, -15, 15)) : 0, 7)
  const together = (t: number) => { setTa(t); setTb(t) }

  const say = !same
    ? (tb !== home || ta !== 0)
      ? `甲在${day(ta)}值 ${yuan(va)}，乙在${day(tb)}值 ${yuan(vb)}。两笔钱还隔着 ${Math.abs(ta - tb)} 年，这两个数不能直接比大小。把它们拖到同一天。`
      : `乙的票面多 ${yuan(amt - A)}，可它要等到第 ${home} 年才到手。拖动铜钱：顺流一年乘 ${fmt(g, 3)}，逆流一年除以 ${fmt(g, 3)}。`
    : level ? `秤平了。年利率 ${rp.toFixed(1)}% 的时候，今天的 ${yuan(A)}和第 ${home} 年的 ${yuan(amt)}是一回事。一起搬到哪一天，秤都是平的。`
    : `都到了${day(ta)}，可以比了：${va > vb ? '甲' : '乙'}多 ${yuan(Math.abs(va - vb))}。换一天再称，数字会变，谁重谁轻不会变。${rp / 100 < even ? '乙等得起，是因为利率低。把利率往上调，找到让秤平的那一点。' : '利率高，乙等的这几年代价就大。把利率往下调，找到让秤平的那一点。'}`

  return <Lab>
    <Stage><Plot height={w => w < 560 ? 440 : 460} label="时间之河，左边是今天，右边是二十年后">{(w, h) => {
      const nar = w < 560, k = nar ? .8 : 1, x = scale(0, T, nar ? 34 : 60, w - (nar ? 42 : 80))
      const cy = (px: number) => 272 + Math.sin(px / w * Math.PI * 2.1 + .5) * (nar ? 12 : 20)
      const hw = (px: number) => { const t = clamp(x.invert(px), -3, T + 3); return (nar ? 62 : 82) * (1 + sr) ** (t - T) }
      const xs = Array.from({ length: 49 }, (_, i) => i / 48 * w)
      const edge = (f: number) => xs.map((p, i) => `${i ? 'L' : 'M'}${p.toFixed(1)},${(cy(p) + hw(p) * f).toFixed(1)}`).join('')
      const river = edge(-1) + [...xs].reverse().map(p => `L${p.toFixed(1)},${(cy(p) + hw(p)).toFixed(1)}`).join('') + 'Z'
      const rad = (v: number) => 17 * k * Math.sqrt(v / A)
      const cva = A * (1 + sr) ** sa, cvb = amt * (1 + sr) ** (sb - home)
      const ra = rad(cva), rb = rad(cvb), xa = x(sa), xb = x(sb), ya = cy(xa) - ra - 2, yb = cy(xb) + rb + 2
      const bx = clamp(same ? x((sa + sb) / 2) : w / 2, nar ? 104 : 120, w - (nar ? 104 : 120)), arm = nar ? 58 : 72, by = 44
      const rd = tilt * Math.PI / 180, L = { x: bx - arm * Math.cos(rd), y: by - arm * Math.sin(rd) }, R = { x: bx + arm * Math.cos(rd), y: by + arm * Math.sin(rd) }
      const pan = (p: { x: number; y: number }, v: number, c: string, name: string) => <g>
        <path d={`M${p.x},${p.y}l-20,42h40z`} className="tvm-string" /><path d={`M${p.x - 25},${p.y + 42}h50q-6,12 -25,12t-25,-12z`} className="tvm-pan" />
        {same && <><circle cx={p.x} cy={p.y + 42 - Math.min(16, rad(v) * .6)} r={Math.min(16, rad(v) * .6)} className={c} /><text x={p.x} y={p.y + 72} textAnchor="middle" className="hi halo num">{name} {yuan(v)}</text></>}</g>
      const coin = (rr: number, c: string, name: string) => <><circle r={rr} className={c} /><circle r={rr * .84} className="tvm-rim" /><rect x={-rr * .26} y={-rr * .26} width={rr * .52} height={rr * .52} className="tvm-hole" /><text y={-rr * .4} textAnchor="middle" className="tvm-char" style={{ fontSize: Math.max(9, rr * .42) }}>{name}</text></>
      const lab = (px: number) => clamp(px, 38, w - 40)
      return <>
        <path d={`M0,190Q${w * .1},150 ${w * .2},182T${w * .42},172T${w * .66},186T${w * .86},160T${w},178V${h}H0Z`} className="tvm-land" />
        <path d={`M0,${h}V392Q${w * .16},362 ${w * .34},386T${w * .7},388T${w},372V${h}Z`} className="tvm-land near" />
        <path d={river} className="tvm-river" />
        <path d={edge(-1)} className="tvm-bank" /><path d={edge(1)} className="tvm-bank" />
        {[-.72, -.36, .05, .42, .76].map((f, i) => <path key={f} d={edge(f)} className="tvm-flow" style={{ animationDuration: `${(rp ? 26 / rp : 0) + i * .13}s`, animationPlayState: rp ? 'running' : 'paused' }} />)}
        {[0, 5, 10, 15, 20].map(t => <g key={t}><path d={`M${x(t)},${h - 34}v8`} className="tvm-tick" /><text x={x(t)} y={h - 10} textAnchor="middle" className="num hi">{t === 0 ? '今天' : `${t} 年`}</text></g>)}
        <path d={`M${x(0)},${h - 34}H${x(T)}`} className="tvm-tick" />
        <path d={`M${bx},${by - 18}V${by}M${L.x},${L.y}L${R.x},${R.y}`} className={`tvm-beam ${same ? '' : 'off'}`} />
        <g className={same ? '' : 'tvm-off'}>{pan(L, va, 'tvm-a', '甲')}{pan(R, vb, 'tvm-b', '乙')}</g>
        {!same && <text x={bx} y={by + 74} textAnchor="middle" className="halo">不在同一天，没法称</text>}
        {same && <path d={`M${x(sa)},${by + 84}V${h - 34}`} className="tvm-ferry" />}
        {ta !== 0 && <circle cx={x(0)} cy={cy(x(0)) - 17 * k - 2} r={17 * k} className="tvm-ghost" />}
        {tb !== home && <circle cx={x(home)} cy={cy(x(home)) + rad(amt) + 2} r={rad(amt)} className="tvm-ghost" />}
        <text x={lab(xa)} y={ya - ra - 8} textAnchor="middle" className="hi halo num">{yuan(va)}</text>
        <text x={lab(xb)} y={yb + rb + 20} textAnchor="middle" className="hi halo num">{yuan(vb)}</text>
        <Grip x={xa} y={ya} hit={Math.max(22, ra)} axis="x" label="甲：今天的一笔钱，现在搬到" text={`${day(ta)}，值 ${yuan(va)}`} value={ta} min={0} max={T} onDrag={p => setTa(clamp(Math.round(x.invert(p.x)), 0, T))} onNudge={(a, b) => setTa(t => clamp(t + a + b, 0, T))}>{coin(ra, 'tvm-a', '甲')}</Grip>
        <Grip x={xb} y={yb} hit={Math.max(22, rb)} axis="x" label="乙：以后的一笔钱，现在搬到" text={`${day(tb)}，值 ${yuan(vb)}`} value={tb} min={0} max={T} onDrag={p => setTb(clamp(Math.round(x.invert(p.x)), 0, T))} onNudge={(a, b) => setTb(t => clamp(t + a + b, 0, T))}>{coin(rb, 'tvm-b', '乙')}</Grip>
      </> }}</Plot></Stage>
    <Controls>
      <Slider label="年利率（河水流多快）" value={rp} min={0} max={10} step={.1} onChange={setRp} show={v => `${v.toFixed(1)}%`} />
      <Slider label="乙的票面" value={amt} min={10000} max={30000} step={500} onChange={setAmt} show={yuan} />
      <Slider label="乙哪年到手" value={home} min={1} max={T} onChange={v => { setHome(v); if (tb === home) setTb(v) }} show={v => `第 ${v} 年`} />
    </Controls>
    <div className="lab-row"><Button onClick={() => together(0)}>都搬回今天</Button><Button quiet onClick={() => together(T)}>都送到第 {T} 年</Button><Button quiet onClick={() => { setTa(0); setTb(home) }}>放回原处</Button></div>
    <Readouts>
      <Readout label="甲的现值" value={yuan(A)} /><Readout label={`乙的现值（除以 ${fmt(g, 3)} 的 ${home} 次方）`} value={yuan(amt / g ** home)} tone={level ? 'good' : undefined} />
      <Readout label={`等 ${home} 年打的折`} value={pct(1 - g ** -home, 1)} />
    </Readouts>
    <Say>{say}</Say>
  </Lab>
}

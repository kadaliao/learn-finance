import { useMemo, useRef, useState } from 'react'
import { rng } from '../lib/rng.ts'
import { pct } from '../lib/fmt.ts'
import { Button, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Segmented, Slider, Stage, clamp, ink, linePath, reducedMotion, scale, useFrame, useSmooth } from './kit.tsx'
import './diversification.css'

/* 每条船的起伏 = 30% ×（√ρ·共同的浪 + √(1−ρ)·自己的浪），两种浪方差都是 1，所以任意两船的相关系数正好是 ρ */
const SIG = .3, MAX = 40
type Wave = { f: number; p: number }[]
const makeWave = (r: ReturnType<typeof rng>): Wave => Array.from({ length: 3 }, () => ({ f: 1 + 2.2 * r.next(), p: 6.283 * r.next() }))
const at = (w: Wave, t: number) => w.reduce((s, c) => s + Math.sin(c.f * t + c.p), 0) * Math.sqrt(2 / 3)
const sdOf = (n: number, rho: number) => SIG * Math.sqrt(rho + (1 - rho) / n)

export default function Diversification() {
  const [n, setN] = useState(20), [rho, setRho] = useState(.3), [mode, setMode] = useState<'free' | 'tied'>('free')
  const [seen, setSeen] = useState(false), [moving, setMoving] = useState(() => !reducedMotion()), [t, setT] = useState(2.4), [shock, setShock] = useState(9)
  const idle = useRef(0)
  const waves = useMemo(() => { const r = rng(20); return { common: makeWave(r), own: Array.from({ length: MAX }, () => makeWave(r)) } }, [])
  /* 没人动它时，二十秒后自己停下来 */
  useFrame(dt => { idle.current += dt; setT(v => v + dt); setShock(s => s + dt); if (idle.current > 20) setMoving(false) }, seen && moving)
  const poke = () => { idle.current = 0; if (!reducedMotion()) setMoving(true) }
  const changeN = (v: number) => { setN(clamp(Math.round(v), 1, MAX)); poke() }, changeRho = (v: number) => { setRho(clamp(Math.round(v * 100) / 100, 0, 1)); poke() }
  const tie = useSmooth(mode === 'tied' ? 1 : 0, 6)

  const swell = shock < 4 ? -3.2 * Math.sin(Math.PI * shock / 4) ** 2 : 0
  const common = at(waves.common, t) + swell
  const boats = waves.own.slice(0, n).map(o => Math.sqrt(rho) * common + Math.sqrt(1 - rho) * at(o, t))
  const mean = boats.reduce((a, b) => a + b, 0) / n
  const sd = sdOf(n, rho), floor = SIG * Math.sqrt(rho)
  const drained = n > 1 && rho < 1 ? (SIG - sd) / (SIG - floor) : 0

  const say = shock < 4 && moving ? (rho > .05 ? `大浪来了，${mode === 'tied' ? '整支船队' : '每条船'}一起往下沉。这是大家共有的那份风险，船再多、索再牢也躲不掉。《三国演义》里曹操把船连成一片，平日果然稳当，碰上一把火就一起烧了。` : '浪来了，可是相关性几乎是零，船与船之间没有共同的命运，各自照旧。现实里很少有这种好事。')
    : n === 1 ? `只有一条船，它颠多少你就颠多少：${pct(SIG, 0)}。再添一条试试，点一下江面也行。`
    : rho >= .95 ? `相关性 ${rho.toFixed(2)}，所有船几乎踩着同一个浪头起落。${n} 条船和一条船没有差别，绑了也白绑。`
    : rho <= .02 ? `各船毫不相干，江底落到了零。${n} 条船的起伏是 30% 除以 √${n}，等于 ${pct(sd, 1)}，加船就能一直往下降。`
    : n >= 30 && floor > .1 ? `已经 ${n} 条了，起伏还有 ${pct(sd, 1)}。石头河床在 ${pct(floor, 1)}，再加船也只是磨掉最后一点水。想压到 10% 以下，只能去找更不相干的船：把河床往下拖。`
    : n >= 12 ? `${n} 条船，能分散掉的水已经排走 ${pct(drained, 0)}。往后每多一条，好处越来越薄，因为剩下的多半是大家一起颠的那份。`
    : `${n} 条船绑在一起，起伏从 ${pct(SIG, 0)} 降到 ${pct(sd, 1)}。你上浪时我在浪谷，互相抵掉了。金色浮标跟的就是船队的平均高度。`

  return <Lab>
    <div className="lab-row"><Segmented label="船怎么走" value={mode} options={[{ id: 'free', text: '各漂各的' }, { id: 'tied', text: '铁索连环' }]} onChange={v => { setMode(v); poke() }} />
      <Button quiet onClick={() => { poke(); setShock(reducedMotion() ? 2 : 0) }}>掀一个大浪</Button>
      <Button quiet onClick={() => { idle.current = 0; if (reducedMotion()) { setT(v => v + .7); setShock(9) } else setMoving(m => !m) }}>{moving ? '停住' : reducedMotion() ? '往后走一步' : '让江水动起来'}</Button></div>
    <Stage>
      <Plot height={w => w < 520 ? 250 : 270} label="江上的船队" onView={setSeen} onClick={() => changeN(n + 1)} style={{ cursor: 'copy' }}
        draw={(g, w, h) => {
          const gw = gaugeW(w), W = w - gw, amp = w < 520 ? 11 : 14
          g.fillStyle = ink('--juan-light'); g.fillRect(0, 0, W, h)
          hills(g, W, 62, 34, '--silv', 1.3); hills(g, W, 74, 24, '--shilv', 4.1)
          const rows = Math.ceil(n / 10), per = Math.ceil(n / rows), y0 = 104, dy = rows > 1 ? (h - 40 - y0) / (rows - 1) : 0
          g.fillStyle = ink('--shiqing'); g.fillRect(0, 76, W, h)
          for (let r = 0; r < rows; r++) {
            const ry = rows > 1 ? y0 + dy * r : 168, cnt = Math.min(per, n - per * r), gap = W / per, s = clamp(gap / 62, .5, 1.25) * (rows > 1 ? .8 + .2 * r / (rows - 1) : 1.1)
            const X = (i: number) => (i + .5 + (per - cnt) / 2) * gap, Y = (i: number) => { const b = boats[per * r + i]; return ry - amp * (b + (mean - b) * tie) }
            // 每条船脚下的水跟着船走，水面就是起伏本身
            g.beginPath(); g.moveTo(0, h); g.lineTo(0, Y(0) + 5)
            for (let i = 0; i < cnt; i++) { const x = X(i), px = i ? X(i - 1) : 0, py = Y(Math.max(0, i - 1)) + 5, y = Y(i) + 5, m = (px + x) / 2; g.bezierCurveTo(m, py, m, y, x, y) }
            g.lineTo(W, Y(cnt - 1) + 5); g.lineTo(W, h); g.closePath()
            g.globalAlpha = 1; g.fillStyle = mix('--shiqing', '--touqing', (r + 1) / (rows + 1)); g.fill(); g.strokeStyle = ink('--silv'); g.globalAlpha = .55; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1
            if (tie > .02 && cnt > 1) { g.globalAlpha = tie; g.strokeStyle = ink('--nijin'); g.lineWidth = 3; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(X(0), Y(0) - 2 * s); for (let i = 1; i < cnt; i++) g.lineTo(X(i), Y(i) - 2 * s); g.stroke(); g.setLineDash([]); g.globalAlpha = 1 }
            for (let i = 0; i < cnt; i++) boat(g, X(i), Y(i), s, per * r + i, (Y(Math.min(cnt - 1, i + 1)) - Y(Math.max(0, i - 1))) / (gap * 6))
          }
          g.fillStyle = ink('--yuebai-hi'); g.fillRect(W, 0, gw, h)
        }}>
        {(w, h) => { const gw = gaugeW(w), W = w - gw, k = (h - 74) / 6, cy = 28 + (h - 62) / 2
          const G = ({ x, v, s, name, gold }: { x: number; v: number; s: number; name: string; gold?: boolean }) => <g transform={`translate(${x},${cy})`}>
            <rect x={-9} y={-k * s} width={18} height={2 * k * s} className={gold ? 'diversification-range gold' : 'diversification-range'} /><line y1={-3 * k} y2={3 * k} className="diversification-pole" />
            <circle cy={-k * clamp(v, -3, 3)} r={8} className={gold ? 'diversification-buoy gold' : 'diversification-buoy'} />
            <text y={-3 * k - 10} textAnchor="middle">{name}</text><text y={3 * k + 20} textAnchor="middle" className="hi">±{(s * SIG * 100).toFixed(0)}%</text></g>
          return <g pointerEvents="none"><G x={W + gw * .27} v={boats[0]} s={1} name="单船" /><G x={W + gw * .73} v={mean} s={sd / SIG} name="船队" gold /></g> }}
      </Plot>
    </Stage>
    <Stage>
      <Plot height={w => w < 520 ? 250 : 260} label="船数与起伏">
        {(w, h) => { const x = scale(0, Math.log(MAX), 46, w - 22), y = scale(0, .34, h - 30, 16)
          const ns = Array.from({ length: 79 }, (_, i) => Math.exp(Math.log(MAX) * i / 78)), curve = ns.map(v => [x(Math.log(v)), y(sdOf(v, rho))] as const)
          const X1 = x(Math.log(MAX)), X0 = x(0), fy = y(floor)
          return <>
            <path d={`${linePath(curve)}L${X1},${Math.min(fy + 8, h - 30)}L${X0},${Math.min(fy + 8, h - 30)}Z`} className="diversification-water" />
            <path d={`M${X0},${fy}${Array.from({ length: 24 }, (_, i) => `L${(X0 + (X1 - X0) * (i + 1) / 24).toFixed(1)},${(fy + (i < 23 ? Math.min(6, Math.max(0, h - 30 - fy)) * Math.abs(Math.sin(i * 2.3)) : 0)).toFixed(1)}`).join('')}L${X1},${h - 30}L${X0},${h - 30}Z`} className="diversification-bed" />
            {[0, .1, .2, .3].map(v => <g key={v}><line x1={X0} x2={X1} y1={y(v)} y2={y(v)} className="diversification-grid" /><text x={X0 - 8} y={y(v) + 4} textAnchor="end">{pct(v, 0)}</text></g>)}
            {(w < 420 ? [1, 2, 5, 10, 40] : [1, 2, 5, 10, 20, 40]).map(v => <text key={v} x={x(Math.log(v))} y={h - 9} textAnchor={v === 40 ? 'end' : 'middle'}>{v} 条</text>)}
            <path d={linePath(curve)} className="diversification-curve" />
            {floor > .045 && <text x={X0 + 32} y={Math.min(fy + 26, h - 38)} className="diversification-onrock">系统风险，加船也减不掉</text>}
            <text x={X0 + 32} y={Math.min(fy - 10, y(.03))} className="diversification-onwater" opacity={SIG - floor > .07 ? 1 : 0}>{w < 520 ? '会被抵掉的' : '各船自己的风险，会被抵掉'}</text>
            <Grip x={X0 + 12} y={fy} axis="y" label="河床高低：相关性" text={`相关系数 ${rho.toFixed(2)}`} value={rho} min={0} max={1} onDrag={p => changeRho((clamp(y.invert(p.y), 0, SIG) / SIG) ** 2)} onNudge={(dx, dy) => changeRho(rho + .01 * (dx + dy))} />
            <Grip x={x(Math.log(n))} y={y(sd)} axis="x" label="船数" text={`${n} 条船`} value={n} min={1} max={MAX} onDrag={p => changeN(Math.exp(x.invert(p.x)))} onNudge={(dx, dy) => changeN(n + dx + dy)}>
              <path d="M-15,-2 L15,-2 L9,8 L-9,8Z" className="diversification-hull" /><path d="M-1,-4 L-1,-24 L12,-7Z" className="diversification-sail" /></Grip>
          </> }}
      </Plot>
    </Stage>
    <Controls>
      <Slider label="船数" value={n} min={1} max={MAX} onChange={changeN} show={v => `${v} 条`} />
      <Slider label="两两相关系数 ρ" value={rho} min={0} max={1} step={.01} onChange={changeRho} show={v => v.toFixed(2)} />
    </Controls>
    <Readouts>
      <Readout label="单船的波动率" value={pct(SIG, 0)} /><Readout label="船队的波动率" value={pct(sd, 1)} tone={sd < .1 ? 'good' : undefined} /><Readout label="河床：再多船也降不下去的" value={pct(floor, 1)} />
    </Readouts>
    <Say>{say}</Say>
  </Lab>
}
const gaugeW = (w: number) => w < 520 ? 104 : 160
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, k: number) => { const p = rgb(ink(a)), q = rgb(ink(b)); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})` }
function hills(g: CanvasRenderingContext2D, W: number, base: number, amp: number, color: string, ph: number) {
  g.fillStyle = ink(color); g.beginPath(); g.moveTo(0, 90)
  for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, base - amp * Math.max(0, .55 * Math.sin(x / 71 + ph) + .45 * Math.sin(x / 29 + ph * 2)))
  g.lineTo(W, 90); g.fill()
}
function boat(g: CanvasRenderingContext2D, x: number, y: number, s: number, i: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(clamp(rot, -.25, .25)); g.scale(s, s)
  g.fillStyle = ink('--mo'); g.beginPath(); g.moveTo(-21, -4); g.quadraticCurveTo(0, 2, 21, -5); g.lineTo(14, 7); g.lineTo(-14, 7); g.closePath(); g.fill()
  g.strokeStyle = ink('--mo'); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-1, -34); g.stroke()
  g.fillStyle = ink(['--yuebai-hi', '--juan-light', '--nijin'][i % 3]); g.beginPath(); g.moveTo(1, -33); g.quadraticCurveTo(17, -22, 14, -7); g.lineTo(1, -7); g.closePath(); g.fill()
  g.lineWidth = .8; g.beginPath(); for (const v of [-26, -20, -14]) { g.moveTo(1, v); g.lineTo(14, v + 3) } g.stroke()
  g.restore()
}

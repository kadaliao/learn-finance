import { useEffect, useRef, useState } from 'react'
import { Lab, Stage, Controls, Readouts, Readout, Say, Slider, Button, Grip, Plot, useSmooth, useFrame, reducedMotion, clamp, scale } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './compound.css'

// 本金 1 万元，全部以「万元」计
const MAX = 50
const simple = (r: number, n: number) => 1 + r * n
const comp = (r: number, n: number) => (1 + r) ** n
const capFor = (total: number) => 2 ** Math.max(1, Math.ceil(Math.log2(total * 1.03)))
const wan = (x: number) => `${fmt(x, x >= 100 ? 1 : 2)} 万`

export default function Compound() {
  const [n, setN] = useState(20), [rp, setRp] = useState(8), [play, setPlay] = useState(false), [pour, setPour] = useState(false)
  const r = rp / 100, clock = useRef(0), prev = useRef(n)
  useFrame(dt => { clock.current += dt * 9; const y = Math.min(MAX, Math.floor(clock.current)); setN(y); if (y >= MAX) setPlay(false) }, play)
  useEffect(() => { const up = n > prev.current; prev.current = n; if (!up || reducedMotion()) return; setPour(true); const t = setTimeout(() => setPour(false), 420); return () => clearTimeout(t) }, [n])
  const go = (v: number) => { setPlay(false); setN(clamp(Math.round(v), 0, MAX)) }

  const ny = useSmooth(n, 9), rs = useSmooth(r, 12)
  const S = simple(rs, ny), C = comp(rs, ny), cap = useSmooth(capFor(comp(r, n)), 5)
  const double = Math.log(2) / Math.log(1 + r)
  const inc = [r, comp(r, n) - comp(r, Math.max(0, n - 1))]
  const gold = comp(r, n) - simple(r, n), beat = comp(r, n) > 2 * simple(r, n)
  let cross = 1; while (cross < 400 && comp(r, cross) <= 2 * simple(r, cross)) cross++

  const say = n === 0 ? '两池都只有 1 万元本金。拖动下面那枚钱，让年头走起来。'
    : n === 1 ? `第一年两池一样高，都进了 ${fmt(r * 1e4, 0)} 元。利息刚到手，还没来得及再生利息。`
    : beat ? `金色是利息生出来的利息，现在有 ${wan(gold)}，已经超过下面的本金加单利利息。单利池每年还是进 ${fmt(r * 1e4, 0)} 元，复利池光第 ${n} 年就进了 ${fmt(inc[1] * 1e4, 0)} 元。`
    : `单利只认本金，每年都进 ${fmt(r * 1e4, 0)} 元。复利连池里的利息一起算，第 ${n} 年进了 ${fmt(inc[1] * 1e4, 0)} 元。${cross <= MAX ? '金色总有一年会比下面两层加起来还厚，拖着找找是哪一年。' : '这个利率下，五十年也等不到金色盖过下面两层，把利率抬高试试。'}`

  return <Lab>
    <Stage><Plot height={w => w < 560 ? 420 : 460} label="单利池与复利池">{(w, h) => {
  const narrow = w < 560, gap = narrow ? 46 : 92, side = narrow ? 14 : 34, wall = narrow ? 9 : 14
  const top = 62, bot = h - 122, pw = (w - gap - side * 2) / 2
  const Y = (v: number) => bot - v / cap * (bot - top)
  const xs = [side, side + pw + gap]
  const tx = scale(0, MAX, side + 14, w - side - 14), ty = h - 46
  const flags: number[] = []
  for (let t = double; t <= MAX; t += double) flags.push(t)
  const marks: number[] = []
  for (let m = 1; m <= cap * 1.01; m *= 2) if (Y(m) >= top - 2) marks.push(m)
  const shown = marks.filter((m, i) => i === marks.length - 1 || Y(m) - Y(marks[i + 1]) > 17)
  const px = (bot - top) / cap
  const lines = (from: number, f: (i: number) => number) => { const o: number[] = []; let last = Y(from); for (let i = 1; i < ny; i++) { const y = Y(from + f(i)); if (last - y > 3) { o.push(y); last = y } } return o }
  const layer = (x: number, a: number, b: number, cls: string, label: string) => { const y0 = Y(a), y1 = Y(b), hh = Math.max(0, y0 - y1)
    return <g><rect x={x} y={y1} width={pw} height={hh} className={cls} />{hh > 21 && <text x={x + pw / 2} y={(y0 + y1) / 2 + 5} textAnchor="middle" className={`compound-t ${cls}-t`}>{label}</text>}</g> }
      return <>
      <defs><pattern id="compound-stone" width="34" height="22" patternUnits="userSpaceOnUse"><rect width="34" height="22" className="compound-stone" /><path d="M0 .5H34M0 11.5H34M8 0V11M25 11V22" className="compound-mortar" /></pattern></defs>
      {xs.map((x, i) => <g key={i}>
        <text x={x + pw / 2} y={24} textAnchor="middle" className="compound-name">{i ? '复利池' : '单利池'}</text>
        <path d={`M${x - wall},${top - 12}H${x}V${bot}H${x + pw}V${top - 12}H${x + pw + wall}V${bot + wall}H${x - wall}Z`} fill="url(#compound-stone)" className="compound-wall" />
        {layer(x, 0, 1, 'compound-p', '本金 1 万')}
        {layer(x, 1, S, 'compound-s', narrow ? `利息 ${wan(S - 1)}` : `本金的利息 ${wan(S - 1)}`)}
        {i === 1 && layer(x, S, C, 'compound-c', narrow ? `利滚利 ${wan(C - S)}` : `利息的利息 ${wan(C - S)}`)}
        {lines(1, k => rs * k).map(y => <path key={y} d={`M${x},${y}h${pw}`} className="compound-year" />)}
        {i === 1 && lines(S, k => comp(rs, k) - simple(rs, k)).map(y => <path key={y} d={`M${x},${y}h${pw}`} className="compound-year dark" />)}
        <path d={`M${x},${Y(i ? C : S)}${Array.from({ length: 8 }, (_, k) => `q${pw / 32},${k % 2 ? 3 : -3} ${pw / 16},0t${pw / 16},0`).join('')}`} className="compound-surface" />
        <path d={`M${x - wall - 5},${top - 20}h${wall + (narrow ? 30 : 42)}`} className="compound-spout" />
        {pour && <path d={`M${x + (narrow ? 28 : 40)},${top - 20}q8,0 8,14V${Y(i ? C : S)}`} className="compound-pour" style={{ strokeWidth: clamp(inc[i] * px, 2, 22) }} />}
      </g>)}
      <path d={`M${xs[0] + pw},${Y(S)}H${xs[1] + pw}`} className="compound-level" />
      {shown.map(m => <text key={m} x={w / 2} y={Y(m) + 5} textAnchor="middle" className="num">{fmt(m, 0)}{narrow ? '万' : ' 万'}</text>)}
      <path d={`M${tx(0)},${ty}H${tx(MAX)}`} className="compound-axis" /><path d={`M${tx(0)},${ty}H${tx(ny)}`} className="compound-axis on" />
      {[0, 10, 20, 30, 40, 50].map(t => <text key={t} x={tx(t)} y={ty + 34} textAnchor="middle" className="num">{t === 0 ? '今天' : narrow ? t : `${t} 年`}</text>)}
      {flags.map((t, i) => <g key={i} className={`compound-flag ${t <= n + .01 ? 'on' : ''}`}><path d={`M${tx(t)},${ty}v-20`} />{(tx(double) - tx(0) > 34 || i % 2 === 1 || flags.length < 3) && <text x={tx(t)} y={ty - 25} textAnchor="middle">{fmt(2 ** (i + 1), 0)}倍</text>}</g>)}
      <Grip x={tx(ny)} y={ty} label="年头" text={`第 ${n} 年`} value={n} min={0} max={MAX} onDrag={p => go(tx.invert(p.x))} onNudge={(dx, dy) => go(n + dx + dy)}>
        <circle r="15" className="compound-coin" /><rect x="-4.5" y="-4.5" width="9" height="9" className="compound-hole" />
      </Grip>
    </> }}</Plot></Stage>
    <Controls>
      <Slider label="年利率" value={rp} min={1} max={15} step={.5} onChange={setRp} show={v => `${v}%`} />
      <div className="compound-btn"><Button onClick={() => { if (play) return setPlay(false); clock.current = n >= MAX ? 0 : n; if (n >= MAX) setN(0); setPlay(true) }}>{play ? '停' : n >= MAX ? '从头放水' : '放水'}</Button></div>
    </Controls>
    <Readouts>
      <Readout label="单利池" value={wan(simple(r, n))} /><Readout label="复利池" value={wan(comp(r, n))} />
      <Readout label="利息的利息占复利池" value={pct(gold / comp(r, n), 0)} tone={beat ? 'good' : undefined} />
      <Readout label={`翻一倍要几年（72 ÷ ${rp} ≈ ${fmt(72 / rp, 1)}）`} value={`${fmt(double, 1)} 年`} />
    </Readouts>
    <Say>{say}</Say>
  </Lab>
}

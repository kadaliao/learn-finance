import { useEffect, useMemo, useRef, useState } from 'react'
import { fmt, pct } from '../lib/fmt.ts'
import { rng } from '../lib/rng.ts'
import { Button, Grip, Lab, linePath, Readout, Readouts, Say, scale, Segmented, Stage, useFrame } from './kit.tsx'
import { useOnScreen, useWidth } from './kit-game.ts'
import './asset-allocation.css'

type W4 = [number, number, number, number]
const ASSETS = [{ name: '股票', c: 'var(--r-gu)' }, { name: '债券', c: 'var(--shiqing)' }, { name: '商品', c: 'var(--nijin)' }, { name: '现金', c: 'var(--silv)' }]
/** 四种天气下的实际年收益均值与波动（已扣通胀），全部虚构；格子的命名借自美林时钟 */
export const SKY: { name: string; mean: W4; next: W4; sky: string; tip: string }[] = [
  { name: '复苏', mean: [.17, .03, .02, .005], next: [.45, .40, .05, .10], sky: '#cfe0cf', tip: '增长回来，通胀不高' },
  { name: '过热', mean: [.07, -.02, .12, .005], next: [.20, .35, .35, .10], sky: '#ecd2a0', tip: '增长快，物价也快' },
  { name: '滞胀', mean: [-.12, -.04, .07, -.01], next: [.15, .10, .25, .50], sky: '#cdb890', tip: '增长慢，物价还在涨' },
  { name: '衰退', mean: [-.04, .09, -.10, .01], next: [.60, .05, .10, .25], sky: '#9fb3ba', tip: '增长和物价一起往下' },
]
const SD: W4 = [.17, .06, .16, .01], YEARS = 30, SIMS = 1000, COST = .003
export interface Yr { k: number; r: W4 }
export function weather(seed: number): Yr[] {
  const g = rng(seed); let k = g.int(0, 3)
  return Array.from({ length: YEARS }, () => { let u = g.next(); k = SKY[k].next.findIndex(p => (u -= p) < 0); if (k < 0) k = 3
    return { k, r: SKY[k].mean.map((m, i) => Math.max(-.6, m + SD[i] * g.normal())) as W4 } })
}
const sum = (x: readonly number[]) => x.reduce((a, b) => a + b, 0)
export const grow = (h: W4, r: W4) => h.map((v, i) => v * (1 + r[i])) as W4
/** 按目标拉回；买卖各收 0.3% 的费用 */
export function pull(h: W4, w: W4): W4 { const V = sum(h), traded = sum(h.map((v, i) => Math.abs(V * w[i] - v))), left = V - traded * COST; return w.map(x => x * left) as W4 }
export function sail(ys: Yr[], w: W4) { let h = w.map(x => x * 100) as W4; const out = [100]; for (const y of ys) { h = pull(grow(h, y.r), w); out.push(sum(h)) } return out }
let sea: Yr[][] | undefined
export function fan(w: W4) {
  sea ??= Array.from({ length: SIMS }, (_, i) => weather(i * 7919 + 11))
  const runs = sea.map(s => sail(s, w)), q = [.05, .25, .5, .75, .95]
  const bands = Array.from({ length: YEARS + 1 }, (_, t) => { const c = Float64Array.from(runs, r => r[t]).sort(); return q.map(p => c[Math.round(p * (SIMS - 1))]) })
  return { bands, end: Float64Array.from(runs, r => r[YEARS]).sort() }
}
const drop = (p: readonly number[]) => { let top = 0, d = 0; for (const v of p) { top = Math.max(top, v); d = Math.max(d, 1 - v / top) } return d }
const p0 = (x: number) => pct(x, 0), sg = (x: number) => (x < 0 ? '−' : '+') + pct(Math.abs(x), 0)

function Sky({ k, x, y }: { k: number; x: number; y: number }) {
  const cloud = 'M-24,8a10,10 0 0 1 4,-19a14,14 0 0 1 26,-3a11,11 0 0 1 14,22Z'
  return <g transform={`translate(${x} ${y})`} aria-hidden>{k === 0 ? <><circle r="13" fill="var(--nijin)" /><path d="M-26,18q10,-9 26,-4q14,4 26,-5" stroke="var(--shilv)" strokeWidth="4" fill="none" /></>
    : k === 1 ? <><circle r="16" fill="var(--r-gu)" />{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0,-21V-28" transform={`rotate(${i * 36})`} stroke="var(--r-gu)" strokeWidth="3" />)}</>
    : k === 2 ? <><circle r="12" fill="var(--zheshi)" opacity=".7" />{[-8, 0, 8, 16].map((v, i) => <path key={v} d={`M${-28 + i * 3},${v}H${26 - i * 4}`} stroke="var(--yuebai-hi)" strokeWidth="4" />)}</>
    : <><path d={cloud} fill="var(--touqing)" />{[-14, -2, 10].map(v => <path key={v} d={`M${v},13l-5,12`} stroke="var(--shiqing)" strokeWidth="3" />)}</>}</g>
}

export default function AssetAllocation() {
  const box = useRef<HTMLDivElement>(null), W = useWidth(box), seen = useOnScreen(box)
  const [w, setW] = useState<W4>([.5, .3, .1, .1]), [seed, setSeed] = useState(20), [mode, setMode] = useState<'port' | 'run' | 'pause' | 'end'>('port'), [auto, setAuto] = useState<'hand' | 'year'>('hand'), [fast, setFast] = useState(false)
  const [hold, setHold] = useState<W4>([50, 30, 10, 10]), [path, setPath] = useState<number[]>([100]), [mix, setMix] = useState<W4[]>([[.5, .3, .1, .1]]), [f, setF] = useState(0), [pulls, setPulls] = useState<number[]>([]), [plan, setPlan] = useState<W4>(w)
  const ys = useMemo(() => weather(seed), [seed]), sims = useMemo(() => fan(w), [w]), was = useMemo(() => fan(plan), [plan]), t = path.length - 1, end = mode === 'end', port = mode === 'port'
  const frac = useRef(0)
  useEffect(() => { if (!seen && mode === 'run') setMode('pause') }, [seen, mode])
  useFrame(dt => { frac.current += dt * (fast ? 3 : 1.1); if (frac.current < 1) return setF(frac.current)
    frac.current = 0; setF(0); let h = grow(hold, ys[t].r); if (auto === 'year') { h = pull(h, w); setPulls(p => [...p, t + 1]) }
    const V = sum(h); setHold(h); setPath(p => [...p, V]); setMix(m => [...m, h.map(v => v / V) as W4]); if (t + 1 >= YEARS) { setPlan(w); setMode('end') } }, mode === 'run')
  const launch = () => { const s = port && seed === 20 ? 20 : Date.now() & 0xffffff; setSeed(s); setHold(w.map(x => x * 100) as W4); setPath([100]); setMix([w]); setPulls([]); setPlan(w); frac.current = 0; setF(0); setMode('run') }
  const back = () => { setMode('port'); setPath([100]); setMix([w]); setHold(w.map(x => x * 100) as W4); setPulls([]); setF(0); frac.current = 0; setSeed(Date.now() & 0xffffff) }
  const rebalance = () => { const h = pull(hold, w), V = sum(h); setHold(h); setPath(p => [...p.slice(0, -1), V]); setMix(m => [...m.slice(0, -1), w]); setPulls(p => [...p, t]) }

  const narrow = W < 520, H = narrow ? 330 : 380, mL = 44, mR = narrow ? 26 : 34, V = path[t], cur = mix[t], last = t > 0 ? ys[t - 1] : undefined, now = ys[Math.min(YEARS - 1, t)], k = port ? 0 : end ? last!.k : now.k
  const lo = Math.min(45, ...sims.bands.map(b => b[0]), ...path) * .82, hi = Math.max(400, sims.bands[YEARS][4], ...path) * 1.12, lg = Math.log
  const x = scale(0, YEARS, mL, W - mR), y0 = scale(lg(lo), lg(hi), H - 30, narrow ? 78 : 70), y = (v: number) => y0(lg(v)), floor = H - 30
  const band = (a: number, b: number) => linePath(sims.bands.map((q, i) => [x(i), y(q[a])] as const)) + linePath([...sims.bands].reverse().map((q, i) => [x(YEARS - i), y(q[b])] as const)).replace('M', 'L') + 'Z'
  // 船在两年之间：按这一年的涨跌平滑过去
  const next = mode === 'run' || mode === 'pause' ? sum(grow(hold, now.r)) : V, sv = V * (next / V) ** f, sx = x(t + (end ? 0 : f)), sy = y(sv), tilt = port || end ? 0 : Math.max(-22, Math.min(22, -Math.atan2(y(V) - y(next), x(1) - x(0)) * 30))
  const pts = [...path.map((v, i) => ({ X: x(i), v, m: mix[i] })), ...(f > 0 && !end ? [{ X: sx, v: sv, m: cur }] : [])]
  const layer = (i: number) => { const top = (q: (typeof pts)[number]) => y(q.v) + (floor - y(q.v)) * sum(q.m.slice(0, i)), bot = (q: (typeof pts)[number]) => y(q.v) + (floor - y(q.v)) * sum(q.m.slice(0, i + 1)); return linePath(pts.map(q => [q.X, top(q)] as const)) + linePath([...pts].reverse().map(q => [q.X, bot(q)] as const)).replace('M', 'L') + 'Z' }
  const changed = end && w.some((v, i) => Math.abs(v - plan[i]) > .001), ghost = changed ? sail(ys, w) : undefined, fv = path.at(-1)!, rank = end ? was.end.filter(v => v < fv).length / SIMS : 0
  const drift = port ? 0 : Math.max(...cur.map((v, i) => Math.abs(v - w[i]))), worst = port ? 0 : cur.map((v, i) => v - w[i]).reduce((b, v, i, a) => Math.abs(v) > Math.abs(a[b]) ? i : b, 0)

  let say: React.ReactNode
  if (port) say = <><b>把 100 万分成四舱货，出海三十年；每年碰上什么天气，开船前谁也不知道。路上货会涨跌、船会偏，可以随时按原来的比例拉回来。</b>背后那把扇子是同样装法出海一千次的结果，拖动分隔看它变宽变窄。</>
  else if (end) say = ghost ? <>同一片海，同样的天气，换成这种装法（每年拉回一次）会到 {fmt(ghost[YEARS], 0)} 万，途中最深跌过 {p0(drop(ghost))}。事后挑一种最好的很容易，出海前没人有这张天气表。</>
    : <>到港，{fmt(fv, 0)} 万，超过了同样装法一千次里的 {p0(rank)}。差的那 5% 不到 {fmt(was.bands[YEARS][0], 0)} 万，好的那 5% 超过 {fmt(was.bands[YEARS][4], 0)} 万。货装得一模一样，差别全在天气。再拖动货舱，看同一片海换种装法会怎样。</>
  else if (!last) say = <>离港了。第一年是{SKY[now.k].name}：{SKY[now.k].tip}。</>
  else say = <>第 {t} 年，{SKY[last.k].name}（{SKY[last.k].tip}）：股票 {sg(last.r[0])}，债券 {sg(last.r[1])}，商品 {sg(last.r[2])}。{drift > .1 ? <>{ASSETS[worst].name}已经从 {p0(w[worst])} 变成 {p0(cur[worst])}，这条船和你当初配的不是一条了。拉不拉回来？</> : V < path[t - 1] ? `船少了 ${fmt(path[t - 1] - V, 0)} 万，剩 ${fmt(V, 0)} 万。` : `船上现在有 ${fmt(V, 0)} 万。`}</>

  const cuts = [w[0], w[0] + w[1], w[0] + w[1] + w[2]], bx = scale(0, 1, 14, W - 14), setCut = (i: number, v: number) => { const c = [...cuts]; c[i] = Math.max(i ? c[i - 1] : 0, Math.min(i < 2 ? c[i + 1] : 1, Math.round(v * 20) / 20)); const n = [c[0], c[1] - c[0], c[2] - c[1], 1 - c[2]].map(v => Math.max(0, +v.toFixed(2))) as W4; setW(n); if (port) { setMix([n]); setHold(n.map(v => v * 100) as W4) } }
  const bins = 28, hl = lg(Math.max(10, was.end[4])), hh = Math.max(hl + .05, lg(was.end[SIMS - 5])), cnt = Array(bins).fill(0) as number[]; was.end.forEach(v => { const i = Math.floor((lg(v) - hl) / (hh - hl) * bins); cnt[Math.max(0, Math.min(bins - 1, i))]++ }); const cm = Math.max(...cnt), hx = scale(hl, hh, 14, W - 14)

  return <Lab>
    <div ref={box}><Stage>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`第 ${t} 年，船上 ${fmt(V, 0)} 万`}>
        <rect className="asset-sky" width={W} height={H} style={{ fill: SKY[k].sky }} opacity=".75" />
        {[50, 100, 200, 400, 800, 1600, 3200].filter(v => v > lo && v < hi).map(v => <g key={v}><line x1={mL} x2={W - mR} y1={y(v)} y2={y(v)} stroke="var(--mo-2)" opacity={v === 100 ? .7 : .2} strokeDasharray={v === 100 ? '5 5' : undefined} /><text x={mL - 6} y={y(v) + 4} textAnchor="end" style={{ fill: 'var(--mo)' }}>{v}</text></g>)}
        <g opacity={port || end ? 1 : .45}><path d={band(0, 4)} fill="var(--yuebai-hi)" opacity=".55" /><path d={band(1, 3)} fill="var(--shilv)" opacity=".32" /><path d={linePath(sims.bands.map((q, i) => [x(i), y(q[2])] as const))} fill="none" stroke="var(--shilv)" strokeWidth="1.5" strokeDasharray="5 4" /></g>
        {ASSETS.map((a, i) => <path key={a.name} d={layer(i)} fill={a.c} opacity=".8" />)}
        {ghost && <path d={linePath(ghost.map((v, i) => [x(i), y(v)] as const))} fill="none" stroke="var(--zhusha)" strokeWidth="2.5" strokeDasharray="7 5" />}
        <path d={linePath(pts.map(q => [q.X, y(q.v)] as const))} fill="none" stroke="var(--touqing)" strokeWidth="3" strokeLinejoin="round" />
        {pulls.length < 25 && pulls.map((p, i) => <path key={i} d={`M${x(p)},${y(path[p]) - 9}l5,-8h-10z`} fill="var(--touqing)" />)}
        {/* 天气带 */}
        {!port && ys.slice(0, end ? YEARS : t + 1).map((q, i) => <rect key={i} x={x(i) + .5} y="0" width={x(1) - x(0) - 1} height="10" fill={['var(--shilv)', 'var(--r-gu)', 'var(--zheshi)', 'var(--touqing)'][q.k]} />)}
        {!port && !end && <><Sky k={k} x={W - (narrow ? 44 : 60)} y={44} /><text x={W - (narrow ? 82 : 104)} y="42" textAnchor="end" className="asset-big">{SKY[k].name}</text><text x={W - (narrow ? 82 : 104)} y="60" textAnchor="end" style={{ fill: 'var(--mo)' }}>第 {t + 1} 年</text></>}
        <g transform={`translate(${sx} ${sy}) rotate(${tilt})`}><path d="M-2,-6V-42C12,-38 22,-24 21,-11H0Z" fill="var(--juan-light)" stroke="var(--mo)" strokeWidth="1.3" /><path d="M-5,-36L-17,-11H-5Z" fill="var(--yuebai-hi)" stroke="var(--mo)" strokeWidth="1.3" /><path d="M-26,-8H27L18,5H-18Z" fill="var(--zheshi)" stroke="var(--mo)" strokeWidth="1.3" /></g>
        <text className="asset-big" x={Math.min(W - mR - 4, Math.max(mL + 8, sx))} y={Math.max(narrow ? 92 : 84, sy - 50)} textAnchor={sx > W - 110 ? 'end' : 'start'}>{fmt(sv, 0)} 万</text>
        {[0, 10, 20, 30].map(v => <text key={v} x={x(v)} y={H - 9} textAnchor={v === 30 ? 'end' : 'middle'} style={{ fill: 'var(--mo)' }}>{v} 年</text>)}
        {(port || end) && <text x={x(YEARS)} y="28" textAnchor="end" style={{ fill: 'var(--mo)' }}>{narrow ? '白：九成　绿：一半' : '白扇：一千次里居中的九成　绿扇：居中的一半'}</text>}
      </svg>
      <svg viewBox={`0 0 ${W} 142`} role="group" aria-label="货舱">
        <text x="14" y="20" style={{ fill: 'var(--mo)' }}>{port ? '装货：拖金珠分舱' : end ? '换一种装法试试' : '此刻船上的货'}</text>
        {(port || end ? w : cur).reduce<{ at: number; els: React.ReactNode[] }>((a, v, i) => { const X = bx(a.at), wd = bx(a.at + v) - X; a.els.push(<g key={i}><rect x={X} y="30" width={Math.max(0, wd)} height="44" fill={ASSETS[i].c} stroke="var(--yuebai-hi)" />{wd > 34 && <text x={X + wd / 2} y="49" textAnchor="middle" style={{ fill: i > 1 ? 'var(--mo)' : 'var(--yuebai-hi)', fontWeight: 600 }}>{ASSETS[i].name}</text>}{wd > 34 && <text x={X + wd / 2} y="67" textAnchor="middle" style={{ fill: i > 1 ? 'var(--mo)' : 'var(--yuebai-hi)' }}>{p0(v)}</text>}</g>); a.at += v; return a }, { at: 0, els: [] }).els}
        {cuts.map((c, i) => <g key={i}><path d={`M${bx(c)},26V${92 + i * 16}`} stroke="var(--mo)" strokeWidth="2" /><Grip x={bx(c)} y={92 + i * 16} axis="x" hit={20} label={`${ASSETS[i].name}和${ASSETS[i + 1].name}的分界`} text={w.map((v, j) => `${ASSETS[j].name} ${p0(v)}`).join('，')} value={c * 100} min={0} max={100} onDrag={p => setCut(i, bx.invert(p.x))} onNudge={(dx, dy) => setCut(i, c + (dx + dy) * .05)} /></g>)}
        {!port && !end && <text x={W - 14} y="20" textAnchor="end">金珠是你要的比例</text>}
      </svg>
    </Stage></div>
    <div className="asset-acts">
      {port ? <Button onClick={launch}>启航</Button> : end ? <><Button onClick={launch}>换片海再走一次</Button><Button quiet onClick={back}>回港重装</Button></> : <><Button onClick={() => setMode(mode === 'run' ? 'pause' : 'run')}>{mode === 'run' ? '停一停' : '接着走'}</Button><Button quiet onClick={rebalance} disabled={auto === 'year' || t === 0 || drift < .005}>按比例拉回来</Button><Button quiet onClick={() => setFast(!fast)}>{fast ? '慢一点' : '快一点'}</Button><Button quiet onClick={back}>回港</Button></>}
      {!end && <Segmented<'hand' | 'year'> label="再平衡" value={auto} onChange={setAuto} options={[{ id: 'hand', text: '我自己拉' }, { id: 'year', text: '每年自动拉' }]} />}
    </div>
    <Say>{say}</Say>
    <Readouts>{port ? <><Readout label="一千次里的中位数" value={`${fmt(sims.bands[YEARS][2], 0)} 万`} /><Readout label="最差的 5% 不到" value={`${fmt(sims.bands[YEARS][0], 0)} 万`} tone={sims.bands[YEARS][0] < 100 ? 'bad' : undefined} /><Readout label="最好的 5% 超过" value={`${fmt(sims.bands[YEARS][4], 0)} 万`} /></>
      : <><Readout label={end ? '到港' : `第 ${t} 年`} value={`${fmt(V, 0)} 万`} /><Readout label="途中最深的跌幅" value={p0(drop(path))} tone={drop(path) > .3 ? 'bad' : undefined} /><Readout label="拉回次数" value={`${pulls.length}`} />{end && <Readout label="超过一千次里的" value={p0(rank)} />}</>}</Readouts>
    {end && <Stage><svg viewBox={`0 0 ${W} 128`} role="img" aria-label="一千次模拟的终点分布">
      {cnt.map((c, i) => { const bw = (W - 28) / bins; return <rect key={i} x={14 + i * bw + 1} y={100 - c / cm * 74} width={bw - 2} height={c / cm * 74} fill="var(--shilv)" opacity=".75" /> })}
      <path d={`M14,100H${W - 14}`} stroke="var(--mo-2)" />{[50, 100, 200, 400, 800, 1600, 3200].filter(v => lg(v) > hl && lg(v) < hh).map(v => <text key={v} x={hx(lg(v))} y="118" textAnchor="middle">{v}</text>)}
      {(() => { const X = Math.max(14, Math.min(W - 14, hx(lg(fv)))); return <><line x1={X} x2={X} y1="18" y2="100" stroke="var(--zhusha)" strokeWidth="3" /><text x={X + (X > W - 90 ? -8 : 8)} y="26" textAnchor={X > W - 90 ? 'end' : 'start'} style={{ fill: 'var(--zhusha)', fontWeight: 600 }}>你在这里</text></> })()}
    </svg></Stage>}
    <details className="asset-note"><summary>这些数字是怎么编的</summary>
      <p>全部参数都是虚构的，只为演示，不是预测，也不是投资建议。收益已扣掉通胀，单位万元。天气的四格借用美林时钟的叫法，那只是经验框架，这里允许它跳格、倒转。一千次模拟都按你选的比例、每年拉回一次；买卖收 0.3% 的费用，没有算税。</p>
      <table><thead><tr><th>平均年收益</th>{ASSETS.map(a => <th key={a.name}>{a.name}</th>)}</tr></thead><tbody>{SKY.map(s => <tr key={s.name}><th>{s.name}</th>{s.mean.map((m, i) => <td key={i}>{(m * 100).toFixed(1)}%</td>)}</tr>)}<tr><th>波动率</th>{SD.map((m, i) => <td key={i}>{p0(m)}</td>)}</tr></tbody></table></details>
  </Lab>
}

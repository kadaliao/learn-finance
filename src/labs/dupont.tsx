import { useEffect, useRef, useState } from 'react'
import { Lab, Stage, Readouts, Readout, Say, Segmented, Button, Grip, Bead, Plot, useSmooth, useFrame, reducedMotion, clamp } from './kit.tsx'
import { fmt, pct } from '../lib/fmt.ts'
import './dupont.css'

// 三个齿轮的半径 = 底径 + b × ln(数值 / 最小值)，同一个 b。
// 于是「三个直径首尾相接的总长」只取决于三个数的乘积，也就是 ROE。
type V3 = [number, number, number]
const MIN: V3 = [.01, .05, 1], MAX: V3 = [.6, 6, 16], STEP: V3 = [.001, .01, .05]
const NAMES = ['净利率', '资产周转率', '权益乘数'], NOTE = ['每卖 100 元剩下', '每 1 元资产一年卖出', '每 1 元净资产撑起'], CLS = ['m', 't', 'e']
const show = [(v: number) => `${pct(v, 1)}`, (v: number) => `${fmt(v, 2)} 次`, (v: number) => `${fmt(v, v < 10 ? 2 : 1)} 倍`]
const roeOf = (v: V3) => v[0] * v[1] * v[2]
const FLAG = .285, MAXROE = 1, BASE = MIN[0] * MIN[1] * MIN[2]
const PRE: Record<string, { text: string; v: V3; say: string }> = {
  luxe: { text: '高利润', v: [.19, 1, 1.5], say: '像油纸伞坊，也像卖得很贵的老酒：每 100 元收入剩 19 元，资产一年只转一圈，借得也少，全靠单价。' },
  shop: { text: '高周转', v: [.019, 5, 3], say: '像批发档口，也像超市：卖 100 元只剩 1.9 元，但货不停换成钱，资产一年转五圈，薄利靠跑得快补回来。' },
  bank: { text: '高杠杆', v: [.38, .05, 15], say: '走的是银行的路子：每 1 元资产一年只带来 5 分钱收入，靠 1 元净资产撑起 15 元资产，把薄薄一层回报放大。真银行通常没这么高，这里是为了和另外几家凑成一样。' },
  manji: { text: '满记', v: [.075, 2, 1.9], say: '满记伞铺的第二年：每 100 元收入剩 7.5 元，资产一年转两圈，1 元本钱撑起 1.9 元资产。三样都不突出，合起来也不差。' },
}
const setOne = (v: V3, i: number, x: number, lock: boolean): V3 => {
  const o = [...v] as V3; o[i] = clamp(x, MIN[i], MAX[i])
  if (!lock) { if (roeOf(o) > MAXROE) o[i] = MAXROE / (roeOf(o) / o[i]); return o }
  // 锁住 ROE：另外两个按对数各让一半，碰到边界就由剩下那个承担；都让不动时，自己停住
  const goal = Math.log(roeOf(v)), js = [0, 1, 2].filter(j => j !== i)
  for (let k = 0; k < 3; k++) { let need = goal - Math.log(roeOf(o)); if (Math.abs(need) < 1e-10) break
    const free = js.filter(j => need > 0 ? o[j] < MAX[j] * .999999 : o[j] > MIN[j] * 1.000001); if (!free.length) break
    const part = need / free.length; free.forEach(j => { o[j] = clamp(o[j] * Math.exp(part), MIN[j], MAX[j]) }) }
  o[i] = clamp(o[i] * Math.exp(goal - Math.log(roeOf(o))), MIN[i], MAX[i]); return o
}

export default function Dupont() {
  const [v, setV] = useState<V3>(PRE.luxe.v), [lock, setLock] = useState(false), [pre, setPre] = useState('luxe'), [spin, setSpin] = useState(0), [ang, setAng] = useState(0)
  const roe = roeOf(v), left = useRef(0), from = useRef({ r: 0, y: 0 })
  const s = [useSmooth(v[0], 9), useSmooth(v[1], 9), useSmooth(v[2], 9)] as V3
  const kick = () => { if (!reducedMotion()) { left.current = 1.6; setSpin(1) } }
  useEffect(() => { kick() }, [pre])
  useFrame(dt => { left.current -= dt; if (left.current <= 0) { setSpin(0); return } setAng(a => a + dt * Math.min(1, left.current / .7) * (.35 + 9 * roe)) }, spin === 1)
  const put = (i: number, x: number) => { setV(o => setOne(o, i, x, lock)); setPre(''); kick() }
  const wipe = 1 / v[2], thin = v.map((x, i) => Math.log(x / MIN[i]) / Math.log(MAX[i] / MIN[i])), big = thin.indexOf(Math.max(...thin))
  const near = Math.abs(roe - FLAG) < .0012
  const say = PRE[pre] ? `${PRE[pre].say}三样乘起来，ROE 是 ${pct(roe, 1)}。换一门生意看看，三个齿轮大小全变了，总长一点没变。`
    : lock ? `总长锁住了，ROE 还是 ${pct(roe, 1)}。你动一个齿轮，另外两个就得让出或补上：想赚得一样多，利润薄了就得转得快，转不快就得多借。`
    : v[2] >= 8 ? `权益乘数 ${fmt(v[2], 1)} 倍，ROE 被抬到 ${pct(roe, 1)}。代价也在这里：资产只要缩水 ${pct(wipe, 1)}，股东的钱就赔光了。`
    : near ? `ROE 停在 28.5% 上，你走出了自己的一条路，主要靠${NAMES[big]}。锁住 ROE 再拖，看看同样的 28.5% 还有多少种走法。`
    : `ROE 现在 ${pct(roe, 1)}，出力最多的是${NAMES[big]}。${roe < FLAG ? '把某个齿轮拉大，让齿轮组的右端够到 28.5% 的旗子。' : '齿轮组已经越过 28.5% 的旗子。试着换一种组合，让它刚好停在旗子上。'}`

  return <Lab>
    <div className="lab-row"><Segmented label="生意类型" value={pre} options={Object.entries(PRE).map(([id, p]) => ({ id, text: p.text }))} onChange={id => { setPre(id); setV(PRE[id].v) }} />
      <Button quiet aria-pressed={lock} onClick={() => { setLock(!lock); setPre('') }}>{lock ? '松开 ROE' : '锁住 ROE'}</Button></div>
    <Stage><Plot height={w => w < 560 ? 330 : 560} label="三个啮合的齿轮">{(w, h) => {
      const nar = w < 560, x0 = nar ? 12 : 24, r0 = nar ? 15 : 34, b = (w - x0 * 2 - 6 * r0) / 2 / Math.log(MAXROE / BASE)
      const rad = s.map((x, i) => r0 + b * Math.log(x / MIN[i])) as V3
      const cy = nar ? 150 : Math.max(232, Math.max(...rad) + 68), cxs = [x0 + rad[0], x0 + 2 * rad[0] + rad[1], x0 + 2 * rad[0] + 2 * rad[1] + rad[2]], end = x0 + 2 * (rad[0] + rad[1] + rad[2])
      const ex = (r: number) => x0 + 6 * r0 + 2 * b * Math.log(r / BASE), pitch = nar ? 9 : 14, dep = nar ? 3 : 5
      const teeth = rad.map(r => Math.max(6, Math.round(2 * Math.PI * r / pitch)))
      const ph: number[] = [ang]; for (let k = 1; k < 3; k++) { const u = -ph[k - 1] * teeth[k - 1] / (2 * Math.PI); ph[k] = Math.PI - (.5 - u) * 2 * Math.PI / teeth[k]
        // 左邻的接触点在它的 0 度，自己的接触点在 180 度
      }
      const gear = (r: number, n: number, a: number) => { let d = ''; for (let k = 0; k < n; k++) { const c = a + k * 2 * Math.PI / n, q = Math.PI / n; for (const [t, rr] of [[-.95, r - dep], [-.5, r - dep], [-.28, r + dep], [.28, r + dep], [.5, r - dep]] as const) d += `${d ? 'L' : 'M'}${(Math.cos(c + t * q) * rr).toFixed(1)},${(Math.sin(c + t * q) * rr).toFixed(1)}` } return d + 'Z' }
      const ry = h - 62, ticks = nar ? [.01, .05, FLAG] : [.01, .02, .05, .1, FLAG, .5, 1]
      return <>
        <path d={`M0,${ry}Q${w * .12},${ry - 60} ${w * .26},${ry - 26}T${w * .56},${ry - 34}T${w * .82},${ry - 22}T${w},${ry - 40}V${ry}Z`} className="dupont-hill" />
        {cxs.map((cx, i) => <path key={i} d={`M${cx - 9},${ry}L${cx - 3},${cy}h6L${cx + 9},${ry}Z`} className="dupont-post" />)}
        {rad.map((r, i) => <g key={i} transform={`translate(${cxs[i]},${cy})`} className={`dupont-${CLS[i]}`}>
          <path d={gear(r, teeth[i], ph[i])} className="dupont-gear" />
          {r > 34 && <><circle r={r - dep - 7} className="dupont-face" />{Array.from({ length: 6 }, (_, k) => { const a = ph[i] + k * Math.PI / 3; return <path key={k} d={`M${Math.cos(a) * r * .22},${Math.sin(a) * r * .22}L${Math.cos(a) * (r - dep - 7)},${Math.sin(a) * (r - dep - 7)}`} className="dupont-spoke" /> })}</>}
          <circle r={5} className="dupont-axle" />
        </g>)}
        <path d={`M${end},${cy}V${ry}`} className="dupont-end" />
        <path d={`M${x0},${ry}H${w - x0}`} className="dupont-rule" /><path d={`M${x0},${ry}H${end}`} className="dupont-rule on" />
        {ticks.map(t => <g key={t}><path d={`M${ex(t)},${ry}v${t === FLAG ? -26 : 8}`} className={t === FLAG ? 'dupont-flagpole' : 'dupont-tick'} />{t === FLAG && <path d={`M${ex(t)},${ry - 26}l15,6l-15,6z`} className="dupont-flag" />}<text x={ex(t)} y={ry + 24} textAnchor={t === 1 ? 'end' : 'middle'} className={t === FLAG ? 'hi num' : 'num'}>{pct(t, t === FLAG ? 1 : 0)}</text></g>)}
        <text x={x0} y={ry + 46}>{nar ? '齿轮组总长 = ROE（对数刻度）' : '齿轮组的总长就是 ROE：三个数的乘积，刻度取对数'}</text>
        {rad.map((r, i) => { const lx = clamp(cxs[i], nar ? 34 : 60, w - (nar ? 34 : 60)), up = nar && i === 1 && rad[0] + rad[1] < 78 ? 20 : 0
          return <g key={i}><text x={lx} y={cy - r - (nar ? 40 : 44) - up} textAnchor="middle" className="halo">{nar ? ['净利率', '周转', '乘数'][i] : NAMES[i]}</text><text x={lx} y={cy - r - (nar ? 23 : 23) - up} textAnchor="middle" className="hi halo num">{show[i](v[i])}</text></g> })}
        {rad.map((r, i) => <Grip key={i} x={cxs[i]} y={cy - r} axis="y" hit={nar ? 20 : 24} label={`${NAMES[i]}，拉大或缩小齿轮`} text={show[i](v[i])} value={v[i]} min={MIN[i]} max={MAX[i]}
          onStart={() => { from.current = { r: r0 + b * Math.log(v[i] / MIN[i]), y: cy - r } }}
          onDrag={p => { const rr = Math.max(r0, from.current.r + from.current.y - p.y); put(i, Math.round(MIN[i] * Math.exp((rr - r0) / b) / STEP[i]) * STEP[i]) }}
          onNudge={(a, c) => put(i, v[i] + (a + c) * Math.max(STEP[i], Math.round(v[i] * .04 / STEP[i]) * STEP[i]))}><Bead r={nar ? 8 : 10} /></Grip>)}
      </> }}</Plot></Stage>
    <Readouts>
      {v.map((x, i) => <Readout key={i} label={`${NOTE[i]}${i === 2 ? '的资产' : ''}`} value={i === 0 ? `${fmt(x * 100, 1)} 元` : `${fmt(x, 2)} 元`} />)}
      <Readout label="ROE = 三者相乘" value={pct(roe, 1)} tone={near ? 'good' : undefined} /><Readout label="资产缩水多少，净资产归零" value={pct(wipe, 0)} tone={v[2] >= 8 ? 'bad' : undefined} />
    </Readouts>
    <Say>{say}</Say>
  </Lab>
}

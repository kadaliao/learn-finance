import { useEffect, useRef, useState } from 'react'
import { fmt, pct } from '../lib/fmt.ts'
import { Button, Controls, Grip, Lab, Plot, Readout, Readouts, Say, Slider, Stage, clamp, reducedMotion, scale, useFrame, useSmooth } from './kit.tsx'
import './duration.css'

/* 面值 100，一年付一次。pv[i] 是第 i+1 年那笔钱的现值 */
export function weigh(c: number, T: number, y: number) {
  const pv = Array.from({ length: T }, (_, i) => (c * 100 + (i === T - 1 ? 100 : 0)) * (1 + y) ** -(i + 1)), P = pv.reduce((a, b) => a + b, 0)
  return { pv, P, D: pv.reduce((a, v, i) => a + v * (i + 1), 0) / P }
}
export default function Duration() {
  const [c, setC] = useState(.06), [T, setT] = useState(10), [y, setY] = useState(.06), [f, setF] = useState(5), [found, setFound] = useState(false), [last, setLast] = useState<'c' | 'T' | 'y' | 'f' | ''>('')
  const { pv, P, D } = weigh(c, T, y), off = D - f, even = Math.abs(off) < .05, dom = Math.max(4, T) * 1.06, sd = useSmooth(dom, 9)
  useEffect(() => { if (even) setFound(true) }, [even])
  /* 扁担是个带阻尼的秤：目标倾角由力矩差决定，晃几下停住 */
  const goal = even ? 0 : Math.tanh(3.2 * off / T), [tilt, setTilt] = useState(reducedMotion() ? goal : 0), vel = useRef(0)
  useFrame(dt => { vel.current += ((goal - tilt) * 70 - vel.current * 6) * dt; const n = tilt + vel.current * dt; if (Math.abs(goal - n) < .0015 && Math.abs(vel.current) < .01) { vel.current = 0; setTilt(goal) } else setTilt(n) }, tilt !== goal && !reducedMotion())
  useEffect(() => { if (reducedMotion()) setTilt(goal) }, [goal])
  const put = (v: number, snap = .012 * dom) => { const nv = clamp(v, .2, T); setF(Math.abs(nv - D) < snap ? D : nv); setLast('f') }
  const newP = weigh(c, T, y + .01).P, mod = D / (1 + y)

  const side = off > 0 ? '右' : '左'
  const say = c === 0 ? (even ? `中间一分钱不付，扁担上只剩最后一坨，支点只能放在它正下方：久期就是 ${T} 年。` : `票息降到零，前面的小砝码都没了，全部分量压在第 ${T} 年。支点得一路挪到最右头。`)
    : even ? `平了。支点在第 ${fmt(D, 2)} 年，这就是麦考利久期：按现值算，你平均要等这么久才拿到钱。它比 ${T} 年的期限短，是因为一路上的票息先把一部分分量挂到了左边。现在动动票息，看它往哪头沉。`
    : last === 'c' ? (off > 0 ? '票息少了，早来的砝码变小，重心往到期那天跑，右头沉下去。' : '票息多了，前面的砝码变重，重心往今天这边挪，左头沉下去。')
    : last === 'T' ? (off > 0 ? `期限拉到 ${T} 年，本金那坨挂得更远，右头沉下去。可它离得越远折现越狠，自己也越来越轻，所以重心跟得没有期限快。` : `期限缩到 ${T} 年，本金搬近了，重心跟着往左。`)
    : last === 'y' ? (off > 0 ? '收益率低了，远处的钱少打折，分量回来了，右头沉下去。' : '收益率高了，越远的钱缩得越厉害，右边的砝码变轻，左头沉下去。')
    : `${side}头沉。最大的那坨是第 ${T} 年的本金加票息，占了全部现值的 ${pct(pv[T - 1] / P, 0)}。拖着支点往${side}挪，把扁担挑平。`

  return <Lab>
    <Stage>
      <Plot height={w => w < 520 ? 300 : 340} label="挂着现金流的扁担">
        {(w, h) => { const x = scale(0, sd, 26, w - 22), by = 96, ruler = h - 62, px = x(f), arm = Math.max(x(T) - px, px - x(0), 60), th = Math.asin(clamp(tilt * 52 / arm, -.5, .5)), co = Math.cos(th), si = Math.sin(th)
          const at = (t: number) => [px + (x(t) - px) * co, by + (x(t) - px) * si] as const, R = w < 520 ? 38 : 56, [ax, ay] = at(0), [bx, bz] = at(T)
          return <>
            <text x={x(0) - 12} y={24} className="hi">{even ? '平了' : `${side}头沉`}</text>
            <line x1={x(0)} x2={x(sd)} y1={ruler} y2={ruler} className="duration-ruler" />
            {Array.from({ length: T + 1 }, (_, i) => { const big = i % (T > 20 ? 5 : T > 12 ? 2 : 1) === 0; return <g key={i}><line x1={x(i)} x2={x(i)} y1={ruler} y2={ruler + (big ? 8 : 4)} className="duration-ruler" />{big && <text x={x(i)} y={ruler + 23} textAnchor="middle">{i}</text>}</g> })}
            <text x={w - 14} y={24} textAnchor="end">横轴：离今天几年</text>
            <path d={`M${px},${by + 5} C${px + 10},${by + 50} ${px + 18},${ruler - 60} ${px + 30},${ruler - 40} S${px + 44},${ruler - 14} ${px + 54},${ruler} H${px - 50} C${px - 40},${ruler - 20} ${px - 36},${ruler - 52} ${px - 22},${ruler - 58} S${px - 8},${by + 50} ${px},${by + 5}Z`} className="duration-rock" /><path d={`M${px - 1},${by + 24} L${px - 14},${ruler - 6} M${px + 4},${by + 52} L${px + 20},${ruler - 8} M${px - 22},${ruler - 46} L${px - 34},${ruler - 8}`} className="duration-vein" />
            {pv.map((v, i) => { const [hx, hy] = at(i + 1), r = R * Math.sqrt(v / 100), len = 24 + r; return v > 0 && <g key={i}><line x1={hx} x2={hx} y1={hy} y2={hy + len - r} className="duration-string" />
              <path d={`M${hx - r * .42},${hy + len - r} h${r * .84} L${hx + r},${hy + len + r * .55} Q${hx + r},${hy + len + r} ${hx + r * .6},${hy + len + r} H${hx - r * .6} Q${hx - r},${hy + len + r} ${hx - r},${hy + len + r * .55}Z`} className={i === T - 1 ? 'duration-weight big' : 'duration-weight'} />
              {r > 20 && <text x={hx} y={hy + len + r * .45} textAnchor="middle" className="duration-num">{fmt(v, 0)}</text>}</g> })}
            <path d={`M${ax},${ay} Q${px},${by - (even ? 5 : 2)} ${bx},${bz}`} className={even ? 'duration-pole even' : 'duration-pole'} />
            <circle cx={ax} cy={ay} r={4} className="duration-end" />
            {found && !even && <path d={`M${x(D)},${ruler - 2} l-6,-11 h12Z`} className="duration-mark" />}
            <Grip x={px} y={ruler} axis="x" label="支点" text={`第 ${fmt(f, 2)} 年，${even ? '平衡' : side + '头沉'}`} value={f} min={.2} max={T} hit={28} onDrag={p => put(x.invert(p.x))} onNudge={(dx, dy) => put(f + .1 * (dx + dy), .05)} />
            <text x={clamp(px, 40, w - 40)} y={ruler + 42} textAnchor="middle" className="hi halo">支点 {fmt(f, 2)} 年</text>
          </> }}
      </Plot>
    </Stage>
    <div className="lab-row"><Button disabled={even} onClick={() => put(D)}>{found ? '把支点挪到平衡处' : '找不到，告诉我'}</Button></div>
    <Controls>
      <Slider label="票面利率" value={c} min={0} max={.12} step={.005} onChange={v => { setC(v); setLast('c') }} show={v => pct(v, 1)} />
      <Slider label="期限" value={T} min={1} max={30} onChange={v => { setT(v); setF(q => Math.min(q, v)); setLast('T') }} show={v => `${v} 年`} />
      <Slider label="到期收益率" value={y} min={.005} max={.12} step={.005} onChange={v => { setY(v); setLast('y') }} show={v => pct(v, 1)} />
    </Controls>
    <Readouts><Readout label="麦考利久期" value={found ? `${fmt(D, 2)} 年` : '用手找'} /><Readout label="修正久期" value={found ? fmt(mod, 2) : '？'} /><Readout label="收益率升 1 个百分点，价格实际变动" value={`−${fmt((1 - newP / P) * 100, 2)}%`} /></Readouts>
    <Say>{say}</Say>
    <p className="lab-note">面值 100 元，每年付息一次。砝码的面积按那笔钱今天的现值画，扁担本身没有重量。找到平衡以后对一对：修正久期和右边那个跌幅差多少？</p>
  </Lab>
}

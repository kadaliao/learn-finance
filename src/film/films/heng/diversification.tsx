import type { ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, E, Fade, Prop, Slip, T, clamp, hash, lerp, ramp, spot, sway, through, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数：一条船的赚头上下晃 30%，两两相关系数 0.3
const SIG = 30, RHO = .3
/** n 条船均摊，还晃百分之几 */
const sd = (n: number) => SIG * Math.sqrt(1 / n + (1 - 1 / n) * RHO)
const FLOOR = SIG * Math.sqrt(RHO) // 16.4
/** 一半十条船、一半十片茶园；两边不相干，各自里头仍是 0.3 */
const TEA = sd(10) / Math.SQRT2 // 12.9
const say = (v: number, d = 0) => `±${v.toFixed(d)}%`

/* —— 浪 —— 每条船 = √ρ·一江的水 + √(1−ρ)·自己的小浪。两种浪的方差都是 1，每条船的频率都不同，所以十条船的平均真的就晃 sd(10) */
const three = (t: number, seed: number, f0: number, f1: number) => [0, 1, 2].reduce((s, k) => s + Math.sin((f0 + (f1 - f0) * hash(seed, k + 20)) * t + 6.283 * hash(seed, k + 40)), 0) * Math.sqrt(2 / 3)
const own = (j: number, t: number) => three(t, j + 7, 1.5, 3.6), river = (t: number) => three(t, 3, .7, 1.5)
interface Sea { t: number; ownK?: number; comK?: number }
const lift = (j: number, { t, ownK = 1, comK = 1 }: Sea) => comK * Math.sqrt(RHO) * river(t) + ownK * Math.sqrt(1 - RHO) * own(j, t)
/** 船板的高度：就是各条船的平均（以「一条船的波动」为 1） */
const deck = (n: number, sea: Sea) => { let s = 0, w = 0; for (let j = 0; j < Math.ceil(n); j++) { const k = clamp(n - j); s += k * lift(j, sea); w += k } return s / w }
const UP = 46, Y0 = 596 // 一条船的波动画成多少像素；船板平时的高度

const slotOf = (i: number) => i % 2 ? (i + 1) / 2 : -i / 2, boatOf = (o: number) => o > 0 ? 2 * o - 1 : -2 * o
/** 船身。(x,y) 是船舷，挂着往下长 h */
const Hull = ({ x, y, w, h, rot = 0, o }: { x: number; y: number; w: number; h: number; rot?: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${h / (w * 95 / 370)})`} opacity={o}><Prop name="skiff" x={0} y={0} w={w} anchor="top" /></g>
/** 一排船、一块板、一江水。n 可以带小数，不足一条的正从两边划过来 */
function Fleet({ n, sea, y = Y0, children, up = UP, wide }: { n: number; sea: Sea; y?: number; up?: number; children?: ReactNode; wide?: number }) {
  const N = Math.min(n, 10), rows = Math.ceil(n / 10), W = wide ?? 380 + (N - 1) * 98, sp = W / N, bw = clamp(sp * 1.24, 150, 540), bh = clamp(bw * .56, 96, 170)
  const m = deck(n, sea), w = (i: number) => clamp(n - i)
  let sw = 0, so = 0; for (let i = 0; i < Math.ceil(N); i++) { sw += w(i); so += w(i) * slotOf(i) } const mid = so / sw
  // 板子往哪边歪：看前排哪头的船高。只有一条船时，跟着它自己晃
  let xy = 0, xx = 0; for (let i = 0; i < Math.ceil(N); i++) { const x = (slotOf(i) - mid) * sp; xy += w(i) * x * lift(i, sea) * up; xx += w(i) * x * x }
  const solo = clamp(2 - n), tilt = solo * (lift(0, sea) - lift(0, { ...sea, t: sea.t + .4 })) * 5 + (1 - solo) * clamp(-Math.atan(xy / (xx || 1)) * 57.3, -8, 8)
  const row = (r: number) => { const s = r ? 124 : sp, b = r ? 156 : bw, h = r ? 74 : bh, Y = y + r * 50, off = r ? .5 : mid, X = (o: number) => 800 + (o - off) * s, id = (o: number) => r * 25 + boatOf(o)
    // 水面：每个船位的水有多高，船就有多高
    const K = Math.ceil(2100 / s) + 1, line = (dy: number, soft: number) => { const pts: string[] = [], v = (o: number) => lift(id(o), sea) * up * soft; for (let o = -K; o < K; o++) for (let q = 0; q < 6; q++) pts.push(`${(X(o) + q / 6 * s).toFixed(1)} ${(Y + h * .74 + dy - lerp(v(o), v(o + 1), (1 - Math.cos(q / 6 * Math.PI)) / 2) + Math.sin((X(o) + q / 6 * s) / 74 + sea.t * 1.7 + r * 2) * 4.5).toFixed(1)}`); return pts.join('L') }
    const boats = Array.from({ length: Math.min(10, Math.ceil(n - r * 10)) }, (_, i) => { const j = r * 10 + i, k = E.out(clamp(n - j)), o = slotOf(i), side = o > 0 ? 1 : -1, x = lerp(800 + side * 1100, X(o), k); return <Hull key={i} x={x} y={Y + 8 - lift(id(o), sea) * up} w={b} h={h} rot={-(lift(id(o), { ...sea, t: sea.t + .4 }) - lift(id(o), sea)) * 5} /> })
    const last = r === rows - 1, top = line(0, 1)
    return { boats, water: <><path d={`M${top}V1500H-2300Z`} fill="url(#jiang)" opacity={last ? .86 : .7} />{last && [44, 92, 146, 206].map((d, i) => <path key={d} d={`M${line(d, .7 - i * .16)}`} fill="none" stroke="#d5e3cf" strokeWidth="3" strokeDasharray={`${70 + i * 40} ${46 + i * 30} ${24 + i * 9} ${60 + i * 22}`} opacity={.4 - i * .07} />)}<path d={`M${top}`} fill="none" stroke="#f0e6c4" strokeWidth="4.5" opacity=".8" /></> } }
  const R = Array.from({ length: rows }, (_, r) => row(r)), dw = W * .96, by = y - m * up, pl = Math.max(2, Math.round(dw / 74))
  return <g><linearGradient id="jiang" gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y + 300}><stop offset="0" stopColor="#4f8f86" /><stop offset=".4" stopColor="#2f7480" /><stop offset="1" stopColor="#1d4f60" /></linearGradient>{R[0].boats}
    <g transform={`rotate(${tilt} 800 ${by})`}><rect x={800 - dw / 2} y={by - 4} width={dw} height="22" rx="3" fill="#9a6a38" stroke={C.zhe} strokeWidth="4" /><path d={`M${800 - dw / 2 + 6} ${by + 2}H${800 + dw / 2 - 6}`} stroke="#d9ae6c" strokeWidth="4" />
      {Array.from({ length: pl }, (_, i) => <path key={i} d={`M${800 - dw / 2 + (i + .5) * dw / pl} ${by}v16`} stroke={C.zhe} strokeWidth="3" opacity=".6" />)}
      <g transform={`translate(0 ${by - y})`}>{children}</g></g>
    {R[0].water}{R.slice(1).map((q, i) => <g key={i}>{q.boats}{q.water}</g>)}</g>
}
/** 矮桌上一桌饭，(x,y) 是桌脚。splash 是汤洒得多凶 */
function Table({ c, x, y, s = 1, sea, n }: { c: FrameCtx; x: number; y: number; s?: number; sea: Sea; n: number }) {
  const drops = Array.from({ length: 12 }, (_, i) => { const k = Math.floor(sea.t / .07) - i, t0 = k * .07, a = deck(n, { ...sea, t: t0 }) - deck(n, { ...sea, t: t0 - .3 }), q = (sea.t - t0) / .75; return Math.abs(a) > .62 && q < 1 ? { k, q, v: Math.min(2, Math.abs(a)) } : null })
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-92 0L-84 -62M92 0L84 -62" stroke="#5a2f16" strokeWidth="12" strokeLinecap="round" /><path d="M-112 -74H112L104 -56H-104Z" fill="#8a3f22" stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" /><path d="M-106 -71H106" stroke="#cf8650" strokeWidth="4" />
    <ellipse cx="-66" cy="-79" rx="30" ry="7" fill="#e2ebe9" stroke={C.shiqing} strokeWidth="3" /><path d="M-88 -82q18 -16 38 -2l9 -7v13l-9 -4q-20 10 -38 0Z" fill="#c06a3c" stroke={C.zhe} strokeWidth="2.5" />
    <ellipse cx="68" cy="-79" rx="27" ry="7" fill="#e2ebe9" stroke={C.shiqing} strokeWidth="3" />{[-11, 0, 11, -5, 6].map((d, i) => <circle key={i} cx={68 + d} cy={i > 2 ? -95 : -86} r="7.5" fill="#d8ae56" stroke={C.zhe} strokeWidth="2.5" />)}
    <path d="M-32 -108Q-28 -76 0 -76T32 -108Z" fill="#e2ebe9" stroke={C.shiqing} strokeWidth="3.5" /><ellipse cx="0" cy="-108" rx="32" ry="8" fill="#c9862f" stroke={C.shiqing} strokeWidth="3.5" />
    {[-10, 8].map((d, i) => <path key={i} d={`M${d} -120q${sway(c.t, 9, 2.2, i)} -14 0 -26t0 -24`} fill="none" stroke="#fff7e0" strokeWidth="4" strokeLinecap="round" opacity=".5" />)}
    {drops.map(d => d && <circle key={d.k} cx={(hash(d.k, 1) - .5) * 150 * d.q * d.v} cy={-112 - (150 + hash(d.k, 2) * 90) * d.v * .6 * (d.q - d.q * d.q * 1.15)} r={3 + hash(d.k, 3) * 4} fill="#c9862f" stroke="#7d4a12" strokeWidth="1.5" />)}
  </g>
}
/** 一根水尺：红旗是此刻的高低，深色一段是平常晃的幅度 */
function Gauge({ x, y = 330, v, s, label, k = 4.2, color = C.zhusha, d = 0, size = 76 }: { x: number; y?: number; v: number; s: number; label?: string; k?: number; color?: string; d?: number; size?: number }) {
  const h = 40 * k, f = y - clamp(v * SIG, -40, 40) * k
  return <g><rect x={x - 11} y={y - h} width="22" height={h * 2} rx="6" fill="#d9c69c" stroke={C.zhe} strokeWidth="4" />{[-30, -20, -10, 0, 10, 20, 30].map(q => <path key={q} d={`M${x - 11} ${y - q * k}h${q % 30 ? 10 : 22}`} stroke={C.zhe} strokeWidth="3" />)}
    <rect x={x - 11} y={y - s * k} width="22" height={s * k * 2} fill={color} opacity=".62" /><path d={`M${x + 13} ${f}l58 -17v34Z`} fill={color} stroke={C.zhe} strokeWidth="3" strokeLinejoin="round" /><circle cx={x} cy={f} r="8" fill={C.zhe} />
    <T x={x} y={y - h - 22} size={size} halo color={color}>{say(s, d)}</T>{label && <T x={x} y={y + h + 48} size={40} halo>{label}</T>}</g>
}
/** 近景的一碗汤。(0,0) 是碗底；slosh 是汤面往哪边歪 */
function Bowl({ c, steam = true, slosh = 0 }: { c: FrameCtx; steam?: boolean; slosh?: number }) {
  return <g><linearGradient id="ci" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#f3f3e6" /><stop offset=".55" stopColor="#dde7e2" /><stop offset="1" stopColor="#9db8bb" /></linearGradient><linearGradient id="tang" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a8641e" /><stop offset="1" stopColor="#dda045" /></linearGradient>
    <path d="M-116 -92Q-106 -20 -44 -8L-40 6H40L44 -8Q106 -20 116 -92Z" fill="url(#ci)" stroke="#24506b" strokeWidth="4" strokeLinejoin="round" /><path d="M-44 -8Q0 2 44 -8" fill="none" stroke="#24506b" strokeWidth="3" />
    <path d="M-109 -62Q0 -30 109 -62M-103 -50Q0 -17 103 -50" fill="none" stroke={C.shiqing} strokeWidth="3" />{[-72, -36, 0, 36, 72].map(x => <path key={x} d={`M${x - 14} ${-36 - (x / 72) ** 2 * 10 + 6}q7 -13 14 -2q7 -11 14 0`} fill="none" stroke={C.shiqing} strokeWidth="3" strokeLinecap="round" />)}
    <ellipse cy="-92" rx="116" ry="25" fill="#f3f3e6" stroke="#24506b" strokeWidth="4" /><g transform={`rotate(${slosh} 0 -92)`}><ellipse cy="-90" rx="103" ry="19" fill="url(#tang)" />{[[-46, -92], [-12, -84], [30, -94], [58, -86], [6, -98]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={7 + i % 2 * 3} ry="3.4" fill={i % 2 ? '#f0c977' : C.shilv} transform={`rotate(${i * 34} ${x} ${y})`} />)}<path d="M-84 -94q30 -10 70 -10" stroke="#ffe3a6" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" /></g>
    {steam && <g style={{ filter: 'blur(5px)' }}>{[-44, 6, 50].map((d, i) => <path key={i} d={`M${d} -122q${sway(c.t, 26, 2.8, i)} -40 0 -78t${sway(c.t, 16, 3.4, i)} -74`} fill="none" stroke="#fff7e0" strokeWidth="13" strokeLinecap="round" opacity=".42" />)}</g>}</g>
}
/** 一片菜叶 */
const Leaf = ({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M-46 6Q-30 -26 4 -22Q40 -22 50 4Q26 24 -4 18Q-30 20 -46 6Z" fill={C.shilv} stroke="#1f5244" strokeWidth="4" /><path d="M-44 6Q0 -4 46 3M-14 0l-6 -14M8 -1l4 -15M-4 1l2 13M18 0l8 11" fill="none" stroke="#cfe6c4" strokeWidth="3" /></g>
/** 汤：从 (x0,y0) 泼到 (x1,y1)。一股主流，四周溅开些水珠 */
function Splash({ t, x0, y0, x1, y1, n = 46, s = 1 }: { t: number; x0: number; y0: number; x1: number; y1: number; n?: number; s?: number }) {
  if (t <= 0 || t > 1.6) return null
  const P = (u: number): [number, number] => [lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 130 * s], a = clamp((t - .16) / .4), b = clamp(t / .34), body = Array.from({ length: 13 }, (_, i) => { const u = lerp(a, b, i / 12), [x, y] = P(u), w = Math.sin(i / 12 * Math.PI) ** .7 * (34 + 12 * Math.sin(i * 1.9 + t * 20)) * s; return [x, y, w] as const })
  return <g fill="#c9862f" stroke="#7d4a12" strokeWidth={3.5 * Math.sqrt(s)} strokeLinejoin="round">
    {b - a > .04 && <><path d={through([...body.map(([x, y, w]) => [x, y - w] as const), ...[...body].reverse().map(([x, y, w]) => [x, y + w] as const)]) + 'Z'} /><path d={`M${body.slice(2, 11).map(([x, y, w]) => `${x} ${y - w * .4}`).join('L')}`} fill="none" stroke="#f0c070" strokeWidth={7 * s} strokeLinecap="round" /></>}
    {Array.from({ length: n }, (_, i) => { const late = i % 2, q = (t - (late ? .34 : hash(i, 1) * .16)) / (late ? .7 : .46 + hash(i, 2) * .2); if (q <= (late ? .16 : 0) || q >= 1) return null; const an = hash(i, 3) * 6.283, d = (120 + hash(i, 4) * 210) * s, o = late ? P(1) : P(q), pos = (v: number): [number, number] => late ? [o[0] + Math.cos(an) * d * v, o[1] + Math.sin(an) * d * v * .8 + v * v * 170 * s] : [P(v)[0] + Math.cos(an) * d * .5 * v, P(v)[1] + Math.sin(an) * d * .5 * v]
      const [x, y] = pos(q), [x2, y2] = pos(Math.min(1, q + .04)), r = (6 + hash(i, 5) * 12) * s; return <path key={i} d={`M${-r * 2.2} 0C${-r} ${-r * .3} ${-r * .5} ${-r} ${r * .3} ${-r}A${r} ${r} 0 0 1 ${r * .3} ${r}C${-r * .5} ${r} ${-r} ${r * .3} ${-r * 2.2} 0Z`} strokeWidth={2.5 * Math.sqrt(s)} transform={`translate(${x} ${y}) rotate(${Math.atan2(y2 - y, x2 - x) * 57.3}) scale(${1 - q * .35})`} opacity={clamp((1 - q) * 4)} /> })}</g>
}

const COUNT = (n: number, y = 150) => <T x={800} y={y} size={56} halo>{`${Math.round(n)} 条船`}</T>

const film: Film = {
  id: 'diversification', title: '江上一顿饭', music: 'xing',
  logline: '阿舟请客，汤泼了钱婆婆一脸。要让一桌饭在江上放稳，得拴几条船？',
  poster: { beat: 'splash', t: 2.2 },
  beats: [
    {
      kind: 'shot', id: 'lunch', enter: 'cut', pad: .1, cues: [{ at: .1, sfx: 'water', gain: .5 }],
      lines: [
        { who: 'azhou', text: '钱婆婆，这顿我请！吃好了，借我点本钱跑船。', style: 'generous host, a bit too eager' },
        { who: 'qianpo', text: '白请？天底下哪有白吃的饭……', style: 'suspicious, amused' },
      ],
      scene: c => { const sea = { t: c.t + 3 }; return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur * .55, 800, 445, 1.42], [c.dur, 800, 445, 1.5]]}>
        <Backdrop set="river" dim={.12} />
        <Fleet n={1} sea={sea} wide={560}><Table c={c} x={800} y={Y0} sea={sea} n={1} /><Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(0, .55), 'muse']]} x={630} y={Y0} h={310} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'stern']]} x={975} y={Y0} h={310} shadow={false} /></Fleet>
      </Cam> },
    },
    {
      kind: 'shot', id: 'splash', enter: 'cut', lead: 1.1, cues: [{ at: .02, sfx: 'whoosh' }, { at: .36, sfx: 'water', gain: 1 }, { at: .42, sfx: 'drum', gain: .8 }],
      lines: [
        { who: 'azhou', text: '浪、浪大。', style: 'mortified, tiny voice' },
        { who: 'qianpo', text: '你的买卖也这个样。好的时候多三成，坏的时候少三成。叫我怎么借？', style: 'icy calm, wiping her face' },
      ],
      scene: c => { const o = { x: 1090, y: 1200, h: 1080 }, [hx, hy] = spot('qianpo', c.t < 1.3 ? 'weigh' : 'stern', 'head', o), k = ramp(c.t, 0, .4, E.out), g = ramp(c.t, c.at(1, .3), c.at(1, .5)); return <Cam c={c} path={[[0, 860, 450, 1.12], [.5, 880, 440, 1.2, E.out], [1.1, 800, 450, 1.02]]}>
        <Backdrop set="river" soft={1} dim={.2} />
        <Actor c={c} who="azhou" pose="oops" x={150} y={1240} h={1000} shadow={false} o={ramp(c.t, .7, 1.1)} />
        <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [1.3, 'stern']]} {...o} tilt={[[.3, 0], [.45, 7], [.9, 0]]} shadow={false} />
        {c.t > .1 && <Leaf x={lerp(600, hx + 34, ramp(c.t, .1, .5, E.lin))} y={lerp(560, hy - 150, ramp(c.t, .1, .5, E.lin)) - Math.sin(ramp(c.t, .1, .5, E.lin) * Math.PI) * 210} s={1.5} rot={lerp(300, -14, ramp(c.t, .1, .55, E.out))} />}
        {c.t > .55 && <>{[[-60, 60, 16], [-20, 120, 12], [60, 90, 14], [-90, 10, 11], [20, 170, 10]].map(([dx, dy, r], i) => <path key={i} d={`M${hx + dx} ${hy + dy + (c.t * 26 + i * 17) % 40 - r * 2.2}q${r} ${r * 1.8} 0 ${r * 2.6}q${-r} ${-r * .8} 0 ${-r * 2.6}`} fill="#c9862f" stroke="#7d4a12" strokeWidth="3" />)}</>}
        <g transform={`translate(${lerp(430, 640, k)} ${lerp(700, 560, k) + ramp(c.t, .4, 1, E.in) * 600}) rotate(${lerp(0, 105, k)}) scale(1)`}><Bowl c={c} steam={false} slosh={-5} /></g>
        <Splash t={c.t} x0={560} y0={560} x1={hx} y1={hy} />
        {g > 0 && <g opacity={g}><Gauge x={620} y={340} v={lift(0, { t: c.t + 3 })} s={sd(1)} label="一条船的赚头" k={4.6} /></g>}
      </Cam> },
    },
    {
      kind: 'guess', id: 'guess', enter: 'fade', min: 0, max: 30, step: 1, start: 30, auto: 3, truth: sd(10), show: '±{}%',
      lines: [
        { who: 'aman', text: '一条船晃，那就拴十条！板子一铺，桌子摆中间。', style: 'bright idea' },
        { who: 'aman', text: '一条晃三成，十条一块儿晃几成？', style: 'curious, challenging' },
      ],
      prompt: '一条船上下晃 30%。十条拴在一起，桌子晃多少？',
      scene: c => { const v = +c.vars.guess, sea = { t: c.t + 3 }, u = lift(0, sea) * v / SIG; return <Cam c={c} path={[[0, 800, 450, 1.03]]}><Backdrop set="river" soft={.6} dim={.12} />
        {Array.from({ length: 10 }, (_, i) => <Hull key={i} x={585 + i * 99} y={578 - u * 60 * ramp(c.t, c.at(0, .6), c.at(0, .8)) + sway(c.t, 9, 2.6, i)} w={150} h={84} rot={sway(c.t, 2.4, 3, i)} o={ramp(c.t, c.at(0, .35) + i * .07, c.at(0, .35) + i * .07 + .3)} />)}
        <Fade c={c} from={c.at(0, .6)}><g transform={`translate(0 ${-u * 60})`}><rect x="530" y="556" width="1000" height="20" rx="3" fill="#9a6a38" stroke={C.zhe} strokeWidth="4" /><Table c={c} x={1030} y={556} s={1.25} sea={{ t: 0, ownK: 0, comK: 0 }} n={1} /></g></Fade>
        <Fade c={c} from={c.at(1, .1)}><Gauge x={1400} y={300} v={u} s={v} k={3.4} color={C.shiqing} /></Fade>
        <Fade c={c} from={c.at(1, .3)}><T x={760} y={220} size={54} halo color={C.shiqing}>你猜</T></Fade>
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'think']]} x={230} y={1130} h={980} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'join', enter: 'fade', pad: 1.1, cues: Array.from({ length: 9 }, (_, i) => ({ at: { line: 1, f: .02 + i * .085 }, sfx: 'wood' as const, gain: .4 })),
      lines: { by: 'guess', cases: { low: join('没那么神。看好了。'), near: join('你是跑过船吧？看好了。'), high: join('比你想的稳。看好了。') }, fallback: join('看好了。') },
      scene: c => { const n = 1 + 9 * ramp(c.t, c.at(1, 0), c.at(1, .78), E.lin), sea = { t: c.t + 3 }, m = deck(n, sea), a = ramp(c.t, c.at(1, .2), c.at(1, .3)) * (1 - ramp(c.t, c.at(1, .86), c.at(1, 1))), N = Math.min(n, 10), W = 380 + (N - 1) * 98
        return <Cam c={c} path={[[0, 800, 480, 1.4], [c.at(1), 800, 480, 1.4], [c.at(1, .6), 800, 450, 1.02], [c.dur, 800, 450, 1]]}><Backdrop set="river" dim={.06} />
          <Fleet n={n} sea={sea}><Table c={c} x={800} y={Y0} sea={sea} n={n} /><Actor c={c} who="qianpo" pose="weigh" x={1000} y={Y0} h={330} shadow={false} o={ramp(n, 2, 3)} /><Actor c={c} who="azhou" pose="look" x={600} y={Y0} h={330} shadow={false} o={ramp(n, 2, 3)} /></Fleet>
          {a > 0 && Array.from({ length: Math.floor(n) }, (_, i) => { const v = lift(i, sea) - m, x = 800 + slotOf(i) * W / N + (N > 2 ? 0 : 0), up = v > 0; return Math.abs(v) > .22 && <Arrow key={i} from={[x, 716]} to={[x, 716 - v * 64]} bend={0} w={13} color={up ? '#fff0b8' : '#ffb08c'} o={a} /> })}
          {c.t > c.at(1, .3) && <Gauge x={1440} y={300} v={m} s={sd(n)} k={3.4} />}{COUNT(n, 130)}
        </Cam> },
    },
    {
      kind: 'shot', id: 'eat', enter: 'cut', cues: [{ at: { line: 0, f: .1 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'qianpo', text: '嗯，汤能喝了。赚头呢，摊薄了没有？', style: 'mouth half full, testing him' },
        { who: 'azhou', text: '没有！十条船平均，该赚几成还是几成。', style: 'proud' },
      ],
      scene: c => { const sea = { t: c.t + 21.4 }, cut = c.at(1) - .15, o = { x: 1010, y: 1210, h: 1060 }, [px, py] = spot('qianpo', 'invite', 'hand', o)
        if (c.t < cut) return <Cam c={c} path={[[0, 800, 450, 1], [cut, 790, 440, 1.07]]}><Backdrop set="river" soft={1} />
          <g transform={`translate(0 ${-deck(10, sea) * 16})`}><Actor c={c} who="qianpo" pose="invite" {...o} shadow={false} />
            <g transform={`translate(${px - 34} ${py - 6}) scale(1.12)`}><Bowl c={c} slosh={deck(10, sea) * 3} /></g></g>
        </Cam>
        return <Cam c={c} path={[[cut, 760, 440, 1.45], [c.dur, 760, 440, 1.56]]}><Backdrop set="river" />
        <Fleet n={10} sea={sea}><Actor c={c} who="aman" pose="proud" x={470} y={Y0} h={330} shadow={false} /><Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1), 'look']]} x={650} y={Y0} h={330} shadow={false} /><Table c={c} x={835} y={Y0} sea={sea} n={10} s={1.05} /><Actor c={c} who="qianpo" pose="invite" x={1040} y={Y0} h={330} shadow={false} /></Fleet>
      </Cam> },
    },
    {
      kind: 'dial', id: 'boats', min: 1, max: 40, step: 1, start: 10, auto: 30, show: '{} 条', bands: [{ max: 5, id: 'few' }, { max: 20, id: 'some' }, { max: 40, id: 'many' }],
      lines: [{ who: 'azhou', text: '再加！加到它一动不动！', style: 'carried away' }],
      prompt: '加船。你能让桌子一点都不晃吗？',
      scene: c => <Wide c={c} n={+c.vars.boats} />,
    },
    {
      kind: 'shot', id: 'swell', enter: 'cut', pad: 1.2, cues: [{ at: { line: 1, f: .44 }, sfx: 'water', gain: 1 }, { at: { line: 1, f: .46 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'boats', cases: { few: two('才这几条，当然晃。'), some: two('稳多了。可它还在晃。'), many: two('几十条了！怎么还在晃？') }, fallback: two('怎么还在晃？') },
      scene: c => {
        // 两件事分先后：先只剩一排船，看小浪各晃各的；小浪淡掉，静一下，再整个江面连船一起抬；最后船加到四十条，照样抬
        const own = +c.vars.boats, a = c.at(1, .12), b = c.at(1, .46), more = ramp(c.t, c.at(1, .7), c.at(1, .86)), n = own + (10 - own) * ramp(c.t, c.at(1) - .3, a) + 30 * more, calm = ramp(c.t, b - .75, b - .15), k = ramp(c.t, b, b + .7), sea = { t: c.t + 12, comK: 1 - ramp(c.t, a - .5, a + .2) + k * 1.9, ownK: 1 - calm }, m = deck(n, sea), sm = ramp(c.t, a, a + .4) * (1 - calm), end = ramp(c.t, c.at(1, .8), c.at(1, .9)), side = Math.min(240, (380 + (Math.min(n, 10) - 1) * 98) * .48 - 42) // 船少板子短，人往桌边靠
        return <Cam c={c} path={[[0, 800, 450, 1], [a, 800, 450, 1], [a + .8, 800, 560, 1.3], [b - .4, 800, 560, 1.3], [b + .1, 800, 450, 1]]}><Backdrop set="river" dim={.1 + .16 * k} />
          <Fleet n={n} sea={sea}><Table c={c} x={800} y={Y0} sea={sea} n={n} s={lerp(.72, 1.1, clamp((n - 1) / 2))} /><Actor c={c} who="azhou" pose={[[0, 'muse'], [b, 'look']]} x={800 - side} y={Y0} h={290} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [b + .2, 'shock']]} x={800 + side} y={Y0} h={290} shadow={false} /></Fleet>
          {sm > 0 && Array.from({ length: 10 }, (_, i) => { const v = lift(i, sea) - m; return Math.abs(v) > .2 && <Arrow key={i} from={[800 + (slotOf(i) - .5) * 126, 716]} to={[800 + (slotOf(i) - .5) * 126, 716 - v * 60]} bend={0} w={12} color={v > 0 ? '#fff0b8' : '#ffb08c'} o={sm} /> })}
          {k > .1 && [230, 1370].map(x => <g key={x} transform={`translate(0 ${-river(sea.t) * 20})`}><Arrow from={[x, 700]} to={[x, 470]} bend={0} w={13} color="#fff0b8" p={k} /></g>)}
          {end > 0 && <g opacity={end}><T x={800} y={150} size={48} halo>船再多，也还剩</T><BigNum v={FLOOR} x={800} y={262} size={110} fmt={v => say(v, 1)} color={C.zhusha} /></g>}
        </Cam>
      },
    },
    {
      kind: 'choose', id: 'rest', auto: 'tea', enter: 'fade',
      lines: [
        { who: 'qianpo', text: '本钱我出，先借十条船的。剩下这点晃，怎么办？', style: 'all business' },
      ],
      prompt: '先借十条船。剩下的颠簸，怎么减？',
      options: [{ id: 'more', text: '再加二十条船' }, { id: 'tea', text: '一半投山上茶园' }, { id: 'best', text: '挑最好的船全押' }],
      scene: c => { const v = String(c.vars.rest); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 440, 1.05]]}><Backdrop set="river" soft={1} dim={.18} />
        <Actor c={c} who="aman" pose={v === 'tea' ? 'cheer' : 'think'} x={260} y={1090} h={880} shadow={false} /><Actor c={c} who="azhou" pose={v === 'best' ? 'look' : 'muse'} x={1390} y={1130} h={880} face="L" shadow={false} />
        <Actor c={c} who="qianpo" pose="weigh" x={840} y={1130} h={960} shadow={false} />
        {v === 'more' && [0, 1, 2, 3, 4].map(i => <Prop key={i} name="skiff" x={440 + i * 60} y={260 - i % 2 * 40} w={190} />)}{v === 'tea' && <Prop name="grove" x={650} y={300} h={210} />}{v === 'best' && <Prop name="ship" x={600} y={310} h={230} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'result', enter: 'scroll', pad: 1, cues: v => v.rest === 'best' ? [{ at: { line: 0, f: 1 }, sfx: 'water', gain: 1 }, { at: { line: 0, f: 1, dt: .1 }, sfx: 'drum' }] : v.rest === 'more' ? [{ at: 1, sfx: 'wood' }, { at: { line: 1 }, sfx: 'water', gain: .6 }] : [{ at: { line: 0, f: .8 }, sfx: 'pluck' }],
      lines: { by: 'rest', cases: {
        more: [{ who: 'azhou', text: '三十条！晃得……还是一成七。', style: 'triumph deflating' }, { who: 'qianpo', text: '船再多，也在一条江上。', style: 'knew it' }],
        tea: [{ who: 'aman', text: '茶园也有好年坏年，可它不看江水的脸色。一成八，降到一成三！', style: 'working it out, excited' }, { who: 'qianpo', text: '这才叫两样东西。', style: 'approving' }],
        best: [{ who: 'azhou', text: '就这条！稳当，我拿脑袋担——', style: 'swaggering, cut off', rest: .5 }, { who: 'qianpo', text: '……又是三成。十条，给我拴回去。', style: 'flat, dripping' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.rest)
        if (v === 'more') { const n = 10 + 20 * ramp(c.t, .8, c.at(0, .8), E.lin); return <Wide c={c} n={n} husk /> }
        if (v === 'best') { const sea = { t: c.t + 3 }, hit = c.at(0, 1), k = c.t - hit, [hx, hy] = spot('qianpo', 'weigh', 'head', { x: 985, y: Y0, h: 310 }); return <Cam c={c} path={[[0, 800, 470, 1.15], [hit, 800, 482, 1.3], [hit + .4, 850, 480, 1.42, E.out]]}><Backdrop set="river" dim={.1} />
          <Fleet n={1} sea={sea} wide={560}><Table c={c} x={800} y={Y0} sea={sea} n={1} /><Actor c={c} who="azhou" pose={[[0, 'look'], [hit, 'oops']]} x={630} y={Y0} h={310} shadow={false} /><Actor c={c} who="qianpo" pose="weigh" x={985} y={Y0} h={310} tilt={[[hit + .3, 0], [hit + .45, 7], [hit + .9, 0]]} shadow={false} />{k > .5 && <Leaf x={hx + 10} y={hy - 43} s={.46} rot={-14} />}</Fleet>
          <Splash t={k} x0={820} y0={480} x1={hx} y1={hy} s={.42} /></Cam> }
        const f = (h: number) => { const s = { t: c.t + 12 }; let q = 0; for (let j = 0; j < 10; j++) q += h ? Math.sqrt(1 - RHO) * own(j + 60, s.t) : lift(j, s); return q / 10 + (h ? Math.sqrt(RHO) * three(s.t, 91, .7, 1.5) : 0) }, a = f(0), b = f(1), g = ramp(c.t, c.at(0, .62), c.at(0, .8))
        return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="river" dim={.04} />
          <Prop name="m2" x={1270} y={690} w={880} /><Prop name="grove" x={1080} y={640} h={130} /><Prop name="trees" x={1440} y={590} h={150} /><Prop name="village" x={1270} y={650} h={125} /><Prop name="grove" x={1500} y={650} h={130} />
          <g transform="translate(-130 268) scale(.62)"><Fleet n={10} sea={{ t: c.t + 12 }}><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .62), 'cheer']]} x={1080} y={Y0} h={400} shadow={false} /><Table c={c} x={800} y={Y0} sea={{ t: c.t + 12 }} n={10} s={1.3} /><Actor c={c} who="azhou" pose="look" x={540} y={Y0} h={400} shadow={false} /></Fleet></g>
          <Gauge x={350} y={270} v={a} s={sd(10)} label="十条船" k={2.9} color={C.shiqing} /><Gauge x={1290} y={270} v={b} s={sd(10)} label="十片茶园" k={2.9} color={C.shilv} />
          {g > 0 && <g opacity={g}><Gauge x={800} y={270} v={(a + b) / 2} s={TEA} label="各拿一半" k={2.9} size={100} /></g>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'bill', enter: 'fade', pad: 2, cues: [{ at: { line: 2, f: .35 }, sfx: 'page' }, { at: { line: 2, f: 1, dt: .5 }, sfx: 'gong', gain: .4 }],
      lines: [
        { who: 'qianpo', text: '记着：数船没用，得数水。', style: 'laying down the rule' },
        { who: 'qianpo', text: '赚头没少，颠簸少了。这顿饭，倒真是白吃的。', style: 'patting her stomach, satisfied' },
        { who: 'azhou', text: '饭是白吃的。绳子钱，您看记谁账上？', style: 'innocent, sliding a bill over' },
      ],
      scene: c => { const sea = { t: c.t + 21.4 }, k = ramp(c.t, c.at(2, .3), c.at(2, .5), E.back), cut = c.at(2) - .15
        if (c.t >= cut) return <Cam c={c} path={[[cut, 800, 450, 1.02], [c.at(2, 1) + .3, 800, 450, 1.02], [c.dur, 1010, 420, 1.24]]}><Backdrop set="river" soft={1} dim={.1} />
          <Actor c={c} who="azhou" pose="oops" x={270} y={1200} h={960} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(2, 1) + .2, 'stern']]} x={1270} y={1190} h={1010} shadow={false} />
          {k > 0 && <g transform={`translate(${lerp(480, 850, k)} ${lerp(560, 330, k)}) scale(${lerp(.4, 1, k)})`}><Slip x={0} y={0} h={500} size={68} cols={['拴船绳', { text: c.vars.rest === 'more' ? '二十九根' : '九根', color: C.zhusha }]} rot={-4} /></g>}
        </Cam>
        const pan = .5 + .14 * ramp(c.t, 0, cut, E.lin)
        return <g><Backdrop scene="sea" pan={pan} />
          <g transform="translate(400 424) scale(.5)"><Fleet n={10} sea={{ ...sea, comK: .5 }}><Actor c={c} who="aman" pose="proud" x={470} y={Y0} h={380} shadow={false} /><Actor c={c} who="azhou" pose="muse" x={665} y={Y0} h={380} shadow={false} /><Table c={c} x={850} y={Y0} sea={sea} n={10} s={1.15} /><Actor c={c} who="qianpo" pose="invite" x={1070} y={Y0} h={380} shadow={false} /></Fleet></g>
      </g> },
    },
  ],
}
/** 远景：几条、几十条船 */
function Wide({ c, n, husk }: { c: FrameCtx; n: number; husk?: boolean }) {
  const sea = { t: c.t + 12 }, m = deck(n, sea)
  return <g><Backdrop set="river" dim={.05} /><Fleet n={n} sea={sea}><Table c={c} x={800} y={Y0} sea={sea} n={n} s={n < 2 ? .8 : 1.1} />{n >= 3 && <><Actor c={c} who="azhou" pose={husk ? [[0, 'look'], [c.at(0, .5), 'oops']] : 'look'} x={600} y={Y0} h={330} shadow={false} /><Actor c={c} who="qianpo" pose="weigh" x={1020} y={Y0} h={330} shadow={false} /></>}</Fleet>
    <Gauge x={1440} y={300} v={m} s={sd(n)} k={3.4} d={1} />{COUNT(n, 130)}</g>
}
function join(first: string): Line[] { return [{ who: 'narrator', text: first }, { who: 'narrator', text: '这条刚被顶起来，那条正往下落。你高我低，抵掉了。三成，剩一成八。' }] }
function two(first: string): Line[] { return [{ who: 'azhou', text: first, style: 'baffled' }, { who: 'narrator', text: '浪有两种。船底下的小浪，各晃各的，抵得掉。一江大水，一起涨，一起落，加多少船也抵不掉。' }] }
export default film

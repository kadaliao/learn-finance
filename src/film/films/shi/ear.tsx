import type { ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, E, Fade, Formula, Pile, Shadow, Slip, T, Tag, fmt, lerp, pulse, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数：借一万，年利 12%，一年。结一次息切一刀
const P = 10000, R = .12, M = 12
const ear = (m: number, r = R) => (1 + r / m) ** m - 1, TOP = Math.exp(R) - 1 // 房梁：12.7497%
const owe = (m: number, r = R) => P * ear(m, r), part = (k: number) => P * R / M * (1 + R / M) ** k // 第 k+1 个月生的息
const LOW = .119, YEARLY = .123, A = owe(12, LOW), B = owe(1, YEARLY) // 1257 对 1230
const pc = (x: number, d = 2) => `${(x * 100).toFixed(d)}%`

// —— 年糕：案板往下是 12%，往上全是「利息生的利息」。案板到房梁正好是 0.75 个百分点 ——
const BOARD = 640, BEAM = 150, over = (m: number) => (ear(m) - R) / (TOP - R) * (BOARD - BEAM)
/** 一截年糕：米白、软软的、上下有弧度 */
function Slab({ x, y, w, h, tone = 0, top = false }: { x: number; y: number; w: number; h: number; tone?: number; top?: boolean }) {
  if (h <= 0) return null
  const b = Math.min(7, h * .4)
  return <g><path d={`M${x - w / 2} ${y}Q${x - w / 2 - b} ${y - h / 2} ${x - w / 2 + 2} ${y - h}Q${x} ${y - h - (top ? 16 : 3)} ${x + w / 2 - 2} ${y - h}Q${x + w / 2 + b} ${y - h / 2} ${x + w / 2} ${y}Q${x} ${y + 4} ${x - w / 2} ${y}Z`} fill={tone ? '#f3dfae' : '#fbf1da'} stroke="#b98f55" strokeWidth={h > 12 ? 3.5 : 1.4} />
    {h > 14 && <path d={`M${x - w * .38} ${y - h * .82}V${y - h * .2}`} stroke="#fff" strokeWidth={w * .05} strokeLinecap="round" opacity=".8" />}</g>
}
/** 蒸出来的那条：m 刀，案板上面分成 m 段 */
function Cake({ c, x, w = 250, m, squash = 0 }: { c: FrameCtx; x: number; w?: number; m: number; squash?: number }) {
  const h = over(m), n = Math.min(m, 60), k = 1 + sway(c.t, .006, 1.7) * (1 - squash)
  return <g>{Array.from({ length: 3 }, (_, i) => <Steam key={i} c={c} x={x - w * .8 + i * w * .8} y={BOARD - 10} seed={i} />)}
    <g transform={`translate(${x} ${BOARD}) scale(${1 + squash * .09} ${k}) translate(${-x} ${-BOARD})`}>
      {h > .5 && <Slab x={x} y={BOARD} w={w} h={h} top />}
      {n > 1 && Array.from({ length: n - 1 }, (_, i) => { const y = BOARD - h * (i + 1) / n; return <path key={i} d={`M${x - w / 2 + 3} ${y}Q${x} ${y + 5} ${x + w / 2 - 3} ${y}`} fill="none" stroke="#b98f55" strokeWidth={n > 40 ? 1.2 : 2.6} opacity=".75" /> })}
      {h > 60 && <><circle cx={x} cy={BOARD - h * .5} r="24" fill={C.zhusha} opacity=".85" /><T x={x} y={BOARD - h * .5 + 12} size={34} color="#fbf1da">福</T></>}</g></g>
}
function Steam({ c, x, y, seed }: { c: FrameCtx; x: number; y: number; seed: number }) { return <path fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity={.2 + .08 * Math.sin(c.t + seed)} d={'M' + Array.from({ length: 12 }, (_, i) => `${(x + Math.sin(i * .7 - c.t * 1.6 + seed * 2) * i * 2.4).toFixed(1)} ${(y - i * 17).toFixed(1)}`).join('L')} /> }
/** 案板和房梁。beam 0..1 房梁露出来没有 */
function Kitchen({ beam = 1, children, hit = 0 }: { beam?: number; children?: ReactNode; hit?: number }) {
  return <g><Backdrop set="bank" soft={1} dim={.22} />{children}
    <g><rect x="130" y={BOARD} width="1340" height="34" rx="6" fill="#8a5a2c" stroke={C.zhe} strokeWidth="5" /><path d={`M150 ${BOARD + 12}H1450M190 ${BOARD + 23}H1390`} stroke="#5a3318" strokeWidth="2.5" opacity=".5" /><rect x="190" y={BOARD + 34} width="60" height="300" fill="#6e4420" /><rect x="1350" y={BOARD + 34} width="60" height="300" fill="#6e4420" /></g>
    {beam > 0 && <g opacity={beam} transform={`translate(0 ${-hit * 5})`}><rect x="-20" y={BEAM - 74} width="1640" height="70" fill="#6e2f1c" stroke={C.zhe} strokeWidth="6" /><path d={`M-20 ${BEAM - 56}H1620M-20 ${BEAM - 24}H1620`} stroke={C.nijin} strokeWidth="3" opacity=".7" /></g>}</g>
}
/** 菜刀 */
const Knife = ({ x, y, rot = 0, s = 1 }: { x: number; y: number; rot?: number; s?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M0 0L-190 -8Q-206 -40 -190 -86L0 -78Z" fill="#c9d2d0" stroke={C.mo} strokeWidth="5" strokeLinejoin="round" /><path d="M-186 -14L-4 -6" stroke="#fff" strokeWidth="5" /><rect x="0" y="-64" width="104" height="36" rx="14" fill="#7a4a22" stroke={C.mo} strokeWidth="5" /></g>
/** 刀一上一下。返回 0（抬起）..1（剁到底） */
const chop = (t: number, hz = 2.4) => Math.max(0, Math.sin(t * hz * Math.PI * 2)) ** .5

const TALL = 3.7, BASE = 612, SX = (i: number) => 236 + i * 102.5
/** 十二个月，一月一片。高矮就是那个月生的息；red 把超过一百的尖儿染红 */
function Slices({ grow, red, label, children }: { grow: (i: number) => number; red: number; label: number; children?: ReactNode }) {
  return <g><Backdrop set="bank" soft={1} dim={.3} /><rect x="150" y={BASE} width="1300" height="30" rx="6" fill="#8a5a2c" stroke={C.zhe} strokeWidth="5" />
    {Array.from({ length: M }, (_, i) => { const p = grow(i), v = part(i); return p > 0 && <g key={i}><Slab x={SX(i)} y={BASE} w={88} h={v * TALL * p} />{red > 0 && i > 0 && <rect x={SX(i) - 45} y={BASE - v * TALL - 2} width="90" height={(v - 100) * TALL * red + 2} fill={C.zhusha} opacity=".88" />}</g> })}
    {label > 0 && Array.from({ length: M }, (_, i) => <T key={i} x={SX(i)} y={BASE + 74} size={36} halo o={label}>{`${i + 1}月`}</T>)}{children}</g>
}
const said = (first: Line[]): Line[] => [...first, { who: 'narrator', text: '切得越细，每刀长得越少。顶到百分之十二点七五，就再也长不动了。' }]

const film: Film = {
  id: 'ear', title: '切年糕', music: 'xing',
  logline: '说好一分二的利，怎么多出六十八块二毛五？',
  poster: { beat: 'tips', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'short', enter: 'cut', pad: .5, cues: [{ at: .3, sfx: 'coins', gain: .6 }, { at: { line: 1, dt: -.1 }, sfx: 'wood' }],
      lines: [
        { who: 'aman', text: '借一万，年利百分之十二。还你一万一千二，数好啦！', style: 'proud, slapping it down' },
        { who: 'qianpo', text: '还差六十八块二毛五。', style: 'without looking up' },
        { who: 'aman', text: '哪儿冒出来的零头？', style: 'indignant' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 450, 1.04], [c.at(1) - .1, 760, 450, 1.06], [c.at(1) + .5, 1080, 370, 1.5, E.out], [c.at(2) - .05, 1080, 370, 1.5], [c.at(2) + .5, 760, 420, 1.16]]}>
        <Backdrop set="bank" /><Pile x={800} y={800} n={112 * ramp(c.t, .1, 1, E.out)} w={80} per={14} cols={5} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2), 'shock']]} x={430} y={852} h={680} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'stern']]} x={1170} y={850} h={680} />
        <Fade c={c} from={c.at(0, .7)} to={c.at(1) - .2}><Tag x={800} y={520} size={46}>11,200</Tag></Fade><Fade c={c} from={c.at(2) + .3}><Tag x={800} y={500} size={50} color={C.zhusha}>还差 68.25</Tag></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'slices', enter: 'fan', pad: 1.3, lead: 1, cues: [{ at: { line: 0, f: .8 }, sfx: 'wood' }, { at: { line: 1, f: .1 }, sfx: 'drop', gain: .4 }],
      lines: [
        { who: 'qianpo', text: '条子上写的，一月结一回。结一回，切一刀。', style: 'explaining, brisk' },
        { who: 'qianpo', text: '头一个月，生息一百。并进本钱，下个月就生一百零一。', style: 'explaining, brisk' },
      ],
      scene: c => { const at = (i: number) => i < 2 ? c.at(1, [.08, .6][i]) : c.at(1, .86) + (i - 2) * .1, q = ramp(c.t, c.at(1) - .1, c.at(1, .1)), cut = (i: number) => c.at(0, .55) + i * .11
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1, .3), 480, 440, 1.5], [c.at(1, .86), 480, 440, 1.5], [c.at(1, .86) + 1.1, 800, 450, 1]]}><Slices grow={i => ramp(c.t, at(i), at(i) + .35, E.back)} red={0} label={ramp(c.t, c.at(1, .88), c.at(1, 1))}>
          {q < 1 && <g opacity={1 - q}><g transform={`translate(800 ${BASE})`}><Slab x={0} y={0} w={1230} h={170} top /></g>{Array.from({ length: 11 }, (_, i) => { const p = ramp(c.t, cut(i), cut(i) + .1); return p > 0 && <path key={i} d={`M${SX(i) + 51} ${BASE - 182}V${BASE - 182 + 180 * p}`} stroke="#8a5a2c" strokeWidth="5" /> })}</g>}
          {c.t < c.at(1) && <Knife x={lerp(500, 1480, ramp(c.t, cut(0), cut(11), E.lin))} y={BASE - 195 + 50 * chop(c.t, 4.5)} rot={-8} s={1.1} />}
          <Fade c={c} from={c.at(1, .3)}><T x={SX(0)} y={BASE - 100 * TALL - 26} size={34} halo>100</T></Fade><Fade c={c} from={c.at(1, .8)}><T x={SX(1) + 6} y={BASE - 101 * TALL - 26} size={34} halo color={C.zhusha}>101</T></Fade></Slices></Cam> },
    },
    {
      kind: 'shot', id: 'tips', enter: 'cut', pad: .9, cues: [{ at: { line: 0, f: .2 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'narrator', text: '一刀比一刀长。冒出来的尖儿，是利息生的利息。十二个加起来，正好六十八块二毛五。' },
        { who: 'aman', text: '……切得真匀。', style: 'grudging' },
      ],
      scene: c => { const red = ramp(c.t, c.at(0, .22), c.at(0, .45)), sum = ramp(c.t, c.at(0, .6), c.at(0, .8))
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 850, 450, 1.05]]}><Slices grow={() => 1} red={red} label={1}>
          <path d={`M170 ${BASE - 100 * TALL}H1430`} stroke={C.touqing} strokeWidth="4" strokeDasharray="3 13" strokeLinecap="round" opacity={red} />
          <Actor c={c} who="aman" pose="doubt" face="L" x={[[0, 1900], [c.at(1) - .3, 1900], [c.at(1) + .1, 1545, E.out]]} y={1000} h={700} shadow={false} />
          {sum > 0 && <Tag x={800} y={112} size={54} color={C.zhusha} o={sum}>{`尖儿加起来：${fmt(owe(M) - P * R, 2)} 元`}</Tag>}</Slices></Cam> },
    },
    {
      kind: 'choose', id: 'bet', auto: 'endless',
      lines: [{ who: 'aman', text: '那要是切上一万刀，年糕还不得顶破房梁？', style: 'half scared, half thrilled' }],
      prompt: '同样写着 12%，一年结一万次息，利息会怎样？',
      options: [{ id: 'double', text: '翻一倍' }, { id: 'endless', text: '越长越多，没有边' }, { id: 'bit', text: '只多一丁点' }],
      scene: c => { const v = c.vars.bet, up = v === 'double' ? 480 : v === 'endless' ? 900 : v === 'bit' ? 46 : 0; return <g><Kitchen beam={0}><Slab x={1010} y={BOARD} w={230} h={210} />{up > 0 && <><Slab x={1010} y={BOARD - 210} w={230} h={up} tone={1} top /><T x={1240} y={v === 'bit' ? 400 : 300} size={v === 'endless' ? 130 : 70} halo color={C.zhusha}>{v === 'double' ? '×2' : v === 'endless' ? '∞' : '+一点'}</T></>}<Steam c={c} x={1170} y={BOARD - 20} seed={1} /></Kitchen>
        <Knife x={820} y={470 + sway(c.t, 12, 1.6)} rot={-14} s={1.15} /><Actor c={c} who="aman" pose="think" x={420} y={1110} h={960} shadow={false} /></g> },
    },
    {
      kind: 'dial', id: 'cuts', min: 1, max: 365, step: 1, start: 1, auto: 365, show: '切 {} 刀',
      lines: [{ who: 'qianpo', text: '一分二我不动，刀给你。一年切几刀，你说了算。', style: 'daring you' }],
      prompt: '一年结几次息？名义年利率一直是 12%',
      scene: c => { const m = +c.vars.cuts; return <g><Kitchen><Cake c={c} x={560} m={m} /></Kitchen>
        <T x={330} y={BOARD - 18} size={40} halo>12%</T><T x={250} y={BEAM + 46} size={40} halo color={C.zhusha}>12.75%</T>
        <T x={1120} y={256} size={46} halo>{m === 1 ? '一年结一次' : m === 365 ? '天天结' : m === 12 ? '月月结' : `一年结 ${m} 次`}</T><BigNum v={ear(m) * 100} x={1120} y={400} size={140} fmt={v => `${v.toFixed(2)}%`} color={C.zhusha} /><T x={1120} y={490} size={46} halo color={C.touqing}>{`利息 ${fmt(owe(m), 2)} 元`}</T></g> },
    },
    {
      kind: 'shot', id: 'beam', enter: 'cut', pad: .8, cues: [{ at: .2, sfx: 'wood', gain: .5 }, { at: { line: 1, dt: -.2 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'bet', cases: {
        double: said([{ who: 'aman', text: '切！切！切！哎？没翻倍啊！', style: 'chopping frantically, out of breath' }]),
        endless: said([{ who: 'aman', text: '切！切！切！哎？它不长了！', style: 'chopping frantically, out of breath' }]),
        bit: said([{ who: 'aman', text: '切！切！切！还真就多一丁点！', style: 'chopping frantically, out of breath' }]),
      }, fallback: [] },
      scene: c => { const m = Math.round(track(c.t, [[0, 12], [c.at(0, .9), 365, E.in], [c.at(1), 10000]])), go = c.t < c.at(0, .72), k = go ? chop(c.t, 3.2) : 0, end = c.at(1)
        return <Cam c={c} path={[[0, 760, 480, 1.12], [end - .1, 760, 480, 1.12], [end + .7, 620, 330, 1.4], [c.at(1, .55), 620, 330, 1.4], [c.at(1, .55) + .7, 800, 450, 1]]}><Kitchen hit={pulse(c.t, end - .15, .35)}><Cake c={c} x={600} m={m} squash={ramp(c.t, end - .2, end + .2) * .8} /></Kitchen>
          {go && <Knife x={940} y={410 + 140 * k} rot={-12 + 14 * k} s={1.1} />}{!go && <Knife x={870} y={BOARD - 4} rot={0} s={1.05} />}
          <Actor c={c} who="aman" pose={[[0, 'work'], [c.at(0, .72), 'shock']]} face="L" x={1140} y={1000} h={800} shadow={false} />
          <Fade c={c} from={end + .2}><T x={290} y={BEAM + 60} size={48} halo color={C.zhusha}>12.75%</T></Fade><Fade c={c} from={.1} to={end - .2}><T x={300} y={300} size={54} halo>{`${fmt(m, 0)} 刀`}</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'law', enter: 'scroll', pad: 1, cues: [{ at: { line: 0, f: .2 }, sfx: 'page', gain: .5 }, { at: { line: 1, f: .8 }, sfx: 'stamp', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '招牌上写的，叫名义利率。年底真长出来的，叫有效年利率。', style: 'dry, tapping the board' },
        { who: 'laozhou', text: '比条子，先换成有效的再比。', style: 'neat conclusion' },
      ],
      scene: c => { const a = c.at(0, .08), b = c.at(0, .55), f = c.at(1, 0); return <g><Backdrop set="study" soft={.5} />
        <Fade c={c} from={a} dy={30}><Slip x={330} y={330} h={480} size={52} cols={['年利一分二']} /><Tag x={330} y={620} size={44}>名义 12%</Tag></Fade>
        <Fade c={c} from={b} dy={30}><g><rect x="560" y="556" width="330" height="22" rx="5" fill="#8a5a2c" stroke={C.zhe} strokeWidth="4" />{Array.from({ length: 12 }, (_, i) => <Slab key={i} x={725} y={556 - i * 33} w={190} h={33} top={i === 11} />)}</g><Tag x={725} y={620} size={44} color={C.zhusha}>有效 12.68%</Tag></Fade>
        <Arrow from={[455, 330]} to={[590, 330]} bend={-.18} w={11} p={ramp(c.t, b, b + .4)} />
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [f, 'abacus']]} x={1270} y={1140} h={960} shadow={false} />
        {c.t > f - .3 && <rect x="0" y="650" width="1085" height="150" fill="#f0e0b8" opacity={.9 * ramp(c.t, f - .3, f)} />}
        <Formula c={c} x={560} y={738} size={54} at={f} tex={String.raw`\left(1+\frac{12\%}{\k{m}{12}}\right)^{\k{n}{12}}-1\approx\k{e}{12.68\%}`} parts={{ m: { at: f + .3, color: C.shiqing }, n: { at: f + .7, color: C.shiqing }, e: { at: f + 1.2, color: C.zhusha } }} /></g> },
    },
    {
      kind: 'choose', id: 'sign', auto: 'low',
      lines: [{ who: 'qianpo', text: '考考你。还是借一万，借一年。两张条子，签哪张？', style: 'sly' }],
      prompt: '哪张条子，年底付的利息少？',
      options: [{ id: 'low', text: '年利 11.9%，每月结息' }, { id: 'yearly', text: '年利 12.3%，一年结一次' }],
      scene: c => { const v = c.vars.sign, card = (id: string, x: number, big: string, small: string, n: number) => { const on = v === id; return <g opacity={v && !on ? .5 : 1} transform={`translate(${x} 390) rotate(${id === 'low' ? -3 : 3}) scale(${on ? 1.06 : 1})`}><rect x="-196" y="-216" width="410" height="450" fill="#1a1008" opacity=".3" /><rect x="-205" y="-225" width="410" height="450" fill="#f0e0b8" stroke={C.zhe} strokeWidth="6" /><rect x="-187" y="-207" width="374" height="414" fill="none" stroke={C.zhusha} strokeWidth="3" />
        <T x={0} y={-60} size={104} color={C.zhusha}>{big}</T><T x={0} y={20} size={46}>{small}</T>{Array.from({ length: n }, (_, i) => <Slab key={i} x={(i - (n - 1) / 2) * (n > 1 ? 27 : 0)} y={150} w={n > 1 ? 24 : 324} h={66} />)}</g> }
        return <g><Backdrop set="bank" soft={1} dim={.2} />{card('low', 430, '11.9%', '每月结一次', 12)}{card('yearly', 1170, '12.3%', '一年结一次', 1)}<Actor c={c} who="qianpo" pose="weigh" x={800} y={1010} h={800} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'served', enter: 'ink', pad: 1.7, lead: 1,
      cues: v => v.sign === 'low' ? [{ at: { line: 0, f: .8 }, sfx: 'coins', gain: .5 }, { at: { line: 2, f: .9 }, sfx: 'whoosh' }] : [{ at: .3, sfx: 'pluck' }, { at: { line: 1, f: .9 }, sfx: 'wood' }],
      lines: { by: 'sign', cases: {
        low: [{ who: 'qianpo', text: '年底一千二百五十七。那张才一千二百三。', style: 'reading out the bill' }, { who: 'aman', text: '可它写的是十一点九啊！', style: 'wailing' }, { who: 'qianpo', text: '那是名义。多的二十七，拿年糕抵。', style: 'cheerfully merciless' }],
        yearly: [{ who: 'aman', text: '这张！它一年只切一刀！', style: 'confident' }, { who: 'qianpo', text: '一千二百三，省下二十七。这把刀，我收了。', style: 'pleased, putting the knife away' }, { who: 'aman', text: '年糕归我！', style: 'triumphant' }],
      }, fallback: [] },
      scene: c => { const low = c.vars.sign === 'low', go = c.at(2, .45), grab = ramp(c.t, go, go + .4), away = track(c.t, [[go + .3, 0], [go + 1.5, 900, E.in]])
        const cx = low ? lerp(800, 1090, grab) + away : lerp(800, 560, grab), cy = lerp(706, 470, grab)
        return <Cam c={c} path={low ? [[0, 860, 450, 1.08], [c.at(1), 700, 430, 1.2], [c.at(2), 800, 450, 1.05]] : [[0, 700, 440, 1.14], [c.at(1), 900, 440, 1.1], [c.at(2), 740, 450, 1.08]]}><Backdrop set="bank" />
          <g><Shadow x={800} y={842} rx={190} /><rect x="620" y="704" width="360" height="26" rx="6" fill="#8a5a2c" stroke={C.zhe} strokeWidth="5" /><rect x="660" y="730" width="32" height="112" fill="#6e4420" /><rect x="908" y="730" width="32" height="112" fill="#6e4420" /></g>
          <Actor c={c} who="aman" pose={low ? [[0, 'think'], [c.at(1), 'shock'], [go + .3, 'regret']] : [[0, 'point'], [c.at(1), 'think'], [c.at(2), 'cheer']]} x={400} y={852} h={680} />
          <Actor c={c} who="qianpo" pose={low ? [[0, 'weigh'], [c.at(2), 'giggle']] : [[0, 'stern'], [c.at(1), 'giggle']]} face={low ? [[0, 'L'], [go + .25, 'R']] : 'L'} x={low ? [[0, 1200], [go + .3, 1200], [go + 1.6, 2000, E.in]] : 1200} y={850} h={680} />
          <g transform={`rotate(${low ? 0 : -14 * grab} ${cx} ${cy})`}>{Array.from({ length: 6 }, (_, i) => <Slab key={i} x={cx + (i - 2.5) * 46} y={cy} w={43} h={74} />)}</g>
          {!low && c.t < c.at(1, .9) && <Knife x={1000} y={702} s={.8} />}
          <Fade c={c} from={c.at(low ? 0 : 1, .3)}><Tag x={low ? 800 : 880} y={250} size={48} color={low ? C.zhusha : C.shilv}>{low ? `月月结：${fmt(A, 0)} 元` : `一年结：${fmt(B, 0)} 元`}</Tag></Fade><Fade c={c} from={c.at(low ? 0 : 1, .7)}><Tag x={low ? 800 : 880} y={345} size={42}>{low ? `一年结：${fmt(B, 0)} 元` : `月月结：${fmt(A, 0)} 元`}</Tag></Fade>
        </Cam> },
    },
  ],
}
export default film

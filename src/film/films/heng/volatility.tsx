import { Actor, Backdrop, BigNum, C, Cam, Clip, E, Fade, Formula, Prop, T, Tag, Umbrella, clamp, fmt, hash, lerp, propH, ramp, step, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rain, Sea } from './_heng.tsx'

// 两个渡口各量五处，单位是尺。整条渡口都量了，是全体，除以 n
const UPF = [3, 4, 5, 4, 4], LOW = [1, 7, 2, 8, 2]
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
const sdAll = (a: number[]) => Math.sqrt(a.reduce((s, v) => s + (v - mean(a)) ** 2, 0) / a.length) // 0.63 和 2.90
// 两条船近五趟的赚头，单位是百分点。拿历史估计，除以 n−1
const CALM = [7, 8, 9, 8, 8], WILD = [38, -22, 30, -12, 6]
const sdHist = (a: number[]) => Math.sqrt(a.reduce((s, v) => s + (v - mean(a)) ** 2, 0) / (a.length - 1)) // 0.7 和 25.9
const sign = (v: number, d = 0) => (v < 0 ? '−' : '+') + fmt(Math.abs(v), d)

/** 一条渡口的剖面：五根竹竿在 xs，水面在 w0，一尺 k 像素 */
interface Ford { d: number[]; x0: number; dx: number; w0: number; k: number }
const at5 = (f: Ford, i: number) => f.x0 + i * f.dx
const depth = (f: Ford, x: number) => { const u = (x - f.x0) / f.dx; if (u <= 0) return lerp(f.d[0], -1.6, clamp(-u / .8)); if (u >= 4) return lerp(f.d[4], -1.6, clamp((u - 4) / .8)); const i = Math.floor(u), q = (1 - Math.cos((u - i) * Math.PI)) / 2; return lerp(f.d[i], f.d[i + 1], q) }
const bedY = (f: Ford, x: number) => f.w0 + depth(f, x) * f.k
/** 江底 */
function Bed({ f, to = 1200 }: { f: Ford; to?: number }) {
  const a = at5(f, 0) - f.dx * 1.5, b = at5(f, 4) + f.dx * 1.5, pts = Array.from({ length: 91 }, (_, i) => { const x = lerp(a, b, i / 90); return `${x.toFixed(1)} ${(bedY(f, x) + Math.sin(x / 23) * f.k * .05).toFixed(1)}` })
  return <g><path d={`M${pts.join('L')}V${to}H${a}Z`} fill="#8d673a" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" />{Array.from({ length: 30 }, (_, i) => { const x = lerp(a + 20, b - 20, hash(i, 21)), y = bedY(f, x) + 16 + hash(i, 22) * f.k * 1.4; return y < to - 8 && <path key={i} d={`M${x} ${y}q10 -7 22 0`} fill="none" stroke={C.zhe} strokeWidth="3" opacity=".4" /> })}</g>
}
/** 竹竿，插到底 */
const Pole = ({ f, i, p = 1, up = .9 }: { f: Ford; i: number; p?: number; up?: number }) => { const x = at5(f, i), top = f.w0 - f.k * up, end = lerp(top + 10, f.w0 + f.d[i] * f.k, p); return p > 0 && <g><path d={`M${x} ${top}V${end}`} stroke="#4f6b36" strokeWidth="15" strokeLinecap="round" /><path d={`M${x} ${top}V${end}`} stroke="#a9b865" strokeWidth="9" strokeLinecap="round" />{Array.from({ length: Math.max(0, Math.floor((end - top) / 42)) }, (_, j) => <path key={j} d={`M${x - 7} ${top + 30 + j * 42}h14`} stroke="#4f6b36" strokeWidth="3.5" />)}</g> }
const surf = (f: Ford, t: number, a = 5) => (x: number) => f.w0 + Math.sin(x / 120 + t * 1.3) * a
/** 看得见底的一条江 */
const River = ({ f, t, p = 1, o = .62, id, bottom }: { f: Ford; t: number; p?: number; o?: number; id: string; bottom?: number }) => { const a = at5(f, 0) - f.dx * 1.5, b = at5(f, 4) + f.dx * 1.5; return <Clip x={a} y={f.w0 - f.k * 2.4} w={b - a} h={(bottom ?? 1200) - f.w0 + f.k * 2.4}><Sea id={id} surf={surf(f, t, f.k * .07)} t={t} x0={a} x1={b} y={f.w0} o={o} lines={1} /><Bed f={f} to={bottom} />{f.d.map((_, i) => <Pole key={i} f={f} i={i} p={clamp(p * 5 - i)} />)}</Clip> }

/** 溅起来的水 */
const Splash = ({ x, y, t, s = 1 }: { x: number; y: number; t: number; s?: number }) => t <= 0 || t > .9 ? null : <g fill="#cfe6dc" stroke="#2f7480" strokeWidth="2.5">{Array.from({ length: 16 }, (_, i) => { const a = -Math.PI * (.12 + .76 * i / 15), v = (190 + hash(i, 31) * 240) * s, X = x + Math.cos(a) * v * t, Y = y + Math.sin(a) * v * t + 520 * s * t * t, r = (5 + hash(i, 32) * 8) * s; return Y < y + 6 && <ellipse key={i} cx={X} cy={Y} rx={r * .8} ry={r} /> })}</g>
/** 胡三的帽子 */
const Hat = ({ x, y, rot = 0, s = 1 }: { x: number; y: number; rot?: number; s?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M-34 4Q-40 -34 -14 -40Q-2 -58 16 -40Q42 -34 36 4Q0 16 -34 4Z" fill="#2c4f86" stroke={C.mo} strokeWidth="4" /><path d="M-36 2Q0 14 38 2L36 12Q0 24 -34 12Z" fill="#3f8f7a" stroke={C.mo} strokeWidth="3.5" /><circle cx="2" cy="-46" r="7" fill={C.zhusha} stroke={C.mo} strokeWidth="3" /></g>

// 蹚水那一镜：一尺 66 像素，胡三五尺五高
const W1: Ford = { d: LOW, x0: 330, dx: 235, w0: 480, k: 66 }, W0: Ford = { ...W1, d: UPF }, TALL = 5.5 * 66
/** 蹚水的人：沿着江底走，只有水面以上看得见 */
const Wader = ({ c, f, who, pose, x, dy = 0, h = TALL }: { c: FrameCtx; f: Ford; who: 'aman' | 'azhou' | 'husan'; pose: string; x: number; dy?: number; h?: number }) => <Actor c={c} who={who} pose={pose as never} x={x} y={bedY(f, x) - dy} h={h} face="R" shadow={false} />
const Shore = ({ f, t }: { f: Ford; t: number }) => <><Sea id="v-wade" surf={surf(f, t, 7)} t={t} y={f.w0} o={1} bottom={1400} />{[-1, 1].map(s => <path key={s} d={s < 0 ? `M-400 ${f.w0 - 105}H70Q160 ${f.w0 - 96} 200 ${f.w0 + 20}Q230 ${f.w0 + 90} 210 1400H-400Z` : `M2000 ${f.w0 - 105}H1530Q1440 ${f.w0 - 96} 1400 ${f.w0 + 20}Q1370 ${f.w0 + 90} 1390 1400H2000Z`} fill="#8d673a" stroke={C.zhe} strokeWidth="5" />)}</>

/** 一条船五趟的赚头 */
function Trips({ x, y, v, k = 4, p = 1, color }: { x: number; y: number; v: number[]; k?: number; p?: number; color: string }) {
  return <g>{v.map((q, i) => { const s = clamp(p * 5 - i), h = q * k * s, X = x + i * 104; return s > 0 && <g key={i}><rect x={X} y={q > 0 ? y - h : y} width="66" height={Math.abs(h)} fill={color} stroke={C.zhe} strokeWidth="3" /><T x={X + 33} y={q > 0 ? y - h - 14 : y - h + 42} size={36} color={color} o={s} halo>{sign(q)}</T></g> })}
    <path d={`M${x - 20} ${y}H${x + 510}`} stroke={C.mo} strokeWidth="4" /><path d={`M${x - 20} ${y - mean(v) * k}H${x + 510}`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="12 9" opacity={p} /></g>
}

const R1: Ford = { d: UPF, x0: 470, dx: 165, w0: 118, k: 34 }, R2: Ford = { d: LOW, x0: 470, dx: 165, w0: 442, k: 34 }
const BIG: Ford = { d: LOW, x0: 330, dx: 200, w0: 128, k: 62 }

const film: Film = {
  id: 'volatility', title: '平均四尺深', music: 'xing',
  logline: '两个渡口，平均都是四尺。胡三五尺五高，怕什么？',
  poster: { beat: 'broken', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'broken', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .7 }],
      lines: [
        { who: 'aman', text: '桥断了！三十把伞，今天要交！', style: 'alarmed' },
        { who: 'azhou', text: '蹚水吧。上下两个渡口，我都量过，平均四尺深。', style: 'matter of fact' },
        { who: 'husan', text: '我五尺五。平均四尺，怕什么！', style: 'cocky' },
      ],
      scene: c => { const w = 1500, h = propH('bridge', w), drop = 14 * (1 - ramp(c.t, 0, .5, E.drop)); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1.03]]}><Backdrop set="river" />
        <Clip x={0} y={0} w={610} h={900}><Prop name="bridge" x={800} y={690 - drop} w={w} /></Clip><Clip x={1010} y={0} w={700} h={900}><Prop name="bridge" x={800} y={690 - drop} w={w} /></Clip>
        <path d="M606 330L624 372L604 420L628 470L606 540M1014 330L996 380L1018 430L994 490L1014 540" fill="none" stroke={C.mo} strokeWidth="6" strokeLinejoin="round" />
        <g transform={`translate(810 ${690 + sway(c.t, 8, 2.4)}) rotate(${sway(c.t, 5, 3.1) - 14})`}><Clip x={-120} y={-60} w={240} h={70}><Prop name="bridge" x={0} y={70} w={w * .8} /></Clip></g>
        <Sea id="v-open" surf={x => 640 + Math.sin(x / 130 + c.t * 2.6) * 12 + Math.sin(x / 47 - c.t * 3.4) * 5} t={c.t * 1.6} y={640} o={.94} />
        <Rain c={c} o={.35} n={60} />
        <path d="M-300 800Q100 772 420 796Q800 822 1150 800Q1500 780 1950 806V1100H-300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" /><path d="M-300 800Q100 772 420 796Q800 822 1150 800Q1500 780 1950 806" fill="none" stroke="#6f9a72" strokeWidth="12" opacity=".8" />
        <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1), 'doubt']]} x={300} y={860} h={500} /><Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1), 'look'], [c.at(2), 'muse']]} x={530} y={866} h={500} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(2), 'hype']]} x={[[c.at(2) - .7, 1800], [c.at(2) + .3, 1150, E.out]]} y={862} h={500} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'ford', auto: 'low', enter: 'fade',
      lines: [{ who: 'azhou', text: '上渡口远一点，下渡口就在眼前。走哪个？', style: 'asking the group' }],
      prompt: '两个渡口，平均都是四尺。走哪个？',
      options: [{ id: 'up', text: '上渡口' }, { id: 'low', text: '下渡口' }],
      scene: c => { const v = c.vars.ford; return <g><Backdrop set="silk" />{([['up', R1, '上渡口'], ['low', R2, '下渡口']] as const).map(([id, f, name]) => <g key={id} opacity={!v || v === id ? 1 : .4}>
        <Clip x={225} y={f.w0 - 80} w={1155} h={300}><Sea id={'v-pick' + id} surf={surf(f, c.t, 5)} t={c.t} x0={200} x1={1400} y={f.w0} o={1} lines={3} bottom={f.w0 + 214} /><path d={`M200 ${f.w0 - 40}H262Q300 ${f.w0 - 30} 306 ${f.w0 + 30}L300 ${f.w0 + 300}H200ZM1400 ${f.w0 - 40}H1342Q1304 ${f.w0 - 30} 1298 ${f.w0 + 30}L1304 ${f.w0 + 300}H1400Z`} fill="#8d673a" stroke={C.zhe} strokeWidth="4" /></Clip>
        <T x={800} y={f.w0 + 118} size={64} color="#f3ead0">{`${name}　平均 4 尺`}</T></g>)}</g> },
    },
    {
      kind: 'shot', id: 'wade', enter: 'cut', pad: 1.1,
      cues: v => v.ford === 'up' ? [{ at: { line: 1, f: 1, dt: .1 }, sfx: 'water', gain: 1 }, { at: { line: 2, dt: -.1 }, sfx: 'drop' }] : [{ at: { line: 1, f: 1, dt: .1 }, sfx: 'water', gain: 1 }, { at: { line: 2, dt: -.1 }, sfx: 'drop' }],
      lines: { by: 'ford', cases: {
        up: [{ who: 'aman', text: '上渡口，水到下巴，踮着脚，过得去！', style: 'relieved' }, { who: 'husan', text: '平均一样，我走近的——', style: 'smug', rest: .9 }, { who: 'husan', text: '噗！谁在江底挖坑！', style: 'spluttering, furious' }],
        low: [{ who: 'husan', text: '听你的，走下渡口。阿舟，你打头。', style: 'generous wave' }, { who: 'azhou', text: '你看，才到脚脖子——', style: 'cheerful', rest: .9 }, { who: 'azhou', text: '噗……这儿深。', style: 'sheepish, spluttering' }],
      }, fallback: [] },
      scene: c => { const up = c.vars.ford === 'up', sink = c.at(1, 1) + .1, pop = c.at(2) - .15, X1 = at5(W1, 0), X2 = at5(W1, 1)
        if (up && c.t < c.at(1) - .15) return <Cam c={c} path={[[0, 760, 450, 1.16]]}><Backdrop set="river" />{([['azhou', 'carry', 0], ['aman', 'proud', -190]] as const).map(([who, pose, o]) => <Wader key={who} c={c} f={W0} who={who} pose={pose} x={lerp(520, 1010, c.t / c.at(1)) + o} dy={14} h={who === 'aman' ? 6.6 * 66 : 5.9 * 66} />)}<Shore f={W0} t={c.t} /></Cam>
        const who = up ? 'husan' as const : 'azhou' as const, x = track(c.t, up ? [[c.at(1) - .15, X1 - 210], [sink - .35, X1 + 40, E.lin], [sink + .25, X2 - 15, E.in], [c.dur, X2 + 26, E.lin]] : [[0, X1 - 160], [c.at(1), X1 - 160], [sink - .35, X1 + 40, E.lin], [sink + .25, X2 - 15, E.in], [c.dur, X2 + 26, E.lin]])
        const lift = ramp(c.t, pop, pop + .3, E.back) * (3.6 + Math.sin(c.t * 5) * .18) * 66, under = c.t > sink && c.t < pop + .1, bob = Math.sin(c.t * 2.6) * 6
        return <Cam c={c} path={[[0, up ? 600 : 545, 440, 1.06], [sink, up ? 600 : 545, 440, 1.06], [pop + .4, 640, 440, 1.4]]}><Backdrop set="river" />
          {!up && <><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [sink + .2, 'panic']]} x={-80} y={378} h={300} face="R" /><Actor c={c} who="aman" pose={[[0, 'proud'], [sink + .2, 'shock']]} x={40} y={378} h={300} /></>}
          <Wader c={c} f={W1} who={who} pose={step(c.t, up ? [[0, 'smug'], [pop, 'panic']] : [[0, 'carry'], [pop, 'oops']])} x={x} dy={lift} />
          <Splash x={X2} y={W1.w0} t={c.t - sink - .1} /><Splash x={X2} y={W1.w0} t={c.t - pop} s={1.2} />
          <Shore f={W1} t={c.t} />
          {up && c.t > sink + .15 && c.t < pop + .06 && <Hat x={X2 + 6} y={W1.w0 - 4 + bob - Math.max(0, .35 - (c.t - sink)) * 90} rot={sway(c.t, 12, 1.9)} s={1.1} />}
          {!up && c.t > sink + .1 && [[-60, 0, 0], [70, 1, 1], [150, 0, 2], [215, 1, 3]].map(([dx, red, i]) => <g key={i} transform={`translate(${X2 + dx + (c.t - sink) * 22} ${W1.w0 + 20 + Math.sin(c.t * 2.2 + i) * 6 + (1 - ramp(c.t, sink + .1 + i * .1, sink + .45 + i * .1, E.back)) * 90}) rotate(${168 + sway(c.t, 9, 2.3, i / 4)})`}><Umbrella x={0} y={70} h={130} red={!!red} /></g>)}
          {!up && c.t > pop && <Umbrella x={x + 34} y={bedY(W1, x) - lift - 292} h={150} red rot={-10} />}
          {under && [0, 1, 2, 3, 4].map(i => { const q = (c.t * 1.6 + i * .2) % 1; return <circle key={i} cx={X2 + (hash(i, 41) - .5) * 60} cy={W1.w0 + 8 - q * 10} r={(5 + hash(i, 42) * 8) * (1 - q * .4)} fill="none" stroke="#e8f3ea" strokeWidth="4" opacity={1 - q} /> })}
        </Cam> },
    },
    {
      kind: 'shot', id: 'poles', enter: 'fade', cues: [{ at: { line: 0, f: .35 }, sfx: 'wood', gain: .4 }, { at: { line: 1, f: .2 }, sfx: 'wood', gain: .4 }],
      lines: [
        { who: 'azhou', text: '竹竿插到底，才看得见。上渡口，三、四、五、四、四。', style: 'explaining, counting' },
        { who: 'azhou', text: '下渡口，一、七、二、八、二。', style: 'counting' },
        { who: 'aman', text: '平均……还真是四尺！可人过江，踩的不是平均。', style: 'astonished, then it clicks' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .5), c.at(0, 1), E.lin), b = ramp(c.t, c.at(1, .3), c.at(1, 1), E.lin), m = ramp(c.t, c.at(2), c.at(2, .5)); return <g><Backdrop set="silk" />
        {([[R1, a, '上渡口', 'v-r1', 392], [R2, b, '下渡口', 'v-r2', 764]] as const).map(([f, p, name, id, bot], j) => <g key={id}><River f={f} t={c.t} p={p} id={id} bottom={bot} /><T x={110} y={f.w0 + 92} size={48}>{name}</T>
          {f.d.map((d, i) => { const o = clamp(p * 5 - i - .6) * 2.5; return o > 0 && <T key={i} x={at5(f, i) + 34} y={f.w0 + 50} size={48} color="#fdf3d0" o={clamp(o)}>{d}</T> })}
          {m > 0 && <><path d={`M${at5(f, 0) - 80} ${f.w0 + 4 * f.k}H${lerp(at5(f, 0) - 80, 1330, m)}`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="16 10" /><T x={1440} y={f.w0 + 4 * f.k + 14} size={46} color={C.zhusha} o={m}>平均 4</T></>}</g>)}
      </g> },
    },
    {
      kind: 'dial', id: 'ruler', enter: 'fade', min: 0, max: 5, step: .1, start: 0, auto: 2.9, show: '{} 尺', bands: [{ max: 2.2, id: 'tight' }, { max: 3.5, id: 'near' }, { max: 5, id: 'wide' }],
      lines: [{ who: 'laozhou', text: '平均没告诉你，每根竿子离它多远。拿这把尺，量一量。', style: 'inviting' }],
      prompt: '撑开尺子：竿脚离平均线，大概多远？',
      scene: c => { const w = +c.vars.ruler, my = BIG.w0 + 4 * BIG.k; return <g><Backdrop set="silk" /><River f={BIG} t={c.t} id="v-big" bottom={720} />
        <rect x={60} y={my - w * BIG.k} width={1330} height={w * BIG.k * 2} fill={C.nijin} opacity=".28" /><path d={`M60 ${my - w * BIG.k}H1390M60 ${my + w * BIG.k}H1390`} stroke={C.nijin} strokeWidth="6" />
        <path d={`M60 ${my}H1390`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="16 10" />
        {LOW.map((d, i) => { const x = at5(BIG, i) + 26, y = BIG.w0 + d * BIG.k, inn = Math.abs(d - 4) <= w + 1e-6; return <g key={i}><path d={`M${x} ${my}V${y}`} stroke={inn ? '#fdf3d0' : '#f2a184'} strokeWidth="8" /><circle cx={at5(BIG, i)} cy={y} r="13" fill={inn ? '#fdf3d0' : '#f2a184'} stroke={C.mo} strokeWidth="4" /><T x={x + 34} y={(my + y) / 2 + 16} size={44} color="#fdf3d0">{Math.abs(d - 4)}</T></g> })}
        <BigNum v={w} x={1470} y={my + 24} size={84} fmt={v => '±' + fmt(v, 1)} color={C.zhusha} />
      </g> },
    },
    {
      kind: 'shot', id: 'sigma', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .5 }, sfx: 'pluck' }],
      lines: { by: 'ruler', cases: { tight: sig('窄了，罩不住。'), near: sig('差不多。'), wide: sig('宽过头了。') }, fallback: sig('有个算法。') },
      scene: c => { const p = ramp(c.t, c.at(2), c.at(2, .3), E.out), q = ramp(c.t, c.at(2, .3), c.at(2, .6), E.out), L: Ford = { d: UPF, x0: 180, dx: 118, w0: 340, k: 40 }, R: Ford = { d: LOW, x0: 948, dx: 118, w0: 340, k: 40 }; return <g><Backdrop set="silk" />
        <Formula c={c} at={c.at(1, .1)} x={800} y={170} size={64} tex={String.raw`\sqrt{\k{m}{\frac{\k{a}{3^2+3^2+2^2+4^2+2^2}}{5}}}\approx\k{e}{2.9}`} parts={{ a: { at: c.at(1, .1), color: C.shiqing }, m: { at: c.at(1, .3) }, e: { at: c.at(1, .8), color: C.zhusha } }} />
        {([[L, q, '上渡口', 'v-s1', UPF], [R, p, '下渡口', 'v-s2', LOW]] as const).map(([f, k, name, id, d]) => { const my = f.w0 + 4 * f.k, s = sdAll([...d]) * f.k * k; return <g key={id}><River f={f} t={c.t} id={id} bottom={716} /><rect x={at5(f, 0) - 96} y={my - s} width={118 * 4 + 192} height={s * 2} fill={C.nijin} opacity=".4" /><path d={`M${at5(f, 0) - 96} ${my}h${118 * 4 + 192}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="14 9" />
          <T x={at5(f, 1) - 10} y={770} size={42}>{name}</T><T x={at5(f, 3) - 20} y={774} size={58} color={C.zhusha} o={k}>{'±' + fmt(sdAll([...d]), 1) + ' 尺'}</T></g> })}
      </g> },
    },
    {
      kind: 'choose', id: 'ship', auto: 'calm', enter: 'scroll',
      lines: [{ who: 'azhou', text: '过了江，两条船等着送伞。近五趟，平均都赚八个点。', style: 'businesslike' }, { who: 'azhou', text: '这条，趟趟差不多。那条，赚过三十八，赔过二十二。', style: 'weighing two options' }],
      prompt: '两条船平均都赚 8%。伞交给哪条？',
      options: [{ id: 'calm', text: '左边这条' }, { id: 'wild', text: '右边这条' }],
      scene: c => { const v = c.vars.ship, p = ramp(c.t, .5, 2.4, E.lin); return <g><Backdrop set="silk" />
        <g opacity={!v || v === 'calm' ? 1 : .4}><Prop name="skiff" x={400} y={250} w={330} /><Trips x={160} y={490} v={CALM} p={p} color={C.shiqing} /></g>
        <g opacity={!v || v === 'wild' ? 1 : .4}><Prop name="skiff" x={1180} y={250} w={330} flip /><Trips x={930} y={490} v={WILD} p={p} color={C.zheshi} /></g>
        <T x={800} y={466} size={42} color={C.zhusha} o={p}>平均 8</T>
      </g> },
    },
    {
      kind: 'shot', id: 'trip', enter: 'fade', pad: .8, cues: v => v.ship === 'wild' ? [{ at: .2, sfx: 'water', gain: 1 }, { at: { line: 1 }, sfx: 'drum' }] : [{ at: .3, sfx: 'water', gain: .4 }],
      lines: { by: 'ship', cases: {
        calm: [{ who: 'aman', text: '一路睡过来的。赚头不多不少。', style: 'well rested, content' }, { who: 'laozhou', text: '离平均不到一个点。这个离多远，就叫波动率。', style: 'explaining' }],
        wild: [{ who: 'aman', text: '赚大了！赔惨了！又赚了！', style: 'being tossed around, breathless' }, { who: 'laozhou', text: '一晃就是二十几个点。这个离多远，就叫波动率。', style: 'explaining' }],
      }, fallback: [] },
      scene: c => { const w = c.vars.ship === 'wild', A = w ? 120 : 6, y = (x: number) => 610 + Math.sin(x / 260 + c.t * (w ? 2.3 : 1)) * A, sh = y(700), rot = Math.atan(Math.cos(700 / 260 + c.t * (w ? 2.3 : 1)) * A / 260) * 57.3, s = sdHist(w ? WILD : CALM); return <Cam c={c} path={[[0, 760, 450, 1.08], [c.at(1), 800, 450, 1]]}><Backdrop set="river" dim={w ? .3 : 0} />{w && <Rain c={c} o={.4} />}
        <g transform={`translate(700 ${sh + 40}) rotate(${rot})`}><Actor c={c} who="aman" pose={w ? 'shock' : 'proud'} x={10} y={-52} h={400} shadow={false} /><Prop name="umbrella-shut" x={150} y={-40} h={190} rot={14} /><Prop name="umbrella-shut" x={185} y={-46} h={180} rot={24} /><Prop name="skiff" x={0} y={20} w={720} /></g>
        <Sea id="v-trip" surf={y} t={c.t} y={600} o={.9} />
        <Actor c={c} who="laozhou" pose="wait" x={[[c.at(1) - .5, 1900], [c.at(1) + .3, 1390, E.out]]} y={1130} h={780} shadow={false} />
        <Fade c={c} from={c.at(1, .2)}><BigNum v={s} x={1060} y={210} size={130} unit="%" fmt={v => '±' + fmt(v, 1)} color={C.zhusha} /></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'next', enter: 'fade', pad: 1.7, cues: [{ at: { line: 1, dt: -.1 }, sfx: 'drop', gain: .5 }],
      lines: [
        { who: 'azhou', text: '前头还有个渡口。平均三尺。', style: 'cheerful', rest: .5 },
        { who: 'husan', text: '……最深几尺？', style: 'wary, flat' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .2, 800, 450, 1.02], [c.at(1) + .3, 1000, 400, 1.35, E.out]]}><Backdrop set="river" soft={1} />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'oops']]} x={440} y={1130} h={850} shadow={false} />
        <Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(1) - .15, 'smug']]} x={1080} y={1140} h={850} shadow={false} />
        {Array.from({ length: 14 }, (_, i) => { const q = (c.t * .8 + hash(i, 51)) % 1; return <path key={i} d={`M${960 + hash(i, 52) * 250} ${480 + hash(i, 53) * 180 + q * q * 330}l-3 18`} stroke="#8fc7c9" strokeWidth="7" strokeLinecap="round" opacity={1 - q} /> })}
      </Cam>,
    },
  ],
}
function sig(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'dry' }, { who: 'laozhou', text: '离多远，先平方，再平均，开个根号。', style: 'step by step' }, { who: 'laozhou', text: '下渡口将近三尺，上渡口才六寸。平均一样，江不一样。', style: 'pointed' }] }
export default film

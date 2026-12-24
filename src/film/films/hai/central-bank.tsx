import type { ReactNode } from 'react'
import { Actor, Backdrop, Boat, C, Cam, E, Prop, Ring, Slip, T, Tag, Timeline, clamp, lerp, pulse, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { wave } from './_hai.tsx'

// 课文：一步利率走到物价「往往要一年甚至更久」。画面里取十二个月，绳子一节一节绷直
const LAG = 12, MAXM = 24, TUG = [0, 1, 4, 8, 12] // 第几个月拽到这条船
const NAMES = ['总库', '钱庄', '作坊', '铺子', '菜篮']

/* —— 一串船 —— 头船在最前，后面松绳一节节拴着。舵一打，头船先拐，后头的还直走 */
interface TrainP { c: FrameCtx; /** 舵打过去几个月了 */ m: number; /** 一共拧了几厘 */ turn?: number; names?: boolean; hot?: number; x0?: number; gap?: number; y0?: number; riders?: boolean; /** 尾船甩出去 */ whip?: number; kid?: ReactNode }
const pull = (m: number, i: number) => i === 0 ? ramp(m, 0, .8, E.out) : ramp(m, TUG[i] - .2, TUG[i] + 1.6, E.io)
const up = (turn: number) => 118 + turn * 18 // 拧得越多，拐出去越远
/** 第 i 条船：x、y、偏了几度、绷了多少 */
function berth({ m, turn = 1, x0 = 1290, gap = 262, y0 = 640, whip = 0 }: Pick<TrainP, 'm' | 'turn' | 'x0' | 'gap' | 'y0' | 'whip'>, i: number) {
  const p = pull(m, i), s = .72 + (4 - i) * 0, y = y0 - up(turn) * p - (i === 4 ? whip * 26 : 0), x = x0 - i * gap + (i ? (pull(m, i - 1) - p) * -14 : 0) + (i === 4 ? whip * 90 : 0)
  return { x, y, p, s, rot: -(p > .02 && p < .98 ? Math.sin(p * Math.PI) * (9 + turn * 3) : 0) - (i === 4 ? whip * 22 : 0) }
}
function Hull({ c, i, x, y, w, rot, hot }: { c: FrameCtx; i: number; x: number; y: number; w: number; rot: number; hot?: boolean }) {
  const b = Math.sin(c.t * 1.8 + i * 1.3) * 3
  return <g transform={`translate(${x} ${y + b}) rotate(${rot})`}>{hot && <ellipse cx={0} cy={4} rx={w * .62} ry={30} fill={C.zhusha} opacity=".34" />}
    {i === 0 ? <Boat c={c} kind="ship" x={0} y={0} w={w * 1.35} flip wake={false} /> : <Boat c={c} kind="skiff" x={0} y={0} w={w} wake={false} />}
    {i === 1 && <><Prop name="chest" x={-6} y={-24} w={82} /></>}{i === 2 && <g transform="translate(0 -24)"><path d="M-44 0V-52H44V0Z" fill="#8a5a34" stroke={C.zhe} strokeWidth="4" /><path d="M-58 -50L0 -92L58 -50Z" fill="#4a6470" stroke={C.zhe} strokeWidth="4" /><path d="M-14 0V-34H14V0Z" fill="#2b140c" /></g>}
    {i === 3 && <><Prop name="umbrella-red" x={-26} y={-14} h={104} /><Prop name="umbrella" x={36} y={-14} h={88} rot={10} /></>}
    {i === 4 && <g transform="translate(-44 -20)"><path d="M-42 -34Q0 -20 42 -34L32 4H-32Z" fill="#b98a4a" stroke={C.zhe} strokeWidth="4" /><path d="M-34 -34Q-40 -64 -20 -60Q-14 -82 2 -62Q20 -80 24 -56Q42 -58 34 -34Z" fill="#6f9a4c" stroke="#33521f" strokeWidth="3" /><path d="M-20 -36V-54M4 -36V-58M22 -36V-52" stroke="#e8efd2" strokeWidth="5" /></g>}</g>
}
/** 绳子：松的时候垂进水里，绷的时候是一条直线 */
function Rope({ a, b, slack }: { a: [number, number]; b: [number, number]; slack: number }) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + slack * 92, d = `M${a[0]} ${a[1]}Q${mx} ${my} ${b[0]} ${b[1]}`
  return <><path d={d} fill="none" stroke="#3a2412" strokeWidth={slack < .25 ? 11 : 9} strokeLinecap="round" /><path d={d} fill="none" stroke={slack < .25 ? '#f0c878' : '#c9a05a'} strokeWidth={slack < .25 ? 6 : 4.5} strokeDasharray="10 6" strokeLinecap="round" />{slack < .25 && slack > .02 && [-1, 1].map(k => <path key={k} d={`M${mx - 30} ${(a[1] + b[1]) / 2 + k * 18}h60`} stroke={C.zhusha} strokeWidth="5" opacity=".8" />)}</>
}
function Train({ c, m, turn = 1, names = true, hot = -1, riders = true, whip = 0, kid, ...g }: TrainP) {
  const B = [0, 1, 2, 3, 4].map(i => berth({ m, turn, whip, ...g }, i)), w = 196
  return <g>{[1, 2, 3, 4].map(i => { const a = B[i - 1], b = B[i], tight = ramp(m, TUG[i] - 1, TUG[i], E.lin) * (1 - ramp(m, TUG[i] + 1.8, TUG[i] + 4) * .7); return <Rope key={i} a={[a.x - (i === 1 ? 118 : 86), a.y - 16]} b={[b.x + 88, b.y - 18]} slack={i === 4 && whip > .05 ? .02 : 1 - .95 * tight} /> })}
    {B.map((b, i) => <Hull key={i} c={c} i={i} x={b.x} y={b.y} w={w} rot={b.rot} hot={hot === i} />)}
    {riders && <Actor c={c} who="husan" pose={whip > .4 ? 'panic' : 'smug'} face="R" x={B[4].x + 46} y={B[4].y - 20 - Math.sin(clamp(whip) * Math.PI) * 60} h={168} tilt={whip * -30} shadow={false} />}
    {names && B.map((b, i) => <Tag key={i} x={b.x + (i ? -8 : 10)} y={b.y + 62} size={36} color={hot === i ? C.zhusha : C.mo}>{NAMES[i]}</Tag>)}{kid}</g>
}
const Sea = ({ c, y = 470, dim = 0 }: { c: FrameCtx; y?: number; dim?: number }) => <><g transform="translate(-200 -330) scale(1.25)"><Backdrop set="river" soft={.2} depth={1} dim={dim} /></g><path d={`M${wave(-250, 1850, y, c.t, 5)}V1300H-250Z`} fill="#2a7480" opacity=".5" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${wave(-200 + i * 37, 1800, y + 34 + i * 40, c.t * .8 + i * 2, 3.4)}`} fill="none" stroke="#d7eadc" strokeWidth="2.6" opacity={.13 + (i % 3) * .05} />)}</>
/** 头船船尾的大舵盘 */
const Wheel = ({ x, y, r = 120, rot = 0 }: { x: number; y: number; r?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}>{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45})`}><path d={`M0 0V${-r * 1.24}`} stroke="#5a3318" strokeWidth={r * .11} strokeLinecap="round" /><path d={`M0 ${-r * 1.06}V${-r * 1.26}`} stroke={i === 0 ? C.zhusha : '#c99a4c'} strokeWidth={r * .13} strokeLinecap="round" /></g>)}<circle r={r * .86} fill="none" stroke="#7a4524" strokeWidth={r * .17} /><circle r={r * .86} fill="none" stroke="#c99a4c" strokeWidth={r * .035} /><circle r={r * .24} fill="#7a4524" stroke="#c99a4c" strokeWidth={r * .05} /></g>
const month = (m: number) => `第 ${Math.max(0, Math.floor(m))} 个月`
/** 十二个月后街上的样子 */
const more = (v: unknown) => +(v ?? 0) > 0

const film: Film = {
  id: 'central-bank', title: '一串船', music: 'you',
  logline: '总库来信，加息一厘。胡三笑了：关我什么事？他坐的正是最后一条船。',
  poster: { beat: 'chain', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, f: .3 }, sfx: 'page', gain: .7 }],
      lines: [
        { who: 'azhou', text: '总库来信！物价涨得太凶，今天起，加息一厘！', style: 'announcing to the whole dock' },
        { who: 'husan', text: '一厘？关我什么事。买菜又不用借钱。', style: 'scoffing, lazy' },
      ],
      scene: c => { const a = c.at(1) - .1, k = ramp(c.t, c.at(0, .2), c.at(0, .45), E.out); return <Cam c={c} path={[[0, 640, 440, 1.16], [a, 640, 440, 1.16], [a + .7, 930, 450, 1.16]]}><Backdrop set="market" />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [a, 'muse']]} x={[[0, 120], [1, 440, E.out]]} y={856} h={650} /><g opacity={k}><Slip x={800} y={330 + (1 - k) * 60} h={420} cols={['总库', '加息一厘']} size={58} rot={-3} /></g>
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1, .4), 'hype']]} face="L" x={1190} y={860} h={660} /></Cam> },
    },
    {
      kind: 'shot', id: 'chain', enter: 'scroll', pad: .8, cues: [{ at: .3, sfx: 'water', gain: .6 }],
      lines: [
        { who: 'narrator', text: '总库是头船。后头拿松绳，拴着钱庄、作坊、铺子。', style: 'calm, introducing them one by one' },
        { who: 'narrator', text: '最后那条是菜篮子。胡三就坐在上头。', style: 'dry' },
      ],
      scene: c => { const s = c.at(0, .5); return <Cam c={c} path={[[0, 1240, 560, 1.6], [c.at(0, .3), 1240, 560, 1.6], [c.at(0, 1), 620, 570, 1.5], [c.at(1, .5), 330, 580, 1.7], [c.at(1, .95), 330, 580, 1.7], [c.dur, 770, 520, 1.12]]}><Sea c={c} /><Train c={c} m={-1} hot={c.t < s ? 0 : -1} /></Cam> },
    },
    {
      kind: 'choose', id: 'first', enter: 'fade', auto: 'veg',
      lines: [{ who: 'azhou', text: '舵打过去了！你猜，谁头一个觉得疼？', style: 'hearty, at the helm' }],
      prompt: '加息一厘，谁头一个觉得疼？', options: [{ id: 'shop', text: '借钱盖作坊的' }, { id: 'veg', text: '天天买菜的' }, { id: 'cash', text: '攥着现银的' }],
      scene: c => { const v = String(c.vars.first), k = ramp(c.t, .3, 1.4, E.io); return <Cam c={c} path={[[0, 800, 450, 1.02]]}><g transform="translate(0 -30)"><Backdrop set="river" soft={.6} depth={1} /></g>
        <path d="M-200 640Q400 600 900 640T1900 630V1200H-200Z" fill="#6b3f20" stroke={C.zhe} strokeWidth="6" />{[0, 1, 2, 3].map(i => <path key={i} d={`M-200 ${690 + i * 46}Q700 ${660 + i * 46} 1900 ${684 + i * 46}`} stroke={C.zhe} strokeWidth="4" opacity=".5" fill="none" />)}
        <Actor c={c} who="azhou" pose="look" face="R" x={215} y={810} h={600} /><Wheel x={500} y={500} r={132} rot={lerp(0, 45, k)} />
        {([['shop', '借钱的', 830], ['veg', '买菜的', 1120], ['cash', '攥现银的', 1400]] as const).map(([id, n, x], i) => <g key={id} opacity={v && v !== id ? .5 : 1} transform={`translate(${x} ${570 - (v === id ? 24 : 0)})`}>{i === 0 ? <g transform="scale(2.1)"><path d="M-44 0V-52H44V0Z" fill="#8a5a34" stroke={C.zhe} strokeWidth="4" /><path d="M-58 -50L0 -92L58 -50Z" fill="#4a6470" stroke={C.zhe} strokeWidth="4" /><path d="M-14 0V-34H14V0Z" fill="#2b140c" /></g> : i === 1 ? <Actor c={c} who="sao" pose="gossip" x={0} y={6} h={400} shadow={false} /> : <Prop name="chest" x={0} y={4} w={230} />}<Tag x={0} y={56} size={36} color={v === id ? C.zhusha : C.mo}>{n}</Tag></g>)}</Cam> },
    },
    {
      kind: 'shot', id: 'pain', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .55 }, sfx: 'wood', gain: .7 }],
      lines: { by: 'first', cases: {
        shop: pain('没错，借着钱的先疼。钱庄当天就跟着涨利钱。'),
        veg: pain('还早着呢。先疼的是借着钱的，钱庄当天就跟着涨利钱。'),
        cash: pain('他正高兴，利钱多了。先疼的，是借着钱的。'),
      }, fallback: [] },
      scene: c => { const m = track(c.t, [[.2, 0], [c.at(0, .9), 2.2], [c.dur, 3]], E.lin); return <Cam c={c} path={[[0, 1130, 540, 1.5], [c.at(1), 1020, 540, 1.4], [c.at(1, .8), 800, 450, 1.02]]}><Sea c={c} /><Train c={c} m={m} hot={c.t < c.at(1) ? 1 : -1} />{c.t < c.at(1) - .1 && c.t > c.at(0, .5) && <Tag x={1000} y={330} size={40} color={C.zhusha}>借钱，贵了一厘</Tag>}</Cam> },
    },
    {
      kind: 'shot', id: 'pass', enter: 'fade', pad: .7, cues: [{ at: { line: 0, f: .8 }, sfx: 'stamp', gain: .6 }],
      lines: [
        { who: 'qianpo', text: '总库加我一厘，我也得加你一厘。四厘，变五厘。', style: 'polite, immovable' },
        { who: 'aman', text: '那新作坊……先不盖了。', style: 'deflating' },
      ],
      scene: c => { const up = c.t > c.at(0, .8); return <Cam c={c} path={[[0, 860, 450, 1.08], [c.at(1) - .1, 860, 450, 1.08], [c.at(1) + .6, 640, 450, 1.14]]}><Backdrop set="bank" /><Actor c={c} who="qianpo" pose="invite" x={1240} y={860} h={700} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'regret']]} x={360} y={858} h={680} /><Slip x={760} y={330} h={430} cols={['作坊借款', up ? '年利五厘' : '年利四厘']} size={50} />{up && <Ring x={720} y={318} rx={56} ry={150} p={ramp(c.t, c.at(0, .8), c.at(0, 1))} w={9} />}</Cam> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'cut', pad: .7, cues: [0, 1, 2].map(i => ({ at: { line: 1, f: .4 + i * .14 }, sfx: 'pluck' as const, gain: .4 })),
      lines: [
        { who: 'azhou', text: '才一厘，至于吗？', style: 'puzzled' },
        { who: 'laozhou', text: '你觉得不至于。可满城的人，都在心里算了这一笔。', style: 'quiet, pointing at the street' },
      ],
      scene: c => <Cam c={c} path={[[0, 480, 450, 1.22], [c.at(1) - .1, 480, 450, 1.22], [c.at(1) + .9, 800, 450, 1]]}><Backdrop set="market" /><Actor c={c} who="azhou" pose="muse" face="R" x={300} y={858} h={640} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'wait']]} x={640} y={858} h={620} face="R" />
          {(['nong', 'sao', 'sheng'] as const).map((w, i) => { const k = ramp(c.t, c.at(1, .4 + i * .14), c.at(1, .5 + i * .14), E.back), x = 960 + i * 225; return <g key={w}><Actor c={c} who={w} pose={({ nong: 'wait', sao: 'gossip', sheng: 'peer' } as const)[w] as never} x={x} y={820 + (i % 2) * 24} h={450} />{k > 0 && <g transform={`translate(${x} ${300 + (i % 2) * 14}) scale(${k})`}><path d="M-88 -56H88V44H18L0 74L-18 44H-88Z" fill="#f0dfb4" stroke={C.zhe} strokeWidth="5" /><T x={0} y={12} size={40} color={C.zhusha}>{['不修房', '不添衣', '晚点买'][i]}</T></g>}</g> })}</Cam>,
    },
    {
      kind: 'guess', id: 'lag', min: 0, max: MAXM, step: 1, start: 0, auto: 2, truth: LAG, show: '第 {} 个月', bands: [{ max: 9, id: 'low' }, { max: 15, id: 'near' }, { max: MAXM, id: 'high' }],
      lines: [{ who: 'narrator', text: '那么菜价呢？你猜，几个月以后才听话？', style: 'inviting a bet' }],
      prompt: '加息以后，过几个月菜价才压得住？',
      scene: c => { const v = +c.vars.lag; return <Cam c={c} path={[[0, 460, 520, 1.3], [1.6, 720, 460, 1.02]]}><Sea c={c} /><Train c={c} m={3} hot={4} names /><Timeline x={300} y={170} w={1000} to={MAXM} now={v} ticks={[[0, '加息'], [6, '半年'], [12, '一年'], [18, '一年半'], [24, '两年']]} /><Tag x={300 + v / MAXM * 1000} y={92} size={42} color={C.zhusha}>{`第 ${v} 个月`}</Tag></Cam> },
    },
    {
      kind: 'dial', id: 'more', enter: 'cut', min: 0, max: 3, step: 1, start: 0, auto: 0, show: '再加 {} 厘', bands: [{ max: 0, id: 'wait' }, { max: 3, id: 'push' }],
      lines: [
        { who: 'husan', text: '三个月啦！菜照样涨！那船拐了个寂寞！', style: 'jeering' },
        { who: 'azhou', text: '是不是拧轻了？要不……再来一把？', style: 'itching to act' },
      ],
      prompt: '三个月没动静。再拧，还是等？（0 就是等）',
      scene: c => { const v = +c.vars.more, h = spin(c.t, c.at(1)); return <Cam c={c} path={[[0, 420, 520, 1.5], [c.at(1) - .1, 420, 520, 1.5], [c.at(1) + .8, 830, 450, 1.03]]}><Sea c={c} /><Train c={c} m={3 + Math.min(.4, c.t * .02)} turn={1 + v * .5} hot={c.t < c.at(1) ? 4 : 0} />
        {c.t > c.at(1) - .3 && <g opacity={ramp(c.t, c.at(1) - .3, c.at(1) + .3)}><Wheel x={330} y={215} r={100} rot={45 + v * 45 + h} /><T x={620} y={250} size={92} halo color={v ? C.zhusha : C.mo}>{v ? `再加 ${v} 厘` : '等'}</T></g>}</Cam> },
    },
    {
      kind: 'shot', id: 'tug', enter: 'cut', pad: .6, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .6 }, { at: { line: 1, f: .6 }, sfx: 'wood', gain: .7 }, { at: { line: 2, f: .1 }, sfx: 'drum', gain: .9 }],
      lines: { by: 'more', cases: {
        wait: tug('绳子一节，一节，绷直。'),
        push: tug('前一把还在路上，后一把又追了上来。'),
      }, fallback: [] },
      scene: c => { const a = c.at(2), m = track(c.t, [[0, 3.1], [c.at(1), 3.8, E.lin], [c.at(1, .45), 6, E.lin], [c.at(1, 1), 10.4, E.lin], [a, 11.2, E.lin], [c.at(2, .3), 13.4]]), n = +(c.vars.more ?? 0), whip = ramp(c.t, a - .05, c.at(2, .25), E.out) * (.35 + n * .3) * (1 - .8 * ramp(c.t, c.at(2, .5), c.at(2, 1))), far = c.t < a - .4; return <Cam c={c} path={[[0, 900, 480, 1.12], [c.at(1), 860, 510, 1.22], [c.at(1, .95), 560, 510, 1.22], [a, 360, 520, 1.7], [c.at(2, .6), 360, 500, 1.7], [c.dur, 700, 450, 1.05]]}><Sea c={c} /><Train c={c} m={m} turn={1 + n * .5} whip={whip} hot={c.t < c.at(1) ? -1 : c.t < c.at(1, .45) ? 2 : far ? 3 : 4} />
        <T x={far ? 700 : 650} y={far ? 225 : 320} size={far ? 74 : 50} halo>{month(m)}</T></Cam> },
    },
    {
      kind: 'shot', id: 'told', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .5 }, sfx: 'pluck', gain: .5 }],
      lines: { by: 'lag', cases: {
        low: told('你猜早了。'), near: told('你估得很准。'), high: told('你比谁都沉得住气。'),
      }, fallback: told('你看。') },
      scene: c => { const bet = +(c.vars.lag ?? 0), X = (m: number) => 250 + m / MAXM * 1100, k = ramp(c.t, c.at(0, .5), c.at(0, 1)); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1]]}><Sea c={c} dim={.05} />
        <Timeline x={250} y={330} w={1100} to={MAXM} now={LAG * k} ticks={[[0, '加息'], [6, '半年'], [12, '一年'], [18, '一年半'], [24, '两年']]} />
        <path d={`M${X(LAG)} 316H${X(MAXM)}`} stroke={C.zhusha} strokeWidth="16" opacity={.55 * ramp(c.t, c.at(1, .3), c.at(1, .7))} strokeDasharray="22 14" />
        {k > .95 && <T x={X(LAG)} y={176} size={62} halo color={C.zhusha}>往往一年，甚至更久</T>}{Math.abs(bet - LAG) > 0 && <><Ring x={X(bet)} y={330} rx={30} ry={30} w={7} color={C.shiqing} /><Tag x={X(bet)} y={256} size={38} color={C.shiqing}>{`你猜 ${bet}`}</Tag></>}
        <Train c={c} m={14} turn={1 + +(c.vars.more ?? 0) * .5} names={false} y0={800} x0={1330} gap={268} /></Cam> },
    },
    {
      kind: 'shot', id: 'street', enter: 'scroll', pad: .8, cues: [{ at: .3, sfx: 'coin', gain: .3 }],
      lines: { by: 'more', cases: {
        wait: [{ who: 'laozhou', text: '借钱的少了，抢货的也少了。涨价，慢下来了。', style: 'relieved, quiet' }, { who: 'azhou', text: '好险！我差点又拧一把。', style: 'wiping his brow, laughing' }],
        push: [{ who: 'laozhou', text: '涨价是压住了。作坊停了工，铺子也关了几家。', style: 'heavy' }, { who: 'azhou', text: '那快回舵呀！', style: 'alarmed' }, { who: 'laozhou', text: '回舵，也得等上一年。', style: 'flat' }],
      }, fallback: [] },
      scene: c => { const n = more(c.vars.more); return <Cam c={c} path={[[0, 560, 440, 1.25], [c.dur, 760, 450, 1.06]]}><Backdrop set="market" dim={n ? .2 : 0} />
        {n ? <>{[[250, 700, 230], [545, 640, 170]].map(([x, y, w], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i - 1})`}><rect x={-w / 2} y={-w * .8} width={w} height={w * .8} fill="#6b3b22" stroke="#2b140c" strokeWidth="5" />{[1, 2, 3, 4].map(k => <path key={k} d={`M${-w / 2 + k * w / 5} ${-w * .8}V0`} stroke="#2b140c" strokeWidth="4" />)}<path d={`M${-w * .4} ${-w * .7}L${w * .4} ${-w * .1}M${w * .4} ${-w * .7}L${-w * .4} ${-w * .1}`} stroke="#c9a05a" strokeWidth="13" /><Tag x={0} y={-w * .4} size={Math.max(36, w * .17)} color={C.zhusha}>歇业</Tag></g>)}<Actor c={c} who="nong" pose="wait" x={760} y={800} h={400} /></>
          : <><Actor c={c} who="sao" pose="gossip" x={450} y={760} h={430} /><Actor c={c} who="nong" pose="wait" x={280} y={770} h={440} /><Actor c={c} who="sheng" pose="peer" x={690} y={730} h={380} /><Tag x={1200} y={150} size={46}>米价照旧</Tag></>}
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(0, .6), n ? 'sigh' : 'write']]} x={960} y={860} h={620} /><Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1) - .1, n ? 'hail' : 'oops']]} face="L" x={1330} y={862} h={600} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.4, lead: 1.4,
      lines: { by: 'more', cases: {
        wait: [{ who: 'aman', text: '今天，怎么这么安静？', style: 'hushed, listening, puzzled', rest: .7 }, { who: 'laozhou', text: '没人骂价钱了。', style: 'content, tiny smile' }],
        push: [{ who: 'aman', text: '今天，怎么这么安静？', style: 'hushed, listening, uneasy', rest: .7 }, { who: 'laozhou', text: '没人来买伞了。', style: 'flat, sorry' }],
      }, fallback: [] },
      scene: c => { const n = more(c.vars.more), leaf = (i: number) => { const u = (c.t * .11 + hash2(i)) % 1; return <path key={i} transform={`translate(${lerp(-60, 1700, u)} ${lerp(560 + i * 50, 830, u) + Math.sin(u * 22 + i) * 26}) rotate(${u * 900 + i * 60})`} d="M-15 0Q0 -13 17 0Q0 12 -15 0Z" fill={i % 2 ? '#b8742e' : '#8d6a2c'} stroke={C.zhe} strokeWidth="2" /> }
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1.05], [c.dur, 760, 450, 1.16]]}><Backdrop set="shop" dim={n ? .22 : 0} />{n && [0, 1, 2, 3].map(leaf)}
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .6), n ? 'regret' : 'proud']]} face="L" x={640} y={856} h={650} /><Actor c={c} who="laozhou" pose={n ? 'sigh' : [[0, 'sigh'], [c.at(1), 'laugh']]} x={1130} y={858} h={650} />{!n && <Actor c={c} who="lu" pose="back" face="L" x={280 - c.t * 9} y={730} h={250} />}</Cam> },
    },
  ],
}
function pain(first: string): Line[] { return [{ who: 'azhou', text: first, style: 'explaining from the helm' }, { who: 'qianpo', text: '加息，从来不是对谁都一样快。', style: 'unhurried, knowing' }] }
function tug(first: string): Line[] { return [{ who: 'narrator', text: first, style: 'tense, patient' }, { who: 'narrator', text: '借钱贵了，作坊少盖一间。作坊没活，铺子就少进一批货。', style: 'one thing pulling the next' }, { who: 'husan', text: '哎？哎哎哎——我的菜！', style: 'startled yelp, sudden jolt' }] }
function told(first: string): Line[] { return [{ who: 'narrator', text: first }, { who: 'narrator', text: '从总库走到菜篮子，往往要一年，甚至更久。快慢，谁也说不准。', style: 'plain, measured' }, { who: 'azhou', text: '合着掌舵的，得盯着明年打舵！', style: 'getting it, impressed' }] }
function spin(t: number, a: number) { return pulse(t, a, .6) * 10 }
function hash2(i: number) { return (i * .37 + .11) % 1 }

export default film

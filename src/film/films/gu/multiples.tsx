import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Board, C, Cam, Clip, E, Fade, Pile, Prop, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文例题：股东要求 10%，两家都长 6%。甲的 ROE 15%，乙 8%
const R = 10, G = 6, JIA = 15, YI = 8
/** 要长 G%，利润里得留下几成再投；剩下的才能分 */
const keep = (roe: number) => G / roe, pay = (roe: number) => 1 - keep(roe), pe = (roe: number) => pay(roe) / ((R - G) / 100)
// 100 元买下去：挣多少、填回去多少、到手多少
const earn = (roe: number) => 100 / pe(roe), fed = (roe: number) => earn(roe) * keep(roe), got = (roe: number) => earn(roe) * pay(roe)

/* —— 后院 —— */
const Flame = ({ c, x, y, h, seed = 0 }: { c: FrameCtx; x: number; y: number; h: number; seed?: number }) => {
  const f = (k: number, s: number) => { const H = h * k * (1 + .12 * Math.sin(c.t * 9 + seed * 2 + s)), w = h * .3 * k, q = Math.sin(c.t * 6 + seed + s) * w * .3; return `M${x - w} ${y}C${x - w * 1.3} ${y - H * .4} ${x - w * .2 + q} ${y - H * .55} ${x + q} ${y - H}C${x + w * .3 + q} ${y - H * .6} ${x + w * 1.3} ${y - H * .4} ${x + w} ${y}Z` }
  return <g><path d={f(1, 0)} fill="#c8401f" /><path d={f(.72, 1)} fill="#ec8a2c" /><path d={f(.42, 2)} fill="#fbe08a" /></g>
}
const Puff = ({ id }: { id: string }) => <radialGradient id={id}><stop offset="0" stopColor="#ece6d6" stopOpacity=".62" /><stop offset="1" stopColor="#d9d2c0" stopOpacity="0" /></radialGradient>
function Smoke({ c, x, y, k = 1 }: { c: FrameCtx; x: number; y: number; k?: number }) { const id = useId(); return <g><Puff id={id} />{Array.from({ length: 12 }, (_, i) => { const q = (c.t * .16 + i / 12) % 1; return <ellipse key={i} cx={x + Math.sin(i + q * 4) * 26 + q * 80} cy={y - q * 300} rx={(40 + q * 110) * k} ry={(32 + q * 76) * k} fill={`url(#${id})`} opacity={(1 - q) * 1.2} /> })}</g> }
/** 一口砖灶，(x,y) 底边中点。fire 0..10 是烧了几把 */
function Stove({ c, x, y, w = 400, fire, flue = true }: { c: FrameCtx; x: number; y: number; w?: number; fire: number; flue?: boolean }) {
  const id = useId(), h = w * .52, m = w * .2, k = fire / 10
  return <g><ellipse cx={x} cy={y} rx={w * .56} ry="16" fill="#1a0d06" opacity=".45" />
    <Puff id={id} /><radialGradient id={id + 'g'}><stop offset="0" stopColor="#ffb14a" stopOpacity=".6" /><stop offset="1" stopColor="#f0902c" stopOpacity="0" /></radialGradient>{flue && Array.from({ length: 12 }, (_, i) => { const q = (c.t * .13 + i / 12) % 1; return <ellipse key={i} cx={x + w * .33 + Math.sin(q * 5 + i) * 26 + q * 60} cy={y - h - 150 - q * 330} rx={(34 + q * 100) * (.4 + k)} ry={(28 + q * 76) * (.4 + k)} fill={`url(#${id})`} opacity={(1 - q) * clamp(k * 1.6)} /> })}
    {flue && <path d={`M${x + w * .26} ${y - h}V${y - h - 130}h${w * .14}V${y - h}Z`} fill="#7d6a58" stroke="#3b2a22" strokeWidth="5" />}
    <path d={`M${x - w / 2} ${y}V${y - h}H${x + w / 2}V${y}Z`} fill="#8d7763" stroke="#3b2a22" strokeWidth="6" />
    <g stroke="#5e4c3d" strokeWidth="3">{Array.from({ length: 5 }, (_, r) => <g key={r}><path d={`M${x - w / 2} ${y - h * (r + 1) / 6}H${x + w / 2}`} />{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${x - w / 2 + (i + (r % 2 ? .5 : 1)) * w / 7} ${y - h * r / 6}v${-h / 6}`} />)}</g>)}</g>
    <path d={`M${x - w / 2 - 16} ${y - h}H${x + w / 2 + 16}v-22H${x - w / 2 - 16}Z`} fill="#a8937c" stroke="#3b2a22" strokeWidth="5" />
    <path d={`M${x - m} ${y - 6}V${y - h * .42}A${m} ${m} 0 0 1 ${x + m} ${y - h * .42}V${y - 6}Z`} fill="#1c0d07" stroke="#3b2a22" strokeWidth="8" />
    {k > .01 && <><ellipse cx={x} cy={y - h * .3} rx={m * (1.6 + k)} ry={m * (1.2 + k)} fill={`url(#${id}g)`} /><Clip x={x - m} y={y - h} w={m * 2} h={h - 4}>{[-.55, 0, .55].map((d, i) => <Flame key={i} c={c} x={x + d * m} y={y - 6} h={h * (.22 + .5 * k) * (i === 1 ? 1 : .74)} seed={i * 3} />)}</Clip></>}
  </g>
}
/** 十把伞：前 burn 把进了灶（只剩一圈影子），后面的能分 */
function Ten({ x, y, burn, h = 230, dx = 58, go = 1 }: { x: number; y: number; burn: number; h?: number; dx?: number; go?: number }) {
  return <g>{Array.from({ length: 10 }, (_, i) => { const X = x + (i - 4.5) * dx, b = clamp(burn - i) * go, w = dx + 6; return <g key={i}>
    {b > .02 && <Clip x={X - w / 2} y={y - h * 1.02} w={w} h={h * 1.04 * b}><g opacity=".34" style={{ filter: 'grayscale(1) brightness(1.25)' }}><Prop name="umbrella-shut" x={X} y={y} h={h} /></g></Clip>}
    {b < .98 && <Clip x={X - w / 2} y={y - h * 1.02 + h * 1.04 * b} w={w} h={h * 1.04 * (1 - b)}><Prop name="umbrella-shut" x={X} y={y} h={h} /></Clip>}
    {b > .3 && b < .98 && <path d={`M${X - 18} ${y - h * (1 - b)}h36`} stroke="#ec8a2c" strokeWidth="6" strokeLinecap="round" />}</g> })}</g>
}
const Yard = ({ dim = .3, children }: { dim?: number; children?: ReactNode }) => <><Backdrop set="shop" soft={1} dim={dim} /><path d="M-300 640H1900V1000H-300Z" fill="#6b5337" /><path d="M-300 640H1900" stroke="#3b2a22" strokeWidth="6" />{Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${-260 + i * 84} ${670 + hash(i, 2) * 210}q${30} -8 ${60} 0`} stroke="#4e3b26" strokeWidth="4" fill="none" />)}{children}</>
const bai = (n: number) => fmt(n, n % 1 ? 1 : 0)
/** 一家后院：伞、灶、两个数 */
function Half({ c, x, name, roe, go = 1, pe: showPe }: { c: FrameCtx; x: number; name: string; roe: number; go?: number; pe?: boolean }) {
  const b = keep(roe) * 10
  return <g><Tag x={x - 270} y={112} size={44}>{name}</Tag>{showPe && <T x={x + 90} y={128} size={52} color="#f6e6c8">{`${fmt(pe(roe), roe === JIA ? 0 : 2)} 倍`}</T>}
    <Ten x={x} y={410} burn={b} h={220} dx={60} go={go} />
    {go > .5 && <g opacity={go * 2 - 1}><T x={x - 300 + b * 30} y={474} size={44} color="#f2a071">{`烧 ${bai(b)}`}</T><T x={x + 300 - (10 - b) * 30} y={474} size={44} color="#bfe3cc">{`剩 ${bai(10 - b)}`}</T></g>}
    <Stove c={c} x={x} y={740} w={360} fire={b * go} flue={false} /></g>
}
/* —— 前街：两家铺子的价牌 —— */
const Street = ({ c, lit }: { c: FrameCtx; lit?: string }) => <>{([['甲铺', JIA, 330], ['乙铺', YI, 1270]] as const).map(([n, r, x], i) => <g key={n} opacity={lit && lit !== (i ? 'yi' : 'jia') ? .5 : 1}><Board x={x} y={800} h={560} size={62} lines={[n, `${fmt(pe(r), i ? 2 : 0)} 倍`]} color={C.mo} /><T x={x} y={236 + sway(c.t, 2, 4, i)} size={42} halo>利润年增 6%</T></g>)}</>
const calc = (first: string): Line[] => [
  { who: 'laozhou', text: first },
  { who: 'laozhou', text: '十五块买的，分六成。六块二毛五买的，分两成半。到手一块钱，都得掏二十五块。', style: 'unhurried arithmetic' },
]

const film: Film = {
  id: 'multiples', title: '两口灶', music: 'xing',
  logline: '两家铺子长得一样快，便宜那家的后院正在冒烟。',
  poster: { beat: 'open', t: 3.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, f: .45 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'husan', text: '同样挣一块钱，这家要卖十五块，那家才卖六块二毛五！', style: 'thrilled bargain hunter' },
        { who: 'aman', text: '利润呢？长得一样快？', style: 'cautious' },
        { who: 'husan', text: '都是一年百分之六！傻子才买贵的！', style: 'crowing' },
      ],
      scene: c => <Cam c={c} path={[[0, 480, 450, 1.35], [c.at(0, .35), 480, 450, 1.35], [c.at(0, .6), 1120, 450, 1.35], [c.at(1), 1120, 450, 1.35], [c.at(1) + .7, 800, 450, 1]]}><Backdrop set="market" soft={.35} />
        <Street c={c} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'doubt']]} x={650} y={850} h={600} /><Actor c={c} who="husan" face={[[0, 'L'], [c.at(0, .5), 'R'], [c.at(1), 'L']]} pose={[[0, 'smug'], [c.at(0, .5), 'hype'], [c.at(1), 'smug'], [c.at(2) - .1, 'hype']]} x={[[0, 760], [c.at(0, .4), 760], [c.at(0, .65), 960]]} y={850} h={600} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'bet', enter: 'fade', auto: 'cheap',
      lines: [{ who: 'narrator', text: '长得一样快，风险也差不多。六倍多这家，是捡漏吗？' }],
      prompt: '同样每年长 6%，6.25 倍的乙铺算捡漏吗？',
      options: [{ id: 'cheap', text: '捡大漏了' }, { id: 'same', text: '两家一样划算' }, { id: 'dear', text: '其实更贵' }],
      scene: c => { const v = String(c.vars.bet); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Backdrop set="market" soft={1} dim={.12} /><Street c={c} />
        <Actor c={c} who="husan" face="R" pose={v === 'dear' ? 'panic' : v === 'same' ? 'whisper' : 'hype'} x={800} y={1060} h={860} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'smoke', enter: 'scroll', cues: [{ at: { line: 1, dt: -.3 }, sfx: 'wood', gain: .7 }], pad: .5,
      lines: [
        { who: 'aman', text: '他家后院怎么冒烟？', style: 'sniffing, suspicious' },
        { who: 'husan', text: '他、他拿伞当柴烧！', style: 'horrified' },
        { who: 'laozhou', text: '不烧不行。挣来的得先填回去，生意才长得动。', style: 'calm' },
        { who: 'aman', text: '那挣来的，有多少真能分到手？', style: 'getting it' },
      ],
      scene: c => { const o = ramp(c.t, c.at(1) - .4, c.at(1) + .1), n = clamp((c.t - c.at(1) - .2) / 1.1 % 1); return <Cam c={c} path={[[0, 800, 450, 1.08], [c.at(1) - .4, 800, 450, 1.08], [c.at(1) + .5, 800, 470, 1.18], [c.at(2), 800, 470, 1.18], [c.at(2) + .6, 800, 450, 1]]}><Yard dim={.2}>
        {o > 0 && <><Stove c={c} x={800} y={790} w={520} fire={9} />{o >= 1 && <g opacity={1 - n ** 6}><Prop name="umbrella-shut" x={lerp(1010, 800, n)} y={lerp(560, 760, n)} h={250} rot={lerp(20, 84, n)} /></g>}<Ten x={1240} y={640} burn={0} h={230} dx={34} /></>}
        {o < 1 && <g opacity={1 - ramp(o, .5, 1)}>{([-1, 1] as const).map(s => <g key={s}><rect x={s < 0 ? -200 : 1270} y="170" width="530" height="640" fill="#d8cdb4" stroke="#3b2a22" strokeWidth="6" /><path d={`M${s < 0 ? -200 : 1250} 170h550v-46h-550Z`} fill="#3d4a50" stroke="#1c2428" strokeWidth="5" />{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${(s < 0 ? -200 : 1250) + i * 44} 124v46`} stroke="#1c2428" strokeWidth="5" />)}</g>)}</g>}
        {o < 1 && ([-1, 1] as const).map(s => <g key={s} transform={`translate(${800 + s * (o * 560)} 0)`}><rect x={s < 0 ? -470 : 0} y="110" width="470" height="780" fill="#7a2c1c" stroke="#3a0f08" strokeWidth="8" />{[0, 1, 2, 3, 4].map(r => [0, 1, 2].map(k => <circle key={`${r}${k}`} cx={s * (90 + k * 130)} cy={210 + r * 140} r="17" fill="#e3b95e" stroke="#6b3d1c" strokeWidth="4" />))}<circle cx={s * 36} cy="500" r="26" fill="none" stroke="#e3b95e" strokeWidth="9" /></g>)}
        {o < .5 && <Smoke c={c} x={840} y={120} />}
        <Actor c={c} who="husan" face="R" pose={[[0, 'smug'], [c.at(1) - .1, 'panic']]} x={300} y={880} h={680} /><Actor c={c} who="aman" face="R" pose={[[0, 'think'], [c.at(1), 'shock'], [c.at(3) - .1, 'think']]} x={[[0, 560], [c.at(1), 560], [c.at(1) + .4, 470]]} y={880} h={660} />
        <Actor c={c} who="laozhou" pose="wait" x={[[0, 1900], [c.at(2) - .5, 1900], [c.at(2) + .2, 1290, E.out]]} y={880} h={680} />
      </Yard></Cam> },
    },
    {
      kind: 'shot', id: 'pair', enter: 'cut', cues: [{ at: { line: 0, f: .5 }, sfx: 'whoosh', gain: .4 }, { at: { line: 0, f: .8 }, sfx: 'whoosh', gain: .6 }], pad: 1,
      lines: [{ who: 'narrator', text: '同样要长百分之六。会挣钱的那家，十把里烧四把。这一家，得烧七把半。' }],
      scene: c => { const a = ramp(c.t, c.at(0, .42), c.at(0, .62)), b = ramp(c.t, c.at(0, .76), c.at(0, .97)); return <Cam c={c} path={[[0, 420, 450, 1.5], [c.at(0, .36), 420, 450, 1.4], [c.at(0, .68), 800, 450, 1], [c.dur, 800, 450, 1]]}><Yard><path d="M800 60V800" stroke="#e3cf9e" strokeWidth="6" strokeDasharray="18 14" opacity=".6" /><Half c={c} x={400} name="甲铺" roe={JIA} go={a} /><Half c={c} x={1200} name="乙铺" roe={YI} go={b} /></Yard></Cam> },
    },
    {
      kind: 'shot', id: 'price', enter: 'fade', cues: [{ at: { line: 1, f: .3 }, sfx: 'coin', gain: .5 }, { at: { line: 1, f: .6 }, sfx: 'coin', gain: .5 }], pad: 1.2,
      lines: { by: 'bet', cases: { cheap: calc('漏在哪儿？算算到手的。'), same: calc('叫你看穿了。算算到手的。'), dear: calc('倒也不贵。算算到手的。') }, fallback: calc('算算到手的。') },
      scene: c => { const k = [c.at(0, .5), c.at(1, .3)], z = ramp(c.t, c.at(1, .68), c.at(1, .8)); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.25} />
        <Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1), 'abacus']]} x={1370} y={1150} h={940} shadow={false} />
        {[JIA, YI].map((r, i) => <Fade key={r} c={c} from={k[i]} dy={30}><g transform={`translate(0 ${i * 255})`}><Tag x={170} y={190} size={44}>{i ? '乙铺' : '甲铺'}</Tag>
          <BigNum v={pe(r)} x={400} y={228} size={104} fmt={v => fmt(v, i ? 2 : 0)} unit="元" /><T x={585} y={214} size={70} color="#f6e6c8">÷</T>
          <Ten x={775} y={250} burn={keep(r) * 10} h={130} dx={24} /><T x={775} y={300} size={38} color="#bfe3cc">{`分 ${fmt(pay(r) * 100, 0)}%`}</T></g></Fade>)}
        {z > 0 && <g opacity={z}><T x={955} y={214} size={70} color="#f6e6c8">=</T><T x={955} y={469} size={70} color="#f6e6c8">=</T><BigNum v={pe(JIA) / pay(JIA)} x={1075} y={228} size={104} fmt={v => fmt(v, 0)} color={C.zhusha} /><BigNum v={pe(YI) / pay(YI)} x={1075} y={483} size={104} fmt={v => fmt(v, 0)} color={C.zhusha} /><T x={620} y={690} size={52} color="#f3cf74">到手 1 元，都要掏 25 元</T></g>}
      </Cam> },
    },
    {
      kind: 'dial', id: 'skill', enter: 'fade', min: 7, max: 20, step: 1, start: YI, auto: 20, show: '{} 元',
      lines: [{ who: 'narrator', text: '要是乙铺会挣钱了呢？本事你来拨，盯着灶火看。' }],
      prompt: '乙铺每投 100 元本钱，一年挣几元？（仍长 6%）',
      scene: c => { const r = +c.vars.skill, b = keep(r) * 10; return <Cam c={c} path={[[0, 800, 450, 1]]}><Yard dim={.35}>
        <Ten x={480} y={390} burn={b} h={230} dx={70} /><T x={480 - 350 + b * 35} y={452} size={42} color="#f2a071">{`烧 ${bai(Math.round(b * 10) / 10)}`}</T>{b < 9 && <T x={480 + 350 - (10 - b) * 35} y={452} size={42} color="#bfe3cc">{`剩 ${bai(Math.round((10 - b) * 10) / 10)}`}</T>}
        <Stove c={c} x={480} y={700} w={380} fire={b} flue={false} />
        <T x={1210} y={190} size={48} color="#f3e2b8">合理的倍数</T><BigNum v={pe(r)} x={1210} y={340} size={150} fmt={v => fmt(v, 2)} unit="倍" color={r > 10 ? C.shilv : C.zhusha} />
        <T x={1210} y={470} size={46} color="#f6e6c8">{`${fmt(pay(r), 2)} ÷ (10% − 6%)`}</T><T x={1210} y={540} size={38} color="#f3e2b8">分红比例 ÷ (要求回报 − 增长)</T>
      </Yard></Cam> },
    },
    {
      kind: 'shot', id: 'still', enter: 'fade', pad: 1, cues: [{ at: { line: 0, f: .9 }, sfx: 'water', gain: .6 }],
      lines: [
        { who: 'husan', text: '那别长了！火灭了，伞全分给我！', style: 'greedy' },
        { who: 'laozhou', text: '还真让你蒙对一回。乙铺要是不长，反倒值十倍。', style: 'amused, conceding' },
        { who: 'narrator', text: '本事赶不上股东要的一成，长得越快，越不值钱。' },
      ],
      scene: c => { const out = ramp(c.t, c.at(0, .8), c.at(1)), b = keep(YI) * 10 * (1 - out), k = ramp(c.t, c.at(1, .55), c.at(1, .75)), z = ramp(c.t, c.at(2, .1), c.at(2, .3)); return <Cam c={c} path={[[0, 640, 480, 1.25], [c.at(1), 640, 480, 1.25], [c.at(1) + .6, 800, 450, 1]]}><Yard dim={.3}>
        <Stove c={c} x={420} y={760} w={420} fire={b} /><Ten x={420} y={330} burn={b} h={230} dx={62} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [c.at(2), 'whisper']]} x={880} y={880} h={620} />
        <g opacity={k}><T x={1290} y={170} size={46} color="#f3e2b8">一点不长</T><BigNum v={100 / R} x={1290} y={300} size={130} fmt={v => fmt(v, 0)} unit="倍" color={C.shilv} /></g>
        <g opacity={z}><T x={1290} y={440} size={46} color="#f3e2b8">每年长 6%</T><BigNum v={pe(YI)} x={1290} y={570} size={130} fmt={v => fmt(v, 2)} unit="倍" color={C.zhusha} /></g>
      </Yard></Cam> },
    },
    {
      kind: 'choose', id: 'buy', enter: 'fade', auto: 'yi',
      lines: [{ who: 'laozhou', text: '同样长这么快，烧得越少，分得越多，倍数就越高。', style: 'summing up' }, { who: 'aman', text: '眼下两个价都公道。胡三，你买哪家？', style: 'prodding' }],
      prompt: '替胡三掏 100 元，买哪家？',
      options: [{ id: 'jia', text: '15 倍的甲铺' }, { id: 'yi', text: '6.25 倍的乙铺' }],
      scene: c => { const v = String(c.vars.buy); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="market" soft={.5} /><Street c={c} lit={v || undefined} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point']]} x={610} y={880} h={620} /><Actor c={c} who="husan" face={v === 'yi' ? 'R' : 'L'} pose={v ? 'hype' : 'smug'} x={960} y={880} h={620} /></Cam> },
    },
    {
      kind: 'shot', id: 'life', enter: 'ink', pad: 1,
      cues: v => v.buy === 'yi' ? [{ at: { line: 0, f: .5 }, sfx: 'coins', gain: .6 }, { at: { line: 2 }, sfx: 'whoosh', gain: .6 }] : [{ at: { line: 0, f: .7 }, sfx: 'coins', gain: .5 }],
      lines: { by: 'buy', cases: {
        jia: [
          { who: 'husan', text: '一百块进去，头一年挣六块七。烧掉一些，到手四块。', style: 'counting contentedly' },
          { who: 'aman', text: '要是买了那家呢？', style: 'curious' },
          { who: 'laozhou', text: '挣十六块，十二块进灶。到手，也是四块。', style: 'dry' },
        ],
        yi: [
          { who: 'husan', text: '一百块进去，头一年就挣了十六块！', style: 'ecstatic' },
          { who: 'aman', text: '到手几块？', style: 'innocent' },
          { who: 'laozhou', text: '十二块进了灶，到手四块。买那家，也是四块。', style: 'dry' },
        ],
      }, fallback: [] },
      scene: c => { const y = c.vars.buy === 'yi', r = y ? YI : JIA, other = c.t > c.at(2) - .1 && !y, a = ramp(c.t, c.at(0, .4), c.at(0, .7)), b = y ? ramp(c.t, c.at(2, .05), c.at(2, .45)) : ramp(c.t, c.at(0, .72), c.at(0, .95)), rr = other ? YI : r, bb = other ? ramp(c.t, c.at(2, .3), c.at(2, .6)) : b
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1]]}><Yard dim={.25}>
          <Stove c={c} x={420} y={790} w={440} fire={fed(rr) * bb * .8} />
          <Actor c={c} who="husan" pose={y ? [[0, 'hype'], [c.at(1), 'whisper'], [c.at(2, .3), 'broke']] : [[0, 'smug'], [c.at(2), 'hype']]} x={1430} y={880} h={680} />
          <Pile x={900} y={800} n={(earn(rr) - fed(rr) * bb) * (other ? 1 : a)} w={120} per={6} cols={3} />
          <Tag x={260} y={140} size={46}>{rr === YI ? '乙铺' : '甲铺'}</Tag>
          <T x={560} y={150} size={46} color="#f6e6c8">{`挣 ${fmt(earn(rr) * (other ? 1 : a), 1)}`}</T><T x={800} y={150} size={46} color="#f2a071">{`烧 ${fmt(fed(rr) * bb, 1)}`}</T>
          {bb >= 1 && <><T x={1070} y={150} size={60} color="#f3cf74">{`到手 ${fmt(got(rr), 0)}`}</T></>}
        </Yard></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.5, cues: [{ at: { line: 0, dt: -.2 }, sfx: 'wood', gain: .5 }],
      lines: { by: 'buy', cases: {
        jia: [{ who: 'husan', text: '哎，那边还有一家，才卖三倍！', style: 'tempted again' }, { who: 'aman', text: '走，先看它的后院。', style: 'laughing, dragging him along' }],
        yi: [{ who: 'husan', text: '掌柜的，柴添上了。这月能分多少？', style: 'sooty and tired' }, { who: 'aman', text: '你不是说，它便宜吗？', style: 'teasing' }],
      }, fallback: [] },
      scene: c => c.vars.buy === 'yi' ? <Cam c={c} path={[[0, 800, 480, 1.25], [c.at(1), 800, 480, 1.25], [c.at(1) + .7, 800, 450, 1]]}><Yard dim={.2}><Stove c={c} x={620} y={800} w={480} fire={8} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1, .5), 'broke']]} x={1010} y={860} h={620} /><Actor c={c} who="aman" pose="proud" face="L" x={[[0, 1800], [c.at(1) - .5, 1800], [c.at(1) + .2, 1370, E.out]]} y={870} h={640} />
        <Prop name="umbrella-shut" x={860} y={740 + sway(c.t, 6, 1.6)} h={250} rot={-96} /></Yard></Cam>
        : <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1) + .8, 720, 450, 1.15]]}><Backdrop set="market" /><Board x={250} y={780} h={430} size={56} lines={['丙铺', '3 倍']} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={track(c.t, [[0, 980], [c.at(1, .3), 900], [c.dur, 720]])} y={850} h={620} /><Actor c={c} who="aman" face="L" pose={[[0, 'doubt'], [c.at(1) - .1, 'point']]} x={track(c.t, [[0, 1240], [c.at(1, .3), 1200], [c.dur, 1010]])} y={850} h={620} />
          <Smoke c={c} x={330} y={330} /></Cam>,
    },
  ],
}
export default film

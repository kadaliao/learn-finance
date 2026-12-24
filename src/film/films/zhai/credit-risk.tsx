import { Actor, Backdrop, C, Cam, E, Fade, Formula, Prop, Ring, Stack, T, Tag, clamp, fmt, hash, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 一百笔一样的借款：每笔 100 元，违约概率 2%，回收四成 → 每笔预期损失 2% × 60% × 100 = 1.2
const N = 100, EAD = 100, PD = .02, REC = .4, LGD = 1 - REC, EL = PD * LGD * EAD
/** 连着十个晚上没回来几只：平均两只，没有一晚非得是两只。今晚是最后一个 */
const NIGHTS = [1, 2, 0, 4, 2, 1, 3, 2, 2, 3], TONIGHT = NIGHTS[9]

/** 鸽子，朝右。flap 0..1 扑翅；坐着时翅膀收起来。tag 是脚上的借条，red 是胡三那只 */
function Dove({ x, y, s = 1, flap, sit, red, o = 1, rot = 0, i = 0, flip }: { x: number; y: number; s?: number; flap?: number; sit?: boolean; red?: boolean; o?: number; rot?: number; i?: number; flip?: boolean }) {
  const f = Math.sin((flap ?? 0) * Math.PI * 2), body = ['#f1ece0', '#dfe0dc', '#b9c4ca', '#e9dcc6'][Math.floor(hash(i, 3) * 4)], ink = '#46555c'
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`} opacity={o} stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
    {!sit && <path d={`M4 -4Q-6 ${-22 * f - 6} -20 ${-40 * f - 2}Q-22 ${-14 * f} -14 2Z`} fill="#a9b4ba" />}
    <path d={sit ? 'M-34 10Q-18 -4 -6 -14Q4 -30 14 -28Q24 -26 23 -17L31 -13L22 -10Q22 8 4 13Q-12 16 -22 10Z' : 'M-36 6Q-20 -3 -4 -8Q12 -16 21 -10L30 -6L22 -2Q14 10 -4 10Q-18 11 -38 14Z'} fill={body} />
    {sit ? <path d="M-28 9Q-10 -6 4 -6Q8 6 -8 11Z" fill="#a9b4ba" /> : <path d={`M8 -4Q0 ${-26 * f - 4} -12 ${-50 * f - 2}Q-20 ${-18 * f + 2} -14 5Z`} fill={body} />}
    {sit && <path d="M15 -21v2M-2 14v9" stroke={C.zhusha} strokeWidth="2.6" />}<rect x={sit ? -7 : -16} y={sit ? 17 : 17} width="11" height="9" fill={red ? C.zhusha : '#ecd9ae'} strokeWidth="1.4" />
  </g>
}
/** 五根横竿，一根歇二十只。gone(i) 为真的位置空着 */
const PX = (i: number) => 262 + (i % 20) * 57, PYY = (i: number) => 214 + Math.floor(i / 20) * 88
function Perch({ c, back, gone, red, base = 0 }: { c: FrameCtx; back: number; gone: (i: number) => boolean; red?: number; base?: number }) {
  return <g>{[190, 1410].map(x => <path key={x} d={`M${x - 8} 170h16V780h-16Z`} fill="#7a4a26" stroke={C.zhe} strokeWidth="4" />)}{[0, 1, 2, 3, 4].map(r => <path key={r} d={`M176 ${240 + r * 88}H1424`} stroke={C.zhe} strokeWidth="12" strokeLinecap="round" />)}
    {Array.from({ length: N }, (_, i) => { if (gone(i)) return base > 0 && <path key={i} d={`M${PX(i) - 20} ${PYY(i) - 24}h40v44h-40Z`} fill="none" stroke={C.zhusha} strokeWidth="4" strokeDasharray="7 6" opacity={base} />
      const q = clamp(back * 1.7 - hash(i, 5) * .7), x = lerp(-120 - hash(i, 6) * 500, PX(i), E.out(q)), y = lerp(60 + hash(i, 7) * 260, PYY(i), E.io(q)); return q <= 0 ? null : <Dove key={i} i={i} x={x} y={y} s={.92} sit={q > .97} flap={c.t * 3.2 + hash(i, 8)} red={i === red} /> })}</g>
}
/** 一群在天上的鸽子 */
const Flock = ({ c, n = N, q, wind = 0, seed = 0 }: { c: FrameCtx; n?: number; q: number; wind?: number; seed?: number }) => <g>{Array.from({ length: n }, (_, i) => { const p = clamp(q * 1.6 - hash(i, 11 + seed) * .6), a = hash(i, 12 + seed), b = hash(i, 13 + seed); if (p <= 0 || p >= 1) return null
  const x = lerp(330 + a * 70, 1760 + b * 200, p), y = 560 - Math.sin(p * 1.5) * (330 + a * 260) + b * 180 + sway(c.t + a * 5, 9, 1.4) + wind * p * p * 420; return <Dove key={i} i={i} x={x} y={y} s={.62 + (1 - p) * .5 + b * .16} flap={c.t * (2.6 + a) + b} rot={-12 + p * 14 + wind * 24} /> })}</g>
/** 鸽楼：一只大木笼，门开着 */
const Coop = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-150 0V-260H150V0Z" fill="#8a5a30" stroke={C.zhe} strokeWidth="6" /><path d="M-190 -254L0 -350L190 -254Z" fill="#4f6b63" stroke={C.zhe} strokeWidth="6" />{[0, 1, 2].map(r => [0, 1, 2, 3].map(k => <path key={`${r}${k}`} d={`M${-122 + k * 64} ${-182 + r * 78}v-28a24 24 0 0 1 48 0v28Z`} fill="#2d1b10" stroke={C.zhe} strokeWidth="4" />))}</g>
const wide = { h: 680, y: 850 } as const
const count = (first: string): Line[] => [{ who: 'qianpo', text: first, style: 'checking the guess' }, { who: 'qianpo', text: '昨晚两只，大前晚三只。日子长了，一百只里，平均少两只。', style: 'seasoned' }, { who: 'husan', text: '今晚不是三只吗？', style: 'nitpicking' }, { who: 'qianpo', text: '平均两只，又不是晚晚两只。', style: 'dry' }]

const film: Film = {
  id: 'credit-risk', title: '一百只鸽子', music: 'you',
  logline: '清早放出一百只鸽子，每只脚上拴着一百块。傍晚，能回来几只？',
  poster: { beat: 'fly', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, f: .3 }, sfx: 'page', gain: .5 }],
      lines: [
        { who: 'husan', text: '婆婆，借我一百块！准还！', style: 'overly sincere' },
        { who: 'qianpo', text: '个个都说准还。先看我放鸽子。', style: 'unimpressed' },
        { who: 'husan', text: '脚上拴的什么？', style: 'curious' },
        { who: 'qianpo', text: '借条。一只，一百块。', style: 'matter-of-fact' },
      ],
      scene: c => { const o = { x: 760, y: 846, h: 660, face: 'L' as const }, [hx, hy] = spot('qianpo', 'invite', 'hand', o), q = c.at(1), z = c.at(2); return <Cam c={c} path={[[0, 1060, 440, 1.24], [q - .1, 1060, 440, 1.24], [q + .7, 760, 450, 1.04], [z - .1, 760, 450, 1.04], [z + .6, hx + 110, 430, 1.7], [c.dur, hx + 110, 430, 1.76]]}><Backdrop set="market" /><Coop x={260} y={840} s={1.35} />
        <Actor c={c} who="qianpo" pose="invite" {...o}><Dove x={hx - 14} y={hy - 34} s={1.9} sit i={0} flip /></Actor><Actor c={c} who="husan" pose={[[0, 'hype'], [z - .1, 'whisper']]} x={1190} {...wide} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'fly', enter: 'cut', pad: .6, cues: [{ at: .2, sfx: 'whoosh' }, { at: 1, sfx: 'whoosh', gain: .6 }],
      lines: [{ who: 'narrator', text: '一百只，一百笔一样的借款。清早放出去，等它傍晚回来。借钱，就是这么回事。', style: 'lyrical' }],
      scene: c => <Cam c={c} path={[[0, 620, 500, 1.2], [c.dur, 860, 430, 1]]}><Backdrop set="river" /><Coop x={260} y={790} s={1.1} /><Flock c={c} q={track(c.t, [[.1, 0], [c.dur + 1.5, 1, E.lin]])} /><Fade c={c} from={c.at(0, .2)}><T x={1150} y={690} size={54} halo>100 只 × 100 元</T></Fade></Cam>,
    },
    {
      kind: 'guess', id: 'lost', min: 0, max: 12, step: 1, start: 0, auto: 0, truth: TONIGHT, show: '少 {} 只', bands: [{ max: 1, id: 'low' }, { max: 4, id: 'near' }, { max: 12, id: 'high' }],
      lines: [{ who: 'qianpo', text: '天擦黑了。押一押，今晚少几只？', style: 'playful' }], prompt: '一百只里，今晚没回来的有几只？',
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="river" dim={.22} /><Perch c={c} back={ramp(c.t, .1, 2.8, E.lin) * .8} gone={i => i >= N - +c.vars.lost} base={1} /></Cam>,
    },
    {
      kind: 'shot', id: 'count', enter: 'cut', pad: .9, cues: [{ at: .2, sfx: 'whoosh', gain: .6 }, { at: { line: 0, f: .6 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'lost', cases: { low: count('没那么美。少了三只。'), near: count('差不离。少了三只。'), high: count('哪有那么惨。少了三只。') }, fallback: [] },
      scene: c => { const q = c.at(1), miss = [27, 58, 83], g = ramp(c.t, c.at(0, .4), c.at(0, .7)); return c.t < q - .05 ? <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="river" dim={.22} /><Perch c={c} back={.8 + .2 * ramp(c.t, 0, c.at(0, .5), E.lin)} gone={i => miss.includes(i)} base={g} /></Cam>
        : <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" /><T x={800} y={130} size={50}>每晚没回来几只</T><path d="M150 640H1450" stroke={C.mo} strokeWidth="6" />
          {NIGHTS.map((n, i) => { const x = 215 + i * 130, o = ramp(c.t, q + (9 - i) * .16, q + .3 + (9 - i) * .16); return <g key={i} opacity={o}>{Array.from({ length: n }, (_, k) => <Dove key={k} i={i * 5 + k} x={x} y={608 - k * 92} s={1.35} sit />)}<T x={x} y={694} size={40} color={i === 9 ? C.zhusha : C.mo}>{i === 9 ? '今晚' : String(n)}</T></g> })}
          <Fade c={c} from={c.at(1, .62)}><path d="M150 442H1450" stroke={C.zhusha} strokeWidth="6" strokeDasharray="16 10" /><Tag x={1290} y={260} size={48} color={C.zhusha} to={[1330, 440]}>平均 2 只</Tag></Fade><Ring x={1385} y={682} rx={62} ry={34} p={ramp(c.t, c.at(2), c.at(2, .7))} w={6} /></Cam> },
    },
    {
      kind: 'dial', id: 'cage', min: 0, max: 100, step: 10, start: 0, auto: 40, show: '{}%', bands: [{ max: 30, id: 'thin' }, { max: 50, id: 'mid' }, { max: 100, id: 'fat' }],
      lines: [{ who: 'qianpo', text: '丢一只，也不一定全赔。放之前，先押件东西在笼里。', style: 'crafty' }], prompt: '押在笼里的东西，能抵回借款的几成？',
      scene: c => <Cage c={c} r={+c.vars.cage / 100} />,
    },
    {
      kind: 'shot', id: 'sum', enter: 'cut', pad: 1, cues: [{ at: { line: 1, f: .7 }, sfx: 'stamp' }],
      lines: { by: 'cage', cases: {
        thin: [{ who: 'qianpo', text: '押少了。我通常要能抵四成的。', style: 'firm' }, sumLine()],
        mid: [{ who: 'qianpo', text: '差不多。我通常要能抵四成的。', style: 'approving' }, sumLine()],
        fat: [{ who: 'qianpo', text: '押这么多，谁还来借？抵四成就行。', style: 'amused' }, sumLine()],
      }, fallback: [] },
      scene: c => { const r = track(c.t, [[c.at(0, .5), +c.vars.cage / 100], [c.at(0, 1), REC]]), q = c.at(1); return c.t < q - .05 ? <Cage c={c} r={r} /> : <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" />
        {([['没回来', '2 只', .02], ['一只赔', '60 元', .16], ['一共', '120 元', .34]] as const).map(([a, b, f], i) => <Fade key={a} c={c} from={c.at(1, f)}><T x={340 + i * 460} y={190} size={48}>{a}</T><T x={340 + i * 460} y={286} size={86} color={C.zhusha}>{b}</T>{i < 2 && <T x={570 + i * 460} y={276} size={64}>{i ? '=' : '×'}</T>}</Fade>)}
        <Fade c={c} from={c.at(1, .5)}><T x={800} y={420} size={52}>摊到 100 只头上，每只</T><T x={800} y={544} size={120} color={C.zhusha}>{`${fmt(EL, 1)} 元`}</T></Fade><Formula c={c} tex="\text{预期损失}=2\%\times60\%\times100=1.2" x={800} y={660} size={44} at={c.at(1, .72)} /></Cam> },
    },
    {
      kind: 'shot', id: 'even', enter: 'cut', pad: .5, cues: [{ at: { line: 1, dt: 0 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'husan', text: '那每人多收一块二，不就平了？', style: 'thinking he solved it' },
        { who: 'qianpo', text: '平日里，差不多填平。一文没赚，还没算起风那天。', style: 'turning toward the window, ominous' },
      ],
      scene: c => { const q = c.at(1); return <Cam c={c} path={[[0, 1040, 440, 1.22], [q - .1, 1040, 440, 1.22], [q + .7, 700, 440, 1.12]]}><Backdrop set="bank" /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1, .5), 'panic']]} x={1150} {...wide} /><Actor c={c} who="qianpo" pose="stern" face={[[0, 'R'], [c.at(1, .5), 'L']]} x={620} y={846} h={660} /></Cam> },
    },
    {
      kind: 'shot', id: 'storm', enter: 'fade', pad: .8, cues: [{ at: { line: 0, f: .45 }, sfx: 'gong', gain: .6 }, { at: { line: 0, f: .5 }, sfx: 'whoosh' }],
      lines: [
        { who: 'qianpo', text: '怕就怕起风。平日各飞各的，风一来，整群整群不回来。', style: 'grave' },
        { who: 'husan', text: '那平均两只，顶什么用？', style: 'spooked' },
        { who: 'qianpo', text: '管得了平日，管不了那一天。那一天，得另外备着本钱。', style: 'sober' },
      ],
      scene: c => { const w = ramp(c.t, c.at(0, .42), c.at(0, .7)), z = c.at(1); return <Cam c={c} path={[[0, 800, 440, 1], [z, 800, 440, 1.04], [z + .7, 800, 450, 1]]}><Backdrop set="river" dim={.12 + .5 * w} />
        <Flock c={c} n={90} q={track(c.t, [[-1.5, .1], [c.dur, 1.02, E.lin]])} wind={w * 1.3} seed={20} />{w > 0 && Array.from({ length: 16 }, (_, i) => { const u = (c.t * (.7 + hash(i, 2) * .5) + hash(i, 1)) % 1, x = -300 + u * 2200, y = 90 + hash(i, 4) * 620; return <path key={i} d={`M${x} ${y}q120 -26 230 0t190 6`} stroke="#efe6cf" strokeWidth="5" fill="none" opacity={.42 * w} strokeLinecap="round" /> })}
        {c.t > z - .2 && <g opacity={ramp(c.t, z - .2, z + .3)}><Actor c={c} who="husan" pose="panic" face="R" x={400} y={1090} h={880} shadow={false} /><Actor c={c} who="qianpo" pose="stern" x={1230} y={1090} h={860} shadow={false} /></g>}
      </Cam> },
    },
    {
      kind: 'choose', id: 'lend', auto: 'free',
      lines: [{ who: 'husan', text: '那……我这一百，还借不借？', style: 'small, hopeful' }], prompt: '你是钱婆婆，借不借给胡三？',
      options: [{ id: 'pawn', text: '借，扇子押下' }, { id: 'free', text: '借，利钱加倍' }, { id: 'no', text: '不借' }],
      scene: c => { const o = { x: 1080, y: 1010, h: 840, face: 'L' as const }, [hx, hy] = spot('qianpo', 'invite', 'hand', o); return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="market" soft={.7} dim={.1} /><Actor c={c} who="husan" pose="whisper" face="R" x={390} y={1010} h={840} shadow={false} /><Actor c={c} who="qianpo" pose="invite" {...o} shadow={false}><Dove x={hx - 24} y={hy - 52} s={2.9} sit red i={0} flip /></Actor></Cam> },
    },
    {
      kind: 'shot', id: 'deal', enter: 'cut', pad: .6, cues: [{ at: { line: 1, f: 1 }, sfx: 'whoosh', gain: .6 }],
      lines: { by: 'lend', cases: {
        pawn: [{ who: 'husan', text: '扇子？这可是我的命！', style: 'clutching it' }, { who: 'qianpo', text: '是命，才记得飞回来。', style: 'sly' }],
        free: [{ who: 'husan', text: '加倍？行行行，都依你！', style: 'far too eager' }, { who: 'qianpo', text: '答应得越痛快，我越不放心。', style: 'dry' }],
        no: [{ who: 'husan', text: '婆婆，就一只！最后一只！', style: 'begging' }, { who: 'qianpo', text: '……就一只。', style: 'giving in with a sigh' }],
      }, fallback: [] },
      scene: c => { const v = c.vars.lend, z = c.at(1, .85), q = ramp(c.t, z, c.dur + .6, E.in), o = { x: 1100, y: 846, h: 660, face: 'L' as const }, [hx, hy] = spot('qianpo', 'invite', 'hand', o); return <Cam c={c} path={[[0, 640, 450, 1.16], [c.at(1) - .1, 640, 450, 1.16], [c.at(1) + .6, 840, 440, 1.04]]}><Backdrop set="market" /><Actor c={c} who="husan" pose={v === 'pawn' ? [[0, 'panic'], [c.at(1), 'broke']] : v === 'free' ? 'hype' : [[0, 'panic'], [c.at(1, .5), 'hype']]} face="R" x={480} {...wide} /><Actor c={c} who="qianpo" pose="invite" {...o} />
        <Dove x={lerp(hx - 14, 260, q)} y={lerp(hy - 38, 40, q)} s={2.1 - q} sit={q <= 0} flap={c.t * 3} red i={0} flip rot={q > 0 ? 18 : 0} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 3.2, cues: [{ at: { line: 1, f: 1, dt: 1 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'narrator', text: '一百只，平均少两只，算得准。单这一只，回不回来，谁也算不准。', style: 'gentle, suspended' },
        { who: 'husan', text: '那个黑点……是它吧？', style: 'squinting, barely daring' },
      ],
      scene: c => { const q = c.at(1); return <Cam c={c} path={[[0, 800, 440, 1.02], [q, 820, 440, 1.02], [c.dur, 960, 380, 1.18]]}><Backdrop set="river" dim={.34} /><g transform="translate(-130 150) scale(.86)"><Perch c={c} back={1} gone={i => i === 72} base={.9} /></g>
        <circle cx={1330 + sway(c.t, 12, 3)} cy={180 + sway(c.t, 7, 2.1)} r={6 + 1.6 * ramp(c.t, q, c.dur)} fill={C.mo} /><Actor c={c} who="husan" pose="whisper" face="R" x={1290} y={1060} h={640} shadow={false} /></Cam> },
    },
  ],
}
function sumLine(): Line { return { who: 'qianpo', text: '一只赔六十，两只赔一百二。摊到一百只头上，每只一块二，这叫预期损失。', style: 'totting it up' } }
function Cage({ c, r }: { c: FrameCtx; r: number }) {
  return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="bank" soft={1} dim={.12} />
    <g transform="translate(480 640)">{r > 0 && <><Prop name="chest" x={0} y={-10} w={90 + r * 210} o={clamp(r * 6)} /></>}<path d="M-210 0V-300Q0 -470 210 -300V0Z" fill="#ecd9ae" fillOpacity=".3" stroke="#c49a58" strokeWidth="12" />{[-140, -70, 0, 70, 140].map(x => <path key={x} d={`M${x} 0V${-388 + Math.abs(x) * .32}`} stroke="#c49a58" strokeWidth="8" />)}<path d="M-224 0H224" stroke="#c49a58" strokeWidth="18" /><circle cy="-404" r="16" fill="none" stroke="#c49a58" strokeWidth="8" /></g>
    <T x={480} y={148} size={46} halo>押在笼里</T><T x={1090} y={148} size={46} halo>这只要是不回来</T>
    <g>{([['抵回', EAD * r, '#2c7560', 940], ['赔掉', EAD * (1 - r), C.zhusha, 1240]] as const).map(([n, v, col, x]) => <g key={n}><Stack x={x} y={560} n={v / 5} w={120} /><T x={x} y={640} size={58} halo color={col}>{`${n} ${fmt(v, 0)}`}</T></g>)}</g></Cam>
}
export default film

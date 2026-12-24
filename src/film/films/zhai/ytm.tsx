import type { ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Fade, Prop, Ring, Stack, T, Tag, clamp, fmt, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Paper, bond, pv, solve } from './_parts.tsx'

// 三张都是三年期、一年付一次、到期还 100：94 元收 2，100 元收 4，108 元收 6
type P = 'husan' | 'azhou' | 'aman'
const N = 3, TK: Record<P, { p: number; c: number; name: string; color: string }> = { husan: { p: 94, c: 2, name: '胡三', color: C.zhusha }, azhou: { p: 100, c: 4, name: '阿舟', color: C.shiqing }, aman: { p: 108, c: 6, name: '阿满', color: '#2c7560' } }
const cs = (c: number) => bond(c, N), Y = (k: P, p = TK[k].p) => solve(cs(TK[k].c), p) * 100 // 4.17、4.00、3.16
const BID = 98, IDS: P[] = ['husan', 'azhou', 'aman'], who = (v: unknown): P => v === 'husan' || v === 'azhou' ? v : 'aman'
const rate = (y: number) => `${fmt(y, 2)}%`

/* —— 手提杆秤 ——
 * 左边钩上吊着往后三年要收的钱，右边的秤砣就是今天掏的钱。秤星不刻斤两，刻利率：
 * 秤砣停在 y，往后的钱就按 y 折成今天的分量。右头比左头重多少，秤杆就歪多少，平的那一格就是到期收益率 */
const HX = 590, HY = 262, HOOK = 250, S0 = 100, STEP = 88, MARK = (y: number) => S0 + y * STEP
function Steelyard({ c, k, p = TK[k].p, y, x = HX, py = HY, flags, hand, load = 1, tilt: fixed }: { c: FrameCtx; k: P; p?: number; y: number; x?: number; py?: number; flags?: ReactNode; hand?: ReactNode; load?: number; tilt?: number }) {
  const t = TK[k], diff = p - pv(cs(t.c), y / 100), a = fixed ?? clamp(diff * 1.05, -14, 14) * load + sway(c.t, .25, 2.6), rad = a * Math.PI / 180, on = (d: number) => [x + Math.cos(rad) * d, py + Math.sin(rad) * d] as const
  const [lx, ly] = on(-HOOK), [wx, wy] = on(MARK(y)), pr = 34 + (p - 90) * .8, dark = C.zhe
  return <g>
    <path d={`M${x} ${py - 118}V${py}`} stroke={dark} strokeWidth="9" /><path d={`M${x} ${py - 118}V${py}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="10 5" />{hand}
    <g transform={`translate(${x} ${py}) rotate(${a})`}>
      <path d={`M${-HOOK - 26} -15L${MARK(8) + 46} -7V7L${-HOOK - 26} 15Z`} fill="#7a4a26" stroke={dark} strokeWidth="4" /><path d={`M${-HOOK - 10} -7L${MARK(8) + 30} -3`} stroke="#c08a55" strokeWidth="3" />
      {Array.from({ length: 17 }, (_, i) => i / 2).map(v => <circle key={v} cx={MARK(v)} cy={0} r={v % 1 ? 3 : 5.5} fill="#f6dc93" />)}
      {[0, 2, 4, 6, 8].map(v => <T key={v} x={MARK(v)} y={-26} size={36} halo>{`${v}%`}</T>)}{flags}
      <circle r="12" fill={C.nijin} stroke={dark} strokeWidth="4" />
    </g>
    <g transform={`translate(${lx} ${ly})`}>{[-1, 0, 1].map(s => <path key={s} d={`M0 0L${s * 124} 214`} stroke={dark} strokeWidth="3.5" />)}
      <Stack x={-74} y={220} n={t.c} w={56} shadow={false} /><Stack x={-14} y={220} n={t.c} w={56} shadow={false} /><g>{[42, 92].map((q, i) => <Stack key={i} x={q} y={220 - (i ? 0 : 6)} n={(100 + t.c) / 4} w={52} gap={4.4} shadow={false} />)}</g>
      <path d="M-142 208Q0 292 142 208Q146 226 118 244Q0 288 -118 244Q-146 226 -142 208Z" fill="#a9713c" stroke={dark} strokeWidth="4" /></g>
    <g transform={`translate(${wx} ${wy})`}><path d="M0 -14V66" stroke={dark} strokeWidth="5" /><g transform={`scale(${pr / 40})`}><path d="M-13 58H13L20 78Q52 92 50 130Q48 168 0 170Q-48 168 -50 130Q-52 92 -20 78Z" fill={t.color} stroke={C.mo} strokeWidth="4" /></g><T x={0} y={pr / 40 * 134} size={44} color="#fbe9bd">{fmt(p, 0)}</T></g>
  </g>
}
const Lbl = ({ k, p = TK[k].p }: { k: P; p?: number }) => <><T x={HX - HOOK} y={664} size={40} halo>{`往后收 ${TK[k].c}、${TK[k].c}、${100 + TK[k].c}`}</T><T x={1240} y={664} size={40} halo color={TK[k].color}>{`秤砣：今天掏的 ${fmt(p, 0)} 元`}</T></>
/** 钱婆婆站在秤后面，手正好提着秤纽 */
const HO = { y: 1090, h: 960 } as const, [H0, H1] = spot('qianpo', 'weigh', 'hand', { x: 0, ...HO })
const Hand = ({ c }: { c: FrameCtx }) => <Actor c={c} who="qianpo" pose="weigh" x={HX - H0} y={HO.y + HY - 124 - H1} h={HO.h} shadow={false} />
/** 三张票并排：掏了多少、每年收多少、到期收多少 */
const Card = ({ k, x, o = 1, hot }: { k: P; x: number; o?: number; hot?: boolean }) => { const t = TK[k]; return <g opacity={o} transform={`translate(${x} 0)`}>
  <path d="M-170 118L171 122L168 566L-172 562Z" fill="#ecd9ae" stroke={hot ? C.zhusha : C.zhe} strokeWidth={hot ? 9 : 4} />
  <T x={0} y={190} size={56} color={t.color}>{t.name}</T><path d="M-130 216H130" stroke={C.zheshi} strokeWidth="3" />
  <T x={0} y={296} size={44}>今天掏</T><T x={0} y={362} size={72} color={C.zhusha}>{`${t.p} 元`}</T><T x={0} y={442} size={44}>{`一年收 ${t.c} 元`}</T><T x={0} y={516} size={44}>三年后还 100</T></g> }

const read = (k: P): Line[] => k === 'aman' ? [{ who: 'qianpo', text: '平的在这儿。三厘一，多一点点。', style: 'reading the mark' }, { who: 'aman', text: '一年六块，才合三厘？', style: 'disbelief' }, { who: 'qianpo', text: '你多掏了八块，最后只还你一百。那八块，没了。', style: 'plain' }]
  : k === 'azhou' ? [{ who: 'qianpo', text: '平的在这儿。四厘，正正好。', style: 'reading the mark' }, { who: 'azhou', text: '一百进，一百出，一年四块。', style: 'content' }, { who: 'qianpo', text: '掏多少，还多少。票上写几厘，就是几厘。', style: 'plain' }]
  : [{ who: 'qianpo', text: '平的在这儿。四厘一，还多一点。', style: 'reading the mark' }, { who: 'husan', text: '慢着，我这张还算高的？', style: 'afraid to hope' }, { who: 'qianpo', text: '一年是只有两块。可你少掏的六块，到期也还你。', style: 'plain' }]

const film: Film = {
  id: 'ytm', title: '三张票一壶茶', music: 'you',
  logline: '三张票，价钱不同，利钱也不同。谁买得划算？输的请茶。',
  poster: { beat: 'open', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, dt: 0 }, sfx: 'wood', gain: .7 }],
      lines: [
        { who: 'husan', text: '九十四块！三张票里，数我这张便宜！', style: 'bragging loudly' },
        { who: 'aman', text: '便宜有什么用？你一年才收两块，我收六块！', style: 'mocking' },
        { who: 'azhou', text: '你花了一百零八。我这张，一百，收四块。', style: 'cool' },
        { who: 'husan', text: '赌一壶茶！最不划算的请！', style: 'fired up' },
      ],
      scene: c => { const h = { x: 900, y: 838, h: 660 }, [hx, hy] = spot('husan', 'hype', 'hand', h), q = c.at(1), z = c.at(2), a = { x: 270, y: 850, h: 680 }, [ax, ay] = spot('aman', 'point', 'hand', a), u = { x: 1290, y: 846, h: 680, face: 'L' as const }, [ux, uy] = spot('azhou', 'muse', 'hand', u)
        return <Cam c={c} path={[[0, 850, 430, 1.36], [q - .1, 850, 430, 1.36], [q + .6, 560, 440, 1.24], [z - .1, 560, 440, 1.24], [z + .6, 1080, 440, 1.24], [c.at(3) - .1, 1080, 440, 1.24], [c.at(3) + .5, 800, 450, 1]]}><Backdrop set="tea" />
          <Actor c={c} who="azhou" pose="muse" {...u}><Paper x={ux - 80} y={uy - 60} h={200} tag="四块" rot={-6} color={TK.azhou.color} /></Actor>
          <Actor c={c} who="aman" pose={[[0, 'doubt'], [q - .1, 'point']]} {...a}>{c.t > q - .1 && <Paper x={ax + 20} y={ay + 40} h={180} tag="六块" rot={7} color={TK.aman.color} />}</Actor>
          <Actor c={c} who="husan" pose="hype" {...h}><Paper x={hx - 30} y={hy + 130} h={190} tag="两块" rot={-10} /></Actor>
        </Cam> },
    },
    {
      kind: 'choose', id: 'pick', auto: 'aman', cues: [{ at: .4, sfx: 'page' }],
      lines: [{ who: 'qianpo', text: '我来当裁判。都还剩三年，都拿到期。押谁最划算？', style: 'taking charge, amused' }],
      prompt: '三张票都是三年到期。押谁最划算？',
      options: [{ id: 'husan', text: '胡三：最便宜' }, { id: 'azhou', text: '阿舟：不多不少' }, { id: 'aman', text: '阿满：利钱最多' }],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1.03]]}><Backdrop set="tea" soft={1} dim={.12} />{IDS.map((k, i) => <Card key={k} k={k} x={380 + i * 420} o={ramp(c.t, .3 + i * .35, .8 + i * .35)} hot={c.vars.pick === k} />)}</Cam>,
    },
    {
      kind: 'shot', id: 'rule', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .1 }, sfx: 'wood', gain: .7 }],
      lines: [
        { who: 'qianpo', text: '这头，往后三年要收的钱。这头，今天掏的钱，当秤砣。', style: 'showing her trick' },
        { who: 'qianpo', text: '杆子上刻的不是斤两，是利率。往外一格，利率越高，往后的钱折得越轻。', style: 'explaining crisply' },
      ],
      scene: c => { const k = who(c.vars.pick), y = track(c.t, [[c.at(1, .5), 1], [c.at(1, .95), 2]]), l = ramp(c.t, c.at(0, .02), c.at(0, .2)); return <Cam c={c} path={[[0, 400, 420, 1.42], [c.at(0, .5), 400, 420, 1.42], [c.at(0, .66), 890, 400, 1.36], [c.at(1) - .1, 890, 400, 1.36], [c.at(1) + .8, 800, 440, 1.02]]}><Backdrop set="tea" soft={1} dim={.1} />
        <Hand c={c} /><Steelyard c={c} k={k} y={y} load={l} /><Fade c={c} from={c.at(1)}><Lbl k={k} /></Fade>
      </Cam> },
    },
    {
      kind: 'dial', id: 'y', min: 0, max: 8, step: .1, start: 1, auto: 3, show: '{}%', cues: [{ at: .2, sfx: 'wood', gain: .4 }], bands: [{ max: 8, id: 'any' }],
      lines: [{ who: 'qianpo', text: '你押的，你来称。秤杆平了，就松手。', style: 'handing it over' }], prompt: '移秤砣，让秤杆放平',
      scene: c => { const k = who(c.vars.pick), y = +c.vars.y; return <Cam c={c} path={[[0, 800, 440, 1.02]]}><Backdrop set="tea" soft={1} dim={.1} /><Hand c={c} /><Steelyard c={c} k={k} y={y} /><Lbl k={k} /></Cam> },
    },
    {
      kind: 'shot', id: 'read', enter: 'cut', pad: .5, cues: [{ at: { line: 0, f: .3 }, sfx: 'pluck' }],
      lines: { by: 'pick', cases: { aman: read('aman'), azhou: read('azhou'), husan: read('husan') }, fallback: [] },
      scene: c => { const k = who(c.vars.pick), y = track(c.t, [[.1, +c.vars.y], [c.at(0, .3), Y(k)]]), m = MARK(Y(k)) + HX, big = c.t > c.at(1) - .1; return big ? <Cam c={c} path={[[c.at(1) - .1, 800, 450, 1], [c.dur, 820, 450, 1.05]]}><Backdrop set="tea" soft={1} dim={.1} />
          <Actor c={c} who={k} pose={(k === 'aman' ? [[0, 'shock'], [c.at(2, .5), 'regret']] : k === 'azhou' ? 'muse' : [[0, 'whisper'], [c.at(2, .5), 'hype']]) as never} face="R" x={400} y={1090} h={920} shadow={false} />
          <Card k={k} x={860} /><T x={860} y={690} size={76} halo color={C.zhusha}>{`合 ${rate(Y(k))}`}</T><Actor c={c} who="qianpo" pose="invite" x={1360} y={1090} h={900} shadow={false} /></Cam>
        : <Cam c={c} path={[[0, 800, 440, 1.02], [c.at(0, .3), 860, 380, 1.3]]}><Backdrop set="tea" soft={1} dim={.1} /><Hand c={c} /><Steelyard c={c} k={k} y={y} />{c.t > c.at(0, .3) && <Ring x={m} y={HY} rx={56} ry={66} p={ramp(c.t, c.at(0, .3), c.at(0, .5))} />}</Cam> },
    },
    {
      kind: 'shot', id: 'line', enter: 'fade', pad: .9, cues: IDS.map((_, i) => ({ at: { line: 0, f: .12 + i * .3 }, sfx: 'pluck' as const, gain: .7 })),
      lines: [
        { who: 'qianpo', text: '三张都称过：阿满三厘一，阿舟四厘，胡三，四厘一！', style: 'announcing results, saving the surprise for last' },
        { who: 'aman', text: '怎么会是他？！', style: 'outraged' },
        { who: 'narrator', text: '买价、利钱、到期还多少，全压进一个数。从价钱倒推出来的这个利率，就叫到期收益率。', style: 'clear' },
      ],
      scene: c => { const put = (['aman', 'azhou', 'husan'] as P[]).map((k, i) => ({ k, o: ramp(c.t, c.at(0, .14 + i * .28), c.at(0, .22 + i * .28), E.back) })), x0 = 210, z = (v: number) => x0 + (v - 2.5) * 580, q = c.at(1)
        return <Cam c={c} path={[[0, 800, 440, 1.02], [q - .1, 800, 440, 1.02], [q + .3, 1010, 420, 1.3], [c.at(2) - .1, 1010, 420, 1.3], [c.at(2) + .7, 800, 440, 1.02]]}><Backdrop set="tea" soft={1} dim={.1} />
          <path d={`M110 382L1490 390V414L110 420Z`} fill="#7a4a26" stroke={C.zhe} strokeWidth="5" />{Array.from({ length: 9 }, (_, i) => 2.5 + i * .25).map(v => <circle key={v} cx={z(v)} cy={401} r={v % 1 ? 4 : 8} fill="#f6dc93" />)}{[3, 4].map(v => <T key={v} x={z(v)} y={360} size={44} halo>{`${v}%`}</T>)}
          {put.map(({ k, o }, i) => { const up = i !== 1, X = z(Y(k)), dx = i === 2 ? 74 : i === 1 ? -66 : 0; return o > 0 && <g key={k} opacity={clamp(o)}><path d={`M${X} 402L${X + dx} ${up ? 270 : 540}`} stroke={TK[k].color} strokeWidth="6" /><circle cx={X} cy={401} r="13" fill={TK[k].color} stroke={C.paper} strokeWidth="3" />
            <T x={X + dx} y={up ? 184 : 596} size={56} halo color={TK[k].color}>{TK[k].name}</T><T x={X + dx} y={up ? 250 : 662} size={66} halo color={TK[k].color}>{rate(Y(k))}</T></g> })}
          {c.t > q - .1 && c.t < c.at(2) + .3 && <Actor c={c} who="aman" pose="shock" x={620} y={1090} h={760} shadow={false} o={ramp(c.t, q - .1, q + .1)} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'cur', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .24 }, sfx: 'whoosh', gain: .6 }],
      lines: [
        { who: 'aman', text: '不对！一年六块，除一百零八，明明五厘多！', style: 'protesting, doing sums' },
        { who: 'qianpo', text: '你只数了利钱。买贵的那八块，到期要亏掉。胡三买便宜的那六块，到期要赚回来。', style: 'patient, correcting' },
      ],
      scene: c => { const m = ramp(c.t, c.at(1, .22), c.at(1, .62)), Z = (v: number) => 650 - (v - 1.7) * 102; return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="tea" soft={1} dim={.1} /><path d="M400 96L1500 100L1497 704L404 700Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" />
        <T x={660} y={164} size={44}>只数利钱</T><T x={1190} y={164} size={44} o={clamp(m * 3)} color={C.zhusha}>连本钱一起算</T>
        {IDS.map(k => { const a = TK[k].c / TK[k].p * 100, b = Y(k), y1 = Z(a), y2 = lerp(y1, Z(b), m), ly = Z(b) + (k === 'azhou' ? 44 : k === 'husan' ? -14 : 14); return <g key={k}><path d={`M660 ${y1}L${lerp(660, 1090, m)} ${y2}`} stroke={TK[k].color} strokeWidth="9" /><circle cx={660} cy={y1} r="13" fill={TK[k].color} /><T x={632} y={y1 + 15} size={42} anchor="end" color={TK[k].color}>{`${TK[k].name} ${rate(a)}`}</T><circle cx={lerp(660, 1090, m)} cy={y2} r="13" fill={TK[k].color} />{m > .9 && <T x={1120} y={ly} size={44} anchor="start" color={TK[k].color}>{`${TK[k].name} ${rate(b)}`}</T>}</g> })}
        <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1, .3), 'think']]} x={220} y={1090} h={860} shadow={false} /></Cam> },
    },
    {
      kind: 'choose', id: 'bid', auto: 'up',
      lines: [{ who: 'aman', text: '胡三，这票九十八卖给我！', style: 'pouncing' }], prompt: `要是花 ${BID} 元买胡三这张，合几厘？`,
      options: [{ id: 'up', text: '比 4.17% 高' }, { id: 'same', text: '还是 4.17%' }, { id: 'down', text: '比 4.17% 低' }],
      scene: c => { const h = { x: 1140, y: 1010, h: 860 }, [hx, hy] = spot('husan', 'smug', 'hand', h); return <Cam c={c} path={[[0, 800, 440, 1.03]]}><Backdrop set="tea" soft={1} dim={.1} /><Actor c={c} who="aman" pose="point" x={380} y={1010} h={880} shadow={false} /><Actor c={c} who="husan" pose="smug" {...h} shadow={false}><Paper x={hx - 110} y={hy - 30} h={270} tag="两块" rot={-6} /></Actor><Tag x={770} y={190} size={58} color={C.zhusha}>{`${BID} 元买`}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'sink', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood' }],
      lines: { by: 'bid', cases: { up: sink('反了。'), same: sink('动了。'), down: sink('对。') }, fallback: [] },
      scene: c => { const a = c.at(1, .05), p = track(c.t, [[a, TK.husan.p], [c.at(1, .28), BID]]), yy = Y('husan'), y = track(c.t, [[c.at(1, .42), yy], [c.at(1, .74), Y('husan', BID)]]), d = ramp(c.t, c.at(1, .74), c.at(1, .84)); return <Cam c={c} path={[[0, 800, 440, 1.02], [c.dur, 800, 430, 1.08]]}><Backdrop set="tea" soft={1} dim={.1} /><Hand c={c} /><Steelyard c={c} k="husan" p={p} y={y} /><Lbl k="husan" p={p} />{d > 0 && <T x={1000} y={110} size={84} halo color={C.zhusha} o={d}>{rate(Y('husan', BID))}</T>}</Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2.2, cues: [{ at: { line: 0, dt: 0 }, sfx: 'coin' }, { at: { line: 1, f: 1, dt: .6 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '行，茶我请。', style: 'grudging' },
        { who: 'husan', text: '我赢了？这秤，是不是坏了？', style: 'dazed, suspicious, small voice', rest: .3 },
      ],
      scene: c => { const q = c.at(1); return <Cam c={c} path={[[0, 640, 450, 1.1], [q - .1, 640, 450, 1.1], [q + .7, 990, 430, 1.26]]}><Backdrop set="tea" />
        <Prop name="jar" x={620} y={842} w={92} shadow /><Actor c={c} who="aman" pose={[[0, 'regret'], [q + .8, 'doubt']]} x={400} y={850} h={680} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [q + .2, 'whisper']]} face={[[0, 'L'], [q + .2, 'R']]} x={880} y={846} h={680} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1, 1) + .5, 'giggle']]} x={1230} y={840} h={670} />
      </Cam> },
    },
  ],
}
function sink(first: string): Line[] { return [{ who: 'qianpo', text: first, style: 'instant' }, { who: 'qianpo', text: '掏得越多，秤砣越沉，就得往里挪。九十八买，只合两厘七。', style: 'demonstrating' }] }
export default film

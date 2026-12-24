import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Clip, Coin, E, Prop, Shadow, Slip, T, Tag, clamp, fmt, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Key, type Line } from '../../kit/index.ts'
import { artUrl } from '../../kit/stage.tsx'
import { DARK, Machines, March, Planks } from './_parts.tsx'

// 单位：千元。课文「满记第二年」：归股东的（FCFE）和归所有出钱人的（FCFF）；第三年回正
const NET = 30, DEP = 10, CAPEX = 24, NWC = 82, BORROW = 40, INT = 4, TAX = .25
const FCFE = NET + DEP - CAPEX - NWC + BORROW // −26
const FCFF = NET + INT * (1 - TAX) + DEP - CAPEX - NWC // −63
const NEXT = 25.5 + 10 - 10, SPARE = NEXT - CAPEX // 第三年 25.5；若换一批机器（假设仍是 24）剩 1.5
const yuan = (v: number) => (v < 0 ? '−' : '') + fmt(Math.round(Math.abs(v) * 10) * 100, 0)

/* —— 铺子里的长廊：从柜台到大门，世界坐标 0..3800，地面 y=780 —— */
const LEN = 3800, FLOOR = 780
/** 镜头跟着走：cx 是镜头中心的世界横坐标 */
function Hall({ cx, children, front, door = 1, wreck = 0, bare, c }: { c: FrameCtx; cx: number; children?: ReactNode; front?: ReactNode; /** 大门开几成 */ door?: number; wreck?: number; /** 不挂门牌和欠条，免得和人抢 */ bare?: boolean }) {
  const at = 800 - cx
  return <g><rect width="1600" height="900" fill="#3a2115" /><g transform={`translate(${at} 0)`}>
    <Planks x={-400} y={0} w={LEN + 900} h={560} n={7} seed={5} tone={.18} />
    {Array.from({ length: 9 }, (_, i) => <g key={i}><path d={`M${i * 480 - 60} 0V${FLOOR - 90}`} stroke="#5f2417" strokeWidth="44" /><path d={`M${i * 480 - 72} 0V${FLOOR - 90}`} stroke="#9a4630" strokeWidth="8" opacity=".6" /></g>)}
    {[1, 3, 5].map(i => <g key={i}><rect x={i * 480 + 60} y="120" width="260" height="230" fill="#e4bd76" stroke={DARK} strokeWidth="8" /><path d={`M${i * 480 + 125} 120v230M${i * 480 + 190} 120v230M${i * 480 + 255} 120v230M${i * 480 + 60} 196h260M${i * 480 + 60} 272h260`} stroke={DARK} strokeWidth="6" /></g>)}
    <path d={`M-400 560H${LEN + 500}V${FLOOR - 90}H-400Z`} fill="#4a2817" /><path d={`M-400 562H${LEN + 500}`} stroke="#8d5b34" strokeWidth="10" />
    <path d={`M-400 ${FLOOR - 90}H${LEN + 500}V1000H-400Z`} fill="#6a5a48" /><path d={`M-400 ${FLOOR - 90}H${LEN + 500}`} stroke={DARK} strokeWidth="6" />{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${i * 190 - 400} ${FLOOR - 90}l-90 300`} stroke="#3c3126" strokeWidth="4" opacity=".6" />)}
    {/* 柜台 */}<path d="M-60 520H330V720H-60Z" fill="#7a4a2a" stroke={DARK} strokeWidth="6" /><path d="M-80 500H350V534H-80Z" fill="#9c6a3a" stroke={DARK} strokeWidth="6" /><Prop name="abacus" x={90} y={502} w={150} /><Prop name="ledger" x={250} y={504} w={130} />
    {/* 机器 */}<g transform={wreck ? `rotate(${wreck * 24} 1500 740)` : undefined}><Machines x={1500} y={744} h={320 - wreck * 120} w={520} /></g>{wreck > 0 && <><g transform={`rotate(${wreck * -70} 1250 740)`}><path d="M1220 560h26v180h-26Z" fill="#7b4a28" stroke={DARK} strokeWidth="4" /></g><circle cx={1740 + wreck * 130} cy={720} r="32" fill="none" stroke="#c98f3a" strokeWidth="12" />{[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={1300 + i * 68} cy={690 - wreck * (30 + i % 3 * 46) - sway(c.t, 8, 1.4 + i * .3)} r={34 + wreck * (22 + i % 2 * 26)} fill="#cfc4b0" opacity={.26 * wreck} />)}</>}
    {/* 客栈和仓库 */}<path d="M1980 220H2230V690H1980Z" fill="#20110a" stroke={DARK} strokeWidth="8" />{!bare && <><Tag x={2105} y={200} size={40}>客栈欠着</Tag><Tag x={2425} y={200} size={40}>仓库压着</Tag><Slip x={2105} y={420} h={250} cols={['欠条']} size={58} /></>}<path d="M2300 220H2550V690H2300Z" fill="#20110a" stroke={DARK} strokeWidth="8" />{[0, 1, 2].map(i => <Prop key={i} name="umbrella-shut" x={2360 + i * 60} y={690} h={330} />)}
    {/* 大门 */}<Clip x={3420} y={60} w={380} h={640}><image href={artUrl('sets/market')} x={3150} y={40} width={1200} height={675} preserveAspectRatio="xMidYMid slice" /></Clip><g transform={`translate(3420 0) scale(${1 - door * .8} 1)`}><path d="M0 60H190V700H0Z" fill="#8c2f20" stroke={DARK} strokeWidth="7" /></g><path d="M3390 30H3830V84H3390ZM3390 30V716H3430V30M3790 30V716H3830V30" fill="#6b2a1b" stroke={DARK} strokeWidth="6" />
    {children}</g>{front}</g>
}
/** 胡三背着钱袋。amt 是袋里的钱（千元），负数就瘪成一张欠条 */
function Porter({ c, x, amt, pose = 'hype', step = 1, h = 560 }: { c: FrameCtx; x: number; amt: number; pose?: 'hype' | 'panic' | 'smug' | 'whisper' | 'broke'; step?: number; h?: number }) {
  const bob = Math.abs(Math.sin(c.t * 6)) * 12 * step, k = clamp(Math.max(0, amt) / 40), w = 90 + 210 * Math.sqrt(k), hy = FLOOR - h * .62 - bob
  return <g><Shadow x={x} y={FLOOR} rx={120} /><g transform={`translate(${x - 108} ${hy + 60}) rotate(${-14 + sway(c.t, 3 * step, .52)})`}>{amt > 0 ? <Prop name="sack" x={0} y={w * .62} w={w} /> : <><path d="M-46 -30Q-66 40 -40 96Q0 112 30 92Q52 30 36 -30Q0 -48 -46 -30Z" fill="#a98b5c" stroke="#3a2412" strokeWidth="5" /><path d="M-24 10l18 40M14 0l-10 60" stroke="#5a3c20" strokeWidth="4" /></>}</g>
    <Actor c={c} who="husan" pose={pose} x={x} y={FLOOR - bob} h={h} face="R" shadow={false} /></g>
}
const Purse = ({ v, x = 800, y = 116 }: { v: number; x?: number; y?: number }) => <g><rect x={x - 250} y={y - 74} width="500" height="100" rx="8" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><T x={x - 226} y={y - 8} size={42} anchor="start">袋里</T><BigNum v={v} x={x + 226} y={y + 4} size={78} fmt={yuan} anchor="end" color={v < 0 ? C.zhusha : C.mo} halo={false} /></g>
/** 一笔进出：t0 起，几枚铜钱飞进或飞出袋子 */
const Hop = ({ c, x, to, t0, out, n = 8 }: { c: FrameCtx; x: number; to: [number, number]; t0: number; out?: boolean; n?: number }) => { const sack: [number, number] = [x - 110, 480]; return <March c={c} from={out ? sack : to} to={out ? to : sack} t0={t0} n={n} up={130} gap={.09} w={60} /> }

const film: Film = {
  id: 'fcf', title: '背不出门的三万块', music: 'you',
  logline: '胡三来入股，今天就要背走三万利润。从柜台到大门，一路有人伸手。',
  poster: { beat: 'ask', t: 2 },
  beats: [
    {
      kind: 'shot', id: 'ask', enter: 'cut', cues: [{ at: { line: 1, f: .6 }, sfx: 'coins', gain: .6 }],
      lines: [
        { who: 'husan', text: '净赚三万？算我一股！今天就背走！', style: 'swaggering, greedy, clearly articulated' },
        { who: 'aman', text: '老周！他要全背走！拦不拦？', style: 'alarmed, crisp, clearly articulated' },
        { who: 'laozhou', text: '让他背。从柜台走到大门，看他能背出去多少。', style: 'sly, unbothered' },
      ],
      scene: c => { const s = c.at(0, .62), t1 = c.at(1), k = ramp(c.t, s, s + .5, E.back)
        return <Cam c={c} path={[[0, 760, 440, 1.2], [t1 - .1, 760, 440, 1.24], [t1 + .4, 330, 440, 1.5], [c.dur, 340, 440, 1.54]]}><Hall c={c} cx={600}>
          <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(2) - .1, 'wait']]} face="R" x={-20} y={FLOOR} h={520} /><Actor c={c} who="aman" pose={[[0, 'think'], [t1 - .1, 'shock']]} face="L" x={260} y={FLOOR + 14} h={520} />
          {k > 0 ? <Porter c={c} x={760} amt={NET * k} step={0} pose="smug" h={580} /> : <Actor c={c} who="husan" pose="hype" face="L" x={760} y={FLOOR} h={580} />}
          {k > .5 && c.t < t1 && <Tag x={650} y={150} size={44}>这本账净赚 30,000</Tag>}
        </Hall></Cam> },
    },
    {
      kind: 'guess', id: 'door', min: -40000, max: 60000, step: 1000, start: 30000, auto: 30000, truth: FCFE * 1000, show: '{} 元', bands: [{ max: -1000, id: 'low' }, { max: 9000, id: 'near' }, { max: 60000, id: 'high' }],
      lines: [{ who: 'narrator', text: '走到大门口，袋里还剩多少？先押一个。' }],
      prompt: '走到门口，三万还剩多少？可以是负的',
      scene: c => { const v = +c.vars.door / 1000, x0 = 800 + v * 11, zero = 800
        return <g><Hall c={c} cx={lerp(700, 3180, ramp(c.t, .1, c.at(0, .7)))}><Porter c={c} x={430} amt={NET} step={0} pose="smug" /><Actor c={c} who="aman" pose="doubt" x={2560} y={FLOOR + 10} h={540} /></Hall>
          <g opacity={ramp(c.t, c.at(0, .6), c.at(0, .85))}><rect x="320" y="420" width="1180" height="250" rx="12" fill="#1c0f08" opacity=".8" /><path d="M360 590H1460" stroke="#f3dfae" strokeWidth="7" /><path d={`M${zero} 560V620`} stroke="#f3dfae" strokeWidth="7" /><T x={zero} y={656} size={38} color="#f3dfae">0</T>
            <path d={`M${Math.min(zero, x0)} 590H${Math.max(zero, x0)}`} stroke={v < 0 ? C.zhusha : C.nijin} strokeWidth="22" /><Coin x={x0} y={590} w={64} /><BigNum v={v} x={clamp(x0, 500, 1340)} y={524} size={84} fmt={yuan} color={v < 0 ? C.zhusha : C.mo} /></g></g> },
    },
    walk('dep', '折旧 +10,000', { by: 'door', cases: { low: dep('你心够狠。'), near: dep('不傻嘛。'), high: dep('想得挺美。') }, fallback: dep('走着。') }, c => ({ keys: [[0, 430], [c.at(1), 780], [c.dur, 940]], amt: t => NET + DEP * ramp(t, c.at(1, .5), c.at(1, .8)), pose: 'hype', cam: 200 }),
      (c, x) => <><Actor c={c} who="laozhou" pose="wait" x={1240} y={FLOOR + 4} h={520} /><Hop c={c} x={x} to={[1180, 520]} t0={c.at(1, .3)} n={7} /></>, [{ at: { line: 1, f: .5 }, sfx: 'coins', gain: .6 }]),
    walk('mach', '添机器 −24,000', [{ who: 'laozhou', text: '机器得添新的，不然拿什么印布？留下两万四。', style: 'business-like' }, { who: 'husan', text: '哎！那是我的！', style: 'yelp of pain' }], c => ({ keys: [[0, 1080], [c.at(0, .5), 1400], [c.dur, 1880]], amt: t => NET + DEP - CAPEX * ramp(t, c.at(0, .55), c.at(1)), pose: c.t > c.at(1) - .1 ? 'panic' : 'hype', cam: 120 }),
      (c, x) => <><Hop c={c} x={x} to={[1500, 560]} t0={c.at(0, .5)} out n={12} /></>, [{ at: { line: 0, f: .6 }, sfx: 'coins', gain: .6 }]),
    walk('nwc', '垫进买卖 −82,000', [{ who: 'laozhou', text: '客栈欠着，仓库压着。买卖做大了，又垫进去八万二。', style: 'counting off relentlessly' }, { who: 'husan', text: '钱袋……钱袋怎么空了？！', style: 'horrified, clearly articulated' }], c => ({ keys: [[0, 1800], [c.at(0, .5), 2180], [c.dur, 2690]], amt: t => NET + DEP - CAPEX - NWC * ramp(t, c.at(0, .3), c.at(0, 1), E.lin), pose: c.t > c.at(1) - .1 ? 'panic' : 'whisper', cam: 60 }),
      (c, x) => <><Hop c={c} x={x} to={[2105, 420]} t0={c.at(0, .15)} out n={10} /><Hop c={c} x={x} to={[2425, 480]} t0={c.at(0, .5)} out n={10} /></>, [{ at: { line: 0, f: .2 }, sfx: 'coins', gain: .6 }, { at: { line: 0, f: .6 }, sfx: 'coins', gain: .6 }]),
    walk('loan', '新借 +40,000', [{ who: 'qianpo', text: '新借的四万，拿着。记住，往后要还的。', style: 'crisp' }, { who: 'aman', text: '填进去……还差两万六？！', style: 'incredulous' }], c => ({ keys: [[0, 2700], [c.at(0, .6), 2930], [c.dur, 3060]], amt: t => NET + DEP - CAPEX - NWC + BORROW * ramp(t, c.at(0, .4), c.at(1)), pose: c.t > c.at(1) - .1 ? 'broke' : 'panic', cam: 60 }),
      (c, x) => <><Actor c={c} who="qianpo" pose="invite" x={3260} y={FLOOR - 24} h={530} /><Hop c={c} x={x} to={spot('qianpo', 'invite', 'hand', { x: 3260, y: FLOOR - 24, h: 530 }) as [number, number]} t0={c.at(0, .3)} n={12} /><g /><Actor c={c} who="aman" pose="shock" x={2660} y={FLOOR + 6} h={520} o={ramp(c.t, c.at(1) - .3, c.at(1))} /></>, [{ at: { line: 0, f: .4 }, sfx: 'coins', gain: .6 }]),
    {
      kind: 'shot', id: 'where', enter: 'cut', pad: 1.6, cues: [{ at: { line: 1, f: 0 }, sfx: 'whoosh' }],
      lines: [
        { who: 'aman', text: '明明赚了三万，钱都丢哪儿去了？', style: 'bewildered' },
        { who: 'laozhou', text: '没丢。变成了伞，变成了欠条，变成了新机器。', style: 'pointing back down the hall' },
      ],
      scene: c => { const p = ramp(c.t, c.at(1, .05), c.at(1, .95), E.io), cx = lerp(2960, 1560, p), glow = (x: number, y: number, r: number, f: number) => { const k = ramp(c.t, c.at(1, f), c.at(1, f) + .3); return k > 0 && <g opacity={k}>{Array.from({ length: 12 }, (_, i) => <Coin key={i} x={x + Math.cos(i * .524 + c.t * .5) * r} y={y + Math.sin(i * .524 + c.t * .5) * r * .8} w={54} rot={i * 40} />)}</g> }
        return <Hall c={c} cx={cx}>{glow(2425, 520, 200, .25)}{glow(2105, 440, 190, .5)}{glow(1500, 580, 270, .75)}<Actor c={c} who="aman" pose="shock" x={2760} y={FLOOR + 10} h={540} /><Actor c={c} who="laozhou" pose="wait" x={3140} y={FLOOR + 10} h={540} /></Hall> },
    },
    {
      kind: 'shot', id: 'iou', enter: 'cut', pad: 1.6, cues: [{ at: .3, sfx: 'page' }, { at: { line: 0, f: .3 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '这是归股东的数，叫股权自由现金流。连债主那份一起算，是另一个数。', style: 'precise, careful' },
        { who: 'husan', text: '那我……这股份，不要了！', style: 'squeaking, already backing out, clearly articulated' },
      ],
      scene: c => { const q = ramp(c.t, .1, .7, E.back), r = c.at(0, .55), t1 = c.at(1)
        return <Cam c={c} path={[[0, 800, 440, 1.12], [c.dur, 800, 440, 1.02]]}><Backdrop set="shop" soft={1} dim={.25} />
          <Actor c={c} who="husan" pose={[[0, 'broke'], [t1 - .1, 'panic']]} face="R" x={lerp(320, -200, ramp(c.t, t1 + .9, c.dur, E.in))} y={1200} h={950} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={1360} y={1190} h={900} shadow={false} />
          <g transform={`translate(${lerp(420, 0, q)} ${lerp(260, 0, q)})`}><path d="M560 120H1090V390H560Z" fill="#f4e6bf" stroke={C.zhusha} strokeWidth="9" /><T x={825} y={192} size={46}>归股东 FCFE</T><BigNum v={FCFE} x={825} y={318} size={118} fmt={yuan} color={C.zhusha} halo={false} /></g>
          <g opacity={ramp(c.t, r, r + .3)}><path d="M600 440H1050V610H600Z" fill="#dfd2ac" stroke={C.zhe} strokeWidth="5" /><T x={825} y={500} size={38}>归所有出钱人 FCFF</T><BigNum v={FCFF} x={825} y={582} size={70} fmt={yuan} halo={false} /></g>
        </Cam> },
    },
    {
      kind: 'shot', id: 'chase', enter: 'cut', pad: .5, cues: [{ at: 0, sfx: 'whoosh' }],
      lines: [
        { who: 'aman', text: '回来！做股东，缺的也要一起垫！还差两万六呢！', style: 'shouting after someone running away' },
        { who: 'laozhou', text: '急什么。下一本，铺子不长个儿了，钱就回来了。', style: 'calm, chuckling' },
      ],
      scene: c => { const t1 = c.at(1), x = 700 + c.t * 330
        return <Cam c={c} path={[[0, 760, 460, 1.1], [t1, 760, 460, 1.14], [t1 + .5, 720, 450, 1.3]]}><Backdrop set="market" dim={.05} />
          {x < 1900 && <Actor c={c} who="husan" pose="panic" face="R" x={x} y={820 - Math.abs(Math.sin(c.t * 11)) * 34} h={520} tilt={8} />}
          <path d="M-40 60H300V900H-40Z" fill="#6b2a1b" /><path d="M260 30H330V900H260Z" fill="#8c2f20" stroke={DARK} strokeWidth="6" />
          <Actor c={c} who="aman" pose={[[0, 'point'], [t1, 'doubt']]} x={600} y={850} h={600} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [t1 - .1, 'wait']]} x={950} y={856} h={600} o={ramp(c.t, t1 - .5, t1 - .1)} />
        </Cam> },
    },
    {
      kind: 'choose', id: 'mach2', auto: 'no',
      lines: [
        { who: 'narrator', text: '到了下一本账，能背出门的，正好两万五千五。', style: 'clearly articulated' },
        { who: 'laozhou', text: '可机器又响了。换，还是再凑合一本？', style: 'raising an eyebrow' },
      ],
      prompt: '假设换机器还要 24,000。换不换？',
      options: [{ id: 'yes', text: '换：铺子先吃饱' }, { id: 'no', text: '不换：钱先背走' }],
      scene: c => { const v = String(c.vars.mach2), v2 = v === 'yes' ? SPARE : NEXT
        return <g><Hall c={c} cx={1500} bare><g transform={`rotate(${sway(c.t, 1.6, .16)} 1500 740)`}><path d="M1360 400l-20 -40M1500 384v-46M1640 400l20 -40" stroke={C.zhusha} strokeWidth="9" strokeLinecap="round" opacity={.5 + .5 * Math.sin(c.t * 18)} /></g><Actor c={c} who="laozhou" pose="wait" x={2010} y={FLOOR + 10} h={540} /><Actor c={c} who="aman" pose="think" x={1010} y={FLOOR + 10} h={530} /></Hall><Purse v={v2} /></g> },
    },
    {
      kind: 'shot', id: 'last', enter: 'cut', pad: 2.8, cues: v => v.mach2 === 'yes' ? [{ at: { line: 0, f: 0 }, sfx: 'coin' }] : [{ at: { line: 1, f: 0, dt: -.9 }, sfx: 'wood', gain: 1 }, { at: { line: 1, f: 0, dt: -.6 }, sfx: 'drum', gain: 1 }],
      lines: { by: 'mach2', cases: {
        yes: [{ who: 'husan', text: '就一千五？！', style: 'crestfallen' }, { who: 'aman', text: '嫌少？铺子还开着呢。', style: 'proud, content' }],
        no: [{ who: 'husan', text: '两万五千五！发财喽！', style: 'singing with joy', rest: 1.3 }, { who: 'aman', text: '等等……下一本，拿什么卖？', style: 'horrified, slow realisation' }],
      }, fallback: [] },
      scene: c => { const no = c.vars.mach2 !== 'yes', t1 = c.at(1), w = no ? ramp(c.t, t1 - .95, t1 - .5, E.drop) : 0
        return no ? <Cam c={c} path={[[0, 1000, 440, 1.2], [t1 - 1.05, 1000, 440, 1.2], [t1 - .8, 640, 450, 1.1], [c.dur, 700, 450, 1.02]]}><g transform={`translate(${w > 0 && w < 1 ? sway(c.t, 9, .07) : 0} 0)`}><Hall c={c} bare cx={1600} wreck={w}><Porter c={c} x={1890 + Math.min(c.t, t1 - .9) * 50} amt={NEXT} pose={w > 0 ? 'panic' : 'hype'} step={w > 0 ? 0 : 1} /><Actor c={c} who="aman" pose={[[0, 'think'], [t1 - .5, 'shock']]} x={1060} y={FLOOR + 10} h={530} /></Hall></g></Cam>
          : <Cam c={c} path={[[0, 960, 450, 1.25], [t1 - .1, 960, 450, 1.28], [t1 + .5, 760, 450, 1.04]]}><Hall c={c} bare cx={1600}><Porter c={c} x={1970} amt={SPARE} pose="broke" step={0} /><Actor c={c} who="aman" pose={[[0, 'think'], [t1 - .1, 'proud']]} x={1080} y={FLOOR + 10} h={540} />{c.t > t1 && Array.from({ length: 10 }, (_, i) => { const u = (c.t * .8 + i / 10) % 1; return <path key={i} d={`M${1500 + Math.cos(i * .63) * (260 + u * 60)} ${570 + Math.sin(i * .63) * (170 + u * 40)}l0 -16M${1492 + Math.cos(i * .63) * (260 + u * 60)} ${562 + Math.sin(i * .63) * (170 + u * 40)}h16`} stroke="#ffe7a0" strokeWidth="5" opacity={1 - u} /> })}</Hall></Cam> },
    },
  ],
}
function dep(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'amused' }, { who: 'laozhou', text: '先还你一万。折旧只在账上扣，钱压根没出门。', style: 'fair-minded' }, { who: 'husan', text: '哟，还倒贴我？', style: 'gleeful' }] }
interface Walk { keys: Key[]; amt: (t: number) => number; pose: 'hype' | 'panic' | 'whisper' | 'broke'; cam: number }
/** 长廊里的一段路：胡三一直往右走，镜头跟着，路过的人伸手 */
function walk(id: string, item: string, lines: Line[] | { by: string; cases: Record<string, Line[]>; fallback: Line[] }, plan: (c: FrameCtx) => Walk, extra: (c: FrameCtx, x: number) => ReactNode, cues: NonNullable<Extract<Film['beats'][number], { kind: 'shot' }>['cues']>): Film['beats'][number] {
  return { kind: 'shot', id, enter: 'cut', pad: .15, lead: .15, lines, cues, scene: c => { const w = plan(c), x = track(c.t, w.keys, E.lin), v = w.amt(c.t)
    return <Hall c={c} cx={x + w.cam} front={<><Purse v={v} />{v !== w.amt(0) && <Tag x={1280} y={110} size={44} color={item.includes('−') ? C.zhusha : '#26705c'}>{item}</Tag>}</>}><Porter c={c} x={x} amt={v} pose={w.pose} />{extra(c, x)}</Hall> } }
}
export default film

import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Clip, Coin, CoinRain, E, Fade, Formula, PEOPLE, Prop, Ring, Shadow, Stack, T, Umbrella, clamp, fmt, lerp, ramp, sway, type Film, type FrameCtx, type Line, type PoseOf, type Who } from '../../kit/index.ts'
import { Bolt, INK, Machines, Tint } from './_parts.tsx'

// 单位：千元。一枚铜钱代表 1,000 元。全部取自课文「开张那天的四笔账」「开张第一单」和例题
const OWN = 80, LOAN = 40, MACHINE = 36, GOODS = 30, PRICE = 9, COST = 5, DEPOSIT = 6, BOLT = 5 // 一匹布 5,000
const yuan = (v: number) => fmt(v * 1000, 0)
/** 桌上有什么（左），墙上有谁（右）。left(s) 和 right(s) 相等，除非有人只记了一半 */
interface Books { cash: number; mach: number; goods: number; am: number; qian: number; zhou: number }
const left = (s: Books) => s.cash + s.mach + s.goods, right = (s: Books) => s.am + s.qian + s.zhou
const NIGHT: Books = { cash: OWN + LOAN, mach: 0, goods: 0, am: OWN, qian: LOAN, zhou: 0 }
const buy = (p = 1): Books => ({ ...NIGHT, cash: OWN + LOAN - MACHINE * p, mach: MACHINE * p })
const stock = (pay: number, p = 1): Books => { const s = buy(); return { ...s, cash: s.cash - pay * p, goods: GOODS * p, zhou: (GOODS - pay) * p } }
/** 卖出头一单：东西这边 got，人这边阿满记了 wrote */
const sold = (pay: number, got: number, wrote: number): Books => { const s = stock(pay); return { ...s, cash: s.cash + PRICE * got, goods: s.goods - COST * got, am: s.am + wrote } }

/* —— 影窗：灯照东西，墙上是出钱的人 —— */
const RED = [168, 48, 32], GREEN = [38, 112, 92]
/** 一个人的影子，h 是从脚到头顶的高度 */
function Shade<W extends Who>({ c, who, pose, x, y, h, rgb, face, blur, o }: { c: FrameCtx; who: W; pose: PoseOf<W>; x: number; y: number; h: number; rgb?: number[]; face?: 'L' | 'R'; blur?: number; o?: number }) {
  return h < 2 ? null : <Tint rgb={rgb} blur={blur} o={o}><Actor c={{ ...c, who: undefined, loud: 0 }} who={who} pose={pose} x={x} y={y} h={h / PEOPLE[who].tall} face={face} shadow={false} /></Tint>
}
function Paper({ c, x, y, w, h, frame = true }: { c: FrameCtx; x: number; y: number; w: number; h: number; frame?: boolean }) {
  const id = useId(), b = 20, flick = .94 + sway(c.t, .03, .9) + sway(c.t, .03, 2.3)
  return <g><radialGradient id={id} cx=".36" cy=".56" r=".8"><stop offset="0" stopColor="#ffeebd" /><stop offset=".5" stopColor="#f3cf83" /><stop offset="1" stopColor="#b97c35" /></radialGradient>
    {frame && <rect x={x - b} y={y - b} width={w + b * 2} height={h + b * 2} fill="#4a2817" stroke="#24110a" strokeWidth="4" />}
    <Clip x={x} y={y} w={w} h={h}><image href={`${import.meta.env.BASE_URL}art/sets/silk.webp`} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" /><rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} opacity={.78 * flick} /></Clip>
    {frame && <><rect x={x} y={y} width={w} height={h} fill="none" stroke={C.nijin} strokeWidth="3" opacity=".7" /><path d={`M${x - b + 6} ${y - b + 6}H${x + w + b - 6}V${y + h + b - 6}H${x - b + 6}Z`} fill="none" stroke="#8a5a30" strokeWidth="2.5" /></>}</g>
}

/** 书桌左边那盏灯的光晕 */
function Glow({ c }: { c: FrameCtx }) {
  const id = useId(); return <><radialGradient id={id}><stop offset="0" stopColor="#fff0c0" stopOpacity=".62" /><stop offset=".3" stopColor="#ffd98a" stopOpacity=".3" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient><circle cx="126" cy="500" r={250 + sway(c.t, 8, 1.1)} fill={`url(#${id})`} /></>
}
/* —— 桌上的家当 —— */
/** 一摞家当：机器垫底，上面铜钱，最上面布。u 是每千元多高 */
function Goods({ s, x, base, u, w }: { s: Books; x: number; base: number; u: number; w: number }) {
  const y1 = base - s.mach * u, y2 = y1 - s.cash * u, n = s.goods / BOLT, m = Math.floor(n + 1e-6), f = n - m
  return <g><Shadow x={x} y={base} rx={w * .62} o={.5} />
    {s.mach > .3 && <Machines x={x} y={base} h={s.mach * u} w={w * 1.5} />}
    <Stack x={x} y={y1 + w * .17} n={s.cash} w={w} gap={u} shadow={false} />
    {Array.from({ length: m }, (_, i) => <Bolt key={i} x={x} y={y2 - i * BOLT * u} w={w * 1.36} h={BOLT * u} i={i} />)}{f > .02 && <Bolt x={x} y={y2 - m * BOLT * u} w={w * 1.36} h={BOLT * u * f} i={m} o={clamp(f * 2)} />}</g>
}
/** 出钱的人叠成一座塔 */
function Tower({ c, s, x, base, u, tint, part }: { c: FrameCtx; s: Books; x: number; base: number; u: number; tint?: boolean; part?: number }) {
  const y1 = base - s.am * u, y2 = y1 - s.qian * u, q = part ?? 1, side = (dx: number, dy: number) => ({ x: lerp(x + dx, x, q), dy: lerp(dy, 0, q) - Math.sin(q * Math.PI) * 60 })
  const a = side(-90, 0), b = side(170, base - y1)
  return <g><Shade c={c} who="aman" pose="think" x={a.x} y={base + a.dy * 0} h={s.am * u} rgb={tint ? GREEN : INK} /><Shade c={c} who="qianpo" pose="weigh" x={b.x} y={y1 + b.dy} h={s.qian * u} rgb={tint ? RED : INK} /><Shade c={c} who="azhou" pose="carry" x={x} y={y2} h={s.zhou * u} rgb={tint ? RED : INK} /></g>
}

interface Look { c: FrameCtx; s: Books; /** 每千元几个像素 */ u?: number; base?: number; px?: number; sx?: number; w?: number; labels?: boolean; tint?: boolean; part?: number; line?: number; nums?: boolean; sheet?: [number, number, number, number]; children?: ReactNode; dim?: number }
/** 全片的主画面：左边一摞家当，右边影窗上一座人塔，一根金线拉平 */
function Wall({ c, s, u = 4.2, base = 690, px = 455, sx = 970, w = 150, labels, tint, part = 1, line = 1, nums = true, sheet = [780, 48, 530, 652], children, dim = .34 }: Look) {
  const yl = base - left(s) * u, yr = base - right(s) * u, off = Math.abs(yl - yr) > .6, col = off ? C.zhusha : C.nijin, wide = u > 5
  const tag = (y0: number, v: number, name: string, x: number, right?: boolean) => v * u > 34 && <g><T x={x} y={y0 - v * u / 2 + 2} size={36} anchor={right ? 'start' : 'end'} halo={right ? '#f3d79a' : true}>{name}</T><T x={x} y={y0 - v * u / 2 + 38} size={34} anchor={right ? 'start' : 'end'} halo={right ? '#f3d79a' : true}>{yuan(v)}</T></g>
  return <g><Backdrop set="study" dim={dim} shade="#140b06" soft={wide ? 1 : 0} />
    {!wide && <><path d={`M128 520L${sheet[0]} ${sheet[1]}V${sheet[1] + sheet[3]}Z`} fill="#ffd98a" opacity={.13 + sway(c.t, .02, 1.3)} /><Glow c={c} /></>}
    <Paper c={c} x={sheet[0]} y={sheet[1]} w={sheet[2]} h={sheet[3]} />
    <Clip x={sheet[0]} y={sheet[1]} w={sheet[2]} h={sheet[3]}><Tower c={c} s={s} x={sx} base={base} u={u} tint={tint} part={part} /></Clip>
    <Goods s={s} x={px} base={base} u={u} w={w} />
    {line > 0 && <g><path d={`M${px - w * .9} ${yl}L${lerp(px - w * .9, sx + w * .9, line)} ${lerp(yl, yr, line)}`} stroke="#4a2817" strokeWidth="11" opacity=".55" /><path d={`M${px - w * .9} ${yl}L${lerp(px - w * .9, sx + w * .9, line)} ${lerp(yl, yr, line)}`} stroke={col} strokeWidth="6" strokeDasharray="20 9" /><circle cx={px - w * .9} cy={yl} r="9" fill={col} />{line >= 1 && <circle cx={sx + w * .9} cy={yr} r="9" fill={col} />}</g>}
    {nums && <><BigNum v={left(s) * 1000} x={px} y={yl - 26} size={64} /><BigNum v={right(s) * 1000} x={sx} y={yr - 26} size={64} o={clamp(line * 3 - 2)} halo="#f3d79a" /></>}
    {labels && <>{tag(base, s.mach, '机器', px - w * .86)}{tag(base - s.mach * u, s.cash, '现钱', px - w * .86)}{tag(base - (s.mach + s.cash) * u, s.goods, '伞布', px - w * .86)}
      {tag(base, s.am, '阿满', sx + 165, true)}{tag(base - s.am * u, s.qian, '钱婆婆', sx + 165, true)}{tag(base - (s.am + s.qian) * u, s.zhou, '阿舟', sx + 165, true)}</>}
    {children}</g>
}
/** 推近看塔尖：u 大，底在画外 */
const near = (pay: number): Partial<Look> => { const u = 9, T0 = left(stock(pay)); return { u, base: 330 + T0 * u, px: 430, sx: 1060, w: 250, sheet: [760, -40, 900, 980], nums: false } }
const payOf = (c: FrameCtx) => +c.vars.pay / 1000

const film: Film = {
  id: 'accounting-equation', title: '墙上多了个人', music: 'you',
  logline: '夜里数钱，屋里两个人，墙上却多出一个影子。那是谁？',
  poster: { beat: 'ghost', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .3, sfx: 'coin' }, { at: 1.1, sfx: 'coin' }, { at: { line: 0, f: .95 }, sfx: 'coins', gain: .5 }, { at: { line: 1, dt: -.5 }, sfx: 'whoosh', gain: .6 }],
      lines: [
        { who: 'aman', text: '十万、十一万、十二万……开张头一夜，我就是财主了！', style: 'counting coins, then gleeful' },
        { who: 'aman', text: '……老周，屋里就咱俩。墙上怎么多了个人？', style: 'suddenly nervous, voice dropping' },
      ],
      scene: c => {
        const t1 = c.at(1), up = ramp(c.t, t1 - .7, t1 + 1.6, E.out)
        return <Cam c={c} path={[[0, 760, 470, 1.04], [t1 - .6, 780, 460, 1.06], [t1 + 1.6, 900, 420, 1.22]]}>
          <Backdrop set="study" dim={.42} shade="#140b06" />
          <Glow c={c} />
          <Paper c={c} x={760} y={70} w={700} h={600} />
          <Clip x={760} y={70} w={700} h={600}><Shade c={c} who="aman" pose={c.t < t1 - .2 ? 'cheer' : 'shock'} x={960} y={690} h={470} /><Shade c={c} who="qianpo" pose="weigh" x={1290} y={690 + (1 - up) * 600} h={560} blur={2.4} o={.86 * up} /></Clip>
          <Stack x={640} y={712} n={OWN + LOAN} w={140} gap={3.2} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .5), 'cheer'], [t1 - .2, 'shock']]} x={300} y={1230} h={1050} shadow={false} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'ghost', enter: 'cut', cues: [{ at: .05, sfx: 'gong', gain: .5 }], pad: .9,
      lines: [
        { who: 'laozhou', text: '哦，钱婆婆。', style: 'completely unbothered' },
        { who: 'aman', text: '她没来啊！', style: 'hissing, spooked', rest: .7 },
        { who: 'laozhou', text: '她的四万来了。', style: 'brisk, matter-of-fact' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 430, 1.09]]}>
        <Paper c={c} x={-100} y={-60} w={1800} h={1020} frame={false} />
        <Shade c={c} who="qianpo" pose="weigh" x={800} y={1090} h={1010} blur={4} o={.8} />
        <Actor c={c} who="aman" pose="shock" x={260} y={1120} h={900} shadow={false} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2) - .1, 'laugh']]} x={1370} y={1130} h={920} shadow={false} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'rule', pad: .5,
      lines: [{ who: 'laozhou', text: '我这盏灯，不照东西，照的是出钱的人。你投八万，她借你四万。', style: 'matter-of-fact' }],
      scene: c => <Cam c={c} path={[[0, 640, 470, 1.15], [c.at(0, .42), 700, 480, 1.18], [c.at(0, .6), 1010, 480, 1.4]]}>
        <Wall c={c} s={NIGHT} part={0} line={0} nums={false}>
          <Fade c={c} from={c.at(0, .6)}><T x={880} y={320} size={36} halo="#f3d79a">{`阿满 ${yuan(OWN)}`}</T></Fade><Fade c={c} from={c.at(0, .82)}><T x={1150} y={480} size={36} halo="#f3d79a">{`钱婆婆 ${yuan(LOAN)}`}</T></Fade>
        </Wall></Cam>,
    },
    {
      kind: 'shot', id: 'stack', enter: 'cut', cues: [{ at: { line: 0, f: .02 }, sfx: 'whoosh', gain: .5 }, { at: { line: 0, f: .4 }, sfx: 'wood' }, { at: { line: 0, f: .8 }, sfx: 'pluck' }], pad: 1.2,
      lines: [{ who: 'narrator', text: '影子叠起来，正好跟桌上的钱一样高。' }],
      scene: c => <Cam c={c} path={[[0, 860, 460, 1.12], [c.at(0, .5), 800, 450, 1]]}>
        <Wall c={c} s={NIGHT} part={ramp(c.t, c.at(0), c.at(0, .4))} line={ramp(c.t, c.at(0, .5), c.at(0, .95))} nums={c.t > c.at(0, .5)} labels={c.t > c.at(0, .42)} /></Cam>,
    },
    {
      kind: 'choose', id: 'bet', auto: 'short',
      lines: [
        { who: 'aman', text: '明早我得花三万六，买两台机器呢。', style: 'worried, muttering' },
        { who: 'narrator', text: '墙上的影子会怎么变？先押一个。' },
      ],
      prompt: '花三万六买机器，墙上的影子会怎样？',
      options: [{ id: 'short', text: '阿满矮一截' }, { id: 'both', text: '两个都矮一截' }, { id: 'still', text: '一动不动' }],
      scene: c => { const v = String(c.vars.bet), cut = MACHINE / (OWN + LOAN), g = v === 'short' ? { am: OWN - MACHINE, qian: LOAN } : v === 'both' ? { am: OWN * (1 - cut), qian: LOAN * (1 - cut) } : { am: OWN, qian: LOAN }
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 850, 440, 1.08]]}><Wall c={c} s={{ ...NIGHT, ...g }} line={0} nums={false}>
          <Actor c={c} who="aman" pose="think" x={150} y={1150} h={960} shadow={false} />
          {v && <T x={1190} y={400} size={44} halo="#f3d79a" color={C.zhusha}>这样？</T>}
        </Wall></Cam> },
    },
    {
      kind: 'shot', id: 'swap', enter: 'cut', pad: 1, cues: [{ at: { line: 1, f: .06 }, sfx: 'coins' }, { at: { line: 1, f: .36 }, sfx: 'wood' }],
      lines: { by: 'bet', cases: { short: swap('矮一截？看好了。'), both: swap('跟钱婆婆有什么相干？看好了。'), still: swap('哟，行家。看好了。') }, fallback: swap('看好了。') },
      scene: c => {
        const a = c.at(1, .05), b = c.at(1, .42), p = ramp(c.t, a, b)
        return <Cam c={c} path={[[0, 640, 560, 1.5], [a, 560, 560, 1.62], [b, 560, 560, 1.62], [c.at(1, .62), 800, 450, 1]]}><Wall c={c} s={buy(p)} labels={c.t > c.at(1, .55)} line={c.t > c.at(1, .55) ? 1 : 0} nums={c.t > c.at(1, .55)}>
          {Array.from({ length: 12 }, (_, i) => { const q = ramp(c.t, a + i * .12, a + .7 + i * .12, E.in); return q > 0 && q < 1 && <Coin key={i} x={455 - q * 420 - 60} y={668 - Math.sin(q * 3) * 70 - (i % 3) * 14} w={54} rot={-q * 500} /> })}
          {c.t > c.at(1, .6) && <Ring x={970} y={440} rx={142} ry={262} p={ramp(c.t, c.at(1, .62), c.at(1, .85))} />}
        </Wall></Cam>
      },
    },
    {
      kind: 'shot', id: 'dock', enter: 'scroll', cues: [{ at: .9, sfx: 'wood' }],
      lines: [
        { who: 'azhou', text: '伞布伞骨，整三万！现钱随你给，不够的赊着！', style: 'cheerful sales pitch' },
        { who: 'aman', text: '还能赊？那敢情好！', style: 'delighted' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 470, 1.04], [c.at(1), 800, 470, 1.1], [c.dur, 860, 470, 1.18]]}>
        <Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'cheer']]} x={1180} y={846} h={660} face="L" />
        <Shadow x={760} y={846} rx={200} />
        {Array.from({ length: GOODS / BOLT }, (_, i) => { const q = ramp(c.t, .5 + i * .16, .85 + i * .16, E.drop); return q > 0 && <Bolt key={i} x={760} y={846 - i * 46 - (1 - q) * 260} w={300} h={46} i={i} /> })}
        <Actor c={c} who="azhou" pose="carry" x={[[0, -120], [1.5, 400, E.out]]} y={850} h={660} />
      </Cam>,
    },
    {
      kind: 'dial', id: 'pay', min: 0, max: GOODS * 1000, step: 1000, start: 0, auto: 12000, show: '付 {} 元', bands: [{ max: 0, id: 'none' }, { max: (GOODS - 1) * 1000, id: 'some' }, { max: GOODS * 1000, id: 'full' }],
      lines: [{ who: 'narrator', text: '当场付多少？你来拨。盯住那根金线。' }],
      prompt: '三万的货，当场付多少现钱？',
      scene: c => <Wall c={c} s={stock(payOf(c))} u={3.7} labels />,
    },
    {
      kind: 'shot', id: 'owe', enter: 'cut', pad: .8,
      lines: { by: 'pay', cases: {
        none: [{ who: 'aman', text: '一文没掏，白拿三万的货！', style: 'smug' }, { who: 'laozhou', text: '墙上新来那位，个头可不小。', style: 'brisk, amused' }],
        some: [{ who: 'aman', text: '墙上又多一个？', style: 'startled' }, { who: 'laozhou', text: '还欠阿舟多少，他就站多高。', style: 'brisk, amused' }],
        full: [{ who: 'aman', text: '付清了！影子没多。', style: 'pleased' }, { who: 'laozhou', text: '不欠他的，墙上自然没他。', style: 'brisk, amused' }],
      }, fallback: [] },
      scene: c => { const s = stock(payOf(c)), n = near(payOf(c)); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 850, 450, 1.05]]}><Wall c={c} s={s} {...n}>
        {s.zhou > 0 && <Ring x={1060} y={330 + s.zhou * 4.5} rx={150} ry={Math.max(70, s.zhou * 4.5 + 34)} p={ramp(c.t, c.at(1, .1), c.at(1, .5))} />}
        <Actor c={c} who="aman" pose={c.vars['pay.band'] === 'some' ? 'point' : 'cheer'} x={70} y={1230} h={960} shadow={false} />
        <Actor c={c} who="laozhou" pose="abacus" x={1470} y={1190} h={960} shadow={false} />
      </Wall></Cam> },
    },
    {
      kind: 'shot', id: 'name', enter: 'ink', pad: 1.2,
      lines: [
        { who: 'laozhou', text: '左边数东西，叫资产。右边数人：欠别人的叫负债，剩下归你的，叫权益。', style: 'brisk, clear' },
        { who: 'narrator', text: '同一份家当，数两遍，当然一样高。' },
      ],
      scene: c => {
        const s = stock(payOf(c)), y = 700, u = 3.3, t1 = c.at(0, .2), t2 = c.at(0, .52), t3 = c.at(0, .84), yt = y - left(s) * u
        return <g><Wall c={c} s={s} base={y} u={u} tint={c.t > t2 - .1} nums={false} line={ramp(c.t, c.at(1, .1), c.at(1, .7))} sheet={[780, 176, 610, 534]} />
          <Fade c={c} from={t2 + .5}><T x={1190} y={y - (s.am + (s.qian + s.zhou) / 2) * u + 2} size={42} anchor="start" halo="#f3d79a" color={C.zhusha}>欠别人的</T><T x={1190} y={y - (s.am + (s.qian + s.zhou) / 2) * u + 46} size={36} anchor="start" halo="#f3d79a" color={C.zhusha}>{yuan(s.qian + s.zhou)}</T></Fade>
          <Fade c={c} from={t3 + .5}><T x={1190} y={y - s.am / 2 * u + 2} size={42} anchor="start" halo="#f3d79a" color="#26705c">归你的</T><T x={1190} y={y - s.am / 2 * u + 46} size={36} anchor="start" halo="#f3d79a" color="#26705c">{yuan(s.am)}</T></Fade>
          <path d="M330 34H1270V146H330Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" />
          <Formula c={c} x={800} y={88} size={68} at={t1} tex={String.raw`\k{a}{\text{资产}}=\k{l}{\text{负债}}+\k{e}{\text{权益}}`} parts={{ a: { at: t1, color: C.shiqing, to: [455, yt - 14], bend: -.1 }, l: { at: t2, color: C.zhusha, to: [1012, y - (s.am + s.qian * .55) * u], bend: -.3 }, e: { at: t3, color: '#26705c', to: [1022, y - s.am * u * .42], bend: -.28 } }} />
        </g>
      },
    },
    {
      kind: 'shot', id: 'sale', enter: 'fade', cues: [{ at: .4, sfx: 'coins' }], pad: 1.3, min: 4.2,
      lines: [{ who: 'aman', text: '开张啦！头一单，进账九千！', style: 'shouting with joy' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 760, 460, 1.1]]}><Backdrop set="shop" />
        {Array.from({ length: 5 }, (_, i) => { const q = ramp(c.t, .3 + i * .22, 2.2 + i * .22, E.in); return <Umbrella key={i} x={940 + i * 116 + q * 1100} y={690 + (i % 2) * 70 - q * 200} h={250} red={i % 2 === 1} open={ramp(c.t, i * .08, .3 + i * .08)} rot={-8 + q * 26} /> })}
        <Actor c={c} who="aman" pose="cheer" x={520} y={850 - Math.abs(Math.sin(c.t * 6)) * 26} h={700} />
        <CoinRain c={c} from={.3} x={520} y={850} n={PRICE} spread={620} d={1.1} w={70} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'crooked', enter: 'cut', cues: [{ at: { line: 0, f: .5 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, dt: -.15 }, sfx: 'gong', gain: .8 }],
      lines: [
        { who: 'aman', text: '那我的影子，也得高九千！', style: 'proud, tugging it upward' },
        { who: 'laozhou', text: '慢着。两边不齐了。', style: 'suddenly sharp' },
        { who: 'aman', text: '东西少了五千！闹贼了？', style: 'alarmed' },
      ],
      scene: c => { const s = sold(payOf(c), ramp(c.t, .1, .8), PRICE * ramp(c.t, c.at(0, .4), c.at(0, .9), E.back)), n = near(payOf(c)), t1 = c.at(1), t2 = c.at(2)
        return <Cam c={c} path={[[0, 1130, 460, 1.55], [c.at(0, .95), 1130, 400, 1.55], [t1 + .3, 760, 400, 1.1], [c.dur, 760, 400, 1.14]]}><Wall c={c} s={s} {...n} line={ramp(c.t, t1 - .3, t1 + .15)}>
          {c.t > t2 - .2 && <Gap s={s} p={ramp(c.t, t2, t2 + .6)} pay={payOf(c)} />}
          {c.t < t2 && <Actor c={c} who="aman" pose={[[0, 'cheer'], [t1, 'doubt']]} x={1420} y={1130} h={900} face="L" shadow={false} />}
          {c.t >= t2 && <Actor c={c} who="aman" pose="shock" x={1420} y={1130} h={900} face="L" shadow={false} />}
        </Wall></Cam> },
    },
    {
      kind: 'choose', id: 'case', auto: 'thief',
      lines: [{ who: 'narrator', text: '那五千，去哪了？' }],
      prompt: '账对不上，少了五千。怎么回事？',
      options: [{ id: 'thief', text: '夜里进了贼' }, { id: 'sold', text: '卖掉的伞没销账' }, { id: 'azhou', text: '阿舟少给了布' }],
      scene: c => { const s = sold(payOf(c), 1, PRICE), n = near(payOf(c)), v = String(c.vars.case), yl = n.base! - left(s) * 9
        return <Cam c={c} path={[[0, 760, 400, 1.14]]}><Wall c={c} s={s} {...n}><Gap s={s} p={1} pay={payOf(c)} />
          {v === 'thief' && <Clip x={760} y={-40} w={900} h={980}><Shade c={c} who="husan" pose="hype" x={1390} y={760} h={620} rgb={RED} blur={2.4} o={.75} /></Clip>}
          {v === 'sold' && <><Bolt x={430} y={yl} w={340} h={45} i={5} o={.45 + sway(c.t, .2, 1.2)} /><Ring x={430} y={yl - 22} rx={230} ry={52} /></>}
          {v === 'azhou' && <Clip x={760} y={-40} w={900} h={980}><Shade c={c} who="azhou" pose="oops" x={1390} y={760} h={620} rgb={RED} blur={2.4} o={.75} /></Clip>}
        </Wall></Cam> },
    },
    {
      kind: 'shot', id: 'solve', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .3 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .95 }, sfx: 'pluck' }],
      lines: { by: 'case', cases: { thief: solve('没贼。是伞自己走的。'), sold: solve('好眼力，伞走了。'), azhou: solve('别冤枉他，是伞走了。') }, fallback: solve('是伞走了。') },
      scene: c => {
        const a = c.at(1, .28), b = c.at(1, .68), d = c.at(1, .95), wrote = lerp(PRICE, PRICE - COST, ramp(c.t, b, d)), s = sold(payOf(c), 1, wrote), n = near(payOf(c)), yl = n.base! - left(s) * 9, fly = ramp(c.t, a, a + 1.3, E.in), ok = c.t > d
        return <Cam c={c} path={[[0, 760, 400, 1.14], [d, 760, 400, 1.14], [d + .9, 800, 450, 1]]}><Wall c={c} s={s} {...n}>
          {fly < 1 && <Bolt x={430 - fly * 700} y={yl - fly * 160} w={340} h={45} i={5} o={.85} />}
          {c.t < b && <Gap s={s} p={1} pay={payOf(c)} />}
          {c.t > c.at(1, .02) && <><T x={1170} y={110} size={46} anchor="start" halo="#f3d79a" o={ramp(c.t, c.at(1, .02), c.at(1, .1))}>收 9,000</T><T x={1170} y={172} size={46} anchor="start" halo="#f3d79a" color={C.zhusha} o={ramp(c.t, a, a + .3)}>伞 −5,000</T>
            {c.t > b && <><path d="M1160 194H1400" stroke={C.mo} strokeWidth="5" /><T x={1170} y={252} size={54} anchor="start" halo="#f3d79a" color="#26705c" o={ramp(c.t, b, b + .3)}>+4,000</T></>}</>}
          <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(2), 'think']]} x={1420} y={1250} h={900} face="L" shadow={false} />
        </Wall></Cam>
      },
    },
    {
      kind: 'shot', id: 'guest', enter: 'fade', pad: 2, cues: [{ at: { line: 1, dt: .9 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, dt: 1.7 }, sfx: 'drum', gain: .8 }],
      lines: [
        { who: 'aman', text: '客栈刚送来六千定金。伞还没做，这总是白捡的吧？', style: 'hopeful, sly' },
        { who: 'laozhou', text: '你回头看看。', style: 'deadpan', rest: 1.5 },
        { who: 'aman', text: '……又来一个！', style: 'groaning' },
      ],
      scene: c => {
        const u = 13, zhou = GOODS - payOf(c), top = 470, foot = top + zhou * u, up = ramp(c.t, c.at(1) + 1, c.at(1) + 1.9, E.back), h = DEPOSIT * u, t2 = c.at(1) + .7
        return <Cam c={c} path={[[0, 800, 470, 1], [t2, 800, 460, 1.02], [t2 + 1.2, 790, 440, 1.27], [c.dur, 790, 440, 1.31]]}>
          <Paper c={c} x={-100} y={-60} w={1800} h={1020} frame={false} />
          <Shade c={c} who="qianpo" pose="weigh" x={800} y={foot + LOAN * u} h={LOAN * u} blur={2} />
          <Shade c={c} who="azhou" pose="carry" x={800} y={foot} h={zhou * u} blur={2} />
          <Clip x={600} y={top - 300} w={400} h={304}><Tint blur={1}><Prop name="tower" x={800} y={top + 4 + (1 - up) * h * 1.1} h={h} /></Tint></Clip>
          {up > .9 && <><T x={905} y={top - 46} size={34} anchor="start" halo="#f3d79a" o={ramp(c.t, c.at(1) + 1.9, c.at(1) + 2.3)}>河畔客栈</T><T x={905} y={top - 6} size={34} anchor="start" halo="#f3d79a" color={C.zhusha} o={ramp(c.t, c.at(1) + 1.9, c.at(1) + 2.3)}>{yuan(DEPOSIT)}</T></>}
          <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1, .5), 'think'], [c.at(2) - .1, 'shock']]} x={330} y={1150} h={920} shadow={false} />
          <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1) - .15, 'wait'], [c.at(2) + .5, 'laugh']]} x={1240} y={1160} h={940} shadow={false} />
        </Cam>
      },
    },
  ],
}
/** 两边差的那一截 */
function Gap({ s, p, pay }: { s: Books; p: number; pay: number }) {
  const base = near(pay).base!, yl = base - left(s) * 9, yr = base - right(s) * 9, x = 706
  return p <= 0 || yl - yr < 2 ? null : <g opacity={clamp(p * 2)}><path d={`M${x - 16} ${yl}H${x + 16}M${x} ${yl}V${yr}M${x - 16} ${yr}H${x + 16}`} stroke={C.zhusha} strokeWidth="7" strokeLinecap="round" /><T x={x} y={yr - 24} size={50} halo color={C.zhusha}>{`差 ${yuan(right(s) - left(s))}`}</T></g>
}
function swap(first: string): Line[] {
  return [{ who: 'laozhou', text: first, style: 'brisk, amused' }, { who: 'narrator', text: '铜钱搬走，机器搬进来。东西换了样子，出钱的人没换。影子，一动不动。' }]
}
function solve(first: string): Line[] {
  return [{ who: 'laozhou', text: first, style: 'brisk, amused' }, { who: 'laozhou', text: '进来九千，出去五千的伞。你只多了四千。', style: 'brisk, matter-of-fact' }, { who: 'aman', text: '……一笔账得写两头：哪来的，哪去的。', style: 'getting it, a little sheepish' }]
}
export default film

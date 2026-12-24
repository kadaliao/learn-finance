import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Clip, Coin, E, Fade, Prop, Ring, Shadow, Slip, Stack, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Machines, Tint } from './_parts.tsx'

// 单位：千元。一枚铜钱代表 1,000 元。全部取自课文「满记第二年」：先有这些原始数，其余都算出来
const OPEN = 57.5, PROFIT = 30, SOLD = 400, AR_UP = 60, PAID = 262 + 116 /* 付供应商；房租、工资、其他、税 */, MACHINE = 24, BORROW = 40, INT_DIV = 4 + 6
const GOT = SOLD - AR_UP, CFO = GOT - PAID, CFI = -MACHINE, CFF = BORROW - INT_DIV, LEFT = OPEN + CFO + CFI + CFF // 25.5
const AR = 90, AP = 46, MISS = OPEN + PROFIT - LEFT // 62
const NOLOAN = LEFT - BORROW // −14.5
const yuan = (v: number) => `${v < 0 ? '−' : ''}${fmt(Math.abs(v) * 1000, 0)}`, sign = (v: number) => (v > 0 ? '+' : '') + yuan(v)

const WOOD = ['#5b3420', '#6a3e26', '#4e2b1a', '#623823'], DARK = '#22110a'
/** 一面木板墙：竖板或横板，带木纹 */
function Planks({ x, y, w, h, n, seed = 0, tone = 0 }: { x: number; y: number; w: number; h: number; n: number; seed?: number; tone?: number }) {
  const s = h / n
  return <Clip x={x} y={y} w={w} h={h}>{Array.from({ length: n }, (_, i) => <g key={i}><rect x={x} y={y + i * s} width={w} height={s + 1} fill={WOOD[Math.floor(hash(i, seed) * 4)]} />
    {Array.from({ length: 5 }, (_, j) => { const yy = y + (i + .15 + j * .17) * s, a = hash(i * 7 + j, seed) * 14; return <path key={j} d={`M${x} ${yy}C${x + w * .3} ${yy - a} ${x + w * .6} ${yy + a} ${x + w} ${yy - a * .4}`} stroke={j % 2 ? '#7d4d30' : DARK} strokeWidth="2.2" fill="none" opacity=".38" /> })}
    <path d={`M${x} ${y + i * s}H${x + w}`} stroke={DARK} strokeWidth="4" /></g>)}{tone > 0 && <rect x={x} y={y} width={w} height={h} fill="#120804" opacity={tone} />}</Clip>
}
const DOORS = [[400, '做买卖'], [800, '添家伙'], [1200, '借和还']] as const, FLOOR = 610
/** 抽屉里面：一间很大的木头屋子，后墙三扇门。lit 是哪几扇亮着 */
function Inside({ c, lit, children }: { c: FrameCtx; lit: (i: number) => number; children?: ReactNode }) {
  const id = useId()
  return <g><Planks x={-300} y={-200} w={2200} h={820} n={9} seed={3} />
    <path d={`M-300 ${FLOOR}H1900L2300 1000H-700Z`} fill="#83512f" />{Array.from({ length: 15 }, (_, i) => { const a = (i - 7) * 130; return <path key={i} d={`M${800 + a} ${FLOOR}L${800 + a * 2.1} 1000`} stroke={DARK} strokeWidth="4" opacity=".5" /> })}<path d={`M-300 ${FLOOR}H1900`} stroke={DARK} strokeWidth="10" />
    {DOORS.map(([x, name], i) => { const k = lit(i), arch = `M${x - 112} ${FLOOR}V${330}Q${x - 112} 226 ${x} 226Q${x + 112} 226 ${x + 112} 330V${FLOOR}Z`
      return <g key={name}><path d={arch} fill="#170b06" stroke="#8d5b34" strokeWidth="20" /><path d={arch} fill="#f6cf80" opacity={k * .92} />{k > 0 && <path d={`M${x - 112} ${FLOOR}H${x + 112}L${800 + (x + 170 - 800) * 1.5} 900H${800 + (x - 170 - 800) * 1.5}Z`} fill="#ffdf96" opacity={k * .24} />}<path d={arch} fill="none" stroke={C.nijin} strokeWidth="3" />
        <path d={`M${x - 108} 120H${x + 108}V190H${x - 108}Z`} fill="#ead7ab" stroke={C.zhe} strokeWidth="4" /><T x={x} y={172} size={50}>{name}</T></g> })}
    <radialGradient id={id} cx=".5" cy=".42" r=".75"><stop offset=".35" stopColor="#0d0502" stopOpacity="0" /><stop offset="1" stopColor="#0d0502" stopOpacity=".72" /></radialGradient>
    {children}<rect x="-300" y="-200" width="2200" height="1200" fill={`url(#${id})`} pointerEvents="none" /></g>
}
/** 从门里望出去：四周是门框，中间是外面 */
function Through({ name, children }: { name: string; children: ReactNode }) {
  const o = 'M150 -40H1450V960H150Z M230 960H1370V330Q1370 40 800 40Q230 40 230 330Z'
  return <g>{children}<path d={`M-40 -40H1640V960H-40Z M230 960H1370V330Q1370 40 800 40Q230 40 230 330Z`} fillRule="evenodd" fill="#2a150c" /><path d={o} fillRule="evenodd" fill="#5b3420" /><path d="M230 960V330Q230 40 800 40Q1370 40 1370 330V960" fill="none" stroke={C.nijin} strokeWidth="7" />
    <path d="M160 -20V920M1440 -20V920" stroke={DARK} strokeWidth="6" /><path d="M36 70H124V330H36Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" />{[...name].map((ch, i) => <T key={i} x={80} y={138 + i * 76} size={62}>{ch}</T>)}</g>
}
/** 站在门里往外看的两个人 */
const Pair = ({ c, x = 330, y = 856, h = 330, a = 'think' }: { c: FrameCtx; x?: number; y?: number; h?: number; a?: 'think' | 'shock' | 'cheer' | 'proud' | 'doubt' | 'point' }) => <><Actor c={c} who="laozhou" pose="write" face="R" x={x} y={y - 6} h={h} /><Actor c={c} who="aman" pose={a} x={x + h * .46} y={y} h={h} /></>
/** 一串铜钱沿着弧线走。from→to，n 枚，t0 起 */
function March({ c, from, to, t0, n, w = 54, up = 90, gap = .16 }: { c: FrameCtx; from: readonly [number, number]; to: readonly [number, number]; t0: number; n: number; w?: number; up?: number; gap?: number }) {
  return <>{Array.from({ length: n }, (_, i) => { const q = clamp((c.t - t0 - i * gap) / 1.1); return q > 0 && q < 1 && <Coin key={i} x={lerp(from[0], to[0], q)} y={lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * up} w={w} rot={q * 400} /> })}</>
}
/** 门口的结算：+进 −出 = 净 */
const Net = ({ c, at, v, x = 800, y = 740 }: { c: FrameCtx; at: number; v: number; x?: number; y?: number }) => { const k = ramp(c.t, at, at + .25, E.back); return k > 0 && <g transform={`translate(${x} ${y}) scale(${lerp(.6, 1, k)})`}><path d="M-190 -62H190V46H-190Z" fill="#ead7ab" stroke={v < 0 ? C.zhusha : C.shilv} strokeWidth="7" /><T x={0} y={24} size={84} color={v < 0 ? C.zhusha : '#26705c'}>{sign(v)}</T></g> }

/** 低头看抽屉：57 枚铜钱压过的印子，还剩 25 枚半 */
function Drawer({ n, dust }: { n: number; dust: number }) {
  const cols = 12, seat = (i: number) => [262 + i % cols * 98 + (hash(i, 2) - .5) * 26, 212 + Math.floor(i / cols) * 94 + (hash(i, 5) - .5) * 22] as const
  return <g><Planks x={-100} y={-60} w={1800} h={1020} n={5} seed={8} /><rect x="130" y="90" width="1340" height="660" rx="10" fill={DARK} /><Planks x={160} y={120} w={1280} h={600} n={6} seed={5} tone={.34} />
    <path d="M130 90H1470L1440 120H160Z" fill="#8d5b34" /><path d="M130 90L160 120V720L130 750Z" fill="#6a3e26" /><path d="M1470 90L1440 120V720L1470 750Z" fill="#6a3e26" /><path d="M130 750L160 720H1440L1470 750Z" fill="#a56b3f" /><path d="M160 120H1440V200H160Z" fill="#0a0402" opacity=".35" />
    {Array.from({ length: 58 }, (_, i) => { const [x, y] = seat(i), last = i === 57, here = i < Math.floor(n) || (i === Math.floor(n) && n % 1 > 0), half = i === Math.floor(n)
      return <g key={i}>{dust > 0 && <circle cx={x} cy={y} r={41} fill="#1a0c06" stroke="#c79a62" strokeWidth="3.5" strokeDasharray="7 6" opacity={(last ? .4 : .75) * dust} />}{here && <Coin x={x} y={y} w={84} rot={hash(i, 9) * 90} o={half ? .55 : 1} />}</g> })}
  </g>
}

/** 五根钱柱：上本收尾 → 三扇门 → 抽屉里剩的。base 是抽屉底，往下是窟窿 */
const HX = [330, 590, 800, 1010, 1270], U = 5, ZERO = 596
function Falls({ show, loan = 1, end, eq, endLabel = '抽屉里', endColor }: { show: number; loan?: number; end?: number; /** 算式后面写出得数 */ eq?: boolean; endLabel?: string; endColor?: string }) {
  const cff = CFF - BORROW * (1 - loan), lv = [OPEN, OPEN + CFO, OPEN + CFO + CFI, OPEN + CFO + CFI + cff], last = end ?? lv[3]
  const col = (i: number, a: number, b: number, name: string, txt: string, color: string) => { const k = clamp(show - i), top = Math.max(a, b), bot = Math.min(a, b), Y = (v: number) => ZERO - v * U
    if (k <= 0) return null; const x = HX[i], out = b < a && i > 0 && i < 4, y1 = Y(Math.max(top, 0)), y2 = Y(Math.max(bot, 0)), y3 = Y(Math.min(bot, 0)), solid = !out && top > 0
    return <g opacity={k}>{solid ? <Stack x={x} y={y2 + 14} n={Math.max(0, top - Math.max(bot, 0)) * k} w={104} gap={U} shadow={false} /> : y2 - y1 > 1 && <rect x={x - 50} y={y1} width="100" height={(y2 - y1) * k} rx="8" fill="#0b0402" opacity=".7" stroke={C.nijin} strokeWidth="4" strokeDasharray="9 8" />}
      {y3 > ZERO + 1 && !(i === 3 && b > 0) && <rect x={x - 50} y={Y(Math.min(top, 0))} width="100" height={(y3 - Y(Math.min(top, 0))) * k} fill={C.zhusha} opacity=".85" stroke="#f0b9a0" strokeWidth="4" strokeDasharray="9 7" />}
      <T x={x} y={Y(Math.max(top, 0)) - 34} size={i === 0 || i === 4 ? 56 : 46} halo color={color}>{txt}</T><T x={x} y={Y(Math.max(top, 0)) - (i === 0 || i === 4 ? 96 : 86)} size={38} color="#f3dfae">{name}</T></g> }
  return <g><T x={800} y={130} size={52} halo o={clamp(show - 4)}>{[yuan(OPEN), ...[CFO, CFI, cff].map(v => `${v < 0 ? '−' : '+'} ${yuan(Math.abs(v))}`), ...(eq ? [`= ${yuan(last)}`] : [])].join(' ')}</T>
    {col(0, 0, OPEN, '上本收尾', yuan(OPEN), C.mo)}{col(1, OPEN, lv[1], '做买卖', sign(CFO), C.zhusha)}{col(2, lv[1], lv[2], '添家伙', sign(CFI), C.zhusha)}{col(3, lv[2], lv[3], '借和还', sign(cff), cff < 0 ? C.zhusha : '#26705c')}{col(4, 0, last, endLabel, yuan(last), endColor ?? (last < 0 ? C.zhusha : C.mo))}</g>
}
const Paperslip = ({ x, y, h, rot = 0 }: { x: number; y: number; h: number; rot?: number }) => <Slip x={x} y={y} h={h} rot={rot} cols={[{ text: '净赚三万', size: h * .17 }]} size={h * .17} top={.12} />

const film: Film = {
  id: 'cash-flow-statement', title: '抽屉里有三扇门', music: 'xing',
  logline: '账上净赚三万，抽屉里却少了一大半。阿满喊抓贼，老周说：进去看看。',
  poster: { beat: 'inside', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'news', enter: 'cut', cues: [{ at: { line: 1 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '这本账收尾了。净赚三万，比上一本翻了一倍还多。', style: 'pleased for once' },
        { who: 'aman', text: '三万！今晚我请客！', style: 'whooping' },
      ],
      scene: c => { const j = c.t > c.at(1) ? Math.abs(Math.sin((c.t - c.at(1)) * 6)) * 26 : 0, h = spot('laozhou', 'write', 'hand', { x: 1190, y: 852, h: 700 })
        return <Cam c={c} path={[[0, 900, 460, 1.1], [c.at(1) - .1, 930, 440, 1.16], [c.at(1) + .6, 800, 450, 1.03]]}><Backdrop set="shop" />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'cheer']]} x={430} y={850 - j} h={700} shadow={j < 2} />
          <Actor c={c} who="laozhou" pose="write" x={1190} y={852} h={700} />
          <Fade c={c} from={c.at(0, .3)}><BigNum v={PROFIT * 1000 * ramp(c.t, c.at(0, .3), c.at(0, .6), E.out)} x={(h[0] + 640) / 2} y={250} size={100} unit="元" color="#26705c" /></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'knock', enter: 'cut', cues: [{ at: .15, sfx: 'wood' }], pad: .3,
      lines: [
        { who: 'azhou', text: '请客不急。欠我的四万六，先结了？', style: 'friendly but firm' },
        { who: 'aman', text: '小钱！老周，开抽屉！', style: 'breezy, showing off' },
      ],
      scene: c => <Cam c={c} path={[[0, 780, 440, 1.1], [c.dur, 820, 440, 1.2]]}><Backdrop set="shop" soft={.8} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [.5, 'think'], [c.at(1), 'proud']]} x={1130} y={880} h={760} face="L" />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(0, .5), 'muse']]} x={[[0, -100], [1.1, 520, E.out]]} y={884} h={760} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'drawer', enter: 'cut', lead: .8, cues: [{ at: 0, sfx: 'wood', gain: .9 }, { at: { line: 1 }, sfx: 'gong', gain: .5 }], pad: .5,
      lines: [
        { who: 'aman', text: '才两万五千五？上一本收尾，还有五万七千五呢！', style: 'stunned' },
        { who: 'aman', text: '有贼！', style: 'yelling' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 330, 1.35], [.8, 800, 450, 1, E.out], [c.at(1), 800, 450, 1], [c.dur, 960, 480, 1.14]]}><Drawer n={LEFT} dust={ramp(c.t, c.at(0, .45), c.at(0, .85))} />
        <Fade c={c} from={c.at(0, .05)}><BigNum v={LEFT * 1000} x={400} y={706} size={84} unit="元" /></Fade>
        <Fade c={c} from={c.at(0, .6)}><T x={1140} y={704} size={56} halo color={C.zhusha}>{`原来 ${yuan(OPEN)}`}</T></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'who', auto: 'thief',
      lines: [
        { who: 'laozhou', text: '原有的，加上赚的，该有八万七千五。少了六万二。', style: 'clicking the abacus' },
        { who: 'narrator', text: '这六万二，谁拿得最多？' },
      ],
      prompt: '少了的 62,000，谁拿得最多？',
      options: [{ id: 'thief', text: '小偷' }, { id: 'inn', text: '河畔客栈' }, { id: 'store', text: '自家库房' }, { id: 'bank', text: '钱婆婆' }],
      scene: c => { const v = String(c.vars.who), on = (k: string) => !v || v === k ? 1 : .32, k = (i: number) => ramp(c.t, c.at(1) + i * .12, c.at(1) + .4 + i * .12)
        return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.42} />
          <g opacity={1 - k(0)}><Actor c={c} who="laozhou" pose="abacus" x={1240} y={1200} h={1060} shadow={false} /><T x={520} y={230} size={64} halo>{`${yuan(OPEN)} + ${yuan(PROFIT)}`}</T><T x={520} y={330} size={64} halo o={ramp(c.t, c.at(0, .5), c.at(0, .6))}>{`− ${yuan(LEFT)}`}</T><BigNum v={MISS * 1000} x={520} y={480} size={130} color={C.zhusha} o={ramp(c.t, c.at(0, .75), c.at(0, .85))} /></g>
          <g opacity={k(0)}><BigNum v={MISS * 1000} x={800} y={150} size={110} unit="元" color={C.zhusha} /></g>
          {([['thief', 250], ['inn', 620], ['store', 990], ['bank', 1350]] as const).map(([id, x], i) => <g key={id} opacity={k(i) * on(id)} transform={`translate(0 ${v === id ? -16 : 0})`}><path d={`M${x - 160} 210H${x + 160}V690H${x - 160}Z`} fill="#ead7ab" stroke={v === id ? C.zhusha : C.zhe} strokeWidth={v === id ? 9 : 4} />
            {id === 'thief' && <Clip x={x - 156} y={214} w={312} h={472}><Tint><Actor c={{ ...c, who: undefined }} who="husan" pose="panic" x={x} y={760} h={500} shadow={false} /></Tint><T x={x + 104} y={320} size={90} color={C.zhusha}>？</T></Clip>}
            {id === 'inn' && <Prop name="tower" x={x} y={610} w={290} />}
            {id === 'store' && Array.from({ length: 6 }, (_, j) => <Prop key={j} name="umbrella-shut" x={x - 110 + j * 44} y={640} h={330} rot={(hash(j, 4) - .5) * 9} />)}
            {id === 'bank' && <Clip x={x - 156} y={214} w={312} h={472}><Actor c={{ ...c, who: undefined }} who="qianpo" pose="weigh" x={x + 10} y={800} h={560} shadow={false} /></Clip>}
          </g>)}
        </Cam> },
    },
    {
      kind: 'shot', id: 'inside', enter: 'fan', cues: [{ at: .2, sfx: 'whoosh' }, { at: { line: 1, f: .42 }, sfx: 'wood' }, { at: { line: 1, f: .62 }, sfx: 'wood' }, { at: { line: 1, f: .82 }, sfx: 'wood' }], pad: .8,
      lines: { by: 'who', cases: {
        thief: enter('锁好好的，没贼。走，进去看。'), inn: enter('有点眼力。走，进去看。'), store: enter('嗯，它也有份。走，进去看。'), bank: enter('冤枉，她是往里送钱的。走，进去看。'),
      }, fallback: enter('走，进去看。') },
      scene: c => { const t1 = c.at(1), lit = (i: number) => ramp(c.t, c.at(1, .4 + i * .2), c.at(1, .48 + i * .2))
        return <Cam c={c} path={[[0, 800, 474, 1.24], [t1, 800, 474, 1.18], [c.at(1, .5), 800, 450, 1]]}><Inside c={c} lit={lit}>
          {([[180, 800, 330], [1400, 850, 390], [1010, 730, 200]] as const).map(([x, y, w], i) => <g key={i}><Shadow x={x} y={y - 26} rx={w * .54} o={.5} /><Prop name="coin-flat" x={x} y={y} w={w} /></g>)}
          <Actor c={c} who="aman" pose={[[0, 'think'], [t1 - .2, 'shock']]} x={[[0, 330], [t1 + .6, 640, E.lin]]} y={800} h={330} /><Actor c={c} who="laozhou" pose="write" face="R" x={[[0, 520], [t1 + .6, 850, E.lin]]} y={810} h={335} />
        </Inside></Cam> },
    },
    {
      kind: 'shot', id: 'trade', enter: 'cut', pad: 1.1, cues: [{ at: { line: 0, f: .3 }, sfx: 'whoosh', gain: .4 }, { at: { line: 0, f: .8 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .3 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '做买卖。伞送出去四十万，铜钱回来三十四万。', style: 'crisp, clearly articulated, counting it off' },
        { who: 'laozhou', text: '最大的一笔在这儿：客栈的欠条，六万。', style: 'crisp, clearly articulated, amused' },
      ],
      scene: c => { const a = c.at(0, .22), b = c.at(0, .62), d = c.at(1, .3)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [d + .5, 900, 420, 1.2]]}><Through name="做买卖"><Backdrop set="river" />
          <Prop name="tower" x={1080} y={640} w={430} shadow /><Tag x={1080} y={176} size={38}>河畔客栈</Tag>
          {Array.from({ length: 10 }, (_, i) => { const q = clamp((c.t - a - i * .17) / 1.5); return q > 0 && q < 1 && <Umbrella key={i} x={lerp(300, 1020, q)} y={lerp(800, 600, q) - Math.sin(q * Math.PI) * 170} h={150 - q * 60} red={i % 2 === 1} rot={-14 + q * 30} /> })}
          <March c={c} from={[1000, 600]} to={[300, 830]} t0={b} n={9} w={64} up={60} />
          <Fade c={c} from={a}><T x={545} y={250} size={42} halo>送出去的伞</T><BigNum v={SOLD * 1000} x={545} y={330} size={76} /></Fade>
          <Fade c={c} from={b}><T x={545} y={430} size={42} halo>收回来的钱</T><BigNum v={GOT * 1000} x={545} y={510} size={76} color="#26705c" /></Fade>
          {c.t > d && <g transform={`translate(1080 450) scale(${lerp(1.5, 1, ramp(c.t, d, d + .22, E.in))})`}><Slip x={0} y={0} h={330} rot={-5} cols={[{ text: '欠条', color: C.zhusha }, '六万整']} size={50} top={.2} /></g>}
          <Pair c={c} x={330} h={270} a={c.t > d ? 'shock' : 'think'} />
        </Through></Cam> },
    },
    {
      kind: 'shot', id: 'store', enter: 'cut', pad: 1.2, cues: [{ at: { line: 0, f: .1 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .6 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '付出去的倒有三十七万八，里头几万，成了库房里没卖掉的货。', style: 'dry' },
        { who: 'laozhou', text: '这扇门，净走三万八。' },
      ],
      scene: c => { const a = c.at(0, .5), n = 44
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1.03]]}><Through name="做买卖"><Backdrop set="shop" soft={1} dim={.25} />
          <path d="M600 790H1340M600 560H1340M600 330H1340" stroke="#4a2817" strokeWidth="22" /><path d="M610 130V840M1330 130V840" stroke="#4a2817" strokeWidth="26" />
          {Array.from({ length: n }, (_, i) => { const q = ramp(c.t, a + i * .035, a + .3 + i * .035, E.drop), r = Math.floor(i / 15); return q > 0 && <Prop key={i} name="umbrella-shut" x={660 + i % 15 * 45} y={780 - r * 230 - (1 - q) * 120} h={196} rot={(hash(i, 6) - .5) * 10} o={clamp(q * 3)} /> })}
          <March c={c} from={[260, 700]} to={[900, 500]} t0={c.at(0, .05)} n={12} w={64} />
          <Fade c={c} from={c.at(0, .15)}><T x={425} y={330} size={42} halo>付出去的钱</T><BigNum v={PAID * 1000} x={425} y={412} size={76} color={C.zhusha} /></Fade>
          <Pair c={c} x={330} h={290} a="doubt" />
        </Through><Net c={c} at={c.at(1, .55)} v={CFO} y={510} x={425} /></Cam> },
    },
    {
      kind: 'shot', id: 'gear', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .45 }, sfx: 'wood' }, { at: { line: 0, f: .95 }, sfx: 'stamp' }],
      lines: [{ who: 'laozhou', text: '添家伙。新机器一台，两万四。' }],
      scene: c => <Cam c={c} path={[[0, 790, 455, 1.05], [c.dur, 800, 450, 1]]}><Through name="添家伙"><Backdrop set="study" dim={.12} />
        <Machines x={800} y={700 - (1 - ramp(c.t, .2, c.at(0, .5), E.drop)) * 500} h={380} w={380} one />
        <March c={c} from={[300, 780]} to={[620, 560]} t0={.1} n={10} gap={.12} /><Pair c={c} x={330} y={870} h={330} a="proud" />
      </Through><Net c={c} at={c.at(0, .9)} v={CFI} y={240} /></Cam>,
    },
    {
      kind: 'shot', id: 'loan', enter: 'cut', pad: .9, cues: [{ at: { line: 0, f: .3 }, sfx: 'coins' }, { at: { line: 0, f: 1 }, sfx: 'stamp' }],
      lines: [{ who: 'laozhou', text: '借和还。新借进来四万，利息和分红，出去一万。' }],
      scene: c => { const o = { x: 1120, y: 846, h: 680 }, h = spot('qianpo', 'invite', 'hand', o), a = c.at(0, .22), b = c.at(0, .62)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 780, 450, 1]]}><Through name="借和还"><Backdrop set="bank" />
          <Stack x={560} y={820} n={BORROW * ramp(c.t, a + .5, a + 2)} w={130} gap={8} drop /><March c={c} from={[h[0], h[1]]} to={[560, 640]} t0={a} n={12} gap={.13} up={70} />
          <Actor c={c} who="qianpo" pose="invite" {...o} />
          <Fade c={c} from={a}><T x={560} y={330} size={70} halo color="#26705c">{sign(BORROW)}</T></Fade><Fade c={c} from={b}><T x={560} y={420} size={70} halo color={C.zhusha}>{sign(-INT_DIV)}</T></Fade>
        </Through><Net c={c} at={c.at(0, .97)} v={CFF} y={170} x={820} /></Cam> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'fade', pad: 1, cues: [0, 1, 2, 3, 4].map(i => ({ at: { line: 0, f: .02 + i * .2 }, sfx: i === 4 ? 'pluck' as const : 'wood' as const, gain: .5 })),
      lines: [{ who: 'aman', text: '进的进，出的出……两万五千五，一文不差！', style: 'working it out, then triumphant' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1]]}><Inside2 c={c} a={c.t > c.at(0, .85) ? 'cheer' : 'think'} /><Falls show={[0, 1, 2, 3, 4].reduce((s, i) => s + ramp(c.t, c.at(0, .02 + i * .2), c.at(0, .16 + i * .2), E.out), 0)} eq /></Cam>,
    },
    {
      kind: 'guess', id: 'noloan', min: -25000, max: 40000, step: 500, start: 25500, auto: 10000, truth: NOLOAN * 1000, show: '{} 元', bands: [{ max: -20000, id: 'low' }, { max: -9000, id: 'near' }, { max: 40000, id: 'high' }],
      lines: [{ who: 'narrator', text: '要是没有新借的那四万，抽屉里还剩多少？' }],
      prompt: '拿走新借的 40,000，抽屉里剩多少？',
      scene: c => <g><Inside2 c={c} a="doubt" /><Falls show={5} end={+c.vars.noloan / 1000} endLabel="你猜的" /><Ring x={HX[3]} y={ZERO - (OPEN + CFO + CFI + CFF) * U - 62} rx={128} ry={66} p={ramp(c.t, .4, 1.1)} /></g>,
    },
    {
      kind: 'shot', id: 'broke', enter: 'cut', pad: 1.1, cues: [{ at: { line: 0, f: .3 }, sfx: 'whoosh' }, { at: { line: 0, f: .8 }, sfx: 'drum', gain: .9 }],
      lines: { by: 'noloan', cases: { low: broke('没那么惨，也够惨。'), near: broke('猜得真准。'), high: broke('没那么宽裕。') }, fallback: broke('看好了。') },
      scene: c => { const k = 1 - ramp(c.t, c.at(0, .35), c.at(1, .3)), hit = c.t - c.at(1, .3), sh = hit > 0 && hit < .5 ? Math.sin(hit * 60) * 7 * (1 - hit * 2) : 0
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 850, 470, 1.06]]}><g transform={`translate(${sh} 0)`}><Inside2 c={c} crack={ramp(c.t, c.at(1, .3), c.at(1, .3) + 1.1, E.lin)} a={hit > 0 ? 'shock' : 'think'} /><Falls show={5} loan={k} eq /></g></Cam> },
    },
    {
      kind: 'shot', id: 'fact', enter: 'ink', pad: 1.2,
      lines: [{ who: 'narrator', text: '利润数的是送出去的伞，是个说法。抽屉只数铜钱，是个事实。' }],
      scene: c => { const m = c.at(0, .56), k = ramp(c.t, m - .2, m + .4)
        return <Cam c={c} path={[[0, 520, 450, 1.25], [m - .3, 540, 450, 1.25], [m + .7, 800, 450, 1]]}><Backdrop set="silk" />
          {Array.from({ length: PROFIT }, (_, i) => { const x = 165 + i % 6 * 114, y = 392 + Math.floor(i / 6) * 92, q = ramp(c.t, .7 + i * .05, 1.1 + i * .05); return <Clip key={i} x={x - 60} y={y - 110} w={120} h={72}><Umbrella x={x + sway(c.t, 3, 3, i * .7)} y={y + 14 + sway(c.t, 4, 2.4, i)} h={112} red={(i + Math.floor(i / 6)) % 2 === 0} open={q} o={clamp(q * 3)} /></Clip> })}
          <T x={450} y={150} size={52}>利润</T><BigNum v={PROFIT * 1000} x={450} y={246} size={96} halo={false} />
          <g opacity={k}><path d="M800 120V760" stroke={C.zhe} strokeWidth="5" strokeDasharray="4 12" strokeLinecap="round" /><T x={1150} y={150} size={52}>抽屉</T><BigNum v={LEFT * 1000} x={1150} y={246} size={96} halo={false} color={C.zhusha} />
            {Array.from({ length: Math.ceil(LEFT) }, (_, i) => { const q = ramp(c.t, m + i * .05, m + .5 + i * .05, E.drop); return q > 0 && <Coin key={i} x={904 + i % 7 * 82} y={344 + Math.floor(i / 7) * 100 - (1 - q) * 380} w={74} rot={hash(i, 3) * 90 + (1 - q) * 200} o={i + 1 > LEFT ? .5 : 1} /> })}</g>
        </Cam> },
    },
    {
      kind: 'dial', id: 'collect', min: 0, max: AR * 1000, step: 500, start: 0, auto: 30000, show: '讨回 {} 元', bands: [{ max: (AP - LEFT) * 1000 - 500, id: 'short' }, { max: AR * 1000, id: 'enough' }],
      lines: [{ who: 'azhou', text: '算完没？我那四万六呢？', style: 'impatient, good-natured' }, { who: 'narrator', text: '去客栈讨账。讨回多少，你来拨。' }],
      prompt: '向客栈讨回多少，才付得起阿舟？',
      scene: c => <Desk c={c} got={+c.vars.collect / 1000} />,
    },
    {
      kind: 'shot', id: 'same', enter: 'cut', pad: .5, cues: [{ at: { line: 1, f: .1 }, sfx: 'pluck' }],
      lines: [{ who: 'aman', text: '咦？讨多讨少，这张纸怎么一动不动？', style: 'puzzled' }, { who: 'laozhou', text: '伞送出门那天，就算过了。', style: 'patient' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .5), 400, 400, 1.6], [c.dur, 400, 392, 1.68]]}><Desk c={c} got={+c.vars.collect / 1000} ring={ramp(c.t, c.at(0, .5), c.at(0, .9))} /></Cam>,
    },
    {
      kind: 'shot', id: 'pay', enter: 'scroll', pad: 1.4, min: 4.4, cues: vars => [{ at: 1.2, sfx: String(vars['collect.band']) === 'short' ? 'wood' : 'coins' }],
      lines: { by: 'collect', cases: {
        enough: [{ who: 'azhou', text: '四万六千，齐了！', style: 'satisfied, clearly articulated' }],
        short: [{ who: 'azhou', text: '还差一截？那我扛伞抵账啦！', style: 'cheeky, already loading up' }],
      }, fallback: [] },
      scene: c => { const short = c.vars['collect.band'] === 'short', left = short ? 0 : LEFT + +c.vars.collect / 1000 - AP
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 760, 460, 1.08]]}><Backdrop set="shop" />
          <Actor c={c} who="aman" pose={short ? 'regret' : 'think'} x={1190} y={850} h={680} face="L" />
          {short ? <Actor c={c} who="azhou" pose="carry" face="L" x={[[0, 820], [c.dur, 520, E.lin]]} y={852} h={680} />
            : <><Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(0) - .1, 'hail']]} x={500} y={852} h={680} /><March c={c} from={[1080, 520]} to={[620, 700]} t0={.9} n={12} up={120} gap={.1} /><Prop name="sack" x={690} y={860} h={210} shadow /></>}
          <Fade c={c} from={.9}><T x={860} y={150} size={44} halo>抽屉里还剩</T><BigNum v={left * 1000} x={860} y={250} size={92} unit="元" color={left < 5 ? C.zhusha : C.mo} /></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'rice', enter: 'fade', pad: 2.2, cues: [{ at: { line: 1, f: 1 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '可我明明净赚三万！白纸黑字！', style: 'indignant, waving the paper' },
        { who: 'azhou', text: '这张纸，能买米吗？', style: 'genuinely curious, deadpan' },
      ],
      scene: c => { const o = { x: 420, y: 1160, h: 960 }, h = spot('aman', 'shock', 'hand', o), t1 = c.at(1)
        return <Cam c={c} path={[[0, 640, 440, 1.12], [t1 - .1, 660, 440, 1.14], [t1 + .6, 940, 430, 1.16], [c.dur, 960, 430, 1.2]]}><Backdrop set="shop" soft={1} dim={.1} />
          <Actor c={c} who="aman" pose="shock" {...o} shadow={false}><Paperslip x={h[0] + 30} y={h[1] - 90 + sway(c.t, 7, .8)} h={330} rot={6 + sway(c.t, 3, .8)} /></Actor>
          <Actor c={c} who="azhou" pose={[[0, 'look'], [t1 - .2, 'muse']]} face="L" x={1220} y={1170} h={960} shadow={false} />
        </Cam> },
    },
  ],
}
/** 算账那几拍的底：抽屉内壁压暗 */
function Inside2({ c, crack = 0, a = 'think' }: { c: FrameCtx; crack?: number; a?: 'think' | 'shock' | 'cheer' | 'doubt' }) {
  const id = useId(), F = ZERO + 6
  return <g><Planks x={-100} y={-60} w={1800} h={670} n={7} seed={3} tone={.18} /><rect x="-100" y={F} width="1800" height="500" fill="#0b0402" />
    <radialGradient id={id} cx=".5" cy=".6" r=".6"><stop offset="0" stopColor="#ffd98a" stopOpacity=".34" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient><rect x="-100" y="-60" width="1800" height="656" fill={`url(#${id})`} />
    <path d={`M-100 ${F - 12}H1700V${F + 26}H-100Z`} fill="#a56b3f" stroke={DARK} strokeWidth="4" /><path d={`M-100 ${F - 4}H1700`} stroke="#d9a868" strokeWidth="4" />
    {crack > 0 && <g opacity={clamp(crack * 3)}><path d={`M1196 ${F - 16}L1222 ${F + 10}L1208 ${F + 30}H1336L1318 ${F + 8}L1346 ${F - 16}Z`} fill="#0b0402" /><path d={`M1196 ${F - 14}l-46 9l-34 -5M1346 ${F - 14}l40 12l34 -8`} stroke={DARK} strokeWidth="6" fill="none" />
      {[0, 1, 2, 3, 4].map(k => <path key={k} d="M-26 -7H26V7H-26Z" fill="#a56b3f" stroke={DARK} strokeWidth="3" transform={`translate(${1220 + k * 26} ${F + 10 + crack * crack * (200 + k * 60)}) rotate(${crack * (k % 2 ? 160 : -120)})`} />)}</g>}
    <Actor c={c} who="aman" pose={a} x={1478} y={F - 2} h={340} face="L" /><Actor c={c} who="laozhou" pose="write" face="R" x={128} y={F - 2} h={340} /></g>
}
/** 桌上：左边那张利润的纸，中间抽屉里的铜钱，右边等着收钱的阿舟 */
function Desk({ c, got, ring = 0 }: { c: FrameCtx; got: number; ring?: number }) {
  const u = 4, base = 700, n = LEFT + got, ym = base - AP * u, ok = n >= AP
  return <g><Backdrop set="study" dim={.18} /><Paperslip x={330} y={400} h={500} rot={-2} />{ring > 0 && <Ring x={330} y={390} rx={110} ry={250} p={ring} />}
    {ring <= 0 && <><Stack x={860} y={base} n={n} w={170} gap={u} /><path d={`M590 ${ym}H980`} stroke={ok ? '#26705c' : C.zhusha} strokeWidth="7" strokeDasharray="18 9" /><T x={742} y={ym - 18} size={38} anchor="end" halo color={ok ? '#26705c' : C.zhusha}>{`欠阿舟 ${yuan(AP)}`}</T>
    <T x={968} y={596} size={38} anchor="start" halo>抽屉里</T><BigNum v={n * 1000} x={968} y={672} size={76} anchor="start" /></>}
    <Actor c={c} who="azhou" pose="muse" face="L" x={1400} y={1210} h={1000} shadow={false} /></g>
}
function enter(first: string): Line[] { return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '抽屉里的钱，进来出去，只走三扇门：做买卖、添家伙、借和还。', style: 'crisp, clearly articulated, like a tour guide' }] }
function broke(first: string): Line[] { return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '反过来，还欠人一万四千五。账上赚着钱，铺子先关了门。', style: 'grave' }] }
export default film

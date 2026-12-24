import { memo, useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Board, Boat, C, Cam, Clip, Coin, E, Formula, Prop, Ring, Seal, Shadow, Slip, Stack, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 数字取自课文例题，缩小一百万倍。一百户，一户存一百；一枚铜钱代表 100 元，正好是一户
const HOMES = 100, EACH = 100, SAVED = HOMES * EACH, CASH = 1500, LOANS = 9000, CUT = .7
const FAST = CASH / EACH, PAID = (CASH + LOANS * CUT) / EACH // 15 户，78 户
const n0 = (v: number) => fmt(v, 0)

/* —— 雪 —— t 往回走，雪就往天上飘 */
function Snow({ t, n = 90, o = .9, size = 1, edge }: { t: number; n?: number; o?: number; size?: number; edge?: boolean }) {
  return <g fill="#fffdf6" stroke={edge ? '#a79f8c' : undefined} strokeWidth="1.1" opacity={o}>{Array.from({ length: n }, (_, i) => { const v = 60 + hash(i, 1) * 90, y = ((hash(i, 2) * 960 + t * v) % 960 + 960) % 960 - 30, x = hash(i, 3) * 1700 - 50 + Math.sin(t * .7 + i) * 26; return <circle key={i} cx={x} cy={y} r={(2.4 + hash(i, 4) * 4.4) * size} opacity={.55 + hash(i, 5) * .45} /> })}</g>
}
/** 地上一层雪 */
const White = ({ y, o = .62 }: { y: number; o?: number }) => <path d={`M-200 ${y + 16}Q200 ${y - 10} 620 ${y + 8}T1240 ${y}T1800 ${y + 10}V1000H-200Z`} fill="#f4efe2" opacity={o} />

/* —— 从天上往下看 —— */
/** 俯看的一把伞 */
const HUES = ['#2c6f8c', '#3b8a72', '#2b4f74', '#a8743a', '#5c8f8a', '#8a5a3a']
const RIBS = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `M0 0L${(Math.cos(a) * 26).toFixed(1)} ${(Math.sin(a) * 26).toFixed(1)}` }).join('')
const WEDGE = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3, b = a + Math.PI / 6; return `M0 0L${(Math.cos(a) * 26).toFixed(1)} ${(Math.sin(a) * 26).toFixed(1)}A26 26 0 0 1 ${(Math.cos(b) * 26).toFixed(1)} ${(Math.sin(b) * 26).toFixed(1)}Z` }).join('')
const Disc = memo(({ hue, dead }: { hue: string; dead: boolean }) => <><circle r="26" fill={dead ? '#8f8a80' : hue} stroke={dead ? '#5f5b54' : '#e9cf8a'} strokeWidth="2.4" /><path d={WEDGE} fill="#fff" opacity=".13" /><path d={RIBS} stroke="#f3e3b8" strokeWidth="1.1" opacity=".55" /><circle r="4" fill="#f0dca0" /></>)
/** 第 i 个人站在哪。队从钱庄门口出来，盘五折 */
const COLS = 20
const seat = (i: number): [number, number] => { const row = Math.floor(i / COLS), k = i % COLS, col = row % 2 ? COLS - 1 - k : k; return [206 + col * 62.5, 262 + row * 103 + Math.sin(col * .62 + row) * 13] }
interface Q { n: number; paid?: number; red?: number; dead?: number; spin?: number; go?: (i: number) => number }
/** 一条打着伞的长队。n 来了几个（可带小数），paid 已经付到第几个，dead 从第几个起没指望了，go 每个人散开了多少 */
function Line100({ n, paid = 0, red = -1, dead = 999, go }: Q) {
  return <g>{Array.from({ length: HOMES }, (_, i) => { const k = clamp((n - i) * .8); if (k <= 0) return null; const [x0, y0] = seat(i), g = go?.(i) ?? 0, a = hash(i, 8) * Math.PI * 2, x = x0 + Math.cos(a) * g * 1500, y = y0 + Math.sin(a) * g * 1000, s = E.back(k) * (i === red ? 1.3 : 1)
    return <g key={i} transform={`translate(${x} ${y})`}><ellipse cx={7} cy={11} rx={25 * s} ry={22 * s} fill="#38414a" opacity=".3" /><g transform={`scale(${s}) rotate(${hash(i, 6) * 60})`}><Disc hue={i === red ? '#c8372d' : HUES[Math.floor(hash(i, 7) * HUES.length)]} dead={i >= dead} /></g>{i + .5 < paid && <Coin x={0} y={0} w={38} />}</g> })}</g>
}
const Roof = ({ x, y, w, h, main, q = Math.min(h, w * .48) }: { x: number; y: number; w: number; h: number; main?: boolean; q?: number }) => <g transform={`translate(${x} ${y})`}><rect x={8} y={12} width={w} height={h} fill="#39424a" opacity=".3" />
  <rect width={w} height={h} fill={main ? '#3f5a66' : '#66737a'} stroke={main ? '#c99a4c' : '#4a5257'} strokeWidth={main ? 5 : 3} />{Array.from({ length: Math.floor(w / 15) }, (_, i) => <path key={i} d={`M${8 + i * 15} 4V${h - 4}`} stroke="#22343d" strokeWidth="2.4" opacity=".45" />)}
  <path d={`M-6 ${h * .5}H${w + 6}`} stroke={main ? '#c99a4c' : '#3e484d'} strokeWidth={h * .1} /><path d={`M3 3H${w - 3}V${q * .17}Q${w * .9} ${q * .3} ${w * .8} ${q * .2}T${w * .58} ${q * .25}T${w * .36} ${q * .19}T${w * .16} ${q * .29}T3 ${q * .2}Z`} fill="#f7f3e8" /><path d={`M3 ${h * .56}H${w - 3}V${h * .56 + q * .1}Q${w * .82} ${h * .56 + q * .22} ${w * .7} ${h * .56 + q * .11}T${w * .42} ${h * .56 + q * .16}T${w * .2} ${h * .56 + q * .09}T3 ${h * .56 + q * .2}Z`} fill="#f7f3e8" opacity=".92" /></g>
/** 雪地里的街，从屋顶上往下看 */
function Above({ c, t = c.t, shut = 0, children }: { c: FrameCtx; t?: number; shut?: number; children?: ReactNode }) {
  const way = Array.from({ length: HOMES }, (_, i) => seat(i)), d = 'M150 196L' + way.map(p => p.map(Math.round).join(' ')).join('L')
  return <><Backdrop set="silk" depth={1} /><rect x={-200} y={-200} width={2000} height={1300} fill="#f3efe4" opacity=".72" />
    <path d={d} fill="none" stroke="#cbb98f" strokeWidth="74" strokeLinejoin="round" strokeLinecap="round" opacity=".5" /><path d={d} fill="none" stroke="#a99268" strokeWidth="46" strokeLinejoin="round" opacity=".16" strokeDasharray="9 14" />
    {[[-60, 250, 150, 210], [-60, 500, 150, 240], [1484, 190, 190, 230], [1484, 460, 190, 260]].map(([x, y, w, h]) => <Roof key={`${x}${y}`} x={x} y={y} w={w} h={h} />)}
    {children}<Roof x={36} y={22} w={330} h={150} main /><g data-loose=""><path d={`M108 172h110v${22}h-110Z`} fill={shut > .5 ? '#5a3320' : '#2b140c'} stroke="#c99a4c" strokeWidth="3" /></g><Tag x={200} y={98} size={44} color={shut > .5 ? C.zhusha : C.mo}>{shut > .5 ? '倒了' : '钱庄'}</Tag>
    <Snow t={t} size={1.35} edge /></>
}

/* —— 街上的人 —— 背影，打着伞，看不见脸 */
function Folk({ x, y, h, i, step = 0, umb = true, open = 1, hat }: { x: number; y: number; h: number; i: number; step?: number; umb?: boolean; open?: number; hat?: boolean }) {
  const robe = ['#3f6273', '#7a5334', '#4f7561', '#7d4038', '#85724a', '#344f6b'][i % 6], k = h / 200, id = useId(), b = Math.sin(step + i) * 3
  return <g transform={`translate(${x} ${y})`}><Shadow x={0} y={0} rx={h * .24} /><g transform={`scale(${k}) translate(0 ${-Math.abs(b)}) rotate(${b * .5})`}>
    <linearGradient id={id}><stop offset="0" stopColor="#0d1a24" stopOpacity=".5" /><stop offset=".34" stopColor="#fff" stopOpacity=".12" /><stop offset=".62" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#0d1a24" stopOpacity=".55" /></linearGradient><path d="M-15 -4C-18 -16 -14 -26 -10 -30H10C15 -26 18 -16 15 -4Z" fill="#2a1d15" /><path d="M-20 -138C-34 -122 -40 -60 -43 -12Q0 2 43 -12C40 -60 34 -122 20 -138Q0 -148 -20 -138Z" fill={robe} stroke="#241710" strokeWidth="1.8" /><path d="M-20 -138C-34 -122 -40 -60 -43 -12Q0 2 43 -12C40 -60 34 -122 20 -138Q0 -148 -20 -138Z" fill={`url(#${id})`} /><path d="M-42 -19Q0 -5 42 -19" stroke="#d9b36a" strokeWidth="2.6" fill="none" opacity=".8" />
    <path d="M-32 -86Q0 -78 32 -86L33 -76Q0 -68 -33 -76Z" fill="#b8862f" /><path d="M-20 -72C-24 -50 -26 -34 -31 -14M-7 -72C-11 -50 -9 -32 -14 -9M6 -72C5 -50 6 -30 5 -8M17 -73C20 -48 22 -32 26 -12M-24 -124C-20 -112 -22 -100 -27 -90M22 -126C18 -112 20 -102 25 -92" stroke="#160d08" strokeWidth="1.7" fill="none" opacity=".5" />
    {umb && <path d="M16 -132C34 -124 38 -108 30 -96L12 -104Z" fill={robe} stroke="#241710" strokeWidth="2.4" />}
    {hat ? <><circle cx={0} cy={-152} r={15} fill="#d9a981" stroke="#241710" strokeWidth="2" /><path d="M-7 -146Q0 -142 7 -146" stroke="#241710" strokeWidth="2" fill="none" /><path d="M-40 -156Q-10 -168 0 -190Q10 -168 40 -156Q0 -146 -40 -156Z" fill="#c49a55" stroke="#4a3216" strokeWidth="2.4" /><path d="M-22 -166Q-6 -172 0 -190Q8 -176 26 -164Q4 -172 -22 -166Z" fill="#fbf7ec" /><path d="M-25 -132C-46 -118 -48 -98 -34 -90C-22 -84 -8 -90 0 -96C8 -90 22 -84 34 -90C48 -98 46 -118 25 -132C28 -116 22 -108 0 -106C-22 -108 -28 -116 -25 -132Z" fill={robe} stroke="#241710" strokeWidth="1.8" /><path d="M0 -106V-95M-30 -104Q-20 -98 -8 -99M30 -104Q20 -98 8 -99" stroke="#160d08" strokeWidth="1.8" fill="none" opacity=".6" /></>
      : <><path d="M-7 -140h14v-12h-14Z" fill="#d9a981" /><ellipse cx={0} cy={-162} rx={15} ry={17} fill="#241a15" /><ellipse cx={0} cy={-182} rx={7} ry={6} fill="#241a15" /><path d="M-7 -177H7" stroke="#b03a2c" strokeWidth="3" /></>}
  </g>{umb && <Umbrella x={h * .1} y={-h * .46} h={h * .72} open={open} rot={-4 + hash(i, 3) * 8} />}</g>
}
/** 街口望进去，一队人的背影一路排到钱庄门口。n 是看得见的人数 */
function Street({ c, n, t = c.t, door = '钱庄', shut = 0, back, snow = 90, children }: { c: FrameCtx; n: number; t?: number; door?: string; shut?: number; /** 时间在倒流：合上伞，倒着退出去 */ back?: boolean; snow?: number; children?: ReactNode }) {
  const N = 11
  return <><Backdrop set="market" depth={1} /><White y={566} o={.7} />
    <Prop name="tower" x={765} y={640} h={330} /><g><rect x={722} y={520} width={86} height={112} fill={shut > .5 ? '#5a3320' : '#2b140c'} stroke="#c99a4c" strokeWidth="4" />{shut > .5 && [1, 2, 3, 4].map(i => <path key={i} d={`M${722 + i * 17} 522V630`} stroke="#c99a4c" strokeWidth="2" />)}</g>
    <Tag x={765} y={478} size={38}>{door}</Tag>
    {Array.from({ length: N }, (_, i) => i).filter(i => i < n).map(i => { const u = i / (N - 1), k = u ** 1.5; const q = clamp((n - i) / (back ? 2.2 : .7)), out = back ? 1 - clamp(q * 2) : 0, h = lerp(105, 330, k); return <g key={i} opacity={clamp(q * (back ? 4 : 1))}><Folk x={lerp(772, 470, k) + Math.sin(i * 1.7) * 14 - out * h * .8} y={lerp(652, 880, k) + out * h * .35} h={h} i={i} step={t * (back ? 1.6 : .8)} open={back ? .13 + .87 * clamp(q * 2 - 1) : 1} umb={i > 2} hat={i < 3} /></g> })}
    {children}<Snow t={t} n={snow} size={back ? 1.5 : 1} /></>
}
/** 上门板：k 0..1，一块一块从右边推过来，把门外的天光关掉 */
function Planks({ k, x = 420, w = 760, y = 90, h = 600 }: { k: number; x?: number; w?: number; y?: number; h?: number }) {
  const n = 8, p = w / n
  return <g><rect x={x - 18} y={y - 26} width={w + 36} height={h + 40} fill="#3a1c10" stroke="#c99a4c" strokeWidth="4" /><rect x={x} y={y} width={w} height={h} fill="#e9ecdf" /><path d={`M${x} ${y + h * .72}Q${x + w * .4} ${y + h * .66} ${x + w} ${y + h * .74}V${y + h}H${x}Z`} fill="#fffdf6" />
    {Array.from({ length: n }, (_, i) => { const q = E.out(clamp(k * (n + 1.5) - i, 0, 1.6) / 1.6); return q > 0 && <g key={i} transform={`translate(${lerp(x + w + 20, x + i * p, q)} ${y})`} opacity={clamp(q * 5)}><rect width={p - 2} height={h} fill={i % 2 ? '#6b3b22' : '#75432a'} stroke="#2b140c" strokeWidth="3" /><path d={`M${p * .3} 10V${h - 10}M${p * .66} 20V${h - 30}`} stroke="#2b140c" strokeWidth="2" opacity=".35" />{p > 60 && <T x={p / 2} y={h * .18} size={Math.min(56, p * .46)} color="#d9b36a">{'一二三四五六七八'[i]}</T>}</g> })}</g>
}
/** 九张借条，一张一千。cut 0..1：贱卖时从底下撕掉三成 */
function Loans({ x, y, cut = 0, h = 210 }: { x: number; y: number; cut?: number; h?: number }) {
  const keep = lerp(1, CUT, cut)
  return <g>{Array.from({ length: LOANS / 1000 }, (_, i) => { const row = i < 5 ? 0 : 1, k = row ? i - 5 - 1.5 : i - 2, X = x + k * h * .68, Y = y + row * h * 1.1; return <g key={i} transform={`translate(${X} ${Y}) rotate(${(hash(i, 4) - .5) * 7})`}>
    <Clip x={-h} y={-h * .55} w={h * 2} h={h * (.05 + keep)}><Slip x={0} y={0} h={h} /></Clip>{cut > .02 && <path d={`M${-h * .27} ${-h * .5 + h * keep}l${h * .07} ${h * .03}l${h * .08} ${-h * .04}l${h * .1} ${h * .04}l${h * .09} ${-h * .03}l${h * .1} ${h * .04}l${h * .1} ${-h * .04}`} fill="none" stroke="#7a5a30" strokeWidth="4" />}
    <T x={0} y={-h * .2} size={h * .2} color={C.zhusha}>借条</T><T x={0} y={h * .06} size={h * .185} color={cut > .5 ? C.zhusha : C.mo}>{n0(1000 * keep)}</T></g> })}</g>
}
const Chest = ({ x, y, w = 170, tag }: { x: number; y: number; w?: number; tag?: boolean }) => { const h = w * .62; return <g><Shadow x={x} y={y} rx={w * .56} /><path d={`M${x - w / 2} ${y}V${y - h * .62}Q${x - w / 2} ${y - h} ${x - w * .36} ${y - h}H${x + w * .36}Q${x + w / 2} ${y - h} ${x + w / 2} ${y - h * .62}V${y}Z`} fill="#7a3f22" stroke="#33170c" strokeWidth={w * .022} /><path d={`M${x - w / 2} ${y - h * .6}H${x + w / 2}M${x - w * .3} ${y}V${y - h}M${x + w * .3} ${y}V${y - h}`} stroke="#c99a4c" strokeWidth={w * .034} />
  {tag ? <g transform={`translate(${x} ${y - h * .5}) rotate(-6)`}><rect x={-w * .17} y={-w * .17} width={w * .34} height={w * .34} fill="#f0e0b8" stroke={C.zhusha} strokeWidth="3" /><T x={0} y={w * .085} size={w * .24} color={C.zhusha}>封</T></g> : <rect x={x - w * .06} y={y - h * .68} width={w * .12} height={h * .2} fill="#e0b45c" />}</g> }

const film: Film = {
  id: 'bank-run', title: '一街的伞', music: 'you',
  logline: '下雪天，满记的伞突然卖疯了。买伞的人，都在往钱庄门口走。',
  poster: { beat: 'run', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'sold', enter: 'cut', cues: [{ at: { line: 0, f: .5 }, sfx: 'coins' }, { at: { line: 1, f: .5 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'aman', text: '下雪真好！一早上，卖了三十把伞！', style: 'delighted, boasting' },
        { who: 'laozhou', text: '你没问问，他们打着伞，上哪儿去？', style: 'dry, a shade worried, every word clear' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 780, 460, 1.06], [c.at(1) + 1, 790, 465, 1.08]]}>
        <Backdrop set="shop" /><White y={728} /><path d="M560 168Q760 120 830 128L1500 176L1510 200Q1180 160 840 166Q740 170 590 214Z" fill="#fbf7ec" opacity=".0" />
        {[0, 1, 2, 3].map(i => <Folk key={i} x={590 - i * 170 - c.t * 40} y={758 + (i % 2) * 12} h={250} i={i + 1} step={c.t * 5} />)}
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1, .55), 'think']]} face={[[0, 'R'], [c.at(1, .6), 'L']]} x={730} y={862} h={680} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'wait']]} x={1330} y={862} h={680} /><Snow t={c.t} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'run', cues: [{ at: .3, sfx: 'drum', gain: .7 }, { at: { line: 1, dt: 0 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'husan', text: '钱庄要倒啦！大伙存了一万，银箱里只有一千五！', style: 'shouting in panic' },
        { who: 'aman', text: '等等……我的一百，也在里头！', style: 'gasping' },
      ],
      scene: c => <Cam c={c} path={[[0, 780, 560, 1.5], [1.8, 800, 450, 1], [c.dur, 800, 450, 1.03]]}>
        <Street c={c} n={3 + 8 * ramp(c.t, .2, c.at(0, .9), E.lin)}>
          <Actor c={c} who="husan" pose="panic" x={[[0, 1760], [1.4, 1290, E.out]]} y={868} h={700} />
          <Actor c={c} who="aman" pose="shock" x={[[c.at(1) - .5, -320], [c.at(1) + .3, 190, E.out]]} y={1010} h={830} shadow={false} />
        </Street></Cam>,
    },
    {
      kind: 'shot', id: 'truth', cues: [{ at: { line: 1, f: .62 }, sfx: 'stamp', gain: .8 }],
      lines: [
        { who: 'qianpo', text: '他没说错。剩下的钱，都借出去了，张张是好借条。', style: 'calm, a little tired' },
        { who: 'laozhou', text: '九千块的借条，今天就要换现钱？只能打七折。', style: 'grim arithmetic' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .3), c.at(0, .5), E.out), k = ramp(c.t, c.at(1, .62), c.at(1, .8)), v = LOANS * lerp(1, CUT, k)
        return <Cam c={c} path={[[0, 1060, 460, 1.3], [c.at(0, .3), 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.2} />
          <Prop name="chest" x={230} y={430} w={270} shadow />{[0, 1, 2, 3, 4].map(i => <Stack key={i} x={230 + (i - 2) * 62} y={520} n={3} w={60} seed={i} shadow={false} />)}<Tag x={230} y={590} size={40}>{`现银 ${n0(CASH)}`}</Tag>
          <g opacity={a} transform={`translate(0 ${(1 - a) * 50})`}><Loans x={810} y={190} cut={k} h={215} /></g>
          <BigNum v={v} x={760} y={665} size={120} unit="元" color={k > .5 ? C.zhusha : C.mo} o={a} /><Seal c={c} at={c.at(1, .62)} x={1040} y={630} text="七折" size={150} />
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh']]} x={1420} y={1190} h={1000} shadow={false} />
        </Cam> },
    },
    {
      kind: 'guess', id: 'guess', min: 0, max: 100, step: 1, start: 100, auto: 100, truth: PAID, show: '第 {} 户',
      lines: [{ who: 'narrator', text: '一百户要是一起来，付得到第几户？', style: 'inviting a bet' }],
      prompt: `每户取 100 元。现银 ${n0(CASH)}，借条七折卖，付得到第几户？`,
      scene: c => { const v = +c.vars.guess, [x, y] = seat(Math.max(0, v - 1)); return <Cam c={c} path={[[0, 800, 420, 1.06], [2.5, 800, 450, 1]]}><Above c={c}>
        <Line100 n={HOMES * ramp(c.t, 0, 2.2, E.lin) + 1} paid={c.t > 2 ? v : 0} dead={c.t > 2 ? v : 999} />{v > 0 && c.t > 2 && <Ring x={x} y={y} rx={42} w={8} />}
      </Above><BigNum v={v} x={1000} y={146} size={124} unit="户" fmt={q => `付到第 ${Math.round(q)}`} /></Cam> },
    },
    {
      kind: 'shot', id: 'count', enter: 'cut', pad: 1.2, cues: [{ at: { line: 1, f: .05 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .45 }, sfx: 'coins', gain: .5 }, { at: { line: 2, dt: 0 }, sfx: 'gong', gain: .5 }],
      lines: { by: 'guess', cases: { low: count('没那么惨。看着。'), near: count('估得真准。看着。'), high: count('没那么多。看着。') }, fallback: count('看着。') },
      scene: c => { const v = track(c.t, [[c.at(1), 0], [c.at(1, .32), FAST, E.lin], [c.at(1, .5), FAST], [c.at(1, 1), PAID, E.lin]]), end = c.at(2), [x, y] = seat(PAID - 1), t0 = c.at(1), bet = +(c.vars.guess ?? 0), [bx, by] = seat(Math.max(1, bet) - 1)
        return <Cam c={c} path={[[0, 800, 450, 1], [end, 800, 450, 1], [end + 1.2, 785, 460, 1.04]]}><Above c={c}>
          <Line100 n={HOMES + 1} paid={v} dead={c.t > end ? PAID : 999} />{c.t > end && <Ring x={x} y={y} rx={44} w={9} p={ramp(c.t, end, end + .5)} />}{bet > 0 && bet !== PAID && <g opacity={ramp(c.t, .3, .7)}><Ring x={bx} y={by} rx={40} w={7} color={C.shiqing} /><Tag x={bx + (bx > 1300 ? -112 : 112)} y={by} size={34} color={C.shiqing}>{`你猜 ${bet}`}</Tag></g>}
        </Above>
          {c.t <= t0 + .1 && <T x={1000} y={122} size={64} halo>{`一共 ${HOMES} 户`}</T>}
          {c.t > t0 + .1 && <Formula c={c} at={99} x={940} y={112} size={62} tex={String.raw`\k{a}{1500}\k{b}{\;+\;9000\times70\%}\k{d}{\;=\;7800}`} parts={{ a: { at: t0, color: C.zheshi }, b: { at: c.at(1, .5), color: C.shiqing }, d: { at: c.at(1, .96), color: C.zhusha } }} />}
        </Cam> },
    },
    {
      kind: 'choose', id: 'go', auto: 'queue', lead: .6,
      lines: [
        { who: 'aman', text: '前头四十个人了。我信钱婆婆，可他们信吗？', style: 'torn, thinking aloud' },
      ],
      prompt: '你是阿满：排队取钱，还是回家？',
      options: [{ id: 'queue', text: '排，先把钱拿到手' }, { id: 'home', text: '回家，我信钱婆婆' }],
      scene: c => { const v = String(c.vars.go); return <Cam c={c} path={[[0, 700, 460, 1.05], [3, 760, 450, 1]]}>
        <Street c={c} n={9}>
          <Actor c={c} who="aman" pose={v === 'home' ? 'think' : [[0, 'think'], [c.at(0, .45), 'doubt']]} face={v === 'home' ? 'R' : 'L'} x={1130} y={1110} h={960} shadow={false} />
        </Street><Tag x={300} y={150} size={44}>前头 40 人</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'crash', enter: 'scroll', pad: 1, cues: [{ at: { line: 0, dt: 0 }, sfx: 'drum', gain: .6 }, { at: { line: 1, f: .5 }, sfx: 'drum', gain: .8 }],
      lines: { by: 'go', cases: {
        queue: [{ who: 'husan', text: '连满记掌柜都来取啦！快跑啊！', style: 'yelling' }, { who: 'narrator', text: '她拿到了一百。她身后，队一眨眼排到了街尾。', style: 'quiet, uneasy' }],
        home: [{ who: 'narrator', text: '她信。可别人看见的，是队越来越长。', style: 'quiet, uneasy' }, { who: 'narrator', text: '等她再来，是第一百个。一块也没有了。', style: 'quiet, sinking' }],
      }, fallback: [] },
      scene: c => { const q = c.vars.go === 'queue', red = q ? 40 : 99, j = q ? c.at(0, .1) : c.at(1, .05), n = q ? track(c.t, [[0, 40], [j, 40], [j + .7, 41], [c.at(0, .8), 44], [c.at(1, .9), 101]]) : track(c.t, [[0, 40], [c.at(0, .3), 44], [c.at(1) - .2, 99], [j, 99], [j + .6, 101]])
        const paid = track(c.t, [[c.at(0, .5), 0], [c.dur - .9, PAID, E.lin]]), [rx, ry] = seat(red), over = c.t > c.dur - .9
        return <Cam c={c} path={q ? [[0, rx, ry, 2], [c.at(0, .8), rx, ry, 1.9], [c.at(1, .7), 800, 450, 1]] : [[0, 500, 330, 1.6], [c.at(0, .9), 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur - .6, 540, 560, 1.7]]}><Above c={c} shut={+over}>
          <Line100 n={n} red={red} paid={paid} dead={over ? PAID : 999} />{(q ? paid > 41 : over) && <Ring x={rx} y={ry} rx={48} w={8} color={q ? C.nijin : C.zhusha} />}{n > red + .8 && <Tag x={rx + (q ? -100 : 6)} y={ry + (q ? 0 : -62)} size={34} color={C.zhusha}>阿满</Tag>}
        </Above></Cam> },
    },
    {
      kind: 'shot', id: 'shut', pad: .9, cues: [...[0, 1, 2, 3, 4, 5, 6].map(i => ({ at: .4 + i * .34, sfx: 'wood' as const, gain: .35 + i * .04 })), { at: { line: 1, f: .86, dt: .45 }, sfx: 'drum', gain: .9 }],
      lines: [
        { who: 'qianpo', text: '一张坏账都没有。我怎么就倒了？', style: 'hollow, bewildered' },
        { who: 'narrator', text: '谁也没犯糊涂。别人都跑，你就该跑。跑着跑着，好好的钱庄，真倒了。', style: 'even, sorrowful' },
      ],
      scene: c => { const last = c.at(1, .86), k = track(c.t, [[.2, 0], [2.6, .83, E.lin], [last, .83], [last + .5, 1, E.lin]]), dark = .12 + .3 * k + .16 * ramp(c.t, last + .1, last + .5); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 460, 1.06], [c.dur, 930, 455, 1.2]]}><Backdrop set="bank" soft={1} dim={.5} />
        <Planks k={k} x={90} w={1420} y={50} h={640} />
        <path d="M-200 700H1800V1100H-200Z" fill="#4b3524" /><path d={`M${lerp(110, 1330, clamp(k * 1.2))} 700H1500L1700 1000H${lerp(-100, 1240, clamp(k * 1.2))}Z`} fill="#f3efe0" opacity={.5 * (1 - ramp(c.t, last, last + .5))} />
        <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(0, .55), 'stern']]} face="R" x={1010} y={842} h={520} />
        <rect x={-200} y={-200} width={2000} height={1300} fill="#0b2233" opacity={dark} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'rewind', enter: 'cut', pad: .8, cues: [{ at: .1, sfx: 'whoosh', gain: .8 }, { at: 1.4, sfx: 'sweep', gain: .5 }],
      lines: [{ who: 'narrator', text: '把这一天，倒回去。雪往天上下，伞一把把合上。账本，一个字不改。', style: 'hushed wonder, brighter' }],
      scene: c => { const n = track(c.t, [[.5, 13], [c.at(0, .74), 3, E.lin]]); return <Cam c={c} path={[[0, 640, 520, 1.3], [c.at(0, .3), 680, 500, 1.2], [c.at(0, .8), 800, 450, 1]]}>
        <Street c={c} n={n} t={80 - c.t * 5} back snow={170} shut={+(c.t < .7)} />
        <T x={420} y={190} size={104} halo o={ramp(c.t, c.at(0, .68), c.at(0, .78))}>同一天，重来</T></Cam> },
    },
    {
      kind: 'choose', id: 'cure', auto: 'notice', lead: .5,
      lines: [{ who: 'narrator', text: '这回，你替钱婆婆想个法子，叫大伙别跑。', style: 'encouraging' }],
      prompt: '怎么让人不跑？',
      options: [{ id: 'notice', text: '贴告示：本号稳当' }, { id: 'shut', text: '先关门，避避风头' }, { id: 'vow', text: '请总库作保，来晚也照付' }],
      scene: c => { const v = String(c.vars.cure); return <Cam c={c} path={[[0, 860, 440, 1.06], [2, 800, 450, 1]]}><Backdrop set="bank" /><rect x={-100} y={-100} width={1800} height={1100} fill="#0b2233" opacity=".12" />
        <Actor c={c} who="qianpo" pose={v ? 'invite' : 'weigh'} x={1230} y={866} h={730} />
        {(!v || v === 'notice') && <Board x={v ? 640 : 330} y={v ? 670 : 560} h={v ? 480 : 300} lines={['本号', '稳当']} size={v ? 64 : 40} />}
        {v === 'shut' && <Planks k={ramp(c.t, 0, .1)} x={440} w={420} y={210} h={440} />}{!v && <Planks k={.55} x={520} w={230} y={250} h={300} />}
        {(!v || v === 'vow') && <Slip x={v ? 660 : 920} y={v ? 400 : 410} h={v ? 480 : 300} cols={['来晚照付', { text: '总库作保', color: C.zhusha }]} size={v ? 58 : 36} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'try', enter: 'cut', cues: [{ at: .3, sfx: 'wood', gain: .7 }, { at: { line: 0, dt: 0 }, sfx: 'drum', gain: .6 }],
      lines: { by: 'cure', cases: {
        notice: [{ who: 'husan', text: '好端端的，贴什么告示？准是出事了！', style: 'suspicious, whipping up the crowd' }, { who: 'qianpo', text: '越描越黑。快，去请总库。', style: 'sharp, urgent' }],
        shut: [{ who: 'husan', text: '关门啦！真倒啦！砸门啊！', style: 'yelling' }, { who: 'qianpo', text: '门板一上，更没人信了。快，去请总库。', style: 'sharp, urgent' }],
        vow: [{ who: 'husan', text: '总库？它也缺钱吧？', style: 'suspicious' }, { who: 'qianpo', text: '它是钱庄的钱庄。它说付，就付得出。', style: 'firm, certain' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.cure), b = c.at(1) - .1; return <Cam c={c} path={[[0, 800, 450, 1.03], [b, 800, 450, 1.03], [b + .7, 1130, 440, 1.35]]}>
        <Street c={c} n={v === 'vow' ? 5 : track(c.t, [[0, 4], [b, 11]])} shut={+(v === 'shut')}>
          {v === 'notice' && <Board x={1000} y={730} h={300} lines={['本号', '稳当']} size={42} />}
          <Actor c={c} who="husan" pose={v === 'vow' ? 'smug' : v === 'notice' ? [[0, 'whisper'], [c.at(0, .55), 'hype']] : [[0, 'hype'], [b, 'panic']]} face="R" x={[[0, -200], [1, 235, E.out]]} y={880} h={700} />
          <Actor c={c} who="qianpo" pose="invite" x={1300} y={870} h={720} />
        </Street></Cam> },
    },
    {
      kind: 'shot', id: 'ship', enter: 'scroll', cues: [{ at: .2, sfx: 'water' }, { at: { line: 1, f: .1 }, sfx: 'gong', gain: .6 }],
      lines: [
        { who: 'azhou', text: '总库的银子到！借条押着就行，不用贱卖！', style: 'booming across the water' },
        { who: 'azhou', text: '第一百个来，也照付！', style: 'proclaiming, big' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 470, 1.18], [c.at(1), 860, 450, 1], [c.dur, 900, 450, 1.05]]}><Backdrop set="river" /><rect x={-200} y={-200} width={2000} height={1300} fill="#eef0ea" opacity=".2" />
        <Boat c={c} kind="ship" x={track(c.t, [[0, 60], [c.at(1), 480, E.out]])} y={700} w={620} />
        <path d="M900 1000L930 742Q1200 716 1900 736V1000Z" fill="#8a6a44" stroke="#3a2412" strokeWidth="5" /><path d="M925 752Q1200 726 1900 746L1900 772Q1200 750 922 778Z" fill="#fbf7ec" />
        {[[1010, 838], [1190, 846], [1100, 748]].map(([x, y], i) => <Chest key={i} x={x} y={y} w={176} tag />)}
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse']]} face="L" x={1320} y={862} h={700} /><Snow t={c.t} /></Cam>,
    },
    {
      kind: 'shot', id: 'melt', pad: 1, cues: [{ at: { line: 1, dt: -.1 }, sfx: 'sweep', gain: .5 }],
      lines: [
        { who: 'aman', text: '来晚了也有？那我还站这儿，挨冻干嘛。', style: 'relieved, laughing at herself' },
        { who: 'narrator', text: '人散了。那几口箱子，一口也没打开。', style: 'pleased, soft' },
      ],
      scene: c => { const a = c.at(1) - .5, b = c.at(1, .55); if (c.t < c.at(1) - .15) return <Cam c={c} path={[[0, 760, 440, 1.02], [c.at(1), 720, 450, 1.1]]}>
        <Street c={c} n={track(c.t, [[c.at(0, .55), 11], [c.at(1), 7, E.lin]])} back><Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(0, .42), 'proud']]} face="L" x={1130} y={1130} h={980} shadow={false} /></Street></Cam>
        return <Cam c={c} path={[[0, 800, 450, 1], [b, 800, 450, 1], [b + 1.3, 420, 270, 1.65]]}><Above c={c}>
        <Line100 n={61} red={40} go={i => i < 4 ? 0 : ramp(c.t, a + hash(i, 5) * .7, a + 1.7 + hash(i, 5) * 1.3, x => x ** 1.6)} />
        {[0, 1, 2].map(i => <Chest key={i} x={440 + i * 96} y={188} w={84} tag />)}
      </Above></Cam> },
    },
    {
      kind: 'shot', id: 'twin', enter: 'ink', pad: 1, cues: [{ at: { line: 1, f: .3 }, sfx: 'drum', gain: .6 }, { at: { line: 1, f: .8 }, sfx: 'pluck', gain: .6 }],
      lines: [
        { who: 'narrator', text: '同一场雪，同一本账。', rest: .2 },
        { who: 'narrator', text: '人人怕它倒，它就倒了。人人信它在，它就在。', style: 'measured, balanced' },
      ],
      scene: c => { const l = ramp(c.t, c.at(1), c.at(1, .25)), r = ramp(c.t, c.at(1, .5), c.at(1, .7)), half = (x: number, on: boolean, k: number) => <g transform={`translate(${x} 0)`} opacity={.3 + .7 * k}>
          <Roof x={90} y={40} w={320} h={140} main /><Tag x={250} y={112} size={50} color={on ? C.shilv : C.zhusha}>{on ? '还在' : '倒了'}</Tag>
          {Array.from({ length: HOMES }, (_, i) => { const row = Math.floor(i / 10), m = i % 10, col = row % 2 ? 9 - m : m, q = E.back(clamp(k * 3.2 - i / 46)), here = !on || i < 4; return <g key={i} transform={`translate(${26 + col * 50} ${232 + row * 51})`}><ellipse rx="13" ry="10" fill="#b8a57c" opacity=".35" />{here && q > 0 && <g transform={`scale(${q * .84})`}><ellipse cx={6} cy={10} rx={25} ry={21} fill="#38414a" opacity=".3" /><Disc hue={HUES[Math.floor(hash(i, 7) * HUES.length)]} dead={!on && i >= PAID} /></g>}</g> })}</g>
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="silk" /><rect width="1600" height="900" fill="#f3efe4" opacity=".4" />
          {half(40, false, l)}{half(1060, true, r)}
          <Prop name="ledger" x={800} y={450} w={450} anchor="center" /><T x={692} y={366} size={38}>现银</T><T x={692} y={420} size={48}>{n0(CASH)}</T><T x={692} y={496} size={38}>借条</T><T x={692} y={550} size={48}>{n0(LOANS)}</T><T x={908} y={366} size={38}>存款</T><T x={908} y={420} size={48}>{n0(SAVED)}</T><T x={908} y={496} size={38}>老本</T><T x={908} y={550} size={48}>{n0(CASH + LOANS - SAVED)}</T>
          <Snow t={c.t} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2, cues: [{ at: { line: 3, dt: -.2 }, sfx: 'pluck' }],
      lines: [
        { who: 'qianpo', text: '头一个排队的，到底是谁？', style: 'suspicious' },
        { who: 'husan', text: '我看见三个人，站在您屋檐底下……', style: 'shrinking, sheepish' },
        { who: 'laozhou', text: '人家是躲雪的。', style: 'deadpan', rest: .4 },
        { who: 'aman', text: '三位客官，买把伞吧？', style: 'bright street-seller call, clear and unhurried, every word distinct' },
      ],
      scene: c => { const a = c.at(1, .25), b = c.at(3) - .3; return <Cam c={c} path={[[0, 1200, 460, 1.4], [a, 1200, 460, 1.4], [a + 1.1, 420, 480, 1.5], [b, 420, 480, 1.5], [b + 1, 780, 450, 1.02]]}>
        <Eaves /><Actor c={c} who="qianpo" pose="weigh" face="R" x={1080} y={862} h={620} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'panic']]} x={1370} y={866} h={620} />
        {[0, 1, 2].map(i => <Folk key={i} x={120 + i * 150} y={792 + (i % 2) * 10} h={400 - (i % 2) * 26} i={i + 2} umb={false} hat step={Math.sin(c.t * 9 + i) * .3} />)}
        <Actor c={c} who="aman" pose="proud" face="L" x={[[b - .2, 1750], [b + 1.1, 720, E.out]]} y={872} h={640} /><Snow t={c.t} />
      </Cam> },
    },
  ],
}
/** 钱庄门外的屋檐 */
const Eaves = () => <><Backdrop set="market" soft={1} /><White y={700} o={.9} /><rect x={-200} y={170} width={960} height={560} fill="#5d2d1a" /><rect x={-200} y={170} width={960} height={560} fill="#2b140c" opacity=".25" />
  {Array.from({ length: 6 }, (_, i) => <rect key={i} x={40 + i * 118} y={230} width={104} height={470} fill="#75432a" stroke="#2b140c" strokeWidth="4" />)}{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${56 + i * 118} 250h72v170h-72ZM${92 + i * 118} 250v170M${56 + i * 118} 335h72`} fill="none" stroke="#c99a4c" strokeWidth="3" opacity=".8" />)}
  <rect x={736} y={150} width={38} height={590} fill="#6b2a1c" stroke="#2b140c" strokeWidth="4" /><path d="M-200 60H700Q820 90 900 170L860 200Q780 160 690 158H-200Z" fill="#3f5a66" stroke="#c99a4c" strokeWidth="5" />{Array.from({ length: 48 }, (_, i) => <path key={i} d={`M${-190 + i * 19} 62V156`} stroke="#22343d" strokeWidth="3" opacity=".5" />)}<path d="M-200 34H690Q800 60 880 150Q780 96 690 100Q560 84 430 106T140 96T-200 108Z" fill="#fbf7ec" />
  <rect x={300} y={176} width={210} height={74} fill="#4a2214" stroke="#c99a4c" strokeWidth="5" /><T x={405} y={230} size={50} color="#e3c26f">钱庄</T></>
function count(first: string): Line[] { return [{ who: 'narrator', text: first }, { who: 'narrator', text: '现银，付十五户。借条贱卖，再付六十三户。', style: 'counting, building' }, { who: 'narrator', text: '第七十八户往后，一块也没有。', style: 'a beat of dread' }] }

export default film

import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, E, Fade, PEOPLE, Prop, Ring, Scroll, Seal, Stack, T, Tag, Umbrella, clamp, fmt, hash, lerp, pulse, ramp, scrollInner, spot, sway, track, type Film, type FrameCtx, type Line, type PoseOf, type Who } from '../../kit/index.ts'

// 三个人转着圈欠，每笔 30 元。柜台上一枚铜钱代表 10 元；那枚「大钱」自己写着三十
const DEBT = 30, BUN = 6
type Trio = 'aman' | 'azhou' | 'laozhou'
const TRIO: Trio[] = ['aman', 'azhou', 'laozhou'], NAME = { aman: '阿满', azhou: '阿舟', laozhou: '老周' }
const OWES: Record<Trio, Trio> = { aman: 'azhou', azhou: 'laozhou', laozhou: 'aman' } // 谁欠谁
const take = (w: Trio) => TRIO.filter(k => OWES[k] === w).length * DEBT, pay = (_: Trio) => DEBT, net = (w: Trio) => take(w) - pay(w)
const CASH = TRIO.reduce((s, w) => s + Math.max(0, net(w)), 0) // 最少要过手的现钱：0

/** 糖做的大钱。clear 0 是一枚黄澄澄的钱，1 是看穿了的麦芽糖；bite 是咬掉没有 */
function Sugar({ x, y, r, clear = 0, bite = 0, rot = 0, turn = 1, gleam = 0, o = 1 }: { x: number; y: number; r: number; clear?: number; bite?: number; rot?: number; turn?: number; gleam?: number; o?: number }) {
  const id = useId(), q = r * .25, bites = [[-.93, -.42, .3], [-.64, -.8, .27], [-1.05, -.02, .2]]
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${Math.max(.05, Math.abs(turn))} 1)`} opacity={o}>
    <radialGradient id={id + 'g'} cx=".62" cy=".3" r=".85"><stop offset="0" stopColor="#ffe9a3" /><stop offset=".45" stopColor="#e6ae3c" /><stop offset="1" stopColor="#a86a17" /></radialGradient>
    <radialGradient id={id + 's'} cx=".62" cy=".3" r=".9"><stop offset="0" stopColor="#ffdf8a" stopOpacity=".8" /><stop offset=".5" stopColor="#e8921f" stopOpacity=".82" /><stop offset="1" stopColor="#a5420c" stopOpacity=".95" /></radialGradient>
    <mask id={id + 'm'}><rect x={-r * 1.3} y={-r * 1.3} width={r * 2.6} height={r * 2.6} fill="#fff" /><rect x={-q} y={-q} width={q * 2} height={q * 2} fill="#000" />{bite > 0 && bites.map(([a, b, s], i) => <circle key={i} cx={a * r} cy={b * r} r={s * r * bite} fill="#000" />)}</mask>
    <ellipse cx={r * .06} cy={r * .1} rx={r} ry={r} fill="#1a1008" opacity=".28" mask={`url(#${id}m)`} />
    <g mask={`url(#${id}m)`}>
      <circle r={r} fill={`url(#${id}g)`} opacity={1 - clear} /><circle r={r} fill={`url(#${id}s)`} opacity={clear} />
      <circle r={r * .93} fill="none" stroke={clear > .5 ? '#8a3a0a' : '#8a5a14'} strokeWidth={r * .05} opacity=".75" /><circle r={r * .985} fill="none" stroke="#fff0b8" strokeWidth={r * .03} opacity=".7" />
      <rect x={-q * 1.28} y={-q * 1.28} width={q * 2.56} height={q * 2.56} fill="none" stroke={clear > .5 ? '#8a3a0a' : '#8a5a14'} strokeWidth={r * .045} opacity=".8" />
      <g data-loose=""><T x={0} y={-r * .42} size={r * .4} color={clear > .5 ? '#7a2f06' : '#6b430c'}>三</T><T x={0} y={r * .76} size={r * .4} color={clear > .5 ? '#7a2f06' : '#6b430c'}>十</T></g>
      {clear > 0 && Array.from({ length: 13 }, (_, i) => <circle key={i} cx={(hash(i, 1) - .5) * r * 1.6} cy={(hash(i, 2) - .5) * r * 1.6} r={r * (.015 + .03 * hash(i, 3))} fill="#fff3c4" opacity={.65 * clear} />)}
      <path d={`M${r * .12} ${-r * .76}A${r * .77} ${r * .77} 0 0 1 ${r * .74} ${-r * .2}`} fill="none" stroke="#fffbe6" strokeWidth={r * .085} strokeLinecap="round" opacity={.55 + .35 * clear} />
    </g>
    {gleam > 0 && <path d={`M${r * .6} ${-r * 1.15}l${r * .1} ${r * .3}l${r * .3} ${r * .1}l${-r * .3} ${r * .1}l${-r * .1} ${r * .3}l${-r * .1} ${-r * .3}l${-r * .3} ${-r * .1}l${r * .3} ${-r * .1}Z`} fill="#fffbe0" opacity={gleam} />}
  </g>
}
/** 圆框里的半身像 */
function Face<W extends Who>({ c, who, pose, x, y, r, face, ring = C.nijin, name, o = 1 }: { c: FrameCtx; who: W; pose: PoseOf<W>; x: number; y: number; r: number; face?: 'L' | 'R'; ring?: string; name?: string; o?: number }) {
  const id = useId(), h = r * 5.6 / PEOPLE[who].tall, [hx, hy] = spot(who, pose, 'head', { x: 0, y: 0, h, face })
  return <g opacity={o}><clipPath id={id}><circle cx={x} cy={y} r={r} /></clipPath><circle cx={x + 5} cy={y + 9} r={r + 7} fill="#1a1008" opacity=".3" /><circle cx={x} cy={y} r={r} fill="#d9c08a" />
    <g clipPath={`url(#${id})`}><Actor c={c} who={who} pose={pose} x={x - hx} y={y - hy + r * .06} h={h} face={face} shadow={false} /></g>
    <circle cx={x} cy={y} r={r + 3} fill="none" stroke={C.zhe} strokeWidth="13" /><circle cx={x} cy={y} r={r + 3} fill="none" stroke={ring} strokeWidth="7" />
    {name && <Tag x={x} y={y + r + 12} size={36}>{name}</Tag>}</g>
}
// —— 三个人围成的圈 ——
const SEAT: Record<Trio, [number, number]> = { aman: [800, 176], azhou: [500, 520], laozhou: [1100, 520] }
const LEGS = TRIO.map(w => { const [ax, ay] = SEAT[w], [bx, by] = SEAT[OWES[w]], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, bend = .16
  const a = [ax + ux * 128, ay + uy * 128] as const, b = [bx - ux * 132, by - uy * 132] as const
  return { from: a, to: b, bend, mid: [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend * .5, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend * .5] as const } })
/** 第 i 条债：没清是朱砂箭头加「欠」，清了是一枚石绿的印 */
function Leg({ i, p = 1, done = 0 }: { i: number; p?: number; done?: number }) {
  const g = LEGS[i]
  return <g><Arrow from={g.from} to={g.to} bend={g.bend} w={11} p={p} color={done > .5 ? C.shilv : C.zhusha} o={1 - .55 * done} />
    {p > .5 && done < .5 && <Tag x={g.mid[0]} y={g.mid[1]} size={38} color={C.zhusha} o={clamp(p * 2 - 1)}>{`欠 ${DEBT}`}</Tag>}
    {done > 0 && <g transform={`translate(${g.mid[0]} ${g.mid[1]}) scale(${1 + (1 - done) * 1.2})`} opacity={done}><Seal x={0} y={0} text="清" size={84} color={C.shilv} /></g>}</g>
}
const legPoint = (i: number, q: number): [number, number] => { const g = LEGS[i], [ax, ay] = g.from, [bx, by] = g.to, mx = (ax + bx) / 2 - (by - ay) * g.bend, my = (ay + by) / 2 + (bx - ax) * g.bend, u = 1 - q; return [u * u * ax + 2 * u * q * mx + q * q * bx, u * u * ay + 2 * u * q * my + q * q * by] }
const Trio3 = ({ c, poses }: { c: FrameCtx; poses?: Partial<{ aman: PoseOf<'aman'>; azhou: PoseOf<'azhou'>; laozhou: PoseOf<'laozhou'> }> }) => <>
  <Face c={c} who="aman" pose={poses?.aman ?? 'think'} x={SEAT.aman[0]} y={SEAT.aman[1]} r={104} name="阿满" /><Face c={c} who="azhou" pose={poses?.azhou ?? 'muse'} x={SEAT.azhou[0]} y={SEAT.azhou[1]} r={104} name="阿舟" />
  <Face c={c} who="laozhou" pose={poses?.laozhou ?? 'sigh'} x={SEAT.laozhou[0]} y={SEAT.laozhou[1]} r={104} name="老周" /></>

// —— 一条街，十家铺子。撑开伞的肯收 ——
const SHOPS = ['鱼', '米', '茶', '布', '油', '酒', '纸', '药', '盐', '竹']
const shopAt = (i: number): [number, number] => [405 + i * 116, i % 2 ? 640 : 392]
/** 糖钱走到第几家：k 可以带小数，走一跳算 1 */
function hopAt(k: number): [number, number] { const at = (i: number): [number, number] => i < 0 ? [215, 470] : [shopAt(Math.min(9, i))[0], shopAt(Math.min(9, i))[1] - 74], i = Math.floor(k), q = k - i, [ax, ay] = at(i - 1), [bx, by] = at(i); return [lerp(ax, bx, q), lerp(ay, by, q) - Math.sin(q * Math.PI) * 90] }
function Street({ n, k = 0, broke = 0, children }: { n: number; k?: number; broke?: number; children?: ReactNode }) {
  return <g>{SHOPS.map((s, i) => { const [x, y] = shopAt(i), yes = i < n, lit = yes && k >= i + 1
    return <g key={s}><Umbrella x={x} y={y + 20} h={yes ? 205 : 170} open={yes ? 1 : 0} red={i % 3 === 1} o={yes ? 1 : .72} />
      <circle cx={x} cy={y + 26} r="39" fill={lit ? C.nijin : yes ? '#f0e0b8' : '#8f7c58'} stroke={C.zhe} strokeWidth="5" /><T x={x} y={y + 42} size={44} color={yes ? C.mo : '#4a3d28'}>{s}</T></g> })}
    {children}{broke > 0 && null}</g>
}

/** 手机：里面一块印章似的付款码 */
function Phone({ x, y, h, paid }: { x: number; y: number; h: number; paid: number }) {
  const w = h * .52, n = 13, s = w * .74 / n
  return <g><rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={w * .13} fill="#1a1008" opacity=".28" /><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * .13} fill={C.mo} stroke={C.nijin} strokeWidth="5" /><rect x={x - w * .44} y={y - h * .455} width={w * .88} height={h * .91} rx={w * .07} fill="#f0e4c4" />
    <g transform={`translate(${x - n * s / 2} ${y - h * .33})`} fill={C.touqing} opacity={1 - .75 * paid}>{Array.from({ length: n * n }, (_, i) => { const a = i % n, b = Math.floor(i / n), e = (p: number, q: number) => { const m = Math.max(Math.abs(a - p), Math.abs(b - q)); return m <= 3 ? m === 3 || m <= 1 ? 1 : 0 : -1 }, f = [e(3, 3), e(n - 4, 3), e(3, n - 4)].find(v => v >= 0) ?? (hash(i, 4) > .5 ? 1 : 0); return f ? <rect key={i} x={a * s} y={b * s} width={s * 1.03} height={s * 1.03} /> : null })}</g>
    {paid > 0 && <g transform={`translate(${x} ${y - h * .12}) scale(${2 - paid})`} opacity={paid}><Seal x={0} y={0} text="已付" size={h * .3} /></g>}
    <T x={x} y={y + h * .3} size={h * .13}>{`${BUN} 元`}</T></g>
}

const film: Film = {
  id: 'money', title: '糖钱', music: 'xing',
  logline: '三个人，一圈债，一枚来路不明的大钱。',
  poster: { beat: 'bite', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'stare', enter: 'cut', pad: 1.5, cues: [{ at: .1, sfx: 'wood', gain: .4 }, { at: { line: 3, f: .35 }, sfx: 'pluck' }],
      lines: [
        { who: 'azhou', text: '阿满！运竹子的船钱，三十块。', style: 'calling out, cheerful' },
        { who: 'aman', text: '老周还了我伞钱，我就给你。', style: 'breezy, passing the buck' },
        { who: 'laozhou', text: '阿舟付了我写信钱，我就还你。', style: 'deadpan' },
        { who: 'azhou', text: '我……我等阿满给我船钱呢。', style: 'starting confidently, then realizing, puzzled' },
      ],
      scene: c => {
        const loop = c.at(3, .45), head = (w: Trio, x: number, dx: number): [number, number] => [x + dx, w === 'azhou' ? 172 : 196]
        return <Cam c={c} path={[[0, 520, 450, 1.3], [c.at(1), 560, 450, 1.3], [c.at(1) + .8, 760, 450, 1.2], [c.at(2), 800, 450, 1.2], [c.at(2) + .8, 1060, 450, 1.28], [c.at(3), 1040, 450, 1.28], [c.at(3) + .9, 800, 450, 1]]}>
          <Backdrop set="shop" />
          <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse'], [c.at(3, .2), 'oops']]} x={330} y={842} h={640} />
          <Actor c={c} who="laozhou" pose="sigh" x={1240} y={842} h={640} />
          <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1), 'proud'], [loop, 'think']]} x={790} y={846} h={640} face={[[0, 'L'], [c.at(1, .1), 'R'], [loop + .3, 'L']]} />
          {TRIO.map((w, i) => { const X = { azhou: 350, aman: 800, laozhou: 1230 }, a = head(w, X[w], i === 0 ? -50 : i === 1 ? 40 : -40), b = head(OWES[w], X[OWES[w]], i === 0 ? 60 : i === 1 ? 20 : 60), p = ramp(c.t, loop + i * .35, loop + i * .35 + .5); return p > 0 && <Arrow key={w} from={[a[0], a[1] - (i === 1 ? 60 : 0)]} to={[b[0], b[1] - (i === 1 ? 60 : 0)]} bend={i === 1 ? -.12 : -.25 * (i === 0 ? -1 : 1) * (i === 0 ? 1 : 1)} w={12} p={p} /> })}
        </Cam>
      },
    },
    {
      kind: 'guess', id: 'cash', min: 0, max: 90, step: 10, start: 90, auto: 90, truth: CASH, show: '{} 元', bands: [{ max: 0, id: 'zero' }, { max: 30, id: 'one' }, { max: 90, id: 'more' }],
      lines: [{ who: 'narrator', text: '三个人转着圈欠，各欠三十，兜里一个子儿没有。最少拿出多少现钱，才能全清？' }],
      prompt: '三笔账各欠 30 元，最少要多少现钱才能全清？',
      scene: c => { const v = +c.vars.cash; return <g><Backdrop set="silk" />
        <Trio3 c={c} />{TRIO.map((w, i) => <Leg key={w} i={i} p={ramp(c.t, .5 + i * .5, 1.1 + i * .5)} />)}
        <T x={1385} y={300} size={40}>你猜的现钱</T><BigNum v={v} x={1385} y={410} size={104} unit="元" color={C.zhusha} />
        {v > 0 ? <Stack x={1385} y={660} n={v / 10} w={130} /> : <ellipse cx={1385} cy={636} rx={62} ry={18} fill="none" stroke={C.mo2} strokeWidth="4" strokeDasharray="10 9" />}
      </g> },
    },
    {
      kind: 'shot', id: 'lend', enter: 'cut', pad: 1, cues: [{ at: { line: 1, dt: 0 }, sfx: 'pluck' }],
      lines: { by: 'cash', cases: { more: lend('哪用得着那么多！'), one: lend('三十？巧了不是！'), zero: lend('一个子儿不出？想得美！') }, fallback: lend('吵什么！') },
      scene: c => {
        const hx = track(c.t, [[0, 1900], [.9, 1090, E.out]]), p = { x: hx, y: 1010, h: 900 }, k = ramp(c.t, c.at(1) - .15, c.at(1) + .25, E.back), [mx, my] = [hx - 330, 470]
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1.02], [c.at(1) + .7, 800, 440, 1.16]]}>
          <Backdrop set="shop" soft={.55} />
          <Actor c={c} who="laozhou" pose="sigh" face="R" x={120} y={800} h={500} /><Actor c={c} who="azhou" pose="muse" x={300} y={812} h={500} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) + .3, 'cheer']]} x={500} y={826} h={500} />
          <Actor c={c} who="husan" pose="hype" x={[[0, 1900], [.9, 1090, E.out]]} y={p.y} h={p.h} shadow={false} />
          {k > 0 && <><g opacity={.5 * k} transform={`translate(${mx} ${my}) rotate(${c.t * 14})`}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M-7 -140L0 -235L7 -140Z" fill="#ffe9a3" transform={`rotate(${i * 30})`} />)}</g><Sugar x={mx} y={my} r={118 * k} turn={Math.cos((1 - k) * 6)} gleam={.5 + .5 * Math.sin(c.t * 5)} rot={-8} /></>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'round', enter: 'scroll', pad: 1.1, cues: [0, 1, 2].map(i => ({ at: { line: 0, f: [.16, .48, .84][i] }, sfx: 'stamp' as const, gain: .5 + i * .1 })),
      lines: [
        { who: 'narrator', text: '阿满给阿舟，清一笔。阿舟给老周，又一笔。老周给阿满，全清了。' },
        { who: 'aman', text: '喏，还你。一枚钱，平了九十块的账！', style: 'delighted, amazed' },
      ],
      scene: c => {
        const s = [c.at(0, .02), c.at(0, .34), c.at(0, .68)], e = [c.at(0, .16), c.at(0, .48), c.at(0, .84)], back = c.at(1, .02), out = ramp(c.t, back, back + .7, E.in)
        const i = c.t >= s[2] ? 2 : c.t >= s[1] ? 1 : 0, q = ramp(c.t, s[i], e[i]), hold: [number, number] = [930, 236]
        const pos: [number, number] = c.t < s[0] ? [lerp(1250, 880, ramp(c.t, .7, s[0])), lerp(-60, 150, ramp(c.t, .7, s[0]))] : c.t >= e[2] ? [lerp(legPoint(2, 1)[0], hold[0], ramp(c.t, e[2], e[2] + .3)), lerp(legPoint(2, 1)[1], hold[1], ramp(c.t, e[2], e[2] + .3))] : legPoint(i, q)
        const [x, y] = out > 0 ? [lerp(hold[0], 1330, out), lerp(hold[1], 300, out) - Math.sin(out * Math.PI) * 120] : pos
        return <Cam c={c} path={[[0, 800, 400, 1.12], [s[0], 780, 392, 1.3], [e[0], 640, 420, 1.4], [s[1], 600, 470, 1.5], [e[1], 960, 490, 1.5], [s[2], 980, 470, 1.5], [e[2], 830, 385, 1.32], [back, 850, 390, 1.32], [back + .8, 850, 410, 1.06]]}>
          <Backdrop set="silk" />
          <Trio3 c={c} poses={{ aman: c.t > e[2] ? 'cheer' : 'think', azhou: c.t > e[0] ? 'look' : 'muse', laozhou: c.t > e[1] ? 'abacus' : 'sigh' }} />
          {TRIO.map((w, j) => <Leg key={w} i={j} done={ramp(c.t, e[j] - .05, e[j] + .2, E.in)} />)}
          <Face c={c} who="husan" pose="hype" x={1400} y={260} r={104} name="胡三" o={ramp(c.t, back - .6, back - .1)} />
          <Sugar x={x} y={y} r={54} rot={c.t * 120 % 360} gleam={pulse(c.t, e[2], .8)} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'bite', enter: 'cut', lead: 1.5, pad: 1, cues: [{ at: .95, sfx: 'wood', gain: .9 }, { at: 1.02, sfx: 'drum', gain: .4 }],
      lines: [
        { who: 'husan', text: '唔……真甜。', style: 'mouth full, chewing contentedly', rest: .3 },
        { who: 'aman', text: '甜？！', style: 'shocked yelp' },
        { who: 'husan', text: '糖画摊上买的，三块钱。像真的吧？', style: 'proud and clueless' },
      ],
      scene: c => {
        const at = { x: 590, y: 1190, h: 1040, face: 'R' as const }, [fx, fy] = spot('husan', 'hype', 'head', at), up = ramp(c.t, .3, .9, E.in), away = ramp(c.t, 1.5, 2.3), show = ramp(c.t, c.at(2) - .1, c.at(2) + .5, E.back)
        const x = lerp(lerp(1040, fx + 142, up), 1030, away), y = lerp(lerp(620, fy + 78, up), 430, away), r = lerp(lerp(120, 96, up), 150 + 40 * show, away)
        return <Cam c={c} path={[[0, 770, 430, 1.18], [.9, 740, 400, 1.42], [1.5, 740, 400, 1.42], [2.4, 800, 450, 1.03]]}>
          <Backdrop set="shop" soft={1} dim={.12} />
          <Actor c={c} who="husan" pose="hype" face="R" x={at.x} y={at.y} h={at.h} shadow={false} />
          <Actor c={c} who="aman" pose="shock" face="L" x={[[0, 2050], [c.at(1) - .15, 2050], [c.at(1) + .15, 1440, E.out]]} y={1130} h={900} shadow={false} />
          <Sugar x={x} y={y} r={r} bite={c.t > .95 ? 1 : 0} clear={ramp(c.t, 1.6, 2.6)} rot={-14 + 10 * show} />
          {c.t > .95 && c.t < 2.2 && Array.from({ length: 9 }, (_, i) => { const q = (c.t - .95) / 1.1, a = -1.2 + hash(i, 3) * 2; return <path key={i} d="M-9 -7L10 -4L3 10Z" fill="#e8921f" stroke="#a5420c" strokeWidth="2" opacity={clamp(1.3 - q)} transform={`translate(${fx + 96 + Math.cos(a) * 230 * q} ${fy + 20 + Math.sin(a) * 190 * q + 460 * q * q}) rotate(${q * 400 * (hash(i, 5) - .5)})`} /> })}
        </Cam>
      },
    },
    {
      kind: 'choose', id: 'court', auto: 'pay',
      lines: [{ who: 'azhou', text: '假的？那刚才三笔账，到底清没清？', style: 'baffled, demanding' }],
      prompt: '钱是糖做的。刚才那三笔账，算清了吗？',
      options: [{ id: 'ok', text: '算，清了' }, { id: 'back', text: '不算，重新欠上' }, { id: 'pay', text: '叫胡三赔九十' }],
      scene: c => { const v = String(c.vars.court); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 440, 1.05]]}>
        <Backdrop set="tea" />
        <Actor c={c} who="azhou" pose="muse" x={250} y={800} h={560} /><Actor c={c} who="aman" pose="think" x={500} y={812} h={560} />
        <Actor c={c} who="laozhou" pose="sigh" x={1120} y={812} h={560} /><Actor c={c} who="husan" pose={v === 'pay' ? 'panic' : 'smug'} x={1370} y={800} h={560} />
        <Prop name="chest" x={808} y={700} w={270} shadow /><Sugar x={808} y={398} r={138} clear={1} bite={1} rot={sway(c.t, 2, 3)} />
        {v === 'ok' && <Seal x={808} y={398} text="清" size={160} color={C.shilv} />}{v === 'back' && <Seal x={808} y={398} text="欠" size={160} />}{v === 'pay' && <Arrow from={[930, 300]} to={[1330, 238]} bend={-.3} w={16} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'verdict', enter: 'cut', pad: .8,
      cues: v => v.court === 'pay' ? [{ at: .1, sfx: 'drum' }] : v.court === 'back' ? [0, 1, 2].map(i => ({ at: .4 + i * .8, sfx: 'wood' as const })) : [{ at: 1.2, sfx: 'coin', gain: .3 }],
      lines: { by: 'court', cases: {
        ok: [{ who: 'laozhou', text: '算。不信摸摸兜，谁少了一个子儿？', style: 'calm, sly' }, { who: 'aman', text: '……还真没有。', style: 'checking, bemused' }],
        back: [{ who: 'azhou', text: '不算！阿满，还我三十！', style: 'shouting' }, { who: 'aman', text: '老周，还我三十！', style: 'shouting, quick' }, { who: 'laozhou', text: '唉，又绕回来了。', style: 'weary sigh' }],
        pay: [{ who: 'azhou', text: '胡三，赔九十！', style: 'shouting' }, { who: 'husan', text: '凭什么！你们谁少了一个子儿？', style: 'indignant, high-pitched' }, { who: 'aman', text: '……还真没有。', style: 'checking, bemused' }],
      }, fallback: [] },
      scene: c => {
        const v = c.vars.court
        if (v === 'back') { const spin = (k: number) => ramp(c.t, .3 + k * .75, .85 + k * .75), last = c.at(2), top = (x: number) => [x, 206] as const, X = { azhou: 360, aman: 800, laozhou: 1240 }
          return <Cam c={c} path={[[0, 800, 450, 1], [last, 800, 450, 1.04], [last + .6, 960, 440, 1.2]]}><Backdrop set="tea" soft={.6} />
            <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse'], [last, 'oops']]} x={X.azhou} y={848} h={620} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [last - .1, 'sigh']]} x={X.laozhou} y={848} h={620} />
            <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1), 'point']]} face={[[0, 'L'], [c.at(1), 'R']]} x={X.aman} y={850} h={620} />
            <Arrow from={top(X.aman - 60)} to={top(X.azhou + 60)} bend={.2} w={13} p={spin(0)} /><Arrow from={[X.azhou + 10, 170]} to={[X.laozhou - 10, 170]} bend={-.12} w={13} p={spin(1)} /><Arrow from={top(X.laozhou - 80)} to={top(X.aman + 60)} bend={.2} w={13} p={spin(2)} /></Cam> }
        if (v === 'pay') return <Cam c={c} path={[[0, 640, 420, 1.12], [c.at(1), 660, 420, 1.12], [c.at(1) + .4, 960, 420, 1.2, E.out], [c.at(2), 960, 420, 1.22], [c.at(2) + .7, 780, 440, 1]]}><Backdrop set="tea" soft={.8} />
          <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(2) - .1, 'think']]} x={210} y={850} h={640} /><Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse'], [c.at(2), 'oops']]} x={600} y={930} h={760} tilt={[[0, 0], [.3, 5]]} />
          <Actor c={c} who="husan" pose="panic" x={[[0, 1040], [.5, 1180, E.out]]} y={930} h={760} tilt={[[0, 0], [.3, 5], [c.at(1), 5], [c.at(1) + .3, -5]]} /></Cam>
        return <Cam c={c} path={[[0, 900, 440, 1.05], [c.at(1), 900, 440, 1.1], [c.at(1) + .7, 800, 430, 1.16]]}><Backdrop set="tea" soft={.8} />
          <Actor c={c} who="azhou" pose="muse" x={260} y={870} h={600} /><Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(0, .5), 'think']]} x={620} y={930} h={760} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [.4, 'wait'], [c.at(1), 'laugh']]} x={1150} y={940} h={800} /></Cam>
      },
    },
    {
      kind: 'shot', id: 'net', enter: 'ink', pad: 1.2, cues: [{ at: { line: 0, f: .02 }, sfx: 'page' }, { at: { line: 0, f: .86 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '每人该收三十，该付三十。一进一出，本来就是零。', style: 'laying it out plainly' },
        { who: 'narrator', text: '转了一圈的，是账。那枚钱，只是让大家都点了头。' },
      ],
      scene: c => {
        const s = { x: 610, y: 400, w: 1090, h: 740 }, q = scrollInner(s), col = [q.x0 + 80, q.x0 + 300, q.x0 + 520, q.x0 + 740], z = c.at(0, .84), t1 = c.at(1), y0 = q.y0 + 56
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 780, 440, 1.04]]}><Backdrop set="study" dim={.12} soft={.7} />
          <Scroll {...s} open={ramp(c.t, .2, 1.2, E.out)}>
            {['', '该收', '该付', '净额'].map((h, i) => <T key={h} x={col[i]} y={y0} size={44} color={C.zhe} o={ramp(c.t, .8 + i * .15, 1.2 + i * .15)}>{h}</T>)}
            {TRIO.map((w, r) => { const y = y0 + 98 + r * 98; return <g key={w}><T x={col[0]} y={y} size={50} o={ramp(c.t, .9, 1.3)}>{NAME[w]}</T>
              <T x={col[1]} y={y} size={60} color={C.shilv} o={ramp(c.t, c.at(0, .18) + r * .12, c.at(0, .26) + r * .12)}>{`+${take(w)}`}</T><T x={col[2]} y={y} size={60} color={C.zhusha} o={ramp(c.t, c.at(0, .42) + r * .12, c.at(0, .5) + r * .12)}>{`−${pay(w)}`}</T>
              <T x={col[3]} y={y} size={68} o={ramp(c.t, z + r * .1, z + .2 + r * .1)}>{net(w)}</T></g> })}
            {c.t > z + .4 && <Ring x={col[3]} y={y0 + 178} rx={72} ry={160} p={ramp(c.t, z + .4, z + 1)} />}
          </Scroll>
          <Actor c={c} who="laozhou" pose="write" x={1330} y={1090} h={950} shadow={false} />
          <Fade c={c} from={t1 - .1}><Sugar x={1330} y={690} r={96} clear={1} bite={1} o={1 - .82 * ramp(c.t, c.at(1, .1), c.at(1, .5))} rot={-10} /></Fade>
          <Fade c={c} from={c.at(1, .3)}><Tag x={610} y={716} size={40}>{`要过手的现钱：${CASH} 元（你猜 ${fmt(+c.vars.cash, 0)} 元）`}</Tag></Fade>
          {+c.vars.cash === CASH && <Seal c={c} at={c.at(1, .5)} x={1010} y={690} text="猜中" size={120} rot={6} />}
        </Cam>
      },
    },
    {
      kind: 'dial', id: 'shops', min: 0, max: 10, step: 1, start: 2, auto: 10, show: '{} 家', bands: [{ max: 0, id: 'none' }, { max: 9, id: 'some' }, { max: 10, id: 'all' }],
      lines: [{ who: 'narrator', text: '可要是拿它上街呢？十家铺子，几家肯收，你来拨。' }],
      prompt: '十家铺子，几家肯收这枚糖钱？',
      scene: c => { const n = +c.vars.shops, k = n ? Math.min(n, c.t * 1.7 % (n + 1.6)) : 0, [x, y] = hopAt(k); return <g><Backdrop set="market" soft={1} dim={.18} />
        <Actor c={c} who="aman" pose="think" x={165} y={1000} h={860} shadow={false} />
        <Street n={n} k={k} /><Sugar x={x} y={y} r={46} clear={1} bite={1} rot={k * 200} />
        <T x={900} y={118} size={56} halo>{n ? `能转手 ${n} 回` : '一回也转不出去'}</T>
      </g> },
    },
    {
      kind: 'shot', id: 'walk', enter: 'cut', pad: 1,
      cues: v => { const n = +v.shops, f = (i: number) => reach(n) * i / hops(n); return [...Array.from({ length: n }, (_, i) => ({ at: { line: 0, f: f(i + 1) }, sfx: 'coin' as const, gain: .35 })), n < 10 ? { at: { line: 0, f: reach(n) }, sfx: 'wood' as const, gain: .9 } : { at: { line: 0, f: reach(n), dt: .15 }, sfx: 'gong' as const, gain: .5 }] },
      lines: { by: 'shops', cases: {
        none: [{ who: 'narrator', text: '没人肯收，它就只是一块糖。' }],
        some: [{ who: 'narrator', text: '有人收，它就是钱。到了不收的那家，又变回一块糖。' }],
        all: [{ who: 'narrator', text: '人人都收，那它就是钱。糖做的，也是钱。' }],
      }, fallback: [] },
      scene: c => {
        const n = +c.vars.shops, stop = hops(n), end = c.at(0, reach(n)), k = stop * clamp((c.t - c.at(0)) / (end - c.at(0))), hit = n < 10 ? end : Infinity, [x, y] = hopAt(k), fall = ramp(c.t, hit, hit + .45, E.in), glow = n === 10 ? ramp(c.t, end, end + .6) : 0
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, n < 10 ? lerp(800, shopAt(n)[0], .5) : 860, n < 10 ? 470 : 440, n < 10 ? 1.18 : 1.05]]}><Backdrop set="market" soft={1} dim={.18} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [end, n < 10 ? 'shock' : 'cheer']]} x={n < 10 ? [[end - .05, 165], [end + .3, 62]] : 165} y={1000} h={860} shadow={false} />
          <Street n={n} k={k} />
          {fall <= 0 ? <Sugar x={x} y={y} r={50 + 26 * glow} clear={1 - glow} bite={1} rot={k * 216} gleam={glow * (.6 + .4 * Math.sin(c.t * 6))} />
            : [0, 1, 2, 3].map(i => <path key={i} d={['M0 0L-46 -8L-30 -40Z', 'M0 0L-20 -46L24 -42Z', 'M0 0L44 -20L38 24Z', 'M0 0L-40 20L4 46Z'][i]} fill="#e8921f" stroke="#a5420c" strokeWidth="4" strokeLinejoin="round" transform={`translate(${x + [-44, -14, 36, 8][i] * fall} ${y + fall * 172 + [0, 6, 2, 10][i]}) rotate(${[-40, 20, 60, -15][i] * fall})`} />)}
          {n === 10 && <Fade c={c} from={end + .1}><T x={900} y={118} size={64} halo color={C.zhusha}>走遍一条街</T></Fade>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'scan', enter: 'fade', pad: 1, cues: [{ at: { line: 0, f: .1 }, sfx: 'pluck' }, { at: { line: 1, f: .12 }, sfx: 'page' }, { at: { line: 1, f: .5 }, sfx: 'page' }],
      lines: [
        { who: 'narrator', text: '今天扫码买早点，也一样。没有哪枚钱挪过窝。', rest: -.1 },
        { who: 'narrator', text: '你的账上减六块，摊主的账上加六块。两边都认，就成了。' },
      ],
      scene: c => {
        const paid = ramp(c.t, c.at(0, .3), c.at(0, .3) + .25, E.in), m = ramp(c.t, c.at(1, .12), c.at(1, .3)), a = ramp(c.t, c.at(1, .42), c.at(1, .6)), ok = c.at(1, .8)
        const page = (x: number, who: string, v: number, d: string, k: number, col: string) => <g><Prop name="ledger" x={x} y={350} w={500} anchor="center" /><T x={x - 122} y={285} size={44}>{who}</T><T x={x - 122} y={345} size={44}>的账</T>
          <BigNum v={v} x={x + 118} y={350} size={76} halo={false} fmt={n => fmt(n, 0)} unit="元" /><T x={x + 118} y={436} size={54} color={col} o={k}>{d}</T></g>
        return <Cam c={c} path={[[0, 800, 420, 1.25], [c.at(0, .5), 800, 420, 1.2], [c.at(0, .75), 800, 450, 1]]}><Backdrop set="silk" />
          {page(330, '你', 50 - BUN * m, `−${BUN}`, m, C.zhusha)}{page(1270, '摊主', 80 + BUN * a, `+${BUN}`, a, C.shilv)}
          <Phone x={800} y={400} h={520} paid={paid} />
          <Stack x={330} y={700} n={5} w={104} /><Stack x={1270} y={700} n={8} w={104} />
          <Fade c={c} from={c.at(0, .7)}><T x={800} y={742} size={42}>两摞钱，一枚没动</T></Fade>
          {c.t > ok && <><Seal c={c} at={ok} x={530} y={560} text="认" size={92} color={C.shilv} /><Seal c={c} at={ok + .2} x={1070} y={560} text="认" size={92} color={C.shilv} rot={5} /></>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 1.8, cues: [{ at: { line: 3, dt: .5 }, sfx: 'pluck' }],
      lines: [
        { who: 'husan', text: '我的糖呢？', style: 'suddenly suspicious' },
        { who: 'aman', text: '……吃了。', style: 'mouth full, sheepish' },
        { who: 'husan', text: '三块钱！先欠着也行，明年还，得多给我点儿。', style: 'wagging a finger, scheming' },
        { who: 'aman', text: '多给？凭什么？', style: 'puzzled, rising' },
      ],
      scene: c => { const [hx, hy] = spot('aman', 'think', 'hand', { x: 1120, y: 852, h: 690, face: 'L' }); return <Cam c={c} path={[[0, 600, 450, 1.12], [c.at(1) - .1, 640, 450, 1.12], [c.at(1) + .5, 1000, 380, 1.4], [c.at(2), 980, 390, 1.36], [c.at(2) + .9, 800, 450, 1], [c.at(3), 800, 450, 1], [c.dur, 930, 420, 1.22]]}>
        <Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1) - .15, 'think'], [c.at(3) - .05, 'doubt']]} face="L" x={1120} y={852} h={690} />
        {c.t > c.at(1) - .1 && c.t < c.at(3) - .08 && <path d="M-22 14L-8 -20L20 -10L16 18Z" fill="#e8921f" stroke="#a5420c" strokeWidth="4" strokeLinejoin="round" transform={`translate(${hx} ${hy - 6})`} />}
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1, .5), 'panic'], [c.at(2, .3), 'whisper']]} face="R" x={460} y={852} h={690} />
      </Cam> },
    },
  ],
}
// 糖钱要跳几下（最后一下撞上不收的那家），这句话念到几成时跳完
const hops = (n: number) => Math.min(10, n + 1), reach = (n: number) => n === 10 ? .62 : n ? .5 : .4
function lend(first: string): Line[] { return [{ who: 'husan', text: first, style: 'barging in, showing off' }, { who: 'husan', text: '我有一枚三十的，拿去！使完还我。', style: 'generous, bragging' }] }
export default film

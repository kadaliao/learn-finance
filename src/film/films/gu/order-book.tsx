import { useId, type ReactNode } from 'react'
import { Actor, Axes, Backdrop, BigNum, Boat, C, Cam, Clip, Coin, E, Fade, Ring, Stack, T, Tag, clamp, fmt, fx, fy, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { artInfo, artUrl } from '../../kit/stage.tsx'

// 盘口取自课文例题。价钱一律用「分」，数量用「手」（100 股），所以 价 × 手 正好是多少元。一根签、一枚钱都代表 100 股
type Book = Record<number, number>
const LADDER = [998, 999, 1000, 1001, 1002, 1003, 1005], LAST = 1001, LOTS = 10
const BID: Book = { 998: 9, 999: 6, 1000: 4 }, ASK: Book = { 1002: 3, 1003: 5, 1005: 10 }
/** 从最好的价一档一档拿。side 1 是买（从低往高），-1 是卖（从高往低）；cap 是买的人最多肯出多少 */
function take(book: Book, side: 1 | -1, lots: number, cap = Infinity) {
  const fills: [price: number, lots: number][] = [], left = { ...book }; let rest = lots
  for (const p of Object.keys(book).map(Number).sort((a, b) => side * (a - b))) { const q = p <= cap ? Math.min(rest, book[p]) : 0; if (q > 0) { fills.push([p, q]); left[p] -= q; rest -= q } }
  return { fills, left, rest, got: lots - rest, sum: fills.reduce((a, [p, q]) => a + p * q, 0) }
}
const BUY = take(ASK, 1, LOTS), SELL = take(BID, -1, LOTS), CASH = LAST * LOTS, LOSS = BUY.sum - SELL.sum // 10,031 / 9,994 / 10,010 / 37
const yuan = (p: number) => fmt(p / 100, 2)
/** 第 k 根签（k 从 0 起）是在哪一档成交的，是那一档的第几根 */
const nth = (fills: [number, number][], k: number) => { for (const [p, q] of fills) { if (k < q) return { p, i: k }; k -= q } return { p: 0, i: 0 } }

/* —— 牌子、签、串钱 —— */
/** 茶楼梁上的木牌，木纹直接取自布景。(x,y) 是牌顶中点。foot 是脚印的浓淡：上一笔在这儿成交 */
function Plaque({ x, y, w = 140, h = w * 1.36, price, foot = 0, o = 1, lit = 0, c, tone }: { x: number; y: number; w?: number; h?: number; price?: number; foot?: number; o?: number; lit?: number; c?: FrameCtx; tone?: string }) {
  const id = useId(), a = artInfo('sets/tea'), sx = 990 / 1672 * a.w, sy = 86 / 941 * a.h, sw = 49 / 1672 * a.w, sh = 92 / 941 * a.h, r = w * .09
  const d = `M${-w / 2} ${h * .13 + r}q0 ${-r} ${r} ${-r}h${w * .1}C${-w * .2} ${h * .02} ${-w * .1} 0 0 0S${w * .2} ${h * .02} ${w / 2 - r - w * .1} ${h * .13}h${w * .1}q${r} 0 ${r} ${r}V${h - r}q0 ${r} ${-r} ${r}H${-w / 2 + r}q${-r} 0 ${-r} ${-r}Z`
  return <g transform={`translate(${x} ${y}) rotate(${c ? sway(c.t, .9, 4.6, hash(Math.round(x))) : 0} 0 ${-w * .5})`} opacity={o}>
    <path d={`M0 ${-w * .5}V${h * .06}`} stroke="#3f2715" strokeWidth={w * .055} /><path d={`M0 ${-w * .5}V${h * .06}`} stroke={C.nijin} strokeWidth={w * .022} strokeDasharray={`${w * .07} ${w * .05}`} />
    <path d={d} transform={`translate(${w * .035} ${w * .045})`} fill="#1a1008" opacity=".45" />
    <clipPath id={id}><path d={d} /></clipPath><g clipPath={`url(#${id})`}><svg x={-w / 2} y={0} width={w} height={h} viewBox={`${sx} ${sy} ${sw} ${sh}`} preserveAspectRatio="none"><image href={artUrl('sets/tea')} width={a.w} height={a.h} /></svg><rect x={-w / 2} width={w} height={h} fill="#3b1f0e" opacity=".34" /></g>
    <path d={d} fill="none" stroke={lit > 0 ? '#f3cf74' : '#c89a55'} strokeWidth={w * (.022 + .022 * lit)} /><circle cy={h * .075} r={w * .03} fill="#241309" />
    {foot > 0 && <Sole x={0} y={h * .75} s={w * .17} o={foot} />}
    {price !== undefined && <T x={0} y={h * .47} size={w * .315} color={tone ?? '#f8e7bd'}>{yuan(price)}</T>}
  </g>
}
/** 一双鞋印：上一笔成交踩过的地方 */
const SOLE = 'M-9 -26C-15 -10 -8 2 -7 12C-7 24 7 25 8 12C9 0 14 -14 8 -27C4 -36 -5 -35 -9 -26Z'
const Sole = ({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(14) scale(${s / 26})`} opacity={o}>{([[-17, 7, 1], [17, -9, -1]] as const).map(([dx, dy, f]) => <g key={f} transform={`translate(${dx} ${dy}) scale(${f} 1)`}><path d={SOLE} fill="#f3d9a2" stroke="#2a130a" strokeWidth="2.5" /><path d="M-5 -20L4 -24M-7 -13L7 -17M-6 13L6 13" stroke="#6b3d1c" strokeWidth="3" /></g>)}</g>
/** 一根股签：右边挂的货。(x,y) 是中心 */
const Tally = ({ x, y, w = 108, rot = 0, o }: { x: number; y: number; w?: number; rot?: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${w / 108})`} opacity={o}>
  <rect x="-54" y="-11" width="110" height="27" rx="4" fill="#1a1008" opacity=".35" /><rect x="-54" y="-14" width="108" height="27" rx="4" fill="#e2bd72" stroke={C.zhe} strokeWidth="2.5" />
  <path d="M-54 -14h26v27h-26z" fill={C.zhusha} stroke={C.zhe} strokeWidth="2.5" /><path d="M-18 -5H44M-14 5H38" stroke="#a8773a" strokeWidth="2.5" /><circle cx="-41" cy="-.5" r="4" fill="#f6e6c8" /></g>
const GAP = 38, HANG = 36
/** 牌子底下第 i 件东西挂在离牌底多远 */
const drop = (i: number, k = 1) => (HANG + i * GAP) * k
/** 牌子底下挂的一串：钱（等着买）或签（等着卖）。n 可带小数；k 是大小 */
function Strand({ x, y, n, kind, k = 1, red }: { x: number; y: number; n: number; kind: 'bid' | 'ask'; k?: number; red?: boolean }) {
  const m = Math.ceil(n - 1e-6)
  return <g>{m > 0 && <path d={`M${x} ${y}V${y + drop(m - 1, k)}`} stroke={red ? C.zhusha : '#4a2c14'} strokeWidth={(red ? 7 : 4) * k} />}
    {Array.from({ length: m }, (_, i) => { const o = clamp(n - i), Y = y + drop(i, k); return kind === 'bid' ? <Coin key={i} x={x} y={Y} w={46 * k} o={o} /> : <Tally key={i} x={x} y={Y} w={108 * k} o={o} rot={(hash(i, Math.round(x)) - .5) * 3} /> })}</g>
}
interface RackProps { c: FrameCtx; /** 最左那块牌的 x，两块牌隔多远 */ x: number; dx: number; y?: number; w?: number; bid: (p: number) => number; ask: (p: number) => number; /** 每块牌上脚印的浓淡 */ foot?: (p: number) => number; from?: number; lit?: (p: number) => number; o?: (p: number) => number; k?: number; ladder?: number[] }
const plateH = (w: number) => w * 1.36
/** 一排牌子，从低价到高价 */
function Rack({ c, x, dx, y = 62, w = 142, bid, ask, foot = p => +(p === LAST), from = 0, lit, o, k = 1, ladder = LADDER }: RackProps) {
  return <g><rect x="-80" y="-30" width="1760" height="66" fill="#5a2a1a" /><path d="M-80 36H1680" stroke={C.nijin} strokeWidth="5" opacity=".75" /><path d="M-80 4H1680M-80 20H1680" stroke="#2c140b" strokeWidth="3" opacity=".6" />
    {ladder.map((p, i) => i < from ? null : <g key={p} opacity={o?.(p)}><Strand x={x + i * dx} y={y + plateH(w) - 4} n={bid(p)} kind="bid" k={k} /><Strand x={x + i * dx} y={y + plateH(w) - 4} n={ask(p)} kind="ask" k={k} /><Plaque c={c} x={x + i * dx} y={y} w={w} price={p} foot={foot(p)} lit={lit?.(p)} /></g>)}</g>
}
const Dark = ({ dim = .42 }: { dim?: number }) => <Backdrop set="tea" soft={1} dim={dim} />
const none = () => 0, at0 = (b: Book) => (p: number) => b[p] ?? 0
const Label = ({ c, from = 0, x, y, children, ...r }: { c: FrameCtx; from?: number; x: number; y: number; children: string; size?: number; color?: string; bg?: string }) => <Fade c={c} from={from} dy={14}><Tag x={x} y={y} size={r.size ?? 36} color={r.color} bg={r.bg}>{children}</Tag></Fade>

/* —— 茶楼远景：梁上画着的七块小牌，挂上同一份盘口 —— */
const PLATES: [x: number, bottom: number][] = [[600, 191], [721, 182], [848, 174], [979, 166], [1116, 156], [1252, 146], [1390, 137]]
const Tea = ({ children, text = 0, last = LAST }: { children?: ReactNode; text?: number; last?: number }) => <><Backdrop set="tea" depth={1} />
  {PLATES.map(([x, y], i) => { const p = LADDER[i]; return <g key={p}><Strand x={x} y={y - 2} n={BID[p] ?? 0} kind="bid" k={.44} /><Strand x={x} y={y - 2} n={ASK[p] ?? 0} kind="ask" k={.44} />{p === last && <Sole x={x} y={y - 24} s={8} o={.9} />}{text > 0 && <T x={x} y={y - 46} size={19} color="#fbeabf" o={text}>{yuan(p)}</T>}</g> })}{children}</>

/** 一件东西从 a 飞到 b */
const fly = (q: number, a: readonly [number, number], b: readonly [number, number], up = 120): [number, number] => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * up]

/* —— 买的那一场：越拿越贵 —— */
const BX = { x: -110, dx: 235, y: 70, w: 168, k: 1.05 }, PILE_R = [470, 742] as const
/** 摞起来的签：第 i 根放在哪 */
const seat = (i: number, [x, y]: readonly [number, number]): [number, number] => [x + (i % 2 ? 58 : -58), y - Math.floor(i / 2) * 28]
function Sweep({ c }: { c: FrameCtx }) {
  const t0 = [c.at(1, .02), c.at(1, .54), c.at(3, .56)], done = (k: number) => { const { p, i } = nth(BUY.fills, k), g = BUY.fills.findIndex(f => f[0] === p); return t0[g] + i * .16 }
  const q = Array.from({ length: LOTS }, (_, k) => ramp(c.t, done(k), done(k) + .5)), got = q.filter(v => v > .98).length, paid = q.reduce((a, v, k) => a + (v > .5 ? nth(BUY.fills, k).p : 0), 0)
  const gone = (p: number) => q.filter((v, k) => v > 0 && nth(BUY.fills, k).p === p).length, now = got ? nth(BUY.fills, got - 1).p : LAST, over = paid > CASH, ph = plateH(BX.w)
  return <Cam c={c} path={[[0, 800, 450, 1], [c.at(3), 800, 450, 1], [c.at(3) + .9, 850, 450, 1.05]]}><Dark dim={.3} />
    <Rack c={c} {...BX} from={3} bid={none} ask={p => (ASK[p] ?? 0) - gone(p)} foot={p => +(p === now)} />
    <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(2), 'panic']]} x={210} y={1130} h={930} shadow={false} />
    {Array.from({ length: LOTS }, (_, k) => { const { p, i } = nth(BUY.fills, k), v = q[k], X = BX.x + LADDER.indexOf(p) * BX.dx, Y = BX.y + ph - 4 + drop(ASK[p] - 1 - i, BX.k); if (v <= 0) return null; const [x, y] = fly(v, [X, Y], seat(k, PILE_R)); return <Tally key={k} x={x} y={y} w={112} rot={Math.sin(v * Math.PI) * -30} /> })}
    {paid > 0 && <><T x={760} y={640} size={42} color="#f3e2b8" anchor="end">已花</T><BigNum v={paid} x={785} y={655} size={112} unit="元" anchor="start" color={over ? C.zhusha : C.mo} /></>}
    {paid > 0 && <T x={790} y={732} size={42} color="#f3e2b8" anchor="start">{over ? `带了 ${fmt(CASH, 0)}，差 ${paid - CASH}` : `拿到 ${got * 100} 股`}</T>}
  </Cam>
}

/* —— 卖回去的那一场：越卖越贱，方向反过来 —— */
const SX = { x: 235, dx: 235, y: 70, w: 168, k: 1.05 }, PILE_L = [1010, 690] as const
function Back({ c, live }: { c: FrameCtx; live?: boolean }) {
  const s = live ? [Infinity, Infinity] : [c.at(1, .04), c.at(1, .56)], ph = plateH(SX.w)
  const q = Array.from({ length: LOTS }, (_, k) => { const { p, i } = nth(SELL.fills, k), g = SELL.fills.findIndex(f => f[0] === p); return ramp(c.t, s[g] + i * .16, s[g] + i * .16 + .5) })
  const recv = q.reduce((a, v, k) => a + (v > .5 ? nth(SELL.fills, k).p : 0), 0), sold = q.filter(v => v > .5).length, now = sold ? nth(SELL.fills, sold - 1).p : 1005
  return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 780, 450, live ? 1.02 : 1.04]]}><Dark dim={.3} />
    <Rack c={c} {...SX} ladder={LADDER.slice(0, 4)} bid={p => (BID[p] ?? 0) - q.filter((v, k) => v > .02 && nth(SELL.fills, k).p === p).length} ask={none} foot={p => +(p === now)} />
    <Actor c={c} who="husan" pose={live ? 'hype' : [[0, 'hype'], [c.at(2) - .05, 'broke']]} x={1370} y={1130} h={930} shadow={false} />
    {q.map((v, k) => { const { p, i } = nth(SELL.fills, k), a = [SX.x + LADDER.indexOf(p) * SX.dx, SX.y + ph - 4 + drop(BID[p] - 1 - i, SX.k)] as const, home = seat(LOTS - 1 - k, PILE_L), [x, y] = fly(v, home, a, 70), [mx, my] = fly(v, a, [PILE_L[0] + (k % 2 ? 40 : -40), PILE_L[1] - Math.floor(k / 2) * 10], 150)
      return <g key={k}>{v < 1 && <Tally x={x} y={y} w={112} o={1 - ramp(v, .7, 1)} />}{v > 0 && v < 1 && <Coin x={mx} y={my} w={50} />}{v >= 1 && <Stack x={PILE_L[0] + (k % 2 ? 62 : -62)} y={PILE_L[1] + 16 - Math.floor(k / 2) * 11} n={1} w={104} shadow={k < 2} />}</g> })}
    {recv > 0 && <><T x={440} y={640} size={42} color="#f3e2b8" anchor="end">到手</T><BigNum v={recv} x={465} y={655} size={112} unit="元" anchor="start" /></>}
    {c.since(2) > 0 && !live && <Fade c={c} from={c.at(2, .35)}><T x={355} y={732} size={46} color="#ffb7a3" anchor="start">{`花了 ${fmt(BUY.sum, 0)}，亏 ${LOSS}`}</T></Fade>}
  </Cam>
}

/* —— 替阿舟叫价 —— */
const FX = { x: 209, dx: 197, y: 62, w: 142 }
function Call({ c }: { c: FrameCtx }) {
  const cap = Math.round(+c.vars.cap * 100), r = take(ASK, 1, LOTS, cap), extra = !LADDER.includes(cap)
  const X = (p: number) => { const i = LADDER.indexOf(p); return i >= 0 ? FX.x + i * FX.dx : FX.x + 5.5 * FX.dx }, y0 = FX.y + plateH(FX.w) - 4
  return <Cam c={c} path={[[0, 800, 450, 1]]}><Dark />
    <Rack c={c} {...FX} bid={at0(BID)} ask={p => r.left[p] ?? 0} foot={p => +(p === (r.fills.at(-1)?.[0] ?? 999))} lit={p => p > LAST - 1 && p <= cap ? 1 : 0} o={p => p > cap ? .42 : 1} />
    {/* 被拿走的留个空影子 */}
    {r.fills.map(([p, q]) => Array.from({ length: q }, (_, i) => <rect key={`${p}${i}`} x={X(p) - 52} y={y0 + drop(ASK[p] - 1 - i) - 13} width="104" height="25" rx="4" fill="none" stroke="#f3cf74" strokeWidth="3" strokeDasharray="7 7" opacity=".8" />))}
    {extra && <Plaque c={c} x={X(cap)} y={FX.y + 96} w={132} price={cap} lit={1} />}
    {r.rest > 0 && <Strand x={X(cap) + (BID[cap] ? 52 : 0)} y={extra ? FX.y + 96 + plateH(132) - 4 : y0} n={r.rest} kind="bid" red k={extra ? .78 : 1} />}
    <Tag x={470} y={676} size={40} color={r.got ? C.mo : C.mo2}>{r.got ? `马上到手 ${fmt(r.got * 100, 0)} 股` : '马上到手 0 股'}</Tag>
    <Tag x={1130} y={676} size={40} color={r.rest ? C.zhusha : C.mo}>{r.rest ? `${fmt(r.rest * 100, 0)} 股的钱挂着等` : `平均 ${fmt(r.sum / r.got / 100, 3)} 元`}</Tag>
  </Cam>
}

const sweepLines = (first: string): Line[] => [
  { who: 'laozhou', text: first },
  { who: 'laozhou', text: '十块零二，三百股。十块零三，五百股。', style: 'announcing prices aloud, crisp diction' },
  { who: 'husan', text: '哎？怎么越拿越贵？', style: 'suddenly worried' },
  { who: 'laozhou', text: '便宜的拿完了。剩两百，十块零五。', style: 'deadpan, crisp diction' },
]
const backLines = (first: string): Line[] => [
  { who: 'laozhou', text: first },
  { who: 'laozhou', text: '十块的，只收四百股。剩六百，九块九毛九。', style: 'announcing prices aloud, crisp diction' },
  { who: 'husan', text: '一盏茶的工夫，三十七块没了？', style: 'voice cracking in disbelief' },
]

const film: Film = {
  id: 'order-book', title: '十块零一', music: 'xing',
  logline: '牌子上写着十块零一。胡三数好了钱来买，偏偏不够。',
  poster: { beat: 'open', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, f: .55 }, sfx: 'coins', gain: .8 }],
      lines: [
        { who: 'husan', text: '满记的股，十块零一！给我来一千股，现在就要！', style: 'shouting an order across a teahouse' },
        { who: 'husan', text: '一万零一十，正好，一个子儿不多！', style: 'smug' },
        { who: 'laozhou', text: '就按牌上的价？你确定？', style: 'raising an eyebrow, clear diction' },
      ],
      scene: c => { const p = c.at(1, .5), k = ramp(c.t, p, p + .35, E.drop); return <Cam c={c} path={[[0, 985, 190, 2.3], [c.at(0, .3), 985, 190, 2.2], [c.at(0, .52), 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.dur, 900, 420, 1.16]]}>
        <Tea text={1 - ramp(c.t, c.at(0, .34), c.at(0, .5))} />
        <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={600} y={850} h={600} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2) - .1, 'wait']]} x={1110} y={850} h={600} />
        {k > 0 && <g transform={`translate(0 ${-(1 - k) * 260})`}><Stack x={800} y={846} n={5} w={92} /><Stack x={896} y={846} n={5} w={92} seed={4} /></g>}
      </Cam> },
    },
    {
      kind: 'choose', id: 'bet', enter: 'fade', auto: 'exact',
      lines: [
        { who: 'narrator', text: '左边是来买的，挂着钱。右边是来卖的，挂着股。' },
        { who: 'narrator', text: '他这一万零一十，够买一千股吗？' },
      ],
      prompt: '一根签是 100 股。胡三带了 10,010 元，够吗？',
      options: [{ id: 'exact', text: '正好够' }, { id: 'more', text: '还得添' }, { id: 'change', text: '能找零' }],
      scene: c => { const l = ramp(c.t, c.at(0), c.at(0) + .4), r = ramp(c.t, c.at(0, .52), c.at(0, .52) + .4), both = c.since(1) > 0; return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1]]}><Dark />
        <Rack c={c} {...FX} bid={p => (BID[p] ?? 0) * ramp(c.t, .1, 1, E.out)} ask={p => (ASK[p] ?? 0) * ramp(c.t, .3, 1.2, E.out)} lit={p => both ? 0 : p < LAST ? l * (1 - r) : p > LAST ? r : 0} />
        <Label c={c} from={c.at(0, .1)} x={406} y={668}>等着买的钱</Label><Label c={c} from={c.at(0, .6)} x={1194} y={668}>等着卖的股</Label>
      </Cam> },
    },
    {
      kind: 'shot', id: 'sweep', enter: 'cut', pad: 1.1,
      cues: [...[0, 1, 2].map(i => ({ at: { line: 1, f: .02, dt: .3 + i * .16 }, sfx: 'wood' as const, gain: .35 })), ...[0, 1, 2, 3, 4].map(i => ({ at: { line: 1, f: .54, dt: .3 + i * .16 }, sfx: 'wood' as const, gain: .35 })), { at: { line: 3, f: .56, dt: .3 }, sfx: 'wood', gain: .5 }, { at: { line: 3, f: .56, dt: .75 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'bet', cases: { exact: sweepLines('正好？你看着。'), more: sweepLines('有眼力。你看着。'), change: sweepLines('还想找零？你看着。') }, fallback: sweepLines('看着。') },
      scene: c => <Sweep c={c} />,
    },
    {
      kind: 'shot', id: 'foot', enter: 'cut', cues: [{ at: { line: 1, f: .5 }, sfx: 'wood', gain: .4 }], pad: .9,
      lines: [
        { who: 'husan', text: '牌子上明明写着十块零一！', style: 'outraged' },
        { who: 'laozhou', text: '那是上一笔成交，留下的脚印。你看它底下，挂着东西吗？', style: 'patient, a little amused' },
      ],
      scene: c => { const e = c.at(1, .62); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1, .5), 800, 450, 1], [c.at(1, .62) + .5, 800, 420, 1.12]]}><Backdrop set="tea" soft={.9} dim={.12} />
        <Plaque c={c} x={800} y={-30} w={300} price={LAST} foot={1} />
        <path d={`M800 374V${530 + sway(c.t, 3, 2)}q0 26 24 26t18 -20`} fill="none" stroke="#4a2c14" strokeWidth="7" strokeLinecap="round" />
        <Actor c={c} who="husan" face="R" pose={[[0, 'panic'], [c.at(1), 'hype'], [e, 'panic']]} x={330} y={880} h={740} />
        <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'write'], [c.at(1, .5), 'wait']]} x={1280} y={880} h={740} />
        {c.t > e && <Ring x={806} y={500} rx={96} ry={86} p={ramp(c.t, e, e + .7)} w={10} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'stairs', enter: 'scroll', pad: 1,
      cues: [{ at: { line: 0, f: .3 }, sfx: 'wood', gain: .4 }, { at: { line: 0, f: .62 }, sfx: 'wood', gain: .5 }, { at: { line: 1, dt: .1 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'narrator', text: '想马上成交，就得去拿别人挂好的。便宜的拿完，只好上一级台阶。' },
        { who: 'narrator', text: '一千股，多付二十一块。' },
      ],
      scene: c => {
        const f = { x: 300, y: 130, w: 1080, h: 510, x0: 0, x1: LOTS, y0: 998.5, y1: 1006.4 }, n = track(c.t, [[c.at(0, .06), 0], [c.at(0, .3), 2.6], [c.at(0, .42), 3.4], [c.at(0, .62), 7.6], [c.at(0, .76), 8.4], [c.at(0, .98), 9.6]], E.lin), k = ramp(c.t, c.at(1, .1), c.at(1, .5)), mid = fy(f, LAST)
        let a = 0; const steps = BUY.fills.map(([p, q]) => { const s = { p, q, a }; a += q; return s }), level = track(n, [[0, 1002], [2.75, 1002], [3.25, 1003], [7.75, 1003], [8.25, 1005]], E.back)
        return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="silk" />
          {steps.map((s, i) => { const w = clamp((n + .5 - s.a) / s.q), X = fx(f, s.a), W = fx(f, s.q) - f.x; return w <= 0 ? null : <g key={s.p}>
            <rect x={X} y={fy(f, s.p)} width={W * w} height={f.y + f.h - fy(f, s.p)} fill={['#b88745', '#a9743b', '#935a31'][i]} />
            <rect x={X} y={fy(f, s.p)} width={W * w} height={mid - fy(f, s.p)} fill={C.zhusha} opacity={k * .88} /><path d={`M${X} ${fy(f, s.p)}h${W * w}`} stroke={C.zhe} strokeWidth="6" />
            {w >= .95 && <><T x={X + W / 2} y={mid + 68} size={46} color="#fbeecb">{`${s.q * 100} 股`}</T><T x={X + W / 2} y={mid + 126} size={46} color="#fbeecb">{`× ${yuan(s.p)}`}</T></>}</g> })}
          <path d={`M${f.x - 10} ${mid}H${f.x + f.w + 20}`} stroke={C.touqing} strokeWidth="5" strokeDasharray="16 12" /><T x={f.x - 26} y={mid + 16} size={46} anchor="end" color={C.touqing}>10.01</T><T x={f.x - 26} y={mid + 64} size={36} anchor="end" color={C.touqing}>牌上的价</T>
          <Axes f={f} />
          <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(0, .76), 'panic']]} x={fx(f, clamp(n, .5, 9.5))} y={fy(f, level)} h={160} />
          {k > 0 && <g opacity={k}><T x={590} y={150} size={48} color={C.zhusha}>线上头，全是多付的</T><BigNum v={(BUY.sum - CASH) * k} x={590} y={266} size={112} unit="元" color={C.zhusha} /></g>}
        </Cam>
      },
    },
    {
      kind: 'guess', id: 'loss', enter: 'fade', min: 0, max: 100, step: 1, start: 0, auto: 10, truth: LOSS, show: '{} 元',
      lines: [{ who: 'husan', text: '我不要了！原样卖回去！', style: 'sulking, stamping a foot' }, { who: 'laozhou', text: '行。这就卖。', style: 'mild' }],
      prompt: '一千股马上卖回去，一来一回亏多少？',
      scene: c => <Back c={c} live />,
    },
    {
      kind: 'shot', id: 'back', enter: 'cut', pad: 1.2,
      cues: [...[0, 1, 2, 3].map(i => ({ at: { line: 1, f: .04, dt: .3 + i * .16 }, sfx: 'coin' as const, gain: .35 })), ...[0, 1, 2, 3, 4, 5].map(i => ({ at: { line: 1, f: .56, dt: .3 + i * .16 }, sfx: 'coin' as const, gain: .35 }))],
      lines: { by: 'loss', cases: { low: backLines('不止。这回从高往低卖。'), near: backLines('算得准。这回从高往低卖。'), high: backLines('没那么狠。这回从高往低卖。') }, fallback: backLines('这回从高往低卖。') },
      scene: c => <Back c={c} />,
    },
    {
      kind: 'shot', id: 'gap', enter: 'fade', pad: 1.6, cues: [{ at: { line: 0, f: .72 }, sfx: 'sweep', gain: .5 }],
      lines: [{ who: 'narrator', text: '最高的买价，最低的卖价，中间这道缝叫价差。他一来一回，把缝撕宽了。' }],
      scene: c => {
        const tear = ramp(c.t, c.at(0, .68), c.at(0, .92)), back = ramp(c.t, c.dur - 1.5, c.dur - .4), full = (b: Book, l: Book) => (p: number) => b[p] === undefined ? 0 : lerp(lerp(b[p], l[p], tear), b[p], back)
        const q = tear * (1 - back), X = (i: number) => FX.x + i * FX.dx, l = lerp(X(2), X(0), q) + 74, r = lerp(X(4), X(6), q) - 74, y = 440, a = ramp(c.t, c.at(0, .04), c.at(0, .12)), b = ramp(c.t, c.at(0, .2), c.at(0, .28)), k = ramp(c.t, c.at(0, .4), c.at(0, .55))
        return <Cam c={c} path={[[0, 800, 300, 1.72], [c.at(0, .66), 800, 300, 1.8], [c.at(0, .92), 800, 450, 1]]}><Dark dim={.46} />
          <Rack c={c} {...FX} bid={full(BID, SELL.left)} ask={full(ASK, BUY.left)} foot={p => +(p === lerpFoot(tear, back))} lit={p => p === 1000 ? a * (1 - tear) : p === 1002 ? b * (1 - tear) : p === 998 || p === 1005 ? tear * (1 - back) : 0} />
          {k > 0 && <g opacity={k}><rect x={l} y={y - 34} width={r - l} height="70" fill={C.zhusha} opacity=".9" /><path d={`M${l} ${y - 70}V${y + 60}M${r} ${y - 70}V${y + 60}`} stroke="#f3cf74" strokeWidth="6" /><T x={(l + r) / 2} y={y + 17} size={48} color="#fbeecb">{`价差 ${fmt((lerp(2, 7, Math.round(q * 5) / 5)) / 100, 2)}`}</T></g>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'azhou', enter: 'fade', cues: [{ at: 0, sfx: 'drum', gain: .7 }, { at: .5, sfx: 'drum', gain: .7 }],
      lines: [
        { who: 'azhou', text: '开船鼓响了！我也要一千股！', style: 'out of breath, shouting' },
        { who: 'laozhou', text: '说个最高价。过了这个价，我不拿。', style: 'firm' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 450, 1.08], [c.at(1), 800, 450, 1.08], [c.at(1) + .9, 1080, 380, 1.5]]}><Tea last={999} />
        <Boat c={c} kind="ship" x={1010 + c.t * 3} y={520} w={170} wake={false} />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse']]} x={[[0, -260], [1.5, 640, E.out]]} y={850} h={600} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'wait']]} x={1150} y={850} h={600} />
      </Cam>,
    },
    {
      kind: 'dial', id: 'cap', min: 10, max: 10.05, step: .01, start: 10, auto: 10.03, show: '{} 元',
      bands: [{ max: 10.01, id: 'none' }, { max: 10.02, id: 'few' }, { max: 10.04, id: 'most' }, { max: 10.05, id: 'all' }],
      lines: [{ who: 'narrator', text: '船等不了多久。这个价，你来叫。' }],
      prompt: '替阿舟买 1,000 股，每股最多出多少？',
      scene: c => <Call c={c} />,
    },
    {
      kind: 'shot', id: 'sail', enter: 'scroll', pad: 1, cues: [{ at: .3, sfx: 'water', gain: .6 }, { at: { line: 2, f: .1 }, sfx: 'pluck', gain: .4 }],
      lines: { by: 'cap', cases: {
        none: sail('一股都没等来？开船吧！', '价钱守住了，股没买着。', 'disappointed'), few: sail('才三百股？开船吧！', '剩下七百股，挂着慢慢等。', 'let down'),
        most: sail('八百股，够意思！开船！', '剩下两百股，挂着慢慢等。', 'cheerful, in a hurry'), all: sail('一千股，齐了！开船！', '多花二十一块，买的就是快。', 'triumphant'),
      }, fallback: [] },
      scene: c => {
        const cap = Math.round(+c.vars.cap * 100), r = take(ASK, 1, LOTS, cap), bx = track(c.t, [[0, 900], [c.dur, 1130, E.lin]]), by = 716, bob = sway(c.t, 6, 3.1), up = ramp(c.t, .5, 1.3, E.out)
        return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 820, 450, 1]]}><Backdrop set="river" />
          <Actor c={c} who="azhou" pose={r.got ? 'carry' : 'oops'} x={bx + 60} y={by - 20 + bob} h={400} shadow={false} />
          {Array.from({ length: r.got }, (_, i) => <Tally key={i} x={bx - 120 + (i % 2 ? 40 : -40)} y={by - 92 + bob - Math.floor(i / 2) * 22} w={84} />)}
          <Boat c={c} kind="skiff" x={bx} y={by} w={620} />
          <g transform={`translate(0 ${-(1 - up) * 700})`}><rect x="150" y="-60" width="230" height="66" fill="#5a2a1a" /><Plaque c={c} x={265} y={30} w={190} price={cap} lit={+(r.rest > 0)} />{r.rest > 0 ? <Strand x={265} y={284} n={r.rest} kind="bid" red k={.98} /> : <path d="M265 284v80" stroke={C.zhusha} strokeWidth="7" strokeLinecap="round" />}</g>
          <Fade c={c} from={1.4}><T x={960} y={104} size={44} halo>上船</T><BigNum v={r.got * 100} x={960} y={218} size={120} unit="股" color={r.got ? C.shilv : C.zhusha} /></Fade>
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.6, cues: [{ at: { line: 2, f: .8 }, sfx: 'wood', gain: .5 }, { at: { line: 2, f: 1, dt: .5 }, sfx: 'drop', gain: .5 }, { at: { line: 2, f: 1, dt: 1.2 }, sfx: 'drop', gain: .5 }],
      lines: [
        { who: 'husan', text: '我那三十七块，到底让谁挣走了？', style: 'aggrieved, puzzled' },
        { who: 'qianpo', text: '挂着等的人呀。里头有我一份。', style: 'pleased with herself' },
        { who: 'husan', text: '那……我也等。', style: 'resolute, trying to be patient', rest: 1.7 },
        { who: 'husan', text: '等到了吗？', style: 'instantly impatient, eager' },
      ],
      scene: c => { const h = c.at(2, .6), k = ramp(c.t, h, h + .5, E.drop); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(3), 800, 450, 1], [c.at(3) + .5, 1040, 390, 1.3, E.out]]}>
        <Backdrop set="tea" soft={.75} />
        <Plaque c={c} x={820} y={20} w={150} price={1000} foot={0} lit={k} />
        {k > 0 && <g transform={`translate(0 ${-(1 - k) * 90})`} opacity={clamp(k * 3)}><Strand x={820} y={220} n={LOTS} kind="bid" red k={.86} /></g>}
        <Actor c={c} who="qianpo" face="R" pose={[[0, 'invite'], [c.at(1), 'giggle']]} x={400} y={1150} h={1000} shadow={false} />
        <Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(2), 'smug'], [c.at(3) - .1, 'hype']]} x={1220} y={1150} h={980} shadow={false} />
      </Cam> },
    },
  ],
}
/** 成交印的脚：撕开时踩到 9.99，补上以后还是 9.99 */
function lerpFoot(tear: number, back: number) { return tear > .5 || back > 0 ? 999 : LAST }
function sail(a: string, b: string, style: string): Line[] {
  return [{ who: 'azhou', text: a, style }, { who: 'laozhou', text: b }, { who: 'narrator', text: '限价单，守得住价钱。市价单，抢得到时间。两样不能全要。' }]
}
export default film

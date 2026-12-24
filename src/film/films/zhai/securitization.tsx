import type { ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Fade, Prop, Ring, Seal, Slip, T, Tag, VT, clamp, fmt, hash, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line, type Who } from '../../kit/index.ts'

// 全片只有这几个数：一百家，一家欠 100 元，坏一家就赔光那 100 元。上票 85 家的钱，中票 10 家，下票 5 家。只算本钱，不算利钱
const N = 100, EACH = 100
type Seat = 'top' | 'mid' | 'bot'
const LAYERS: { id: Seat; name: string; a: number; d: number; color: string }[] = [{ id: 'top', name: '上票', a: 15, d: 100, color: C.shiqing }, { id: 'mid', name: '中票', a: 5, d: 15, color: '#2c7560' }, { id: 'bot', name: '下票', a: 0, d: 5, color: '#8f4a1e' }]
/** 坏了 L 家，这一层赔几家的钱：min(max(L − 起赔点, 0), 厚度) */
const hit = (L: number, l: { a: number; d: number }) => clamp(L - l.a, 0, l.d - l.a)
const [TOP, MID, BOT] = LAYERS, share = (L: number, l: { a: number; d: number }) => hit(L, l) / (l.d - l.a)
/** 十年，每年一池新的。两种坏法加起来都是五十家 */
const DRIP = [4, 6, 5, 3, 7, 5, 6, 4, 5, 5], BURST = [0, 0, 0, 0, 0, 0, 0, 0, 0, 50]
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), Y1BAD = 8, FLOOD = BURST[9]
const ORDER = Array.from({ length: N }, (_, i) => i).sort((a, b) => hash(a, 3) - hash(b, 3)), RANK = ORDER.reduce<number[]>((m, w, k) => (m[w] = k, m), [])

/** 你挑的那张归阿满，剩下两张分给阿舟和胡三 */
const seats = (v: unknown): Record<Seat, Who> => v === 'mid' ? { top: 'azhou', mid: 'aman', bot: 'husan' } : v === 'bot' ? { top: 'azhou', mid: 'husan', bot: 'aman' } : { top: 'aman', mid: 'azhou', bot: 'husan' }

/** 后街：四排铺子，一排二十五扇窗。off(i) 是第 i 扇灭了多少 0..1 */
function Street({ x, y, w, row, off, lit = 1 }: { x: number; y: number; w: number; row: number; off: (i: number) => number; lit?: number }) {
  const p = w / 25, ww = Math.min(p * .56, row * .4), wh = row * .46
  return <g>{[0, 1, 2, 3].map(k => { const y0 = y + k * row, dx = (k % 2 ? 1 : -1) * p * .2; return <g key={k}>
    <rect x={x - 6 + dx} y={y0 + row * .2} width={w + 12} height={row * .84} fill="#4a2f20" />
    {Array.from({ length: 6 }, (_, j) => <rect key={j} x={x - 6 + dx + j * (w + 4) / 5} y={y0 + row * .24} width={8} height={row * .8} fill="#7a3b24" />)}
    {Array.from({ length: 25 }, (_, j) => { const i = k * 25 + j, o = off(i), wx = x + dx + (j + .5) * p - ww / 2, wy = y0 + row * .44; return <g key={i}>
      {o < 1 && lit > 0 && <ellipse cx={wx + ww / 2} cy={wy + wh / 2} rx={ww * 1.05} ry={wh * .95} fill="#ffb84a" opacity={.2 * (1 - o) * lit} />}
      <rect x={wx} y={wy} width={ww} height={wh} rx={2} fill="#141d22" stroke="#2a1a10" strokeWidth={row * .035} />{o < 1 && <rect x={wx} y={wy} width={ww} height={wh} rx={2} fill="#ffcf6b" opacity={(1 - o) * lit} />}
      <path d={`M${wx + ww / 2} ${wy}v${wh}M${wx} ${wy + wh * .45}h${ww}`} stroke="#2a1a10" strokeWidth={row * .03} /></g> })}
    <path d={`M${x - 26 + dx} ${y0 + row * .3}Q${x - 4 + dx} ${y0 + row * .2} ${x + 8 + dx} ${y0 - row * .02}H${x + w - 8 + dx}Q${x + w + 4 + dx} ${y0 + row * .2} ${x + w + 26 + dx} ${y0 + row * .3}Z`} fill="#33505a" stroke="#1c2d33" strokeWidth={row * .03} />
    {Array.from({ length: 36 }, (_, j) => <path key={j} d={`M${x + dx + 8 + j * (w - 16) / 35} ${y0}v${row * .27}`} stroke="#1c2d33" strokeWidth={row * .022} opacity=".7" />)}
  </g> })}</g>
}

/* —— 三级潭 —— */
const POOLS = { top: { x: 96, w: 520, y: 516, h: 138 }, mid: { x: 740, w: 330, y: 606, h: 124 }, bot: { x: 1172, w: 220, y: 694, h: 112 } } as const
const ST = { x: 660, y: 26, w: 860, row: 56 } as const
const water = '#2f7f8f'
const wave = (x: number, w: number, y: number, t: number, amp = 3.4, n = 20) => Array.from({ length: n + 1 }, (_, i) => `${(x + w * i / n).toFixed(1)} ${(y + Math.sin(i * .9 + t * 2.1) * amp + Math.sin(i * .37 - t * 1.3) * amp * .7).toFixed(1)}`).join('L')
/** 一股水：从 a 落到 b，粗细随流量 */
const Fall = ({ t, a, b, w }: { t: number; a: readonly [number, number]; b: readonly [number, number]; w: number }) => { const d = `M${a[0]} ${a[1]}Q${b[0]} ${a[1] + 2} ${b[0]} ${b[1]}`; return w < 1 ? null : <g fill="none" strokeLinecap="round"><path d={d} stroke="#5aa6ab" strokeWidth={w} /><path d={d} stroke="#eef6ee" strokeWidth={w * .3} strokeDasharray="24 17" strokeDashoffset={-t * 260} /></g> }

/** 整个装置。bad 是坏了几家，got 是收回来几家的钱（灌水时从 0 走到 100 − bad） */
function Works({ c, bad, got = N - bad, off, who, lost = true, flowing = true, dark = 0, seat = '', children }: { c: FrameCtx; bad: number; got?: number; off?: (i: number) => number; who?: Record<Seat, Who>; lost?: boolean; flowing?: boolean; dark?: number; seat?: string; children?: ReactNode }) {
  const t = c.t, max = N - bad, q = Math.min(got, max), lit = off ?? (i => +(RANK[i] < bad)), run = flowing && q < max - .01, done = q >= max - .01
  const level = { top: clamp(q / 85), mid: clamp((q - 85) / 10), bot: clamp((q - 95) / 5) }, surf = (k: Seat) => POOLS[k].y - POOLS[k].h * level[k]
  const rows = [0, 1, 2, 3].map(k => Array.from({ length: 25 }, (_, j) => 1 - lit(k * 25 + j)).reduce((a, b) => a + b, 0)), gut = '#4f9da4'
  const react = (k: Seat, w: Who) => { const lose = share(bad, LAYERS.find(l => l.id === k)!), sad = done && lose > .001; return w === 'aman' ? (sad ? 'shock' : done ? 'cheer' : 'think') : w === 'husan' ? (sad && lose > .5 ? 'panic' : sad ? 'smug' : 'hype') : sad ? 'oops' : 'muse' }
  const man = (k: Seat, x: number, y: number, h: number, face: 'L' | 'R') => who && <Actor c={c} who={who[k]} pose={react(k, who[k]) as never} x={x} y={y} h={h} face={face} />
  return <><Backdrop set="river" dim={dark} />
    {/* 山：后街盖在半山上 */}
    <Prop name="m4" x={1130} y={430} w={1240} /><Prop name="m2" x={1420} y={560} w={760} />
    {/* 山石台地 */}
    <linearGradient id="zq-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a6d45" /><stop offset=".45" stopColor="#5d4a34" /><stop offset="1" stopColor="#33291f" /></linearGradient><Prop name="pine" x={46} y={552} h={200} />
    <path d="M-20 548Q40 528 72 540H640Q668 560 662 628H1096Q1120 648 1118 716H1500Q1560 706 1620 720H2100V920H-20Z" fill="url(#zq-rock)" /><path d="M-20 548Q40 528 72 540H640Q668 560 662 628H1096Q1120 648 1118 716H1500Q1560 706 1620 720H2100" fill="none" stroke="#3f8f7a" strokeWidth="13" strokeLinecap="round" /><path d="M-20 562Q40 542 72 554H630M676 642H1088M1130 730H1500" fill="none" stroke={C.nijin} strokeWidth="3" opacity=".6" />
    {Array.from({ length: 26 }, (_, i) => { const x = hash(i, 21) * 1600, y0 = x < 650 ? 570 : x < 1108 ? 660 : 744; return <path key={i} d={`M${x} ${y0 + hash(i, 5) * 60}q${10 + hash(i, 6) * 20} 40 ${-6 + hash(i, 7) * 16} ${80 + hash(i, 8) * 70}`} fill="none" stroke="#3a2c1c" strokeWidth="4" opacity=".35" /> })}
    {/* 每排屋檐下一条沟，汇到左边的竖沟里 */}
    <Street {...ST} off={lit} />
    {rows.map((n, k) => <path key={k} d={`M${ST.x + ST.w + 14} ${ST.y + (k + 1) * ST.row + 3}H${ST.x - 34}`} stroke="#6b4526" strokeWidth="9" />)}<path d={`M${ST.x - 34} ${ST.y + ST.row}V276Q${ST.x - 36} 300 ${ST.x - 66} 300H560`} fill="none" stroke="#6b4526" strokeWidth="26" strokeLinecap="round" />
    {run && <>{rows.map((n, k) => <path key={k} d={`M${ST.x + ST.w + 14} ${ST.y + (k + 1) * ST.row + 3}H${ST.x - 34}`} stroke={gut} strokeWidth={6 * n / 25} strokeDasharray="22 8" strokeDashoffset={-t * 190} />)}
      <path d={`M${ST.x - 34} ${ST.y + ST.row}V276Q${ST.x - 36} 300 ${ST.x - 66} 300H560`} fill="none" stroke={gut} strokeWidth={18 * max / N} strokeLinecap="round" /><Fall t={t} a={[562, 300]} b={[520, surf('top')]} w={24 * max / N} /></>}
    {man('top', 230, 520, 356, 'R')}{man('mid', 1000, 612, 336, who?.mid === 'husan' ? 'L' : 'R')}{man('bot', 1484, 742, 370, 'L')}
    {LAYERS.map(l => { const p = POOLS[l.id], s = surf(l.id), v = level[l.id], loss = share(bad, l), b = 20, on = seat === l.id; return <g key={l.id}>
      <rect x={p.x} y={p.y - p.h} width={p.w} height={p.h} fill="#2b2117" opacity=".55" />
      {v > .004 && <><path d={`M${wave(p.x, p.w, s, t)}L${p.x + p.w} ${p.y}L${p.x} ${p.y}Z`} fill={water} opacity=".95" /><path d={`M${wave(p.x, p.w, s, t)}`} fill="none" stroke={C.nijin} strokeWidth="5" />{v > .5 && <path d={`M${wave(p.x + 20, p.w - 60, s + 24, t + 1, 2.4)}`} fill="none" stroke="#cfe6dc" strokeWidth="2.5" opacity=".4" />}</>}
      <path d={`M${p.x - b} ${p.y - p.h - 8}H${p.x}V${p.y}H${p.x + p.w}V${p.y - p.h - 8}H${p.x + p.w + b}V${p.y + b}H${p.x - b}Z`} fill="#8c7352" stroke={on ? C.zhusha : C.zhe} strokeWidth={on ? 9 : 4} strokeLinejoin="round" />
      <T x={p.x + p.w / 2} y={p.y - 22} size={44} color="#f8ecc9">{l.name}<tspan fontSize="34" dx="10">{fmt((l.d - l.a) * EACH, 0)}</tspan></T>
      {lost && done && loss > .001 && <T x={{ top: 440, mid: 838, bot: p.x + p.w / 2 }[l.id]} y={p.y - p.h - 24} size={44} halo color={C.zhusha}>{loss > .999 ? '干了' : `少了 ${fmt(loss * 100, loss < .1 ? 1 : 0)}%`}</T>}
    </g> })}
    {run && q > 85 && <Fall t={t} a={[POOLS.top.x + POOLS.top.w + 8, POOLS.top.y - POOLS.top.h + 6]} b={[POOLS.mid.x + 34, surf('mid')]} w={14} />}
    {run && q > 95 && <Fall t={t} a={[POOLS.mid.x + POOLS.mid.w + 8, POOLS.mid.y - POOLS.mid.h + 6]} b={[POOLS.bot.x + 28, surf('bot')]} w={11} />}
    {children}</>
}
const Rain = ({ t, o = 1 }: { t: number; o?: number }) => <g stroke="#cfe0e4" strokeWidth="2.5" opacity={.42 * o} strokeLinecap="round">{Array.from({ length: 90 }, (_, i) => { const y = ((hash(i, 1) + t * (1.1 + hash(i, 4) * .5)) % 1) * 1060 - 80, x = hash(i, 2) * 1760 - y * .16; return <path key={i} d={`M${x} ${y}l-9 56`} /> })}</g>
/** 一沓借条 */
const Slips = ({ x, y, h, n = 9, rot = 0, fan = 5 }: { x: number; y: number; h: number; n?: number; rot?: number; fan?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}>{Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(i - (n - 1) / 2) * fan} 0 ${h * .5})`}><Slip x={0} y={0} h={h} size={h * .17} cols={i === n - 1 ? [{ text: '借条', color: C.zhusha }] : []} /></g>)}</g>

/* —— 十年的账：每年一格，坏一家点一扇黑窗。先按年摆，再染成「谁赔的」，再落进右边两根一样高的柱子 —— */
/** 一年里坏的第 i 家（从 0 数）归谁赔 */
const bearer = (i: number) => i < BOT.d ? BOT : i < MID.d ? MID : TOP
const borne = (years: number[], l: { a: number; d: number }) => sum(years.map(n => hit(n, l)))
const CELL = 19, PITCH = 101, BIG = 23, COLX = 1236
const dots = (years: number[], base: number, cols: number) => { const all = years.flatMap((n, k) => Array.from({ length: n }, (_, i) => ({ k, l: bearer(i), x: 176 + k * PITCH + (5 - cols) / 2 * CELL + i % cols * CELL, y: base - 20 - Math.floor(i / cols) * CELL })))
  const order = [...all].sort((a, b) => a.l.a - b.l.a); return all.map(q => { const j = order.indexOf(q); return { ...q, j, X: COLX + j % 5 * BIG, Y: base - 25 - Math.floor(j / 5) * BIG } }) }
const ROWS = [{ name: '年年坏', base: 332, q: dots(DRIP, 332, 2), years: DRIP }, { name: '一年坏', base: 634, q: dots(BURST, 634, 5), years: BURST }]
function Panels({ p = [10, 10], tint = 0, fall = 0 }: { p?: number[]; tint?: number; fall?: number }) {
  return <g><T x={674} y={128} size={42} color={C.mo} o={clamp(p[0])}>每年都是新放的一百家</T>{ROWS.map((r, n) => p[n] > 0 && <g key={n}><VT x={92} y={r.base - 170} text={r.name} size={50} color={n ? C.zhusha : C.touqing} o={clamp(p[n] * 2)} />
    {r.years.map((_, k) => <path key={k} d={`M${172 + k * PITCH} ${r.base + 5}h${CELL * 5 + 2}`} stroke={C.mo} strokeWidth="5" strokeLinecap="round" opacity={clamp(p[n] - k)} />)}
    <T x={222} y={r.base + 50} size={34} o={clamp(p[n])}>第一年</T><T x={176 + 9 * PITCH + 48} y={r.base + 50} size={34} o={clamp(p[n] - 9)}>第十年</T>
    {r.q.map((d, i) => { const e = E.io(clamp(fall * 1.7 - d.j / 50 * .7)), w = lerp(15, 20, e), o = clamp(p[n] - d.k); return o <= 0 ? null : <g key={i}>{e > 0 && <rect x={d.x} y={d.y} width={15} height={15} rx={1.5} fill={d.l.color} opacity=".4" />}<g transform={`translate(${lerp(d.x, d.X, e)} ${lerp(d.y, d.Y, e) - Math.sin(e * Math.PI) * 90})`} opacity={o}><rect width={w} height={w} rx={1.5} fill={C.mo} />{tint > 0 && <rect width={w} height={w} rx={1.5} fill={d.l.color} opacity={tint} />}</g></g> })}
    {tint > .5 && <g opacity={clamp(tint * 2 - 1)}>{[...LAYERS].reverse().map((l, i) => <T key={l.id} x={COLX + 142} y={r.base - 22 - i * 72} size={42} anchor="start" color={l.color}>{l.name}<tspan dx="12" fontSize="52" fillOpacity={fall > .9 ? 1 : 0}>{borne(r.years, l)}</tspan></T>)}</g>}
  </g>)}</g>
}
const NAME: Record<Who, string> = { aman: '阿满', azhou: '阿舟', husan: '胡三', laozhou: '老周', qianpo: '钱婆婆' }
const Y1: Line = { who: 'narrator', text: '头一年，黄了八家。一家黄，就少一百块。' }
const L50: Line = { who: 'laozhou', text: '五十家一块儿坏，下头两层垫不住了。', style: 'grave' }
const tally = (first: string): Line[] => [{ who: 'laozhou', text: first, style: 'knowing' }, { who: 'laozhou', text: '散着坏，多半砸在下票头上。一块儿坏，上票跟着遭殃。', style: 'laying out the ledger' }]

const film: Film = {
  id: 'securitization', title: '一百扇窗', music: 'you',
  logline: '一百张没人要的借条，切成三张票，忽然人人抢。坏账去哪儿了？',
  poster: { beat: 'year', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, dt: .1 }, sfx: 'page' }],
      lines: [
        { who: 'qianpo', text: '后街一百家小铺，一家欠我一百块。这沓借条，谁要？', style: 'casually offering' },
        { who: 'husan', text: '后街？今天开张明天关门，白送都不要！', style: 'recoiling, loud' },
      ],
      scene: c => { const q = { x: 560, y: 850, h: 690, face: 'R' as const }, [hx, hy] = spot('qianpo', 'invite', 'hand', q)
        return <Cam c={c} path={[[0, 640, 430, 1.3], [c.at(0, .6), 640, 430, 1.3], [c.at(1) + .2, 850, 450, 1.03]]}><Backdrop set="tea" />
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1) + .1, 'panic'], [c.at(1, .5), 'hype']]} x={[[0, 1020], [c.at(1), 1020], [c.at(1) + .7, 1160, E.out]]} y={852} h={690} />
          <Actor c={c} who="qianpo" pose="invite" {...q}><Slips x={hx + 26} y={hy - 74} h={180} rot={12} n={9} fan={6} /></Actor>
        </Cam> },
    },
    {
      kind: 'shot', id: 'slice', cues: [{ at: { line: 0, f: .62 }, sfx: 'whoosh' }, { at: { line: 0, f: .92 }, sfx: 'wood' }],
      lines: [{ who: 'aman', text: '整块没人要，咱们切开卖呀！', style: 'struck by an idea' }],
      pad: 1.6,
      scene: c => { const k = ramp(c.t, c.at(0, .55), c.at(0, 1), E.back), H = 520, W = 440, x = 930, dy = { top: -24 * k, mid: 28 * k, bot: 82 * k }, dx = { top: 0, mid: 22 * k, bot: 48 * k }; let y = 124
        // 三层的厚薄就是 85 : 10 : 5
        return <Cam c={c} path={[[0, 800, 450, 1.08], [c.dur, 800, 450, 1]]}><Backdrop set="tea" soft={1} dim={.25} />
          {LAYERS.map(l => { const h = H * (l.d - l.a) / N, yy = y + dy[l.id], X = x - W / 2 + dx[l.id]; y += h; return <g key={l.id}>
            <rect x={X + 12} y={yy + 14} width={W} height={h} fill="#1a1008" opacity=".3" />
            {Array.from({ length: l.d - l.a }, (_, i) => { const u = H / N; return <path key={i} d={`M${X + (hash(i, l.a) - .5) * 9} ${yy + i * u}h${W}v${u - .8}h${-W}Z`} fill={i % 2 ? '#e8d3a2' : '#d3b67c'} stroke="#8f6f3d" strokeWidth=".8" /> })}
            {k > .02 && <g opacity={clamp(k)}><path d={`M${X + W + 14} ${yy + h / 2}h46`} stroke={C.paper} strokeWidth="5" strokeLinecap="round" /><T x={X + W + 72} y={yy + h / 2 + (l.id === 'top' ? 8 : 18)} size={54} anchor="start" halo color={l.color}>{l.name}</T><T x={X + W + (l.id === 'top' ? 72 : 194)} y={yy + h / 2 + (l.id === 'top' ? 62 : 16)} size={40} anchor="start" halo>{`${fmt((l.d - l.a) * EACH, 0)} 元`}</T></g>}</g> })}
          <T x={x} y={350 + dy.top} size={60} halo>一百张借条</T>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .5), 'cheer']]} x={350} y={1130} h={990} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'works', enter: 'scroll', cues: [{ at: { line: 0, f: .1 }, sfx: 'water' }, { at: { line: 0, f: .6 }, sfx: 'water', gain: .4 }, { at: { line: 0, f: .82 }, sfx: 'drop' }],
      lines: [{ who: 'narrator', text: '亮一扇窗，就有一家还钱。钱流下来，先灌满上票，再灌中票，剩下的才归下票。' }], pad: 1.2,
      scene: c => { const got = track(c.t, [[c.at(0, .26), 0], [c.at(0, .56), 85, E.lin], [c.at(0, .76), 95, E.lin], [c.at(0, 1), 100, E.lin]]), up = ramp(c.t, .2, c.at(0, .22), E.lin)
        return <Cam c={c} path={[[0, 1050, 250, 1.6], [c.at(0, .2), 1050, 250, 1.55], [c.at(0, .42), 800, 450, 1]]}><Works c={c} bad={0} got={got} off={i => 1 - ramp(up * 130, RANK[i], RANK[i] + 20)}>
          <Fade c={c} from={c.at(0, .4)}><Tag x={330} y={250} size={38}>一家 100 元，只算本钱</Tag></Fade></Works></Cam> },
    },
    {
      kind: 'choose', id: 'pick', auto: 'top',
      lines: [{ who: 'qianpo', text: '越往下，分得越晚，利钱越厚。阿满，你要哪张？', style: 'dangling the bait' }],
      prompt: '替阿满挑一张。剩下的归阿舟和胡三',
      options: [{ id: 'top', text: '上票：利薄，先分' }, { id: 'mid', text: '中票：不上不下' }, { id: 'bot', text: '下票：利厚，最后分' }],
      scene: c => { const p = String(c.vars.pick), who = seats(p); return <Cam c={c} path={[[0, 800, 450, 1.02], [3, 800, 440, 1]]}><Works c={c} bad={0} flowing={false} seat={p}>
        <Actor c={c} who="aman" pose="think" x={190} y={516} h={356} />
        <Actor c={c} who="qianpo" pose="invite" x={1492} y={742} h={380} />
        {p && LAYERS.map(l => { const q = POOLS[l.id]; return <Tag key={l.id} x={q.x + q.w / 2 + (l.id === 'top' ? 80 : 0)} y={q.y - q.h - 44} size={40} color={who[l.id] === 'aman' ? C.zhusha : C.mo}>{NAME[who[l.id]]}</Tag> })}
      </Works></Cam> },
    },
    {
      kind: 'shot', id: 'year', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .5 }, sfx: 'drop' }, { at: { line: 0, f: .7 }, sfx: 'water' }, { at: { line: 1, dt: -.1 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'pick', cases: {
        top: [Y1, { who: 'husan', text: '我的水呢？我的水呢！', style: 'frantic' }, { who: 'aman', text: '我这潭，满的！', style: 'gloating' }],
        mid: [Y1, { who: 'husan', text: '我的水呢？我的水呢！', style: 'frantic' }, { who: 'aman', text: '我也少了三成……', style: 'dismayed' }],
        bot: [Y1, { who: 'aman', text: '水呢？我的水呢！', style: 'frantic' }, { who: 'husan', text: '嘿，我还剩七成！', style: 'smug' }],
      }, fallback: [] },
      scene: c => { const who = seats(c.vars.pick), out = c.at(0, .45), f0 = c.at(0, .66), got = track(c.t, [[f0, 0], [c.at(1) - .1, N - Y1BAD, E.lin]]), me = LAYERS.find(l => who[l.id] === 'aman')!.id, near = { top: [400, 400, 1.35], mid: [860, 455, 1.28], bot: [1290, 540, 1.5] } as const
        const a = near.bot, b = c.vars.pick === 'bot' ? near.mid : near[me]
        return <Cam c={c} path={[[0, 1040, 230, 1.5], [f0, 1040, 230, 1.5], [f0 + .9, 800, 450, 1], [c.at(1) - .1, 800, 450, 1], [c.at(1) + .6, ...a], [c.at(2) - .05, ...a], [c.at(2) + .55, ...b]]}>
          <Works c={c} bad={Y1BAD} got={got} who={who} off={i => RANK[i] < Y1BAD ? ramp(c.t, out + RANK[i] * .13, out + RANK[i] * .13 + .2) : 0} />
          {c.t < f0 + .6 && <T x={1290} y={345} size={52} halo color={C.zhusha} o={ramp(c.t, out, out + .3)}>{`黄了 ${Math.min(Y1BAD, Math.max(0, Math.floor((c.t - out) / .13)))} 家`}</T>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'boast', enter: 'fade', cues: [{ at: { line: 1, dt: 0 }, sfx: 'pluck' }],
      lines: { by: 'pick', cases: {
        top: [{ who: 'aman', text: '坏借条变成好票，坏账没啦！', style: 'triumphant' }, { who: 'laozhou', text: '没了？在他俩脚底下呢。', style: 'bone dry' }],
        mid: [{ who: 'azhou', text: '坏借条变成好票，坏账没啦！', style: 'triumphant' }, { who: 'aman', text: '没了？在我俩脚底下呢！', style: 'indignant' }],
        bot: [{ who: 'azhou', text: '坏借条变成好票，坏账没啦！', style: 'triumphant' }, { who: 'aman', text: '没了？在我俩脚底下呢！', style: 'indignant' }],
      }, fallback: [] },
      scene: c => { const p = c.vars.pick, who = seats(p), big = who.top, t1 = c.at(1), foot = ramp(c.t, t1 + .2, t1 + .8), sad = (w: Who) => (w === 'aman' ? 'shock' : w === 'husan' ? 'panic' : 'muse') as never
        // 左边得意的人；右边两口潭，一口浅了三成，一口见底，坏账就在他们脚底下
        const pit = (l: typeof TOP, x: number, y: number) => { const v = 1 - share(Y1BAD, l), h = 230, w = 270; return <g key={l.id} transform={`translate(${x} ${y})`}><rect x={-w / 2} y={-h} width={w} height={h} fill="#2b2117" opacity=".72" /><Actor c={c} who={who[l.id]} pose={sad(who[l.id])} face="L" x={0} y={-6} h={480} />
          {v > 0 && <><path d={`M${wave(-w / 2, w, -h * v, c.t)}L${w / 2} 0L${-w / 2} 0Z`} fill={water} opacity=".93" /><path d={`M${wave(-w / 2, w, -h * v, c.t)}`} fill="none" stroke={C.nijin} strokeWidth="5" /></>}
          <path d={`M${-w / 2 - 28} ${-h - 24}H${-w / 2}V0H${w / 2}V${-h - 24}H${w / 2 + 28}V32H${-w / 2 - 28}Z`} fill="#8c7352" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" />
          {foot > 0 && <Tag x={0} y={-52} size={42} color={C.zhusha} o={foot}>{`坏账 ${fmt(hit(Y1BAD, l) * EACH, 0)}`}</Tag>}</g> }
        return <Cam c={c} path={[[0, 620, 430, 1.16], [t1 - .1, 640, 430, 1.18], [t1 + .6, 820, 450, 1.02]]}><Backdrop set="river" soft={1} dim={.12} />
          <Actor c={c} who={big} pose={(big === 'aman' ? 'cheer' : 'hail') as never} x={p === 'top' ? 230 : 380} y={1130} h={960} shadow={false} />
          {p === 'top' && <Actor c={c} who="laozhou" pose="sigh" x={650} y={1130} h={920} shadow={false} />}
          {pit(MID, 1040, 640)}{pit(BOT, 1402, 720)}
        </Cam> },
    },
    {
      kind: 'dial', id: 'bad', min: 0, max: 40, step: 1, start: 8, auto: 20, show: '坏 {} 家', bands: [{ max: 14, id: 'under' }, { max: 16, id: 'edge' }, { max: 40, id: 'over' }],
      lines: [{ who: 'laozhou', text: '再多坏几家呢？你拨拨看，拨到上票也开始缺水。', style: 'inviting' }],
      prompt: '坏几家，上票才开始缺水？找到那条线',
      scene: c => { const v = +c.vars.bad; return <Cam c={c} path={[[0, 800, 450, 1]]}><Works c={c} bad={v} who={seats(c.vars.pick)} flowing={false}><T x={330} y={96} size={74} halo color={v ? C.zhusha : C.mo}>{`坏 ${v} 家`}</T></Works></Cam> },
    },
    {
      kind: 'shot', id: 'line', enter: 'cut', cues: [{ at: { line: 0, dt: .2 }, sfx: 'wood' }],
      lines: { by: 'bad', cases: {
        under: [{ who: 'laozhou', text: '还差点。过了十五家，上票才缺水。' }], edge: [{ who: 'laozhou', text: '就是这儿。下头替它垫了十五家。', style: 'approving' }], over: [{ who: 'laozhou', text: '过了。下头只替它垫十五家。' }],
      }, fallback: [] },
      scene: c => { const v = Math.round(lerp(+c.vars.bad, 15, ramp(c.t, .3, 1.2))), k = ramp(c.t, c.at(0, .5), c.at(0, .85)); return <Cam c={c} path={[[0, 800, 450, 1]]}><Works c={c} bad={v} who={seats(c.vars.pick)} flowing={false}><T x={330} y={96} size={74} halo color={C.zhusha}>{`坏 ${v} 家`}</T>
        {k > 0 && <><Ring x={905} y={552} rx={214} ry={116} p={k} /><Ring x={1282} y={646} rx={160} ry={104} p={ramp(c.t, c.at(0, .65), c.at(0, 1))} /></>}</Works></Cam> },
    },
    {
      kind: 'choose', id: 'bet', auto: 'same',
      lines: [{ who: 'laozhou', text: '往后每年新放一百家，十年共坏五十家。年年坏几家，还是攒到一年坏，上票怕哪种？', style: 'posing a riddle' }],
      prompt: '每年新放 100 家，十年共坏 50 家。上票最怕哪种坏法？',
      options: [{ id: 'drip', text: '年年坏几家' }, { id: 'burst', text: '攒到一年坏' }, { id: 'same', text: '总数一样，都一样' }],
      scene: c => { const p = String(c.vars.bet), up = p === 'drip' || p === 'same', dn = p === 'burst' || p === 'same'; return <Cam c={c} path={[[0, 800, 440, 1.02]]}><Backdrop set="silk" />
        <Panels p={[ramp(c.t, c.at(0, .22), c.at(0, .44), E.lin) * 10, ramp(c.t, c.at(0, .48), c.at(0, .72), E.lin) * 10]} />
        {up && <Ring x={92} y={222} rx={62} ry={118} w={9} />}{dn && <Ring x={92} y={524} rx={62} ry={118} w={9} />}
        <Actor c={c} who="laozhou" pose="write" x={1405} y={1130} h={960} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'flood', enter: 'ink', pad: .5, cues: [{ at: .1, sfx: 'water', gain: .8 }, { at: { line: 0, f: .7 }, sfx: 'drum' }, { at: { line: 1, dt: 0 }, sfx: 'drum', gain: .8 }],
      lines: [{ who: 'narrator', text: '第十年夏天，大水进了后街。' }, { who: 'husan', text: '一排一排地灭！', style: 'horrified' }],
      scene: c => { const k = ramp(c.t, c.at(0, .45), c.at(1, .9), E.io), y = lerp(690, 372, k), row = 118, top = 118, end = c.at(1, .9)
        return <Cam c={c} path={[[0, 800, 440, 1.12], [end, 800, 450, 1]]}><Backdrop set="river" dim={.62} shade="#071824" />
          <Street x={90} y={top} w={1420} row={row} off={i => { const r = Math.floor(i / 25), line = top + (r + .7) * row; return r < 2 ? 0 : clamp((line + 26 + sway(i, 16, 7) - y) / 40) }} />
          <path d={`M${wave(-40, 1700, y, c.t * 1.4, 10, 40)}L1660 940L-40 940Z`} fill="#1d4f60" opacity=".76" /><path d={`M${wave(-40, 1700, y, c.t * 1.4, 10, 40)}`} fill="none" stroke="#cfe6dc" strokeWidth="6" opacity=".8" />
          {[0, 1, 2, 3].map(i => <path key={i} d={`M${wave(-40, 1700, y + 50 + i * 62, c.t + i, 7, 30)}`} fill="none" stroke="#8fc7c9" strokeWidth="3" opacity={.35 - i * .06} />)}
          <Actor c={c} who="husan" pose="panic" x={1290} y={lerp(1010, 1100, 0)} h={620} shadow={false} o={ramp(c.t, c.at(1) - .3, c.at(1))} />
          <Rain t={c.t} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'drain', enter: 'cut', pad: 1, cues: [{ at: { line: 0, dt: -.1 }, sfx: 'gong', gain: .6 }],
      lead: 2.2,
      lines: { by: 'pick', cases: {
        top: [{ who: 'aman', text: '我的上票，也缺水了？', style: 'stunned' }, L50], mid: [{ who: 'azhou', text: '我的上票，也缺水了？', style: 'stunned' }, L50], bot: [{ who: 'azhou', text: '我的上票，也缺水了？', style: 'stunned' }, L50],
      }, fallback: [] },
      scene: c => { const got = track(c.t, [[.3, 0], [2, N - FLOOD, E.lin]]); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0) - .1, 800, 450, 1], [c.at(0) + .7, 470, 390, 1.36], [c.at(1), 470, 390, 1.36], [c.at(1) + .9, 800, 450, 1]]}>
        <Works c={c} bad={FLOOD} got={got} who={seats(c.vars.pick)} dark={.42} off={i => +(i >= 50)}><Rain t={c.t} o={.6} /></Works></Cam> },
    },
    {
      kind: 'shot', id: 'tally', enter: 'fade', pad: 1.4, cues: [{ at: { line: 1, f: .5 }, sfx: 'coins', gain: .5 }],
      lines: { by: 'bet', cases: { drip: tally('年年坏几家？那是下票的苦。'), burst: tally('押对了。'), same: tally('总数一样，挨打的不一样。') }, fallback: [] },
      scene: c => { const tint = ramp(c.t, c.at(0, .1), c.at(0, .9)), fall = ramp(c.t, c.at(1, .1), c.at(1, .7)), eq = ramp(c.t, c.at(1, .72), c.at(1, .85)); return <Cam c={c} path={[[0, 760, 440, 1.02], [c.at(1, .1), 760, 440, 1.02], [c.at(1, .7), 1010, 400, 1.3]]}><Backdrop set="silk" />
        <Panels tint={tint} fall={fall} />
        {eq > 0 && <g opacity={eq}><T x={1238} y={386} size={36} anchor="start" color={C.zhusha}>一样高，都是 50 家</T></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'carry', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .62 }, sfx: 'whoosh' }, { at: { line: 0, f: .95 }, sfx: 'drum', gain: .9 }],
      lines: [{ who: 'narrator', text: '切几刀，坏账都不会少。只是换了人扛。' }],
      scene: c => { const who = seats(c.vars.pick), mv = ramp(c.t, c.at(0, .58), c.at(0, .95), E.io), X = { bot: 400, mid: 800, top: 1200 }, U = 6.6, base = 372
        // 头上顶的是坏账：先是「年年坏」的分法，再滑成「一年坏」的分法，一共五十，一块不多一块不少
        const load = (l: typeof TOP) => lerp(borne(DRIP, l), borne(BURST, l), mv)
        return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Backdrop set="market" soft={.7} dim={.16} />
          {LAYERS.map(l => { const w = who[l.id], n = load(l), heavy = n > 20; return <g key={l.id}><Actor c={c} who={w} pose={(w === 'aman' ? (heavy ? 'shock' : n > 6 ? 'doubt' : 'cheer') : w === 'husan' ? (heavy ? 'panic' : 'hype') : heavy ? 'oops' : 'muse') as never} x={X[l.id]} y={852} h={450} />
            {Array.from({ length: Math.ceil(n) }, (_, i) => { const e = clamp(n - i), ww = 210; return <path key={i} d={`M${X[l.id] - ww / 2 + (hash(i, l.a) - .5) * 12} ${base - (i + e) * U}h${ww}v${U - 1}h${-ww}Z`} fill={i % 2 ? '#e0c890' : '#c9aa6c'} stroke="#7d5f33" strokeWidth=".8" opacity={e} /> })}
            <T x={X[l.id] + 124} y={base - 8} size={46} anchor="start" halo color={l.color}>{l.name}</T><T x={X[l.id] + 124} y={base - 62} size={64} anchor="start" halo color={heavy ? C.zhusha : C.mo}>{fmt(n, 0)}</T></g> })}
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2.2, cues: [{ at: { line: 1, dt: 0 }, sfx: 'pluck' }, { at: { line: 1, f: 1, dt: .3 }, sfx: 'stamp' }],
      lines: [
        { who: 'husan', text: '下票利钱这么厚，疼也值！婆婆，给我来一张！', style: 'eager, out of breath' },
        { who: 'qianpo', text: '这回下票我自己留着。我放的债，我先尝。', style: 'calm, final' },
      ],
      scene: c => { const q = { x: 1080, y: 850, h: 690 }, [hx, hy] = spot('qianpo', 'invite', 'hand', q), t1 = c.at(1), end = c.at(1, 1)
        return <Cam c={c} path={[[0, 760, 450, 1.02], [t1 - .1, 760, 450, 1.04], [t1 + .9, 960, 400, 1.32], [c.dur, 960, 400, 1.36]]}><Backdrop set="bank" />
          <Actor c={c} who="husan" pose={[[0, 'hype'], [end + .3, 'panic']]} face="R" x={[[0, -260], [1.3, 470, E.out]]} y={852} h={690} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [t1, 'invite']]} {...q}>{c.t > t1 && <><Slip x={hx - 30} y={hy - 96} h={250} rot={-8} size={54} top={.13} cols={[{ text: '下票', color: C.zheshi }]} /><Seal c={c} at={end + .2} x={hx - 22} y={hy - 26} text="自留" size={74} /></>}</Actor>
        </Cam> },
    },
  ],
}
export default film

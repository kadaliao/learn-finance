import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Coin, CoinRain, E, Fade, Layer, PEOPLE, Pile, Prop, Shadow, Stack, Stroke, T, Tag, Umbrella, arc, clamp, fmt, hash, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line, type Num, type Pt } from '../../kit/index.ts'
import type { ActorProps } from '../../kit/actor.tsx'
import { artInfo, artUrl } from '../../kit/stage.tsx'

// 数字取自课文例题：100 元借来卖掉 1000 股，值 60，每股押 50，维持保证金 30%，中途涨到 150，一年后跌到 60
const P0 = 100, V = 60, N = 1000, M = 50, KEEP = .3, PEAK = 150, MORE = 20, WAN = 10000
/** 每股押 m 元，涨过这个价就得添钱 */
const line = (m: number) => (P0 + m) / (1 + KEEP)
/** 在 p 元买回来还，一共赔多少（赚是负的） */
const lose = (p: number) => (p - P0) * N
const CUT = line(M), CUT2 = line(M + MORE), NEED = PEAK * (1 + KEEP) - P0 // 115.38 / 130.77 / 95
const two = (p: number) => fmt(p, 2), yuan = (v: number) => fmt(v, 0)

/* —— 天上那把伞：多高就是多少钱 —— */
const GROUND = 780, Yp = (p: number) => 566 - (p - V) * 5, UH = 156, UX = 800
/** 绳子有多长：价在 100 时，人刚好站在地上 */
const HU = 305, BELT = .61 * PEOPLE.husan.tall, ROPE = GROUND - BELT * HU - Yp(P0)
const feet = (p: number) => Math.min(GROUND, Yp(p) + ROPE + BELT * HU)

/** 往上扇的风：从六十一直顶到伞底下。这一截就是「气」 */
function Air({ c, x, top, bottom, w = 190, o = 1 }: { c: FrameCtx; x: number; top: number; bottom: number; w?: number; o?: number }) {
  const id = useId(), H = bottom - top; if (H < 8) return null
  return <g opacity={o}><radialGradient id={id}><stop offset="0" stopColor="#f6f8ea" stopOpacity=".72" /><stop offset=".55" stopColor="#f6f8ea" stopOpacity=".4" /><stop offset="1" stopColor="#f6f8ea" stopOpacity="0" /></radialGradient><ellipse cx={x} cy={(top + bottom) / 2} rx={w * .62} ry={H * .62} fill={`url(#${id})`} />
    {Array.from({ length: 11 }, (_, i) => { const q = ((c.t * .38 + i / 11) % 1), y = bottom - q * H, k = (20 + 18 * hash(i, 5)) / 30, d = i % 2 ? 1 : -1
      return <path key={i} transform={`translate(${x + (hash(i, 3) - .5) * w * .66 + Math.sin(q * 5 + i) * 10} ${y}) scale(${k * d} ${k})`} d="M-30 26C-4 30 18 16 16 -4C14 -22 -10 -22 -10 -6C-10 4 2 6 5 -2" fill="none" stroke="#fdfdf2" strokeWidth={5.5 / k} strokeLinecap="round" opacity={Math.sin(q * Math.PI) * .95} /> })}</g>
}
const SLEEVES = [C.shiqing, C.zheshi, C.shilv, '#7d4a6b', C.touqing, '#a4793a', '#4d7a5a']
/** 一只举着扇子的手。扇子取自胡三那张立绘 */
function Fan({ c, x, y, h = 190, i, flip, hard = 1 }: { c: FrameCtx; x: number; y: number; h?: number; i: number; flip?: boolean; hard?: number }) {
  const a = artInfo('cast/husan-a'), k = h / 236, rot = Math.sin(c.t * (5.4 + hash(i, 1) * 1.6) + i * 1.9) * 15 * hard
  return <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1) rotate(${rot})`}>
    <path d={`M${-h * .1} ${-h * .05}L${h * .12} ${-h * .05}L${h * .44} ${h * 1.7}H${-h * .3}Z`} fill={SLEEVES[i % SLEEVES.length]} stroke={C.mo} strokeWidth="3" /><path d={`M${-h * .1} ${-h * .05}L${h * .12} ${-h * .05}L${h * .15} ${h * .1}L${-h * .12} ${h * .1}Z`} fill="#efe2c4" stroke={C.mo} strokeWidth="2.5" />
    <svg x={-78 * k} y={-236 * k} width={272 * k} height={236 * k} viewBox={`0 0 272 ${236}`}><image href={artUrl('cast/husan-a')} width={a.w} height={a.h} /></svg></g>
}
const CROWD: [number, number, number, boolean][] = [[70, 812, 190, false], [215, 850, 214, false], [360, 806, 178, false], [1262, 814, 182, true], [1405, 850, 214, true], [1548, 806, 190, true]]
const Crowd = ({ c, hard = 1, dy = 0 }: { c: FrameCtx; hard?: number; dy?: number }) => <g transform={`translate(0 ${dy})`}>{CROWD.map(([x, y, h, f], i) => <Fan key={i} c={c} x={x} y={y} h={h} i={i} flip={f} hard={hard} />)}</g>

/** 量高低的竹竿 */
function Pole({ x = 1180, marks }: { x?: number; marks: [number, string, string?][] }) {
  return <g><Shadow x={x} y={GROUND + 4} rx={34} /><rect x={x - 9} y="70" width="18" height={GROUND - 66} rx="6" fill="#a9843f" stroke={C.zhe} strokeWidth="3" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${x - 11} ${130 + i * 78}h22`} stroke={C.zhe} strokeWidth="4" />)}
    {marks.map(([p, s, col]) => <g key={s}><path d={`M${x - 26} ${Yp(p)}h52`} stroke={col ?? C.mo} strokeWidth="8" strokeLinecap="round" /><T x={x + 40} y={Yp(p) + 16} size={46} anchor="start" halo color={col}>{s}</T></g>)}</g>
}
const sag = (a: Pt, b: Pt, d: number): Pt[] => arc(a, b, d)
const Rope = ({ a, b, d = .02, w = 7, o }: { a: Pt; b: Pt; d?: number; w?: number; o?: number }) => <g opacity={o}><Stroke pts={sag(a, b, d)} w={w + 4} color={C.zhe} taper={.02} /><Stroke pts={sag(a, b, d)} w={w} color="#e6cf9a" taper={.02} seed={3} /></g>

interface SkyProps { c: FrameCtx; p: number; /** 胡三还拴着 */ tied?: boolean; pose?: 'hype' | 'panic' | readonly (readonly [number, 'hype' | 'panic'])[]; limit?: number; marks?: [number, string, string?][]; hard?: number; children?: ReactNode; big?: boolean; air?: number }
/** 集市上空：伞、气、绳子和被吊着的人，全由价钱 p 决定 */
function Sky({ c, p, tied = true, pose = 'hype', limit, marks = [[60, '60'], [100, '100']], hard = 1, big = true, air = 1, children }: SkyProps) {
  const fy = feet(p), off = GROUND - fy, sw = sway(c.t, Math.min(26, off * .22), 2.6), ux = UX + sway(c.t, 7, 3.7), uy = Yp(p) + sway(c.t, 4, 2.9), belt: Pt = [UX + sw * .5 + 6, fy - BELT * HU + sway(c.t, 4, 2.9) * +(off > 1)]
  return <><Backdrop set="market" />{marks.length > 0 && <Pole marks={marks} />}
    <Air c={c} x={UX} top={uy - 20} bottom={Yp(V) + 40} w={330} o={air} />
    {limit !== undefined && <><path d={`M560 ${Yp(limit)}H1154`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="18 12" /><path d={`M1154 ${Yp(limit)}h52`} stroke={C.zhusha} strokeWidth="9" /><T x={690} y={Yp(limit) + 56} size={46} anchor="end" halo color={C.zhusha}>{`${two(limit)} 添钱`}</T></>}
    <Umbrella x={ux} y={uy} h={UH} red rot={sway(c.t, 3, 3.3)} />
    {tied && <><Shadow x={UX} y={GROUND + 2} rx={86} o={.42 * (1 - clamp(off / 600))} /><Rope a={[ux, uy - 6]} b={belt} d={off > 1 ? .01 : .06} /><Actor c={c} who="husan" pose={pose} x={UX + sw} y={fy} h={HU} tilt={sw * .28} shadow={false} /></>}
    <Crowd c={c} hard={hard} />
    {big && <BigNum v={p} x={ux - 170} y={uy - UH * .52} size={92} anchor="end" fmt={v => fmt(v, v % 1 > .004 && v % 1 < .996 ? 1 : 0)} unit="元" color={C.zhusha} />}
    {children}</>
}

const liftLines = (first: string): Line[] => [
  { who: 'narrator', text: first },
  { who: 'husan', text: '哎？哎哎哎！', style: 'yelping as he is lifted off the ground' },
  { who: 'qianpo', text: '一百一十五块三毛八，过线了。', style: 'calling up from below, businesslike' },
  { who: 'husan', text: '它明明只值六十！', style: 'indignant, dangling in midair' },
]

const film: Film = {
  id: 'bubbles', title: '飞天伞', music: 'xing',
  logline: '满城的人都在扇风，只有胡三说太贵了。这回，他看对了。',
  poster: { beat: 'bet', t: 1.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'whoosh', gain: .5 }], pad: .8,
      lines: [
        { who: 'aman', text: '对门的飞天伞，一股都涨到一百了！', style: 'amazed, looking up' },
        { who: 'husan', text: '太贵了。这个价，要跌。', style: 'suddenly serious', rest: .4 },
        { who: 'aman', text: '你？你也会嫌贵？', style: 'incredulous, laughing' },
        { who: 'husan', text: '我买在最高，买过八回。最高长什么样，我最熟！', style: 'dignified, wounded pride' },
      ],
      scene: c => { const p = track(c.t, [[0, 84], [c.at(0, .95), P0, E.out]]); return <Cam c={c} path={[[0, 800, 300, 1.7], [c.at(0, .7), 800, 290, 1.6], [c.at(1) - .05, 800, 450, 1], [c.at(3), 800, 450, 1], [c.at(3) + .8, 930, 480, 1.25]]}>
        <Sky c={c} p={p} tied={false} marks={[]} big={false} />{c.t < c.at(1) && <BigNum v={p} x={800} y={Yp(p) - UH - 34} size={84} unit="元" color={C.zhusha} />}
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2) - .1, 'doubt']]} x={520} y={850} h={560} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(3) - .1, 'hype']]} x={1080} y={850} h={560} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'worth', enter: 'fade', cues: [{ at: { line: 0, f: .55 }, sfx: 'wood', gain: .5 }, { at: { line: 2, f: .1 }, sfx: 'whoosh', gain: .5 }], pad: .9,
      lines: [
        { who: 'aman', text: '我拆开看过，就是把伞。那铺子，大约值六十。', style: 'professional, matter-of-fact' },
        { who: 'husan', text: '往上这四十呢？', style: 'curious', rest: .3 },
        { who: 'aman', text: '全是扇出来的风。', style: 'dry' },
      ],
      scene: c => { const up = ramp(c.t, c.at(1, .1), c.at(1, .9)), p = lerp(V, P0, up), Y = (v: number) => 690 - (v - V) * 7.2, a = ramp(c.t, c.at(0, .6), c.at(0, .8)), b = ramp(c.t, c.at(2, .1), c.at(2, .5)); return <Cam c={c} path={[[0, 800, 450, 1.06], [c.at(1), 800, 450, 1.06], [c.at(1) + .8, 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.22} />
        <path d={`M650 ${Y(V)}H1240`} stroke={C.nijin} strokeWidth="7" opacity={a} /><path d={`M650 ${Y(p)}H1240`} stroke={C.zhusha} strokeWidth="7" opacity={up} />
        <Air c={c} x={900} top={Y(p)} bottom={Y(V)} w={300} />
        <Umbrella x={900} y={Y(p) + 12} h={360} red open={ramp(c.t, .1, .7)} rot={sway(c.t, 2, 4)} />
        <T x={1270} y={Y(V) + 22} size={64} anchor="start" color="#f7e6b6" o={a}>伞 60</T><T x={1270} y={Y(P0) + 22} size={64} anchor="start" color="#ffb7a3" o={up}>100</T>
        <T x={1270} y={(Y(V) + Y(P0)) / 2 + 22} size={64} anchor="start" color="#fdfdf2" o={b}>风 40</T>{b > 0 && <Stroke pts={[[1250, Y(P0) + 26], [1232, Y(P0) + 40], [1232, Y(V) - 40], [1250, Y(V) - 26]]} w={7} color="#fdfdf2" p={b} />}
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, 'shock']]} x={330} y={1130} h={1010} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'short', enter: 'fade', cues: [{ at: { line: 0, f: .3 }, sfx: 'wood', gain: .5 }, { at: { line: 0, f: .52 }, sfx: 'coins', gain: .6 }, { at: { line: 1, f: .22 }, sfx: 'coins', gain: .6 }], pad: 1,
      lines: [
        { who: 'husan', text: '婆婆，借我一千股，我先卖掉。等跌了，再买来还你！', style: 'eager, scheming' },
        { who: 'qianpo', text: '行，押五万。涨过一百一十五块三毛八，要么添钱，要么我替你买回来。', style: 'brisk, laying down terms' },
      ],
      scene: c => { const s = ramp(c.t, c.at(0, .5), c.at(0, .62)), m = ramp(c.t, c.at(1, .16), c.at(1, .3)), k = ramp(c.t, c.at(1, .34), c.at(1, .46)); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 445, 1.05]]}><Backdrop set="bank" />
        <Actor c={c} who="husan" face="R" pose={[[0, 'whisper'], [c.at(1, .3), 'smug']]} x={330} y={850} h={640} />
        <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh']]} x={1330} y={850} h={640} />
        <g transform={`translate(${lerp(1160, 700, ramp(c.t, c.at(0, .16), c.at(0, .36)))} 0)`} opacity={ramp(c.t, c.at(0, .12), c.at(0, .2)) * (1 - s)}><Shares x={0} y={770} /></g>
        {s > 0 && <><Pile x={700} y={778} n={P0 * N / WAN * s} w={104} per={5} cols={2} /><Tag x={700} y={612} size={38} o={s}>卖股得 10 万</Tag></>}
        {m > 0 && <><Pile x={980} y={778} n={M * N / WAN * m} w={104} per={5} cols={1} /><Tag x={980} y={612} size={38} o={m}>押金 5 万</Tag></>}
        {k > 0 && <g opacity={k}><T x={840} y={190} size={46} halo>涨过这个价，要添钱</T><BigNum v={CUT} x={840} y={316} size={120} fmt={two} unit="元" color={C.zhusha} /></g>}
      </Cam> },
    },
    {
      kind: 'guess', id: 'bet', enter: 'scroll', min: -50000, max: 50000, step: 1000, start: 0, auto: 40000, truth: -Math.round(lose(CUT)), show: '{} 元', bands: [{ max: -1000, id: 'loss' }, { max: 0, id: 'even' }, { max: 50000, id: 'gain' }],
      lines: [{ who: 'narrator', text: '先告诉你结局：一年以后，它真跌到了六十。', rest: .5 }, { who: 'narrator', text: '胡三这一趟，是赚，是赔？' }],
      prompt: '100 元借来卖掉 1,000 股，一年后跌到 60。胡三赚赔多少？',
      scene: c => { const v = +c.vars.bet, k = ramp(c.t, c.at(0, .5), c.at(0, .9)) * (1 - ramp(c.t, c.at(1), c.at(1, .3))); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 430, 1.05]]}>
        <Sky c={c} p={P0} big={false}>{k > 0 && <g opacity={k * .75}><Umbrella x={980} y={lerp(Yp(P0), Yp(V), k)} h={UH} red rot={8} open={1 - k * .5} /></g>}
          {c.since(1) > 0 && <><T x={470} y={228} size={46} halo>{v > 0 ? '你猜他赚' : v < 0 ? '你猜他赔' : '不赚不赔'}</T><BigNum v={Math.abs(v)} x={470} y={340} size={104} unit="元" color={v > 0 ? C.shilv : v < 0 ? C.zhusha : C.mo} /></>}</Sky>
      </Cam> },
    },
    {
      kind: 'shot', id: 'lift', enter: 'cut', cues: [{ at: { line: 0, f: .7 }, sfx: 'whoosh', gain: .7 }, { at: { line: 2 }, sfx: 'gong', gain: .5 }],
      lines: { by: 'bet', cases: { gain: liftLines('按说该赚四万。可是跌之前，它先涨。'), even: liftLines('没那么太平。跌之前，它先涨。'), loss: liftLines('你闻出来了。跌之前，它先涨。') }, fallback: [] },
      scene: c => { const p = track(c.t, [[c.at(0, .55), P0], [c.at(1, .9), 111], [c.at(2, .4), CUT]]); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1], [c.at(2), 800, 470, 1.12], [c.at(3) - .1, 800, 470, 1.12], [c.at(3) + .4, 800, 470, 1.55, E.out]]}>
        <Sky c={c} p={p} pose={[[0, 'hype'], [c.at(1), 'panic']]} limit={c.t > c.at(2) - .3 ? CUT : undefined} hard={1.5} marks={[[60, '60'], [100, '100']]} big={c.t < c.at(3)}><Granny c={c} x={[[c.at(1), -200], [c.at(2) - .1, 420, E.out]]} /></Sky>
      </Cam> },
    },
    {
      kind: 'choose', id: 'call', enter: 'fade', auto: 'cut',
      lines: [{ who: 'qianpo', text: '添钱，还是认赔？', style: 'calm, final' }],
      prompt: '真跌到 60，他能赚 4 万。眼下怎么办？',
      options: [{ id: 'add', text: '再添两万，接着拽' }, { id: 'cut', text: '认赔，松手' }],
      scene: c => { const v = String(c.vars.call), x = 850 + sway(c.t, 16, 2.6), y = 630 + sway(c.t, 8, 2.9); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="market" soft={.85} />
        <Rope a={[870, -20]} b={[x + 6, y - BELT * 520]} w={10} />
        <Actor c={c} who="husan" pose="panic" x={x} y={y} h={520} tilt={sway(c.t, 6, 2.6)} shadow={false} />
        <Actor c={c} who="qianpo" face="R" pose={v === 'cut' ? 'invite' : 'weigh'} x={350} y={1190} h={940} shadow={false} />
        <T x={1290} y={210} size={44} halo>{v === 'add' ? '断绳价抬到' : v ? '现在松手' : '涨过线了'}</T><BigNum v={v === 'add' ? CUT2 : CUT} x={1290} y={316} size={98} fmt={two} unit="元" color={C.zhusha} />{v === 'add' ? <T x={1290} y={392} size={44} halo>再涨过去还得添</T> : v && <T x={1290} y={392} size={44} halo>{`赔 ${yuan(lose(CUT))}`}</T>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'drop', enter: 'cut', pad: 1.1,
      cues: v => v.call === 'add' ? [{ at: { line: 0, f: .2 }, sfx: 'coins', gain: .7 }, { at: { line: 1 }, sfx: 'whoosh', gain: .7 }, { at: { line: 2, dt: -.15 }, sfx: 'drum', gain: 1 }] : [{ at: { line: 0, f: .7 }, sfx: 'pluck', gain: .8 }, { at: { line: 1, dt: -.15 }, sfx: 'drum', gain: 1 }],
      lines: { by: 'call', cases: {
        cut: [{ who: 'qianpo', text: '照现在的价，替你买回来还了。', style: 'matter-of-fact' }, { who: 'husan', text: '一万五千三百八十五，没了……', style: 'dazed, flat on the ground' }],
        add: [{ who: 'husan', text: '添！我就不信它不跌！', style: 'defiant' }, { who: 'qianpo', text: '一百三十块七毛七，又过线了。', style: 'calling up, unhurried' }, { who: 'husan', text: '三万零七百六十九，没了……', style: 'dazed, flat on the ground' }],
      }, fallback: [] },
      scene: c => {
        const add = c.vars.call === 'add', last = add ? 2 : 1, snap = c.at(last) - .75, land = c.at(last) - .15, top = add ? CUT2 : CUT, p = add ? track(c.t, [[c.at(0, .5), CUT], [c.at(1, .5), CUT2]]) : CUT, q = ramp(c.t, snap, land, E.in), y = lerp(feet(top), GROUND, q), cut = c.t > snap, up = cut ? ramp(c.t, snap, snap + 1.6, E.out) * 9 : 0, k = ramp(c.t, land, land + .5)
        return <Cam c={c} path={[[0, 800, 430, 1.2], [snap, 800, 430, add ? 1.05 : 1.2], [land, 800, 520, 1.25], [c.dur, 800, 540, 1.3]]}>
          <Sky c={c} p={p + up} tied={!cut} pose="panic" limit={cut ? undefined : p > CUT + .5 ? CUT2 : CUT} hard={1.4} marks={[[60, '60'], [100, '100']]} big={!cut}><Granny c={c} x={420} pose={add ? 'weigh' : [[0, 'weigh'], [snap - .1, 'invite']]} /></Sky>
          {add && c.t < c.at(1) && <CoinRain c={c} from={.4} x={800} y={GROUND} n={14} spread={260} d={.8} w={44} />}
          {cut && <><Rope a={[UX, Yp(p + up) - 6]} b={[UX + sway(c.t, 30, 1.6), Yp(p + up) + ROPE * .7]} d={.2} /><Shadow x={UX} y={GROUND + 2} rx={86} o={.34 * q} /><Actor c={c} who="husan" pose={[[0, 'panic'], [land + .35, 'broke']]} x={UX} y={y} h={HU} tilt={(1 - k) * q * -7} shadow={false} /><Dust c={c} at={land} x={UX} y={GROUND} /></>}
          {k > 0 && <g opacity={k}><T x={1010} y={470} size={40} halo>赔了</T><BigNum v={lose(top) * ramp(c.t, land, land + .8, E.out)} x={1010} y={556} size={82} unit="元" color={C.zhusha} /></g>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'squeeze', enter: 'fade', pad: 1.2,
      cues: [.36, .52, .66, .8].map((f, i) => ({ at: { line: 0, f }, sfx: 'pluck' as const, gain: .5 + i * .1 })),
      lines: [
        { who: 'narrator', text: '还股得先买股。这一买，又把价往上顶。旁边的绳子，跟着一根根断。', rest: .5 },
        { who: 'narrator', text: '一百五。最该拽它的时候，谁也拽不起了。' },
      ],
      scene: c => <Squeeze c={c} />,
    },
    {
      kind: 'dial', id: 'margin', min: 5, max: 15, step: .5, start: 5, auto: 9.5, show: '{} 万元', bands: [{ max: 9, id: 'snap' }, { max: 15, id: 'hold' }],
      lines: [{ who: 'narrator', text: '要扛过这一百五，他当初得押多少？' }],
      prompt: '胡三押多少，绳子才不断？',
      scene: c => <Hold c={c} />,
    },
    {
      kind: 'shot', id: 'after', enter: 'cut', pad: 1, cues: v => [{ at: .1, sfx: v['margin.band'] === 'hold' ? 'wood' : 'pluck', gain: .8 }],
      lines: { by: 'margin', cases: {
        snap: [{ who: 'laozhou', text: '还是断。得押九万五。' }, { who: 'laozhou', text: '可事先谁知道，顶在一百五？', style: 'wry' }],
        hold: [{ who: 'laozhou', text: '扛住了。九万五起步，就为挣四万。' }, { who: 'laozhou', text: '可事先谁知道，顶在一百五？', style: 'wry' }],
      }, fallback: [] },
      scene: c => <Hold c={c} done />,
    },
    {
      kind: 'shot', id: 'year', enter: 'ink', cues: [{ at: 1.55, sfx: 'drum', gain: .8 }], lead: 2, pad: .9,
      lines: [
        { who: 'husan', text: '看见没有！六十！我说什么来着！', style: 'triumphant, ecstatic' },
        { who: 'aman', text: '你说对了。', style: 'gentle', rest: .6 },
        { who: 'husan', text: '……我说对了。', style: 'deflating, very small voice' },
      ],
      scene: c => { const q = ramp(c.t, .7, 1.55, E.in), y = lerp(-60, 740, q), pop = c.t > c.at(2) - .1; return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(2) + .3, 950, 490, 1.24]]}><Backdrop set="shop" />
        <Fade c={c} to={c.at(1)}><T x={330} y={130} size={60} halo>一年后</T></Fade>
        <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1), 'think']]} x={420} y={850} h={600} />
        <Actor c={c} who="husan" pose={pop ? 'broke' : 'hype'} x={1230} y={850} h={580} />
        <Prop name="umbrella-shut" x={770} y={y} h={250} rot={c.t < 1.55 ? 180 : 0} o={c.t < 1.55 ? 1 : 0} anchor="center" />{c.t >= 1.55 && <Prop name="umbrella-shut" x={760} y={782} h={270} rot={82 + 6 * (1 - ramp(c.t, 1.55, 1.9, E.drop))} anchor="center" />}
        <Dust c={c} at={1.55} x={760} y={800} />
        {c.t > 1.7 && <Fade c={c} from={1.7} to={c.at(2)}><BigNum v={V} x={760} y={700} size={130} unit="元" color={C.shiqing} /></Fade>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'cut', pad: 1.6, cues: [{ at: .1, sfx: 'whoosh', gain: .6 }],
      lines: [
        { who: 'aman', text: '哎，那边又飞起来一把。', style: 'looking up, delighted' },
        { who: 'husan', text: '别告诉我它值多少！', style: 'panicked, covering his ears' },
      ],
      scene: c => <End c={c} />,
    },
  ],
}

/** 站在底下收押金的钱婆婆 */
const Granny = ({ c, x, pose = 'weigh' }: { c: FrameCtx; x: Num; pose?: ActorProps<'qianpo'>['pose'] }) => <Actor c={c} who="qianpo" face="R" pose={pose} x={x} y={826} h={400} />
/** 一沓股票 */
const Shares = ({ x, y }: { x: number; y: number }) => <g>{Array.from({ length: 5 }, (_, i) => <g key={i} transform={`translate(${x + (hash(i, 2) - .5) * 10} ${y - i * 15})`}><rect x="-84" y="-18" width="168" height="26" rx="3" fill="#ecd9ae" stroke={C.zhe} strokeWidth="3" /><path d="M-84 -18h34v26h-34z" fill={C.zhusha} stroke={C.zhe} strokeWidth="3" /></g>)}<T x={x} y={y - 100} size={40} halo>1,000 股</T></g>
/** 落地扬起的灰 */
const Dust = ({ c, at, x, y }: { c: FrameCtx; at: number; x: number; y: number }) => { const q = (c.t - at) / .9; return q <= 0 || q >= 1 ? null : <g fill="#e8d6ae" opacity={(1 - q) * .8}>{Array.from({ length: 10 }, (_, i) => { const s = i % 2 ? 1 : -1, d = 40 + hash(i, 4) * 130; return <circle key={i} cx={x + s * d * E.out(q)} cy={y - 6 - hash(i, 6) * 46 * Math.sin(q * Math.PI * .8)} r={10 + 16 * q * hash(i, 8)} /> })}</g> }

/** 轧空：四根绳子一根根断，断一根，伞窜一截 */
const OTHERS = [-430, -240, 250, 440]
/** 另外几个借了股来卖的人 */
function Puller({ c, i, ...r }: { c: FrameCtx; i: number; x: number; y: number; tilt: number }) {
  const q = { c, h: 210, shadow: false, ...r } as const
  return i % 3 === 0 ? <Actor who="nong" pose="wait" face={i ? 'L' : 'R'} {...q} /> : i === 1 ? <Actor who="sao" pose="gossip" face="R" {...q} /> : <Actor who="sheng" pose="peer" face="L" {...q} />
}
function Squeeze({ c }: { c: FrameCtx }) {
  const at = [.36, .52, .66, .8].map(f => c.at(0, f)), p0 = c.vars.call === 'add' ? CUT2 : CUT, jump = (PEAK - p0) / OTHERS.length
  const p = track(c.t, [[0, p0], ...at.flatMap((t, i): [number, number, ((x: number) => number)?][] => [[t, p0 + jump * i], [t + .4, p0 + jump * (i + 1), E.back]])]), Y = (v: number) => 600 - (v - P0) * 5.3, uy = Y(p) + sway(c.t, 5, 2.7), k = ramp(c.t, c.at(1), c.at(1) + .4)
  return <Cam c={c} path={[[0, 800, 500, 1.12], [c.at(0, .9), 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur, 800, 430, 1.05]]}><Backdrop scene="gu" pan={.2} depth={1} />
    <Air c={c} x={800} top={uy - 10} bottom={760} w={330} />
    {OTHERS.map((dx, i) => { const cut = c.t - at[i], x = 800 + dx, y = Math.min(812, 800 - (p - p0) * 5.3 * .8), q = clamp(cut / .55); return <g key={i}>
      {cut < 0 ? <Rope a={[800, uy - 8]} b={[x, y - 104]} d={dx > 0 ? -.05 : .05} w={6} /> : <Rope a={[800, uy - 8]} b={[800 + dx * .32 + sway(c.t, 16, 1.4, i), uy + 120 + 20 * i]} d={dx > 0 ? -.2 : .2} w={6} />}
      <Shadow x={x} y={cut < 0 ? 822 : 774} rx={52} /><Puller c={c} i={i} x={x} y={cut < 0 ? y : lerp(y, 768, E.in(q))} tilt={cut < 0 ? sway(c.t, 7, 1.8, i) : (dx > 0 ? 78 : -78) * q} /><Dust c={c} at={at[i] + .5} x={x} y={774} /></g> })}
    <Umbrella x={800} y={uy} h={245} red rot={sway(c.t, 3, 3)} />
    <BigNum v={p} x={1010} y={uy - 120} size={110 + 24 * k} anchor="start" unit="元" color={C.zhusha} />
  </Cam>
}
/** 押得多，绳子断得晚。脚边的钱箱就是押金 */
function Hold({ c, done }: { c: FrameCtx; done?: boolean }) {
  const m = +c.vars.margin, lim = line(m * WAN / N), ok = lim >= PEAK - 1e-9, q = done && !ok ? ramp(c.t, .1, .6, E.in) : 0, X = 640, Y = (v: number) => 610 - (v - P0) * 6.9, uy = Y(PEAK) + sway(c.t, 4, 3), H = 370, foot = 690, belt = foot - BELT * H, br = Y(Math.min(lim, 172)), col = ok ? C.shilv : C.zhusha
  return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, done ? 1.04 : 1]]}><Backdrop set="silk" />
    <path d="M90 706H1510" stroke={C.mo} strokeWidth="6" />
    <Actor c={c} who="laozhou" pose={done ? 'sigh' : 'abacus'} face="R" x={250} y={880} h={640} shadow={false} />
    {q <= 0 ? <Rope a={[X, uy]} b={[X + 6, belt]} d={.01} w={ok ? 10 : 6} /> : <><Rope a={[X, uy - 90 * q]} b={[X + 24 + sway(c.t, 20, 1.5), uy + 90 - 70 * q]} d={.12} w={6} /><Rope a={[X + 60 * q, belt - 200 + 130 * q]} b={[X + 6, belt]} d={.25} w={6} /></>}
    <Pile x={X} y={724} n={m} w={124} per={2} cols={5} /><Actor c={c} who="husan" pose={ok ? 'smug' : 'panic'} x={X} y={foot} h={H} shadow={false} />
    <Umbrella x={X} y={uy + 12 - 90 * q} h={182} red rot={sway(c.t, 3, 3) + 9 * q} />
    <path d={`M800 ${Y(PEAK)}H980`} stroke={C.mo} strokeWidth="7" /><T x={1000} y={Y(PEAK) + 17} size={50} anchor="start">最高 150</T>
    <path d={`M800 ${Y(P0)}H980`} stroke={C.mo2} strokeWidth="5" strokeDasharray="12 10" /><T x={1000} y={Y(P0) + 17} size={46} anchor="start" color={C.mo2}>100 卖出</T>
    <path d={`M890 ${Y(P0)}V${br}`} stroke={col} strokeWidth="26" opacity=".8" /><path d={`M850 ${br}h80`} stroke={col} strokeWidth="11" strokeLinecap="round" />
    <T x={1340} y={372} size={44}>{ok ? '涨到这儿才断' : '涨到这儿就断'}</T><BigNum v={lim} x={1340} y={496} size={112} fmt={two} unit="元" color={col} />
  </Cam>
}
/** 又飞起来一把。胡三不听 */
function End({ c }: { c: FrameCtx }) {
  const y = track(c.t, [[0, 640], [c.dur, 330, E.out]])
  return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={.5} />
    <Layer depth={.8}><Umbrella x={310} y={y} h={170} rot={sway(c.t, 4, 3)} /><Air c={c} x={310} top={y} bottom={700} w={150} /></Layer>
    <Actor c={c} who="aman" face="L" pose="point" x={690} y={1130} h={980} shadow={false} />
    <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1), 'panic']]} x={1220} y={1130} h={980} shadow={false} />
  </Cam>
}
export default film

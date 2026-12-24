import { Actor, Arrow, Backdrop, BigNum, C, Cam, CoinRain, E, Pile, Prop, Shadow, Stack, T, Tag, Umbrella, clamp, fmt, lerp, pulse, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Stone, wave } from './_hai.tsx'

// 课文例题：二十斤米、剃四回头。一枚铜钱代表 10 元
const RICE = 20, CUT = 4, R0 = 3, R1 = 3.3, H0 = 30, H1 = 36, UMB = 50
const OLD = RICE * R0 + CUT * H0, NEW = RICE * R1 + CUT * H1, UP = (NEW / OLD - 1) * 100 // 180 → 210，16.67%
const n0 = (v: number) => fmt(v, 0), p1 = (v: number) => fmt(v, Math.abs(v - Math.round(v)) < .05 ? 0 : 1)

/* —— 港口剖面 —— 水的面积是花出去的钱，港的宽是货，水有多高就是价钱：高 = 钱 ÷ 货 */
const FLOOR = 630, L0 = 190, W0 = 940, D0 = 230
interface HarbourP { c: FrameCtx; /** 钱，去年是 1 */ m?: number; /** 货，去年是 1 */ y?: number; /** 单独把米船顶起来多少 */ hop?: number; tide?: number; mark?: boolean; names?: boolean; kids?: boolean }
const level = (m: number, y: number) => FLOOR - D0 * m / y
function PriceBoat({ x, y, w = 210, name, price, hot }: { x: number; y: number; w?: number; name: string; price: string; hot?: boolean }) {
  const s = w / 210
  return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M4 -20V-236" stroke="#4a2614" strokeWidth="9" /><path d="M-72 -58Q-88 -140 -60 -222Q8 -240 78 -214Q92 -136 76 -54Q0 -40 -72 -58Z" fill={hot ? '#e9b9a0' : '#ecdcb2'} stroke={C.zhe} strokeWidth="4" />{[0, 1, 2].map(i => <path key={i} d={`M${-76 + i * 3} ${-102 - i * 42}Q0 ${-90 - i * 44} ${84 - i * 2} ${-98 - i * 42}`} stroke={C.zhe} strokeWidth="2.6" fill="none" opacity=".4" />)}
    <T x={2} y={-150} size={48}>{name}</T><T x={2} y={-84} size={54} color={hot ? C.zhusha : C.mo}>{price}</T>
    <Prop name="skiff" x={0} y={24} w={236} /></g>
}
function Harbour({ c, m = 1, y = 1, hop = 0, tide = 0, mark = true, names, kids = true }: HarbourP) {
  const x0 = L0, x1 = L0 + W0 * y, top = level(m, y), P = m / y, lift = (i: number) => (i === 0 ? hop : 0) + Math.sin(c.t * 1.7 + i * 2) * 4
  return <><g transform="translate(0 -250) scale(1 1)"><Backdrop set="river" soft={.35} depth={1} /></g>
    {kids && [['米', R0], ['伞', UMB], ['剃头', H0]].map(([n, v], i) => { const bx = lerp(x0, x1, [.17, .5, .83][i]), pr = (v as number) * P * (i === 0 ? 1 + hop / 230 : 1); return <PriceBoat key={i} x={bx} y={top - lift(i)} name={n as string} price={i === 0 ? fmt(pr, 1) : n0(pr)} hot={pr > (v as number) * 1.02} /> })}
    <path d={`M${wave(x0, x1, top, c.t)}L${x1} ${FLOOR}H${x0}Z`} fill="#2c7a86" opacity=".9" />
    {hop > 4 && <path d={`M${x0 + 30} ${top}Q${lerp(x0, x1, .17)} ${top - hop * 2} ${lerp(x0, x1, .33)} ${top + 4}Z`} fill="#2c7a86" stroke={C.nijin} strokeWidth="5" />}
    {Array.from({ length: 6 }, (_, i) => top + 34 + i * 40).filter(q => q < FLOOR - 14).map((q, i) => <path key={i} d={`M${wave(x0 + 16 + i * 14, x1 - 24 - i * 18, q, c.t + i, 2.6)}`} fill="none" stroke="#cfe6dc" strokeWidth="2.6" opacity={.3 - i * .04} />)}
    <path d={`M${wave(x0, x1, top, c.t)}`} fill="none" stroke={C.nijin} strokeWidth="6" />
    <Stone x={-400} y={330} w={400 + x0} h={FLOOR - 330} seed={2} /><Stone x={x1} y={330} w={2100 - x1} h={FLOOR - 330} seed={5} /><Stone x={-400} y={FLOOR} w={2400} h={500} seed={9} />
    <path d={`M-400 330H${x0}V${FLOOR}H${x1}V330H2000`} fill="none" stroke={C.zhe} strokeWidth="6" />
    <path d={`M-400 318H${x0 + 14}v16H-400ZM${x1 - 14} 318H2000v16H${x1 - 14}Z`} fill="#c2ab7d" stroke={C.zhe} strokeWidth="3" />
    {mark && <g><path d={`M${x0} ${level(1, 1)}H${x1}`} stroke="#f6e6c8" strokeWidth="4" strokeDasharray="16 12" opacity=".85" /><Tag x={x0 - 98} y={level(1, 1)} size={36}>去年</Tag></g>}
    {names && <><T x={(x0 + x1) / 2} y={FLOOR - 44} size={44} color="#f6e6c8">水，是花出去的钱</T></>}
    {tide > 0 && <g opacity={tide}><path d={`M${x1 - 46} ${level(1, 1) - 4}V${top + 26}`} stroke={C.zhusha} strokeWidth="10" /><path d={`M${x1 - 66} ${top + 34}l20 -30l20 30Z`} fill={C.zhusha} /></g>}</>
}

/* —— 三个人的圈 —— */
const RING = [{ id: 'aman', who: 'aman', pose: 'doubt', name: '伞', x: 800, y: 430, face: 'R' }, { id: 'azhou', who: 'azhou', pose: 'muse', name: '米', x: 1220, y: 720, face: 'L' }, { id: 'husan', who: 'husan', pose: 'smug', name: '剃头', x: 380, y: 720, face: 'R' }] as const
/** 一把剃头用的大剪子 */
const Shears = ({ x, y, s = 1, open = .5 }: { x: number; y: number; s?: number; open?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{[1, -1].map(k => <g key={k} transform={`scale(${k} 1) rotate(${8 + open * 14})`}><path d="M-6 -6Q-8 -50 0 -74Q9 -46 7 -4Z" fill="#c9cfcd" stroke={C.mo} strokeWidth="3" /><path d="M2 -4Q-30 14 -22 40Q-8 56 4 40Q8 20 2 -4Z" fill="none" stroke="#5a3318" strokeWidth="8" /></g>)}<circle r="6" fill={C.nijin} stroke={C.mo} strokeWidth="2.5" /></g>
/** p 0..3：从谁开始，指头走了几段 */
function Ring3({ c, first = 0, p = 0, hot }: { c: FrameCtx; first?: number; p?: number; hot?: string }) {
  const A: [[number, number], [number, number], number][] = [[[950, 250], [1190, 380], -.28], [[1080, 640], [530, 640], -.12], [[330, 380], [640, 250], -.28]]
  return <>{RING.map((r, i) => { const k = hot === r.id ? 1 : 0, h = 350 + k * 30; return <g key={r.id} opacity={hot && !k ? .78 : 1}><ellipse cx={r.x} cy={r.y + 2} rx={150} ry={28} fill={k ? C.zhusha : '#8a6a3a'} opacity={k ? .5 : .28} />{i === 0 ? <Prop name="umbrella-red" x={r.x - 128} y={r.y - 6} h={210} rot={-14} /> : i === 1 ? <><Prop name="sack" x={r.x + 118} y={r.y} h={150} /><Prop name="sack" x={r.x + 196} y={r.y + 8} h={128} flip /></> : <Shears x={r.x - 170} y={r.y - 70} s={1.5} />}<Actor c={c} who={r.who} pose={r.pose as never} face={r.face} x={r.x} y={r.y} h={h} /><Tag x={r.x + (i === 0 ? 130 : i === 1 ? 160 : -170)} y={r.y - (i ? 215 : 60)} size={44} color={k ? C.zhusha : C.mo}>{r.name}</Tag></g> })}
    {A.map(([a, b, bend], i) => { const q = clamp(p - (i - first + 3) % 3); return q > 0 && <Arrow key={i} from={a} to={b} bend={bend} p={q} w={12} /> })}</>
}

/* —— 一篮子 —— 七包，一包三十元 */
const UNIT = 30, FULL = NEW / UNIT, HAVE = OLD / UNIT
function Basket({ x, y, w = 330, n = FULL, flip = 1, slots = FULL }: { x: number; y: number; w?: number; n?: number; flip?: number; slots?: number }) {
  const seat: [number, number][] = [[-88, -128], [0, -138], [88, -128], [-108, -92], [-36, -86], [36, -86], [108, -92]], s = w / 330, col = ['#e8d9b0', '#d9c08a', '#e8d9b0', '#c98d5a', '#e8d9b0', '#d9c08a', '#c98d5a']
  return <g transform={`translate(${x} ${y}) scale(${s})`}><Shadow x={0} y={0} rx={150} /><g transform={`scale(${flip} 1)`}><path d="M-128 -96Q0 -330 128 -96" fill="none" stroke="#6b4320" strokeWidth="15" /><path d="M-128 -96Q0 -330 128 -96" fill="none" stroke="#c49a55" strokeWidth="8" strokeDasharray="12 7" />
    <ellipse cx="0" cy="-96" rx="152" ry="40" fill="#4a2c14" />
    {seat.slice(0, slots).map(([sx, sy], i) => { const k = clamp(n - i); return k <= 0 ? null : <g key={i} transform={`translate(${sx} ${sy + (1 - k) * -90})`} opacity={k}><path d="M-42 30Q-50 -18 -14 -32L-8 -44H8L14 -32Q50 -18 42 30Z" fill={col[i]} stroke={C.zhe} strokeWidth="3.4" /><path d="M-16 -31Q0 -25 16 -31" stroke={C.zhusha} strokeWidth="6" fill="none" /></g> })}
    <path d="M-154 -98Q0 -44 154 -98L122 -12Q0 16 -122 -12Z" fill="#b98a4a" stroke={C.zhe} strokeWidth="4" />{[0, 1, 2].map(i => <path key={i} d={`M${-146 + i * 10} ${-74 + i * 24}Q0 ${-24 + i * 20} ${146 - i * 10} ${-74 + i * 24}`} stroke="#6b4320" strokeWidth="5" fill="none" strokeDasharray="20 9" opacity=".75" />)}{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-128 + i * 32} -76L${-104 + i * 26} -4`} stroke="#6b4320" strokeWidth="3" opacity=".5" />)}</g></g>
}
/** 逛集市的两本账：左去年右今年。n0 n1 是数到第几枚 */
function Bills({ c, y0 = 1, y1 = 1, num = true }: { c: FrameCtx; y0?: number; y1?: number; num?: boolean }) {
  const one = (x: number, r: number, h: number, k: number, label: string, hot?: boolean) => k > 0 && <g opacity={clamp(k * 3)}><T x={x} y={186} size={48} halo>{label}</T>
    <Stack x={x - 110} y={612} n={RICE * r / 10 * clamp(k * 1.6)} w={150} seed={x} /><g>{[0, 1].map(i => <Stack key={i} x={x + 70 + i * 154} y={612} n={CUT * h / 20 * clamp(k * 1.6 - .5)} w={150} seed={x + i} />)}</g>
    <Tag x={x - 110} y={666} size={38}>{`米 ${n0(RICE * r)}`}</Tag><Tag x={x + 147} y={666} size={38}>{`剃头 ${n0(CUT * h)}`}</Tag>
    {num && k > .7 && <T x={x + 20} y={310} size={104} halo color={hot ? C.zhusha : C.mo}>{n0(RICE * r + CUT * h)}</T>}</g>
  void c; return <>{one(440, R0, H0, y0, '去年这一篮')}{one(1120, R1, H1, y1, '今年这一篮', true)}</>
}
const LOW: Line[] = [{ who: 'laozhou', text: '两样一平均，十五？没这么算的。', style: 'dry, enjoying it' }]
const tell = (first: Line[]): Line[] => [...first, { who: 'laozhou', text: '一百八，变成二百一。多了六分之一。', style: 'counting on fingers' }, { who: 'narrator', text: '这篮钱，剃头占了一大半。谁占得多，就听谁的。' }]

const film: Film = {
  id: 'inflation', title: '谁先涨的', music: 'xing',
  logline: '米怪剃头贵，剃头怪伞贵，伞怪米贵。三个人吵了一圈，没人先涨。',
  poster: { beat: 'who', t: 2.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, dt: -.15 }, sfx: 'whoosh', gain: .4 }, { at: { line: 2, dt: -.15 }, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'aman', text: '你的米，怎么又涨价了？', style: 'indignant, calling across the market' },
        { who: 'azhou', text: '怪胡三呀！剃个头，都要三十六了！', style: 'pointing the finger, loud' },
        { who: 'husan', text: '那得怪阿满！我摊上那把遮阳伞，贵成什么样了！', style: 'outraged, theatrical' },
        { who: 'aman', text: '那还不是因为，米贵！', style: 'snapping back, then hearing herself' },
      ],
      scene: c => { const a = c.at(1) - .1, b = c.at(2) - .1, d = c.at(3) - .1; return <Cam c={c} path={[[0, 400, 430, 1.45], [a, 400, 430, 1.45], [a + .35, 830, 420, 1.45], [b, 830, 420, 1.45], [b + .35, 1210, 430, 1.45], [d, 1210, 430, 1.45], [d + .5, 800, 450, 1.02]]}>
        <Backdrop set="market" />
        <Actor c={c} who="aman" pose={[[0, 'point'], [d, 'shock'], [c.at(3, .8), 'doubt']]} x={380} y={852} h={640} />
        <Prop name="sack" x={690} y={842} h={170} /><Prop name="sack" x={760} y={856} h={150} flip />
        <Actor c={c} who="azhou" pose={[[0, 'carry'], [a, 'oops'], [b, 'muse']]} x={860} y={852} h={620} face={[[0, 'L'], [a, 'R'], [d, 'L']]} />
        <Umbrella x={1490} y={850} h={330} stand={330} /><Actor c={c} who="husan" pose={[[0, 'smug'], [b, 'hype'], [d, 'panic']]} x={1270} y={856} h={640} />
        <Tag x={1490} y={600} size={38}>胡三剃头</Tag><Tag x={705} y={650} size={38}>米</Tag>
      </Cam> },
    },
    {
      kind: 'choose', id: 'who', enter: 'fade', auto: 'azhou',
      lines: [{ who: 'laozhou', text: '都别嚷。到底是谁，先涨的？', style: 'patient, amused' }],
      prompt: '到底是谁先涨的？', options: [{ id: 'aman', text: '阿满的伞' }, { id: 'azhou', text: '阿舟的米' }, { id: 'husan', text: '胡三的剃头' }],
      scene: c => <><Backdrop set="market" soft={.85} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#e9d6a8" opacity=".5" /><Ring3 c={c} hot={String(c.vars.who) || undefined} p={String(c.vars.who) ? 0 : ramp(c.t, .3, 1.6, E.lin) * 3} /></>,
    },
    {
      kind: 'shot', id: 'ring', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .3 }, sfx: 'pluck', gain: .5 }, { at: { line: 0, f: .92 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'who', cases: {
        aman: round('伞先涨？伞贵，因为米贵。米贵，因为剃头贵。剃头贵……又因为伞贵。'),
        azhou: round('米先涨？米贵，因为剃头贵。剃头贵，因为伞贵。伞贵……又因为米贵。'),
        husan: round('剃头先涨？剃头贵，因为伞贵。伞贵，因为米贵。米贵……又因为剃头贵。'),
      }, fallback: [] },
      // 箭头：谁贵，怪谁。伞怪米、米怪剃头、剃头怪伞
      scene: c => { const v = String(c.vars.who || 'aman'), first = v === 'aman' ? 0 : v === 'azhou' ? 1 : 2, p = track(c.t, [[c.at(0, .2), 0], [c.at(0, .98), 3, E.lin]]), i = Math.min(2, Math.floor(p)); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur, 800, 440, 1.05]]}><Backdrop set="market" soft={.85} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#e9d6a8" opacity=".5" /><Ring3 c={c} first={first} p={p} hot={c.t < c.at(1) ? RING[(first + (p >= 2.98 ? 0 : i)) % 3].id : undefined} />
        {c.t > c.at(1) - .1 && <T x={800} y={590} size={84} halo color={C.zhusha} o={ramp(c.t, c.at(1) - .1, c.at(1) + .3)}>没有头</T>}</Cam> },
    },
    {
      kind: 'shot', id: 'tide', enter: 'ink', pad: .6, cues: [{ at: { line: 1, f: .1 }, sfx: 'water', gain: .7 }, { at: { line: 2, f: .1 }, sfx: 'water', gain: .8 }],
      lines: [
        { who: 'narrator', text: '把价钱写在帆上，看看这港船。' },
        { who: 'narrator', text: '米船自己蹿一下，那是浪，只能叫米贵。' },
        { who: 'narrator', text: '满港的船一起高，才是潮。这才叫通胀。', style: 'a quiet reveal' },
      ],
      scene: c => { const hop = 62 * (ramp(c.t, c.at(1, .1), c.at(1, .35), E.out) - ramp(c.t, c.at(1, .75), c.at(1, 1))), m = 1 + .22 * ramp(c.t, c.at(2, .08), c.at(2, .62)); return <Cam c={c} path={[[0, 660, 420, 1.12], [c.at(1), 520, 420, 1.26], [c.at(1, .9), 520, 420, 1.26], [c.at(2, .3), 760, 430, 1.02]]}><Harbour c={c} hop={hop} m={m} tide={ramp(c.t, c.at(2, .3), c.at(2, .5))} /></Cam> },
    },
    {
      kind: 'dial', id: 'pour', min: 0, max: 40, step: 5, start: 0, auto: 20, show: '多放 {}%', bands: [{ max: 0, id: 'none' }, { max: 40, id: 'some' }],
      lines: [{ who: 'narrator', text: '水，就是大家手里花出去的钱。货还是那么多，你来往港里放水。' }],
      prompt: '往港里多放多少钱？', cues: [{ at: { line: 0, f: .6 }, sfx: 'water', gain: .4 }],
      scene: c => <Cam c={c} path={[[0, 760, 430, 1.02]]}><Harbour c={c} m={1 + +c.vars.pour / 100} names tide={+c.vars.pour > 0 ? 1 : 0} /></Cam>,
    },
    {
      kind: 'shot', id: 'goods', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .5 }, { at: { line: 2, f: .35 }, sfx: 'wood', gain: .5 }],
      lines: { by: 'pour', cases: {
        none: goods('一滴不放，价钱一文不动。', '货要是多了，港宽了，水还往下落。'),
        some: goods('钱多了几成，价钱就跟着高几成。'),
      }, fallback: [] },
      scene: c => { const m = 1 + +c.vars.pour / 100, a = c.at(1), b = c.at(2), y = track(c.t, [[a, 1], [c.at(1, .7), Math.max(m, 1.2), E.io], [b, Math.max(m, 1.2)], [c.at(2, .55), .84, E.io]]); return <Cam c={c} path={[[0, 760, 430, 1.02], [a, 760, 430, 1.02], [a + 1, 830, 430, 1]]}><Harbour c={c} m={m} y={y} tide={m / y > 1.02 ? 1 : 0} />
        {c.t > a && <g opacity={ramp(c.t, a, a + .4)}><path d={`M${L0 + 14} ${FLOOR - 40}H${L0 + W0 * y - 14}`} stroke="#f6e6c8" strokeWidth="6" /><path d={`M${L0 + 34} ${FLOOR - 56}l-24 16l24 16M${L0 + W0 * y - 34} ${FLOOR - 56}l24 16l-24 16`} fill="none" stroke="#f6e6c8" strokeWidth="6" /><Tag x={L0 + W0 * y / 2} y={FLOOR - 40} size={40}>{y > 1.02 ? '货多了，港宽了' : y < .98 ? '货少了，港窄了' : '港宽，就是货多'}</Tag></g>}</Cam> },
    },
    {
      kind: 'shot', id: 'bury', enter: 'scroll', pad: .5, cues: [{ at: { line: 1, dt: -.3 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .9 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '还有一样。钱不花，就不算水。', style: 'raising a finger' },
        { who: 'husan', text: '我去年埋了一百八！谁也别想涨我的！', style: 'gloating, hugging his secret' },
      ],
      scene: c => { const a = c.at(1); return <Cam c={c} path={[[0, 1040, 430, 1.3], [a - .2, 1040, 430, 1.3], [a + .6, 640, 480, 1.18]]}><Backdrop set="market" soft={.7} />
        <g transform="translate(0 -76)"><ellipse cx={420} cy={806} rx={190} ry={44} fill="#2e1a0c" stroke={C.zhe} strokeWidth="5" />{c.t > a - .3 && <Pile x={420} y={706} n={OLD / 10} w={44} per={6} cols={3} />}<Prop name="jar" x={420} y={880} h={200} /><path d="M228 800Q250 852 420 854Q590 852 612 800Q700 836 640 930H200Q150 836 228 800Z" fill="#8a5a2b" stroke={C.zhe} strokeWidth="4" /><path d="M620 770Q700 690 790 776Q850 850 740 868Q620 860 620 770Z" fill="#9a6a38" stroke={C.zhe} strokeWidth="4" />
        <CoinRain c={c} from={a - .5} x={420} y={700} n={7} w={40} spread={80} d={.5} /></g>
        <Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1, .3), 'smug']]} x={860} y={862} h={660} /><Actor c={c} who="laozhou" pose="wait" x={1270} y={862} h={640} /></Cam> },
    },
    {
      kind: 'shot', id: 'shop', enter: 'fade', cues: [{ at: { line: 1, f: .3 }, sfx: 'coin', gain: .5 }, { at: { line: 2, f: .3 }, sfx: 'coin', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '涨了多少？拎着去年的篮子，照样再买一回。' },
        { who: 'laozhou', text: '二十斤米，三块涨到三块三。' },
        { who: 'laozhou', text: '头剃四回，一回三十涨到三十六。' },
      ],
      scene: c => { const row = (y: number, i: number, name: string, a: string, b: string, up: string) => { const k = ramp(c.t, c.at(i), c.at(i, .35)), q = ramp(c.t, c.at(i, .55), c.at(i, .8)); return <g opacity={k} transform={`translate(${(1 - k) * 40} 0)`}><T x={640} y={y} size={56} halo anchor="start">{name}</T><T x={1000} y={y} size={72} halo>{a}</T><g opacity={q}><Arrow from={[1070, y - 26]} to={[1180, y - 26]} w={9} p={q} /><T x={1262} y={y} size={84} halo color={C.zhusha}>{b}</T><Tag x={1430} y={y - 26} size={38} color={C.zhusha}>{up}</Tag></g></g> }
        return <Cam c={c} path={[[0, 800, 450, 1.05], [2, 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.12} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'abacus']]} face="R" x={300} y={1130} h={960} shadow={false} /><Basket x={1010} y={690} w={300} n={ramp(c.t, c.at(0, .4), c.at(0, 1)) * FULL} />
          {row(230, 1, '米，一斤', n0(R0), fmt(R1, 1), `贵 ${n0((R1 / R0 - 1) * 100)}%`)}{row(370, 2, '剃头，一回', n0(H0), n0(H1), `贵 ${n0((H1 / H0 - 1) * 100)}%`)}</Cam> },
    },
    {
      kind: 'guess', id: 'cpi', min: 0, max: 30, step: 1, start: 0, auto: 15, truth: UP, show: '贵了 {}%', bands: [{ max: 15, id: 'low' }, { max: 18, id: 'near' }, { max: 30, id: 'high' }],
      lines: [{ who: 'laozhou', text: '一样贵一成，一样贵两成。这一篮，贵了几成？', style: 'inviting a bet' }],
      prompt: '米贵 10%，剃头贵 20%。这一篮贵了多少？',
      scene: c => { const v = +c.vars.cpi; return <><Backdrop set="study" soft={.9} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".42" /><Bills c={c} y0={1} y1={0} /><g opacity=".9"><T x={1120} y={186} size={48} halo>今年这一篮</T><BigNum v={OLD * (1 + v / 100)} x={1130} y={310} size={104} fmt={q => `${n0(q)}？`} color={C.zhusha} /><rect x={930} y={612 - OLD * (1 + v / 100)} width={430} height={OLD * (1 + v / 100)} fill={C.zhusha} opacity=".16" stroke={C.zhusha} strokeWidth="4" strokeDasharray="14 10" /></g></> },
    },
    {
      kind: 'shot', id: 'tell', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .45 }, sfx: 'coins', gain: .6 }, { at: { line: 1, f: .85 }, sfx: 'stamp', gain: .6 }],
      lines: { by: 'cpi', cases: { low: tell(LOW), near: tell([{ who: 'laozhou', text: '哟，会算账！', style: 'surprised, pleased' }]), high: tell([{ who: 'laozhou', text: '没那么凶，别慌。', style: 'soothing, dry' }]) }, fallback: tell(LOW) },
      scene: c => { const a = c.at(1, .4), b = c.at(1, .8), d = c.at(2); return <Cam c={c} path={[[0, 800, 450, 1], [d, 800, 450, 1], [d + 1, 800, 430, 1.04]]}><Backdrop set="study" soft={.9} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".42" /><Bills c={c} y0={1} y1={ramp(c.t, a, a + 1.3, E.lin)} />
        {c.t < a && <Tag x={1130} y={400} size={40} color={C.shiqing}>{`你猜 ${c.vars.cpi}%`}</Tag>}
        {c.t > b && <g opacity={ramp(c.t, b, b + .3)}><T x={790} y={248} size={44} halo color={C.zhusha}>贵了</T><T x={790} y={330} size={84} halo color={C.zhusha}>{`${fmt(UP, 1)}%`}</T></g>}
        {c.t > d && [440, 1120].map(x => <rect key={x} x={x - 14} y={440} width={322} height={184} rx={12} fill="none" stroke={C.shiqing} strokeWidth="8" opacity={ramp(c.t, d + .2, d + .6) * (.7 + .3 * pulse(c.t, d + 1, .8))} />)}</Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2.4, cues: [{ at: .4, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .95 }, sfx: 'pluck', gain: .5 }, { at: { line: 2, dt: -.5 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'husan', text: '一百八，一块没少！去年正好一篮！', style: 'triumphant, slapping it down' },
        { who: 'aman', text: '钱是没少。篮子缺了一角。', style: 'deadpan' },
        { who: 'husan', text: '……这么放，就不缺了。', style: 'small dignified voice after a pause' },
      ],
      scene: c => { const a = c.at(0, .5), t2 = c.at(2) - .45, f = c.t < t2 ? 1 : 1 - 2 * ramp(c.t, t2, t2 + .5), sc = Math.abs(f) < .05 ? .05 : f; return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 800, 450, 1.05], [c.at(1, .7), 800, 520, 1.5], [c.at(2, .6), 800, 520, 1.5], [c.dur - .6, 860, 460, 1.1]]}><Backdrop set="market" />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point'], [c.at(2, .9), 'cheer']]} x={420} y={852} h={630} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1, .8), 'broke'], [t2, 'smug']]} x={1180} y={856} h={640} />
        <Prop name="chest" x={800} y={868} w={330} shadow /><g transform={`rotate(${sway(c.t, .5, 3)} 800 700)`}><Basket x={800} y={682} w={330} n={ramp(c.t, .5, a + .6, E.lin) * HAVE} flip={sc} /></g></Cam> },
    },
  ],
}
function round(s: string): Line[] { return [{ who: 'narrator', text: s, style: 'counting round the circle, amused' }, { who: 'laozhou', text: '转回来了。谁也不是头。', style: 'dry' }] }
function goods(first: string, wide = '货也跟着多，港宽了，水又落回来。'): Line[] { return [{ who: 'narrator', text: first }, { who: 'narrator', text: wide }, { who: 'narrator', text: '反过来，货少了，港一窄，一滴水没添，照样涨。', style: 'a small surprise' }] }


export default film

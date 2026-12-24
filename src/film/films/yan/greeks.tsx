import type { ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, Coin, E, Fade, Pile, Stroke, T, clamp, fmt, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import type { Vars } from '../../types.ts'
import { signed, tone } from './_yan.tsx'
import { normCdf } from '../../../lib/fmt.ts'

// 卖出 1,000 股平价看涨：股价 100、约定价 100、一年、利率 5%、波动 20%
const Q = 1000, K = 100, R = .05, VOL = .2, DAY = 1 / 365
const d1 = (s: number, t = 1) => (Math.log(s / K) + (R + VOL * VOL / 2) * t) / (VOL * Math.sqrt(t))
const price = (s: number, t = 1) => s * normCdf(d1(s, t)) - K * Math.exp(-R * t) * normCdf(d1(s, t) - VOL * Math.sqrt(t))
const need = (s: number) => Math.round(Q * normCdf(d1(s))) // 100 → 637；105 → 724
const P0 = price(100), N0 = need(100), N1 = need(105), UP = 105, TOP = 110, CUT = 500
const DRUG = Q * (price(UP) - P0), GOODS = N0 * 5, HOLD = GOODS - DRUG // 3,407、3,185、−222
const SWING = -(N1 - N0) * 5, FLIP = CUT * 5 - Q * (price(TOP) - price(UP)) // 加货后跌回：−435；减货后再涨到 110
const THETA = Q * (P0 - price(100, 1 - DAY)), INTEREST = (N0 * 100 - Q * P0) * R / 365, NIGHT = THETA - INTEREST // 17.6 − 7.3 = 10.3
const leak = (x: number) => Q * (price(100 + x) - P0) - Q * normCdf(d1(100)) * x // 白天动 x 元，板子歪出来的亏空
const yuan = (v: number) => fmt(v, 0)

/** 甲板上的跷跷板。n 是右边压了多少股，s 是股价；(0,y) 是甲板面 */
function Seesaw({ c, n, s, y = 760, x = 800, kick = 0 }: { c: FrameCtx; n: number; s: number; y?: number; x?: number; kick?: number }) {
  const gap = n / Q - normCdf(d1(s)), a = clamp(gap * 62, -13, 13) + kick + sway(c.t, .5, 3.1), bales = n / 50
  return <g transform={`translate(${x} ${y})`}><ellipse cx="0" cy="4" rx="110" ry="12" fill="#1a1008" opacity=".3" /><path d="M-76 0L-20 -118H20L76 0Z" fill="#8a5a34" stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /><path d="M-48 -30H48M-36 -62H36" stroke={C.zhe} strokeWidth="4" opacity=".5" />
    <g transform={`translate(0 -122) rotate(${a})`}><path d="M-450 -14H450V14H-450Z" fill="#b57f48" stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /><path d="M-440 0H440" stroke={C.zhe} strokeWidth="2.5" opacity=".4" /><circle r="13" fill={C.zhe} />
      <g transform="translate(-318 -14)"><path d="M-112 -158H112V0H-112Z" fill="#8c2f24" stroke={C.zhe} strokeWidth="6" /><path d="M-98 -144H98V-14H-98Z" fill="none" stroke={C.nijin} strokeWidth="4" /><T x={0} y={-88} size={50} color="#fbe6b4">后悔药</T><T x={0} y={-36} size={40} color="#fbe6b4">{`${yuan(Q)} 股`}</T></g>
      <g transform="translate(318 -14)">{Array.from({ length: Math.ceil(bales - 1e-6) }, (_, i) => { const row = Math.floor(i / 6), q = clamp(bales - i); return <g key={i} transform={`translate(${-112 + (i % 6) * 45} ${-row * 40 - (1 - q) * 30})`} opacity={q}><path d="M-22 -40H22V0H-22Z" fill={i % 2 ? '#5d8a72' : '#6f9b80'} stroke={C.zhe} strokeWidth="4" /><path d="M0 -40V0M-22 -20H22" stroke="#e9d7a8" strokeWidth="4" /></g> })}</g>
    </g></g>
}
/** 船：河上的一条平甲板 */
const Ship = ({ y = 760, c, children }: { y?: number; c: FrameCtx; children?: ReactNode }) => { const b = sway(c.t, 5, 4.6); return <g transform={`translate(0 ${b})`}><path d={`M-30 ${y - 12}H1630V${y + 34}Q1560 ${y + 190} 1400 ${y + 230}H200Q40 ${y + 190} -30 ${y + 34}Z`} fill="#7a4b2a" stroke={C.zhe} strokeWidth="7" strokeLinejoin="round" /><path d={`M-30 ${y - 12}H1630V${y + 34}H-30Z`} fill="#c0905a" stroke={C.zhe} strokeWidth="6" /><path d={`M-10 ${y + 78}H1604M20 ${y + 122}H1576`} stroke={C.zhe} strokeWidth="4" opacity=".45" />{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${70 + i * 148} ${y - 10}V${y + 32}`} stroke={C.zhe} strokeWidth="3" opacity=".4" />)}{children}</g> }
/** 桅杆上挂的股价牌 */
const Quote = ({ x, y, s, k = 1 }: { x: number; y: number; s: number; k?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-120 -66H120V70H-120Z" fill="#c08a4c" stroke={C.zhe} strokeWidth="6" /><path d="M-106 -52H106V56H-106Z" fill="#f0dcaa" stroke="#8a5a2c" strokeWidth="3" /><T x={0} y={-12} size={36}>股价</T><T x={0} y={44} size={58} color={s > 100 ? C.zhusha : s < 100 ? C.shilv : C.mo}>{Number.isInteger(+s.toFixed(2)) ? yuan(s) : fmt(s, 2)}</T></g>
/** 漏壶：一夜滴一回铜钱 */
function Clock({ x, y, t, rate = 1, k = 1 }: { x: number; y: number; t: number; rate?: number; k?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-20 -250H140V-234H-20Z" fill="#6b3f22" stroke={C.zhe} strokeWidth="4" /><path d="M126 -234V0" stroke="#6b3f22" strokeWidth="18" /><path d="M-6 -376H116L128 -350Q132 -262 96 -252H14Q-22 -262 -18 -350Z" fill="#5f8b84" stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /><path d="M-14 -340H124M-12 -296H122" stroke="#d9c07a" strokeWidth="5" /><path d="M2 -276L-44 -262L-40 -246L6 -254Z" fill="#5f8b84" stroke={C.zhe} strokeWidth="5" />
    {rate > 0 && [0, .5].map(o => { const p = (t * rate + o) % 1; return <Coin key={o} x={-46} y={-246 + p * p * 226} w={34} rot={p * 200} o={p < .95 ? 1 : 0} /> })}</g>
}
/** 碗：滴进来的和赔出去的都倒这里 */
const Bowl = ({ x, y, level, k = 1 }: { x: number; y: number; level: number; k?: number }) => { const h = clamp(level) * 120; return <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse cx="0" cy="2" rx="120" ry="12" fill="#1a1008" opacity=".3" /><path d="M-170 -150Q-150 -10 -60 0H60Q150 -10 170 -150Z" fill="#e7dcc2" stroke={C.zhe} strokeWidth="6" />{h > 2 && <path d={`M${-90 - h * .55} ${-22 - h}H${90 + h * .55}Q${100 + h * .2} -26 52 -12H-52Q${-100 - h * .2} -26 ${-90 - h * .55} ${-22 - h}Z`} fill="#d7a53c" stroke="#8a6420" strokeWidth="4" />}<path d="M-176 -154H176" stroke={C.zhe} strokeWidth="12" strokeLinecap="round" /><path d="M-128 -84Q0 -62 128 -84" fill="none" stroke={C.shiqing} strokeWidth="6" opacity=".6" /></g> }
const River = ({ dim = 0, children }: { dim?: number; children?: ReactNode }) => <g><Backdrop set="river" dim={dim} shade="#0c1c34" />{children}</g>
/** 躺着的胡三：头枕在箱子上 */
const Lying = ({ c, x, y, h = 480, pose = 'smug', rot = -82 }: { c: FrameCtx; x: number; y: number; h?: number; pose?: 'smug' | 'panic'; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><Actor c={c} who="husan" pose={pose} x={0} y={0} h={h} shadow={false} /></g>
const act = (v: Vars) => String(v.move)

const film: Film = {
  id: 'greeks', title: '躺着收钱', music: 'xing',
  logline: '胡三卖了一千股后悔药，收了一万多块，从此打算躺着。',
  poster: { beat: 'brag', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'brag', enter: 'cut', cues: [{ at: { line: 0, f: .7 }, sfx: 'coins' }],
      lines: [
        { who: 'husan', text: '一千股的后悔药，全卖了！收了一万零四百五！', style: 'gloating, sprawled out' },
        { who: 'azhou', text: '人家要是真来找你反悔呢？', style: 'steering, skeptical' },
        { who: 'husan', text: '那是明年的事。今年，我躺着收钱。', style: 'yawning with pleasure' },
        { who: 'azhou', text: '那你躺稳喽。', style: 'dry chuckle' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 510, 1.25], [c.at(1) - .1, 760, 510, 1.25], [c.at(1) + .6, 840, 450, 1.02], [c.at(2), 840, 450, 1.02], [c.at(2) + .8, 860, 490, 1.14]]}><River /><Ship c={c}>
        <path d="M540 580H730V748H540Z" fill="#8c2f24" stroke={C.zhe} strokeWidth="6" /><T x={635} y={680} size={48} color="#fbe6b4">后悔药</T><Lying c={c} x={1210} y={742} /><Pile x={330} y={748} n={P0 * Q / 500 * ramp(c.t, .1, c.at(0, .8))} w={64} per={6} cols={4} />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1) - .05, 'oops'], [c.at(2) + .6, 'look']]} face="L" x={1450} y={752} h={560} /></Ship>
        <Fade c={c} from={c.at(0, .5)}><T x={780} y={300} size={46} halo>{`${yuan(Q)} 股 × 每股 ${fmt(P0, 2)}`}</T><T x={780} y={400} size={88} halo color={C.zhusha}>{signed(Q * +P0.toFixed(2))}</T></Fade></Cam>,
    },
    {
      kind: 'shot', id: 'jolt', enter: 'scroll', cues: [{ at: { line: 0, f: 0, dt: -.6 }, sfx: 'wood' }, { at: { line: 0, f: .2 }, sfx: 'whoosh', gain: .4 }], lead: 1.5,
      lines: [
        { who: 'husan', text: '哎哎哎！板子怎么歪了！', style: 'sliding, flailing' },
        { who: 'aman', text: '股价涨了一块。你卖出去的药，一股亏六毛四。', style: 'reading it off, amused' },
        { who: 'aman', text: '对面压点股票。这头亏的，那头赚回来。', style: 'helpful' },
      ],
      scene: c => { const z = c.at(0) - .6, k = ramp(c.t, z, z + .5, E.in), s = 100 + ramp(c.t, z - .1, z + .1)
        return <Cam c={c} path={[[0, 800, 450, 1.08], [c.at(1), 800, 450, 1.08], [c.at(1) + .7, 900, 450, 1]]}><River /><Ship c={c}><Seesaw c={c} n={0} s={s} kick={13 * (1 - k)} />
          <Actor c={c} who="husan" pose={[[0, 'smug'], [z + .1, 'panic']]} x={lerp(720, 660, k)} y={lerp(628, 700, k)} h={430} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .05, 'point']]} face="L" x={1420} y={752} h={540} /></Ship><Quote x={1130} y={170} s={Math.round(s)} /></Cam> },
    },
    {
      kind: 'dial', id: 'load', min: 0, max: 1000, step: 1, start: 0, auto: N0, show: '压 {} 股', bands: [{ max: 616, id: 'low' }, { max: 658, id: 'flat' }, { max: 1000, id: 'high' }],
      lines: [{ who: 'aman', text: '压多少股，板子才平？你来放。', style: 'inviting' }],
      prompt: '右边压多少股，板子才平？',
      scene: c => { const n = +c.vars.load; return <g><River /><Ship c={c} y={680}><Seesaw c={c} n={n} s={100} y={680} /><Actor c={c} who="aman" pose="think" x={150} y={672} h={470} /><Actor c={c} who="husan" pose={Math.abs(n - N0) < 22 ? 'smug' : 'panic'} x={1450} y={672} h={470} /></Ship><Quote x={800} y={130} s={100} />
        <T x={480} y={250} size={42} halo>{`涨 1 元，药亏 ${yuan(N0)}`}</T><T x={1130} y={250} size={42} halo>{`涨 1 元，股票赚 ${yuan(n)}`}</T></g> },
    },
    {
      kind: 'shot', id: 'flat', enter: 'cut', pad: .6, cues: [{ at: { line: 0, f: .6 }, sfx: 'wood' }],
      lines: { by: 'load', cases: {
        low: [{ who: 'aman', text: '还差点。压到六百三十七股，平了。', style: 'nudging the bales' }, flat()], flat: [{ who: 'aman', text: '六百三十七股，正好。平了！', style: 'impressed' }, flat()], high: [{ who: 'aman', text: '压过头了。退到六百三十七股，平了。', style: 'pulling bales off' }, flat()],
      }, fallback: [] },
      scene: c => { const n = lerp(+c.vars.load, N0, ramp(c.t, c.at(0, .3), c.at(0, .75))); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .1, 800, 450, 1.02], [c.at(1) + .6, 780, 455, 1.05]]}><River /><Ship c={c}><Seesaw c={c} n={n} s={100} /><Actor c={c} who="aman" pose="work" face="L" x={1400} y={752} h={540} /><Lying c={c} x={872} y={622} h={262} /></Ship><Quote x={1130} y={170} s={100} /></Cam> },
    },
    {
      kind: 'shot', id: 'rise', enter: 'fade', pad: .6, cues: [{ at: { line: 0, f: 0, dt: -.4 }, sfx: 'wood' }], lead: 1,
      lines: [
        { who: 'husan', text: '又歪了！我明明压平了！', style: 'outraged' },
        { who: 'aman', text: '股价到一百零五，后悔药更沉了。得压七百二十四股。', style: 'calculating' },
        { who: 'husan', text: '要是再涨呢？还得搬？', style: 'weak at the knees' },
        { who: 'aman', text: '跌了，还得搬回来。', style: 'cheerfully merciless' },
      ],
      scene: c => { const z = c.at(0) - .5, s = lerp(100, UP, ramp(c.t, z, z + .5)); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(2) - .1, 800, 450, 1.05], [c.at(2) + .5, 870, 456, 1.1]]}><River /><Ship c={c}><Seesaw c={c} n={N0} s={s} kick={-ramp(c.t, z, z + .4) * 4} /><Actor c={c} who="aman" pose="point" x={150} y={752} h={520} /><Actor c={c} who="husan" pose={[[0, 'smug'], [z + .1, 'panic'], [c.at(2) - .05, 'broke']]} x={1400} y={752} h={540} /></Ship><Quote x={800} y={170} s={Math.round(s)} />
        <Fade c={c} from={c.at(1, .5)}><T x={800} y={350} size={52} halo>{`${N0} 股不够，要 ${N1} 股`}</T></Fade></Cam> },
    },
    {
      kind: 'choose', id: 'move', options: [{ id: 'add', text: `照 105 买进 ${N1 - N0} 股` }, { id: 'cut', text: '趁高卖掉一些' }, { id: 'hold', text: '不动，躺着' }], auto: 'add',
      lines: [{ who: 'husan', text: '哪条路不亏钱？你替我选！', style: 'pleading' }],
      prompt: '股价跳到 105，板子歪着。怎么办？',
      scene: c => { const v = act(c.vars), n = v === 'add' ? N1 : v === 'cut' ? CUT : N0; return <g><River /><Ship c={c} y={680}><Seesaw c={c} n={n} s={UP} y={680} /><Actor c={c} who="husan" pose={v === 'hold' ? 'smug' : 'panic'} x={1450} y={672} h={470} /></Ship><Quote x={800} y={130} s={UP} /><T x={330} y={270} size={44} halo>{`眼下压着 ${n} 股`}</T></g> },
    },
    {
      kind: 'shot', id: 'pay', enter: 'cut', pad: .8, cues: v => [{ at: { line: 0, f: v.move === 'hold' ? .3 : .5 }, sfx: 'wood' }, { at: { line: 1, f: .4 }, sfx: 'coins', gain: .4 }],
      lines: { by: 'move', cases: {
        add: [{ who: 'narrator', text: '刚搬完，股价又跌回了一百。多出来的，只好搬下去。', style: 'rueful' }, { who: 'aman', text: '高价买，低价卖。白忙一趟，亏四百三十五。', style: 'wincing' }, { who: 'husan', text: '那我不搬了！行不行？', style: 'sulking' }],
        cut: [{ who: 'narrator', text: '刚卖完，股价一口气涨到了一百一。板子，翻了。', style: 'rueful' }, { who: 'aman', text: '后悔药亏得快，股票赚得慢。又亏一千三百零五。', style: 'wincing' }, { who: 'husan', text: '早知道，就不卖了！', style: 'tearing his hair' }],
        hold: [{ who: 'aman', text: '后悔药亏三千四百零七，股票赚三千一百八十五。', style: 'reading the sums' }, { who: 'aman', text: '你躺着没动，也亏了二百二十二。', style: 'dry' }, { who: 'husan', text: '躺着……也亏？', style: 'crushed' }],
      }, fallback: [] },
      scene: c => { const v = act(c.vars), z = c.at(0, .45), s = v === 'add' ? track(c.t, [[0, UP], [z, UP], [z + .6, 100]]) : v === 'cut' ? track(c.t, [[0, UP], [z, UP], [z + .6, TOP]]) : UP, n = v === 'add' ? lerp(N1, N0, ramp(c.t, c.at(0, .8), c.at(0, 1))) : v === 'cut' ? CUT : N0, r = v === 'add' ? SWING : v === 'cut' ? FLIP : HOLD, a = v === 'hold' ? c.at(0, .15) : c.at(1, .05), b = v === 'hold' ? c.at(0, .65) : c.at(1, .25), q = c.at(1, v === 'hold' ? .45 : .6)
        const rows = v === 'add' ? [[`${N1 - N0} 股，105 买进`, -(N1 - N0) * UP], ['100 卖出', (N1 - N0) * 100]] as const : v === 'cut' ? [['105 → 110，药', -Q * (price(TOP) - price(UP))], [`${CUT} 股`, CUT * 5]] as const : [['后悔药', -DRUG], [`${N0} 股`, GOODS]] as const
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.05]]}><River /><Ship c={c}><Seesaw c={c} n={n} s={s} kick={v === 'cut' ? -ramp(c.t, z + .3, z + .8, E.in) * 9 : 0} /><Actor c={c} who="husan" pose={v === 'cut' ? [[0, 'smug'], [z + .2, 'panic']] : v === 'add' ? [[0, 'smug'], [z + .2, 'panic'], [c.at(1), 'broke']] : [[0, 'smug'], [c.at(1), 'broke']]} x={1430} y={752} h={540} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'doubt']]} x={140} y={752} h={520} /></Ship><Quote x={250} y={150} s={Math.round(s)} />
          <path d="M450 50H1230V360H450Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" opacity={ramp(c.t, a - .3, a)} /><Fade c={c} from={a}><T x={490} y={124} size={44} anchor="start">{rows[0][0]}</T><T x={1190} y={126} size={52} anchor="end" color={tone(rows[0][1])}>{signed(rows[0][1])}</T></Fade><Fade c={c} from={b}><T x={490} y={204} size={44} anchor="start">{rows[1][0]}</T><T x={1190} y={206} size={52} anchor="end" color={tone(rows[1][1])}>{signed(rows[1][1])}</T></Fade><Stroke pts={[[486, 236], [840, 232], [1194, 236]]} w={6} p={ramp(c.t, q - .3, q)} /><g opacity={ramp(c.t, q, q + .3)}><T x={490} y={322} size={50} anchor="start">净</T><T x={1190} y={326} size={78} anchor="end" color={tone(r)}>{signed(r)}</T></g></Cam> },
    },
    {
      kind: 'shot', id: 'drip', enter: 'ink', pad: 1.2, cues: [{ at: { line: 1, f: .2 }, sfx: 'coin' }, { at: { line: 1, f: .7 }, sfx: 'coin' }],
      lines: [
        { who: 'husan', text: '那我图什么！', style: 'wailing at the night sky' },
        { who: 'aman', text: '图它。日子过一天，后悔药就便宜一点，归你。', style: 'pointing at the dripping clock' },
        { who: 'aman', text: '扣掉利息，一夜十块三。', style: 'matter-of-fact' },
        { who: 'husan', text: '一晚上十块三！那敢情好！', style: 'instantly cheered up' },
      ],
      scene: c => { const f = ramp(c.t, c.at(1), c.at(2, .5)); return <Cam c={c} path={[[0, 900, 450, 1.05], [c.at(1), 900, 450, 1.05], [c.at(1) + .8, 800, 455, 1.1]]}><River dim={.5} /><circle cx="1150" cy="130" r="50" fill="#f6e7b8" /><Ship c={c}><Clock x={620} y={748} t={c.t} rate={.7} k={1.18} /><Bowl x={566} y={750} level={.15 + f * .3} k={.8} /><Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1) - .05, 'point']]} x={300} y={752} h={540} /><Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(1, .3), 'whisper'], [c.at(3) - .05, 'hype']]} x={1400} y={752} h={560} /></Ship>
        <Fade c={c} from={c.at(2, .1)}><T x={1010} y={290} size={46} color="#fbeecb">{`时间钱 ${fmt(THETA, 1)}，利息 −${fmt(INTEREST, 1)}`}</T><T x={1010} y={390} size={84} halo color={C.zhusha}>{`一夜 ${signed(NIGHT, 1)}`}</T></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'wave', min: 0, max: 3, step: .05, start: 0, auto: 2, show: '白天股价动 {} 元', bands: [{ max: .95, id: 'calm' }, { max: 1.15, id: 'even' }, { max: 3, id: 'wild' }],
      lines: [{ who: 'aman', text: '夜里滴进来，白天歪出去。股价一天动多大，刚好抵平？', style: 'posing it' }],
      prompt: '白天股价动多大，刚好赔光一夜的滴漏？',
      scene: c => { const x = +c.vars.wave, l = leak(x), net = +NIGHT.toFixed(1) - +l.toFixed(1); return <g><River dim={.28} /><Ship c={c} y={690}><Clock x={250} y={682} t={c.t} rate={.6} k={.92} /><Bowl x={206} y={684} level={clamp(.5 + net / 60, 0, 1)} k={.72} /><Seesaw c={c} n={N0} s={100 + x} x={1040} y={690} kick={-x * 2.4} /></Ship><Quote x={1040} y={150} s={100 + x} /><path d="M430 50H880V340H430Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" /><T x={466} y={120} size={42} anchor="start">夜里滴进</T><T x={846} y={122} size={48} anchor="end" color={C.shilv}>{signed(NIGHT, 1)}</T><T x={466} y={196} size={42} anchor="start">白天歪出</T><T x={846} y={198} size={48} anchor="end" color={C.zhusha}>{signed(-l, 1)}</T><path d="M462 222H850" stroke={C.mo} strokeWidth="5" /><T x={466} y={300} size={46} anchor="start">一天净</T><T x={846} y={304} size={66} anchor="end" color={tone(net)}>{signed(net, 1)}</T></g> },
    },
    {
      kind: 'shot', id: 'even', enter: 'cut', pad: 1,
      lines: { by: 'wave', cases: {
        calm: [{ who: 'husan', text: '风平浪静就有赚？那我求它别动！', style: 'hands clasped in prayer' }, ev()], even: [{ who: 'husan', text: '动一块出头，就白忙一天？', style: 'indignant' }, ev()], wild: [{ who: 'husan', text: '一天动两三块，全赔进去还不够！', style: 'horrified' }, ev()],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 1000, 430, 1.1], [c.dur, 1000, 430, 1.16]]}><River dim={.3} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'proud']]} x={620} y={1130} h={860} shadow={false} /><Actor c={c} who="husan" pose={[[0, String(c.vars['wave.band']) === 'calm' ? 'whisper' : 'panic'], [c.at(1), 'broke']]} x={1290} y={1130} h={880} shadow={false} /></Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'ink', lead: 1.6, pad: 4.2, cues: [{ at: { line: 0, f: 1, dt: .7 }, sfx: 'coin' }, { at: { line: 0, f: 1, dt: 1.3 }, sfx: 'wood' }, { at: { line: 0, f: 1, dt: 3.3 }, sfx: 'wood', gain: .4 }],
      lines: [{ who: 'husan', text: '呼……总算能躺……', style: 'sinking into sleep, trailing off' }],
      scene: c => { const e = c.at(0, 1), k = ramp(c.t, e + 1.2, e + 1.6), up = c.t > e + 1.9, m = ramp(c.t, e + 3.1, e + 3.7); return <Cam c={c} path={[[0, 800, 450, 1.02], [e, 800, 450, 1.02], [e + .5, 640, 500, 1.24], [e + 1.1, 640, 500, 1.24], [e + 1.6, 1010, 490, 1.2], [e + 2, 1010, 490, 1.2], [e + 2.8, 800, 450, 1.03]]}><River dim={.55} /><circle cx="1040" cy="170" r="50" fill="#f6e7b8" /><Ship c={c}><Clock x={250} y={748} t={c.t < e + .5 ? 0 : (c.t - e - .5) / .8} rate={c.t < e + .5 || c.t > e + 1.2 ? 0 : 1} k={1} /><Bowl x={204} y={750} level={.4} k={.66} /><Seesaw c={c} n={lerp(N0, need(102), m)} s={100 + k * 2} x={830} kick={-k * 3 * (1 - m)} />
        {up ? <Actor c={c} who="husan" pose="broke" x={[[e + 1.9, 1430], [e + 3, 1330, E.out]]} y={752} h={520} /> : <Lying c={c} x={1580} y={744} h={410} pose={c.t > e + 1.5 ? 'panic' : 'smug'} />}</Ship></Cam> },
    },
  ],
}
function flat() { return { who: 'husan' as const, text: '早说嘛！我又能躺了。', style: 'flopping back down' } }
function ev() { return { who: 'aman' as const, text: '一天动一块零五，打平。再大，就倒贴。所以得天天看着。', style: 'kindly but firm' } }
export default film

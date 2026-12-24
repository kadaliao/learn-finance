import { useId, type ReactNode } from 'react'
import { NODES, RIVERS } from '../../../content/graph.ts'
import { Actor, Backdrop, Boat, C, Cam, Clip, E, Fade, Flow, Formula, Pile, Prop, Scroll, Seal, Slip, T, Tag, Umbrella, clamp, fmt, hash, lerp, onScene, ramp, sway, through, track, type Film, type FrameCtx, type Line, type Pt } from '../../kit/index.ts'
import { WineJar } from '../si/_parts.tsx'
import { Lantern } from '../zhang/_parts.tsx'
import { Night, Snow, White, wave } from './_hai.tsx'

// 课文：股票涨跌三成，债券一年挣百分之二；六成股、四成债，涨完是 78 比 40.8，摆回去要拿下 6.72
const UP = .3, B = .02, good = (w: number) => 100 + w * UP + (100 - w) * B, bad = (w: number) => 100 - w * UP + (100 - w) * B
const SA = 60 * (1 + UP) /* 78 */, SB = 40 * (1 + B) /* 40.8 */, ALL = SA + SB /* 118.8 */, TRIM = SA - ALL * .6 /* 6.72 */
const n1 = (v: number) => fmt(v, 1), SH = '#b8452f', BO = '#2f7180'

/* —— 从天上往下看的一把伞，就是一张饼图 —— stock 0..1 是股那块料子占多少，从正上方顺时针铺开 */
const P8 = (r: number, a: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const
const RIM = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, m = P8(r * .91, a + Math.PI / 8), q = P8(r, a + Math.PI / 4), p = P8(r, a); return `${i ? '' : `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}` }).join('') + 'Z'
const wedge = (r: number, a0: number, a1: number) => { if (a1 - a0 > Math.PI * 1.9999) return `M${-r} ${-r}H${r}V${r}H${-r}Z`; const n = Math.max(2, Math.ceil((a1 - a0) / .12)); return 'M0 0L' + Array.from({ length: n + 1 }, (_, i) => P8(r, lerp(a0, a1, i / n)).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z' }
interface DiscP { x: number; y: number; r: number; stock?: number; rot?: number; cloth?: number; /** 两块料子各淋湿多少 */ wet?: [number, number]; sx?: number; names?: boolean; nums?: [string, string]; children?: ReactNode }
function Disc({ x, y, r, stock = .6, rot = 0, cloth = 1, wet = [0, 0], sx = 1, names, nums, children }: DiscP) {
  const id = useId(), A = stock * Math.PI * 2, rim = RIM(r), part = ([[0, A, SH, wet[0]], [A, Math.PI * 2, BO, wet[1]]] as const).filter(p => p[1] - p[0] > .002)
  const at = (a0: number, a1: number) => P8(r * .56, (Math.floor((a0 + a1) / 2 / (Math.PI / 4) + .01) + .5) * Math.PI / 4)
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sx} 1)`}><path d={rim} fill="#120a04" opacity={.34 * cloth} transform={`translate(${r * .05} ${r * .08})`} /><clipPath id={id}><path d={rim} /></clipPath>
    <g clipPath={`url(#${id})`} opacity={cloth}>{part.map(([a0, a1, f, w], i) => <g key={i}><path d={wedge(r * 1.1, a0, a1)} fill={f} />{w > 0 && <path d={wedge(r * 1.1, a0, a1)} fill="#10222c" opacity={w * .62} />}</g>)}
      {[.36, .62, .86].map((k, i) => <path key={k} d={RIM(r * k)} fill="none" stroke="#f3dfae" strokeWidth={i === 2 ? 5 : 2.5} opacity={i === 2 ? .5 : .28} />)}
      {Array.from({ length: 16 }, (_, i) => { const p = P8(r * .74, (i + .5) * Math.PI / 8); return <g key={i} transform={`translate(${p[0]} ${p[1]}) rotate(${(i + .5) * 22.5})`} opacity=".34"><path d={`M0 ${-r * .05}Q${r * .045} 0 0 ${r * .05}Q${-r * .045} 0 0 ${-r * .05}Z`} fill="#f6e3b4" /></g> })}
      {part.length > 1 && [0, A].map(a => { const p = P8(r * 1.05, a); return <path key={a} d={`M0 0L${p[0]} ${p[1]}`} stroke="#f7ead0" strokeWidth="5" strokeDasharray="13 8" /> })}</g>
    {Array.from({ length: 8 }, (_, i) => { const p = P8(r * 1.035, i * Math.PI / 4); return <g key={i}><path d={`M0 0L${p[0]} ${p[1]}`} stroke="#4d2e12" strokeWidth={r * .034} strokeLinecap="round" /><path d={`M0 0L${p[0]} ${p[1]}`} stroke="#d8ae66" strokeWidth={r * .02} strokeLinecap="round" /></g> })}
    {cloth > .5 && <path d={rim} fill="none" stroke="#3a1f0e" strokeWidth="5" />}<circle r={r * .085} fill="#7a4a22" stroke="#e8c98a" strokeWidth={r * .018} /><circle r={r * .03} fill="#e8c98a" />
    <g transform={`scale(${1 / sx} 1) rotate(${-rot})`}>{part.map(([a0, a1, f], i) => { const p = at(a0, a1), s = f === SH, big = a1 - a0 > .9; return names && a1 - a0 > .5 && <g key={i}><T x={p[0]} y={p[1] + (nums && big ? -4 : 16)} size={big ? 62 : 44} halo color={s ? '#8f2a18' : '#1d5361'}>{s ? '股' : '借条'}</T>{nums && big && <T x={p[0]} y={p[1] + 58} size={54} halo>{nums[s ? 0 : 1]}</T>}</g> })}</g>{children}</g>
}

const h0 = (w: number) => w * .27
/** 同一把伞，撑起来从旁边看。stock 是观众拨的那个数。(x,y) 是伞柄落地处，w 是伞面多宽 */
function Side({ x, y, w, stand, stock = .6 }: { x: number; y: number; w: number; stand: number; stock?: number }) {
  const mix = stock > .04 && stock < .96, q0 = (.5 - stock) * w * 1.04, seam = `C${q0 * .3} ${-h0(w) * .8} ${q0 * .85} ${-h0(w) * .4} ${q0} 20`
  const id = useId(), h = w * .27, xs = [-1, -.72, -.38, 0, .38, .72, 1].map(k => k * w / 2), lip = xs.slice(1).map((b, i) => `Q${(b + xs[i]) / 2} ${-h * .1} ${b} 0`).join(''), dome = `M${xs[0]} 0C${-w * .4} ${-h * .62} ${-w * .16} ${-h * .94} 0 ${-h}C${w * .16} ${-h * .94} ${w * .4} ${-h * .62} ${xs[6]} 0`
  const back = xs.slice().reverse().slice(1).map((b, i) => { const a = xs[6 - i]; return `Q${(a + b) / 2} ${-h * .13} ${b} 0` }).join('')
  return <g transform={`translate(${x} ${y})`}><path d={`M${-w * .008} ${-stand - h * .9}V0H${w * .008}V${-stand - h * .9}Z`} fill="#c9a05a" stroke={C.zhe} strokeWidth="3" /><g transform={`translate(0 ${-stand})`}><path d={`M${xs[0]} 0${lip}L${xs[0]} 0Z`} fill="#2a140a" />{xs.map(q => <path key={q} d={`M0 ${-h * .1}L${q * .96} ${-2}`} stroke="#c9a05a" strokeWidth={w * .005} />)}
    <clipPath id={id}><path d={`${dome}${back}Z`} /></clipPath><g clipPath={`url(#${id})`}><path d={`M${-w} ${-h * 1.2}H${w}V20H${-w}Z`} fill={stock > .96 ? SH : BO} />{mix && <><path d={`M0 ${-h}${seam}H${w}V${-h * 1.2}H0Z`} fill={SH} /><path d={`M0 ${-h}${seam}`} stroke="#f7ead0" strokeWidth={w * .006} strokeDasharray={`${w * .015} ${w * .01}`} fill="none" /></>}<path d={`M${-w * .5} ${h * .02}Q0 ${-h * .5} ${w * .5} ${h * .02}`} fill="none" stroke="#f3dfae" strokeWidth={w * .005} opacity=".55" /></g>
    {xs.slice(1, 6).map(q => <path key={q} d={`M0 ${-h}Q${q * .8} ${-h * .8} ${q} 0`} fill="none" stroke="#e3bd78" strokeWidth={w * .0045} />)}<path d={`${dome}${back}Z`} fill="none" stroke="#3a1f0e" strokeWidth={w * .005} /><path d={`M${-w * .012} ${-h * .98}h${w * .024}l${-w * .005} ${-h * .13}h${-w * .014}Z`} fill="#7a4a22" stroke="#e8c98a" strokeWidth="2" /></g></g>
}

/* —— 八条水系各来一样，都是这一季里露过面的东西 —— 约 230×190，中心在原点 */
const Old = [
  () => <g transform="rotate(-6)"><Slip x={0} y={0} h={210} /><T x={24} y={-42} size={26} color={C.zhusha}>借据</T>{[...'年利八厘'].map((ch, i) => <T key={i} x={6} y={-12 + i * 25} size={22}>{ch}</T>)}<path d="M-56 -96L-22 -96L-56 -50Z" fill="#8a6a3a" stroke="#5a3f1c" strokeWidth="2" /><ellipse cx="-28" cy="28" rx="19" ry="27" fill="#7a5216" opacity=".45" /></g>,
  () => <g>{[-84, -28, 28, 84].map((x, i) => <WineJar key={x} x={x} y={34 + (i % 2) * 6} h={104} />)}{[-56, 0, 56].map((x, i) => <WineJar key={x} x={x} y={92 + (i % 2) * 5} h={110} />)}</g>,
  () => <g transform="rotate(-4)"><rect x={-116} y={-66} width={232} height={88} fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={-50} y={-14} size={34} color={C.zhusha}>满记票</T><T x={62} y={-14} size={30}>一百元</T>{[2, 3, 4].map(i => <g key={i}><rect x={-116 + i * 46.4} y={22} width={46.4} height={46} fill={i % 2 ? '#e6d09d' : '#ecd9ae'} stroke={C.zhe} strokeWidth="2.5" strokeDasharray="6 5" /><T x={-93 + i * 46.4} y={53} size={20} color={C.zhusha}>5 元</T></g>)}<g transform="translate(-58 92) rotate(28)"><rect x={-23} y={-23} width={46} height={46} fill="#ecd9ae" stroke={C.zhe} strokeWidth="2.5" strokeDasharray="6 5" /></g></g>,
  () => <g>{[-78, 0, 80].map((x, i) => { const w = i === 2 ? 84 : 58, h = i === 2 ? 84 : 58, y = 56; return <g key={x}><path d={`M${x - w / 2} ${y - h}L${x - w / 2 + 7} ${y - 8}Q${x - w / 2 + 12} ${y} ${x - w / 2 + 24} ${y}H${x + w / 2 - 24}Q${x + w / 2 - 12} ${y} ${x + w / 2 - 7} ${y - 8}L${x + w / 2} ${y - h}`} fill="#4b3322" stroke="#eef2ea" strokeWidth="9" /><path d={`M${x - w / 2 + 7} ${y - h * .62}H${x + w / 2 - 7}L${x + w / 2 - 14} ${y - 6}H${x - w / 2 + 14}Z`} fill="#f3ead2" />{i < 2 && <path d={`M${x - w / 2 - 8} ${y - h * .68}H${x + w / 2 + 8}`} stroke={C.zhusha} strokeWidth="6" />}</g> })}<path d="M-124 66H132V84H-124Z" fill="#8a5a2b" stroke={C.zhe} strokeWidth="4" /></g>,
  () => { const t = Array.from({ length: 9 }, (_, i) => [(hash(i, 7) - .5) * 18, -62 + i * 15.5]); const d = (s: number) => `M${t.map(p => p.join(' ')).join('L')}L${s * 112} 62L${s * 112} -62Z`; return <g><g transform="translate(-13 4) rotate(-5)"><path d={d(-1)} fill="#7d9ba6" stroke={C.zhe} strokeWidth="4" />{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M${-98 + i * 11} ${-48 + (i % 3) * 14}l-5 18`} stroke="#e4eef0" strokeWidth="3.5" />)}<T x={-56} y={36} size={38} halo>雨票</T></g><g transform="translate(13 -4) rotate(5)"><path d={d(1)} fill="#eab95c" stroke={C.zhe} strokeWidth="4" /><circle cx={80} cy={-32} r={17} fill="#c9482f" /><T x={56} y={36} size={38} halo>晴票</T></g></g> },
  (t: number) => <g>{[[-78, 20], [-26, 6], [28, 14], [80, 2], [-52, 58], [4, 50], [58, 56]].map(([x, y], i) => <Prop key={i} name="skiff" x={x} y={y + Math.sin(t * 2.2 + i * 1.7) * 5} w={84} />)}<path d="M-70 -26H76V-14H-70Z" fill="#8a5a2b" stroke={C.zhe} strokeWidth="3" /><path d="M-22 -28Q0 -76 24 -28Z" fill="#eef2ea" stroke={C.touqing} strokeWidth="4" /><path d={`M${wave(-124, 124, 66, t, 3, 12)}`} fill="none" stroke="#2a7480" strokeWidth="7" /></g>,
  () => <g><path d="M10 -70H118V70H10Z" fill="#f3e2b6" stroke={C.zhe} strokeWidth="4" /><path d="M30 68V-18H54V-40H86V-8H104V68Z" fill="#3a1f12" opacity=".8" /><Lantern x={-66} y={-92} h={150} glow={.55} /></g>,
  (t: number) => <g><path d="M-124 0Q0 -14 124 0V74H-124Z" fill="#c9dcd8" /><path d="M-124 56L-70 40L-30 58L22 34L60 52L124 28" fill="none" stroke="#123f52" strokeWidth="8" strokeLinejoin="round" /><path d="M-70 14H-10M34 14H94" stroke="#8a5a2b" strokeWidth="9" /><path d="M-14 -4Q14 18 38 -4" stroke="#b98a4a" strokeWidth="5" fill="none" />{[-40, 64].map((x, i) => <g key={x} transform={`rotate(${sway(t, 2, 3, i)} ${x} 10)`}><Umbrella x={x - 26} y={8} h={42} red={!i} stand={62} open={1} />{[0, 1].map(k => <Prop key={k} name="chest" x={x + 12} y={12 - k * 27} w={42} />)}</g>)}</g>,
]
// 骨尖朝哪儿，东西就在哪儿：正上方起，顺时针
const SEAT: [number, number][] = [[800, 112], [1168, 150], [1370, 372], [1180, 604], [800, 676], [420, 604], [230, 372], [432, 150]]

/** 八条河、七十二眼泉，跟序片同一张图 */
const MOUTH = [[.1, .42], [.22, .46], [.305, .42], [.43, .37], [.575, .4], [.7, .4], [.82, .42], [.925, .42]] as const
function Waters({ c, pan, wet }: { c: FrameCtx; pan: number; wet: number }) {
  return <>{RIVERS.map((r, i) => {
    const [mx, my] = MOUTH[i], [x, y] = onScene('sea', mx, my, { pan }), ns = NODES.filter(n => n.river === r.id); if (x < -260 || x > 1860) return null
    const pts = ns.map((_, j): Pt => { const u = j / (ns.length - 1); return [x + Math.sin(u * 4 + i) * 46 + (hash(i, j) - .5) * 34, y - 14 - (1 - u) * 215] }), on = clamp((wet * 1.15 - mx) * 9)
    return <g key={r.id}><path d={through(pts)} fill="none" stroke={C.zhe} strokeWidth="6" opacity=".6" />{on > 0 && <Flow c={c} d={through(pts)} p={on} w={13} bed={false} />}{pts.map(([px, py], j) => <ellipse key={j} cx={px} cy={py} rx={15} ry={9} fill={on * 9 > j ? '#59b9b2' : '#5a3a20'} stroke={on * 9 > j ? C.nijin : '#c39a62'} strokeWidth="4.5" />)}<T x={x} y={y + 112} size={52} halo color={on > .6 ? C.touqing : C.zhe}>{r.name}</T></g>
  })}</>
}
/** 风卷着雪横着过来 */
const Gale = ({ t, o = 1, n = 60 }: { t: number; o?: number; n?: number }) => <g stroke="#fbf8ee" strokeLinecap="round" opacity={o}>{Array.from({ length: n }, (_, i) => { const v = 900 + hash(i, 1) * 900, x = 1900 - ((hash(i, 2) * 2300 + t * v) % 2300), y = hash(i, 3) * 900, l = 40 + hash(i, 4) * 90; return <path key={i} d={`M${x} ${y}l${l} ${-l * .26}`} strokeWidth={2 + hash(i, 5) * 5} opacity={.4 + hash(i, 6) * .5} /> })}</g>
const Table = () => <g><path d="M-300 640H1900V700H-300Z" fill="#9a6a3c" /><path d="M-300 640H1900" stroke="#c79a5e" strokeWidth="5" /><path d="M-300 700H1900V1200H-300Z" fill="#54301a" /><path d="M-300 700H1900" stroke="#2c140b" strokeWidth="7" /></g>

const KEEP: Line = { who: 'aman', text: '那这一匣，放手边，不上伞。', style: 'decided, setting it aside' }
const CUTS: Line[] = [{ who: 'aman', text: '涨得最好的，反倒要剪它？', style: 'reluctant' }, { who: 'laozhou', text: '剪的不是赚头，是风险。', style: 'quiet, the heart of it' }]
const film: Film = {
  id: 'asset-allocation', title: '一把伞', music: 'yuan',
  logline: '除夕，一年的家当摆了一桌，人人劝阿满全押一头。她决定给自己做一把伞。',
  poster: { beat: 'under', t: 2.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 3, dt: -.1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'husan', text: '全买股！我有个熟人，翻了三番！', style: 'banging the table' },
        { who: 'azhou', text: '全装船！我上一趟，赚翻了！', style: 'shouting over him' },
        { who: 'qianpo', text: '全存着。我这辈子，没亏过一文。', style: 'smug, final' },
        { who: 'laozhou', text: '三位说的，都是自己赢的那一回。', style: 'mild, deadly' },
      ],
      scene: c => { const a = c.at(1) - .1, b = c.at(2) - .1, d = c.at(3) - .1; return <Cam c={c} path={[[0, 330, 400, 1.5], [a, 340, 400, 1.5], [a + .5, 680, 400, 1.5], [b, 690, 400, 1.5], [b + .5, 1300, 400, 1.5], [d, 1290, 400, 1.5], [d + .9, 800, 450, 1]]}><Backdrop set="tea" soft={.7} dim={.12} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [d + .3, 'whisper']]} x={270} y={900} h={740} face="R" shadow={false} /><Actor c={c} who="azhou" pose={[[0, 'look'], [a, 'hail'], [d + .3, 'oops']]} x={620} y={920} h={730} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [b, 'invite'], [d + .3, 'stern']]} x={1370} y={920} h={700} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [d, 'wait']]} x={1000} y={900} h={680} shadow={false} />
        <Table /><Prop name="chest" x={150} y={690} w={170} /><Prop name="ledger" x={420} y={684} w={170} /><Pile x={680} y={684} n={24} w={54} per={6} cols={4} /><Slip x={900} y={654} h={150} rot={78} /><Prop name="umbrella-shut" x={1120} y={672} h={250} rot={84} /><Prop name="sack" x={1430} y={690} w={150} /></Cam> },
    },
    {
      kind: 'shot', id: 'ribs', enter: 'fade', pad: 1.6, cues: SEAT.map((_, i) => ({ at: { line: 1, dt: -.1 + i * .56 }, sfx: 'pluck' as const, gain: .5 })),
      lines: [
        { who: 'narrator', text: '满记卖了一年的伞，还没给自己做过一把。', style: 'warm storyteller' },
        { who: 'narrator', text: '八根骨，八条水。这一年走过的，全在上头。', style: 'warm, unhurried' },
      ],
      scene: c => { const t1 = c.at(1) - .1; return <Cam c={c} path={[[0, 740, 420, 1.28], [t1 - .2, 740, 420, 1.24], [t1 + 1, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.45} /><Night o={.35} color="#2a1408" />
        <Actor c={c} who="aman" pose="work" x={430} y={960} h={720} shadow={false} o={1 - ramp(c.t, t1 - .3, t1 + .3)} />
        <Disc x={track(c.t, [[t1 - .3, 980], [t1 + .7, 800, E.io]])} y={392} r={190} cloth={0} rot={(1 - ramp(c.t, 0, 2.4, E.out)) * -70} />
        {SEAT.map(([x, y], i) => { const k = ramp(c.t, t1 + i * .56, t1 + .5 + i * .56, E.back), a = P8(194, i * Math.PI / 4); return k > .02 && <g key={i}><path d={`M${800 + a[0]} ${392 + a[1]}L${x} ${y}`} stroke="#d8ae66" strokeWidth="6" strokeDasharray="4 10" strokeLinecap="round" opacity={k} /><g transform={`translate(${x} ${y}) scale(${k})`}><ellipse rx={150} ry={108} fill="#f3e4bd" stroke="#c99a4c" strokeWidth="6" /><g transform="scale(.92)">{Old[i](c.t)}</g></g></g> })}</Cam> },
    },
    {
      kind: 'shot', id: 'ask', enter: 'scroll', pad: .5, cues: [.05, .4, .75].map(f => ({ at: { line: 1, f }, sfx: 'wood' as const, gain: .45 })),
      lines: [
        { who: 'aman', text: '蒙伞面之前，先问什么？', style: 'rolling up her sleeves' },
        { who: 'laozhou', text: '这钱什么时候用？亏得起多少？夜里，睡得着吗？', style: 'three plain questions, counting them off' },
      ],
      scene: c => <Cam c={c} path={[[0, 560, 450, 1.16], [c.at(1), 560, 450, 1.16], [c.at(1) + .8, 800, 450, 1]]}><Backdrop set="shop" soft={.6} dim={.18} /><Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1), 'think']]} x={300} y={870} h={690} /><Actor c={c} who="laozhou" pose="wait" x={1360} y={866} h={650} />
        {['什么时候用？', '亏得起多少？', '睡得着吗？'].map((s, i) => { const k = ramp(c.t, c.at(1, [.02, .36, .72][i]), c.at(1, [.02, .36, .72][i]) + .4, E.back); return k > 0 && <g key={s} transform={`translate(${820} ${200 + i * 160}) rotate(${[-2, 1.5, -1][i]}) scale(${k})`}><rect x={-230} y={-62} width={460} height={124} fill="#f0dfb4" stroke={C.zhe} strokeWidth="6" /><T x={0} y={22} size={64} color={i === 2 ? C.zhusha : C.mo}>{s}</T></g> })}</Cam>,
    },
    {
      kind: 'choose', id: 'keep', enter: 'fade', auto: 'spring',
      lines: [{ who: 'laozhou', text: '一共三匣钱。哪一匣，经不起风？', style: 'gentle quiz' }],
      prompt: '哪一匣钱，先别上伞？', options: [{ id: 'spring', text: '开春进竹子的钱' }, { id: 'idle', text: '十年用不着的闲钱' }, { id: 'old', text: '三十年后养老的钱' }],
      scene: c => { const v = String(c.vars.keep); return <Cam c={c} path={[[0, 800, 450, 1.04], [2, 800, 450, 1]]}><Backdrop set="study" soft={.8} dim={.2} /><Table />{(['spring', 'idle', 'old'] as const).map((id, i) => { const x = 330 + i * 470, on = v === id; return <g key={id} opacity={v && !on ? .6 : 1} transform={`translate(0 ${on ? -34 : 0})`}><Prop name="chest" x={x} y={676} w={270} /><Pile x={x - 6} y={506} n={[12, 16, 9][i]} w={44} per={6} cols={3} /><Tag x={x} y={250} size={42} color={on ? C.zhusha : C.mo}>{['开春进竹子', '十年用不着', '三十年后养老'][i]}</Tag></g> })}</Cam> },
    },
    {
      kind: 'shot', id: 'kept', enter: 'cut', cues: [{ at: { line: 1, f: .5 }, sfx: 'wood', gain: .7 }],
      lines: { by: 'keep', cases: {
        spring: [{ who: 'laozhou', text: '对。开春就要用，等不到风停。', style: 'approving' }, KEEP],
        idle: [{ who: 'laozhou', text: '闲钱等得起风停。开春要用的，等不起。', style: 'patient' }, KEEP],
        old: [{ who: 'laozhou', text: '三十年，等得起。开春要用的，等不起。', style: 'patient' }, KEEP],
      }, fallback: [] },
      scene: c => { const a = c.at(1) - .1, k = ramp(c.t, a, a + .9, E.io); return <Cam c={c} path={[[0, 900, 450, 1.08], [a, 900, 450, 1.08], [a + .9, 700, 450, 1.04]]}><Backdrop set="study" soft={.8} dim={.2} /><Actor c={c} who="aman" pose={[[0, 'think'], [a, 'proud']]} x={420} y={930} h={750} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={1330} y={930} h={700} shadow={false} /><Table /><g transform={`translate(${lerp(880, 690, k)} 0)`}><Prop name="chest" x={0} y={684} w={260} /><Pile x={-6} y={520} n={12} w={42} per={6} cols={3} /><Tag x={0} y={360} size={42} color={C.zhusha}>开春要用</Tag></g></Cam> },
    },
    {
      kind: 'dial', id: 'mix', enter: 'fade', min: 0, max: 100, step: 5, start: 50, auto: 60, show: '股 {} 块', bands: [{ max: 30, id: 'low' }, { max: 70, id: 'mid' }, { max: 100, id: 'high' }],
      lines: [
        { who: 'laozhou', text: '剩下一百块，两块料子。股，长得快，跌得也狠。借条，长得慢，稳当些。', style: 'laying out the cloth' },
      ],
      prompt: '100 块做伞面：股放多少，剩下的放借条？',
      scene: c => { const w = +c.vars.mix; return <Cam c={c} path={[[0, 800, 450, 1.04], [2, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.4} /><Disc x={560} y={350} r={280} stock={w / 100} names nums={[String(w), String(100 - w)]} />
        <g transform="translate(1210 0)"><rect x={-270} y={90} width={540} height={500} fill="#f0dfb4" stroke={C.zhe} strokeWidth="6" />{([['好年景', good(w), C.shilv], ['坏年景', bad(w), C.zhusha]] as const).map(([s, v, col], i) => <g key={s}><T x={0} y={170 + i * 235} size={48}>{s}</T><T x={0} y={270 + i * 235} size={100} color={col}>{n1(v)}</T></g>)}<path d="M-210 342H210" stroke={C.zhe} strokeWidth="4" opacity=".5" /></g></Cam> },
    },
    {
      kind: 'shot', id: 'wind', enter: 'ink', pad: .6, cues: [{ at: .1, sfx: 'whoosh', gain: .9 }, { at: { line: 1, dt: -.3 }, sfx: 'whoosh', gain: .7 }],
      lines: { by: 'mix', cases: {
        low: [{ who: 'aman', text: '风来了！咦，没怎么晃。', style: 'bracing, then surprised' }, { who: 'laozhou', text: '稳是稳。可东西年年涨价，它长得慢，未必跟得上。', style: 'fair-minded' }],
        mid: [{ who: 'aman', text: '风来了！湿了一片，还握得住！', style: 'straining, holding on' }, { who: 'laozhou', text: '握得住，夜里也睡得着，那就是你的伞。', style: 'warm' }],
        high: [{ who: 'aman', text: '风来了！淋透了，我想撒手！', style: 'panicking' }, { who: 'laozhou', text: '最怕就是这会儿撒手。等天晴了，手里没伞。', style: 'urgent, kind' }],
      }, fallback: [] },
      scene: c => { const w = +(c.vars.mix ?? 60), loss = clamp((100 - bad(w)) / 30, 0, 1), k = ramp(c.t, .3, c.at(0, 1), E.io), sh = (3 + loss * 17) * ramp(c.t, 0, .8); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={.8} dim={.3} /><Night o={.42} /><White y={770} o={.35} />
        <g transform={`translate(${sway(c.t, sh * 1.2, .42)} ${sway(c.t, sh * .7, .31, .4)})`}><Disc x={1010} y={350} r={270} stock={w / 100} rot={sway(c.t, sh, .7)} sx={1 - .06 * loss * (1 + Math.sin(c.t * 9))} wet={[k, .06 * k]} names /></g>
        <Gale t={c.t} o={.75} /><Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1), w > 70 ? 'regret' : w > 30 ? 'proud' : 'think']]} x={330 - sway(c.t, loss * 8, .5)} y={930} h={740} shadow={false} /><T x={1010} y={708} size={82} halo color={bad(w) < 100 ? C.zhusha : C.shilv}>{`100 → ${n1(lerp(100, bad(w), k))}`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'leak', enter: 'fade', pad: .4, cues: [{ at: { line: 0, f: .6 }, sfx: 'drop', gain: .7 }, { at: { line: 1, dt: -.1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '也有的年头，两块料子一起漏。', style: 'grave aside' },
        { who: 'aman', text: '好在开春的钱，没上伞。', style: 'patting the box, relieved' },
      ],
      scene: c => { const w = +(c.vars.mix ?? 60) / 100, k = ramp(c.t, c.at(0, .4), c.at(0, 1)), a = c.at(1) - .1; return <Cam c={c} path={[[0, 500, 400, 1.3], [a, 500, 400, 1.3], [a + .8, 860, 450, 1.02]]}><Backdrop set="study" soft={.9} dim={.35} /><Disc x={480} y={330} r={240} stock={w} wet={[k, k]} names />
        {k > 0 && Array.from({ length: 12 }, (_, i) => { const u = (c.t * .9 + hash(i, 1)) % 1, x = 300 + i * 32; return <path key={i} d={`M${x} ${lerp(400 + hash(i, 2) * 120, 720, u * u)}q-7 14 0 20q7 -6 0 -20Z`} fill="#8fc7d4" stroke="#2a5d70" strokeWidth="2" opacity={k * (1 - u * .3)} /> })}
        <Table /><Actor c={c} who="aman" pose="proud" x={1370} y={930} h={740} face="L" shadow={false} /><Prop name="chest" x={1040} y={690} w={250} /><Pile x={1034} y={532} n={12} w={42} per={6} cols={3} /><Tag x={1040} y={380} size={42} color={C.shilv}>一文没少</Tag></Cam> },
    },
    {
      kind: 'guess', id: 'trim', enter: 'cut', min: 0, max: 18, step: .5, start: 0, auto: 18, truth: TRIM, show: '剪 {} 块', bands: [{ max: 5, id: 'low' }, { max: 8.5, id: 'near' }, { max: 18, id: 'high' }],
      lines: [{ who: 'laozhou', text: '打个比方，六成股，四成借条。一年下来，股涨了三成，伞就歪了。', style: 'setting a small puzzle' }, { who: 'laozhou', text: '要回到六成股，得剪掉多少？', style: 'inviting a guess' }],
      prompt: '股 78，借条 40.8。摆回六成股、四成借条，剪下多少股？',
      scene: c => { const k = ramp(c.t, c.at(0, .45), c.at(0, .9), E.io), a = lerp(60, SA, k), b = lerp(40, SB, k); return <Cam c={c} path={[[0, 800, 450, 1.04]]}><Backdrop set="study" soft={1} dim={.4} /><Disc x={700} y={350} r={262 * Math.sqrt((a + b) / 100)} stock={a / (a + b)} rot={k * 7} names nums={[a > 77.9 ? '78' : n1(a), b > 40.7 ? '40.8' : n1(b)]} /><Actor c={c} who="aman" pose="doubt" face="L" x={1330} y={960} h={740} shadow={false} /><Tag x={1060} y={150} size={44} color={C.zhusha}>{`剪 ${n1(+c.vars.trim)}？`}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'told', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .7 }, sfx: 'page', gain: .8 }],
      lines: { by: 'trim', cases: {
        low: [{ who: 'laozhou', text: '还差点。六块七。', style: 'precise' }, ...CUTS],
        near: [{ who: 'laozhou', text: '准。六块七。', style: 'pleased' }, ...CUTS],
        high: [{ who: 'laozhou', text: '剪多了。六块七。', style: 'precise' }, ...CUTS],
      }, fallback: [] },
      scene: c => { const t0 = c.at(0, .6), k = ramp(c.t, t0 + .3, t0 + 1.5, E.io), a = SA - TRIM * k, d = c.at(2) - .1; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.4} /><Disc x={390} y={350} r={262 * Math.sqrt(ALL / 100)} stock={a / ALL} rot={7 * (1 - k)} names nums={[k >= 1 ? '71.3' : n1(a), k >= 1 ? '47.5' : n1(ALL - a)]} />
        <Scroll x={1140} y={210} w={880} h={250} open={ramp(c.t, t0 - .2, t0 + .4, E.out)} /><Formula c={c} x={1140} y={210} size={52} at={t0} tex={String.raw`78-118.8\times60\%=\k{f}{6.72}`} parts={{ f: { at: t0 + .5, color: C.zhusha } }} />
        {Math.abs(+(c.vars.trim ?? TRIM) - TRIM) > .3 && <Tag x={1130} y={400} size={38} color={C.shiqing}>{`你猜 ${n1(+(c.vars.trim ?? 0))}`}</Tag>}<Actor c={c} who="aman" pose={[[0, 'doubt'], [d + .4, 'think']]} face="L" x={1010} y={1030} h={560} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [d, 'wait']]} x={1340} y={1030} h={580} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'under', enter: 'scroll', pad: 1.6, cues: [{ at: { line: 0, dt: -.5 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'husan', text: '掌柜的，借我一百，开个茶摊。', style: 'sheepish, sincere for once' },
        { who: 'aman', text: '行啊。一年结一回息，还是一月结一回？', style: 'breezy, businesslike, just like Granny Qian once asked her' },
        { who: 'husan', text: '……这也有讲究？', style: 'bewildered', read: '这也有讲究？' },
      ],
      scene: c => { const a = c.at(1) - .1, b = c.at(2) - .1; return <Cam c={c} path={[[0, 800, 450, 1], [a, 800, 450, 1.04], [c.dur, 800, 450, 1.03]]}><Backdrop set="shop" dim={.1} /><Night o={.34} /><White y={764} o={.75} /><Snow t={c.t} n={Math.round(lerp(80, 12, clamp(c.t / c.dur)))} o={.9} />
        <Side x={790} y={852} w={1080} stand={606} stock={+(c.vars.mix ?? 60) / 100} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [b, 'giggle']]} x={1200} y={850} h={560} /><Actor c={c} who="azhou" pose="look" x={330} y={846} h={580} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [b, 'laugh']]} x={1010} y={842} h={540} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [b, 'panic']]} x={860} y={872} h={560} /><Actor c={c} who="aman" pose={[[0, 'doubt'], [a, 'point']]} x={590} y={872} h={540} /></Cam> },
    },
    {
      kind: 'shot', id: 'green', enter: 'fade', pad: .8, cues: [{ at: .3, sfx: 'sweep', gain: .6 }, { at: { line: 0, f: .5 }, sfx: 'water', gain: .7 }],
      lines: [{ who: 'narrator', text: '八条河，七十二眼泉。来时荒着的山，一座一座，都青了。', style: 'slow, wide, full of quiet joy' }],
      scene: c => { const pan = track(c.t, [[.4, .07], [c.dur - .5, .923]], E.io), wet = ramp(c.t, .2, c.dur - .9, E.lin) * 1.12, edge = onScene('sea', wet, 0, { pan })[0]; return <Cam c={c} path={[[0, 640, 640, 1.9], [2.4, 800, 450, 1]]}><Backdrop scene="sea" pan={pan} depth={1} dry={1} />
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <Clip key={i} x={-10} y={0} w={Math.max(0, edge + 10 + i * 30)} h={900}><g opacity=".2"><Backdrop scene="sea" pan={pan} depth={1} /></g></Clip>)}<Clip x={-10} y={0} w={Math.max(0, edge)} h={900}><Backdrop scene="sea" pan={pan} depth={1} /></Clip><Waters c={c} pan={pan} wet={wet} /></Cam> },
    },
    {
      kind: 'shot', id: 'home', enter: 'fade', pad: 4.2, cues: [{ at: { line: 0, f: 1, dt: .6 }, sfx: 'pluck', gain: .8 }, { at: { line: 0, f: 1, dt: 1.7 }, sfx: 'stamp', gain: .7 }],
      lines: [{ who: 'narrator', text: '水，都通了。', style: 'soft, complete' }],
      scene: c => { const x = track(c.t, [[0, 420], [c.dur, 600, E.lin]]), y = 742 + sway(c.t, 5, 3.1), end = c.at(0, 1) + .4, P: [string, string, number, 'L' | 'R'][] = [['azhou', 'look', -250, 'L'], ['aman', 'think', -130, 'R'], ['husan', 'smug', 5, 'L'], ['laozhou', 'laugh', 125, 'L'], ['qianpo', 'giggle', 245, 'L']]; return <Cam c={c} path={[[0, 800, 520, 1.22], [c.dur, 800, 450, 1]]}><Backdrop scene="sea" pan={.96} depth={.9} />
        <Boat c={c} kind="skiff" x={x} y={758} w={900} /><Side x={x + 65} y={y - 60} w={720} stand={268} stock={+(c.vars.mix ?? 60) / 100} />{P.map(([who, pose, dx, f]) => <Actor key={who} c={c} who={who as 'aman'} pose={pose as 'proud'} x={x + dx} y={y - 74} h={who === 'azhou' ? 262 : 240} face={f} shadow={false} />)}
        <Clip x={x - 460} y={y - 104} w={920} h={160}><Boat c={c} kind="skiff" x={x} y={758} w={900} wake={false} /></Clip>
        <Fade c={c} from={end} d={.9}><T x={1190} y={330} size={190} halo>泉脉</T></Fade><Seal c={c} at={end + 1.1} x={1440} y={270} text="归海" size={112} /></Cam> },
    },
  ],
}

export default film

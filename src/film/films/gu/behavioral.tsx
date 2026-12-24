import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Pile, Prop, T, Tag, clamp, fmt, lerp, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Plaque } from './_parts.tsx'

// 课文的前景理论参数（多数人的中位估计）
const A = .88, LAM = 2.25, WIN = 1500, LOSE = 1000
const gain = (x: number) => x ** A, pain = (x: number) => LAM * x ** A
const EVEN = LOSE * LAM ** (1 / A) // 约 2,513：赢这么多才抵得过输一千
const EV = (WIN - LOSE) / 2 // 250

/* —— 小戥子 —— 一根细杆，中间提绳；左盘「赚」、右盘「赔」，盘子离提绳越远越压秤 */
const REACH = 150 // 赚那头的臂长；赔那头长 2.25 倍
/** (x,y) 是提绳顶端。tip -1 左沉、1 右沉 */
function Deng({ x, y, k = 1, l, r, tip, arm = LAM, la, ra, hi }: { x: number; y: number; k?: number; /** 左右盘里几枚钱 */ l: number; r: number; tip: number; arm?: number; la?: string; ra?: string; hi?: boolean }) {
  const deg = tip * 9.5, th = deg * Math.PI / 180, L = REACH, R = REACH * arm, cy = 74
  const end = (d: number): [number, number] => [d * Math.cos(th), cy + d * Math.sin(th)]
  const pan = (d: number, n: number, name?: string) => { const [px, py] = end(d); return <g><path d={`M${px} ${py}L${px - 62} ${py + 100}M${px} ${py}L${px + 62} ${py + 100}M${px} ${py}V${py + 100}`} stroke="#7a2f22" strokeWidth="3.5" /><Pile x={px} y={py + 116} n={n} w={50} per={5} cols={3} /><path d={`M${px - 76} ${py + 98}Q${px} ${py + 148} ${px + 76} ${py + 98}Z`} fill="#c9cfd0" stroke="#4b5557" strokeWidth="4" />{name && <Tag x={px} y={py + 180} size={38}>{name}</Tag>}</g> }
  const [ax, ay] = end(-L - 20), [bx, by] = end(R + 34)
  return <g transform={`translate(${x} ${y}) scale(${k})`}><path d={`M0 0Q8 34 0 ${cy}`} stroke={C.zhusha} strokeWidth="6" fill="none" />
    <path d={`M${ax} ${ay}L${bx} ${by}`} stroke="#4a2914" strokeWidth="17" strokeLinecap="round" /><path d={`M${ax} ${ay}L${bx} ${by}`} stroke="#efe0bd" strokeWidth="10" strokeLinecap="round" />
    {Array.from({ length: 13 }, (_, i) => { const d = (i - 4) * 37.5; if (d > R + 12) return null; const [px, py] = end(d); return <circle key={i} cx={px} cy={py} r="3.4" fill="#4a2914" /> })}{hi && [L, R].map((d, i) => { const [px, py] = end(d); return <circle key={i} cx={px} cy={py} r="10" fill="none" stroke={C.zhusha} strokeWidth="5" opacity={i ? 1 : .6} /> })}
    {pan(-L, l, la)}{pan(R, r, ra)}<circle cy={cy} r="11" fill="#d8ae56" stroke="#4a2914" strokeWidth="4" /></g>
}
/** 钱婆婆捏着戥子：手的位置和 Actor 同一组数 */
const HELD = { x: 400, y: 955, h: 940 }
const PINCH = spot('qianpo', 'giggle', 'hand', { ...HELD, face: 'L' })

/** 一枚翻个不停的铜钱 */
const Toss = ({ x, y, w, t, spin = 11 }: { x: number; y: number; w: number; t: number; spin?: number }) => <g transform={`translate(${x} ${y}) scale(1 ${Math.max(.08, Math.abs(Math.cos(t * spin)))}) translate(${-x} ${-y})`}><Prop name="coin" x={x} y={y + w / 2} w={w} /></g>
const Bank = ({ soft = 0, dim = 0 }: { soft?: number; dim?: number }) => <Backdrop set="bank" soft={soft} dim={dim} />
const Side = ({ x, y, head, n, good }: { x: number; y: number; head: string; n: string; good: boolean }) => <g><Prop name="coin" x={x} y={y + 65} w={130} /><T x={x} y={y + 128} size={44} color="#f3e2b8">{head}</T><T x={x} y={y + 210} size={72} color={good ? '#bfe3cc' : '#ffc2ae'}>{n}</T></g>
const big = (c: FrameCtx, pose: 'weigh' | 'invite' | 'stern' | 'giggle', x = 800) => <Actor c={c} who="qianpo" pose={pose} x={x} y={1180} h={1040} shadow={false} />

const after = (a: string, sa: string, b: string, sb: string): Line[] => [
  { who: 'qianpo', text: a, style: sa },
  { who: 'qianpo', text: '一半赢一千五，一半输一千，平均每把，倒赚二百五。', style: 'explaining patiently' },
  { who: 'husan', text: '骂谁呢？', style: 'offended', rest: .3 },
  { who: 'qianpo', text: b, style: sb },
]
const said = (a: string): Line[] => [{ who: 'qianpo', text: a, style: 'teasing, reading back' }]
const most = (a: string): Line[] => [{ who: 'qianpo', text: a, style: 'knowing' }, { who: 'qianpo', text: '多数人，怕吃眼前亏，又不肯认吃下的亏。', style: 'wise' }]

const film: Film = {
  id: 'behavioral', title: '偏心的戥子', music: 'yuan',
  logline: '钱婆婆掏出一枚铜钱，这回她不找胡三，她找你。',
  poster: { beat: 'open', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, f: .2 }, sfx: 'coin', gain: .7 }],
      lines: [
        { who: 'husan', text: '婆婆，跟我赌一把！', style: 'eager gambler' },
        { who: 'qianpo', text: '今天不跟你玩。我找看戏的那位。', style: 'sly, turning away' },
        { who: 'qianpo', text: '对，就是你。', style: 'close, playful', rest: .3 },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(2) - .15, 860, 400, 1.12], [c.at(2) + .5, 860, 400, 1.75]]}><Bank />
        <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1, .3), 'whisper']]} x={400} y={850} h={620} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={860} y={860} h={660} />
        {c.t > c.at(1, .15) && (() => { const [x, y] = spot('qianpo', 'giggle', 'hand', { x: 860, y: 860, h: 660 }); return <Prop name="coin" x={x} y={y + 26} w={64} rot={sway(c.t, 5, 1.2)} /> })()}
      </Cam>,
    },
    {
      kind: 'choose', id: 'one', enter: 'cut', auto: 'no',
      lines: [{ who: 'qianpo', text: '一枚好钱，抛一次。正面，我给你一千五。反面，你给我一千。来不来？', style: 'dealing directly with you' }],
      prompt: '正面赢 1,500，反面输 1,000，抛一次，来不来？',
      options: [{ id: 'yes', text: '来！' }, { id: 'no', text: '不来' }],
      scene: c => { const a = ramp(c.t, c.at(0, .24), c.at(0, .36)), b = ramp(c.t, c.at(0, .56), c.at(0, .68)); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Bank soft={1} dim={.25} />{big(c, c.t > c.at(0, .85) ? 'invite' : 'weigh')}
        <g opacity={a}><Side x={270} y={200} head="正面" n="+1,500" good /></g><g opacity={b}><Side x={1330} y={200} head="反面" n="−1,000" good={false} /></g></Cam> },
    },
    {
      kind: 'shot', id: 'react', enter: 'fade', pad: .4, cues: [{ at: { line: 2, dt: -.1 }, sfx: 'wood', gain: .5 }],
      lines: { by: 'one', cases: {
        yes: after('哟，胆子不小。这买卖，你算得过来。', 'impressed', '夸他呢。可换个人，多半不敢来。', 'dry'),
        no: after('不来？多数人都跟你一样。', 'expected it', '没说你。这么划算，怎么就不敢来呢？', 'dry'),
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 1000, 430, 1.4], [c.at(1), 1000, 430, 1.4], [c.at(1) + .6, 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .25, 520, 420, 1.4], [c.at(3), 520, 420, 1.4], [c.at(3) + .5, 800, 450, 1.05]]}><Bank soft={.4} dim={.1} />
        <Actor c={c} who="husan" face="R" pose={[[0, 'whisper'], [c.at(2) - .1, 'panic'], [c.at(3) + .3, 'smug']]} x={430} y={870} h={640} /><Actor c={c} who="qianpo" pose={[[0, c.vars.one === 'yes' ? 'giggle' : 'stern'], [c.at(1), 'weigh'], [c.at(3), 'stern']]} x={1130} y={870} h={680} />
        <Fade c={c} from={c.at(1)} to={c.at(3)}><T x={780} y={150} size={50} color={C.mo} halo>一半 × 1,500 − 一半 × 1,000</T></Fade><Fade c={c} from={c.at(1, .7)} to={c.at(3)}><BigNum v={EV} x={780} y={300} size={130} fmt={v => `+${fmt(v, 0)}`} color={C.zhusha} /></Fade></Cam>,
    },
    {
      kind: 'choose', id: 'two', enter: 'fade', auto: 'toss',
      lines: [{ who: 'qianpo', text: '再来。这回，你已经欠我一千。认账，掏钱走人。要么抛一把，正面两清，反面欠两千。', style: 'raising the stakes' }],
      prompt: '你已经欠了 1,000。认账，还是抛一把？',
      options: [{ id: 'pay', text: '认账，还 1,000' }, { id: 'toss', text: '抛！也许两清' }],
      scene: c => { const d = ramp(c.t, c.at(0, .1), c.at(0, .2)), a = ramp(c.t, c.at(0, .6), c.at(0, .7)), b = ramp(c.t, c.at(0, .8), c.at(0, .9)), v = String(c.vars.two); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Bank soft={1} dim={.3} />{big(c, v ? 'giggle' : c.t > c.at(0, .5) ? 'weigh' : 'stern')}
        <g transform={`translate(0 ${-(1 - d) * 300})`} opacity={d}><Tag x={800} y={90} size={60} color={C.zhusha}>欠 1,000</Tag></g>
        <g opacity={a}><Side x={270} y={200} head="正面" n="两清" good /></g><g opacity={b}><Side x={1330} y={200} head="反面" n="欠 2,000" good={false} /></g></Cam> },
    },
    {
      kind: 'shot', id: 'back1', enter: 'cut', pad: .3, cues: [{ at: .1, sfx: 'coin', gain: .5 }],
      lines: { by: 'one', cases: { yes: said('头一把，算下来划算，你抛了。'), no: said('头一把，明明划算，你不敢抛。') }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 800, 430, 1.15], [c.dur, 800, 430, 1.05]]}><Bank soft={1} dim={.35} />{big(c, 'stern', 1130)}<Memo c={c} on={1} /></Cam>,
    },
    {
      kind: 'shot', id: 'back2', enter: 'cut', pad: .7, cues: [{ at: .1, sfx: 'coin', gain: .5 }],
      lines: { by: 'two', cases: {
        toss: most('这一把，平均下来一文不占，你倒抛了。'),
        pay: most('这一把，你认了账。稳当人，少见。'),
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 800, 430, 1.05], [c.at(1), 800, 430, 1.05], [c.at(1) + .6, 800, 450, 1]]}><Bank soft={1} dim={.35} />{big(c, c.vars.two === 'toss' ? 'giggle' : 'weigh', 1130)}<Memo c={c} on={2} /></Cam>,
    },
    {
      kind: 'shot', id: 'scale', enter: 'fade', pad: .9, cues: [{ at: { line: 0, f: .55 }, sfx: 'coin', gain: .5 }, { at: { line: 1, f: .2 }, sfx: 'drop', gain: .7 }],
      lines: [
        { who: 'qianpo', text: '你心里头，都有这么一把小戥子。一头放赚的，一头放赔的。', style: 'hushed, intimate' },
        { who: 'qianpo', text: '同样一千块，赔的那头沉得多。沉多少？两倍还拐弯。', style: 'revealing a secret' },
      ],
      scene: c => { const p = ramp(c.t, c.at(0, .6), c.at(0, .8)), arm = lerp(1, LAM, ramp(c.t, c.at(1, .1), c.at(1, .4))), tip = track(c.t, [[0, 0], [c.at(1, .12), 0], [c.at(1, .42), 1, E.back]]) + sway(c.t, .06, 2.2); return <Cam c={c} path={[[0, 520, 400, 1.45], [c.at(0, .3), 520, 400, 1.45], [c.at(0, .7), 800, 450, 1], [c.dur, 800, 450, 1]]}><Bank soft={1} dim={.45} />
        <Actor c={c} who="qianpo" face="L" pose="giggle" {...HELD} shadow={false} /><Hang tip={tip} l={10 * p} r={10 * p} arm={arm} la={p > .5 ? '赚 1,000' : undefined} ra={p > .5 ? '赔 1,000' : undefined} hi={c.t > c.at(1, .3)} />
        <Fade c={c} from={c.at(1, .72)}><BigNum v={LAM} x={1290} y={190} size={130} fmt={v => fmt(v, 2)} unit="倍" color={C.zhusha} /></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'need', enter: 'cut', min: 1000, max: 3000, step: 50, start: WIN, auto: 2500, show: '{} 元', bands: [{ max: 2450, id: 'less' }, { max: 2600, id: 'even' }, { max: 3000, id: 'more' }],
      lines: [{ who: 'qianpo', text: '往赚的那头添钱。添到多少，两头才平？', style: 'inviting you to try' }],
      prompt: '反面输 1,000。正面赢多少，这杆戥子才平？',
      scene: c => { const w = +c.vars.need, d = gain(w) / pain(LOSE), tip = clamp((1 - d) * 1.75, -1, 1); return <Cam c={c} path={[[0, 800, 450, 1]]}><Bank soft={1} dim={.45} />
        <Actor c={c} who="qianpo" face="L" pose="giggle" {...HELD} shadow={false} /><Hang tip={tip + sway(c.t, .02, 2.4)} l={w / 100} r={10} la={`赢 ${fmt(w, 0)}`} ra="输 1,000" />
        <T x={1290} y={150} size={60} color={Math.abs(tip) < .06 ? '#bfe3cc' : '#ffc2ae'}>{Math.abs(tip) < .06 ? '两头平了' : tip > 0 ? '还是怕输' : '抢着要抛'}</T></Cam> },
    },
    {
      kind: 'shot', id: 'even', enter: 'fade', pad: .8, cues: [{ at: .3, sfx: 'pluck', gain: .5 }],
      lines: { by: 'need', cases: {
        less: [{ who: 'narrator', text: '还不够。多数人，得赢到两千五百来块，才抵得过输一千。' }],
        even: [{ who: 'narrator', text: '差不多就是这儿。多数人，得赢两千五百来块，才抵得过输一千。' }],
        more: [{ who: 'narrator', text: '用不了这么多。多数人，赢到两千五百来块，就抵得过输一千。' }],
      }, fallback: [] },
      scene: c => { const w = lerp(+c.vars.need, EVEN, ramp(c.t, .2, c.at(0, .45))), tip = clamp((1 - gain(w) / pain(LOSE)) * 1.75, -1, 1); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .3), 800, 450, 1], [c.dur, 700, 500, 1.3]]}><Bank soft={1} dim={.45} />
        <Actor c={c} who="qianpo" face="L" pose="giggle" {...HELD} shadow={false} /><Hang tip={tip + sway(c.t, .02, 2.4)} l={w / 100} r={10} la={`赢 ${fmt(Math.round(w / 10) * 10, 0)}`} ra="输 1,000" /><T x={960} y={330} size={44} color="#f3e2b8">按实验的中位数算</T></Cam> },
    },
    {
      kind: 'shot', id: 'stock', enter: 'scroll', pad: .5, cues: [{ at: { line: 0, f: .4 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'husan', text: '怪不得！涨了一点的，我赶紧卖。跌了的，我死死捂着。', style: 'sudden realization' },
        { who: 'husan', text: '等涨回我的买价，我再走！', style: 'stubborn' },
        { who: 'aman', text: '股票又不记得，你是多少钱买的。', style: 'gentle, plain' },
      ],
      scene: c => { const s = ramp(c.t, c.at(0, .4), c.at(0, .55)), d = ramp(c.t, c.at(0, .6), c.at(1)); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 700, 440, 1.2], [c.at(2) - .1, 700, 440, 1.2], [c.at(2) + .6, 820, 450, 1.02]]}><Backdrop set="tea" soft={.5} />
        <g opacity={1 - s} transform={`translate(${-s * 260} ${-s * 60})`}><Plaque c={c} x={300} y={60} w={180} text="11" size={.5} lit={1} /><T x={300} y={372} size={42} halo>买价 10</T></g>
        <Actor c={c} who="husan" face="R" pose={[[0, 'panic'], [c.at(0, .35), 'smug'], [c.at(1), 'whisper'], [c.at(2, .5), 'broke']]} x={660} y={870} h={650} /><Actor c={c} who="aman" face="L" pose={[[0, 'think'], [c.at(2) - .1, 'point']]} x={1270} y={870} h={640} />
        <Plaque c={c} x={930} y={60 + d * 60} w={190} text={fmt(lerp(10, 6, d), 0)} size={.5} lit={.4} tone={d > .5 ? '#ffb39c' : undefined} /><T x={930} y={384 + d * 60} size={42} halo>买价 10</T></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.5, cues: [{ at: { line: 0, f: .5 }, sfx: 'coin', gain: .5 }],
      lines: [{ who: 'qianpo', text: '下回再疼，先想想这杆戥子。疼归疼，别让疼替你算账。', style: 'warm, closing' }],
      scene: c => { const [x, y] = spot('qianpo', 'giggle', 'hand', { x: 840, y: 870, h: 690 }), k = c.t - c.at(0, .5), up = k > 0 && k < 1.1; return <Cam c={c} path={[[0, 820, 440, 1.15], [c.dur, 850, 410, 1.5]]}><Bank /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(0, .42), 'giggle']]} x={840} y={870} h={690} />
        {c.t < c.at(0, .42) ? null : up ? <Toss x={x} y={y - Math.sin(k / 1.1 * Math.PI) * 190} w={66} t={k} /> : <Prop name="coin" x={x} y={y + 27} w={66} rot={sway(c.t, 5, 1.3)} />}</Cam> },
    },
  ],
}
/** 挂在她手指下的戥子 */
const Hang = (p: { l: number; r: number; tip: number; arm?: number; la?: string; ra?: string; hi?: boolean }) => <Deng x={PINCH[0] + 8} y={PINCH[1] + 6} k={1.25} {...p} />
/** 两回怎么选的，记在两张签上 */
function Memo({ c, on }: { c: FrameCtx; on: 1 | 2 }) {
  const one = c.vars.one === 'yes', two = c.vars.two === 'toss', k = ramp(c.t, .05, .35, E.back)
  const card = (y: number, a: string, b: string, s: number, hot: boolean) => <g transform={`translate(400 ${y}) scale(${s})`} opacity={hot ? 1 : .6}><rect x="-300" y="-110" width="600" height="230" rx="8" fill="#f4e7c6" stroke={C.zhe} strokeWidth="6" /><T x={0} y={-30} size={44} color={C.zhe}>{a}</T><T x={0} y={66} size={80} color={hot ? C.zhusha : C.mo}>{b}</T></g>
  return <g>{card(240, '赢 1,500 或输 1,000', one ? '敢抛' : '不敢抛', on === 1 ? k : 1, on === 1)}{on === 2 && card(520, '已欠 1,000，翻倍或两清', two ? '敢抛' : '认了账', k, true)}</g>
}
export default film

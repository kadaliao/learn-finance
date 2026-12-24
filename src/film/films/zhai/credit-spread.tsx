import { Actor, Backdrop, C, Cam, E, Fade, Prop, Stack, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { bond, pv } from './_parts.tsx'

// 官道一趟 2 块。山路丢货的可能 1.5%，丢了赔掉六成 → 平均每趟少 0.9。保本价 1.02/0.991−1，市价 3.8
const SAFE = 2, HURT = .015 * .6, MKT = 3.8, EVEN = ((1 + SAFE / 100) / (1 - HURT) - 1) * 100, FILL = EVEN - SAFE, PAY = MKT - EVEN // 2.93、0.93、0.87
const net = (b: number) => ((1 + b / 100) * (1 - HURT) - 1) * 100 // 摊上丢货，平均一趟真落手里的
// 另一张票：五年、票面 4%，本来正好卖 100；市场多要 x 个百分点
const TICKET = bond(4, 5), PRICE = (x: number) => pv(TICKET, .04 + x / 100) // 多要 2 → 91.58

/** 镖车：一口箱子、一面旗 */
const Cart = ({ x, y, s = 1, roll = 0, rot = 0, o = 1 }: { x: number; y: number; s?: number; roll?: number; rot?: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
  <path d="M-58 -34L-130 -58" stroke={C.zhe} strokeWidth="8" strokeLinecap="round" transform="scale(-1 1)" /><Prop name="chest" x={0} y={-36} w={92} /><path d="M-62 -40H66V-28H-62Z" fill="#8a5a30" stroke={C.zhe} strokeWidth="4" />
  <path d="M-50 -36V-168" stroke={C.zhe} strokeWidth="6" /><path d="M-50 -168Q-90 -152 -132 -166V-104Q-90 -92 -50 -106Z" fill={C.zhusha} stroke={C.zhe} strokeWidth="3" /><T x={-91} y={-118} size={40} color="#fbe9bd">镖</T>
  <g transform={`translate(0 -22) rotate(${roll})`}><circle r="28" fill="#c49a58" stroke={C.zhe} strokeWidth="7" />{[0, 45, 90, 135].map(a => <path key={a} d="M-26 0H26" stroke={C.zhe} strokeWidth="4" transform={`rotate(${a})`} />)}</g></g>
/** 两条路上下叠着：官道平，山路起伏 */
const hill = (x: number) => 640 - Math.sin(x / 150) * 42 - Math.sin(x / 61 + 1) * 17 - Math.max(0, Math.sin((x - 260) / 340)) * 90
function Routes({ c, drop }: { c: FrameCtx; drop: number }) {
  const line = Array.from({ length: 86 }, (_, i) => i * 20 - 50)
  return <g><path d="M-60 318H1660V372H-60Z" fill="#d9bd85" stroke={C.zhe} strokeWidth="5" /><path d={`M${line.map(x => `${x} ${hill(x)}`).join('L')}L1660 960H-60Z`} fill="#4f7f74" stroke="#2c4f49" strokeWidth="6" /><path d={`M${line.map(x => `${x} ${hill(x) + 13}`).join('L')}`} stroke="#d9bd85" strokeWidth="24" fill="none" />{[90, 330, 590, 1010, 1330, 1540].map((x, i) => <Prop key={x} name="pine" x={x} y={hill(x) + 150 + i % 2 * 40} w={120 + i % 3 * 24} />)}
    {[0, 1, 2, 3].map(i => { const x = (c.t * 150 + i * 460) % 1840 - 120; return <Cart key={i} x={x} y={336} s={.84} roll={c.t * 260} /> })}
    {[0, 1, 2, 3].map(i => { const run = c.t * 130 + i * 460 + 210, bad = i === 2, x = bad ? 860 + (c.t - drop) * 130 : run % 1840 - 120, f = bad ? clamp((c.t - drop) / 1.7) : 0, a = Math.atan2(hill(x + 20) - hill(x - 20), 40) * 180 / Math.PI; return <Cart key={i} x={x} y={hill(x) + 6 + E.in(f) * 330} s={.84} roll={c.t * 230} rot={a + f * 150} o={1 - clamp(f * 2 - 1)} /> })}
  </g>
}
const COL = { safe: '#2c7560', fill: C.zhusha, brave: C.shiqing }
/** 开价台：左边官道稳拿 2 块，右边山路开多少、丢货吃掉多少、真落手里多少 */
const V = (v: number) => 610 - v * 66
function Desk({ c, b }: { c: FrameCtx; b: number }) {
  const n = net(b), up = clamp((n - SAFE) / (MKT - EVEN)), go = b >= EVEN + .6 ? 5 : Math.round(up * 5)
  return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop scene="yan" soft={.7} dim={.22} />
    <path d="M90 130H960V690H90Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" opacity=".95" /><path d={`M130 ${V(0)}H920`} stroke={C.mo} strokeWidth="6" />
    <rect x={190} y={V(SAFE)} width={150} height={V(0) - V(SAFE)} fill={COL.safe} stroke={C.mo} strokeWidth="4" /><T x={265} y={V(0) + 56} size={44}>官道</T><T x={265} y={V(SAFE) - 18} size={50} color={COL.safe}>2 块</T>
    <rect x={530} y={V(Math.max(0, n))} width={150} height={V(0) - V(Math.max(0, n))} fill={n >= SAFE - .02 ? COL.brave : '#9a8a6a'} stroke={C.mo} strokeWidth="4" /><rect x={530} y={V(b)} width={150} height={Math.max(0, V(Math.max(0, n)) - V(b))} fill={COL.fill} opacity=".55" stroke={C.mo} strokeWidth="4" strokeDasharray="9 7" />
    <T x={605} y={V(0) + 56} size={44}>山路</T><T x={605} y={V(b) - 18} size={50}>{`开 ${fmt(b, 1)}`}</T>{b > 1.2 && <T x={700} y={V((b + Math.max(0, n)) / 2) + 6} size={38} anchor="start" color={COL.fill}>丢货吃掉</T>}<T x={700} y={Math.min(594, V(Math.max(0, n)) + 58)} size={42} anchor="start" halo>{`平均落 ${fmt(n, 2)}`}</T>
    <path d={`M150 ${V(SAFE)}H870`} stroke={COL.safe} strokeWidth="4" strokeDasharray="12 9" />
    <Tag x={1260} y={190} size={44}>{`肯走山路的镖车：${go} 辆`}</Tag>{Array.from({ length: 5 }, (_, i) => <Cart key={i} x={1060 + (i % 3) * 170 + (i > 2 ? 85 : 0)} y={i > 2 ? 620 : 420} s={.86} o={i < go ? 1 : .2} />)}
  </Cam>
}
const hold: Line[] = [{ who: 'azhou', text: '那我不卖，一直拿着呢？', style: 'hopeful' }, { who: 'qianpo', text: '东家不赖账，到期还是一百。', style: 'reassuring but careful' }]
const film: Film = {
  id: 'credit-spread', title: '两条镖路', music: 'xing',
  logline: '城里人借钱两厘，阿舟借要三厘八。多出来的一块八，去哪儿了？',
  poster: { beat: 'roads', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, dt: 0 }, sfx: 'wood', gain: .7 }],
      lines: [
        { who: 'azhou', text: '城里官家借一年，两厘。凭什么我，三厘八？', style: 'indignant boatman' },
        { who: 'qianpo', text: '你见过押镖吗？', style: 'unruffled' },
        { who: 'azhou', text: '我借的是钱，又不是请镖师！', style: 'exasperated' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2); return <Cam c={c} path={[[0, 560, 440, 1.2], [q - .1, 560, 440, 1.2], [q + .5, 1200, 430, 1.26], [z - .1, 1200, 430, 1.26], [z + .5, 800, 450, 1]]}><Backdrop set="bank" />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [z - .1, 'oops']]} x={480} y={852} h={700} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [q, 'weigh']]} x={1160} y={846} h={670} /></Cam> },
    },
    {
      kind: 'shot', id: 'roads', enter: 'scroll', pad: .6, cues: [{ at: { line: 0, f: .1 }, sfx: 'wood', gain: .5 }, { at: { line: 1, f: .5 }, sfx: 'drum', gain: .6 }],
      lines: [
        { who: 'qianpo', text: '官道稳当，押一百块的货，走一趟给两块。', style: 'storytelling' },
        { who: 'qianpo', text: '山路又窄又有匪，两百趟里丢三趟。丢了，货得赔进去六成。', style: 'lowering the boom' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 330, 1.3], [c.at(1) - .1, 800, 330, 1.3], [c.at(1) + .8, 800, 450, 1]]}><Backdrop scene="yan" soft={.4} dim={.1} /><Routes c={c} drop={c.at(1, .5)} /><Tag x={440} y={146} size={48} color={COL.safe}>官道：一趟 2 块</Tag><Fade c={c} from={c.at(1, .1)}><Tag x={330} y={446} size={48} color={C.zhusha}>山路：200 趟丢 3 趟</Tag></Fade></Cam>,
    },
    {
      kind: 'dial', id: 'bid', min: 0, max: 6, step: .1, start: 2, auto: 2, show: '{} 块', bands: [{ max: 2.8, id: 'low' }, { max: 3.4, id: 'even' }, { max: 4.4, id: 'ok' }, { max: 6, id: 'high' }],
      lines: [{ who: 'qianpo', text: '你来当东家。山路一趟，开几块，才有人肯走？', style: 'challenging' }], prompt: '山路走一趟，给镖师几块？',
      scene: c => <Desk c={c} b={+c.vars.bid} />,
    },
    {
      kind: 'shot', id: 'deal', enter: 'cut', pad: .5, cues: [{ at: { line: 0, dt: 0 }, sfx: 'wood', gain: .6 }],
      lines: { by: 'bid', cases: {
        low: [{ who: 'husan', text: '算上丢的货，还不如走官道！不去！', style: 'escort captain refusing' }, { who: 'azhou', text: '那……我再添点？', style: 'reluctant' }],
        even: [{ who: 'husan', text: '摊下来跟官道一样？那我干吗担惊受怕？', style: 'escort captain refusing' }, { who: 'azhou', text: '还得往上添？', style: 'dismayed' }],
        ok: [{ who: 'husan', text: '这价，走一趟！丢了算我倒霉！', style: 'escort captain, game' }, { who: 'azhou', text: '……还真有人走。', style: 'surprised' }],
        high: [{ who: 'husan', text: '走走走！我天天走！', style: 'escort captain, thrilled' }, { who: 'azhou', text: '这么贵？东家该换人了！', style: 'alarmed' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars['bid.band']), yes = v === 'ok' || v === 'high'; return <Cam c={c} path={[[0, 940, 440, 1.16], [c.at(1) - .1, 940, 440, 1.16], [c.at(1) + .5, 620, 440, 1.12]]}><Backdrop set="market" /><Cart x={1330} y={840} s={2} /><Actor c={c} who="husan" pose={yes ? 'hype' : v === 'even' ? 'smug' : 'panic'} x={930} y={850} h={690} /><Actor c={c} who="azhou" pose={v === 'ok' ? 'look' : 'oops'} x={430} y={852} h={690} /></Cam> },
    },
    {
      kind: 'shot', id: 'split', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .3 }, sfx: 'coins', gain: .6 }, { at: { line: 1, f: .1 }, sfx: 'coin' }, { at: { line: 1, f: .55 }, sfx: 'coin' }],
      lines: [
        { who: 'qianpo', text: '市面上谈下来，三块八。比官道多一块八。', style: 'closing the haggling' },
        { who: 'qianpo', text: '九毛三，填丢掉的货。剩下八毛七，给敢走的人。', style: 'counting it out in two piles' },
        { who: 'narrator', text: '你借钱多付的这一块八，就叫信用利差。', style: 'clear' },
      ],
      scene: c => { const z = c.at(1), s = ramp(c.t, z, z + .6), o1 = ramp(c.t, c.at(1, .05), c.at(1, .2)), o2 = ramp(c.t, c.at(1, .5), c.at(1, .62)), n = (v: number) => v * 10, w = 150; return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" />
        <Stack x={360} y={620} n={n(SAFE)} w={w} /><T x={360} y={700} size={48}>官道 2 块</T><T x={360} y={190} size={38}>一枚算一毛</T><Fade c={c} from={c.at(0, .4)}><T x={600} y={540} size={90}>+</T></Fade>
        <g opacity={ramp(c.t, c.at(0, .45), c.at(0, .7))}><Stack x={lerp(900, 830, s)} y={620} n={n(FILL)} w={w} /><Stack x={lerp(900, 1230, s)} y={lerp(620 - n(FILL) * 17.6, 620, s)} n={n(PAY)} w={w} />{s < .5 && <T x={900} y={700} size={48} color={C.zhusha}>多 1.8 块</T>}</g>
        <g opacity={o1}><T x={830} y={420} size={72} color={COL.fill}>{fmt(FILL, 2)}</T><T x={830} y={700} size={48} color={COL.fill}>填丢掉的货</T></g><g opacity={o2}><T x={1230} y={420} size={72} color={COL.brave}>{fmt(PAY, 2)}</T><T x={1230} y={700} size={48} color={COL.brave}>给敢走的人</T></g>
        <Fade c={c} from={c.at(2) - .1}><path d="M730 330V290H1330V330" stroke={C.mo} strokeWidth="6" fill="none" /><T x={1030} y={240} size={66} color={C.zhusha}>信用利差 1.8%</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'brave', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .4 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'azhou', text: '丢货的钱都填平了，凭什么还给他八毛七？', style: 'arguing the point' },
        { who: 'husan', text: '凭我趟趟提心吊胆！匪一来，偏偏是满城都难的时候！', style: 'escort captain, heartfelt' },
        { who: 'qianpo', text: '平均起来是平的。扛着那几天的，是他。', style: 'quiet' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2); return <Cam c={c} path={[[0, 480, 440, 1.22], [q - .1, 480, 440, 1.22], [q + .5, 960, 440, 1.2], [z - .1, 960, 440, 1.2], [z + .6, 860, 450, 1.02]]}><Backdrop set="market" /><Cart x={1110} y={838} s={1.5} /><Actor c={c} who="azhou" pose={[[0, 'oops'], [z, 'look']]} x={380} y={852} h={690} /><Actor c={c} who="husan" pose={[[0, 'smug'], [q - .1, 'panic'], [z, 'broke']]} x={800} y={850} h={680} /><Actor c={c} who="qianpo" pose="stern" x={1360} y={846} h={660} /></Cam> },
    },
    {
      kind: 'dial', id: 'fear', min: 0, max: 4, step: .1, start: 0, auto: 2, show: '多要 {}%', bands: [{ max: .4, id: 'calm' }, { max: 4, id: 'scared' }], cues: [{ at: .3, sfx: 'page' }],
      lines: [{ who: 'qianpo', text: '换一张票看。五年的，一年四块，原本正卖一百。山上一传闹匪，人人都要加价。', style: 'introducing another bill, ominous' }], prompt: '换一张五年票：大家多要几厘，它还卖多少？',
      scene: c => <Fear c={c} x={+c.vars.fear} />,
    },
    {
      kind: 'shot', id: 'fall', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .5 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'fear', cases: {
        calm: [{ who: 'azhou', text: '没人怕，就还是一百。', style: 'shrugging' }, { who: 'qianpo', text: '一怕，多要两厘，一百就剩九十一块六。货一趟没丢，票先跌了。', style: 'quiet warning' }, ...hold],
        scared: [{ who: 'azhou', text: '货一趟没丢，票先跌了？', style: 'baffled' }, { who: 'qianpo', text: '跌的是那份怕。多要两厘，一百就剩九十一块六。', style: 'quiet warning' }, ...hold],
      }, fallback: [] },
      scene: c => <Fear c={c} x={track(c.t, [[c.at(1, .15), +c.vars.fear], [c.at(1, .55), 2]])} who />,
    },
    {
      kind: 'shot', id: 'home', enter: 'fade', cues: [{ at: { line: 0, f: .4 }, sfx: 'coins' }],
      lines: [
        { who: 'azhou', text: '一年到了。本钱一百，利钱三块八，一文不少！', style: 'proud' },
        { who: 'qianpo', text: '嗯，回来了。路上没丢。', style: 'softly pleased' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 450, 1.14], [c.at(1), 700, 450, 1.1], [c.dur, 780, 450, 1.04]]}><Backdrop set="bank" /><Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(0, .4), 'hail']]} x={[[0, 120], [1.3, 440, E.out]]} y={852} h={700} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={1180} y={846} h={670} /><path d="M640 684H1010V712H640Z" fill="#8a5a30" stroke={C.zhe} strokeWidth="5" /><path d="M668 712V866M982 712V866" stroke={C.zhe} strokeWidth="18" /><g opacity={ramp(c.t, c.at(0, .38), c.at(0, .46))}>{[0, 1, 2, 3].map(i => <Stack key={i} x={700 + i * 74} y={690} n={i < 3 ? 14 : 4} w={68} />)}</g></Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'cut', pad: 2.4, cues: [{ at: { line: 0, dt: -.2 }, sfx: 'coin' }, { at: { line: 1, f: 1, dt: .4 }, sfx: 'coin', gain: .5 }],
      lines: [
        { who: 'azhou', text: '我都还清了，那一块八，怎么还单放一罐？', style: 'puzzled' },
        { who: 'qianpo', text: '你回来了。总有没回来的。', style: 'tender, unhurried' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1], [c.at(1), 800, 440, 1.02], [c.dur, 800, 470, 1.22]]}><Backdrop set="bank" soft={1} dim={.18} /><Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1, .5), 'muse']]} x={300} y={1090} h={900} shadow={false} /><Actor c={c} who="qianpo" pose="invite" x={1330} y={1090} h={890} shadow={false} />
        <path d="M480 740H1130V900H480Z" fill="#6b4024" stroke={C.zhe} strokeWidth="6" /><Prop name="jar" x={800} y={748} w={270} />
        <g transform="translate(800 590)"><path d="M-104 -48L103 -45L105 47L-102 45Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={17} size={48} color={C.zhusha}>没回来的</T></g>
        {[0, 1].map(i => { const a = c.at(i, i ? 1 : 0) + (i ? .2 : -.4), q = ramp(c.t, a, a + .7, E.in); return q > 0 && q < 1 && <Prop key={i} name="coin" x={lerp(1080, 800, q)} y={lerp(330, 440, q) - Math.sin(q * Math.PI) * 120} w={74} anchor="center" /> })}</Cam>,
    },
  ],
}
function Fear({ c, x, who }: { c: FrameCtx; x: number; who?: boolean }) {
  const p = PRICE(x), Y = (v: number) => 210 + (100 - v) * 21, y = Y(p)
  return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop scene="yan" soft={.3} dim={.1 + x * .1} />{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={(hash(i, 1) * 1900 + c.t * (14 + i * 3)) % 2100 - 250} cy={180 + hash(i, 2) * 520} rx={330} ry={64} fill="#e7e0cf" opacity={.1 * x} />)}
    <path d="M660 150V640" stroke={C.paper} strokeWidth="8" />{[100, 95, 90, 85].map(v => <g key={v}><path d={`M646 ${Y(v)}h28`} stroke={C.paper} strokeWidth="7" /><T x={630} y={Y(v) + 14} size={42} halo anchor="end">{v}</T></g>)}<path d={`M670 ${Y(100)}H1330`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="12 9" />
    <g transform={`translate(990 ${y + 74}) rotate(${sway(c.t, .6 + x * .5, 2.2)})`}><path d="M-270 -74L268 -72L270 76L-268 74Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" /><T x={-20} y={-12} size={42}>五年票，一年付 4 元</T><T x={-20} y={52} size={56} color={C.zhusha}>{`卖 ${fmt(p, 1)} 元`}</T></g>
    <Tag x={1390} y={130} size={42} color={C.zhusha}>{`多要 ${fmt(x, 1)}%`}</Tag>
    {who ? <><Actor c={c} who="azhou" pose="oops" x={270} y={1090} h={860} shadow={false} /><Actor c={c} who="qianpo" pose="stern" x={1440} y={1090} h={640} shadow={false} /></> : <Actor c={c} who="azhou" pose="look" x={270} y={1090} h={860} shadow={false} />}
  </Cam>
}
export default film

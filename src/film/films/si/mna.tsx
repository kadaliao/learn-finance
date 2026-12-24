import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Boat, C, Cam, E, Fade, Slip, Stack, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, sway, type Film, type FrameCtx } from '../../kit/index.ts'
import { Lantern, RedCard } from './_parts.tsx'

// 课文的数，单位元：对门市价 30,000，出 38,000，多付 8,000。每年省的钱按一成折回今天：一年省 1,000 值 10,000。买家自己值 100,000 是自设，换股时用
const MKT = 30000, BID = 38000, PREM = BID - MKT, R = .1, SAY = 10000, OWN = 100000
const EST = { zhou: { who: '老周', y: 400, bid: 33000 }, qian: { who: '钱婆婆', y: 600, bid: 34000 }, husan: { who: '胡三', y: 1000, bid: BID } }
/** 买家和老掌柜各赚多少：现钱全归买家；换股按 100 比 38 分 */
const split = (s: number, stock: boolean) => stock ? [(OWN + MKT + s) * OWN / (OWN + BID) - OWN, (OWN + MKT + s) * BID / (OWN + BID) - BID] : [s - PREM, 0]
const yuan = (v: number) => fmt(v, 0), sgn = (v: number) => Math.abs(v) < .5 ? '0' : (v > 0 ? '+' : '−') + yuan(Math.abs(v)), col = (v: number) => v > .5 ? C.shilv : v < -.5 ? C.zhusha : C.mo

/* —— 隔着一条水的两间铺子。水面宽多少，就是多付了多少；省下的钱是一块块桥板，一块一千 —— */
const Q = 610, XL = 470, U = 80, XR = XL + PREM / 1000 * U
function Shop({ x, w = 420, name, lit = 1, c, flip }: { x: number; w?: number; name: string; lit?: number; c: FrameCtx; flip?: boolean }) {
  const h = 300, y = Q, s = flip ? -1 : 1
  return <g transform={`translate(${x} 0)`}><g stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d={`M${-w / 2} ${y}V${y - h}H${w / 2}V${y}Z`} fill="#8a5a35" />
    <path d={`M${-w * .4} ${y}V${y - h * .56}H${w * .4}V${y}Z`} fill={lit > .5 ? '#f0bb62' : '#3a2a22'} />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-w * .4 + i * w * .1} ${y}V${y - h * .56}`} strokeWidth="3" />)}<path d={`M${-w * .4} ${y - h * .2}H${w * .4}M${-w * .4} ${y - h * .38}H${w * .4}`} strokeWidth="3" />
    <path d={`M${-w / 2} ${y}V${y - h}h20V${y}ZM${w / 2 - 20} ${y}V${y - h}h20V${y}Z`} fill="#6b3a20" />
    <path d={`M${-w * .64} ${y - h + 6}Q${-w * .5} ${y - h - 8} ${-w * .4} ${y - h - 92}H${w * .4}Q${w * .5} ${y - h - 8} ${w * .64} ${y - h + 6}Z`} fill="#2f5f62" />{Array.from({ length: 13 }, (_, i) => { const u = i / 12 * 2 - 1; return <path key={i} d={`M${u * w * .39} ${y - h - 90}Q${u * w * .47} ${y - h - 20} ${u * w * .61} ${y - h + 2}`} fill="none" stroke="#1f4144" strokeWidth="4" /> })}<path d={`M${-w * .42} ${y - h - 104}H${w * .42}v16H${-w * .42}Z`} fill="#1f4144" />
    <path d={`M${-w * .25} ${y - h * .9}H${w * .25}v78H${-w * .25}Z`} fill="#3f2415" stroke={C.nijin} /></g><T x={0} y={y - h * .9 + 57} size={52} color="#f3d58a">{name}</T><Lantern c={c} x={s * w * .54} y={y - h * .62} r={34} on={lit} /></g>
}
const WY = 730
/** 两岸中间的水 */
const Ditch = ({ c, x0, x1 }: { c: FrameCtx; x0: number; x1: number }) => <g><path d={`M${x0} ${WY - 40}H${x1}V1300H${x0}Z`} fill="#3f8f8a" /><path d={`M${x0} ${WY - 40}H${x1}`} stroke="#1f5c60" strokeWidth="5" />{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${lerp(x0 + 30, x1 - 150, hash(i, 2)) + sway(c.t, 14, 3 + i * .3)} ${WY - 14 + i * 24}q30 -10 60 0t60 0`} fill="none" stroke="#cfe8dc" strokeWidth="4" opacity=".6" />)}</g>
/** 岸：条石砌到水里 */
const Bank = ({ x0, x1 }: { x0: number; x1: number }) => <g stroke={C.zhe} strokeWidth="4"><path d={`M${x0} ${Q}H${x1}V1300H${x0}Z`} fill="#8b8f7c" /><path d={`M${x0} ${Q}H${x1}v22H${x0}Z`} fill="#b9b796" />{[0, 1, 2, 3].map(i => <path key={i} d={`M${x0} ${Q + 80 + i * 62}H${x1}`} strokeWidth="3" opacity=".6" />)}</g>
const Plank = ({ x, y = Q, o = 1, w = U }: { x: number; y?: number; o?: number; w?: number }) => <g opacity={o} stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d={`M${x} ${y}h${w}v30h${-w}Z`} fill="#d59a55" /><path d={`M${x + 8} ${y + 11}h${Math.max(0, w - 24)}`} stroke="#8a5a2c" strokeWidth="2.5" /></g>
/** 老掌柜：整个人躲在伞底下，从来不露脸 */
const Old = ({ x, y, h = 230, rot = 0 }: { x: number; y: number; h?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${h / 230})`}><g stroke={C.zhe} strokeWidth={h > 400 ? 2.2 : 4} strokeLinejoin="round"><path d="M-22 -14V0H-2V-14M6 -14V0H26V-14" fill="#2b1c14" /><path d="M-26 -134Q-40 -96 -40 -52Q-44 -28 -52 -10Q0 2 50 -10Q42 -30 38 -54Q38 -98 24 -134Z" fill="#6c7f77" /><path d="M-20 -122Q-4 -92 6 -58Q10 -30 8 -5M-30 -44Q-32 -26 -36 -10M26 -44Q28 -26 32 -10" fill="none" /><path d="M-39 -66Q0 -54 38 -66V-54Q0 -42 -39 -54Z" fill="#7a3b2c" /><path d="M-30 -112Q-56 -92 -44 -70Q-18 -64 0 -78L-6 -92Q-18 -88 -24 -90Z" fill="#7f938a" /><path d="M-2 -92q12 -2 12 8q-4 10 -14 6Z" fill="#e8c39a" /><path d="M46 -62h46v36H46Z" fill="#9c6136" /><path d="M58 -62v-12h22v12" fill="none" /></g><Umbrella x={0} y={-52} h={190} /></g>
interface Bridge { c: FrameCtx; n: number; stock?: boolean; mine?: boolean; go?: number; far?: number; poses?: boolean; children?: ReactNode }
/** n 块桥板。go 是人从岸上往对岸走到哪儿：0 在岸上，1 走到头（够长就上岸，不够就掉下去） */
function Canal({ c, n, stock, mine, go, far = 1, children }: Bridge) {
  const full = n >= 8, stopX = full ? XR + 150 : XL + Math.max(0, n) * U + 34, w = go === undefined ? 0 : clamp(go / .62), f = full || go === undefined ? 0 : clamp((go - .62) / .16), sp = go === undefined ? 0 : clamp((go - .78) / .22), x0 = 380, wetX = Math.max(stopX, XL + (stock ? 270 : 130)), x = lerp(lerp(x0, stopX, w), wetX, f), y = Q + (f > 0 ? f * f * 150 : 0), bob = w > 0 && w < 1 ? Math.abs(Math.sin(w * 22)) * 8 : 0, wet = f >= 1, wy = WY + sway(c.t, 5, 1.8)
  return <><Backdrop set="river" dim={.06} /><Ditch c={c} x0={XL} x1={XR} /><Shop c={c} x={190} name={mine ? '满记' : '城西'} /><Shop c={c} x={XR + 270} name="对门" lit={far} flip /><Bank x0={-700} x1={XL} /><Bank x0={XR} x1={2400} />
    {Array.from({ length: Math.ceil(Math.min(n, 8) - 1e-6) }, (_, i) => <Plank key={i} x={XL + i * U} w={U * clamp(n - i)} y={Q + (full ? 0 : Math.sin(c.t * 2) * i * i * .16)} />)}
    {go !== undefined && !wet && <>{stock && <Old x={x - 105} y={y - bob} rot={f * -50} />}<Actor c={c} who={mine ? 'aman' : 'husan'} pose={(f > 0 ? (mine ? 'shock' : 'panic') : mine ? 'proud' : full && go !== undefined && go >= .62 ? 'smug' : 'hype') as never} x={x} y={y - bob} h={270} tilt={f * 60} shadow={false} /></>}
    {/* 掉进水里：只剩上半身 */}
    {wet && <>{stock && <g><Old x={wetX - 165} y={wy + 90} /></g>}<Actor c={c} who={mine ? 'aman' : 'husan'} pose={(mine ? 'regret' : 'broke') as never} x={wetX} y={wy + 130} h={270} shadow={false} /><path d={`M${XL + 2} ${wy}Q${(XL + XR) / 2} ${wy - 14} ${XR - 2} ${wy}V1300H${XL + 2}Z`} fill="#3f8f8a" opacity=".93" /><path d={`M${XL + 2} ${wy}Q${(XL + XR) / 2} ${wy - 14} ${XR - 2} ${wy}`} stroke="#eaf5ea" strokeWidth="5" fill="none" />{[0, 1].map(i => { const p = (c.t * .7 + i * .5) % 1; return <ellipse key={i} cx={wetX - (stock ? 80 : 0)} cy={wy + 14} rx={(60 + p * 130) * (wetX > XR - 200 || wetX < XL + 200 ? .6 : 1)} ry={10 + p * 18} fill="none" stroke="#eaf5ea" strokeWidth="4" opacity={1 - p} /> })}</>}
    {wet && sp > 0 && sp < 1 && Array.from({ length: 22 }, (_, i) => <circle key={i} opacity={1 - sp ** 4} cx={clamp(wetX + (hash(i) - .5) * 420 * sp, XL + 16, XR - 16)} cy={wy - Math.sin(sp * Math.PI) * (80 + hash(i, 3) * 220)} r={7 + hash(i, 5) * 7} fill="#eaf5ea" stroke={C.shiqing} strokeWidth="2" />)}{children}</>
}
const mineOf = (c: FrameCtx) => c.vars.bid === 'husan'
const card = (k: keyof typeof EST) => EST[k]

const film: Film = {
  id: 'mna', title: '对门', music: 'xing',
  logline: '对门的伞铺今晚开标，价高者得。都说买下来就能省，可谁也没说，多付的那截怎么填。',
  poster: { beat: 'open', t: 7.7 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'gong', gain: .35 }],
      lines: [
        { who: 'laozhou', text: '对门老掌柜要回乡，铺子今晚开标，价高者得。', style: 'reading the red invitation' },
        { who: 'husan', text: '买！两家并一家，多气派！', style: 'eyes lighting up' },
        { who: 'laozhou', text: '又是气派。', style: 'deadpan' },
      ],
      scene: c => <Cam c={c} path={[[0, 1240, 430, 1.4], [c.at(0, .35), 1240, 430, 1.4], [c.at(0, .8), 760, 440, 1.04], [c.at(1), 700, 440, 1.1]]}><Backdrop set="river" dim={.06} /><Ditch c={c} x0={640} x1={1010} /><Shop c={c} x={190} name="满记" /><Shop c={c} x={XR + 270} name="对门" flip /><Bank x0={-700} x1={640} /><Bank x0={1010} x1={2400} />
        <RedCard x={1380} y={500} k={.62} rot={-4} text="开标" /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'doubt']]} x={270} y={870} h={620} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(2) - .1, 'wait']]} x={545} y={870} h={600} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .1, 'hype']]} x={c.t < c.at(0, .4) ? 1900 : lerp(1500, 1070, ramp(c.t, c.at(0, .5), c.at(0, .95)))} y={870} h={620} /></Cam>,
    },
    {
      kind: 'choose', id: 'bid', auto: 'zhou',
      lines: [
        { who: 'laozhou', text: '市价三万。并成一家，能省多少，三个人三种算法。', style: 'laying out three slips' },
        { who: 'husan', text: '我的最多！听我的！', style: 'bragging' },
      ],
      prompt: '对门市价 30,000。照谁的估价去投标？',
      options: [{ id: 'zhou', text: '老周：出 33,000' }, { id: 'qian', text: '钱婆婆：出 34,000' }, { id: 'husan', text: '胡三：出 38,000' }],
      scene: c => { const v = String(c.vars.bid); return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="study" soft={.8} dim={.12} />
        {(['zhou', 'qian', 'husan'] as const).map((k, i) => { const e = card(k), x = 330 + i * 470, on = v === k; return <g key={k} opacity={(v && !on ? .5 : 1) * ramp(c.t, .1 + i * .3, .5 + i * .3)} transform={on ? 'translate(0 -14)' : undefined}>
          <Actor c={c} who={(['laozhou', 'qianpo', 'husan'] as const)[i]} pose={(['abacus', 'weigh', k === 'husan' && c.t > c.at(1) - .1 ? 'hype' : 'smug'] as const)[i] as never} x={x} y={800} h={620} shadow={false} />
          <path d={`M${x - 205} 470h410v230h-410Z`} fill="#f0e0b8" stroke={on ? C.zhusha : C.zhe} strokeWidth={on ? 9 : 4} /><T x={x} y={528} size={42}>{`一年省 ${yuan(e.y)}`}</T><T x={x} y={590} size={42} color={C.shilv}>{`折到今天 ${yuan(e.y / R)}`}</T><T x={x} y={668} size={56} color={C.zhusha}>{`出 ${yuan(e.bid)}`}</T></g> })}</Cam> },
    },
    {
      kind: 'shot', id: 'award', enter: 'cut', pad: .5, cues: [{ at: { line: 0, f: .95 }, sfx: 'gong', gain: .6 }],
      lines: { by: 'bid', cases: {
        zhou: [{ who: 'laozhou', text: '咱们三万三。城西那家，三万八。没咱们的事了。', style: 'calm' }, { who: 'husan', text: '你不听我的，城西听！', style: 'smug, across the water' }],
        qian: [{ who: 'laozhou', text: '咱们三万四。城西那家，三万八。没咱们的事了。', style: 'calm' }, { who: 'husan', text: '你不听我的，城西听！', style: 'smug, across the water' }],
        husan: [{ who: 'laozhou', text: '三万八，全场最高。满记，得标了。', style: 'a little worried' }, { who: 'husan', text: '听我的，没错吧？这下气派了！', style: 'smug' }],
      }, fallback: [] },
      scene: c => { const me = mineOf(c), e = card(c.vars.bid as keyof typeof EST), k = c.at(0, .45); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .1, 800, 450, 1.05], [c.at(1) + .5, me ? 1030 : 1080, 420, 1.28]]}><Backdrop set="market" dim={.2} soft={.5} />
        <Actor c={c} who="aman" pose={me ? [[0, 'think'], [k, 'cheer']] : [[0, 'think'], [k, 'shock']]} x={240} y={850} h={600} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1) - .1, 'smug']]} x={1340} y={850} h={620} />
        <Slip x={me ? 760 : 620} y={400} h={520} size={56} cols={['满记出', me ? '三万八' : c.vars.bid === 'qian' ? '三万四' : '三万三']} />{!me && <Fade c={c} from={k}><Slip x={930} y={400} h={520} size={56} cols={['城西出', '三万八']} /></Fade>}
        <Fade c={c} from={k + .2}><Tag x={me ? 760 : 930} y={640} size={50} color={C.zhusha}>38,000 得标</Tag></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'curse', enter: 'fade', pad: .5, cues: [{ at: { line: 0, f: .55 }, sfx: 'stamp' }],
      lines: [{ who: 'narrator', text: '价高者得。得标的，往往就是估得最高的那个。估高了，可没人拦他。' }],
      scene: c => { const y = 690, h = 46, k = ramp(c.t, c.at(0, .5), c.at(0, .62), E.back); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 850, 440, 1.09]]}><Backdrop set="silk" /><path d={`M150 ${y}H1450`} stroke={C.zhe} strokeWidth="6" />
        {(['zhou', 'qian', 'husan'] as const).map((n, i) => { const e = card(n), m = e.y / R / 1000, x = 370 + i * 430; return <g key={n}>{Array.from({ length: m }, (_, j) => { const q = ramp(c.t, .15 + i * .25 + j * .07, .4 + i * .25 + j * .07, E.out); return q > 0 && <g key={j} opacity={q}><path d={`M${x - 125 + (hash(j, i) - .5) * 14} ${y - (j + 1) * h - (1 - q) * 60}h250v${h - 5}h-250Z`} fill={i === 2 && k > 0 ? '#e08a4a' : '#d59a55'} stroke={C.zhe} strokeWidth="4" /></g> })}
          <T x={x} y={y + 56} size={44}>{e.who}</T><T x={x} y={y - m * h - 26} size={46} halo color={C.shilv}>{`省 ${yuan(e.y / R)}`}</T></g> })}
        {k > 0 && <g transform={`translate(1000 300) scale(${k}) rotate(-7)`}><path d="M-105 -50H105V50H-105Z" fill={C.zhusha} stroke={C.nijin} strokeWidth="6" /><T x={0} y={24} size={68} color="#f3d58a">得标</T></g>}</Cam> },
    },
    {
      kind: 'shot', id: 'gap', enter: 'scroll', pad: .7, cues: [{ at: { line: 0, f: .55 }, sfx: 'wood' }],
      lines: [{ who: 'laozhou', text: '多付了八千，水面就这么宽。省下的钱是桥板。铺到对岸，才算真赚。', style: 'explaining, pointing at the water' }],
      scene: c => { const n = Math.round(ramp(c.t, c.at(0, .42), c.at(0, .68), E.lin) * 4); return <Cam c={c} path={[[0, 800, 450, 1.12], [c.at(0, .3), 800, 450, 1.08], [c.at(0, .5), 800, 450, 1]]}><Canal c={c} n={n} mine={mineOf(c)}>
        <Fade c={c} from={c.at(0, .02)}><path d={`M${XL + 8} 585H${XR - 8}M${XL + 34} 569L${XL + 8} 585L${XL + 34} 601M${XR - 34} 569L${XR - 8} 585L${XR - 34} 601`} fill="none" stroke={C.zhusha} strokeWidth="7" /><T x={(XL + XR) / 2} y={556} size={58} halo color={C.zhusha}>多付 8,000</T></Fade>
        <Fade c={c} from={c.at(0, .5)}><T x={XL + 160} y={692} size={44} halo>一块 1,000</T></Fade></Canal><Fade c={c} from={c.at(0, .6)}><path d="M490 60H1110V176H490Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" /><T x={800} y={136} size={54}>赚 = 省下的 − 多付的</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'seller', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .3 }, sfx: 'coins', gain: .7 }],
      lines: [
        { who: 'aman', text: '那多付的八千，进了谁的口袋？', style: 'thinking it through' },
        { who: 'laozhou', text: '老掌柜的。桥铺不铺得成，还没人知道，他先多拿八千。所以一开标，先笑的，往往是卖家。', style: 'dry' },
        { who: 'aman', text: '……那我也想卖了。', style: 'tempted' },
      ],
      scene: c => { const a = c.at(1, .22), n = ramp(c.t, a, c.at(1, .62), E.lin) * PREM / 1000, hop = c.t > a ? Math.abs(Math.sin(c.t * 5)) * 16 : 0, l = c.at(2) - .15, y = 720; return c.t > l || c.t < c.at(1) - .15 ? <Cam c={c} path={[[0, 800, 430, 1.14], [c.dur, 760, 420, 1.24]]}><Backdrop set="river" soft={.5} /><Actor c={c} who="aman" pose={c.t > l ? 'proud' : 'think'} x={560} y={1080} h={880} shadow={false} /><Actor c={c} who="laozhou" pose={c.t > l ? 'laugh' : 'abacus'} x={1090} y={1080} h={850} shadow={false} /></Cam>
        : <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.07]]}><Backdrop set="market" soft={.6} dim={.08} /><Old x={430} y={y + 60 - hop} h={500} />
          {[0, 1, 2].map(i => <Stack key={i} x={850 + i * 150} y={y} n={MKT / 3000} w={136} />)}<Stack x={1300} y={y} n={n} w={136} /><T x={1000} y={y - 260} size={52} halo>市价 30,000</T><Fade c={c} from={a}><T x={1300} y={y - 220} size={52} halo color={C.zhusha}>多拿 8,000</T></Fade></Cam> },
    },
    {
      kind: 'choose', id: 'pay', auto: 'cash',
      lines: [{ who: 'laozhou', text: '三万八，怎么付？付现钱，过桥的只有买家。拿自家股份换，老掌柜就得一起过桥。', style: 'neutral' }],
      prompt: '替买家拿个主意：38,000 怎么付？',
      options: [{ id: 'cash', text: '付现钱，自己过桥' }, { id: 'stock', text: '换股份，一起过桥' }],
      scene: c => { const v = c.vars.pay, me = mineOf(c); return <Cam c={c} path={[[0, 640, 470, 1.18]]}><Canal c={c} n={3} mine={me} /><Actor c={c} who={me ? 'aman' : 'husan'} pose={(me ? 'think' : 'smug') as never} x={400} y={Q} h={300} shadow={false} /><g opacity={v === 'cash' ? .25 : 1}><Old x={v === 'stock' ? 285 : 1190} y={Q} h={210} /></g></Cam> },
    },
    {
      kind: 'dial', id: 'real', min: 0, max: 100, step: 10, start: 100, auto: 60, show: '兑现 {}%', bands: [{ max: 70, id: 'short' }, { max: 80, id: 'even' }, { max: 100, id: 'over' }],
      lines: [{ who: 'laozhou', text: '说好一年省一千，折到今天一万。真并起来，师傅肯不肯留，熟客认不认，能兑现几成？', style: 'the real question' }],
      prompt: '说好省 10,000，最后兑现几成？',
      scene: c => { const s = +c.vars.real / 100 * SAY, st = c.vars.pay === 'stock', [a, b] = split(s, st); return <Cam c={c} path={[[0, 800, 450, 1]]}><Canal c={c} n={s / 1000} mine={mineOf(c)}><T x={(XL + XR) / 2} y={575} size={44} halo color={s < PREM ? C.zhusha : C.shilv}>{s < PREM ? `还差 ${8 - s / 1000} 块板` : s > PREM ? `多出 ${s / 1000 - 8} 块板` : '刚好铺满'}</T>{s > PREM && Array.from({ length: s / 1000 - 8 }, (_, i) => <Plank key={i} x={XR + 40} y={Q - 32 - i * 32} />)}</Canal>
        <path d="M60 50H1540V212H60Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" /><T x={300} y={100} size={38}>省下的</T><BigNum v={s} x={300} y={180} size={76} fmt={yuan} halo={false} color={C.shilv} /><T x={490} y={172} size={64}>−</T><T x={680} y={100} size={38}>多付的</T><BigNum v={PREM} x={680} y={180} size={76} fmt={yuan} halo={false} color={C.zhusha} /><T x={870} y={172} size={64}>=</T>
        {st ? <><T x={1050} y={100} size={38}>买家</T><T x={1050} y={178} size={66} color={col(a)}>{sgn(a)}</T><T x={1350} y={100} size={38}>老掌柜</T><T x={1350} y={178} size={66} color={col(b)}>{sgn(b)}</T></> : <><T x={1190} y={100} size={38}>买家</T><T x={1190} y={180} size={76} color={col(a)}>{sgn(a)}</T></>}</Cam> },
    },
    {
      kind: 'shot', id: 'cross', enter: 'cut', pad: .9, cues: v => v['real.band'] === 'short' ? [{ at: 2.28, sfx: 'water', gain: 1 }] : [{ at: 1.7, sfx: 'wood' }],
      lines: { by: 'real', cases: {
        short: [{ who: 'laozhou', text: '桥短一截，够不着对岸。要湿了。', style: 'wincing', rest: .2 }],
        even: [{ who: 'laozhou', text: '刚刚够到对岸。忙活一场，一文没赚。', style: 'dry' }],
        over: [{ who: 'laozhou', text: '过去了！省得比多付的多，这才叫赚。', style: 'pleasantly surprised' }],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 520, 500, 1.35], [1.8, c.vars['real.band'] === 'short' ? Math.min(900, 520 + +c.vars.real * 5) : 900, 540, 1.35], [c.dur, c.vars['real.band'] === 'short' ? Math.min(900, 520 + +c.vars.real * 5) : 980, 550, 1.45]]}><Canal c={c} n={+c.vars.real / 10} stock={c.vars.pay === 'stock'} mine={mineOf(c)} go={ramp(c.t, .1, 2.9, E.lin)} /></Cam>,
    },
    {
      kind: 'shot', id: 'who', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .8 }, sfx: 'stamp' }],
      lines: { by: 'pay', cases: {
        cash: [{ who: 'narrator', text: '付的是现钱。老掌柜揣着三万八，早走了。往后是赚是亏，全归买家一家。' }],
        stock: [{ who: 'narrator', text: '换的是股份。往后是赚是亏，老掌柜也得分一份。这回，他走不脱了。' }],
      }, fallback: [] },
      scene: c => { const st = c.vars.pay === 'stock', s = +c.vars.real / 100 * SAY, [a, b] = split(s, st), me = mineOf(c), bad = s < PREM; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.07]]}><Backdrop set="market" soft={.7} dim={.12} />
        <Actor c={c} who={me ? 'aman' : 'husan'} pose={(me ? bad ? 'regret' : 'proud' : bad ? 'broke' : 'smug') as never} x={450} y={850} h={600} /><g transform={st ? undefined : `translate(${ramp(c.t, c.at(0, .25), c.at(0, .7), E.lin) * 620} ${-Math.abs(Math.sin(c.t * 7)) * 8})`}><Old x={1130} y={850} h={500} /></g>
        {bad && [0, 1, 2, 3, 4, 5].map(i => { const p = (c.t * .9 + i * .37) % 1, two = st && i % 2; return <path key={i} d={`M${(two ? 1130 : 450) + (hash(i) - .5) * 190} ${420 + p * 420}q-9 14 0 20q9 -6 0 -20Z`} fill={C.shiqing} opacity={1 - p} /> })}
        <Fade c={c} from={c.at(0, .6)}><T x={450} y={120} size={44} halo>买家</T><T x={450} y={205} size={86} halo color={col(a)}>{sgn(a)}</T></Fade>{st ? <Fade c={c} from={c.at(0, .75)}><T x={1130} y={120} size={44} halo>老掌柜</T><T x={1130} y={205} size={86} halo color={col(b)}>{sgn(b)}</T></Fade> : <Fade c={c} from={c.at(0, .2)}><Tag x={1130} y={160} size={48}>现钱 38,000，落袋</Tag></Fade>}</Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2, cues: [{ at: .8, sfx: 'pluck' }, { at: { line: 2, f: 1, dt: .4 }, sfx: 'pluck' }],
      lines: { by: 'bid', cases: Object.fromEntries((['zhou', 'qian', 'husan'] as const).map(k => [k, [
        k === 'husan' ? { who: 'aman' as const, text: '两盏灯，都归我点了。', style: 'quiet, tired' } : { who: 'aman' as const, text: '对门的灯，换人点了。', style: 'quiet, wistful' },
        ...(k === 'husan' ? [{ who: 'laozhou' as const, text: '省下来没有？', style: 'gentle' }] : [{ who: 'laozhou' as const, text: '眼馋了？', style: 'gentle teasing' }]),
        ...(k === 'husan' ? [{ who: 'aman' as const, text: '……明年再问我。', style: 'small voice', rest: .5 }] : [{ who: 'aman' as const, text: '不急。先看他省不省得下来。', style: 'calm, a little proud', rest: .5 }]),
        { who: 'narrator' as const, text: '买家先付钱，好处后到。' },
      ]])), fallback: [] },
      scene: c => { const on = c.t < .5 ? 1 : c.t < 1 ? 0 : 1, m = c.at(3) - .3; return <Cam c={c} path={[[0, 820, 440, 1.02], [m, 860, 440, 1.08], [c.dur, 1230, 440, 1.36]]}><Backdrop set="river" dim={.3} /><Ditch c={c} x0={620} x1={1010} /><Shop c={c} x={190} name="满记" /><Shop c={c} x={XR + 270} name="对门" lit={on} flip /><Bank x0={-700} x1={620} /><Bank x0={1010} x1={2400} /><rect x="-800" y="-600" width="3200" height="2300" fill="#0b2233" opacity=".34" /><Lantern c={c} x={190 + 227} y={Q - 186} r={34} /><Lantern c={c} x={XR + 270 - 227} y={Q - 186} r={34} on={on} />
        <Boat c={c} kind="skiff" x={815} y={775} w={230} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, mineOf(c) ? 'regret' : 'proud']]} x={300} y={900} h={600} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'wait']]} face="L" x={560} y={900} h={580} shadow={false} /></Cam> },
    },
  ],
}

export default film

import { useId } from 'react'
import { Actor, Arrow, Backdrop, BigNum, Board, C, Cam, Coin, CoinRain, E, Fade, Prop, Ring, Scroll, Slip, Stroke, T, Tag, clamp, fx, fy, hash, lerp, ramp, scrollInner, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Plaques, Rain, You, signed, tone } from './_yan.tsx'

// 全片只有这几个数：约定价 100，一份八块，买一百份，头一个月到期价 105
const K = 100, FEE = 8, N = 100, S1 = 105
const worth = (s: number) => Math.max(s - K, 0), buyer = (s: number) => worth(s) - FEE

/** 后悔药：一张纸。tear 0..1 从中间撕开 */
function Pill({ x, y, h, rot = 0, tear = 0 }: { x: number; y: number; h: number; rot?: number; tear?: number }) {
  const id = useId(), w = h * .547, zig = Array.from({ length: 13 }, (_, i) => [(hash(i, 3) - .5) * w * .09, -h * .54 + i * h * .09] as const), line = zig.map(q => q.join(' ')).join('L')
  const body = <Slip x={0} y={0} h={h} size={h * .068} cols={[{ text: '后悔药', color: C.zhusha, size: h * .078 }, '桐油一坛一百元', '买不买随你', '每份八元不退']} />
  if (tear <= 0) return <g transform={`translate(${x} ${y}) rotate(${rot})`}>{body}</g>
  return <g transform={`translate(${x} ${y}) rotate(${rot})`} data-loose="">{[-1, 1].map(s => <g key={s} transform={`translate(${s * tear * w * .3} ${tear * tear * h * .16}) rotate(${s * tear * 16})`}><clipPath id={`${id}${s}`}><path d={`M${line}L${s * w} ${h * .54}L${s * w} ${-h * .54}Z`} /></clipPath><g clipPath={`url(#${id}${s})`}>{body}</g></g>)}</g>
}
const sideOf = (c: FrameCtx) => String(c.vars.side) as 'aman' | 'husan' | ''

// —— 船坞：油价是水位，约定价是石台 ——
const Y = (s: number) => 690 - (s - 60) * 3.5, DRAFT = 10
const waves = (x0: number, x1: number, y: number, t: number, amp: number) => Array.from({ length: 31 }, (_, i) => `${(x0 + (x1 - x0) * i / 30).toFixed(1)} ${(y + Math.sin(i * .95 + t * 2) * amp + Math.sin(i * .41 - t * 1.4) * amp * .7).toFixed(1)}`).join('L')
function Stone({ x, y, w, h, c = '#8d7a5c' }: { x: number; y: number; w: number; h: number; c?: string }) {
  const H = 46, W = 92, out: [number, number, number, number, number][] = []
  for (let r = 0; r * H < h; r++) for (let i = r % 2 ? -.5 : 0; i * W < w; i++) { const a = Math.max(0, i * W), b = Math.min(w, (i + 1) * W); out.push([x + a, y + r * H, b - a, Math.min(H, h - r * H), hash(r * 7 + x, i * 2 + 3)]) }
  return <g><rect x={x} y={y} width={w} height={h} fill={c} />{out.map(([a, b, bw, bh, q], i) => <g key={i}><rect x={a} y={b} width={bw} height={bh} fill={q > .5 ? '#fff0c8' : '#2a1c10'} opacity={Math.abs(q - .5) * .34} /><path d={`M${a + 3} ${b + bh - 2}V${b + 3}H${a + bw - 3}`} fill="none" stroke="#f3e2b4" strokeWidth="2" opacity=".3" /><path d={`M${a} ${b + bh}H${a + bw}V${b}`} fill="none" stroke={C.zhe} strokeWidth="3" opacity=".62" /></g>)}
    <path d={`M${x} ${y + h}V${y}H${x + w}V${y + h}`} fill="none" stroke={C.zhe} strokeWidth="4" /><path d={`M${x} ${y + 5}H${x + w}`} stroke="#e6d3a4" strokeWidth="9" opacity=".75" />
    {Array.from({ length: Math.floor(w / 26) }, (_, i) => hash(i, x) > .55 && <ellipse key={i} cx={x + 14 + i * 26} cy={y + 9} rx={13 + hash(i, 5) * 9} ry={3.5 + hash(i, 8) * 3} fill="#6d7f3e" opacity=".8" />)}</g>
}
/** 一根绳，两头两个人。s 是油价；rope 0..1 是绳子和筐出不出场；storm 0..1 风雨 */
function Dock({ c, s, rope = 1, storm = 0, side = '', nums = true, zhou = false, stage = 1 }: { c: FrameCtx; s: number; rope?: number; storm?: number; side?: string; nums?: boolean; zhou?: boolean; /** 石台标不标字 */ stage?: number }) {
  const id = useId(), up = worth(s) * 3.5, wy = Y(s), by = Y(K) + DRAFT - up, bob = s > K ? sway(c.t, 3 + storm * 7, 2.6) : 0, tilt = s > K ? sway(c.t, 1 + storm * 3, 3.1, .3) : 0
  const px = 610, qx = 1255, beam = 92, foot = 452 + up, boom = by - 74 + bob, won = buyer(s)
  return <g><Backdrop set="river" dim={.08 + storm * .34} />{storm < .1 && <g opacity={1 - storm * 10}><Prop name="crane-up" x={860 + (c.t * 14) % 500} y={215 - c.t * 3} h={74} /><Prop name="crane-down" x={760 + (c.t * 14) % 500} y={262 - c.t * 3} h={58} /></g>}
    {/* 井：越往下越黑 */}
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3a28" /><stop offset=".55" stopColor="#1d1712" /><stop offset="1" stopColor="#050505" /></linearGradient></defs>
    <rect x="1095" y="330" width="320" height="600" fill={`url(#${id})`} />
    <path d={`M250 ${wy}L${waves(250, 1010, wy, c.t, 3 + storm * 5)}L1010 930L250 930Z`} fill="#2f7f8f" />
    <Stone x={450} y={Y(K) + DRAFT} w={460} h={400} c="#a08b67" />
    <Stone x={-20} y={340} w={270} h={600} /><Stone x={1010} y={262} w={86} h={700} /><Stone x={1414} y={330} w={220} h={620} />
    {/* 水尺 */}
    <rect x="292" y={Y(166)} width="22" height={Y(56) - Y(166)} fill="#f0e0b8" stroke={C.zhe} strokeWidth="3" />{Array.from({ length: 11 }, (_, i) => 60 + i * 10).map(v => <g key={v}><path d={`M292 ${Y(v)}h${v % 20 ? 11 : 22}`} stroke={C.zhe} strokeWidth="3" />{v % 20 === 0 && <T x={278} y={Y(v) + 12} size={34} anchor="end" halo>{v}</T>}</g>)}
    <path d={`M292 ${Y(K + FEE)}H440`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="12 8" opacity={stage} /><T x={328} y={Y(K + FEE) - 12} size={34} anchor="start" color={C.zhusha} halo o={stage}>108 回本</T>
    {/* 架子、滑轮、绳 */}
    {rope > 0 && <g opacity={rope}><path d={`M1053 270V${beam - 6}`} stroke="#6b3f22" strokeWidth="20" strokeLinecap="round" /><path d={`M${px - 50} ${beam - 16}H${qx + 60}`} stroke="#7c4a28" strokeWidth="22" strokeLinecap="round" /><path d={`M${px - 50} ${beam - 21}H${qx + 60}`} stroke="#c79a62" strokeWidth="4" />
      <g fill="none" stroke="#3b2a18" strokeWidth="6"><path d={`M${px} ${boom}V${beam + 14}H${qx}V${foot - 196}`} /></g>{[px, qx].map(q => <g key={q} transform={`translate(${q} ${beam + 10}) rotate(${up * 1.2})`}><circle r="25" fill="#a86a38" stroke={C.zhe} strokeWidth="5" /><path d="M-17 0H17M0 -17V17" stroke={C.zhe} strokeWidth="4" /></g>)}
      <g transform={`rotate(${sway(c.t, 1.1 + storm * 2.5, 3.4)} ${qx} ${beam})`}><path d={`M${qx - 88} ${foot - 58}L${qx} ${foot - 198}L${qx + 88} ${foot - 58}`} fill="none" stroke="#3b2a18" strokeWidth="5" />
        <Actor c={c} who="husan" pose={won > 0 ? 'panic' : 'hype'} x={qx} y={foot} h={200} shadow={false} /><Basket x={qx} y={foot + 14} /></g></g>}
    {/* 船和阿满 */}
    <g transform={`translate(0 ${bob}) rotate(${tilt} ${px + 90} ${by})`}><Actor c={c} who="aman" pose={won > 0 ? 'cheer' : s < K ? 'regret' : 'proud'} x={px + 110} y={by - 26} h={200} shadow={false} /><Prop name="skiff" x={px + 80} y={by + 6} w={380} /></g>
    <path d={`M250 ${wy + 5}L${waves(250, 1010, wy + 5, c.t + 1, 3 + storm * 5)}L1010 930L250 930Z`} fill="#2f7f8f" opacity=".42" /><path d={`M${waves(250, 1010, wy + 2, c.t, 3 + storm * 5)}`} fill="none" stroke="#e9d9a4" strokeWidth="5" />
    {[70, 150, 235, 320].map((d, i) => wy + d < 890 && <path key={d} d={`M${waves(275 + i * 30, 980 - i * 45, wy + d, c.t + i, 2.5)}`} fill="none" stroke="#cfe6dc" strokeWidth="3" opacity={.3 - i * .05} />)}
    {stage > 0 && <T x={680} y={Y(K) + 78} size={46} color="#fbecc4" o={stage}>约定价 100</T>}
    {zhou && <Actor c={c} who="laozhou" pose="sigh" face="R" x={120} y={344} h={230} />}
    {storm > 0 && <Rain t={c.t} o={storm} />}
    {nums && <><Gain v={won} x={395} y={230} who="阿满" />{rope > .5 && <Gain v={-won} x={1500} y={230} who="胡三" />}</>}
    {side === 'aman' && <You x={px + 215} y={by - 130} size={62} />}{side === 'husan' && rope > .5 && <You x={qx + 112} y={foot - 130} size={62} />}
  </g>
}
const Basket = ({ x, y }: { x: number; y: number }) => <g><path d={`M${x - 92} ${y - 74}H${x + 92}L${x + 74} ${y}H${x - 74}Z`} fill="#a9793f" stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" /><g stroke={C.zhe} strokeWidth="2.5" opacity=".55">{[0, 1, 2].map(i => <path key={i} d={`M${x - 88 + i * 5} ${y - 56 + i * 18}H${x + 88 - i * 5}`} />)}{[-3, -2, -1, 0, 1, 2, 3].map(i => <path key={i} d={`M${x + i * 25} ${y - 72}L${x + i * 20} ${y - 2}`} />)}</g><path d={`M${x - 95} ${y - 76}H${x + 95}`} stroke="#d2a35f" strokeWidth="11" strokeLinecap="round" /></g>
const Gain = ({ v, x, y, who }: { v: number; x: number; y: number; who: string }) => <g><T x={x} y={y - 78} size={36} halo>{`${who}每份`}</T><T x={x} y={y} size={84} halo color={tone(v)}>{signed(v)}</T></g>
/** 八枚铜钱排一行，前 back 枚捡得回来 */
function Row({ c, x, y, at, back }: { c: FrameCtx; x: number; y: number; at: number; back: number }) {
  return <g>{Array.from({ length: FEE }, (_, i) => { const got = i < back ? ramp(c.t, at + i * .13, at + i * .13 + .3, E.back) : 0; return <g key={i}><circle cx={x + i * 86} cy={y} r="36" fill="none" stroke={C.zhusha} strokeWidth="4" strokeDasharray="9 8" opacity=".75" />{got > 0 && <Coin x={x + i * 86} y={y - (1 - got) * 90} w={76 * Math.max(.2, got)} />}</g> })}</g>
}

const film: Film = {
  id: 'options', title: '后悔药', music: 'xing',
  logline: '世上没有后悔药卖。胡三偏说有，八块钱一份。',
  poster: { beat: 'paper', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'hawk', enter: 'cut', cues: [...Array.from({ length: 7 }, (_, i) => ({ at: .5 + i * .22, sfx: 'wood' as const, gain: .35 }))],
      lines: [
        { who: 'husan', text: '后悔药！卖后悔药喽！', style: 'hawking wares at the top of his voice' },
        { who: 'aman', text: '世上哪有后悔药卖？', style: 'scoffing' },
        { who: 'husan', text: '你下个月要买桐油。怕涨，又怕跌，对不对？', style: 'knowing, reeling her in' },
      ],
      scene: c => <Cam c={c} path={[[0, 960, 330, 1.32], [c.at(1) - .3, 900, 380, 1.2], [c.at(1) + .8, 800, 450, 1], [c.dur, 810, 460, 1.05]]}>
        <Backdrop set="tea" /><Plaques to="后悔药八块一份" flip={(c.t - .4) / .22} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2) - .05, 'whisper']]} x={1060} y={868} h={590} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'doubt'], [c.at(2, .5), 'think']]} x={[[0, -260], [c.at(1) + .3, 560, E.out]]} y={868} h={590} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'paper', cues: [{ at: .1, sfx: 'page' }],
      lines: [
        { who: 'husan', text: '拿着这张纸，月底一百块一坛。涨上天，我也得卖你。', style: 'salesman patter' },
        { who: 'aman', text: '那要是跌了呢？' },
        { who: 'husan', text: '撕了，上别处买去。八块一份，不退。', style: 'breezy' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 430, 1.07]]}>
        <Backdrop set="tea" soft={1} dim={.3} />
        <Actor c={c} who="aman" pose="think" x={225} y={1230} h={1080} shadow={false} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2) - .05, 'smug']]} x={1440} y={1230} h={1080} shadow={false} />
        <Pill x={790} y={410} h={730} rot={-2} />
        <Ring x={818} y={345} rx={48} ry={232} p={ramp(c.t, c.at(0, .3), c.at(0, .55))} />
        <Ring x={733} y={295} rx={46} ry={176} p={ramp(c.t, c.at(2, .02), c.at(2, .25))} color={C.shiqing} />
        <Ring x={654} y={325} rx={46} ry={204} p={ramp(c.t, c.at(2, .6), c.at(2, .85))} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'pay', enter: 'cut', cues: [{ at: { line: 0, f: .2 }, sfx: 'coins' }, { at: { line: 1, f: .55 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'aman', text: '来一百份！', style: 'decisive, slapping the table' },
        { who: 'laozhou', text: '想好了？她能反悔，你可不能。', style: 'raising an eyebrow' },
        { who: 'husan', text: '怕什么？八百块，白赚！', style: 'gleeful' },
      ],
      scene: c => {
        const t0 = c.at(0, .2), can = c.at(1, .35), must = c.at(1, .7), cash = c.at(2, .3)
        return <Cam c={c} path={[[0, 800, 450, 1.06], [c.at(2), 800, 450, 1.06], [c.at(2) + .9, 930, 545, 1.2]]}>
          <Backdrop set="tea" /><Plaques to="后悔药八块一份" flip={9} />
          <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1) - .05, 'wait']]} x={[[0, 860], [.6, 800, E.out]]} y={770} h={560} />
          <Actor c={c} who="aman" pose="cheer" x={420} y={860} h={640} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2) - .05, 'smug']]} x={1180} y={860} h={640} />
          {Array.from({ length: FEE }, (_, i) => { const q = ramp(c.t, t0 + i * .1, t0 + i * .1 + .75); return q > 0 && q < 1 ? <Coin key={i} x={lerp(600, 1080, q)} y={lerp(400, 480, q) - Math.sin(q * Math.PI) * 210} w={62} rot={q * 400} /> : null })}
          <g opacity={1 - ramp(c.t, c.at(2) - .1, c.at(2) + .3)}><Fade c={c} from={can}><Tag x={420} y={590} size={44}>可买可不买</Tag></Fade></g>
          <Fade c={c} from={must}><Tag x={1195} y={590} size={44} color={C.zhusha}>叫卖就得卖</Tag></Fade>
          <BigNum v={N * FEE * ramp(c.t, cash, cash + .7)} x={950} y={455} size={92} unit="元" color={C.shilv} o={ramp(c.t, cash, cash + .15)} />
        </Cam>
      },
    },
    {
      kind: 'choose', id: 'side', auto: 'aman',
      lines: [{ who: 'narrator', text: '这桩买卖，你站哪边？' }],
      prompt: '你站哪一边？后面的账按你这边算',
      options: [{ id: 'aman', text: '买药的阿满' }, { id: 'husan', text: '卖药的胡三' }],
      scene: c => { const v = sideOf(c), dimL = v === 'husan' ? .45 : 0, dimR = v === 'aman' ? .45 : 0
        return <g><Backdrop set="market" soft={1} dim={.12} />
          <path d="M0 0H830L770 900H0Z" fill="#a9cdb8" opacity=".42" /><path d="M830 0H1600V900H770Z" fill="#d98f77" opacity=".4" /><Stroke pts={[[830, 0], [812, 270], [790, 600], [770, 900]]} w={12} taper={0} />
          <Actor c={c} who="aman" pose="proud" x={300} y={1010} h={880} shadow={false} /><Actor c={c} who="husan" pose="smug" x={1330} y={1010} h={880} shadow={false} />
          <T x={625} y={250} size={56} halo>付 8 元</T><T x={625} y={335} size={40} halo>用不用，她说了算</T><T x={1000} y={450} size={56} halo>收 8 元</T><T x={1000} y={535} size={44} halo>卖不卖，听她的</T>
          <path d="M0 0H830L770 900H0Z" fill="#0b2233" opacity={dimL} /><path d="M830 0H1600V900H770Z" fill="#0b2233" opacity={dimR} />
          {v === 'aman' && <You x={625} y={130} size={110} />}{v === 'husan' && <You x={1000} y={345} size={110} />}
        </g> },
    },
    {
      kind: 'shot', id: 'month', enter: 'scroll', cues: [{ at: { line: 0, f: .55 }, sfx: 'wood' }],
      lines: [
        { who: 'narrator', text: '一个月到了。油价，一百零五。' },
        { who: 'aman', text: '涨了五块，可这张纸花了我八块。用了也是亏呀。', style: 'puzzled, doing sums' },
      ],
      scene: c => { const h = 560, x = 640, y = 860, v = Math.round(track(c.t, [[c.at(0, .3), K], [c.at(0, .85), S1]])), [hx, hy] = spot('aman', 'think', 'hand', { x, y, h: 620 })
        return <Cam c={c} path={[[0, 1010, 420, 1.45], [c.at(1) - .2, 1000, 430, 1.4], [c.at(1) + .9, 810, 470, 1.12]]}>
          <Backdrop set="market" /><Board x={1070} y={840} h={h} lines={['桐油', String(v), '元一坛']} size={62} />
          <Prop name="jar" x={1300} y={850} h={190} shadow /><Prop name="jar" x={1420} y={868} h={210} shadow />
          <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1), 'regret']]} x={x} y={y} h={620} />{sideOf(c) === 'aman' && <You x={x - 150} y={360} />}
          <Fade c={c} from={c.at(1)}><Pill x={hx + 46} y={hy + 40} h={200} rot={9} /></Fade>
        </Cam> },
    },
    {
      kind: 'choose', id: 'use', auto: 'yes',
      lines: [{ who: 'laozhou', text: '今天不用，就作废了。你替她定。' }],
      prompt: '今天到期，市价 105 元。这张纸用不用？',
      options: [{ id: 'yes', text: '用，按 100 买' }, { id: 'no', text: '不用，反正是亏' }, { id: 'wait', text: '等涨过 108 再用' }],
      scene: c => <Cam c={c} path={[[0, 800, 430, 1.03], [c.dur, 800, 420, 1.08]]}><Backdrop set="market" soft={1} dim={.28} />
        <Actor c={c} who="aman" pose="think" x={270} y={1220} h={1080} shadow={false} /><Actor c={c} who="laozhou" pose="abacus" x={1370} y={1220} h={1050} shadow={false} />
        <Pill x={690} y={385} h={560} rot={-3} />
        {([['市价', 105, C.zhusha], ['纸上', 100, C.touqing], ['已经花了', 8, C.zheshi]] as const).map(([a, n, col], i) => <g key={a}><T x={985} y={205 + i * 175} size={36} halo>{a}</T><T x={985} y={290 + i * 175} size={88} color={col} halo>{n}</T></g>)}
      </Cam>,
    },
    {
      kind: 'shot', id: 'sunk', enter: 'fade', pad: 1, cues: [0, 1, 2, 3, 4].map(i => ({ at: { line: 1, f: .5, dt: i * .13 }, sfx: 'coin' as const, gain: .35 })),
      lines: { by: 'use', cases: { yes: sunk('对，该用。'), no: sunk('不用？那八块全丢了。'), wait: sunk('今天就到期，没得等了。') }, fallback: [] },
      scene: c => {
        const s = { x: 700, y: 400, w: 1260, h: 740 }, q = scrollInner(s), on = c.at(1, .08), use = c.at(1, .48), rule = c.at(2), f = { x: q.x0 + 90, w: q.w - 180 }, X = (v: number) => f.x + (v - 94) / 20 * f.w, ly = 574
        return <Cam c={c} path={[[0, 790, 440, 1.03], [c.dur, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.25} />
          <Scroll {...s} open={ramp(c.t, .1, .9, E.out)}>
            <T x={q.x0 + 60} y={248} size={48} o={ramp(c.t, .7, 1)}>不用</T><Fade c={c} from={on}><Row c={c} x={360} y={232} at={99} back={0} /></Fade><T x={1140} y={254} size={72} color={C.zhusha} o={ramp(c.t, on + .3, on + .6)}>{signed(-FEE)}</T>
            <T x={q.x0 + 60} y={388} size={48} o={ramp(c.t, .7, 1)}>用了</T><Fade c={c} from={on}><Row c={c} x={360} y={372} at={use} back={worth(S1)} /></Fade><T x={1140} y={394} size={72} color={C.zhusha} o={ramp(c.t, use + .8, use + 1.1)}>{signed(buyer(S1))}</T>
            {c.t > rule - .3 && <g opacity={ramp(c.t, rule - .3, rule + .1)}><Stroke pts={Array.from({ length: 21 }, (_, i) => [f.x + f.w * i / 20, ly] as const)} w={8} />
              <rect x={X(100)} y={ly - 8} width={(X(114) - X(100)) * ramp(c.t, c.at(2, .08), c.at(2, .4))} height="16" fill={C.nijin} opacity=".85" /><rect x={X(108)} y={ly - 8} width={(X(114) - X(108)) * ramp(c.t, c.at(2, .65), c.at(2, .9))} height="16" fill={C.shilv} />
              {([[100, '100 就该用', .1, C.zheshi], [108, '108 才算赚', .6, C.shilv]] as const).map(([v, s, k, col]) => <g key={v} opacity={ramp(c.t, c.at(2, k), c.at(2, k + .12))}><path d={`M${X(v)} ${ly - 20}V${ly + 20}`} stroke={col} strokeWidth="7" /><T x={X(v) + 10} y={ly - 36} size={40} color={col}>{s}</T></g>)}
              <Coin x={X(S1)} y={ly} w={50} /><T x={X(S1)} y={ly + 40} size={34}>105</T></g>}
          </Scroll>
          <Actor c={c} who="laozhou" pose="abacus" x={1430} y={1010} h={850} shadow={false} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'dock', enter: 'ink', cues: [{ at: { line: 0, f: .4 }, sfx: 'water', gain: .5 }, { at: { line: 1, f: .5 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'narrator', text: '油价，就像水位。水涨，船跟着涨。' },
        { who: 'narrator', text: '水退了，船搁在石台上，再也不往下掉。' },
        { who: 'narrator', text: '那八块钱，买的就是这块石台。' },
      ],
      scene: c => { const s = track(c.t, [[c.at(0, .42), 104], [c.at(0, .95), 138], [c.at(1), 138], [c.at(1, .5), 100, E.lin], [c.at(1, .95), 72, E.out]]), k = ramp(c.t, c.at(2), c.at(2) + .5)
        return <Cam c={c} path={[[0, 640, 430, 1.32], [c.at(2) - .2, 640, 440, 1.32], [c.at(2) + 1, 660, 520, 1.6]]}><Dock c={c} s={s} rope={0} nums={false} stage={ramp(c.t, c.at(1, .4), c.at(1, .6))} />
          {k > 0 && <><Ring x={680} y={Y(K) + 62} rx={190} ry={54} p={k} /></>}</Cam> },
    },
    {
      kind: 'shot', id: 'again', enter: 'cut', cues: [{ at: { line: 1, f: 0 }, sfx: 'sweep', gain: .6 }],
      lines: [
        { who: 'husan', text: '上个月净赚三百！我接着卖！', style: 'crowing' },
        { who: 'laozhou', text: '台风可要来了。', style: 'flat, ominous' },
      ],
      scene: c => { const st = ramp(c.t, c.at(1) - .3, c.at(1) + 1.2) * .5
        return <Cam c={c} path={[[0, 1240, 400, 1.85], [c.at(1) - .4, 1240, 410, 1.75], [c.at(1) + .9, 800, 450, 1]]}><Dock c={c} s={K} storm={st} nums={false} zhou />
          <Fade c={c} from={c.at(0, .3)} to={c.at(1) - .5}><T x={1395} y={300} size={62} halo color={C.shilv}>{signed(-buyer(S1) * N)}</T></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'price', min: 60, max: 160, step: 5, start: 100, auto: 150, show: '{} 元', bands: [{ max: 100, id: 'low' }, { max: 105, id: 'mid' }, { max: 160, id: 'high' }],
      lines: [{ who: 'narrator', text: '这回你当老天爷。月底的油价，你来定。' }],
      prompt: '拨油价，看看绳子两头的人',
      scene: c => { const s = +c.vars.price; return <Dock c={c} s={s} side={sideOf(c)} storm={clamp((s - 100) / 70)} zhou /> },
    },
    {
      kind: 'shot', id: 'fate', enter: 'fade', pad: 1.6, cues: v => +v.price <= K ? [{ at: { line: 0, f: .7 }, sfx: 'page', gain: .9 }, { at: { line: 1, f: .1 }, sfx: 'coins' }] : [{ at: { line: 0, f: .1 }, sfx: 'stamp' }, ...(+v.price > 108 ? [{ at: { line: 1 }, sfx: 'gong' as const, gain: .5 }] : [])],
      lines: { by: 'price', cases: {
        low: [{ who: 'aman', text: '没涨？那就不用了，撕了！', style: 'carefree' }, { who: 'husan', text: '哈哈，又白赚八百！', style: 'cackling' }],
        mid: [{ who: 'aman', text: '涨得不多。用了，少亏几块。', style: 'practical' }, { who: 'husan', text: '少赚点，也是赚嘛。', style: 'smug' }],
        high: [{ who: 'aman', text: '一百块一坛，给我来一百坛！', style: 'triumphant' }, { who: 'husan', text: '我……我手里没有油啊！', style: 'voice cracking in panic' }, { who: 'laozhou', text: '那就照市价买来，一百卖给她。', style: 'deadpan' }],
      }, fallback: [] },
      scene: c => {
        const s = +c.vars.price, w = -buyer(s) * N, hi = s > 108, low = s <= K, a1 = c.at(1), last = hi ? c.at(2, .2) : c.at(1, .3), h = hi ? 700 : 640
        return <Cam c={c} path={hi ? [[0, 760, 440, 1.05], [a1 - .2, 760, 440, 1.05], [a1 + .5, 1120, 430, 1.4], [c.at(2) - .1, 1120, 430, 1.4], [c.at(2) + .8, 800, 450, 1]] : [[0, 700, 440, 1.12], [a1, 700, 440, 1.12], [a1 + .8, 900, 450, 1.08]]}>
          <Backdrop set="market" dim={hi ? .3 : .02} />
          {hi && c.t > c.at(2) - .3 && <Actor c={c} who="laozhou" pose="sigh" x={505} y={760} h={500} o={ramp(c.t, c.at(2) - .3, c.at(2))} />}
          <Board x={800} y={800} h={470} lines={['桐油', String(s), '元一坛']} size={52} />
          <Actor c={c} who="aman" pose={low ? [[0, 'think'], [c.at(0, .55), 'doubt']] : hi ? 'cheer' : 'think'} x={300} y={870} h={h} />
          <Actor c={c} who="husan" pose={hi ? [[0, 'hype'], [a1 - .05, 'panic'], [c.at(2) - .05, 'broke']] : low ? 'hype' : [[0, 'hype'], [a1 - .05, 'smug']]} x={1290} y={870} h={h} tilt={hi ? [[a1, 0], [a1 + .3, 5]] : 0} />
          {low ? <Pill x={572} y={385} h={300} rot={-5} tear={ramp(c.t, c.at(0, .68), c.at(0, .68) + .9)} /> : (!hi || c.t < c.at(2)) && <Pill x={hi ? track(c.t, [[a1 - .7, 590], [a1 + .1, 1040]]) : 540} y={hi ? track(c.t, [[a1 - .7, 330], [a1 + .1, 420]]) : 400} h={hi ? 250 : 300} rot={7} />}
          {low && <CoinRain c={c} from={a1 + .1} x={1230} y={860} n={16} spread={460} w={56} d={1} />}
          {hi && c.t > c.at(2) && <Arrow from={[920, 440]} to={[1120, 520]} bend={-.3} w={12} p={ramp(c.t, c.at(2, .1), c.at(2, .45))} />}
          {c.t > last && <><T x={880} y={110} size={42} halo o={ramp(c.t, last, last + .2)}>胡三这一百份</T><BigNum v={w * ramp(c.t, last, last + .9, E.out)} x={880} y={222} size={112} fmt={v => signed(v)} unit="元" color={tone(w)} /></>}
          {hi && <Rain t={c.t} o={.6} />}
          {sideOf(c) === 'aman' ? (c.t < a1 - .1 || (hi && c.t > c.at(2) - .1)) && <You x={150} y={250} /> : c.t > a1 - .1 && <You x={hi ? 1535 : 1500} y={330} />}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'mirror', enter: 'scroll', pad: 2.2, cues: [{ at: { line: 2, f: .3 }, sfx: 'drop' }],
      lines: [
        { who: 'narrator', text: '买的人，最多丢八块。' },
        { who: 'narrator', text: '卖的人，最多赚八块。', rest: .1 },
        { who: 'narrator', text: '赔起来，没有底。' },
      ],
      scene: c => {
        const f = { x: 400, y: 90, w: 800, h: 600, x0: 60, x1: 160, y0: -60, y1: 60 }, a = c.at(0), b = c.at(1), z = c.at(2), side = sideOf(c), s = +c.vars.price, tot = (buyer(S1) + buyer(s)) * N * (side === 'husan' ? -1 : 1), end = ramp(c.t, z + .7, z + 1.1)
        const kink = (g: (v: number) => number, p: number, col: string, dy: number) => { const to = lerp(60, 160, p); return <Stroke w={13} color={col} taper={.01} pts={(to > K ? [[60, g(60)], [80, g(80)], [K, g(K)], [(K + to) / 2, g((K + to) / 2)], [to, g(to)]] : [[60, g(60)], [Math.max(60.1, to), g(to)]]).map(([u, v]) => [fx(f, u), fy(f, v) + dy] as const)} /> }
        return <g><Backdrop set="silk" dim={.05} />
          <Stroke pts={Array.from({ length: 21 }, (_, i) => [f.x - 20 + (f.w + 60) * i / 20, fy(f, 0)] as const)} w={6} p={ramp(c.t, .5, 1)} /><T x={f.x + f.w + 30} y={fy(f, 0) + 52} size={36}>油价</T><path d={`M${fx(f, K)} ${fy(f, 0) - 12}v24`} stroke={C.mo} strokeWidth="5" /><T x={fx(f, K) - 6} y={fy(f, 0) + 104} size={36} anchor="end">100</T>
          {kink(buyer, ramp(c.t, a, a + 1.6), C.shiqing, 0)}{c.t > b && kink(v => -buyer(v), ramp(c.t, b, z + 1), C.zhusha, 0)}
          <Fade c={c} from={a + .6}><T x={fx(f, 78)} y={fy(f, -FEE) + 52} size={44} color={C.shiqing}>−8</T></Fade><Fade c={c} from={b + .4}><T x={fx(f, 78)} y={fy(f, FEE) - 24} size={44} color={C.zhusha}>+8</T></Fade>
          {c.t > z && <Arrow from={[fx(f, 156), fy(f, -50)]} to={[fx(f, 172), fy(f, -72)]} bend={0} w={13} p={ramp(c.t, z + .8, z + 1.3)} />}
          <Actor c={c} who="aman" pose="cheer" x={205} y={850} h={600} /><Actor c={c} who="husan" pose={[[0, 'hype'], [z, 'panic']]} x={1435} y={850} h={600} />
          <T x={fx(f, 140)} y={fy(f, 32) - 60} size={44} color={C.shiqing} anchor="end" o={ramp(c.t, a + 1.3, a + 1.6)}>买的人</T><T x={fx(f, 134)} y={fy(f, -32) + 30} size={44} color={C.zhusha} anchor="end" o={ramp(c.t, z + .3, z + .6)}>卖的人</T>
          {side && end > 0 && <g opacity={end}><You x={side === 'aman' ? 480 : 480} y={122} size={90} /><T x={545} y={112} size={36} anchor="start">两个月合计</T><T x={545} y={178} size={62} anchor="start" color={tone(tot)}>{`${signed(tot)} 元`}</T></g>}
        </g>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.4, cues: [...[3, 4].map(i => ({ at: { line: 0, f: .55, dt: (i - 3) * .22 }, sfx: 'wood' as const, gain: .6 })), { at: { line: 2, dt: .9 }, sfx: 'pluck' }],
      lines: [
        { who: 'husan', text: '涨价！下个月，十八块一份！', style: 'slamming the counter' },
        { who: 'aman', text: '凭什么是十八？', style: 'sharp' },
        { who: 'husan', text: '我……喊的。', style: 'deflating, sheepish' },
      ],
      scene: c => <Cam c={c} path={[[0, 1000, 340, 1.3], [c.at(1) - .2, 960, 360, 1.25], [c.at(1) + .5, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.02], [c.at(2) + 1.3, 950, 525, 1.45]]}>
        <Backdrop set="tea" /><Plaques from="后悔药八块一份" to="后悔药十八一份" flip={(c.t - c.at(0, .5)) / .22 + 3} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'doubt']]} x={570} y={868} h={590} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2) - .1, 'whisper']]} x={1100} y={868} h={590} />
      </Cam>,
    },
  ],
}
function sunk(first: string): Line[] {
  return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '八块早花了。用它，捡回五块，只亏三块。', style: 'brisk and matter-of-fact' }, { who: 'laozhou', text: '过了一百就该用，过了一百零八才算赚。', style: 'brisk, clear' }]
}
export default film

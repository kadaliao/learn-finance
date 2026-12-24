import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, Coin, E, Fade, Pile, Stroke, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { signed, tone } from './_yan.tsx'

// 名义本金一百万，死的 3%，牌子翻到 3.5% 又翻到 2.6%。一枚铜钱代表一千
const N = 1_000_000, FIX = 3, UP = 3.5, DOWN = 2.6, BAD = 5
const pay = (r: number) => N * r / 100, net = (r: number) => pay(r) - pay(FIX) // 3.5 → 5,000；2.6 → −4,000
const yuan = (v: number) => fmt(v, 0), coins = (v: number) => Math.abs(v) / 1000, one = (v: number) => fmt(v, 1)

/** 钱庄门口的利率牌。r 可以是动画中的值，flip 0..1 是正在翻 */
function Rate({ x, y, r, flip = 1, k = 1 }: { x: number; y: number; r: number; flip?: number; k?: number }) {
  const s = Math.max(.04, Math.abs(Math.cos(flip * Math.PI)))
  return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-92 -150V-104M92 -150V-104" stroke="#3b2a18" strokeWidth="7" /><path d="M-150 -106H150V112H-150Z" fill="#5a2f1a" stroke={C.zhe} strokeWidth="6" /><path d="M-134 -90H134V96H-134Z" fill="none" stroke={C.nijin} strokeWidth="4" />
    <T x={0} y={-40} size={42} color="#f3dca4">今日利率</T><g transform={`translate(0 36) scale(1 ${s})`}><rect x="-116" y="-56" width="232" height="104" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={28} size={80} color={C.zhusha}>{`${one(r)}%`}</T></g></g>
}
/** 贴了封条的箱子。open 0..1 掀开，里头是空的 */
function Box({ x, y, w = 300, open = 0, shake = 0 }: { x: number; y: number; w?: number; open?: number; shake?: number }) {
  const id = useId(), k = w / 300
  return <g transform={`translate(${x + shake} ${y}) scale(${k})`}><ellipse cx="0" cy="0" rx="172" ry="16" fill="#1a1008" opacity=".3" />
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a3f22" /><stop offset="1" stopColor="#5e2715" /></linearGradient></defs>
    {open > 0 && <path d="M-146 -168L-118 -196H118L146 -168V-120H-146Z" fill="#1a100a" stroke={C.zhe} strokeWidth="5" />}
    <path d="M-150 -168H150V0H-150Z" fill={`url(#${id})`} stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" />
    <g transform={open > 0 ? `translate(0 ${-168 - open * 20}) scale(1 ${lerp(1, -.62, open)}) translate(0 168)` : undefined}><path d="M-158 -166Q-156 -232 -96 -236H96Q156 -232 158 -166Z" fill={open > .5 ? '#3d2114' : '#7a3820'} stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /></g>
    {[-112, 112].map(q => <path key={q} d={`M${q - 14} ${open > 0 ? -166 : -228}h28V-2h-28Z`} fill="#b98a3c" stroke={C.zhe} strokeWidth="4" />)}
    <path d="M-30 -176h60v46h-60Z" fill="#c99a48" stroke={C.zhe} strokeWidth="4" /><circle cx="0" cy="-154" r="7" fill={C.zhe} />
    {open < .05 && <g><path d="M-134 -112L128 -126L134 -72L-128 -58Z" fill="#f0e0b8" stroke={C.zhusha} strokeWidth="4" /><T x={0} y={-76} size={46} color={C.zhusha} rot={-3}>一百万 勿动</T></g>}
    {open >= .05 && <g><path d="M-134 -110L-20 -118L-36 -66L-128 -58Z" fill="#f0e0b8" stroke={C.zhusha} strokeWidth="4" /><path d="M34 -120L128 -126L134 -72L22 -64Z" fill="#f0e0b8" stroke={C.zhusha} strokeWidth="4" transform="rotate(12 80 -90)" /></g>}
  </g>
}
/** 桌子：两个人中间一只箱子，钱只从箱子前面过 */
const Desk = ({ y = 640 }: { y?: number }) => <g><path d={`M330 ${y}H1270L1330 ${y + 96}H270Z`} fill="#94603a" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><path d={`M270 ${y + 96}H1330V${y + 134}H270Z`} fill="#6b3f22" stroke={C.zhe} strokeWidth="5" /><path d={`M340 ${y + 134}V${y + 330}M1260 ${y + 134}V${y + 330}`} stroke="#5a3318" strokeWidth="36" /><g stroke={C.zhe} strokeWidth="2.5" opacity=".35"><path d={`M390 ${y + 26}H1210M350 ${y + 56}H1250`} /></g></g>
/** 一团灯光 */
const Glow = ({ x, y, r, o = .34 }: { x: number; y: number; r: number; o?: number }) => { const id = useId(); return <g><defs><radialGradient id={id}><stop offset="0" stopColor="#ffd98a" stopOpacity={o} /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient></defs><circle cx={x} cy={y} r={r} fill={`url(#${id})`} /></g> }
const Night = ({ children, soft = 0, dim = .42 }: { children?: ReactNode; soft?: number; dim?: number }) => <g><Backdrop set="bank" dim={dim} shade="#0e2440" soft={soft} />{children}</g>
/** 一串铜钱从 a 滑到 b，p 0..1 */
const Slide = ({ a, b, y, n, p, w = 58 }: { a: number; b: number; y: number; n: number; p: number; w?: number }) => <g>{Array.from({ length: Math.ceil(n - 1e-6) }, (_, i) => { const q = clamp(p * 1.6 - i / Math.max(6, n) * .6); return <Coin key={i} x={lerp(a, b, E.io(q)) + (i % 5) * 34 - 68} y={y + Math.floor(i / 5) * 15 + hash(i, 3) * 5} w={w} rot={q * 420 + i * 40} /> })}</g>
const Card = ({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) => <g><path d={`M${x} ${y}h${w}v${h}h${-w}Z`} fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" />{children}</g>
const LineOf = ({ x, y, w, k, v, color, size = 40 }: { x: number; y: number; w: number; k: string; v: number; color?: string; size?: number }) => <g><T x={x} y={y} size={size} anchor="start">{k}</T><T x={x + w} y={y} size={size * 1.12} anchor="end" color={color ?? tone(v)}>{signed(v)}</T></g>

/** 结一回账：两堆利息摆出来，抵掉一样多的，差头推给对面 */
function Settle({ c, second = false }: { c: FrameCtx; second?: boolean }) {
  const down = second ? ramp(c.t, .1, .5, E.lin) : 0, r = down > .5 ? DOWN : UP, L = pay(FIX), Q = pay(second ? DOWN : UP), lo = Math.min(L, Q), d = Q - L
  const a = second ? .6 : c.at(1, .02), b = second ? .8 : c.at(1, .3), m = second ? c.at(0, .45) : c.at(1, .62), kill = ramp(c.t, m, m + .7), mv = ramp(c.t, m + .7, m + 1.6), show = (z: number) => ramp(c.t, z, z + .5), to = d > 0 ? 340 : 1270, from = d > 0 ? 1120 : 500
  return <Cam c={c} path={second ? [[0, 800, 500, 1.12], [c.dur, 800, 480, 1.06]] : [[0, 800, 450, 1.02], [c.at(1) - .1, 800, 450, 1.02], [c.at(1) + .6, 800, 500, 1.12]]}><Night dim={.3} /><Rate x={800} y={225} r={r} flip={down} k={.8} />
    <Actor c={c} who="azhou" pose={second ? [[0, 'muse'], [m + .7, 'oops']] : [[0, 'muse'], [m + .9, 'hail']]} x={190} y={900} h={640} /><Actor c={c} who="husan" pose={second ? [[0, 'panic'], [m + .9, 'hype']] : 'smug'} x={1420} y={900} h={620} /><Desk y={610} /><Box x={800} y={650} w={240} />
    <Pile x={500} y={738} n={(L - lo * kill - (d < 0 ? L - lo : 0) * mv) / 1000 * show(a)} w={62} per={10} cols={4} /><Pile x={1120} y={738} n={(Q - lo * kill - (d > 0 ? d : 0) * mv) / 1000 * show(b)} w={62} per={10} cols={4} /><Pile x={lerp(from, to, mv)} y={752} n={mv > 0 ? coins(d) : 0} w={62} per={5} cols={1} />
    <T x={500} y={470} size={50} halo o={show(a)}>{yuan(L)}</T><T x={1120} y={470} size={50} halo o={show(b)}>{yuan(Q)}</T>{mv > .1 && <T x={d > 0 ? 560 : 1050} y={385} size={66} halo color={C.zhusha}>{`收 ${yuan(Math.abs(d))}`}</T>}</Cam>
}

const film: Film = {
  id: 'swaps', title: '谁也不许动的箱子', music: 'you',
  logline: '一块利率牌，两个失眠的人。钱婆婆搬来一只箱子，谁也不许动。',
  poster: { beat: 'box', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'flip', enter: 'cut', cues: [{ at: .35, sfx: 'wood' }, { at: { line: 2, f: 0, dt: -.35 }, sfx: 'wood' }],
      lines: [
        { who: 'azhou', text: '又涨了！我借一百万买船，利息跟着牌子走！', style: 'groaning in despair' },
        { who: 'husan', text: '涨得好！我存了一百万，利息也跟着它走！', style: 'gloating' },
        { who: 'husan', text: '哎？怎么跌了！', style: 'yelping' },
        { who: 'azhou', text: '哈哈！跌得好！', style: 'roaring with laughter', rest: .2 },
      ],
      scene: c => { const z = c.at(2) - .4, a = ramp(c.t, .2, .6, E.lin), b = ramp(c.t, z, z + .4, E.lin), r = b > .5 ? DOWN : a > .5 ? UP : FIX
        return <Cam c={c} path={[[0, 800, 330, 1.3], [.9, 800, 450, 1.03], [z - .3, 800, 450, 1.03], [z + .1, 800, 400, 1.14]]}><Night dim={.3} /><Rate x={800} y={250} r={r} flip={a + b} k={1.15} />
          <Actor c={c} who="azhou" pose={[[0, 'muse'], [.5, 'oops'], [z + .4, 'hail']]} x={390} y={860} h={640} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .05, 'hype'], [z + .3, 'panic']]} x={1210} y={860} h={640} /></Cam> },
    },
    {
      kind: 'shot', id: 'awake', enter: 'fade',
      lines: [
        { who: 'qianpo', text: '天天半夜蹲我门口，还让不让人睡？', style: 'grumpy, just woken' },
        { who: 'azhou', text: '运费是定死的，我就怕它涨。', style: 'miserable' },
        { who: 'husan', text: '茶楼的租钱是定死的，我就怕它跌。', style: 'equally miserable' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 400, 1.25], [c.at(1) - .2, 800, 400, 1.25], [c.at(1) + .4, 560, 440, 1.25], [c.at(2) - .1, 560, 440, 1.25], [c.at(2) + .5, 1040, 440, 1.25]]}><Night soft={.5} dim={.5} /><Glow x={800} y={420} r={760} />
        <Actor c={c} who="qianpo" pose="stern" x={800} y={820} h={640} />
        <Actor c={c} who="azhou" pose="oops" x={350} y={960} h={640} shadow={false} /><Actor c={c} who="husan" pose="broke" x={1260} y={960} h={640} shadow={false} />
        <Fade c={c} from={c.at(1, .5)} to={c.at(2) - .1}><T x={360} y={262} size={60} halo color={C.zhusha}>怕涨</T></Fade><Fade c={c} from={c.at(2, .6)}><T x={1240} y={262} size={60} halo color={C.shiqing}>怕跌</T></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'box', enter: 'fade', cues: [{ at: { line: 0, f: .2 }, sfx: 'drum' }, { at: { line: 2, f: .5 }, sfx: 'stamp' }],
      lines: [
        { who: 'qianpo', text: '你俩互相付利息。照这一百万算，约好三年。', style: 'businesslike' },
        { who: 'qianpo', text: '一个付定死的，百分之三。一个按牌子付。' },
        { who: 'qianpo', text: '箱子只拿来算数，谁也不许动。', style: 'stern warning' },
      ],
      scene: c => { const d = c.at(0, .16), k = ramp(c.t, d - .35, d, E.in)
        return <Cam c={c} path={[[0, 800, 470, 1.12], [c.at(2) - .1, 800, 470, 1.12], [c.at(2) + .7, 960, 480, 1.3]]}><Night />
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh'], [c.at(2) - .05, 'stern']]} x={1190} y={760} h={620} /><Actor c={c} who="azhou" pose="muse" x={230} y={880} h={620} /><Actor c={c} who="husan" pose="smug" x={1480} y={880} h={600} /><Desk />
          <Box x={900} y={lerp(-60, 690, k)} w={320} shake={c.t > d && c.t < d + .3 ? sway(c.t, 6, .08) : 0} />
          <g opacity={1 - ramp(c.t, c.at(2) - .2, c.at(2) + .1)}><Fade c={c} from={c.at(1, .2)}><Tag x={420} y={250} size={48} color={C.shiqing}>定死的：3%</Tag></Fade><Fade c={c} from={c.at(1, .7)}><Tag x={860} y={250} size={48} color={C.zhusha}>牌子上的：会变</Tag></Fade></g>
        </Cam> },
    },
    {
      kind: 'choose', id: 'side', options: [{ id: 'fix', text: '付定死的 3%，收牌子上的' }, { id: 'float', text: '付牌子上的，收定死的 3%' }], auto: 'fix',
      lines: [{ who: 'azhou', text: '那这张约，我该签哪一头？', style: 'lost' }],
      prompt: '阿舟欠的利息跟着牌子走。替他签哪一头？',
      scene: c => { const v = String(c.vars.side), f = v === 'float'
        return <g><Night soft={.7} /><Actor c={c} who="azhou" pose="oops" x={300} y={1080} h={900} shadow={false} />
          <Card x={620} y={70} w={760} h={430}><T x={1000} y={136} size={46}>阿舟，一年一结</T><LineOf x={670} y={222} w={0} k="欠船钱：付牌子上的" v={0} color="none" size={46} />
            <path d="M660 256H1340" stroke={C.zhe} strokeWidth="3" strokeDasharray="10 9" />{v ? <><T x={670} y={336} size={46} anchor="start" color={C.zhusha}>{f ? '再付：牌子上的' : '再付：定死的 3%'}</T><T x={670} y={420} size={46} anchor="start" color={C.shilv}>{f ? '收来：定死的 3%' : '收来：牌子上的'}</T></> : <T x={1000} y={380} size={90} color={C.zheshi}>？</T>}</Card>
          <Box x={1000} y={690} w={210} /></g> },
    },
    {
      kind: 'shot', id: 'sided', enter: 'cut', pad: .7, cues: v => v.side === 'float' ? [{ at: { line: 0, f: 0, dt: -.3 }, sfx: 'wood' }, { at: { line: 2, f: .1 }, sfx: 'page' }] : [{ at: { line: 0, f: .6 }, sfx: 'stamp' }],
      lines: { by: 'side', cases: {
        fix: [{ who: 'qianpo', text: '对了。收来牌子上的，正好拿去还船钱。', style: 'approving' }, { who: 'azhou', text: '一进一出抵掉，我就只剩定死的百分之三！', style: 'dawning joy' }],
        float: [{ who: 'azhou', text: '牌子翻到五了！船钱五万，桌上还要付五万？', style: 'horrified' }, { who: 'qianpo', text: '欠的本来就跟着牌子走，你又答应替人再付一份。', style: 'matter-of-fact' }, { who: 'azhou', text: '撕了撕了！我签定死的那头！', style: 'frantic' }],
      }, fallback: [] },
      scene: c => { if (c.vars.side === 'float') { const z = c.at(0) - .2, b = ramp(c.t, z, z + .4, E.lin), sit = ramp(c.t, c.at(1, .85), c.at(1, 1), E.in) * (1 - ramp(c.t, c.at(2) - .1, c.at(2) + .2)), rip = ramp(c.t, c.at(2, .1), c.at(2, .1) + .5)
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.02], [c.at(2) + .6, 720, 480, 1.14]]}><Night /><Rate x={270} y={215} r={b > .5 ? BAD : FIX} flip={b} />
          <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(2) - .05, 'hail']]} x={300} y={880 + sit * 110} h={520} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(2), 'giggle']]} x={1370} y={860} h={620} />
          <g transform={`translate(${-rip * 60} ${rip * 40}) rotate(${-rip * 7} 860 300)`} opacity={1 - rip * .7}><Card x={560} y={90} w={620} h={470}><LineOf x={600} y={170} w={540} k="还船钱" v={-pay(BAD)} size={48} /><g opacity={ramp(c.t, c.at(0, .55), c.at(0, .7))}><LineOf x={600} y={256} w={540} k="桌上再付" v={-pay(BAD)} size={48} /></g><g opacity={ramp(c.t, c.at(1, .2), c.at(1, .4))}><LineOf x={600} y={342} w={540} k="桌上收来" v={pay(FIX)} size={48} /></g>
            <Stroke pts={[[596, 382], [870, 378], [1144, 382]]} w={6} p={ramp(c.t, c.at(1, .5), c.at(1, .7))} /><g opacity={ramp(c.t, c.at(1, .7), c.at(1, .9))}><LineOf x={600} y={480} w={540} k="一年净付" v={pay(FIX) - 2 * pay(BAD)} size={60} /></g></Card></g>
          <Box x={870} y={810} w={250} /></Cam> }
        const x = ramp(c.t, c.at(1, .05), c.at(1, .4)), z = c.at(1, .55)
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.05]]}><Night /><Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1, .5), 'hail']]} x={280} y={870} h={640} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'giggle']]} x={1370} y={870} h={620} />
          <Card x={520} y={90} w={660} h={440}><T x={570} y={180} size={48} anchor="start">还船钱：牌子上的</T><T x={570} y={280} size={48} anchor="start" color={C.shilv} o={ramp(c.t, c.at(0, .3), c.at(0, .45))}>桌上收：牌子上的</T><T x={570} y={450} size={54} anchor="start" color={C.zhusha} o={ramp(c.t, z, z + .3)}>只剩：定死的 3%</T><Stroke pts={[[560, 340], [850, 336], [1140, 340]]} w={6} p={ramp(c.t, z - .3, z)} /></Card>
          <Stroke pts={[[556, 166], [1000, 160]]} w={9} color={C.zhusha} p={x} /><Stroke pts={[[556, 266], [1000, 260]]} w={9} color={C.zhusha} p={x} /><Box x={850} y={810} w={250} /></Cam> },
    },
    {
      kind: 'guess', id: 'pay', min: 0, max: N, step: 5000, start: 500_000, auto: 35_000, truth: 5000, show: '{} 元', bands: [{ max: 10_000, id: 'near' }, { max: 100_000, id: 'half' }, { max: N, id: 'high' }],
      lines: [{ who: 'qianpo', text: '头一年，牌子停在百分之三点五。桌上要过多少钱？', style: 'quizzing' }],
      prompt: '阿舟付 3%，胡三付 3.5%，都照一百万算。桌上过多少钱？',
      scene: c => <g><Night dim={.3} /><Rate x={800} y={200} r={UP} k={.95} /><Actor c={c} who="azhou" pose="muse" x={190} y={880} h={620} /><Actor c={c} who="husan" pose="smug" x={1420} y={880} h={600} /><Desk y={560} /><Box x={800} y={610} w={260} />
        <Tag x={470} y={310} size={42} color={C.shiqing}>付 3%</Tag><Tag x={1140} y={310} size={42} color={C.zhusha}>付 3.5%</Tag></g>,
    },
    {
      kind: 'shot', id: 'net', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .7 }, sfx: 'coins' }],
      lines: { by: 'pay', cases: {
        near: net3('眼真尖。桌上只过五千。'), half: net3('那是一头的。两头一抵，只过五千。'), high: net3('本钱不许动！两头利息一抵，只过五千。'),
      }, fallback: [] },
      scene: c => <Settle c={c} />,
    },
    {
      kind: 'shot', id: 'second', enter: 'cut', lead: .9, pad: .9, cues: [{ at: .2, sfx: 'wood' }, { at: { line: 0, f: .85 }, sfx: 'coins', gain: .4 }],
      lines: [{ who: 'narrator', text: '第二年，牌子跌到二点六。反过来，轮到阿舟补四千。' }],
      scene: c => <Settle c={c} second />,
    },
    {
      kind: 'dial', id: 'rate', min: 1, max: 6, step: .1, start: 3, auto: 5, show: '{}%', bands: [{ max: 2.9, id: 'low' }, { max: 3, id: 'even' }, { max: 6, id: 'high' }],
      lines: [{ who: 'qianpo', text: '牌子归你翻。盯着阿舟，看他一年净付多少。', style: 'handing over the reins' }],
      prompt: '翻牌子，看阿舟一年净付多少',
      scene: c => { const r = +c.vars.rate, d = net(r), n = coins(d), p = (c.t * .55) % 1
        return <g><Night dim={.3} /><Rate x={1240} y={215} r={r} k={1.05} /><Card x={150} y={50} w={660} h={390}><LineOf x={190} y={122} w={580} k="还船钱" v={-pay(r)} size={44} /><LineOf x={190} y={194} w={580} k="桌上收牌子的" v={pay(r)} size={44} /><LineOf x={190} y={266} w={580} k="桌上付定死的" v={-pay(FIX)} size={44} />
            <path d="M184 300H776" stroke={C.mo} strokeWidth="5" /><LineOf x={190} y={392} w={580} k="一年净付" v={-pay(FIX)} size={62} /></Card>
          <Desk y={560} /><Box x={800} y={606} w={220} /><Actor c={c} who="azhou" pose="muse" x={150} y={960} h={520} shadow={false} /><Actor c={c} who="husan" pose={d > 0 ? 'broke' : 'smug'} x={1450} y={960} h={510} shadow={false} />
          {n > .01 && <><Slide a={d > 0 ? 1160 : 440} b={d > 0 ? 440 : 1160} y={628} n={n} p={p} w={50} /><T x={d > 0 ? 1100 : 500} y={540} size={46} halo color={C.zhusha}>{`${d > 0 ? '← 胡三补' : '阿舟补'} ${yuan(Math.abs(d))}${d > 0 ? '' : ' →'}`}</T></>}</g> },
    },
    {
      kind: 'shot', id: 'calm', enter: 'fade', pad: .8,
      lines: [
        { who: 'azhou', text: '翻到天上去，我也是一年三万！', style: 'huge relief' },
        { who: 'husan', text: '我也不怕了。茶楼的租钱，年年正好够。', style: 'surprised at himself' },
        { who: 'qianpo', text: '那就都给我回去睡觉。', style: 'deadpan' },
        { who: 'narrator', text: '胡三这辈子，头一回做了件稳当事。', style: 'fond' },
      ],
      scene: c => <Cam c={c} path={[[0, 600, 430, 1.22], [c.at(1) - .1, 600, 430, 1.22], [c.at(1) + .5, 1000, 430, 1.22], [c.at(2) - .1, 1000, 430, 1.22], [c.at(2) + .5, 800, 450, 1]]}><Night dim={lerp(.3, .55, ramp(c.t, c.at(2, .8), c.at(3, .3)))} />
        <Rate x={800} y={205} r={track(c.t, [[0, 5], [c.at(1), 5.6, E.lin], [c.at(2), 2.2, E.lin], [c.dur, 4.1, E.lin]])} flip={(c.t * .8) % 1} k={.85} />
        <Actor c={c} who="azhou" pose="hail" face={c.t > c.at(2, .8) ? 'L' : 'R'} x={[[c.at(2, .8), 420], [c.at(3, .7), -250, E.in]]} y={860} h={640} /><Actor c={c} who="husan" pose="smug" face={c.t > c.at(2, .8) ? 'R' : 'L'} x={[[c.at(2, .9), 1180], [c.at(3, .9), 1850, E.in]]} y={860} h={620} /><Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(2) - .1, 'stern']]} x={800} y={820} h={560} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'sneak', enter: 'ink', cues: [{ at: { line: 1, f: .9, dt: .3 }, sfx: 'wood' }, { at: { line: 2, f: 0, dt: -.3 }, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'narrator', text: '三年约满。' },
        { who: 'husan', text: '就看一眼……就一眼。', style: 'barely containing himself', rest: .7 },
        { who: 'husan', text: '空的？！', style: 'thunderstruck' },
      ],
      scene: c => { const z = c.at(1, 1) + .25, o = ramp(c.t, z, z + .4, E.back)
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 450, 1.02], [z - .2, 880, 500, 1.26], [c.at(2) + .5, 900, 490, 1.34]]}><Night dim={.55} /><Glow x={820} y={560} r={700} /><Desk />
          <Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(2) - .15, 'panic']]} x={[[.5, 1750], [c.at(1), 1120, E.out]]} y={860} h={640} shadow={false} /><Box x={780} y={700} w={320} open={o} shake={c.t > c.at(1, .4) && c.t < z ? sway(c.t, 4, .13) : 0} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'cut', pad: 2,
      lines: [{ who: 'qianpo', text: '本来就是空的。它只管算数，不管装钱。', style: 'dry as dust, savoring it' }],
      scene: c => { const g = c.at(0, .5)
        return <Cam c={c} path={[[0, 760, 440, 1.06], [c.dur, 760, 440, 1.12]]}><Night soft={.8} dim={.4} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [g, 'giggle']]} x={1220} y={1190} h={1010} shadow={false} />
          <Actor c={c} who="husan" pose="broke" x={200} y={1010} h={640} shadow={false} /><Box x={610} y={720} w={330} open={1} />
          <Fade c={c} from={g}><T x={690} y={290} size={62} halo>{`${yuan(N)} × (${UP}% − ${FIX}%)`}</T><T x={690} y={390} size={84} halo color={C.zhusha}>{`= ${yuan(net(UP))}`}</T></Fade>
        </Cam> },
    },
  ],
}
function net3(first: string) { return [{ who: 'qianpo' as const, text: first, style: 'amused' }, { who: 'qianpo' as const, text: '阿舟该付三万，胡三该付三万五。两边一抵，只补差头。' }] }
export default film

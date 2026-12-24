import type { ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, Boat, C, Cam, Coin, E, Fade, Formula, Prop, Ring, Scroll, Stack, T, Tag, Underline, clamp, fmt, hash, lerp, pulse, ramp, stackH, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数都从这里来（课文同比例：300、120、130、150 万，一年一成）。一枚铜钱代表 1,000 元
const I = 30000, CF = [12000, 13000, 15000], R = .1
const pv = (v: number, n: number) => v / (1 + R) ** n, PV = CF.map((v, i) => pv(v, i + 1)), SUM = PV.reduce((a, b) => a + b, 0), NPV = SUM - I // 2,922.61
const coins = (v: number) => v / 1000, yuan = (v: number) => fmt(v, 0), YEAR = ['第一年末', '第二年末', '第三年末']

/* —— 水路：往后的钱装船往今天开。s 是离今天还有几年，道道年关立在两年之间 —— */
const DOCK = 280, YR = 372, X = (s: number) => DOCK + s * YR, GATE = (i: number) => X(i + .5)
/** 江面放大，水从 y≈240 铺到画底 */
const Water = ({ dim = 0, lift = 0 }: { dim?: number; lift?: number }) => <><Backdrop set="river" zoom={2.6} tilt={1} depth={1} dim={dim} />{lift > 0 && <><path d="M-800 262Q400 236 2400 268V1700H-800Z" fill="#8fdccb" opacity={lift} /><path d="M-800 262Q400 236 2400 268" fill="none" stroke="#f3edcb" strokeWidth="5" /></>}</>
/** 年关的后半边（先画）和前半边（后画），船从中间穿过去 */
const Post = ({ x, y, h, w = 15 }: { x: number; y: number; h: number; w?: number }) => <g><ellipse cx={x} cy={y} rx={w * 1.3} ry={w * .35} fill="#0f2a2c" opacity=".4" /><path d={`M${x - w / 2} ${y}L${x - w * .42} ${y - h}H${x + w * .42}L${x + w / 2} ${y}Z`} fill="#8a3a26" stroke={C.zhe} strokeWidth="3" /><path d={`M${x - w * .18} ${y - 4}V${y - h + 6}`} stroke="#d98f5e" strokeWidth="2.5" opacity=".7" /></g>
const GateBack = ({ x, y, h, d = 30 }: { x: number; y: number; h: number; d?: number }) => <Post x={x + d} y={y - d * .8} h={h} w={12} />
function GateFront({ x, y, h, d = 30, label, size = 36, glow = 0 }: { x: number; y: number; h: number; d?: number; label?: string; size?: number; glow?: number }) {
  return <g><path d={`M${x - 15} ${y - h + 2}L${x + d + 13} ${y - h - d * .8 - 2}v14L${x - 15} ${y - h + 18}Z`} fill="#6d2c1d" stroke={C.zhe} strokeWidth="2.5" /><Post x={x} y={y} h={h} />
    {label && <g transform={`translate(${x + d / 2} ${y - h - d * .4 - size * .95}) scale(${1 + .12 * glow})`}><rect x={-size * 1.35} y={-size * .75} width={size * 2.7} height={size * 1.5} rx="4" fill={glow > .05 ? C.zhusha : '#5d2417'} stroke={C.nijin} strokeWidth="4" /><T x={0} y={size * .36} size={size} color="#f6e6c8">{label}</T></g>}</g>
}
/** 一条货船：n 枚钱码在船里，(x,y) 是水线 */
function Cargo({ c, x, y, n, w = 230, cw = 46, cols = 3 }: { c: FrameCtx; x: number; y: number; n: number; w?: number; cw?: number; cols?: number }) {
  const each = n / cols, bob = Math.sin(c.t * 2 + x * .004) * 2.5, m = Math.floor(n + 1e-6), f = n - m
  const hs = Array.from({ length: cols }, (_, i) => Math.floor(m / cols) + (i < m % cols ? 1 : 0)); void each
  return <g><g transform={`translate(0 ${bob})`}>{hs.map((h, i) => <Stack key={i} x={x + (i - (cols - 1) / 2) * cw * 1.04} y={y - w * .16} n={h + (i === m % cols ? f : 0)} w={cw} seed={i + 2} shadow={false} />)}</g>
    <Boat c={c} kind="skiff" x={x} y={y} w={w} flip /></g>
}
/** 过关那一下，卸下去的钱划个弧掉进水里 */
function Shed({ t, at, x, y, k = 3, v, size = 38, cw = 34 }: { t: number; at: number; x: number; y: number; k?: number; v: number; size?: number; cw?: number }) {
  const q = (t - at) / 1.5; if (q <= 0 || q >= 1) return null
  return <g>{Array.from({ length: k }, (_, i) => { const p = clamp((t - at - i * .07) / .62); return p > 0 && p < 1 ? <Coin key={i} x={x + 40 + p * (54 + i * 26)} y={y - 60 - Math.sin(p * Math.PI) * 66 + p * 82} w={cw} rot={p * 300 + i * 40} o={1 - ramp(p, .82, 1)} /> : null })}
    {[0, 1].map(i => { const p = clamp((t - at - .6 - i * .16) / .7); return p > 0 && p < 1 ? <ellipse key={i} cx={x + 108} cy={y + 24} rx={14 + p * 52} ry={5 + p * 15} fill="none" stroke="#f0e6c4" strokeWidth="3.5" opacity={1 - p} /> : null })}
    <T x={x + 100} y={y - 74 - q * 26} size={size} halo color={C.zhusha} o={1 - ramp(q, .7, 1)}>{`−${yuan(v)}`}</T></g>
}
/** 栈桥：今天 */
const Jetty = ({ y0 = 300, y1 = 790, x = 150 }: { y0?: number; y1?: number; x?: number }) => <g>{Array.from({ length: Math.round((y1 - y0) / 26) }, (_, i) => { const y = y0 + i * 26, k = (y - y0) / (y1 - y0); return <path key={i} d={`M-20 ${y}H${x + 24 * k}v22H-20Z`} fill={i % 2 ? '#8d6238' : '#9a6d40'} stroke={C.zhe} strokeWidth="2.5" /> })}{[y0 + 14, (y0 + y1) / 2, y1 - 8].map(y => <Post key={y} x={x + 18} y={y + 42} h={86} w={20} />)}</g>

/** 几摞钱加名字和数，study 桌上、江边都用 */
const Money = ({ x, y, n, w = 84, label, v, size = 44, color, cols = 1 }: { x: number; y: number; n: number; w?: number; label?: string; v?: string; size?: number; color?: string; cols?: number }) => { const k = Math.ceil(n / 12 - 1e-9) || 1, top = y - stackH(Math.min(n, 12), w) - 18; void cols
  return <g>{Array.from({ length: k }, (_, i) => <Stack key={i} x={x + (i - (k - 1) / 2) * w * 1.03} y={y} n={Math.min(12, n - i * 12)} w={w} seed={i + 3} />)}{v && <T x={x} y={top} size={size} halo color={color}>{v}</T>}{label && <T x={x} y={top - size * 1.16} size={36} halo>{label}</T>}</g> }

/** 开价：左边是自己开铺子值的，右边是胡三掏的 */
function Offer({ c, live }: { c: FrameCtx; live?: boolean }) {
  const p = +c.vars.price, g = p - NPV, base = 636
  return <><Backdrop set="tea" soft={.55} dim={.12} />
    <Actor c={c} who="husan" pose="hype" x={1330} y={1120} h={940} shadow={false} tilt={live ? clamp(p / 12000) * 9 : 0} />
    <path d="M300 636H1110L1160 702H250Z" fill="#6b3a20" stroke={C.zhe} strokeWidth="4" /><path d="M286 720h34V900h-34ZM1090 720h34V900h-34Z" fill="#4d2714" stroke={C.zhe} strokeWidth="4" /><path d="M250 702H1160V726H250Z" fill="#4d2714" stroke={C.zhe} strokeWidth="4" />
    <Money x={470} y={base + 34} n={coins(NPV)} w={128} /><Money x={860} y={base + 34} n={coins(p)} w={128} />
    <T x={470} y={330} size={42} halo>自己开，值</T><BigNum v={NPV} x={470} y={430} size={96} fmt={yuan} color={C.shiqing} unit="元" />
    <T x={860} y={330} size={42} halo>胡三给</T><BigNum v={p} x={860} y={430} size={96} fmt={yuan} color={C.zhusha} unit="元" />
    <T x={665} y={150} size={60} halo color={Math.abs(g) < 150 ? C.mo : g < 0 ? C.shiqing : C.zhusha}>{Math.abs(g) < 150 ? '让不让，差不多' : g < 0 ? `让了，少拿 ${yuan(-g)}` : `他要肯给，多拿 ${yuan(g)}`}</T>
  </>
}

const SOLD: Line[] = [{ who: 'husan', text: '铺子归我喽！……哎，伞怎么做来着？', style: 'triumphant, then suddenly unsure' }, { who: 'aman', text: '找我进货！阿舟，船别开，三万块入股！', style: 'calling out while running past' }]
/** 渡口。卖掉了：胡三守着空铺面发愣，阿满往船上跑；没卖：分号的匾升上去 */
function After({ c }: { c: FrameCtx }): ReactNode {
  if (c.vars['price.band'] === 'high') {
    const up = ramp(c.t, .7, 1.6, E.drop), y = lerp(-140, 190, up)
    return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 440, 1.07]]}><Backdrop set="market" />
      <path d={`M560 -80V${y - 60}M1040 -80V${y - 60}`} stroke={C.zhe} strokeWidth="7" /><path d={`M500 ${y - 72}H1100V${y + 72}H500Z`} fill="#6d2c1d" stroke={C.nijin} strokeWidth="9" /><T x={800} y={y + 34} size={96} color="#eccb74">满记分号</T>
      <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0) - .1, 'cheer']]} x={560} y={850} h={600} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'write']]} x={1060} y={850} h={600} /></Cam>
  }
  const go = c.at(1), tail = c.at(0, .45)
  return <Cam c={c} path={[[0, 760, 470, 1.25], [go - .2, 760, 470, 1.25], [go + .8, 860, 450, 1.02]]}><Backdrop set="market" />
    <Actor c={c} who="husan" pose={[[0, 'hype'], [tail, 'panic']]} x={800} y={760} h={500} face={[[0, 'L'], [go + .5, 'R']]} />
    {c.t > tail && <Prop name="umbrella-shut" x={940} y={764} h={190} rot={lerp(0, 84, ramp(c.t, tail, tail + .5, E.drop))} />}
    <Actor c={c} who="aman" pose={[[0, 'cheer']]} x={[[go - .3, -200], [c.dur - .1, 1420, E.lin]]} y={860} h={620} /></Cam>
}
const tip = (first: Line): Line[] => [first, { who: 'narrator', text: '一年一成，今天的一千块，明年是一千一。反过来，明年的一千一，只顶今天一千。' }]
const film: Film = {
  id: 'npv', title: '过年关', music: 'xing',
  logline: '三万块盘个铺面，三年收回四万。阿满满街喊白赚一万，真把铺面算到今天，只剩一个零头。',
  poster: { beat: 'boats', t: 1.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 2, f: .72 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'aman', text: '老周！渡口有间铺面转手，三万块，还剩三年租约！', style: 'out of breath, thrilled' },
        { who: 'laozhou', text: '三年，收得回多少？' },
        { who: 'aman', text: '一万二，一万三，一万五。拢共四万，白赚一万！', style: 'counting fast, then shouting the last words for the whole street' },
      ],
      scene: c => {
        const yell = c.at(2, .74)
        return <Cam c={c} path={[[0, 800, 450, 1], [yell - .3, 800, 470, 1.06], [yell + .3, 760, 440, 1.16, E.out]]}>
          <Backdrop set="market" />
          <Actor c={c} who="husan" pose="hype" x={1085} y={664} h={330} face={[[0, 'R'], [yell + .15, 'L']]} />
          <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1), 'think'], [yell - .1, 'cheer']]} x={[[0, -160], [1.7, 560, E.out]]} y={850} h={600} />
          <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2), 'write']]} x={930} y={850} h={600} />
          {c.t > yell + .25 && <g opacity={ramp(c.t, yell + .25, yell + .5)}><T x={1120} y={296} size={60} halo color={C.zhusha}>！</T></g>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'rival', cues: [{ at: .1, sfx: 'water', gain: .4 }],
      lines: [
        { who: 'azhou', text: '哎，那三万块，不是说好入我的船队？', style: 'mock-offended' },
        { who: 'aman', text: '你那船队，一年挣多少？' },
        { who: 'azhou', text: '有好有坏，平均一成。跟开铺子一样，看天吃饭。', style: 'easygoing, frank' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 450, 1.02], [c.dur, 860, 440, 1.1]]}>
        <Backdrop set="river" soft={.35} />
        <Boat c={c} kind="ship" x={860} y={690} w={620} />
        <Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(2), 'muse']]} face="L" x={1240} y={1120} h={940} shadow={false} />
        <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(1), 'think']]} x={330} y={1120} h={940} shadow={false} />
        <Fade c={c} from={c.at(2, .28)} dy={20}><Tag x={800} y={150} size={52}>平均一年挣 10%</Tag></Fade>
      </Cam>,
    },
    {
      kind: 'guess', id: 'guess', min: -5000, max: 10000, step: 100, start: 10000, auto: 7000, truth: NPV, show: '{} 元',
      lines: [{ who: 'laozhou', text: '所以得这么问：三年的钱全折回今天，这铺子比入船队，多赚多少？', style: 'gently setting a trap' }],
      prompt: '折回今天，铺子比船队多赚多少？',
      scene: c => { const v = +c.vars.guess, y = 690; return <Cam c={c} path={[[0, 800, 450, 1.03]]}>
        <Backdrop set="study" />
        <Money x={420} y={y} n={coins(I)} w={76} label="今天掏" v={yuan(I)} />
        {CF.map((f, i) => <Money key={i} x={760 + i * 215} y={y} n={coins(f)} w={76} label={YEAR[i]} v={yuan(f)} />)}
        <T x={690} y={150} size={44} halo>你猜，多赚</T><BigNum v={v} x={940} y={164} size={104} fmt={yuan} unit="元" anchor="start" color={v < 0 ? C.shiqing : C.zhusha} />
        <Arrow from={[1190, 330]} to={[440, 330]} bend={.16} w={9} p={ramp(c.t, c.at(0, .3), c.at(0, .6))} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'gate', enter: 'scroll', cues: [{ at: { line: 1, f: .34 }, sfx: 'coin' }, { at: { line: 1, f: .78 }, sfx: 'drop' }],
      lines: { by: 'guess', cases: {
        low: tip({ who: 'laozhou', text: '没那么惨。先看一千块。' }), near: tip({ who: 'laozhou', text: '哟，心里有杆秤。先看一千块。', style: 'impressed' }), high: tip({ who: 'laozhou', text: '没那么多。先看一千块。' }),
      }, fallback: [] },
      scene: c => {
        const go = c.at(1, .06), out = c.at(1, .38), back = c.at(1, .58), home = c.at(1, .92), x = track(c.t, [[go, 380], [out, 1210], [back, 1210], [home, 380]]), y = 640, gx = 780
        const pastOut = c.t < back && x > gx + 20, big = c.t < back ? pastOut : x > gx, tenth = big ? 1 : 0, cross = back + (home - back) * .52
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 460, 1.04]]}><Water lift={.55} />
          <Tag x={250} y={300} size={48} to={[250, 470]}>今天</Tag><Tag x={1330} y={300} size={48} to={[1330, 470]}>明年</Tag>
          <GateBack x={gx} y={y + 40} h={330} d={70} />
          <g><Stack x={x - 30} y={y - 58} n={1} w={190} shadow={false} />{tenth > 0 && <g opacity={ramp(c.t, 0, .1)}><Stack x={x + 110} y={y - 82} n={1} w={74} shadow={false} /></g>}
            <Boat c={c} kind="skiff" x={x} y={y} w={430} flip={c.t >= back} />
            <BigNum v={big ? 1100 : 1000} x={x} y={y - 162} size={86} fmt={yuan} color={big ? C.zhusha : C.mo} /></g>
          <GateFront x={gx} y={y + 90} h={330} d={70} label="年关" size={54} glow={pulse(c.t, cross - .2, .8) + pulse(c.t, go + (out - go) * .4, .8)} />
          <Shed t={c.t} at={cross} x={gx + 60} y={y} k={1} v={100} size={54} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'boats', enter: 'scroll', pad: 1, cues: [{ at: { line: 0, f: .55 }, sfx: 'water', gain: .4 }, { at: { line: 1, f: .1 }, sfx: 'drop' }, { at: { line: 1, f: .45 }, sfx: 'drop' }, { at: { line: 1, f: .85 }, sfx: 'drop' }],
      lines: [
        { who: 'narrator', text: '三年的收入装上三条船，往今天开。' },
        { who: 'narrator', text: '每过一道年关，就卸下一截。头一条过一关，第二条过两关，第三条，过三关。' },
      ],
      scene: c => {
        const t0 = c.at(0, .5), t1 = c.at(1, .98), s0 = track(c.t, [[t0, 3], [t1, 0]], E.lin), lanes = [345, 527, 709]
        return <Cam c={c} path={[[0, 800, 450, 1]]}><Water lift={.78} />
          <Jetty y0={250} y1={800} x={84} /><Tag x={92} y={196} size={48}>今天</Tag>
          {lanes.map((y, l) => {
            // 三条船一起开船，同一个快慢；近的先到
            const s = clamp(s0 - (2 - l), 0, l + 1), n = Math.ceil(s - .5 - 1e-9), left = clamp(n, 0, l + 1), k = l + 1 - left, v = CF[l] / (1 + R) ** k, x = X(s) + 14, hit = (i: number) => t0 + (3 - (i + .5) - (2 - l)) / 3 * (t1 - t0), H = 122
            const pre = Array.from({ length: l + 1 }, (_, i) => l - i)
            return <g key={l}><Tag x={X(l + 1) + 60} y={y - 126} size={40} o={1 - ramp(c.t, t0 + .1, t0 + .5)}>{YEAR[l]}</Tag>{pre.map(i => <GateBack key={i} x={GATE(i)} y={y + 6} h={H} d={26} />)}
              <Cargo c={c} x={x} y={y} n={coins(v)} w={300} cw={66} />
              {pre.map(i => <GateFront key={i} x={GATE(i)} y={y + 26} h={H} d={26} label={i === l || l === 0 ? '年关' : undefined} size={42} glow={pulse(c.t, hit(i) - .2, .7) * 1.6} />)}
              {pre.map(i => <Shed key={i} t={c.t} at={hit(i)} x={GATE(i)} y={y} k={5} size={62} cw={52} v={CF[l] / (1 + R) ** (l - i) - CF[l] / (1 + R) ** (l - i + 1)} />)}
              <T x={x} y={y + 62} size={62} halo color={k ? C.zhusha : C.mo}>{yuan(v)}</T></g>
          })}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'pile', enter: 'fade', pad: 1.1, cues: [{ at: { line: 1, f: .2 }, sfx: 'coins', gain: .5 }, { at: { line: 2, dt: 0 }, sfx: 'gong', gain: .4 }],
      lines: [
        { who: 'aman', text: '三堆加起来，三万二千九百多。', style: 'counting, still hopeful' },
        { who: 'laozhou', text: '减掉今天掏的三万。' },
        { who: 'aman', text: '就剩这么点儿？！我的一万呢？', style: 'aghast' },
      ],
      scene: c => {
        const cut = ramp(c.t, c.at(1, .1), c.at(1, .9)), go = ramp(c.t, c.at(2) - .5, c.at(2) + .2), y = 800, w = 116, left = coins(I) * (1 - cut)
        return <Cam c={c} path={[[0, 760, 470, 1.03], [c.at(2) - .5, 760, 470, 1.05], [c.at(2) + .3, 800, 500, 1.2, E.out], [c.dur, 800, 500, 1.24]]}>
          <Backdrop set="bank" />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, 'shock']]} x={250} y={845} h={650} />
          <Actor c={c} who="laozhou" pose="abacus" x={1370} y={845} h={650} />
          {PV.map((v, i) => { const keep = coins(NPV) / 3, n = Math.max(keep, coins(v) - (coins(v) - keep) * cut); return go < 1 && <g key={i} opacity={1 - go}><Stack x={600 + i * 200} y={y} n={n} w={w} seed={i + 5} />{cut < .02 && <T x={600 + i * 200} y={y - stackH(n, w) - 20} size={42} halo>{yuan(v)}</T>}</g> })}
          {go > 0 && <g opacity={go}><Stack x={800} y={y} n={coins(NPV)} w={170} /></g>}
          <BigNum v={lerp(SUM, NPV, cut)} x={800} y={cut > 0 ? 470 : 470} size={128} fmt={yuan} unit="元" color={cut > .99 ? C.zhusha : C.mo} />
          {cut > 0 && cut < 1 && <T x={800} y={330} size={48} halo color={C.shiqing}>{`− ${yuan(I - left * 1000)}`}</T>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'sunk', enter: 'cut', cues: [{ at: .3, sfx: 'water', gain: .4 }],
      lines: [{ who: 'laozhou', text: '少的那七千，都卸在三道年关上了。等三年，本来就该得这些，不算多赚。', style: 'deadpan' }],
      scene: c => { const lost = CF.reduce((a, b) => a + b, 0) - SUM, n = Math.round(coins(lost)), y = 560; return <Cam c={c} path={[[0, 780, 440, 1.04], [c.dur, 820, 450, 1.1]]}><Water lift={.55} />
        <GateBack x={520} y={y - 20} h={330} d={70} /><GateFront x={520} y={y + 30} h={330} d={70} label="年关" size={54} />
        {Array.from({ length: n }, (_, i) => { const p = ramp(c.t, .1 + i * .16, .6 + i * .16, E.out), x = 250 + (i % 4) * 185 + (i > 3 ? 90 : 0) + (hash(i, 3) - .5) * 70, Y = (i > 3 ? 710 : 620) + (hash(i, 8) - .5) * 46; return p > 0 && <g key={i}><ellipse cx={x} cy={Y} rx={70 * p} ry={20 * p} fill="none" stroke="#e8e2bd" strokeWidth="3" opacity={.6} /><Prop name="coin-flat" x={x} y={Y + 24 * p} w={96} o={p * .62} /></g> })}
        <BigNum v={lost} x={860} y={300} size={104} fmt={yuan} unit="元" color={C.zhusha} o={ramp(c.t, c.at(0, .05), c.at(0, .2))} />
        <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(0, .55), 'write']]} x={1290} y={1150} h={960} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'name', enter: 'ink', cues: [{ at: { line: 0, f: .7 }, sfx: 'stamp', gain: .6 }],
      lines: [{ who: 'narrator', text: '每一笔都折回今天，再减去今天掏的，剩下的叫净现值。大于零就值得做。账估得准，你今天就富了这么多。' }],
      scene: c => {
        const a = c.at(0), k = (f: number) => c.at(0, f), y = 640, xs = [287, 587, 842, 1094]
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.03]]}><Backdrop set="study" soft={1} dim={.35} />
          <Scroll x={800} y={400} w={1500} h={760} open={ramp(c.t, .1, 1.1, E.out)}>
            <Fade c={c} from={k(.36)}><Money x={xs[0]} y={y} n={coins(I)} w={74} /></Fade>
            {PV.map((v, i) => <Fade key={i} c={c} from={k(.05 + i * .07)} dy={24}><Money x={xs[i + 1]} y={y} n={coins(v)} w={84} /></Fade>)}
            <Fade c={c} from={k(.56)}><Stack x={1364} y={y} n={coins(NPV)} w={84} /><T x={1364} y={y - 100} size={46} color={C.zhusha}>净现值</T><Underline x={1290} y={y - 82} w={148} p={ramp(c.t, k(.6), k(.68))} /></Fade>
          </Scroll>
          <Formula c={c} at={a} x={800} y={330} size={62} tex={String.raw`\k{i}{-30{,}000}+\k{a}{\frac{12{,}000}{1.1}}+\k{b}{\frac{13{,}000}{1.1^2}}+\k{d}{\frac{15{,}000}{1.1^3}}=\k{n}{${yuan(NPV).replace(',', '{,}')}}`}
            parts={{ a: { at: k(.05), color: C.shiqing }, b: { at: k(.12), color: C.shiqing }, d: { at: k(.19), color: C.shiqing }, i: { at: k(.36), color: C.zheshi }, n: { at: k(.52), color: C.zhusha } }} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'husan', enter: 'cut', cues: [{ at: .1, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'husan', text: '阿满！渡口那铺面让给我，好处少不了你的！', style: 'bursting in, panting' },
        { who: 'aman', text: '你怎么知道的？', style: 'startled' },
        { who: 'husan', text: '你早上喊那一嗓子，半条街都听见了。', style: 'smug' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 450, 1.06], [c.at(2) + .4, 940, 420, 1.3, E.out]]}>
        <Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'think'], [.5, 'shock']]} x={500} y={850} h={690} />
        <Actor c={c} who="husan" pose="hype" x={[[0, 1850], [1.1, 1060, E.out]]} y={850} h={690} />
      </Cam>,
    },
    {
      kind: 'dial', id: 'price', min: 0, max: 12000, step: 100, start: 1000, auto: 4000, show: '{} 元',
      bands: [{ max: 2900, id: 'low' }, { max: 8000, id: 'deal' }, { max: 12000, id: 'high' }],
      lines: [{ who: 'laozhou', text: '开个价吧。开低了，你亏；开高了，他跑。', style: 'aside, dry' }],
      prompt: '胡三给多少好处，你才肯让？',
      scene: c => <Cam c={c} path={[[0, 800, 450, 1]]}><Offer c={c} live /></Cam>,
    },
    {
      kind: 'shot', id: 'answer', enter: 'cut', cues: v => v['price.band'] === 'high' ? [{ at: .2, sfx: 'whoosh' }] : [{ at: { line: 0, dt: 0 }, sfx: 'stamp' }],
      lines: { by: 'price', cases: {
        low: [{ who: 'husan', text: '成交！画押画押，谁也不许反悔！', style: 'gleeful, rushing' }, { who: 'laozhou', text: '自己开都不止这个数。卖便宜喽。', style: 'mild regret' }],
        deal: [{ who: 'husan', text: '给就给！三年收四万，我还有得赚！', style: 'very pleased with himself' }, { who: 'aman', text: '……这账，我早上也是这么算的。', style: 'quiet, holding back a laugh' }],
        high: [{ who: 'husan', text: '那我还赚什么？不要了不要了！', style: 'recoiling' }, { who: 'aman', text: '那我自己开。这两千九，照样是我的。', style: 'cheerful shrug' }],
      }, fallback: [] },
      scene: c => {
        const b = c.vars['price.band'], p = +c.vars.price, two = c.at(1) - .15
        if (b === 'high') return <Cam c={c} path={[[0, 800, 450, 1.1], [two, 760, 450, 1.1], [two + .8, 600, 430, 1.32]]}><Backdrop set="shop" />
          <Actor c={c} who="aman" pose={[[0, 'think'], [two, 'proud']]} x={520} y={850} h={690} /><Actor c={c} who="husan" pose="panic" face={[[0, 'L'], [c.at(0, .7), 'R']]} x={[[c.at(0, .7), 1060], [c.at(0, .7) + 1.5, 1900, E.in]]} y={850} h={690} /></Cam>
        return <Cam c={c} path={[[0, 1000, 400, 1.35], [two, 1000, 400, 1.4], [two + .5, 620, 420, 1.3]]}><Backdrop set="shop" soft={.7} />
          <Actor c={c} who="husan" pose="hype" x={1120} y={870} h={760} />
          <Actor c={c} who="aman" pose={[[0, 'think'], ...(b === 'low' ? [[two, 'shock'] as const] : [])]} x={b === 'low' ? 420 : 560} y={870} h={760} />
          {b === 'low' && <Actor c={c} who="laozhou" pose="sigh" x={800} y={870} h={740} />}
          {Array.from({ length: Math.max(1, Math.round(coins(p))) }, (_, i) => { const q = clamp((c.t - .5 - i * .16) / .75), ax = b === 'low' ? 560 : 700; return q > 0 && q < 1 ? <Coin key={i} x={lerp(1010, ax, q)} y={lerp(330, 520, q) - Math.sin(q * Math.PI) * 170} w={72} rot={q * 420} turn={Math.cos(q * 9)} /> : null })}</Cam>
      },
    },
    {
      kind: 'shot', id: 'after', enter: 'scroll', cues: v => v['price.band'] === 'high' ? [{ at: 1.1, sfx: 'gong', gain: .5 }] : [{ at: { line: 1, dt: 0 }, sfx: 'whoosh' }],
      lines: { by: 'price', cases: {
        low: SOLD, deal: SOLD,
        high: [{ who: 'aman', text: '满记，分号！', style: 'proud, savoring it' }, { who: 'laozhou', text: '记住，富的是今天的两千九。三年后别再数一遍。', style: 'dry' }],
      }, fallback: [] },
      scene: c => <After c={c} />,
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.8, cues: [{ at: { line: 2, dt: 0 }, sfx: 'pluck' }],
      lines: [
        { who: 'azhou', text: '胡三有桩买卖，一年挣五成。', style: 'lowering his voice, amused' },
        { who: 'aman', text: '五成？！', style: 'eyes lighting up' },
        { who: 'azhou', text: '问问他，本钱多大。', style: 'teasing, half a warning' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 800, 440, 1.1], [c.at(2) + .3, 1010, 420, 1.34]]}>
        <Backdrop set="market" soft={.6} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'cheer'], [c.at(2, .5), 'think']]} x={540} y={1090} h={930} shadow={false} />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(2) - .1, 'oops']]} face="L" x={1080} y={1090} h={930} shadow={false} />
        <Fade c={c} from={c.at(0, .6)}><T x={820} y={190} size={110} halo color={C.zhusha}>50%</T></Fade>
      </Cam>,
    },
  ],
}
export default film

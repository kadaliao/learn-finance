import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Seal, Shadow, Slip, Splash, T, Tag, clamp, fmt, hash, lerp, pulse, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数（单位：万元）：一年一万，利率 5%。井里的水每年自己涨 5%，每年舀走一瓢
const CASH = 1, R = .05, G = .02, WELL = CASH / R, GROW = CASH / (R - G) // 20 万；33.33 万
/** 井里放 w 万，每年涨半成、舀一瓢（瓢每年大 g），y 年后还剩多少；y 可以带小数，一年里先涨后舀 */
function level(w: number, y: number, g = 0): number { let v = w; const n = Math.floor(y); for (let i = 0; i < n; i++) { v = v * (1 + R) - CASH * (1 + g) ** i; if (v < 0) return 0 } const f = y - n; return Math.max(0, f < .5 ? v * (1 + R * f * 2) : v * (1 + R) - CASH * (1 + g) ** n * (f * 2 - 1)) }
/** 第几年不够舀了；够舀就是 Infinity */
const dryAt = (w: number) => { let v = w; for (let y = 1; y <= 300; y++) { v = v * (1 + R) - CASH; if (v < 0) return y } return Infinity }

// —— 井：剖开给你看。水面高低就是还剩多少万 ——
const TOPY = 250, BOTY = 690, FULL = 42, WX = 520, WW = 330, lvY = (v: number) => BOTY - Math.min(v, FULL + 1.2) / FULL * (BOTY - TOPY)
function Well({ c, v, x = WX, w = WW, marks = [], children, spill = 0 }: { c: FrameCtx; v: number; x?: number; w?: number; marks?: { v: number; text: string; color?: string }[]; children?: ReactNode; spill?: number }) {
  const id = useId(), y = lvY(v), l = x - w / 2, wave = (a: number, dy = 0) => 'M' + Array.from({ length: 21 }, (_, i) => `${(l + w * i / 20).toFixed(1)} ${(y + dy + Math.sin(i * .8 + c.t * 2 + a) * 2.6).toFixed(1)}`).join('L')
  return <g>
    <path d={`M-200 ${TOPY + 26}H${l - 40}V${BOTY + 60}H${x + w / 2 + 40}V${TOPY + 26}H1800V1100H-200Z`} fill="#6b5236" /><path d={`M-200 ${TOPY + 26}H${l - 40}M${x + w / 2 + 40} ${TOPY + 26}H1800`} stroke="#7d9a52" strokeWidth="16" />
    {Array.from({ length: 34 }, (_, i) => { const X = hash(i, 1) * 1900 - 150, Y = 330 + hash(i, 2) * 520; return Math.abs(X - x) > w / 2 + 80 && <ellipse key={i} cx={X} cy={Y} rx={10 + hash(i, 3) * 26} ry={6 + hash(i, 4) * 11} fill={i % 3 ? '#4f3b26' : '#8a6d49'} opacity=".6" /> })}
    <rect x={l} y={TOPY - 46} width={w} height={BOTY - TOPY + 46} fill="#1b2a2e" />
    <clipPath id={id}><rect x={l} y={TOPY - 60} width={w} height={BOTY - TOPY + 60} /></clipPath>
    <g clipPath={`url(#${id})`}>{v > .05 && <><path d={`${wave(0)}L${x + w / 2} ${BOTY}L${l} ${BOTY}Z`} fill="#2f7f8f" /><path d={`${wave(1.4, 26)}L${x + w / 2} ${BOTY}L${l} ${BOTY}Z`} fill="#1f6474" opacity=".55" /><path d={wave(0)} fill="none" stroke="#bfe3dc" strokeWidth="6" /></>}
      {v <= .05 && <path d={`M${l} ${BOTY}Q${x} ${BOTY - 34} ${x + w / 2} ${BOTY}Z`} fill="#5d4a31" />}</g>
    {[-1, 1].map(s => Array.from({ length: 12 }, (_, i) => <rect key={s + '-' + i} x={(s < 0 ? l - 42 : x + w / 2) + (i % 2 ? 0 : 0)} y={TOPY - 46 + i * 41} width="42" height="38" rx="5" fill={i % 2 ? '#94836a' : '#a69579'} stroke="#4a3a28" strokeWidth="4" />))}<rect x={l - 42} y={BOTY} width={w + 84} height="40" rx="6" fill="#8b7a61" stroke="#4a3a28" strokeWidth="4" />
    {spill > 0 && [-1, 1].map(s => <path key={s} d={`M${x + s * w / 2} ${TOPY - 52}q${s * 70} -6 ${s * 78} 78h${s * 260}`} fill="none" stroke="#6fb7bd" strokeWidth={26 * spill} strokeLinecap="round" opacity=".85" />)}
    {marks.map(m => <g key={m.text}><path d={`M${l - 60} ${lvY(m.v)}H${x + w / 2 + 60}`} stroke={m.color ?? '#f0e0b8'} strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" /><T x={l - 78} y={lvY(m.v) + 14} size={40} anchor="end" color={m.color ?? '#f0e0b8'}>{m.text}</T></g>)}{children}</g>
}
/** 长柄水瓢。big 是瓢有多大 */
const Ladle = ({ x, y, big = 1, full = 1, rot = 0 }: { x: number; y: number; big?: number; full?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><path d="M10 -30L120 -330" stroke="#6e4420" strokeWidth="13" strokeLinecap="round" /><g transform={`scale(${big})`}><path d="M-62 -36H62Q58 34 0 36Q-58 34 -62 -36Z" fill="#a5713a" stroke={C.zhe} strokeWidth="6" />{full > 0 && <ellipse cx="0" cy="-36" rx="56" ry="13" fill="#7cc3c4" />}{full <= 0 && <ellipse cx="0" cy="-36" rx="56" ry="13" fill="#5a3a1e" />}</g></g>
/** 后院：上面一溜是天和墙，下面是剖开的地 */
const Yard = ({ children }: { children?: ReactNode }) => <g><Backdrop set="shop" soft={1} dim={.1} />{children}</g>

/** 近景里的井口：斜着看下去的一圈石头。low 是水面离井沿多远 */
function Mouth({ c, x, y, rx, low }: { c: FrameCtx; x: number; y: number; rx: number; low: number }) {
  const id = useId(), ry = rx * .3, n = 22, P = (a: number, k: number) => `${(x + Math.cos(a) * rx * k).toFixed(1)} ${(y + Math.sin(a) * ry * k).toFixed(1)}`
  return <g><path d={`M${x - rx * 1.24} ${y}V${y + 500}H${x + rx * 1.24}V${y}Z`} fill="#8b7a61" stroke="#4a3a28" strokeWidth="6" />
    {Array.from({ length: 12 }, (_, i) => { const r = i >> 2, k = i % 4, w = rx * .62; return <rect key={i} x={x - rx * 1.24 + k * w + 4} y={y + ry * .95 + r * 92} width={w - 8} height="84" rx="12" fill={(i + r) % 2 ? '#94836a' : '#a69579'} stroke="#4a3a28" strokeWidth="4" /> })}
    {Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; return <path key={i} d={`M${P(a, 1)}L${P(b, 1)}L${P(b, 1.26)}L${P(a, 1.26)}Z`} fill={i % 2 ? '#b3a284' : '#a08f73'} stroke="#4a3a28" strokeWidth="5" strokeLinejoin="round" /> })}
    <clipPath id={id}><ellipse cx={x} cy={y} rx={rx} ry={ry} /></clipPath><g clipPath={`url(#${id})`}><rect x={x - rx} y={y - ry} width={rx * 2} height={ry * 2} fill="#1b2a2e" /><ellipse cx={x} cy={y + low} rx={rx} ry={ry} fill="#2f7f8f" stroke="#bfe3dc" strokeWidth="6" />
      {[.3, .62].map((k, i) => <ellipse key={k} cx={x + sway(c.t, 4, 3, i)} cy={y + low} rx={rx * k} ry={ry * k} fill="none" stroke="#8fcfd0" strokeWidth="4" opacity=".6" />)}</g></g>
}
/** 舀干了：从井底往上看，井口一圈天，阿满探头往下瞧 */
function NearDry({ c, from }: { c: FrameCtx; from: number }) {
  const id = useId(), X = 800, Y = 385, R0 = 335
  return <Cam c={c} path={[[from, 800, 440, 1], [from + 2.6, 800, 415, 1.09, E.lin]]}><rect x="-200" y="-200" width="2000" height="1300" fill="#10181a" />
    {[3, 2, 1, 0].map(r => Array.from({ length: 20 }, (_, i) => { const a = (i + r % 2 / 2) / 20 * Math.PI * 2, b = a + Math.PI / 10 - .018, i0 = R0 * 1.3 ** r, i1 = i0 * 1.28, q = (g: number, k: number) => `${(X + Math.cos(g) * k).toFixed(1)} ${(Y + Math.sin(g) * k).toFixed(1)}`; return <path key={r + '-' + i} d={`M${q(a, i0)}A${i0} ${i0} 0 0 1 ${q(b, i0)}L${q(b, i1)}A${i1} ${i1} 0 0 0 ${q(a, i1)}Z`} fill={['#9a896c', '#6f624d', '#483f33', '#2a2722'][r]} stroke="#1a1510" strokeWidth="5" /> }))}
    <clipPath id={id}><circle cx={X} cy={Y} r={R0} /></clipPath><g clipPath={`url(#${id})`}><Backdrop set="shop" soft={1} /><Actor c={c} who="aman" pose="regret" face="L" x={905} y={1690} h={1560} tilt={-5} shadow={false} /></g>
    <circle cx={X} cy={Y} r={R0} fill="none" stroke="#1a1510" strokeWidth="8" /></Cam>
}
/** 一动没动：阿满扑在井沿上欢呼，水面还在老地方 */
const NearHold = ({ c, from }: { c: FrameCtx; from: number }) => <Cam c={c} path={[[from, 800, 450, 1], [from + 2.4, 830, 430, 1.07, E.lin]]}><Backdrop set="shop" soft={1} />
  <Actor c={c} who="aman" pose="cheer" face="L" x={1010} y={1330} h={1180} shadow={false} /><Mouth c={c} x={560} y={690} rx={400} low={62} /></Cam>
/** 漫出来了：先看脸，镜头往下一落，看见一双泡在水里的鞋 */
function NearOver({ c, from }: { c: FrameCtx; from: number }) {
  const id = useId(), G0 = 690, look = c.at(0, .3), hop = 26 * pulse(c.t, look + .1, .34) + 22 * pulse(c.t, look + .7, .34), girl = (o = 1) => <Actor c={{ ...c }} who="aman" pose="shock" face="L" x={960} y={G0 - hop} h={620} shadow={false} o={o} />
  const wave = (y: number, a: number) => 'M-200 ' + y + Array.from({ length: 41 }, (_, i) => `L${-200 + i * 50} ${(y + Math.sin(i * .9 + c.t * 4 + a) * 5).toFixed(1)}`).join('')
  return <Cam c={c} path={[[from, 930, 200, 2.1], [look, 930, 200, 2.16], [look + .35, 900, 552, 1.75, E.out]]}><Backdrop set="shop" soft={1} />
    <path d="M-200 612H1800V1200H-200Z" fill="#6b5236" /><path d="M-200 612H1800" stroke="#7d9a52" strokeWidth="16" /><path d={`${wave(636, 0)}V1200H-200Z`} fill="#2f7f8f" /><path d={wave(636, 0)} fill="none" stroke="#bfe3dc" strokeWidth="5" />
    <Mouth c={c} x={490} y={500} rx={190} low={0} /><path d="M300 500A190 57 0 0 0 680 500L734 522Q742 610 738 692H242Q238 610 246 522Z" fill="#6fb7bd" opacity=".82" />{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${312 + i * 72} ${556 + 24 * Math.sin((i + .5) / 6 * Math.PI) + (i % 5 ? 14 : 0)}l${(i - 2.5) * 5} ${70 + 18 * Math.sin(c.t * 9 + i * 2)}`} stroke="#dff3ee" strokeWidth="5" strokeLinecap="round" opacity=".8" />)}
    {girl()}<linearGradient id={id + 'g'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={G0 - 68 - hop} y2={G0 - 20 - hop}><stop stopColor="#17404c" stopOpacity=".3" /><stop offset="1" stopColor="#17404c" stopOpacity=".72" /></linearGradient><mask id={id} style={{ maskType: 'alpha' }}>{girl()}</mask><g mask={`url(#${id})`}><path d={`${wave(G0 - 62 - hop, 2)}V1200H-200Z`} fill={`url(#${id}g)`} /></g>
    <path d={`${wave(G0 - 6, 1)}V1200H-200Z`} fill="#3f929e" opacity=".72" /><path d={wave(G0 - 6, 1)} fill="none" stroke="#dff3ee" strokeWidth="4" opacity=".8" />
    {[-62, -18, 26, 58].map((d, i) => { const q = (c.t * 1.7 + i * .29) % 1; return <path key={d} d={`M${960 + d} ${G0 - 34 - hop + q * 30}v9`} stroke="#dff3ee" strokeWidth="6" strokeLinecap="round" opacity={1 - q} /> })}
    {[look + .42, look + 1.02].map(a => <g key={a}><Splash x={890} y={G0 + 2} p={(c.t - a) / .5} r={80} /><Splash x={1015} y={G0 + 2} p={(c.t - a) / .5} r={80} /></g>)}</Cam>
}

const pitch = (first: Line): Line[] => [first, { who: 'qianpo', text: '到底值多少，看看我这口井。水一年自己涨半成，我一年舀走一万。', style: 'leading the way, unhurried' }]
const film: Film = {
  id: 'perpetuity', title: '舀不干的井', music: 'yuan',
  logline: '一年一万，子子孙孙领下去。三十万，买不买？',
  poster: { beat: 'pitch', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'pitch', enter: 'cut', cues: [{ at: .2, sfx: 'page', gain: .5 }, { at: { line: 1, f: .5 }, sfx: 'coins', gain: .4 }],
      lines: [
        { who: 'husan', text: '签了它！一年一万，领到你孙子的孙子，没完没了！', style: 'grand salesman' },
        { who: 'aman', text: '没完没了？那不是数不清的钱？', style: 'dazzled' },
        { who: 'husan', text: '只要三十万！过了今天，没这个价！', style: 'closing the deal' },
      ],
      scene: c => <Cam c={c} path={[[0, 940, 420, 1.25], [c.at(1) - .1, 940, 420, 1.25], [c.at(1) + .5, 620, 420, 1.2], [c.at(2) - .1, 620, 420, 1.2], [c.at(2) + .4, 800, 450, 1]]}>
        <Backdrop set="shop" /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'cheer']]} x={420} y={850} h={680} />
        <g transform={`translate(${sway(c.t, 3, 3)} 0)`}><Slip x={830} y={430} h={470} size={44} cols={['年年一万', '永远不停']} rot={-3} /></g>
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [c.at(2), 'whisper']]} x={1180} y={850} h={680} />
        <Fade c={c} from={c.at(2, .3)}><Tag x={830} y={735} size={52} color={C.zhusha}>要价 30 万</Tag></Fade></Cam>,
    },
    {
      kind: 'guess', id: 'price', min: 5, max: 100, step: 5, start: 100, auto: 80, truth: WELL, show: '{} 万元', bands: [{ max: 15, id: 'low' }, { max: 25, id: 'near' }, { max: 100, id: 'high' }],
      lines: [{ who: 'narrator', text: '永远领下去的一万块，今天顶多值多少？' }],
      prompt: '每年 1 万元，永远领。利率 5%，今天最多出多少钱？',
      scene: c => { const v = +c.vars.price; return <g><Backdrop set="silk" />{Array.from({ length: 60 }, (_, i) => 59 - i).map(i => { const q = 1 / (1 + i * .16); return <g key={i} opacity={clamp(q * 1.6)}><Prop name="string" x={1500 - 1330 * q} y={660 - 250 * (1 - q)} h={230 * q} /></g> })}
        <T x={1330} y={330} size={44}>……没完没了</T><BigNum v={v} x={850} y={220} size={160} unit="万元" color={C.zhusha} /><Actor c={c} who="aman" pose="think" face="L" x={1210} y={1130} h={760} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'yard', enter: 'scroll', pad: .9, lead: 1, cues: [{ at: { line: 1, f: .4 }, sfx: 'water', gain: .5 }, { at: { line: 1, f: .9 }, sfx: 'drop' }],
      lines: { by: 'price', cases: { low: pitch({ who: 'aman', text: '胡三的话，得打个对折再对折。', style: 'wary' }), near: pitch({ who: 'aman', text: '三十万，好像贵了点儿？', style: 'suspicious' }), high: pitch({ who: 'aman', text: '那三十万，岂不是白捡？', style: 'thrilled' }) }, fallback: [] },
      scene: c => { const up = ramp(c.t, c.at(1, .38), c.at(1, .6)), dip = ramp(c.t, c.at(1, .72), c.at(1, .82)), out = ramp(c.t, c.at(1, .84), c.at(1, .98)), v = WELL * (1 + R * 3 * up) - CASH * 3 * out // 画面里把一年的涨落放大三倍，看得清
        return <Cam c={c} path={[[0, 900, 420, 1.14], [c.at(1, .25), 900, 420, 1.14], [c.at(1, .4), 780, 396, 1.16]]}><Yard><Well c={c} v={v}><Fade c={c} from={c.at(1, .4)} to={c.at(1, .7)}><Arrow from={[WX, lvY(WELL) + 110]} to={[WX, lvY(WELL) + 20]} bend={0} w={13} color="#e8f3ea" p={up} /><T x={WX} y={lvY(WELL) + 170} size={46} color="#e8f3ea">涨半成</T></Fade></Well>
          {c.t > c.at(1, .62) && <Ladle x={WX + 60} y={lerp(lerp(120, lvY(v) + 24, dip), 130, out)} full={dip >= 1 ? 1 : 0} />}
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1, .7), 'weigh']]} x={930} y={286} h={250} /><Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1), 'think']]} face="L" x={1130} y={286} h={262} /></Yard></Cam> },
    },
    {
      kind: 'dial', id: 'well', min: 5, max: 40, step: 1, start: 15, auto: 20, show: '井里放 {} 万', bands: [{ max: 19, id: 'dry' }, { max: 20, id: 'hold' }, { max: 40, id: 'over' }],
      lines: [{ who: 'qianpo', text: '井要多大，才永远舀不干？你先放水。', style: 'challenging' }],
      prompt: '每年涨 5%，每年舀 1 万。先放多少水？',
      scene: c => { const w = +c.vars.well, up = w * R; return <g><Yard><Well c={c} v={w} /></Yard><BigNum v={w} x={1120} y={370} size={150} unit="万" color={C.touqing} />
        <g transform="translate(1120 0)"><rect x="-300" y="420" width="600" height="180" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><T x={-140} y={485} size={40}>头一年涨</T><T x={140} y={485} size={40}>舀走</T><T x={-140} y={560} size={60} color={up < CASH ? C.zhusha : C.shilv}>{`${fmt(up, 2)} 万`}</T><T x={140} y={560} size={60}>1 万</T></g></g> },
    },
    {
      kind: 'shot', id: 'years', enter: 'cut', pad: 1.1, lead: 3.4,
      cues: v => v['well.band'] === 'dry' ? [{ at: .2, sfx: 'water', gain: .5 }, { at: { line: 0, dt: -.3 }, sfx: 'wood' }] : v['well.band'] === 'over' ? [{ at: .2, sfx: 'water', gain: .6 }, { at: 2.4, sfx: 'whoosh', gain: .5 }] : [{ at: .4, sfx: 'drop', gain: .5 }, { at: 1.8, sfx: 'drop', gain: .5 }],
      lines: { by: 'well', cases: {
        dry: [{ who: 'aman', text: '见底了！', style: 'peering down, dismayed' }, { who: 'qianpo', text: '涨得比舀得少，亏的就是老本。', style: 'matter-of-fact' }],
        hold: [{ who: 'aman', text: '一百年了，水面一动没动！', style: 'awestruck' }, { who: 'qianpo', text: '涨多少，舀多少。老本一滴没碰。', style: 'satisfied' }],
        over: [{ who: 'aman', text: '漫出来了！我的鞋！', style: 'yelping' }, { who: 'qianpo', text: '涨得比舀得多。用不着这么大的井。', style: 'dry' }],
      }, fallback: [] },
      scene: c => { const w = +c.vars.well, die = dryAt(w), band = String(c.vars['well.band']), y = Math.min(ramp(c.t, .4, 3.4, E.lin) * 100, die === Infinity ? 100 : die), v = level(w, y), spill = band === 'over' ? clamp((v - FULL) / 1.2) : 0 , go = c.t < 3.4 && c.t > .4 && !(y >= die)
        // 阿满喊的那一句切到近景，钱婆婆开口再切回来
        const cut = c.at(0) + (band === 'hold' ? .25 : -.55)
        if (c.t >= cut && c.t < c.at(1) + (band === 'over' ? .55 : -.05)) return band === 'dry' ? <NearDry c={c} from={cut} /> : band === 'over' ? <NearOver c={c} from={cut} /> : <NearHold c={c} from={cut} />
        return <g><Yard><Well c={c} v={y >= die ? 0 : v} spill={spill} marks={[{ v: w, text: '开头', color: '#ffe0a0' }]} />
          <Ladle x={WX + 70} y={go ? lerp(110, lvY(v) + 20, Math.abs(Math.sin(c.t * 9))) : y >= die ? BOTY - 10 : 110} full={y >= die ? 0 : 1} rot={y >= die ? 14 : 0} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0) - .1, band === 'hold' ? 'cheer' : 'shock']]} face="L" x={930} y={286 - (band === 'over' ? 40 * pulse(c.t, c.at(0), .5) : 0)} h={262} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'invite']]} x={1290} y={286} h={250} /></Yard>
          <g transform="translate(1130 0)"><rect x="-270" y="400" width="540" height="240" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><BigNum v={Math.floor(y)} x={0} y={505} size={104} fmt={n => `第 ${n} 年`} halo={false} /><T x={0} y={595} size={50} color={band === 'dry' ? C.zhusha : band === 'hold' ? C.shilv : C.shiqing}>{y >= die ? '不够舀了' : v > FULL ? '漫过井口' : `还剩 ${fmt(v, 1)} 万`}</T></g></g> },
    },
    {
      kind: 'shot', id: 'price2', enter: 'ink', pad: 1, lead: 1, cues: [{ at: { line: 0, f: .55 }, sfx: 'stamp', gain: .5 }],
      lines: [
        { who: 'narrator', text: '刚好舀不干的那口井，就是它的价钱：一万除以百分之五，二十万。' },
        { who: 'aman', text: '三十万？你卖贵了！', style: 'rounding on him' },
        { who: 'husan', text: '别走！往后每年，再多给百分之二！', style: 'panicking, bargaining' },
      ],
      scene: c => { const f = c.at(0, .35)
        if (c.t > c.at(1) - .15) return <Cam c={c} path={[[c.at(1) - .15, 700, 430, 1.16], [c.at(2) - .1, 700, 430, 1.16], [c.at(2) + .35, 1100, 335, 1.75, E.out]]}><Backdrop set="shop" /><Actor c={c} who="aman" pose={[[0, 'point'], [c.at(2, .4), 'think']]} x={450} y={850} h={680} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1, .5), 'panic'], [c.at(2, .36), 'whisper']]} x={1130} y={850} h={680} />
          <Fade c={c} from={c.at(1)} to={c.at(2)}><Tag x={800} y={210} size={46}>值 20 万，要 30 万</Tag><Tag x={800} y={300} size={50} color={C.zhusha}>贵了 10 万</Tag></Fade><Fade c={c} from={c.at(2, .5)}><Tag x={800} y={425} size={36} color={C.shilv}>每年多给 2%</Tag></Fade></Cam>
        return <Cam c={c} path={[[0, 800, 450, 1]]}><Yard><Well c={c} v={WELL} x={400} w={300} marks={[{ v: WELL, text: '20 万', color: '#ffe0a0' }]} /></Yard>
        <g opacity={ramp(c.t, f - .4, f)}><rect x="640" y="330" width="600" height="230" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /></g>
        {<Formula c={c} x={940} y={445} size={78} at={f} tex={String.raw`\frac{\k{c}{1}}{\k{r}{5\%}}=\k{v}{20}`} parts={{ c: { at: f, color: C.zhusha }, r: { at: f + .3, color: C.shiqing }, v: { at: c.at(0, .85), color: C.zhusha } }} />}
        {<><Fade c={c} from={f}><T x={690} y={408} size={36} anchor="start" color={C.zhusha}>一瓢</T><T x={654} y={515} size={36} anchor="start" color={C.shiqing}>一年涨</T></Fade><Fade c={c} from={c.at(0, .85)}><T x={1175} y={460} size={44}>万</T></Fade></>}
        <Actor c={c} who="qianpo" pose="invite" x={690} y={286} h={250} /><Actor c={c} who="aman" pose="think" face="L" x={880} y={286} h={262} /><Actor c={c} who="husan" pose="smug" x={1330} y={286} h={262} /></Cam> },
    },
    {
      kind: 'guess', id: 'bigger', min: 20, max: 60, step: 1, start: 22, auto: 24, truth: GROW, show: '{} 万元', bands: [{ max: 28, id: 'low' }, { max: 38, id: 'near' }, { max: 60, id: 'high' }],
      lines: [{ who: 'qianpo', text: '瓢一年比一年大百分之二。井又得多大？', style: 'enjoying herself' }],
      prompt: '头一年舀 1 万，往后每年多舀 2%。井要多大才舀不干？',
      scene: c => { const v = +c.vars.bigger; return <g><Yard><Well c={c} v={v} marks={[{ v: WELL, text: '20 万', color: '#ffe0a0' }]} /></Yard>{[0, 1, 2, 3].map(i => <Ladle key={i} x={880 + i * 165} y={560} big={.62 * 1.02 ** (i * 12)} />)}<T x={1120} y={655} size={42} halo>瓢一年比一年大</T><rect x="790" y="96" width="560" height="170" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><BigNum v={v} x={1070} y={220} size={124} unit="万" halo={false} color={C.zhusha} /></g> },
    },
    {
      kind: 'shot', id: 'flip', enter: 'fade', pad: .9, cues: [{ at: { line: 0, f: .8 }, sfx: 'gong', gain: .35 }, { at: { line: 1, f: .9 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '涨五个点，两个点得留给明年的大瓢，能舀的只剩三个点。三十三万三。', style: 'working it out aloud' },
        { who: 'aman', text: '才卖三十万？我签！', style: 'pouncing' },
        { who: 'husan', text: '……哎？', style: 'realizing he undersold' },
      ],
      scene: c => { const a = c.at(0, .15), b = c.at(0, .4), v = c.at(0, .8), s = c.at(1, .8); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1) + .5, 930, 450, 1.1]]}><Backdrop set="study" soft={.6} />
        <g><rect x="90" y="80" width="760" height="260" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /></g>{c.t < c.at(1) - .1 && <Formula c={c} x={470} y={210} size={82} at={a} tex={String.raw`\frac{1}{\k{r}{5\%}\k{m}{-}\k{g}{2\%}}\approx\k{v}{33.3}`} parts={{ r: { at: a, color: C.shiqing }, m: { at: b }, g: { at: b, color: C.zhusha }, v: { at: v, color: C.zhusha } }} />}
        {c.t >= c.at(1) - .1 && <><T x={470} y={190} size={50}>值 33.3 万，只卖 30 万</T><T x={470} y={278} size={50} color={C.shilv}>便宜了 3.3 万</T></>}
        <g transform={`translate(${lerp(0, -30, ramp(c.t, s - .3, s))} 0)`}><Slip x={930} y={470} h={430} size={42} cols={['年年多二厘', '永远不停']} rot={4} /></g><Seal c={c} at={s} x={930} y={600} text="满记" size={104} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'laugh']]} x={[[0, 380], [c.at(1) - .4, 380], [c.at(1), 285, E.out]]} y={1130} h={760} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'cheer']]} x={[[0, -300], [c.at(1) - .4, -300], [c.at(1), 560, E.out]]} y={1130} h={800} shadow={false} o={ramp(c.t, c.at(1) - .4, c.at(1) - .2)} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [c.at(2), 'broke']]} x={1290} y={1130} h={860} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'far', enter: 'ink', pad: 2, lead: 1.2, cues: [{ at: { line: 2, f: .4 }, sfx: 'drop' }],
      lines: [
        { who: 'qianpo', text: '先问问他，付不付得到永远。', style: 'dry aside' },
        { who: 'aman', text: '那永远，到底有多远？', style: 'wondering' },
        { who: 'laozhou', text: '一百年后的一万块，今天只值七十六。远到不值钱。', style: 'deadpan' },
      ],
      scene: c => { const k = ramp(c.t, c.at(2, .1), c.at(2, .5)), v = 10000 / (1 + R) ** (100 * k), z = lerp(150, 26, ramp(c.t, c.at(2, .1), c.at(2, .5))); return <Cam c={c} path={[[0, 760, 450, 1.05], [c.dur, 800, 440, 1]]}><Backdrop scene="shi" pan={lerp(.3, .52, ramp(c.t, 0, c.dur, E.lin))} />
        <Shadow x={800} y={840} rx={620} o={.2} /><Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(1), 'stern']]} face="R" x={210} y={860} h={440} /><Actor c={c} who="aman" pose="think" x={430} y={866} h={470} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(2), 'wait']]} x={690} y={864} h={460} />
        <Prop name="coin" x={lerp(860, 1330, k)} y={lerp(560, 260, k)} w={z} anchor="center" rot={k * 300} /><Fade c={c} from={c.at(2, .1)}><T x={1180} y={420} size={44} halo>{`第 ${Math.round(100 * k)} 年的一万块，今天值`}</T><BigNum v={v} x={1180} y={530} size={110} unit="元" color={C.zhusha} /></Fade></Cam> },
    },
  ],
}
export default film

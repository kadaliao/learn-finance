import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { artInfo, artUrl } from '../../kit/stage.tsx'

// 课文例题：五年 FCFF 1.0–1.4 亿，WACC 10%，净债务 3 亿，1 亿股
const FCFF = [1, 1.1, 1.2, 1.3, 1.4], W = .1, NET = 3, GZ = 3, GQ = 4
const PV = FCFF.map((f, i) => f / (1 + W) ** (i + 1)), NEAR = PV.reduce((a, b) => a + b, 0) // 4.48
/** 第五年以后全部年头，折回今天（亿元）。g 用百分数 */
const far = (g: number) => FCFF[4] * (1 + g / 100) / (W - g / 100) / (1 + W) ** 5
const ev = (g: number) => NEAR + far(g), share = (g: number) => ev(g) - NET // 1 亿股，所以亿元就是每股多少元
const PART = Math.round(far(GZ) / ev(GZ) * 100) // 74
const sixth = (g: number) => FCFF[4] * (1 + g / 100) / (1 + W) ** 6

/* —— 长卷 —— 长短就是钱：每亿元 s 像素。没打开的那一卷，截面积和里头的长度成正比，所以粗细跟着根号走 */
const ART = [['shi', .3], ['zhang', .42], ['heng', .3], ['zhai', .02], ['gu', .06], ['si', .1]] as const
const THICK = 40 // 1 亿元的一卷，半径多少像素
const radius = (v: number) => THICK * Math.sqrt(Math.max(0, v))
interface HandProps { x: number; y: number; h: number; s: number; pvs?: number[]; /** 还没画的有多少亿 */ roll: number; /** 其中几成已经摊开（空白） */ out?: number; labels?: boolean; k?: number; show?: number; children?: ReactNode }
function Hand({ x, y, h, s, pvs = PV, roll, out = 0, labels, k = 1, show = 99, children }: HandProps) {
  const id = useId(); let X = x
  const paint = pvs.map((v, i) => { const w = v * s, at = X; X += w; return { i, at, w } }), blank = roll * out * s, rx = X + blank, r = radius(roll * (1 - out)) * k
  return <g>
    <rect x={x - 6} y={y + 18} width={rx - x + r * 2 + 20} height={h} rx="8" fill="#1a1008" opacity=".28" />
    <rect x={x} y={y} width={rx - x + 4} height={h} fill="#e6d3a4" /><rect x={x} y={y} width={rx - x + 4} height={h * .055} fill="#27566b" /><rect x={x} y={y + h * .945} width={rx - x + 4} height={h * .055} fill="#27566b" />
    {paint.map(({ i, at, w }) => { const [name, sx] = ART[i], a = artInfo('scenes/' + name), ph = h * .89, vw = a.h * w / ph, o = clamp(show - i); return o <= 0 || w < 6 ? null : <g key={i} opacity={o}><svg x={at + 2} y={y + h * .055} width={w - 4} height={ph} viewBox={`${a.w * sx} 0 ${vw} ${a.h}`} preserveAspectRatio="none"><image href={artUrl('scenes/' + name)} width={a.w} height={a.h} /></svg><path d={`M${at + w} ${y}V${y + h}`} stroke="#f0e2ba" strokeWidth="5" /></g> })}
    {blank > 20 && <g opacity=".5" clipPath={`url(#${id}c)`}><clipPath id={id + 'c'}><rect x={X} y={y} width={blank} height={h} /></clipPath>{Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={X + blank * (i + .5) / 6} cy={y + h * (.35 + .3 * hash(i, 3))} rx={blank / 9} ry={h * .13} fill="#f6eed8" />)}</g>}
    <g><rect x={x - 22} y={y - 14} width="24" height={h + 28} rx="7" fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" /></g>
    {r > 1 && <g><linearGradient id={id}><stop offset="0" stopColor="#8f7440" /><stop offset=".22" stopColor="#e2cd98" /><stop offset=".5" stopColor="#f1e2b8" /><stop offset=".8" stopColor="#c9ae74" /><stop offset="1" stopColor="#7d6334" /></linearGradient>
      <rect x={rx + r - 9} y={y - r * .26 - 34} width="18" height={h + r * .52 + 68} rx="8" fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" />
      <path d={`M${rx} ${y}V${y + h}A${r} ${r * .24} 0 0 0 ${rx + r * 2} ${y + h}V${y}Z`} fill={`url(#${id})`} stroke="#5a3f1c" strokeWidth="3" />
      <path d={`M${rx} ${y + h * .055}A${r} ${r * .24} 0 0 0 ${rx + r * 2} ${y + h * .055}M${rx} ${y + h * .945}A${r} ${r * .24} 0 0 0 ${rx + r * 2} ${y + h * .945}`} fill="none" stroke="#27566b" strokeWidth={h * .03} opacity=".85" />
      <ellipse cx={rx + r} cy={y} rx={r} ry={r * .24} fill="#e9d6a6" stroke="#5a3f1c" strokeWidth="3" />{Array.from({ length: Math.max(1, Math.round(r / 11)) }, (_, i) => <ellipse key={i} cx={rx + r} cy={y} rx={i * 11 + 8} ry={(i * 11 + 8) * .24} fill="none" stroke="#8a6c38" strokeWidth="2.5" />)}<circle cx={rx + r} cy={y} r="9" fill="#6b3a1f" /></g>}
    {labels && paint.map(({ i, at, w }) => <T key={i} x={at + w / 2} y={y + h + 58} size={36} color="#f6e6c8" o={clamp(show - i)}>{`第${'一二三四五六'[i]}年`}</T>)}
    {children}</g>
}
const ZHOU = { who: 'laozhou', face: 'R', pose: 'sigh', x: 400, y: 1010, h: 900, shadow: false } as const, QIAN = { who: 'qianpo', face: 'L', pose: 'stern', x: 1200, y: 1010, h: 900, shadow: false } as const
const Sleeve = ({ top, rest, children }: { top: string; rest: string; children: ReactNode }) => { const id = useId(); return <g><clipPath id={id}><path d={top + rest} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></g> }
/** 竖着抱的一卷，中心在 (x, y)。turn 0 是立着看，1 是把卷口转过来正对着人；r 还是跟着 radius() 走。hot 把最外面那一圈标红 */
function Stand({ x, y, r, h, turn, hot = 0 }: { x: number; y: number; r: number; h: number; turn: number; hot?: number }) {
  const id = useId(), th = lerp(.245, Math.PI / 2, turn), H = h * Math.cos(th), ry = r * Math.sin(th), top = y - H / 2, n = Math.round(r / 17), band = (q: number) => `M${x - r + 8} ${top + H * q}A${r - 8} ${ry} 0 0 0 ${x + r - 8} ${top + H * q}`
  return <g><linearGradient id={id}><stop offset="0" stopColor="#8f7440" /><stop offset=".22" stopColor="#e2cd98" /><stop offset=".5" stopColor="#f1e2b8" /><stop offset=".8" stopColor="#c9ae74" /><stop offset="1" stopColor="#7d6334" /></linearGradient>
    {H > 8 && <rect x={x - 10} y={top - 40 * Math.cos(th)} width="20" height={H + ry + 80 * Math.cos(th)} rx="8" fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" />}
    <path d={`M${x - r} ${top}V${top + H}A${r} ${ry} 0 0 0 ${x + r} ${top + H}V${top}Z`} fill={`url(#${id})`} stroke="#5a3f1c" strokeWidth="4" />{H > 60 && <path d={band(.07) + band(.93)} fill="none" stroke="#27566b" strokeWidth="16" />}
    <ellipse cx={x} cy={top} rx={r} ry={ry} fill="#e9d6a6" stroke="#5a3f1c" strokeWidth="4" />{hot > 0 && <ellipse cx={x} cy={top} rx={r} ry={ry} fill={C.zhusha} opacity={hot} stroke="#5a1a10" strokeWidth="4" />}
    {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={x} cy={top} rx={(i + .6) * r / n} ry={(i + .6) * ry / n} fill="none" stroke="#8a6c38" strokeWidth="3" opacity={1 - hot} />)}<ellipse cx={x} cy={top} rx="13" ry={Math.max(6, 13 * Math.sin(th))} fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" />{H > 8 && <rect x={x - 10} y={top - 40 * Math.cos(th)} width="20" height={40 * Math.cos(th)} rx="6" fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" />}</g>
}
/** 盖在卷上的一块蓝布 */
function Cloth({ c, x, y, w, h }: { c: FrameCtx; x: number; y: number; w: number; h: number }) {
  const b = Array.from({ length: 9 }, (_, i) => `${x + w * (1 - i / 8)} ${y + h + (i % 2 ? 26 : 0) + sway(c.t, 3, 3, i * .2)}`).join('L')
  return <g><path d={`M${x + 24} ${y + 30}Q${x + w / 2} ${y - 46} ${x + w - 24} ${y + 30}L${b}Z`} fill="#1d5c87" stroke="#0f3350" strokeWidth="5" strokeLinejoin="round" />{[.2, .4, .6, .8].map(q => <path key={q} d={`M${x + w * q} ${y + 10}Q${x + w * (q + .03)} ${y + h * .5} ${x + w * q} ${y + h + 6}`} fill="none" stroke="#0f3350" strokeWidth="4" opacity=".5" />)}<T x={x + w / 2} y={y + h * .62} size={150} color="#f3e2b8">？</T></g>
}
const Desk = ({ dim = .35 }: { dim?: number }) => <Backdrop set="bank" soft={1} dim={dim} />
const yi = (v: number) => `${fmt(v, 2)} 亿`
const reveal = (first: string): Line[] => [{ who: 'laozhou', text: first }, { who: 'narrator', text: '没打开的那一卷，占了价钱的七成四。' }]
const year = (a: Line): Line[] => [{ who: 'narrator', text: '一年以后，画又打开一段。剩下的，还是卷着。' }, a, { who: a.who === 'qianpo' ? 'laozhou' : 'qianpo', text: '你看见卷里头了？', style: 'needling' }]
const S = 200, X0 = 90

const film: Film = {
  id: 'dcf', title: '没打开的画轴', music: 'yuan',
  logline: '两位老行家估同一支船队，价钱差出两块多。',
  poster: { beat: 'open', t: 7.6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, dt: -.15 }, sfx: 'wood', gain: .6 }, { at: { line: 1, dt: -.1 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'laozhou', text: '这支船队，一股值十四块二毛七。', style: 'stubborn' },
        { who: 'qianpo', text: '十六块五毛四。', style: 'cutting in, equally stubborn', rest: .3 },
        { who: 'azhou', text: '同一支船队，怎么差出两块多？', style: 'baffled' },
      ],
      scene: c => <Cam c={c} path={[[0, 560, 440, 1.3], [c.at(1) - .1, 560, 440, 1.3], [c.at(1) + .4, 1040, 440, 1.3], [c.at(2) - .1, 1040, 440, 1.3], [c.at(2) + .6, 800, 450, 1]]}><Backdrop set="bank" />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(2) - .1, 'oops']]} x={800} y={840} h={620} />
        <Actor c={c} who="laozhou" face="R" pose={[[0, 'abacus'], [c.at(2), 'wait']]} x={370} y={850} h={640} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'weigh'], [c.at(2), 'stern']]} x={1240} y={850} h={640} />
        <Fade c={c} from={c.t < c.at(1) ? c.at(0, .5) : c.at(2) + .3} to={c.t < c.at(1) ? c.at(1) - .15 : undefined}><BigNum v={share(GZ)} x={390} y={200} size={104} fmt={v => fmt(v, 2)} unit="元" color={C.shiqing} /></Fade><Fade c={c} from={c.at(1, .2)}><BigNum v={share(GQ)} x={1210} y={200} size={104} fmt={v => fmt(v, 2)} unit="元" color={C.zhusha} /></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'trust', enter: 'fade', auto: 'zhou',
      lines: [{ who: 'azhou', text: '买家在门口等着呢。我按谁的价开口？', style: 'urgent' }],
      prompt: '阿舟要卖船队的股。你信谁的价？',
      options: [{ id: 'zhou', text: '老周 14.27' }, { id: 'qian', text: '钱婆婆 16.54' }],
      scene: c => { const v = String(c.vars.trust), o = (id: string) => v && v !== id ? .45 : 1; return <Cam c={c} path={[[0, 800, 450, 1.06], [c.dur, 800, 450, 1]]}><Desk dim={.15} />
        <g opacity={o('zhou')}><Actor c={c} who="laozhou" face="R" pose={v === 'zhou' ? 'laugh' : 'abacus'} x={300} y={1130} h={960} shadow={false} /></g><g opacity={o('qian')}><Actor c={c} who="qianpo" pose={v === 'qian' ? 'giggle' : 'stern'} x={1310} y={1130} h={960} shadow={false} /></g>
        <Actor c={c} who="azhou" pose="hail" x={800} y={1000} h={760} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'near', enter: 'scroll', cues: [{ at: { line: 0, f: .05 }, sfx: 'page', gain: .7 }], pad: .5,
      lines: [
        { who: 'narrator', text: '两本账，都画在长卷上。一段一年，画的是那年能分的钱。' },
        { who: 'narrator', text: '头五年，一模一样。第五年往后，没人看得清，都卷着。' },
      ],
      scene: c => { const n = track(c.t, [[c.at(0, .15), .2], [c.at(0, .95), 5, E.lin]]), k = ramp(c.t, c.at(1, .5), c.at(1, .7)); return <Cam c={c} path={[[0, 480, 430, 1.7], [c.at(0, .3), 480, 430, 1.7], [c.at(0, 1), 700, 440, 1.25], [c.at(1, .5), 760, 450, 1.05], [c.dur, 800, 450, 1]]}><Desk />
        <Hand x={X0 + 30} y={250} h={380} s={S} pvs={PV.slice(0, Math.min(5, Math.ceil(n)))} show={n} labels roll={n < 5 ? NEAR + far(GZ) - PV.slice(0, Math.ceil(n)).reduce((a, b) => a + b, 0) : far(GZ)} />
        {k > 0 && <g transform={`translate(0 ${-(1 - k) * 640})`}><Cloth c={c} x={985} y={150} w={400} h={560} /></g>}
      </Cam> },
    },
    {
      kind: 'guess', id: 'part', enter: 'cut', min: 0, max: 100, step: 1, start: 20, auto: 40, truth: PART, show: '{}%',
      lines: [{ who: 'narrator', text: '猜一猜。没打开的这一卷，占了价钱的几成？' }],
      prompt: '没打开的那一卷，占价钱的百分之几？',
      scene: c => { const q = +c.vars.part / 100; return <Cam c={c} path={[[0, 800, 450, 1]]}><Desk />
        <g transform="translate(0 -10)"><Hand x={X0 + 30} y={250} h={360} s={S} roll={far(GZ)} /><Cloth c={c} x={985} y={150} w={400} h={540} /></g>
        <g transform="translate(200 44)"><rect width="1200" height="44" fill="#e6d3a4" stroke="#5a3f1c" strokeWidth="4" /><rect width={1200 * (1 - q)} height="44" fill={C.shilv} /><rect x={1200 * (1 - q)} width={1200 * q} height="44" fill={C.shiqing} /></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'reveal', enter: 'cut', cues: [{ at: { line: 0, dt: -.1 }, sfx: 'whoosh', gain: .6 }, { at: { line: 1, f: .1 }, sfx: 'page', gain: .7 }], pad: 1.7,
      lines: { by: 'part', cases: { low: reveal('不止。你把它摊开，量一量。'), near: reveal('眼真毒。摊开量一量。'), high: reveal('没那么多。摊开量一量。') }, fallback: reveal('摊开量一量。') },
      scene: c => { const f = ramp(c.t, .1, .7, E.in), m = ramp(c.t, c.at(0, .3), c.at(0, .8)), q = ramp(c.t, c.at(0, .8), c.at(1, .55)), s = lerp(S, 1400 / ev(GZ), m), k = ramp(c.t, c.at(1, .5), c.at(1, .68)), x = lerp(X0 + 30, 100, m), sp = 1400 / ev(GZ); return <Cam c={c} path={[[0, 800, 450, 1]]}><Desk />
        <Hand x={x} y={lerp(240, 270, m)} h={lerp(360, 300, m)} s={s} roll={far(GZ)} out={q} />
        {f < 1 && <g transform={`translate(${f * 500} ${-f * 900}) rotate(${f * 30} 1180 300)`}><Cloth c={c} x={985} y={140} w={400} h={540} /></g>}
        {k > 0 && <g opacity={k}><path d={`M100 620v26H${100 + NEAR * sp - 6}v-26M${100 + NEAR * sp + 6} 620v26H1500v-26`} fill="none" stroke="#f3cf74" strokeWidth="6" /><T x={100 + NEAR * sp / 2} y={712} size={50} color="#f6e6c8">画好的</T><T x={100 + NEAR * sp + far(GZ) * sp / 2} y={712} size={50} color="#f6e6c8">没打开的</T><BigNum v={PART * k} x={960} y={212} size={150} fmt={v => fmt(v, 0)} unit="%" color={C.zhusha} /><BigNum v={(100 - PART) * k} x={100 + NEAR * sp / 2} y={212} size={96} fmt={v => fmt(v, 0)} unit="%" color={C.shilv} /></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'fog', enter: 'fade', pad: .7,
      lines: [
        { who: 'azhou', text: '大半个价钱，都是没影儿的事？', style: 'dismayed' },
        { who: 'laozhou', text: '不是没影，是没看清。船还要跑几十年，哪能只算五年？', style: 'patient' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 430, 1.25], [c.at(1) - .1, 640, 430, 1.25], [c.at(1) + .5, 900, 430, 1.15]]}><Backdrop set="bank" soft={.6} />
        <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(1), 'muse']]} x={470} y={860} h={690} /><Actor c={c} who="laozhou" pose="wait" x={1090} y={860} h={690} />
        <g transform="translate(790 560) scale(.62)"><Hand x={-250} y={0} h={250} s={80} roll={far(GZ)} /></g>
      </Cam>,
    },
    {
      kind: 'shot', id: 'debt', enter: 'cut', cues: [{ at: { line: 0, f: .42 }, sfx: 'whoosh', gain: .5 }], pad: .9,
      lines: [{ who: 'laozhou', text: '整幅值十七亿多。先扣三亿净债，剩下的，才摊到一亿股上。', style: 'methodical' }],
      scene: c => { const sp = 1100 / ev(GZ), q = ramp(c.t, c.at(0, .36), c.at(0, .55)), k = ramp(c.t, c.at(0, .72), c.at(0, .9)), H = 300, cut = H * NET / ev(GZ); return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1]]}><Desk />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(0, .7), 'write']]} x={1410} y={1150} h={900} shadow={false} />
        <Half y0={210} h={H} from={0} to={H - cut}><Hand x={70} y={210} h={H} s={sp} roll={far(GZ)} out={1} /></Half>
        <g transform={`translate(${q * 16} ${q * 90})`}><Half y0={210} h={H} from={H - cut} to={H}><Hand x={70} y={210} h={H} s={sp} roll={far(GZ)} out={1} /></Half>{q > 0 && <rect x="50" y={210 + H - cut} width="1130" height={cut} fill={C.zhusha} opacity={.5 * q} />}</g>
        <Fade c={c} from={.2}><T x={620} y={150} size={62} color="#f6e6c8">{`整幅 ${yi(ev(GZ))}`}</T></Fade>
        {q > .5 && <T x={620} y={660} size={48} color="#ffc2ae" o={clamp(q * 2 - 1)}>净债 3 亿，先还</T>}
        {k > 0 && <g opacity={k}><Tag x={620} y={372} size={50}>{`归股东 ${yi(share(GZ))}`}</Tag><T x={620} y={752} size={52} color="#f3cf74">{`÷ 1 亿股 = 每股 ${fmt(share(GZ), 2)} 元`}</T></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'diff', enter: 'fade', cues: [{ at: { line: 2, f: .4 }, sfx: 'pluck', gain: .5 }], pad: 1,
      lines: [
        { who: 'laozhou', text: '往后的年头，我算它每年长百分之三。', style: 'cautious' },
        { who: 'qianpo', text: '我算百分之四。', style: 'confident' },
        { who: 'narrator', text: '只差这一格，卷轴就粗了一圈。' },
      ],
      scene: c => { const m = ramp(c.t, c.at(2) - .1, c.at(2, .3)), turn = ramp(c.t, c.at(2, .08), c.at(2, .4)), ring = ramp(c.t, c.at(2, .5), c.at(2, .72)), k = lerp(.88, 1.42, m), a = ramp(c.t, 0, .5), b = ramp(c.t, c.at(1) - .35, c.at(1) + .1, E.back), y = lerp(572, 372, m); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(2), 800, 450, 1], [c.at(2, .7), 800, 436, 1.04]]}><Desk />
        <Actor c={c} {...ZHOU} /><Actor c={c} {...QIAN} />
        <g opacity={b}><Stand x={lerp(1085, 800, m)} y={y + (1 - b) * 60} r={radius(far(GQ)) * k} h={330} turn={turn} hot={ring} /></g>
        <g opacity={a}><Stand x={lerp(512, 800, m)} y={y} r={radius(far(GZ)) * k} h={330} turn={turn} /></g>
        {/* 袖子再画一遍，压在卷轴前面，就是抱住了 */}
        <Sleeve top="M290 495L310 470L333 452L357 450L380 456L407 453L433 448L463 451L485 467L503 480" rest="L515 497L507 597L493 625L472 649L454 664L437 677L420 672L393 661L373 647L343 607L310 567L290 513Z"><Actor c={c} {...ZHOU} /></Sleeve><Sleeve top="M1034 533L1037 522L1043 513L1053 507L1070 503L1100 500L1120 506L1147 513L1173 507L1200 505L1230 501L1260 512" rest="L1330 513L1317 540L1273 590L1240 647L1210 678L1180 702L1160 717L1147 721L1130 716L1118 697L1115 677L1110 650L1104 677L1093 707L1083 716L1070 710L1047 683L1030 630Z"><Actor c={c} {...QIAN} /></Sleeve>
        <Tag x={150} y={300} size={44} color={C.shiqing}>老周</Tag><T x={150} y={410} size={70} color="#f6e6c8" o={ramp(c.t, c.at(0, .55), c.at(0, .75))}>3%</T><Tag x={1450} y={300} size={44} color={C.zhusha}>钱婆婆</Tag><T x={1450} y={410} size={70} color="#f6e6c8" o={ramp(c.t, c.at(1, .3), c.at(1, .5))}>4%</T>
        {ring > 0 && <g opacity={ring}><T x={672} y={722} size={58} color="#f6e6c8">{`${fmt(share(GZ), 2)} 元`}</T><T x={928} y={722} size={58} color="#ffc2ae">{`${fmt(share(GQ), 2)} 元`}</T></g>}
      </Cam> },
    },
    {
      kind: 'dial', id: 'grow', enter: 'fade', min: 0, max: 6, step: .5, start: GZ, auto: 6, show: '{}%',
      lines: [{ who: 'narrator', text: '画好的五段，谁也没动。你来拨那个看不见的数。' }],
      prompt: '第五年以后，每年长百分之几？',
      scene: c => { const g = +c.vars.grow; return <Cam c={c} path={[[0, 800, 450, 1]]}><Desk />
        <Hand x={X0} y={306} h={236} s={S} roll={far(g)} />
        <T x={X0 + NEAR * S / 2} y={176} size={42} color="#f3e2b8">画好的五段</T><T x={X0 + NEAR * S / 2} y={250} size={74} color="#f6e6c8">{yi(NEAR)}</T>
        <T x={X0 + NEAR * S + radius(far(g))} y={96} size={42} color="#f3e2b8">没打开的</T><T x={X0 + NEAR * S + radius(far(g))} y={182} size={74} color="#ffc2ae">{yi(far(g))}</T>
        <T x={760} y={648} size={60} color="#f3cf74">{`每股 ${fmt(share(g), 2)} 元`}</T>
      </Cam> },
    },
    {
      kind: 'shot', id: 'sell', enter: 'fade', cues: [{ at: { line: 0, f: .8 }, sfx: 'coins', gain: .6 }], pad: .4,
      lines: { by: 'trust', cases: {
        zhou: [{ who: 'azhou', text: '十四块二毛七，成交！', style: 'hearty' }, { who: 'husan', text: '买着了！往后肯定年年大发！', style: 'greedy glee' }],
        qian: [{ who: 'azhou', text: '十六块五毛四，成交！', style: 'hearty' }, { who: 'husan', text: '贵才好！往后肯定年年大发！', style: 'greedy glee' }],
      }, fallback: [] },
      scene: c => { const z = c.vars.trust === 'zhou'; return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1) + .6, 960, 440, 1.16]]}><Backdrop set="market" />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse']]} x={500} y={850} h={640} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1) - .1, 'hype']]} x={1120} y={850} h={640} />
        <g transform={`translate(${track(c.t, [[c.at(0, .7), 700], [c.at(1), 1085]])} ${600 + sway(c.t, 6, 2)}) rotate(-24)`}><Roll w={260} r={34} /></g>
        <BigNum v={share(z ? GZ : GQ)} x={770} y={160} size={100} fmt={v => fmt(v, 2)} unit="元" color={z ? C.shiqing : C.zhusha} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'year', enter: 'scroll', cues: [{ at: { line: 0, f: .25 }, sfx: 'page', gain: .7 }], pad: .6,
      lines: { by: 'trust', cases: { zhou: year({ who: 'qianpo', text: '我早说了，卖便宜了。', style: 'told you so' }), qian: year({ who: 'laozhou', text: '我早说了，卖贵了。', style: 'told you so' }) }, fallback: [] },
      scene: c => { const g = c.vars.trust === 'zhou' ? GZ : GQ, q = ramp(c.t, c.at(0, .25), c.at(0, .6)), sx = sixth(g), back = c.t > c.at(1) - .15; return <Cam c={c} path={[[0, 800, 450, 1.04], [c.at(1), 800, 450, 1]]}><Desk dim={back ? .15 : .35} />
        {back && <><Actor c={c} who="laozhou" face="R" pose={[[0, g === GZ ? 'wait' : 'sigh']]} x={300} y={1000} h={860} shadow={false} /><Actor c={c} who="qianpo" pose={g === GZ ? 'stern' : 'giggle'} x={1300} y={1000} h={860} shadow={false} /></>}
        <g transform={back ? 'translate(330 330) scale(.6)' : undefined}><Hand x={60} y={270} h={360} s={190} pvs={q > 0 ? [...PV, sx * q] : PV} roll={far(g) - sx * q} show={5 + q} labels={!back} /></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.4, cues: [{ at: { line: 0, f: .6 }, sfx: 'pluck', gain: .5 }],
      lines: [{ who: 'narrator', text: '两把算盘，都没打错。谁对谁错，得等这一卷慢慢打开。' }],
      scene: c => { const g = c.vars.trust === 'zhou' ? GZ : GQ; return <Cam c={c} path={[[0, 760, 450, 1.05], [c.dur, 1180, 440, 1.7]]}><Desk dim={.45} /><Hand x={60} y={270} h={360} s={190} pvs={[...PV, sixth(g)]} roll={far(g) - sixth(g)} /></Cam> },
    },
  ],
}
/** 只露出从 from 到 to 的一条（用来裁开长卷） */
function Half({ y0, h, from, to, children }: { y0: number; h: number; from: number; to: number; children: ReactNode }) {
  const id = useId(); return <g><clipPath id={id}><rect x="20" y={y0 + from - (from ? 0 : 20)} width="1220" height={to - from + (from ? (to >= h ? 26 : 0) : 20)} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></g>
}
/** 卷好的一轴，中心在原点，横放 */
const Roll = ({ w, r }: { w: number; r: number }) => <g><rect x={-w / 2 - 26} y="-9" width={w + 52} height="18" rx="8" fill="#6b3a1f" stroke="#2c140b" strokeWidth="3" /><rect x={-w / 2} y={-r} width={w} height={r * 2} rx="8" fill="#e2cd98" stroke="#5a3f1c" strokeWidth="4" /><rect x={-w / 2} y={-r} width="16" height={r * 2} fill="#27566b" /><rect x={w / 2 - 16} y={-r} width="16" height={r * 2} fill="#27566b" /><path d={`M-12 ${-r}V${r}M12 ${-r}V${r}`} stroke={C.zhusha} strokeWidth="7" /></g>
export default film

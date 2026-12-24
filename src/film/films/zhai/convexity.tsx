import { Actor, Backdrop, C, Cam, E, Fade, Prop, propH, Seal, T, Tag, clamp, fmt, lerp, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { bond, pv } from './_parts.tsx'

// 三十年、票面 3%、现在正好值 100。直尺 = 久期给的估计（修正久期 19.60），伞骨 = 一笔一笔折出来的真价
const CS = bond(3, 30), P = (d: number) => pv(CS, .03 + d / 100), MD = -(P(.001) - P(-.001)) / .002 / 100 * 100
const EST = (d: number) => 100 - MD * d, UP = P(-2) - 100, DOWN = 100 - P(2), MISS = (d: number) => P(d) - EST(d) // 涨 51.6，跌 30.7，估 39.2
const CVX = (P(.01) + P(-.01) - 200) / .0001 ** 2 / 100 // 约 507
const X = (d: number) => 800 + d * 205, YY = (p: number) => 430 - (p - 100) * 5.1
const xs = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40), join = (f: (d: number) => number, a: number, b: number) => xs(a, b).map(d => `${X(d)} ${YY(f(d))}`).join('L')

/** 直尺和伞骨。r、b 是画出来的长短，gap 是填缝的范围，d 是站的那一步 */
function Rule({ r = 1, b = 1, gap = 0, d, nums, cue = 1 }: { r?: number; b?: number; gap?: number; d?: number; nums?: boolean; cue?: number }) {
  const W = 3.05, y1 = YY(EST(-W * r)), y2 = YY(EST(W * r)), x1 = X(-W * r), x2 = X(W * r), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / 34))
  return <g>
    {gap > 0 && [-1, 1].map(s => <path key={s} d={`M${join(P, 0, s * gap)}L${[...xs(0, s * gap)].reverse().map(v => `${X(v)} ${YY(EST(v))}`).join('L')}Z`} fill={C.zhusha} opacity=".5" />)}
    {r > .02 && <g transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${a})`}><rect x={-L / 2} y={0} width={L} height="36" fill="#d9b26c" stroke={C.zhe} strokeWidth="4" />{Array.from({ length: n + 1 }, (_, i) => <path key={i} d={`M${-L / 2 + i * L / n} 0v${i % 5 ? 12 : 21}`} stroke={C.zhe} strokeWidth="3" />)}</g>}
    {b > .02 && <><path d={`M${join(P, -2.9 * b, 2.9 * b)}`} fill="none" stroke="#3f4f22" strokeWidth="21" strokeLinecap="round" /><path d={`M${join(P, -2.9 * b, 2.9 * b)}`} fill="none" stroke="#93ad55" strokeWidth="13" strokeLinecap="round" />{[-2, -1, 1, 2].filter(v => Math.abs(v) < 2.9 * b).map(v => <circle key={v} cx={X(v)} cy={YY(P(v))} r="10" fill="#5c7030" stroke="#3f4f22" strokeWidth="3" />)}</>}
    <g opacity={cue}><circle cx={X(0)} cy={YY(100)} r="17" fill={C.nijin} stroke={C.mo} strokeWidth="4" /><T x={X(0) + 26} y={YY(100) - 34} size={42} halo anchor="start">今天 100</T></g>
    {d !== undefined && Math.abs(d) > .04 && <g><path d={`M${X(d)} ${YY(P(d))}V${YY(EST(d))}`} stroke={C.zhusha} strokeWidth="9" /><circle cx={X(d)} cy={YY(P(d))} r="13" fill="#5c7030" stroke={C.paper} strokeWidth="4" /><circle cx={X(d)} cy={YY(EST(d))} r="13" fill={C.zhusha} stroke={C.paper} strokeWidth="4" />
      {nums && (() => { const x = Math.min(X(d), 1240); return <><T x={x + 34} y={YY(P(d)) - 34} size={46} halo anchor="start" color="#3f5a1c">{`伞骨 ${fmt(P(d), 1)}`}</T><T x={X(d) - 36} y={Math.min(700, YY(EST(d)) + 84)} size={46} halo anchor="end" color={C.zhusha}>{`直尺 ${fmt(EST(d), 1)}`}</T></> })()}</g>}
  </g>
}
const Ends = () => <><T x={520} y={690} size={42} halo>← 利率降</T><T x={1010} y={690} size={42} halo>利率涨 →</T></>
/** 账页：老周估的，和老周真赔的 */
function Page({ x, y, a, b }: { x: number; y: number; a: number; b: number }) {
  return <g transform={`translate(${x} ${y})`}><path d="M-250 -200L248 -196L250 200L-248 196Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={-128} size={46}>利率涨 2%</T><path d="M-200 -98H200" stroke={C.zheshi} strokeWidth="3" />
    <g opacity={a}><T x={-196} y={-8} size={52} anchor="start">算出来</T><T x={200} y={-6} size={66} anchor="end">{`跌 ${fmt(MD * 2, 1)}`}</T></g><g opacity={b}><T x={-196} y={120} size={52} anchor="start" color={C.zhusha}>真跌了</T><T x={200} y={124} size={72} anchor="end" color={C.zhusha}>{fmt(DOWN, 1)}</T></g></g>
}
/** 重心一样的两根伞骨：一根弯得少，一根弯得多 */
const Two = ({ c, up = 0 }: { c: FrameCtx; up?: number }) => <g>{([[0, 44, '弯得少'], [1, 118, '弯得多']] as const).map(([i, k, n]) => { const x = 740 + i * 330, y = 500 - i * up * 46, d = `M${x - 125} ${y - k}Q${x} ${y + k} ${x + 125} ${y - k}`; return <g key={n} opacity={ramp(c.t, .1 + i * .3, .5 + i * .3)}><path d={`M${x - 150} 170h300v430h-300Z`} fill="#ecd9ae" stroke={i && up > .5 ? C.zhusha : C.zhe} strokeWidth={i && up > .5 ? 8 : 4} transform={`translate(0 ${-i * up * 46})`} /><T x={x} y={y - 256} size={50}>{n}</T><path d={d} stroke="#3f4f22" strokeWidth="21" fill="none" strokeLinecap="round" /><path d={d} stroke="#93ad55" strokeWidth="13" fill="none" strokeLinecap="round" />{up > .3 && <T x={x} y={y + 74} size={46} color={i ? C.zhusha : C.mo}>{i ? '贵一点' : '便宜一点'}</T>}</g> })}</g>
const tell = (first: string): Line[] => [{ who: 'laozhou', text: first, style: 'peering' }, { who: 'aman', text: '五十一块六！尺子只说三十九块二。', style: 'delighted' }, { who: 'laozhou', text: '又差了，多出十二块四！', style: 'astonished' }]

const film: Film = {
  id: 'convexity', title: '伞骨和直尺', music: 'yuan',
  logline: '老周的账从来不错。这一回，他少赔了八块五，反而睡不着。',
  poster: { beat: 'touch', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'wood', gain: .5 }, { at: { line: 1, f: .8 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '不对。我算错了。', style: 'shaken, old accountant' },
        { who: 'laozhou', text: '一百块的票，利率涨两厘，我算它跌三十九块二。它只跌了三十块七。', style: 'troubled, checking the figures' },
        { who: 'aman', text: '少赔了，您还不乐意？', style: 'amused' },
        { who: 'laozhou', text: '账，不能对不上。', style: 'stubborn' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2), w = c.at(3); return <Cam c={c} path={[[0, 520, 420, 1.34], [q - .1, 520, 420, 1.34], [q + .6, 800, 440, 1.04], [z - .1, 800, 440, 1.04], [z + .5, 1120, 440, 1.2], [w - .1, 1120, 440, 1.2], [w + .4, 520, 420, 1.34]]}><Backdrop set="study" soft={.35} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [q, 'write'], [w - .1, 'sigh']]} face="R" x={400} y={1090} h={920} shadow={false} /><Page x={850} y={350} a={ramp(c.t, c.at(1, .3), c.at(1, .42))} b={ramp(c.t, c.at(1, .72), c.at(1, .84))} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [z - .1, 'work']]} face="L" x={1310} y={1090} h={900} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'touch', enter: 'scroll', pad: 1, cues: [{ at: { line: 0, f: .1 }, sfx: 'wood' }, { at: { line: 1, f: .1 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '我按久期算的。利率动一厘，跌十九块六；动两厘，翻一倍。直直的。', style: 'defending his method' },
        { who: 'aman', text: '可票价不是直的。您看我这根伞骨，弯的。', style: 'bright, showing' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" /><Rule r={ramp(c.t, .2, c.at(0, .35))} b={ramp(c.t, c.at(1, .3), c.at(1, .85))} />{c.t < c.at(1) && [1, 2].map(d => <Fade key={d} c={c} from={c.at(0, d === 1 ? .42 : .68)}><circle cx={X(d)} cy={YY(EST(d))} r="13" fill={C.zhusha} /><T x={X(d) + 26} y={YY(EST(d)) - 26} size={46} halo anchor="start" color={C.zhusha}>{`跌 ${fmt(MD * d, 1)}`}</T></Fade>)}<Ends /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'write']]} face="R" x={250} y={1060} h={560} shadow={false} o={1 - ramp(c.t, c.at(1, .2), c.at(1, .4))} /><Actor c={c} who="aman" pose="work" face="L" x={1330} y={960} h={740} shadow={false} o={ramp(c.t, c.at(1) - .1, c.at(1) + .3) * (1 - ramp(c.t, c.dur - .5, c.dur))} /></Cam>,
    },
    {
      kind: 'guess', id: 'up', min: 20, max: 70, step: 1, start: 39, auto: 39, truth: UP, show: '涨 {} 元', bands: [{ max: 44, id: 'low' }, { max: 58, id: 'near' }, { max: 70, id: 'high' }],
      lines: [{ who: 'aman', text: '涨两厘，少跌。那要是降两厘呢？会涨多少？', style: 'posing a riddle' }], prompt: '利率降 2%，尺子说涨 39.2。真的涨多少？',
      scene: c => { const g = +c.vars.up; return <Cam c={c} path={[[0, 780, 440, 1]]}><Backdrop set="silk" />
        <g clipPath="url(#cvx-right)"><Rule b={1} r={0} cue={0} /></g><defs><clipPath id="cvx-right"><rect x={X(0)} y="0" width="900" height="900" /></clipPath></defs><Rule b={0} />
        <circle cx={X(-2)} cy={YY(100 + g)} r="22" fill="#93ad55" stroke="#3f4f22" strokeWidth="6" /><path d={`M${X(-2)} ${YY(100)}V${YY(100 + g) + 24}`} stroke="#3f4f22" strokeWidth="5" strokeDasharray="12 9" /><T x={X(-2) - 40} y={YY(100 + g) + 16} size={54} halo anchor="end" color="#3f5a1c">{`+${fmt(g, 0)}`}</T><path d={`M${X(-2) - 60} ${YY(100)}H${X(0)}`} stroke={C.mo} strokeWidth="3" strokeDasharray="6 8" /><T x={X(-2)} y={YY(100) + 56} size={42} halo>降 2%</T>
      </Cam> },
    },
    {
      kind: 'shot', id: 'tell', enter: 'cut', pad: .8, cues: [{ at: { line: 1, dt: 0 }, sfx: 'pluck' }],
      lines: { by: 'up', cases: { low: tell('咦，伞骨翘得更高。'), near: tell('让你猜着了。'), high: tell('没翘那么高。') }, fallback: [] },
      scene: c => { const g = +c.vars.up, b = ramp(c.t, .3, c.at(1) - .05), k = ramp(c.t, c.at(1), c.at(1, .4)); return <Cam c={c} path={[[0, 700, 440, 1.02], [c.at(1), 660, 400, 1.08], [c.dur, 640, 390, 1.1]]}><Backdrop set="silk" /><Rule b={b} d={k > 0 ? -2 : undefined} nums={false} /><circle cx={X(-2)} cy={YY(100 + g)} r="16" fill="none" stroke={C.mo} strokeWidth="5" opacity={1 - k * .5} />
        {k > 0 && <g opacity={k}><T x={X(-2) + 40} y={YY(P(-2)) + 4} size={58} halo anchor="start" color="#3f5a1c">{`真涨 ${fmt(UP, 1)}`}</T><T x={X(-2) - 30} y={YY(EST(-2)) + 70} size={50} halo anchor="end" color={C.zhusha}>{`尺子 ${fmt(MD * 2, 1)}`}</T></g>}</Cam> },
    },
    {
      kind: 'shot', id: 'both', enter: 'fade', pad: .9, cues: [{ at: { line: 1, f: .1 }, sfx: 'stamp', gain: .6 }],
      lines: [
        { who: 'laozhou', text: '跌，比算的少。涨，比算的多。两头都占便宜？', style: 'slowly realising, delighted' },
        { who: 'narrator', text: '弯出来的这一点好处，叫凸性。利率动得越大，越显眼。', style: 'clear' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" /><Rule gap={2.9 * ramp(c.t, .2, c.at(0, .9))} /><Fade c={c} from={c.at(0, .1)}><Tag x={1240} y={350} size={46} to={[X(2), (YY(P(2)) + YY(EST(2))) / 2]}>{`少跌 ${fmt(MISS(2), 1)}`}</Tag></Fade><Fade c={c} from={c.at(0, .42)}><Tag x={250} y={430} size={46} to={[X(-2), (YY(P(-2)) + YY(EST(-2))) / 2]}>{`多涨 ${fmt(MISS(-2), 1)}`}</Tag></Fade><Seal c={c} at={c.at(1, .3)} x={1330} y={170} text="凸性" size={140} /></Cam>,
    },
    {
      kind: 'dial', id: 'd', min: -2.5, max: 2.5, step: .1, start: .5, auto: 2, show: '{}%', bands: [{ max: -1.05, id: 'far' }, { max: 1.05, id: 'close' }, { max: 2.5, id: 'far' }],
      lines: [{ who: 'laozhou', text: '那我这把尺子，还能不能用？', style: 'worried about his tool' }], prompt: '拨利率：走近，走远，看尺子差多少',
      scene: c => { const d = +c.vars.d; return <Cam c={c} path={[[0, 800, d > 0 ? 440 + 60 * Math.min(1, d) : 440, 1]]}><Backdrop set="silk" /><Rule d={d} nums gap={Math.abs(d)} cue={Math.abs(d) > 1.3 ? 1 : 0} /><Tag x={d < 0 ? 1200 : 330} y={d < 0 ? 190 : 640} size={52} color={C.zhusha}>{`尺子差 ${fmt(MISS(d), 1)} 元`}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'quad', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .6 }, { at: { line: 1, f: .5 }, sfx: 'wood', gain: .8 }],
      lines: { by: 'd', cases: {
        close: [{ who: 'aman', text: '能啊。近处贴得紧，差得不多。', style: 'reassuring' }, { who: 'aman', text: '走远一倍呢？缝不是大一倍，是大四倍左右！', style: 'excited' }, { who: 'laozhou', text: '那走远了，可不能光信它。', style: 'chastened' }],
        far: [{ who: 'aman', text: '能是能。走这么远，缝就大了。', style: 'pointing' }, { who: 'aman', text: '走远一倍，缝不是大一倍，是大四倍左右！', style: 'excited' }, { who: 'laozhou', text: '那走远了，可不能光信它。', style: 'chastened' }],
      }, fallback: [] },
      scene: c => { const s = [.5, 1, 2]; return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="study" soft={.6} dim={.12} /><Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1), 'cheer']]} x={290} y={1070} h={860} shadow={false} /><path d="M500 90L1520 94L1517 720L504 716Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" />{s.map((d, i) => { const o = ramp(c.t, i ? c.at(1, i === 1 ? .05 : .45) : .3, i ? c.at(1, i === 1 ? .2 : .65) : .9, E.back), h = MISS(d) * 42, x = 680 + i * 325; return <g key={d}><rect x={x - 130} y={600} width={260} height={30} fill="#d9b26c" stroke={C.zhe} strokeWidth="4" /><path d={`M${x - 110} 600Q${x + 20} 600 ${x + 110} ${600 - h * o}V600Z`} fill={C.zhusha} opacity=".55" /><path d={`M${x - 110} 596Q${x + 20} 596 ${x + 110} ${596 - h * o}`} stroke="#3f4f22" strokeWidth="16" fill="none" strokeLinecap="round" /><path d={`M${x - 110} 596Q${x + 20} 596 ${x + 110} ${596 - h * o}`} stroke="#93ad55" strokeWidth="9" fill="none" strokeLinecap="round" /><T x={x} y={690} size={46}>{`动 ${d}%`}</T><T x={x} y={Math.min(530, 540 - h)} size={62} color={C.zhusha} o={clamp(o)}>{`差 ${fmt(MISS(d), 1)}`}</T></g> })}</Cam> },
    },
    {
      kind: 'shot', id: 'patch', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .55 }, sfx: 'wood', gain: .5 }],
      lines: [{ who: 'laozhou', text: '好办。先拿尺子量，再把缝补上。三十九块二，补回十块一，剩二十九块一。离真的三十块七，近多了。', style: 'pleased, recalculating' }],
      scene: c => { const a = ramp(c.t, c.at(0, .3), c.at(0, .42)), b = ramp(c.t, c.at(0, .5), c.at(0, .62)), z = ramp(c.t, c.at(0, .8), c.at(0, .9)), e = MD * 2, m = .5 * CVX * .02 ** 2 * 100, H = (v: number) => v * 11, y0 = 170; return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="study" soft={.6} dim={.12} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(0, .8), 'laugh']]} face="R" x={330} y={1060} h={880} shadow={false} />
        <path d="M640 96L1500 100L1497 700L644 696Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><path d={`M690 ${y0}H1450`} stroke={C.mo} strokeWidth="6" /><T x={1070} y={y0 - 20} size={42}>利率涨 2%，100 元跌多少</T>
        <g opacity={a}><rect x={760} y={y0} width={150} height={H(e) * a} fill="#d9b26c" stroke={C.mo} strokeWidth="4" /><T x={835} y={y0 + H(e) + 54} size={46}>{`尺子 ${fmt(e, 1)}`}</T></g>
        <g opacity={b}><rect x={1000} y={y0} width={150} height={H(e - m)} fill="#d9b26c" stroke={C.mo} strokeWidth="4" /><rect x={1000} y={y0 + H(e - m)} width={150} height={H(m)} fill={C.zhusha} opacity=".45" stroke={C.mo} strokeWidth="3" strokeDasharray="9 7" /><T x={1075} y={y0 + H(e - m) + 72} size={42}>{`补回 ${fmt(m, 1)}`}</T><T x={1075} y={y0 + H(e) + 54} size={46}>{`得 ${fmt(e - m, 1)}`}</T></g>
        <g opacity={z}><rect x={1240} y={y0} width={150} height={H(DOWN)} fill="#93ad55" stroke={C.mo} strokeWidth="4" /><T x={1315} y={y0 + H(e) + 54} size={46} color="#3f5a1c">{`真 ${fmt(DOWN, 1)}`}</T></g></Cam> },
    },
    {
      kind: 'choose', id: 'buy', auto: 'same', cues: [{ at: .3, sfx: 'page' }],
      lines: [{ who: 'laozhou', text: '两根重心一样，这根更弯。两头都占便宜，那我全买弯的！', style: 'greedy glint, chuckling' }], prompt: '弯得多的那张，市面上卖什么价？',
      options: [{ id: 'same', text: '跟弯得少的一样' }, { id: 'dear', text: '贵一点' }],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="study" soft={.6} dim={.12} /><Actor c={c} who="laozhou" pose="laugh" face="R" x={330} y={1010} h={840} shadow={false} /><Two c={c} /></Cam>,
    },
    {
      kind: 'shot', id: 'price', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .2 }, sfx: 'coin', gain: .6 }],
      lines: { by: 'buy', cases: {
        same: [{ who: 'aman', text: '您想得到，别人也想得到。', style: 'teasing' }, { who: 'aman', text: '抢的人多，价钱早抬上去了。利率要是一动不动，这钱就白花。', style: 'level-headed' }],
        dear: [{ who: 'laozhou', text: '……也是。抢的人多，哪有白捡的。', style: 'deflated but fair' }, { who: 'aman', text: '价钱早抬上去了。利率要是一动不动，多花的就白花。', style: 'level-headed' }],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 800, 440, 1], [c.dur, 830, 440, 1.05]]}><Backdrop set="study" soft={.6} dim={.12} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [1, 'sigh']]} face="R" x={330} y={1010} h={840} shadow={false} /><Two c={c} up={ramp(c.t, c.at(1, .1), c.at(1, .3), E.back)} /><Actor c={c} who="aman" pose="point" face="L" x={1390} y={1060} h={820} shadow={false} /></Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2, cues: [{ at: { line: 0, dt: 0 }, sfx: 'page' }],
      lines: [
        { who: 'laozhou', text: '好。尺子留着，伞骨也留着。', style: 'content chuckle' },
        { who: 'narrator', text: '直尺没有错。它只管脚下那一小步。', style: 'warm, final' },
      ],
      scene: c => { const q = c.at(1); return <Cam c={c} path={[[0, 760, 430, 1.16], [q, 780, 440, 1.12], [c.dur, 800, 450, 1]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose="cheer" x={400} y={850} h={690} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [q + .6, 'wait']]} x={1270} y={850} h={680} />
        <Prop name="chest" x={790} y={856} w={210} shadow /><g transform={`translate(790 ${856 - propH('chest', 210) + 6}) rotate(-3)`}><rect x={-190} y={0} width={380} height={26} fill="#d9b26c" stroke={C.zhe} strokeWidth="4" />{Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${-180 + i * 19} 0v${i % 5 ? 9 : 16}`} stroke={C.zhe} strokeWidth="2.5" />)}<path d="M-190 -46Q0 24 190 -46" stroke="#3f4f22" strokeWidth="17" fill="none" strokeLinecap="round" /><path d="M-190 -46Q0 24 190 -46" stroke="#93ad55" strokeWidth="10" fill="none" strokeLinecap="round" /></g>
      </Cam> },
    },
  ],
}
export default film

import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Prop, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Night } from './_hai.tsx'

const LAST = 1000, SOLD = 600, HU = 3000 // 去年卖一千把；灯转过去这一年卖六百把；胡三囤了三千把
const n0 = (v: number) => fmt(v, 0)

/* —— 走马灯 —— 四面影子：回暖、红火、烫手、转凉。一面 1000×760 */
const FACE = ['回暖', '红火', '烫手', '转凉'], GLOW = ['#dfe3a0', '#f6d98a', '#f2a864', '#b9ccd4'], EDGE = ['#a9b56a', '#dba94a', '#c9602f', '#6f8c9c'], INK = '#2a1408'
/** 皮影：把画好的人变成一道影子 */
const Shade = ({ children, o = .86 }: { children: ReactNode; o?: number }) => { const id = useId(); return <g><filter id={id} colorInterpolationFilters="sRGB" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix values="0 0 0 0 .15  0 0 0 0 .07  0 0 0 0 .03  0 0 0 1 0" /></filter><g filter={`url(#${id})`} opacity={o}>{children}</g></g> }
function Panel({ c, i, label = true, bare }: { c: FrameCtx; i: number; label?: boolean; bare?: boolean }) {
  const id = useId(), box = (x: number, y: number, n: number, w = 92) => Array.from({ length: n }, (_, k) => <Prop key={`${x}${k}`} name="chest" x={x + (hash(k, x) - .5) * 14} y={y - k * w * .62} w={w} />)
  return <g><radialGradient id={id} cx=".5" cy=".62" r=".78"><stop offset="0" stopColor="#fff3c8" /><stop offset=".45" stopColor={GLOW[i]} /><stop offset="1" stopColor={EDGE[i]} /></radialGradient><rect x={-500} y={0} width={1000} height={760} fill={`url(#${id})`} />
    {!bare && <Shade>{i === 0 ? <><Actor c={c} who="aman" pose="work" x={-110} y={716} h={440} shadow={false} /><Prop name="umbrella-shut" x={150} y={712} h={250} rot={8} /><Prop name="umbrella-shut" x={210} y={712} h={230} rot={-6} /><Prop name="pine" x={390} y={716} h={300} /></>
      : i === 1 ? <><Actor c={c} who="aman" pose="cheer" x={-180} y={716} h={440} shadow={false} /><Actor c={c} who="sao" pose="gossip" x={160} y={716} h={400} shadow={false} /><Actor c={c} who="sheng" pose="peer" x={-400} y={716} h={400} shadow={false} /><Prop name="umbrella" x={318} y={620} h={330} /><Prop name="umbrella" x={300} y={716} h={240} rot={14} /></>
      : i === 2 ? <>{box(-370, 716, 7)}{box(-255, 716, 5)}{box(330, 716, 8)}{box(430, 716, 6)}<Actor c={c} who="husan" pose="hype" x={30} y={716} h={450} shadow={false} /></>
      : <><Actor c={c} who="husan" pose="broke" x={-60} y={716} h={430} shadow={false} /><Prop name="tower" x={-370} y={716} h={330} /><g stroke={INK} fill="none" strokeLinecap="round"><path d="M244 716Q262 590 250 480" strokeWidth="26" /><path d="M252 560Q300 500 330 430M254 600Q206 560 178 492M250 490Q236 430 206 388" strokeWidth="13" /><path d="M306 478Q350 462 386 420M330 430Q338 390 330 350M196 530Q160 520 136 484M178 492Q176 456 160 430M224 412Q236 370 232 336M206 388Q180 366 172 334M352 452Q384 462 410 452" strokeWidth="6" /></g></>}</Shade>}
    <path d="M-500 716H500V760H-500Z" fill={INK} opacity=".85" />{label && <T x={0} y={150} size={120} color={INK}>{FACE[i]}</T>}</g>
}
/** 灯本身。turn 是转过了几面，正对着观众的是第 turn 面 */
function Lamp({ c, x, y, s = .5, turn, label = true }: { c: FrameCtx; x: number; y: number; s?: number; turn: number; label?: boolean }) {
  const gid = useId(), R = 500 * Math.SQRT2, faces = [0, 1, 2, 3].map(i => { const a = ((i - turn) % 4 + 4) % 4 * Math.PI / 2; return { i, a, k: Math.cos(a), l: R * Math.sin(a - Math.PI / 4), r: R * Math.sin(a + Math.PI / 4) } }).filter(f => f.r - f.l > 8 && f.k > -.001 || f.k > .02).filter(f => f.r > f.l).sort((a, b) => a.k - b.k)
  return <g transform={`translate(${x} ${y}) scale(${s})`}><radialGradient id={gid}><stop offset="0" stopColor="#ffe3a4" stopOpacity=".62" /><stop offset=".55" stopColor="#ffd07a" stopOpacity=".28" /><stop offset="1" stopColor="#ffd07a" stopOpacity="0" /></radialGradient><ellipse cx={0} cy={420} rx={1500} ry={1050} fill={`url(#${gid})`} opacity={.92 + .06 * Math.sin(c.t * 5)} />
    <path d="M0 -330V-190" stroke="#c99a4c" strokeWidth="14" /><circle cx="0" cy="-200" r="30" fill="#c99a4c" />
    {faces.map(f => { const w = (f.r - f.l) / 1000; return <g key={f.i}><g transform={`translate(${(f.l + f.r) / 2} 0) scale(${w} 1)`}><Panel c={c} i={f.i} label={label} /></g><rect x={f.l} y={0} width={f.r - f.l} height={760} fill="#2a1408" opacity={.42 * (1 - f.k) ** 1.2} />{[f.l, f.r].map(p => <rect key={p} x={p - 13} y={-14} width={26} height={790} fill="#7a2f1d" stroke="#2b140c" strokeWidth="4" />)}</g> })}
    <path d={`M${-R - 60} -6Q-300 -60 -150 -190H150Q300 -60 ${R + 60} -6L${R + 20} 34H${-R - 20}Z`} fill="#3f5a66" stroke="#c99a4c" strokeWidth="10" /><path d={`M${-R - 20} 760H${R + 20}L${R - 60} 830H${-R + 60}Z`} fill="#7a2f1d" stroke="#c99a4c" strokeWidth="10" />
    {[-1, 1].map(k => <g key={k} transform={`translate(${k * (R + 34)} 10) rotate(${sway(c.t, 3, 2.6, k)})`}><path d="M0 0V170" stroke={C.zhusha} strokeWidth="10" /><path d="M-22 170H22L30 330H-30Z" fill={C.zhusha} /></g>)}</g>
}
/** 站在灯里往外看：四面墙横着转过去，只看得见眼前这一面 */
function Inside({ c, turn, children, label = false, bare }: { c: FrameCtx; turn: number; children?: ReactNode; label?: boolean; bare?: boolean }) {
  return <>{[-1, 0, 1].map(d => { const j = Math.round(turn) + d, x = 800 + (j - turn) * 1960; return Math.abs(x - 800) < 2000 && <g key={j}><g transform={`translate(${x} -20) scale(1.9 1.02)`}><Panel c={c} i={((j % 4) + 4) % 4} label={false} bare={bare} /></g>{label && <T x={x} y={150} size={130} color={INK}>{FACE[((j % 4) + 4) % 4]}</T>}{[-1, 1].map(k => <rect key={k} x={x + k * 965 - 26} y={-200} width={52} height={1300} fill="#5a2213" stroke="#2b140c" strokeWidth="5" />)}</g> })}
    <rect x={-200} y={-200} width={2000} height={190} fill="#5a2213" /><path d="M-200 752H1800V1200H-200Z" fill="#3a1a0e" />{children}</>
}
/** 库房。一捆一百把 */
function Store({ n, x = 800, y = 660, w = 96, per = 10 }: { n: number; x?: number; y?: number; w?: number; per?: number }) {
  const k = Math.ceil(n / 100 - 1e-9), rows = Math.max(1, Math.ceil(k / per))
  return <g>{Array.from({ length: rows }, (_, r) => <path key={r} d={`M${x - per * w / 2 - 24} ${y - r * 216}h${per * w + 48}v16h${-per * w - 48}Z`} fill="#6b3b22" stroke={C.zhe} strokeWidth="3" />)}{Array.from({ length: k }, (_, i) => { const r = Math.floor(i / per), q = clamp(n / 100 - i); return <g key={i} opacity={clamp(q * 2)}>{[-22, 22, 0].map((d, j) => <Prop key={j} name="umbrella-shut" x={x + (i % per - (per - 1) / 2) * w + d * w / 96} y={y - r * 216 + 2 - (j < 2 ? 5 : 0)} h={j < 2 ? 192 : 200} rot={d * .16} />)}<path d={`M${x + (i % per - (per - 1) / 2) * w - 34 * w / 96} ${y - r * 216 - 78}h${68 * w / 96}`} stroke="#c9a05a" strokeWidth="8" /></g> })}</g>
}
const Gong = ({ x, y, hit }: { x: number; y: number; hit: number }) => <g transform={`translate(${x} ${y}) rotate(${Math.sin(hit * 12) * 8 * (1 - clamp(hit))})`}><path d="M0 -150V-52" stroke="#5a3318" strokeWidth="6" /><circle r="58" fill="#d8ae56" stroke="#5a3318" strokeWidth="6" /><circle r="38" fill="none" stroke="#8d6a2c" strokeWidth="5" /><circle r="13" fill="#8d6a2c" />{hit > 0 && hit < 1 && [1, 2].map(k => <circle key={k} r={58 + hit * 70 * k} fill="none" stroke="#f3dfa0" strokeWidth="5" opacity={(1 - hit) * .8} />)}</g>

const HOT: Line = { who: 'laozhou', text: '活儿塞满了，才雇不到人。人手一贵，样样跟着涨。这一面，叫烫手。', style: 'explaining, dry' }
const ORDER: Line[] = [{ who: 'azhou', text: '怪了，下个月的单子，少了一半。', style: 'puzzled, scratching his head' }, { who: 'narrator', text: '订单先掉，作坊跟着停。街上找活的人，最后才多起来。', style: 'measured' }]
const film: Film = {
  id: 'business-cycle', title: '走马灯', music: 'yuan',
  logline: '今年伞卖疯了，阿满要照这个数加倍进货。老周只问一句：掌柜的，外头是哪一面？',
  poster: { beat: 'lamp', t: 6.4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', pad: .9, cues: [{ at: { line: 1, dt: -.1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'aman', text: '今年卖了一千把伞！明年，进两千！', style: 'on top of the world' },
        { who: 'laozhou', text: '掌柜的，先慢着。外头，是哪一面？', style: 'hands stopping on the abacus' },
        { who: 'aman', text: '什么哪一面？', style: 'baffled' },
      ],
      scene: c => { const a = c.at(1) - .1; return <Cam c={c} path={[[0, 640, 440, 1.16], [a, 640, 440, 1.16], [a + .7, 1000, 440, 1.2], [c.at(2), 1000, 440, 1.2], [c.at(2) + .6, 800, 450, 1.02]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2) - .1, 'doubt']]} x={520} y={856} h={680} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1, .1), 'wait']]} x={1180} y={858} h={670} /></Cam> },
    },
    {
      kind: 'shot', id: 'lamp', enter: 'ink', pad: .7, cues: [0, 1, 2, 3].map(i => ({ at: { line: 0, f: .34 + i * .19 }, sfx: 'pluck' as const, gain: .4 })),
      lines: [
        { who: 'narrator', text: '生意像一盏走马灯。四面影子：回暖，红火，烫手，转凉。', style: 'storyteller, a little magical' },
        { who: 'narrator', text: '先后不会乱。可转得快，转得慢，从来没个准。', style: 'storyteller, dry' },
      ],
      scene: c => { const turn = track(c.t, [[c.at(0, .36), -.35], [c.at(0, .46), 0], [c.at(0, .55), 0], [c.at(0, .65), 1], [c.at(0, .74), 1], [c.at(0, .83), 2], [c.at(0, .9), 2], [c.at(0, 1), 3], [c.at(1, .3), 3.3], [c.at(1, .5), 6.2, E.io], [c.at(1, .8), 6.6, E.lin], [c.dur, 7.2, E.out]]); return <Cam c={c} path={[[0, 800, 420, 1.3], [c.at(0, .3), 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.35} /><Night o={.46} /><Lamp c={c} x={800} y={215} s={.6} turn={turn} /></Cam> },
    },
    {
      kind: 'choose', id: 'where', enter: 'fade', auto: 'boom',
      lines: [{ who: 'laozhou', text: '人站在灯里头，只看得见眼前。你说，咱们现在在哪一面？', style: 'gentle quiz' }],
      prompt: '雇不到人，样样涨价，总库刚加了息。这是哪一面？', options: [{ id: 'boom', text: '红火' }, { id: 'hot', text: '烫手' }, { id: 'cold', text: '转凉' }],
      scene: c => { const v = String(c.vars.where), T3 = ['雇不到人', '样样涨价', '总库刚加息']; return <Cam c={c} path={[[0, 800, 450, 1.08], [2.5, 800, 450, 1]]}><rect x={-200} y={-200} width={2000} height={1300} fill="#e9b770" /><path d="M-200 752H1800V1200H-200Z" fill="#3a1a0e" />{[-20, 1620].map(x => <rect key={x} x={x - 30} y={-200} width={60} height={1300} fill="#5a2213" stroke="#2b140c" strokeWidth="5" />)}
        {T3.map((s, i) => { const k = ramp(c.t, .5 + i * .7, .9 + i * .7, E.back); return k > 0 && <g key={s} transform={`translate(${380 + i * 420} ${215 + (i % 2) * 60}) rotate(${(i - 1) * 3}) scale(${k})`}><path d="M0 -90V-300" stroke="#5a3318" strokeWidth="5" /><rect x={-168} y={-78} width={336} height={150} fill="#f0dfb4" stroke={C.zhe} strokeWidth="6" /><T x={0} y={20} size={56}>{s}</T></g> })}
        <Actor c={c} who="aman" pose={v ? 'point' : 'think'} x={620} y={830} h={470} /><Actor c={c} who="laozhou" pose="wait" x={1010} y={832} h={470} /></Cam> },
    },
    {
      kind: 'shot', id: 'told', enter: 'cut', cues: [{ at: { line: 1, f: .85 }, sfx: 'stamp', gain: .6 }],
      lines: { by: 'where', cases: {
        boom: [{ who: 'laozhou', text: '比红火，还过了一点。', style: 'tilting his head' }, HOT],
        hot: [{ who: 'laozhou', text: '好眼力。', style: 'pleased' }, HOT],
        cold: [{ who: 'laozhou', text: '正相反。转凉的时候，是人找不到活。', style: 'patient' }, HOT],
      }, fallback: [] },
      scene: c => { const t = c.at(1, .8); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Inside c={c} turn={2} label={c.t > t}><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1), 'write']]} face="R" x={220} y={1050} h={800} shadow={false} /></Inside></Cam> },
    },
    {
      kind: 'choose', id: 'lead', enter: 'fade', auto: 'street',
      lines: [
        { who: 'husan', text: '烫手怕什么！我刚借了钱，囤下三千把！', style: 'flushed with luck, loud' },
        { who: 'laozhou', text: '灯要是转过去，你说，谁最先动？', style: 'to the audience, ignoring him' },
      ],
      prompt: '灯要转过去了，谁最先动？', options: [{ id: 'order', text: '阿舟手里的新订单' }, { id: 'shop', text: '作坊里的活计' }, { id: 'street', text: '街上找活的人' }],
      scene: c => { const v = String(c.vars.lead), b = c.said(1); return <Cam c={c} path={[[0, 1060, 440, 1.3], [c.at(1) - .1, 1060, 440, 1.3], [c.at(1) + .7, 800, 450, 1]]}><Backdrop set="market" soft={b ? .5 : 0} />
        {!b || !v && c.t < c.at(1) + .7 ? <><Actor c={c} who="husan" pose="hype" x={1180} y={860} h={680} o={b ? 1 - ramp(c.t, c.at(1), c.at(1) + .5) : 1} />{[0, 1, 2].map(i => <g key={i} opacity={b ? 1 - ramp(c.t, c.at(1), c.at(1) + .5) : 1}><Prop name="umbrella-shut" x={820 + i * 44} y={850} h={300} rot={i * 5 - 5} /></g>)}</> : null}
        {b && (['order', 'shop', 'street'] as const).map((id, i) => { const x = 330 + i * 470, on = v === id, k = ramp(c.t, c.at(1) + .3 + i * .2, c.at(1) + .7 + i * .2); return <g key={id} opacity={k * (v && !on ? .55 : 1)}>{i === 0 ? <><Actor c={c} who="azhou" pose="carry" x={x} y={700} h={on ? 480 : 440} /></> : i === 1 ? <Actor c={c} who="aman" pose="work" x={x} y={700} h={on ? 480 : 440} /> : <><Actor c={c} who="nong" pose="wait" x={x - 70} y={690} h={on ? 440 : 400} /><Actor c={c} who="sheng" pose="peer" x={x + 80} y={702} h={on ? 440 : 400} /></>}<Tag x={x} y={170} size={44} color={on ? C.zhusha : C.mo}>{['新订单', '作坊的活', '找活的人'][i]}</Tag></g> })}</Cam> },
    },
    {
      kind: 'shot', id: 'lag', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .5 }, sfx: 'drop', gain: .6 }, { at: { line: 2, f: .35 }, sfx: 'drop', gain: .5 }, { at: { line: 2, f: .9 }, sfx: 'drop', gain: .5 }],
      lines: { by: 'lead', cases: {
        order: [{ who: 'laozhou', text: '对，先动的是单子。', style: 'approving' }, ...ORDER],
        shop: [{ who: 'laozhou', text: '还要再早一步。', style: 'shaking his head' }, ...ORDER],
        street: [{ who: 'laozhou', text: '那是最后头的。', style: 'shaking his head' }, ...ORDER],
      }, fallback: [] },
      // 三条线，前后错开：订单、活计、找活的人
      scene: c => { const a = c.at(1, .3), f = { x: 420, w: 1010 }, now = track(c.t, [[a, .12], [c.at(2), .42, E.lin], [c.dur - .5, .98, E.lin]]), S = (u: number, at: number) => 1 / (1 + Math.exp(-(u - at) * 26)), rows = [['新订单', .3, -1, C.zhusha], ['作坊的活', .52, -1, C.zheshi], ['找活的人', .76, 1, C.shiqing]] as const
        return <Cam c={c} path={[[0, 640, 440, 1.2], [a, 660, 440, 1.2], [a + .9, 800, 450, 1]]}><Backdrop set="market" soft={.9} dim={.12} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity={.42 * ramp(c.t, a, a + .6)} />
          <g opacity={ramp(c.t, a, a + .6)}>{rows.map(([n, t0, d, col], i) => { const y = 200 + i * 175, pts = Array.from({ length: 80 }, (_, j) => j / 79 * now).map(u => `${(f.x + u * f.w).toFixed(1)} ${(y + 40 - (d > 0 ? S(u, t0) : 1 - S(u, t0)) * 96 + Math.sin(u * 40 + i) * 3).toFixed(1)}`), hit = clamp((now - t0) * 8); return <g key={n}><T x={390} y={y + 14} size={48} anchor="end" halo>{n}</T><path d={`M${f.x} ${y + 62}H${f.x + f.w}`} stroke={C.zhe} strokeWidth="4" opacity=".4" /><path d={`M${pts.join('L')}`} fill="none" stroke={col} strokeWidth="13" strokeLinecap="round" />{hit > 0 && <g opacity={hit}><path d={`M${f.x + t0 * f.w} ${y - 76}V${y + 62}`} stroke={C.mo} strokeWidth="4" strokeDasharray="10 9" /><T x={f.x + t0 * f.w + 16} y={d > 0 ? y + 34 : y - 48} size={36} anchor="start" halo>{['先掉', '跟着掉', '最后才涨'][i]}</T></g>}</g> })}</g>
          <Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1, .4), 'oops']]} x={c.t < a ? 640 : lerp(640, -260, ramp(c.t, a + .6, a + 1.4))} y={860} h={640} /></Cam> },
    },
    {
      kind: 'shot', id: 'curve', enter: 'scroll', pad: .5, cues: [{ at: { line: 0, f: .4 }, sfx: 'sweep', gain: .35 }],
      lines: [
        { who: 'laozhou', text: '也有人盯着利钱：长借的，倒比短借的低，像是要变天。', style: 'sharing an old saying' },
        { who: 'qianpo', text: '它也喊错过。听听就好。', style: 'unimpressed, amused' },
      ],
      scene: c => { const k = ramp(c.t, c.at(0, .25), c.at(0, .8)), id = 'M330 330C560 350 860 470 1270 520', a = c.at(1) - .1; return <Cam c={c} path={[[0, 800, 450, 1.04], [a, 800, 450, 1.04], [a + .7, 760, 460, 1.06]]}><Inside c={c} turn={2} bare><Night o={.22} color="#3a1405" />
        <Shade o={.82}><path d={id} pathLength={1} strokeDasharray={`${k} 2`} fill="none" stroke="#000" strokeWidth="26" strokeLinecap="round" />{k > .9 && <><path d="M1230 470l62 58l-76 34Z" /></>}</Shade><T x={330} y={270} size={58} halo o={ramp(k, .1, .3)}>短借 五厘</T><T x={1260} y={640} size={58} halo o={ramp(k, .8, 1)}>长借 四厘半</T>
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [a, 'giggle']]} x={[[a, 1900], [a + .6, 400, E.out]]} face="R" y={1090} h={620} shadow={false} /></Inside></Cam> },
    },
    {
      kind: 'dial', id: 'stock', enter: 'fade', min: 600, max: 2000, step: 100, start: 2000, auto: 1000, show: '进 {} 把', bands: [{ max: 800, id: 'few' }, { max: 1300, id: 'mid' }, { max: 2000, id: 'many' }],
      lines: [{ who: 'laozhou', text: '灯哪天转，谁也说不准。这批伞，您还进两千？', style: 'handing over the decision' }],
      prompt: '今年卖了 1,000 把。灯随时会转，这批进多少？',
      scene: c => { const v = +c.vars.stock; return <Cam c={c} path={[[0, 800, 450, 1.03], [2, 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.25} /><Store n={v} x={960} y={620} /><T x={960} y={680} size={36} halo>一捆 100 把</T><T x={960} y={150} size={92} halo color={v > LAST ? C.zhusha : C.mo}>{`进 ${n0(v)} 把`}</T><Actor c={c} who="aman" pose={v > 1300 ? 'cheer' : v > 800 ? 'think' : 'doubt'} x={220} y={1060} h={860} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'turn', enter: 'cut', pad: .6, cues: [{ at: .2, sfx: 'whoosh', gain: .6 }, { at: { line: 0, f: .25 }, sfx: 'drum', gain: .6 }],
      lines: [{ who: 'narrator', text: '灯转过去了。没人打招呼。这一年，只卖了六百把。', style: 'quiet, a chill' }],
      scene: c => { const t = track(c.t, [[.1, 2], [c.at(0, .3), 3.02, E.io], [c.at(0, .34), 3]]); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.05]]}><Inside c={c} turn={t} label={c.t > c.at(0, .3)}><Night o={.28 * ramp(c.t, c.at(0, .2), c.at(0, .4))} /><Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(0, .22), 'shock']]} x={300} y={1010} h={760} shadow={false} />{c.t > c.at(0, .6) && <T x={1090} y={300} size={88} halo color={C.zhusha} o={ramp(c.t, c.at(0, .6), c.at(0, .7))}>{`只卖 ${SOLD} 把`}</T>}</Inside></Cam> },
    },
    {
      kind: 'shot', id: 'left', enter: 'fade', pad: 1, cues: [{ at: .3, sfx: 'wood', gain: .5 }],
      lines: { by: 'stock', cases: {
        few: [{ who: 'aman', text: '手上轻省。还好，没照好日子的数进货。', style: 'long breath of relief' }, GIVE()],
        mid: [{ who: 'aman', text: '压了小半屋。疼，还扛得住。', style: 'wincing but steady' }, GIVE()],
        many: [{ who: 'aman', text: '这么多……往后睡觉，都得撑开一把。', style: 'swallowed by umbrellas, hollow' }, GIVE()],
      }, fallback: [] },
      scene: c => { const v = +(c.vars.stock ?? LAST) - SOLD, a = c.at(1) - .1; return c.t < a ? <Cam c={c} path={[[0, 900, 450, 1.06], [a, 860, 450, 1]]}><Backdrop set="shop" soft={1} dim={.3} />{v > 0 && <Store n={v} x={960} y={660} />}<T x={960} y={140} size={76} halo color={v > 700 ? C.zhusha : C.mo}>{v > 0 ? `剩 ${n0(v)} 把` : '一把没剩'}</T><Actor c={c} who="aman" pose={v > 700 ? 'shock' : v > 200 ? 'regret' : 'proud'} x={240} y={1040} h={820} shadow={false} /></Cam>
        : <Cam c={c} path={[[0, 900, 460, 1.1]]}><Backdrop set="market" dim={.25} />{Array.from({ length: 16 }, (_, i) => <Prop key={i} name="umbrella-shut" x={330 + i * 74 + (i % 2) * 12} y={700 + (i % 3) * 30} h={250} rot={(hash(i, 2) - .5) * 30} />)}{Array.from({ length: 14 }, (_, i) => <Prop key={i} name="umbrella-shut" x={300 + i * 88} y={850 + (i % 2) * 12} h={250} rot={(hash(i, 5) - .5) * 44} />)}<Tag x={1260} y={300} size={46} color={C.zhusha}>{`${n0(HU)} 把`}</Tag><Actor c={c} who="husan" pose="broke" x={860} y={840} h={640} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2.4, cues: [{ at: { line: 1, dt: -.5 }, sfx: 'gong', gain: .9 }, { at: { line: 1, f: .55 }, sfx: 'gong', gain: .7 }],
      lines: [
        { who: 'aman', text: '开春了，伞又有人买了！', style: 'bright again', rest: .4 },
        { who: 'husan', text: '入冬啦！打前年腊月起，就入冬啦！', style: 'town crier, very official, shouting' },
        { who: 'laozhou', text: '你这更，打晚了一年多。', style: 'deadpan' },
      ],
      scene: c => { const a = c.at(1) - .7, hit = Math.max(0, (c.t - (c.at(1) - .5)) / .9), h2 = (c.t - c.at(1, .55)) / .9, x = track(c.t, [[a, 1850], [a + 1.4, 1370, E.out]]); return <Cam c={c} path={[[0, 560, 450, 1.14], [a, 560, 450, 1.14], [a + .8, 880, 450, 1.03], [c.dur, 860, 450, 1]]}><Backdrop set="shop" />{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const u = (c.t * .09 + hash(i, 3)) % 1; return <ellipse key={i} cx={lerp(1500, -80, u)} cy={150 + hash(i, 1) * 480 + Math.sin(u * 20 + i) * 26} rx={8} ry={5} fill="#f0b7b0" opacity=".95" /> })}
        <Actor c={c} who="lu" pose="back" face="L" x={150 - c.t * 7} y={770} h={330} /><Actor c={c} who="aman" pose={[[0, 'proud'], [a + .4, 'shock'], [c.at(2, .5), 'doubt']]} x={500} y={856} h={640} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [a + .4, 'sigh'], [c.at(2), 'wait']]} face={[[0, 'L'], [a + .4, 'R']]} x={820} y={858} h={620} />
        <Actor c={c} who="husan" pose="hype" x={[[a, 1850], [a + 1.4, 1370, E.out]]} y={862} h={640} /><Gong x={x - 8} y={612} hit={h2 > 0 ? h2 : hit} /></Cam> },
    },
  ],
}
function GIVE(): Line { return { who: 'husan', text: '三千把啊……白送，有人要吗？', style: 'broken, tiny voice' } }
export default film

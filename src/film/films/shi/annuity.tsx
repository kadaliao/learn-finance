import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Shadow, Stack, T, Tag, clamp, fmt, lerp, pulse, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数：每年一万，十年，年利 5%。一盏灯就是一万；灯画多大，就是折到今天剩几成
const CASH = 10000, R = .05, N = 10, OFFER = 80000
const df = (y: number) => (1 + R) ** -y, pv = (n: number, first = 1) => CASH * Array.from({ length: n }, (_, i) => df(i + first)).reduce((a, b) => a + b, 0)
const LATE = pv(N), SOON = pv(N, 0) // 头一盏明年点 77,217；今天就点 81,078
const wan = (v: number) => fmt(v, 0)

// —— 长街：灯越远越小。大小用折现系数，远近顺着它往街那头收 ——
const VAN: [number, number] = [860, 330], SZ = .66 // 街尽头；眼前那盏画多大
/** 第 y 年那盏灯挂在哪、多大。y=0 就在眼前 */
function hang(y: number): { x: number; y: number; k: number } { const k = df(y), q = (k - .02) / .98, side = Math.round(y) % 2 ? 1 : -1; return { x: VAN[0] + side * lerp(14, 640, q ** 1.9), y: VAN[1] + lerp(-6, -130, q ** 1.4), k: k * SZ } }
/** 一盏灯笼。(x,y) 是灯身中心，k=1 时灯身高 200 */
function Lantern({ c, x, y, k, on = 1, label, seed = 0, rope = true, o = 1 }: { c: FrameCtx; x: number; y: number; k: number; on?: number; label?: string; seed?: number; rope?: boolean; o?: number }) {
  const id = useId()
  return <g transform={`translate(${x} ${y}) scale(${k}) rotate(${sway(c.t, 1.6, 4.2, seed * .37)} 0 -150)`} opacity={o}>
    {on > 0 && <><radialGradient id={id}><stop offset="0" stopColor="#ffd98a" stopOpacity=".75" /><stop offset=".45" stopColor="#ffb14a" stopOpacity=".28" /><stop offset="1" stopColor="#ff9a2a" stopOpacity="0" /></radialGradient><circle r="230" fill={`url(#${id})`} opacity={on * (.9 + .1 * Math.sin(c.t * 5 + seed * 2))} /></>}
    {rope && <path d="M0 -190V-118" stroke={C.zhe} strokeWidth="6" />}<rect x="-40" y="-122" width="80" height="20" rx="5" fill="#5a2a14" stroke={C.nijin} strokeWidth="4" />
    <path d="M-44 -104Q-122 -60 -122 0Q-122 60 -44 104H44Q122 60 122 0Q122 -60 44 -104Z" fill={on > .5 ? '#e2502c' : '#7c3d2c'} stroke="#5a1f12" strokeWidth="5" />
    <path d="M-24 -104Q-62 0 -24 104M24 -104Q62 0 24 104M-44 -104Q-100 0 -44 104M44 -104Q100 0 44 104" fill="none" stroke={on > .5 ? '#ffc56b' : '#5a2a1c'} strokeWidth="4" opacity=".7" />{on > 0 && <ellipse rx="66" ry="74" fill="#ffe9a8" opacity={.55 * on} />}
    <rect x="-40" y="102" width="80" height="18" rx="5" fill="#5a2a14" stroke={C.nijin} strokeWidth="4" /><path d="M-14 120V166M0 120V176M14 120V166" stroke="#c8402a" strokeWidth="6" />
    {label && <T x={0} y={20} size={56} color="#5a1f12">{label}</T>}</g>
}
/** 夜里的长街：两排黑黑的屋檐往尽头收 */
function Street({ glow = .5, children }: { glow?: number; children?: ReactNode }) {
  const id = useId(), [vx, vy] = VAN, eave = (q: number, s: number) => { const w = 1 / (1 + q * .9), X = vx + s * 900 * w, top = vy - 470 * w, mid = vy - 215 * w, bot = vy + 420 * w; return { X, top, mid, bot, w } }
  return <g><defs><linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1d33" /><stop offset=".45" stopColor="#1f3f5c" /><stop offset="1" stopColor="#3b3430" /></linearGradient><radialGradient id={id + 'g'}><stop offset="0" stopColor="#ffcf7a" stopOpacity=".8" /><stop offset="1" stopColor="#ffb14a" stopOpacity="0" /></radialGradient><linearGradient id={id + 'r'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a5a3a" /><stop offset="1" stopColor="#4a3a30" /></linearGradient></defs>
    <rect x="-200" y="-200" width="2000" height="1300" fill={`url(#${id}s)`} /><Prop name="m2" x={vx} y={vy + 14} w={860} o={.35} /><circle cx={vx} cy={vy} r="330" fill={`url(#${id}g)`} opacity={glow} />
    <path d={`M${vx - 14} ${vy}L-420 1100H2140L${vx + 14} ${vy}Z`} fill={`url(#${id}r)`} />{Array.from({ length: 11 }, (_, i) => { const w = 1 / (1 + i * .9), y = vy + 420 * w; return <path key={i} d={`M${vx - 960 * w} ${y}H${vx + 960 * w}`} stroke="#2a201c" strokeWidth={9 * w} opacity=".45" /> })}
    {[-1, 1].map(s => Array.from({ length: 9 }, (_, i) => 8 - i).map(i => { const a = eave(i, s), b = eave(i + 1, s), lit = (i * 3 + (s > 0 ? 1 : 0)) % 4 < 2
      return <g key={s + '-' + i}><path d={`M${a.X} ${a.mid}L${b.X} ${b.mid}L${b.X} ${b.bot}L${a.X} ${a.bot}Z`} fill={i % 2 ? '#2b2422' : '#352a25'} /><path d={`M${lerp(a.X, b.X, .22)} ${lerp(a.mid, b.mid, .22) + 70 * a.w}L${lerp(a.X, b.X, .75)} ${lerp(a.mid, b.mid, .75) + 70 * b.w}L${lerp(a.X, b.X, .75)} ${lerp(a.bot, b.bot, .75) - 190 * b.w}L${lerp(a.X, b.X, .22)} ${lerp(a.bot, b.bot, .22) - 190 * a.w}Z`} fill={lit ? '#e8a94e' : '#1c1a1e'} opacity={lit ? .55 : .8} />
        <path d={`M${a.X - s * 40 * a.w} ${a.mid + 26 * a.w}L${b.X - s * 40 * b.w} ${b.mid + 26 * b.w}L${b.X + s * 60 * b.w} ${b.top + 40 * b.w}L${a.X + s * 60 * a.w} ${a.top + 40 * a.w}Z`} fill={i % 2 ? '#18262f' : '#1f313b'} stroke="#0c151b" strokeWidth="3" /></g> }))}
    {children}</g>
}
const YEARS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
/** 街上挂着的一串灯，从远到近画。shift 是整条链往近处挪了几年 */
function Row({ c, n = N, shift = 0, on = () => 1, gone = () => 0, label = true }: { c: FrameCtx; n?: number; shift?: number; on?: (i: number) => number; gone?: (i: number) => number; label?: boolean }) {
  return <>{Array.from({ length: n }, (_, j) => n - j).map(i => { const g = gone(i); if (g >= 1) return null; const a = hang(i - shift), side = i % 2 ? 1 : -1, x = VAN[0] + side * Math.abs(a.x - VAN[0]); return <Lantern key={i} c={c} x={x} y={a.y} k={a.k} on={on(i)} seed={i} o={1 - g} label={label && i <= N ? YEARS[i] : undefined} /> })}</>
}
/** 手里那排格子：收回来的灯按大小叠进去，满一格是一盏整的 */
function Tray({ v, y = 640, x = 800, n = 10, w = 92 }: { v: number; y?: number; x?: number; n?: number; w?: number }) {
  return <g>{Array.from({ length: n }, (_, i) => { const f = clamp(v - i), X = x + (i - (n - 1) / 2) * w * 1.12; return <g key={i} transform={`translate(${X} ${y}) scale(${w / 250})`}><path d="M-44 -104Q-122 -60 -122 0Q-122 60 -44 104H44Q122 60 122 0Q122 -60 44 -104Z" fill="#14262e" opacity=".55" stroke="#e8c98a" strokeWidth="6" strokeDasharray="14 12" />
    {f > 0 && <><clipPath id={`tray${n}-${i}`}><rect x="-130" y={110 - 220 * f} width="260" height={220 * f} /></clipPath><g clipPath={`url(#tray${n}-${i})`}><path d="M-44 -104Q-122 -60 -122 0Q-122 60 -44 104H44Q122 60 122 0Q122 -60 44 -104Z" fill="#e2502c" stroke="#ffc56b" strokeWidth="6" /><ellipse rx="66" ry="74" fill="#ffe9a8" opacity=".6" /></g></>}</g> })}</g>
}

const got = (first: Line[]): Line[] => [...first, { who: 'laozhou', text: '十盏叠一块儿，七盏七。你那十万，今天值七万七千二。', style: 'counting it out, dry' }]

const film: Film = {
  id: 'annuity', title: '十盏灯', music: 'yuan',
  logline: '一年一万，给十年。阿满说自己有十万了。',
  poster: { beat: 'street', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'boast', enter: 'cut', cues: [{ at: .2, sfx: 'drum', gain: .5 }, { at: { line: 1, dt: -.1 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'aman', text: '阿舟买伞，一年给我一万，连给十年。我有十万啦！今晚我请客！', style: 'shouting to the whole street' },
        { who: 'husan', text: '那得等十年呢。我出八万现钱，换不换？', style: 'cutting in, cunning' },
        { who: 'aman', text: '你当我不识数？十万换八万？', style: 'scoffing' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 420, 1.2], [c.at(1) - .1, 660, 420, 1.24], [c.at(1) + .5, 960, 420, 1.2, E.out], [c.at(2), 800, 440, 1.06]]}>
        <Backdrop set="tea" dim={.12} shade="#0b1d33" /><Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1), 'oops']]} x={300} y={820} h={540} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2), 'doubt']]} x={640} y={850} h={660} />
        <Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(2), 'smug']]} x={[[0, 1900], [c.at(1) - .4, 1900], [c.at(1) + .1, 1190, E.out]]} y={850} h={660} />
        <Stack x={930} y={815} n={8 * ramp(c.t, c.at(1, .1), c.at(1, .4))} w={128} /><Fade c={c} from={c.at(1, .3)}><Tag x={930} y={610} size={42}>现钱 80,000</Tag></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'street', enter: 'ink', pad: .8, lead: 1, cues: [{ at: 1.1, sfx: 'pluck', gain: .4 }, { at: { line: 1, f: .4 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'laozhou', text: '十万？别急。一年一盏灯，你上街看看。', style: 'unhurried, inviting' },
        { who: 'narrator', text: '都是一万，隔得越远，看着越小。五厘的利，隔一年，就缩掉二十一分之一。' },
      ],
      scene: c => { const t0 = c.at(0, .3), on = (i: number) => ramp(c.t, t0 + i * .22, t0 + i * .22 + .3)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1, .5), 850, 370, 1.5], [c.dur, 855, 365, 1.62]]}><Street glow={.35 + .3 * on(9)}><Row c={c} on={on} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [t0 + .4, 'shock']]} x={500} y={890} h={500} /><Actor c={c} who="laozhou" pose="wait" x={1180} y={885} h={490} /></Street></Cam> },
    },
    {
      kind: 'guess', id: 'worth', min: 1, max: 10, step: .1, start: 10, auto: 9.5, truth: LATE / CASH, show: '{} 盏', bands: [{ max: 6.9, id: 'low' }, { max: 8.4, id: 'near' }, { max: 10, id: 'high' }],
      lines: [{ who: 'narrator', text: '全收回来，叠进手里，够几盏整的？' }],
      prompt: '十盏远灯，折到今天，抵得上几盏眼前的灯？（年利 5%）',
      scene: c => { const v = +c.vars.worth; return <g><Street><Row c={c} /></Street><rect width="1600" height="900" fill="#0b1d33" opacity=".3" /><BigNum v={v} x={800} y={440} size={150} fmt={n => n.toFixed(1)} unit="盏" color={C.zhusha} /><Tray v={v} y={600} w={104} /></g> },
    },
    {
      kind: 'shot', id: 'collect', enter: 'cut', pad: 1, cues: [0, 1, 2, 3].map(i => ({ at: .5 + i * .9, sfx: 'coin' as const, gain: .35 })),
      lines: { by: 'worth', cases: { low: got([{ who: 'aman', text: '那么小，也没几盏吧？', style: 'worried' }]), near: got([{ who: 'aman', text: '也就七八盏吧？', style: 'uneasy guess' }]), high: got([{ who: 'aman', text: '差不离还是十盏吧？', style: 'hopeful' }]) }, fallback: [] },
      scene: c => { const t0 = .5, end = c.at(1, .3), dt = (end - t0) / N, q = (i: number) => ramp(c.t, t0 + (i - 1) * dt, t0 + i * dt + .25), sum = Array.from({ length: N }, (_, i) => q(i + 1) >= 1 ? df(i + 1) : 0).reduce((a, b) => a + b, 0)
        return <g><Street><Row c={c} gone={i => q(i) > 0 ? 1 : 0} label={false} /></Street><rect width="1600" height="900" fill="#0b1d33" opacity=".22" /><Tray v={sum} y={640} w={104} />
          {Array.from({ length: N }, (_, j) => j + 1).map(i => { const p = q(i), a = hang(i), slot = pv(i - 1) / CASH; return p > 0 && p < 1 && <Lantern key={i} c={c} x={lerp(a.x, 800 + (slot - 4.2) * 116, p)} y={lerp(a.y, 640, p) - Math.sin(p * Math.PI) * 90} k={lerp(a.k, .42 * df(i), p)} seed={i} rope={false} /> })}
          <T x={800} y={150} size={44} halo>折到今天</T><BigNum v={sum * CASH} x={800} y={290} size={150} unit="元" color={C.zhusha} />{c.t > c.at(1, .3) && <Tag x={800} y={400} size={46} o={ramp(c.t, c.at(1, .3), c.at(1, .4))}>{`${(LATE / CASH).toFixed(2)} 盏，你猜 ${(+c.vars.worth).toFixed(1)} 盏`}</Tag>}</g> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'fade', pad: 1.2, cues: [{ at: { line: 0, f: .4 }, sfx: 'page', gain: .4 }],
      lines: [
        { who: 'narrator', text: '一盏一盏折，再加起来，当然行。可每年一样多，隔得又一样远，一个式子就够了。' },
        { who: 'aman', text: '那胡三的八万……是他亏？', style: 'slowly realizing, delighted' },
      ],
      scene: c => { const f = c.at(0, .55), base = 560; return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.45} />
        {Array.from({ length: N }, (_, j) => j + 1).map(i => { const o = ramp(c.t, .3 + i * .12, .6 + i * .12), x = 150 + (i - 1) * 113; return <g key={i} opacity={o}><Lantern c={c} x={x} y={base - 124 * df(i)} k={df(i) * .5 + .02} seed={i} rope={false} /><T x={x} y={base + 26} size={36} halo>{wan(CASH * df(i))}</T>{(i < 4 || i === N) && <T x={x} y={base + 82} size={42} halo color={C.zhusha}>{`÷1.05${['', '', '²', '³'][i] ?? '¹⁰'}`}</T>}{i === 6 && <T x={x + 56} y={base + 82} size={42} halo color={C.zhusha}>……</T>}</g> })}
        <g opacity={ramp(c.t, f - .3, f)}><rect x="120" y="116" width="1130" height="210" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /></g>
        <Formula c={c} x={685} y={222} size={66} at={f} tex={String.raw`\k{c}{10{,}000}\times\frac{1-1.05^{-\k{n}{10}}}{\k{r}{0.05}}\approx\k{v}{77{,}217}`} parts={{ c: { at: f, color: C.zheshi }, n: { at: f + .4, color: C.shilv }, r: { at: f + .6, color: C.shiqing }, v: { at: f + 1.1, color: C.zhusha } }} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .5), 'cheer']]} face="L" x={1440} y={1120} h={820} shadow={false} /></Cam> },
    },
    {
      kind: 'choose', id: 'swap', auto: 'yes',
      lines: [
        { who: 'aman', text: '换！我换！', style: 'pouncing' },
        { who: 'azhou', text: '哦对了，头一盏，我今天就点。', style: 'breezy afterthought' },
      ],
      prompt: '十盏灯都提前一年。胡三的 80,000 元，还换不换？',
      options: [{ id: 'yes', text: '换，八万到手' }, { id: 'no', text: '不换，留着灯' }],
      scene: c => { const s = ramp(c.t, c.at(1, .5), c.at(1, .95)), v = c.vars.swap; return <g><Street glow={.7}><Row c={c} shift={s} on={i => i === 1 ? .2 + .8 * s : 1} /></Street>
        <Actor c={c} who="aman" pose={v === 'yes' ? 'cheer' : v === 'no' ? 'proud' : 'think'} x={560} y={890} h={500} /><Actor c={c} who="husan" pose="hype" x={1010} y={890} h={500} /><Stack x={800} y={850} n={8} w={70} />{v === 'yes' && <Tag x={800} y={600} size={46} color={C.zhusha}>80,000 元</Tag>}</g> },
    },
    {
      kind: 'shot', id: 'settle', enter: 'cut', pad: 1.2, cues: v => v.swap === 'yes' ? [{ at: .1, sfx: 'stamp' }, { at: { line: 2, dt: 0 }, sfx: 'gong', gain: .35 }] : [{ at: .1, sfx: 'pluck' }, { at: { line: 2, f: .2 }, sfx: 'drop' }],
      lines: { by: 'swap', cases: {
        yes: [{ who: 'husan', text: '成了！灯归我！', style: 'snatching it' }, { who: 'laozhou', text: '每盏灯都近了一年，都大了一圈。八万一千零七十八。', style: 'reading the number, dry' }, { who: 'aman', text: '……我亏了一千多？', style: 'heart sinking' }],
        no: [{ who: 'husan', text: '哎，刚才不是说换吗？', style: 'whining' }, { who: 'laozhou', text: '每盏灯都近了一年，都大了一圈。八万一千零七十八。', style: 'reading the number, dry' }, { who: 'husan', text: '就差一千！我去借！', style: 'desperate' }],
      }, fallback: [] },
      scene: c => { const yes = c.vars.swap === 'yes', m = ramp(c.t, c.at(1, .5), c.at(1, .9)); return <Cam c={c} path={[[0, 860, 430, 1.12], [c.at(1), 800, 450, 1], [c.at(2), 800, 450, 1], [c.at(2) + .5, yes ? 640 : 860, 440, 1.12]]}><Backdrop set="tea" soft={.8} dim={.2} shade="#0b1d33" />
        <Actor c={c} who="aman" pose={yes ? [[0, 'cheer'], [c.at(1, .5), 'shock'], [c.at(2), 'regret']] : [[0, 'doubt'], [c.at(1, .6), 'proud']]} x={350} y={852} h={650} /><Actor c={c} who="husan" pose={yes ? [[0, 'hype'], [c.at(1, .6), 'smug']] : [[0, 'panic'], [c.at(1), 'whisper'], [c.at(2), 'broke']]} x={1220} y={852} h={650} />
        <g><Shadow x={800} y={842} rx={150} /><Stack x={yes ? 640 : 1010} y={810} n={8} w={112} /><T x={yes ? 640 : 1010} y={618} size={46} halo>80,000</T></g>
        <Lantern c={c} x={yes ? lerp(800, 960, ramp(c.t, 0, .6)) : 620} y={420} k={.8} seed={3} /><Fade c={c} from={c.at(1, .3)}><BigNum v={lerp(LATE, SOON, m)} x={800} y={160} size={110} unit="元" color={C.zhusha} /></Fade>
        <Fade c={c} from={c.at(1, .9)}><Tag x={800} y={246} size={42} color={yes ? C.zhusha : C.shilv}>{`比八万多 ${wan(SOON - OFFER)} 元`}</Tag></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'more', min: 10, max: 50, step: 1, start: 10, auto: 50, show: '挂 {} 盏',
      lines: [{ who: 'husan', text: '那挂上五十盏，不就翻五倍？我也来挂！', style: 'scheming, excited' }],
      prompt: '一年一盏，头一盏今天点。多挂几盏，合今天多少钱？',
      scene: c => { const n = +c.vars.more; return <g><Street glow={.8}><Row c={c} n={n} shift={1} label={false} /></Street><rect y="425" width="1600" height="475" fill="#0b1d33" opacity=".45" />
        <BigNum v={pv(n, 0)} x={800} y={540} size={120} unit="元" color={C.zhusha} /><Tray v={pv(n, 0) / CASH} y={630} n={20} w={62} /></g> },
    },
    {
      kind: 'shot', id: 'far', enter: 'fade', pad: 3.6, cues: [{ at: { line: 0, f: .5 }, sfx: 'pluck', gain: .4 }, { at: { line: 1, dt: 1.6 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, dt: 2.4 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'narrator', text: '第五十盏，折到今天，只剩九百来块。越往后，越添不了多少。' },
        { who: 'husan', text: '那要是，一直挂下去呢？', style: 'dreamy, plotting' },
      ],
      // 收尾没有话：阿舟举手点亮头一盏，一条街跟着亮过去，胡三望着街那头
      scene: c => { const light = c.at(1, 1) + .7, on = (i: number) => c.t < c.at(1, .9) ? 1 : ramp(c.t, light + (i - 1) * .06, light + (i - 1) * .06 + .25), dark = ramp(c.t, c.at(1, .7), c.at(1, .9)) * (1 - ramp(c.t, light, light + 2)), first = hang(0), h = 620, p = spot('azhou', 'hail', 'hand', { x: 0, y: 900, h }), X = 260 - p[0]
        return <Cam c={c} path={[[0, 855, 350, 2.3], [c.at(0, .5), 855, 350, 2.3], [c.at(1), 800, 450, 1]]}><Street glow={.8 - .6 * dark}><Row c={c} n={50} shift={1} on={i => i === 1 ? on(1) : on(i) * (1 - dark * .6)} label={false} />
          {dark > 0 && <rect x="-100" y="-100" width="1800" height="1100" fill="#0b1d33" opacity={.35 * dark} />}
          {first && <Actor c={c} who="azhou" pose={[[0, 'look'], [light - .3, 'hail']]} x={[[0, -300], [c.at(1), -300], [light - .3, Math.max(180, X)]]} y={900} h={560} />}
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'whisper'], [light + .8, 'smug']]} x={1090} y={890} h={520} /></Street></Cam> },
    },
  ],
}
export default film

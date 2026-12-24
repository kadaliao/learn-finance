import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Stack, Stroke, T, Tag, clamp, fmt, lerp, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Cup, Desk, WineJar } from './_parts.tsx'

// 课文城东店，一万元换成一百元：设备 60,000 三年折完，每年收 50,000、付 20,000，税两成五，一年一成
const EQ = 60000, CASH = 30000, STEAL = 4000, RENT = 3000, STOCK = 6000, FENG = 2000, TAX = .25, R = .1
const A3 = (1 - (1 + R) ** -3) / R, npv = (steal: number, rent = RENT, stock = STOCK) => -EQ - stock + ((CASH - steal - rent) * (1 - TAX) + EQ / 3 * TAX) * A3 + stock / (1 + R) ** 3
const NAIVE = npv(0, 0, 0), TRUE = npv(STEAL) // 8,388 和 −6,160
const yuan = (v: number) => fmt(v, 0).replace('-', '−')

/* —— 酒席 —— */
const Dish = ({ x, y, kind }: { x: number; y: number; kind: number }) => <g transform={`translate(${x} ${y})`}>
  <ellipse cx="0" cy="0" rx="112" ry="27" fill="#dfe8df" stroke={C.shiqing} strokeWidth="5" /><ellipse cx="0" cy="-3" rx="82" ry="17" fill="none" stroke={C.shiqing} strokeWidth="2" opacity=".6" />
  {kind === 0 && <><path d="M-78 -14Q-20 -56 48 -18L86 -44Q78 -14 88 6L48 -8Q-20 14 -78 -14Z" fill="#c9843e" stroke={C.zhe} strokeWidth="4" /><circle cx="-54" cy="-19" r="5" fill="#2b170c" /><path d="M-22 -34q10 14 0 28M2 -36q10 16 0 30M24 -30q8 12 0 22" fill="none" stroke={C.zhe} strokeWidth="3" /></>}
  {kind === 1 && [[-46, -10], [0, -16], [46, -10], [-22, -40], [24, -40]].map(([a, b], i) => <g key={i}><path d={`M${a - 26} ${b}Q${a - 24} ${b - 34} ${a} ${b - 36}Q${a + 24} ${b - 34} ${a + 26} ${b}Z`} fill="#f4ead0" stroke={C.zhe} strokeWidth="3.5" /><circle cx={a} cy={b - 32} r="4.5" fill={C.zhusha} /></g>)}
  {kind === 2 && <><path d="M-66 -8Q-64 -58 -6 -60Q56 -58 62 -8Z" fill="#a4522b" stroke={C.zhe} strokeWidth="4" /><path d="M50 -34l40 -26M-54 -30l-34 -22" stroke="#a4522b" strokeWidth="15" strokeLinecap="round" /><path d="M-30 -48q26 -10 54 2" fill="none" stroke="#e9b06a" strokeWidth="5" strokeLinecap="round" /></>}
</g>
/** gone(i) 是第 i 盘菜撤走的程度 */
function Feast({ c, gone = () => 0, cup = 1, y = 640 }: { c: FrameCtx; gone?: (i: number) => number; cup?: number; y?: number }) {
  void c; return <><Desk y={y} x0={-100} x1={1700} d={110} /><WineJar x={250} y={y - 24} h={230} open />
    {[600, 850, 1100].map((x, i) => { const q = gone(i); return q < 1 && <g key={i} opacity={1 - ramp(q, .7, 1)}><Dish x={x} y={y - 44 - 260 * q} kind={i} /></g> })}
    <Cup x={420} y={y - 26} w={72} fill={cup} /><Cup x={1390} y={y - 26} w={72} /></>
}
/** 一条写着喜报的红绸 */
const Banner = ({ v, x = 800, y = 128, k = 1, cross = 0 }: { v: number; x?: number; y?: number; k?: number; cross?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-330 -62H330L306 0L330 62H-330L-306 0Z" fill={v < 0 ? '#3b5663' : C.zhusha} stroke={C.nijin} strokeWidth="6" /><T x={-178} y={22} size={58} color="#f6e0a6">{v < 0 ? '净亏' : '净赚'}</T><T x={90} y={28} size={86} color="#f6e0a6">{yuan(Math.abs(v))}</T>{cross > 0 && <Stroke pts={[[-60, 30], [90, -6], [240, -24]]} w={13} p={cross} color="#23110a" />}</g>

/* —— 两张影戏幕 —— */
type Item = { x: number; y: number; name: string; v: string; on: 'both' | 'open' | 'shut'; draw: ReactNode }
const compass = <g><circle r="46" fill="#3a2214" /><circle r="38" fill="#e8c980" /><g stroke="#3a2214" strokeWidth="4">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -37V-28" transform={`rotate(${i * 45})`} />)}</g><circle r="19" fill="#f3e2b4" stroke="#3a2214" strokeWidth="3" /><path d="M0 -26L6 0H-6Z" fill={C.zhusha} /><path d="M0 26L6 0H-6Z" fill="#3a2214" /></g>, brolly = <path d="M-52 4Q-44 -46 0 -48Q44 -46 52 4Q38 -8 26 4Q13 -8 4 4V42Q4 54 16 52M-4 4Q-13 -8 -26 4Q-38 -8 -52 4" fill="#3a2214" />
const house = <path d="M-58 -10L-40 -40H40L58 -10H44V44H12V8H-12V44H-44V-10Z" fill="#3a2214" />, sack = <path d="M-20 -44Q0 -34 20 -44L14 -26Q48 6 36 44H-36Q-48 6 -14 -26Z" fill="#3a2214" />
const ITEMS: Item[] = [
  { x: -230, y: -118, name: '新店挣的', v: '', on: 'open', draw: house }, { x: 0, y: -118, name: '抢老店的客', v: '', on: 'open', draw: brolly }, { x: 230, y: -118, name: '垫的货', v: yuan(STOCK), on: 'open', draw: sack },
  { x: -230, y: 118, name: '看风水', v: yuan(FENG), on: 'both', draw: compass }, { x: 0, y: 118, name: '收租金', v: yuan(RENT), on: 'shut', draw: house }, { x: 230, y: 118, name: '老店其余生意', v: '', on: 'both', draw: brolly },
]
function Screen({ x, y, w = 740, h = 520, label, o = 1 }: { x: number; y: number; w?: number; h?: number; label?: string; o?: number }) {
  return <g transform={`translate(${x} ${y})`}><g opacity={o}><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#f3d995" stroke="#5a2f18" strokeWidth="16" /><ellipse cx="0" cy="0" rx={w * .42} ry={h * .42} fill="#fff3c4" opacity=".55" /></g>{label && <g><path d={`M-92 ${-h / 2 - 42}H92V${-h / 2 + 26}H-92Z`} fill="#5a2f18" stroke={C.nijin} strokeWidth="4" /><T x={0} y={-h / 2 + 8} size={44} color="#f3d58a">{label}</T></g>}</g>
}
function Screens({ c, q, off }: { c: FrameCtx; q: number; off: number }) {
  void c; const xa = lerp(404, 800, q), xb = lerp(1196, 800, q), y = 420
  const draw = (cx: number, side: 'open' | 'shut') => ITEMS.filter(i => i.on === 'both' || i.on === side).map(i => { const both = i.on === 'both', dead = both ? off : 0, lit = both ? 0 : off; return <g key={side + i.name} transform={`translate(${cx + i.x} ${y + i.y})`} opacity={both && side === 'shut' && q > .98 ? 0 : 1 - dead * .82}>
    {lit > 0 && <circle cx="0" cy="0" r="92" fill="#ff9a3c" opacity={.5 * lit} />}<g transform="scale(1.35)">{i.draw}</g><T x={0} y={106} size={38} color={lit > .5 ? '#a3271a' : '#3a2214'}>{i.name}</T></g> })
  return <><Screen x={xb} y={y} label={q < .4 ? '不开' : undefined} />{q < 1 && draw(xb, 'shut')}<Screen x={xa} y={y} label={q < .4 ? '开店' : undefined} o={lerp(1, .5, ramp(q, .2, 1))} />{draw(xa, 'open')}{q >= 1 && draw(xb, 'shut')}</>
}

/** 老店的客一把伞是一百块利润，被抢走的走到右边去 */
function Steal({ c, v }: { c: FrameCtx; v: number }) {
  const n = STEAL / 100, m = v / 100, net = npv(v); void c
  return <><Backdrop set="market" soft={.8} dim={.18} />
    {([[405, '老店', C.shiqing], [1195, '分号', C.zhusha]] as const).map(([x, t, col]) => <g key={t}><path d={`M${x - 330} 300H${x + 330}V716H${x - 330}Z`} fill="#ead7ab" fillOpacity=".86" stroke={C.zhe} strokeWidth="5" />{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${x - 350 + i * 70} 222h70v62a35 26 0 0 1 -70 0Z`} fill={i % 2 ? '#f0e0b8' : col} stroke={C.zhe} strokeWidth="4" />)}<path d={`M${x - 90} 192h180v70h-180Z`} fill="#5a2f18" stroke={C.nijin} strokeWidth="4" /><T x={x} y={244} size={48} color="#f3d58a">{t}</T></g>)}
    {Array.from({ length: n }, (_, i) => { const q = clamp(m - (n - 1 - i)), W = 78, col = i % 8, row = Math.floor(i / 8), j = n - 1 - i, X = lerp(127 + col * 79, 917 + (j % 8) * 79, q), Y = lerp(395 + row * 76, 395 + Math.floor(j / 8) * 76, q) - Math.sin(q * Math.PI) * 60; return <Prop key={i} name={i % 3 ? 'umbrella' : 'umbrella-red'} x={X} y={Y} w={W} /> })}
    <T x={470} y={128} size={52} halo>{net >= 0 ? '净赚' : '净亏'}</T><BigNum v={Math.abs(net)} x={760} y={146} size={124} fmt={yuan} unit="元" color={net >= 0 ? C.shilv : C.zhusha} />
    <T x={1240} y={90} size={36} halo>假设税率 25%</T><T x={1240} y={142} size={36} halo>资本成本 10%</T></>
}
const fold: Line[] = [
  { who: 'narrator', text: '一张开店，一张不开。叠在一块儿，两边都有的，抵掉。还亮着的，才是开店多出来、少掉的钱。' },
  { who: 'narrator', text: '看风水的钱，开不开都花了，灭。租金，不开才收得到，亮。这叫增量现金流。' },
]
const film: Film = {
  id: 'capital-budgeting', title: '庆功酒', music: 'xing',
  logline: '净赚八千三百八十八，酒都倒上了。老周说，先别喝，我就问三句。',
  poster: { beat: 'open', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'gong', gain: .5 }],
      lines: [
        { who: 'husan', text: '满上满上！城东分号，净赚八千三百八十八！', style: 'toastmaster at full volume' },
        { who: 'aman', text: '这数，吉利！', style: 'glowing' },
        { who: 'laozhou', text: '掌柜的，先别喝。我就问三句。', style: 'mild, ominous' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(2) - .1, 800, 450, 1.04], [c.at(2) + .6, 990, 400, 1.32, E.out]]}><Backdrop set="tea" soft={.45} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2, .3), 'think']]} x={420} y={1060} h={820} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2) - .1, 'wait']]} x={960} y={1050} h={800} shadow={false} /><Actor c={c} who="husan" pose="hype" x={1370} y={1060} h={800} shadow={false} />
        <Banner v={NAIVE} y={lerp(-120, 108, ramp(c.t, .1, .7, E.back))} /><Feast c={c} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'drink', auto: 'drink',
      lines: [{ who: 'husan', text: '酒都倒上了，喝了再问嘛！', style: 'urging' }],
      prompt: '头一杯庆功酒，喝不喝？',
      options: [{ id: 'drink', text: '干了！' }, { id: 'wait', text: '等他问完' }],
      scene: c => { const v = String(c.vars.drink), up = v === 'drink'; return <Cam c={c} path={[[0, 800, 450, 1.04]]}><Backdrop set="tea" soft={1} dim={.1} />
        <Actor c={c} who="aman" pose={v === 'wait' ? 'doubt' : 'think'} x={420} y={1180} h={1000} shadow={false} /><Actor c={c} who="husan" pose="hype" x={1260} y={1180} h={960} shadow={false} />
        <Desk y={690} x0={-100} x1={1700} d={80} legs={false} /><Cup x={820} y={up ? 520 : 664} w={190} rot={up ? -14 : 0} fill={up ? .8 : 1} /></Cam> },
    },
    {
      kind: 'shot', id: 'rob', enter: 'cut', cues: [{ at: { line: 1, f: .9 }, sfx: 'whoosh' }],
      lines: { by: 'drink', cases: {
        drink: [{ who: 'aman', text: '干了！问吧。', style: 'gulp, swaggering' }, { who: 'laozhou', text: '头一句：分号一开，老店的客，跑不跑过去？' }, { who: 'aman', text: '……会跑过去一些。', style: 'smile fading' }],
        wait: [{ who: 'husan', text: '你不喝？我先干为敬！', style: 'gulp' }, { who: 'laozhou', text: '头一句：分号一开，老店的客，跑不跑过去？' }, { who: 'aman', text: '……会跑过去一些。', style: 'smile fading' }],
      }, fallback: [] },
      scene: c => <Ask3 c={c} n={0} at={c.at(1, .95)} />,
    },
    {
      kind: 'shot', id: 'rent', enter: 'cut', cues: [{ at: { line: 0, f: .95 }, sfx: 'whoosh' }, { at: { line: 2, f: .95 }, sfx: 'whoosh' }],
      lines: [
        { who: 'laozhou', text: '第二句：那间铺面，原先租给谁？' },
        { who: 'aman', text: '布庄，一年三千……开了店，就没了。', style: 'realizing mid-sentence' },
        { who: 'laozhou', text: '第三句：头一批货，谁垫？' },
        { who: 'aman', text: '我垫，六千。关店那天才收得回。', style: 'small voice' },
      ],
      scene: c => <Ask3 c={c} n={1} at={c.at(0, .95)} at2={c.at(2, .95)} />,
    },
    {
      kind: 'choose', id: 'feng', auto: 'yes',
      lines: [{ who: 'husan', text: '那去年请人看风水，两千，也得扣吧？', style: 'proud to contribute' }],
      prompt: '去年看风水花了两千。这笔算不算？',
      options: [{ id: 'yes', text: '算，花了的钱' }, { id: 'no', text: '不算' }],
      scene: c => { const v = String(c.vars.feng); return <Cam c={c} path={[[0, 800, 450, 1.03]]}><Backdrop set="study" soft={.8} />
        <Actor c={c} who="husan" pose={v === 'no' ? 'smug' : 'whisper'} x={1190} y={1160} h={960} shadow={false} />
        <g transform={`translate(530 330) scale(3.4) rotate(${v ? 0 : c.t * 12})`} opacity={v === 'no' ? .35 : 1}>{compass}</g><T x={530} y={620} size={64} halo color={C.zhusha}>{`−${yuan(FENG)}`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'fold', enter: 'fan', pad: 1, cues: [{ at: { line: 1, f: .36 }, sfx: 'whoosh' }, { at: { line: 1, f: .55 }, sfx: 'wood' }],
      lines: { by: 'feng', cases: { yes: [{ who: 'laozhou', text: '不算。叠起来看，就明白。', style: 'patient' }, fold[0]], no: [{ who: 'laozhou', text: '对，不算。叠起来看看。', style: 'pleased' }, fold[0]] }, fallback: [] },
      scene: c => { const q = ramp(c.t, c.at(1, .24), c.at(1, .48)), off = ramp(c.t, c.at(1, .56), c.at(1, .68)); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1, .5), 800, 450, 1], [c.at(1, .7), 800, 430, 1.1]]}><Backdrop set="study" soft={1} dim={.55} /><Screens c={c} q={q} off={off} /></Cam> },
    },
    {
      kind: 'shot', id: 'count', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .32 }, sfx: 'drop' }],
      lines: [fold[1]],
      scene: c => { const a = ramp(c.t, c.at(0, .3), c.at(0, .4)), b = ramp(c.t, c.at(0, .66), c.at(0, .76)), x = [430, 1170], y = 380; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.06]]}><Backdrop set="study" soft={1} dim={.55} />
        <Screen x={x[0]} y={y} w={560} h={460} o={1 - a * .75} /><g transform={`translate(${x[0]} ${y - 40}) scale(2)`} opacity={1 - a * .5}>{compass}</g><T x={x[0]} y={y + 150} size={46} color={a > .5 ? '#cdb98a' : '#3a2214'}>{`看风水 ${yuan(FENG)}`}</T>
        <Screen x={x[1]} y={y} w={560} h={460} />{b > 0 && <circle cx={x[1]} cy={y - 40} r="130" fill="#ff9a3c" opacity={b * .55} />}<g transform={`translate(${x[1]} ${y - 40}) scale(2)`}>{house}</g><T x={x[1]} y={y + 150} size={46} color="#a3271a">{`少收租金 ${yuan(RENT)}`}</T>
        <Formula c={c} at={c.at(0, .78)} x={800} y={700} size={60} color="#f3e2b4" tex={String.raw`\Delta CF=\k{a}{CF_{\text{开}}}-\k{b}{CF_{\text{不开}}}`} parts={{ a: { at: c.at(0, .8), color: '#ffc27a' }, b: { at: c.at(0, .88), color: '#ffc27a' } }} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'later', enter: 'fade', pad: .9, cues: [{ at: { line: 1, f: .12 }, sfx: 'whoosh', gain: .4 }, { at: { line: 1, f: .92 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'aman', text: '垫的货呢？关店那天，不是原样收回来？', style: 'arguing her case' },
        { who: 'laozhou', text: '收得回，可晚了三年。三年后的六千，折到今天，只值四千五。', style: 'patient' },
        { who: 'aman', text: '那也算少了一千五！', style: 'dismayed' },
      ],
      scene: c => { const go = ramp(c.t, c.at(1, .3), c.at(1, .85)), v = STOCK / (1 + R) ** (3 * go), x = lerp(1290, 330, go), y = 640; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.05]]}><Backdrop set="silk" />
        <path d={`M170 ${y}H1450`} stroke={C.zhe} strokeWidth="7" />{[0, 1, 2, 3].map(i => <g key={i}><path d={`M${330 + i * 320} ${y - 16}v32`} stroke={C.zhe} strokeWidth="7" /><T x={330 + i * 320} y={y + 72} size={44}>{['今天', '一年', '两年', '关店'][i]}</T></g>)}
        <g opacity={go > 0 ? .28 : 1}><Stack x={1290} y={y - 6} n={STOCK / 500} w={150} /></g>{go > 0 && <Stack x={x} y={y - 6} n={v / 500} w={150} />}
        <T x={x} y={y - 290} size={76} halo color={go > .98 ? C.zhusha : C.mo}>{yuan(v)}</T><Fade c={c} from={c.at(2) - .1}><T x={690} y={470} size={64} halo color={C.zhusha}>{`少 ${yuan(STOCK - STOCK / (1 + R) ** 3)}`}</T></Fade>
        <T x={800} y={130} size={42}>垫的货 6,000，资本成本 10%</T></Cam> },
    },
    {
      kind: 'dial', id: 'steal', min: 0, max: STEAL, step: 100, start: 0, auto: STEAL, show: '{} 元', bands: [{ max: 600, id: 'ok' }, { max: STEAL, id: 'bad' }],
      lines: [{ who: 'laozhou', text: '租金、垫的货，都扣了。老店的客跑掉多少，你来拨。' }],
      prompt: '老店每年被抢走多少利润？看什么时候开始亏',
      scene: c => <Cam c={c} path={[[0, 800, 450, 1]]}><Steal c={c} v={+c.vars.steal} /></Cam>,
    },
    {
      kind: 'shot', id: 'verdict', enter: 'cut', pad: .9, cues: [{ at: { line: 2, f: .1 }, sfx: 'drum' }],
      lines: { by: 'steal', cases: {
        ok: [{ who: 'laozhou', text: '跑掉不到七百，才有得赚。可我数过，一年四千。', style: 'regretful' }, { who: 'aman', text: '那净赚多少？', style: 'dreading it' }, { who: 'laozhou', text: '净亏六千一百六。', style: 'flat' }, { who: 'aman', text: '三句话，问掉我一万四千五？！', style: 'wailing' }],
        bad: [{ who: 'laozhou', text: '跑掉七百，就开始亏。我数过，一年四千。', style: 'regretful' }, { who: 'aman', text: '那净赚多少？', style: 'dreading it' }, { who: 'laozhou', text: '净亏六千一百六。', style: 'flat' }, { who: 'aman', text: '三句话，问掉我一万四千五？！', style: 'wailing' }],
      }, fallback: [] },
      scene: c => { const t = c.at(2), v = lerp(NAIVE, TRUE, ramp(c.t, t - .2, t + .9)); return <Cam c={c} path={[[0, 800, 450, 1.02], [t, 800, 450, 1.02], [t + .7, 800, 400, 1.14, E.out]]}><Backdrop set="tea" soft={.6} dim={.1} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'regret'], [c.at(3) - .1, 'shock']]} x={370} y={1080} h={860} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [t - .1, 'sigh']]} x={920} y={1080} h={840} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'smug'], [t + .4, 'panic']]} x={1360} y={1080} h={840} shadow={false} />
        <Banner v={v} y={150} k={1.05} /><Feast c={c} gone={() => 1} /></Cam> },
    },
    {
      kind: 'shot', id: 'pour', enter: 'fade', pad: 1.7, cues: [{ at: { line: 0, f: 1, dt: .1 }, sfx: 'water', gain: .5 }, { at: { line: 2, f: 1, dt: .3 }, sfx: 'pluck' }],
      lines: { by: 'drink', cases: {
        drink: [{ who: 'aman', text: '各位，刚才那杯，不算数！', style: 'announcing, mortified', rest: .8 }, { who: 'husan', text: '那，酒钱算不算？', style: 'deadpan curious' }, { who: 'laozhou', text: '坛子都开了，不算。', style: 'perfectly dry' }],
        wait: [{ who: 'aman', text: '还好没喝。倒回去！', style: 'relieved', rest: .8 }, { who: 'husan', text: '那，酒钱算不算？', style: 'deadpan curious' }, { who: 'laozhou', text: '坛子都开了，不算。', style: 'perfectly dry' }],
      }, fallback: [] },
      scene: c => { const p = c.at(0, .5), lift = ramp(c.t, p - .4, p + .3), tip = ramp(c.t, p + .2, p + .7), left = 1 - ramp(c.t, p + .5, p + 2.1, E.lin), run = c.t > p + .55 && left > .02, cx = lerp(760, 604, lift), cy = lerp(650, 322, lift); return <Cam c={c} path={[[0, 620, 420, 1.3], [c.at(1) - .1, 620, 420, 1.3], [c.at(1) + .5, 820, 430, 1.06]]}><Backdrop set="tea" soft={.9} dim={.1} />
        <Actor c={c} who="aman" pose={[[0, 'regret']]} x={820} y={1130} h={900} face="L" shadow={false} /><Actor c={c} who="husan" pose="smug" x={1400} y={1120} h={850} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(2) - .1, 'laugh']]} x={1120} y={1130} h={850} shadow={false} />
        <Desk y={680} x0={-100} x1={1700} d={90} /><WineJar x={500} y={652} h={330} open />{run && <path d={`M${cx - 74} ${cy - 8}Q${cx - 104} ${cy + 6} ${cx - 104} 346`} fill="none" stroke="#c98a3a" strokeWidth={13 * (.4 + .6 * left)} strokeLinecap="round" />}
        <Cup x={cx} y={cy} w={140} rot={-76 * tip} fill={c.vars.drink === 'drink' ? left * .75 : left} />
        <Fade c={c} from={c.at(2, .5)}><Tag x={330} y={200} size={44}>已经花了的，不算</Tag></Fade></Cam> },
    },
  ],
}
/** 老周问，桌上撤菜 */
function Ask3({ c, n, at, at2 }: { c: FrameCtx; n: number; at: number; at2?: number }) {
  const q = ramp(c.t, at, at + .7, E.in), q2 = at2 === undefined ? 0 : ramp(c.t, at2, at2 + .7, E.in), gone = (i: number) => i < n ? 1 : i === n ? q : i === n + 1 ? q2 : 0, first = n === 0, drank = c.vars.drink === 'drink'
  return <Cam c={c} path={first ? [[0, drank ? 480 : 1240, 430, 1.3], [c.at(1) - .1, drank ? 480 : 1240, 430, 1.3], [c.at(1) + .5, 760, 450, 1.05]] : [[0, 760, 440, 1.1], [c.at(1), 640, 430, 1.22], [c.at(2), 720, 440, 1.18], [c.dur, 640, 430, 1.3]]}><Backdrop set="tea" soft={.6} />
    <Actor c={c} who="aman" pose={first ? [[0, drank ? 'cheer' : 'doubt'], [c.at(1, .4), 'think'], [c.at(2), 'shock']] : [[0, 'think'], [c.at(1, .55), 'shock'], [c.at(2), 'think'], [c.at(3, .4), 'regret']]} x={400} y={1070} h={840} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(first ? 2 : 1), 'write'], [c.at(first ? 2 : 2) + .01, first ? 'write' : 'wait']]} x={920} y={1060} h={820} shadow={false} /><Actor c={c} who="husan" pose={first ? [[0, drank ? 'smug' : 'hype'], [at + .2, 'panic']] : [[0, 'smug'], [at + .2, 'panic']]} x={1350} y={1070} h={820} shadow={false} />
    {!first && <Banner v={NAIVE} k={.8} x={760} y={150} cross={ramp(c.t, at, at + .5)} />}<Feast c={c} gone={gone} cup={drank ? track(c.t, [[0, .25]]) : 1} /></Cam>
}
export default film

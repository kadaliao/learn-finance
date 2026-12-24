import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, T, Tag, clamp, fmt, hash, lerp, pulse, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文饮料公司的数：股东 70% 要 9.7%，债主 30% 要 4.5%，税率 25%；作坊只挣 6%
const WE = .7, WD = .3, RE = 9.7, RD = 4.5, TAX = .25, RDT = RD * (1 - TAX), WACC = WE * RE + WD * RDT, FORGE = 6
/** 两桩买卖：各挣多少，按各自的风险该过多高的门槛（自设） */
const DYE = { r: 7, need: 5 }, SEA = { r: 10, need: 14 }
const U = 30, p1 = (v: number) => fmt(v, 1) + '%', p2 = (v: number) => fmt(v, 2) + '%'

/* —— 门槛：十截木头，七截是股东的，三截是债主的。高一分就是一个百分点 —— */
const RED = '#a5472f', BLUE = '#2f6f92', WOOD = '#8f5a31'
function Sill({ x, y, w, he = RE, hd = RDT, plain, u = U }: { x: number; y: number; w: number; he?: number; hd?: number; plain?: boolean; u?: number }) {
  const b = w / 10; return <g stroke={C.zhe} strokeLinejoin="round">{Array.from({ length: 10 }, (_, i) => { const own = i < 7, h = Math.max(4, (own ? he : hd) * u), X = x - w / 2 + i * b, col = plain ? WOOD : own ? RED : BLUE; return <g key={i}>
    <path d={`M${X} ${y - h}l16 -20h${b}l-16 20Z`} fill={col} strokeWidth="3" /><path d={`M${X} ${y - h}l16 -20h${b}l-16 20Z`} fill="#fff" opacity=".22" stroke="none" />{i === 9 && <path d={`M${X + b} ${y - h}l16 -20V${y - 20}l-16 20Z`} fill={col} strokeWidth="3" />}
    <path d={`M${X} ${y - h}h${b}V${y}h${-b}Z`} fill={col} strokeWidth="3.5" />{h > 40 && <path d={`M${X + b * .3} ${y - h + 14}Q${X + b * (.2 + .3 * hash(i))} ${y - h / 2} ${X + b * .34} ${y - 10}M${X + b * .68} ${y - h + 10}Q${X + b * (.6 + .3 * hash(i, 3))} ${y - h * .4} ${X + b * .7} ${y - 12}`} fill="none" stroke="#2b170c" strokeWidth="2.5" opacity=".35" />}</g> })}</g>
}
/** 大门框，门槛嵌在两根柱子中间 */
const Door = ({ x, y, w, top = 40 }: { x: number; y: number; w: number; top?: number }) => <g stroke={C.zhe} strokeWidth="5">{[-1, 1].map(s => <path key={s} d={`M${x + s * (w / 2 + 36) - 34} ${top}h68V${y + 6}h-68Z`} fill="#7a2f20" />)}<path d={`M${x - w / 2 - 110} ${top - 64}h${w + 220}v74h${-w - 220}Z`} fill="#6d2c1d" /><path d={`M${x - w / 2 - 100} ${y}h140v26h-140ZM${x + w / 2 - 40} ${y}h140v26h-140Z`} fill="#9d9079" /></g>
/** 横在地上的门槛，从侧面看 */
const Bar3 = ({ x, y, h, d = 190, o = 1 }: { x: number; y: number; h: number; d?: number; o?: number }) => <g stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" opacity={o}><path d={`M${x} ${y - h}l${d * .5} ${-d * .42}h46l${-d * .5} ${d * .42}Z`} fill="#c08a55" /><path d={`M${x + 46} ${y - h}l${d * .5} ${-d * .42}v${h}l${-d * .5} ${d * .42}Z`} fill="#6d3f20" /><path d={`M${x} ${y - h}h46v${h}h-46Z`} fill={WOOD} /></g>
/** 一缸染布 */
const Vat = ({ x, y, k = 1, sad }: { x: number; y: number; k?: number; sad?: boolean }) => <g transform={`translate(${x} ${y}) scale(${k})`} stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d="M-78 -196h156M-66 -200V-60M66 -200V-60" stroke="#7b4a28" strokeWidth="9" /><path d="M-52 -194h42v104q-21 10 -42 0Z" fill={C.shiqing} /><path d="M4 -194h42v88q-21 10 -42 0Z" fill={sad ? '#8a8f8c' : C.zhusha} /><path d="M-84 -78H84L68 0H-68Z" fill="#8f5a31" /><ellipse cx="0" cy="-78" rx="84" ry="18" fill={C.shiqing} /><path d="M-78 -50H78M-72 -20H72" stroke="#5a3318" strokeWidth="6" /></g>
const Deal = ({ c, kind, x, y, k = 1 }: { c: FrameCtx; kind: 'dye' | 'sea'; x: number; y: number; k?: number }) => kind === 'dye' ? <Vat x={x} y={y} k={k} /> : <Prop name="ship" x={x} y={y + 4 + sway(c.t, 5, 1.7)} w={230 * k} rot={sway(c.t, 4, 1.9)} />
/** 量身高：挣多少就站多高 */
const Post = ({ x, y, r, u = U, w = 220, color }: { x: number; y: number; r: number; u?: number; w?: number; color: string }) => <g><path d={`M${x - w / 2} ${y}V${y - r * u}h${w}V${y}Z`} fill={color} stroke={C.zhe} strokeWidth="4" /><path d={`M${x - w / 2} ${y - r * u}h${w}v16h${-w}Z`} fill="#fff" opacity=".25" /></g>
const Mark = ({ y, x0, x1, label, side = 'start' }: { y: number; x0: number; x1: number; label: string; side?: 'start' | 'end' }) => <g><path d={`M${x0} ${y}H${x1}`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="18 12" /><T x={side === 'start' ? x0 : x1} y={y - 16} size={40} halo anchor={side} color={C.zhusha}>{label}</T></g>

const plane = (first: string): Line[] => [{ who: 'laozhou', text: first, style: 'dry' }, { who: 'narrator', text: '七成高的，三成矮的，一刨子推平：七厘八。这就叫加权平均资本成本。作坊只挣六厘，过不去。' }]
const film: Film = {
  id: 'wacc', title: '门槛', music: 'xing',
  logline: '借钱四厘半，作坊挣六厘，白赚！阿满冲出门，一跤绊在自家门槛上。',
  poster: { beat: 'open', t: 4.6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, f: 1, dt: .05 }, sfx: 'wood', gain: .9 }],
      lines: [
        { who: 'aman', text: '借钱才四厘半，修个作坊能挣六厘，白赚！', style: 'dashing out of the shop, thrilled' },
        { who: 'aman', text: '哎哟！', style: 'tripping, sharp yelp' },
        { who: 'laozhou', text: '六厘，迈不过咱家这道门槛。', style: 'not even looking up' },
      ],
      scene: c => { const hit = c.at(1) - .1, fall = ramp(c.t, hit, hit + .4, E.in), x = track(c.t, [[0, -80], [hit, 545, E.lin], [hit + .4, 640, E.out]]); return <Cam c={c} path={[[0, 800, 450, 1.02], [hit, 780, 460, 1.06], [hit + .4, 780, 500, 1.22, E.out], [c.at(2) - .1, 780, 500, 1.22], [c.at(2) + .5, 860, 470, 1.08]]}><Backdrop set="shop" />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2), 'write']]} face="L" x={1390} y={830} h={560} />
        <Bar3 x={625} y={808} h={56} /><Actor c={c} who="aman" pose={[[0, 'cheer'], [hit, 'shock']]} x={x} y={806 - Math.sin(fall * Math.PI) * 60} h={600} tilt={fall * 58} shadow={fall < .5} />
        {fall > 0 && [0, 1, 2, 3].map(i => { const q = clamp((c.t - hit - i * .06) / .9); return q > 0 && q < 1 && <g key={i} transform={`translate(${830 + i * 70} ${560 - q * 90 - (i % 2) * 40}) rotate(${q * 200})`} opacity={1 - q}><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill={C.nijin} stroke={C.zhe} strokeWidth="2.5" /></g> })}
      </Cam> },
    },
    {
      kind: 'guess', id: 'guess', min: 3, max: 12, step: .1, start: 4.5, auto: 6, truth: WACC, show: '{}%',
      lines: [
        { who: 'laozhou', text: '铺子的钱，七成是股东的，要九厘七。三成是借的，要四厘半。' },
        { who: 'laozhou', text: '买卖挣到多少，才算没亏待他们？' },
      ],
      prompt: '这道门槛该多高？',
      scene: c => { const v = +c.vars.guess; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="shop" soft={1} /><Door x={800} y={700} w={900} top={34} />
        <Sill x={800} y={700} w={900} he={v} hd={v} plain /><BigNum v={v} x={800} y={700 - v * U - 46} size={92} fmt={p1} color={C.zhusha} />
        <T x={560} y={150} size={44} halo>股东 70%，要 9.7%</T><T x={1060} y={150} size={44} halo>借的 30%，要 4.5%</T></Cam> },
    },
    {
      kind: 'shot', id: 'claim', enter: 'cut', cues: [{ at: { line: 0, f: .7 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .1 }, sfx: 'wood' }],
      lines: [
        { who: 'qianpo', text: '利钱能抵税。说是四厘半，你实掏的，不到三厘四。', style: 'matter of fact' },
        { who: 'azhou', text: '我是股东，不寄账单。可挣不到九厘七，我就撤股走人！', style: 'hearty but serious' },
      ],
      scene: c => { const hd = lerp(RD, RDT, ramp(c.t, c.at(0, .6), c.at(0, .85))), he = RE * ramp(c.t, c.at(1) - .1, c.at(1, .25), E.back); return <Cam c={c} path={[[0, 1030, 450, 1.22], [c.at(1) - .2, 1030, 450, 1.22], [c.at(1) + .5, 760, 440, 1.06]]}><Backdrop set="shop" soft={.9} />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1) - .1, 'hail'], [c.at(1, .5), 'muse']]} x={360} y={900} h={740} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'stern']]} x={1360} y={880} h={740} />
        <Sill x={860} y={800} w={720} he={he} hd={hd} /><T x={1112} y={800 - hd * U - 44} size={52} halo color={BLUE}>{p2(hd).replace('4.50', '4.5')}</T><Fade c={c} from={c.at(1, .1)}><T x={752} y={800 - RE * U - 44} size={64} halo color={RED}>{p1(RE)}</T></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'mix', enter: 'ink', pad: .9, cues: [{ at: { line: 1, f: .22 }, sfx: 'sweep', gain: .5 }, { at: { line: 1, f: .9 }, sfx: 'wood' }],
      lines: { by: 'guess', cases: { low: plane('矮了。只看借钱便宜，忘了股东。'), near: plane('差不多。眼睛有准头。'), high: plane('高了。债主那截，没那么高。') }, fallback: [] },
      scene: c => { const a = c.at(1, .12), b = c.at(1, .38), q = ramp(c.t, a, b, E.lin), X = lerp(330, 1290, q), y = 700, f = c.at(1, .44), jump = c.at(1, .82), j = clamp((c.t - jump) / 1); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.03]]}><Backdrop set="shop" soft={1} />
        <Door x={800} y={y} w={900} top={26} />
        {/* 刨子走到哪，哪一截就平了 */}
        <g>{Array.from({ length: 10 }, (_, i) => { const own = i < 7, k = clamp((X - 350 - i * 90) / 90), h = lerp(own ? RE : RDT, WACC, k); return <g key={i} transform={`translate(${350 + i * 90} 0)`}><path d={`M0 ${y - h * U}l16 -20h90l-16 20Z`} fill={own ? '#c77a5f' : '#6f9fb8'} stroke={C.zhe} strokeWidth="3" /><path d={`M0 ${y - h * U}h90V${y}h-90Z`} fill={own ? RED : BLUE} stroke={C.zhe} strokeWidth="3.5" /><path d={`M28 ${y - h * U + 14}V${y - 12}M62 ${y - h * U + 10}V${y - 14}`} stroke="#2b170c" strokeWidth="2.5" opacity=".3" /></g> })}</g>
        {q > 0 && q < 1 && <g transform={`translate(${X} ${y - WACC * U - 22})`}><path d="M-84 0H84V-44H-84Z" fill="#c9a05a" stroke={C.zhe} strokeWidth="4" /><path d="M-20 -44L-4 -92L26 -84L14 -44Z" fill="#7b4a28" stroke={C.zhe} strokeWidth="4" />{[0, 1, 2].map(i => <path key={i} d={`M${-20 - i * 34} ${-50 - i * 30 - (c.t * 60 + i * 17) % 40}q-26 -16 -12 -34q20 -12 22 8`} fill="none" stroke="#e7c58d" strokeWidth="7" strokeLinecap="round" />)}</g>}
        <Fade c={c} from={b}><T x={1140} y={y - WACC * U - 40} size={76} halo color={C.zhusha}>{p2(WACC)}</T></Fade>
        {/* 作坊跳一跳，差一截 */}
        {j > 0 && <g transform={`translate(${620} ${y - FORGE * U * Math.sin(Math.min(1, j * 1.15) * Math.PI) ** .7 + 6})`}><path d="M-64 -52L0 -96L64 -52V0H-64Z" fill="#d9b06a" stroke={C.zhe} strokeWidth="5" /><T x={0} y={-14} size={36}>作坊</T></g>}
        <Fade c={c} from={jump + .3}><path d={`M480 ${y - FORGE * U}H760`} stroke="#fff3c4" strokeWidth="6" strokeDasharray="14 10" /><T x={440} y={y - FORGE * U + 14} size={44} halo>6%</T></Fade>
        <Fade c={c} from={f - .3}><path d="M40 64H1560V226H40Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" /></Fade><Formula c={c} at={f} x={800} y={145} size={54} tex={String.raw`\k{e}{70\%\times 9.7\%}+\k{d}{30\%\times 4.5\%\times(1-25\%)}\approx\k{w}{7.80\%}`} parts={{ e: { at: f, color: RED }, d: { at: f + .3, color: BLUE }, w: { at: f + .7, color: C.zhusha } }} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'all', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .55 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .8 }, sfx: 'wood' }],
      lines: [
        { who: 'aman', text: '那这作坊，我全用借的！门槛不就只剩三厘四？', style: 'sly, very pleased with herself' },
        { who: 'laozhou', text: '这回借满了，下回谁还肯借？借钱的本事，是全铺子攒下的。门槛，还得按三七开。', style: 'seeing through it' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .5), c.at(0, .72)), b = ramp(c.t, c.at(1, .72), c.at(1, .92)), y = 700, h = lerp(lerp(WACC, RDT, a), WACC, b), u = 40; return <Cam c={c} path={[[0, 760, 450, 1.03], [c.at(1), 800, 450, 1], [c.dur, 820, 450, 1.05]]}><Backdrop set="shop" soft={.8} dim={.05} />
        <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1, .3), 'doubt'], [c.at(1, .85), 'regret']]} x={250} y={900} h={740} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'wait']]} x={1370} y={900} h={720} shadow={false} />
        {Array.from({ length: 10 }, (_, i) => { const own = i < 7, red = own ? 1 - a + b : 0; return <g key={i} transform={`translate(${520 + i * 58} 0)`}><path d={`M0 ${y - h * u}l12 -16h58l-12 16Z`} fill="#c7a07a" stroke={C.zhe} strokeWidth="3" /><path d={`M0 ${y - h * u}h58V${y}h-58Z`} fill={BLUE} stroke={C.zhe} strokeWidth="3.5" />{red > 0 && <path d={`M0 ${y - h * u}h58V${y}h-58Z`} fill={RED} opacity={clamp(red)} stroke={C.zhe} strokeWidth="3.5" />}</g> })}
        <T x={810} y={y - h * u - 44} size={76} halo color={C.zhusha}>{p1(h)}</T><T x={810} y={150} size={52} halo>{b > .5 || a < .5 ? '七成股东，三成借' : '全是借的？'}</T></Cam> },
    },
    {
      kind: 'choose', id: 'let', auto: 'sea',
      lines: [
        { who: 'aman', text: '懂了！往后谁来，都拿它量！', style: 'overconfident' },
        { who: 'laozhou', text: '正好来了两桩。染坊稳当，挣七厘。远航冒险，挣一成。', style: 'setting a trap' },
      ],
      prompt: '门槛 7.8%。放谁进来？',
      options: [{ id: 'dye', text: '染坊，稳当，挣 7%' }, { id: 'sea', text: '远航，冒险，挣 10%' }],
      scene: c => { const v = String(c.vars.let), y = 700, o = (id: string) => v && v !== id ? .4 : 1; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="market" soft={.7} />
        <g opacity={o('dye')}><Post x={470} y={y} r={DYE.r} color={C.shiqing} /><Deal c={c} kind="dye" x={470} y={y - DYE.r * U} k={1.05} /><T x={470} y={y - 60} size={64} color="#f6e6c8">7%</T></g>
        <g opacity={o('sea')}><Post x={1130} y={y} r={SEA.r} color={C.zhusha} /><Deal c={c} kind="sea" x={1130} y={y - SEA.r * U} k={1.15} /><T x={1130} y={y - 60} size={64} color="#f6e6c8">10%</T></g>
        <Mark x0={600} x1={1000} y={y - WACC * U} label="门槛 7.8%" /><path d={`M200 ${y - WACC * U}h140M1260 ${y - WACC * U}h140`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="18 12" /></Cam> },
    },
    {
      kind: 'shot', id: 'years', enter: 'scroll', pad: .8, cues: v => v.let === 'sea' ? [{ at: { line: 0, f: .75 }, sfx: 'wood' }] : [{ at: { line: 0, f: .1 }, sfx: 'pluck' }],
      lines: { by: 'let', cases: {
        sea: [{ who: 'narrator', text: '都拿一道门槛量，稳当的全挡在外头，冒险的全放了进来。铺子，一年比一年晃。' }, { who: 'aman', text: '扶住！扶住！', style: 'panicking, off balance' }],
        dye: [{ who: 'laozhou', text: '好眼力。它稳当，股东要的本来就少，门槛就该矮。' }, { who: 'aman', text: '照老门槛，它还进不来呢。', style: 'realizing' }],
      }, fallback: [] },
      scene: c => <Years c={c} />,
    },
    {
      kind: 'shot', id: 'own', enter: 'fade', pad: .8, cues: [{ at: { line: 0, f: .5 }, sfx: 'wood' }, { at: { line: 0, f: .8 }, sfx: 'wood' }],
      lines: [{ who: 'laozhou', text: '买卖多险，门槛就多高。比方说，染坊只要五厘，它过了。远航得要一成四，它没过。', style: 'laying down two planks' }, { who: 'aman', text: '一桩买卖，一道门槛！', style: 'it clicks' }],
      scene: c => { const y = 760, u = 32, a = ramp(c.t, c.at(0, .4), c.at(0, .52)), b = ramp(c.t, c.at(0, .7), c.at(0, .84)), one = (x: number, d: typeof DYE, kind: 'dye' | 'sea', q: number, col: string) => { const pass = d.r >= d.need, need = lerp(WACC, d.need, q); return <g key={kind}><Post x={x + 130} y={y} r={d.r} u={u} color={col} w={210} /><Deal c={c} kind={kind} x={x + 130} y={y - d.r * u} /><T x={x + 130} y={y - 50} size={58} color="#f6e6c8">{`${d.r}%`}</T><Sill x={x - 120} y={y} w={200} he={need} hd={need} u={u} plain /><T x={x - 120} y={y - need * u - 44} size={56} halo color={C.zhusha}>{q > .98 ? `${d.need}%` : p1(need)}</T>{q > .98 && <T x={x + 130} y={y - d.r * u - (kind === 'dye' ? 222 : 226)} size={72} halo color={pass ? C.shilv : C.zhusha}>{pass ? '过' : '不过'}</T>}</g> }
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.03]]}><Backdrop set="study" soft={1} />{one(420, DYE, 'dye', a, C.shiqing)}{one(1150, SEA, 'sea', b, C.zhusha)}</Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'cut', pad: 1.6, cues: [{ at: { line: 1, dt: -.05 }, sfx: 'wood', gain: .9 }],
      lines: [
        { who: 'aman', text: '记住了！先看清楚，再抬脚……', style: 'smug, stepping carefully' },
        { who: 'aman', text: '哎哟！', style: 'tripping again, outraged yelp' },
        { who: 'laozhou', text: '……那是另一道。', style: 'sighing, amused' },
      ],
      scene: c => { const t1 = c.at(0, .55), hit = c.at(1) - .1, fall = ramp(c.t, hit, hit + .4, E.in), hop = pulse(c.t, t1 - .45, .9), x = track(c.t, [[0, 120], [t1 - .4, 290, E.io], [t1 + .5, 500, E.lin], [hit, 640, E.lin], [hit + .4, 735, E.out]]); return <Cam c={c} path={[[0, 740, 450, 1.08], [hit, 760, 460, 1.1], [hit + .4, 860, 500, 1.22, E.out], [c.at(2), 860, 500, 1.22], [c.at(2) + .6, 830, 470, 1.04]]}><Backdrop set="shop" />
        <Bar3 x={370} y={808} h={80} /><Bar3 x={725} y={808} h={52} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [hit + .3, 'laugh']]} x={1420} y={800} h={560} />
        <Actor c={c} who="aman" pose={[[0, 'point'], [t1 + .6, 'proud'], [hit, 'shock']]} x={x} y={806 - hop * 96 - Math.sin(fall * Math.PI) * 60} h={600} tilt={fall * 58} shadow={fall < .5 && hop < .1} />
      </Cam> },
    },
  ],
}
/** 放远航：铺子里塞进大船，越晃越凶；放染坊：门口挂满布 */
function Years({ c }: { c: FrameCtx }): ReactNode {
  if (c.vars.let === 'dye') return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 760, 440, 1.14]]}><Backdrop set="shop" /><Vat x={760} y={800} k={1.5} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(0, .5), 'wait']]} x={1130} y={850} h={660} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'point']]} x={400} y={850} h={660} /></Cam>
  const amp = track(c.t, [[c.at(0, .5), 0], [c.at(1), 4.6, E.in], [c.dur, 6]]), rot = Math.sin(c.t * 3.1) * amp
  return <Cam c={c} path={[[0, 800, 450, 1.06]]}><g transform={`rotate(${rot} 800 900) translate(${rot * 9} 0)`}><Backdrop set="shop" /><Prop name="ship" x={1030} y={815} w={640} rot={-rot * 1.8} />
      <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .8), 'shock']]} x={640 + rot * 16} y={856} h={600} tilt={-rot * 2} /></g>
    <Fade c={c} from={.2}><Vat x={210} y={815} k={1.15} sad /><Tag x={214} y={540} size={42}>7%，没过</Tag></Fade></Cam>
}
export default film

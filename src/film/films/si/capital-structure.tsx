import { Actor, Backdrop, BigNum, Boat, C, Cam, E, Fade, Formula, Prop, T, clamp, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文的表，单位是万元：不借钱值 10，税率 25%，一旦摔下来赔 4；借 2、4、6、8 万，一百种年景里摔 1、5、20、45 种
const V0 = 10, STEP = 2, TAX = .25, LOSS = 4, FALL = [0, 1, 5, 20, 45]
const gain = (n: number) => TAX * STEP * n, risk = (n: number) => FALL[n] / 100 * LOSS, value = (n: number) => V0 + gain(n) - risk(n) // 10、10.46、10.8、10.7、10.2
const wan = (v: number) => +v.toFixed(2) + ''

/* —— 一百根线：一根是一种年景，歪过红线就摔。摞得越高，线散得越开 —— */
const EDGE = 20, Z = Array.from({ length: 100 }, (_, i) => { const u = (i + .8) / 100.6; return Math.log(u / (1 - u)) }), AZ = Z.map(Math.abs).sort((a, b) => b - a)
const cutAt = (k: number) => k <= 0 ? AZ[0] * 1.12 : k >= 100 ? 0 : (AZ[k - 1] + AZ[k]) / 2
/** 让正好 k 根过线，要散开多大（度） */
const spread = (k: number) => { const a = Math.floor(k), f = k - a; return EDGE / lerp(cutAt(a), cutAt(Math.min(99, a + 1)), f) }
const bend = (d: number) => 74 * Math.tanh(d / 74)
function Fan({ x, y, k, len = 520, show = 1, edge = 1 }: { x: number; y: number; k: number; len?: number; show?: number; edge?: number }) {
  const s = spread(k), end = (d: number, l: number) => { const a = d * Math.PI / 180; return `${(x + Math.sin(a) * l).toFixed(1)} ${(y - Math.cos(a) * l).toFixed(1)}` }
  return <g strokeLinecap="round">{edge > 0 && <g opacity={edge}><path d={`M${x} ${y}L${end(-bend(EDGE), len * 1.07)}M${x} ${y}L${end(bend(EDGE), len * 1.07)}`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="20 14" /></g>}
    {Z.map((z, i) => { const o = clamp(show * 100 - (i * 37 % 100)), out = Math.abs(z) * s > EDGE; return o > 0 && <path key={i} d={`M${x} ${y}L${end(bend(z * s), len * (.94 + .06 * hash(i)))}`} stroke={out ? C.zhusha : C.touqing} strokeWidth={out ? 5 : 2.6} opacity={o * (out ? .95 : .5)} /> })}</g>
}
const BH = 92
const Bench = ({ y, w = 250 }: { y: number; w?: number }) => <g stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d={`M${-w * .34} ${y - BH + 20}L${-w * .46} ${y}h22L${-w * .24} ${y - BH + 20}ZM${w * .34} ${y - BH + 20}L${w * .46} ${y}h-22L${w * .24} ${y - BH + 20}Z`} fill="#7b4a28" /><path d={`M${-w * .36} ${y - 40}H${w * .36}v12H${-w * .36}Z`} fill="#6b3a20" /><path d={`M${-w / 2} ${y - BH}H${w / 2}V${y - BH + 24}H${-w / 2}Z`} fill="#b57a45" /><path d={`M${-w / 2 + 14} ${y - BH + 9}H${w / 2 - 40}`} stroke="#8a5a2c" strokeWidth="2.5" /></g>
/** 摞起来的凳子，上面站着人。n 可以带小数：最上面那张正在放上去 */
function Tower({ c, x, y, n, who = 'aman', pose, h = 230, calm = 1, tilt = 0 }: { c: FrameCtx; x: number; y: number; n: number; who?: 'aman' | 'husan' | null; pose?: string; h?: number; calm?: number; tilt?: number }) {
  const k = Math.ceil(n - 1e-6), f = n - (k - 1), amp = n > .01 ? spread(track(n, [[0, 0], [1, 1], [2, 5], [3, 20], [4, 45]], E.lin)) * .62 : 0, rot = (Math.sin(c.t * 2.3) * .7 + Math.sin(c.t * 3.7 + 1) * .3) * amp * calm + tilt, top = y - Math.max(0, n) * BH
  return <g transform={`rotate(${rot} ${x} ${y})`}><g transform={`translate(${x} 0)`}>{Array.from({ length: k }, (_, i) => <g key={i} transform={`translate(${(hash(i, 4) - .5) * 16 + (i === k - 1 ? (1 - f) * 160 : 0)} ${i === k - 1 ? -(1 - f) * 60 : 0})`}><Bench y={y - i * BH} /></g>)}</g>
    {who && <Actor c={c} who={who} pose={(pose ?? (who === 'aman' ? 'proud' : 'hype')) as never} x={x} y={top + 4} h={h} shadow={false} />}</g>
}
/** 左边一串串省下的税，右边平摊下来的赔。同一把尺子：一张凳子高是五千 */
function Books({ x, y, n, cost = true }: { x: number; y: number; n: number; cost?: boolean }) {
  const g = n * BH, q = track(n, [[0, 0], [1, 1], [2, 5], [3, 20], [4, 45]], E.lin) / 100 * LOSS / (TAX * STEP) * BH
  return <g><path d={`M${x - 90} ${y}H${x + (cost ? 250 : 90)}`} stroke={C.zhe} strokeWidth="5" />{Array.from({ length: 4 }, (_, i) => { const o = clamp(n - i); return <g key={i} opacity={.2 + .8 * o}>{[-34, 0, 34].map(d => <Prop key={d} name="string" x={x + d} y={y - i * BH} h={BH - 3} />)}</g> })}
    {cost && <path d={`M${x + 112} ${y}V${y - q}h96V${y}Z`} fill={C.zhusha} stroke={C.zhe} strokeWidth="4" />}
    <T x={x} y={y - Math.max(g, 0) - 24} size={40} halo color={C.shilv}>{`+${wan(gain(1) * n)} 万`}</T>{cost && <T x={x + 160} y={y - q - 24} size={40} halo color={C.zhusha}>{`−${wan(q / BH * .5)} 万`}</T>}</g>
}

const wob: Line = { who: 'aman', text: '哎，哎！怎么晃起来了？！', style: 'wobbling, alarmed' }
const more: Line = { who: 'narrator', text: '二十种。从两张到三张，只添一张凳子，会摔的年景，从五种变成二十种。' }
const film: Film = {
  id: 'capital-structure', title: '再摞一张', music: 'xing',
  logline: '借钱能省税，那就多借点？阿满把凳子一张张往上摞，铺子还没倒，麻烦先上门了。',
  poster: { beat: 'wobble', t: 2.4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .5 }],
      lines: [
        { who: 'azhou', text: '竹料到了！先给钱，再卸船。', style: 'loud, blocking the way' },
        { who: 'aman', text: '往常不都是月底结？', style: 'puzzled' },
        { who: 'azhou', text: '听说你又借钱了。万一倒了，我找谁要去？', style: 'embarrassed but firm' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.08], [c.at(2) + .5, 960, 420, 1.3]]}><Backdrop set="market" />
        <Boat c={c} kind="boat" x={960} y={560} w={300} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'doubt'], [c.at(2, .5), 'shock']]} x={500} y={850} h={660} />
        <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(2) - .1, 'oops']]} face="L" x={1130} y={850} h={660} /></Cam>,
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', cues: [{ at: { line: 1, f: .8 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '铺子没倒，麻烦先上门了。', style: 'dry' },
        { who: 'aman', text: '可借钱省税呀！每借两万，省下的税，折到今天，值五千！', style: 'defending herself, counting' },
      ],
      scene: c => <Cam c={c} path={[[0, 930, 430, 1.2], [c.at(1) - .1, 930, 430, 1.22], [c.at(1) + .5, 720, 430, 1.1]]}><Backdrop set="study" soft={.7} />
        <Actor c={c} who="aman" pose={[[0, 'regret'], [c.at(1) - .1, 'point']]} x={440} y={1140} h={940} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1, .5), 'write']]} x={1200} y={1140} h={940} shadow={false} />
        <Fade c={c} from={c.at(1, .35)}><T x={860} y={190} size={48} halo>借 2 万 × 税率 25%</T></Fade><Fade c={c} from={c.at(1, .8)}><T x={860} y={290} size={88} halo color={C.shilv}>+5,000 元</T></Fade></Cam>,
    },
    {
      kind: 'shot', id: 'stack', enter: 'scroll', pad: .7, cues: [{ at: { line: 0, f: .32 }, sfx: 'wood' }, { at: { line: 0, f: .55 }, sfx: 'wood' }],
      lines: [{ who: 'narrator', text: '借钱，好比摞凳子。借两万，摞一张。每高一张，就多够着一串省下的税。' }],
      scene: c => { const n = track(c.t, [[c.at(0, .28), 0], [c.at(0, .42), 1, E.back], [c.at(0, .6), 1], [c.at(0, .74), 2, E.back]]); return <Cam c={c} path={[[0, 760, 520, 1.3], [c.dur, 760, 490, 1.2]]}><Backdrop set="shop" soft={.3} dim={.12} /><Tower c={c} x={620} y={760} n={n} h={330} pose={n < 1.9 ? 'think' : 'proud'} />
        <Books x={930} y={760} n={n} cost={false} /></Cam> },
    },
    {
      kind: 'choose', id: 'more', auto: 'more',
      lines: [{ who: 'laozhou', text: '借了四万，摞了两张。还往上摞吗？', style: 'neutral' }],
      prompt: '已经借了 4 万。再摞一张？',
      options: [{ id: 'more', text: '再借 2 万，再摞一张' }, { id: 'stop', text: '就停在这儿' }],
      scene: c => { const v = c.vars.more; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="shop" soft={.6} dim={.12} /><Tower c={c} x={760} y={700} n={2} h={300} />{v !== 'stop' && <g transform={`translate(${v === 'more' ? 1010 : 1160} ${v === 'more' ? 560 + sway(c.t, 6, 1.2) : 700})`}><Bench y={0} /></g>}<Actor c={c} who="husan" pose={v === 'stop' ? 'smug' : 'hype'} x={1390} y={1010} h={760} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'wobble', enter: 'cut', pad: 1.1, cues: [{ at: .25, sfx: 'wood' }, { at: { line: 1, dt: 0 }, sfx: 'whoosh', gain: .5 }],
      lines: { by: 'more', cases: { more: [{ who: 'aman', text: '再来一张！', style: 'bold' }, wob], stop: [{ who: 'husan', text: '胆小！看我替你摞！', style: 'cocky' }, { who: 'husan', text: '哎，哎！怎么晃起来了？！', style: 'wobbling, terrified' }] }, fallback: [] },
      scene: c => { const hu = c.vars.more === 'stop', w = c.at(1) - .1; return <Cam c={c} path={[[0, 760, 450, 1.05], [w, 760, 420, 1.1], [w + .5, 760, 380, 1.32]]}><Backdrop set="shop" soft={.5} dim={.1} /><Tower c={c} x={760} y={790} n={2 + ramp(c.t, .1, .6, E.back)} who={hu ? 'husan' : 'aman'} pose={hu ? (c.t > w ? 'panic' : 'smug') : c.t > w ? 'shock' : 'cheer'} h={300} calm={lerp(.3, 1.25, ramp(c.t, w - .3, w + .5))} />
        {hu && <Actor c={c} who="aman" pose="doubt" x={300} y={850} h={560} />}{!hu && <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [w, 'wait']]} x={1270} y={850} h={560} />}</Cam> },
    },
    {
      kind: 'guess', id: 'falls', min: 0, max: 60, step: 1, start: 5, auto: 10, truth: FALL[3], show: '{} 种',
      lines: [{ who: 'narrator', text: '一根线，是一种年景。过了红线，就摔。两张凳子，一百种里摔五种。三张呢？' }],
      prompt: '三张凳子，一百种年景里会摔几种？',
      scene: c => { const v = +c.vars.falls, live = c.t > c.at(0, 1); return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="silk" /><Fan x={620} y={700} k={live ? v : 5} show={ramp(c.t, .2, c.at(0, .3), E.lin)} edge={ramp(c.t, c.at(0, .34), c.at(0, .45))} len={560} />
        <Tower c={c} x={620} y={700} n={2 + (live ? ramp(c.t, c.at(0, 1), c.at(0, 1) + .4, E.back) : 0)} h={210} calm={.5} /><T x={1290} y={250} size={46} halo>会摔</T><BigNum v={live ? v : 5} x={1290} y={380} size={130} unit="种" color={C.zhusha} /><T x={1290} y={450} size={40} halo>一共 100 种</T></Cam> },
    },
    {
      kind: 'shot', id: 'fan', enter: 'cut', pad: .7, cues: [{ at: { line: 1, dt: 0 }, sfx: 'drum' }],
      lines: { by: 'falls', cases: { low: [{ who: 'laozhou', text: '你也小看它了。', style: 'knowing' }, more], near: [{ who: 'laozhou', text: '手挺准，练过的？', style: 'impressed' }, more], high: [{ who: 'laozhou', text: '没那么吓人，也够呛。', style: 'wry' }, more] }, fallback: [] },
      scene: c => { const k = track(c.t, [[0, +c.vars.falls], [c.at(1) - .2, +c.vars.falls], [c.at(1) + .4, 20], [c.at(1, .42), 20], [c.at(1, .55), 5], [c.at(1, .74), 5], [c.at(1, .95), 20]]), n = c.t > c.at(1, .48) && c.t < c.at(1, .8) ? 2 : 3; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 760, 440, 1.05]]}><Backdrop set="silk" /><Fan x={620} y={780} k={k} len={620} />
        <Tower c={c} x={620} y={780} n={n} h={230} calm={.8} pose={n === 3 ? 'shock' : 'proud'} /><T x={1290} y={300} size={46} halo>会摔</T><BigNum v={Math.round(k)} x={1290} y={440} size={150} unit="种" color={C.zhusha} /></Cam> },
    },
    {
      kind: 'shot', id: 'margin', enter: 'fade', pad: .8, cues: [{ at: { line: 0, f: .5 }, sfx: 'drop' }, { at: { line: 1, f: .8 }, sfx: 'coins', gain: .4 }],
      lines: [
        { who: 'laozhou', text: '摔一回，赔四万。多摔十五种，平摊下来，多赔六千。', style: 'working it out' },
        { who: 'laozhou', text: '省下的税呢，才多五千。', style: 'dry finish' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .55), c.at(0, .95)), b = ramp(c.t, c.at(1, .3), c.at(1, .9)), y = 640, u = 50, dr = (risk(3) - risk(2)) * 10, dg = (gain(3) - gain(2)) * 10; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 760, 450, 1.07]]}><Backdrop set="study" soft={1} dim={.05} />
        <path d={`M250 ${y}H900`} stroke={C.zhe} strokeWidth="6" />{a > 0 && <path d={`M610 ${y}V${y - dr * u * a}h150V${y}Z`} fill={C.zhusha} stroke={C.zhe} strokeWidth="5" />}{b > 0 && [0, 1, 2].map(i => <g key={i} opacity={b}><Prop name="string" x={396 + i * 56} y={y} h={dg * u} /></g>)}
        <Fade c={c} from={c.at(0, .8)}><T x={685} y={y - dr * u - 30} size={60} halo color={C.zhusha}>+6,000</T></Fade><Fade c={c} from={c.at(1, .6)}><T x={452} y={y - dg * u - 30} size={60} halo color={C.shilv}>+5,000</T></Fade>
        <T x={452} y={y + 58} size={42} halo>多省的税</T><T x={685} y={y + 58} size={42} halo>多赔的钱</T>
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'wait']]} x={1240} y={1150} h={940} shadow={false} />
        <Fade c={c} from={0}><path d="M230 70H970V210H230Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" /></Fade><Formula c={c} at={c.at(0, .3)} x={600} y={140} size={60} tex={String.raw`\k{p}{15\%}\times\k{l}{40{,}000}=\k{r}{6{,}000}`} parts={{ l: { at: c.at(0, .1) }, p: { at: c.at(0, .5), color: C.zhusha }, r: { at: c.at(0, .85), color: C.zhusha } }} /></Cam> },
    },
    {
      kind: 'dial', id: 'debt', min: 0, max: 8, step: 2, start: 8, auto: 4, show: '借 {} 万', bands: [{ max: 2, id: 'low' }, { max: 4, id: 'best' }, { max: 8, id: 'high' }],
      lines: [{ who: 'aman', text: '那到底摞几张，铺子最值钱？', style: 'exasperated' }],
      prompt: '借多少，铺子最值钱？',
      scene: c => { const n = +c.vars.debt / STEP; return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="silk" /><Fan x={430} y={700} k={FALL[n]} len={600} /><Tower c={c} x={430} y={700} n={n} h={210} calm={.8} pose={n > 2 ? 'shock' : 'proud'} /><Books x={890} y={690} n={n} />
        <T x={1370} y={200} size={46} halo>铺子值</T><BigNum v={value(n)} x={1370} y={330} size={128} fmt={wan} unit="万" color={n === 2 ? C.shilv : C.mo} /><T x={1370} y={430} size={40} halo>{`一百种摔 ${FALL[n]} 种`}</T><T x={1370} y={540} size={36} halo>假设税率 25%</T><T x={1370} y={592} size={36} halo>摔一回赔 4 万</T></Cam> },
    },
    {
      kind: 'shot', id: 'settle', enter: 'cut', cues: v => v['debt.band'] === 'high' ? [{ at: .5, sfx: 'drum' }] : [{ at: { line: 0, f: .8 }, sfx: 'stamp' }],
      lines: { by: 'debt', cases: {
        low: [{ who: 'azhou', text: '就这么点儿债？稳当！月底结！', style: 'relaxed, generous' }, { who: 'laozhou', text: '稳是稳。省税的钱，白搁着没拿。', style: 'mild regret' }],
        best: [{ who: 'azhou', text: '才四万？那行，月底结！', style: 'relaxed, generous' }, { who: 'aman', text: '值十万八，就停这儿！', style: 'pleased' }],
        high: [{ who: 'aman', text: '再来！再……哎哟喂！', style: 'crashing down' }, { who: 'azhou', text: '摞这么高？还是先给钱吧。', style: 'wincing' }],
      }, fallback: [] },
      scene: c => { const b = c.vars['debt.band'], n = +c.vars.debt / STEP, hi = b === 'high', fall = hi ? ramp(c.t, .1, .75, E.in) : 0; return <Cam c={c} path={[[0, 720, 440, 1.04], [c.at(1), 760, 450, 1.04], [c.at(1) + .5, hi ? 960 : 720, 450, 1.16]]}><Backdrop set="market" />
        {hi ? <>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${lerp(560, 330 + i * 130, fall)} ${lerp(790 - i * BH, 770 - (i % 2) * 30, fall)}) rotate(${fall * (i % 2 ? 150 : -40 - i * 25)})`}><Bench y={BH * .5 * fall} /></g>)}<Actor c={c} who="aman" pose="shock" x={lerp(560, 660, fall)} y={lerp(790 - n * BH, 750, fall)} h={420} tilt={fall * 76} shadow={false} /></>
          : <><Tower c={c} x={560} y={795} n={n} h={370} calm={.6} pose={c.t > c.at(1) && b === 'best' ? 'cheer' : 'proud'} />{b === 'low' && <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'sigh']]} face="R" x={230} y={820} h={600} />}</>}
        <Actor c={c} who="azhou" pose={hi ? [[0, 'look'], [.6, 'oops']] : [[0, 'hail'], [c.at(1), 'muse']]} face="L" x={1230} y={820} h={620} /></Cam> },
    },
    {
      kind: 'shot', id: 'others', enter: 'fade', pad: .8, cues: [{ at: { line: 1, f: .45 }, sfx: 'wood', gain: .6 }, { at: { line: 1, f: .8 }, sfx: 'water', gain: .6 }],
      lines: [
        { who: 'aman', text: '那别家呢？也都摞两张？', style: 'curious' },
        { who: 'laozhou', text: '那得看做什么买卖。井边卖水的，天天有人来，能多摞一张。出海的，一阵风就翻，一张都嫌多。', style: 'pointing one way, then the other' },
        { who: 'aman', text: '咱们卖伞的，得看天。', style: 'deadpan' },
      ],
      scene: c => { const a = ramp(c.t, c.at(1, .32), c.at(1, .48), E.back), b = ramp(c.t, c.at(1, .62), c.at(1, .72)), y = 690, w = Math.sin(c.t * 2.6) * 11 * b, last = c.at(2) - .15; return c.t > last ? <Cam c={c} path={[[last, 800, 430, 1.1], [c.dur, 800, 420, 1.18]]}><Backdrop set="shop" soft={.4} /><Actor c={c} who="aman" pose="proud" x={800} y={1060} h={860} shadow={false} /></Cam>
        : <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="market" soft={.7} dim={.1} />
          <g transform={`translate(420 0)`}>{[0, 1].map(i => <Bench key={i} y={y - i * BH} w={280} />)}{a > 0 && <g transform={`translate(${(1 - a) * 160} ${-(1 - a) * 60})`}><Bench y={y - 2 * BH} w={280} /></g>}<g transform={`translate(0 ${y - lerp(2, 3, a) * BH})`} stroke={C.zhe} strokeWidth="5" strokeLinejoin="round"><path d="M-78 0L-90 -110H90L78 0Z" fill="#9aa392" /><path d="M-84 -56H84M-30 -110V-56M34 -56V0" fill="none" strokeWidth="3" /><ellipse cx="0" cy="-110" rx="90" ry="20" fill="#3f8f8a" /><path d="M-70 -112V-222H70V-112M-86 -222H86" fill="none" stroke="#6b3a20" strokeWidth="14" /><path d="M0 -222V-150M-22 -150H22L16 -116H-16Z" fill="#b57a45" /></g></g>
          <g transform={`rotate(${w} 1180 ${y})`}><g transform="translate(1180 0)"><Bench y={y} w={280} /></g><Boat c={c} kind="ship" x={1180} y={y - BH + 8} w={360} wake={false} /></g>
          <T x={420} y={130} size={52} halo>井边卖水</T><Fade c={c} from={c.at(1, .55)}><T x={1180} y={130} size={52} halo>出海远航</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.5, cues: [{ at: { line: 0, f: 1, dt: .3 }, sfx: 'pluck' }],
      lines: [{ who: 'narrator', text: '省下的税，看得见。添上的险，看不见。要是再借一笔，险比税添得多，就该停手了。' }],
      scene: c => { const s = ramp(c.t, c.at(0, .28), c.at(0, .52), E.lin); return <Cam c={c} path={[[0, 800, 480, 1.16], [c.at(0, .3), 800, 470, 1.12], [c.dur, 800, 440, 1]]}><Backdrop set="river" dim={.1} /><Fan x={800} y={800} k={5} len={640} show={s} edge={0} /><Tower c={c} x={800} y={800} n={2} h={300} calm={.6} />
        <g opacity={1 - ramp(c.t, c.at(0, .3), c.at(0, .5)) * .55}>{[0, 1].map(i => [-34, 0, 34].map(d => <Prop key={i + '_' + d} name="string" x={1060 + d} y={800 - i * BH} h={BH - 3} />))}</g></Cam> },
    },
  ],
}

export default film

import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Clip, Coin, E, Fade, Formula, Pile, Prop, Ring, Shadow, Slip, Stack, Stroke, T, Tag, Umbrella, clamp, fmt, hash, lerp, onScene, pulse, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Plaques, Rain, You } from './_yan.tsx'

// 满记一股今天 100，一年后不是 120 就是 90；行权价 100；借钱年利 5%，一年一算。一枚铜钱是 1 元
const S = 100, U = 120, D = 90, K = 100, R = .05, CUT = 6
const Vu = Math.max(U - K, 0), Vd = Math.max(D - K, 0), DELTA = (Vu - Vd) / (U - D), BEST = DELTA * CUT // 2/3 股，六份里的四份
const debt = (n: number) => D * n / CUT                       // 旱年卖掉股票，正好还清
const left = (n: number, s: number) => s * n / CUT - debt(n)  // 还完债还剩多少
const STOCK = S * DELTA, LOAN = debt(BEST) / (1 + R), PRICE = STOCK - LOAN // 66.67 − 57.14 = 9.52
const naive = (p: number) => Vu * p / 10                      // 照「几成把握」出的价
const HUSAN = 9, AZHOU = 3, ASK = naive(HUSAN)

/** 两种天。p 是雨年占几成：雨线推到哪，哪边就有多宽 */
function Worlds({ c, p, children, bare, soft = 0 }: { c: FrameCtx; p: number; children?: ReactNode; bare?: boolean; soft?: number }) {
  const X = 1600 * p, id = useId(), edge = Array.from({ length: 19 }, (_, i) => [X + Math.sin(i * 1.3 + c.t * 1.6) * 7, i * 50] as const)
  return <g><g data-loose=""><Clip x={X} y={0} w={1600 - X} h={900}><Backdrop set="shop" soft={soft} shade="#e8a23c" dim={.2} /><radialGradient id={id}><stop offset="0" stopColor="#fff3c4" /><stop offset=".3" stopColor="#f7cf6a" stopOpacity=".8" /><stop offset="1" stopColor="#f0b040" stopOpacity="0" /></radialGradient><circle cx="1490" cy="70" r="250" fill={`url(#${id})`} /></Clip>
    <Clip x={0} y={0} w={X} h={900}><Backdrop set="shop" soft={soft} dim={.46} shade="#12324a" /><Rain t={c.t} n={80} slant={.12} o={1.2} x={0} w={1720} /></Clip></g>
    <Stroke pts={edge} w={20} color="#dfe9e2" taper={0} o={.85} /><Stroke pts={edge} w={7} color={C.shiqing} taper={0} />
    {!bare && <Sky p={p} />}{children}</g>
}
/** 两边的天各叫什么、股价多少 */
const Sky = ({ p, y = 0 }: { p: number; y?: number }) => <>{([['雨年', U, Math.max(78, 800 * p)], ['旱年', D, Math.min(1522, 800 + 800 * p)]] as const).map(([a, v, x]) => <g key={a}><T x={x} y={92 + y} size={44} halo>{a}</T><T x={x} y={178 + y} size={clamp(1600 * (v > S ? p : 1 - p) * .36, 56, 84)} halo color={v > S ? C.zhusha : C.shiqing}>{v}</T></g>)}</>

/** 开着盖的匣子，里头 n 枚钱 */
function Box({ x, y, w = 230, n, label, num = true, o }: { x: number; y: number; w?: number; n: number; label?: string; num?: boolean; o?: number }) {
  const id = useId(), h = w * 390 / 344, l = x - w / 2, t = y - h
  return <g opacity={o}><Shadow x={x} y={y - 4} rx={w * .5} /><Prop name="chest" x={x} y={y} w={w} />
    <Pile x={x + w * .02} y={t + h * .74} n={n} w={w * .25} per={10} cols={3} />
    <clipPath id={id}><path d={`M${l - 4} ${t + h * .5}L${l + w * .335} ${t + h * .645}L${l + w * 1.01} ${t + h * .535}V${y + 6}H${l - 4}Z`} /></clipPath><g clipPath={`url(#${id})`}><Prop name="chest" x={x} y={y} w={w} /></g>
    {label && <><path d={`M${x - w * .02} ${y - h * .33}h${w * .3}v${h * .27}h${-w * .3}Z`} fill={label === '真' ? C.zhusha : C.shiqing} stroke="#f3dfc0" strokeWidth="3" /><T x={x + w * .13} y={y - h * .13} size={w * .2} color="#f6e6c8">{label}</T></>}
    {num && <T x={x + w * .1} y={t - 14 - Math.max(0, n / 3 - 7) * w * .026} size={64} halo>{fmt(n, 0)}</T>}</g>
}
/** 一股股票，竖着切成六条，拿走 n 条 */
function Share({ x, y, h = 170, n, gap = 1 }: { x: number; y: number; h?: number; n: number; gap?: number }) {
  const w = h * .3, step = w + 8 * gap
  return <g>{Array.from({ length: CUT }, (_, i) => { const on = clamp(n - i), px = x + (i - (CUT - 1) / 2) * step, py = y - on * h * .1; return <g key={i} transform={`translate(${px} ${py}) rotate(${(hash(i, 6) - .5) * 4 * gap})`} opacity={.38 + .62 * on}><path d={`M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}Z`} fill="#f0e0b8" stroke={on > .5 ? C.zhusha : C.zhe} strokeWidth={on > .5 ? 5 : 2.5} /><path d={`M${-w / 2 + 7} ${-h / 2 + 9}H${w / 2 - 7}M${-w / 2 + 7} ${h / 2 - 9}H${w / 2 - 7}`} stroke={C.zheshi} strokeWidth="4" /><T x={0} y={h * .1} size={h * .25} color={on > .5 ? C.zhusha : C.mo2}>{'满记股票一股'[i]}</T></g> })}</g>
}
/** 两个世界，各一对匣子：左真右仿 */
function Pairs({ c, n, sums = 1 }: { c: FrameCtx; n: number; sums?: number }) {
  return <Worlds c={c} p={.5} soft={1}>{([[0, U, Vu], [800, D, Vd]] as const).map(([dx, s, v]) => <g key={s}><Box x={225 + dx} y={690} n={v} label="真" /><Box x={575 + dx} y={690} n={left(n, s)} label="仿" />
    {sums > 0 && <T x={(dx ? 1205 : 395)} y={286} size={42} halo o={sums}>{`股票 ${fmt(s * n / CUT, 0)} − 还债 ${fmt(debt(n), 0)}`}</T>}</g>)}</Worlds>
}

const film: Film = {
  id: 'binomial', title: '冒牌后悔药', music: 'you',
  logline: '一个说值十八，一个说值六块。老周不争，他要造一份假的。',
  poster: { beat: 'worlds', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'row', enter: 'cut', cues: [{ at: { line: 1 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'husan', text: '满记股票的后悔药！十八块一份！', style: 'hawking loudly' },
        { who: 'azhou', text: '抢钱呐？顶多值六块！', style: 'outraged' },
        { who: 'aman', text: '等等，我家的股票，也有后悔药？', style: 'incredulous' },
      ],
      scene: c => <Cam c={c} path={[[0, 1000, 350, 1.3], [c.at(1) - .2, 960, 370, 1.25], [c.at(1) + .6, 800, 450, 1], [c.dur, 800, 450, 1.04]]}>
        <Backdrop set="tea" /><Plaques to="后悔药十八一份" flip={9} />
        <Actor c={c} who="aman" pose="shock" x={[[0, 860], [c.at(2) - .7, 860], [c.at(2) + .3, 790, E.out]]} y={775} h={560} o={ramp(c.t, c.at(1) + .2, c.at(1) + .6)} face="R" />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1) - .05, 'hail']]} x={440} y={862} h={650} /><Actor c={c} who="husan" pose="hype" x={1160} y={862} h={650} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'terms', enter: 'cut', cues: [{ at: .1, sfx: 'page' }],
      lines: [{ who: 'husan', text: '一年后，凭它一百块买一股。不想买，就作废。', style: 'showing off the slip' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 760, 430, 1.1]]}><Backdrop set="tea" soft={1} dim={.3} />
        <Actor c={c} who="husan" pose="whisper" x={1200} y={1240} h={1100} shadow={false} />
        <Slip x={560} y={410} h={720} rot={-3} size={52} cols={[{ text: '后悔药', color: C.zhusha, size: 58 }, '明年今日', '百元买一股', '不买作废']} />
        <Ring x={532} y={330} rx={48} ry={178} p={ramp(c.t, c.at(0, .25), c.at(0, .5))} /><Ring x={446} y={302} rx={48} ry={146} p={ramp(c.t, c.at(0, .68), c.at(0, .9))} color={C.shiqing} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'worlds', enter: 'ink', pad: .9, cues: [{ at: { line: 1 }, sfx: 'water', gain: .6 }, { at: { line: 3, f: .2 }, sfx: 'coins' }],
      lines: [
        { who: 'narrator', text: '满记一股，今天一百块。就当明年，只有两种天。' },
        { who: 'narrator', text: '雨年，伞卖得好，涨到一百二。旱年，跌到九十。' },
        { who: 'narrator', text: '这份药，雨年值二十，旱年一文不值。' },
      ],
      scene: c => { const open = c.at(0, .8), p = lerp(1.02, .5, ramp(c.t, open, open + 1.1)), a = c.at(1, .1), b = c.at(1, .62), z = c.at(2, .3)
        return <Cam c={c} path={[[0, 800, 450, 1.14], [open, 800, 450, 1.1], [open + 1.2, 800, 450, 1]]}>
          {c.t < open ? <Backdrop set="shop" /> : <Worlds c={c} p={p} bare />}
          <Actor c={c} who="aman" pose={[[0, 'think'], [a, 'proud']]} x={[[open, 800], [open + 1.1, 330]]} y={845} h={560} />
          {c.t > open && <Actor c={c} who="aman" pose="regret" face="L" x={[[open, 800], [open + 1.1, 1390]]} y={845} h={560} o={ramp(c.t, open, open + .4)} />}
          <Fade c={c} to={open - .1}><T x={1100} y={600} size={42} halo>满记一股</T><BigNum v={S} x={1100} y={700} size={110} unit="元" /></Fade>
          <Fade c={c} from={a}><T x={600} y={110} size={48} halo>雨年</T></Fade><Fade c={c} from={a + .8} dy={26}><T x={600} y={215} size={104} halo color={C.zhusha}>120</T></Fade>
          <Fade c={c} from={b}><T x={1000} y={110} size={48} halo>旱年</T></Fade><Fade c={c} from={b + .6} dy={-26}><T x={1000} y={215} size={104} halo color={C.shiqing}>90</T></Fade>
          <Fade c={c} from={z - .6}><Box x={620} y={800} w={210} n={Vu * ramp(c.t, z, z + .8)} label="真" /></Fade><Fade c={c} from={c.at(2, .6)}><Box x={985} y={800} w={210} n={Vd} label="真" /></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'bids', enter: 'cut', cues: [{ at: { line: 0, dt: -.1 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, dt: -.1 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'husan', text: '明年九成是雨年！二十块的九成，十八！', style: 'dead certain' },
        { who: 'azhou', text: '我跑船的，看天比你准。三成！只值六块！', style: 'scoffing, chest out' },
      ],
      scene: c => { const t1 = c.at(1), p = track(c.t, [[0, .5], [c.at(0, .3), HUSAN / 10], [t1 - .2, HUSAN / 10], [t1 + .9, AZHOU / 10]]), one = c.t < t1
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.05]]}><Worlds c={c} p={p} bare />
          <Actor c={c} who="husan" pose="hype" x={[[t1 - .1, 1000], [t1 + .8, 1950]]} y={1090} h={960} shadow={false} /><Actor c={c} who="azhou" pose="muse" x={[[t1 - .1, -420], [t1 + .8, 1130]]} y={1110} h={960} shadow={false} />
          <T x={one ? 470 : 590} y={300} size={56} halo o={one ? ramp(c.t, c.at(0, .2), c.at(0, .3)) : ramp(c.t, c.at(1, .5), c.at(1, .6))}>{one ? '九成雨年' : '三成雨年'}</T>
          <BigNum v={naive(one ? HUSAN : AZHOU)} x={one ? 470 : 590} y={460} size={150} unit="元" color={C.zhusha} o={one ? ramp(c.t, c.at(0, .8), c.at(0, .88)) : ramp(c.t, c.at(1, .75), c.at(1, .85))} />
        </Cam> },
    },
    {
      kind: 'dial', id: 'odds', min: 1, max: 9, step: 1, start: 5, auto: 7, show: '{} 成', bands: [{ max: 3, id: 'dry' }, { max: 6, id: 'even' }, { max: 9, id: 'wet' }],
      lines: [{ who: 'narrator', text: '你说呢？明年几成是雨年？' }],
      prompt: '推一推雨线：你觉得几成是雨年？',
      scene: c => { const p = +c.vars.odds, X = (v: number) => 330 + v / Vu * 940, y = 520; return <Worlds c={c} p={p / 10} soft={.8}>
        <path d="M270 262H1330V690H270Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="4" opacity=".96" />
        <T x={800} y={330} size={40}>{`照你的把握：20 元的 ${p} 成`}</T><BigNum v={naive(p)} x={800} y={440} size={104} unit="元" color={C.zhusha} halo={false} />
        <Stroke pts={Array.from({ length: 21 }, (_, i) => [lerp(X(0), X(20), i / 20), y + 20] as const)} w={8} />
        {([[ASK, '胡三'], [naive(AZHOU), '阿舟']] as const).map(([v, s]) => <g key={s}><path d={`M${X(v)} ${y + 2}v36`} stroke={C.mo} strokeWidth="5" /><T x={X(v)} y={y + 84} size={38}>{s}</T><T x={X(v)} y={y + 134} size={44}>{fmt(v, 0)}</T></g>)}
        <You x={X(naive(p))} y={y + 18} size={58} /></Worlds> },
    },
    {
      kind: 'shot', id: 'fake', enter: 'fade', cues: [{ at: { line: 2 }, sfx: 'pluck' }],
      lines: [
        { who: 'laozhou', text: '别吵了。几成是雨年，我不知道。', style: 'calm' },
        { who: 'laozhou', text: '可我能仿一份药，雨年旱年，都跟真的一样。', style: 'sly, savoring it' },
        { who: 'aman', text: '造……造假药？', style: 'scandalized hiss' },
      ],
      scene: c => <Cam c={c} path={[[0, 940, 420, 1.12], [c.at(2) - .2, 960, 410, 1.18], [c.at(2) + .5, 720, 440, 1.02]]}><Backdrop set="study" soft={.5} dim={.15} />
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1), 'write']]} x={1110} y={1190} h={1060} shadow={false} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'shock']]} x={330} y={1210} h={1060} shadow={false} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'recipe', enter: 'scroll', cues: [{ at: { line: 0, f: .4 }, sfx: 'page' }, { at: { line: 0, f: .75 }, sfx: 'coin' }],
      lines: [
        { who: 'laozhou', text: '就两味料：买一点股票，借一点钱。', style: 'like reading a prescription' },
        { who: 'laozhou', text: '旱年，卖掉股票，正好还清债。雨年，还完债，得剩二十。' },
      ],
      scene: c => { const a = c.at(0, .42), b = c.at(0, .72), y1 = c.at(1, .04), y2 = c.at(1, .55)
        return <Cam c={c} path={[[0, 800, 450, 1.06], [c.at(1), 800, 450, 1]]}><Backdrop set="study" dim={.1} />
          <path d="M210 60H1130V560H210Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><path d="M224 74H1116V546H224Z" fill="none" stroke={C.zhusha} strokeWidth="3" opacity=".7" />
          <Fade c={c} from={a}><Share x={425} y={185} h={128} n={3} gap={.4} /><T x={425} y={312} size={42}>买一点股票</T></Fade>
          <Fade c={c} from={b}><T x={665} y={215} size={90}>+</T><Stack x={900} y={248} n={9} w={116} /><T x={900} y={312} size={42}>借一点钱</T></Fade>
          <path d="M270 344H1070" stroke={C.zhe} strokeWidth="3" strokeDasharray="10 9" opacity={ramp(c.t, y1 - .3, y1)} />
          <Fade c={c} from={y1}><T x={300} y={422} size={44} color={C.shiqing} anchor="start">旱年：卖股还债，剩</T><T x={960} y={428} size={72} color={C.shiqing}>0</T></Fade>
          <Fade c={c} from={y2}><T x={300} y={508} size={44} color={C.zhusha} anchor="start">雨年：还完债，还剩</T><T x={960} y={514} size={72} color={C.zhusha}>20</T></Fade>
          <Actor c={c} who="laozhou" pose="write" x={1370} y={1130} h={970} shadow={false} />
        </Cam> },
    },
    {
      kind: 'dial', id: 'cut', min: 1, max: 6, step: 1, start: 1, auto: 4, show: '{} 份', bands: [{ max: 3, id: 'under' }, { max: 4, id: 'hit' }, { max: 6, id: 'over' }],
      lines: [{ who: 'laozhou', text: '一股切成六份。买几份，才配得上？' }],
      prompt: '买几份，两边的「仿」才跟「真」一样多？',
      scene: c => { const n = +c.vars.cut, ok = n === BEST; return <Bench c={c} n={n} ok={ok} /> },
    },
    {
      kind: 'shot', id: 'match', enter: 'cut', cues: [{ at: { line: 0, f: .5 }, sfx: 'stamp' }, { at: { line: 1, f: .45 }, sfx: 'coins', gain: .5 }],
      lines: { by: 'cut', cases: { under: match('还差一点，得四份。'), hit: match('正好，就是四份。'), over: match('过头了，四份就够。') }, fallback: [] },
      scene: c => { const n = lerp(+c.vars.cut, BEST, ramp(c.t, c.at(0, .3), c.at(0, .8))), a = c.at(1, .3), b = c.at(1, .64), z = c.at(2)
        return <Cam c={c} path={[[0, 800, 450, 1], [a - .2, 800, 450, 1], [a + .5, 462, 480, 1.75], [b - .1, 462, 480, 1.75], [b + .6, 1138, 480, 1.75], [z - .3, 1138, 480, 1.75], [z + .4, 800, 450, 1]]}><Bench c={c} n={n} ok={c.t > c.at(0, .8)} />
          {c.t > z && <Actor c={c} who="aman" pose="cheer" x={800} y={1010} h={600} shadow={false} o={ramp(c.t, z, z + .25)} />}</Cam> },
    },
    {
      kind: 'shot', id: 'cost', enter: 'fade', pad: .5, cues: [{ at: { line: 0, f: .5 }, sfx: 'coins' }, { at: { line: 1, f: .4 }, sfx: 'coins', gain: .4 }, { at: { line: 2, f: .5 }, sfx: 'gong', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '今天配一份，股票要六十六块多。' },
        { who: 'laozhou', text: '里头五十七块多，是借来的。明年连本带利，还六十。' },
        { who: 'laozhou', text: '自己只掏，九块五毛二。', style: 'landing it' },
      ],
      scene: c => { const a = c.at(0, .5), b = c.at(1, .1), z = c.at(2, .4), back = c.at(1, .62), go = ramp(c.t, b, b + .9), big = ramp(c.t, z, z + .4)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .9, 680, 520, 1.12]]}><Backdrop set="bank" />
          <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1) - .05, 'invite'], [c.at(1, .6), 'giggle']]} x={1370} y={850} h={640} /><Actor c={c} who="laozhou" pose="abacus" face="R" x={215} y={850} h={640} />
          <Pile x={lerp(760, 960, go)} y={800} n={LOAN * ramp(c.t, a, a + .7)} w={92} per={14} cols={5} /><Pile x={lerp(760, 540, go)} y={800} n={PRICE * ramp(c.t, a, a + .7)} w={92} per={10} cols={1} />
          <T x={760} y={545} size={42} halo o={1 - go}>三分之二股，值</T><BigNum v={STOCK * ramp(c.t, a, a + .7)} x={760} y={640} size={90} fmt={v => fmt(v, 2)} unit="元" o={(1 - go) * ramp(c.t, a - .1, a)} />
          <Fade c={c} from={b + .7}><T x={980} y={520} size={42} halo>借来的</T><T x={980} y={595} size={66} halo>57.14</T></Fade><Fade c={c} from={back} dy={20}><Tag x={980} y={436} size={40} color={C.zheshi}>{`年利 5%，明年还 ${fmt(debt(BEST), 0)}`}</Tag></Fade>
          <Fade c={c} from={z}><T x={540} y={505} size={42} halo>自己掏</T><BigNum v={PRICE} x={540} y={610} size={84 + 16 * big} fmt={v => fmt(v, 2)} unit="元" color={C.zhusha} /></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'nobody', enter: 'ink', pad: 1, cues: [{ at: { line: 0, f: .3 }, sfx: 'sweep', gain: .4 }],
      lines: [
        { who: 'narrator', text: '配这份药，从头到尾，没问过几成是雨年。', rest: .3 },
        { who: 'laozhou', text: '大伙儿的看法，早吵进那一百块的股价里了。', style: 'matter-of-fact' },
      ],
      scene: c => { const t0 = c.at(0), t1 = c.at(1), sky = 1 - ramp(c.t, t1 - .3, t1), you = +c.vars.odds / 10, p = track(c.t, [[t0, .5], [t0 + 1, HUSAN / 10], [t0 + 1.6, HUSAN / 10], [t0 + 2.6, AZHOU / 10], [t0 + 3.2, AZHOU / 10], [t0 + 4.2, you]]), who = c.t < t0 + 1.8 ? '胡三说九成' : c.t < t0 + 3.4 ? '阿舟说三成' : `你说${'零一二三四五六七八九'[+c.vars.odds]}成`
        return <Cam c={c} path={[[0, 800, 450, 1.03], [t0 + 3, 800, 450, 1]]}><Worlds c={c} p={p} soft={.75} bare>{sky > 0 && <g opacity={sky}><Sky p={p} /></g>}</Worlds>
          <Actor c={c} who="husan" pose={[[0, 'hype'], [t0 + 2, 'panic']]} face="R" x={330} y={862} h={520} /><Actor c={c} who="azhou" pose={[[0, 'muse'], [t0 + 3.2, 'oops']]} face="L" x={1290} y={862} h={520} />
          <Box x={800} y={770} w={330} n={PRICE} label="仿" num={false} /><BigNum v={PRICE} x={820} y={385} size={128} fmt={v => fmt(v, 2)} unit="元" color={C.zhusha} />
          {c.t > t0 + .5 && c.t < t1 + .3 && <Tag x={clamp(1600 * p, 230, 1370)} y={250} size={44} o={1 - ramp(c.t, t1, t1 + .3)}>{who}</Tag>}
          {[HUSAN, AZHOU, +c.vars.odds].map((n, i) => { const q = ramp(c.t, c.at(1, .15) + i * .25, c.at(1, .45) + i * .25, E.in); return c.t > t1 && q < 1 && <g key={i} opacity={ramp(c.t, t1, t1 + .3)}><Tag x={lerp([330, 1290, 330][i], 800, q)} y={lerp([300, 300, 170][i], 165, q)} size={lerp(46, 20, q)}>{`${['胡三', '阿舟', '你'][i]}：${'零一二三四五六七八九'[n]}成`}</Tag></g> })}
          <Fade c={c} from={c.at(1, .5)}><T x={800} y={96} size={42} halo>满记今天的股价</T><T x={800} y={210} size={104 + 14 * pulse(c.t, c.at(1, .75), .6)} halo color={C.touqing}>100</T></Fade>
        </Cam> },
    },
    {
      kind: 'choose', id: 'deal', auto: 'sell',
      lines: [{ who: 'husan', text: '我才不信！它就值十八！有多少，我收多少！', style: 'stubborn, slapping down coins' }],
      prompt: '胡三出 18 元收，仿一份只要 9.52 元。你怎么办？',
      options: [{ id: 'sell', text: '仿了卖给他' }, { id: 'warn', text: '劝他别买' }, { id: 'join', text: '跟着他一起收' }],
      scene: c => <Cam c={c} path={[[0, 1080, 400, 1.16], [c.at(0, .7), 1080, 400, 1.16], [c.at(0, .7) + .8, 800, 430, 1.02]]}><Backdrop set="tea" soft={1} dim={.22} />
        <Actor c={c} who="husan" pose="hype" x={1290} y={1190} h={1040} shadow={false} /><Actor c={c} who="aman" pose="think" x={230} y={1190} h={1000} shadow={false} />
        <Box x={600} y={640} w={230} n={PRICE} label="仿" num={false} /><T x={610} y={238} size={40} halo>仿一份</T><T x={610} y={330} size={92} halo color={C.shiqing}>9.52</T>
        <Pile x={910} y={640} n={ASK} w={92} per={9} cols={2} /><T x={910} y={338} size={40} halo>他肯出</T><T x={910} y={430} size={92} halo color={C.zhusha}>18</T>
      </Cam>,
    },
    {
      kind: 'shot', id: 'turn', enter: 'cut', pad: 1, cues: v => v.deal === 'join' ? [{ at: { line: 0 }, sfx: 'coins' }, { at: { line: 1, f: .5 }, sfx: 'drum' }] : [{ at: { line: v.deal === 'warn' ? 2 : 0, f: .4 }, sfx: 'coins' }],
      lines: { by: 'deal', cases: {
        sell: [{ who: 'laozhou', text: '收他十八，花九块五毛二配好，锁进匣子。明年下不下雨，都赔得起。', style: 'quietly pleased' }, { who: 'husan', text: '全归我啦！', style: 'whooping' }],
        warn: [{ who: 'aman', text: '胡三，它就值九块五！', style: 'pleading' }, { who: 'husan', text: '你懂什么！', style: 'waving her off' }, { who: 'azhou', text: '你不卖？那我配一份，卖他。', style: 'grinning' }],
        join: [{ who: 'aman', text: '我也要！', style: 'swept up' }, { who: 'laozhou', text: '花十八，买九块五毛二的东西。', style: 'deadpan' }, { who: 'aman', text: '……能退吗？', style: 'tiny voice' }],
      }, fallback: [] },
      scene: c => <Turn c={c} />,
    },
    {
      kind: 'shot', id: 'fork', enter: 'scroll', pad: 2.2, cues: [{ at: { line: 0, f: .2 }, sfx: 'water', gain: .6 }, { at: { line: 1, f: .6 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '可这一年里，股价哪会只动一回？', style: 'thinking aloud' },
        { who: 'laozhou', text: '那就……多分几回岔。', style: 'trailing off, already lost in thought' },
      ],
      scene: c => { const v = { pan: .628 }, P = (x: number, y: number) => onScene('yan', x / 1800, y / 600, v), top = P(1000, 200), l1 = P(918, 320), r1 = P(1052, 312), ends = [P(836, 425), P(921, 430), P(1008, 430), P(1105, 425)], a = c.at(0, .35), b = c.at(1, .35), g1 = ramp(c.t, a, a + .9), g2 = ramp(c.t, b, b + 1.1)
        const lab = (q: readonly [number, number], s: string, k: number, dx = 0, dy = 0) => k > 0 && <T x={q[0] + dx} y={q[1] + dy} size={42} halo o={k}>{s}</T>, u = U / S, d = D / S
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 440, 1.08], [c.dur, 800, 496, 1.56]]}><Backdrop scene="yan" pan={v.pan} depth={1} />
          <Arrow from={top} to={l1} bend={.12} w={9} p={g1} color={C.nijin} /><Arrow from={top} to={r1} bend={-.12} w={9} p={g1} color={C.nijin} />
          {ends.map((e, i) => <Arrow key={i} from={i < 2 ? l1 : r1} to={e} bend={i % 2 ? -.1 : .1} w={8} p={g2} color={C.nijin} />)}
          {lab(top, fmt(S, 0), ramp(c.t, .8, 1.2), 0, -22)}{lab(l1, fmt(S * u, 0), ramp(g1, .7, 1), -56, 6)}{lab(r1, fmt(S * d, 0), ramp(g1, .7, 1), 52, 6)}
          {ends.map((e, i) => <g key={i}>{lab(e, fmt(S * [u * u, u * d, d * u, d * d][i], 0), ramp(g2, .7, 1), 0, 44)}</g>)}
          <Actor c={c} who="aman" pose="think" x={[[c.at(1), 250], [c.dur, 60]]} y={1090} h={860} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'write']]} x={[[c.at(1), 1370], [c.dur, 1540]]} y={1090} h={860} shadow={false} />
        </Cam> },
    },
  ],
}
function match(first: string): Line[] {
  return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '也就是三分之二股。雨年，剩二十。旱年，一文不剩。' }, { who: 'aman', text: '跟真的，一模一样！', style: 'amazed' }]
}
/** 配料台：上头是切开的股票，下头两边各开一对匣子 */
function Bench({ c, n, ok }: { c: FrameCtx; n: number; ok: boolean }) {
  return <g><Pairs c={c} n={n} /><Share x={800} y={116} h={150} n={n} gap={.5} />{ok && [400, 1200].map(x => <T key={x} x={x} y={600} size={92} halo color={C.zhusha}>=</T>)}</g>
}
/** 十八块三种去处 */
function Turn({ c }: { c: FrameCtx }) {
  const how = String(c.vars.deal), gain = ASK - PRICE
  if (how === 'join') { const z = c.at(1, .55), a = c.at(1, .05); return <Cam c={c} path={[[0, 640, 430, 1.25], [c.at(1), 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .5, 420, 400, 1.5]]}><Backdrop set="market" soft={.8} dim={.12} />
    <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(2) - .1, 'regret']]} x={360} y={890} h={730} /><Actor c={c} who="laozhou" pose="sigh" x={1360} y={890} h={700} />
    <g opacity={1 - ramp(c.t, c.at(2) - .3, c.at(2))}><Fade c={c} from={a}><T x={760} y={430} size={44} halo>花了</T><T x={760} y={510} size={84} halo color={C.zhusha}>18</T><Pile x={760} y={780} n={ASK} w={84} per={18} cols={1} /></Fade>
    <Fade c={c} from={z}><T x={1010} y={430} size={44} halo>就值</T><T x={1010} y={510} size={84} halo color={C.shiqing}>9.52</T><Pile x={1010} y={780} n={PRICE} w={84} per={18} cols={1} /></Fade></g></Cam> }
  const sell = how === 'sell', k = sell ? 0 : 2, a = c.at(k, sell ? .16 : .45), b = a + 1.1, q = ramp(c.t, b, b + 1), who = sell ? 'laozhou' : 'azhou', px = sell ? 620 : 735
  return <Cam c={c} path={sell ? [[0, 800, 450, 1.04], [c.at(1) - .1, 760, 450, 1.1], [c.at(1) + .5, 1040, 492, 1.18]] : [[0, 960, 430, 1.25], [c.at(2) - .2, 960, 430, 1.25], [c.at(2) + .6, 800, 450, 1]]}><Backdrop set="market" />
    {sell ? <Actor c={c} who="laozhou" pose="abacus" face="R" x={290} y={880} h={690} /> : <><Actor c={c} who="aman" pose="point" x={[[c.at(2) - .4, 680], [c.at(2) + .5, 500]]} y={790} h={540} /><Actor c={c} who="azhou" pose="muse" x={[[c.at(2) - .8, -250], [c.at(2) + .3, 225, E.out]]} y={880} h={690} /></>}
    <Actor c={c} who="husan" pose={how === 'warn' ? [[0, 'hype'], [c.at(1) - .05, 'smug'], [c.at(2, .3), 'hype']] : 'hype'} x={1270} y={880} h={690} />
    {c.t > a && <>{Array.from({ length: 10 }, (_, i) => { const r = ramp(c.t, a + i * .07, a + i * .07 + .7); return r > 0 && r < 1 ? <Coin key={i} x={lerp(1150, 800, r)} y={lerp(470, 640, r) - Math.sin(r * Math.PI) * 170} w={52} rot={r * 360} /> : null })}
      <Fade c={c} from={a + .6}><Box x={lerp(860, 960, q)} y={765} w={220} n={lerp(0, PRICE, q)} label="仿" num={false} /><T x={960} y={440} size={40} halo o={q}>配一份</T><T x={960} y={505} size={62} halo color={C.shiqing} o={q}>9.52</T></Fade>
      <Fade c={c} from={a + .5}><Pile x={px} y={770} n={lerp(ASK, gain, q)} w={82} per={18} cols={1} /></Fade>
      <Fade c={c} from={b + .8}><T x={px} y={500} size={40} halo>{who === 'laozhou' ? '当场落袋' : '阿舟落袋'}</T><T x={px} y={580} size={80} halo color={C.shilv}>{`+${fmt(gain, 2)}`}</T></Fade></>}
  </Cam>
}
export default film

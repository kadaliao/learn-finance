import type { ReactNode } from 'react'
import { Actor, Area, Arrow, Axes, Backdrop, BigNum, C, Cam, Curve, E, Fade, Formula, Prop, Scale, Scroll, Shadow, Stack, T, Tag, clamp, fmt, fx, fy, hash, lerp, pulse, ramp, scrollInner, sway, type Film, type FrameCtx, type Frame, type Line } from '../../kit/index.ts'

// 全片的数：借 100 万，年利 3.6%（每月 0.3%），三十年 360 个月
const P = 1e6, I = .003, N = 360
const PAY = P * I / (1 - (1 + I) ** -N) // 每月 4,546
const owe = (k: number, pay = PAY) => Math.max(0, P * (1 + I) ** k - pay * ((1 + I) ** k - 1) / I)
const inter = (k: number) => owe(k - 1) * I, prin = (k: number) => PAY - inter(k) // 第 k 个月月供里的利息、本金
const TEN = owe(120), PAID = PAY * 120, HALF = Math.ceil(Math.log(PAY / 2 / (PAY - P * I)) / Math.log(1 + I)) + 1 // 第 130 个月本金超过利息
const TOTAL = PAY * N - P, slim = (k: number) => P / N + (P - (k - 1) * P / N) * I, TOTAL2 = I * P * (N + 1) / 2 // 等额本金：第 k 个月交多少；利息合计
const months = (extra: number) => -Math.log(1 - P * I / (PAY + extra)) / Math.log(1 + I), cost = (extra: number) => months(extra) * (PAY + extra) - P

// —— 债山：多高就是还欠多少 ——
function Debt({ x = 900, y = 700, k, w = 980, grow = 0 }: { x?: number; y?: number; k: number; w?: number; grow?: number }) {
  if (k <= .004) return null
  return <g transform={`translate(${x} ${y}) scale(${1 + grow * .01} ${k * (1 + grow * .06)})`}><Prop name="m5" x={-w * .2} y={6} w={w * .62} /><Prop name="m1" x={w * .1} y={14} w={w * .84} /></g>
}
/** 竹筐，装着土。土色红的是利息，绿的是本金 */
const Basket = ({ x, y, s = 1, soil = '#8a6238', empty }: { x: number; y: number; s?: number; soil?: string; empty?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{!empty && <path d="M-46 -62Q-24 -106 2 -100Q34 -104 46 -62Z" fill={soil} stroke={C.zhe} strokeWidth="4" />}<path d="M-54 -64H54L40 0Q0 8 -40 0Z" fill="#c69a55" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><path d="M-50 -44H50M-46 -24H46M-30 -62L-24 2M0 -62V5M30 -62L24 2" stroke="#7d5526" strokeWidth="3.5" /></g>
/** 山脚下的工地 */
const Site = ({ dry = 0, children }: { dry?: number; children?: ReactNode }) => <g><Backdrop scene="heng" pan={.35} dry={dry} soft={.7} />{children}</g>
/** 一条地面，山从它后面长出来 */
const Ground = ({ y = 690 }: { y?: number }) => <g><path d={`M-200 ${y}Q300 ${y - 16} 800 ${y}T1800 ${y - 4}V1200H-200Z`} fill="#a08a55" /><path d={`M-200 ${y}Q300 ${y - 16} 800 ${y}T1800 ${y - 4}`} fill="none" stroke="#6d6a35" strokeWidth="8" />{Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${hash(i, 1) * 1700 - 50} ${y + 30 + hash(i, 2) * 180}q8 -20 14 -2q8 -18 14 2`} fill="none" stroke="#5f6b34" strokeWidth="4" opacity=".6" />)}</g>

const film: Film = {
  id: 'amortization', title: '会长的山', music: 'xing',
  logline: '挖了十年，山怎么还这么高？',
  poster: { beat: 'deal', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'deal', enter: 'cut', cues: [{ at: .3, sfx: 'drum', gain: .6 }, { at: { line: 1, f: .5 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '假定你借一百万，买下整条街。三十年还清，欠的债就是这座山。', style: 'setting the puzzle, dry' },
        { who: 'aman', text: '一个月挖四千五百四十六筐？挖就挖！', style: 'rolling up sleeves' },
      ],
      scene: c => { const up = ramp(c.t, .2, 1.4, E.out); return <Cam c={c} path={[[0, 900, 420, 1.12], [c.at(1) - .1, 860, 440, 1], [c.at(1) + .5, 640, 520, 1.3, E.out]]}><Site><Debt k={up} /><Ground />
        <Tag x={1290} y={150} size={50} color={C.zhusha} o={ramp(c.t, 1.2, 1.7) * (1 - ramp(c.t, c.at(1) - .3, c.at(1)))}>欠 1,000,000</Tag><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'cheer'], [c.at(1, .7), 'work']]} x={520} y={800} h={420} /><Actor c={c} who="laozhou" pose="wait" face="R" x={230} y={800} h={400} /><Basket x={700} y={790} s={.9} /></Site></Cam> },
    },
    {
      kind: 'guess', id: 'left', min: 30, max: 100, step: 1, start: 67, auto: 67, truth: TEN / P * 100, show: '{}%', bands: [{ max: 70, id: 'low' }, { max: 84, id: 'near' }, { max: 100, id: 'high' }],
      lines: [{ who: 'aman', text: '十年啦！三十年过了三分之一，摆酒！', style: 'festive, shouting' }],
      prompt: '月月照付，满十年。一百万还欠百分之几？',
      scene: c => { const v = +c.vars.left; return <g><Site><Debt x={1010} k={v / 100} /><path d="M560 150H1480" stroke="#7d2a1a" strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" /><Ground /><Prop name="jar" x={620} y={760} h={130} /><Prop name="umbrella-red" x={190} y={760} h={430} /><Actor c={c} who="aman" pose="cheer" x={400} y={790} h={480} /></Site><BigNum v={v} x={1010} y={400} size={150} fmt={n => `${n.toFixed(0)}%`} color={C.zhusha} /></g> },
    },
    {
      kind: 'shot', id: 'shock', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .4 }, sfx: 'gong', gain: .4 }],
      lines: { by: 'left', cases: Object.fromEntries([['low', '还欠七成八。你才挖掉两成多。'], ['near', '猜得准。还欠七成八。'], ['high', '没那么惨。还欠七成八。']].map(([k, t]) => [k, [{ who: 'laozhou', text: t, style: 'deadpan' }, { who: 'aman', text: '我交了五十四万多！谁动了我的钱？', style: 'outraged' }]])) as never, fallback: [] },
      scene: c => { const k = ramp(c.t, .1, c.at(0, .7)), v = lerp(+c.vars.left / 100, TEN / P, k); return <Cam c={c} path={[[0, 960, 430, 1.06], [c.at(1) - .1, 960, 430, 1.06], [c.at(1) + .4, 760, 450, 1.12, E.out]]}><Site><Debt x={1010} k={v} /><Ground />
        <T x={1010} y={150} size={44} halo>{`还欠 ${fmt(TEN, 0)}`}</T><BigNum v={v * 100} x={1010} y={400} size={150} fmt={n => `${n.toFixed(1)}%`} color={C.zhusha} /><Fade c={c} from={c.at(1, .2)}><Tag x={400} y={180} size={48} color={C.shiqing}>{`已交 ${fmt(PAID, 0)}`}</Tag></Fade><Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(0, .4), 'shock'], [c.at(1, .5), 'point']]} x={400} y={800} h={500} /><Actor c={c} who="laozhou" pose="wait" x={1330} y={820} h={440} /></Site></Cam> },
    },
    {
      kind: 'shot', id: 'grow', enter: 'ink', pad: 1.1, lead: .8, cues: [{ at: { line: 0, f: .2 }, sfx: 'wood', gain: .5 }, { at: { line: 0, f: .7 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .2 }, sfx: 'drop' }],
      lines: [
        { who: 'laozhou', text: '山会长。头一个月，你挖四千五百四十六筐，它自己长回来三千。', style: 'explaining, unhurried' },
        { who: 'aman', text: '忙活一个月，只矮了一千五百四十六？', style: 'deflated' },
      ],
      // 一只筐是五百来筐土：挖走九只，长回去六只，剩三只
      scene: c => { const out = (i: number) => ramp(c.t, c.at(0, .22) + i * .13, c.at(0, .22) + i * .13 + .4), back = (i: number) => ramp(c.t, c.at(0, .68) + i * .12, c.at(0, .68) + i * .12 + .5), net = ramp(c.t, c.at(1, .1), c.at(1, .4)), X = (i: number) => 250 + i * 125
        return <Site><Debt x={980} y={560} w={860} k={.8} grow={pulse(c.t, c.at(0, .85), .8)} /><Ground y={550} />
          {Array.from({ length: 9 }, (_, i) => { const p = out(i), red = i >= 3, b = red ? back(i - 3) : 0; if (p <= 0) return null; const x0 = 980 + (i - 4) * 26, y0 = 420, x = b > 0 ? lerp(X(i), x0, b) : lerp(x0, X(i), p), y = b > 0 ? lerp(690, y0, b) - Math.sin(b * Math.PI) * 70 : lerp(y0, 690, p) - Math.sin(p * Math.PI) * 90
            return <g key={i}>{red && b > 0 && <Basket x={X(i)} y={690} empty />}{b < 1 && (b > 0 ? <ellipse cx={x} cy={y - 60} rx="42" ry="24" fill={C.zhusha} stroke={C.zhe} strokeWidth="4" /> : <Basket x={x} y={y} soil={c.t > c.at(0, .6) ? red ? C.zhusha : C.shilv : undefined} />)}</g> })}
          <Fade c={c} from={c.at(0, .3)} to={c.at(1) - .1}><T x={360} y={130} size={52} halo>挖走 4,546</T></Fade><Fade c={c} from={c.at(0, .72)}><T x={1130} y={110} size={56} halo color={C.zhusha}>利息长回 3,000</T></Fade>
          {net > 0 && <g opacity={net}><T x={X(1)} y={560} size={52} halo color={C.shilv}>只矮 1,546</T></g>}<Actor c={c} who="aman" pose={[[0, 'work'], [c.at(0, .7), 'shock'], [c.at(1), 'regret']]} x={1420} y={740} h={440} face="L" /></Site> },
    },
    {
      kind: 'shot', id: 'split', enter: 'scroll', pad: 1, cues: [{ at: { line: 0, f: .1 }, sfx: 'page', gain: .4 }, { at: { line: 0, f: .92 }, sfx: 'pluck', gain: .6 }],
      lines: [
        { who: 'narrator', text: '山矮一点，长得就慢一点，挖掉的就多一点。到第一百三十个月，本金才头一回超过利息。' },
        { who: 'laozhou', text: '不是有人动你的钱，是山太高。', style: 'consoling, dry' },
      ],
      scene: c => { const S = { x: 720, y: 390, w: 1300, h: 730 }, q = scrollInner(S), f: Frame = { x: q.x0 + 150, y: q.y0 + 74, w: q.w - 210, h: q.h - 140, x0: 1, x1: N, y0: 0, y1: PAY }, m = lerp(1, N, ramp(c.t, c.at(0, .12), c.at(0, .98), E.lin)), hit = ramp(c.t, c.at(0, .75), c.at(0, .85))
        return <g><Backdrop set="study" soft={1} dim={.25} /><Scroll {...S}><Axes f={f} xt={[[1, '头一月'], [120, '十年'], [240, '二十年'], [360, '三十年']]} yt={[[0, '0'], [PAY, '4,546']]} />
          <Area f={f} fn={prin} to={m} color={C.shilv} o={.75} /><Area f={f} fn={() => PAY} base={prin} to={m} color={C.zhusha} o={.7} /><Curve f={f} fn={prin} to={m} w={9} color={C.mo} />
          <T x={fx(f, 58)} y={fy(f, 3500)} size={56} color="#fff6e0" o={ramp(m, 60, 100)}>利息</T><T x={fx(f, 292)} y={fy(f, 1200)} size={56} color="#fff6e0" o={ramp(m, 300, 340)}>本金</T>
          {hit > 0 && <g opacity={hit}><path d={`M${fx(f, HALF)} ${f.y}V${f.y + f.h}`} stroke={C.mo} strokeWidth="5" strokeDasharray="4 12" strokeLinecap="round" /><Tag x={fx(f, HALF)} y={f.y - 34} size={40}>{`第 ${HALF} 个月，一半一半`}</Tag></g>}</Scroll><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'wait']]} x={1430} y={1140} h={820} shadow={false} /></g> },
    },
    {
      kind: 'choose', id: 'plan', auto: 'even',
      lines: [{ who: 'qianpo', text: '两种还法。挑吧。', style: 'laying them out' }],
      prompt: '同样一百万、三十年、同样的利率，你挑哪种？',
      options: [{ id: 'even', text: '每月交一样多' }, { id: 'slope', text: '每月还一样多的本金' }],
      scene: c => { const v = c.vars.plan, card = (id: string, x: number, fn: (k: number) => number, name: string) => { const on = v === id, base = 560, H = (k: number) => fn(k) / slim(1) * 270; return <g opacity={v && !on ? .5 : 1} transform={`translate(${x} 0) scale(1)`}><rect x="-300" y="110" width="600" height="540" fill="#f0e0b8" stroke={on ? C.zhusha : C.zhe} strokeWidth={on ? 12 : 6} /><T x={0} y={176} size={46}>{name}</T><T x={0} y={228} size={36} color={C.zheshi}>{id === 'even' ? '等额本息' : '等额本金'}</T>
        {Array.from({ length: 10 }, (_, i) => { const k = 1 + i * 39.9, t = H(k), p = (id === 'even' ? prin(k) : P / N) / slim(1) * 270, X = -238 + i * 49; return <g key={i}><rect x={X} y={base - t} width="38" height={t - p} fill={C.zhusha} opacity=".8" /><rect x={X} y={base - p} width="38" height={p} fill={C.shilv} /></g> })}<path d={`M-256 ${base}H266`} stroke={C.zhe} strokeWidth="5" />
        <T x={-150} y={620} size={36}>{`头月 ${fmt(fn(1), 0)}`}</T><T x={150} y={620} size={36}>{`末月 ${fmt(fn(N), 0)}`}</T></g> }
        return <g><Backdrop set="bank" soft={1} dim={.25} />{card('even', 330, () => PAY, '每月一样多')}{card('slope', 1270, slim, '本金一样多')}<Actor c={c} who="qianpo" pose="invite" x={800} y={1010} h={760} shadow={false} /><T x={800} y={120} size={36} halo color={C.zhusha}>红：利息</T><T x={800} y={172} size={36} halo color={C.shilv}>绿：本金</T></g> },
    },
    {
      kind: 'shot', id: 'fair', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .3 }, sfx: 'coins', gain: .4 }],
      lines: { by: 'plan', cases: {
        even: [{ who: 'aman', text: '月月一样多，好记！', style: 'pleased' }, { who: 'qianpo', text: '利息要多付九万五。因为本金还得慢，多用了我好些年。', style: 'frank' }],
        slope: [{ who: 'aman', text: '头一个月就要五千七百七十八？', style: 'gulping' }, { who: 'qianpo', text: '多交的全是本金。早早还了我，利息才少九万五。', style: 'frank' }],
      }, fallback: [] },
      scene: c => { const S = { x: 640, y: 390, w: 1130, h: 720 }, q = scrollInner(S), f: Frame = { x: q.x0 + 130, y: q.y0 + 60, w: q.w - 190, h: q.h - 130, x0: 1, x1: N, y0: 0, y1: 6000 }, X = 150, a = ramp(c.t, c.at(1, .1), c.at(1, .45)), b = ramp(c.t, c.at(1, .5), c.at(1, .8)), k = ramp(c.t, .2, c.at(0, .9)), even = c.vars.plan === 'even'
        return <g><Backdrop set="bank" soft={1} dim={.25} /><Scroll {...S}><Axes f={f} xt={[[1, '头一月'], [180, '十五年'], [360, '三十年']]} yt={[[0, '0'], [2000, '2,000'], [4000, '4,000'], [6000, '6,000']]} />
          <Area f={f} fn={slim} base={() => PAY} to={lerp(1, X, a)} color={C.shilv} o={.55} /><Area f={f} fn={() => PAY} base={slim} from={X} to={lerp(X, N, b)} color={C.zhusha} o={.5} /><Curve f={f} fn={() => PAY} to={lerp(1, N, k)} color={even ? C.zhusha : C.zheshi} w={even ? 14 : 8} /><Curve f={f} fn={slim} to={lerp(1, N, k)} color={C.shiqing} w={even ? 8 : 14} />
          {a > .6 && <T x={fx(f, 30)} y={fy(f, 5800)} size={40} anchor="start" color={C.shilv} o={ramp(a, .6, 1)}>先多还的本金</T>}{b > .5 && <T x={fx(f, 288)} y={fy(f, 4800)} size={40} color={C.zhusha} o={ramp(b, .5, 1)}>后头少交的</T>}</Scroll>
          <Actor c={c} who="aman" pose={even ? [[0, 'cheer'], [c.at(1), 'think']] : [[0, 'shock'], [c.at(1), 'think']]} face="L" x={1330} y={1150} h={740} shadow={false} /><Actor c={c} who="qianpo" pose="weigh" x={1510} y={1150} h={740} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'even', enter: 'ink', pad: 1.1, cues: [{ at: { line: 0, f: .2 }, sfx: 'pluck', gain: .5 }],
      lines: [{ who: 'narrator', text: '折到今天，两种都是一百万。先付还是后付，谁也没占便宜。' }],
      scene: c => { const g = ramp(c.t, .1, c.at(0, .3)), n = 14 * g, tip = 1 + .5 * Math.sin(c.t * 5) * (1 - ramp(c.t, 0, c.at(0, .5))); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 440, 1.05]]}><Backdrop set="study" soft={.7} /><Scale x={800} y={800} h={545} l={1} r={tip} left={<Stack x={0} y={0} n={n} w={120} shadow={false} />} right={<Stack x={0} y={0} n={n} w={120} shadow={false} />} />
          <Tag x={350} y={84} size={42}>等额本息</Tag><Tag x={1250} y={84} size={42} color={C.shiqing}>等额本金</Tag><T x={350} y={154} size={36} halo>{`利息共 ${fmt(TOTAL, 0)}`}</T><T x={1250} y={154} size={36} halo>{`利息共 ${fmt(TOTAL2, 0)}`}</T><Fade c={c} from={c.at(0, .15)}><T x={350} y={226} size={52} halo color={C.zhusha}>今值 1,000,000</T><T x={1250} y={226} size={52} halo color={C.zhusha}>今值 1,000,000</T></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'extra', min: 0, max: 3000, step: 100, start: 0, auto: 1000, show: '多还 {} 元',
      lines: [{ who: 'aman', text: '那我每个月，再多挖几筐呢？', style: 'determined' }],
      prompt: '每月交 4,546 元，再多还一点。山什么时候挖平？',
      scene: c => { const e = +c.vars.extra, n = months(e), x = (y: number) => 200 + y / 30 * 1200, g: Frame = { x: 200, y: 210, w: 1200, h: 440, x0: 0, x1: N, y0: 0, y1: P }
        return <g><Site><rect x="-100" y="-100" width="1800" height="1100" fill="#f0e0b8" opacity=".45" /><Area f={g} fn={k => owe(k)} color={C.zheshi} o={.28} /><Area f={g} fn={k => owe(k, PAY + e)} to={Math.min(N, n)} color={C.shilv} o={.9} /><Curve f={g} fn={k => owe(k, PAY + e)} to={Math.min(N, n)} color="#24584a" w={10} />
          <path d="M160 652H1440" stroke={C.zhe} strokeWidth="7" strokeLinecap="round" />{[0, 10, 20, 30].map(y => <T key={y} x={x(y)} y={700} size={36} halo>{y ? `${y} 年` : '今天'}</T>)}<Actor c={c} who="aman" pose="work" face="L" x={Math.min(x(n / 12) + 60, 1470)} y={664} h={230} /></Site>
          <T x={1080} y={110} size={42} halo>挖平要</T><BigNum v={n / 12} x={1080} y={230} size={124} fmt={v => v.toFixed(1)} unit="年" color={C.zhusha} /><T x={1080} y={300} size={42} halo color={C.zhusha}>{`利息共 ${fmt(cost(e), 0)} 元`}</T></g> },
    },
    {
      kind: 'shot', id: 'city', enter: 'fade', pad: 1.8, lead: .8, cues: [{ at: .4, sfx: 'wood', gain: .5 }, { at: { line: 1, f: .3 }, sfx: 'gong', gain: .35 }],
      lines: [
        { who: 'narrator', text: '早挖一筐，往后月月都少长一点。' },
        { who: 'aman', text: '平啦！……这条街，真是我的了？', style: 'breathless, moved' },
        { who: 'qianpo', text: '借钱，你会了。可这一年，你铺子到底赚没赚？', style: 'sly, raising a finger' },
      ],
      scene: c => { const k = .34 * (1 - ramp(c.t, .3, c.at(1), E.io)), town = ramp(c.t, c.at(0, .3), c.at(1, .3)); return <Cam c={c} path={[[0, 860, 480, 1.25], [c.at(1), 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .6, 620, 500, 1.22]]}><Site>
        <g opacity={.35 + .65 * town}><Prop name="village" x={1290} y={660} w={470} /><Prop name="tower" x={1010} y={665} w={330} /><Prop name="village" x={690} y={668} w={430} flip /><Prop name="pavilion" x={1500} y={690} w={200} /><Prop name="bridge" x={900} y={705} w={300} /></g>
        <Debt x={960} y={705} k={k} w={1100} /><Ground y={695} />{c.t > c.at(1) && Array.from({ length: 4 }, (_, i) => <Prop key={i} name={i % 2 ? 'crane-up' : 'crane-down'} x={620 + i * 240 + c.t * 14} y={210 + (i % 2) * 70 + sway(c.t, 8, 2.4, i)} w={92} o={clamp((c.t - c.at(1)) * 1.4)} />)}
        <Shadow x={640} y={858} rx={60} /><Basket x={640} y={858} s={.9} empty={c.t > c.at(1)} /><Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1), 'cheer'], [c.at(2, .4), 'think']]} x={450} y={862} h={430} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(2), 'invite']]} x={[[0, 1900], [c.at(1, .6), 1900], [c.at(2), 830, E.out]]} y={862} h={420} /></Site></Cam> },
    },
  ],
}
export default film

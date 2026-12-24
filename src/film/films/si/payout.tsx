import { useId } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, E, Fade, Formula, Slip, Stack, T, Tag, clamp, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Cup, Desk } from './_parts.tsx'

// 课文的数缩小：十份股，每份十块（九块是买卖，一块是闲钱）。派一块，剩九块；按 12.5 回购，留下的每份 9.78
const N = 10, BIZ = 90, CASH = 10, P = (BIZ + CASH) / N, DIV = CASH / N
const kept = (p: number) => N - CASH / p, each = (p: number) => BIZ / kept(p)
const num = (v: number) => +v.toFixed(2) + ''

/* —— 酒坛：水面高低就是一份值多少，十块钱刚好满 —— */
const WINE = '#b8682a'
function Jar({ x, y, h = 230, v = P, part = 1, o = 1, t = 0, tag }: { x: number; y: number; h?: number; /** 值几块 */ v?: number; /** 不足一份时只有这么宽 */ part?: number; o?: number; t?: number; tag?: string }) {
  const id = useId(), k = h / 230, top = -200 * (v / P), d = 'M-34 -222H34Q30 -204 40 -194Q66 -170 62 -96Q58 -30 40 0H-40Q-58 -30 -62 -96Q-66 -170 -40 -194Q-30 -204 -34 -222Z', w = Math.sin(t * 2 + x) * 2
  return o <= .01 ? null : <g transform={`translate(${x} ${y}) scale(${k * part} ${k})`} opacity={o < 1 ? o : undefined}><ellipse cx="0" cy="0" rx="58" ry="10" fill="#1a1008" opacity=".35" /><clipPath id={id}><path d={d} /></clipPath>
    <path d={d} fill="#e4ede2" opacity=".82" /><g clipPath={`url(#${id})`}><path d={`M-70 ${top + w}Q-30 ${top - 4 + w} 0 ${top}T70 ${top - w}V10H-70Z`} fill={WINE} /><path d={`M-70 ${top + w}Q-30 ${top - 4 + w} 0 ${top}T70 ${top - w}`} fill="none" stroke="#f3c777" strokeWidth="5" /></g>
    <path d={d} fill="none" stroke={C.shiqing} strokeWidth="5" strokeLinejoin="round" /><path d="M-40 -150Q-48 -100 -38 -40" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".7" /><path d="M-40 -224H40V-212H-40Z" fill={C.shiqing} />{tag && <T x={0} y={-74} size={46} color="#fbe9c0">{tag}</T>}</g>
}
/** 一把瓢 */
const Ladle = ({ x, y, k = 1, rot = 0, full = 1 }: { x: number; y: number; k?: number; rot?: number; full?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d="M26 -8Q60 -64 92 -150L106 -144Q80 -52 40 6Z" fill="#c9a05a" /><path d="M-40 -12Q-36 32 0 34Q36 32 40 -12Z" fill="#c9a05a" /><ellipse cx="0" cy="-12" rx="40" ry="11" fill={full > .1 ? WINE : '#8a6430'} /></g>
const JX = (i: number) => 170 + i * 140
/** 十只坛子排成一排，虚线是十块钱那么高 */
function Row({ c, y = 640, v = () => P, o = () => 1, dy = () => 0, line = 1 }: { c: FrameCtx; y?: number; v?: (i: number) => number; o?: (i: number) => number; dy?: (i: number) => number; line?: number }) {
  return <><Desk y={y + 40} x0={-100} x1={1700} d={100} legs={false} />{Array.from({ length: N }, (_, i) => <Jar key={i} x={JX(i)} y={y - dy(i)} v={v(i)} o={o(i)} t={c.t} />)}{line > 0 && <g opacity={line}><path d={`M70 ${y - 200}H1530`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="16 12" /></g>}</>
}

const scoop: Line = { who: 'narrator', text: '每坛舀出一瓢，十坛都矮了一截。一份值九块，手里一块，加起来，还是十块。' }
const film: Film = {
  id: 'payout', title: '十坛酒', music: 'xing',
  logline: '分钱这天，阿舟要现钱，胡三要回购，两人差点打起来。老周搬来十坛酒。',
  poster: { beat: 'open', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, f: .3 }, sfx: 'wood', gain: .8 }, { at: { line: 1, f: .2 }, sfx: 'wood', gain: .8 }],
      lines: [
        { who: 'azhou', text: '派现钱！揣进兜里的，才是钱！', style: 'pounding the table' },
        { who: 'husan', text: '回购！份子少了，价钱准涨！', style: 'shouting right back' },
        { who: 'aman', text: '别拍了！茶都洒了！', style: 'exasperated' },
      ],
      scene: c => { const hit = (a: number) => c.t > a ? Math.sin((c.t - a) * 55) * 8 * Math.exp(-(c.t - a) * 6) : 0, s = hit(c.at(0, .3)) + hit(c.at(1, .2)); return <Cam c={c} path={[[0, 560, 430, 1.25], [c.at(1) - .15, 560, 430, 1.25], [c.at(1) + .2, 1040, 430, 1.25], [c.at(2) - .15, 1040, 430, 1.25], [c.at(2) + .3, 800, 450, 1.02]]}><Backdrop set="tea" soft={.4} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, 'shock']]} x={760} y={1040} h={780} shadow={false} /><Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'muse']]} x={370} y={1080} h={820} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .1, 'hype']]} x={1250} y={1080} h={820} shadow={false} />
        <g transform={`translate(0 ${s})`}><Desk y={700} x0={-100} x1={1700} d={110} />{[560, 800, 1060].map((x, i) => <Cup key={x} x={x} y={670 - Math.max(0, s) * (3 + i)} w={76} rot={s * (i - 1) * 2} />)}</g></Cam> },
    },
    {
      kind: 'shot', id: 'jars', enter: 'scroll', pad: .6, cues: [{ at: { line: 0, f: .2 }, sfx: 'wood' }],
      lines: [{ who: 'laozhou', text: '拿酒说。十份股，十坛酒，一坛值十块。柜上有十块闲钱，要还给你们，怎么还？', style: 'patient, setting out jars' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1]]}><Backdrop set="tea" soft={1} dim={.25} /><Row c={c} o={i => ramp(c.t, .2 + i * .14, .5 + i * .14)} dy={i => (1 - ramp(c.t, .2 + i * .14, .6 + i * .14, E.drop)) * 160} line={ramp(c.t, c.at(0, .5), c.at(0, .6))} />
        <Fade c={c} from={c.at(0, .5)}><T x={800} y={390} size={56} halo color={C.zhusha}>满坛 = 10 元</T></Fade><Fade c={c} from={c.at(0, .74)}>{Array.from({ length: CASH }, (_, i) => <Coin key={i} x={530 + i * 60} y={150 + sway(c.t, 5, 2, i * .1)} w={56} />)}<T x={800} y={262} size={46} halo>闲钱 10 元</T></Fade></Cam>,
    },
    {
      kind: 'guess', id: 'after', min: 8, max: 12, step: .5, start: 10.5, auto: 11, truth: P - DIV, show: '{} 元', bands: [{ max: 8.5, id: 'low' }, { max: 9.5, id: 'near' }, { max: 12, id: 'high' }],
      lines: [{ who: 'laozhou', text: '先不算税。一份派一块现钱，派完第二天，一份值多少？' }],
      prompt: '每份派 1 元。第二天，一份值多少？',
      scene: c => { const v = +c.vars.after, h = 430; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="tea" soft={1} dim={.25} /><Desk y={710} x0={-100} x1={1700} d={90} legs={false} /><Jar x={470} y={670} h={h} v={Math.min(v, 11)} t={c.t} /><path d={`M250 ${670 - h * 200 / 230}H690`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="16 12" /><T x={236} y={670 - h * 200 / 230 + 14} size={42} halo anchor="end">今天 10</T>
        <T x={1130} y={250} size={46} halo>派完第二天，一份</T><BigNum v={v} x={1130} y={400} size={140} fmt={num} unit="元" color={C.zhusha} /><Coin x={1050} y={540} w={90} /><T x={1120} y={556} size={46} halo anchor="start">派 1 元</T></Cam> },
    },
    {
      kind: 'shot', id: 'scoop', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .12 }, sfx: 'water', gain: .6 }, { at: { line: 1, f: .8 }, sfx: 'coins', gain: .4 }],
      lines: { by: 'after', cases: {
        low: [{ who: 'laozhou', text: '没那么少，舀走的就一瓢。' }, scoop], near: [{ who: 'laozhou', text: '对，钱已经不在坛子里了。', style: 'pleased' }, scoop], high: [{ who: 'laozhou', text: '还想涨？钱已经不在坛子里了。', style: 'dry' }, scoop],
      }, fallback: [] },
      scene: c => { const a = c.at(1, .04), b = c.at(1, .42), q = lerp(-1, N, ramp(c.t, a, b, E.lin)), f = Math.floor(q), u = q - f; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.05]]}><Backdrop set="tea" soft={1} dim={.25} /><Row c={c} v={i => P - DIV * clamp(q - i)} />
        {Array.from({ length: N }, (_, i) => { const k = clamp(q - i - .6, 0, 1); return k > 0 && <Coin key={i} x={JX(i)} y={lerp(430, 360, E.back(k))} w={60} o={k} /> })}
        {q > -1 && q < N && <Ladle x={lerp(JX(f), JX(f + 1), u ** 3)} y={400 + Math.sin(u * Math.PI) * 44} k={.85} full={u > .4 ? 1 : 0} />}
        <Formula c={c} at={c.at(1, .5)} x={800} y={190} size={84} tex={String.raw`\k{a}{9}+\k{b}{1}=\k{z}{10}`} parts={{ a: { at: c.at(1, .54), color: C.zheshi }, b: { at: c.at(1, .7), color: C.zhusha }, z: { at: c.at(1, .88) } }} /></Cam> },
    },
    {
      kind: 'choose', id: 'way', auto: 'buy',
      lines: [
        { who: 'azhou', text: '派钱！', style: 'shouting' },
        { who: 'husan', text: '回购！', style: 'shouting over' },
        { who: 'aman', text: '都别吵，我来定。派钱，还是回购？', style: 'taking charge' },
      ],
      prompt: '十块闲钱，怎么还给股东？',
      options: [{ id: 'cash', text: '派钱：每坛舀一瓢' }, { id: 'buy', text: '回购：买走一整坛' }],
      scene: c => { const v = c.vars.way; return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="tea" soft={.6} dim={.12} /><Actor c={c} who="azhou" pose="hail" x={330} y={1010} h={760} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .1, 'hype']]} x={1270} y={1010} h={760} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, 'doubt']]} x={800} y={1010} h={760} shadow={false} /><g transform="translate(0 60)"><Row c={c} v={() => v === 'cash' ? P - DIV : P} dy={i => v === 'buy' && i === 9 ? 90 : 0} /></g>
        {v === 'cash' && Array.from({ length: N }, (_, i) => <Coin key={i} x={JX(i)} y={430} w={60} />)}{v === 'buy' && Array.from({ length: CASH }, (_, i) => <Coin key={i} x={1290 + i % 5 * 52} y={230 - Math.floor(i / 5) * 56} w={50} />)}</Cam> },
    },
    {
      kind: 'shot', id: 'act', enter: 'cut', pad: .7, cues: v => v.way === 'cash' ? [{ at: { line: 0, dt: 0 }, sfx: 'coins', gain: .6 }] : [{ at: { line: 0, f: .4 }, sfx: 'whoosh' }, { at: { line: 0, f: .9 }, sfx: 'coins', gain: .5 }],
      lines: { by: 'way', cases: {
        cash: [{ who: 'azhou', text: '现钱到手！痛快！', style: 'jubilant' }, { who: 'husan', text: '我那坛，矮了一截！', style: 'whining' }, { who: 'laozhou', text: '少的那口，不就在你手里？', style: 'patient' }],
        buy: [{ who: 'qianpo', text: '我这坛退了，十块，正好。', style: 'brisk, satisfied' }, { who: 'husan', text: '我的还是满的！……咦，怎么没涨？', style: 'gloating, then confused' }, { who: 'laozhou', text: '坛子少了，酒也少了。', style: 'dry' }],
      }, fallback: [] },
      scene: c => { const buy = c.vars.way === 'buy', go = ramp(c.t, c.at(0, .3), c.at(0, .8)), two = c.at(1) - .1; return <Cam c={c} path={[[0, buy ? 1080 : 520, 430, 1.22], [two, buy ? 1080 : 520, 430, 1.22], [two + .5, buy ? 640 : 1080, 430, 1.2], [c.at(2), buy ? 640 : 1080, 430, 1.2], [c.at(2) + .6, 800, 450, 1]]}><Backdrop set="tea" soft={.6} dim={.12} />
        {buy ? <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(0, .7), 'giggle']]} x={1290} y={980} h={760} shadow={false} /> : <Actor c={c} who="azhou" pose={[[0, 'hail'], [two, 'muse']]} x={330} y={980} h={760} shadow={false} />}
        <Actor c={c} who="husan" pose={buy ? [[0, 'smug'], [two, 'hype'], [c.at(1, .6), 'whisper']] : [[0, 'smug'], [two, 'broke']]} face={buy ? 'R' : 'L'} x={buy ? 480 : 1250} y={980} h={760} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2) - .1, 'wait']]} x={820} y={980} h={740} shadow={false} />
        <g transform="translate(0 90)"><Row c={c} v={() => buy ? P : P - DIV} line={buy ? .9 : 1} o={i => buy && i === 9 ? 1 - go : 1} dy={i => buy && i === 9 ? go * 220 : 0} />
          {!buy && Array.from({ length: N }, (_, i) => <Coin key={i} x={JX(i)} y={402 + sway(c.t, 5, 1.4, i * .13)} w={56} />)}</g>
        {buy && Array.from({ length: CASH }, (_, i) => { const q = ramp(c.t, c.at(0, .6) + i * .05, c.at(0, .6) + i * .05 + .5); return q > 0 && <Coin key={i} x={lerp(900, 1370 + i % 5 * 34, q)} y={lerp(760, 640 - Math.floor(i / 5) * 40, q) - Math.sin(q * Math.PI) * 170} w={48} rot={q * 360} /> })}</Cam> },
    },
    {
      kind: 'shot', id: 'same', enter: 'fade', pad: .7, cues: [{ at: { line: 0, f: .95 }, sfx: 'stamp' }],
      lines: [{ who: 'narrator', text: '派钱，是九块的酒，加一块钱。回购，是一坛满酒，或者十块钱。钱换了个口袋，一份还是十块。' }],
      scene: c => { const y = 600; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.03]]}><Backdrop set="silk" /><path d="M620 120V690" stroke={C.zhe} strokeWidth="4" strokeDasharray="14 12" />
        <T x={330} y={150} size={56} color={C.shiqing}>派钱</T><Fade c={c} from={c.at(0, .1)}><Jar x={250} y={y} h={320} v={P - DIV} t={c.t} tag="9" /></Fade><Fade c={c} from={c.at(0, .26)}><T x={385} y={500} size={70}>+</T><Stack x={490} y={y} n={1} w={110} /><T x={490} y={y - 70} size={46}>1 元</T></Fade>
        <T x={1090} y={150} size={56} color={C.zhusha}>回购</T><Fade c={c} from={c.at(0, .5)}><Jar x={870} y={y} h={320} v={P} t={c.t} tag="10" /></Fade><Fade c={c} from={c.at(0, .64)}><T x={1080} y={500} size={52}>或</T><Stack x={1290} y={y} n={CASH} w={120} gap={18} /><T x={1290} y={y - 250} size={46}>10 元</T></Fade>
        <Fade c={c} from={c.at(0, .86)}><T x={330} y={706} size={64} color={C.zhusha}>= 10 元</T><T x={1090} y={706} size={64} color={C.zhusha}>= 10 元</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'news', enter: 'cut', pad: .8, cues: [{ at: { line: 0, f: .1 }, sfx: 'wood' }, { at: { line: 2, f: 1 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'husan', text: '不对！隔壁一回购，价钱真涨了！', style: 'refusing to give up' },
        { who: 'laozhou', text: '那是大伙在猜：掌柜肯掏钱买自家的份子，准是觉得便宜。涨的是消息，不是酒。', style: 'unhurried' },
        { who: 'husan', text: '那……消息能喝吗？', style: 'lost' },
      ],
      scene: c => { const g = c.at(1) - .15, l = c.at(2) - .15, who = c.t < g || c.t > l; return who ? <Cam c={c} path={c.t < g ? [[0, 640, 430, 1.16], [g, 660, 430, 1.2]] : [[l, 640, 420, 1.3], [c.dur, 640, 415, 1.36]]}><Backdrop set="tea" soft={.6} /><Actor c={c} who="husan" pose={c.t < g ? 'hype' : 'whisper'} x={600} y={1080} h={880} shadow={false} /><Actor c={c} who="laozhou" pose="abacus" x={1130} y={1080} h={840} shadow={false} /><Desk y={760} x0={-100} x1={1700} d={90} /><Cup x={860} y={728} w={84} /></Cam>
        : <Cam c={c} path={[[g, 800, 450, 1], [l, 800, 445, 1.08]]}><Backdrop set="market" soft={.35} /><Slip x={800} y={350} h={470} size={60} cols={['隔壁回购', '自家份子']} />
          <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1, .3), 'giggle']]} x={330} y={860} h={620} /><Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1, .4), 'hail']]} x={1270} y={860} h={640} />
          {['准是便宜！', '快买！'].map((t, i) => <Fade key={t} c={c} from={c.at(1, .36 + i * .14)}><Tag x={i ? 1190 : 400} y={i ? 130 : 170} size={48} color={C.zhusha}>{t}</Tag></Fade>)}</Cam> },
    },
    {
      kind: 'dial', id: 'price', min: 8, max: 12.5, step: .5, start: 10, auto: 12.5, show: '{} 元', bands: [{ max: 9.5, id: 'low' }, { max: 10, id: 'fair' }, { max: 12.5, id: 'high' }],
      lines: [{ who: 'aman', text: '那回购的价钱，给高了，给低了呢？', style: 'curious' }],
      prompt: '一份值 10 元。回购价定多少？看谁占便宜',
      scene: c => { const p = +c.vars.price, v = each(p), y = 680, u = 36, d = v - P, col = (q: number) => q > .005 ? C.shilv : q < -.005 ? C.zhusha : C.mo, say = (q: number) => Math.abs(q) < .005 ? '不多不少' : q > 0 ? `多 ${num(q)}` : `少 ${num(-q)}`; return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="tea" soft={1} dim={.3} /><Desk y={y + 26} x0={-100} x1={1700} d={60} legs={false} />
        <Stack x={330} y={y} n={p} w={170} gap={u} /><Jar x={900} y={y} h={P * u * 230 / 200} v={v} t={c.t} /><path d={`M180 ${y - P * u}H1120`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="16 12" /><T x={615} y={y - P * u - 18} size={40} halo color={C.zhusha}>10 元</T>
        <T x={330} y={90} size={44} halo>卖掉的，每份拿</T><BigNum v={p} x={330} y={170} size={76} fmt={num} unit="元" color={col(p - P)} /><T x={545} y={170} size={48} halo color={col(p - P)} anchor="start">{say(p - P)}</T>
        <T x={1290} y={300} size={44} halo>留下的，每份值</T><BigNum v={v} x={1290} y={410} size={104} fmt={num} unit="元" color={col(d)} /><T x={1290} y={490} size={48} halo color={col(d)}>{say(d)}</T><T x={1290} y={570} size={38} halo>{`还剩 ${num(kept(p))} 份`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'who', enter: 'cut', cues: [{ at: { line: 0, f: .2 }, sfx: 'drop' }],
      lines: { by: 'price', cases: {
        low: [{ who: 'laozhou', text: '给低了，卖的人吃亏，留下的人占便宜。酒，一口没多。', style: 'weighing both hands' }],
        fair: [{ who: 'laozhou', text: '不高不低，谁也不占谁的便宜。酒，一口没多。', style: 'weighing both hands' }],
        high: [{ who: 'laozhou', text: '给高了，卖的人占便宜，留下的人贴钱。酒，一口没多。', style: 'weighing both hands' }],
      }, fallback: [] },
      scene: c => { const b = c.vars['price.band'], k = ramp(c.t, c.at(0, .15), c.at(0, .55)); return <Cam c={c} path={[[0, 800, 440, 1.05], [c.dur, 800, 430, 1.12]]}><Backdrop set="tea" soft={.6} />
        <Actor c={c} who="qianpo" pose={b === 'high' ? 'giggle' : b === 'low' ? 'stern' : 'invite'} face="R" x={340} y={870} h={720} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(0, .6), 'wait']]} x={800} y={850} h={660} /><Actor c={c} who="husan" pose={b === 'high' ? 'broke' : b === 'low' ? 'smug' : 'whisper'} x={1230} y={870} h={700} />
        {b !== 'fair' && [0, 1, 2].map(i => { const q = clamp(k * 1.5 - i * .25); return q > 0 && q < 1 && <Coin key={i} x={b === 'high' ? lerp(1130, 440, q) : lerp(440, 1130, q)} y={420 - Math.sin(q * Math.PI) * 220} w={70} rot={q * 400} /> })}
        <T x={340} y={130} size={48} halo>卖掉的</T><T x={1230} y={130} size={48} halo>留下的</T></Cam> },
    },
    {
      kind: 'shot', id: 'brew', enter: 'fade', cues: [{ at: { line: 1, f: .1 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '那酒怎么才能真的变多？', style: 'earnest' },
        { who: 'laozhou', text: '酿呀。有好买卖，先投。投不完的，再分。', style: 'as if obvious' },
      ],
      scene: c => { const g = ramp(c.t, c.at(1), c.at(1, .7)); return <Cam c={c} path={[[0, 760, 430, 1.12], [c.at(1), 800, 440, 1.08], [c.dur, 820, 440, 1.02]]}><Backdrop set="shop" soft={.7} /><Actor c={c} who="aman" pose="think" x={360} y={1120} h={920} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'laugh']]} x={1270} y={1120} h={920} shadow={false} />
        <Desk y={720} x0={520} x1={1080} d={70} legs={false} /><Jar x={800} y={690} h={400} v={lerp(5.4, P, g)} t={c.t} />{g > 0 && g < 1 && [0, 1, 2].map(i => <circle key={i} cx={770 + i * 30} cy={690 - ((c.t * 130 + i * 70) % 190)} r={6 + i * 2} fill="none" stroke="#f3c777" strokeWidth="3" />)}</Cam> },
    },
    {
      kind: 'shot', id: 'own', enter: 'cut', pad: 2.6, cues: v => [{ at: { line: 1, f: 1, dt: .5 }, sfx: v.way === 'buy' ? 'water' : 'coin', gain: .6 }, { at: { line: 1, f: 1, dt: 1.7 }, sfx: 'pluck' }],
      lines: { by: 'way', cases: {
        buy: [{ who: 'azhou', text: '可我没退股，也想要点现钱。', style: 'sulky' }, { who: 'aman', text: '自己舀呀！', style: 'laughing' }],
        cash: [{ who: 'husan', text: '我不要现钱，我就要满坛！', style: 'stamping his foot' }, { who: 'aman', text: '自己倒回去呀！', style: 'laughing' }],
      }, fallback: [] },
      scene: c => { const buy = c.vars.way === 'buy', e = c.at(1, 1), a = ramp(c.t, e + .1, e + .6), b = ramp(c.t, e + .8, e + 1.4), v = buy ? P - DIV * ramp(c.t, e + .5, e + .8) : P - DIV + DIV * ramp(c.t, e + .8, e + 1.2), lx = lerp(1000, 800, a), ly = lerp(330, 400, a) - b * (buy ? 150 : 30); return <Cam c={c} path={[[0, 800, 450, 1.05], [e, 800, 450, 1.08], [e + 1.6, 800, 420, 1.18]]}><Backdrop set="tea" soft={.7} />
        <Actor c={c} who={buy ? 'azhou' : 'husan'} pose={(buy ? [[0, 'oops'], [e + .9, 'hail']] : [[0, 'broke'], [e + 1.1, 'smug']]) as never} face="L" x={1220} y={1120} h={900} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'point']]} x={370} y={1120} h={880} shadow={false} />
        <Desk y={740} x0={-100} x1={1700} d={80} legs={false} /><Jar x={800} y={710} h={330} v={v} t={c.t} /><path d={`M660 ${710 - 330 * 200 / 230}H940`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="14 10" />
        {a > 0 && <Ladle x={buy ? lerp(lx, 1010, b) : lx} y={ly} k={1.15} rot={buy ? -8 * b : -60 * b} full={buy ? +(c.t > e + .5) : 1 - b} />}</Cam> },
    },
  ],
}
export default film

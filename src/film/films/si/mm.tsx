import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Boat, C, Cam, E, Fade, Formula, T, Tag, fmt, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Desk, Moon } from './_parts.tsx'

// 课文的数，单位是万元：每年挣 1，资产该给 10%，值 10；借 3，利率 5%，股东要 12.14%。年景好坏上下两成是自设
const X = 1, R0 = .1, RD = .05, V = X / R0, D0 = 3, SWING = .2
const re = (d: number) => R0 + (R0 - RD) * d / (V - d), pct2 = (v: number) => fmt(v * 100, 2) + '%', wan = (v: number) => +v.toFixed(1) + ''

/* —— 月饼：从正上方看。整块的面积是铺子值多少，债主那块不动，股东那块跟着年景忽大忽小 —— */
const CRUST = '#a8632b', FACE = '#cf8f45', LIGHT = '#e6b468'
const pie = (r: number, a: number, b: number) => { const p = (t: number) => `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`; return b - a > Math.PI * 1.9999 ? `M0 ${-r}A${r} ${r} 0 1 1 -.1 ${-r}Z` : `M0 0L${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}Z` }
function Slice({ r, a, b, tint, tag }: { r: number; a: number; b: number; tint?: string; tag?: ReactNode }) {
  const n = Math.max(3, Math.round((b - a) / (Math.PI * 2) * 28)), m = (a + b) / 2
  return <g><path d={pie(r, a, b)} fill="#1a1008" opacity=".28" transform="translate(12 16)" />
    {Array.from({ length: n }, (_, i) => { const t = a + (i + .5) / n * (b - a); return <circle key={i} cx={Math.sin(t) * r * .965} cy={-Math.cos(t) * r * .965} r={r * .1} fill={CRUST} stroke={C.zhe} strokeWidth="3" /> })}
    <path d={pie(r * .97, a, b)} fill={FACE} stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" /><path d={pie(r * .82, a, b)} fill="none" stroke={CRUST} strokeWidth="7" opacity=".7" />
    {Array.from({ length: Math.max(1, Math.round(n / 3.5)) }, (_, i, all = Math.max(1, Math.round(n / 3.5))) => { const t = a + (i + .5) / all * (b - a), k = Math.min(1, (b - a) * .9); return <g key={i} transform={`translate(${Math.sin(t) * r * .56} ${-Math.cos(t) * r * .56}) rotate(${t * 180 / Math.PI}) scale(${r / 260 * k})`}><path d="M0 34Q-46 10 -30 -26Q-10 -46 0 -18Q10 -46 30 -26Q46 10 0 34Z" fill={LIGHT} stroke={CRUST} strokeWidth="5" /></g> })}
    {tint && <path d={pie(r * .97, a, b)} fill={tint} opacity=".48" />}{tag && <g transform={`translate(${Math.sin(m) * r * .5} ${-Math.cos(m) * r * .5})`}>{tag}</g>}</g>
}
/** d 借了多少，s 今年好坏（−1..1），gap 刀口拉开多少，cut 刀切到哪 */
function Cake({ x, y, r = 250, d = 0, s = 0, gap = 0, names, rot = 0 }: { x: number; y: number; r?: number; d?: number; s?: number; gap?: number; names?: boolean; rot?: number }) {
  const th = Math.PI * 2 * d / V, half = th / 2, mid = Math.PI * 1.5, a = mid - half, b = mid + half, re2 = r * Math.sqrt(Math.max(.02, (V * (1 + SWING * s) - d) / (V - d)))
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}><g transform={`translate(${gap * .5} 0)`}><Slice r={re2} a={b} b={a + Math.PI * 2} tint={names && d ? C.zhusha : undefined} /></g>{d > 0 && <g transform={`translate(${-gap} 0)`}><Slice r={r} a={a} b={b} tint={names ? C.shiqing : undefined} /></g>}</g>
}
/** 一把切饼的刀，(x,y) 是刀尖 */
const Knife = ({ x, y, rot = 0, k = 1 }: { x: number; y: number; rot?: number; k?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} stroke={C.zhe} strokeWidth="4" strokeLinejoin="round"><path d="M0 0Q38 -60 40 -190H-14Q-16 -70 0 0Z" fill="#d9e2df" /><path d="M0 0Q-13 -70 -11 -186" stroke="#fff" strokeWidth="6" fill="none" /><path d="M-20 -190H46V-212H-20Z" fill={C.nijin} /><path d="M-8 -212H34L38 -330Q14 -346 -10 -330Z" fill="#6d2c1d" /></g>
const Plate = ({ x, y, r = 300 }: { x: number; y: number; r?: number }) => <g><ellipse cx={x + 14} cy={y + 22} rx={r} ry={r} fill="#1a1008" opacity=".25" /><circle cx={x} cy={y} r={r} fill="#dfe8df" stroke={C.shiqing} strokeWidth="8" /><circle cx={x} cy={y} r={r * .93} fill="none" stroke={C.shiqing} strokeWidth="3" opacity=".6" /></g>
const wave = (t: number) => Math.sin(t * 1.5) * .78 + Math.sin(t * 2.63 + 1) * .22

/** 船头一只大盘子，饼跟着年景胀缩 */
function Deck({ c, d, big = true }: { c: FrameCtx; d: number; big?: boolean }) {
  const s = wave(c.t), rot = sway(c.t, 2.4, 4.2), e = V * (1 + SWING * s) - d, hit = SWING * V / (V - d)
  return <><Backdrop set="river" /><path d={`M-200 560Q200 ${530 + s * 26} 600 560T1400 560T2200 560V1300H-200Z`} fill="#3c8d88" opacity=".85" /><path d={`M-200 560Q200 ${530 + s * 26} 600 560T1400 560T2200 560`} fill="none" stroke="#f3edcb" strokeWidth="5" />
    <g transform={`rotate(${rot} 560 760)`}><Boat c={c} kind="skiff" x={560} y={800} w={1150} /><Plate x={560} y={390} r={312} /><Cake x={560} y={390} r={246} d={d} s={s} gap={d ? 12 : 0} names /></g>
    {big && <><T x={1230} y={110} size={42} halo color={C.shiqing}>债主那块</T><BigNum v={d} x={1230} y={190} size={86} fmt={wan} unit="万" color={C.shiqing} />
      <T x={1230} y={290} size={42} halo color={C.zhusha}>股东那块</T><BigNum v={e} x={1230} y={372} size={86} fmt={wan} unit="万" color={C.zhusha} /><T x={1230} y={436} size={44} halo>{`晃 ±${fmt(hit * 100, 0)}%`}</T>
      <Tag x={1230} y={540} size={46} color={C.zhusha}>{`股东要 ${pct2(re(d))}`}</Tag></>}</>
}

const same: Line = { who: 'narrator', text: '还是十万。债主切走三万，股东剩下七万，铺子每年挣的，还是那一万。刀怎么下，饼都是那一个。' }
const film: Film = {
  id: 'mm', title: '分月饼', music: 'xing',
  logline: '切八块，比切四块吃得多？中秋夜，胡三和钱婆婆算的，是同一笔糊涂账。',
  poster: { beat: 'open', t: 2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'pluck' }],
      lines: [
        { who: 'husan', text: '切八块！八块，比四块吃得多！', style: 'absolutely certain, hungry' },
        { who: 'aman', text: '……不还是那一个饼？', style: 'incredulous' },
        { who: 'qianpo', text: '那你借我三万块便宜钱，换掉股东的份子，铺子不就更值钱了？', style: 'silky, tempting' },
      ],
      scene: c => <Cam c={c} path={[[0, 1010, 430, 1.25], [c.at(1), 860, 440, 1.12], [c.at(2) - .1, 800, 440, 1.08], [c.at(2) + .5, 560, 430, 1.26]]}><Backdrop set="tea" soft={.4} dim={.32} /><Moon x={620} y={170} r={74} />
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(2) - .1, 'giggle']]} face="R" x={330} y={1060} h={840} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'doubt'], [c.at(2, .5), 'think']]} x={790} y={1060} h={820} shadow={false} /><Actor c={c} who="husan" pose="hype" x={1270} y={1070} h={820} shadow={false} />
        <Desk y={690} x0={-100} x1={1700} d={120} /><g transform="translate(1010 632) scale(1 .36)"><Plate x={0} y={0} r={170} /><Cake x={0} y={-10} r={138} /></g></Cam>,
    },
    {
      kind: 'guess', id: 'total', min: 7, max: 14, step: .1, start: 13, auto: 12, truth: V, show: '{} 万元',
      lines: [
        { who: 'laozhou', text: '先说好，没有税，也没有倒闭的麻烦。', style: 'raising a finger' },
        { who: 'laozhou', text: '满记没欠债，每年挣一万，值十万。借三万，买回三万的份子，一共值多少？' },
      ],
      prompt: '借 3 万，买回 3 万的股份。铺子一共值多少？',
      scene: c => { const v = +c.vars.total; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="tea" soft={1} dim={.35} /><Desk y={716} x0={-100} x1={1700} d={70} legs={false} />
        <Plate x={470} y={390} r={278} /><Cake x={470} y={390} r={220 * Math.sqrt(v / V)} /><T x={1110} y={150} size={44} halo>你猜，一共值</T><BigNum v={v} x={1110} y={280} size={132} fmt={wan} unit="万元" color={C.zhusha} />
        <T x={1110} y={420} size={42} halo>借钱以前，值 10 万</T><T x={1110} y={500} size={38} halo>没有税，没有倒闭的麻烦</T></Cam> },
    },
    {
      kind: 'shot', id: 'cut', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .13 }, sfx: 'wood', gain: .9 }],
      lines: { by: 'total', cases: {
        low: [{ who: 'laozhou', text: '没变少。', style: 'plain' }, same], near: [{ who: 'laozhou', text: '哟，没上当。', style: 'pleased' }, same], high: [{ who: 'laozhou', text: '一分没多。', style: 'plain' }, same],
      }, fallback: [] },
      scene: c => { const k = c.at(1, .12), q = ramp(c.t, k, k + .5, E.out), drop = ramp(c.t, k - .45, k, E.in), up = ramp(c.t, k + .35, k + .9); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 440, 1.1]]}><Backdrop set="tea" soft={1} dim={.4} /><Desk y={760} x0={-100} x1={1700} d={90} legs={false} />
        <Plate x={800} y={440} r={296} /><Cake x={800} y={440} r={234} d={q > 0 ? D0 : 0} gap={q * 26} names={q > .4} />
        {drop > 0 && up < 1 && <Knife x={700} y={lerp(-60, 370, drop) - up * 700} rot={-18} k={1.25} />}
        <Fade c={c} from={k + .3}><T x={280} y={330} size={46} halo color={C.shiqing}>债主</T><T x={280} y={420} size={92} halo color={C.shiqing}>{D0 + ' 万'}</T></Fade><Fade c={c} from={c.at(1, .3)}><T x={1330} y={330} size={46} halo color={C.zhusha}>股东</T><T x={1330} y={420} size={92} halo color={C.zhusha}>{V - D0 + ' 万'}</T></Fade>
        <Fade c={c} from={c.at(1, .75)}><T x={800} y={112} size={84} halo>{`${D0} + ${V - D0} = ${wan(V)} 万`}</T></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'debt', min: 1, max: 7, step: .5, start: 1, auto: 5, show: '债 {} 万', bands: [{ max: 2.5, id: 'thin' }, { max: 7, id: 'fat' }],
      lines: [{ who: 'laozhou', text: '可年景有好有坏。你来下刀，看谁在晃。', style: 'inviting' }],
      prompt: '债主那块切多大？看两块谁在晃',
      scene: c => <Cam c={c} path={[[0, 800, 450, 1]]}><Deck c={c} d={+c.vars.debt} /></Cam>,
    },
    {
      kind: 'shot', id: 'shake', enter: 'cut', pad: .9, cues: [{ at: .1, sfx: 'water', gain: .4 }],
      lines: { by: 'debt', cases: {
        thin: [{ who: 'azhou', text: '债少，还算稳。再切大点儿，我可要加价！', style: 'warning, half joking' }],
        fat: [{ who: 'azhou', text: '晃死我了！债主纹丝不动，全晃在我这儿！加价！', style: 'seasick, indignant' }],
      }, fallback: [] },
      scene: c => { const s = wave(c.t); return <Cam c={c} path={[[0, 640, 440, 1.12], [c.dur, 760, 440, 1.2]]}><Deck c={c} d={+c.vars.debt} big={false} /><Actor c={c} who="azhou" pose={c.vars['debt.band'] === 'fat' ? [[0, 'oops'], [c.at(0, .6), 'hail']] : 'muse'} face="L" x={1200} y={980} h={740} tilt={s * (c.vars['debt.band'] === 'fat' ? 9 : 3)} shadow={false} /><path d="M900 772H1700V1300H900Z" fill="#6b4a2c" stroke={C.zhe} strokeWidth="5" /></Cam> },
    },
    {
      kind: 'shot', id: 'price', enter: 'ink', pad: .8, cues: [{ at: { line: 0, f: .85 }, sfx: 'stamp' }],
      lines: [{ who: 'narrator', text: '债是便宜，只要五厘。可股东晃得凶，就多要。这头省下的，那头刚好吃回去。平均下来，还是一成。' }],
      scene: c => { const d = +c.vars.debt, w = 1000 * d / V, x0 = 300, f = c.at(0, .5), g = ramp(c.t, c.at(0, .3), c.at(0, .48)), h = (r: number) => r * 2300, y = 600; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.04]]}><Backdrop set="silk" />
        {/* 宽是各占多少，高是各要多少；推平还是一成 */}
        <path d={`M${x0} ${y}V${y - h(RD)}h${w}V${y}Z`} fill={C.shiqing} stroke={C.zhe} strokeWidth="4" /><path d={`M${x0 + w} ${y}V${y - h(lerp(R0, re(d), g))}H${x0 + 1000}V${y}Z`} fill={C.zhusha} stroke={C.zhe} strokeWidth="4" />
        <path d={`M${x0 - 60} ${y - h(R0)}H${x0 + 1060}`} stroke={C.mo} strokeWidth="6" strokeDasharray="20 14" /><T x={x0 - 80} y={y - h(R0) + 14} size={46} anchor="end">10%</T>
        <T x={x0 + w / 2} y={y - 22} size={d < 1.5 ? 36 : 42} color="#f6e6c8">5%</T><T x={x0 + w + (1000 - w) / 2} y={y - 40} size={54} color="#f6e6c8">{pct2(lerp(R0, re(d), g))}</T>
        <T x={x0 + w / 2} y={y + 56} size={40} color={C.shiqing}>债主</T><T x={x0 + w + (1000 - w) / 2} y={y + 56} size={40} color={C.zhusha}>股东</T>
        <Formula c={c} at={f} x={800} y={732} size={60} tex={String.raw`\k{e}{${fmt(100 - d * 10, 0)}\%\times ${fmt(re(d) * 100, 2)}\%}+\k{d}{${fmt(d * 10, 0)}\%\times 5\%}=\k{w}{10\%}`} parts={{ d: { at: f, color: C.shiqing }, e: { at: f + .4, color: C.zhusha }, w: { at: c.at(0, .86) } }} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'use', enter: 'cut', pad: .7, cues: [{ at: { line: 2, f: .9 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'aman', text: '白忙一场？那谁还借钱啊？', style: 'baffled' },
        { who: 'laozhou', text: '没有税、没有倒闭的麻烦，借多借少，一个样。饼有多大，看铺子一年挣多少，不看分给谁。', style: 'calm' },
        { who: 'qianpo', text: '……那我这三万，还借不借？', style: 'deflated, coin in hand' },
      ],
      scene: c => { const d = 3 + Math.round(Math.sin(c.t * 1.1) * 2); return <Cam c={c} path={[[0, 640, 430, 1.2], [c.at(1) - .1, 640, 430, 1.2], [c.at(1) + .5, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.04], [c.at(2) + .4, 1090, 430, 1.3]]}><Backdrop set="tea" soft={.6} dim={.3} />
        <Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1, .5), 'think']]} x={330} y={1090} h={840} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'wait']]} x={690} y={1070} h={800} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1, .4), 'weigh'], [c.at(2) - .1, 'stern']]} x={1370} y={1090} h={840} shadow={false} />
        <Desk y={740} x0={-100} x1={1700} d={110} /><Plate x={1040} y={560} r={170} /><Cake x={1040} y={560} r={134} d={d} gap={14} names /><Fade c={c} from={c.at(1, .42)} to={c.at(2)}><T x={1040} y={340} size={56} halo>还是 10 万</T></Fade></Cam> },
    },
    {
      kind: 'choose', id: 'buy', auto: 'buy',
      lines: [
        { who: 'husan', text: '月饼一百！切好的，只多收五块！', style: 'hawking like a street vendor' },
        { who: 'aman', text: '切好的？省事。', style: 'tempted' },
      ],
      prompt: '切好的贵 5 块。买，还是自己切？',
      options: [{ id: 'buy', text: '买切好的，105' }, { id: 'self', text: '买整个，自己切，100' }],
      scene: c => { const v = String(c.vars.buy), o = (id: string) => v && v !== id ? .45 : 1; return <Cam c={c} path={[[0, 800, 450, 1.03]]}><Backdrop set="market" soft={.8} dim={.3} /><Actor c={c} who="husan" pose="hype" x={1330} y={1180} h={960} shadow={false} /><Desk y={716} x0={-60} x1={1130} d={80} legs={false} />
        <g opacity={o('self')}><Plate x={300} y={390} r={210} /><Cake x={300} y={390} r={166} /><Tag x={300} y={640} size={48}>整个 100</Tag></g><g opacity={o('buy')}><Plate x={790} y={390} r={210} /><Cake x={790} y={390} r={166} d={D0} gap={18} /><Tag x={790} y={640} size={48} color={C.zhusha}>切好的 105</Tag></g></Cam> },
    },
    {
      kind: 'shot', id: 'self', enter: 'cut', pad: .7, cues: v => v.buy === 'buy' ? [{ at: { line: 0, f: .1 }, sfx: 'wood' }] : [{ at: { line: 0, f: .1 }, sfx: 'wood' }],
      lines: { by: 'buy', cases: {
        buy: [{ who: 'azhou', text: '我自己来一刀。瞧，跟你那份一样，省五块。', style: 'smug, casual' }, { who: 'narrator', text: '借钱也一样。股东自己就能借，铺子替他借，值不了更多钱。' }],
        self: [{ who: 'aman', text: '刀在我手上，凭什么多给你五块？', style: 'triumphant' }, { who: 'narrator', text: '借钱也一样。股东自己就能借，铺子替他借，值不了更多钱。' }],
      }, fallback: [] },
      scene: c => { const buy = c.vars.buy === 'buy', k = c.at(0, .12), q = ramp(c.t, k, k + .4, E.out), dn = ramp(c.t, k - .35, k, E.in), up = ramp(c.t, k + .3, k + .8), two = c.at(1); return <Cam c={c} path={[[0, 800, 450, 1.08], [two, 800, 450, 1.08], [two + .8, 800, 430, 1]]}><Backdrop set="market" soft={.7} dim={.3} />
        <Actor c={c} who={buy ? 'azhou' : 'aman'} pose={(buy ? [[0, 'muse']] : [[0, 'proud'], [k, 'point']]) as never} x={330} y={1110} h={860} shadow={false} /><Actor c={c} who={buy ? 'aman' : 'husan'} pose={(buy ? [[0, 'think'], [c.at(0, .7), 'regret']] : [[0, 'hype'], [c.at(0, .6), 'broke']]) as never} face="L" x={1290} y={1110} h={860} shadow={false} />
        <Desk y={740} x0={-100} x1={1700} d={90} legs={false} /><Plate x={640} y={480} r={200} /><Cake x={640} y={480} r={156} d={q > 0 ? D0 : 0} gap={q * 18} />{up < 1 && <Knife x={590} y={lerp(140, 440, dn) - up * 600} rot={-16} />}
        <Plate x={1010} y={480} r={200} /><Cake x={1010} y={480} r={156} d={D0} gap={18} /><Fade c={c} from={k + .4}><Tag x={640} y={240} size={46} color={C.shilv}>100</Tag><Tag x={1010} y={240} size={46} color={C.zhusha}>105</Tag></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.8, cues: [{ at: { line: 0, f: 1, dt: .15 }, sfx: 'wood', gain: 1 }, { at: { line: 1, f: 1, dt: .3 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '债主一块，股东一块，分完了！', style: 'satisfied, ready to eat', rest: .7 },
        { who: 'laozhou', text: '慢着。收税的，还没切呢。', style: 'quiet, ominous' },
      ],
      scene: c => { const k = c.at(0, 1) + .15, dn = ramp(c.t, k - .22, k, E.in), shake = c.t > k ? Math.sin((c.t - k) * 60) * 9 * Math.exp(-(c.t - k) * 7) : 0; return <Cam c={c} path={[[0, 800, 450, 1.02], [k + .3, 800, 450, 1.02], [c.dur, 830, 400, 1.24]]}><Backdrop set="tea" soft={.9} dim={.42} /><Moon x={800} y={150} r={80} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [k, 'shock']]} x={330} y={1100} h={860} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'wait']]} x={1290} y={1100} h={860} shadow={false} />
        <g transform={`translate(0 ${shake})`}><Desk y={760} x0={-100} x1={1700} d={120} legs={false} /><Plate x={800} y={490} r={240} /><Cake x={800} y={490} r={190} d={D0} gap={20} names />{c.t > k - .24 && <Knife x={900} y={lerp(-120, 500, dn)} rot={14} k={1.3} />}</g>
        <Fade c={c} from={c.at(1, .55)}><g transform={`translate(${900 + 78} ${500 - 330}) rotate(14)`}><path d="M-44 -46H44V46H-44Z" fill={C.zhusha} stroke={C.nijin} strokeWidth="5" /><T x={0} y={22} size={64} color="#f6e6c8">税</T></g></Fade></Cam> },
    },
  ],
}

export default film

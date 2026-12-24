import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, CoinRain, E, Face, Prop, Seal, Slip, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Bolt } from './_parts.tsx'

// 单位：千元。课文「满记第二年」：收入 400、成本 240、应收 90、存货 84、应付 46、现金 25.5
const REV = 400, COST = 240, AR = 90, INV = 84, AP = 46, CASH = 25.5
const DIO = INV / COST * 365, DSO = AR / REV * 365, DPO = AP / COST * 365, CYCLE = DIO + DSO - DPO // 127.75 + 82.1 − 70.0 = 139.9 天
const HELD = AR + INV - AP, DEP = .3 // 困住 128；定金三成，假设做伞之前就付
type Deal = 'full' | 'half' | 'first'
const dealOf = (c: FrameCtx) => (['full', 'half', 'first'].includes(String(c.vars.deal)) ? c.vars.deal : 'full') as Deal
/** 订单翻倍（或加半倍）之后，还要再垫多少。d 是客栈几天付账 */
const more = (k: Deal, d = DSO) => { const ar = AR * d / DSO; return k === 'full' ? INV + ar - AP : k === 'half' ? (INV + ar - AP) / 2 : INV - DEP * REV * DIO / 365 + ar * (1 - DEP) - AP }
const spare = (d = DSO) => CASH + AR * (1 - d / DSO) // 抽屉里的钱，加上老欠条提前收回来的
const yuan = (v: number) => fmt(v * 1000, 0)

/* —— 绕江的路。从铺子出去，顺着江湾绕一圈回来，全长 210 天 —— */
const FULL = DIO + DSO, CX = 850, CY = 400, RX = 590, RY = 236
const ROAD = (() => { const p: [number, number, number][] = []; let L = 0, px = 0, py = 0; for (let i = 0; i <= 600; i++) { const a = (193 + i / 600 * 334) / 180 * Math.PI, wob = 1 + .05 * Math.sin(a * 5), x = CX + RX * wob * Math.cos(a), y = CY + RY * wob * Math.sin(a); if (i) L += Math.hypot(x - px, y - py); p.push([x, y, L]); px = x; py = y } return p.map(([x, y, l]) => [x, y, l / L] as const) })()
function at(day: number): [number, number, number] { // x, y, 朝向（弧度）
  const f = clamp(day / FULL); let i = 1; while (i < ROAD.length - 1 && ROAD[i][2] < f) i++
  const a = ROAD[i - 1], b = ROAD[i], q = clamp((f - a[2]) / (b[2] - a[2])); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), Math.atan2(b[1] - a[1], b[0] - a[0])]
}
const off = (day: number, s: number): [number, number] => { const [x, y, a] = at(day); return [x + Math.sin(a) * s, y - Math.cos(a) * s] }
const STEP = CYCLE / 128 // 一枚铜钱一千文，十二万八排成一百二十八枚
/** 一列铜钱。from..to 是天数，side 是离路中间多远，p 是疏密，fill 之前是真钱、之后是空位 */
function Row({ c, from, to, side = 0, p = 1, fill = 1, w = 42 }: { c: FrameCtx; from: number; to: number; side?: number; p?: number; fill?: number; w?: number }) {
  const n = Math.max(0, Math.floor((to - from) / STEP)), go = c.t * .9 % 1
  return <>{Array.from({ length: n }, (_, i) => { if (Math.floor((i + 1) * p) === Math.floor(i * p)) return null; const real = i < n * fill, [x, y] = off(from + (i + (real && fill >= 1 ? go : .5)) * STEP, side); return real ? <Coin key={i} x={x} y={y} w={w} rot={i * 23} /> : <circle key={i} cx={x} cy={y} r={w * .32} fill="#0b2233" fillOpacity=".35" stroke="#f0e0b8" strokeWidth="2" strokeDasharray="4 4" opacity=".75" /> })}</>
}
/** 舞龙的龙头 */
function Head({ day, side = 0, s = 1, c }: { day: number; side?: number; s?: number; c: FrameCtx }) {
  const [x, y] = off(day, side), a = at(day)[2], flip = Math.cos(a) < 0 ? -1 : 1
  return <g transform={`translate(${x} ${y}) rotate(${a / Math.PI * 180 + sway(c.t, 6, .8)}) scale(${s} ${s * flip})`} stroke="#3a140a" strokeWidth="3" strokeLinejoin="round"><path d="M-30 -20Q-52 -44 -66 -34M-22 -26Q-34 -58 -54 -60" fill="none" stroke={C.nijin} strokeWidth="8" strokeLinecap="round" /><path d="M-36 -24Q0 -42 26 -20Q48 -18 52 -4L20 4L50 14Q30 34 -4 28Q-34 28 -44 0Z" fill={C.zhusha} /><path d="M-36 -6Q-60 0 -40 14M-34 10Q-54 22 -30 26" fill="#e8b44c" /><circle cx="6" cy="-12" r="9" fill="#fff6da" /><circle cx="9" cy="-12" r="4" fill="#111" stroke="none" /><path d={`M46 -8q24 ${-10 + sway(c.t, 8, 1)} 36 4M44 12q20 ${8 + sway(c.t, 8, 1.3)} 34 0`} fill="none" stroke={C.nijin} strokeWidth="4" strokeLinecap="round" /></g>
}
const STOPS: [number, string, number, number][] = [[0, '布到铺子', 60, -58], [DPO, '付阿舟的钱', 0, -52], [DIO, '伞交给客栈', -30, 78], [FULL, '客栈付钱', 150, 74]]
function Map({ c, stops = 4, dim = .28, drawer, children }: { c: FrameCtx; stops?: number; dim?: number; drawer?: number; children?: ReactNode }) {
  const d = ROAD.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  return <g><Backdrop scene="zhang" pan={.5} dim={dim} /><path d={d} fill="none" stroke="#160b05" strokeWidth="98" strokeLinecap="round" opacity=".6" /><path d={d} fill="none" stroke="#5b3a22" strokeWidth="88" strokeLinecap="round" /><path d={d} fill="none" stroke="#7a5433" strokeWidth="72" strokeLinecap="round" opacity=".5" />
    {children}
    {STOPS.slice(0, stops).map(([day, name, dx, dy]) => { const [x, y] = at(day); return <Tag key={name} x={x + dx} y={y + dy} size={36}>{name}</Tag> })}
    <Prop name="village" x={142} y={456} w={236} /><Tag x={142} y={496} size={38} color={C.zhusha}>满记</Tag>{drawer !== undefined && <><T x={150} y={568} size={36} halo>抽屉里</T><BigNum v={Math.round(drawer * 10) * 100} x={150} y={630} size={56} color={drawer < 0 ? C.zhusha : C.mo} /></>}</g>
}
/** 一挂鞭炮，burn 0..1 从下往上炸 */
function Crackers({ c, x, y, n = 13, burn = 0 }: { c: FrameCtx; x: number; y: number; n?: number; burn?: number }) {
  const left = Math.ceil(n * (1 - burn)); return <g transform={`rotate(${sway(c.t, burn > 0 && burn < 1 ? 5 : 2, burn > 0 ? .4 : 2.4)} ${x} ${y})`}><path d={`M${x} ${y}V${y + left * 24}`} stroke="#5a2a12" strokeWidth="5" />{Array.from({ length: left }, (_, i) => [-1, 1].map(s => <g key={`${i}${s}`} transform={`translate(${x + s * 5} ${y + 16 + i * 24}) rotate(${s * -58})`}><rect x="-8" y="0" width="16" height="38" rx="3" fill="#c23a26" stroke="#4a140c" strokeWidth="2.5" /><path d="M-8 9H8" stroke={C.nijin} strokeWidth="4" /></g>))}
    {burn > 0 && burn < 1 && Array.from({ length: 16 }, (_, i) => { const a = hash(i, Math.floor(c.t * 14)) * 6.28, r = 24 + hash(i, Math.floor(c.t * 14) + 9) * 110; return <path key={i} d={`M${x + Math.cos(a) * r * .35} ${y + left * 24 + Math.sin(a) * r * .35}L${x + Math.cos(a) * r} ${y + left * 24 + Math.sin(a) * r}`} stroke={i % 2 ? '#ffe7a0' : '#ff8a4a'} strokeWidth="7" strokeLinecap="round" /> })}</g>
}
/** 从铜钱变布、变伞、变欠条、再变回铜钱的那一枚 */
function Pilgrim({ day, c }: { day: number; c: FrameCtx }) {
  const [x, y0] = at(day), y = y0 - 34 - Math.abs(Math.sin(c.t * 5)) * 16, k = day < 26 ? 0 : day < 84 ? 1 : day < DIO ? 2 : day < FULL - 12 ? 3 : 4
  return <g><ellipse cx={x} cy={y0 + 8} rx="44" ry="11" fill="#140a04" opacity=".4" />{k === 0 || k === 4 ? <Coin x={x} y={y - 14} w={108} rot={day * 9} /> : k === 1 ? <><Bolt x={x} y={y + 30} w={170} h={36} i={0} /><Bolt x={x} y={y - 6} w={150} h={36} i={1} /></> : k === 2 ? <Umbrella x={x} y={y + 40} h={180} red /> : <Slip x={x} y={y - 40} h={170} cols={['欠条']} size={46} rot={sway(c.t, 5, 1)} />}</g>
}

/** 数天数：库里躺着的、客栈欠着的，减去阿舟肯等的，剩下的排成一条龙 */
function Days({ c, a, b, free = 0, march = 0, long, sum }: { c: FrameCtx; a: number; b: number; free?: number; march?: number; long?: boolean; sum?: boolean }) {
  const seg = (f: number, t: number, color: string, w = 24) => t - f < .5 ? null : <path d={Array.from({ length: 80 }, (_, i) => { const p = at(lerp(f, t, i / 79)); return `${i ? 'L' : 'M'}${p[0]} ${p[1]}` }).join('')} fill="none" stroke={color} strokeWidth={w} />
  return <Map c={c}>{seg(0, a * DIO, C.shiqing)}{seg(DIO, DIO + b * DSO, C.zhusha)}{seg(0, DPO * free, '#8fa79d', 30)}<Row c={c} from={DPO} to={DPO + march} />{march > 2 && <Head c={c} day={DPO + march} s={1.15} />}
    {a > 0 && <T x={850} y={300} size={44} halo color={C.shiqing}>{`库里 ${Math.round(a * DIO)} 天`}</T>}{b > 0 && <T x={850} y={362} size={44} halo color={C.zhusha}>{`客栈欠 ${Math.round(b * DSO)} 天`}</T>}{free > 0 && <T x={850} y={424} size={44} halo o={free}>{`阿舟肯等 −${Math.round(DPO)} 天`}</T>}
    {long && <T x={850} y={500} size={60} halo color={C.zhusha}>{`长 ${Math.round(CYCLE)} 天`}</T>}{sum && <BigNum v={HELD * 1000} x={850} y={594} size={88} unit="元" />}</Map>
}

const film: Film = {
  id: 'working-capital', title: '钱出远门', music: 'xing',
  logline: '订单翻了一倍，全铺子放鞭炮，只有老周去数抽屉。钱都上哪儿了？',
  poster: { beat: 'dragon', t: 8 },
  beats: [
    {
      kind: 'shot', id: 'news', enter: 'cut', cues: [{ at: .1, sfx: 'page' }, { at: { line: 2, f: 0, dt: -.1 }, sfx: 'wood' }],
      lines: [
        { who: 'aman', text: '客栈来信！要的伞，翻一倍！', style: 'thrilled, shouting' },
        { who: 'azhou', text: '放炮！放炮！', style: 'whooping' },
        { who: 'laozhou', text: '先别响。抽屉里，只有两万五千五。', style: 'dry, stopping the party' },
        { who: 'aman', text: '生意这么好，钱呢？', style: 'puzzled' },
      ],
      scene: c => { const t2 = c.at(2), t3 = c.at(3)
        return <Cam c={c} path={[[0, 700, 440, 1.12], [t2 - .2, 740, 440, 1.16], [t2 + .4, 1090, 500, 1.4], [t3 - .1, 1090, 500, 1.42], [t3 + .6, 880, 460, 1.12]]}><Backdrop set="shop" dim={.12} />
          <path d="M150 210L330 180" stroke="#5a3a1e" strokeWidth="14" strokeLinecap="round" /><Crackers c={c} x={318} y={184} n={15} />
          <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1) - .1, 'hail'], [t2 + .2, 'oops']]} face="R" x={480} y={846} h={600} />
          <Actor c={c} who="aman" pose={[[0, 'cheer'], [t3 - .1, 'doubt']]} x={800} y={850} h={590} />
          <Slip x={940} y={350 + sway(c.t, 6, 1.6)} h={210} cols={['伞要双份']} size={40} rot={7} />
          <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [t2 - .1, 'wait'], [t3 + .4, 'sigh']]} x={1250} y={850} h={590} />
          {c.t > t2 - .1 && <g opacity={ramp(c.t, t2 - .1, t2 + .2)}><path d="M920 610H1130V700H920Z" fill="#4e2b1a" stroke="#22110a" strokeWidth="6" />{Array.from({ length: 25 }, (_, i) => <Coin key={i} x={942 + i % 9 * 21} y={632 + Math.floor(i / 9) * 22} w={34} rot={i * 40} />)}<path d="M908 690H1142V722H908Z" fill="#8d5b34" stroke="#22110a" strokeWidth="5" /><BigNum v={CASH * 1000} x={1025} y={590} size={64} unit="元" /></g>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'trip', pad: 1.3, enter: 'fade', cues: [{ at: { line: 0, f: .5 }, sfx: 'coin' }, { at: { line: 1, f: 1 }, sfx: 'coin' }],
      lines: [
        { who: 'laozhou', text: '钱啊，出远门了。', style: 'storytelling, wistful' },
        { who: 'narrator', text: '钱先变成布，布做成伞，伞换来一张欠条。欠条到期，才变回钱。' },
      ],
      scene: c => { const a = c.at(0, .5), day = ramp(c.t, a, c.at(1, .97), E.lin) * FULL, [x, y] = at(day)
        return <Cam c={c} path={[[0, 440, 370, 1.4], [a, 440, 370, 1.42], [c.at(1, .3), 860, 330, 1.45], [c.at(1, .6), 1120, 440, 1.4], [c.at(1, 1), 640, 460, 1.25], [c.dur, 800, 450, 1]]}><Map c={c} stops={0}><Pilgrim c={c} day={day} />{c.t < a && <Face c={c} who="laozhou" pose="wait" x={430} y={330} r={96} />}</Map>{day >= FULL && <CoinRain c={c} from={c.at(1, .97)} x={x} y={y - 40} n={8} />}</Cam> },
    },
    {
      kind: 'shot', id: 'span', pad: .3, enter: 'cut', cues: [{ at: { line: 0, f: .1 }, sfx: 'sweep' }, { at: { line: 0, f: .6 }, sfx: 'sweep' }],
      lines: [{ who: 'laozhou', text: '布和伞，库里躺一百二十八天。客栈再欠八十二天。', style: 'counting briskly on fingers' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.06], [c.dur, 800, 450, 1.02]]}><Days c={c} a={ramp(c.t, c.at(0, .15), c.at(0, .52), E.lin)} b={ramp(c.t, c.at(0, .6), c.at(0, 1), E.lin)} /></Cam>,
    },
    {
      kind: 'shot', id: 'dragon', pad: .9, enter: 'cut', cues: [{ at: { line: 1, f: 0 }, sfx: 'sweep' }, { at: { line: 1, f: 1 }, sfx: 'drum' }],
      lines: [
        { who: 'laozhou', text: '头七十天，阿舟肯等，不用你垫。', style: 'brisk, crediting him' },
        { who: 'aman', text: '剩下一百四十天，全是我的钱在外头跑？！', style: 'realising, aghast' },
        { who: 'laozhou', text: '十二万八。一条长龙。', style: 'landing the point' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1]]}><Days c={c} a={1} b={1} free={ramp(c.t, .2, c.at(0, .7))} march={ramp(c.t, c.at(0, .8), c.at(1, 1), E.io) * CYCLE} long={c.t > c.at(1)} sum={c.t > c.at(2, .1)} /></Cam>,
    },
    {
      kind: 'choose', id: 'deal', auto: 'full',
      lines: [{ who: 'narrator', text: '伞翻一倍，天数不变，龙就粗一倍。抽屉里就这么点钱，这一单怎么接？' }],
      prompt: '这一单，怎么接？',
      options: [{ id: 'full', text: '全接：机会难得' }, { id: 'half', text: '接一半：稳着点' }, { id: 'first', text: '全接，先收三成定金' }],
      scene: c => { const k = String(c.vars.deal), pick = k !== '' && c.picked >= 0, g = ramp(c.t, c.at(0, .3), c.at(0, .5)), p = !pick ? 1 : k === 'half' ? .5 : k === 'first' ? more('first') / HELD : 1
        return <Map c={c} drawer={CASH}><Row c={c} from={DPO} to={FULL} side={21 * g} />{g > 0 && <g opacity={g}><Row c={c} from={DPO} to={FULL} side={-21} p={p} fill={0} /></g>}<Head c={c} day={FULL} s={1.15} />
          <T x={850} y={330} size={48} halo>{`长 ${Math.round(CYCLE)} 天，不变`}</T><T x={850} y={400} size={48} halo color={C.zhusha} o={g}>{pick && k === 'half' ? '粗半倍' : pick && k === 'first' ? '粗不到半倍' : '粗一倍'}</T>{g > .5 && <T x={850} y={486} size={52} halo>{`还要再垫 ${yuan(pick ? more(dealOf(c)) : HELD)}`}</T>}
        </Map> },
    },
    {
      kind: 'shot', id: 'run', pad: 1.2, enter: 'cut', cues: v => v.deal === 'first' ? [{ at: { line: 0, f: .5 }, sfx: 'coins', gain: .8 }, { at: { line: 1, f: 1 }, sfx: 'wood' }] : [{ at: { line: 0, f: .2 }, sfx: 'drum' }, { at: { line: 0, f: 1 }, sfx: 'wood' }],
      lines: { by: 'deal', cases: {
        full: [{ who: 'laozhou', text: '还要垫十二万八。抽屉里的，只够两成。', style: 'flat' }, { who: 'aman', text: '伞做到一半，停工了？！', style: 'dismayed' }, { who: 'laozhou', text: '订单是满的，抽屉是空的。', style: 'wry' }],
        half: [{ who: 'laozhou', text: '还要垫六万四。抽屉里的，只够四成。', style: 'flat' }, { who: 'aman', text: '只接一半，也断在半路？！', style: 'dismayed' }, { who: 'laozhou', text: '断得晚些。断，还是断。', style: 'wry' }],
        first: [{ who: 'laozhou', text: '这叫先款后货。龙头没出门，钱先进门。', style: 'approving' }, { who: 'aman', text: '要垫的，少了一半多！', style: 'excited' }, { who: 'laozhou', text: '还差一小截。再想想办法。', style: 'encouraging' }],
      }, fallback: [] },
      scene: c => { const k = dealOf(c), need = more(k), q = CASH / need, p = need / HELD, a = c.at(0, .15), b = c.at(0, 1), go = ramp(c.t, a, b, E.out) * q, day = DPO + go * CYCLE, end = at(DPO + q * CYCLE), stop = c.t > b
        return <Cam c={c} path={[[0, 640, 380, 1.3], [a, 640, 350, 1.4], [b, clamp(end[0], 560, 1040), clamp(end[1], 350, 480), 1.5], [c.at(1), clamp(end[0], 560, 1040), clamp(end[1], 350, 480), 1.52], [c.at(1, .8), 800, 450, 1]]}><Map c={c} drawer={CASH * (1 - go / q)}>
          <Row c={c} from={DPO} to={FULL} side={21} /><Row c={{ ...c, t: 0 }} from={DPO} to={FULL} side={-21} p={p} fill={go} /><Head c={stop ? { ...c, t: 0 } : c} day={day} side={-21} s={1.1} />
          {k === 'first' && c.t < c.at(1) && Array.from({ length: 10 }, (_, i) => { const u = clamp((c.t - c.at(0, .45) - i * .1) / .9); return u > 0 && u < 1 && <Coin key={i} x={lerp(760, 200, u)} y={lerp(600, 520, u) - Math.sin(u * Math.PI) * 120} w={54} rot={u * 400} /> })}
          {stop && <Tag x={clamp(end[0] - 20, 520, 1100)} y={end[1] + (end[0] > 1200 ? 130 : -92)} size={42} color={C.zhusha} o={ramp(c.t, b, b + .3)}>钱到这儿就断了</Tag>}
          <Face c={c} who={c.who === 'aman' ? 'aman' : 'laozhou'} pose={(c.who === 'aman' ? (k === 'first' ? 'cheer' : 'shock') : k === 'first' ? 'wait' : 'sigh') as never} x={700} y={330} r={86} />
          <T x={810} y={316} size={44} anchor="start" halo>{`还要垫 ${yuan(need)}`}</T><T x={810} y={376} size={44} anchor="start" halo color={C.zhusha}>{`抽屉只有 ${yuan(CASH)}`}</T>
          {k === 'first' && <T x={920} y={256} size={34} halo>假设：做伞前先付三成</T>}
        </Map></Cam> },
    },
    {
      kind: 'dial', id: 'days', min: 0, max: 82, step: 1, start: 82, auto: 30, show: '{} 天付账', bands: [{ max: 30, id: 'quick' }, { max: 65, id: 'mid' }, { max: 82, id: 'slow' }],
      lines: [{ who: 'narrator', text: '断掉的那截，上哪儿补？让客栈早点付账，试试。' }],
      prompt: '客栈几天付账？看龙有多长，也看抽屉',
      scene: c => { const k = dealOf(c), d = Math.min(DSO, +c.vars.days >= 82 ? DSO : +c.vars.days), need = more(k, d), have = spare(d), left = have - need, end = DIO + d, q = need <= 0 ? 1 : clamp(have / need), p = more(k) / HELD
        return <Map c={c} drawer={Math.max(0, left)}><Row c={c} from={DPO} to={end} side={21} /><Row c={c} from={DPO} to={end} side={-21} p={p} fill={q} /><Head c={c} day={end} s={1.15} />
          <T x={850} y={310} size={46} halo>{`客栈 ${+c.vars.days} 天付账`}</T><T x={850} y={378} size={46} halo>{`龙长 ${Math.round(CYCLE - DSO + d)} 天`}</T>
          {left >= 0 ? <T x={850} y={478} size={62} halo color="#26705c">{`够了，还剩 ${fmt(Math.round(left * 10) * 100, 0)}`}</T> : <T x={850} y={478} size={62} halo color={C.zhusha}>{`还差 ${fmt(Math.round(-left * 10) * 100, 0)}`}</T>}
          <T x={850} y={556} size={36} halo>{`每早一天，约多回来 ${fmt((REV + (k === 'half' ? REV / 2 : k === 'first' ? REV * (1 - DEP) : REV)) / 365 * 1000, 0)}`}</T>
        </Map> },
    },
    {
      kind: 'shot', id: 'tail', pad: 1.1, enter: 'cut', cues: [{ at: .2, sfx: 'coins', gain: .6 }],
      lines: { by: 'days', cases: { quick: tail('最后那段路一短，断掉的那截，接上了。'), mid: tail('最后那段路短一截，抽屉就宽一截。'), slow: tail('最后那段路还是那么长，抽屉还是空的。') }, fallback: tail('看龙有多长。') },
      scene: c => { const d = +c.vars.days >= 82 ? DSO : +c.vars.days, short = clamp(1 - d / DSO)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 780, 440, 1.1]]}><Backdrop set="shop" soft={.8} dim={.2} />
          <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'write']]} x={1310} y={1160} h={900} shadow={false} />
          <path d="M120 560H900V740H120Z" fill="#4e2b1a" stroke="#22110a" strokeWidth="8" /><path d="M96 726H924V782H96Z" fill="#8d5b34" stroke="#22110a" strokeWidth="6" />
          {Array.from({ length: Math.round(AR * short) }, (_, i) => { const u = ramp(c.t, .1 + i * .035, .8 + i * .035, E.out), x = 160 + i % 18 * 41, y = 590 + Math.floor(i / 18) * 30; return u > 0 && <Coin key={i} x={lerp(1150, x, u)} y={lerp(120, y, u) - Math.sin(u * Math.PI) * 120} w={50} rot={hash(i, 2) * 90 + (1 - u) * 300} /> })}
          <Slip x={300} y={290} h={330} cols={['客栈欠条']} size={56} rot={-4 + sway(c.t, 1.5, 3)} />
          <T x={620} y={250} size={46} halo>老欠条提前收回</T><BigNum v={AR * short * 1000 * ramp(c.t, .2, 1.8)} x={620} y={350} size={94} unit="元" />
          {c.t > c.at(1, .55) && <T x={620} y={450} size={44} halo color={C.zhusha} o={ramp(c.t, c.at(1, .55), c.at(1, .65))}>利润 +0</T>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'idea', pad: .5, enter: 'cut',
      lines: [{ who: 'aman', text: '那我天天上门催？', style: 'half serious' }, { who: 'laozhou', text: '催是一招。还有一招，开工前就开口。', style: 'hinting, sly' }],
      scene: c => <Cam c={c} path={[[0, 640, 440, 1.12], [c.at(1) - .1, 660, 440, 1.16], [c.at(1) + .5, 920, 440, 1.14]]}><Backdrop set="shop" dim={.08} />
        <Prop name="umbrella-red" x={150} y={800} w={260} /><Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1, .6), 'think']]} face="R" x={560} y={1010} h={780} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1) - .1, 'wait']]} x={1090} y={1010} h={780} /></Cam>,
    },
    {
      kind: 'shot', id: 'reply', pad: 1, enter: 'scroll', cues: [{ at: { line: 0, f: .6 }, sfx: 'page' }, { at: { line: 1, f: 0, dt: -.3 }, sfx: 'stamp' }],
      lines: { by: 'deal', cases: { full: reply('别硬撑了。回信：接，先付三成。'), half: reply('一半也别丢。回信：都接，先付三成。'), first: reply('就这么回：接，先付三成。') }, fallback: reply('回信：接，先付三成。') },
      scene: c => { const w = ramp(c.t, c.at(0, .35), c.at(0, .95), E.lin), r = ramp(c.t, c.at(1) - .7, c.at(1) - .2, E.out)
        return <Cam c={c} path={[[0, 800, 440, 1.1], [c.dur, 800, 440, 1.02]]}><Backdrop set="study" soft={1} dim={.2} shade="#140b06" />
          <Slip x={585} y={400} h={600} cols={[{ text: '接　先付三成'.slice(0, Math.ceil(w * 6)), size: 70 }]} rot={-3} />
          {r > 0 && <Slip x={lerp(1700, 940, r)} y={400} h={600} cols={[{ text: '成', size: 170 }]} rot={lerp(20, 3, r)} />}{c.t > c.at(1) && <Seal c={c} at={c.at(1)} x={1010} y={590} text="客栈" size={104} />}
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'shock']]} x={185} y={1180} h={900} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(2) - .1, 'laugh']]} x={1370} y={1180} h={900} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'bang', pad: 2.4, enter: 'cut', cues: [0, .16, .3, .5, .66, .84, 1.05, 1.2].map((dt, i) => ({ at: { line: 0, f: 1, dt: .25 + dt }, sfx: i % 2 ? 'wood' as const : 'drum' as const, gain: .7 })),
      lines: [{ who: 'azhou', text: '那……这回能放炮了吧？', style: 'hopeful, holding back' }],
      scene: c => { const b = c.at(0, 1) + .25, burn = ramp(c.t, b, b + 1.5, E.lin), shake = burn > 0 && burn < 1 ? sway(c.t, 7, .09) : 0
        return <Cam c={c} path={[[0, 800, 460, 1.25], [b, 800, 460, 1.28], [b + .2, 800, 450, 1.02]]}><g transform={`translate(${shake} ${-shake * .6})`}><Backdrop set="shop" dim={.1} />
          <path d="M960 150L1130 118" stroke="#5a3a1e" strokeWidth="14" strokeLinecap="round" /><Crackers c={c} x={1000} y={146} n={17} burn={burn} />
          <Actor c={c} who="azhou" pose={[[0, 'oops'], [b, 'hail']]} face="R" x={800} y={850} h={640} /><Actor c={c} who="aman" pose={[[0, 'proud'], [b, 'cheer']]} x={470} y={850} h={610} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [b, 'laugh']]} x={1300} y={850} h={610} />
          {burn > 0 && Array.from({ length: 46 }, (_, i) => { const u = c.t - b - hash(i, 1) * 1.3; return u > 0 && <rect key={i} x={1000 + (hash(i, 2) - .5) * 900 * Math.min(1, u)} y={420 - 260 * u * hash(i, 3) + 330 * u * u} width={14} height={9} fill={i % 3 ? '#c23a26' : '#e8b44c'} transform={`rotate(${u * 400} ${1000 + (hash(i, 2) - .5) * 900 * Math.min(1, u)} ${420 - 260 * u * hash(i, 3) + 330 * u * u})`} /> })}
        </g></Cam> },
    },
  ],
}
function tail(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'plain' }, { who: 'narrator', text: '欠条早收一天，就有一笔钱早到家。伞没多卖一把，利润没多一文。' }] }
function reply(first: string): Line[] { return [{ who: 'aman', text: first, style: 'decisive, crisp, clearly articulated' }, { who: 'aman', text: '就回一个字？', style: 'amazed' }, { who: 'laozhou', text: '看，也有人先付钱。', style: 'pleased' }] }
export default film

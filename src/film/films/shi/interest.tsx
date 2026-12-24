import { useId } from 'react'
import { Actor, Backdrop, Board, C, Cam, Coin, Curve, E, Fade, Formula, Pile, Prop, Ring, Scroll, Shadow, T, Tag, Axes, BigNum, clamp, fmt, fx, fy, hash, lerp, pulse, ramp, scrollInner, spot, sway, type Film, type FrameCtx, type Frame, type Line } from '../../kit/index.ts'

// 全片的数：借八千，借九十天。钱婆婆年息一分半（15%），对门日息万分之五（0.05%）。都按单利。一枚铜钱代表 10 元
const P = 8000, DAYS = 90, YEAR = 365, DAY_RATE = .0005, YEAR_RATE = .15, COIN = 10, TURN = 10 // 香烧一圈是十天
type Shop = 'qian' | 'door'
const daily = (s: Shop) => s === 'door' ? P * DAY_RATE : P * YEAR_RATE / YEAR, owe = (s: Shop, d: number) => daily(s) * d, apr = DAY_RATE * YEAR // 18.25%
const shopOf = (c: FrameCtx): Shop => c.vars.lender === 'qian' ? 'qian' : 'door', NAME = { qian: '钱婆婆', door: '对门' }, OTHER = { qian: 'door', door: 'qian' } as const
const THICK = { qian: 11, door: 15 }

// —— 塔香：从梁上吊下来的一盘香，从最外圈的头上往里烧 ——
interface CoilAt { x: number; y: number; R: number; n?: number }
/** 第 u 圈（从外往里数）在哪 */
function coilPt({ x, y, R, n = DAYS / TURN }: CoilAt, u: number): [number, number] { const k = 1 - u / (n + .8), a = u * Math.PI * 2 + .5; return [x + R * k * Math.cos(a), y + R * .16 + R * .86 * k ** .9 + R * .27 * k * Math.sin(a)] }
function Coil({ c, burn, w = 13, lit = 1, ...at }: CoilAt & { c: FrameCtx; /** 烧掉了几圈 */ burn: number; w?: number; lit?: number }) {
  const n = at.n ?? DAYS / TURN, id = useId(), pts = (a: number, b: number) => { const m = Math.max(2, Math.ceil((b - a) * 40)); return 'M' + Array.from({ length: m + 1 }, (_, i) => coilPt(at, lerp(a, b, i / m)).map(v => v.toFixed(1)).join(' ')).join('L') }
  const [ex, ey] = coilPt(at, Math.min(burn, n)), left = burn < n - .01
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${at.x} ${at.y - 400}V${at.y + at.R * .16}`} stroke={C.zhe} strokeWidth="5" />
    {[0, 2.1, 4.2].map(a => { const u = Math.min(n * .55, n - .1), q = coilPt(at, Math.floor(u) + a / 6.28); return <path key={a} d={`M${at.x} ${at.y}L${q[0]} ${q[1]}`} stroke={C.zhe} strokeWidth="2.5" opacity=".6" /> })}
    {burn > .02 && <path d={pts(0, Math.min(burn, n))} stroke="#cfc4a6" strokeWidth={w * .32} strokeDasharray="2 13" opacity=".75" />}
    {left && <><path d={pts(burn, n)} stroke="#2a160a" strokeWidth={w + 6} opacity=".5" transform="translate(3 6)" /><path d={pts(burn, n)} stroke="#5d2f14" strokeWidth={w + 2} /><path d={pts(burn, n)} stroke="#a5642f" strokeWidth={w * .5} transform="translate(0 -2)" /></>}
    {left && lit > 0 && <g opacity={lit}><radialGradient id={id}><stop offset="0" stopColor="#ffdf8a" /><stop offset=".35" stopColor="#ff7a2a" stopOpacity=".85" /><stop offset="1" stopColor="#ff5a1a" stopOpacity="0" /></radialGradient>
      <circle cx={ex} cy={ey} r={w * (2.7 + sway(c.t, .3, 1.3))} fill={`url(#${id})`} /><circle cx={ex} cy={ey} r={w * .55} fill="#fff1b8" /><Smoke c={c} x={ex} y={ey - 8} /></g>}
  </g>
}
function Smoke({ c, x, y, h = 210, o = .5 }: { c: FrameCtx; x: number; y: number; h?: number; o?: number }) {
  return <g fill="none" stroke="#f3ecd6" strokeLinecap="round">{[0, 1].map(k => <path key={k} strokeWidth={7 - k * 3} opacity={o * (1 - k * .35)} d={'M' + Array.from({ length: 15 }, (_, i) => { const q = i / 14; return `${(x + Math.sin(q * 6 - c.t * 1.7 + k * 1.4) * 26 * q + k * 12 * q).toFixed(1)} ${(y - q * h).toFixed(1)}` }).join('L')} />)}</g>
}
/** 香灰落进盘子里：每 10 元一枚，v 走到哪一枚，哪一枚正在半空 */
function Ash({ from, x, y, v, w = 66, per = 8 }: { from: readonly [number, number]; x: number; y: number; v: number; w?: number; per?: number }) {
  const n = v / COIN, whole = Math.floor(n + 1e-6), f = n - whole
  return <g><Shadow x={x} y={y + 8} rx={w * 3.4} /><ellipse cx={x} cy={y + 2} rx={w * 3.2} ry={w * .52} fill="#8c7352" stroke={C.zhe} strokeWidth="5" /><ellipse cx={x} cy={y - 5} rx={w * 2.9} ry={w * .4} fill="#6d5638" />
    {whole > 0 && <Pile x={x} y={y + 6} n={whole} w={w} per={per} cols={5} />}
    {f > .03 && <Coin x={lerp(from[0], x, E.in(f) * .8)} y={lerp(from[1], y - 30, E.in(f))} w={w * .8} rot={f * 260} turn={Math.cos(f * 9)} o={clamp(f * 6)} />}</g>
}
const Sign = ({ x, y, h, who, rate, color }: { x: number; y: number; h: number; who: string; rate: string[]; color: string }) => <g><Board x={x} y={y} h={h} lines={rate} size={h * .115} color={color} /><Tag x={x} y={y - h - 14} size={40}>{who}</Tag></g>

// 一年的账：两根线，一天一点往上爬
function Year({ c, d, e, open = 1, mine = 0, tag = 0 }: { c: FrameCtx; d: number; e: number; open?: number; mine?: number; tag?: number }) {
  const S = { x: 690, y: 400, w: 1180, h: 740 }, q = scrollInner(S), f: Frame = { x: q.x0 + 100, y: q.y0 + 40, w: q.w - 250, h: q.h - 100, x0: 0, x1: YEAR, y0: 0, y1: 20 }, me = Math.min(+c.vars.year, 21), k = ramp(e, YEAR * .8, YEAR)
  const tip = (x: number, v: number) => <g><circle cx={fx(f, x)} cy={fy(f, v)} r="19" fill="#ff7a2a" opacity=".45" /><circle cx={fx(f, x)} cy={fy(f, v)} r="9" fill="#fff1b8" /></g>
  return <g><Backdrop set="study" soft={1} dim={.25} /><Scroll {...S} open={open}><Axes f={f} xt={[[0, '头一天'], [180, '半年'], [365, '一年']]} yt={[[0, '0'], [10, '10%'], [20, '20%']]} />
    <Curve f={f} fn={x => x * DAY_RATE * 100} to={d} color={C.zhusha} w={15} /><Curve f={f} fn={x => x * YEAR_RATE / YEAR * 100} to={e} color={C.shiqing} w={11} />
    {mine > 0 && <g opacity={mine}><path d={`M${f.x} ${fy(f, me)}H${f.x + f.w}`} stroke={C.zheshi} strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" /><Tag x={f.x + 170} y={fy(f, me) + (me > 17 ? 44 : -40)} size={36} color={C.zheshi}>{`你猜 ${c.vars.year}%`}</Tag></g>}
    {d > 2 && tip(d, d * DAY_RATE * 100)}{e > 2 && tip(e, e * YEAR_RATE / YEAR * 100)}
    {tag > 0 && <g opacity={tag}><T x={fx(f, 365) + 18} y={fy(f, 18.25) + 4} size={50} anchor="start" color={C.zhusha}>18.25%</T><T x={fx(f, 150)} y={fy(f, 11.6)} size={42} color={C.zhusha}>对门</T></g>}
    {k > 0 && <g opacity={k}><T x={fx(f, 365) + 18} y={fy(f, 15) + 36} size={50} anchor="start" color={C.shiqing}>15%</T><T x={fx(f, 275)} y={fy(f, 7.6)} size={42} color={C.shiqing}>钱婆婆</T></g>}</Scroll></g>
}
const lit = (first: Line[], owner: Line): Line[] => [...first, { who: 'aman', text: '钱我原样还，凭什么还要多给？', style: 'arguing, hands on hips' }, owner]
const guessed = (l: Line): Line[] => [l, { who: 'laozhou', text: '一天万分之五，乘三百六十五天，一年百分之十八点二五。', style: 'reading it off precisely' }]
const compare: Line[] = [{ who: 'aman', text: '那年息一分半呢？', style: 'alarmed' }, { who: 'laozhou', text: '百分之十五。看不见的那盘，反倒贵。', style: 'dry amusement' }, { who: 'aman', text: '一天一天的，谁去乘啊！', style: 'exasperated' }]

const film: Film = {
  id: 'interest', title: '一盘香', music: 'xing',
  logline: '两块招牌抢着借钱。哪一盘香，落的灰多？',
  poster: { beat: 'ash', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'signs', enter: 'cut', cues: [{ at: .2, sfx: 'drum', gain: .5 }, { at: { line: 1, dt: -.1 }, sfx: 'wood' }],
      lines: [
        { who: 'husan', text: '日息万分之五！小得看不见！快来借呀！', style: 'street hawker, loud' },
        { who: 'qianpo', text: '我这儿，年息一分半。', style: 'unimpressed, crisp' },
        { who: 'aman', text: '我借八千进竹子，九十天就还。', style: 'businesslike, eager' },
      ],
      scene: c => <Cam c={c} path={[[0, 1060, 430, 1.35], [c.at(1) - .15, 1060, 430, 1.35], [c.at(1) + .5, 520, 440, 1.32, E.out], [c.at(2) - .1, 520, 440, 1.32], [c.at(2) + .7, 800, 450, 1]]}>
        <Backdrop set="market" />
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'invite']]} face="R" x={250} y={835} h={560} /><Sign x={500} y={840} h={420} who="钱婆婆" rate={['年息', '一分半']} color={C.shiqing} />
        <Actor c={c} who="husan" pose="hype" x={1360} y={835} h={560} /><Sign x={1110} y={840} h={420} who="对门" rate={['日息', '万分之五']} color={C.zhusha} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'point']]} x={800} y={850} h={600} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'lender', auto: 'door',
      lines: [{ who: 'narrator', text: '两块招牌，对着喊。你替阿满挑一家。' }],
      prompt: '借 8,000 元，借 90 天。跟谁借？',
      options: [{ id: 'qian', text: '钱婆婆：年息一分半' }, { id: 'door', text: '对门：日息万分之五' }],
      scene: c => { const v = c.vars.lender, k = (id: string) => v === id ? 1 : 0; return <g><Backdrop set="market" soft={1} dim={.18} />
        {([['qian', 430, '钱婆婆', ['年息', '一分半'], C.shiqing], ['door', 1170, '对门', ['日息', '万分之五'], C.zhusha]] as const).map(([id, x, who, r, col]) => <g key={id} opacity={v && !k(id) ? .55 : 1} transform={`translate(${x} 700) scale(${1 + .05 * k(id)}) translate(${-x} -700)`}><Sign x={x} y={700} h={520} who={who} rate={[...r]} color={col} />{k(id) > 0 && <Ring x={x} y={370} rx={250} ry={170} />}</g>)}
        <Actor c={c} who="aman" pose="think" face={v === 'door' ? 'R' : 'L'} x={800} y={1010} h={820} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'light', enter: 'ink', pad: .8, cues: [{ at: { line: 0, f: .3 }, sfx: 'whoosh', gain: .4 }],
      lines: { by: 'lender', cases: {
        qian: lit([{ who: 'qianpo', text: '香点上。烧一圈，十天。', style: 'ceremonious' }], { who: 'qianpo', text: '这九十天，它替你干活，就不能替我干活了。', style: 'patient, matter-of-fact' }),
        door: lit([{ who: 'husan', text: '按个手印！香点上，烧一圈，十天！', style: 'gleeful, hurried' }], { who: 'husan', text: '这九十天，它替你干活，就不能替我们东家干活了！', style: 'reciting proudly' }),
      }, fallback: [] },
      scene: c => { const s = shopOf(c), on = c.at(0, .35), coil = { x: 800, y: 60, R: 235 }, [ex, ey] = coilPt(coil, 0), burn = ramp(c.t, on, c.dur, E.lin) * .8
        return <Cam c={c} path={[[0, 860, 380, 1.22], [c.at(1) - .1, 860, 380, 1.22], [c.at(1) + .8, 800, 450, 1]]}><Backdrop set={s === 'qian' ? 'bank' : 'tea'} soft={.25} />
          <Coil c={c} {...coil} burn={burn} w={THICK[s]} lit={ramp(c.t, on, on + .3)} />{c.t > on && c.t < on + .5 && <circle cx={ex} cy={ey} r={70 * pulse(c.t, on, .5)} fill="#ffe9a3" opacity=".7" />}
          <Prop name="heap" x={800} y={806} w={300} shadow /><Fade c={c} from={c.at(0, .6)}><Tag x={800} y={630} size={44}>本钱 8,000</Tag></Fade>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'doubt']]} x={430} y={852} h={650} />
          {s === 'qian' ? <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'stern'], [c.at(2), 'invite']]} x={1170} y={850} h={650} /> : <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={1170} y={850} h={640} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'ash', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .3 }, sfx: 'coin' }, { at: { line: 0, f: .95 }, sfx: 'coin', gain: .4 }],
      lines: [
        { who: 'narrator', text: '香灰落下来，就是利息。对门那盘，一天落四块。' },
        { who: 'aman', text: '才四块！', style: 'relieved, dismissive' },
        { who: 'husan', text: '我说什么来着？小得看不见！', style: 'smug, triumphant' },
      ],
      scene: c => { const coil = { x: 640, y: 40, R: 330 }, b = lerp(.4, 3, ramp(c.t, 0, c.dur, E.lin)), d = b * TURN
        return <Cam c={c} path={[[0, 640, 430, 1.16], [c.at(1), 640, 430, 1.16], [c.at(1) + .7, 800, 450, 1]]}><Backdrop set="tea" soft={1} dim={.28} />
          <Coil c={c} {...coil} burn={b} w={17} /><Ash from={coilPt(coil, b)} x={640} y={748} v={owe('door', d)} w={78} />
          <Fade c={c} from={c.at(0, .62)}><BigNum v={daily('door')} x={1130} y={250} size={130} unit="元" color={C.zhusha} /><T x={1130} y={320} size={46} halo>一天</T></Fade>
          <Actor c={c} who="aman" pose="cheer" face="L" x={[[0, 1900], [c.at(1) - .2, 1900], [c.at(1) + .3, 1110, E.out]]} y={1010} h={680} shadow={false} /><Actor c={c} who="husan" pose="smug" x={[[0, 2100], [c.at(1) + .2, 2100], [c.at(2) + .1, 1400, E.out]]} y={1010} h={680} shadow={false} />
        </Cam> },
    },
    {
      kind: 'guess', id: 'year', min: 1, max: 40, step: 1, start: 2, auto: 5, truth: apr * 100, show: '一年 {}%', bands: [{ max: 15, id: 'low' }, { max: 21, id: 'near' }, { max: 40, id: 'high' }],
      lines: [{ who: 'laozhou', text: '那要是烧满一年呢？合百分之几？', style: 'casually setting a trap' }],
      prompt: '每天 0.05%，借满一年，合本金的百分之几？',
      scene: c => { const v = +c.vars.year; return <g><Backdrop set="study" soft={.4} />
        <Actor c={c} who="laozhou" pose="wait" x={1290} y={1130} h={950} shadow={false} />
        <Coil c={c} x={330} y={10} R={250} burn={1 + (c.t * .12) % 6} w={14} /><Tag x={330} y={590} size={44} color={C.zhusha}>每天 0.05%</Tag>
        <BigNum v={v} x={810} y={400} size={170} fmt={n => `${n}%`} color={C.zhusha} /><T x={810} y={490} size={46} halo>你猜一年</T></g> },
    },
    {
      kind: 'shot', id: 'reveal', enter: 'fan', pad: 1, lead: 1, cues: [{ at: { line: 1, f: .1 }, sfx: 'sweep', gain: .35 }, { at: { line: 1, f: .95 }, sfx: 'gong', gain: .4 }],
      lines: { by: 'year', cases: { low: guessed({ who: 'laozhou', text: '再往上猜。', style: 'enjoying it' }), near: guessed({ who: 'laozhou', text: '好眼力。', style: 'impressed' }), high: guessed({ who: 'laozhou', text: '没那么狠。', style: 'chuckling' }) }, fallback: [] },
      scene: c => <g><Year c={c} d={ramp(c.t, c.at(1, .05), c.at(1, .8), E.lin) * YEAR} e={0} open={ramp(c.t, .1, .9)} mine={1 - ramp(c.t, c.at(1, .7), c.at(1, .8))} tag={ramp(c.t, c.at(1, .8), c.at(1, .9))} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1), 'write']]} x={1400} y={1150} h={860} shadow={false} /></g>,
    },
    {
      kind: 'shot', id: 'versus', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .2 }, sfx: 'pluck', gain: .5 }],
      lines: compare,
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .6, 1010, 440, 1.25]]}><Year c={c} d={YEAR} e={ramp(c.t, c.at(0, .4), c.at(1, .3)) * YEAR} tag={1} />
        <Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(2), 'regret']]} face="L" x={1390} y={1150} h={880} shadow={false} /></Cam>,
    },
    {
      kind: 'shot', id: 'law', enter: 'fade', pad: 1.1, cues: [{ at: { line: 0, f: .3 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'narrator', text: '利息是三样乘起来的：借了多少，利率多高，借了多久。', rest: .1 },
        { who: 'narrator', text: '利率按天算，日子就数天；按年算，就数年。对不上，就白算。' },
      ],
      scene: c => { const a = c.at(0, .4), b = c.at(0, .6), d = c.at(0, .82), coil = { x: 800, y: 330, R: 150 }, burn = 5 + ramp(c.t, 0, c.dur, E.lin) * 2
        return <g><Backdrop set="silk" /><Prop name="heap" x={330} y={700} w={330} shadow /><T x={330} y={762} size={44}>本金 8,000 元</T>
          <Coil c={c} {...coil} burn={burn} w={15} /><T x={800} y={762} size={44}>香的粗细：0.05%</T>
          <g>{Array.from({ length: 9 }, (_, i) => { const o = ramp(c.t, d + i * .06, d + i * .06 + .2), x = 1180 + i % 3 * 105, y = 520 + Math.floor(i / 3) * 78; return <g key={i} opacity={o}><ellipse cx={x} cy={y} rx="42" ry="25" fill="none" stroke="#8a4b20" strokeWidth="11" /></g> })}</g><T x={1285} y={762} size={44}>九圈，90 天</T>
          <Formula c={c} at={.4} x={800} y={130} size={92} tex={String.raw`\k{i}{360}=\k{p}{8000}\times\k{r}{0.05\%}\times\k{t}{90}`} parts={{ i: { at: d + .8, color: C.zhusha }, p: { at: a, color: C.zheshi, to: [330, 520] }, r: { at: b, color: C.shiqing, to: [800, 300], bend: 0 }, t: { at: d, color: C.shilv, to: [1285, 470] } }} />
          <Fade c={c} from={c.at(1)}><Tag x={800} y={262} size={42} color={C.zhusha}>天对天，年对年</Tag></Fade></g> },
    },
    {
      kind: 'dial', id: 'day', min: 5, max: 90, step: 1, start: 90, auto: 45, show: '第 {} 天', bands: [{ max: 60, id: 'early' }, { max: 90, id: 'late' }],
      lines: [{ who: 'qianpo', text: '什么时候还，香就什么时候掐。早一天，少落一天灰。', style: 'helpful but shrewd' }],
      prompt: '竹子卖得快，就能早还。哪天掐香？',
      scene: c => { const s = shopOf(c), d = +c.vars.day, coil = { x: 520, y: 10, R: 320 }, b = d / TURN; return <g><Backdrop set={s === 'qian' ? 'bank' : 'tea'} soft={1} dim={.28} />
        <Coil c={c} {...coil} burn={b} w={THICK[s] + 3} /><Ash from={coilPt(coil, b)} x={520} y={690} v={owe(s, d)} w={64} />
        <T x={1150} y={190} size={48} halo>{`借了 ${d} 天，利息`}</T><BigNum v={owe(s, d)} x={1150} y={350} size={160} unit="元" color={C.zhusha} />
        <T x={1150} y={470} size={44} halo color={C.touqing}>{`换成${NAME[OTHER[s]]}：${fmt(owe(OTHER[s], d), 0)} 元`}</T><T x={1150} y={560} size={40} halo>{s === 'door' ? '每天 4 元' : '每天约 3.3 元'}</T></g> },
    },
    {
      kind: 'shot', id: 'pinch', enter: 'cut', pad: 1.8, lead: 1.1, cues: [{ at: 0, sfx: 'water', gain: .5 }, { at: { line: 0, f: .95 }, sfx: 'drop' }],
      lines: { by: 'lender', cases: {
        qian: [{ who: 'aman', text: '卖光了！快把香掐了！', style: 'out of breath, triumphant' }, { who: 'qianpo', text: '灰，给我留着。', style: 'calm' }, { who: 'aman', text: '灰有什么用？', style: 'baffled' }, { who: 'qianpo', text: '灰也能再烧。', style: 'knowing smile' }],
        door: [{ who: 'aman', text: '卖光了！快把香掐了！', style: 'out of breath, triumphant' }, { who: 'husan', text: '哎哎，再烧两天嘛！', style: 'pleading' }, { who: 'aman', text: '灰你都扫走吧！', style: 'breezy' }, { who: 'qianpo', text: '他当然要扫。灰，也能再烧。', style: 'knowing, amused' }],
      }, fallback: [] },
      scene: c => {
        const s = shopOf(c), d = +c.vars.day, coil = { x: 960, y: -10, R: 300 }, b = d / TURN, [ex, ey] = coilPt(coil, b), hit = c.at(0, .85)
        const h = 640, probe = spot('aman', 'point', 'hand', { x: 0, y: 850, h }), X = ex - probe[0], lift = ey - probe[1]
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0), 800, 450, 1], [hit, ex - 60, ey + 60, 1.45], [c.at(1) - .1, ex - 60, ey + 60, 1.45], [c.at(1) + .7, 820, 450, 1.04]]}><Backdrop set={s === 'qian' ? 'bank' : 'tea'} soft={.2} />
          <Coil c={c} {...coil} burn={b} w={THICK[s]} lit={1 - ramp(c.t, hit, hit + .15)} />{c.t > hit && <Smoke c={c} x={ex} y={ey} h={160 + 60 * ramp(c.t, hit, hit + 1)} o={.8 * (1 - ramp(c.t, hit + .8, hit + 3.2, E.lin))} />}
          <Ash from={[ex, ey]} x={960} y={815} v={Math.floor(owe(s, d) / COIN) * COIN} w={50} />
          <Actor c={c} who="aman" pose={[[0, 'cheer'], [hit - .15, 'point'], [c.at(2), s === 'qian' ? 'doubt' : 'proud']]} x={[[0, -260], [c.at(0) + .3, Math.min(X, 560), E.out], [hit - .1, X, E.io], [c.at(1), X, E.lin], [c.at(1) + .6, Math.min(X, 480), E.io]]} y={[[0, 852], [hit - .25, 852], [hit - .05, 850 + lift], [c.at(1) - .1, 850 + lift], [c.at(1) + .2, 852]]} h={h} shadow={c.t < hit - .25 || c.t > c.at(1) + .2} />
          {s === 'door' && <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'panic'], [c.at(3), 'broke']]} x={1290} y={850} h={600} />}
          <Actor c={c} who="qianpo" pose={s === 'qian' ? [[0, 'stern'], [c.at(1), 'invite'], [c.at(3), 'giggle']] : 'giggle'} x={s === 'qian' ? 1330 : [[0, 1900], [c.at(3) - .4, 1900], [c.at(3) + .2, 1490, E.out]]} y={852} h={600} />
          <Fade c={c} from={c.at(1) + .7}><Tag x={480} y={130} size={42} color={C.zhusha}>{`第 ${d} 天，利息 ${fmt(owe(s, d), 0)} 元`}</Tag></Fade></Cam> },
    },
  ],
}
/** 门外的雨：只落在画面左边一条 */
export default film

import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, E, Prop, Ring, Seal, Slip, Stack, T, Tag, fmt, hash, lerp, ramp, stackH, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Bundle, Lantern, Tint } from './_parts.tsx'

// 单位：千元。课文「满记第三年」的两本账：老实的，和老周变过戏法的
const REAL = 25.5, FAKE = 57, STUFF = 60, COST = 36, ADS = 18, TAX = .25
const CASHUP = 25.5 // 两本账的铜钱都只多了这些
const DSO0 = 90 / 400 * 365, DSO_FAKE = 160 / 520 * 365, DSO_REAL = 100 / 460 * 365 // 82、112、79
const yuan = (v: number) => fmt(v * 1000, 0)
if (import.meta.env.DEV && Math.abs(REAL + (STUFF - COST + ADS) * (1 - TAX) - FAKE) > 1e-9) throw new Error('两本账对不上')

const Room = ({ c, dim = .3, children }: { c: FrameCtx; dim?: number; children?: ReactNode }) => <g><Backdrop set="study" soft={.9} dim={dim} shade="#0d0a14" /><g opacity={.9 + sway(c.t, .06, 1.3)}><radialGradient id="eq-g"><stop offset="0" stopColor="#ffdf9a" stopOpacity=".34" /><stop offset="1" stopColor="#ffdf9a" stopOpacity="0" /></radialGradient><circle cx="800" cy="420" r="760" fill="url(#eq-g)" /></g>{children}</g>
/** 老周的一只大袖子。左右对称，s=-1 是画面左边那只；lift 0..1 抬起来 */
function Sleeve({ s, lift = 0, c }: { s: -1 | 1; lift?: number; c: FrameCtx }) {
  return <g transform={`translate(800 0) scale(${s} 1) translate(0 46) rotate(${-lift * 15 + sway(c.t, 1, 2.4, s)} 60 470)`}><path d="M0 440Q160 372 330 424Q470 476 560 520L520 780Q440 836 352 770Q290 660 40 700Q10 560 0 440Z" fill="#7f8f9c" stroke="#1d2630" strokeWidth="7" strokeLinejoin="round" /><path d="M150 440Q230 520 330 560M230 412Q330 500 430 540M150 560Q230 600 300 650" stroke="#5f6f7c" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M560 520L520 780Q440 836 352 770Q386 620 560 520Z" fill="#1a1d2a" stroke="#1d2630" strokeWidth="6" /><path d="M560 520Q386 620 352 770" stroke="#d8c08a" strokeWidth="16" fill="none" /></g>
}
/** 账本上的净利润牌 */
const Plate = ({ v, x = 800, y = 128, hot = 0 }: { v: number; x?: number; y?: number; hot?: number }) => <g><rect x={x - 300} y={y - 82} width="600" height="112" rx="6" fill="#f2e3b9" stroke={hot > 0 ? C.zhusha : C.zhe} strokeWidth={5 + hot * 6} /><T x={x - 272} y={y - 8} size={44} anchor="start">净利润</T><BigNum v={v} x={x + 272} y={y + 4} size={88} fmt={yuan} anchor="end" color={hot > 0 ? C.zhusha : C.mo} halo={false} /></g>
/** 袖子里抖出来的伞捆，一捆捆落在桌上 */
const Heap = ({ c, t0, x = 190, y = 640, n = 6 }: { c: FrameCtx; t0: number; x?: number; y?: number; n?: number }) => <>{Array.from({ length: n }, (_, i) => { const q = ramp(c.t, t0 + i * .13, t0 + .5 + i * .13, E.drop), tx = x + (i % 3 - 1) * 96 + (i > 2 ? 44 : 0), ty = y - Math.floor(i / 3) * 84; return q > 0 && <g key={i} transform={`translate(${lerp(330, tx, q)} ${lerp(600, ty, q)}) rotate(${lerp(-20, 82 + hash(i, 3) * 14, q)}) scale(.62)`}><Bundle /></g> })}</>
const Bill = ({ x, y, rot = 0, turned = 0, h = 330 }: { x: number; y: number; rot?: number; /** 0 是账单，1 翻成家当 */ turned?: number; h?: number }) => <g transform={`translate(${x} ${y}) scale(${Math.max(.04, Math.abs(Math.cos(turned * Math.PI)))} 1)`}><Slip x={0} y={0} h={h} rot={rot} cols={turned > .5 ? [{ text: '家当', size: h * .27, color: C.shiqing }] : [{ text: '广告费', size: h * .2 }]} /></g>

/* —— 灯下两本账：上面是利润，下面是铜钱 —— */
const U = 6.6, BASE = 690
function Two({ c, extra, lit = 1, cover, paper = 1, children }: { c: FrameCtx; /** 漂亮账多出来的铜钱（猜的），千元 */ extra: number; lit?: number; cover?: boolean; paper?: number; children?: ReactNode }) {
  const col = (x: number, name: string, v: number, coins: number, hide?: boolean) => { const gap = (CASHUP * U - stackH(1, 150)) / 25, n = Math.max(1, Math.round(coins)); return <g>
    <Tag x={x} y={118} size={46}>{name}</Tag><rect x={x - 236} y={BASE - v * U} width="190" height={v * U} fill="#efe0b2" stroke={C.zhusha} strokeWidth="5" opacity={paper} /><path d={Array.from({ length: Math.floor(v * U / 26) }, (_, i) => `M${x - 220} ${BASE - 18 - i * 26}h158`).join('')} stroke={C.zhe} strokeWidth="3" opacity={.5 * paper} /><T x={x - 141} y={BASE - v * U - 74} size={38} color="#f3dfae">净利润</T><BigNum v={v} x={x - 141} y={BASE - v * U - 20} size={60} fmt={yuan} />
    <g opacity={hide ? .5 : 1}><Stack x={x + 96} y={BASE} n={n} w={150} gap={gap} /></g>{!hide && <><T x={x + 96} y={BASE - coins * U - 84} size={38} color="#f3dfae">铜钱多了</T><BigNum v={coins} x={x + 96} y={BASE - coins * U - 28} size={60} fmt={yuan} color="#7a4a08" /></>}</g> }
  return <Room c={c} dim={.5}><rect x="-100" y={BASE} width="1800" height="300" fill="#4a2817" /><path d={`M-100 ${BASE}H1700`} stroke="#8d5b34" strokeWidth="12" />
    {col(470, '老实的账', REAL, CASHUP)}{col(1150, '漂亮的账', FAKE, CASHUP + extra, cover)}<g opacity={lit}>{children}</g></Room>
}
const handOf = (c: FrameCtx) => c.vars.hand === 'fake' ? 'fake' : 'real'

const film: Film = {
  id: 'earnings-quality', title: '老周的两只袖子', music: 'you',
  logline: '老周抖抖袖子，两万五的利润变成五万七。先说好，这是戏法，你来找破绽。',
  poster: { beat: 'trick', t: .15 },
  beats: [
    {
      kind: 'shot', id: 'beg', enter: 'cut',
      lines: [
        { who: 'aman', text: '钱婆婆明早来看账，开不开分号就看它。你帮我拾掇拾掇！', style: 'pleading, urgent whisper' },
        { who: 'laozhou', text: '行。先说好，这是戏法。我来变，你来找破绽。', style: 'mischievous, rolling up sleeves' },
      ],
      scene: c => { const t1 = c.at(1)
        return <Cam c={c} path={[[0, 620, 430, 1.18], [t1 - .1, 640, 430, 1.22], [t1 + .5, 960, 430, 1.18], [c.dur, 980, 430, 1.24]]}><Room c={c} dim={.16}><Prop name="ledger" x={800} y={760} w={330} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .6), 'shock'], [t1 + .3, 'doubt']]} x={440} y={1190} h={930} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [t1 + .1, 'laugh'], [c.at(1, .6), 'wait']]} x={1180} y={1190} h={950} shadow={false} />
          <Lantern x={800} y={90} h={150} rot={sway(c.t, 3, 3)} /></Room></Cam> },
    },
    {
      kind: 'shot', id: 'trick', enter: 'cut', pad: 1.1, cues: [{ at: { line: 0, f: .15 }, sfx: 'whoosh' }, { at: { line: 0, f: .45 }, sfx: 'wood' }, { at: { line: 1, f: .2 }, sfx: 'page' }, { at: { line: 2, f: .4 }, sfx: 'pluck' }],
      lines: [
        { who: 'laozhou', text: '左袖一抖，收入多六万。', style: 'showman patter' },
        { who: 'laozhou', text: '右袖一抽，开销少一万八。', style: 'showman patter, faster' },
        { who: 'aman', text: '两万五千五，变成五万七了！', style: 'dazzled' },
      ],
      scene: c => { const a = c.at(0, .15), b = c.at(1, .15), k1 = ramp(c.t, a + .4, c.at(0, 1)), k2 = ramp(c.t, b + .4, c.at(1, 1)), v = REAL + ((STUFF - COST) * k1 + ADS * k2) * (1 - TAX), bill = ramp(c.t, b, b + .6, E.out), turn = ramp(c.t, b + .7, b + 1.1)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [a, 760, 450, 1.08], [b - .1, 760, 450, 1.08], [b + .3, 840, 450, 1.08], [c.at(2), 800, 450, 1]]}><Room c={c} dim={.24}><rect x="-100" y="716" width="1800" height="300" fill="#4a2817" /><path d="M-100 716H1700" stroke="#8d5b34" strokeWidth="12" />
          <Heap c={c} t0={a} x={190} y={690} /><Sleeve c={c} s={-1} lift={ramp(c.t, a - .3, a) + .12 * Math.sin(c.t * 26) * (k1 > 0 && k1 < 1 ? 1 : 0)} />
          {bill > 0 && <Bill x={lerp(1250, 1400, bill)} y={lerp(640, 470, bill)} rot={8} turned={turn} />}<Sleeve c={c} s={1} lift={ramp(c.t, b - .3, b)} />
          <Actor c={c} who="laozhou" pose="laugh" x={800} y={1290} h={1080} shadow={false} /><Plate v={v} hot={Math.max(k1 * (1 - k1), k2 * (1 - k2)) * 4} /></Room></Cam> },
    },
    {
      kind: 'choose', id: 'sleeve', auto: 'left',
      lines: [{ who: 'laozhou', text: '来，哪只袖子有鬼？', style: 'teasing challenge' }],
      prompt: '哪只袖子有鬼？',
      options: [{ id: 'left', text: '左袖' }, { id: 'right', text: '右袖' }, { id: 'both', text: '两只都有鬼' }, { id: 'none', text: '两只都干净' }],
      scene: c => { const v = String(c.vars.sleeve), l = v === 'left' || v === 'both', r = v === 'right' || v === 'both', glow = (x: number) => <ellipse cx={x} cy={570} rx="200" ry="150" fill="none" stroke={C.zhusha} strokeWidth="11" strokeDasharray="26 16" />
        return <Room c={c} dim={.3}><rect x="-100" y="716" width="1800" height="300" fill="#4a2817" /><Sleeve c={c} s={-1} lift={l ? 1.1 : .5} /><Sleeve c={c} s={1} lift={r ? 1.1 : .5} />{l && glow(320)}{r && glow(1280)}<Actor c={c} who="laozhou" pose="wait" x={800} y={1290} h={1080} shadow={false} />
          <Tag x={230} y={360} size={44}>收入 +60,000</Tag><Tag x={1370} y={360} size={44}>开销 −18,000</Tag><Plate v={FAKE} /></Room> },
    },
    {
      kind: 'shot', id: 'left', enter: 'ink', pad: 1, cues: [{ at: { line: 1, f: 0, dt: -.2 }, sfx: 'wood' }, { at: { line: 3, f: .4 }, sfx: 'stamp' }],
      lines: { by: 'sleeve', cases: { left: yard('猜中一半。先抖开左袖。'), right: yard('猜中一半。可左袖也不干净。'), both: yard('好眼力。先看左袖。'), none: yard('上当啦！先看左袖。') }, fallback: yard('先看左袖。') },
      scene: c => { const t1 = c.at(1), t3 = c.at(3)
        return c.t < t1 - .15 ? <Cam c={c} path={[[0, 560, 480, 1.3], [t1, 480, 520, 1.6]]}><Room c={c} dim={.24}><Sleeve c={c} s={-1} lift={ramp(c.t, .1, .7)} /><Sleeve c={c} s={1} /><Actor c={c} who="laozhou" pose="wait" x={800} y={1290} h={1080} shadow={false} /></Room></Cam>
          : <Cam c={c} path={[[t1 - .15, 1010, 450, 1.3], [c.at(2) - .1, 1010, 450, 1.34], [c.at(2) + .4, 640, 460, 1.12], [t3, 640, 460, 1.12], [t3 + .6, 800, 450, 1]]}><Backdrop set="market" dim={.46} shade="#081a2c" soft={.25} /><path d="M-40 720H1640V940H-40Z" fill="#2f2a26" opacity=".7" />
            {Array.from({ length: 13 }, (_, i) => { const r = i < 6 ? 0 : i < 10 ? 1 : 2, k = r === 0 ? i : r === 1 ? i - 6 : i - 10; return <g key={i} transform={`translate(${330 + k * 118 + r * 60} ${776 - r * 92}) rotate(${84 + hash(i, 6) * 10}) scale(.86)`}><Bundle /></g> })}
            <Tag x={620} y={360} size={44}>顺发的后院</Tag><Lantern x={1370} y={330} h={150} rot={sway(c.t, 5, 1.4)} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [t1 + .3, 'hype'], [c.at(2), 'smug']]} x={1240} y={850} h={600} /><Actor c={c} who="aman" pose={[[0, 'shock'], [t3, 'regret']]} x={150} y={860} h={590} o={ramp(c.t, c.at(2) - .3, c.at(2))} />
            {c.t > t3 && <g opacity={ramp(c.t, t3, t3 + .3)}><path d="M620 110H1150V280H620Z" fill="#f2e3b9" stroke={C.zhusha} strokeWidth="7" /><T x={885} y={178} size={44}>记成收入 60,000</T><T x={885} y={246} size={48} color={C.zhusha}>收到的钱 0</T></g>}
          </Cam> },
    },
    {
      kind: 'shot', id: 'right', enter: 'cut', pad: 1.3, cues: [{ at: { line: 0, f: .5 }, sfx: 'page' }, { at: { line: 2, f: .55 }, sfx: 'gong', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '右袖。一万八的广告费，翻个面，贴成家当。', style: 'demonstrating, crisp, clearly articulated' },
        { who: 'aman', text: '钱都花了，还算家当？', style: 'suspicious' },
        { who: 'laozhou', text: '所以是戏法。真这么交上去，就是造假。', style: 'suddenly serious, weighty' },
      ],
      scene: c => { const a = c.at(0, .45), turn = ramp(c.t, a, a + .5), back = ramp(c.t, c.at(2) - .1, c.at(2) + .4), t2 = c.at(2)
        return <Cam c={c} path={[[0, 860, 440, 1.16], [t2 - .1, 840, 440, 1.2], [t2 + .5, 920, 420, 1.32]]}><Room c={c} dim={.3 + back * .16}>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'doubt'], [c.at(2, .6), 'regret']]} x={300} y={1190} h={920} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1), 'wait'], [t2, 'sigh']]} x={1290} y={1190} h={960} shadow={false} />
          <Bill x={810} y={440} h={490} rot={-2} turned={turn - back} /><T x={810} y={166} size={52} halo>18,000</T>{c.t > c.at(2, .6) && <Seal c={c} at={c.at(2, .6)} x={880} y={520} text="造假" size={150} rot={-9} />}</Room></Cam> },
    },
    {
      kind: 'guess', id: 'coins', min: 0, max: 40000, step: 500, start: 31500, auto: 31500, truth: 0, show: '{} 元', bands: [{ max: 1000, id: 'near' }, { max: 40000, id: 'high' }],
      lines: [{ who: 'narrator', text: '利润多出三万一千五。抽屉里的铜钱，又多出几文？' }],
      prompt: '漂亮账的铜钱，比老实账多出多少？',
      scene: c => { const v = +c.vars.coins / 1000; return <Two c={c} extra={v} cover><BigNum v={v} x={1246} y={BASE - (CASHUP + v) * U - 34} size={64} fmt={n => '+' + yuan(n)} color={C.zhusha} /><path d={`M400 ${BASE - CASHUP * U}H1400`} stroke={C.nijin} strokeWidth="5" strokeDasharray="14 10" /></Two> },
    },
    {
      kind: 'shot', id: 'lamp', enter: 'cut', pad: 1.1, cues: [{ at: { line: 1, f: 0 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .5 }, sfx: 'coin' }],
      lines: { by: 'coins', cases: { near: lamp('一文没多。没骗到你。'), high: lamp('一文没多。') }, fallback: lamp('一文没多。') },
      scene: c => { const a = c.at(1), x = lerp(-150, 810, ramp(c.t, a - .5, a + 1)), eq = ramp(c.t, c.at(1, .4), c.at(1, .7))
        return <Cam c={c} path={[[0, 1000, 480, 1.2], [a, 1000, 480, 1.2], [a + .8, 800, 450, 1]]}><Two c={c} extra={0} paper={lerp(1, .32, ramp(c.t, a, a + 1))}><path d={`M400 ${BASE - CASHUP * U}H${lerp(400, 1400, eq)}`} stroke={C.nijin} strokeWidth="9" /><Lantern x={x} y={150 + sway(c.t, 6, 2)} h={210} rot={sway(c.t, 4, 1.7)} />{c.t > c.at(1, .7) && <><Ring x={566} y={BASE - 80} rx={130} ry={120} p={ramp(c.t, c.at(1, .7), c.at(1, .85))} /><Ring x={1246} y={BASE - 80} rx={130} ry={120} p={ramp(c.t, c.at(1, .85), c.at(1, 1))} /></>}</Two></Cam> },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .6 }, sfx: 'coin' }],
      lines: [
        { who: 'aman', text: '利润能变戏法，铜钱变不了？', style: 'working it out' },
        { who: 'laozhou', text: '利润是算出来的，铜钱是数出来的。', style: 'quiet, the heart of it' },
        { who: 'laozhou', text: '赚得多，钱没跟着来，就多问一句。', style: 'practical advice' },
      ],
      scene: c => { const o = { x: 1200, y: 1210, h: 980 }, t1 = c.at(1); return <Cam c={c} path={[[0, 700, 440, 1.2], [t1 - .1, 700, 440, 1.22], [t1 + .5, 900, 440, 1.2], [c.dur, 900, 430, 1.3]]}><Room c={c} dim={.42}><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'doubt']]} x={400} y={1200} h={930} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [t1 - .1, 'wait']]} {...o} shadow={false} /><path d="M800 -200V132" stroke="#5a3318" strokeWidth="9" /><Lantern x={800} y={130} h={260} rot={sway(c.t, 3, 2.6)} />
        <g transform={`translate(800 ${610 - Math.abs(Math.sin(Math.max(0, c.t - c.at(1, .6)) * 5)) * 60 * Math.exp(-Math.max(0, c.t - c.at(1, .6)) * 1.5)})`} opacity={ramp(c.t, c.at(1, .5), c.at(1, .6))}><Coin x={0} y={0} w={130} rot={c.t * 20} /></g></Room></Cam> },
    },
    {
      kind: 'choose', id: 'hand', auto: 'fake',
      lines: [{ who: 'aman', text: '天快亮了。交，哪一本？', style: 'torn, quiet' }],
      prompt: '明早，交哪一本？',
      options: [{ id: 'fake', text: '漂亮的：57,000' }, { id: 'real', text: '老实的：25,500' }],
      scene: c => { const v = String(c.vars.hand), book = (x: number, name: string, n: number, on: boolean) => <g transform={`translate(0 ${on ? -34 : 0})`} opacity={v && !on ? .45 : 1}><path d={`M${x - 150} 300H${x + 150}V680H${x - 150}Z`} fill="#24506e" stroke="#0e1c28" strokeWidth="8" /><path d={`M${x + 126} 306V674`} stroke="#eadcb0" strokeWidth="14" /><rect x={x - 112} y={340} width="190" height="150" fill="#f2e3b9" stroke={C.zhe} strokeWidth="4" /><T x={x - 17} y={402} size={42}>{name}</T><T x={x - 17} y={464} size={46} color={C.zhusha}>{yuan(n)}</T></g>
        return <Room c={c} dim={.3}><Actor c={c} who="aman" pose={v ? 'point' : 'doubt'} face={v === 'real' ? 'R' : v === 'fake' ? 'L' : 'R'} x={800} y={1210} h={960} shadow={false} />{book(330, '漂亮的', FAKE, v === 'fake')}{book(1270, '老实的', REAL, v === 'real')}</Room> },
    },
    {
      kind: 'shot', id: 'desk', enter: 'fade', pad: 2, cues: v => v.hand === 'fake' ? [{ at: { line: 2, f: 1, dt: .1 }, sfx: 'wood', gain: 1 }] : [{ at: { line: 2, f: .6 }, sfx: 'stamp' }],
      lines: { by: 'hand', cases: {
        fake: [{ who: 'qianpo', text: '欠条要等一百一十二天？上一本才八十二。那六万，收到几文？', style: 'reading, voice turning cold' }, { who: 'aman', text: '……一文没有。', style: 'crushed' }, { who: 'qianpo', text: '分号的事，免谈。', style: 'closing the book' }],
        real: [{ who: 'qianpo', text: '比上一本赚得还少？', style: 'unimpressed' }, { who: 'aman', text: '可每一文，都对得上。', style: 'steady, honest' }, { who: 'qianpo', text: '欠条七十九天，也收得快了。坐下，谈谈分号。', style: 'warming, businesslike' }],
      }, fallback: [] },
      scene: c => { const f = handOf(c) === 'fake', t1 = c.at(1), t2 = c.at(2), rows: [string, string][] = f ? [['净利润', yuan(FAKE)], ['欠条要等', `${Math.round(DSO_FAKE)} 天`]] : [['净利润', yuan(REAL)], ['欠条要等', `${Math.round(DSO_REAL)} 天`]]
        return <Cam c={c} path={[[0, 1000, 430, 1.16], [t1 - .1, 1000, 430, 1.2], [t1 + .4, 540, 430, 1.24], [t2 - .1, 540, 430, 1.26], [t2 + .5, 860, 450, 1.06]]}><Backdrop set="bank" soft={.7} dim={.08} />
          <Actor c={c} who="aman" pose={f ? [[0, 'think'], [t1, 'regret']] : [[0, 'think'], [t1, 'proud'], [t2 + 1, 'cheer']]} x={380} y={1180} h={900} shadow={false} /><Actor c={c} who="qianpo" pose={f ? 'stern' : [[0, 'stern'], [t2, 'invite']]} x={1240} y={1230} h={1060} shadow={false} />
          <path d="M-100 652H1700V1000H-100Z" fill="#5a2e1a" /><path d="M-100 652H1700" stroke="#9c6a3a" strokeWidth="16" />{f && c.t > c.at(2, .9) && <g opacity={ramp(c.t, c.at(2, .9), c.at(2, 1))}><path d="M600 588H1020V648H600Z" fill="#24506e" stroke="#0e1c28" strokeWidth="7" /><path d="M612 604H1012M612 618H1012M612 632H1012" stroke="#eadcb0" strokeWidth="6" /></g>}<g transform={`translate(810 ${448 + (f ? ramp(c.t, c.at(2, .7), c.at(2, 1)) * 170 : 0)}) scale(1 ${f ? Math.max(.001, 1 - ramp(c.t, c.at(2, .7), c.at(2, 1))) : 1})`}><path d="M-205 -190H205V190H-205Z" fill="#f2e3b9" stroke="#24506e" strokeWidth="14" />{rows.map(([a, b], i) => <g key={a}><T x={-176} y={-110 + i * 104} size={40} anchor="start">{a}</T><T x={176} y={-60 + i * 104} size={56} anchor="end" color={i ? C.zhusha : C.mo}>{b}</T></g>)}<T x={-176} y={154} size={38} anchor="start" color="#6a5a48">{`上一本 ${Math.round(DSO0)} 天`}</T></g>
        </Cam> },
    },
    {
      kind: 'shot', id: 'shadow', enter: 'fade', pad: 2, cues: [{ at: { line: 1, f: 0 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '下回戏法，咱变给孩子看。', style: 'soft, relieved' },
        { who: 'narrator', text: '看人，看影子。看账，看钱。' },
      ],
      scene: c => { const k = ramp(c.t, c.at(1) - .3, c.at(1, .5)), book = (x: number, h: number, name: string) => <g><path d={`M${x - 80} ${740 - h}H${x + 80}V740H${x - 80}Z`} fill="#24506e" stroke="#0e1c28" strokeWidth="7" /><path d={`M${x + 62} ${746 - h}V734`} stroke="#eadcb0" strokeWidth="9" /><rect x={x - 56} y={764 - h} width="100" height="66" fill="#f2e3b9" stroke={C.zhe} strokeWidth="3" /><T x={x - 6} y={810 - h} size={38}>{name}</T></g>
        return <Cam c={c} path={[[0, 700, 460, 1.12], [c.dur, 800, 450, 1]]}><rect width="1800" height="1000" x="-100" y="-50" fill="#c99a4e" /><radialGradient id="eq-w" cx=".5" cy=".75" r=".75"><stop offset="0" stopColor="#ffe6a6" /><stop offset="1" stopColor="#3a1d0d" /></radialGradient><rect width="1800" height="1000" x="-100" y="-50" fill="url(#eq-w)" />
          <g transform="translate(-140 -20)"><Tint blur={3} o={.62}><Actor c={c} who="aman" pose="proud" x={330} y={776} h={640} shadow={false} /></Tint></g><g transform="translate(160 -20)"><Tint blur={3} o={.62}><Actor c={c} who="laozhou" pose="sigh" x={1290} y={776} h={640} shadow={false} /></Tint></g>
          <g opacity={k}><Tint blur={3} o={.7}><Stack x={630} y={756} n={25} w={250} gap={14} shadow={false} /><Stack x={970} y={756} n={25} w={250} gap={14} shadow={false} /></Tint></g>
          <path d="M-100 740H1700V1000H-100Z" fill="#3a1d10" /><path d="M-100 740H1700" stroke="#8d5b34" strokeWidth="12" />{book(630, 135, '老实')}{book(970, 290, '漂亮')}<Lantern x={800} y={640} h={130} /></Cam> },
    },
  ],
}
function yard(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'brisk, amused, clearly articulated' }, { who: 'husan', text: '顺发后院那堆伞，绳子都没解！', style: 'gossiping, dead certain' }, { who: 'aman', text: '六万的伞，一把都没卖掉？', style: 'shocked' }, { who: 'laozhou', text: '说好卖不掉全退。一文没收，先算成收入。', style: 'explaining the trick' }] }
function lamp(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'quiet' }, { who: 'laozhou', text: '拿灯照照。两本账，铜钱一样高，都只多两万五千五。', style: 'revealing, calm' }] }
export default film

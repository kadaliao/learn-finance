import { memo, useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Boat, C, Cam, Clip, Coin, E, Fade, Layer, Prop, Ring, Shadow, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, spot, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Bolt, Lantern, Machines, Rain } from './_parts.tsx'

// 单位：千元。课文「满记伞铺，第一年 12 月 31 日」那张表；晚敲多卸的一船布是另设的一批赊货，用同一条等式算
const CASH = 57.5, AR = 30, STOCK = 40, MACHINE = 30, LOAN = 40, AP = 24, SHIP = 20, DOCK = 12 // 数到 12 船靠岸
const yuan = (v: number) => fmt(v * 1000, 0)
interface Sheet { stock: number; ap: number }
const sheet = (late: boolean | number): Sheet => ({ stock: STOCK + SHIP * Number(late), ap: AP + SHIP * Number(late) })
const total = (s: Sheet) => CASH + AR + s.stock + MACHINE, mine = (s: Sheet) => total(s) - LOAN - s.ap // 恒为 93.5
const lateOf = (c: FrameCtx) => +c.vars.when >= DOCK

/** 一面大锣，(x,y) 是锣心。hit 是敲过之后的秒数 */
function Gong({ x, y, r = 120, hit = -1 }: { x: number; y: number; r?: number; hit?: number }) {
  const id = useId(), ring = hit >= 0 ? Math.exp(-hit * 1.6) : 0, dx = Math.sin(hit * 70) * 7 * ring, sw = hit < 0 ? lerp(0, -46, clamp((hit + 1) * 1.6)) : lerp(18, 0, clamp(hit * 2))
  return <g><path d={`M${x - r * 1.35} ${y + r * 2.4}V${y - r * 1.4}H${x + r * 1.35}V${y + r * 2.4}`} fill="none" stroke="#4a2414" strokeWidth={r * .16} strokeLinejoin="round" /><path d={`M${x - r * 1.6} ${y - r * 1.4}H${x + r * 1.6}`} stroke="#7b3a20" strokeWidth={r * .2} strokeLinecap="round" /><path d={`M${x - r * .5} ${y - r * 1.4}L${x - r * .4} ${y - r * .8}M${x + r * .5} ${y - r * 1.4}L${x + r * .4} ${y - r * .8}`} stroke={C.zhusha} strokeWidth={r * .06} />
    <radialGradient id={id} cx=".4" cy=".35"><stop offset="0" stopColor="#ffe9a8" /><stop offset=".45" stopColor="#d9a443" /><stop offset="1" stopColor="#8a5518" /></radialGradient>
    <g transform={`translate(${x + dx} ${y})`}><circle r={r} fill={`url(#${id})`} stroke="#5a3312" strokeWidth={r * .05} /><circle r={r * .84} fill="none" stroke="#8a5518" strokeWidth={r * .03} /><circle r={r * .34} fill="#e9bd5c" stroke="#8a5518" strokeWidth={r * .04} /></g>
    <g transform={`translate(${x + r * 1.5} ${y + r * .9}) rotate(${sw})`}><path d={`M0 0L${-r * 1.15} ${-r * .72}`} stroke="#6a3a1e" strokeWidth={r * .1} strokeLinecap="round" /><circle cx={-r * 1.15} cy={-r * .72} r={r * .2} fill={C.zhusha} stroke="#4a140c" strokeWidth={r * .03} /></g></g>
}

interface W { c: FrameCtx; /** 铺子里的时间（秒）。它不走，全场就定住 */ t: number; /** 船走到哪：0 江心，1 靠岸 */ boat: number; late?: boolean; /** 胡三滑倒到几成 */ slip?: number; /** 0..1 定住了没有，雨丝缩成雨珠 */ still?: number; rain?: boolean; people?: boolean; incense?: number; children?: ReactNode; front?: ReactNode }
/** 伞铺门口，雨天，一刻不停 */
function Quay({ c, t, boat, late, slip = 0, still = 0, rain = true, people = true, incense = .7, children, front }: W) {
  const w: FrameCtx = { ...c, t, who: still > 0 ? undefined : c.who, loud: still > 0 ? 0 : c.loud }, bx = lerp(150, 168, boat), by = lerp(556, 706, boat), hx = lerp(1500, 1270, clamp(slip * 1.6)), fall = ramp(slip, .55, 1, E.out)
  return <g><Backdrop set="shop" dim={.2 + still * .16} shade="#0d2c40" />
    <Layer depth={.8}><Prop name={sway(t, 1, .7) > 0 ? 'crane-up' : 'crane-down'} x={360 + t * 34} y={196 + sway(t, 12, 2.3)} w={150} flip /></Layer>
    {rain && <Rain t={t} n={90} back o={.5} drop={still} />}
    <Boat c={w} x={bx} y={by} w={lerp(150, 330, boat)} />
    <Machines x={655} y={722} h={150} w={140} one />
    {/* 半开的伞、收钱的一把铜钱 */}
    <Umbrella x={890} y={676} h={210} red open={still > 0 || people ? .45 + .4 * Math.abs(Math.sin(t * 1.3)) : .5} rot={-14} />
    {Array.from({ length: 7 }, (_, i) => { const q = ((t * .8 + i / 7) % 1); return <Coin key={i} x={1040 - q * 90 + hash(i, 5) * 24} y={500 + q * 110 - Math.sin(q * Math.PI) * 60} w={36} rot={q * 500 + i * 40} turn={Math.cos(t * 6 + i)} /> })}
    {late && <g><Shadow x={430} y={806} rx={120} />{[0, 1, 2, 3].map(i => <Bolt key={i} x={430} y={806 - i * 34} w={210} h={34} i={i} />)}</g>}
    {people && <>
      <Prop name="slip" x={1330} y={540} h={92} />
      {late && <><Actor c={w} who="azhou" pose="hail" x={250} y={850} h={430} /><g transform={`translate(380 ${440 + sway(t, 14, 2.1)}) rotate(${-16 + sway(t, 9, 1.7)})`}><path d="M-42 -58H42V58H-42Z" fill="#f1dfb0" stroke={C.zhe} strokeWidth="3" /><T x={0} y={-8} size={36} color={C.zhusha}>欠</T><T x={0} y={36} size={36} color={C.zhusha}>条</T></g></>}
      <Actor c={w} who="qianpo" pose="invite" x={1010} y={800} h={470} />
      <Incense x={1118} y={800} k={incense} t={t} />
      <g transform={`rotate(${fall * 32} ${hx} 800)`}><Actor c={w} who="husan" pose={slip > .5 ? 'panic' : 'hype'} x={hx} y={820 - fall * 74} h={450} shadow={false} /></g><Shadow x={hx + 60} y={834} rx={90} o={.3 - fall * .12} />
      {fall > 0 && <g>{Array.from({ length: 14 }, (_, i) => { const a = -2.7 + i * .17, d = fall * (120 + hash(i, 41) * 190); return <Coin key={i} x={hx - 40 + Math.cos(a) * d * 1.1} y={610 + Math.sin(a) * d} w={30 + hash(i, 42) * 16} rot={i * 50 + t * 200} turn={.35 + .65 * Math.abs(Math.cos(i * 1.7))} /> })}{Array.from({ length: 13 }, (_, i) => { const a = -Math.PI * (.08 + .84 * i / 12), d = fall * (70 + hash(i, 43) * 80); return <path key={i} d={`M${hx - 70 + Math.cos(a) * d * 1.5} ${842 + Math.sin(a) * d}q9 16 0 22q-9 -6 0 -22Z`} fill="#dcecee" opacity=".85" /> })}</g>}
      {slip > .5 && <Umbrella x={hx - 60} y={470 - fall * 60} h={190} open={1} rot={-30 - fall * 14} />}</>}
    {children}
    {rain && <Rain t={t} n={110} o={.8} drop={still} />}
    {still > 0 && <rect width="1600" height="900" x="0" y="0" fill="#7fb2c4" opacity={.13 * still} />}
    {front}</g>
}
/** 一炷香。k 是还剩多长 */
function Incense({ x, y, k, t }: { x: number; y: number; k: number; t: number }) {
  const top = y - 62 - 110 * k; return <g><Shadow x={x} y={y} rx={40} /><path d={`M${x - 34} ${y - 58}H${x + 34}L${x + 26} ${y}H${x - 26}Z`} fill="#7a5a34" stroke="#2b170c" strokeWidth="4" /><path d={`M${x} ${y - 58}V${top}`} stroke="#8d3a22" strokeWidth="6" /><circle cx={x} cy={top} r="7" fill="#ff7a3a" /><path d={`M${x} ${top - 8}q${14 + sway(t, 12, 2)} -30 0 -58t${sway(t, 18, 2.6)} -60`} fill="none" stroke="#f0eee4" strokeWidth="5" opacity=".5" strokeLinecap="round" /></g>
}

/* —— 两根柱子：左边有什么，右边归谁 —— */
const U = 3.05, BASE = 700, SEG = [['铜钱', '#b98a3a'], ['客栈的欠条', '#a0653a'], ['布和伞', '#1f5f86'], ['机器', '#6b4a34']] as const
function Pillar({ x, w, parts, k = 1 }: { x: number; w: number; parts: { v: number; name: string; color: string; o?: number }[]; k?: number }) {
  let y = BASE; return <g>{parts.map((p, i) => { const h = p.v * U * k; y -= h; return h < 1 ? null : <g key={i} opacity={p.o}><rect x={x - w / 2} y={y} width={w} height={h} fill={p.color} stroke="#f3dfae" strokeWidth="4" />{h > 48 && <T x={x} y={y + h / 2 + 13} size={36} color="#fbf0cf">{`${p.name} ${yuan(p.v)}`}</T>}</g> })}</g>
}
const have = (s: Sheet) => [CASH, AR, s.stock, MACHINE].map((v, i) => ({ v, name: SEG[i][0], color: SEG[i][1] }))
/** 定住的铺子退到后面，前面立两根柱子 */
const Still = ({ late, children, dim = .5 }: { c: FrameCtx; late: boolean; children: ReactNode; dim?: number }) => <g><Frozen late={late} boat={late ? 1 : .15} /><rect width="1600" height="900" fill="#0b2233" opacity={dim} />{children}</g>
const FROZE = 7.3
/** 定住的那一刻，画一次就够，不用每帧重画 */
const Frozen = memo(({ late, boat }: { late: boolean; boat: number }) => <Quay c={{ t: FROZE, dur: 1, loud: 0 } as FrameCtx} t={FROZE} boat={boat} late={late} slip={1} still={1} />)
const Beads = memo(() => <Rain t={FROZE} n={120} back o={.6} drop={1} />)
const IOU: Line[] = [{ who: 'aman', text: '可人家欠我的，也算家当？', style: 'pausing, curious' }, { who: 'laozhou', text: '算。跟布一样，都是你的东西。', style: 'warm, matter-of-fact' }]

const film: Film = {
  id: 'balance-sheet', title: '一声锣', music: 'xing',
  logline: '钱婆婆要看家底，可铺子里一刻不停。老周一声锣，雨停在了半空。',
  poster: { beat: 'walk', t: 1.6 },
  beats: [
    {
      kind: 'shot', id: 'rush', enter: 'cut', cues: [{ at: .05, sfx: 'water', gain: .7 }],
      lines: [
        { who: 'qianpo', text: '四万到期了。还，还是续？', style: 'brisk, businesslike' },
        { who: 'aman', text: '续借！当然续借！', style: 'too quick, nervous, clearly articulated' },
        { who: 'qianpo', text: '别说你赚了多少。我就看这一刻：有什么，欠谁的。给你一炷香。', style: 'cool, final' },
      ],
      scene: c => { const t1 = c.at(1), t2 = c.at(2); return <Cam c={c} path={[[0, 800, 450, 1], [t1 - .2, 830, 460, 1.1], [t2, 900, 560, 1.4], [c.at(2, .6), 1030, 570, 1.58]]}>
        <Quay c={c} t={c.t} boat={c.t * .02} slip={0} incense={1}><Actor c={c} who="aman" pose={[[0, 'think'], [t1 - .1, 'cheer'], [t2 + .4, 'shock']]} x={740} y={846} h={500} /></Quay>
      </Cam> },
    },
    {
      kind: 'shot', id: 'spin', enter: 'cut', cues: [{ at: { line: 0, f: .4 }, sfx: 'coins', gain: .6 }, { at: { line: 0, f: .95 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'aman', text: '铜钱数一半，又进一笔！伞刚点完，又卖一把！', style: 'frazzled, spinning around' },
        { who: 'laozhou', text: '你数你的，它动它的。得让它停一停。', style: 'calm, up to something' },
      ],
      scene: c => { const t1 = c.at(1), a = c.at(0, .35), b = c.at(0, .8)
        return <Cam c={c} path={[[0, 700, 440, 1.12], [t1 - .1, 700, 440, 1.16], [t1 + .5, 900, 450, 1.05]]}><Backdrop set="shop" soft={1} dim={.18} shade="#0d2c40" /><Rain t={c.t} n={70} back o={.5} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [a - .1, 'shock'], [c.at(0, .55), 'point'], [b, 'shock'], [t1, 'doubt']]} face={[[0, 'R'], [a - .1, 'L'], [c.at(0, .55), 'R'], [b, 'L'], [t1, 'R']]} x={600} y={1130} h={880} shadow={false} />
          {Array.from({ length: 9 }, (_, i) => { const q = ramp(c.t, a - .2 + i * .07, a + .6 + i * .07, E.lin); return q > 0 && q < 1 && <Coin key={i} x={lerp(-60, 420, q)} y={460 - Math.sin(q * 3) * 210 + i * 12} w={66} rot={q * 500} /> })}
          {(() => { const q = ramp(c.t, b - .1, b + 1, E.in); return q < 1 && <Umbrella x={lerp(300, -260, q)} y={760 - q * 160} h={330} red rot={-10 - q * 30} open={ramp(c.t, .2, .6)} /> })()}
          {c.t > t1 - .3 && <g transform={`translate(${(1 - ramp(c.t, t1 - .3, t1 + .4, E.out)) * 700} 0)`}><Actor c={c} who="laozhou" pose="wait" x={1080} y={1160} h={900} shadow={false} /><Gong x={1370} y={480} r={130} /></g>}
        </Cam> },
    },
    {
      kind: 'dial', id: 'when', min: 0, max: 20, step: 1, start: 0, auto: 5, show: '数到 {}', bands: [{ max: DOCK - 1, id: 'early' }, { max: 20, id: 'late' }],
      lines: [{ who: 'narrator', text: '阿舟的船正往岸边来。哪一刻敲锣，你来定。' }],
      prompt: '数到几，敲锣？盯住阿舟的船',
      scene: c => { const v = +c.vars.when, k = Math.min(1, v / DOCK), late = v >= DOCK
        return <Quay c={c} t={c.t} boat={k} late={late} slip={0} incense={.8}><Actor c={c} who="aman" pose="shock" x={760} y={846} h={470} />
          <Tag x={360} y={120} size={44} color={late ? C.zhusha : C.mo}>{late ? '靠岸，卸下两万的布' : '船在江上，布在船上'}</Tag></Quay> },
    },
    {
      kind: 'shot', id: 'gong', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: 1, dt: .3 }, sfx: 'gong', gain: 1 }],
      lines: [
        { who: 'laozhou', text: '都——别动！', style: 'booming, commanding', rest: 3.4 },
        { who: 'aman', text: '……雨，停在半空了。', style: 'awed, barely breathing' },
      ],
      scene: c => { const hit = c.at(0, 1) + .3, d = c.t - hit, late = lateOf(c), still = ramp(c.t, hit, hit + .5, E.out), t = FROZE - Math.max(0, hit - c.t) + (d > 0 ? .1 * (1 - Math.exp(-d * 6)) : 0)
        if (d < .16) return <Cam c={c} path={[[0, 760, 470, 1.05], [hit, 800, 470, 1.16]]}><Backdrop set="shop" soft={1} dim={.3} shade="#0d2c40" /><Rain t={t} n={80} o={.7} /><Actor c={c} who="laozhou" pose="wait" face="R" x={400} y={1220} h={1000} shadow={false} /><Gong x={1000} y={440} r={190} hit={d} /></Cam>
        return <Cam c={c} path={[[0, 800, 450, 1.25], [hit + .1, 800, 450, 1.25], [hit + 2.2, 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur, 860, 560, 1.2]]}><Quay c={c} t={t} boat={late ? 1 : Math.min(1, +c.vars.when / DOCK)} late={late} slip={1} still={still}>
          <Actor c={c} who="aman" pose={[[0, 'regret'], [hit + 1.6, 'shock']]} face="R" x={760} y={852} h={480} />
        </Quay>
          {still > .4 && Array.from({ length: 11 }, (_, i) => { const x = 60 + hash(i, 51) * 1480 + (hash(i, 52) - .5) * ramp(d, 0, 5, E.lin) * 90, y = 60 + hash(i, 53) * 700, k = 1 + hash(i, 54) * 1.1; return <g key={i} transform={`translate(${x} ${y}) scale(${k})`} opacity={(still - .4) * 1.3}><path d="M0 -24Q17 3 11 14A13 13 0 0 1 -11 14Q-17 3 0 -24Z" fill="#d5edf1" opacity=".6" stroke="#fff" strokeWidth="2" /><path d="M-5 9Q-6 0 -1 -6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></g> })}
          {[0, .18, .4].map(o => { const q = clamp((d - o) / 1.3); return q > 0 && q < 1 && <circle key={o} cx={800} cy={450} r={q * 1100} fill="none" stroke="#f7e3a4" strokeWidth={26 * (1 - q)} opacity={.7 * (1 - q)} /> })}
        </Cam> },
    },
    {
      kind: 'shot', id: 'walk', enter: 'fade', pad: .5, cues: [{ at: 1.5, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'aman', text: '真停了……胡三，还飘在半空！', style: 'delighted, crisp, clearly articulated' },
        { who: 'laozhou', text: '快数。就这一刻，谁也跑不掉。', style: 'urging, crisp, clearly articulated' },
      ],
      lead: 3,
      scene: c => { const late = lateOf(c), F: FrameCtx = { ...c, t: FROZE, who: undefined, loud: 0 }, o = { x: 520, y: 1160, h: 900 }, h = spot('aman', 'point', 'hand', o), touch = 1.5, r = c.t - touch, a = c.at(0, .42)
        const bead = (x: number, y: number, s: number, i: number, lit = 0) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -30Q22 4 14 18A17 17 0 0 1 -14 18Q-22 4 0 -30Z" fill="#cfe9ee" opacity=".62" stroke="#fff" strokeWidth="2.5" /><path d="M-7 12Q-8 0 -2 -8" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />{lit > 0 && <path d="M0 -30Q22 4 14 18A17 17 0 0 1 -14 18Q-22 4 0 -30Z" fill="#ffd98a" opacity={lit * .7} />}</g>
        return <Cam c={c} path={[[0, 700, 440, 1.12], [touch, 760, 440, 1.24], [a - .1, 760, 440, 1.26], [a + .6, 1130, 420, 1.2], [c.dur, 1120, 430, 1.26]]}>
          <Backdrop set="shop" soft={.7} dim={.42} shade="#0d2c40" />
          <Beads />
          <g transform="rotate(30 1200 760)"><Actor c={F} who="husan" pose="panic" x={1200} y={800} h={640} shadow={false} /></g><Shadow x={1290} y={850} rx={150} /><Umbrella x={1090} y={330} h={230} rot={-40} red />
          <Actor c={c} who="aman" pose={[[0, 'think'], [touch - .35, 'point'], [a, 'cheer'], [c.at(1), 'point']]} {...o} shadow={false} />
          <Lantern x={330} y={560 + sway(c.t, 5, 2)} h={210} rot={sway(c.t, 5, 1.8)} />
          {Array.from({ length: 26 }, (_, i) => { const x = hash(i, 21) * 1700 - 50, y = hash(i, 22) * 820 + 20; return Math.hypot(x - h[0], y - h[1]) < 130 ? null : bead(x, y, .5 + hash(i, 23) * .9, i) })}
          {bead(h[0] + 34 + (r > 0 ? Math.sin(r * 9) * 16 * Math.exp(-r * 1.6) + 12 : 0), h[1] - 8, 1.7, 99, r > 0 ? Math.exp(-r * .8) : 0)}
          {r > 0 && r < 1.6 && [0, .25].map(q => { const k = clamp((r - q) / 1.1); return k > 0 && k < 1 && <circle key={q} cx={h[0] + 40} cy={h[1] - 8} r={40 + k * 200} fill="none" stroke="#fdf3d0" strokeWidth={8 * (1 - k)} opacity={1 - k} /> })}
        </Cam> },
    },
    {
      kind: 'shot', id: 'count', enter: 'fade', pad: 1, cues: [.02, .2, .45, .7].map(f => ({ at: { line: 0, f }, sfx: 'pluck' as const, gain: .4 })),
      lines: { by: 'when', cases: {
        early: [{ who: 'aman', text: '铜钱。客栈的欠条。布，还有伞。机器。一共，十五万七千五！', style: 'pointing at each, lively, clearly articulated' }, ...IOU],
        late: [{ who: 'aman', text: '铜钱。客栈的欠条。布，还有伞，刚又卸下两万！机器。一共，十七万七千五！', style: 'pointing at each, lively, clearly articulated' }, ...IOU],
      }, fallback: [] },
      scene: c => { const late = lateOf(c), s = sheet(late), f = late ? [.02, .1, .25, .62, .76] : [.02, .12, .34, .5, .68], q = (i: number) => ramp(c.t, c.at(0, f[i]), c.at(0, f[i]) + .3, E.back), sp: [number, number, string, number, number, number][] = [[1090, 312, '铜钱', CASH, 940, 540], [1330, 214, '客栈的欠条', AR, 1300, 470], [late ? 400 : 520, late ? 575 : 400, '布和伞', s.stock, late ? 440 : 600, late ? 680 : 520], [late ? 610 : 430, late ? 330 : 610, '机器', MACHINE, 635, 640]]
        return <Cam c={c} path={[[0, 1000, 470, 1.25], [c.at(0, f[2]) - .2, 1000, 470, 1.25], [c.at(0, f[2]) + .6, 800, 450, 1]]}><Frozen late={late} boat={late ? 1 : Math.min(1, +c.vars.when / DOCK)} />
          <Actor c={c} who="aman" pose="point" face={[[0, 'R'], [c.at(0, f[2]) - .1, 'L']]} x={[[0, 780], [c.at(0, f[2]), 780], [c.at(0, f[2]) + .5, 740]]} y={856} h={470} /><Lantern x={756} y={600} h={70} />
          {c.t > c.at(1) && <Ring x={1330} y={214} rx={210} ry={62} p={ramp(c.t, c.at(1, .1), c.at(1, .6))} />}
          {sp.map(([x, y, name, v, tx, ty], i) => q(i) > 0 && <g key={name} opacity={clamp(q(i))}><Tag x={x} y={y - (1 - q(i)) * 30} size={44} to={[tx, ty]}>{`${name} ${yuan(v)}`}</Tag></g>)}
          {c.t > c.at(0, f[4]) && <><T x={150} y={150} size={44} anchor="start" halo>铺子里一共</T><BigNum v={total(s) * 1000 * ramp(c.t, c.at(0, f[4]), c.at(0, .95), E.out)} x={400} y={160} size={100} unit="元" anchor="start" /></>}
        </Cam> },
    },
    {
      kind: 'guess', id: 'mine', min: 0, max: 150000, step: 500, start: 150000, auto: 140000, truth: mine(sheet(0)) * 1000, show: '{} 元',
      lines: [{ who: 'narrator', text: '东西都摆在阿满铺子里。真正归她的，有多少？' }],
      prompt: '这么多家当，归阿满自己的有多少？',
      scene: c => { const late = lateOf(c), s = sheet(late), v = +c.vars.mine / 1000
        return <Still c={c} late={late}><Pillar x={500} w={430} parts={have(s)} /><T x={500} y={BASE - total(s) * U - 26} size={48} color="#f3dfae">{`铺子里有 ${yuan(total(s))}`}</T>
          <Pillar x={1100} w={430} parts={[{ v, name: '归阿满', color: '#2f7a66' }, { v: total(s) - v, name: '归别人', color: '#8f3626', o: .55 }]} /><T x={1100} y={BASE - total(s) * U - 26} size={48} color="#f3dfae">算谁的？</T>
          <path d={`M720 ${BASE - total(s) * U}H880`} stroke={C.nijin} strokeWidth="6" strokeDasharray="16 9" />
        </Still> },
    },
    {
      kind: 'shot', id: 'owe', enter: 'cut', pad: 1.6, cues: [{ at: { line: 1, f: .22 }, sfx: 'wood' }, { at: { line: 1, f: .48 }, sfx: 'wood' }, { at: { line: 1, f: .95 }, sfx: 'stamp' }],
      lines: { by: 'mine', cases: { low: owe('不止这点。'), near: owe('八九不离十。'), high: owe('先别急着往怀里搂。') }, fallback: owe('看好。') },
      scene: c => { const late = lateOf(c), s = sheet(late), a = ramp(c.t, c.at(1, .2), c.at(1, .3), E.drop), b = ramp(c.t, c.at(1, .45), c.at(1, .55), E.drop), k = ramp(c.t, c.at(1, .72), c.at(1, .95), E.out), top = BASE - total(s) * U, y1 = top + LOAN * U, y2 = y1 + s.ap * U
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1, .7), 800, 450, 1], [c.at(1, 1), 920, 480, 1.14]]}><Still c={c} late={late}>
          <Pillar x={500} w={430} parts={have(s)} /><T x={500} y={top - 26} size={48} color="#f3dfae">{`有 ${yuan(total(s))}`}</T>
          <path d={`M885 ${top}V${BASE}H1315V${top}`} fill="none" stroke="#f3dfae" strokeWidth="4" strokeDasharray="12 9" opacity=".7" />
          {a > 0 && <Block x={1100} y={top - (1 - a) * 200} h={LOAN * U} o={clamp(a * 2)} color="#a83a28">{`欠钱婆婆 ${yuan(LOAN)}`}</Block>}{b > 0 && <Block x={1100} y={y1 - (1 - b) * 200} h={s.ap * U} o={clamp(b * 2)} color="#a83a28">{`欠阿舟 ${yuan(s.ap)}`}</Block>}
          {k > 0 && <><rect x="885" y={BASE - mine(s) * U * k} width="430" height={mine(s) * U * k} fill="#2f7a66" stroke="#f3dfae" strokeWidth="4" />{k > .5 && <><T x={1100} y={y2 + 84} size={48} color="#fbf0cf">归阿满</T><BigNum v={mine(s) * 1000} x={1100} y={y2 + 184} size={96} color="#fbf0cf" halo={false} /></>}</>}
        </Still></Cam> },
    },
    {
      kind: 'shot', id: 'twist', enter: 'cut', pad: 1.6, cues: [{ at: { line: 0, f: .3 }, sfx: 'water', gain: .5 }, { at: { line: 0, f: .95 }, sfx: 'pluck' }],
      lines: { by: 'when', cases: {
        early: [{ who: 'narrator', text: '要是晚点敲呢？布卸上岸，多两万；欠阿舟的，也多两万。归她的，一分没变。' }],
        late: [{ who: 'narrator', text: '要是早点敲呢？布还在船上，少两万；欠阿舟的，也少两万。归她的，一分没变。' }],
      }, fallback: [] },
      scene: c => { const late = lateOf(c), k1 = ramp(c.t, c.at(0, .36), c.at(0, .5)), k2 = ramp(c.t, c.at(0, .6), c.at(0, .72)), f = (k: number) => late ? 1 - k : k, L = { stock: STOCK + SHIP * f(k1), ap: 0 }, R = { stock: 0, ap: AP + SHIP * f(k2) }, tl = BASE - (CASH + AR + L.stock + MACHINE) * U, me = mine(sheet(0)), tr = BASE - (me + R.ap + LOAN) * U, boat = f(ramp(c.t, c.at(0, .1), c.at(0, .38)))
        return <g><Still c={c} late={late} dim={.62}>
          <Boat c={c} x={lerp(230, 640, boat)} y={150} w={210} /><path d="M80 168H760" stroke="#8fc7c9" strokeWidth="5" opacity=".6" />{boat > .9 && [0, 1, 2, 3].map(i => <Bolt key={i} x={860} y={166 - i * 22} w={130} h={22} i={i} />)}
          <Pillar x={500} w={430} parts={have(L).map((p, i) => ({ ...p, v: i === 2 ? L.stock : p.v }))} />
          <Pillar x={1100} w={430} parts={[{ v: me, name: '归阿满', color: '#2f7a66' }, { v: R.ap, name: '欠阿舟', color: '#a83a28' }, { v: LOAN, name: '欠钱婆婆', color: '#8f3626' }]} />
          <path d={`M720 ${tl}L880 ${tr}`} stroke={Math.abs(tl - tr) < 1 ? C.nijin : C.zhusha} strokeWidth="7" strokeDasharray="16 9" />
          {c.t > c.at(0, .8) && <Ring x={1100} y={BASE - me * U / 2} rx={250} ry={170} p={ramp(c.t, c.at(0, .8), c.at(0, 1))} color={C.nijin} />}
        </Still></g> },
    },
    {
      kind: 'shot', id: 'again', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: 1, dt: .25 }, sfx: 'gong', gain: .9 }, { at: { line: 0, f: 1, dt: .6 }, sfx: 'water', gain: .9 }],
      lines: [
        { who: 'laozhou', text: '表写好了？那，走着！', style: 'cheerful, crisp, clearly articulated', rest: 1.1 },
        { who: 'husan', text: '哎哟——！', style: 'yelp, landing hard on his backside' },
        { who: 'qianpo', text: '嗯。欠的还得起，续一年。', style: 'satisfied nod' },
      ],
      scene: c => { const late = lateOf(c), hit = c.at(0, 1) + .25, d = c.t - hit, t = FROZE + Math.max(0, d), drop = ramp(c.t, c.at(1) - .25, c.at(1) + .05, E.in)
        return <Cam c={c} path={[[0, 860, 480, 1.1], [hit, 860, 480, 1.12], [hit + .3, 860, 480, 1.1], [c.at(2) - .1, 960, 520, 1.25], [c.at(2) + .7, 960, 540, 1.7]]}><Quay c={c} t={t} boat={late ? 1 : Math.min(1, +c.vars.when / DOCK + Math.max(0, d) * .05)} late={late} still={d > 0 ? 1 - ramp(d, 0, .3) : 1} people={false} rain={false}>
          <Actor c={c} who="qianpo" pose="invite" x={1010} y={800} h={470} /><g transform={`translate(926 598) rotate(-10)`}><path d="M-34 -46H34V46H-34Z" fill="#f4e6bf" stroke={C.zhe} strokeWidth="3" /><path d="M-22 -28H22M-22 -10H22M-22 8H22M-22 26H8" stroke={C.mo} strokeWidth="4" /></g>
          <Incense x={1118} y={800} k={.08} t={t} />
          <g transform={`rotate(${lerp(32, 60, drop)} 1270 800)`}><Actor c={{ ...c, t }} who="husan" pose="panic" x={1270} y={746 + drop * 40} h={450} shadow={false} /></g><Shadow x={1340} y={836} rx={90 + drop * 60} />
          {drop >= 1 && c.since(1) < 1 && Array.from({ length: 12 }, (_, i) => { const q = c.since(1), a = -Math.PI * hash(i, 4); return <circle key={i} cx={1340 + Math.cos(a) * q * 330} cy={830 + Math.sin(a) * q * 260 + q * q * 260} r={9 * (1 - q)} fill="#dff0f2" opacity={1 - q} /> })}
          <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(0, .4), 'wait']]} face="R" x={500} y={856} h={480} /><Gong x={680} y={640} r={72} hit={d} />
        </Quay>
          <Rain t={t} n={170} o={.85} drop={d > 0 ? 1 - ramp(d, 0, .25) : 1} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'ink', enter: 'cut', pad: 2.6, cues: [{ at: .1, sfx: 'drop' }, { at: { line: 0, f: .6 }, sfx: 'drop' }],
      lines: [
        { who: 'aman', text: '哎呀！才写好，就旧了？', style: 'dismayed' },
        { who: 'laozhou', text: '旧的那一刻，它是准的。', style: 'quiet, content' },
      ],
      scene: c => <Wet c={c} late={lateOf(c)} />,
    },
  ],
}
const Block = ({ x, y, h, o, color, children }: { x: number; y: number; h: number; o: number; color: string; children: string }) => <g opacity={o}><rect x={x - 215} y={y} width={430} height={h} fill={color} stroke="#f3dfae" strokeWidth="4" /><T x={x} y={y + h / 2 + 14} size={38} color="#fbf0cf">{children}</T></g>
/** 刚写好的表，雨点打上去，墨一处处化开 */
function Wet({ c, late }: { c: FrameCtx; late: boolean }) {
  const id = useId(), s = sheet(late), run = ramp(c.t, .8, c.dur, E.lin), rows: [string, number, string, number][] = [['铜钱', CASH, '欠钱婆婆', LOAN], ['欠条', AR, '欠阿舟', s.ap], ['布和伞', s.stock, '', 0], ['机器', MACHINE, '归阿满', mine(s)]]
  return <Cam c={c} path={[[0, 800, 430, 1.12], [c.dur, 800, 450, 1.02]]}><Backdrop set="shop" soft={1} dim={.3} shade="#0d2c40" /><Rain t={c.t} n={70} back o={.5} />
    <filter id={id} x="-10%" y="-10%" width="120%" height="130%"><feTurbulence baseFrequency=".018 .05" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={run * 46} yChannelSelector="G" xChannelSelector="R" result="d" /><feGaussianBlur in="d" stdDeviation={`${run * 1.6} ${run * 5}`} /></filter>
    <g transform={`rotate(-2 800 420)`}><path d="M300 96L1296 88L1304 722L292 730Z" fill="#f2e2b6" stroke={C.zhe} strokeWidth="5" /><path d="M800 130V690" stroke={C.zhusha} strokeWidth="4" opacity=".6" />
      <g data-loose=""><g opacity={1 - run * .25} filter={run > .02 ? `url(#${id})` : undefined}><T x={550} y={172} size={52} color={C.shiqing}>有什么</T><T x={1050} y={172} size={52} color={C.zhusha}>归谁</T>
        {rows.map(([a, v, b, w], i) => <g key={i}><T x={350} y={262 + i * 84} size={46} anchor="start">{a}</T><T x={756} y={262 + i * 84} size={46} anchor="end">{yuan(v)}</T>{b && <><T x={844} y={262 + i * 84} size={46} anchor="start" color={i === 3 ? '#26705c' : C.mo}>{b}</T><T x={1250} y={262 + i * 84} size={46} anchor="end" color={i === 3 ? '#26705c' : C.mo}>{yuan(w)}</T></>}</g>)}
        <path d="M340 556H764M836 556H1258" stroke={C.mo} strokeWidth="5" /><T x={756} y={634} size={60} anchor="end">{yuan(total(s))}</T><T x={1250} y={634} size={60} anchor="end">{yuan(LOAN + s.ap + mine(s))}</T></g></g>
      {Array.from({ length: 22 }, (_, i) => { const at = .3 + i * (c.dur - 1) / 22, q = ramp(c.t, at, at + 1.6, E.out), x = 350 + hash(i, 31) * 900, y = 130 + hash(i, 32) * 560; return q > 0 && <g key={i}><ellipse cx={x} cy={y} rx={14 + q * 34 * (.6 + hash(i, 33))} ry={12 + q * 28 * (.6 + hash(i, 33))} fill="#6d7f86" opacity={.24 - q * .08} /><path d={`M${x} ${y}q3 ${30 * q} 0 ${70 * q * hash(i, 34) + 8}`} stroke="#33474f" strokeWidth={5 * (1 - q * .4)} opacity=".35" fill="none" strokeLinecap="round" /></g> })}</g>
    <Rain t={c.t} n={120} o={.7} />
  </Cam>
}
function owe(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'amused' }, { who: 'laozhou', text: '欠钱婆婆的，刨掉。欠阿舟的货款，刨掉。剩下九万三千五，才归你。', style: 'clear, ticking each off' }] }
export default film

import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, E, Fade, Ring, T, Tag, clamp, fmt, hash, lerp, ramp, spot, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Bundle, Cloth, DARK, Planks, Shears } from './_parts.tsx'

// 单位：千元。全部取自课文「满记第一年」的利润表；两万的赊单是课文开头那一笔
const REV = 240, LATE = 20, COGS = .6, RENT = 24, WAGE = 36, OTHER = 10, MACHINE = 36, LIFE = 6, INT = 2, TAX = .25, CASH = 57.5
const net = (rev = REV, n = LIFE) => (rev * (1 - COGS) - RENT - WAGE - OTHER - MACHINE / n - INT) * (1 - TAX) // 13.5；晚记那一单 7.5
const yuan = (v: number) => fmt(v * 1000, 0)
const revOf = (c: FrameCtx) => c.vars.book === 'new' ? REV - LATE : REV

/* —— 裁布的长案 —— */
const X0 = 104, U1 = 5.8, U2 = 14.2, TOP = 330, H = 270
function Table({ c, children }: { c: FrameCtx; children?: ReactNode }) {
  return <g><Planks x={-200} y={-100} w={2000} h={1100} n={7} seed={11} /><rect x="-200" y="-100" width="2000" height="1100" fill="#ffcf7a" opacity={.1 + sway(c.t, .012, 1.7)} />
    <radialGradient id="is-v" cx=".45" cy=".5" r=".72"><stop offset=".45" stopColor="#0d0502" stopOpacity="0" /><stop offset="1" stopColor="#0d0502" stopOpacity=".7" /></radialGradient><rect x="-200" y="-100" width="2000" height="1100" fill="url(#is-v)" />{children}</g>
}
/** 裁开的一刀：k 0→1 剪刀从下往上走，走完布片掉下去 */
const Snip = ({ x, k }: { x: number; k: number }) => k <= 0 || k >= 1 ? null : <Shears x={x} y={lerp(TOP + H + 10, TOP - 40, k)} h={300} open={.5 + .5 * Math.sin(k * 26)} />
/** 毛利之后的六刀，从右往左。返回 [名字, 金额] */
const slices = (rev: number, n = LIFE): [string, number][] => { const pre = rev * (1 - COGS) - WAGE - RENT - OTHER - MACHINE / n - INT; return [['工钱', WAGE], ['房租', RENT], ['杂费', OTHER], ['机器', MACHINE / n], ['利息', INT], ['税', pre * TAX]] }

/** 旧账、新账，中间一道门槛 */
function Sill({ c, at, children }: { c: FrameCtx; /** 那捆伞在哪：0 旧账一边，1 新账一边 */ at: number; children?: ReactNode }) {
  const x = lerp(470, 1130, at), y = 640 + sway(c.t, 5, 1.3)
  return <g><Backdrop set="shop" dim={.5} soft={.6} shade="#0c1420" /><rect x="0" y="0" width="800" height="900" fill="#d98b2b" opacity=".16" /><rect x="800" y="0" width="800" height="900" fill="#1a4a78" opacity=".3" />
    <path d="M770 -20H830V920H770Z" fill="#4a2817" stroke={DARK} strokeWidth="5" /><path d="M700 800H900V870H700Z" fill="#6a3e26" stroke={DARK} strokeWidth="5" /><path d="M782 0V800M818 0V800" stroke={C.nijin} strokeWidth="2.5" opacity=".5" />
    {([[400, '旧账'], [1200, '新账']] as const).map(([px, name], i) => <g key={name}><path d={`M${px - 120} 116H${px + 120}V220H${px - 120}Z`} fill={i ? '#d5e2e2' : '#ead0a0'} stroke={C.zhe} strokeWidth="5" /><T x={px} y={192} size={72}>{name}</T></g>)}
    {children}
    <g transform={`translate(${x} ${y}) rotate(${-82 + sway(c.t, 4, .7)})`}><Bundle /></g>
    <Tag x={x} y={y - 118} size={42} color={C.zhusha}>两万的伞</Tag></g>
}
const Hank = ({ x, y, v, u = 15, c, tone }: { x: number; y: number; v: number; u?: number; c: FrameCtx; tone?: number }) => { const w = v * u; return <g transform={`rotate(${sway(c.t, 2.5, 2.6)} ${x} ${y})`}><Cloth x={x - w / 2} y={y} w={w} h={200} wave={sway(c.t, 7, 1.4)} tone={tone} /></g> }

/** 俯看抽屉里的铜钱：57 枚半，怎么摊都不动 */
function Till({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-300" y="-130" width="600" height="260" rx="8" fill={DARK} /><rect x="-282" y="-112" width="564" height="224" fill="#4e2b1a" />
    {Array.from({ length: 58 }, (_, i) => <Coin key={i} x={-256 + i % 15 * 36.5 + (hash(i, 4) - .5) * 9} y={-78 + Math.floor(i / 15) * 51 + (hash(i, 8) - .5) * 9} w={44} rot={hash(i, 3) * 90} o={i === 57 ? .5 : 1} />)}
    <path d="M-300 130H300V160H-300Z" fill="#8d5b34" stroke={DARK} strokeWidth="4" /><circle cx="0" cy="146" r="11" fill={C.nijin} /></g>
}

const film: Film = {
  id: 'income-statement', title: '裁剩一块手帕', music: 'yuan',
  logline: '一整本账的收入，铺开是二十四格的布。一刀一刀裁下去，最后剩多大？',
  poster: { beat: 'cost', t: 2.4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .05, sfx: 'wood' }, { at: { line: 2, dt: -.1 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'aman', text: '一文钱都没见着，怎么能算？', style: 'indignant, mid-argument' },
        { who: 'laozhou', text: '伞都送到了，怎么不算？', style: 'firing back, stubborn' },
        { who: 'narrator', text: '三更天，旧账要合上了。两万的伞刚送到客栈；钱，要等三个月。' },
      ],
      scene: c => { const t1 = c.at(1), t2 = c.at(2), tug = c.t < t2 ? .5 + .1 * Math.sin(c.t * 5) : .5
        return <Cam c={c} path={[[0, 1080, 400, 1.5], [t1 - .1, 1080, 400, 1.52], [t1 + .25, 520, 400, 1.5], [t2, 520, 400, 1.52], [t2 + 1.2, 800, 450, 1]]}><Sill c={c} at={tug}>
          <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [t1 - .1, 'wait'], [t2 + .6, 'write']]} face="R" x={250} y={890} h={690} />
          <Actor c={c} who="aman" pose={[[0, 'shock'], [t2 - .2, 'doubt']]} face="L" x={1370} y={890} h={690} />
        </Sill></Cam> },
    },
    {
      kind: 'choose', id: 'book', auto: 'new',
      lines: [{ who: 'narrator', text: '这一单，写进哪本账？' }],
      prompt: '伞送到了，钱没到。这两万写进哪本？',
      options: [{ id: 'old', text: '旧账：伞已经送到' }, { id: 'new', text: '新账：等钱到了再说' }],
      scene: c => { const v = String(c.vars.book); return <Sill c={c} at={v === 'old' ? .06 : v === 'new' ? .94 : .5}>
        <Actor c={c} who="laozhou" pose={v === 'old' ? 'laugh' : v === 'new' ? 'sigh' : 'write'} face="R" x={250} y={890} h={690} />
        <Actor c={c} who="aman" pose={v === 'new' ? 'cheer' : 'doubt'} face="L" x={1370} y={890} h={690} />
      </Sill> },
    },
    {
      kind: 'shot', id: 'roll', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .02 }, sfx: 'whoosh' }],
      lines: { by: 'book', cases: {
        old: [{ who: 'laozhou', text: '对。货到了客人手里，就算收入。', style: 'pleased' }, { who: 'narrator', text: '收入是一匹布：一格一万，二十四格。' }],
        new: [{ who: 'laozhou', text: '好，听你的。旧账，先短一截。', style: 'brisk, clearly articulated, suspiciously agreeable' }, { who: 'narrator', text: '收入是一匹布，一格一万。本该二十四格，只剩二十二格。' }],
      }, fallback: [] },
      scene: c => { const rev = revOf(c), a = c.at(1), k = ramp(c.t, a - .3, a + 1.5, E.out), w = rev * U1 * k, late = c.vars.book === 'new'
        return <Cam c={c} path={[[0, 520, 470, 1.3], [a - .3, 520, 470, 1.3], [a + 1.5, 800, 450, 1]]}><Table c={c}>
          {late && <g opacity={ramp(c.t, c.at(1, .6), c.at(1, .7))}><rect x={X0 + rev * U1} y={TOP} width={LATE * U1} height={H} fill="#0b0402" opacity=".45" stroke={C.nijin} strokeWidth="4" strokeDasharray="10 8" /><T x={X0 + (rev + LATE / 2) * U1} y={TOP + H + 62} size={40} halo color={C.zhusha}>短两格</T></g>}
          <Cloth x={X0} y={TOP} w={Math.max(4, w)} h={H} grid={10 * U1} wave={4} />
          {k < 1 && <ellipse cx={X0 + w + 26} cy={TOP + H / 2} rx={lerp(70, 26, k)} ry={H / 2 + 10} fill="#1a4d6e" stroke={DARK} strokeWidth="5" />}{k < 1 && <ellipse cx={X0 + w + 34} cy={TOP + H / 2} rx={lerp(34, 10, k)} ry={H / 2 - 30} fill="#ead3a0" />}
          <Shears x={250} y={700} h={260} rot={74} open={.3} />
          {k > .9 && <><T x={X0} y={TOP - 92} size={44} anchor="start" color="#f3dfae">这本账的收入</T><BigNum v={rev * 1000} x={X0 + 300} y={TOP - 82} size={86} unit="元" anchor="start" /></>}
        </Table></Cam> },
    },
    {
      kind: 'shot', id: 'cost', pad: 1.5, enter: 'cut', cues: [{ at: { line: 0, f: .45 }, sfx: 'sweep' }, { at: { line: 0, f: 1 }, sfx: 'whoosh' }],
      lines: [
        { who: 'laozhou', text: '先裁卖伞的本钱。一刀，去六成。', style: 'crisp, clearly articulated' },
        { who: 'aman', text: '一刀去这么多？！', style: 'yelping' },
        { who: 'laozhou', text: '只裁卖掉的。库里的伞，还是家当。', style: 'soothing' },
      ],
      scene: c => { const rev = revOf(c), g = rev * (1 - COGS), a = c.at(0, .5), b = c.at(0, .98), k = ramp(c.t, a, b, E.lin), f = ramp(c.t, b, b + 1, E.in), gx = X0 + g * U1
        return <Cam c={c} path={[[0, 800, 450, 1], [a, 760, 450, 1.12], [b, 760, 450, 1.12], [b + 1.2, 800, 450, 1]]}><Table c={c}>
          <Cloth x={X0} y={TOP} w={g * U1} h={H} grid={10 * U1} wave={4} />
          {f > 0 && <g><rect x={gx + 10} y={TOP} width={rev * COGS * U1 - 10} height={H} fill="#0b0402" opacity=".34" stroke={C.nijin} strokeWidth="4" strokeDasharray="10 8" /></g>}
          {f < 1 && <g transform={`translate(${f * 160} ${f * 520}) rotate(${f * 9} ${gx + 300} ${TOP + 100})`}><Cloth x={gx + (k > 0 ? 5 * k : 0)} y={TOP} w={rev * COGS * U1} h={H} grid={10 * U1} wave={4} /></g>}
          <Snip x={gx + 2} k={k} />
          {f > .4 && <><T x={gx + rev * COGS * U1 / 2} y={TOP + 118} size={46} color="#f3dfae">卖掉的伞，本钱</T><BigNum v={-rev * COGS * 1000} x={gx + rev * COGS * U1 / 2} y={TOP + 200} size={72} color={C.zhusha} fmt={v => '−' + fmt(-v, 0)} /></>}
          {f > .4 && <><BigNum v={g * 1000} x={X0 + g * U1 / 2} y={TOP - 36} size={72} /></>}
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'shock'], [c.at(2, .5), 'think']]} face="L" x={1420} y={1290} h={820} shadow={false} />
        </Table></Cam> },
    },
    {
      kind: 'guess', id: 'rest', min: 0, max: 80000, step: 500, start: 60000, auto: 40000, truth: net() * 1000, show: '{} 元', bands: [{ max: 5000, id: 'low' }, { max: 20000, id: 'near' }, { max: 80000, id: 'high' }],
      lines: [
        { who: 'aman', text: '剩下的，都归我？', style: 'hopeful' },
        { who: 'laozhou', text: '早着呢。工钱、房租、机器，都在后头排队。', style: 'dry' },
        { who: 'narrator', text: '裁到最后，还剩多少？' },
      ],
      prompt: '裁到最后，剩下多少归铺子？',
      scene: c => { const g = revOf(c) * (1 - COGS), v = +c.vars.rest / 1000, on = c.t > c.at(2, .3) || c.picked >= 0
        return <Table c={c}><T x={X0} y={TOP - 110} size={44} anchor="start" color="#f3dfae">裁掉本钱，还有</T><BigNum v={g * 1000} x={X0 + 330} y={TOP - 100} size={76} unit="元" anchor="start" />
          <Cloth x={X0} y={TOP} w={g * U2} h={H} grid={10 * U2} wave={4} />
          {on && <g><rect x={X0 + v * U2} y={TOP - 4} width={Math.max(0, (g - v) * U2)} height={H + 8} fill="#0b0402" opacity=".58" /><path d={`M${X0 + v * U2} ${TOP - 34}V${TOP + H + 34}`} stroke={C.zhusha} strokeWidth="9" strokeDasharray="18 10" /><T x={clamp(X0 + v * U2, 260, 1300)} y={TOP + H + 82} size={44} halo color={C.zhusha}>你猜裁到这儿</T></g>}
        </Table> },
    },
    {
      kind: 'shot', id: 'cuts', enter: 'cut', pad: 1.4, cues: [0, .16, .4, .52, .64, .9].map(f => ({ at: { line: 1, f }, sfx: 'whoosh' as const, gain: .4 })),
      lines: { by: 'rest', cases: { low: cuts('没那么惨。'), near: cuts('眼光真准。'), high: cuts('想得美。') }, fallback: cuts('看好了。') },
      scene: c => { const rev = revOf(c), g = rev * (1 - COGS), F = [.02, .2, .42, .53, .66, .88]; let r = g
        const cut = slices(rev).map(([name, v], i) => { const x1 = X0 + r * U2, x0 = X0 + (r - v) * U2; r -= v; const a = c.at(1, F[i]) - .12; return { name, v, x0, x1, a, b: a + .38 } })
        const t = c.t, left = cut.reduce((s, q) => t > q.b ? s - q.v : s, g), last = cut[5].b
        return <Cam c={c} path={[[0, 800, 450, 1], [last, 800, 450, 1], [last + 1, 470, 460, 1.45]]}><Table c={c}>
          {cut.map((q, i) => { const f = ramp(t, q.b, q.b + .8, E.in), wide = q.x1 - q.x0 > 120, my = wide ? TOP + H / 2 : i === 4 ? TOP + H + 116 : TOP + H + 60
            return <g key={q.name}>{t > q.b && <><rect x={q.x0} y={TOP} width={q.x1 - q.x0} height={H} fill="#0b0402" opacity=".34" stroke={C.nijin} strokeWidth="3.5" strokeDasharray="9 8" />{!wide && <path d={`M${(q.x0 + q.x1) / 2} ${TOP + H}V${my - 32}`} stroke="#f3dfae" strokeWidth="3" />}<T x={(q.x0 + q.x1) / 2 + (wide ? 0 : i === 5 ? 16 : -12)} y={my} size={wide ? 48 : 38} anchor={wide ? 'middle' : i === 5 ? 'end' : 'start'} color="#f3dfae">{wide ? q.name : `${q.name} ${yuan(q.v)}`}</T>{wide && <T x={(q.x0 + q.x1) / 2} y={my + 58} size={44} color="#f0a58c">{'−' + yuan(q.v)}</T>}</>}
              {f < 1 && <g transform={`translate(${f * 60} ${f * 560}) rotate(${f * (12 + i * 5)} ${q.x1} ${TOP + 120})`}><Cloth x={q.x0} y={TOP} w={q.x1 - q.x0} h={H} wave={4} /></g>}</g> })}
          <Cloth x={X0} y={TOP} w={r * U2} h={H} wave={4} />
          {cut.map(q => <Snip key={q.name} x={q.x0} k={ramp(t, q.a, q.b, E.lin)} />)}
          <T x={X0} y={TOP - 110} size={44} anchor="start" color="#f3dfae">还剩</T><BigNum v={left * 1000} x={X0 + 110} y={TOP - 98} size={84} unit="元" anchor="start" />
        </Table></Cam> },
    },
    {
      kind: 'shot', id: 'hankie', enter: 'fade', pad: 2.1, cues: v => v.book === 'new' ? [{ at: { line: 2, f: .1 }, sfx: 'pluck' }] : [{ at: { line: 1, f: .5 }, sfx: 'pluck' }],
      lines: { by: 'book', cases: {
        old: [{ who: 'aman', text: '二十四万的布……就剩一块手帕？', style: 'stunned, tiny voice' }, { who: 'laozhou', text: '一万三千五。这个，才叫净利润。', style: 'matter-of-fact' }],
        new: [{ who: 'laozhou', text: '剩七千五。伞明明送到了，旧账却说没有。这本账，说了假话。', style: 'gently pointed' }, { who: 'aman', text: '那……接回去！', style: 'embarrassed' }, { who: 'laozhou', text: '接回两格，本钱也跟着裁。一万三千五，净利润。', style: 'satisfied' }],
      }, fallback: [] },
      scene: c => { const late = c.vars.book === 'new', a = late ? c.at(2, .1) : 0, v = late ? lerp(net(REV - LATE), net(), ramp(c.t, a, c.at(2, .6), E.back)) : net(), o = { x: 520, y: 1190, h: 980 }, h = spot('aman', 'shock', 'hand', o)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 430, 1.08]]}><Backdrop set="study" soft={1} dim={.25} shade="#140b06" />
          <Actor c={c} who="aman" pose="shock" {...o} shadow={false} /><Hank c={c} x={h[0] + 40} y={h[1] - 10} v={v} u={16} />
          <Actor c={c} who="laozhou" pose={late ? [[0, 'sigh'], [c.at(1) - .1, 'write'], [a, 'laugh']] : [[0, 'write'], [c.at(1) - .1, 'wait']]} x={1330} y={1190} h={960} shadow={false} />
          {(late || c.t > c.at(1)) && <><T x={h[0] + 40} y={h[1] - 190} size={46} halo>净利润</T><BigNum v={Math.round(v * 10) * 100} x={h[0] + 40} y={h[1] - 90} size={92} unit="元" color={late && c.t < a ? C.zhusha : C.mo} /></>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'till', enter: 'cut', pad: 1.5, cues: [{ at: .3, sfx: 'wood' }, { at: { line: 0, f: .3 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'aman', text: '不对呀，抽屉里有五万多！', style: 'suspicious' },
        { who: 'laozhou', text: '手帕量的是赚头，抽屉数的是铜钱。两码事。', style: 'patient, clear' },
      ],
      scene: c => { const t1 = c.at(1), q = ramp(c.t, t1 - .1, t1 + .5)
        return <Cam c={c} path={[[0, 1060, 480, 1.5], [t1 - .1, 1060, 480, 1.55], [t1 + .7, 800, 450, 1]]}><Table c={c}>
          <Till x={1060} y={480} /><BigNum v={CASH * 1000} x={1060} y={290} size={78} unit="元" /><T x={1060} y={710} size={44} color="#f3dfae">抽屉里的铜钱</T>
          <g opacity={q}><Cloth x={330 - net() * 8} y={360} w={net() * 16} h={230} wave={4} /><BigNum v={net() * 1000} x={330} y={290} size={78} unit="元" /><T x={330} y={710} size={44} color="#f3dfae">这本账的赚头</T>{c.t > c.at(1, .8) && <T x={655} y={500} size={96} halo color={C.zhusha} o={ramp(c.t, c.at(1, .8), c.at(1, .9))}>≠</T>}</g>
        </Table></Cam> },
    },
    {
      kind: 'dial', id: 'years', min: 2, max: 12, step: 1, start: 6, auto: 2, show: '摊 {} 本账', bands: [{ max: 5, id: 'few' }, { max: 6, id: 'six' }, { max: 12, id: 'many' }],
      lines: [{ who: 'narrator', text: '买机器，花了三万六。分几本账来摊？你来定。', style: 'clearly articulated' }],
      prompt: '三万六的机器，分几本账摊？看手帕和抽屉',
      scene: c => { const n = +c.vars.years, v = net(REV, n), w = 1392 / 12, one = MACHINE / n
        return <Table c={c}><T x={X0} y={92} size={42} anchor="start" color="#f3dfae">机器 36,000，每本账摊一片</T>
          {Array.from({ length: 12 }, (_, i) => { const on = i < n; return <g key={i}><path d={`M${X0 + i * w + 6} 372H${X0 + (i + 1) * w - 6}`} stroke="#f3dfae" strokeWidth="3" opacity={on ? .8 : .25} />{on && <Cloth x={X0 + i * w + 12} y={372 - one * 11.5} w={w - 24} h={one * 11.5} tone={i ? 2 : 1} />}<T x={X0 + (i + .5) * w} y={414} size={34} color="#f3dfae" o={on ? 1 : .35}>{i ? String(i + 1) : '这本'}</T></g> })}
          <T x={X0 + w + 14} y={372 - one * 11.5 + (one * 11.5 > 60 ? -14 : -14)} size={40} anchor="start" halo color={C.zhusha}>{`这本摊 ${yuan(one)}`}</T>
          <Cloth x={330 - v * 6} y={520} w={v * 12} h={160} wave={3} /><T x={470} y={560} size={40} anchor="start" color="#f3dfae">净利润</T><BigNum v={v * 1000} x={470} y={640} size={76} anchor="start" />
          <Till x={1200} y={584} k={.72} /><T x={1200} y={474} size={40} color="#f3dfae">抽屉 57,500，一枚没动</T>
          <T x={470} y={690} size={34} anchor="start" color="#cdb98c">（实际交的税不变）</T>
        </Table> },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', pad: .6, cues: [{ at: { line: 1, f: .9 }, sfx: 'stamp', gain: .5 }],
      lines: { by: 'years', cases: { few: why('摊得急，这本瘦，往后的就胖。'), six: why('老规矩，六本摊完。'), many: why('摊得慢，这本胖，往后还得接着背。') }, fallback: why('怎么摊都行。') },
      scene: c => { const n = +c.vars.years, t1 = c.at(1), go = ramp(c.t, c.at(1, .1), c.at(1, .5), E.in)
        return <Cam c={c} path={[[0, 860, 450, 1.05], [c.dur, 840, 440, 1.12]]}><Backdrop set="study" soft={1} dim={.3} shade="#140b06" />
          {Array.from({ length: n }, (_, i) => { const q = ramp(c.t, .1 + i * .07, .5 + i * .07, E.out), sp = n > 6 ? 136 : Math.min(230, 816 / n), x = 176, y = n > 6 ? (i < 6 ? 330 : 580) : 460; return <g key={i} opacity={q} transform={`translate(${176 + i % 6 * sp} ${y + 30 * sp / 136}) scale(${sp / 136}) translate(-176 ${-y})`}><path d={`M${x} ${y - 90}h112v150h-112Z`} fill={i ? '#e4cfa0' : '#f3dca6'} stroke={i ? C.zhe : C.zhusha} strokeWidth={i ? 4 : 8} /><path d={`M${x + 14} ${y - 90}v150`} stroke={C.zhe} strokeWidth="3" /><Cloth x={x + 24} y={y + 48 - MACHINE / n * 6} w={78} h={MACHINE / n * 6} tone={i ? 2 : 1} /></g> })}
          {go < 1 && c.t > t1 && Array.from({ length: 9 }, (_, i) => <Coin key={i} x={300 + i * 60 - go * 900} y={150 - Math.sin(i) * 18 - go * 60} w={64} rot={go * 300} />)}
          {c.t > c.at(1, .12) && <T x={480} y={176} size={50} halo color={C.zhusha} o={ramp(c.t, c.at(1, .12), c.at(1, .25))}>36,000，开张那天就付清了</T>}
          <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [t1 - .1, 'wait']]} x={1300} y={1200} h={1000} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'sneeze', pad: 1.6, cues: [{ at: { line: 2, f: .1 }, sfx: 'whoosh', gain: .9 }],
      lines: [
        { who: 'aman', text: '忙了一整本账，就这么一小块……阿、阿——', style: 'wistful, then nose itching, building to a sneeze' },
        { who: 'laozhou', text: '别！', style: 'alarmed', rest: -.1 },
        { who: 'aman', text: '阿嚏！', style: 'big comic sneeze', rest: .7 },
        { who: 'laozhou', text: '……那是你一整本账的赚头。', style: 'deadpan, mournful' },
      ],
      scene: c => { const t2 = c.at(2) + .12, o = { x: 640, y: 1240, h: 1050 }, h = spot('aman', 'regret', 'hand', o), hd = spot('aman', 'think', 'head', o), fly = ramp(c.t, t2, t2 + .5, E.out), v = net(), drop = ramp(c.t, t2 + .5, t2 + 1.1)
        return <Cam c={c} path={[[0, 700, 440, 1.06], [c.at(1), 740, 420, 1.3], [t2, 740, 420, 1.34], [t2 + .4, 840, 450, 1.04]]}><Backdrop set="study" soft={1} dim={.2} shade="#140b06" />
          <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1) - .1, 'wait'], [c.at(3) - .2, 'sigh']]} x={1360} y={1230} h={960} shadow={false} />
          <Actor c={c} who="aman" pose={[[0, 'regret'], [c.at(0, .72), 'think'], [t2, 'regret']]} {...o} tilt={[[c.at(0, .7), 0], [t2 - .1, -8], [t2 + .1, 9], [t2 + .7, 0]]} shadow={false} />
          {c.t < t2 ? <Hank c={c} x={c.t < c.at(0, .72) ? h[0] + 40 : hd[0] + 150} y={c.t < c.at(0, .72) ? h[1] - 40 : hd[1] + 40} v={v} u={13} />
            : <g transform={`rotate(${sway(c.t, 6, .5) * (1 - fly) + Math.sin(drop * Math.PI) * 14} ${hd[0] + 60} ${hd[1]})`}><Cloth x={lerp(hd[0] - 20, h[0] - 60, drop)} y={lerp(hd[1] + 30 + fly * 40, h[1] - 30, drop)} w={v * 13} h={170 - fly * 30} wave={14} /></g>}
          {c.t > t2 && fly < 1 && Array.from({ length: 16 }, (_, i) => { const a = (hash(i, 1) - .5) * 1.5, d = fly * (200 + hash(i, 2) * 320); return <circle key={i} cx={hd[0] + 90 + Math.cos(a) * d} cy={hd[1] + 60 + Math.sin(a) * d} r={7 * (1 - fly) + 2} fill="#eaf3f0" opacity={.8 * (1 - fly)} /> })}
        </Cam> },
    },
  ],
}
function cuts(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'amused' }, { who: 'narrator', text: '工钱一刀，房租一刀；杂费、机器、利息，再三刀。最后，税也来一刀。' }] }
function why(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'brisk' }, { who: 'laozhou', text: '机器的钱，早就花掉了。变的只是，分到哪本账。', style: 'clear, making the point' }] }
export default film

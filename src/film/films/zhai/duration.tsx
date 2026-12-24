import type { ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Ring, Stack, T, Tag, clamp, fmt, lerp, ramp, stackH, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { bond, centre, pv } from './_parts.tsx'

// 外头利率 3%。两张都是十年期：甲一年付 6，乙中间一分不付。利率涨 1 个百分点：甲跌 7.46%，乙跌 9.21%
const Y0 = .03, A = bond(6, 10), B = bond(0, 10), DA = centre(A, Y0), DB = centre(B, Y0), fall = (cs: number[], d = .01) => 1 - pv(cs, Y0 + d) / pv(cs, Y0)
// 三年后要付 1,093 元，今天手里 1,000 元：1000 × 1.03³ = 1092.7。三副担子今天都值 1,000
const CASH = 1000, DUE = 3, BILL = Math.ceil(CASH * (1 + Y0) ** DUE)
type Load = 'one' | 'five' | 'ten'
const LOADS: Record<Load, { cs: number[]; name: string }> = { one: { cs: bond(0, 1), name: '一年到期' }, five: { cs: [1, 1, 1, 1, 1], name: '五年，每年还一份' }, ten: { cs: B, name: '十年到期' } }
/** 今天买 1,000 元，利率第二天变成 y 并一直不动，到第三年值多少：没到期的按 y 卖掉，早收的按 y 滚着 */
const worth = (k: Load, y: number) => { const cs = LOADS[k].cs, q = CASH / pv(cs, Y0); return q * cs.reduce((a, c, i) => a + c * (1 + y) ** (DUE - i - 1), 0) }

/* —— 十年长的扁担 —— 哪年收钱，钱就挂在哪年，重量是折到今天的分量。s 是肩膀的位置，歪多少由两边的力矩算 */
const X0 = 150, STEP = 122, PX = (t: number) => X0 + t * STEP
function Pole({ c, cs, s, y = 330, tilt, load = 1, w = 62, unit = 5, max = 10, ticks = true, scale = 1, children }: { c: FrameCtx; cs: number[]; s: number; y?: number; tilt?: number; load?: number; w?: number; unit?: number; max?: number; ticks?: boolean; scale?: number; children?: ReactNode }) {
  const m = centre(cs, Y0), a = tilt ?? clamp((m - s) * 5.2, -15, 15), rad = a * Math.PI / 180, sx = PX(s), pt = (t: number) => [sx + (PX(t) - sx) * Math.cos(rad), y + (PX(t) - sx) * Math.sin(rad)] as const, tot = pv(cs, Y0)
  return <g transform={scale === 1 ? undefined : `scale(${scale})`}>
    {cs.map((v, i) => { const pay = v / (1 + Y0) ** (i + 1) / tot * 100, [x, yy] = pt(i + 1), n = pay / unit, sw = sway(c.t + i * .4, 5, 2.4), ow = pay > 30 ? w * 1.5 : w, len = Math.max(96, stackH(n, ow) + 50), o = clamp(load * cs.length - i); return pay <= 0 || o <= 0 ? null : <g key={i} opacity={o}>
      <path d={`M${x} ${yy}L${x + sw - ow * .5} ${yy + len}M${x} ${yy}L${x + sw + ow * .5} ${yy + len}`} stroke={C.zhe} strokeWidth="4" /><path d={`M${x + sw - ow * .66} ${yy + len}h${ow * 1.32}l-8 16h${-ow * 1.32 + 16}Z`} fill="#a9713c" stroke={C.zhe} strokeWidth="3" />
      <Stack x={x + sw} y={yy + len + 4} n={n} w={ow} shadow={false} /></g> })}
    <g transform={`translate(${sx} ${y}) rotate(${a})`}><path d={`M${X0 - sx - 34} -7Q${(X0 + PX(max)) / 2 - sx} -20 ${PX(max) - sx + 34} -7V9Q${(X0 + PX(max)) / 2 - sx} -2 ${X0 - sx - 34} 9Z`} fill="#c49a58" stroke={C.zhe} strokeWidth="4" />
      {ticks && Array.from({ length: max }, (_, i) => <g key={i}><path d={`M${PX(i + 1) - sx} -18V6`} stroke={C.zhe} strokeWidth="4" /><T x={PX(i + 1) - sx} y={-32} size={38} halo>{i + 1}</T></g>)}</g>{children}
  </g>
}
/** 挑夫：肩膀正好顶在扁担底下 */
const Porter = ({ c, s, y = 330, pose = 'muse', h = 560 }: { c: FrameCtx; s: number; y?: number; pose?: 'muse' | 'oops' | 'look' | 'hail'; h?: number }) => <Actor c={c} who="azhou" pose={pose} x={PX(s)} y={y + h * .8} h={h} />
const say = (first: string): Line[] => [{ who: 'azhou', text: first, style: 'grunting under load' }, { who: 'qianpo', text: '八年多一点，这儿才平。这个重心，就叫久期。', style: 'pointing it out' }]

/** 第三年那天：手里的钱对着要付的账。y 是第二天变成的利率 */
function Day({ c, k, y }: { c: FrameCtx; k: Load; y: number }) {
  const v = worth(k, y), Z = (m: number) => 640 - (m - 850) * .92, ok = v >= BILL - 1.5, d = v - BILL , z = (t: number) => 118 + t * 72
  return <g>
    <T x={470} y={128} size={48}>{LOADS[k].name}</T><Actor c={c} who="aman" pose={d < -1.5 ? 'regret' : 'cheer'} x={580} y={1040} h={640} shadow={false} />
    <path d={`M${z(0)} 300H${z(10) + 24}`} stroke={C.zhe} strokeWidth="13" strokeLinecap="round" />{Array.from({ length: 10 }, (_, i) => <T key={i} x={z(i + 1)} y={276} size={36}>{i + 1}</T>)}
    {LOADS[k].cs.map((q, i) => { const n = q / (1 + Y0) ** (i + 1) / pv(LOADS[k].cs, Y0) * 20; return n > 0 && <g key={i}><path d={`M${z(i + 1)} 304v40`} stroke={C.zhe} strokeWidth="4" /><Stack x={z(i + 1)} y={352 + n * 6 + 30} n={n} w={56} shadow={false} /></g> })}
    <path d={`M${z(DUE)} 210V560`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="12 9" /><T x={z(DUE)} y={604} size={40} color={C.zhusha}>第三年付账</T>
    <path d={`M1060 ${Z(850)}H1440`} stroke={C.mo} strokeWidth="6" /><rect x={1130} y={Z(v)} width={190} height={Z(850) - Z(v)} fill={ok ? C.shilv : C.zhusha} stroke={C.mo} strokeWidth="4" />
    <path d={`M1040 ${Z(BILL)}H1420`} stroke={C.mo} strokeWidth="6" strokeDasharray="14 9" /><T x={1034} y={Z(BILL) + 14} size={42} anchor="end">{`账 ${fmt(BILL, 0)}`}</T>
    <T x={1225} y={Z(850) - 26} size={58} color="#fbe9bd">{fmt(v, 0)}</T><T x={1340} y={Z(850) - 28} size={42} anchor="start" color={ok ? '#2c7560' : C.zhusha}>{Math.abs(d) < 1.5 ? fmt(v, 0) === fmt(BILL, 0) ? '正好' : '几乎正好' : d > 0 ? `多 ${fmt(d, 0)}` : `差 ${fmt(-d, 0)}`}</T>
  </g>
}

const film: Film = {
  id: 'duration', title: '十年长的扁担', music: 'xing',
  logline: '两张票同一天到期，利率一涨，一张比另一张跌得狠。',
  poster: { beat: 'hang', t: 8 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .2, sfx: 'wood', gain: .8 }, { at: { line: 1, f: .5 }, sfx: 'drum', gain: .5 }],
      lines: [
        { who: 'aman', text: '婆婆，退票！两张都是十年到期，同一天！', style: 'storming in' },
        { who: 'aman', text: '利率涨一厘，一百块里，这张跌七块五，那张跌九块二。凭什么？', style: 'indignant, reading numbers' },
        { who: 'qianpo', text: '凭分量。阿舟，扁担借我使使。', style: 'cool' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2), sh = (a: number) => ramp(c.t, c.at(1, a), c.at(1, a + .1)), card = (x: number, o: number, n: string, t: string, v: number) => o > 0 && <g opacity={o} transform={`translate(${x} 0)`}><path d="M-190 96L188 100L190 560L-188 556Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={176} size={52}>{n}</T><T x={0} y={256} size={42}>十年到期</T><T x={0} y={320} size={42}>{t}</T><T x={0} y={430} size={40}>利率涨 1%</T><T x={0} y={512} size={68} color={C.zhusha}>{`跌 ${fmt(v * 100, 1)}%`}</T></g>
        return <Cam c={c} path={[[0, 620, 440, 1.16], [q - .1, 620, 440, 1.16], [q + .5, 800, 440, 1.02], [z - .1, 800, 440, 1.02], [z + .5, 1080, 440, 1.18]]}><Backdrop set="bank" />
          <Actor c={c} who="aman" pose={[[0, 'point'], [q, 'doubt']]} x={[[.1, 60], [1, 330, E.out]]} y={850} h={690} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [z - .1, 'invite']]} x={1360} y={846} h={670} />
          {c.t < z + .2 && <g opacity={1 - ramp(c.t, z - .1, z + .2)}>{card(670, sh(.24), '这张', '一年付 6 元', fall(A))}{card(1030, sh(.55), '那张', '中间一分不付', fall(B))}</g>}
          {c.t > z + .2 && <Actor c={c} who="azhou" pose="oops" face="R" x={860} y={850} h={690} o={ramp(c.t, z + .2, z + .5)} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'hang', enter: 'scroll', pad: 1.2, cues: A.map((_, i) => ({ at: { line: 0, f: .3 + i * .055 }, sfx: 'wood' as const, gain: .3 })),
      lines: [{ who: 'qianpo', text: '十年一根扁担。哪年收钱，就挂在哪年。前九年都是小钱，最后一年，利钱带本钱。', style: 'demonstrating' }],
      scene: c => <Cam c={c} path={[[0, 560, 440, 1.2], [c.at(0, .7), 1000, 440, 1.2], [c.dur, 800, 440, 1]]}><Backdrop set="market" soft={.6} dim={.08} />
        {[1, 9.6].map(t => <path key={t} d={`M${PX(t) - 46} 800L${PX(t)} 336L${PX(t) + 46} 800`} stroke={C.zhe} strokeWidth="16" fill="none" strokeLinejoin="round" />)}<Pole c={c} cs={A} s={5} tilt={0} load={ramp(c.t, c.at(0, .26), c.at(0, .86), E.lin)} />
      </Cam>,
    },
    {
      kind: 'guess', id: 'sh', min: 1, max: 10, step: .1, start: 5, auto: 5, truth: DA, show: '第 {} 年', bands: [{ max: 7.4, id: 'low' }, { max: 8.7, id: 'near' }, { max: 10, id: 'high' }],
      lines: [{ who: 'azhou', text: '那我的肩膀，顶在第几年？', style: 'rolling up sleeves' }], prompt: '阿舟的肩膀放在第几年，扁担才平？',
      scene: c => { const s = +c.vars.sh; return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="market" soft={.6} dim={.08} />
        {[1, 9.6].map(t => <path key={t} d={`M${PX(t) - 46} 800L${PX(t)} 336L${PX(t) + 46} 800`} stroke={C.zhe} strokeWidth="16" fill="none" strokeLinejoin="round" />)}<Pole c={c} cs={A} s={5} tilt={0} /><Porter c={c} s={s} y={350} pose="muse" /><path d={`M${PX(s)} 226l-24 -44h48Z`} fill={C.zhusha} stroke={C.paper} strokeWidth="4" /><T x={PX(s)} y={164} size={50} halo color={C.zhusha}>{`第 ${fmt(s, 1)} 年`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'lift', enter: 'cut', pad: 1.6, cues: [{ at: .35, sfx: 'wood' }, { at: { line: 1, f: .25 }, sfx: 'pluck' }],
      lines: { by: 'sh', cases: { low: say('歪了歪了，后头沉！'), near: say('稳当！'), high: say('歪了歪了，前头坠！') }, fallback: [] },
      scene: c => { const a = +c.vars.sh, s = track(c.t, [[c.at(0, .85), a], [c.at(1, .28), DA]]), b = clamp((DA - s) * 5.2, -15, 15), t = b * ramp(c.t, .3, 1, E.back) + (Math.abs(b) > 1.5 ? sway(c.t, 1.6, .8) : 0), dn = ramp(c.t, c.at(1, .25), c.at(1, .4)); return <Cam c={c} path={[[0, 800, 440, 1], [c.at(1, .5), 820, 440, 1.03]]}><Backdrop set="market" soft={.6} dim={.08} />
        <Pole c={c} cs={A} s={s} tilt={t} /><Porter c={c} s={s} pose={Math.abs(DA - s) > .7 ? 'oops' : 'muse'} />
        {dn > 0 && <g opacity={dn}><Tag x={PX(DA) - 210} y={176} size={50} color={C.zhusha} to={[PX(DA), 318]}>{`重心 ${fmt(DA, 2)} 年`}</Tag></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'zero', enter: 'cut', pad: 1.5, cues: [{ at: { line: 0, f: .1 }, sfx: 'drum', gain: .7 }, { at: { line: 1, f: .5 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'azhou', text: '这张全挂在梢上？我得站到头上去！', style: 'incredulous, straining' },
        { who: 'narrator', text: '同一天到期，重心差了两年。重心越远，利率一动，价钱晃得越狠。', style: 'landing the point' },
        { who: 'aman', text: '怪不得，它跌得多！', style: 'it clicks' },
      ],
      scene: c => { const s = track(c.t, [[.4, DA], [c.at(0, .8), 9.98]]), q = c.at(1), o = ramp(c.t, c.at(1, .1), c.at(1, .25)), sw = ramp(c.t, c.at(1, .48), c.at(1, .62)); return <Cam c={c} path={[[0, 960, 440, 1.06], [q - .1, 1000, 440, 1.06], [q + .8, 800, 440, 1]]}><Backdrop set="market" soft={.6} dim={.08} />
        <Porter c={c} s={s + .1} pose="oops" /><Pole c={c} cs={B} s={s} tilt={clamp((10 - s) * 5.2, -15, 15)} />
        {o > 0 && <g opacity={o}><path d={`M${PX(DA)} 330V400`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="8 6" /><Tag x={PX(DA) - 440} y={470} size={44}>{`一年付 6：重心 ${fmt(DA, 2)} 年${sw > .5 ? `，跌 ${fmt(fall(A) * 100, 2)}%` : ''}`}</Tag><Tag x={PX(DA) - 440} y={590} size={44} color={C.zhusha}>{`中间不付：重心 ${fmt(DB, 0)} 年${sw > .5 ? `，跌 ${fmt(fall(B) * 100, 2)}%` : ''}`}</Tag></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'rule', enter: 'cut', pad: 1.4, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'aman', text: '有没有好记的？', style: 'hopeful' },
        { who: 'qianpo', text: '记个大概：利率动一厘，重心在第几年，价钱就晃百分之几。八年，晃七八块；十年，晃九块多。', style: 'handing over a rule of thumb' },
      ],
      scene: c => { const ds = [DA, DB], u = ramp(c.t, c.at(1, .5), c.at(1, .62)), v = ramp(c.t, c.at(1, .74), c.at(1, .86)); return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="bank" soft={1} dim={.12} /><Actor c={c} who="aman" pose="think" x={270} y={1090} h={880} shadow={false} /><Actor c={c} who="qianpo" pose="invite" x={1440} y={1090} h={820} shadow={false} /><path d="M468 110L1190 114L1187 690L472 686Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" />
        {ds.map((D, i) => { const o = i ? v : u, y = 260 + i * 250, w = sway(c.t, 3 + D * .9, 1.7) * o; return <g key={i} opacity={ramp(c.t, .3 + i * .5, .8 + i * .5)}><path d={`M520 ${y}H1050`} stroke={C.zhe} strokeWidth="12" strokeLinecap="round" /><path d={`M${520 + D * 50} ${y + 6}l-22 40h44Z`} fill={C.zhusha} /><T x={520 + D * 50} y={y - 28} size={48} halo>{`重心 ${fmt(D, i ? 0 : 1)} 年`}</T><g opacity={o} transform={`translate(0 ${w})`}><T x={690} y={y + 94} size={60} halo color={C.zhusha}>{`跌 ${fmt(fall(i ? B : A) * 100, 1)}%`}</T></g></g> })}
      </Cam> },
    },
    {
      kind: 'choose', id: 'load', auto: 'ten', cues: [{ at: .3, sfx: 'page' }],
      lines: [{ who: 'aman', text: '那我呢？三年后，我有一笔一千零九十三的竹料钱要付。手里一千，买哪副，才不怕利率动？', style: 'worried, practical' }],
      prompt: `今天 1,000 元，第三年要付 ${fmt(BILL, 0)} 元。挑哪副？`,
      options: [{ id: 'one', text: '一年到期' }, { id: 'five', text: '五年，每年还一份' }, { id: 'ten', text: '十年到期' }],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" />
        {(['one', 'five', 'ten'] as Load[]).map((k, r) => { const y = 188 + r * 178, z = (t: number) => 560 + t * 84, on = c.vars.load === k, cs = LOADS[k].cs, o = ramp(c.t, .3 + r * .4, .8 + r * .4); return <g key={k} opacity={o}><T x={90} y={y + 16} size={46} anchor="start" color={on ? C.zhusha : C.mo}>{LOADS[k].name}</T><path d={`M${z(0)} ${y}H${z(10) + 20}`} stroke={on ? C.zhusha : C.zhe} strokeWidth={on ? 17 : 12} strokeLinecap="round" />
          {cs.map((q, i) => { const n = q / (1 + Y0) ** (i + 1) / pv(cs, Y0) * 14; return n > 0 && <g key={i}><path d={`M${z(i + 1)} ${y}v28`} stroke={C.zhe} strokeWidth="4" /><Stack x={z(i + 1)} y={y + 44 + n * 5.4} n={n} w={52} shadow={false} /></g> })}</g> })}
        {Array.from({ length: 10 }, (_, i) => <T key={i} x={560 + (i + 1) * 84} y={112} size={38} color={i === 2 ? C.zhusha : C.mo}>{i + 1}</T>)}<path d="M812 130V690" stroke={C.zhusha} strokeWidth="5" strokeDasharray="12 9" /><Ring x={812} y={100} rx={36} ry={34} w={6} />
      </Cam>,
    },
    {
      kind: 'dial', id: 'rate', min: 1, max: 5, step: .1, start: 3, auto: 5, show: '{}%', bands: [{ max: 5, id: 'any' }],
      lines: [{ who: 'qianpo', text: '买好了？明早利率变脸。往哪边变，你说了算。', style: 'mischievous' }], prompt: '利率从 3% 动一动，看第三年够不够付账',
      scene: c => <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" /><Day c={c} k={ld(c.vars.load)} y={+c.vars.rate / 100} /></Cam>,
    },
    {
      kind: 'shot', id: 'why', enter: 'fade', pad: 1.6, cues: [{ at: { line: 1, f: .1 }, sfx: 'pluck', gain: .5 }],
      lines: { by: 'load', cases: {
        one: [{ who: 'aman', text: '涨了有余，一跌就不够！', style: 'anxious' }, { who: 'qianpo', text: '重心在第一年，太近。早早收回来，往后只能按低利率滚。', style: 'diagnosing' }, { who: 'aman', text: '那换五年那副，重心正好在第三年！', style: 'getting it' }],
        ten: [{ who: 'aman', text: '跌了有余，一涨就不够！', style: 'anxious' }, { who: 'qianpo', text: '重心在第十年，太远。到第三年得卖，正赶上跌价。', style: 'diagnosing' }, { who: 'aman', text: '那换五年那副，重心正好在第三年！', style: 'getting it' }],
        five: [{ who: 'aman', text: '利率涨也够，跌也够？', style: 'amazed' }, { who: 'qianpo', text: '重心正好落在第三年。一头跌了价，一头利钱滚得多，抵了。', style: 'satisfied' }, { who: 'aman', text: '五年的票，原来是三年的重心！', style: 'getting it' }],
      }, fallback: [] },
      scene: c => { const k = ld(c.vars.load), z = c.at(2), kk = c.t > z ? 'five' : k, bad = k === 'ten' ? .05 : .01, y = track(c.t, [[0, +c.vars.rate / 100], [.7, .06 - bad], [c.at(0, .45), .06 - bad], [c.at(0, 1), bad], [c.at(1, .45), bad], [c.at(1, .8), k === 'five' ? .05 : bad], [z, k === 'five' ? .05 : bad], [z + 1, .05], [c.dur, .01]]); return <Cam c={c} path={[[0, 800, 440, 1]]}><Backdrop set="silk" /><Day c={c} k={kk} y={y} /><Tag x={1230} y={84} size={44} color={C.zhusha}>{`利率变成 ${fmt(y * 100, 1)}%`}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 3, min: 7, cues: [{ at: { line: 1, f: 1, dt: .5 }, sfx: 'wood', gain: .7 }],
      lines: [{ who: 'aman', text: '这下，竹料钱有着落了！', style: 'relieved, cheerful' }, { who: 'azhou', text: '早说嘛。几年后用钱，肩膀就站在几年。', style: 'easy, content, hoisting the load' }],
      scene: c => { const w = ramp(c.t, c.at(1, 1) + .4, c.dur, E.in), x = lerp(720, 1240, w), y = 300, b = Math.abs(Math.sin(c.t * 5)) * 9 * clamp(w * 6), flip = ramp(c.t, c.at(1, 0), c.at(1, .3)); return <Cam c={c} path={[[0, 640, 450, 1.1], [c.at(1, 1), 680, 450, 1.1], [c.dur, 900, 450, 1.02]]}><Backdrop set="market" /><Actor c={c} who="aman" pose="cheer" x={230} y={840} h={660} />
        <Actor c={c} who="azhou" pose="muse" face="R" x={x} y={852} h={690} />{<g transform={`translate(${x + lerp(-46, 46, flip)} ${y + 70 - Math.sin(flip * Math.PI) * 90 - b}) rotate(${sway(c.t, .8, 2)})`}><path d="M-330 -5Q0 -22 330 -5V9Q0 -4 -330 9Z" fill="#c49a58" stroke={C.zhe} strokeWidth="4" />{[-2, -1, 0, 1, 2].map(i => <g key={i}><path d={`M${i * 150} -4V96`} stroke={C.zhe} strokeWidth="4" /><Stack x={i * 150} y={130} n={5} w={76} shadow={false} /></g>)}</g>}
      </Cam> },
    },
  ],
}
function ld(v: unknown): Load { return v === 'one' || v === 'five' ? v : 'ten' }
export default film

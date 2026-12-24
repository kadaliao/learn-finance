import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, CoinRain, E, Fade, Formula, Pile, Prop, Ring, Scale, Stack, T, Tag, clamp, fmt, lerp, pulse, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数：今天一万，或者三年后一万一；钱庄年利 4%，利滚利。一枚铜钱代表 100 元
const NOW = 10000, LATER = 11000, R = .04, THIN = .03, N = 3, ASK = 5
const grow = (v: number, y: number, r = R) => v * (1 + r) ** y // y 为负就是往回搬
const FAIR = grow(NOW, ASK) // 五年后不亏的价：12,166.53
const coins = (v: number) => v / 100, yuan = (v: number) => fmt(v, 0), DAY = ['今天', '一年后', '两年后', '三年后']

// —— 四扇屏风，一扇是一年。越往后颜色越淡：还没发生的日子，还没上色 ——
const X0 = 70, PW = 365, TOP = 70, BOT = 690, mid = (d: number) => X0 + PW * (d + .5)
const zig = (i: number) => i % 2 ? 26 : 0 // 屏风折起来，上下边一高一低
const fold = (i: number) => `M${X0 + i * PW} ${TOP + zig(i)}L${X0 + (i + 1) * PW} ${TOP + zig(i + 1)}L${X0 + (i + 1) * PW} ${BOT - zig(i + 1)}L${X0 + i * PW} ${BOT - zig(i)}Z`
function Screen({ on, open = 1, label = true }: { /** 0..3 亮着的那扇，可以带小数；不给就都亮 */ on?: number; open?: number; label?: boolean }) {
  const id = useId()
  return <g>{[0, 1, 2, 3].map(i => { const lit = on === undefined ? 1 : clamp(1.25 - Math.abs(on - i)), k = clamp(open * 4 - i), age = i / N
    return k <= 0 ? null : <g key={i} opacity={k} transform={`translate(0 ${(1 - k) * 46})`}>
      <clipPath id={id + i}><path d={fold(i)} /></clipPath><path d={fold(i)} transform="translate(9 14)" fill="#1a1008" opacity=".35" />
      <g clipPath={`url(#${id + i})`}><g style={{ filter: `saturate(${(1 - .9 * age).toFixed(2)}) brightness(${(1 + .1 * age).toFixed(2)})` }}><Backdrop set="river" depth={1} /></g>
        <rect x={X0 + i * PW} y={TOP} width={PW} height={BOT - TOP} fill="#efe6cf" opacity={.16 * i} /><rect x={X0 + i * PW} y={TOP} width={PW} height={BOT - TOP} fill="#0b2233" opacity={(i % 2 ? .1 : 0) + .34 * (1 - lit)} /></g>
      <path d={fold(i)} fill="none" stroke={C.zhe} strokeWidth="15" strokeLinejoin="round" /><path d={fold(i)} fill="none" stroke={C.nijin} strokeWidth="4" strokeLinejoin="round" />
      {label && <Tag x={mid(i)} y={TOP + 58} size={40} color={lit > .8 ? C.zhusha : C.mo}>{DAY[i]}</Tag>}</g> })}</g>
}
/** 钱堆，全片一个规矩：每摞 12 枚，底下五摞 */
const Heap = ({ v, x, y, w = 46 }: { v: number; x: number; y: number; w?: number }) => <Pile x={x} y={y} n={coins(v)} w={w} per={12} cols={5} />
/** 灵敏的秤：两边差 2% 就歪得很明显。k 是松开了多少（0 是卡死的） */
const lean = (a: number, b: number, k = 1, keen = 24) => clamp((b - a) / Math.max(a, b) * keen, -.62, .62) * k
function Weigh({ x, y = 806, h, a, b, k = 1, w = 34, jit = 0, keen }: { keen?: number; x: number; y?: number; h: number; a: number; b: number; k?: number; w?: number; jit?: number }) {
  const s = lean(a, b, k, keen) + jit
  return <Scale x={x} y={y} h={h} l={1 - s} r={1 + s} left={<Heap v={a} x={0} y={4} w={w} />} right={<Heap v={b} x={0} y={4} w={w} />} />
}
/** 秤盘落在哪：和 Scale 同一套算法，数字要跟着盘子走 */
const panAt = (x: number, h: number, s: number, y = 806) => { const t = s * 15 * Math.PI / 180, arm = h * 1.5 * .487; return { l: [x - Math.cos(t) * arm, y - h * .965 - Math.sin(t) * arm + h * .62] as const, r: [x + Math.cos(t) * arm, y - h * .965 + Math.sin(t) * arm + h * .62] as const } }

/** 第 d 年上秤：两份钱都搬到这一天 */
function AtDay({ d, k = 1, diff = 0, r = R, keen, children }: { d: number; k?: number; diff?: number; /** 年利率 */ r?: number; /** 秤有多灵敏 */ keen?: number; children?: ReactNode }) {
  const a = grow(NOW, d, r), b = grow(LATER, d - N, r), x = clamp(mid(d), 445, 1155), h = 405, s = lean(a, b, k, keen), p = panAt(x, h, s, 716)
  const lane = (from: number, sym: string, n: number, color: string) => n > 0 && <><Arrow from={[mid(from), 208]} to={[mid(d) + (from < d ? -16 : 16), 208]} bend={0} w={11} color={color} /><circle cx={mid(from)} cy={208} r="13" fill={color} /><T x={(mid(from) + mid(d)) / 2} y={262} size={44} halo color={color}>{`${sym} ${(1 + r).toFixed(2)}${['', '', '²', '³'][n]}`}</T></>
  return <g><Screen on={d} />{lane(0, '×', d, C.zhusha)}{lane(N, '÷', N - d, C.shiqing)}<Weigh x={x} y={716} h={h} a={a} b={b} k={k} keen={keen} />
    <T x={p.l[0]} y={p.l[1] + 62} size={50} halo color={C.zhusha}>{yuan(a)}</T><T x={p.r[0]} y={p.r[1] + 62} size={50} halo color={C.shiqing}>{yuan(b)}</T>
    {diff > 0 && <g opacity={diff}><T x={[1120, 1350, 250, 480][Math.round(d)]} y={372} size={50} halo>今天那份</T><T x={[1120, 1350, 250, 480][Math.round(d)]} y={462} size={78} halo color={C.zhusha}>{`重 ${yuan(Math.round(a) - Math.round(b))} 元`}</T></g>}{children}</g>
}

const film: Film = {
  id: 'tvm', title: '三年后的一万一', music: 'yuan',
  logline: '今天一万，三年后一万一。多出来的一千，是白捡的吗？',
  poster: { beat: 'stuck', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'offer', enter: 'cut', cues: [{ at: .3, sfx: 'water', gain: .4 }, { at: { line: 0, f: .5 }, sfx: 'coin' }, { at: { line: 0, f: .85 }, sfx: 'coins' }],
      lines: [
        { who: 'azhou', text: '这批伞我全要了！今天付，一万。三年后付，一万一。', style: 'confident, striking a bargain' },
        { who: 'aman', text: '等三年，白多一千？', style: 'eyes lighting up' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .1, 850, 450, 1.08], [c.at(1) + .7, 1060, 400, 1.42]]}>
        <Backdrop set="shop" />
        <Actor c={c} who="azhou" pose="carry" x={[[0, -220], [1.6, 420, E.out]]} y={850} h={680} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .55), 'shock'], [c.at(1), 'cheer']]} face="L" x={1180} y={850} h={680} />
        <Fade c={c} from={c.at(0, .3)}><Tag x={735} y={300} size={44}>今天 10,000</Tag></Fade><Fade c={c} from={c.at(0, .65)}><Tag x={765} y={405} size={44} color={C.shiqing}>三年后 11,000</Tag></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'bet', auto: 'late',
      lines: [{ who: 'azhou', text: '快挑，船可不等人。', style: 'impatient, grinning' }],
      prompt: '换了你，收哪一份？',
      options: [{ id: 'now', text: '今天的一万' }, { id: 'late', text: '三年后的一万一' }],
      scene: c => { const v = c.vars.bet, side = (id: string, x: number, val: number, s: string, color: string) => { const up = v === id ? 1 : 0; return <g opacity={v && !up ? .55 : 1}>
        <Heap v={val} x={x} y={672} w={92} /><T x={x} y={330} size={46} halo>{s}</T><BigNum v={val} x={x} y={440} size={104 + 14 * up} unit="元" color={color} />{up > 0 && <Ring x={x} y={400} rx={262} ry={130} />}</g> }
      return <Cam c={c} path={[[0, 800, 450, 1.05]]}><Backdrop set="shop" soft={1} dim={.12} />
        <Actor c={c} who="azhou" pose="muse" x={800} y={1040} h={900} shadow={false} />{side('now', 360, NOW, '今天给', C.zhusha)}{side('late', 1240, LATER, '三年后给', C.shiqing)}</Cam> },
    },
    {
      kind: 'shot', id: 'hold', enter: 'cut', cues: [{ at: { line: 1, dt: -.1 }, sfx: 'wood' }],
      lines: { by: 'bet', cases: { now: hold('我要今天的！'), late: hold('傻子才不等！我要一万一！') }, fallback: hold('我要一万一！') },
      scene: c => <Cam c={c} path={[[0, 1040, 440, 1.32], [c.at(1) - .2, 1040, 440, 1.34], [c.at(1) + .6, 800, 450, 1.04]]}>
        <Backdrop set="bank" />
        <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1, .5), 'invite']]} face="R" x={400} y={852} h={740} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1, .6), 'think']]} face="L" x={1140} y={852} h={700} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'stuck', enter: 'fan', pad: 1, lead: 1.4, cues: [{ at: 1.1, sfx: 'coins', gain: .5 }, { at: { line: 0, f: .2 }, sfx: 'wood' }, { at: { line: 0, f: .7 }, sfx: 'wood' }],
      lines: [
        { who: 'aman', text: '咦，这秤怎么不动？', style: 'puzzled' },
        { who: 'qianpo', text: '一头搁在今天，一头搁在三年后。不是同一天的钱，没法称。', style: 'patient, amused' },
      ],
      scene: c => {
        const j = (pulse(c.t, c.at(0, .2), .5) - pulse(c.t, c.at(0, .7), .5)) * .05, s = panAt(800, 730, j), a = c.at(1, .06), b = c.at(1, .3), n = c.at(1, .62)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0), 800, 450, 1], [c.dur, 800, 440, 1.04]]}>
          <Backdrop set="bank" soft={1} dim={.35} /><Screen open={ramp(c.t, .1, 1, E.lin)} />
          <Weigh x={800} h={730} a={NOW} b={LATER} k={0} w={48} jit={j} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .62), 'shock']]} x={565} y={842} h={440} face={[[0, 'L'], [c.at(1, .3), 'R']]} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'invite'], [c.at(1, .62), 'weigh']]} x={1040} y={842} h={455} />
          <T x={s.l[0]} y={s.l[1] + 88} size={54} halo color={C.zhusha}>{yuan(NOW)}</T><T x={s.r[0]} y={s.r[1] + 88} size={54} halo color={C.shiqing}>{yuan(LATER)}</T>
          {c.t > a && <Ring x={mid(0)} y={128} rx={116} ry={54} p={ramp(c.t, a, a + .5)} />}{c.t > b && <Ring x={mid(3)} y={128} rx={116} ry={54} p={ramp(c.t, b, b + .5)} />}
          {c.t > n && <><Arrow from={[640, 226]} to={[330, 226]} bend={0} w={10} p={ramp(c.t, n, n + .5)} /><Arrow from={[960, 226]} to={[1270, 226]} bend={0} w={10} p={ramp(c.t, n, n + .5)} /><Tag x={800} y={226} size={50} color={C.zhusha} o={ramp(c.t, n, n + .3)}>隔着三年</Tag></>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'carry', enter: 'cut', pad: 1.2,
      cues: [...[0, 1, 2].map(i => ({ at: { line: 1, f: [.02, .36, .7][i] }, sfx: 'coin' as const, gain: .45 + i * .1 })), { at: { line: 2, f: .1 }, sfx: 'gong', gain: .4 }],
      lines: [
        { who: 'qianpo', text: '那就搬。这一万存进我钱庄，一年生百分之四。', style: 'businesslike', rest: .1 },
        { who: 'qianpo', text: '一年，两年，三年。', style: 'counting steadily', rest: .2 },
        { who: 'aman', text: '一万一千二百四十九？比一万一还多！', style: 'astonished' },
      ],
      scene: c => {
        const s = [c.at(1, 0), c.at(1, .34), c.at(1, .68)], step = .75, q = s.map(t => ramp(c.t, t, t + step)), d = q[0] + q[1] + q[2], v = grow(NOW, d), hop = q.reduce((m, p) => m + Math.sin(p * Math.PI), 0), win = ramp(c.t, c.at(2, .1), c.at(2, .1) + .4)
        const pathX = d <= 2 ? mid(d) : lerp(mid(2), mid(3) - 97, d - 2)
        return <Cam c={c} path={[[0, 520, 450, 1.3], [s[0], 520, 450, 1.3], [s[2] + step, 1010, 450, 1.3], [c.at(2), 1010, 450, 1.3], [c.at(2) + 1.2, 905, 450, 1.07]]}>
          <Backdrop set="bank" soft={1} dim={.35} /><Screen on={d} />
          {[0, 1, 2].map(i => q[i] > 0 && <g key={i}><Arrow from={[mid(i) + 60, 322]} to={[mid(i + 1) - 60, 322]} bend={-.22} w={10} p={q[i]} /><T x={mid(i + .5)} y={262} size={44} halo color={C.zhusha} o={q[i]}>× 1.04</T></g>)}
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh']]} face="R" x={-10} y={850} h={600} shadow={false} />
          <Heap v={LATER} x={mid(3) + 92} y={655} w={29} /><T x={mid(3) + 92} y={560} size={48} halo color={C.shiqing}>{yuan(LATER)}</T>
          <Heap v={v} x={pathX} y={655 - hop * 46} w={lerp(48, 29, clamp(d - 2))} /><T x={pathX} y={(d > 2 ? lerp(520, 560, d - 2) : 520) - hop * 46} size={lerp(54, 48, clamp(d - 2)) + 6 * win} halo color={C.zhusha}>{yuan(v)}</T>
          <Actor c={c} who="aman" pose={[[0, 'think'], [s[1] + .3, 'shock'], [c.at(2, .5), 'cheer']]} face={[[0, 'L'], [s[1] + .3, 'R']]} x={800} y={850} h={500} />
          {c.t < s[0] + .2 && <Fade c={c} from={c.at(0, .5)} to={s[0]}><Tag x={mid(0)} y={420} size={42}>年利率 4%</Tag></Fade>}
        </Cam>
      },
    },
    {
      kind: 'dial', id: 'day', min: 0, max: 3, step: 1, start: 3, auto: 0, show: '{} 年后', bands: [{ max: 0, id: 'today' }, { max: 3, id: 'later' }],
      lines: [{ who: 'qianpo', text: '往回搬也行。日子你来拨，看秤往哪边歪。', style: 'inviting' }],
      prompt: '拨一拨日子：把两份钱搬到同一天称',
      scene: c => <g><Backdrop set="bank" soft={1} dim={.35} /><AtDay d={+c.vars.day} k={ramp(c.t, .3, .9, E.back)} /></g>,
    },
    {
      kind: 'shot', id: 'tilt', enter: 'cut', pad: .9, cues: [{ at: .15, sfx: 'wood', gain: .5 }],
      lines: { by: 'day', cases: {
        today: [{ who: 'qianpo', text: '搬回今天，三年后那一万一，只值九千七百七十九。', style: 'matter-of-fact' }],
        later: [{ who: 'qianpo', text: '挑哪天都一样：数目在变，重的总是今天那份。', style: 'matter-of-fact' }],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 440, 1.07]]}><Backdrop set="bank" soft={1} dim={.35} /><AtDay d={+c.vars.day} diff={ramp(c.t, c.at(0, .5), c.at(0, .7))} /></Cam>,
    },
    {
      kind: 'shot', id: 'law', enter: 'ink', pad: 1.2, cues: [{ at: { line: 0, f: .3 }, sfx: 'whoosh', gain: .4 }, { at: { line: 1, f: .3 }, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'narrator', text: '往后搬，一年乘一回，叫终值。', rest: .1 },
        { who: 'narrator', text: '往前搬，一年除一回，叫现值。站到同一天，才好比大小。' },
      ],
      // 公式写在四扇屏风上。小阿满托着钱往右走一趟、往左走一趟，箭头是她的脚印
      scene: c => {
        const a = c.at(0, .12), b = c.at(1, .1), T1 = Math.max(1.6, b - a - .7), T2 = 2.6, back = c.t >= b - .25
        const k1 = ramp(c.t, a, a + T1, E.io), k2 = ramp(c.t, b, b + T2, E.io), d = back ? N * (1 - k2) : N * k1, v = back ? grow(LATER, d - N) : grow(NOW, d)
        const color = back ? C.shiqing : C.zhusha, x = mid(d), h = 205, y = 618 - Math.abs(Math.sin(d * Math.PI * 3)) * 12, face = back ? 'L' as const : 'R' as const, hand = spot('aman', 'cheer', 'hand', { x, y, h, face })
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 440, 1.03]]}><Backdrop set="shop" soft={1} dim={.35} /><Screen />
          {[0, 1, 2, 3].map(i => <path key={i} d={fold(i)} fill="#f3e7c6" opacity=".5" />)}{[0, 1, 2, 3].map(i => <Tag key={i} x={mid(i)} y={TOP + 58} size={40} color={Math.abs(d - i) < .5 ? C.zhusha : C.mo}>{DAY[i]}</Tag>)}
          <Formula c={c} at={a} x={690} y={228} size={58} tex={String.raw`\k{p}{10{,}000}\times(1+\k{r}{4\%})^{\k{n}{3}}\approx\k{f}{11{,}249}`} parts={{ p: { at: a, color: C.zhusha }, r: { at: a + .3, color: C.zheshi }, n: { at: a + .6 }, f: { at: a + T1 - .2, color: C.zhusha } }} />
          <Formula c={c} at={b} x={690} y={328} size={58} tex={String.raw`\k{f}{11{,}000}\div(1+\k{r}{4\%})^{\k{n}{3}}\approx\k{p}{9{,}779}`} parts={{ f: { at: b, color: C.shiqing }, r: { at: b + .3, color: C.zheshi }, n: { at: b + .6 }, p: { at: b + T2 - .2, color: C.shiqing } }} />
          <Fade c={c} from={c.at(0, .7)}><Tag x={1350} y={224} size={46} color={C.zhusha}>终值</Tag></Fade><Fade c={c} from={c.at(1, .35)}><Tag x={1350} y={326} size={46} color={C.shiqing}>现值</Tag></Fade>
          <Arrow from={[mid(0), 632]} to={[mid(3), 632]} bend={0} w={12} color={C.zhusha} p={k1} /><Arrow from={[mid(3), 654]} to={[mid(0), 654]} bend={0} w={12} color={C.shiqing} p={k2} />
          <Actor c={c} who="aman" pose="cheer" face={face} x={x} y={y} h={h} shadow={false} /><Heap v={v} x={hand[0]} y={hand[1] + 8} w={24} /><T x={x + (back ? 190 : -190) * (back ? (d > 2.6 ? -1 : 1) : (d < .4 ? -1 : 1))} y={548} size={56} halo color={color}>{yuan(v)}</T>
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'thin', enter: 'fade', pad: 1, cues: [{ at: { line: 0, f: .5 }, sfx: 'wood', gain: .5 }],
      lines: [{ who: 'qianpo', text: '这是按百分之四算的。要是只给百分之三，就该收三年后那份。', style: 'fair-minded, precise' }],
      scene: c => { const f = c.at(0, .42), rate = lerp(R, THIN, ramp(c.t, f, f + .9)), low = c.t > f + .45; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 840, 450, 1.05]]}><Backdrop set="bank" soft={1} dim={.35} />
        <AtDay d={N} r={rate} keen={60}><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [f, 'invite']]} face="R" x={250} y={850} h={560} />
          <T x={620} y={400} size={46} halo>年利率</T><BigNum v={low ? THIN * 100 : R * 100} x={620} y={520} size={120 + 24 * pulse(c.t, f + .45, .5)} fmt={v => `${v}%`} color={low ? C.shiqing : C.zhusha} /></AtDay>
      </Cam> },
    },
    {
      kind: 'shot', id: 'haggle', enter: 'scroll', cues: [{ at: { line: 0, dt: 0 }, sfx: 'drum', gain: .4 }],
      lines: [
        { who: 'aman', text: '眼下就是百分之四，付现钱！', style: 'triumphant' },
        { who: 'azhou', text: '啧，长心眼了。那我五年后付呢？你开个价。', style: 'caught out, then sly' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 450, 1.1], [c.at(1) - .1, 760, 450, 1.1], [c.at(1) + .7, 980, 380, 1.4]]}>
        <Backdrop set="market" soft={.35} />
        <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1, .5), 'think']]} x={480} y={852} h={680} />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1) - .1, 'oops'], [c.at(1, .45), 'muse']]} face="L" x={1130} y={852} h={690} />
      </Cam>,
    },
    {
      kind: 'guess', id: 'price', min: 10000, max: 15000, step: 100, start: 10500, auto: 12200, truth: FAIR, show: '{} 元', bands: [{ max: 12100, id: 'low' }, { max: 12600, id: 'fair' }, { max: 15000, id: 'high' }],
      lines: [{ who: 'qianpo', text: '钱庄还是百分之四。替她开个价，别亏了。', style: 'testing you' }],
      prompt: '今天 10,000 元，五年后付该要多少？（年利率 4%）',
      scene: c => { const v = +c.vars.price; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="study" />
        <Heap v={NOW} x={520} y={668} w={70} /><T x={520} y={440} size={44} halo>今天</T><T x={520} y={510} size={60} halo color={C.zhusha}>{yuan(NOW)}</T>
        <Heap v={v} x={1130} y={668} w={70} /><T x={1130} y={280} size={44} halo>五年后，你要</T><BigNum v={v} x={1130} y={395} size={104} unit="元" color={C.shiqing} />
        <Arrow from={[680, 560]} to={[930, 560]} bend={-.2} w={12} p={ramp(c.t, .4, 1)} /><T x={805} y={510} size={44} halo>五年</T>
        <Actor c={c} who="aman" pose="think" x={170} y={1210} h={1060} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'deal', enter: 'cut', pad: 1.1,
      cues: v => v['price.band'] === 'low' ? [{ at: 0, sfx: 'stamp' }, { at: { line: 0, f: .9 }, sfx: 'whoosh' }] : v['price.band'] === 'high' ? [{ at: { line: 0, f: .6 }, sfx: 'coins', gain: .8 }] : [{ at: .3, sfx: 'pluck' }],
      lines: { by: 'price', cases: {
        low: [{ who: 'azhou', text: '成交！不许反悔！', style: 'blurting it out, very fast, gleeful' }, { who: 'aman', text: '他跑那么快干什么？', style: 'bewildered' }, { who: 'qianpo', text: '你开少了，孩子。', style: 'sighing' }],
        fair: [{ who: 'azhou', text: '嘿，一点便宜都占不着。', style: 'grudging admiration' }, { who: 'qianpo', text: '学得倒快。', style: 'pleased' }, { who: 'aman', text: '那是，我上过秤的。', style: 'smug' }],
        high: [{ who: 'azhou', text: '这么贵？那我还是今天付吧！', style: 'yelping, backing off' }, { who: 'aman', text: '也行！', style: 'instantly cheerful' }, { who: 'qianpo', text: '价开高了，人家就不等了。', style: 'amused aside' }],
      }, fallback: [] },
      scene: c => {
        const v = String(c.vars['price.band']), ask = +c.vars.price, gap = Math.round(ask - FAIR), at = v === 'low' ? c.at(1, .3) : v === 'fair' ? c.at(1) : c.at(1)
        const board = <Fade c={c} from={at}><g transform="translate(800 0)"><path d="M-430 44H430V214H-430Z" fill="#f0e0b8" stroke={C.mo} strokeWidth="4" /><T x={0} y={108} size={48}>{`不亏的价：${yuan(NOW)} × 1.04⁵ ≈ ${yuan(FAIR)}`}</T><T x={0} y={180} size={48} color={gap < 0 ? C.zhusha : C.shilv}>{`你开 ${yuan(ask)}，${gap < 0 ? '少要' : '多要'}了 ${yuan(Math.abs(gap))}`}</T></g></Fade>
        if (v === 'low') return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="market" />
          <Actor c={c} who="azhou" pose="carry" face={[[0, 'L'], [c.at(0, .5), 'R']]} x={[[0, 1000], [c.at(0, .6), 1000], [c.at(1, .7), 1960, E.in]]} y={835} h={560} /><Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'doubt'], [c.at(2, .3), 'regret']]} x={560} y={842} h={560} />
          <Actor c={c} who="qianpo" pose="weigh" x={[[0, 1960], [c.at(1, .9), 1960], [c.at(2, .2), 1130, E.out]]} y={842} h={560} />{board}</Cam>
        if (v === 'high') return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="market" />
          <Actor c={c} who="qianpo" pose="weigh" face="R" x={[[0, -200], [c.at(1), -200], [c.at(2, .2), 190, E.out]]} y={846} h={560} /><Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1) - .05, 'cheer']]} x={500} y={842} h={560} /><Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(1), 'muse']]} face="L" x={[[0, 1060], [.5, 1180, E.out]]} y={835} h={560} />
          <Fade c={c} from={c.at(0, .9)}><Heap v={NOW} x={800} y={830} w={74} /></Fade>{c.t < c.at(1, .5) + .8 && <CoinRain c={c} from={c.at(0, .5)} x={800} y={820} n={18} spread={360} d={.8} w={56} />}{board}</Cam>
        return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="market" />
          <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(1), 'muse']]} face="L" x={1130} y={842} h={560} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .6), 'cheer']]} x={760} y={846} h={560} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'giggle']]} face="R" x={400} y={842} h={560} />{board}</Cam>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2, cues: [{ at: { line: 1, dt: .4 }, sfx: 'pluck' }],
      lines: [
        { who: 'azhou', text: '下一批伞，我一年给你一点，分十年给完，成不成？', style: 'calling from the boat, breezy' },
        { who: 'aman', text: '……这又该怎么称？', style: 'sinking, helpless' },
      ],
      scene: c => {
        const k = (i: number) => ramp(c.t, c.at(0, .4) + i * .16, c.at(0, .4) + i * .16 + .35, E.back), [bx] = [track(c.t, [[0, 520], [c.dur, 700, E.lin]])]
        return <Cam c={c} path={[[0, 760, 450, 1.05], [c.at(1), 800, 450, 1], [c.dur, 800, 450, 1]]}><Backdrop set="river" />
          <Prop name="skiff" x={bx} y={700 + sway(c.t, 4, 3)} w={620} rot={sway(c.t, .8, 4)} /><Actor c={c} who="azhou" pose="look" x={[[0, bx + 20], [c.dur, 720, E.lin]]} y={672 + sway(c.t, 4, 3)} h={400} shadow={false} />
          {Array.from({ length: 10 }, (_, i) => k(i) > 0 && <g key={i} opacity={clamp(k(i))}><Stack x={180 + i * 116} y={176} n={3 * k(i)} w={82} /><T x={180 + i * 116} y={226} size={38}>{['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][i]}</T></g>)}
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'shock']]} face="L" x={1380} y={1090} h={860} shadow={false} />
        </Cam>
      },
    },
  ],
}
function hold(first: string): Line[] { return [{ who: 'aman', text: first, style: 'blurting out, excited' }, { who: 'qianpo', text: '急什么。上秤称过没有？', style: 'cutting in, amused' }] }
export default film

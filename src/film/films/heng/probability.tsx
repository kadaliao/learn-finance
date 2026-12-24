import { Actor, Arrow, Backdrop, BigNum, Boat, C, Cam, Clip, Coin, CoinRain, E, Fade, Formula, Prop, Ring, Scroll, Stack, T, Tag, Umbrella, clamp, fmt, hash, lerp, pulse, ramp, spot, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数。下雨净赚 1200，天晴倒赔 300，让位稳拿 150。一枚铜钱代表 50
const HI = 1200, LO = -300, SURE = 150, CHIP = 50, P = .4, P2 = .2
const ev = (p: number) => p * HI + (1 - p) * LO // 四成 300，三成 150，两成 0
const money = (v: number) => (v < 0 ? '−' : '') + fmt(Math.abs(v), 0)

/** 一百趟的天气：固定种子，三十九趟有雨，头一趟是晴（和戏里那天对得上） */
const DAYS = Array.from({ length: 100 }, (_, i) => hash(i + 1, 897) < P)
const AVG = DAYS.reduce<number[]>((a, w, i) => [...a, ((a[i - 1] ?? 0) * i + (w ? HI : LO)) / (i + 1)], [])
const avgAt = (n: number) => { const i = clamp(n, 1, 100) - 1, a = Math.floor(i); return lerp(AVG[a], AVG[Math.min(99, a + 1)], i - a) }

/** 雨 */
function Rain({ c, o = .5, n = 90, x0 = -100, x1 = 1700, y1 = 920 }: { c: FrameCtx; o?: number; n?: number; x0?: number; x1?: number; y1?: number }) {
  return <g stroke="#e4eee9" strokeLinecap="round" opacity={o}>{Array.from({ length: n }, (_, i) => { const l = 34 + hash(i, 3) * 40, q = (hash(i, 1) + c.t * (1.1 + hash(i, 2) * .5)) % 1, x = x0 + hash(i, 5) * (x1 - x0) - q * 70, y = -80 + q * (y1 + 80); return <path key={i} d={`M${x} ${y}l${-l * .1} ${l}`} strokeWidth={2 + hash(i, 4) * 2} opacity={.4 + hash(i, 6) * .6} /> })}</g>
}
/** 一个日头 */
const Sun = ({ x, y, r = 34, t = 0, o = 1 }: { x: number; y: number; r?: number; t?: number; o?: number }) => <g opacity={o}>{Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + t * .15; return <path key={i} d={`M${x + Math.cos(a) * r * 1.22} ${y + Math.sin(a) * r * 1.22}L${x + Math.cos(a) * r * (i % 2 ? 1.5 : 1.66)} ${y + Math.sin(a) * r * (i % 2 ? 1.5 : 1.66)}`} stroke={C.zhusha} strokeWidth={r * .13} strokeLinecap="round" /> })}<circle cx={x} cy={y} r={r} fill={C.zhusha} stroke={C.nijin} strokeWidth={r * .1} /></g>
/** 一个雨天：小伞底下几道雨 */
const Wet = ({ x, y, s = 1, t = 0, o = 1 }: { x: number; y: number; s?: number; t?: number; o?: number }) => <g opacity={o}>{[-34, -14, 12, 34].map((d, i) => { const q = (t * 1.3 + hash(i, 8)) % 1; return <path key={d} d={`M${x + d * s} ${y + (4 + q * 34) * s}l${-3 * s} ${15 * s}`} stroke={C.shiqing} strokeWidth={5 * s} strokeLinecap="round" opacity={1 - q * .7} /> })}<Prop name="umbrella" x={x} y={y + 56 * s} h={104 * s} /></g>

/* —— 十个明天 —— */
const ORDER = [3, 7, 1, 8, 5, 0, 9, 4, 2, 6], G = 610, W = 96, GAP = 12, SIT = 12, X = (i: number) => 800 + (i - 4.5) * 140
const wet = (i: number, k: number) => ORDER.indexOf(i) < k
const yOf = (level: number) => G + SIT - level * GAP
/** 一块剖开的地，坑是真的坑 */
function Ground({ pits }: { pits: number[] }) {
  const w = 116; let d = `M-900 ${G}`
  pits.forEach((n, i) => { if (n > .01) d += `H${X(i) - w / 2}V${G + SIT + n * GAP + 6}H${X(i) + w / 2}V${G}` })
  return <g><rect x="-900" y={G - 22} width="3400" height="24" fill="#c9a468" /><path d={`M-900 ${G - 22}H2500`} stroke={C.zhe} strokeWidth="4" />
    {pits.map((n, i) => n > .01 && <rect key={i} x={X(i) - w / 2} y={G - 14} width={w} height={n * GAP + 34} fill="#2c1a0d" />)}
    <path d={d + `H2500V1500H-900Z`} fill="#8d673a" stroke={C.zhe} strokeWidth="4" strokeLinejoin="round" />
    {Array.from({ length: 46 }, (_, i) => { const x = hash(i, 11) * 1900 - 300, y = G + 100 + hash(i, 12) * 200; return <path key={i} d={`M${x} ${y}q14 -8 30 0`} fill="none" stroke={C.zhe} strokeWidth="3" opacity=".35" /> })}</g>
}
const Hole = ({ i, n, o = 1 }: { i: number; n: number; o?: number }) => <g opacity={o}>{Array.from({ length: n }, (_, j) => <ellipse key={j} cx={X(i)} cy={yOf(-n + j) - W * .24} rx={W * .46} ry={W * .19} fill="none" stroke="#e08a63" strokeWidth="3" strokeDasharray="9 8" />)}</g>
/** 每个明天头顶的天色 */
const Skies = ({ c, k, y = 196, show = 10 }: { c: FrameCtx; k: number; y?: number; show?: number }) => <>{Array.from({ length: 10 }, (_, i) => { const o = clamp(show - i); return o <= 0 ? null : wet(i, k) ? <Wet key={i} x={X(i)} y={y - 24} t={c.t + i} o={o} s={.92} /> : <Sun key={i} x={X(i)} y={y - 12} t={c.t} o={o} r={31} /> })}</>
/** 四座钱山六个坑。show 是摆出来几个，move 是搬了几枚（0–72） */
function Ten({ c, show = 10, move = 0, t0 = 0, dt = .05, sky = 196 }: { c: FrameCtx; show?: number; move?: number; t0?: number; dt?: number; sky?: number }) {
  const rainy = ORDER.slice(0, 4), dry = Array.from({ length: 10 }, (_, i) => i).filter(i => !wet(i, 4)), fly = .55
  const go = (j: number) => move >= 72 ? 1 : move <= 0 ? 0 : ramp(c.t, t0 + j * dt, t0 + j * dt + fly, E.io), all = Array.from({ length: 72 }, (_, j) => ({ j, q: go(j), a: rainy[j % 4], la: 23 - Math.floor(j / 4), b: dry[j % 6], lb: -6 + Math.floor(j / 6) }))
  return <g><Ground pits={Array.from({ length: 10 }, (_, i) => wet(i, 4) ? 0 : 6 * clamp(show - i))} />
    {dry.map(i => <Hole key={i} i={i} n={6} o={clamp(show - i) * (1 - clamp(all.filter(m => m.b === i && m.q >= 1).length / 6))} />)}
    {rainy.map(i => { const k = clamp(show - i), left = all.filter(m => m.a === i && m.q > 0).length; return k > 0 && <Stack key={i} x={X(i)} y={yOf(0)} n={(24 - left) * k} w={W} gap={GAP} seed={i + 1} shadow={false} /> })}
    {dry.map(i => { const n = all.filter(m => m.b === i && m.q >= 1).length; return n > 0 && <Stack key={i} x={X(i)} y={yOf(-6)} n={n} w={W} gap={GAP} seed={i + 1} shadow={false} /> })}
    {all.filter(m => m.q > 0 && m.q < 1).map(m => <Prop key={m.j} name="coin-flat" w={W} x={lerp(X(m.a), X(m.b), m.q)} y={lerp(yOf(m.la), yOf(m.lb), m.q) - Math.sin(m.q * Math.PI) * 90} rot={Math.sin(m.q * Math.PI) * 24 * Math.sign(X(m.b) - X(m.a))} />)}
    <Skies c={c} k={4} y={sky} show={show} /></g>
}
const MARKS = ({ x, y, k, c, w = 1000, seed = 0 }: { x: number; y: number; k: number; c: FrameCtx; w?: number; seed?: number }) => <g><path d={`M${x - w / 2} ${y - 62}L${x + w / 2} ${y - 60}L${x + w / 2 - 3} ${y + 64}L${x - w / 2 + 4} ${y + 62}Z`} fill="#ead7ab" stroke={C.zhe} strokeWidth="3" />{Array.from({ length: 10 }, (_, i) => { const px = x + (i - 4.5) * w * .094; return wet((i + seed) % 10, k) ? <Wet key={i} x={px} y={y - 8} s={.7} t={c.t + i} /> : <Sun key={i} x={px} y={y} r={22} t={c.t} /> })}</g>

const film: Film = {
  id: 'probability', title: '十个明天', music: 'xing',
  logline: '明天下不下雨，谁也不知道。可明天值多少钱，算得出来。',
  poster: { beat: 'level', t: 3.2 },
  beats: [
    {
      kind: 'shot', id: 'offer', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .4 }, { at: { line: 0, f: .7 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'husan', text: '阿满！明天的船位让给我，一百五，现钱！', style: 'pushy, waving cash' },
        { who: 'aman', text: '不让。明天下游庙会，我一船伞等着卖呢。', style: 'breezy, arms crossed' },
        { who: 'husan', text: '都连下三天了，明天准晴！', style: 'dead certain' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(2) - .2, 800, 460, 1.04], [c.at(2) + .5, 1010, 400, 1.42, E.out]]}>
        <Backdrop set="market" dim={.26} />
        <Actor c={c} who="aman" pose="proud" x={500} y={846} h={630} />
        <Actor c={c} who="husan" pose="hype" x={[[0, 1750], [1.1, 1090, E.out]]} y={846} h={600} />
        <Fade c={c} from={c.at(0, .6)} to={c.at(2) - .2}>{[0, 1, 2].map(i => { const q = (c.t * 1.1 + i / 3) % 1, [hx, hy] = spot('husan', 'hype', 'hand', { x: 1090, y: 846, h: 600 }); return <Coin key={i} x={hx - 26 + i * 26} y={hy - 46 - Math.sin(q * Math.PI) * 130} w={58} turn={Math.cos(q * 12.6)} /> })}<Tag x={1240} y={150} size={48}>现钱 150</Tag></Fade>
        <Rain c={c} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'stake', enter: 'cut', cues: [{ at: { line: 0, f: .55 }, sfx: 'coins' }, { at: { line: 1, f: .55 }, sfx: 'drum', gain: .6 }],
      lines: [
        { who: 'aman', text: '下雨，一船伞抢光，净赚一千二！', style: 'gleeful' },
        { who: 'laozhou', text: '要是不下呢？伞砸在手里，倒赔三百。', style: 'deadpan' },
      ],
      scene: c => {
        const k = ramp(c.t, c.at(0, .4), c.at(0, .8), E.out), s = ramp(c.t, c.at(1, 0), c.at(1, .2)), v = ramp(c.t, c.at(1, .5), c.at(1, .8))
        return <g><Clip x={0} y={0} w={800} h={900}><Backdrop set="market" dim={.34} />
          <Actor c={c} who="aman" pose="cheer" x={225} y={850} h={600} /><Stack x={600} y={820} n={HI / CHIP * k} w={130} drop /><BigNum v={HI * k} x={620} y={290} size={104} fmt={x => '+' + fmt(x, 0)} color={C.shilv} /><Rain c={c} o={.7} n={60} x1={860} /></Clip>
          <Clip x={800} y={0} w={800} h={900}><Backdrop set="market" /><rect x="800" width="800" height="900" fill="#ffd98a" opacity=".16" />
            <g opacity={lerp(.0, 1, s)}><Sun x={1420} y={150} r={62} t={c.t} /><Actor c={c} who="aman" pose="shock" x={985} y={850} h={600} />
              {[0, 1, 2, 3, 4, 5].map(i => <Prop key={i} name="umbrella-shut" x={1290 + i * 40} y={850 - i % 2 * 12} h={250} rot={(hash(i, 2) - .5) * 22} />)}
              {v > 0 && <BigNum v={LO * v} x={1310} y={350} size={120} fmt={money} color={C.zhusha} />}</g>
            <rect x="800" width="800" height="900" fill="#0b2233" opacity={.62 * (1 - s)} /></Clip>
          <path d="M800 0V900" stroke={C.nijin} strokeWidth="10" /></g>
      },
    },
    {
      kind: 'choose', id: 'go', auto: 'go',
      lines: [
        { who: 'laozhou', text: '老天爷可不数日子。这种天色我记过：十回里，四回下雨。', style: 'flipping through old notes' },
        { who: 'narrator', text: '去，还是收钱？' },
      ],
      prompt: '替阿满拿主意：自己去，还是收 150 让位？',
      options: [{ id: 'go', text: '自己去卖伞' }, { id: 'stay', text: '收钱，让位' }],
      scene: c => { const n = ramp(c.t, c.at(0, .42), c.at(0, .95), E.lin) * 10, pick = String(c.vars.go); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 790, 440, 1.06]]}>
        <Backdrop set="market" soft={1} dim={.3} />
        <Prop name="ledger" x={600} y={385} w={860} anchor="center" />
        {Array.from({ length: 10 }, (_, i) => { const x = 600 + (i % 5 < 5 ? [-345, -235, -120, 110, 225][i % 5] : 0) + (i % 5 > 2 ? 20 : 0), y = 290 + Math.floor(i / 5) * 190, o = clamp(n - i); return o > 0 && (wet(i, 4) ? <Wet key={i} x={x} y={y - 6} s={.95} t={c.t + i} o={o} /> : <Sun key={i} x={x} y={y + 6} r={30} t={c.t} o={o} />) })}
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(0, .48), 'write']]} x={1330} y={1180} h={1040} shadow={false} />
        {pick && <Tag x={600} y={650} size={46} color={pick === 'go' ? C.shiqing : C.zheshi}>{pick === 'go' ? '下雨 +1200　天晴 −300' : '稳拿 150'}</Tag>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'ten', enter: 'scroll', cues: Array.from({ length: 10 }, (_, i) => ({ at: { line: 1, f: .22 + i * .075 }, sfx: wet(i, 4) ? 'coin' as const : 'wood' as const, gain: .35 })),
      lines: { by: 'go', cases: { go: lay('敢去？好。'), stay: lay('先别忙着收钱。') }, fallback: lay('先别急。') },
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.02]]}><Backdrop set="silk" /><Ten c={c} show={ramp(c.t, c.at(1, .2), c.at(1, .95), E.lin) * 10} sky={170} />
        {ramp(c.t, c.at(1, .95), c.at(1, 1)) > 0 && Array.from({ length: 10 }, (_, i) => <T key={i} x={X(i)} y={752} size={36} color={wet(i, 4) ? '#f6e6c8' : '#ffb59a'}>{money(wet(i, 4) ? HI : LO)}</T>)}
      </Cam>,
    },
    {
      kind: 'shot', id: 'level', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .1 }, sfx: 'coins' }, { at: { line: 0, f: .7 }, sfx: 'coins', gain: .5 }, { at: { line: 1 }, sfx: 'pluck' }],
      lines: [
        { who: 'laozhou', text: '赚的那几天，先替赔的那几天填坑。剩下的，大伙儿摊平。', style: 'savoring the trick' },
        { who: 'aman', text: '一个明天，三百！', style: 'delighted' },
        { who: 'laozhou', text: '这叫期望。比他的一百五，多一倍。', style: 'pleased' },
      ],
      scene: c => {
        const t0 = c.at(0, .06), dt = (c.at(0, 1) - t0 - .3) / 72, done = c.at(1) - .1, k = ramp(c.t, done, done + .6), y = yOf(6) - W * .3
        return <Cam c={c} path={[[0, 800, 450, 1.02], [done, 800, 450, 1.02], [c.dur, 800, 450, 1]]}><Backdrop set="silk" />
          <g opacity={1 - .75 * k - .25 * ramp(c.t, c.at(2) - .3, c.at(2))}><Skies c={c} k={4} y={170} /></g><Ten c={c} move={c.t < t0 ? 0 : 36} t0={t0} dt={dt} sky={-400} />
          {k > 0 && <><path d={`M${X(0) - 70} ${y}H${lerp(X(0) - 70, X(9) + 70, k)}`} stroke={C.zhusha} strokeWidth="7" strokeLinecap="round" /><BigNum v={ev(P)} x={800} y={430} size={150} color={C.zhusha} o={k} /></>}
          <Formula c={c} at={c.at(2)} x={800} y={170} size={70} tex={String.raw`\k{a}{\tfrac{4}{10}\times 1200}\k{b}{\;-\;\tfrac{6}{10}\times 300}\k{e}{\;=\;300}`} parts={{ a: { at: c.at(2), color: C.shiqing }, b: { at: c.at(2, .18), color: C.zheshi }, e: { at: c.at(2, .34), color: C.zhusha } }} />
          <Fade c={c} from={c.at(2, .45)}><Tag x={1180} y={384} size={42}>让位 150</Tag></Fade>
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'dawn', enter: 'fan', cues: v => v.go === 'stay' ? [{ at: { line: 0, f: .4 }, sfx: 'coins' }] : [{ at: { line: 1 }, sfx: 'drum' }],
      lines: { by: 'go', cases: {
        go: [{ who: 'husan', text: '出太阳啦！我说准晴吧！', style: 'crowing with triumph' }, { who: 'aman', text: '三百……是倒赔三百！', style: 'wailing' }],
        stay: [{ who: 'husan', text: '出太阳啦！凉茶卖光！我说准晴吧！', style: 'crowing with triumph' }, { who: 'aman', text: '好险。去了就倒赔三百。', style: 'relieved, wiping brow' }],
      }, fallback: [] },
      scene: c => c.vars.go === 'stay' ? <Cam c={c} path={[[0, 860, 430, 1.12], [c.at(1), 860, 430, 1.16], [c.dur, 760, 440, 1.08]]}>
        <Backdrop set="market" /><rect width="1700" height="900" x="-50" fill="#ffd98a" opacity=".14" /><Sun x={680} y={170} r={66} t={c.t} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'proud']]} x={470} y={846} h={640} />
        <Prop name="jar" x={860} y={850} h={170} shadow /><Prop name="jar" x={1330} y={846} h={190} shadow />
        <Actor c={c} who="husan" pose="hype" x={1090} y={858 - Math.abs(Math.sin(c.t * 6)) * (c.who === 'husan' ? 26 : 0)} h={690} />
        <CoinRain c={c} from={c.at(0, .35)} x={1080} y={850} n={24} spread={560} d={1.6} />
      </Cam> : <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1.03], [c.at(1) + .6, 700, 440, 1.2, E.out]]}>
        <Backdrop set="market" /><rect width="1700" height="900" x="-50" fill="#ffd98a" opacity=".14" /><Sun x={820} y={150} r={70} t={c.t} />
        {Array.from({ length: 13 }, (_, i) => <Prop key={i} name="umbrella-shut" x={690 + i * 27} y={818 + i % 3 * 14} h={270} rot={(hash(i, 4) - .5) * 26} />)}
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'shock'], [c.at(1, 1) + .2, 'regret']]} x={480} y={850} h={680} />
        <Actor c={c} who="husan" pose="hype" x={[[0, 1500], [1, 1185, E.out]]} y={842} h={640} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'none', enter: 'fade', cues: [{ at: { line: 1, f: .55 }, sfx: 'wood' }],
      lines: { by: 'go', cases: { go: doubt('你不是说，一个明天三百吗？'), stay: doubt('你还说，去一趟值三百？') }, fallback: doubt('不是说三百吗？') },
      scene: c => {
        const k = ramp(c.t, c.at(1, .1), c.at(1, .4)), y = yOf(6) - W * .3, look = c.at(1, .45)
        return <Cam c={c} path={[[0, 330, 400, 1.55], [c.at(1) - .2, 330, 400, 1.55], [c.at(1) + .6, 800, 450, 1], [c.dur, 800, 450, 1]]}><Backdrop set="silk" />
          <g transform="translate(330 60) scale(.76)"><Ten c={c} move={0} sky={170} />
            {k > 0 && <><path d={`M${X(0) - 80} ${y}H${lerp(X(0) - 80, X(9) + 80, k)}`} stroke={C.zhusha} strokeWidth="9" strokeDasharray="22 14" strokeLinecap="round" /><T x={X(4) + 70} y={y - 26} size={62} halo color={C.zhusha} o={k}>300</T></>}
            {c.t > look && <Ring x={X(0)} y={G + 50} rx={82} ry={84} w={10} p={ramp(c.t, look, look + .6)} />}
            {c.t > look + .6 && <T x={X(0) + 20} y={G + 200} size={50} color="#f6e6c8" o={ramp(c.t, look + .6, look + .9)}>今天</T>}
            {k > 0 && Array.from({ length: 10 }, (_, i) => <T key={i} x={X(i)} y={wet(i, 4) ? yOf(24) - 42 : G + 134} size={46} color={wet(i, 4) ? C.shiqing : '#ffc2a8'} o={k}>{money(wet(i, 4) ? HI : LO)}</T>)}</g>
          <Actor c={c} who="aman" pose="doubt" x={170} y={1010} h={860} shadow={false} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'hundred', enter: 'ink', pad: 1.2, cues: [{ at: { line: 0, f: .3 }, sfx: 'water' }, { at: { line: 0, f: .62 }, sfx: 'water', gain: .4 }],
      lines: [{ who: 'narrator', text: '要是这样的天，趟趟都去呢？头十趟，忽高忽低。五十趟，稳些了。一百趟，平均三百上下。' }],
      scene: c => {
        const n = track(c.t, [[c.at(0, .26), 1], [c.at(0, .5), 10, E.lin], [c.at(0, .72), 50, E.lin], [c.at(0, .97), 100, E.lin]]), px = (m: number) => 140 + Math.sqrt((m - 1) / 99) * 1130, py = (v: number) => 620 - v * .42, x = px(n), y = py(avgAt(n))
        const pts = Array.from({ length: 200 }, (_, i) => 1 + (i / 199) ** 2 * (n - 1)), top = pts.map(m => `${px(m).toFixed(1)} ${(py(avgAt(m))).toFixed(1)}`).join('L'), N = Math.floor(n + .02)
        const ahead = Array.from({ length: 60 }, (_, i) => { const u = x + (1640 - x) * (i + 1) / 60; return `${u.toFixed(1)} ${(y + Math.sin(u / 70 + c.t * 2) * 5 * Math.min(1, (u - x) / 80)).toFixed(1)}` }).join('L')
        const slope = clamp((py(avgAt(n + .3)) - py(avgAt(n - .3))) / Math.max(4, px(n + .3) - px(Math.max(1, n - .3))) * 22, -16, 16)
        return <g><Backdrop set="river" dim={.06} />
          <linearGradient id="shui" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="380" y2="860"><stop offset="0" stopColor="#5a9a8c" /><stop offset=".5" stopColor="#2f7480" /><stop offset="1" stopColor="#1d4f60" /></linearGradient>
          <path d={`M-20 ${py(LO)}L${top}L${ahead}V960H-20Z`} fill="url(#shui)" opacity=".9" />
          {[52, 108, 170, 236].map((d, i) => <path key={d} transform={`translate(0 ${d})`} d={`M${top}L${ahead}`} fill="none" stroke="#d5e3cf" strokeWidth="3" strokeDasharray={`${60 + i * 34} ${50 + i * 28} ${22 + i * 9} ${70 + i * 20}`} opacity={.36 - i * .06} />)}
          <path d={`M-20 ${py(LO)}L${top}`} fill="none" stroke={C.nijin} strokeWidth="8" strokeLinejoin="round" /><path d={`M${x} ${y}L${ahead}`} fill="none" stroke="#f0e6c4" strokeWidth="4.5" opacity=".8" />
          <path d={`M60 ${py(ev(P))}H1540`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="18 14" /><T x={1470} y={py(ev(P)) - 22} size={60} halo color={C.zhusha}>300</T>
          {DAYS.slice(0, N).map((w, i) => { const a = 230 + i % 50 * 23.3, b = 88 + Math.floor(i / 50) * 44; return w ? <path key={i} d={`M${a} ${b - 17}q13 17 0 27q-13 -10 0 -27`} fill={C.shiqing} /> : <circle key={i} cx={a} cy={b - 2} r="8" fill={C.zhusha} opacity=".85" /> })}
          <T x={1478} y={104} size={48} halo>{`${N} 趟`}</T>
          <Boat c={c} kind="boat" x={x} y={y + 14} w={230} wake={false} tilt={slope} />
          <T x={x} y={y - 150} size={64} halo color={C.touqing}>{money(Math.round(AVG[N - 1]))}</T>
        </g>
      },
    },
    {
      kind: 'dial', id: 'odds', min: 0, max: 10, step: 1, start: 5, auto: 3, show: '{} 成雨', bands: [{ max: 2, id: 'low' }, { max: 3, id: 'even' }, { max: 10, id: 'high' }],
      lines: [{ who: 'narrator', text: '雨的成数，换你来拨。至少几成雨，才值得自己去？' }],
      prompt: '拨到刚好值得去：摊平后够得着红绳（让位的 150）',
      scene: c => <Odds c={c} />,
    },
    {
      kind: 'shot', id: 'mark', enter: 'cut', cues: [{ at: { line: 1 }, sfx: 'pluck' }],
      lines: { by: 'odds', cases: { low: rule('这点雨，跑一趟还不如收钱。'), even: rule('行家！'), high: rule('值得去，可用不着这么多。') }, fallback: rule('看这儿。') },
      scene: c => <Odds c={c} fix={ramp(c.t, c.at(1) - .1, c.at(1) + .7)} />,
    },
    {
      kind: 'choose', id: 'last', auto: 'sell', enter: 'scroll',
      lines: [
        { who: 'husan', text: '阿满！今天船位让不让？还是一百五！', style: 'breathless, eager' },
        { who: 'laozhou', text: '今天这天色，十回里两回雨。', style: 'glancing at the sky' },
      ],
      prompt: '只有两成雨。这回呢？',
      options: [{ id: 'sell', text: '收 150，让他去' }, { id: 'sail', text: '不让，自己去' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1) + .8, 800, 440, 1.04]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose="think" x={330} y={850} h={590} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(0, .5), 'whisper']]} x={[[0, 1750], [1.4, 760, E.out]]} y={850} h={560} />
        <Actor c={c} who="laozhou" pose="write" x={1230} y={850} h={600} />
        <Fade c={c} from={c.at(1, .2)} dy={-50}><MARKS x={800} y={86} k={2} c={c} w={1060} /></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'pour', enter: 'fade', cues: [{ at: 0, sfx: 'water', gain: .8 }, { at: .3, sfx: 'drum', gain: .5 }],
      lines: { by: 'last', cases: { sell: [{ who: 'husan', text: '怎么偏偏下雨啊！我的凉茶！', style: 'howling in despair' }], sail: [{ who: 'aman', text: '下雨啦！一船伞，全卖光！', style: 'whooping' }] }, fallback: [] },
      scene: c => c.vars.last === 'sail' ? <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 440, 1.12]]}><Backdrop set="market" dim={.36} />
        <Actor c={c} who="aman" pose="cheer" x={800} y={800 - Math.abs(Math.sin(c.t * 6)) * 24} h={640} /><CoinRain c={c} from={.6} x={820} y={700} n={26} spread={1100} d={1.6} />
        {[[80, 960, 0], [520, 950, 1], [1080, 955, 0], [1530, 965, 1], [300, 1010, 1], [800, 1020, 0], [1310, 1010, 1]].map(([x, y, r], i) => <Umbrella key={i} x={x + sway(c.t, 10, 3, i)} y={y + sway(c.t, 7, 1.8, i)} h={400} red={!!r} open={ramp(c.t, .15 + i * .12, .55 + i * .12)} rot={(hash(i, 6) - .5) * 12} />)}
        <Rain c={c} o={.6} n={110} />
      </Cam> : <Cam c={c} path={[[0, 800, 470, 1.1], [c.dur, 780, 480, 1.34]]}><Backdrop set="river" dim={.42} />
        <Boat c={c} kind="skiff" x={800} y={740} w={760} /><Prop name="jar" x={560} y={690 + sway(c.t, 9, 3.1)} h={150} /><Prop name="jar" x={1050} y={690 + sway(c.t, 9, 3.1)} h={150} />
        <Actor c={c} who="husan" pose="panic" x={800} y={[[0, 692], [c.dur, 692]]} h={470} shadow={false} /><Boat c={c} kind="skiff" x={800} y={740} w={760} wake={false} />
        <Rain c={c} o={.75} n={150} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.8, cues: v => v.last === 'sail' ? [{ at: { line: 1, f: .5 }, sfx: 'wood' }] : [{ at: { line: 0, f: .8 }, sfx: 'whoosh', gain: .5 }, { at: { line: 3, dt: .2 }, sfx: 'pluck' }],
      lines: { by: 'last', cases: {
        sell: [{ who: 'aman', text: '买把伞吗？', style: 'sweetly innocent' }, { who: 'husan', text: '……来一把。', style: 'miserable, small voice' }, { who: 'aman', text: '唉，早知道我就自己去了。', style: 'wistful' }, { who: 'laozhou', text: '早知道，还用得着算？', style: 'dry' }],
        sail: [{ who: 'aman', text: '一千二！我就说该去吧！', style: 'smug' }, { who: 'laozhou', text: '这回是运气。两成雨，去一百趟，平均下来，白忙。', style: 'dry' }, { who: 'aman', text: '……那剩下九十九趟，我不去了。', style: 'quick recovery, sheepish' }],
      }, fallback: [] },
      scene: c => c.vars.last === 'sail' ? <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={.9} dim={.2} />
        <Scroll x={815} y={270} w={1010} h={430} open={ramp(c.t, c.at(1, .2), c.at(1, .4), E.out)} />
        <Formula c={c} at={c.at(1, .42)} x={815} y={272} size={56} tex={String.raw`\k{a}{\tfrac{2}{10}\times 1200}-\k{b}{\tfrac{8}{10}\times 300}=\k{e}{0}`} parts={{ a: { at: c.at(1, .42), color: C.shiqing }, b: { at: c.at(1, .6), color: C.zheshi }, e: { at: c.at(1, .85), color: C.zhusha } }} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1, .8), 'shock'], [c.at(2), 'regret']]} x={215} y={1040} h={860} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2, .9), 'laugh']]} x={1430} y={1040} h={860} shadow={false} />
      </Cam> : <Cam c={c} path={[[0, 760, 440, 1.16], [c.at(2) - .2, 740, 440, 1.2], [c.at(2) + .7, 800, 450, 1]]}><Backdrop set="shop" dim={.3} /><Rain c={c} o={.45} />
        <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(2), 'regret']]} x={430} y={850} h={660} />
        <Actor c={c} who="husan" pose={[[0, 'panic'], [c.at(1), 'broke']]} x={[[0, 960], [.9, 830, E.out]]} y={850} h={640} />
        {c.t > c.at(1, .5) && <Umbrella x={890} y={440} h={420} red open={ramp(c.t, c.at(1, .5), c.at(1, 1) + .3)} rot={6} />}
        <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(3), 'laugh']]} x={1270} y={850} h={660} />
      </Cam>,
    },
  ],
}
/** 拨雨的成数：十个明天直接摊平给你看，红绳是让位的一百五 */
function Odds({ c, fix = 0 }: { c: FrameCtx; fix?: number }) {
  const at = +c.vars.odds, k = fix > .5 ? 3 : at, v = ev(k / 10), n = Math.round(v / CHIP), rope = yOf(SURE / CHIP) - W * .3, ok = v >= SURE
  return <g><Backdrop set="silk" /><Ground pits={Array.from({ length: 10 }, () => n < 0 ? 6 : 0)} />
    {Array.from({ length: 10 }, (_, i) => n >= 0 ? <Stack key={i} x={X(i)} y={yOf(0)} n={n} w={W} gap={GAP} seed={i + 1} shadow={false} /> : <g key={i}><Hole i={i} n={6} /><Stack x={X(i)} y={yOf(-6)} n={6 + n} w={W} gap={GAP} seed={i + 1} shadow={false} /></g>)}
    <path d={`M${X(0) - 100} ${rope}Q800 ${rope + 5} ${X(9) + 100} ${rope}`} fill="none" stroke={C.zhusha} strokeWidth="8" />
    {[X(0) - 100, X(9) + 100].map(x => <path key={x} d={`M${x} ${G - 6}V${rope - 24}`} stroke={C.zhe} strokeWidth="12" strokeLinecap="round" />)}
    <g opacity={1 - .5 * pulse(c.t, 0, .1)}><Skies c={c} k={k} y={166} /></g>
    <BigNum v={v} x={800} y={n > 12 ? 284 : 390} size={n > 12 ? 90 : 130} fmt={money} color={ok ? C.shilv : C.zhusha} />
    {fix > .6 && <g opacity={(fix - .6) / .4}><Arrow from={[1090, 380]} to={[1190, rope - 14]} bend={-.3} p={(fix - .6) / .4} /><T x={1080} y={372} size={50} halo color={C.zhusha} anchor="start">打平</T></g>}</g>
}
function lay(first: string): Line[] { return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '把明天摆出来看。摆十个：四个下雨，六个晴。', style: 'laying them out one by one' }] }
function doubt(first: string): Line[] { return [{ who: 'aman', text: first, style: 'indignant' }, { who: 'laozhou', text: '那是平均。你看看，哪个明天，正好是三百？', style: 'patient, amused' }] }
function rule(first: string): Line[] { return [{ who: 'narrator', text: first }, { who: 'laozhou', text: '三成，打平。多过三成，去。不到三成，收钱。', style: 'crisp' }] }
export default film

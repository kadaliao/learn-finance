import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Fade, Stroke, T, Tag, fmt, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { signed, tone } from './_yan.tsx'

// 股票 100，行权价 100，一年到期，年利 5%，看涨 10。丢的那块：看跌
const S0 = 100, K = 100, R = .05, CALL = 10
const PV = K / (1 + R), PUT = CALL + PV - S0, CLAIM = 6 // 95.24、5.24；胡三说六块
const LEFT = CALL + PV, RIGHT = S0 + CLAIM // 105.24、106，差 0.76
const call = (s: number) => Math.max(s - K, 0), put = (s: number) => Math.max(K - s, 0)
const m2 = (v: number) => fmt(v, 2)

/** 梁上挂的价牌 */
function Plate({ x, y, name, price, rot = 0, o, k = 1, cord = true, blank }: { x: number; y: number; name: string; price?: string; rot?: number; o?: number; k?: number; cord?: boolean; blank?: boolean }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}>{cord && <path d="M-70 -130V-78M70 -130V-78" stroke="#3b2a18" strokeWidth="6" />}
    {!blank && <path d="M-104 -80H104V88H-104Z" fill="#1a1008" opacity=".28" transform="translate(8 10)" />}<path d="M-104 -80H104V88H-104Z" fill={blank ? 'none' : '#c08a4c'} stroke={C.zhe} strokeWidth="6" strokeDasharray={blank ? '16 12' : undefined} />{!blank && <path d="M-92 -68H92V76H-92Z" fill="#e7c98c" stroke="#8a5a2c" strokeWidth="3" />}
    <T x={0} y={-16} size={48} halo={blank}>{name}</T><T x={0} y={56} size={price && price.length > 4 ? 56 : 62} color={C.zhusha} halo={blank}>{price ?? '？'}</T></g>
}
/** 布袋，里头装两样东西 */
function Bag({ x, y, k = 1, a, b, tag, color }: { x: number; y: number; k?: number; a: string; b: string; tag?: string; color: string }) {
  return <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse cx="0" cy="0" rx="170" ry="16" fill="#1a1008" opacity=".28" />
    <path d="M-120 -250Q-190 -160 -172 -50Q-160 4 0 6Q160 4 172 -50Q190 -160 120 -250Q60 -226 0 -232Q-60 -226 -120 -250Z" fill={color} stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /><path d="M-126 -252Q0 -296 126 -252Q0 -214 -126 -252Z" fill="#2a1d16" stroke={C.zhe} strokeWidth="5" /><path d="M-140 -210Q-168 -120 -150 -50M142 -206Q164 -130 152 -60" fill="none" stroke={C.zhe} strokeWidth="3" opacity=".5" />
    <T x={0} y={-132} size={50} color="#fbeecb">{a}</T><T x={0} y={-84} size={36} color="#fbeecb">＋</T><T x={0} y={-30} size={50} color="#fbeecb">{b}</T>{tag && <Tag x={0} y={-316} size={50} color={C.zhusha}>{tag}</Tag>}</g>
}

/* —— 一盏油灯，两组剪纸，一面墙 —— */
const PX = 2, SX = 2.7, W = 156, SW = 206, FOOT = 604, WALL = 545
type Motif = 'coin' | 'slip' | 'umb'
/** 一方剪纸：中间镂着铜钱、纸签或伞。1 元两像素高 */
function Cut({ x, y, v, kind, color }: { x: number; y: number; v: number; kind: Motif; color: string }) {
  const id = useId(), h = v * PX; if (h < 1) return null
  const m = (cx: number, cy: number, k: number, i: number) => <g key={i} transform={`translate(${cx} ${cy}) scale(${k})`} fill="none" stroke="#f9e3ad" strokeWidth="5" strokeLinejoin="round">
    {kind === 'coin' ? <><circle r="21" /><path d="M-7 -7H7V7H-7Z" /></> : kind === 'slip' ? <path d="M-13 -24H13V24H-13ZM-5 -14V14M5 -14V8" /> : <><path d="M-30 6Q-24 -22 0 -24Q24 -22 30 6Q20 -2 15 6Q8 -2 0 6Q-8 -2 -15 6Q-20 -2 -30 6Z" /><path d="M0 6V24" /></>}</g>
  const rows = Math.max(1, Math.floor(h / 58))
  return <g transform={`translate(${x} ${y})`}><clipPath id={id}><path d={`M${-W / 2} ${-h}H${W / 2}V0H${-W / 2}Z`} /></clipPath><path d={`M${-W / 2} ${-h}H${W / 2}V0H${-W / 2}Z`} fill={color} stroke={C.zhe} strokeWidth="4" />
    <g clipPath={`url(#${id})`}>{Array.from({ length: rows }, (_, r) => [-46, 0, 46].map((q, j) => m(q, -h + (r + .5) * h / rows, .8, r * 3 + j)))}</g><path d={`M${-W / 2 + 7} ${-h + 6}H${W / 2 - 7}V-6H${-W / 2 + 7}Z`} fill="none" stroke="#f9e3ad" strokeWidth="2.5" strokeDasharray="7 6" opacity={h > 30 ? 1 : 0} /></g>
}
/** 灯在 70–130 的尺子上走；影子朝反方向挪。join 0..1：两组剪纸叠到灯前 */
function Wall({ c, s, join = 0 }: { c: FrameCtx; s: number; join?: number }) {
  const id = useId(), lx = lerp(lerp(690, 910, (s - 70) / 60), 800, join), top = Math.max(s, K), sh = top * SX, fl = Math.sin(c.t * 9) * 3 + Math.sin(c.t * 5.3) * 3
  const px = [lerp(560, 800, join), lerp(1040, 800, join)], sx = px.map(p => p + (p - lx) * .9)
  return <g><rect x="-400" y="-300" width="2400" height="880" fill="#7d6238" /><defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx={lx} cy="430" r="900"><stop offset="0" stopColor="#ffe3a0" /><stop offset=".45" stopColor="#dcae62" stopOpacity=".85" /><stop offset="1" stopColor="#2a1c12" stopOpacity=".75" /></radialGradient></defs><rect x="-400" y="-300" width="2400" height="880" fill={`url(#${id})`} />
    <g stroke="#5a4324" strokeWidth="2" opacity=".16">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-400 ${60 + i * 62}q600 ${i % 2 ? 9 : -8} 1200 0t1200 0`} fill="none" />)}</g>
    {sx.map((x, i) => <path key={i} d={`M${x - SW / 2} ${WALL}V${WALL - sh}H${x + SW / 2}V${WALL}Z`} fill="#22160f" opacity={join > .98 ? (i ? 0 : .8) : .74} />)}
    <path d={`M110 ${WALL - sh}H1490`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="16 11" />
    {sx.map((x, i) => (i === 0 || join < .5) && <T key={i} x={x} y={WALL - sh + 82} size={78} color="#ffe9b0" o={i ? 1 - join * 2 : 1}>{fmt(top, 0)}</T>)}
    <path d="M-400 552H2000V1300H-400Z" fill="#6b3f22" /><path d="M-400 552H2000" stroke={C.zhe} strokeWidth="6" /><path d="M-400 640H2000M-400 760H2000" stroke={C.zhe} strokeWidth="3" opacity=".35" />
    {([[1, s, put(s), 'slip', C.shilv, '#7a4a86'], [0, K, call(s), 'coin', C.shiqing, C.zhusha]] as const).map(([i, lo, hi, m, a, b]) => <g key={i} opacity={i && join > .98 ? 0 : 1}><ellipse cx={px[i]} cy={FOOT + 3} rx="96" ry="10" fill="#1a1008" opacity=".4" /><Cut x={px[i]} y={FOOT} v={lo} kind={m} color={a} /><Cut x={px[i]} y={FOOT - lo * PX} v={hi} kind="umb" color={b} /></g>)}
    <g transform={`translate(${lx} 662)`}><ellipse cx="0" cy="2" rx="66" ry="10" fill="#1a1008" opacity=".45" /><circle cx="0" cy="-104" r={74 + fl} fill="#ffd36b" opacity=".4" /><path d="M-54 -4Q-50 -18 -14 -22V-44Q-52 -50 -58 -74H58Q52 -50 14 -44V-22Q50 -18 54 -4Z" fill="#8f5a34" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><ellipse cx="0" cy="-74" rx="58" ry="11" fill="#c98a4a" stroke={C.zhe} strokeWidth="4" /><path d={`M0 ${-142 - fl}Q22 -102 0 -82Q-22 -102 0 ${-142 - fl}Z`} fill="#fff0b8" stroke="#e08a2e" strokeWidth="4" /></g>
  </g>
}
const Names = ({ o = 1, s }: { o?: number; s: number }) => <g opacity={o}><T x={360} y={690} size={42} color="#fbeecb">{`存款 100 ＋ 看涨 ${fmt(call(s), 0)}`}</T><T x={1240} y={690} size={42} color="#fbeecb">{`股票 ${fmt(s, 0)} ＋ 看跌 ${fmt(put(s), 0)}`}</T></g>

const Tea = ({ children, dim = 0, soft = 0 }: { children?: ReactNode; dim?: number; soft?: number }) => <g><Backdrop set="tea" dim={dim} soft={soft} shade="#1a1420" />{children}</g>
const Beam = () => <path d="M-200 44H1800V84H-200Z" fill="#5a2f1a" stroke={C.zhe} strokeWidth="5" />
const PLATES = [['看涨', '10'], ['存款', m2(PV)], ['股票', '100'], ['看跌', undefined]] as const, PX4 = [290, 630, 970, 1310]
const Row = ({ c, y = 212, miss = 1, wind = 0 }: { c: FrameCtx; y?: number; /** 1＝第四块只剩空框 */ miss?: number; wind?: number }) => <g>{PLATES.map(([n, p], i) => i < 3 ? <Plate key={n} x={PX4[i]} y={y} name={n} price={p} rot={sway(c.t, 1.5 + wind * 9, 2.4 - wind * 1.5, i)} /> : miss >= 1 ? <Plate key={n} x={PX4[i]} y={y} name={n} blank /> : null)}</g>

const film: Film = {
  id: 'put-call-parity', title: '被风刮走的价牌', music: 'xing',
  logline: '四块价牌，风刮走一块。胡三捡到了，他说写着六块。',
  poster: { beat: 'claim', t: 4.2 },
  beats: [
    {
      kind: 'shot', id: 'gust', enter: 'cut', cues: [{ at: { line: 1, f: 0, dt: -.5 }, sfx: 'whoosh' }, { at: { line: 1, f: .3 }, sfx: 'wood' }],
      lines: [
        { who: 'aman', text: '看涨、存款、股票、看跌。四块价牌，挂齐啦！', style: 'pleased with her work', rest: .5 },
        { who: 'aman', text: '哎！别跑！', style: 'yelling after it' },
        { who: 'laozhou', text: '追它做什么。', style: 'unbothered' },
      ],
      scene: c => { const z = c.at(1) - .45, f = ramp(c.t, z, z + 1.3, E.in), w = ramp(c.t, z - .3, z) * (1 - ramp(c.t, z + 1.4, z + 2.4))
        return <Cam c={c} path={[[0, 800, 420, 1.12], [z - .3, 800, 420, 1.12], [z + .5, 900, 440, 1.02], [c.at(2) + .3, 800, 450, 1]]}><Tea /><Beam /><Row c={c} miss={c.t > z + 1.3 ? 1 : 0} wind={w} />
          {f < 1 && <Plate x={lerp(PX4[3], 2050, f)} y={212 - Math.sin(f * 3) * 130 + f * 60} name="看跌" price="" rot={f * 420 + sway(c.t, 1.5, 2.4, 3)} cord={f < .02} />}
          {w > 0 && [0, 1, 2, 3].map(i => <Stroke key={i} pts={[0, 1, 2, 3, 4].map(j => [((c.t * 1900 + i * 520) % 2600) - 500 + j * 90, 190 + i * 130 + Math.sin(j + i) * 16] as const)} w={5} color="#fff4d6" o={.5 * w} />)}
          <Actor c={c} who="aman" pose={[[0, 'proud'], [z + .1, 'shock']]} x={[[z + .4, 640], [z + 1.3, 860, E.out]]} y={860} h={530} /><Actor c={c} who="laozhou" pose="write" face="R" x={280} y={860} h={530} /></Cam> },
    },
    {
      kind: 'shot', id: 'claim', enter: 'scroll', cues: [{ at: .4, sfx: 'whoosh' }],
      lines: [
        { who: 'husan', text: '这块看跌的牌子，我捡着了！写着……六块！', style: 'conspiratorial, enjoying it' },
        { who: 'aman', text: '拿出来看看！', style: 'suspicious' },
        { who: 'husan', text: '信不信由你。', style: 'smug, hiding it behind his back' },
      ],
      scene: c => <Cam c={c} path={[[0, 900, 430, 1.15], [c.at(1) - .1, 900, 430, 1.15], [c.at(1) + .5, 800, 450, 1.02], [c.at(2), 800, 450, 1.02], [c.at(2) + .6, 1000, 420, 1.24]]}><Tea soft={.8} />
        <Actor c={c} who="aman" pose="doubt" x={420} y={1150} h={940} shadow={false} />
        <Plate x={1385} y={650} name="看跌" price="？" rot={16} k={1.05} cord={false} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1), 'smug']]} x={1160} y={1150} h={950} shadow={false} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'bags', enter: 'fade', pad: .5, cues: [{ at: { line: 1, f: .2 }, sfx: 'drop' }, { at: { line: 1, f: .65 }, sfx: 'drop' }],
      lines: [
        { who: 'laozhou', text: '不用信他。剩下三块，就能算出来。', style: 'quietly confident' },
        { who: 'laozhou', text: '看涨和存款，装一袋。股票和看跌，装一袋。' },
        { who: 'laozhou', text: '两张约都写一百块，都是一年后那天才能用。', style: 'fine print' },
      ],
      scene: c => { const a = c.at(1, .08), b = c.at(1, .55), pop = (z: number) => ramp(c.t, z, z + .45, E.back)
        return <Cam c={c} path={[[0, 1050, 420, 1.3], [c.at(1) - .2, 1050, 420, 1.3], [c.at(1) + .5, 800, 450, 1.02]]}><Tea dim={.12} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1) - .05, 'abacus'], [c.at(2), 'wait']]} x={1360} y={870} h={640} />
          {c.t > a && <g transform={`translate(0 ${(1 - pop(a)) * -90})`}><Bag x={330} y={790} k={1.12 * Math.max(.3, pop(a))} a="看涨" b="存款" color={C.shiqing} /></g>}{c.t > b && <g transform={`translate(0 ${(1 - pop(b)) * -90})`}><Bag x={830} y={790} k={1.12 * Math.max(.3, pop(b))} a="股票" b="看跌" color="#7c6a34" /></g>}
          <Fade c={c} from={c.at(2, .05)}><path d="M150 120H1010V330H150Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" /><T x={580} y={196} size={46}>同一只股票，约定价都是 100</T><T x={580} y={276} size={46}>同一天到期，这一年不分红</T></Fade>
        </Cam> },
    },
    {
      kind: 'dial', id: 'spot', min: 70, max: 130, step: 1, start: 100, auto: 76, show: '一年后股价 {} 元', bands: [{ max: 99, id: 'down' }, { max: 100, id: 'flat' }, { max: 130, id: 'up' }],
      lines: [{ who: 'laozhou', text: '两袋东西，都剪成了窗花。油灯挪到哪，就是一年后股价到哪。', style: 'inviting' }],
      prompt: '挪灯，拨一年后的股价。盯着墙：两个影子分得出高矮吗？',
      scene: c => <g><Wall c={c} s={+c.vars.spot} /><Names s={+c.vars.spot} /></g>,
    },
    {
      kind: 'shot', id: 'same', enter: 'cut', pad: .9,
      lines: { by: 'spot', cases: {
        down: same('股价跌了，看跌来补，影子一样高！'), flat: same('股价一动没动，两边都是一百，一样高！'), up: same('股价涨了，看涨跟着长，影子一样高！'),
      }, fallback: [] },
      scene: c => { const s0 = +c.vars.spot, s = track(c.t, [[c.at(0, .7), s0], [c.at(1, .3), s0 > 100 ? 74 : 128], [c.at(1, 1), s0 > 100 ? 126 : 80]]), j = ramp(c.t, c.at(2) - .1, c.at(2) + 1.1, E.io)
        return <Cam c={c} path={[[0, 800, 450, 1.01], [c.at(2) - .1, 800, 450, 1.01], [c.at(2) + 1, 800, 420, 1.16]]}><Wall c={c} s={s} join={j} /><Names s={s} o={1 - j * 2} />
          {c.t > c.at(2) - .3 && <><Actor c={c} who="aman" pose="shock" x={[[c.at(2) - .3, -150], [c.at(2) + .5, 330, E.out]]} y={1010} h={640} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={[[c.at(2) - .1, 1780], [c.at(2) + .7, 1290, E.out]]} y={1010} h={640} shadow={false} /></>}</Cam> },
    },
    {
      kind: 'guess', id: 'lost', min: 0, max: 20, step: .02, start: 10, auto: 6, truth: 5.24, show: '{} 元', bands: [{ max: 4.6, id: 'low' }, { max: 5.8, id: 'near' }, { max: 6.4, id: 'husan' }, { max: 20, id: 'high' }],
      lines: [{ who: 'laozhou', text: '一年后永远一样，今天就该一个价。丢的那块，该写多少？', style: 'posing the riddle' }],
      prompt: '两袋该是一个价。看跌写多少，两边才相等？',
      scene: c => { const v = +c.vars.lost, l = LEFT, r = S0 + v
        return <g><Tea dim={.1} soft={.5} /><Bag x={440} y={690} k={.98} a="看涨" b="存款" color={C.shiqing} /><Bag x={1160} y={690} k={.98} a="股票" b="看跌" color="#7c6a34" />
          <T x={440} y={160} size={56} halo>{`10 ＋ ${m2(PV)}`}</T><T x={1160} y={160} size={56} halo>{`100 ＋ ${m2(v)}`}</T><T x={800} y={360} size={120} halo color={C.zhusha}>{Math.abs(l - r) < .011 ? '＝' : '？'}</T></g> },
    },
    {
      kind: 'shot', id: 'solve', enter: 'fade', pad: .8, cues: [{ at: { line: 1, f: .85 }, sfx: 'stamp' }],
      lines: { by: 'lost', cases: {
        low: solve('少了点。右边那袋还轻着呢。'), near: solve('好眼力！可见胡三那六块不对。'), husan: solve('你也信了胡三？右边重了。'), high: solve('多啦。右边那袋重了。'),
      }, fallback: [] },
      scene: c => { const a = c.at(1, .02), b = c.at(1, .3), z = c.at(1, .72), k = ramp(c.t, z, z + .3, E.in)
        return <Cam c={c} path={[[0, 800, 452, 1.04], [c.at(1) - .2, 800, 452, 1.04], [c.at(1) + .5, 800, 450, 1]]}><Tea dim={.06} /><Beam /><Row c={c} miss={k > 0 ? 0 : 1} />{k > 0 && <Plate x={PX4[3]} y={212} name="看跌" price={m2(PUT)} k={1 + (1 - k) * .5} o={k} />}
          <Actor c={c} who="laozhou" pose={[[0, 'wait'], [a, 'abacus']]} x={1300} y={870} h={500} /><Actor c={c} who="aman" pose={[[0, 'think'], [z, 'shock'], [c.at(2), 'cheer']]} x={260} y={870} h={500} />
          <Fade c={c} from={a}><T x={800} y={470} size={56} halo>{`10 ＋ ${m2(PV)} ＝ ${m2(LEFT)}`}</T></Fade><Fade c={c} from={b}><T x={800} y={560} size={56} halo>{`${m2(LEFT)} − 100`}</T></Fade><g opacity={k}><T x={800} y={680} size={96} halo color={C.zhusha}>{`＝ ${m2(PUT)}`}</T></g></Cam> },
    },
    {
      kind: 'choose', id: 'trade', options: [{ id: 'right', text: '买左袋，卖右袋' }, { id: 'wrong', text: '买右袋，卖左袋' }], auto: 'right',
      lines: [{ who: 'husan', text: '我这牌子真写着六块！不信？照六块，可买可卖！', style: 'digging in' }],
      prompt: '牌子真写 6 元，照价可买可卖。你先动哪袋？',
      scene: c => { const v = String(c.vars.trade)
        return <g><Tea dim={.08} soft={.5} /><Bag x={360} y={690} k={.98} a="看涨" b="存款" color={C.shiqing} tag={`今天 ${m2(LEFT)}`} /><Bag x={840} y={690} k={.98} a="股票" b="看跌" color="#7c6a34" tag={`今天 ${m2(RIGHT)}`} />
          {v && ([[360, v === 'right'], [840, v !== 'right']] as const).map(([x, buy]) => <T key={x} x={x} y={290} size={84} halo color={buy ? C.shilv : C.zhusha}>{buy ? '买' : '卖'}</T>)}
          <Actor c={c} who="husan" pose="hype" x={1300} y={1110} h={850} shadow={false} /><T x={600} y={150} size={48} halo>一年后，两袋一模一样</T></g> },
    },
    {
      kind: 'shot', id: 'edge', enter: 'cut', pad: .8, cues: v => v.trade === 'right' ? [{ at: { line: 1, f: .5 }, sfx: 'coins' }] : [{ at: { line: 0, f: .7 }, sfx: 'drop' }],
      lines: { by: 'trade', cases: {
        right: [{ who: 'laozhou', text: '六块标贵了。股票加看跌，合起来就贵。卖贵的，买便宜的。', style: 'approving, brisk' }, { who: 'aman', text: '当场落七毛六！一年后两边一抵，两清！', style: 'thrilled' }, { who: 'husan', text: '别别别！不卖了！', style: 'panicking' }],
        wrong: [{ who: 'aman', text: '哎？我怎么倒贴了七毛六？', style: 'checking her purse' }, { who: 'laozhou', text: '标六块，贵了。股票加看跌，合起来就贵。你买了贵的，卖了便宜的。', style: 'patient, brisk' }, { who: 'husan', text: '多谢惠顾！', style: 'delighted bow' }],
      }, fallback: [] },
      scene: c => { const ok = c.vars.trade === 'right', a = ok ? c.at(0, .45) : .3, b = a + .6, z = ok ? c.at(1, .1) : c.at(0, .6), end = ok ? c.at(1, .5) : c.at(1, .75), got = ok ? RIGHT : LEFT, paid = ok ? LEFT : RIGHT
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.02], [c.at(2) + .5, 1080, 430, 1.25]]}><Tea dim={.08} />
          <path d="M470 90H1110V560H470Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" /><Fade c={c} from={a}><T x={516} y={180} size={46} anchor="start">{ok ? '卖右袋（贵）' : '卖左袋（便宜）'}</T><T x={1070} y={184} size={56} anchor="end" color={C.shilv}>{signed(got, 2)}</T></Fade><Fade c={c} from={b}><T x={516} y={276} size={46} anchor="start">{ok ? '买左袋（便宜）' : '买右袋（贵）'}</T><T x={1070} y={280} size={56} anchor="end" color={C.zhusha}>{signed(-paid, 2)}</T></Fade>
          <Stroke pts={[[510, 320], [790, 316], [1070, 320]]} w={6} p={ramp(c.t, z, z + .3)} /><g opacity={ramp(c.t, z + .2, z + .5)}><T x={516} y={416} size={52} anchor="start">当场</T><T x={1070} y={424} size={88} anchor="end" color={tone(got - paid)}>{signed(got - paid, 2)}</T></g><g opacity={ramp(c.t, end, end + .4)}><T x={790} y={516} size={42} color={C.shiqing}>一年后，两袋抵掉，两清</T></g>
          <Actor c={c} who="aman" pose={ok ? [[0, 'think'], [c.at(1) - .05, 'cheer']] : [[0, 'regret'], [c.at(1), 'think']]} x={270} y={870} h={600} />
          <Actor c={c} who="husan" pose={ok ? [[0, 'smug'], [c.at(1, .3), 'panic']] : [[0, 'smug'], [c.at(2) - .05, 'hype']]} x={1310} y={870} h={620} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.2, cues: [{ at: { line: 0, f: 1 }, sfx: 'whoosh' }, { at: { line: 1, f: 0, dt: -.2 }, sfx: 'wood' }, { at: { line: 1, f: .7 }, sfx: 'stamp' }],
      lines: [
        { who: 'husan', text: '什么破牌子，不要了！', style: 'flinging it away in a huff', rest: 1.1 },
        { who: 'laozhou', text: '回来得正好。改个字。', style: 'mild, already holding the brush' },
        { who: 'aman', text: '你早知道风会刮回来？', style: 'awed' },
        { who: 'laozhou', text: '我知道它该值多少。', style: 'twinkle' },
      ],
      scene: c => { const z = c.at(0, .85), land = c.at(1) - .15, f = ramp(c.t, z, land, E.io), k = ramp(c.t, c.at(1, .6), c.at(1, .8), E.in)
        return <Cam c={c} path={[[0, 1180, 480, 1.3], [z, 1180, 480, 1.3], [z + .5, 800, 450, 1.02], [land + .1, 800, 450, 1.02], [c.at(1, .5), 1120, 330, 1.42], [c.at(2) - .1, 1120, 330, 1.42], [c.at(2) + .7, 850, 450, 1.05]]}><Tea /><Beam /><Row c={c} miss={0} wind={ramp(c.t, z, z + .3) * (1 - ramp(c.t, land, land + .8))} />
          <Actor c={c} who="husan" pose={[[0, 'broke'], [z, 'panic']]} x={[[z + .4, 1330], [land - .1, 1950, E.in]]} y={860} h={530} face={c.t > z + .4 ? 'R' : 'L'} />
          {f >= 1 ? <Plate x={PX4[3]} y={212} name="看跌" price={k > .5 ? m2(PUT) : '6'} rot={sway(c.t, 6 * Math.exp(-(c.t - land)), 1)} /> : <Plate x={lerp(1150, PX4[3], f)} y={lerp(640, 212, f) - Math.sin(f * Math.PI) * 60} rot={f * 720} name="看跌" price="6" k={.8 + f * .2} cord={false} />}
          <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(2), 'wait'], [c.at(3) + .3, 'laugh']]} x={[[z + .6, 780], [land + .5, 1080, E.out]]} y={860} h={530} face="R" /><Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(2) - .05, 'shock']]} x={480} y={860} h={530} /></Cam> },
    },
  ],
}
function same(first: string) { return [{ who: 'aman' as const, text: first, style: 'surprised' }, { who: 'laozhou' as const, text: '两头再推推看。', style: 'daring her' }, { who: 'aman' as const, text: '叠起来……是同一个影子！', style: 'realising it' }] }
function solve(first: string) { return [{ who: 'laozhou' as const, text: first, style: 'amused' }, { who: 'laozhou' as const, text: '左边一百零五块二毛四，减掉股票一百，得五块二毛四。', style: 'brisk' }, { who: 'aman' as const, text: '牌子没看着，价钱出来了！', style: 'thrilled' }] }
export default film

import { Actor, Arrow, Backdrop, C, Cam, E, Fade, Prop, T, Tag, clamp, fmt, hash, lerp, propH, ramp, sway, track, type Film, type FrameCtx, type Line, type Pt } from '../../kit/index.ts'
import { Sea, Sun } from './_heng.tsx'

// 课文的数：借条 4%、6%，船 10%、20%，相关系数 0.1。后两样（茶园、米行）是片中自设，
// 相关系数取得高，掺进去只会让纸鸢落到弓的里侧，所以两样连成的弧仍是整片的左上缘
const RET = [4, 10, 5, 4.5], VOL = [6, 20, 14, 11], RHO = [[1, .1, .5, .6], [.1, 1, .5, .3], [.5, .5, 1, .4], [.6, .3, .4, 1]]
interface Mix { ret: number; vol: number; ship: number }
const mix = (w: number[]): Mix => ({ ship: w[1], ret: w.reduce((s, v, i) => s + v * RET[i], 0), vol: Math.sqrt(w.reduce((s, v, i) => s + w.reduce((q, u, j) => q + v * u * VOL[i] * VOL[j] * RHO[i][j], 0), 0)) })
const two = (ship: number) => mix([1 - ship, ship, 0, 0])
const LEFT = 24 / 412 // 最左点：船占约 5.8%
const SAME = two(.1165) // 和全放借条一样远（6.0），高出大半个点
const CLOUD = Array.from({ length: 44 }, (_, i) => { const e = [0, 1, 2, 3].map(j => (-Math.log(.03 + hash(i, j * 7 + 3) * .96)) ** 1.8 * (j > 1 ? 1.5 : 1)), s = e.reduce((a, b) => a + b, 0); return mix(e.map(v => v / s)) })

// 横：离岸多远＝颠多少；竖：飞多高＝赚多少
const X = (vol: number) => 300 + (vol - 4) * 71, Y = (ret: number) => 640 - (ret - 3.2) * 73 // 岸边不是零，尺上标着数
const at = (m: Mix): Pt => [X(m.vol), Y(m.ret)]
const HAND: Pt = [262, 556]
const mixColor = (ship: number) => ship < .5 ? `color-mix(in srgb, ${C.zhusha} ${ship * 200}%, ${C.shiqing})` : C.zhusha

/** 沙燕纸鸢 */
function Kite({ x, y, s = 1, color, t = 0, seed = 0, o = 1, glow }: { x: number; y: number; s?: number; color: string; t?: number; seed?: number; o?: number; glow?: boolean }) {
  const a = sway(t, 5, 2.4 + hash(seed, 2), hash(seed, 1)), b = sway(t, 5, 3.1, hash(seed, 3))
  return <g transform={`translate(${x} ${y + b * s * .6}) rotate(${a}) scale(${s})`} opacity={o}>
    {glow && <circle r="66" fill={C.nijin} opacity=".4" />}
    {[-1, 1].map(k => <path key={k} d={`M${k * 8} 26Q${k * 14 + sway(t, 8, 1.3, .2)} 66 ${k * 26 + sway(t, 14, 1.3)} 104`} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" />)}
    <path d="M0 -30Q14 -22 13 -8Q42 -30 66 -16Q54 14 14 12L24 46L0 28L-24 46L-14 12Q-54 14 -66 -16Q-42 -30 -13 -8Q-14 -22 0 -30Z" fill={color} stroke={C.mo} strokeWidth="5" strokeLinejoin="round" />
    <path d="M-52 -10Q-34 -14 -18 0M52 -10Q34 -14 18 0M-8 6H8M-7 15H7" stroke={C.juanLight} strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="-5" cy="-17" r="3" fill={C.juanLight} /><circle cx="5" cy="-17" r="3" fill={C.juanLight} /></g>
}
const Line1 = ({ a, b, o = .6, w = 2.5 }: { a: Pt; b: Pt; o?: number; w?: number }) => <path d={`M${a[0]} ${a[1]}Q${lerp(a[0], b[0], .55)} ${lerp(a[1], b[1], .4) + Math.abs(b[0] - a[0]) * .09} ${b[0]} ${b[1]}`} fill="none" stroke={C.mo} strokeWidth={w} opacity={o} />
const Fly = ({ m, t, s = .62, seed = 0, o = 1, line = .5, color, hand = HAND, glow }: { m: Mix; t: number; s?: number; seed?: number; o?: number; line?: number; color?: string; hand?: Pt; glow?: boolean }) => { const [x, y] = at(m); return <g opacity={o}><Line1 a={hand} b={[x, y + 12]} o={line} /><Kite x={x} y={y} s={s} color={color ?? mixColor(m.ship)} t={t} seed={seed} glow={glow} /></g> }

/** 白天的江边：左边是岸，右边是水，水上量着离岸多远 */
function Shore({ c, ruler = 1, soft = 0 }: { c: FrameCtx; ruler?: number; soft?: number }) {
  return <g><Backdrop set="river" soft={soft} /><Sun x={1490} y={84} r={34} t={c.t} o={.9} /><Sea id="ef-sea" surf={x => 672 + Math.sin(x / 140 + c.t) * 4} t={c.t} y={672} o={.86} lines={2} />
    <path d="M-300 636H190Q270 640 300 676Q322 760 296 1200H-300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" /><path d="M-300 636H190Q270 640 300 676" stroke="#6f9a72" strokeWidth="13" fill="none" />
    {ruler > 0 && <g opacity={ruler}><path d={`M300 708H${X(20.6)}`} stroke={C.juanLight} strokeWidth="4" />{[5, 10, 15, 20].map(v => <g key={v}><path d={`M${X(v)} 700v16`} stroke={C.juanLight} strokeWidth="4" /><T x={X(v)} y={696} size={34} color={C.juanLight}>{v}</T></g>)}<T x={1512} y={720} size={38} color={C.juanLight}>颠</T></g>}</g>
}
const arc = (a: number, b: number, n = 40): Pt[] => Array.from({ length: n + 1 }, (_, i) => at(two(lerp(a, b, i / n))))
const Arc = ({ a = 0, b = 1, p = 1, color = C.zhusha, w = 10 }: { a?: number; b?: number; p?: number; color?: string; w?: number }) => p > 0 ? <path d={'M' + arc(a, lerp(a, b, p)).map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" /> : null

// 凑近看最左头那一小段：横向放大
const X2 = (vol: number) => 330 + (vol - 5.8) * 800, Y2 = (ret: number) => 600 - (ret - 4) * 330

const PICK: Record<string, { who: 'qianpo' | 'aman' | 'azhou'; m: Mix; name: string }> = { qianpo: { who: 'qianpo', m: SAME, name: '钱婆婆' }, aman: { who: 'aman', m: two(.2), name: '阿满' }, azhou: { who: 'azhou', m: two(.8), name: '阿舟' } }
const STEP = 5

const film: Film = {
  id: 'efficient-frontier', title: '放纸鸢', music: 'you',
  logline: '钱婆婆自称全城最稳。阿满说，掺一点最颠的，还能更稳。',
  poster: { beat: 'steady', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'steady', enter: 'cut', cues: [{ at: .1, sfx: 'whoosh', gain: .6 }],
      lines: [
        { who: 'qianpo', text: '满城的纸鸢，就数我这只稳。全放借条，一厘不冒险。', style: 'smug' },
        { who: 'aman', text: '婆婆，您挪一点去跑船，更稳。', style: 'earnest' },
        { who: 'qianpo', text: '跑船？那东西一颠二十个点！你想害我？', style: 'offended' },
      ],
      scene: c => { const kx = 1130 + sway(c.t, 14, 4), ky = 200 + sway(c.t, 8, 3); return <Cam c={c} path={[[0, 760, 400, 1.08], [c.at(1), 720, 460, 1.06], [c.at(2), 640, 470, 1.13]]}><Shore c={c} ruler={0} />
        <Line1 a={[388, 566]} b={[kx, ky + 26]} w={4} o={.8} /><Kite x={kx} y={ky} s={1.7} color={C.shiqing} t={c.t} />
        <path d="M-300 846Q300 826 760 850T1900 836V1200H-300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" />
        <Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(2), 'stern']]} x={330} y={880} h={560} face="R" /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point'], [c.at(2), 'shock']]} x={[[0, 1750], [c.at(1), 760, E.out]]} y={886} h={600} face="L" />
      </Cam> },
    },
    {
      kind: 'shot', id: 'rules', enter: 'fade', cues: [{ at: { line: 1 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'azhou', text: '飞得高，赚得多。飘得远，颠得凶。', style: 'explaining the game' },
        { who: 'azhou', text: '借条在这儿，低，近。船在那儿，高，可远着呢。', style: 'pointing' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .05), c.at(0, .4)), b = ramp(c.t, c.at(0, .5), c.at(0, .85)), q = ramp(c.t, c.at(1, .4), c.at(1, .75)), k = ramp(c.t, c.at(1), c.at(1, .25)), S = two(1), B = two(0); return <g><Shore c={c} ruler={b} />
        <g opacity={1 - k * .7}><Arrow from={[420, 600]} to={[420, 170]} p={a} color={C.shilv} w={9} bend={0} /><T x={470} y={210} size={46} anchor="start" halo color={C.shilv} o={a}>赚得多</T><Arrow from={[420, 600]} to={[1330, 600]} p={b} color={C.zhusha} w={9} bend={0} /><T x={1230} y={566} size={46} halo color={C.zhusha} o={b}>颠得凶</T></g>
        <Fly m={B} t={c.t} s={.95} o={k} /><g opacity={k}><T x={X(6) + 90} y={Y(4) + 10} size={42} anchor="start" halo color={C.shiqing}>借条 4%</T></g>
        <Fly m={{ ...S, vol: lerp(6.6, 20, q), ret: lerp(4, 10, q) }} t={c.t} s={.95} o={clamp(q * 5)} color={C.zhusha} seed={3} /><g opacity={ramp(q, .9, 1)}><T x={X(20)} y={Y(10) + 150} size={42} halo color={C.zhusha}>船 10%</T></g>
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1), 'look']]} x={165} y={800} h={560} /></g> },
    },
    {
      kind: 'choose', id: 'bet', auto: 'bond', enter: 'cut',
      lines: [{ who: 'qianpo', text: '来，都押一注。哪种配法，最稳？', style: 'challenging' }],
      prompt: '钱怎么放，颠得最少？',
      options: [{ id: 'bond', text: '全放借条' }, { id: 'bit', text: '挪一点跑船' }, { id: 'half', text: '一半一半' }],
      scene: c => { const v = c.vars.bet; return <g><Backdrop set="river" soft={1} /><Actor c={c} who="qianpo" pose="weigh" x={1370} y={1190} h={880} shadow={false} />
        {([['bond', 0, '全借条', 230], ['bit', .06, '船 6%', 580], ['half', .5, '船 50%', 930]] as const).map(([id, w, name, x], i) => <g key={id} opacity={!v || v === id ? 1 : .4}><Kite x={x + 40} y={v === id ? 250 : 280} s={2} color={mixColor(w)} t={c.t} seed={i} glow={v === id} /><rect x={x - 90} y={560} width="260" height="34" fill={C.shiqing} stroke={C.mo} strokeWidth="4" /><rect x={x - 90 + 260 * (1 - w)} y={560} width={260 * w} height="34" fill={C.zhusha} stroke={w ? C.mo : 'none'} strokeWidth="4" /><T x={x + 40} y={650} size={46} halo>{name}</T></g>)}
      </g> },
    },
    {
      kind: 'shot', id: 'closer', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .1 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .85 }, sfx: 'pluck' }],
      lines: { by: 'bet', cases: {
        bond: near('全放借条，颠六个点。'), bit: near('有眼力。先看婆婆的，颠六个点。'), half: near('一半一半，颠到十个多点。婆婆的，六个点。'),
      }, fallback: near('全放借条，颠六个点。') },
      scene: c => { const q = ramp(c.t, c.at(1, .1), c.at(1, .55)), w = .06 * q, m = two(w), B = two(0), h: Pt = [-120, 760], x = X2(m.vol), y = Y2(m.ret), half = c.vars.bet === 'half'; return <g><Backdrop set="river" soft={.8} /><Sun x={1490} y={84} r={34} t={c.t} o={.9} />
        <path d={`M${X2(6)} 130V640`} stroke={C.shiqing} strokeWidth="5" strokeDasharray="14 12" /><T x={X2(6) + 20} y={150} size={44} anchor="start" halo color={C.shiqing}>颠 6.0</T>
        <Line1 a={h} b={[X2(6), Y2(4)]} /><Kite x={X2(6)} y={Y2(4)} s={1.35} color={C.shiqing} t={c.t} o={q > 0 ? .5 : 1} />
        {q > 0 && <><Line1 a={h} b={[x, y]} /><Kite x={x} y={y} s={1.35} color={mixColor(.12)} t={c.t} seed={2} glow={q > .98} /></>}
        <g opacity={ramp(q, .9, 1)}><path d={`M${x} 130V640`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="14 12" /><T x={x - 20} y={150} size={44} anchor="end" halo color={C.zhusha}>颠 5.9</T></g>
        <T x={X2(6) + 120} y={Y2(4) + 16} size={44} anchor="start" halo color={C.shiqing}>{`赚 ${fmt(B.ret, 1)}`}</T><T x={X2(6) + 60} y={Y2(4.36) + 16} size={44} anchor="start" halo color={C.zhusha} o={ramp(q, .9, 1)}>赚 4.4</T>
        {half && <Fade c={c} to={c.at(1)}><Arrow from={[860, 250]} to={[1110, 160]} p={ramp(c.t, .4, 1)} color={C.zhusha} /><T x={830} y={330} size={42} halo color={C.zhusha}>一半一半，在十点七</T></Fade>}
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point'], [c.at(2), 'proud']]} x={1060} y={1180} h={800} face="L" shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(2), 'stern']]} x={1390} y={1200} h={820} shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', cues: [{ at: { line: 1 }, sfx: 'water', gain: .4 }],
      lines: [
        { who: 'azhou', text: '借条难受的日子，船未必难受。掺一点，正好垫一垫。', style: 'reasoning aloud' },
        { who: 'azhou', text: '船多了，就听船的了。', style: 'laughing' },
      ],
      scene: c => { const q = ramp(c.t, c.at(1) - .1, c.at(1, .5)), wave = (i: number, x: number) => i ? Math.sin(x / 61 + 1.9 - c.t * 1.2) : Math.sin(x / 88 - c.t * .9), w = lerp(.06, .7, q), row = (y: number, f: (x: number) => number, col: string, sw: number) => <path d={'M' + Array.from({ length: 84 }, (_, i) => { const x = 330 + i * 9; return `${x} ${(y - f(x)).toFixed(1)}` }).join('L')} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />; return <g><Backdrop set="silk" />
        <T x={210} y={186} size={46} color={C.shiqing}>借条</T>{row(170, x => wave(0, x) * 24, C.shiqing, 8)}<T x={210} y={386} size={46} color={C.zhusha}>船</T>{row(370, x => wave(1, x) * 80, C.zhusha, 8)}
        <T x={210} y={606} size={46}>合起来</T>{row(590, x => wave(0, x) * 24 * (1 - w) + wave(1, x) * 80 * w, mixColor(w), 11)}<path d="M330 590H1080" stroke={C.mo} strokeWidth="3" strokeDasharray="10 10" opacity=".5" />
        <rect x={330} y={690} width="746" height="34" fill={C.shiqing} stroke={C.mo} strokeWidth="4" /><rect x={330 + 746 * (1 - w)} y={690} width={746 * w} height="34" fill={C.zhusha} stroke={C.mo} strokeWidth="4" />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1), 'oops']]} x={1330} y={1180} h={880} face="L" shadow={false} />
      </g> },
    },
    {
      kind: 'dial', id: 'ship', enter: 'fade', min: 0, max: 100, step: STEP, start: 0, auto: 100, show: '{}%', bands: [{ max: 45, id: 'few' }, { max: 100, id: 'many' }],
      lines: [{ who: 'aman', text: '船的份额，你一格一格往上加。加一格，放一只。', style: 'excited' }],
      prompt: '船占多少？每一格放一只纸鸢',
      scene: c => { const v = +c.vars.ship, n = Math.floor(v / STEP + 1e-6), m = two(v / 100); return <g><Shore c={c} />
        {Array.from({ length: n + 1 }, (_, i) => <Fly key={i} m={two(i * STEP / 100)} t={c.t} seed={i} s={i === n ? .95 : .6} line={i === n ? .8 : .28} glow={i === n} />)}
        <T x={360} y={110} size={48} anchor="start" halo color={C.shilv}>{`赚 ${fmt(m.ret, 1)}%`}</T><T x={640} y={110} size={48} anchor="start" halo color={C.zhusha}>{`颠 ${fmt(m.vol, 1)}%`}</T>
        <Actor c={c} who="aman" pose="point" x={170} y={800} h={500} face="R" /></g> },
    },
    {
      kind: 'shot', id: 'bow', enter: 'cut', pad: .8, cues: [{ at: .2, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .1 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '再加上茶园、米行，乱配！全放上去！', style: 'gleeful' },
        { who: 'narrator', text: '几十只乱飞，没有一只越得过这道边。一样远，它最高。一样高，它最近。' },
        { who: 'laozhou', text: '这张弓的上半截，叫有效前沿。', style: 'naming it' },
      ],
      scene: c => { const p = ramp(c.t, c.at(1, .02), c.at(1, .3)), h = ramp(c.t, c.at(2), c.at(2, .4)); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1, .5), 860, 410, 1.06]]}><Shore c={c} />
        <path d={`M${at(two(0)).join(' ')}L${at(two(1)).join(' ')}`} stroke={C.juanLight} strokeWidth="6" strokeDasharray="4 13" strokeLinecap="round" opacity={ramp(c.t, c.at(1, .3), c.at(1, .5))} />
        <Arc a={0} b={LEFT} p={h > 0 ? 1 : ramp(p, 0, .1)} color={C.zhe} w={12} /><Arc a={LEFT} b={1} p={h > 0 ? 1 : ramp(p, .1, 1)} w={22} color="#e9b949" /><Arc a={LEFT} b={1} p={h} w={22} />
        {CLOUD.map((m, i) => { const t0 = .15 + i * (c.at(1) / 52), q = ramp(c.t, t0, t0 + .6, E.out); return q > 0 && <Fly key={'c' + i} m={{ ...m, vol: lerp(4.4, m.vol, q), ret: lerp(3.4, m.ret, q) }} t={c.t} seed={i + 40} s={.5} line={.13} color={['#c79a45', '#6f9a72', '#8a6c9c'][i % 3]} o={1 - p * .35} /> })}
        {Array.from({ length: 21 }, (_, i) => <Fly key={i} m={two(i * STEP / 100)} t={c.t} seed={i} s={.5} line={.16} />)}
        <Fade c={c} from={c.at(2)}><Tag x={X(9.4)} y={Y(8.6)} color={C.zhusha}>有效前沿</Tag></Fade>
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'shock']]} x={170} y={800} h={500} face="R" /></Cam> },
    },
    {
      kind: 'choose', id: 'who', auto: 'qianpo', enter: 'fade',
      lines: [{ who: 'laozhou', text: '哪只最好？得看给谁。你替一个人挑。', style: 'inviting' }],
      prompt: '替谁挑一只？',
      options: [{ id: 'qianpo', text: '钱婆婆' }, { id: 'aman', text: '阿满' }, { id: 'azhou', text: '阿舟' }],
      scene: c => { const v = c.vars.who; return <g><Backdrop set="river" soft={1} />{([['qianpo', 'weigh', 340, 760], ['aman', 'think', 800, 830], ['azhou', 'look', 1260, 850]] as const).map(([id, pose, x, h]) => <Actor key={id} c={c} who={id} pose={pose as never} x={x} y={v === id ? 1060 : 1100} h={h} o={!v || v === id ? 1 : .45} shadow={false} />)}</g> },
    },
    {
      kind: 'shot', id: 'pick', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .1 }, sfx: 'pluck' }],
      lines: { by: 'who', cases: {
        qianpo: [{ who: 'qianpo', text: '我就要我原来那只！别的不看。', style: 'stubborn' }, { who: 'aman', text: '您抬头。一样远，还有只更高的。', style: 'gentle' }, ...fit()],
        aman: [{ who: 'aman', text: '我要这只。赚五个二，颠六个半，我睡得着。', style: 'content' }, ...fit()],
        azhou: [{ who: 'azhou', text: '我要远的！颠十六个点，浪里长大的，怕什么。', style: 'bold laugh' }, ...fit()],
      }, fallback: fit() },
      scene: c => { const p = PICK[c.vars.who] ?? PICK.qianpo, old = c.vars.who === 'qianpo', q = old ? ramp(c.t, c.at(1, .3), c.at(1, .8)) : ramp(c.t, .3, 1), [x, y] = at(p.m), far = p.who === 'azhou'; return <Cam c={c} path={[[0, 800, 450, 1], [1.2, far ? 860 : old ? 520 : 700, old ? 500 : 440, far ? 1.05 : old ? 1.65 : 1.3]]}><Shore c={c} ruler={far ? 1 : 0} />
        <Arc a={LEFT} b={1} w={20} color="#e9b949" />{Array.from({ length: 21 }, (_, i) => <Fly key={i} m={two(i * STEP / 100)} t={c.t} seed={i} s={.42} line={.1} o={.5} />)}
        {old && <Fly m={two(0)} t={c.t} s={.5} color={C.shiqing} glow={q < .1} />}{old && q > 0 && <Arrow from={[X(6) - 62, Y(4) + 8]} to={[X(6) - 62, Y(4.7) - 8]} p={q} color={C.zhusha} w={8} bend={0} />}
        {q > 0 && <Fly m={p.m} t={c.t} s={old ? .55 : .95} color={C.zhusha} o={q} glow line={.9} seed={5} />}
        <T x={x + 90} y={y - 6} size={44} anchor="start" halo color={C.zhusha} o={q}>{`赚 ${fmt(p.m.ret, 1)}　颠 ${fmt(p.m.vol, 1)}`}</T>{old && <T x={X(6) + 90} y={Y(4) + 40} size={40} anchor="start" halo color={C.shiqing}>赚 4.0　颠 6.0</T>}
        <Actor c={c} who={p.who} pose={(old ? [[0, 'stern'], [c.at(1, .5), 'weigh']] : p.who === 'aman' ? [[0, 'point'], [c.at(1), 'proud']] : [[0, 'hail'], [c.at(1), 'muse']]) as never} x={old || p.who === 'aman' ? 290 : 170} y={800} h={old ? 400 : 480} face="R" />
      </Cam> },
    },
    {
      kind: 'shot', id: 'home', enter: 'fade', pad: 1.9, cues: [{ at: .4, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'aman', text: '婆婆，您那只，怎么挪窝了？', style: 'teasing' },
        { who: 'qianpo', text: '……风吹的。', style: 'deadpan, caught out' },
      ],
      scene: c => { const p = PICK[c.vars.who] ?? PICK.qianpo, w = 1180, bx = 1030, by = 742, u = c.t / c.dur, x = lerp(560, 1240, u), h = propH('bridge', w), deck = by - h * .36 - Math.sin(clamp((x - (bx - w / 2)) / w) * Math.PI) * h * .33, mine = p.who === 'qianpo', kx = x + 150 + sway(c.t, 10, 3), ky = 120 + sway(c.t, 8, 2.4), q = mine ? 1 : ramp(c.t, .3, c.at(0, .8)), qx = 640 - q * 70, qy = 210 - q * 70
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur, 780, 440, 1.04]]}><Backdrop set="river" /><Sun x={1490} y={84} r={34} t={c.t} o={.9} />
          <Line1 a={[x + 60, deck - 170]} b={[kx, ky]} w={4} o={.85} /><Kite x={kx} y={ky} s={1.35} color={C.zhusha} t={c.t} seed={5} />
          <g transform={`rotate(${Math.sin(c.t * 7) * 1.4} ${x} ${deck})`}><Actor c={c} who={p.who} pose={(p.who === 'qianpo' ? 'giggle' : p.who === 'aman' ? 'proud' : 'look') as never} x={x} y={deck + 40} h={300} face="R" shadow={false} /></g>
          <Prop name="bridge" x={bx} y={by} w={w} shadow={false} /><Sea id="ef-home" surf={x => 700 + Math.sin(x / 140 + c.t) * 4} t={c.t} y={700} o={.9} />
          <path d="M-300 800Q100 780 420 806Q640 830 760 1200H-300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" />
          {!mine && <><Line1 a={[372, 640]} b={[qx, qy + 20]} w={4} o={.85} /><Kite x={qx} y={qy} s={1.15} color={C.shiqing} t={c.t} seed={8} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(0, .5), 'giggle'], [c.at(1) - .1, 'stern']]} x={320} y={880} h={440} face={c.t > c.at(1) - .1 ? 'L' : 'R'} /></>}
          {p.who !== 'aman' && <Actor c={c} who="aman" pose="think" x={mine ? 250 : 130} y={886} h={470} face="R" />}
        </Cam> },
    },
  ],
}
function near(first: string): Line[] { return [{ who: 'azhou', text: first, style: 'announcing' }, { who: 'aman', text: '挪百分之六去跑船，往左，往上。看，更近了，还更高！', style: 'delighted' }, { who: 'qianpo', text: '……这风不对。', style: 'grudging' }] }
function fit(): Line[] { return [{ who: 'laozhou', text: '弓上这些，没有哪只最好，只看你颠得起多少。', style: 'even' }] }
export default film

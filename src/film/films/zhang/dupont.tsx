import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Prop, Ring, T, Tag, clamp, hash, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rain } from './_parts.tsx'

// 课文三家：净利率 % × 总资产周转 × 权益乘数，都是 28.5%
interface Firm { id: string; name: string; m: number; t: number; e: number }
const OIL: Firm = { id: 'oil', name: '油纸伞坊', m: 19, t: 1, e: 1.5 }, SHOP: Firm = { id: 'stall', name: '批发档口', m: 1.9, t: 5, e: 3 }, MAN: Firm = { id: 'man', name: '满记', m: 7.5, t: 2, e: 1.9 }
const FIRMS = [OIL, MAN, SHOP], roe = (f: Firm) => f.m * f.t * f.e
// 高、长、深各一个颜色，全片不变
const RED = '#cf4330', BLUE = '#2f86b8', GREEN = '#3f9a6b', WATER = '#58b5c4'
const H = 21, L = 78, D = 63, DX = .66, DY = -.42 // 一个百分点、一圈、一倍各是多少像素；体积因此正好和 ROE 成正比
// 另举一例：家当 100，利率 5%；好年家当挣 15，坏年挣 2（课文例题）
const good = (d: number) => (15 - .05 * d) / (100 - d) * 100, bad = (d: number) => (2 - .05 * d) / (100 - d) * 100

/** 一只箱子，(x,y) 是正面的左下角。m、t、e 给三边，fill 0..1 是水位；ghost 画虚线的原样 */
function Box({ x, y, m, t, e, k = 1, fill = 0, ghost, hot = 0, open = 1 }: { x: number; y: number; m: number; t: number; e: number; k?: number; fill?: number; ghost?: boolean; /** 突出哪一边：1 高 2 长 3 深 */ hot?: number; open?: number }) {
  const id = useId(), h = Math.max(2, m * H * k * open), w = t * L * k, dx = e * D * DX * k, dy = e * D * DY * k, wy = y - h * clamp(fill), poly = (...p: number[][]) => p.map(q => q.join(',')).join(' ')
  const edge = (a: number[], b: number[], c: string, n: number, back = false) => <path d={`M${a.join(' ')}L${b.join(' ')}`} stroke={ghost ? '#f3dfae' : c} strokeWidth={ghost ? 4 : hot === n ? 17 : 11} strokeLinecap="round" strokeDasharray={ghost ? '12 11' : undefined} opacity={ghost ? .75 : back ? .55 : 1} />
  const A = [x, y], B = [x + w, y], P = [x + dx, y + dy], Q = [x + w + dx, y + dy], up = (p: number[]) => [p[0], p[1] - h]
  return <g>{!ghost && <><polygon points={poly(A, B, Q, P)} fill="#2a1409" opacity=".8" /><polygon points={poly(A, P, up(P), up(A))} fill="#5a321c" opacity=".55" /><polygon points={poly(P, Q, up(Q), up(P))} fill="#3d2113" opacity=".6" /></>}
    {edge(P, up(P), RED, 1, true)}{edge(P, Q, BLUE, 2, true)}{edge(A, P, GREEN, 3, true)}
    {fill > 0 && !ghost && <><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER} /><stop offset="1" stopColor="#1f6a80" /></linearGradient><polygon points={poly([x, wy], [x + w, wy], [x + w + dx, wy + dy], [x + dx, wy + dy])} fill="#9adbe0" opacity=".9" /><rect x={x} y={wy} width={w} height={y - wy} fill={`url(#${id})`} opacity=".82" /><polygon points={poly([x + w, wy], [x + w + dx, wy + dy], Q, B)} fill="#1f6a80" opacity=".85" /></>}
    {edge(Q, up(Q), RED, 1)}{edge(up(P), up(Q), BLUE, 2)}{edge(up(A), up(P), GREEN, 3)}{edge(B, Q, GREEN, 3)}{edge(up(B), up(Q), GREEN, 3)}{edge(A, B, BLUE, 2)}{edge(up(A), up(B), BLUE, 2)}{edge(A, up(A), RED, 1)}{edge(B, up(B), RED, 1)}</g>
}
const POS: Record<string, [number, number]> = { oil: [224, 610], man: [600, 610], stall: [1000, 610] }
const mid = (f: Firm) => POS[f.id][0] + (f.t * L + f.e * D * DX) / 2
/** 水从坛子里倒进来 */
const Pour = ({ c, x, y, to, p, seed = 0 }: { c: FrameCtx; x: number; y: number; to: number; p: number; seed?: number }) => p <= 0 || p >= 1 ? null : <g><Prop name="jar" x={x + 60} y={y + 20} w={130} rot={-74 + sway(c.t, 2, .6, seed)} /><path d={`M${x - 8} ${y - 8}Q${x - 26} ${y + 30} ${x - 24} ${to}`} stroke={WATER} strokeWidth={15 + sway(c.t, 2, .2)} fill="none" strokeLinecap="round" opacity=".92" /></g>
const Tea = ({ c, dim = .5, children }: { c: FrameCtx; dim?: number; children?: ReactNode }) => <g><Backdrop set="tea" soft={.9} dim={dim} shade="#0d1a22" /><path d="M-40 640H1640V980H-40Z" fill="#4a2817" /><path d="M-40 640H1640V664H-40Z" fill="#6f4327" /><path d={`M0 ${720}H1600M0 ${790}H1600`} stroke="#2b160b" strokeWidth="4" opacity=".6" />{children}</g>
const Card = ({ f, y = 712, show = 3, x = mid(f) }: { f: Firm; y?: number; show?: number; x?: number }) => <g><rect x={x - 196} y={y - 44} width="392" height="62" fill="#f0e0b8" stroke={C.zhe} strokeWidth="3" /><T x={x - 122} y={y} size={42} color={RED}>{`${f.m}%`}</T>{show > 1 && <><T x={x - 48} y={y} size={36}>×</T><T x={x + 8} y={y} size={42} color={BLUE}>{f.t.toFixed(1)}</T></>}{show > 2 && <><T x={x + 66} y={y} size={36}>×</T><T x={x + 128} y={y} size={42} color={GREEN}>{f.e.toFixed(1)}</T></>}</g>
const bossOf = (c: FrameCtx) => FIRMS.find(f => f.id === c.vars.boss) ?? MAN

const film: Film = {
  id: 'dupont', title: '三只箱子', music: 'xing',
  logline: '三位掌柜比谁赚得多，比来比去，一模一样。老周抬来三只模样不同的箱子。',
  poster: { beat: 'boxes', t: 12.4 },
  beats: [
    {
      kind: 'shot', id: 'brag', enter: 'cut', cues: [{ at: { line: 2, f: 1 }, sfx: 'wood' }],
      lines: [
        { who: 'husan', text: '批发档口，家当一年转五圈！谁比得过？', style: 'boasting over tea, crisp, clearly articulated' },
        { who: 'qianpo', text: '油纸伞坊，卖一百，净赚十九。', style: 'sweetly competitive' },
        { who: 'aman', text: '我们满记……样样都沾一点？', style: 'trying to join in' },
        { who: 'laozhou', text: '别争。一百块本钱，三家都挣二十八块五。', style: 'dry' },
      ],
      scene: c => { const t = [0, c.at(1), c.at(2), c.at(3)]
        return <Cam c={c} path={[[0, 1130, 430, 1.4], [t[1] - .1, 1130, 430, 1.42], [t[1] + .4, 480, 440, 1.4], [t[2] - .1, 480, 440, 1.42], [t[2] + .4, 800, 440, 1.3], [t[3] - .1, 800, 440, 1.32], [t[3] + .5, 800, 450, 1]]}><Backdrop set="tea" dim={.08} />
          <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [t[3] - .1, 'wait']]} x={1390} y={830} h={560} /><Actor c={c} who="husan" pose={[[0, 'hype'], [t[1], 'smug'], [t[3] + .8, 'panic']]} x={1090} y={840} h={590} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [t[2] - .1, 'doubt'], [t[3] + .8, 'shock']]} x={780} y={846} h={570} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [t[1] - .1, 'giggle'], [t[3] + .8, 'stern']]} x={400} y={846} h={570} face="R" />
          {c.t > c.at(3, .55) && FIRMS.map((f, i) => <g key={f.id} opacity={ramp(c.t, c.at(3, .55) + i * .16, c.at(3, .55) + i * .16 + .25)}><Tag x={[400, 780, 1090][i]} y={150} size={40}>{f.name}</Tag><BigNum v={28.5} x={[400, 780, 1090][i]} y={228} size={66} fmt={n => n.toFixed(1)} unit="%" color={C.zhusha} /></g>)}
        </Cam> },
    },
    {
      kind: 'shot', id: 'boxes', enter: 'cut', pad: 1.1, cues: [{ at: .3, sfx: 'wood' }, { at: .55, sfx: 'wood' }, { at: .8, sfx: 'wood' }],
      lines: [
        { who: 'husan', text: '平手？那还比什么！', style: 'let down' },
        { who: 'laozhou', text: '比模样。箱子多高，看卖一百块净赚几块。', style: 'unveiling a riddle' },
        { who: 'laozhou', text: '多长，看家当一年转几圈。多深，看家当是本钱的几倍。', style: 'continuing, crisp' },
      ],
      scene: c => { const h1 = c.at(1, .35), h2 = c.at(2), h3 = c.at(2, .5), hot = c.t > h3 ? 3 : c.t > h2 ? 2 : c.t > h1 ? 1 : 0
        return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Tea c={c}>
          {FIRMS.map((f, i) => { const q = ramp(c.t, .1 + i * .25, .5 + i * .25, E.drop); return <g key={f.id} transform={`translate(0 ${(1 - q) * -700})`}><Box x={POS[f.id][0]} y={POS[f.id][1]} {...f} hot={hot} /></g> })}
          {FIRMS.map(f => <g key={f.id}><Tag x={mid(f)} y={(f.id === 'oil' ? 130 : f.id === 'man' ? 350 : 440)} size={42}>{f.name}</Tag>{hot > 0 && <Card f={f} show={hot} />}</g>)}
          {hot > 0 && <g>{[['高 赚得厚', RED, h1], ['长 转得快', BLUE, h2], ['深 借得多', GREEN, h3]].map(([s, col, at], i) => c.t > +at && <g key={i} opacity={ramp(c.t, +at, +at + .3)}><rect x={740 + i * 270} y={96} width="244" height="74" rx="6" fill={String(col)} /><T x={862 + i * 270} y={148} size={44} color="#fff6dc">{String(s)}</T></g>)}</g>}
        </Tea></Cam> },
    },
    {
      kind: 'shot', id: 'pour', enter: 'cut', pad: 2.3, cues: [{ at: { line: 0, f: .6 }, sfx: 'water', gain: .9 }],
      lines: [
        { who: 'laozhou', text: '倒水，看谁装得多。', style: 'challenge', rest: 2.6 },
        { who: 'aman', text: '模样差这么远，装的……一样多？！', style: 'amazed' },
        { who: 'laozhou', text: '三边一乘，都是二十八块五。', style: 'satisfied' },
      ],
      scene: c => { const a = c.at(0, .5), b = c.at(1) - .1, p = ramp(c.t, a, b, E.lin)
        return <Cam c={c} path={[[0, 800, 450, 1], [b, 800, 450, 1], [c.at(1, .5), 780, 460, 1.06], [c.dur, 800, 450, 1]]}><Tea c={c}>
          {FIRMS.map((f, i) => { const [x, y] = POS[f.id], cx = x + f.t * L / 2 + f.e * D * DX / 2, top = y - f.m * H; return <g key={f.id}><Box x={x} y={y} {...f} fill={p} /><Pour c={c} x={cx + 24} y={top - 120} to={y - f.m * H * p - 12} p={p} seed={i} />
            {p > 0 && <BigNum v={28.5 * p} x={f.id === 'oil' ? 460 : cx} y={f.id === 'oil' ? 330 : top - (p < 1 ? 190 : 90)} size={74} fmt={n => n.toFixed(1)} />}<Card f={f} /></g> })}
          {c.t > c.at(2, .4) && FIRMS.map(f => <T key={f.id} x={mid(f)} y={776} size={44} halo color={C.zhusha}>{`= ${roe(f).toFixed(1)}%`}</T>)}
        </Tea></Cam> },
    },
    {
      kind: 'choose', id: 'boss', auto: 'stall',
      lines: [{ who: 'narrator', text: '天要变了。三只箱子，你挑哪只当家？' }],
      prompt: '风浪要来，你当哪一家的掌柜？',
      options: [{ id: 'oil', text: '油纸伞坊：赚得厚' }, { id: 'stall', text: '批发档口：转得快' }, { id: 'man', text: '满记：样样沾点' }],
      scene: c => <Tea c={c} dim={.62}>{FIRMS.map(f => <g key={f.id} opacity={c.vars.boss && c.vars.boss !== f.id ? .3 : 1}><Box x={POS[f.id][0]} y={POS[f.id][1]} {...f} fill={1} /><Tag x={mid(f)} y={(f.id === 'oil' ? 130 : f.id === 'man' ? 350 : 440)} size={42} color={c.vars.boss === f.id ? C.zhusha : C.mo}>{f.name}</Tag></g>)}<Rain t={c.t} n={40} o={.4} back /></Tea>,
    },
    {
      kind: 'shot', id: 'storm', enter: 'ink', pad: 2.1, cues: v => [{ at: .1, sfx: 'water' as const, gain: .8 }, { at: { line: 1, f: v.boss === 'stall' ? .5 : .4 }, sfx: 'drum' as const }],
      lines: { by: 'boss', cases: {
        oil: [{ who: 'narrator', text: '换季了。油纸伞坊的客人，学会了还价。' }, { who: 'laozhou', text: '全靠赚得厚。一还价，箱子就矮一大截。', style: 'grim, watching' }, { who: 'aman', text: '不让价，人家又不来！', style: 'torn' }],
        stall: [{ who: 'narrator', text: '换季了。批发档口有一笔大账，收不回来。' }, { who: 'laozhou', text: '本来就薄，一笔坏账，由赚变亏。借得又多，本钱塌得更快。', style: 'grim, watching' }, { who: 'aman', text: '转那么快，一笔就赔光？！', style: 'horrified' }],
        man: [{ who: 'narrator', text: '换季了。满记的伞卖得慢些，价也软些。' }, { who: 'laozhou', text: '每一边都瘪一点。哪边都不致命，哪边也躲不掉。', style: 'wry, watching' }, { who: 'aman', text: '那我这只……算好还是坏？', style: 'unsure' }],
      }, fallback: [] },
      scene: c => { const f = bossOf(c), q = ramp(c.t, c.at(1, .3), c.at(1, .75), E.io), k = f.id === 'oil' ? 1 : 1.35, m = f.id === 'oil' ? lerp(1, .55, q) : f.id === 'stall' ? lerp(1, .04, q) : lerp(1, .84, q), t = f.id === 'man' ? lerp(1, .86, q) : 1, e = f.id === 'man' ? lerp(1, .93, q) : 1, x = f.id === 'oil' ? 700 : f.id === 'stall' ? 440 : 610, y = 620, sink = f.id === 'stall' && q > .5
        return <Cam c={c} path={[[0, 800, 450, 1.06], [c.at(1), 800, 460, 1.14], [c.dur, 800, 450, 1.04]]}><Tea c={c} dim={.66}><Rain t={c.t} n={90} o={.65} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .3), 'shock']]} x={200} y={1080} h={760} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1) - .1, 'sigh']]} x={1400} y={1080} h={760} shadow={false} />
          {q > 0 && <Box x={x} y={y} m={f.m} t={f.t} e={f.e} k={k} ghost />}
          <Box x={x} y={y} m={f.m * m} t={f.t * t} e={f.e * e} k={k} fill={sink ? 0 : 1} hot={f.id === 'man' ? 0 : 1} />
          {q > 0 && q < 1 && Array.from({ length: 18 }, (_, i) => { const u = (c.t * 1.6 + hash(i, 2)) % 1, s = i % 2 ? 1 : -1, bx = x + (s > 0 ? f.t * L * k + 10 : -10); return <circle key={i} cx={bx + s * u * 130 * (.4 + hash(i, 5))} cy={y - f.m * m * H * k + u * u * 260 - u * 60} r={9 * (1 - u) + 3} fill={WATER} opacity={1 - u} /> })}
          {sink && <path d={`M${x} ${y + 20}q60 30 130 14t150 18t170 -12`} stroke={C.zhusha} strokeWidth="9" fill="none" opacity={ramp(q, .5, 1)} />}
          <Tag x={800} y={120} size={48}>{f.name}</Tag><T x={800} y={712} size={36} color="#f3dfae">示意：只看哪一边在变</T>
        </Tea></Cam> },
    },
    {
      kind: 'dial', id: 'debt', min: 0, max: 80, step: 5, start: 0, auto: 50, show: '借 {} 块', bands: [{ max: 0, id: 'none' }, { max: 80, id: 'some' }],
      lines: [
        { who: 'aman', text: '三边里头，就数借钱来得最快？', style: 'tempted' },
        { who: 'laozhou', text: '另举一例。家当一百块，利钱五厘。借多少，你拨。', style: 'inviting a trap' },
      ],
      prompt: '另举一例：一百块家当，借来多少？',
      scene: c => { const d = +c.vars.debt, U = 5.7, Y = 430, g = good(d), b = bad(d), bar = (x: number, v: number, name: string, sub: string, col: string) => <g><rect x={x - 85} y={v >= 0 ? Y - v * U : Y} width="170" height={Math.max(3, Math.abs(v) * U)} fill={col} stroke="#f3dfae" strokeWidth="4" /><BigNum v={v} x={x} y={v >= 0 ? Math.max(92, Y - v * U - 20) : Y - v * U + 72} size={72} fmt={n => `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`} unit="%" color={v < 0 ? C.zhusha : C.mo} /><T x={x} y={620} size={40} color="#f3dfae">{name}</T><T x={x} y={668} size={36} color="#cdb98c">{sub}</T></g>
        return <Tea c={c} dim={.68}><Tag x={330} y={110} size={44} color={C.zhusha}>另举一例</Tag>
          <Box x={170} y={616} m={9} t={1.5} e={Math.min(5, 100 / (100 - d))} k={1.12} hot={3} /><T x={330} y={184} size={40} color="#f3dfae">{`本钱 ${100 - d}　借 ${d}`}</T><T x={330} y={236} size={40} color="#8fd0a8">{`深 ${(100 / (100 - d)).toFixed(1)} 倍`}</T>
          <path d={`M700 ${Y}H1500`} stroke="#f3dfae" strokeWidth="5" /><T x={690} y={Y + 13} size={38} anchor="end" color="#f3dfae">0</T>
          {bar(900, g, '好年景', '家当挣 15', GREEN)}{bar(1280, b, '坏年景', '家当挣 2', RED)}
          <T x={1290} y={110} size={36} color="#f3dfae">每一百块本钱，</T><T x={1290} y={156} size={36} color="#f3dfae">付完利钱挣几块</T>
        </Tea> },
    },
    {
      kind: 'shot', id: 'lever', enter: 'cut', pad: 2.2,
      lines: { by: 'debt', cases: { some: lever('借得越多，好年更好，坏年更坏。'), none: lever('一文不借，大起大落都没你的份。') }, fallback: lever('看好了。') },
      scene: c => { const d = 50, q = ramp(c.t, c.at(1, .5), c.at(1, .75))
        return <Cam c={c} path={[[0, 800, 450, 1.08], [c.dur, 800, 450, 1.02]]}><Backdrop set="tea" soft={.9} dim={.3} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .5), 'doubt']]} x={300} y={1190} h={920} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1, .5), 'sigh'], [c.at(1, .9), 'wait']]} x={1330} y={1190} h={920} shadow={false} />
          {[[0, '家当挣得比利钱多', '15 > 5', `ROE ${good(0)}% → ${good(d)}%`, GREEN, 1 - q * .4], [1, '家当挣得比利钱少', '2 < 5', `ROE ${bad(0)}% → −${-bad(d)}%`, RED, q]].map(([i, a, b, r, col, o]) => <g key={+i} opacity={+o} transform={`translate(0 ${+i * 290})`}><rect x="570" y="130" width="480" height="250" fill="#f0e0b8" stroke={String(col)} strokeWidth="9" /><T x={810} y={190} size={42}>{String(a)}</T><T x={810} y={270} size={68} color={String(col)}>{String(b)}</T><T x={810} y={346} size={42}>{String(r)}</T></g>)}
          <T x={810} y={104} size={34} halo>一百块家当，借五十</T>
        </Cam> },
    },
    {
      kind: 'shot', id: 'night', enter: 'fade', pad: 3.4,
      lines: [
        { who: 'qianpo', text: '可别再还价了……', style: 'sleepless muttering' },
        { who: 'husan', text: '可别再赖账了……', style: 'sleepless muttering, shaky' },
        { who: 'aman', text: '我……我都怕。', style: 'small honest voice in the dark' },
        { who: 'narrator', text: '同一个数，三种睡不着的夜。' },
      ],
      scene: c => <Cam c={c} path={[[0, 420, 440, 1.5], [c.at(1) - .1, 420, 440, 1.5], [c.at(1) + .3, 1180, 440, 1.5], [c.at(2) - .1, 1180, 440, 1.5], [c.at(2) + .3, 800, 440, 1.5], [c.at(3) - .1, 800, 440, 1.5], [c.at(3) + .8, 800, 450, 1]]}><rect x="-200" y="-100" width="2000" height="1100" fill="#07131f" />
        {([[OIL, 'qianpo', 'stern', 277], [MAN, 'aman', 'think', 800], [SHOP, 'husan', 'panic', 1323]] as const).map(([f, who, pose, x], i) => <Pane key={f.id} c={c} x={x} f={f} i={i}><Actor c={c} who={who} pose={pose as never} x={x + 40} y={1010} h={who === 'qianpo' ? 760 : 700} shadow={false} /></Pane>)}
      </Cam>,
    },
  ],
}
function Pane({ c, x, f, i, children }: { c: FrameCtx; x: number; f: Firm; i: number; children: ReactNode }) {
  const id = useId(), k = f.id === 'oil' ? .52 : f.id === 'stall' ? .62 : .9, w = (f.t * L + f.e * D * DX) * k
  return <g><clipPath id={id}><rect x={x - 244} y={110} width="488" height="650" rx="10" /></clipPath><rect x={x - 262} y={92} width="524" height="686" rx="12" fill="#4a2817" /><g clipPath={`url(#${id})`}><rect x={x - 244} y={110} width="488" height="650" fill="#12304a" /><circle cx={x + 150} cy={190} r="40" fill="#f3e6bd" opacity=".9" /><Rain t={c.t + i * 3} n={16} x0={x - 260} w={540} o={.35} back /><path d={`M${x - 244} 640H${x + 244}V760H${x - 244}Z`} fill="#2a1a14" />
    {children}<Box x={x - 214} y={690} {...f} k={k} fill={1} /></g><path d={`M${x} ${110}V${118}`} stroke="#4a2817" strokeWidth="14" /><Tag x={clamp(x - 214 + w / 2, x - 120, x)} y={748} size={38} o={ramp(c.t, c.at(3) + .3, c.at(3) + .8)}>{f.name}</Tag></g>
}
function lever(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'even' }, { who: 'laozhou', text: '家当挣得比利钱多，借是帮忙。挣得比利钱少，借就是拆台。', style: 'the punchline, clear' }] }
export default film

import { useId, useMemo, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Stroke, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { You } from './_yan.tsx'
import { normCdf } from '../../../lib/fmt.ts'

// 平价看涨：股价 100、约定价 100、一年、连续复利 5%、波动率 20%
const S = 100, K = 100, YR = 1, R = .05, VOL = .2
/** 一年切成 n 步的树（每步涨跌幅由波动率定） */
const tree = (n: number, vol = VOL) => { const dt = YR / n, u = Math.exp(vol * Math.sqrt(dt)), d = 1 / u, q = (Math.exp(R * dt) - d) / (u - d), g = Math.exp(-R * dt), v = Array.from({ length: n + 1 }, (_, j) => Math.max(S * u ** (2 * j - n) - K, 0)); for (let m = n; m > 0; m--) for (let j = 0; j < m; j++) v[j] = g * (q * v[j + 1] + (1 - q) * v[j]); return v[0] }
const bsm = (vol = VOL) => { const d1 = (Math.log(S / K) + (R + vol * vol / 2) * YR) / (vol * Math.sqrt(YR)); return S * normCdf(d1) - K * Math.exp(-R * YR) * normCdf(d1 - vol * Math.sqrt(YR)) }
const LIMIT = bsm(), PATH = Array.from({ length: 100 }, (_, i) => tree(i + 1)), cells = (n: number) => (n + 1) * (n + 2) / 2 // 12.16、9.54 … 10.43 → 10.45
const m2 = (v: number) => fmt(v, 2)

/** 一张算纸，画着小树 */
function Sheet({ x, y, k = 1, rot = 0, i = 0, o }: { x: number; y: number; k?: number; rot?: number; i?: number; o?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}><path d="M-62 -44L60 -48L64 42L-58 48Z" fill="#1a1008" opacity=".22" transform="translate(5 7)" /><path d="M-62 -44L60 -48L64 42L-58 48Z" fill={i % 3 ? '#f1e3bd' : '#e8d5a4'} stroke={C.zhe} strokeWidth="2.5" />
    {i % 4 === 0 ? <path d="M-44 -22H40M-44 -4H46M-44 14H30M-44 30H42" stroke={C.mo} strokeWidth="3.5" opacity=".6" /> : <g stroke={i % 2 ? C.shiqing : C.zhusha} strokeWidth="3" fill="none" opacity=".75"><path d="M-46 0L-16 -16L14 -30L44 -40M-46 0L-16 16L14 30L44 38M-16 -16L14 0L44 -12M-16 16L14 0L44 14" /></g>}</g>
}
/** 一地的纸。amount 0..1；flow 让纸往左下漂 */
const Heap = ({ n, x, y, w, h, t = 0, flow = 0, k = 1, seed = 0 }: { n: number; x: number; y: number; w: number; h: number; t?: number; flow?: number; k?: number; seed?: number }) => <g>{Array.from({ length: Math.ceil(n) }, (_, i) => { const fy = hash(i, seed + 2), d = flow ? ((t * flow * (.7 + hash(i, 5) * .6) + hash(i, seed + 1)) % 1) : hash(i, seed + 1); return <Sheet key={i} i={i} x={x + w * (flow ? 1 - d : d)} y={y + h * fy - (flow ? Math.abs(Math.sin(t * 2 + i)) * 26 : 0)} rot={(hash(i, seed + 3) - .5) * 90 + (flow ? Math.sin(t * 1.7 + i) * 14 : 0)} k={k * (.7 + fy * .5)} o={clamp(n - i)} /> })}</g>
/** 越切越密的树：根在左，扇形展开 */
function Fan({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  const m = Math.min(n, 34), amp = h / 2, px = (i: number) => x + w * i / m, py = (i: number, j: number) => y + (2 * j - i) / Math.sqrt(m) * amp * .42 * (m < 3 ? 1.3 : 1)
  const clip = useId(), up: string[] = [], dn: string[] = []
  for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) { const a = `M${px(i).toFixed(1)} ${py(i, j).toFixed(1)}L${px(i + 1).toFixed(1)} `; up.push(a + py(i + 1, j).toFixed(1)); dn.push(a + py(i + 1, j + 1).toFixed(1)) }
  return <g><clipPath id={clip}><rect x={x - 8} y={y - amp} width={w + 16} height={h} /></clipPath><g clipPath={`url(#${clip})`} fill="none" strokeWidth={Math.max(1.6, 8 - m * .32)} strokeLinecap="round"><path d={up.join('')} stroke={C.zhusha} opacity=".8" /><path d={dn.join('')} stroke={C.shiqing} opacity=".8" /></g><circle cx={x} cy={y} r="12" fill={C.mo} /></g>
}
/** 价钱随步数晃：横轴步数，纵轴 9.2–12.4 */
const GX = 890, GW = 580, GY = 120, GH = 440, gx = (n: number) => GX + 30 + (GW - 60) * Math.sqrt((n - 1) / 99), gy = (v: number) => GY + GH - (v - 9.2) / 3.2 * GH
function Wobble({ n, limit = 0, mark }: { n: number; limit?: number; /** 你刚才猜的数，留一条虚线 */ mark?: number }) {
  const d = useMemo(() => PATH.map((v, i) => [gx(i + 1), gy(v)] as const), []), k = clamp(n, 1, 100), hi = Math.floor(k), pts = d.slice(0, hi)
  return <g><path d={`M${GX} ${GY - 40}H${GX + GW}V${GY + GH + 78}H${GX}Z`} fill="#f1e3bd" stroke={C.zhe} strokeWidth="5" /><path d={`M${GX + 24} ${GY + GH}H${GX + GW - 20}`} stroke={C.zhe} strokeWidth="4" /><T x={GX + 40} y={GY + GH + 50} size={36} anchor="start">1 步</T><T x={GX + GW - 30} y={GY + GH + 50} size={36} anchor="end">100 步</T><T x={GX + GW / 2} y={GY + GH + 50} size={36}>算出来的价钱</T>
    {mark !== undefined && <><path d={`M${GX + 24} ${gy(clamp(mark, 9.25, 12.3))}H${GX + GW - 20}`} stroke={C.zheshi} strokeWidth="4" strokeDasharray="14 10" /><You x={GX + GW} y={gy(clamp(mark, 9.25, 12.3))} size={58} /></>}
    {limit > 0 && <><Stroke pts={[[GX + 24, gy(LIMIT)], [GX + GW - 20, gy(LIMIT)]]} w={6} color={C.zhusha} p={limit} /><T x={GX + GW - 50} y={gy(LIMIT) + 78} size={60} anchor="end" color={C.zhusha} o={limit}>{m2(LIMIT)}</T></>}
    {pts.length > 1 && <path d={'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')} fill="none" stroke={C.shiqing} strokeWidth="5" strokeLinejoin="round" />}<circle cx={d[hi - 1][0]} cy={d[hi - 1][1]} r="13" fill={C.zhusha} stroke={C.zhe} strokeWidth="4" /></g>
}
const Study = ({ children, dim = .1 }: { children?: ReactNode; dim?: number }) => <g><Backdrop set="study" dim={dim} soft={.5} />{children}</g>
/** 巴掌大的纸签 */
const Chit = ({ x, y, k = 1, rot = 0, children }: { x: number; y: number; k?: number; rot?: number; children?: ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}><path d="M-420 -96L414 -104L424 92L-412 102Z" fill="#1a1008" opacity=".3" transform="translate(10 14)" /><path d="M-420 -96L414 -104L424 92L-412 102Z" fill="#f6eac8" stroke={C.zhe} strokeWidth="5" /><path d="M-398 -78L394 -84L402 74L-392 82Z" fill="none" stroke={C.zhusha} strokeWidth="3" />{children}</g>
const TEX = String.raw`\k{c}{C}=\k{s}{S}N(d_1)-\k{x}{K}e^{-\k{r}{r}\k{t}{T}}N(d_2)`
/** 码头桩上系着的一条长纸签，风多大它飘多大 */
function Streamer({ x, y, t, amp }: { x: number; y: number; t: number; amp: number }) {
  const N = 16, L = 620, p = (i: number, s: number) => { const u = i / N, a = amp * 260; return `${(x + 20 + u * L).toFixed(1)} ${(y + Math.sin(u * 7 - t * (3 + amp * 9)) * a * u + (1 - amp * 2) * u * u * 60 + s).toFixed(1)}` }
  return <g><path d={`M${x} ${y - 70}V${y + 420}`} stroke={C.zhe} strokeWidth="30" strokeLinecap="round" /><path d={`M${x} ${y - 70}V${y + 420}`} stroke="#7a4b2a" strokeWidth="21" strokeLinecap="round" /><path d={`M${x} ${y}l24 -34M${x} ${y}l24 34`} stroke={C.zhusha} strokeWidth="6" />
    <path d={'M' + Array.from({ length: N + 1 }, (_, i) => p(i, -48)).join('L') + 'L' + Array.from({ length: N + 1 }, (_, i) => p(N - i, 48)).join('L') + 'Z'} fill="#f6eac8" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><path d={'M' + Array.from({ length: N + 1 }, (_, i) => p(i, -36)).join('L')} fill="none" stroke={C.zhusha} strokeWidth="3" /><path d={'M' + Array.from({ length: N + 1 }, (_, i) => p(i, 36)).join('L')} fill="none" stroke={C.zhusha} strokeWidth="3" /></g>
}

const film: Film = {
  id: 'bsm', title: '老周三天没出门', music: 'you',
  logline: '满街都是算纸，从老周的门缝里淌出来。他在算一样东西。',
  poster: { beat: 'trail', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'trail', enter: 'cut', cues: [{ at: .2, sfx: 'page' }, { at: { line: 1 }, sfx: 'page' }],
      lines: [
        { who: 'husan', text: '老周三天没出门了！饭都是我送的！', style: 'scandalised gossip' },
        { who: 'aman', text: '那这满街的纸……', style: 'picking one up, baffled' },
        { who: 'husan', text: '全是他门缝里淌出来的！', style: 'hushed drama' },
        { who: 'aman', text: '他这是在算什么？', style: 'curious' },
      ],
      scene: c => <Cam c={c} path={[[0, 900, 460, 1.18], [c.at(1), 900, 460, 1.18], [c.at(1) + .6, 700, 480, 1.1], [c.at(2) + .4, 800, 450, 1]]}><Backdrop set="market" /><Heap n={46} x={-40} y={690} w={1700} h={190} t={c.t} flow={.05} k={1.05} />
        <Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1) - .05, 'think'], [c.at(2), 'shock']]} x={480} y={850} h={610} /><Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(0, .4), 'hype'], [c.at(2) - .05, 'whisper']]} x={1130} y={850} h={620} /><Heap n={9} x={100} y={840} w={1500} h={60} seed={20} k={1.2} /></Cam>,
    },
    {
      kind: 'shot', id: 'tree', enter: 'scroll', pad: .4, cues: [{ at: { line: 1, f: .5 }, sfx: 'wood' }, { at: { line: 2, f: .3 }, sfx: 'page' }],
      lines: [
        { who: 'laozhou', text: '看涨，约定价一百，还有一年。值多少？', style: 'hoarse, not looking up' },
        { who: 'laozhou', text: '换一棵树：股价平日晃多大，它一步跳多大。' },
        { who: 'laozhou', text: '一年才跳一步，太粗了！', style: 'crumpling it' },
      ],
      scene: c => { const g = ramp(c.t, c.at(1, .3), c.at(1, .8)), z = c.at(2, .4), away = ramp(c.t, c.at(2, .8), c.at(2, 1) + .3, E.in)
        return <Cam c={c} path={[[0, 1000, 430, 1.2], [c.at(1) - .2, 1000, 430, 1.2], [c.at(1) + .5, 800, 450, 1.02]]}><Study /><Heap n={34} x={-20} y={640} w={1640} h={250} k={1.25} seed={3} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1) - .05, 'abacus'], [c.at(2), 'sigh']]} x={1270} y={1190} h={1000} shadow={false} />
          <g transform={`translate(${-away * 260} ${away * 520}) rotate(${-away * 70} 540 330) scale(${1})`} opacity={1 - away * .6}><path d="M150 110H930V600H150Z" fill="#f1e3bd" stroke={C.zhe} strokeWidth="5" opacity={ramp(c.t, c.at(1) - .1, c.at(1) + .2)} />{g > 0 && <><circle cx="280" cy="360" r="16" fill={C.mo} /><T x={280} y={430} size={52}>100</T><Stroke pts={[[296, 350], [650, 230]]} w={9} color={C.zhusha} p={g} /><Stroke pts={[[296, 370], [650, 490]]} w={9} color={C.shiqing} p={g} /><g opacity={ramp(c.t, c.at(1, .75), c.at(1, .9))}><T x={680} y={244} size={56} anchor="start" color={C.zhusha}>{fmt(S * Math.exp(VOL), 0)}</T><T x={680} y={510} size={56} anchor="start" color={C.shiqing}>{fmt(S * Math.exp(-VOL), 0)}</T></g></>}
            {c.t > z && <T x={540} y={186} size={62} color={C.zhusha}>{`今天值 ${m2(tree(1))}`}</T>}</g></Cam> },
    },
    {
      kind: 'guess', id: 'stop', min: 9, max: 13, step: .05, start: 12.5, auto: 11, truth: 10.45, show: '{} 元', bands: [{ max: 10.2, id: 'low' }, { max: 10.7, id: 'near' }, { max: 13, id: 'high' }],
      lines: [{ who: 'laozhou', text: '跳一步，十二块一毛六。跳两步，九块五毛四。你猜，切到无限细，停在哪？', style: 'conspiratorial, brisk' }],
      prompt: '切到无限细，价钱停在哪？',
      scene: c => { const v = +c.vars.stop; return <g><Study dim={.16} /><Heap n={12} x={-20} y={640} w={1640} h={230} k={1.15} seed={3} /><Actor c={c} who="laozhou" pose="wait" face="R" x={430} y={1110} h={860} shadow={false} /><Wobble n={2} /><T x={gx(1) + 26} y={gy(PATH[0]) + 12} size={40} anchor="start">12.16</T><T x={gx(2) + 24} y={gy(PATH[1]) + 24} size={40} anchor="start">9.54</T>
        <path d={`M${GX + 24} ${gy(clamp(v, 9.25, 12.3))}H${GX + GW - 20}`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="16 10" /><Tag x={GX - 90} y={gy(clamp(v, 9.25, 12.3))} size={48} color={C.zhusha}>{m2(v)}</Tag></g> },
    },
    {
      kind: 'dial', id: 'steps', min: 1, max: 100, step: 1, start: 1, auto: 40, show: '一年跳 {} 步', bands: [{ max: 12, id: 'few' }, { max: 100, id: 'many' }],
      lines: [{ who: 'laozhou', text: '你来切。切得越细，稿纸越多。盯住价钱。', style: 'handing over the knife' }],
      prompt: '把一年切成多少步？看价钱怎么晃',
      scene: c => { const n = +c.vars.steps
        return <g><Study dim={.16} /><Heap n={6 + n * .7} x={-20} y={600} w={1640} h={270} k={1.15} seed={3} /><path d="M130 80H830V638H130Z" fill="#f1e3bd" stroke={C.zhe} strokeWidth="5" /><Fan x={180} y={380} w={600} h={440} n={n} /><T x={480} y={134} size={42}>{`要算 ${fmt(cells(n), 0)} 格`}</T><Wobble n={n} mark={+c.vars.stop} /><Tag x={1230} y={222} size={56} color={C.zhusha}>{m2(PATH[n - 1])}</Tag></g> },
    },
    {
      kind: 'shot', id: 'narrow', enter: 'cut', pad: .5,
      lines: { by: 'steps', cases: {
        few: [{ who: 'aman', text: '一会儿高，一会儿低，听谁的？', style: 'dizzy' }, { who: 'laozhou', text: '再往细里切。它晃得越来越窄。' }],
        many: [{ who: 'aman', text: '咦？晃着晃着，快不动了！', style: 'leaning in' }, { who: 'laozhou', text: '再往细里切，还要窄。', style: 'eager' }],
      }, fallback: [] },
      scene: c => { const n = lerp(+c.vars.steps, 100, ramp(c.t, c.at(1), c.at(1, .9), E.lin)); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .1, 800, 450, 1.02], [c.at(1) + .8, 900, 430, 1.1]]}><Study dim={.16} /><Heap n={8 + n * .7} x={-20} y={600} w={1640} h={270} k={1.15} seed={3} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'doubt']]} x={330} y={1110} h={860} shadow={false} /><Wobble n={n} mark={+c.vars.stop} /></Cam> },
    },
    {
      kind: 'shot', id: 'limit', enter: 'cut', pad: .8, cues: [{ at: { line: 1, f: .5 }, sfx: 'stamp' }],
      lines: { by: 'stop', cases: { low: lim('低了点。'), near: lim('准！你也三天没睡？'), high: lim('高了点。') }, fallback: [] },
      scene: c => { const k = ramp(c.t, c.at(1, .25), c.at(1, .5)); return <Cam c={c} path={[[0, 850, 440, 1.03], [c.at(1), 890, 430, 1.1], [c.at(2) - .1, 890, 430, 1.1], [c.at(2) + .5, 800, 450, 1]]}><Study dim={.16} /><Heap n={78} x={-20} y={600} w={1640} h={270} k={1.15} seed={3} /><Wobble n={100} limit={k} mark={+c.vars.stop} />
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1) + .1, 'laugh']]} face="R" x={300} y={1110} h={860} shadow={false} /><Actor c={c} who="aman" pose="shock" x={[[c.at(2) - .5, -300], [c.at(2) + .1, 640, E.out]]} y={1130} h={800} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'shrink', enter: 'fade', pad: 1, cues: [{ at: .5, sfx: 'whoosh' }, { at: { line: 1, f: .1 }, sfx: 'stamp' }],
      lines: [
        { who: 'narrator', text: '从书房到台阶，从台阶到码头，这一地的纸，全是这棵树……', style: 'grand, building' },
        { who: 'laozhou', text: '就收成这一行字。', style: 'soft, proud' },
        { who: 'aman', text: '三天，就这么一张？', style: 'incredulous' },
      ],
      scene: c => { const a = c.at(0, .74), z = c.at(1, .1), on = ramp(c.t, z - .2, z + .15, E.back)
        return <g><Cam c={c} path={[[0, 800, 480, 1.15], [a, 800, 450, 1]]}><Backdrop set="river" />{c.t < a && <><g opacity={1 - ramp(c.t, c.at(0, .42), c.at(0, .52))}><Backdrop set="shop" /></g><g opacity={1 - ramp(c.t, c.at(0, .16), c.at(0, .26))}><Backdrop set="study" dim={.1} /></g></>}</Cam>{Array.from({ length: 74 }, (_, i) => { const s = a + hash(i, 4) * .8, p = ramp(c.t, s, s + .8, E.in), x = hash(i, 1) * 1600, y = 470 + hash(i, 2) * 400, w = p * 5; return p < 1 && <Sheet key={i} i={i} x={lerp(x, 800, p) + Math.sin(w) * 90 * (1 - p)} y={lerp(y, 330, p) - Math.sin(p * Math.PI) * 120} rot={(hash(i, 3) - .5) * 90 + p * 380} k={lerp(.8 + hash(i, 2) * .5, .25, p)} /> })}
          {on > 0 && <Chit x={800} y={300} k={on} rot={-1} />}<Formula c={c} tex={TEX} x={800} y={300} size={52} at={z} parts={{}} />
          <Actor c={c} who="laozhou" pose="laugh" x={[[z, 1850], [z + .6, 1330, E.out]]} y={1060} h={620} shadow={false} /><Actor c={c} who="aman" pose="shock" x={[[c.at(2) - .5, -250], [c.at(2) + .1, 270, E.out]]} y={1060} h={620} shadow={false} /></g> },
    },
    {
      kind: 'choose', id: 'which', options: [{ id: 'spot', text: '今天的股价' }, { id: 'deal', text: '约上的价和日子' }, { id: 'rate', text: '利率' }, { id: 'vol', text: '往后一年的波动' }], auto: 'deal',
      lines: [{ who: 'laozhou', text: '里头要填五个数。有一个，满街打听不到。', style: 'riddle' }],
      prompt: '五个数里，哪个在街上打听不到？',
      scene: c => { const v = String(c.vars.which), hot = { spot: ['s'], deal: ['x', 't'], rate: ['r'], vol: [] as string[] }[v] ?? [], p = (n: string) => ({ color: hot.includes(n) ? C.zhusha : C.mo })
        const L = [['股价', 'spot'], ['约定价', 'deal'], ['日子', 'deal'], ['利率', 'rate'], ['波动', 'vol']] as const
        return <g><Study dim={.14} /><Chit x={800} y={230} /><Formula c={c} tex={TEX} x={800} y={230} size={52} at={-1} parts={{ s: p('s'), x: p('x'), r: p('r'), t: p('t') }} />{L.map(([n, id], i) => <g key={n} transform={`translate(0 ${v === id ? -14 : 0})`}><Tag x={330 + i * 235} y={470} size={54} color={v === id ? C.zhusha : C.mo}>{n}</Tag><T x={330 + i * 235} y={590} size={58} halo color={v === id ? C.zhusha : C.zhe}>？</T></g>)}</g> },
    },
    {
      kind: 'shot', id: 'errand', enter: 'cut', pad: .7, cues: v => v.which === 'vol' ? [] : [{ at: { line: 0, f: 0, dt: -.2 }, sfx: 'whoosh', gain: .4 }],
      lines: { by: 'which', cases: {
        spot: err('打听到了！股价牌上写着，一百！'), deal: err('打听到了！约上白纸黑字，一百块，一年！'), rate: err('打听到了！婆婆门口挂着，百分之五！'),
        vol: [{ who: 'aman', text: '问遍了！往后一年晃多大，没人知道！', style: 'panting, exasperated' }, { who: 'laozhou', text: '说得出准数的，都是在猜。', style: 'dry' }, { who: 'aman', text: '那我问谁去？', style: 'throwing up her hands' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.which), P = { spot: ['价牌', '100'], deal: ['约', '100 / 1 年'], rate: ['利率牌', '5%'], vol: ['波动', '？'] }[v] ?? ['', '']
        return <Cam c={c} path={[[0, 760, 450, 1.05], [c.at(1) - .1, 760, 450, 1.05], [c.at(1) + .5, 960, 420, 1.2]]}><Backdrop set="market" /><Actor c={c} who="sheng" pose="peer" face="R" x={150} y={760} h={430} /><Actor c={c} who="sao" pose="gossip" face="R" x={330} y={740} h={400} /><Actor c={c} who="aman" pose={v === 'vol' ? 'shock' : 'cheer'} x={[[0, 260], [.8, 640, E.out]]} y={860} h={620} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1) - .05, v === 'vol' ? 'laugh' : 'sigh']]} x={1240} y={860} h={630} />
          <Fade c={c} from={.6}><T x={930} y={190} size={48} halo>{P[0]}</T><T x={930} y={290} size={84} halo color={C.zhusha}>{P[1]}</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'gale', enter: 'scroll', pad: .6, cues: [{ at: .3, sfx: 'water', gain: .4 }, { at: { line: 2 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'aman', text: '那……波动不同，价钱差多少？' },
        { who: 'laozhou', text: '往后一年，要是晃得少，它值六块八。' },
        { who: 'laozhou', text: '要是晃得大，值十四块二！', style: 'raising his voice over the wind' },
      ],
      scene: c => { const vol = track(c.t, [[c.at(0, .8), .2], [c.at(1, .2), .1], [c.at(2), .1], [c.at(2, .35), .3]])
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.dur, 800, 450, 1.06]]}><Backdrop set="river" dim={(vol - .1) * 1.1} /><Streamer x={520} y={330} t={c.t} amp={vol} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'shock']]} x={230} y={1080} h={760} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={1400} y={1100} h={780} shadow={false} />
          <Tag x={860} y={110} size={52} color={C.shiqing}>{`一年晃 ${fmt(vol * 100, 0)}%`}</Tag><BigNum v={bsm(vol)} x={860} y={640} size={110} fmt={m2} unit="元" color={C.zhusha} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.6, lead: 1.6, cues: [{ at: .3, sfx: 'water', gain: .4 }],
      lines: [{ who: 'narrator', text: '能算的都算完了。剩下一个数，得去问风。', style: 'quiet, wistful, slow' }],
      scene: c => <Cam c={c} path={[[0, 760, 420, 1.12], [c.dur, 860, 440, 1]]}><Backdrop scene="yan" pan={.12 + c.t * .004} /><Streamer x={700} y={430} t={c.t} amp={.2 + sway(c.t, .05, 5)} /><Prop name="pavilion" x={300} y={760} h={0} /><Actor c={c} who="aman" pose="proud" face="R" x={560} y={860} h={430} /><Heap n={5} x={700} y={300} w={1100} h={300} t={c.t} flow={.09} k={.6} seed={40} /></Cam>,
    },
  ],
}
function lim(first: string) { return [{ who: 'laozhou' as const, text: first, style: 'amused' }, { who: 'laozhou' as const, text: '再细也不动了。十块四毛五！', style: 'triumphant after three sleepless nights' }, { who: 'aman' as const, text: '就为这一个数？', style: 'looking at the mess' }] }
function err(first: string) { return [{ who: 'aman' as const, text: first, style: 'out of breath, proud' }, { who: 'laozhou' as const, text: '这不有现成的么。往后一年的波动，你去问问看。', style: 'dry' }, { who: 'aman' as const, text: '这……问谁去？', style: 'stumped' }] }
export default film

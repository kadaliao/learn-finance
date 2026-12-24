import { useMemo } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Prop, Slip, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文例题：无风险 2%，β 1.1 × 6%，s .5 × 2%，h .4 × 3%，总共赚 11%
const TOTAL = 11, RF = 2, B = 1.1, MKT = 6, SS = .5, SMB = 2, HH = .4, HML = 3
const F1 = RF + B * MKT, left1 = TOTAL - F1, F3 = F1 + SS * SMB + HH * HML, ALPHA = TOTAL - F3 // 8.6 / 2.4 / 10.8 / .2
const alphaAt = (s: number) => left1 - HH * HML - s * SMB // 小铺子偏向 s
const FEE = 1, NEXT = F3 - SS * SMB - SS * 4 // 来年小铺子 −4%：7.8

/* —— 豆子 —— 一粒是 0.1%（一毫），一共一百一十粒 */
const N = TOTAL * 10
interface Bean { x: number; y: number; d: number; c: number }
const COL = ['#c58b3c', '#a9632f', '#8b9a4a', '#d8b36a']
const heap = (n: number, seed: number, wide: number): Bean[] => { const out: Bean[] = []; let i = 0; for (let row = 0; out.length < n; row++) { const m = Math.max(1, wide - row); for (let k = 0; k < m && out.length < n; k++, i++) out.push({ x: (k - (m - 1) / 2) * 22 + (hash(i, seed) - .5) * 9, y: -row * 16 + (hash(i, seed + 1) - .5) * 5, d: hash(i, seed + 2), c: Math.floor(hash(i, seed + 3) * 4) }) } return out }
const Dot = ({ x, y, k, gold, r = 11 }: { x: number; y: number; k: number; gold?: boolean; r?: number }) => <g>{gold && <circle cx={x} cy={y} r={r * 2.4} fill="#ffe08a" opacity=".35" />}<ellipse cx={x} cy={y} rx={r} ry={r * .82} fill={gold ? '#ffcf4d' : COL[k]} stroke="#4a2914" strokeWidth="2.5" /><ellipse cx={x - r * .3} cy={y - r * .3} rx={r * .32} ry={r * .2} fill="#fff" opacity=".5" /></g>

const NAMES = ['大势', '小铺子', '便宜货'] as const, CATCH = [F1, SS * SMB, HH * HML] as const
/** 一层竹筛，圆口斜着看；hole 越往下眼越小 */
function Sieve({ x, y, w = 420, i, shake = 0, front }: { x: number; y: number; w?: number; i: number; shake?: number; front?: boolean }) {
  const X = x + shake, rx = w / 2, ry = w * .1, h = 54, gap = [26, 19, 13][i]
  const wall = `M${X - rx} ${y}V${y + h}A${rx} ${ry} 0 0 0 ${X + rx} ${y + h}V${y}A${rx} ${ry} 0 0 1 ${X - rx} ${y}Z`
  if (front) return <g><path d={wall} fill="#b98645" stroke="#4a2914" strokeWidth="5" />{Array.from({ length: 13 }, (_, k) => { const a = -1 + (k + .5) * 2 / 13; return <path key={k} d={`M${X + a * rx} ${y + ry * Math.sqrt(1 - a * a) + 3}v${h - 6}`} stroke="#7a4d22" strokeWidth="4" /> })}<path d={`M${X - rx} ${y + h * .5}A${rx} ${ry} 0 0 0 ${X + rx} ${y + h * .5}`} fill="none" stroke="#e2b870" strokeWidth="7" /></g>
  return <g><ellipse cx={X} cy={y} rx={rx} ry={ry} fill="#5b371b" stroke="#4a2914" strokeWidth="6" /><g stroke="#c99a58" strokeWidth="3" opacity=".7">{Array.from({ length: Math.floor(w / gap) }, (_, k) => { const a = -1 + (k + .5) * 2 / Math.floor(w / gap), d = ry * Math.sqrt(1 - a * a); return <path key={k} d={`M${X + a * rx} ${y - d}V${y + d}`} /> })}{[-.5, 0, .5].map(a => <path key={a} d={`M${X - rx * Math.sqrt(1 - a * a)} ${y + a * ry}H${X + rx * Math.sqrt(1 - a * a)}`} />)}</g></g>
}
const YS = [250, 420, 590] as const, TRAY = 742
/**
 * 三层筛子。fall[i] 是第 i 层开始筛的时刻：豆子从上一层落下来，留得住的留在这层，剩下的再往下。
 * 最后剩下的落进盘里（默认课文的 0.2%），caught 改每层留多少（拨杆用）
 */
function Tower({ c, x, fall, caught = CATCH, show = 3, tags = true }: { c: FrameCtx; x: number; fall: readonly number[]; caught?: readonly number[]; show?: number; tags?: boolean }) {
  const n = caught.map(v => Math.max(0, Math.round(v * 10))), rest = Math.max(0, N - n[0] - n[1] - n[2]), all = useMemo(() => heap(N, 3, 17), []), sit = useMemo(() => [heap(100, 11, 16), heap(60, 21, 14), heap(60, 31, 14), heap(60, 41, 11)], [])
  let k = 0; const own = n.flatMap((m, L) => Array.from({ length: m }, (_, j) => ({ L, j }))).concat(Array.from({ length: rest }, (_, j) => ({ L: 3, j })))
  const at = (L: number, j: number): [number, number] => { const b = sit[L][j % sit[L].length], w = [16, 14, 14, 11][L], m = L < 3 ? n[L] : rest; return [x + b.x + (m < w ? (w - m) * 11 : 0), (L < 3 ? YS[L] + 14 : TRAY) + b.y] }
  const beans = own.map(({ L, j }) => { const b = all[k++ % N]; let px = x + b.x, py = YS[0] + 14 + b.y; for (let s = 0; s <= L; s++) { const t0 = (s === 0 ? fall[0] : s < 3 ? fall[s] : fall[2] + .9) + b.d * .7, q = clamp((c.t - t0) / (s ? .45 : .3)); if (q <= 0) break; const [tx, ty] = s === L ? at(L, j) : [x + b.x * .9, YS[Math.min(s, 2)] + 10 - b.d * 30], e = s ? E.in(q) : q; px = lerp(px, tx, q); py = lerp(py, ty, e) } return { px, py, L, col: b.c } })
  const shake = (i: number) => c.t > fall[i] && c.t < fall[i] + 1.4 ? Math.sin(c.t * 38) * 9 : 0
  return <g><path d={`M${x - 236} 190V800M${x + 236} 190V800`} stroke="#4a2914" strokeWidth="24" /><path d={`M${x - 236} 190V800M${x + 236} 190V800`} stroke="#94602f" strokeWidth="15" />
    <path d={`M${x - 170} ${TRAY + 14}H${x + 170}L${x + 140} ${TRAY + 56}H${x - 140}Z`} fill="#24485a" stroke="#0f2733" strokeWidth="5" /><ellipse cx={x} cy={TRAY + 14} rx="170" ry="17" fill="#33667d" stroke="#0f2733" strokeWidth="5" />
    {[0, 1, 2].map(i => i < show && <Sieve key={i} x={x} y={YS[i]} i={i} shake={shake(i)} />)}
    {beans.map((b, i) => <Dot key={i} x={b.px} y={b.py} k={b.col} gold={b.L === 3 && b.py > TRAY - 60} />)}
    {[0, 1, 2].map(i => i < show && <Sieve key={i} x={x} y={YS[i]} i={i} shake={shake(i)} front />)}
    {tags && [0, 1, 2].map(i => i < show && <Tag key={i} x={x - 236} y={YS[i] + 28} size={38}>{NAMES[i]}</Tag>)}</g>
}
const FAR = [99, 99, 99] as const, DONE = [-9, -9, -9] as const
const Kitchen = ({ soft = 1, dim = .3 }: { soft?: number; dim?: number }) => <Backdrop set="study" soft={soft} dim={dim} />
const pct = (n: number, d = 1) => `${fmt(n, d)}%`
const Row = ({ y, a, b, o = 1, hot }: { y: number; a: string; b: string; o?: number; hot?: boolean }) => <g opacity={o}><T x={880} y={y} size={46} color="#f3e2b8" anchor="start">{a}</T><T x={1500} y={y} size={hot ? 76 : 58} color={hot ? '#ffd76a' : '#f6e6c8'} anchor="end">{b}</T></g>

const last = (a: string): Line[] => [{ who: 'laozhou', text: a }, { who: 'aman', text: '那这两粒，就是真本事？', style: 'curious' }, { who: 'laozhou', text: '也许是本事，也许是运气。只看一年，分不出来。', style: 'honest, thoughtful' }]

const film: Film = {
  id: 'factor-models', title: '三层筛子', music: 'xing',
  logline: '胡三赚了一成一，开坛收徒。老周搬来三层筛子。',
  poster: { beat: 'open', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .15, sfx: 'gong', gain: .5 }], pad: .4,
      lines: [
        { who: 'husan', text: '去年我赚了一成一！股神在此，开坛收徒！', style: 'grandiose hawker' },
        { who: 'aman', text: '胡三，你赚的都是本事？', style: 'skeptical' },
        { who: 'husan', text: '一分不掺！', style: 'proud' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 440, 1.35], [c.at(1) - .1, 760, 440, 1.35], [c.at(1) + .5, 800, 450, 1], [c.at(2), 800, 450, 1], [c.at(2) + .4, 760, 420, 1.2]]}><Backdrop set="market" soft={.2} />
        <Actor c={c} who="nong" pose="wait" x={230} y={850} h={530} /><Actor c={c} who="sheng" pose="peer" x={440} y={850} h={530} /><path d="M560 740H1010L1040 850H530Z" fill="#8a5630" stroke="#3a1d0e" strokeWidth="6" />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'whisper'], [c.at(2) - .1, 'smug']]} x={785} y={748} h={560} /><path d="M1076 60V850M964 84H1086" stroke="#3a1d0e" strokeWidth="22" strokeLinecap="round" /><path d="M1076 60V850M964 84H1086" stroke="#94602f" strokeWidth="13" strokeLinecap="round" /><g transform={`rotate(${sway(c.t, 1.2, 3)} 1010 90)`}><rect x="970" y="100" width="92" height="330" fill={C.zhusha} stroke="#5a1a10" strokeWidth="5" />{[...'股神收徒'].map((q, i) => <T key={i} x={1016} y={172 + i * 74} size={62} color="#f8e3b0">{q}</T>)}</g>
        <Actor c={c} who="aman" face="L" pose="doubt" x={1270} y={860} h={620} />
      </Cam>,
    },
    {
      kind: 'guess', id: 'skill', enter: 'fade', min: 0, max: TOTAL, step: .2, start: 5, auto: 6, truth: ALPHA, show: '{}%', bands: [{ max: 1, id: 'near' }, { max: TOTAL, id: 'high' }],
      lines: [{ who: 'laozhou', text: '赚一成一，就是十一厘。我筛筛，看哪些是行市给的，哪些是你的。', style: 'dry' }, { who: 'narrator', text: '三层筛完，还能剩几厘？' }],
      prompt: '11% 的收益过完三层筛子，还剩百分之几？',
      scene: c => <Cam c={c} path={[[0, 620, 430, 1.2], [c.at(0, .6), 800, 450, 1]]}><Kitchen soft={.6} dim={.15} /><Tower c={c} x={620} fall={FAR} /><T x={962} y={128} size={84} color="#ffd76a" o={ramp(c.t, c.at(0, .22), c.at(0, .34))}>11%</T><Actor c={c} who="laozhou" pose="wait" x={1080} y={870} h={680} /><Actor c={c} who="husan" pose="smug" x={1380} y={870} h={640} /></Cam>,
    },
    {
      kind: 'shot', id: 'one', enter: 'cut', pad: 1.6, cues: [{ at: { line: 0, f: .1 }, sfx: 'sweep', gain: .7 }],
      lines: { by: 'skill', cases: {
        near: [{ who: 'laozhou', text: '这位客官看得准。头一层，筛大势。', style: 'approving' }, { who: 'laozhou', text: '无风险的利息，加上跟着大势涨的，留下八厘六。' }, { who: 'husan', text: '这么多？！', style: 'alarmed' }],
        high: [{ who: 'laozhou', text: '客官这么看好他？头一层，筛大势。', style: 'amused' }, { who: 'laozhou', text: '无风险的利息，加上跟着大势涨的，留下八厘六。' }, { who: 'husan', text: '这么多？！', style: 'alarmed' }],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 460, 330, 1.7], [c.at(1), 460, 330, 1.7], [c.at(1) + .6, 800, 450, 1]]}><Kitchen /><Tower c={c} x={460} fall={[0, c.at(0, .55), 99]} caught={CATCH} /><Row y={250} a="无风险利息" b={pct(RF)} o={ramp(c.t, c.at(1, .1), c.at(1, .25))} /><Row y={335} a={`大势 ${B} × ${MKT}%`} b={pct(B * MKT)} o={ramp(c.t, c.at(1, .35), c.at(1, .5))} /><path d="M880 372H1500" stroke="#f3cf74" strokeWidth="5" opacity={ramp(c.t, c.at(1, .6), c.at(1, .7))} /><Row y={450} a="头一层留下" b={pct(F1)} hot o={ramp(c.t, c.at(1, .65), c.at(1, .8))} />
        <Fade c={c} from={c.at(2) - .3}><Actor c={c} who="husan" pose="panic" x={1190} y={1090} h={560} shadow={false} /></Fade></Cam>,
    },
    {
      kind: 'shot', id: 'two', enter: 'cut', pad: 1.2, cues: [{ at: { line: 0, f: .05 }, sfx: 'sweep', gain: .6 }, { at: { line: 1, f: .05 }, sfx: 'sweep', gain: .6 }],
      lines: [
        { who: 'laozhou', text: '第二层，小铺子。去年小铺子涨得多，你买的净是小铺子，留下一厘。' },
        { who: 'laozhou', text: '第三层，便宜货。它们也涨得多，又留下一厘二。' },
      ],
      scene: c => <Cam c={c} path={[[0, 500, 430, 1.5], [c.at(0, .35), 500, 430, 1.5], [c.at(0, .6), 800, 450, 1], [c.at(1), 800, 450, 1], [c.at(1, .2), 640, 540, 1.24], [c.at(1, .4), 640, 540, 1.24], [c.at(1, .6), 800, 450, 1]]}><Kitchen /><Tower c={c} x={460} fall={[-9, .1, c.at(1) + .1]} />
        <Row y={300} a="头一层" b={pct(F1)} o={ramp(c.t, .1, .4)} /><Row y={400} a={`小铺子 ${SS} × ${SMB}%`} b={pct(SS * SMB)} o={ramp(c.t, c.at(0, .7), c.at(0, .85))} /><Row y={500} a={`便宜货 ${HH} × ${HML}%`} b={pct(HH * HML)} o={ramp(c.t, c.at(1, .55), c.at(1, .7))} /></Cam>,
    },
    {
      kind: 'shot', id: 'left', enter: 'fade', pad: 1.6, cues: [{ at: .2, sfx: 'coin', gain: .5 }, { at: .5, sfx: 'coin', gain: .5 }],
      lines: { by: 'skill', cases: { near: last('果然，就剩两毫。'), high: last('没剩那么多。就两毫。') }, fallback: last('就剩两毫。') },
      scene: c => { const q = [0, 1].map(i => clamp((c.t - .1 - i * .3) / .35)); return <Cam c={c} path={[[0, 800, 560, 1.7], [c.at(1) - .1, 800, 540, 1.6], [c.at(1) + .5, 800, 450, 1]]}><Kitchen soft={.7} dim={.2} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'think']]} x={330} y={890} h={660} /><Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1) + .6, 'wait']]} x={1090} y={890} h={680} /><Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(1), 'hype'], [c.at(2), 'whisper']]} x={1390} y={890} h={640} />
        <path d="M560 640H920L880 720H600Z" fill="#24485a" stroke="#0f2733" strokeWidth="6" /><ellipse cx="740" cy="640" rx="180" ry="26" fill="#33667d" stroke="#0f2733" strokeWidth="6" />{q.map((k, i) => k > 0 && <Dot key={i} x={712 + i * 58} y={lerp(300, 632 + i * 6, E.in(k))} k={0} gold r={22} />)}
        <Fade c={c} from={c.at(0, .5)}><BigNum v={ALPHA} x={740} y={500} size={130} fmt={v => fmt(v, 1)} unit="%" color={C.zhusha} /></Fade></Cam> },
    },
    {
      kind: 'dial', id: 'tilt', enter: 'fade', min: 0, max: 1, step: .1, start: SS, auto: 1, show: '{}',
      lines: [{ who: 'narrator', text: '要是他买的小铺子更多呢？同样赚一成一，你拨拨看，还剩几厘。' }],
      prompt: '胡三偏向小铺子多少？（0 不偏，1 很偏）',
      scene: c => { const s = +c.vars.tilt, a = alphaAt(s); return <Cam c={c} path={[[0, 800, 450, 1]]}><Kitchen dim={.4} /><g transform="translate(20 -96)"><Tower c={c} x={400} fall={DONE} caught={[F1, s * SMB, HH * HML]} /></g>
        <Row y={190} a={`小铺子 ${fmt(s, 1)} × ${SMB}%`} b={pct(s * SMB)} /><T x={880} y={300} size={46} color="#f3e2b8" anchor="start">三层筛完剩下</T><BigNum v={a} x={1230} y={460} size={150} fmt={v => (v < -.04 ? '−' : '') + fmt(Math.abs(v), 1)} unit="%" color={a < -.04 ? C.zhusha : C.shilv} />
        <T x={880} y={570} size={44} color="#f3e2b8" anchor="start">{`光靠这三样，本该赚 ${pct(TOTAL - a)}`}</T><T x={880} y={640} size={44} color={a < -.04 ? '#ffc2ae' : '#f6e6c8'} anchor="start">{a < -.04 ? '11% 反倒是跑输了' : a < .05 ? '11% 不多不少' : '11% 多出来一点'}</T></Cam> },
    },
    {
      kind: 'choose', id: 'pay', enter: 'fade', auto: 'fee',
      lines: [{ who: 'husan', text: '拜我为师，替你管钱！一年只收一厘！', style: 'undaunted salesman' }, { who: 'laozhou', text: '前头这些料，照着方子自己也能抓。', style: 'mild' }],
      prompt: '你也想赚这份钱，怎么办？',
      options: [{ id: 'fee', text: '交 1% 请胡三管' }, { id: 'self', text: '照方子自己抓' }],
      scene: c => { const v = String(c.vars.pay); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.12} /><g opacity={v === 'self' ? .5 : 1}><Actor c={c} who="husan" face="R" pose={v === 'fee' ? 'smug' : 'hype'} x={330} y={1100} h={920} shadow={false} /></g><g opacity={v === 'fee' ? .5 : 1}><Actor c={c} who="laozhou" pose={v === 'self' ? 'laugh' : 'wait'} x={1290} y={1100} h={920} shadow={false} /></g><Recipe x={800} y={330} /></Cam> },
    },
    {
      kind: 'shot', id: 'next', enter: 'scroll', pad: 1.8, cues: [{ at: { line: 0, f: .5 }, sfx: 'drop', gain: .6 }],
      lines: { by: 'pay', cases: {
        fee: [{ who: 'narrator', text: '来年，小铺子反倒跌了。这张方子，只赚到七厘八。' }, { who: 'husan', text: '我那一厘，先扣走啦。', style: 'cheerful, pocketing' }, { who: 'aman', text: '到手六厘八。方子不灵，你倒是旱涝保收。', style: 'wry' }],
        self: [{ who: 'narrator', text: '来年，小铺子反倒跌了。这张方子，只赚到七厘八。' }, { who: 'aman', text: '方子也有不灵的年头？', style: 'surprised' }, { who: 'laozhou', text: '要是年年灵，人人都抓，早抓光了。好在，你省下一厘工钱。', style: 'smiling' }],
      }, fallback: [] },
      scene: c => { const fee = c.vars.pay === 'fee', k = ramp(c.t, c.at(0, .3), c.at(0, .55)), v = lerp(TOTAL - ALPHA, NEXT, k), z = fee ? ramp(c.t, c.at(1, .2), c.at(1, .7)) : 0; return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="shop" soft={.7} dim={.1} />
        <Bars x={90} v={k} fee={z} /><BigNum v={v - z * FEE} x={930} y={200} size={130} fmt={v => fmt(v, 1)} unit="%" color={z > .5 ? C.zhusha : C.shiqing} />
        <Fade c={c} from={c.at(1) - .4}>{fee ? <Actor c={c} who="husan" pose="smug" x={1020} y={880} h={600} /> : <Actor c={c} who="laozhou" pose="laugh" x={1020} y={880} h={620} />}</Fade><Actor c={c} who="aman" face="L" pose={[[0, 'think'], [c.at(1), fee ? 'doubt' : 'shock'], [c.at(2), fee ? 'doubt' : 'think']]} x={1350} y={880} h={620} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.9, cues: [{ at: { line: 1, f: .5 }, sfx: 'coins', gain: .6 }],
      lines: [
        { who: 'aman', text: '筛子！筛股神的筛子！', style: 'cheerful street cry' },
        { who: 'husan', text: '我全包了！可别让我徒弟瞧见！', style: 'hushed panic' },
      ],
      scene: c => { const g = c.t > c.at(1, .55); return <Cam c={c} path={[[0, 760, 450, 1.2], [c.at(1) - .1, 760, 450, 1.2], [c.at(1) + .5, 800, 450, 1]]}><Backdrop set="shop" />
        {!g && [0, 1, 2].map(i => <g key={i} transform={`translate(${520 + i * 170} 420) rotate(${sway(c.t, 3, 2, i * .3)} 0 -90)`}><path d="M0 -150V-60" stroke="#5a3318" strokeWidth="5" /><Round r={66} /></g>)}
        <Actor c={c} who="aman" face={c.t > c.at(1) ? 'R' : 'L'} pose={[[0, 'cheer'], [c.at(1), 'proud']]} x={420} y={870} h={640} /><Actor c={c} who="husan" face={g ? 'R' : 'L'} pose={[[0, 'whisper'], [c.at(1, .55), 'smug']]} x={track(c.t, [[0, 1900], [c.at(1) - .7, 1900], [c.at(1), 1010, E.out], [c.at(1, .55), 1010], [c.dur, 1200]])} y={870} h={620} />
        {g && <g transform={`translate(${track(c.t, [[0, 1010], [c.at(1, .55), 1010], [c.dur, 1200]])} 560)`}><Round r={66} x={-60} y={40} /><Round r={66} x={40} y={10} /><Round r={66} x={-10} y={90} /></g>}
        <Actor c={c} who="sheng" pose="peer" x={1500} y={870} h={520} face="L" />
      </Cam> },
    },
  ],
}
/** 一张方子：三样料各抓多少 */
const Recipe = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><rect x="-198" y="-218" width="416" height="456" fill="#1a1008" opacity=".28" /><rect x="-208" y="-228" width="416" height="456" fill="#f4e7c6" stroke={C.zhe} strokeWidth="5" /><T x={0} y={-150} size={56} color={C.zhusha}>方子</T>{([['利息', '2%'], ['大势', '1.1 份'], ['小铺子', '0.5 份'], ['便宜货', '0.4 份']] as const).map(([a, b], i) => <g key={a}><T x={-165} y={-62 + i * 78} size={46} color={C.mo} anchor="start">{a}</T><T x={165} y={-62 + i * 78} size={46} color={C.mo} anchor="end">{b}</T></g>)}</g>
/** 四样料各给了多少，v 0→1 从头年变到来年 */
function Bars({ x, v, fee }: { x: number; v: number; fee: number }) {
  const rows = [['利息', RF], ['大势', B * MKT], ['小铺子', lerp(SS * SMB, SS * -4, v)], ['便宜货', HH * HML]] as const, X = x + 250
  return <g><rect x={x - 30} y="150" width="690" height={fee ? 560 : 460} rx="10" fill="#f4e7c6" stroke={C.zhe} strokeWidth="5" opacity=".96" />{rows.map(([n, r], i) => <g key={n}><T x={x} y={236 + i * 104} size={46} color={C.mo} anchor="start">{n}</T><rect x={r < 0 ? X + r * 40 : X} y={196 + i * 104} width={Math.abs(r) * 40} height="54" fill={r < 0 ? C.zhusha : C.shiqing} /><T x={X + Math.max(0, r) * 40 + 16} y={238 + i * 104} size={42} color={r < 0 ? C.zhusha : C.mo} anchor="start">{(r < 0 ? '−' : '') + pct(Math.abs(r))}</T></g>)}<path d={`M${X} 180V570`} stroke={C.mo} strokeWidth="4" />{fee > 0 && <T x={x} y={672} size={46} color={C.zhusha} anchor="start" o={fee}>胡三扣走 −1%</T>}</g>
}
/** 正面看的一只筛子 */
const Round = ({ r, x = 0, y = 0 }: { r: number; x?: number; y?: number }) => <g transform={`translate(${x} ${y})`}><circle r={r} fill="#e3c084" stroke="#4a2914" strokeWidth="5" /><g stroke="#9a6a34" strokeWidth="3">{[-3, -2, -1, 0, 1, 2, 3].map(i => { const a = i * r / 4, d = Math.sqrt(r * r - a * a) - 6; return <g key={i}><path d={`M${a} ${-d}V${d}`} /><path d={`M${-d} ${a}H${d}`} /></g> })}</g><circle r={r - 4} fill="none" stroke="#b98645" strokeWidth="13" /></g>
export default film

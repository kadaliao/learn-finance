import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Boat, C, Cam, Coin, E, Formula, Pile, Prop, Scroll, Slip, T, Tag, clamp, fmt, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Night, Stone, wave } from './_hai.tsx'

// 课文例题：十万块，家里两厘，海那边五厘，今天 7.20 换一块洋钱
const P = 100000, ID = .02, IF = .05, S0 = 7.2
const FOR = P / S0 * (1 + IF) /* 14,583.33 块洋钱 */, F = S0 * (1 + ID) / (1 + IF) /* 6.9943 */, HOME = P * (1 + ID) /* 102,000 */, HIGH = FOR * S0 /* 105,000 */
const LOT: Record<string, number> = { a: 7.1, b: 6.8, c: 7.15 }, back = (s: number) => FOR * s // 103,542　99,167　104,271
const n0 = (v: number) => fmt(v, 0), d2 = (v: number) => fmt(v, 2)
const lot = (c: FrameCtx) => LOT[String(c.vars.lot || 'a')] ?? LOT.a

/* —— 水有多高，就是十万块变成了多少 —— 一千块高 42 像素 */
const PX = .042, Y0 = 620, yy = (v: number) => Y0 - (v - P) * PX
const G1 = 600, G2 = 1010, BED = 720
const Gate = ({ x, open, top }: { x: number; open: number; top: number }) => { const h = BED - top; return <g transform={`translate(0 ${-open * (h + 26)})`}><rect x={x - 17} y={top} width={34} height={h} fill="#6b3b22" stroke="#2b140c" strokeWidth="5" />{Array.from({ length: Math.floor(h / 52) }, (_, i) => <path key={i} d={`M${x - 17} ${top + 26 + i * 52}h34`} stroke="#c99a4c" strokeWidth="6" />)}</g> }
const Body = ({ c, x0, x1, y, seed = 0 }: { c: FrameCtx; x0: number; x1: number; y: number; seed?: number }) => <><path d={`M${wave(x0, x1, y, c.t + seed, 3, 14)}V${BED}H${x0}Z`} fill="#2a7480" opacity=".93" />{[0, 1, 2, 3, 4, 5].map(i => y + 34 + i * 42).filter(q => q < BED - 12).map((q, i) => <path key={i} d={`M${wave(x0 + 14 + i * 6, x1 - 18 - i * 7, q, c.t + i + seed, 2.4, 12)}`} fill="none" stroke="#cfe6dc" strokeWidth="2.6" opacity={.28 - i * .035} />)}<path d={`M${wave(x0, x1, y, c.t + seed, 3, 14)}`} fill="none" stroke={C.nijin} strokeWidth="6" /></>
interface LockP { c: FrameCtx; /** 0..1 过闸走到哪：0–.25 进闸，.25–.35 关门，.35–.7 放水，.7–.8 开门，.8–1 出闸 */ k: number; who?: 'azhou' | 'aman'; ruler?: boolean; num?: boolean; kids?: ReactNode }
/** 真船闸的侧剖面：左边是海那边的水，右边是家门口的水，中间一间闸室 */
function Lock({ c, k, who = 'azhou', ruler = true, num, kids }: LockP) {
  const q = (a: number, b: number) => ramp(k, a, b, E.io), hi = yy(HIGH), lo = yy(HOME), ch = lerp(hi, lo, q(.35, .7)), x = track(k, [[0, 270], [.25, 805], [.8, 805], [1, 1290]]), by = k < .25 ? hi : k > .8 ? lo : ch, v = P + (Y0 - by) / PX
  return <><g transform="translate(-160 -300) scale(1.2)"><Backdrop set="river" soft={.4} depth={1} /></g>
    <Body c={c} x0={-300} x1={G1} y={hi} /><Body c={c} x0={G1} x1={G2} y={ch} seed={3} /><Body c={c} x0={G2} x1={1900} y={lo} seed={6} />
    {k > .35 && k < .7 && [0, 1].map(i => <path key={i} d={`M${G2 + 14} ${680 + i * 20}q46 -4 74 26`} fill="none" stroke="#e6f2e8" strokeWidth={14 - i * 5} strokeDasharray="22 12" strokeDashoffset={-c.t * 210} strokeLinecap="round" />)}
    <g transform={`translate(${x} ${by + Math.sin(c.t * 2) * 3})`}><Actor c={c} who={who} pose={(who === 'azhou' ? 'look' : 'proud') as never} x={-52} y={-24} h={150} shadow={false} /><Pile x={48} y={-26} n={(v - 9e4) / 1000} w={42} per={6} cols={3} /><Boat c={c} kind="skiff" x={0} y={6} w={300} wake={false} /></g>
    <Gate x={G1} open={1 - q(.25, .35)} top={hi - 60} /><Gate x={G2} open={q(.7, .8)} top={hi - 60} />
    <Stone x={-300} y={BED} w={2300} h={400} seed={4} /><path d="M-300 720H2000" stroke={C.zhe} strokeWidth="6" />
    {[G1, G2].map(g => <g key={g}><path d={`M${g - 40} ${hi - 74}h80v18h-80Z`} fill="#c2ab7d" stroke={C.zhe} strokeWidth="4" /><path d={`M${g - 28} ${hi - 74}V${hi - 330}M${g + 28} ${hi - 74}V${hi - 330}M${g - 44} ${hi - 330}h88`} stroke="#5a3318" strokeWidth="13" /></g>)}
    {ruler && <g>{([[HIGH, '海那边 五厘'], [HOME, '家门口 两厘']] as const).map(([v, s], i) => <g key={s}><path d={i ? `M${G2 + 30} ${yy(v)}H1600` : `M0 ${yy(v)}H${G1 - 30}`} stroke="#f6e6c8" strokeWidth="4" strokeDasharray="16 12" opacity=".9" /><Tag x={i ? 1226 : 400} y={yy(v) + 62} size={38}>{s}</Tag></g>)}</g>}
    {num && <T x={x} y={by - 205} size={64} halo color={C.zhusha}>{n0(Math.round(v / 100) * 100)}</T>}{kids}</>
}
/** 一支签 */
const Stick = ({ x, y, h = 300, text, lift = 0, hot }: { x: number; y: number; h?: number; text?: string; lift?: number; hot?: boolean }) => <g transform={`translate(${x} ${y - lift})`}><path d={`M-30 0V${-h + 16}Q-30 ${-h - 8} 0 ${-h - 8}Q30 ${-h - 8} 30 ${-h + 16}V0Z`} fill="#dcb873" stroke={C.zhe} strokeWidth="5" /><path d={`M-30 ${-h + 40}H30`} stroke={hot ? C.zhusha : '#a0653a'} strokeWidth="13" />{text && [...text].map((ch, i) => <T key={i} x={0} y={-h + 92 + i * 40} size={38} color={C.zhusha}>{ch}</T>)}</g>
const Cup = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-120 -190H120L104 0H-104Z" fill="#7a3f22" stroke="#33170c" strokeWidth="6" /><path d="M-117 -150H117M-108 -40H108" stroke="#c99a4c" strokeWidth="9" /><T x={0} y={-72} size={62} color="#ecc878">风</T></g>

const say = (first: string): Line[] => [{ who: 'qianpo', text: `${first}六块九毛九。`, style: 'pleasant, precise' }, { who: 'azhou', text: '比今天还低两毛一？你宰人哪！', style: 'outraged' }, { who: 'qianpo', text: '那边多给你的利钱，这个价里正好扣回来。', style: 'calm, matter of fact' }]
const film: Film = {
  id: 'exchange-rate', title: '过闸', music: 'xing',
  logline: '海那边利钱五厘，这边两厘。阿满箱子都搬上船了，才想起来：钱还得换回来。',
  poster: { beat: 'open', t: 5.2 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, f: .8 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'azhou', text: '海那边存一年，利钱五厘！咱们这儿，才两厘！', style: 'bursting with news' },
        { who: 'aman', text: '差着三厘？这不白捡嘛！搬，全搬上船！', style: 'instantly sold, rushing' },
        { who: 'laozhou', text: '慢着。换成洋钱，明年还得换回来呢。', style: 'raising a finger' },
      ],
      scene: c => { const a = c.at(1) - .1, d = c.at(2) - .1; return <Cam c={c} path={[[0, 1000, 440, 1.3], [a, 1000, 440, 1.3], [a + .6, 640, 450, 1.12], [d, 700, 450, 1.1], [d + .7, 460, 440, 1.3]]}><Backdrop set="market" />
        {[0, 1, 2].map(i => <Prop key={i} name="chest" x={[900, 960, 930][i]} y={[856, 760, 860][i] - (i === 1 ? -100 : 0) - (i === 2 ? 118 : 0)} w={150} />)}
        <Actor c={c} who="azhou" pose="hail" face="L" x={1180} y={856} h={660} /><Actor c={c} who="aman" pose={[[0, 'think'], [a, 'cheer'], [c.at(2, .3), 'shock']]} x={690} y={852} h={630} face={[[0, 'R'], [d, 'L']]} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [d, 'wait']]} face="R" x={270} y={856} h={640} /></Cam> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'fade', cues: [{ at: { line: 0, f: .3 }, sfx: 'coin', gain: .5 }, { at: { line: 1, f: .7 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '今天，七块二换一块洋钱。', style: 'laying it out' },
        { who: 'laozhou', text: '十万块换过去，存一年。要是还按七块二换回来，十万五千。', style: 'laying it out, dry' },
      ],
      scene: c => { const st = [[260, n0(P), '十万块', c.at(0, .3)], [640, n0(P / S0), '块洋钱', c.at(1, .1)], [1010, n0(FOR), '块洋钱，一年后', c.at(1, .35)], [1370, n0(HIGH), '？', c.at(1, .8)]] as const; return <Cam c={c} path={[[0, 520, 440, 1.25], [c.at(1), 620, 440, 1.12], [c.at(1, .7), 800, 450, 1]]}><Backdrop set="study" soft={.8} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".3" />
        {st.map(([x, v, s, t0], i) => { const k = ramp(c.t, t0, t0 + .5, E.out); return k > 0 && <g key={i} opacity={k} transform={`translate(0 ${(1 - k) * 40})`}>{i % 3 ? <g>{[0, 1, 2].map(j => <g key={j}><ellipse cx={x + (j - 1) * 62} cy={560 - (j % 2) * 26} rx={48} ry={48} fill="#cfd4d2" stroke="#5d6b70" strokeWidth="6" /><T x={x + (j - 1) * 62} y={574 - (j % 2) * 26} size={40} color="#4a585e">洋</T></g>)}</g> : <Pile x={x} y={620} n={i ? 10.5 : 10} w={92} per={5} cols={2} />}
          <T x={x} y={340} size={i === 3 ? 82 : 72} halo color={i === 3 ? C.zhusha : C.mo}>{v}</T><T x={x} y={400} size={38} halo>{i === 3 ? '要是还按 7.20' : s}</T></g> })}
        {[[450, '÷ 7.20', c.at(1, .08)], [825, '× 1.05', c.at(1, .32)], [1195, '× 7.20', c.at(1, .72)]].map(([x, s, t0]) => <T key={s as string} x={x as number} y={250} size={44} halo color={C.shiqing} o={ramp(c.t, t0 as number, (t0 as number) + .4)}>{s as string}</T>)}</Cam> },
    },
    {
      kind: 'guess', id: 'fwd', min: 6.5, max: 7.9, step: .05, start: 7.2, auto: 7.2, truth: F, show: '{} 元', bands: [{ max: 6.88, id: 'low' }, { max: 7.12, id: 'near' }, { max: 7.9, id: 'high' }],
      lines: [{ who: 'qianpo', text: '明年换回来的价，我今天就肯跟你说定。你猜，我给几块几？', style: 'sly, inviting' }],
      prompt: '今天 7.20。一年后换回来，她今天肯说定的价是多少？',
      scene: c => { const v = +c.vars.fwd; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="bank" soft={.7} /><Actor c={c} who="qianpo" pose="invite" x={1240} y={1100} h={940} shadow={false} />
        <Slip x={560} y={360} h={560} cols={['明年今日', '一块洋钱换']} size={46} top={.1} /><BigNum v={v} x={560} y={580} size={78} fmt={q => `${d2(q)}？`} color={C.zhusha} /><Tag x={240} y={190} size={42}>今天 7.20</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'told', enter: 'cut', cues: [{ at: { line: 0, f: .5 }, sfx: 'stamp', gain: .7 }],
      lines: { by: 'fwd', cases: { low: say('我没那么狠。'), near: say('你心里有数嘛。'), high: say('想得倒美。') }, fallback: say('') },
      scene: c => { const a = c.at(1) - .1, d = c.at(2), k = c.t > c.at(0, .45); return <Cam c={c} path={[[0, 800, 450, 1.02], [a, 800, 450, 1.02], [a + .5, 560, 440, 1.18], [d, 560, 440, 1.18], [d + .7, 900, 440, 1.04]]}><Backdrop set="bank" soft={.7} /><Actor c={c} who="azhou" pose={[[0, 'muse'], [a, 'oops']]} x={[[d, 250], [d + .6, -260]]} y={1130} h={900} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [d, 'weigh']]} x={1360} y={1100} h={940} shadow={false} />
        {c.t < d + .1 ? <g><Slip x={740} y={360} h={560} cols={['明年今日', '一块洋钱换']} size={46} top={.1} /><T x={740} y={585} size={104} color={C.zhusha}>{k ? d2(F) : ''}</T>{!k && <T x={740} y={585} size={80}>……</T>}{Math.abs(+(c.vars.fwd ?? F) - F) > .03 && k && <Tag x={740} y={668} size={36} color={C.shiqing}>{`你猜 ${d2(+(c.vars.fwd ?? 0))}`}</Tag>}</g>
          : <><Scroll x={760} y={330} w={940} h={470} open={ramp(c.t, d - .1, d + .5, E.out)}><T x={760} y={455} size={40}>1.02 是家里两厘，1.05 是那边五厘</T></Scroll><Formula c={c} x={760} y={310} size={62} at={d} tex={String.raw`7.20\times\frac{\k{a}{1.02}}{\k{b}{1.05}}=\k{f}{6.99}`} parts={{ a: { at: d + .2, color: C.shilv }, b: { at: c.at(2, .3), color: C.shiqing }, f: { at: c.at(2, .6), color: C.zhusha } }} /></>}</Cam> },
    },
    {
      kind: 'shot', id: 'lock', enter: 'scroll', pad: 1.2, cues: [{ at: { line: 0, f: .75 }, sfx: 'wood', gain: .8 }, { at: { line: 1, dt: .1 }, sfx: 'water', gain: .8 }],
      lines: [
        { who: 'narrator', text: '那边水高，船浮得也高。回家，得过一道船闸。闸门一关。', style: 'calm, watching' },
        { who: 'narrator', text: '放水。十万五千，落成十万零两千。', style: 'watching it sink' },
        { who: 'narrator', text: '跟老老实实存在家里，一样多。', style: 'dry' },
      ],
      scene: c => { const k = track(c.t, [[0, 0], [c.at(0, .3), .02], [c.at(0, .72), .25, E.io], [c.at(0, 1), .35, E.lin], [c.at(1), .35], [c.at(1, 1), .7, E.lin], [c.at(2, .1), .8, E.lin], [c.dur - .3, 1, E.io]]); return <Cam c={c} path={[[0, 500, 440, 1.25], [c.at(0, .7), 760, 450, 1.15], [c.at(1), 800, 470, 1.25], [c.at(1, 1), 800, 470, 1.25], [c.dur - .6, 800, 450, 1]]}><Lock c={c} k={k} num={c.t < c.dur} /></Cam> },
    },
    {
      kind: 'choose', id: 'hedge', enter: 'fade', auto: 'lock',
      lines: [
        { who: 'qianpo', text: '今天说定价钱，叫锁汇，走我的闸。', style: 'businesslike' },
        { who: 'qianpo', text: '不说定，就从外海绕。到时候换几块几，看风。', style: 'hinting at danger' },
      ],
      prompt: '你是阿满：锁，还是不锁？', options: [{ id: 'lock', text: '锁汇，走船闸' }, { id: 'sea', text: '不锁，绕外海' }],
      scene: c => { const v = String(c.vars.hedge); return <Cam c={c} path={[[0, 800, 450, 1.04], [2, 800, 450, 1]]}><g transform="translate(-160 -200) scale(1.2)"><Backdrop set="river" soft={.4} depth={1} /></g>
        <g opacity={v === 'sea' ? .55 : 1}><path d={`M${wave(-200, 330, 520, c.t, 3, 12)}V1000H-200Z`} fill="#2a7480" /><path d={`M${wave(330, 700, 652, c.t + 2, 3, 10)}V1000H330Z`} fill="#2a7480" /><path d={`M${wave(-200, 330, 520, c.t, 3, 12)}M${wave(330, 700, 652, c.t + 2, 3, 10)}`} stroke={C.nijin} strokeWidth="6" fill="none" />{[0, 1, 2, 3].map(i => <path key={i} d={`M${wave(-180, 310, 570 + i * 46, c.t + i, 3, 12)}`} stroke="#cfe6dc" strokeWidth="3" opacity=".25" fill="none" />)}
          <rect x={311} y={400} width={38} height={600} fill="#6b3b22" stroke="#2b140c" strokeWidth="5" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M311 ${430 + i * 52}h38`} stroke="#c99a4c" strokeWidth="6" />)}<path d="M286 400V150M374 400V150M268 150h124" stroke="#5a3318" strokeWidth="13" /><Prop name="skiff" x={160} y={542} w={230} /><Tag x={330} y={300} size={44} color={v === 'lock' ? C.zhusha : C.mo}>船闸：说定 6.99</Tag></g>
        <g opacity={v === 'lock' ? .55 : 1}>{[0, 1, 2, 3].map(i => <path key={i} d={`M${wave(900, 1800, 662 + i * 50, c.t * 2.2 + i * 2, 17 + i * 3, 40)}V1000H900Z`} fill={['#1d5c87', '#2a7480', '#23656f', '#1f5c69'][i]} stroke="#e6f2e8" strokeWidth="4" />)}<g transform={`translate(1310 ${650 + sway(c.t, 16, 2.2)}) rotate(${sway(c.t, 9, 2.2, .3)})`}><Prop name="ship" x={0} y={22} w={330} flip /></g><Tag x={1310} y={240} size={44} color={v === 'sea' ? C.zhusha : C.mo}>外海：到时候看风</Tag></g>
        <Stone x={620} y={650} w={360} h={400} seed={7} /><path d="M604 632H996v22H604Z" fill="#c2ab7d" stroke={C.zhe} strokeWidth="4" />
        <Actor c={c} who="aman" pose={v ? 'point' : 'think'} face={v === 'lock' ? 'L' : 'R'} x={800} y={638} h={500} /></Cam> },
    },
    {
      kind: 'choose', id: 'lot', enter: 'cut', auto: 'b', cues: [{ at: .4, sfx: 'wood', gain: .6 }],
      lines: [{ who: 'azhou', text: '我可不锁！明年刮什么风，你替我抽一支！', style: 'daring, grinning' }],
      prompt: '替阿舟抽一支签：明年换回来，几块几？', options: [{ id: 'a', text: '左边那支' }, { id: 'b', text: '中间那支' }, { id: 'c', text: '右边那支' }],
      scene: c => { const v = String(c.vars.lot); return <Cam c={c} path={[[0, 800, 450, 1.06], [1.6, 800, 450, 1]]}><g transform="translate(-160 -200) scale(1.2)"><Backdrop set="river" soft={.7} depth={1} /></g><Night o={.12} />
        {(['a', 'b', 'c'] as const).map((id, i) => <g key={id} transform={`rotate(${(i - 1) * 9} 1010 640)`}><Stick x={1010 + (i - 1) * 74} y={560} h={320} lift={v === id ? 66 : 0} hot={v === id} /></g>)}<Cup x={1010} y={690} s={1.18} /><Actor c={c} who="azhou" pose="hail" x={400} y={1080} h={900} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'wind', enter: 'cut', pad: .7, cues: vars => [{ at: .2, sfx: 'whoosh', gain: .6 }, { at: { line: 0, f: .5 }, sfx: vars.lot === 'b' ? 'drum' : 'coins', gain: .7 }],
      lines: { by: 'lot', cases: {
        a: [{ who: 'azhou', text: '七块一！比锁了的，多赚一千五百四十二！', style: 'jubilant' }],
        b: [{ who: 'azhou', text: '六块八？十万出去，九万九千一百六十七回来……', style: 'voice sinking' }],
        c: [{ who: 'azhou', text: '七块一毛五！比锁了的，多赚两千两百七十一块！', style: 'jubilant' }],
      }, fallback: [] },
      scene: c => { const s = lot(c), v = back(s), k = ramp(c.t, c.at(0, .15), c.at(0, .8), E.io), y = lerp(yy(HIGH), yy(v), k), bad = v < HOME; return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><g transform="translate(-160 -260) scale(1.2)"><Backdrop set="river" soft={.4} depth={1} /></g><Night o={bad ? .34 * k : 0} />
        <path d={`M${wave(-300, 1900, y, c.t * 2.4, 13)}V1200H-300Z`} fill="#22626f" opacity=".95" />{[0, 1, 2, 3].map(i => <path key={i} d={`M${wave(-300, 1900, y + 44 + i * 46, c.t * 2 + i * 2, 9)}`} fill="none" stroke="#e6f2e8" strokeWidth="4" opacity={.3 - i * .05} />)}
        {([[HOME, '锁了的 102,000', C.shilv], [P, '本钱 100,000', C.mo]] as const).map(([q, s2, col]) => <g key={s2}><path d={`M620 ${yy(q)}H1600`} stroke="#f6e6c8" strokeWidth="5" strokeDasharray="18 12" /><Tag x={1370} y={yy(q)} size={38} color={col}>{s2}</Tag></g>)}
        <g transform={`translate(760 ${y + 20 + sway(c.t, 7, 1.9)}) rotate(${sway(c.t, bad ? 8 : 4, 1.7, .2)})`}><Actor c={c} who="azhou" pose={bad ? [[0, 'look'], [c.at(0, .3), 'oops']] : [[0, 'look'], [c.at(0, .2), 'hail']]} x={-60} y={-34} h={210} shadow={false} /><Pile x={70} y={-30} n={(lerp(HIGH, v, k) - 9e4) / 1000} w={44} per={6} cols={3} /><Boat c={c} kind="skiff" x={0} y={10} w={400} wake={false} /></g>
        <g transform="translate(250 560) rotate(-7)"><Stick x={0} y={0} h={360} text={s === 7.1 ? '七块一' : s === 6.8 ? '六块八' : '七块一五'} hot /></g><T x={760} y={Math.max(120, y - 285)} size={84} halo color={bad ? C.zhusha : C.shilv}>{n0(lerp(HIGH, v, k))}</T></Cam> },
    },
    {
      kind: 'shot', id: 'aman', enter: 'fade',
      lines: { by: 'hedge', cases: {
        lock: [{ who: 'aman', text: '签上写什么，我都是十万零两千。', style: 'serene, a little smug' }, { who: 'qianpo', text: '踏实是踏实。那三厘，也没你的份。', style: 'amused' }],
        sea: [{ who: 'aman', text: '我也在他船上！这一年，没睡过一个整觉！', style: 'frazzled, clutching the rail' }, { who: 'qianpo', text: '那三厘不是白给的，是买你这份睡不着。', style: 'amused' }],
      }, fallback: [] },
      scene: c => { const l = c.vars.hedge !== 'sea', a = c.at(1) - .1; return <Cam c={c} path={[[0, 560, 450, 1.18], [a, 560, 450, 1.18], [a + .7, 1000, 450, 1.16]]}><Backdrop set="market" /><Actor c={c} who="aman" pose={l ? [[0, 'proud'], [c.at(1, .5), 'doubt']] : [[0, 'shock'], [c.at(1, .5), 'regret']]} x={500} y={856} h={680} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [a, 'giggle']]} x={1140} y={858} h={680} />
        <g transform="translate(800 0)"><Prop name="chest" x={0} y={850} w={190} shadow /><Pile x={0} y={742} n={((l ? HOME : back(lot(c))) - 9e4) / 1000} w={48} per={6} cols={3} /><Tag x={0} y={600} size={44} color={l ? C.shilv : C.zhusha}>{n0(l ? HOME : back(lot(c)))}</Tag></g></Cam> },
    },
    {
      kind: 'shot', id: 'carry', enter: 'scroll', pad: .8, cues: [{ at: { line: 1, f: .35 }, sfx: 'drum', gain: .8 }],
      lines: [
        { who: 'laozhou', text: '不锁的便宜，常常真有人占着。一年一点，一年一点。', style: 'fair-minded' },
        { who: 'laozhou', text: '可风一掉头，几天就能赔光几年的。', style: 'quiet warning' },
      ],
      scene: c => { const k = track(c.t, [[.3, 0], [c.at(1, .25), .8, E.lin], [c.at(1, .5), 1, E.in], [c.dur, 1]]), Y = (u: number) => u < .8 ? 560 - u * 430 - Math.sin(u * 46) * 9 : 216 + ((u - .8) / .2) ** 1.4 * 400, X = (u: number) => u < .8 ? 130 + u * 1500 : 1330 + (u - .8) * 480, n = 90, pts = Array.from({ length: n + 1 }, (_, i) => k * i / n).map(u => `${X(u).toFixed(1)} ${Y(u).toFixed(1)}`), x = X(k), y = Y(k), fall = k > .8 && k < 1; return <Cam c={c} path={[[0, 420, 480, 1.4], [c.at(1) - .2, 900, 420, 1.15], [c.dur, 800, 440, 1]]}><g transform="translate(-160 -200) scale(1.2)"><Backdrop set="river" soft={.5} depth={1} /></g><Night o={.3 * ramp(k, .8, 1)} />
        <path d={`M-300 ${Y(0)}L${pts.join('L')}L${k >= 1 ? `1900 ${Y(1)}L1900` : x} 1000H-300Z`} fill="#22626f" opacity=".9" /><path d={`M-300 ${Y(0)}L${pts.join('L')}${k >= 1 ? `H1900` : ''}`} fill="none" stroke={C.nijin} strokeWidth="9" />
        <g transform={`translate(${x} ${y - 4}) rotate(${fall ? 48 : k >= 1 ? 12 + sway(c.t, 4, 1.5) : -14})`}><Actor c={c} who="azhou" pose={k > .8 ? 'oops' : 'look'} x={-20} y={-14} h={130} shadow={false} /><Prop name="skiff" x={0} y={10} w={210} /></g>
        {k > .5 && <Tag x={690} y={600} size={42}>几年攒下的</Tag>}{k >= 1 && <Tag x={1120} y={600} size={42} color={C.zhusha}>几天没了</Tag>}</Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.6, cues: [{ at: { line: 1, dt: -.6 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'azhou', text: '那多出来的三厘利，本来是谁的？', style: 'thoughtful, quiet for once', rest: .9 },
        { who: 'qianpo', text: '风的。', style: 'light, with a smile', read: '是风的。' },
      ],
      scene: c => { const w = c.at(1) - .7; return <Cam c={c} path={[[0, 800, 460, 1.16], [c.dur, 800, 440, 1]]}><g transform="translate(-160 -120) scale(1.2)"><Backdrop set="river" depth={1} /></g>
        <path d="M-200 742Q400 716 900 744T1900 730V1200H-200Z" fill="#7a5434" stroke={C.zhe} strokeWidth="6" />{Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${-120 + i * 112} 732L${-220 + i * 126} 1000`} stroke={C.zhe} strokeWidth="4" opacity=".45" />)}
        <Actor c={c} who="azhou" pose="muse" face="L" x={560} y={856} h={690} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={1040} y={856} h={690} />
        {Array.from({ length: 12 }, (_, i) => { const u = clamp((c.t - w - i * .12) / 2.6); return u > 0 && u < 1 && <Coin key={i} x={lerp(-80, 1750, u)} y={250 + i * 31 + Math.sin(u * 9 + i) * 46} w={34} turn={Math.cos(u * 14 + i)} /> })}{[0, 1, 2, 3].map(i => { const u = clamp((c.t - w - i * .2) / 1.8); return u > 0 && u < 1 && <path key={i} d={`M${lerp(-400, 1500, u)} ${200 + i * 120}q150 -44 300 0t260 -6`} fill="none" stroke="#fbf4de" strokeWidth="6" strokeLinecap="round" opacity={Math.sin(u * Math.PI) * .8} /> })}</Cam> },
    },
  ],
}

export default film

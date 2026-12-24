import type { ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, Clip, E, Formula, Prop, Scroll, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Night, Snow, wave } from './_hai.tsx'

// 课文：垫头从 2% 提到 5%，十块本钱撑得起的货从 500 掉到 200，得扔 300，六成。货一件没坏
const OWN = 10, HU = OWN / .02 /* 500 */, CAN = OWN / .05 /* 200 */, CUT = HU - CAN /* 300 */, DROP = .03
// 货跌三个点以后，摆多少还不用扔：10 − .03v ≥ 5% × .97v → v ≤ 127
const SAFE = OWN / (DROP + .05 * (1 - DROP)), n0 = (v: number) => fmt(v, 0)

/* —— 冰 —— 站在岸上看过去的一片江面，上沿 y=430 */
const TOP = 430
const Ice = ({ c, dark = 0, children }: { c: FrameCtx; dark?: number; children?: ReactNode }) => <><g transform="translate(-160 -190) scale(1.2)"><Backdrop set="river" soft={.3} depth={1} /></g>
  <path d={`M-300 ${TOP + 8}Q200 ${TOP - 12} 800 ${TOP + 2}T1900 ${TOP}V1300H-300Z`} fill="#c9dcd8" /><path d={`M-300 ${TOP + 8}Q200 ${TOP - 12} 800 ${TOP + 2}T1900 ${TOP}`} fill="none" stroke="#f6f4e6" strokeWidth="9" />
  {Array.from({ length: 26 }, (_, i) => { const y = TOP + 24 + hash(i, 1) ** 1.4 * 420, x = hash(i, 2) * 1900 - 150, w = (60 + hash(i, 3) * 190) * (.5 + (y - TOP) / 400); return <path key={i} d={`M${x} ${y}l${w} ${-w * .07}`} stroke={i % 3 ? '#eef6f0' : '#8fb3b1'} strokeWidth={2 + (y - TOP) / 130} opacity=".7" strokeLinecap="round" /> })}
  {dark > 0 && <Night o={dark} />}{children}</>
/** 一条裂纹，顺着 pts 长出去，k 是长到哪儿 */
function Crack({ pts, k, w = 12, seed = 1 }: { pts: [number, number][]; k: number; w?: number; seed?: number }) {
  if (k <= 0) return null
  const all: [number, number][] = []; pts.slice(1).forEach((b, i) => { const a = pts[i], n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 46)); for (let j = 0; j < n; j++) { const u = j / n; all.push([lerp(a[0], b[0], u) + (hash(i * 40 + j, seed) - .5) * 26, lerp(a[1], b[1], u) + (hash(i * 40 + j, seed + 4) - .5) * 38]) } }); all.push(pts[pts.length - 1])
  const m = Math.max(2, Math.ceil(all.length * k)), q = all.slice(0, m), d = 'M' + q.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke="#f7fbf4" strokeWidth={w + 9} opacity=".85" /><path d={d} stroke="#123f52" strokeWidth={w} />{q.map((p, i) => i % 3 === 1 && i < m - 1 && <path key={i} d={`M${p[0]} ${p[1]}l${(hash(i, seed + 9) - .5) * 90} ${(hash(i, seed + 7) > .5 ? 1 : -1) * (26 + hash(i, seed + 8) * 40)}l${(hash(i, 3) - .5) * 60} 18`} stroke="#123f52" strokeWidth={w * .45} />)}</g>
}
/** 一摊：本钱是脚下那一只深箱子，往上全是隔夜借来的。goods 是货值，一箱五十块 */
function Stall({ x, y, s = 1, goods, own = true, sink = 0, tilt = 0, flag, red }: { x: number; y: number; s?: number; goods: number; own?: boolean; sink?: number; tilt?: number; flag?: string; red?: boolean }) {
  const k = goods / 50, n = Math.ceil(k - 1e-9)
  return <Clip x={-400} y={-400} w={2500} h={y + 400 + 6 * s}><g transform={`translate(${x} ${y + sink * 230 * s}) scale(${s}) rotate(${tilt})`}>
    <Umbrella x={-92} y={0} h={150} open={1} red={red} stand={330} /><path d="M-160 -64H160V-44H-160ZM-140 -44v44h18v-44M122 -44v44h18v-44" fill="#8a5a2b" stroke={C.zhe} strokeWidth="4" />
    {Array.from({ length: n }, (_, i) => { const r = Math.floor(i / 2), q = clamp(k - i, .25); return <Prop key={i} name="chest" x={-18 + (i % 2) * 112 + (hash(i, 6) - .5) * 14} y={-62 - r * 72} w={112} o={q < 1 ? .55 + q * .45 : 1} /> })}
    {own && <g transform="translate(-112 -64)"><rect x={-34} y={-44} width={68} height={44} fill={C.zhusha} stroke={C.zhe} strokeWidth="4" /><T x={0} y={-10} size={34} color="#f6e6c8">本</T></g>}
    {flag && <Tag x={0} y={42} size={34}>{flag}</Tag>}</g></Clip>
}
const Rope = ({ a, b, sag = 40, k = 1, cut, half }: { a: [number, number]; b: [number, number]; sag?: number; k?: number; cut?: number; half?: boolean }) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2]; return cut ? <><path d={`M${a[0]} ${a[1]}q${30} ${120 * cut} ${50} ${150 * cut}`} fill="none" stroke="#6b4a22" strokeWidth="9" strokeLinecap="round" />{!half && <path d={`M${b[0]} ${b[1]}q${-30} ${120 * cut} ${-50} ${150 * cut}`} fill="none" stroke="#6b4a22" strokeWidth="9" strokeLinecap="round" />}</> : <><path d={`M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`} pathLength={1} strokeDasharray={`${k} 2`} fill="none" stroke="#4d3216" strokeWidth="11" strokeLinecap="round" /><path d={`M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`} pathLength={100} strokeDasharray={k < 1 ? '0 200' : '1 1.4'} fill="none" stroke="#d8b06a" strokeWidth="6" /></> }
/** 冰窟窿 */
const Hole = ({ c, x, y, w, k = 1 }: { c: FrameCtx; x: number; y: number; w: number; k?: number }) => k > 0 ? <g transform={`translate(${x} ${y}) scale(${k})`}><path d={`M${-w} 6L${-w * .7} -34L${-w * .2} -22L${w * .1} -44L${w * .6} -28L${w} 2L${w * .66} 36L${w * .16} 26L${-w * .3} 44L${-w * .74} 30Z`} fill="#123f52" stroke="#f7fbf4" strokeWidth="9" strokeLinejoin="round" /><path d={`M${wave(-w * .66, w * .66, 4, c.t, 4, 12)}`} fill="none" stroke="#7fb0b4" strokeWidth="4" /></g> : null
/** 远处一溜小摊，拿绳子拴着 */
const FAR = [[150, 512], [420, 500], [700, 508], [980, 498], [1250, 510], [1490, 502]] as const
const Row = ({ goods = 300, ropes = 1, sunk = () => 0 }: { goods?: number; ropes?: number; sunk?: (i: number) => number }) => <>{ropes > 0 && FAR.slice(1).map(([x, y], i) => <Rope key={i} a={[FAR[i][0] + 30, FAR[i][1] - 78]} b={[x - 40, y - 78]} sag={16} k={clamp(ropes * 5 - i)} />)}{FAR.map(([x, y], i) => sunk(i) < 1 && <Stall key={i} x={x} y={y} s={.42} goods={goods + (hash(i, 2) - .5) * 200} own={false} sink={sunk(i)} tilt={sunk(i) * 16} />)}</>

const BONE: Line[] = [
  { who: 'laozhou', text: '十块，如今只撑得起两百。要扔掉三百，六成。', style: 'flat, grave' },
  { who: 'narrator', text: '到这会儿，一块坏账都还没有呢。', style: 'quiet, chilling' },
]
const film: Film = {
  id: 'financial-crisis', title: '冰上集市', music: 'you',
  logline: '江面结了冰，大家在冰上摆摊，越摆越高。有天夜里，冰响了一声。',
  poster: { beat: 'fair', t: 5.4 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 0, dt: -.7 }, sfx: 'drum', gain: .9 }],
      lines: [
        { who: 'narrator', text: '年关前，有天夜里，冰上响了一声。', style: 'hushed', rest: .5 },
        { who: 'narrator', text: '这事，得从三天前说起。', style: 'storyteller settling in' },
      ],
      scene: c => { const k = ramp(c.t, c.at(0) - .7, c.at(0) + .5, E.out); return <Cam c={c} path={[[0, 640, 560, 1.7], [c.at(0), 700, 560, 1.6], [c.dur, 800, 450, 1]]}><Ice c={c} dark={.62}><Row /><Crack pts={[[1130, 940], [1010, 800], [1060, 700], [930, 620], [820, 585]]} k={k} w={13} /></Ice><Snow t={c.t} n={50} o={.7} /></Cam> },
    },
    {
      kind: 'shot', id: 'fair', enter: 'ink', pad: .5, cues: [{ at: .4, sfx: 'coins', gain: .35 }, { at: { line: 1, f: .9 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'husan', text: '十块本钱，借四百九，摆五百的货！涨一点点，本钱就翻番！', style: 'barker, delighted with himself' },
        { who: 'laozhou', text: '他借的，是隔夜钱。天亮还，天黑再借。', style: 'dry, to the audience' },
        { who: 'laozhou', text: '就像脚底下这冰，一夜一夜，重新冻。', style: 'glancing down at the ice' },
      ],
      scene: c => { const a = c.at(1) - .1; return <Cam c={c} path={[[0, 690, 450, 1.12], [a, 690, 450, 1.1], [a + .8, 960, 460, 1.06], [c.dur, 900, 480, 1.1]]}><Ice c={c}><Row /></Ice><Stall x={790} y={790} s={1.05} goods={HU} red />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2), 'smug']]} x={400} y={840} h={600} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [a, 'abacus'], [c.at(2), 'wait']]} x={1270} y={850} h={590} /></Cam> },
    },
    {
      kind: 'dial', id: 'mine', enter: 'fade', min: 10, max: 500, step: 10, start: 10, auto: 300, show: '摆 {} 块的货', bands: [{ max: 120, id: 'low' }, { max: 500, id: 'high' }],
      lines: [{ who: 'husan', text: '你也有十块本钱，摆多高？别那么小气！', style: 'egging her on' }],
      prompt: '你有 10 块本钱，多出来的全是隔夜借的。摆多少货？',
      scene: c => { const v = +c.vars.mine; return <Cam c={c} path={[[0, 800, 470, 1.03]]}><Ice c={c}><Row /></Ice><Stall x={900} y={690} s={.92} goods={v} /><Actor c={c} who="aman" pose={v > 300 ? 'cheer' : v > 120 ? 'proud' : 'think'} x={470} y={900} h={650} /><Actor c={c} who="husan" pose="hype" x={1390} y={960} h={650} />
        <Tag x={300} y={110} size={42} color={C.zhusha}>{`隔夜借 ${n0(v - OWN)}`}</Tag><Tag x={300} y={196} size={42}>{`货涨 2%，赚 ${fmt(v * .02, 1)}`}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'rope', enter: 'cut', cues: [{ at: .3, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .3 }, sfx: 'wood', gain: .5 }],
      lines: { by: 'mine', cases: {
        low: [{ who: 'aman', text: '赚头不大，够喝碗热汤。', style: 'content' }, TIE()],
        high: [{ who: 'aman', text: '这可比卖伞来得快！', style: 'giddy' }, TIE()],
      }, fallback: [] },
      scene: c => { const v = +(c.vars.mine ?? 300), a = c.at(1); return <Cam c={c} path={[[0, 640, 470, 1.2], [a, 640, 470, 1.2], [a + .8, 800, 450, 1]]}><Ice c={c}><Row ropes={0} />{<Row ropes={1} goods={300} />}</Ice>
        <Stall x={330} y={740} s={.82} goods={v} /><Stall x={830} y={740} s={.82} goods={HU} red /><Stall x={1330} y={740} s={.82} goods={350} />
        {c.t > a && <><Rope a={[460, 660]} b={[700, 660]} sag={44} k={ramp(c.t, c.at(1, .15), c.at(1, .45))} /><Rope a={[960, 660]} b={[1200, 660]} sag={44} k={ramp(c.t, c.at(1, .4), c.at(1, .7))} /></>}
        <Actor c={c} who="aman" pose={v > SAFE ? 'cheer' : 'proud'} x={565} y={860} h={500} /><Actor c={c} who="husan" pose="smug" x={1080} y={866} h={500} /></Cam> },
    },
    {
      kind: 'shot', id: 'warm', enter: 'scroll', cues: [{ at: { line: 0, dt: -.2 }, sfx: 'drop', gain: .7 }],
      lines: [
        { who: 'qianpo', text: '天暖了，我不踏实。一百块的货，自己得垫五块。昨天还是两块。', style: 'polite, immovable' },
        { who: 'husan', text: '我的货一件没坏！借条，一张没赖！', style: 'protesting' },
      ],
      scene: c => { const a = c.at(1) - .1, k = ramp(c.t, c.at(0, .3), c.at(0, .75), E.io), w = 74; return <Cam c={c} path={[[0, 960, 450, 1.12], [a, 900, 450, 1.05], [a + .7, 720, 450, 1.05]]}><Ice c={c}><Row /></Ice><rect x={-200} y={-200} width={2100} height={1300} fill="#f2c26a" opacity=".12" />
        {/* 一百块的货：竖着一根，底下红的是自己垫的 */}
        <g transform="translate(800 690)"><rect x={-w} y={-500} width={w * 2} height={500} fill="#c99a5c" stroke={C.zhe} strokeWidth="6" />{[1, 2, 3, 4].map(i => <path key={i} d={`M${-w} ${-i * 100}H${w}`} stroke={C.zhe} strokeWidth="3" opacity=".5" />)}<rect x={-w} y={-lerp(10, 25, k)} width={w * 2} height={lerp(10, 25, k)} fill={C.zhusha} stroke={C.zhe} strokeWidth="4" /><T x={0} y={-530} size={46} halo>100 块的货</T><T x={0} y={-250} size={44}>借来的</T><T x={w + 26} y={0} size={54} halo anchor="start" color={C.zhusha}>{`垫 ${k < .5 ? 2 : 5} 块`}</T></g>
        <Actor c={c} who="qianpo" pose="stern" x={1290} y={870} h={680} /><Actor c={c} who="husan" pose={[[0, 'smug'], [a, 'panic']]} x={350} y={866} h={660} face="R" /></Cam> },
    },
    {
      kind: 'guess', id: 'dump', enter: 'cut', min: 0, max: 500, step: 10, start: 0, auto: 100, truth: CUT, show: '扔 {} 块', bands: [{ max: 240, id: 'low' }, { max: 360, id: 'near' }, { max: 500, id: 'high' }],
      lines: [{ who: 'laozhou', text: '他还是那十块本钱，五百的货。你猜，今晚得扔掉多少？', style: 'quiet challenge' }],
      prompt: '每百块货改垫 5 块。10 块本钱、500 块货，扔多少？',
      scene: c => { const v = +c.vars.dump; return <Cam c={c} path={[[0, 800, 450, 1.02]]}><Ice c={c} dark={.16}><Row /></Ice><Stall x={640} y={690} s={1.05} goods={HU - v} red />{v > 0 && <g>{Array.from({ length: Math.ceil(v / 50) }, (_, i) => <Prop key={i} name="chest" x={1010 + (i % 4) * 118 + (hash(i, 3) - .5) * 20} y={692 - Math.floor(i / 4) * 76} w={112} rot={(hash(i, 8) - .5) * 12} />)}</g>}<Actor c={c} who="husan" pose="panic" x={270} y={960} h={660} face="R" /><T x={650} y={120} size={64} halo>{`留 ${n0(HU - v)}`}</T><T x={1190} y={v > 200 ? 440 : 540} size={64} halo color={C.zhusha}>{`扔 ${n0(v)}？`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'told', enter: 'cut', pad: 1, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .7 }, { at: { line: 1, f: .5 }, sfx: 'drum', gain: .6 }],
      lines: { by: 'dump', cases: {
        low: [{ who: 'laozhou', text: '哪有这么便宜。', style: 'sighing' }, ...BONE],
        near: [{ who: 'laozhou', text: '你算对了。', style: 'grave nod' }, ...BONE],
        high: [{ who: 'laozhou', text: '倒没有那么多，可也够呛。', style: 'grave' }, ...BONE],
      }, fallback: [] },
      scene: c => { const a = c.at(1, .5), k = ramp(c.t, a, a + .9, E.in), left = lerp(HU, CAN, k), d = c.at(2) - .1; return <Cam c={c} path={[[0, 760, 450, 1.04], [d, 760, 450, 1.04], [c.dur, 700, 500, 1.22]]}><Ice c={c} dark={lerp(.16, .42, ramp(c.t, d, d + 1))}><Row /></Ice><Stall x={640} y={690} s={1.05} goods={left} red />
        {Array.from({ length: 6 }, (_, i) => { const u = clamp((c.t - a - i * .12) / .7); return u > 0 && <Prop key={i} name="chest" x={lerp(700, 1040 + (i % 3) * 130, u)} y={lerp(420, 700 - Math.floor(i / 3) * 78, u) - Math.sin(u * Math.PI) * 180} w={112} rot={u * 360 * (i % 2 ? 1 : -1) + (hash(i, 8) - .5) * 14} /> })}
        <Actor c={c} who="husan" pose={[[0, 'panic'], [d, 'broke']]} x={270} y={960} h={660} face="R" />
        {c.t < d + .2 && c.t > c.at(1) ? <><Scroll x={860} y={170} w={820} h={250} open={ramp(c.t, c.at(1), c.at(1) + .5, E.out)} /><Formula c={c} x={860} y={170} size={62} at={c.at(1)} tex={String.raw`\k{a}{10}\div\k{b}{5\%}=\k{f}{200}`} parts={{ b: { at: c.at(1, .1), color: C.zhusha }, f: { at: c.at(1, .3), color: C.shiqing } }} /></> : null}
        {c.t > a + .9 && <T x={1170} y={488} size={76} halo color={C.zhusha}>扔 300</T>}{c.t > a + .9 && Math.abs(+(c.vars.dump ?? CUT) - CUT) > 4 && c.t < d && <Tag x={1170} y={385} size={36} color={C.shiqing}>{`你猜 ${n0(+(c.vars.dump ?? 0))}`}</Tag>}</Cam> },
    },
    {
      kind: 'shot', id: 'fire', enter: 'cut', cues: [0, 1, 2, 3].map(i => ({ at: { line: 1, f: .1 + i * .22 }, sfx: 'wood' as const, gain: .5 })),
      lines: [
        { who: 'husan', text: '贱卖了！贱卖了！', style: 'hoarse, desperate' },
        { who: 'narrator', text: '一街的人一起扔，货就更不值钱。跌一截，又得再扔一截。', style: 'quickening' },
      ],
      scene: c => { const k = ramp(c.t, c.at(0), c.dur - .4, E.lin), p = Math.round(lerp(100, 97, clamp(Math.floor(k * 4.2) / 4))); return <Cam c={c} path={[[0, 520, 450, 1.14], [c.at(1) - .1, 560, 450, 1.12], [c.at(1) + .8, 800, 450, 1]]}><Ice c={c} dark={.32}><Row goods={lerp(320, 110, k)} /></Ice>
        {Array.from({ length: 34 }, (_, i) => { const t0 = i / 34 * (c.dur - 1), u = clamp((c.t - t0) / .9), x1 = 480 + hash(i, 4) * 1080, y1 = 610 + hash(i, 5) * 250; return u > 0 && <Prop key={i} name="chest" x={lerp(FAR[i % 6][0], x1, u)} y={lerp(470, y1, u) - Math.sin(u * Math.PI) * 170} w={lerp(46, 70 + (y1 - 600) * .18, u)} rot={u * 300 * (i % 2 ? 1 : -1) + (hash(i, 8) - .5) * 40} /> })}
        <Actor c={c} who="husan" pose="hype" x={250} y={880} h={640} face="R" /><g transform="translate(960 250)"><rect x={-250} y={-110} width={500} height={190} fill="#f0dfb4" stroke={C.zhe} strokeWidth="7" /><T x={0} y={-38} size={40}>原来 100 块的货</T><T x={0} y={48} size={74} color={C.zhusha}>{`只值 ${p}`}</T></g></Cam> },
    },
    {
      kind: 'shot', id: 'rot', enter: 'fade', cues: [{ at: { line: 1, f: .4 }, sfx: 'drum', gain: .7 }],
      lines: [
        { who: 'laozhou', text: '真烂了的，就角落这一小筐，几张旧借条。', style: 'crouching over the evidence' },
        { who: 'laozhou', text: '可谁手里沾着，说不清。干脆，谁都不借了。', style: 'weary' },
      ],
      scene: c => { const b = c.at(1), k = ramp(c.t, c.at(1, .3), c.dur - .2, E.io); return <Cam c={c} path={[[0, 460, 600, 1.7], [b - .1, 480, 590, 1.6], [b + 1.1, 800, 450, 1]]}><Ice c={c} dark={.36}><Row goods={110} /></Ice><Crack pts={[[330, 720], [470, 650], [620, 690], [800, 610], [980, 660], [1180, 590], [1390, 640], [1700, 560]]} k={k} w={13} seed={3} />
        <g transform="translate(330 750)">{[0, 1, 2, 3].map(i => <g key={i} transform={`rotate(${-34 + i * 22}) translate(0 -96)`}><rect x={-26} y={-58} width={52} height={104} fill="#cdb98a" stroke={C.zhe} strokeWidth="4" /><path d="M-12 -40V30M8 -44V22" stroke="#5a3318" strokeWidth="5" /></g>)}<path d="M-92 -84H92L70 0H-70Z" fill="#9a6a34" stroke={C.zhe} strokeWidth="6" /><path d="M-86 -58H86M-80 -32H80M-50 -84L-40 0M0 -84V0M50 -84L40 0" stroke={C.zhe} strokeWidth="4" opacity=".6" /></g>
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [b, 'sigh']]} x={650} y={870} h={560} /></Cam> },
    },
    {
      kind: 'choose', id: 'act', enter: 'cut', auto: 'wait', cues: [{ at: .3, sfx: 'drum', gain: .5 }],
      lines: [{ who: 'aman', text: '冰裂过来了！怎么办？', style: 'urgent' }],
      prompt: '裂纹顺着绳子过来了。你先做什么？', options: [{ id: 'cut', text: '砍断绳子' }, { id: 'sell', text: '赶紧扔货' }, { id: 'wait', text: '等总库的板子' }],
      scene: c => { const v = +(c.vars.mine ?? 300), h = String(c.vars.act), k = ramp(c.t, 0, 2.6, E.io); return <Cam c={c} path={[[0, 800, 470, 1.1], [2, 800, 460, 1.02]]}><Ice c={c} dark={.36}><Row goods={110} /></Ice><Hole c={c} x={1230} y={650} w={170} /><Crack pts={[[1080, 650], [990, 680], [900, 640], [790, 680]]} k={k} w={13} seed={6} /><Rope a={[590, 540]} b={[1140, 610]} sag={36} cut={h === 'cut' ? 1 : 0} /><Stall x={460} y={680} s={.86} goods={h === 'sell' ? Math.min(v, 60) : v} />
        {h === 'sell' && v > 60 && [0, 1, 2].map(i => <Prop key={i} name="chest" x={150 + i * 60} y={760 + (i % 2) * 40} w={90} rot={i * 14 - 14} />)}<Actor c={c} who="aman" pose={h ? 'point' : 'shock'} x={720} y={900} h={620} face="R" /></Cam> },
    },
    {
      kind: 'shot', id: 'did', enter: 'cut', cues: vars => [{ at: .15, sfx: vars.act === 'wait' ? 'water' : 'wood', gain: .7 }],
      lines: { by: 'act', cases: {
        cut: [{ who: 'aman', text: '绳子是断了。那头欠我的，也沉下去了！', style: 'dismayed' }],
        sell: [{ who: 'aman', text: '越急着扔，越没人要！', style: 'dismayed' }],
        wait: [{ who: 'azhou', text: '总库的板子还在路上！再撑一撑！', style: 'shouting from far away' }],
      }, fallback: [] },
      scene: c => { const a = String(c.vars.act || 'wait'), k = ramp(c.t, .1, c.dur - .3, E.lin); return <Cam c={c} path={[[0, 900, 480, 1.08], [c.dur, 900, 480, 1.14]]}><Ice c={c} dark={.36}><Row goods={110} sunk={i => i === 4 ? 1 : 0} /></Ice>
        {a === 'cut' ? <><Hole c={c} x={1230} y={690} w={210} /><Stall x={1230} y={690} s={.8} goods={250} sink={k * .85} tilt={k * 14} /><Rope a={[640, 590]} b={[1130, 640]} cut={.6 + k * .4} half /><Actor c={c} who="aman" pose="regret" x={620} y={870} h={600} face="R" /></>
          : a === 'sell' ? <>{Array.from({ length: 9 }, (_, i) => { const u = clamp((c.t - .1 - i * .14) / .7); return u > 0 && <Prop key={i} name="chest" x={lerp(690, 940 + (i % 4) * 130, u)} y={lerp(480, 760 - Math.floor(i / 4) * 76, u) - Math.sin(u * 3.14) * 130} w={112} rot={u * 340 + (hash(i, 2) - .5) * 16} /> })}<Tag x={1130} y={300} size={48} color={C.zhusha}>贱卖，没人要</Tag><Actor c={c} who="aman" pose="shock" x={600} y={870} h={600} face="R" /></>
          : <>{[0, 1, 2, 3].map(i => <path key={i} d={`M${1560 - i * 78} ${520 + i * 12}l66 -10l12 34l-70 12Z`} fill="#b98a4c" stroke={C.zhe} strokeWidth="4" opacity={ramp(k, i * .2, i * .2 + .2)} />)}<Actor c={c} who="azhou" pose="hail" x={1330} y={600} h={300} face="L" /><Actor c={c} who="aman" pose="shock" x={620} y={890} h={640} face="R" /></>}</Cam> },
    },
    {
      kind: 'shot', id: 'fate', enter: 'cut', pad: 1, cues: vars => [{ at: .1, sfx: 'drum', gain: .8 }, ...(vars.mine === 'high' || +(vars.mine ?? 300) > 120 ? [{ at: { line: 1, f: .3 }, sfx: 'water' as const, gain: .9 }] : [])],
      lines: { by: 'mine', cases: {
        low: [{ who: 'narrator', text: '裂纹到她脚边，停了。', style: 'held breath' }, { who: 'narrator', text: '亏了点钱。可她欠得少，没人来逼她。', style: 'quiet relief' }],
        high: [{ who: 'narrator', text: '她借的，也是隔夜钱。', style: 'held breath' }, { who: 'narrator', text: '天还没亮，讨债的先到了。', style: 'quiet, final' }],
      }, fallback: [] },
      scene: c => { const v = +(c.vars.mine ?? 300), hi = v > 120, k = ramp(c.t, .1, c.at(0, .9), E.out), s = hi ? ramp(c.t, c.at(1, .2), c.dur - .4, E.in) : 0; return <Cam c={c} path={[[0, 800, 520, 1.2], [c.dur, 760, 470, 1.06]]}><Ice c={c} dark={.4}><Row goods={90} ropes={0} sunk={i => i > 2 ? 1 : 0} />{[3, 4, 5].map(i => <Hole key={i} c={c} x={FAR[i][0]} y={FAR[i][1]} w={64} />)}</Ice>
        <Crack pts={hi ? [[1700, 620], [1400, 700], [1150, 650], [940, 710], [620, 690], [420, 740]] : [[1700, 620], [1400, 700], [1150, 660], [960, 740], [850, 760]]} k={k} w={16} seed={8} />{hi && <Hole c={c} x={500} y={716} w={250} k={ramp(c.t, c.at(1), c.at(1) + .6, E.out)} />}
        <Stall x={500} y={700} s={.95} goods={v} sink={s} tilt={-s * 13} /><Actor c={c} who="aman" pose={hi ? [[0, 'shock'], [c.at(1), 'regret']] : [[0, 'shock'], [c.at(1), 'think']]} x={780} y={880} h={620} face={hi ? 'L' : 'R'} />{hi && <Actor c={c} who="qianpo" pose="stern" x={[[c.at(1) - .2, 1800], [c.at(1) + .8, 1230, E.out]]} y={890} h={620} />}</Cam> },
    },
    {
      kind: 'shot', id: 'dawn', enter: 'fade', pad: .7, cues: [{ at: .4, sfx: 'wood', gain: .7 }, { at: 1.3, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'narrator', text: '天亮，总库的板子铺到了。', style: 'first light' },
        { who: 'narrator', text: '有的摊本来就没倒，只是一夜借不到钱，等着了。有的，没等着。', style: 'even, compassionate' },
      ],
      scene: c => { const k = ramp(c.t, .2, c.at(1, .3), E.lin), n = 15; return <Cam c={c} path={[[0, 1050, 480, 1.2], [c.dur, 800, 450, 1]]}><Ice c={c}><Row goods={90} ropes={0} sunk={i => i > 1 && i !== 4 ? 1 : 0} />{[2, 3, 5].map(i => <Hole key={i} c={c} x={FAR[i][0]} y={FAR[i][1]} w={64} />)}</Ice><rect x={-200} y={-200} width={2100} height={1300} fill="#f6b97a" opacity=".16" />
        <Hole c={c} x={870} y={650} w={150} /><Hole c={c} x={430} y={690} w={120} />
        {Array.from({ length: n }, (_, i) => { const u = clamp(k * n - i); return u > 0 && <path key={i} d={`M${1560 - i * 86} ${690 + i * 5 - (1 - u) * 50}h78l16 92h-86Z`} fill={i % 2 ? '#bd8f52' : '#a97b42'} stroke={C.zhe} strokeWidth="5" opacity={u} /> })}
        <Actor c={c} who="azhou" pose="carry" face="L" x={track(c.t, [[0, 1560], [c.at(1, .3), 1120, E.lin]])} y={762} h={460} /><Actor c={c} who="nong" pose="wait" x={215} y={800} h={420} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 4.4, cues: [{ at: { line: 0, f: 1, dt: 2 }, sfx: 'pluck', gain: .5 }],
      lines: [{ who: 'narrator', text: '借多了，借短了，还都拴在一起。', style: 'slow, plain' }],
      // 冰上空了一片。然后远处又撑开一把伞
      scene: c => { const t = c.at(0, 1), k = ramp(c.t, t + 1.8, t + 2.4, E.back); return <Cam c={c} path={[[0, 800, 450, 1], [t + 1, 800, 450, 1], [c.dur, 1000, 520, 1.5]]}><Ice c={c}>{[2, 3, 5].map(i => <g key={i} opacity=".55"><Hole c={c} x={FAR[i][0]} y={FAR[i][1]} w={58} /></g>)}</Ice><g opacity=".5"><Hole c={c} x={870} y={650} w={130} /><Hole c={c} x={430} y={690} w={110} /></g>
        <path d="M120 800q120 -46 210 6t190 -14" fill="none" stroke="#4d3216" strokeWidth="11" strokeLinecap="round" /><path d="M120 800q120 -46 210 6t190 -14" fill="none" stroke="#d8b06a" strokeWidth="6" strokeDasharray="9 12" /><Prop name="chest" x={640} y={800} w={96} rot={-12} />
        {c.t > t + 1.1 && <Actor c={c} who="husan" pose="hype" x={[[t + 1.1, 1700], [t + 2.2, 1190, E.out]]} y={618} h={200} />}{k > 0 && <g transform={`translate(1110 612) scale(${k})`}><Stall x={0} y={0} s={.5} goods={50} red /></g>}<Snow t={c.t} n={40} o={.6} edge /></Cam> },
    },
  ],
}
function TIE(): Line { return { who: 'laozhou', text: '你欠我，我欠他。绳子一根拴一根，说是图个稳。', style: 'watching the knots, uneasy' } }

export default film

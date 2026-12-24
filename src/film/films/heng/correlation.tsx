import { Actor, Backdrop, BigNum, C, Cam, Clip, E, Fade, Formula, T, Tag, clamp, fmt, hash, lerp, ramp, step, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rain, Sea, Sun, Wet } from './_heng.tsx'

// 课文的表：晴雨各半。凉茶晴 +20、雨 −4；伞晴 −4、雨 +12（单位：百分点）
const TEA = { sun: 20, rain: -4 }, UMB = { sun: -4, rain: 12 }
const avg = (a: typeof TEA) => (a.sun + a.rain) / 2 // 8 和 4
const S1 = (TEA.sun - TEA.rain) / 2, S2 = (UMB.rain - UMB.sun) / 2 // 波动 12 和 8
const sig = (rho: number) => Math.sqrt((S1 / 2) ** 2 + (S2 / 2) ** 2 + 2 * (S1 / 2) * (S2 / 2) * rho) // 各出一半：10 → 7.2 → 2
const sg = (v: number) => (v < 0 ? '−' : '+') + fmt(Math.abs(v), 0)

const K = 8.6, G = 790, BASE = 592, H = 400, FX = 1190, RX = 410, MX = (FX + RX) / 2, SH = H * .77
const HAT = '#2c4f86'
/** 轿子。front/rear 是两家此刻离自己平均多远（百分点），脚下的石台就升多高 */
function Rig({ c, front, rear, fName = '伞', rName = '凉茶', husan, sleep = 0, hat = 0, fPose = 'doubt', rPose = 'muse', dx = 0 }: { c: FrameCtx; front: number; rear: number; fName?: string; rName?: string; husan: string; sleep?: number; /** 帽子飞起来多高 0..1 */ hat?: number; fPose?: string; rPose?: string; dx?: number }) {
  const fy = BASE - front * K, ry = BASE - rear * K, my = BASE - (front + rear) / 2 * K, pf = fy - SH, pr = ry - SH, slope = (pf - pr) / (FX - RX), py = (x: number) => pr + (x - RX) * slope, bx = MX - 135, by = my - SH - 36
  const block = (x: number, y: number, name: string, color: string) => <g><path d={`M${x - 118} ${G + 200}V${y + 8}L${x - 104} ${y - 6}H${x + 104}L${x + 118} ${y + 8}V${G + 200}Z`} fill="#b9a582" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><path d={`M${x - 118} ${y + 10}H${x + 118}M${x - 118} ${y + 78}H${x + 118}M${x - 40} ${y + 10}V${y + 78}M${x + 52} ${y + 78}V${y + 150}`} stroke={C.zhe} strokeWidth="3" opacity=".5" /><T x={x} y={y + 54} size={46} color={color}>{name}</T></g>
  return <g transform={`translate(${dx} 0)`}>
    <path d={`M${RX - 180} ${BASE}H${FX + 180}`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="14 12" opacity=".8" />
    {block(RX, ry, rName, C.zhusha)}{block(FX, fy, fName, C.shiqing)}
    <Actor c={c} who="azhou" pose={rPose as never} x={RX} y={ry} h={H} face="R" shadow={false} /><Actor c={c} who="aman" pose={fPose as never} x={FX} y={fy} h={H} face="R" shadow={false} />
    <g><path d={`M${bx + 135} ${by - 74}L${bx - 32} ${by + 4}H${bx + 302}Z`} fill={C.shilv} stroke={C.mo} strokeWidth="6" strokeLinejoin="round" /><circle cx={bx + 135} cy={by - 78} r="13" fill={C.nijin} stroke={C.mo} strokeWidth="5" />{[-1, 1].map(s => <path key={s} d={`M${bx + 135 + s * 160} ${by + 4}q${sway(c.t, 6, .8)} 22 ${s * 2} 44`} stroke={C.zhusha} strokeWidth="8" fill="none" strokeLinecap="round" />)}
      <rect x={bx} y={by + 4} width="270" height="300" fill="#7e2f22" stroke={C.mo} strokeWidth="6" /><rect x={bx + 26} y={by + 22} width="218" height="196" fill="#e9d9ae" stroke={C.nijin} strokeWidth="7" />
      <Clip x={bx + 29} y={by - 260} w={212} h={476}><g transform={sleep ? `rotate(${sleep * 9 + sway(c.t, 1.4, 2.8)} ${bx + 135} ${by + 216})` : undefined}><Actor c={c} who="husan" pose={husan as never} x={bx + 135} y={by + 500} h={468} shadow={false} /></g></Clip>
      <path d={`M${bx} ${by + 220}H${bx + 270}`} stroke={C.nijin} strokeWidth="7" /><path d={`M${bx + 30} ${by + 286}v-42h210v42z`} fill="none" stroke={C.nijin} strokeWidth="4" /></g>
    <path d={`M${RX - 150} ${py(RX - 150)}L${FX + 150} ${py(FX + 150)}`} stroke={C.mo} strokeWidth="25" strokeLinecap="round" /><path d={`M${RX - 150} ${py(RX - 150)}L${FX + 150} ${py(FX + 150)}`} stroke="#c08a48" strokeWidth="16" strokeLinecap="round" />
    {hat > 0 && <g transform={`translate(${MX + 20 + hat * 46} ${by - 40 - hat * 130}) rotate(${hat * 60})`}><path d="M-38 6Q-42 -34 -14 -42Q0 -58 18 -42Q46 -34 40 6Q0 18 -38 6Z" fill={HAT} stroke={C.mo} strokeWidth="5" /><path d="M-40 4Q0 18 42 4l-2 12Q0 28 -38 16Z" fill="#3f8f7a" stroke={C.mo} strokeWidth="4" /></g>}
    {sleep > 0 && [0, 1, 2].map(i => { const q = (c.t / 2.8 + i / 3) % 1; return <T key={i} x={bx + 250 + q * 90} y={by - 20 - q * 150} size={40 + q * 34} o={Math.sin(q * Math.PI) * sleep}>呼</T> })}
  </g>
}
/** 天：0 晴，1 雨 */
const Weather = ({ c, r, soft = 0 }: { c: FrameCtx; r: number; soft?: number }) => <g><Backdrop set="market" soft={soft} /><rect x={-200} y={-200} width="2200" height="1400" fill="#17334a" opacity={r * .4} /><g opacity={1 - r}><Sun x={1480} y={104} r={46} t={c.t} /></g>{r > .02 && <Rain c={c} o={r * .55} />}</g>

/** 香炉 */
const Incense = ({ x, y, t, bend = 0, s = 1 }: { x: number; y: number; t: number; bend?: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{[-16, 0, 16].map((d, i) => <g key={d}><path d={`M${d * .6} -52L${d} -128`} stroke="#8a3a24" strokeWidth="5" /><circle cx={d} cy="-130" r="5" fill="#ffb04a" /><path d={`M${d} -136${[1, 2, 3, 4, 5].map(k => `Q${d + bend * k * 14 + Math.sin(t * 1.6 + k + i) * 15} ${-136 - k * 42 + 21} ${d + bend * k * k * 6} ${-136 - k * 42}`).join('')}`} fill="none" stroke="#f3ead0" strokeWidth="6" strokeLinecap="round" opacity=".5" /></g>)}<path d="M-58 -58H58Q62 -6 34 0H-34Q-62 -6 -58 -58Z" fill="#8c6a35" stroke={C.mo} strokeWidth="5" /><path d="M-66 -62H66V-48H-66Z" fill="#a98044" stroke={C.mo} strokeWidth="5" /><path d="M-32 0L-40 22M32 0L40 22" stroke={C.mo} strokeWidth="10" strokeLinecap="round" /></g>

/** 晴雨两行、两家摊子的表 */
const Cell = ({ x, y, v, o }: { x: number; y: number; v: number; o: number }) => <g opacity={o}><path d={`M${x - 130} ${y}h260`} stroke={C.mo} strokeWidth="4" /><rect x={x - 118} y={v > 0 ? y - v * 7 : y} width="86" height={Math.abs(v) * 7} fill={v > 0 ? C.shilv : C.zhusha} stroke={C.zhe} strokeWidth="4" /><T x={x + 60} y={y + (v > 0 ? -28 : 44)} size={64} color={v > 0 ? C.shilv : C.zhusha}>{sg(v)}</T></g>

const PART: Record<string, { name: string; sun: number }> = { tea: { name: '凉茶', sun: S1 }, coat: { name: '蓑衣', sun: -S2 }, rice: { name: '米', sun: 0 } }

const film: Film = {
  id: 'correlation', title: '一顶轿子', music: 'xing',
  logline: '一个求雨，一个求晴。两份看天吃饭的生意，能不能凑出一份安稳？',
  poster: { beat: 'pray', t: 4.6 },
  beats: [
    {
      kind: 'shot', id: 'pray', enter: 'cut', cues: [{ at: .1, sfx: 'gong', gain: .7 }, { at: { line: 1 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'aman', text: '老天爷，下雨吧！我的伞要卖！', style: 'praying loudly' },
        { who: 'husan', text: '老天爷，出太阳！我改卖凉茶了！', style: 'praying even louder' },
        { who: 'azhou', text: '别吵了！你俩的钱放一个箱子，不就完了？', style: 'fed up' },
      ],
      scene: c => { const s = ramp(c.t, c.at(1) - .1, c.at(1) + .3), wx = 800 + (1 - s) * 260 - s * 260 + ramp(c.t, c.at(2) - .1, c.at(2) + .3) * 260; return <Cam c={c} path={[[0, 760, 460, 1.1], [c.at(1), 840, 460, 1.1], [c.at(2), 800, 450, 1]]}>
        <Backdrop set="market" /><Clip x={-300} y={-200} w={wx + 300} h={1400}><rect x={-300} y={-200} width="2200" height="1400" fill="#17334a" opacity=".45" /><Rain c={c} o={.55} /></Clip><g opacity={ramp(c.t, c.at(1), c.at(1) + .4)}><Sun x={1330} y={130} r={56} t={c.t} /></g>
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1) + .3, 'doubt']]} x={330} y={848} h={620} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'hype'], [c.at(2), 'smug']]} x={1290} y={848} h={610} />
        <Incense x={560} y={820} t={c.t} bend={-1 + s} /><Incense x={1060} y={820} t={c.t} bend={s} />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(2), 'hail']]} x={810} y={[[c.at(2) - .4, 1700], [c.at(2) + .2, 880, E.out]]} h={650} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'table', enter: 'scroll', cues: [{ at: { line: 0, f: .1 }, sfx: 'wood', gain: .4 }, { at: { line: 1, f: .1 }, sfx: 'wood', gain: .4 }],
      lines: [
        { who: 'azhou', text: '出太阳，凉茶赚二十，伞赔四个。', style: 'laying it out' },
        { who: 'azhou', text: '下雨，凉茶赔四个，伞赚十二。', style: 'laying it out' },
        { who: 'aman', text: '他一笑，我就哭。跟他搭伙？', style: 'sceptical' },
      ],
      scene: c => { const o = (i: number, f: number) => ramp(c.t, c.at(i, f), c.at(i, f + .15)); return <g><Backdrop set="silk" />
        <T x={560} y={140} size={56} color={C.zhusha}>凉茶</T><T x={960} y={140} size={56} color={C.shiqing}>伞</T><path d="M130 175H1160M130 440H1160" stroke={C.zhe} strokeWidth="4" opacity=".6" />
        <Sun x={250} y={305} r={50} t={c.t} /><Wet x={250} y={548} s={1.15} t={c.t} o={o(1, 0)} />
        <Cell x={560} y={345} v={TEA.sun} o={o(0, .3)} /><Cell x={960} y={345} v={UMB.sun} o={o(0, .65)} /><Cell x={560} y={610} v={TEA.rain} o={o(1, .25)} /><Cell x={960} y={610} v={UMB.rain} o={o(1, .65)} />
        <g opacity={o(2, 0)}><T x={560} y={722} size={42}>{`平均 ${avg(TEA)}`}</T><T x={960} y={722} size={42}>{`平均 ${avg(UMB)}`}</T></g>
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2), 'doubt']]} x={1370} y={1190} h={900} face="L" shadow={false} />
      </g> },
    },
    {
      kind: 'choose', id: 'mate', auto: 'tea', enter: 'fade',
      lines: [{ who: 'azhou', text: '不搭他也行。你挑一个，我替他抬后头。', style: 'good natured' }],
      prompt: '阿满卖伞。跟谁搭伙，最踏实？',
      options: [{ id: 'coat', text: '卖蓑衣的' }, { id: 'tea', text: '卖凉茶的' }, { id: 'rice', text: '卖米的' }],
      scene: c => <g><Weather c={c} r={.5 + Math.sin(c.t * .9) * .5} /><Rig c={c} front={0} rear={0} rName={PART[c.vars.mate]?.name ?? '？'} husan="smug" /></g>,
    },
    {
      kind: 'shot', id: 'ride', enter: 'cut', pad: .8, cues: v => v.mate === 'tea' ? [{ at: .3, sfx: 'wood', gain: .3 }] : [{ at: { line: 1, dt: -.2 }, sfx: 'whoosh' }],
      lines: { by: 'mate', cases: {
        coat: [{ who: 'aman', text: '下雨，都赚！天一晴，都赔——', style: 'excited then falling' }, { who: 'husan', text: '哎哟！我的帽子！', style: 'yelping as he is thrown' }, { who: 'azhou', text: '同一片云底下的买卖，抵不掉。', style: 'panting' }],
        tea: [{ who: 'aman', text: '下雨，我高他低。天晴，他高我低。', style: 'noticing the pattern' }, { who: 'azhou', text: '嘿，中间几乎没动！', style: 'amazed' }, { who: 'husan', text: '到了……叫我。', style: 'half asleep mumble' }],
        rice: [{ who: 'aman', text: '他晴天雨天一个样，不添乱。', style: 'cautiously pleased' }, { who: 'husan', text: '后头稳了，前头还颠着呢！', style: 'complaining' }, { who: 'azhou', text: '只减了一半。', style: 'plain' }],
      }, fallback: [] },
      scene: c => { const m = PART[c.vars.mate] ?? PART.tea, P = Math.max(1.5, (c.dur - .5) / 3), w = Math.cos(Math.max(0, c.t - .2) / P * Math.PI), k = ramp(c.t, 0, .5), r = clamp(.5 + w * .9), f = S2 * w * k, b = -m.sun * w * k, sharp = c.vars.mate === 'coat'
        return <g><Weather c={c} r={r} /><Rig c={c} front={f} rear={b} rName={m.name} husan={c.vars.mate === 'tea' ? (c.t < c.at(1) ? 'smug' : 'broke') : sharp ? step(c.t, [[0, 'hype'], [c.at(1) - .25, 'panic']]) : step(c.t, [[0, 'smug'], [c.at(1), 'hype']])} sleep={c.vars.mate === 'tea' ? ramp(c.t, c.at(1), c.at(1) + .8) : 0} hat={sharp && c.t > c.at(1) - .2 ? Math.sin(clamp((c.t - c.at(1) + .2) / 1.7) * Math.PI) * 1.25 : 0} fPose={sharp ? 'shock' : 'doubt'} rPose={sharp ? 'oops' : 'muse'} /></g> },
    },
    {
      kind: 'shot', id: 'rho', enter: 'fade', cues: [{ at: { line: 1, f: .1 }, sfx: 'page', gain: .6 }],
      lines: [
        { who: 'narrator', text: '合起来颠不颠，不光看两个人各颠多少，还看步调合不合。' },
        { who: 'laozhou', text: '全一样，叫正一。全相反，叫负一。各走各的，两不相干，算零。', style: 'defining, dry' },
      ],
      scene: c => { const rows: [string, number, number][] = [['+1', 1, c.at(1, .02)], ['−1', -1, c.at(1, .32)], ['0', 0, c.at(1, .62)]]; return <g><Backdrop set="silk" />
        {rows.map(([s, rho, t0], i) => { const y = [200, 420, 640][i], o = ramp(c.t, i ? t0 : .2, (i ? t0 : .2) + .4), ln = (amp: number, ph: number, col: string, fr = 1) => <path d={'M' + Array.from({ length: 80 }, (_, k) => { const x = 330 + k * 9.6; return `${x} ${(y - Math.sin(k / 79 * Math.PI * 6 * fr + ph - c.t * 1.6 * fr) * amp).toFixed(1)}` }).join('L')} fill="none" stroke={col} strokeWidth="9" strokeLinecap="round" />; return <g key={i} opacity={o}><path d={`M330 ${y}H1090`} stroke={C.mo} strokeWidth="3" opacity=".35" />{ln(72, 0, C.zhusha)}{rho === 0 ? ln(48, .9, C.shiqing, 1.63) : ln(48, rho > 0 ? 0 : Math.PI, C.shiqing)}<T x={220} y={y + 26} size={84} o={ramp(c.t, t0, t0 + .3)}>{s}</T></g> })}
        <Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1), 'wait']]} x={1360} y={1200} h={920} shadow={false} />
      </g> },
    },
    {
      kind: 'dial', id: 'beat', enter: 'fade', min: -1, max: 1, step: .1, start: 1, auto: -1, show: '{}', bands: [{ max: -.75, id: 'anti' }, { max: .35, id: 'mid' }, { max: 1, id: 'same' }],
      lines: [{ who: 'azhou', text: '伞、凉茶，各出一半。步调你来喊，我们照着抬！', style: 'spirited, ready' }],
      prompt: '从 +1 拨到 −1，看轿子还颠多少',
      scene: c => { const rho = clamp(+c.vars.beat, -1, 1), ph = Math.acos(rho), w = c.t * 3.6, f = S2 * Math.sin(w), b = S1 * Math.sin(w + ph), s = sig(rho); return <g><Backdrop set="market" soft={.7} dim={.12} />
        <rect x={MX - 230} y={BASE - SH + 34 - s * K} width="460" height={s * K * 2 + 130} fill={C.nijin} opacity=".32" rx="8" /><Rig c={c} front={f} rear={b} husan={s > 7.6 ? 'panic' : s > 3.2 ? 'hype' : 'broke'} sleep={ramp(-rho, .8, 1)} hat={clamp((s - 7.4) / 2.6) * Math.max(0, Math.sin(w + ph * .5 - .7))} />
        <T x={1440} y={110} size={42} halo>轿子颠</T><BigNum v={s} x={1440} y={215} size={110} fmt={v => '±' + fmt(v, 1)} color={C.zhusha} />
      </g> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .55 }, sfx: 'pluck' }],
      lines: { by: 'beat', cases: { anti: sum('就剩一点儿了。'), mid: sum('还能更稳。越拧着来，越稳。'), same: sum('两头一块儿蹦，骨头都散了。') }, fallback: sum('要拧着来。') },
      scene: c => { const a = c.at(1, .05), b = c.at(1, .4); return <g><Backdrop set="silk" />
        <Formula c={c} at={a} x={620} y={180} size={76} tex={String.raw`\k{x}{6^2}+\k{y}{4^2}+2\times6\times4\times\k{r}{\rho}`} parts={{ x: { color: C.zhusha }, y: { color: C.shiqing }, r: { color: C.zhe } }} />
        {([['+1', 1, 330], ['0', 0, 600], ['−1', -1, 870]] as const).map(([n, rho, x], i) => { const o = ramp(c.t, b + i * .35, b + i * .35 + .5, E.out), h = sig(rho) * 30 * o; return <g key={n}><rect x={x - 62} y={640 - h} width="124" height={h} fill={i === 2 ? C.shilv : C.nijin} stroke={C.zhe} strokeWidth="5" /><T x={x} y={620 - h} size={56} o={o}>{'±' + fmt(sig(rho), rho ? 0 : 1)}</T><T x={x} y={708} size={48}>{n}</T></g> })}
        <path d="M220 640H980" stroke={C.mo} strokeWidth="5" /><g opacity={ramp(c.t, c.at(2), c.at(2, .3))}><Tag x={620} y={262} color={C.shilv}>平均都赚 6</Tag></g>
        <Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1), 'write'], [c.at(2), 'wait']]} x={1330} y={1200} h={920} shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'fail', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .55 }, sfx: 'drum', gain: 1 }],
      lines: [
        { who: 'husan', text: '那我找个全拧着的，天天睡觉！', style: 'gleeful' },
        { who: 'laozhou', text: '哪那么好找。再说步调会变，一闹慌，全往一边倒。', style: 'dry warning' },
      ],
      scene: c => { const q = ramp(c.t, c.at(1, .55), c.at(1, .75), E.drop), w = c.t * 3; return <g><Weather c={c} r={ramp(c.t, c.at(1, .4), c.at(1, .7))} />
        <g transform={`rotate(${q * 4} 800 800)`}><Rig c={c} front={lerp(8 * Math.sin(w), -11, q)} rear={lerp(-12 * Math.sin(w), -13, q)} husan={c.t < c.at(1) ? 'smug' : q > .1 ? 'panic' : 'whisper'} fPose={q > .1 ? 'shock' : 'doubt'} rPose={q > .1 ? 'oops' : 'muse'} /></g>
        <Actor c={c} who="laozhou" pose={[[0, 'laugh'], [c.at(1), 'wait'], [c.at(1, .7), 'sigh']]} x={1475} y={850} h={440} />
      </g> },
    },
    {
      kind: 'shot', id: 'again', enter: 'fade', pad: 1.7, cues: [{ at: .2, sfx: 'gong', gain: .6 }],
      lines: [
        { who: 'azhou', text: '和好了？这回一块儿求什么？', style: 'curious' },
        { who: 'husan', text: '求它……', style: 'solemn' },
        { who: 'aman', text: '别不晴不雨。', style: 'solemn, perfectly serious' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 780, 480, 1.2], [c.dur, 780, 480, 1.26]]}><Backdrop set="market" /><rect x={-200} y={-200} width="2200" height="1400" fill="#8d9a92" opacity=".32" />
        <Incense x={790} y={838} t={c.t} s={1.35} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'broke']]} x={520} y={846} h={590} face="R" /><Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1), 'regret']]} x={1050} y={846} h={600} face="L" />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1), 'muse']]} x={1390} y={850} h={600} face="L" />
      </Cam>,
    },
  ],
}
function sum(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'dry' }, { who: 'laozhou', text: '各出一半，正一颠十个点，零颠七个多，负一只剩两个。', style: 'counting off' }, { who: 'laozhou', text: '平均都赚六个点。这份安稳，没花钱。', style: 'pleased' }] }
export default film

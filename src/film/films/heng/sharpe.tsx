import { Actor, Backdrop, C, Cam, Clip, E, Fade, Formula, Prop, T, clamp, fmt, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rain, Rope, Sea } from './_heng.tsx'

// 课文开头的两份成绩：胡三 15%、25%，阿舟 9%、8%，放着不动 2%
const RF = 2, HU = { r: 15, v: 25 }, ZH = { r: 9, v: 8 }
const slope = (p: typeof HU) => (p.r - RF) / p.v // 0.52 和 0.875
const MATCH = HU.v / ZH.v // 3.125 倍
const big = (k: number) => ({ v: ZH.v * k, r: RF + (ZH.r - RF) * k }) // 假如按 2% 借得到
// 坡：横走一步是一份颠簸，竖爬一格是扣掉白拿的两个点之后多赚的一个点，横竖一样大
const U = 34, OX = 150, OY = 650
const px = (v: number) => OX + v * U, py = (ex: number) => OY - ex * U

/** 红绸花 */
const Flower = ({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M-10 20L-34 96L-14 88L-4 104L6 30ZM10 20L36 92L16 88L8 104L-4 30Z" fill="#a8301f" stroke={C.mo} strokeWidth="4" strokeLinejoin="round" />{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={Math.cos(i * .785) * 30} cy={Math.sin(i * .785) * 30} rx="24" ry="17" transform={`rotate(${i * 45} ${Math.cos(i * .785) * 30} ${Math.sin(i * .785) * 30})`} fill={C.zhusha} stroke={C.mo} strokeWidth="4" />)}<circle r="22" fill="#e0604a" stroke={C.mo} strokeWidth="4" /><path d="M-10 -4Q0 -14 10 -4Q4 10 -8 6" fill="none" stroke={C.mo} strokeWidth="4" strokeLinecap="round" /></g>

/** 一座坡 */
function Hill({ v, h, color, p = 1, o = 1, steps }: { v: number; h: number; color: string; p?: number; o?: number; steps?: boolean }) {
  const V = v * p, H = h * p; if (V <= 0) return null
  return <g opacity={o}><path d={`M${px(0)} ${OY}L${px(V)} ${py(H)}V${OY}Z`} fill={color} opacity=".34" /><path d={`M${px(0)} ${OY}L${px(V)} ${py(H)}`} stroke={color} strokeWidth="12" strokeLinecap="round" /><path d={`M${px(V)} ${py(H)}V${OY}`} stroke={color} strokeWidth="5" strokeDasharray="12 9" />
    {steps && Array.from({ length: Math.floor(V + 1e-6) + 1 }, (_, i) => <path key={i} d={`M${px(i)} ${OY}v${i % 5 ? 9 : 18}`} stroke={C.mo} strokeWidth="3.5" />)}</g>
}
const Ground = ({ to = 1130 }: { to?: number }) => <path d={`M90 ${OY}H${to}`} stroke={C.mo} strokeWidth="6" strokeLinecap="round" />

/** 一条水道：船沿着一年的赚头往上走，浪有多大是颠簸。种子固定，两条用同一串起伏 */
function Lane({ y, amp, rise, name, p }: { y: number; amp: number; rise: number; name: string; p: number }) {
  const f = (x: number) => { const q = clamp((x - 330) / 860); return y - q * rise - amp * (Math.sin(q * 15 + .4) * .75 + Math.sin(q * 27 + 1) * .35) * Math.min(1, q * 6) }
  const x = lerp(330, 1190, p), rot = Math.atan((f(x + 14) - f(x - 14)) / 28) * 57.3
  return <g><T x={190} y={y + 14} size={50}>{name}</T><path d={'M' + Array.from({ length: Math.max(2, Math.round(90 * p)) }, (_, i) => { const X = lerp(330, x, i / Math.max(1, Math.round(90 * p) - 1)); return `${X.toFixed(1)} ${f(X).toFixed(1)}` }).join('L')} fill="none" stroke={C.shiqing} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d={`M330 ${y}H1190`} stroke={C.mo} strokeWidth="3" strokeDasharray="10 10" opacity=".4" /><g transform={`translate(${x} ${f(x) + 6}) rotate(${clamp(rot, -50, 50)})`}><Prop name="skiff" x={0} y={0} w={130} shadow={false} /></g></g>
}

const film: Film = {
  id: 'sharpe', title: '红花给谁', music: 'xing',
  logline: '茶楼评船老大。胡三赚得最多，老周却问：你一路颠了多少？',
  poster: { beat: 'boast', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'boast', enter: 'cut', cues: [{ at: .1, sfx: 'gong' }],
      lines: [
        { who: 'husan', text: '一成五！全城数我赚得多！红花拿来！', style: 'crowing' },
        { who: 'azhou', text: '恭喜。我才赚九个点。', style: 'good sport' },
        { who: 'laozhou', text: '慢着。你一路颠了多少？', style: 'calm interruption' },
      ],
      scene: c => <Cam c={c} path={[[0, 830, 440, 1.2], [c.at(1), 740, 450, 1.08], [c.at(2), 900, 440, 1.04], [c.dur, 900, 440, 1.08]]}><Backdrop set="tea" />
        <Actor c={c} who="sao" pose="gossip" x={120} y={838} h={470} /><Actor c={c} who="nong" pose="wait" x={275} y={842} h={480} />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1), 'oops']]} x={530} y={852} h={590} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={870} y={854} h={590} />
        <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(2) - .1, 'wait']]} x={1290} y={856} h={600} /><Flower x={1130} y={300 + sway(c.t, 5, 3)} s={1.15} rot={sway(c.t, 4, 2.4)} /><path d="M1130 -200V262" stroke={C.zhusha} strokeWidth="7" />
      </Cam>,
    },
    {
      kind: 'shot', id: 'lanes', enter: 'scroll', cues: [{ at: { line: 0 }, sfx: 'water', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '胡三这一年，上下颠二十五个点。阿舟，八个。', style: 'reading the log' },
        { who: 'husan', text: '颠怎么了？银子是真的！', style: 'defiant' },
      ],
      scene: c => { const p = ramp(c.t, .2, c.at(0, 1), E.lin); return <g><Backdrop set="silk" /><Lane y={330} amp={112} rise={66} name="胡三" p={p} /><Lane y={640} amp={36} rise={40} name="阿舟" p={p} />
        <Fade c={c} from={c.at(0, .3)}><T x={1390} y={210} size={48} color={C.zhusha}>赚 15</T><T x={1390} y={282} size={48}>颠 25</T></Fade><Fade c={c} from={c.at(0, .8)}><T x={1390} y={560} size={48} color={C.zhusha}>赚 9</T><T x={1390} y={632} size={48}>颠 8</T></Fade></g> },
    },
    {
      kind: 'choose', id: 'who', auto: 'husan', enter: 'fade',
      lines: [{ who: 'laozhou', text: '各位，这朵红花，给谁？', style: 'to the audience' }],
      prompt: '红花给谁？',
      options: [{ id: 'husan', text: '胡三，赚得多' }, { id: 'azhou', text: '阿舟，颠得少' }],
      scene: c => { const v = c.vars.who, fx = v === 'husan' ? 1100 : v === 'azhou' ? 500 : 800; return <g><Backdrop set="tea" soft={1} dim={.12} />
        <Actor c={c} who="azhou" pose="muse" x={430} y={1130} h={880} o={!v || v === 'azhou' ? 1 : .5} shadow={false} /><Actor c={c} who="husan" pose="smug" x={1170} y={1130} h={880} o={!v || v === 'husan' ? 1 : .5} shadow={false} />
        <Flower x={fx} y={v ? 600 : 330} s={v ? 1.5 : 1.9} rot={sway(c.t, 5, 2.2)} /></g> },
    },
    {
      kind: 'shot', id: 'wear', enter: 'cut', cues: v => [{ at: .2, sfx: v.who === 'azhou' ? 'wood' : 'gong', gain: .6 }],
      lines: { by: 'who', cases: {
        husan: [{ who: 'husan', text: '哈哈！还是你识货！', style: 'gloating' }, { who: 'laozhou', text: '先戴着。等我画两座坡。', style: 'unhurried' }],
        azhou: [{ who: 'husan', text: '凭什么！他比我少六个点！', style: 'outraged' }, { who: 'laozhou', text: '凭什么，我画两座坡给你看。', style: 'unhurried' }],
      }, fallback: [] },
      scene: c => { const h = c.vars.who !== 'azhou'; return <Cam c={c} path={[[0, h ? 780 : 760, 440, 1.12], [c.at(1), 860, 440, 1.02]]}><Backdrop set="tea" /><Actor c={c} who="nong" pose="wait" x={150} y={842} h={480} />
        <Actor c={c} who="azhou" pose="oops" x={450} y={854} h={600} /><Actor c={c} who="husan" pose={h ? [[0, 'hype'], [c.at(1), 'smug']] : [[0, 'panic'], [c.at(1), 'smug']]} x={840} y={854} h={600} /><Flower x={h ? 815 : 462} y={h ? 535 : 515} s={.85} rot={sway(c.t, 3, 1.8)} />
        <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'write']]} x={1250} y={856} h={610} /></Cam> },
    },
    {
      kind: 'shot', id: 'hills', enter: 'ink', pad: .8, cues: [{ at: { line: 1, f: .1 }, sfx: 'wood', gain: .5 }, { at: { line: 2, f: .1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'laozhou', text: '先各扣两个点，那是钱放着不动也有的。', style: 'methodical' },
        { who: 'laozhou', text: '胡三走二十五步，爬上十三。', style: 'drawing' },
        { who: 'laozhou', text: '阿舟只走八步，就爬上七。谁的坡陡？', style: 'pointed question' },
      ],
      scene: c => { const a = ramp(c.t, c.at(1), c.at(1, .9)), b = ramp(c.t, c.at(2), c.at(2, .5)), k = 1 - ramp(c.t, c.at(1) - .4, c.at(1)); return <g><Backdrop set="silk" />
        {k > 0 && <g opacity={k}>{([[HU.r, 420, '胡三'], [ZH.r, 820, '阿舟']] as const).map(([r, x, n]) => { const q = ramp(c.t, c.at(0, .3), c.at(0, .55), E.in); return <g key={n}><rect x={x - 70} y={OY - r * U + 0} width="140" height={(r - RF) * U} fill={C.nijin} stroke={C.zhe} strokeWidth="5" /><rect x={x - 70 + q * 190} y={OY - RF * U} width="140" height={RF * U} fill={C.zhe} opacity={.75 - q * .55} stroke={C.zhe} strokeWidth="5" /><T x={x} y={OY - r * U - 24} size={56}>{fmt(q > .5 ? r - RF : r, 0)}</T><T x={x} y={712} size={42}>{n}</T></g> })}</g>}
        <Ground to={1080} /><Hill v={HU.v} h={HU.r - RF} color={C.zhusha} p={a} steps /><Hill v={ZH.v} h={ZH.r - RF} color={C.shilv} p={b} />
        <T x={px(25) + 24} y={py(6.5)} size={50} anchor="start" color={C.zhusha} o={ramp(a, .9, 1)}>13</T><T x={px(17)} y={712} size={44} color={C.zhusha} o={ramp(a, .9, 1)}>25 步</T><T x={px(8) + 20} y={py(2.6)} size={50} anchor="start" color={C.shilv} o={ramp(b, .9, 1)}>7</T><T x={px(4)} y={712} size={44} color={C.shilv} o={ramp(b, .9, 1)}>8 步</T>
        {a > 0 && <Prop name="skiff" x={px(HU.v * a) - 10} y={py((HU.r - RF) * a) + 4} w={120} shadow={false} />}{b > 0 && <Prop name="skiff" x={px(ZH.v * b) - 6} y={py((ZH.r - RF) * b) + 4} w={120} shadow={false} />}
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'write'], [c.at(2, .5), 'wait']]} x={1370} y={1200} h={860} shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'name', enter: 'fade', cues: [{ at: { line: 0, f: .1 }, sfx: 'pluck' }],
      lines: [
        { who: 'narrator', text: '每颠一份，多赚几份，这坡的陡缓，叫夏普比率。' },
        { who: 'husan', text: '陡顶什么用！他赚得还是比我少！', style: 'not convinced' },
      ],
      scene: c => <g><Backdrop set="tea" soft={1} dim={.2} />
        <rect x={110} y={110} width="860" height="560" rx="10" fill={C.juanLight} stroke={C.zhe} strokeWidth="6" />
        <Formula c={c} at={c.at(0, .05)} x={540} y={270} size={78} tex={String.raw`\frac{\k{a}{15-2}}{\k{b}{25}}=\k{e}{0.52}`} parts={{ a: { at: c.at(0, .05) }, b: { at: c.at(0, .12) }, e: { at: c.at(0, .45), color: C.zhusha } }} />
        <Formula c={c} at={c.at(0, .3)} x={540} y={510} size={78} tex={String.raw`\frac{\k{a}{9-2}}{\k{b}{8}}=\k{e}{0.875}`} parts={{ a: { at: c.at(0, .3) }, b: { at: c.at(0, .36) }, e: { at: c.at(0, .6), color: C.shilv } }} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'hype']]} x={1290} y={1160} h={920} shadow={false} />
      </g>,
    },
    {
      kind: 'dial', id: 'size', enter: 'fade', min: 1, max: 4, step: .125, start: 1, auto: 3.125, show: '{} 倍', bands: [{ max: 2.75, id: 'less' }, { max: 3.4, id: 'even' }, { max: 4, id: 'more' }],
      lines: [{ who: 'laozhou', text: '假如两个点的利就借得到钱，叫阿舟把船放大，颠到跟你一样。', style: 'setting up a thought experiment' }],
      prompt: '船放大几倍，才跟胡三一样颠？',
      scene: c => { const k = +c.vars.size, m = big(k), S = .8 - .2 * Math.max(0, Math.min(1, (k - 3) / 1)); return <g><Backdrop set="silk" /><g transform={`translate(${OX * (1 - S) - 20} ${OY * (1 - S) + 28}) scale(${S})`}><Ground to={1330} /><Hill v={HU.v} h={HU.r - RF} color={C.zhusha} steps /><path d={`M${px(25)} ${OY}V${py(22.5)}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="14 10" /><Hill v={m.v} h={m.r - RF} color={C.shilv} />
          <Prop name="skiff" x={px(25)} y={py(13) + 4} w={120} shadow={false} /><Prop name="skiff" x={px(m.v)} y={py(m.r - RF) + 6} w={96 + k * 40} shadow={false} /></g>
        <T x={1330} y={170} size={46} color={C.shilv}>阿舟的大船</T><T x={1330} y={262} size={62}>{`赚 ${fmt(m.r, 1)}`}</T><T x={1330} y={340} size={62}>{`颠 ${fmt(m.v, 0)}`}</T><T x={1330} y={470} size={46} color={C.zhusha}>胡三</T><T x={1330} y={546} size={52}>赚 15，颠 25</T></g> },
    },
    {
      kind: 'shot', id: 'beat', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .7 }, sfx: 'coins', gain: .7 }, { at: { line: 2 }, sfx: 'gong', gain: .6 }],
      lines: { by: 'size', cases: { less: won('再大点。三倍出头，就一样颠了。'), even: won('正好，一样颠。'), more: won('过头了。三倍出头，就一样颠。') }, fallback: won('三倍出头，就一样颠。') },
      scene: c => { const p = ramp(c.t, c.at(1), c.at(1, .55), E.out), m = big(MATCH), y = 700, K = 19; return <g><Backdrop set="tea" soft={.6} dim={.2} />
        {([[420, m.r, '阿舟', C.shilv], [790, HU.r, '胡三', C.zhusha]] as const).map(([x, r, n, col]) => <g key={n}><rect x={x - 85} y={y - r * K * p} width="170" height={r * K * p} fill={col} stroke={C.mo} strokeWidth="6" /><T x={x} y={y - r * K * p - 26} size={76} halo color={col} o={p}>{fmt(r, r % 1 ? 1 : 0)}</T><T x={x} y={y - 24} size={48} color={C.juanLight}>{n}</T></g>)}<path d={`M240 ${y}H970`} stroke={C.mo} strokeWidth="7" /><T x={605} y={130} size={46} halo>一样颠 25，各赚多少</T>
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1, .5), 'panic'], [c.at(2), 'broke']]} x={1270} y={1150} h={900} shadow={false} /><g opacity={ramp(c.t, c.at(2), c.at(2) + .3)}><Flower x={420} y={y - m.r * K + 120} s={1.35} rot={sway(c.t, 4, 2)} /></g>
      </g> },
    },
    {
      kind: 'choose', id: 'wall', auto: 'give', enter: 'fade',
      lines: [{ who: 'husan', text: '等等！还有一位！月月都赚，一回没颠过！', style: 'excited discovery' }, { who: 'laozhou', text: '没颠过？那他的坡……', style: 'suspicious, trailing' }],
      prompt: '他的坡，陡得像堵墙。红花怎么办？',
      options: [{ id: 'give', text: '给他' }, { id: 'check', text: '先查查他' }],
      scene: c => { const p = ramp(c.t, c.at(1), c.at(1, 1), E.lin); return <g><Backdrop set="tea" soft={1} dim={.35} /><Clip x={-20} y={-20} w={1640} h={720}><Ground to={1500} /><Hill v={25} h={13} color={C.zhusha} o={.75} /><Hill v={8} h={7} color={C.shilv} o={.8} /></Clip>
        <Clip x={OX - 40} y={-20} w={112} h={OY + 20}><rect x={OX - 40} y={OY - p * 660} width="112" height="700" fill="#8d8f86" />{Array.from({ length: Math.ceil(p * 16) }, (_, r) => <path key={r} d={`M${OX - 40} ${OY - r * 42}h112M${OX - 40 + (r % 2 ? 28 : 74)} ${OY - r * 42}v-42`} stroke={C.mo} strokeWidth="5" />)}</Clip><path d={`M${OX - 40} ${OY}V${OY - p * 660}h112V${OY}`} fill="none" stroke={C.mo} strokeWidth="7" />
        <Actor c={c} who="lu" pose="back" x={[[0, 1900], [c.at(0, .8), 1190, E.out]]} y={910} h={620} /><Flower x={c.vars.wall === 'give' ? 1185 : c.vars.wall ? 1440 : 860} y={c.vars.wall === 'give' ? 600 : 210} s={1.2} rot={sway(c.t, 5, 2.2)} /></g> },
    },
    {
      kind: 'shot', id: 'doubt', enter: 'cut', pad: .7, cues: v => v.wall === 'check' ? [{ at: { line: 1 }, sfx: 'page' }] : [{ at: { line: 0 }, sfx: 'coins', gain: .7 }],
      lines: { by: 'wall', cases: {
        give: [{ who: 'husan', text: '眼光真好！我的本钱，也全交给他！', style: 'elated' }, { who: 'laozhou', text: '他那条船，谁见过？', style: 'quiet, chilling' }, ...calm()],
        check: [{ who: 'azhou', text: '跑船的，哪有不颠的？我去翻他的账。', style: 'suspicious' }, { who: 'azhou', text: '一年十二笔，笔迹一样，墨还没干！', style: 'shocked discovery' }, ...calm()],
      }, fallback: calm() },
      scene: c => { const ck = c.vars.wall === 'check', q = c.at(2); if (ck && c.t > c.at(1) - .1 && c.t < q - .05) return <Cam c={c} path={[[c.at(1), 800, 450, 1], [q, 800, 440, 1.07]]}><Backdrop set="study" soft={1} dim={.3} /><rect x={300} y={90} width="1000" height="660" rx="8" fill={C.juanLight} stroke={C.zhe} strokeWidth="7" /><path d="M800 90V750" stroke={C.zhe} strokeWidth="5" />{Array.from({ length: 12 }, (_, i) => { const x = i < 6 ? 360 : 860, y = 178 + (i % 6) * 96; return <g key={i}><T x={x} y={y} size={46} anchor="start">{['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'][i]}</T><T x={x + 330} y={y} size={46} color={C.zhusha}>赚一点</T>{i > 9 && <path d={`M${x + 300} ${y + 10}q4 ${30 + 20 * ramp(c.t, c.at(1), q)} 2 ${44 + 26 * ramp(c.t, c.at(1), q)}`} stroke={C.zhusha} strokeWidth="7" strokeLinecap="round" fill="none" />}</g> })}<Actor c={c} who="azhou" pose="oops" x={170} y={1150} h={760} shadow={false} /></Cam>
        return <Cam c={c} path={[[0, 800, 450, 1.05], [q - .05, 800, 450, 1.05], [q, 960, 430, 1.25, E.lin], [c.dur, 960, 430, 1.3]]}><Backdrop set="tea" /><Actor c={c} who="lu" pose="back" x={track(c.t, [[0, 330], [q, 300], [c.dur, -260, E.lin]])} y={850} h={560} />
          {ck ? <Actor c={c} who="azhou" pose={[[0, 'muse'], [q, 'oops']]} x={700} y={852} h={600} /> : <><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [q, 'whisper']]} x={700} y={852} h={590} />{c.t < c.at(1) && [0, 1, 2, 3].map(i => { const u = clamp((c.t - .4 - i * .25) / .8); return u > 0 && u < 1 && <Prop key={i} name="coin" x={lerp(610, 370, u)} y={560 - Math.sin(u * Math.PI) * 130 + u * 60} w={46} shadow={false} rot={u * 400} /> })}</>}
          <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'wait'], [q, 'write'], [c.at(q === c.at(2) ? 3 : 2), 'wait']]} x={1180} y={856} h={610} /></Cam> },
    },
    {
      kind: 'shot', id: 'gone', enter: 'fade', pad: 2, cues: [{ at: .2, sfx: 'water', gain: .7 }],
      lines: [
        { who: 'azhou', text: '第二天了。他那条船，还没回来。', style: 'low' },
        { who: 'husan', text: '……他说，从来不颠的。', style: 'dazed, small voice' },
      ],
      scene: c => { const z = c.at(1); return <Cam c={c} path={[[0, 760, 450, 1.05], [z, 860, 470, 1.1], [c.dur, 1080, 560, 1.35]]}><Backdrop set="river" /><rect x={-200} y={-200} width="2200" height="1400" fill="#54707a" opacity=".35" /><Rain c={c} o={.22} n={50} /><Sea id="sh-gone" surf={x => 650 + Math.sin(x / 130 + c.t) * 6} t={c.t} y={650} o={.92} />
        {[980, 1330].map(x => <g key={x}><rect x={x - 17} y={540} width="34" height="190" fill="#7a5230" stroke={C.mo} strokeWidth="5" /><ellipse cx={x} cy="540" rx="17" ry="7" fill="#a87a48" stroke={C.mo} strokeWidth="4" /></g>)}<Rope pts={[[980, 566], [1010, 610], [1024, 660], [1060, 684 + sway(c.t, 4, 2)], [1130, 688 + sway(c.t, 5, 2.4)], [1190, 700]]} w={13} />
        <path d="M-300 786Q200 760 560 790Q760 812 800 1200H-300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [z, 'muse']]} x={250} y={858} h={560} /><Actor c={c} who="husan" pose={[[0, 'smug'], [z - .3, 'broke']]} x={590} y={862} h={550} face="R" /></Cam> },
    },
  ],
}
function won(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'crisp' }, { who: 'laozhou', text: '一样颠，他能赚二十三个多。你，十五。', style: 'cool' }, { who: 'laozhou', text: '真借钱没这么便宜。可论这一年的账，红花归阿舟。', style: 'fair minded verdict' }] }
function calm(): Line[] { return [{ who: 'azhou', text: '我的坡也陡，也得查？', style: 'worried' }, { who: 'laozhou', text: '你颠过，账上看得见。太平稳，才是疑点。', style: 'serious' }] }
export default film

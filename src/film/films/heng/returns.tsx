import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Ring, Seal, Slip, T, Tag, clamp, fmt, lerp, pulse, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rope, flat } from './_heng.tsx'

// 全片只有这几个数：一百尺，涨五成，再赔五成
const L0 = 100, UP = .5, DOWN = .5
const mid = L0 * (1 + UP), add = L0 * UP, cut = mid * DOWN, end = mid - cut // 150、接 50、剪 75、剩 75
const need = L0 / end - 1 // 三分之一
const twice = (d: number) => L0 * (1 + d) * (1 - d) // 先涨 d 再跌 d
const PX = 7.2, X0 = 150, X = (ft: number) => X0 + ft * PX // 一尺 7.2 像素，全片不变
const GREEN = '#7fae86', RED = '#cf7a5c', chi = (v: number) => fmt(v, 0) + ' 尺'

/** 一把量绳子的长尺 */
const Tape = ({ y, to = 150, p = 1, marks = [0, 50, 100, 150] }: { y: number; to?: number; p?: number; marks?: number[] }) => <g opacity={p}><path d={`M${X(0)} ${y}H${X(to)}`} stroke={C.mo} strokeWidth="4" />{Array.from({ length: to / 10 + 1 }, (_, i) => <path key={i} d={`M${X(i * 10)} ${y}v${i % 5 ? 12 : 22}`} stroke={C.mo} strokeWidth="3" />)}{marks.map(m => <T key={m} x={X(m)} y={y + 62} size={38}>{fmt(m, 0)}</T>)}</g>
/** 一把剪子，口在 (x,y)，朝上。k 0 张开 1 合拢 */
const Snip = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y})`} strokeLinecap="round">{[-1, 1].map(s => <g key={s} transform={`rotate(${s * lerp(20, 2, k)})`}><path d="M0 26L-7 -78Q0 -92 5 -78L9 26Z" fill="#8fa3a6" stroke={C.mo} strokeWidth="4" /><ellipse cx={s * 20} cy="74" rx="22" ry="32" fill="none" stroke={C.zhusha} strokeWidth="12" /><path d={`M0 22L${s * 12} 46`} stroke={C.zhusha} strokeWidth="13" /></g>)}<circle r="7" cy="16" fill={C.nijin} stroke={C.mo} strokeWidth="3" /></g>
/** 一只溜走的老鼠 */
const Rat = ({ x, y, s = 1, t }: { x: number; y: number; s?: number; t: number }) => <g transform={`translate(${x} ${y - Math.abs(Math.sin(t * 14)) * 7}) scale(${s})`}><path d={`M-52 -20Q-100 ${-30 + sway(t, 14, .5)} -150 -8`} fill="none" stroke="#7d6a5a" strokeWidth="7" strokeLinecap="round" /><path d="M-56 -6Q-62 -56 -4 -58Q40 -58 66 -26Q74 -14 60 -8Q10 4 -56 -6Z" fill="#6d5f55" stroke={C.mo} strokeWidth="4" /><circle cx="24" cy="-54" r="14" fill="#8d7767" stroke={C.mo} strokeWidth="4" /><circle cx="44" cy="-32" r="4.5" fill={C.mo} /><path d={`M-34 -6l${Math.sin(t * 28) * 14} 14M34 -8l${-Math.sin(t * 28) * 14} 15`} stroke={C.mo} strokeWidth="6" strokeLinecap="round" /></g>

/** 场边的看客，看你刚才指了谁：阿舟捆着，胡三抱着麻袋等老鼠，或者胡三凑过来盯着 */
const Side = ({ c, x = 1420 }: { c: FrameCtx; x?: number }) => c.vars.who === 'azhou' ? <g><rect x={x - 26} y={330} width="40" height="700" fill="#8a5a34" stroke={C.zhe} strokeWidth="5" /><Actor c={c} who="azhou" pose="muse" x={x} y={1130} h={700} shadow={false} />{[0, 1, 2, 3].map(i => <Rope key={i} ends={false} pts={Array.from({ length: 14 }, (_, j) => { const u = j / 13; return [x - 116 + 240 * u, 748 + i * 38 + Math.sin(u * Math.PI) * 13] as const })} w={20} />)}</g>
  : c.vars.who === 'rat' ? <g><Actor c={c} who="husan" pose="whisper" x={x + 20} y={1170} h={700} shadow={false} /><Rat x={x - 190} y={770} s={-1} t={0} /></g>
  : <Actor c={c} who="husan" pose="whisper" x={x + 45} y={1150} h={720} shadow={false} />

const film: Film = {
  id: 'returns', title: '一截绳子', music: 'xing',
  logline: '涨了五成，又赔了五成，说好不赚不赔。绳子怎么短了一截？',
  poster: { beat: 'thief', t: 2.6 },
  beats: [
    {
      kind: 'shot', id: 'thief', enter: 'cut', cues: [{ at: .1, sfx: 'whoosh' }],
      lines: [
        { who: 'husan', text: '抓贼！阿舟偷我的绳子！', style: 'outraged shout' },
        { who: 'azhou', text: '我？我还给你接长过一截呢！', style: 'baffled, indignant' },
        { who: 'laozhou', text: '慢着。当初怎么说好的？', style: 'calm, cutting in' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 470, 1.22], [c.at(1), 780, 460, 1.16], [c.at(2) - .1, 800, 450, 1], [c.dur, 800, 450, 1]]}><Backdrop set="market" />
        <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(2), 'muse']]} x={500} y={846} h={600} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={[[0, 1240], [.7, 900, E.out]]} y={846} h={600} />
        <Actor c={c} who="laozhou" pose="wait" x={[[c.at(2) - .5, 1800], [c.at(2) + .5, 1290, E.out]]} y={850} h={600} />
        <Rope pts={Array.from({ length: 40 }, (_, i) => { const a = i / 39 * 18; return [705 + Math.cos(a) * (62 - i * .5) * 1.5, 838 + Math.sin(a) * (62 - i * .5) * .3 - i * .8] as const })} w={13} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'deal', enter: 'scroll', cues: [{ at: { line: 0 }, sfx: 'page' }],
      lines: [
        { who: 'husan', text: '我拿一百尺缆绳，入他的股。他赚几成，绳子接几成。赔几成，剪几成。', style: 'ticking off terms' },
        { who: 'azhou', text: '头一趟赚五成，第二趟赔五成。不就扯平了？', style: 'breezy, confident' },
        { who: 'husan', text: '扯平？你量量！七十五尺！', style: 'furious' },
      ],
      scene: c => { const k = ramp(c.t, .7, 1.5, E.out), b = ramp(c.t, c.at(2, .1), c.at(2, .5)); return <g><Backdrop set="silk" />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(2), 'hype']]} x={1330} y={1180} h={880} shadow={false} /><Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1), 'muse'], [c.at(2, .5), 'oops']]} x={250} y={1190} h={880} shadow={false} />
        <g opacity={1 - b * .82}><Rope pts={flat(X(0), X(L0 * k), 150)} w={26} /><T x={X(50)} y={240} size={46} o={ramp(c.t, 1.4, 1.8)}>入股 100 尺</T></g>
        <Fade c={c} from={c.at(1, .1)} to={c.at(2) - .1}><Tag x={680} y={340} color={C.shilv}>第一趟 赚五成</Tag></Fade><Fade c={c} from={c.at(1, .45)} to={c.at(2) - .1}><Tag x={920} y={430} color={C.zhusha}>第二趟 赔五成</Tag></Fade>
        {b > 0 && <g opacity={b}><Rope pts={flat(X(0), X(end), 330)} w={26} /><path d={`M${X(end) + 16} 330H${X(L0)}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="6 14" strokeLinecap="round" /><T x={X(L0) + 26} y={345} size={48} anchor="start" halo color={C.zhusha}>75 尺</T></g>}
      </g> },
    },
    {
      kind: 'choose', id: 'who', auto: 'azhou', enter: 'fade',
      lines: [{ who: 'laozhou', text: '少了二十五尺。依你看，谁拿的？', style: 'dry, to the audience' }],
      prompt: '那二十五尺，谁拿走了？',
      options: [{ id: 'azhou', text: '阿舟' }, { id: 'rat', text: '老鼠' }, { id: 'none', text: '没人拿' }],
      scene: c => { const v = c.vars.who; return <g><Backdrop set="market" soft={1} dim={.22} />
        <Actor c={c} who="laozhou" pose="wait" x={1290} y={1190} h={960} shadow={false} />
        <g opacity={!v || v === 'azhou' ? 1 : .35}><Actor c={c} who="azhou" pose="oops" x={330} y={1130} h={880} shadow={false} /></g>
        <g opacity={!v || v === 'rat' ? 1 : .35}><Prop name="sack" x={780} y={690} h={210} /><Rat x={760 + sway(c.t, 60, 3)} y={690} s={1.25} t={c.t} /></g>
        <g opacity={v === 'none' ? 1 : .001}><T x={790} y={330} size={210} halo color={C.zhusha}>？</T></g>
      </g> },
    },
    {
      kind: 'shot', id: 'trial', enter: 'cut', pad: .7, cues: v => v.who === 'rat' ? [{ at: .3, sfx: 'whoosh' }] : v.who === 'azhou' ? [{ at: .3, sfx: 'wood' }] : [{ at: .2, sfx: 'drum' }],
      lines: { by: 'who', cases: {
        azhou: [{ who: 'husan', text: '捆起来！', style: 'triumphant' }, { who: 'azhou', text: '我冤枉！', style: 'yelp' }, { who: 'laozhou', text: '绑着也好，省得走神。看绳。', style: 'deadpan' }],
        rat: [{ who: 'husan', text: '站住！把绳子吐出来！', style: 'out of breath, chasing' }, { who: 'laozhou', text: '老鼠要是拿得动，早入股了。看绳。', style: 'deadpan' }],
        none: [{ who: 'husan', text: '没人拿？难不成它自己短的？', style: 'suspicious, leaning in' }, { who: 'laozhou', text: '还真是。看绳。', style: 'deadpan' }],
      }, fallback: [] },
      scene: c => {
        if (c.vars.who === 'rat') { const x = track(c.t, [[0, 1700], [c.at(1) - .3, 300, E.lin], [c.at(1) + 1, -400, E.lin]]); return <g><Backdrop set="market" /><Rat x={x - 190} y={842} s={-1} t={c.t} /><g transform="translate(0 0)"><Actor c={c} who="husan" pose="panic" x={[[0, 1900], [c.at(1) - .3, 590, E.lin], [c.at(1) + 1.2, -250, E.lin]]} y={846} h={600} /></g><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1), 'wait']]} x={1180} y={850} h={640} /></g> }
        if (c.vars.who === 'none') return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .8), 760, 420, 1.12], [c.at(1) - .05, 760, 420, 1.12], [c.at(1), 950, 430, 1.05]]}><Backdrop set="market" soft={1} dim={.1} />
          <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(0, .35), 'whisper']]} x={680} y={1300} h={1180} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={[[c.at(1) - .4, 2000], [c.at(1) + .2, 1290, E.out]]} y={1190} h={960} shadow={false} /></Cam>
        const k = ramp(c.t, .15, .9, E.out); return <Cam c={c} path={[[0, 800, 450, 1.1], [c.at(2), 830, 450, 1.02]]}><Backdrop set="market" />
          <rect x={556} y={-60} width="46" height="912" fill="#8a5a34" stroke={C.zhe} strokeWidth="5" /><path d="M570 -60V850M588 -60V850" stroke={C.zhe} strokeWidth="2.5" opacity=".5" />
          <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1), 'oops'], [c.at(1, 1) + .2, 'muse']]} x={590} y={846} h={620} />
          {[0, 1, 2, 3, 4].map(i => { const q = clamp(k * 5 - i); return q > 0 && <Rope key={i} ends={false} pts={Array.from({ length: 14 }, (_, j) => { const u = j / 13; return [486 + 214 * u * q, 505 + i * 34 + Math.sin(u * Math.PI) * 13 + u * 5] as const })} w={18} /> })}
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2), 'smug']]} x={900} y={846} h={600} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(2), 'wait']]} x={1270} y={850} h={610} /></Cam>
      },
    },
    {
      kind: 'shot', id: 'splice', enter: 'ink', cues: [{ at: { line: 1, f: .3 }, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'laozhou', text: '头一趟，赚五成。', style: 'like a storyteller' },
        { who: 'laozhou', text: '谁的五成？一百尺的。接上五十尺。', style: 'measured' },
      ],
      scene: c => { const p = ramp(c.t, c.at(1, .55), c.at(1, .85), E.back), n = L0 + add * ramp(c.t, c.at(1, .6), c.at(1, .9)); return <g><Backdrop set="silk" /><Tape y={520} />
        <Rope pts={flat(X(0), X(L0), 430)} w={34} />
        <Fade c={c} from={c.at(1, .22)} to={c.at(1, .55)}><path d={`M${X(0)} 380v-26H${X(50)}v26`} fill="none" stroke={C.shilv} strokeWidth="6" /><T x={X(25)} y={332} size={44} color={C.shilv}>一半，50 尺</T></Fade>
        {c.t > c.at(1, .4) && <Rope pts={flat(X(L0) + (1 - p) * 60, X(mid) + (1 - p) * 60, 430 - (1 - p) * 210)} w={34} color={GREEN} o={ramp(c.t, c.at(1, .4), c.at(1, .5))} />}
        {p > .96 && <path d={`M${X(L0) - 16} 408q16 22 0 44M${X(L0)} 406q16 24 0 48M${X(L0) + 16} 408q16 22 0 44`} fill="none" stroke={C.zhusha} strokeWidth="6" strokeLinecap="round" />}
        <Tag x={270} y={170} color={C.shilv}>第一趟 +50%</Tag><BigNum v={n} x={760} y={230} size={130} unit="尺" /><Side c={c} />
      </g> },
    },
    {
      kind: 'shot', id: 'snip', enter: 'cut', pad: .7, cues: [{ at: { line: 1, f: .92 }, sfx: 'wood' }],
      lines: [
        { who: 'laozhou', text: '第二趟，赔五成。', style: 'like a storyteller' },
        { who: 'laozhou', text: '这回，是一百五十尺的五成。剪掉七十五尺。', style: 'measured, pointed' },
      ],
      scene: c => { const t0 = c.at(1, .92), q = ramp(c.t, t0, t0 + .7, E.in), sx = lerp(1640, X(end), ramp(c.t, c.at(1, .45), c.at(1, .85))), n = track(c.t, [[t0, mid], [t0 + .5, end]]); return <g><Backdrop set="silk" /><Tape y={520} />
        <Rope pts={flat(X(0), X(end), 430)} w={34} />
        <g transform={`translate(${q * 14} ${q * 210}) rotate(${q * 5} ${X(110)} 430)`} opacity={1 - q * .35}><Rope pts={flat(X(end), X(L0), 430)} w={34} /><Rope pts={flat(X(L0), X(mid), 430)} w={34} color={GREEN} /></g>
        <Fade c={c} from={c.at(1, .22)} to={c.at(1, .8)}><path d={`M${X(0)} 380v-26H${X(mid)}v26M${X(end)} 354v26`} fill="none" stroke={C.zhusha} strokeWidth="6" /><T x={X(end)} y={332} size={44} color={C.zhusha}>一半，75 尺</T></Fade>
        <Snip x={sx} y={500 - pulse(c.t, t0 - .15, .3) * 30} k={ramp(c.t, t0 - .12, t0)} />
        <Tag x={270} y={170} color={C.zhusha}>第二趟 −50%</Tag><Side c={c} /><BigNum v={n} x={760} y={230} size={130} unit="尺" color={c.t > t0 ? C.zhusha : C.mo} />
      </g> },
    },
    {
      kind: 'shot', id: 'diff', enter: 'fade', pad: 1, cues: [{ at: { line: 0, f: .8 }, sfx: 'pluck' }],
      lines: [
        { who: 'narrator', text: '接的，是短绳的一半。剪的，是长绳的一半。那二十五尺，就差在这儿。' },
        { who: 'laozhou', text: '没有贼。是底数换了。', style: 'closing the case' },
      ],
      scene: c => { const a = ramp(c.t, .2, .9, E.out), b = ramp(c.t, c.at(0, .3), c.at(0, .5), E.out), d = ramp(c.t, c.at(0, .7), c.at(0, .85)); return <g><Backdrop set="silk" />
        <T x={X(24) - 40} y={392} size={44} anchor="end" color={C.shilv}>接上的</T><Rope pts={flat(X(24), X(24) + add * PX * a, 376)} w={34} color={GREEN} /><T x={X(24) + add * PX + 40} y={392} size={48} anchor="start" color={C.shilv} o={a}>50 尺</T>
        <T x={X(24) - 40} y={532} size={44} anchor="end" color={C.zhusha}>剪掉的</T>{b > 0 && <Rope pts={flat(X(24), X(24) + cut * PX * b, 516)} w={34} color={RED} />}<T x={X(24) + cut * PX + 40} y={532} size={48} anchor="start" color={C.zhusha} o={b}>75 尺</T>
        {d > 0 && <Ring x={X(24) + (add + cut) / 2 * PX} y={516} rx={118} ry={52} p={d} />}<T x={X(24) + (add + cut) / 2 * PX} y={620} size={46} color={C.zhusha} o={d}>多剪 25 尺</T>
        <Formula c={c} at={c.at(0, .06)} x={640} y={200} size={80} tex={String.raw`\k{a}{100}\times\k{b}{1.5}\times\k{d}{0.5}=\k{e}{75}`} parts={{ a: { at: c.at(0, .06) }, b: { at: c.at(0, .12), color: C.shilv }, d: { at: c.at(0, .38), color: C.zhusha }, e: { at: c.at(0, .75) } }} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'wait']]} x={1330} y={1200} h={880} shadow={false} />
      </g> },
    },
    {
      kind: 'guess', id: 'back', enter: 'fade', min: 0, max: 100, step: 1, start: 25, auto: 25, truth: need * 100, show: '涨 {}%',
      lines: [{ who: 'husan', text: '那我等它再涨回来！七十五尺，涨几成，才够一百？', style: 'stubborn, hopeful' }],
      prompt: '从 75 尺回到 100 尺，要涨几成？',
      scene: c => <g><Backdrop set="silk" />
        <Actor c={c} who="husan" pose="whisper" x={1350} y={1180} h={900} shadow={false} />
        <Rope pts={flat(X(0), X(end), 560)} w={34} /><path d={`M${X(L0)} 480V620`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="14 10" /><T x={X(L0)} y={460} size={44} color={C.zhusha}>100 尺</T><T x={X(end / 2)} y={510} size={44}>75 尺</T>
        <BigNum v={+c.vars.back} x={560} y={300} size={170} unit="%" color={C.shilv} fmt={v => '+' + fmt(v, 0)} />
      </g>,
    },
    {
      kind: 'shot', id: 'grow', enter: 'cut', pad: .9, cues: [{ at: .4, sfx: 'whoosh', gain: .4 }],
      lines: { by: 'back', cases: {
        low: grew('短了一截。底数小了，得涨三成三还多。'), near: grew('准！正是三分之一。'), high: grew('长过头了。三分之一就够。'),
      }, fallback: grew('要涨三分之一。') },
      scene: c => { const g = +c.vars.back / 100, a = ramp(c.t, .3, 1.2), b = ramp(c.t, c.at(0, .4), c.at(0, .8)), h = c.t >= c.at(1) - .2, n = end * (1 + lerp(g * a, need, b)); return <g><Backdrop set="silk" />
        {!h ? <g><Rope pts={flat(X(0), X(end), 470)} w={34} />{n > end + .3 && <Rope pts={flat(X(end), Math.min(1530, X(n)), 470)} w={34} color={GREEN} />}<path d={`M${X(L0)} 390V550`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="14 10" /><T x={X(L0)} y={620} size={44} color={C.zhusha}>100 尺</T>
          <BigNum v={(n / end - 1) * 100} x={800} y={270} size={150} unit="%" fmt={v => '+' + fmt(v, b > .5 ? 1 : 0)} color={b > .5 ? C.shilv : C.mo} /></g>
          : <Fade c={c} from={c.at(1) - .15}><Tag x={330} y={250} color={C.zhusha}>跌一半 −50%</Tag><Rope pts={flat(X(0), X(L0), 350)} w={34} o={.25} /><Rope pts={flat(X(0), X(50), 350)} w={34} />
            <Tag x={330} y={490} color={C.shilv} o={ramp(c.t, c.at(1, .5), c.at(1, .6))}>涨一倍 +100%</Tag>{c.t > c.at(1, .5) && <><Rope pts={flat(X(0), X(50), 590)} w={34} /><Rope pts={flat(X(50), X(50 + 50 * ramp(c.t, c.at(1, .5), c.at(1, .9), E.out)), 590)} w={34} color={GREEN} /></>}</Fade>}
        <Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(0, .5), 'smug'], [c.at(1), 'panic'], [c.at(1, .8), 'broke']]} x={1430} y={1170} h={760} shadow={false} />
      </g> },
    },
    {
      kind: 'dial', id: 'swing', enter: 'fade', min: 1, max: 9, step: 1, start: 1, auto: 8, show: '{} 成', bands: [{ max: 4, id: 'soft' }, { max: 9, id: 'hard' }],
      lines: [{ who: 'laozhou', text: '一涨一跌，幅度一样。颠多狠，你来拨。', style: 'inviting' }],
      prompt: '先涨这么多，再跌这么多，还剩几尺？',
      scene: c => { const d = +c.vars.swing / 10, a = L0 * (1 + d), z = twice(d); return <g><Backdrop set="silk" />
        <Rope pts={flat(X(0), X(L0), 330)} w={30} /><T x={X(0)} y={290} size={40} anchor="start">本来 100 尺</T>
        <Rope pts={flat(X(0), X(L0), 470)} w={30} /><Rope pts={flat(X(L0), X(a), 470)} w={30} color={GREEN} /><T x={X(0)} y={430} size={40} anchor="start" color={C.shilv}>{`涨 ${fmt(d * 100, 0)}%，${chi(a)}`}</T>
        <Rope pts={flat(X(0), X(z), 610)} w={30} color={RED} /><path d={`M${X(z) + 14} 610H${X(L0)}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="6 14" strokeLinecap="round" /><T x={X(0)} y={570} size={40} anchor="start" color={C.zhusha}>{`跌 ${fmt(d * 100, 0)}%`}</T>
        <BigNum v={z} x={1330} y={220} size={140} unit="尺" color={C.zhusha} />
      </g> },
    },
    {
      kind: 'shot', id: 'rule', enter: 'cut',
      lines: { by: 'swing', cases: { soft: rule('颠得轻，丢得少。'), hard: rule('颠得越狠，丢得越多。') }, fallback: rule('颠得越狠，丢得越多。') },
      scene: c => { const f = 9 * ramp(c.t, .2, 1.4, E.out); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.03]]}><Backdrop set="silk" />
        {Array.from({ length: 9 }, (_, i) => { const d = (i + 1) / 10, x = 260 + i * 118, k = clamp(f - i), h = 440 * k * twice(d) / L0, me = i + 1 === +c.vars.swing; return k > 0 && <g key={i}><Rope pts={Array.from({ length: 12 }, (_, j) => [x + Math.sin(j) * 1.5, 640 - h * j / 11] as const)} w={26} color={me ? RED : '#c99c5c'} /><T x={x} y={712} size={38} color={me ? C.zhusha : C.mo}>{`${i + 1}成`}</T>{k > .9 && <T x={x} y={640 - h - (i < 3 ? -86 : 28)} size={38} halo color={me ? C.zhusha : C.mo}>{fmt(twice(d), 0)}</T>}</g> })}
        <path d="M190 200H1290" stroke={C.zhusha} strokeWidth="4" strokeDasharray="14 10" /><path d="M190 640H1290" stroke={C.mo} strokeWidth="5" /><T x={1310} y={214} size={38} anchor="start" color={C.zhusha}>100 尺</T>
        <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'wait']]} x={1420} y={1230} h={820} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'verdict', enter: 'scroll', pad: 1.8, cues: [{ at: .9, sfx: 'stamp' }],
      lines: [
        { who: 'azhou', text: '那，下回先赔后赚，给你补上？', style: 'sheepish offer' },
        { who: 'husan', text: '好啊！', style: 'delighted' },
        { who: 'laozhou', text: '……还是七十五尺。', style: 'weary, deadpan' },
      ],
      scene: c => { const w = c.at(2, 1) + .3, hx = track(c.t, [[w, 1010], [c.dur + .4, 1560, E.lin]]); return <g><Backdrop set="market" />
        <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(2), 'sigh']]} x={250} y={850} h={600} />
        <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(1), 'muse']]} x={650} y={846} h={600} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'hype'], [c.at(2), 'panic'], [w - .1, 'broke']]} face={[[0, 'L'], [w, 'R']]} x={[[0, 1010], [w, 1010], [c.dur + .4, 1560, E.lin]]} y={846} h={600} />
        {c.t > w - .2 && <g><Rope ends={false} pts={Array.from({ length: 10 }, (_, i) => [hx - 62 + i * 14, 590 + Math.sin(i / 9 * Math.PI) * 12] as const)} w={17} /><Rope pts={[[hx - 60, 592], [hx - 105, 690], [hx - 150, 800], [hx - 230, 846], ...Array.from({ length: 16 }, (_, i) => [hx - 280 - i * 42, 850 + Math.sin(i * .8 + hx / 60) * 7] as const)]} w={17} /></g>}
        <Fade c={c} to={w - .3}><Slip x={1370} y={300} h={470} size={50} cols={['没有贼', { text: '是底数换了', color: C.zhusha }]} rot={2} /></Fade>
        {c.t < w - .1 && <Seal c={c} at={.9} x={1440} y={445} text="结案" size={96} />}
      </g> },
    },
  ],
}
function grew(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'crisp' }, { who: 'laozhou', text: '要是一口气跌掉一半，就得涨一倍。', style: 'grave' }] }
function rule(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'summing up' }, { who: 'laozhou', text: '先涨后跌，先跌后涨，都一样。', style: 'dry' }] }
export default film

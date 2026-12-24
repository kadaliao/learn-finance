import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Board, C, Cam, E, Fade, Pile, Ring, Stroke, T, Tag, Underline, clamp, fmt, hash, lerp, pulse, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { Passer, Rain, You, signed } from './_yan.tsx'

// 雨票四十，晴票先标五十；明年那天押中付一百；年利 5%
const PAY = 100, R = .05, RAIN = 40, SUN = 50
const PV = PAY / (1 + R), FAIR = PV - RAIN, GAP = PV - RAIN - SUN // 95.24、55.24、5.24
const m2 = (v: number) => fmt(v, 2)

/** 半张票：雨票撕在右边，晴票撕在左边，拼起来严丝合缝。(x,y) 是撕口的中点 */
const TEAR = Array.from({ length: 15 }, (_, i) => [(hash(i, 7) - .5) * 34, -150 + i * 300 / 14] as const)
function Half({ kind, x, y, k = 1, rot = 0, o, dead = 0, word = true }: { kind: 'rain' | 'sun'; x: number; y: number; k?: number; rot?: number; o?: number; /** 0..1 作废 */ dead?: number; word?: boolean }) {
  const id = useId(), rain = kind === 'rain', s = rain ? -1 : 1, W = 330, d = `M${TEAR.map(p => p.join(' ')).join('L')}L${s * W} 150L${s * W} -150Z`
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}>
    <path d={d} fill="#1a1008" opacity=".28" transform="translate(9 12)" /><clipPath id={id}><path d={d} /></clipPath>
    <g clipPath={`url(#${id})`}><rect x={-W - 20} y="-150" width={2 * W + 40} height="300" fill={rain ? '#7d9ba6' : '#eab95c'} />
      {rain ? <><path d="M-330 -78Q-290 -128 -240 -98Q-205 -150 -150 -112Q-100 -144 -66 -96Q-30 -92 -34 -62H-330Z" fill="#4e6d7c" stroke="#33505f" strokeWidth="4" /><g stroke="#e4eef0" strokeWidth="5" strokeLinecap="round">{Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${-320 + (i % 13) * 25} ${-40 + Math.floor(i / 13) * 92 + hash(i, 2) * 40}l-9 34`} opacity=".7" />)}</g></>
        : <><circle cx="232" cy="-72" r="44" fill="#c9482f" /><g stroke="#c9482f" strokeWidth="6" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return <path key={i} d={`M${232 + Math.cos(a) * 56} ${-72 + Math.sin(a) * 56}L${232 + Math.cos(a) * 74} ${-72 + Math.sin(a) * 74}`} /> })}</g><path d="M0 128Q90 78 180 112T340 92V160H0Z" fill="#5f9a80" stroke="#33604f" strokeWidth="4" /></>}
    </g>
    <path d={d} fill="none" stroke={C.zhe} strokeWidth="5" strokeLinejoin="round" /><path d={`M${s * (W - 14)} -136V136`} stroke={C.zhusha} strokeWidth="3" />
    {word && <><T x={s * 150} y={30} size={84} halo color={C.mo}>{rain ? '雨票' : '晴票'}</T><T x={s * 150} y={96} size={40} halo>{dead > 0 ? '' : rain ? '下雨付 100' : '不下雨付 100'}</T></>}
    {dead > 0 && <g opacity={dead} transform={`translate(${s * 160} 92) rotate(-7) scale(${2 - dead})`}><rect x="-90" y="-42" width="180" height="84" fill="#f3e2b6" stroke={C.zhusha} strokeWidth="8" /><T x={0} y={24} size={66} color={C.zhusha}>作废</T></g>}
  </g>
}
/** 街上的天：晴 0，雨 1 */
const Sky = ({ c, wet, children }: { c: FrameCtx; wet: number; children?: ReactNode }) => <g><Backdrop set="market" dim={wet * .42} />{wet < 1 && <circle cx="1330" cy="100" r="230" fill="#ffe08a" opacity={(1 - wet) * .45} />}{children}{wet > 0 && <Rain t={c.t} o={wet * 1.2} n={90} slant={.1} />}</g>
/** 胡三两边的队：左边买票，右边卖票给他。n 可以带小数 */
function Queue({ c, n, side, x0 = 540, gap = 112, h = 400, y = 700, paper }: { c: FrameCtx; n: number; side: 1 | -1; x0?: number; gap?: number; h?: number; y?: number; paper?: string }) {
  return <g>{Array.from({ length: Math.ceil(n) }, (_, j) => Math.ceil(n) - 1 - j).map(i => <g key={i}><Passer c={c} i={i + (side > 0 ? 1 : 0)} face={side > 0 ? 'L' : 'R'} x={800 + side * (800 - x0 + i * gap)} y={y + (i % 2) * 16} h={h * (.96 + hash(i, 4) * .07)} o={clamp(n - i)} />{paper && <g opacity={clamp(n - i)} transform={`translate(${800 + side * (800 - x0 + i * gap - 52)} ${y - h * .56 + (i % 2) * 16}) rotate(${side * -8 + hash(i, 5) * 14 - 7})`}><path d="M-24 -30L22 -33L26 28L-22 32Z" fill={paper} stroke={C.zhe} strokeWidth="4" /><path d="M-12 -12H12M-12 4H12" stroke={C.zhusha} strokeWidth="4" /></g>}</g>)}</g>
}
const TICKET = '#f0e0b8'

const film: Film = {
  id: 'no-arbitrage', title: '雨票晴票', music: 'xing',
  logline: '雨票四十，晴票五十。老周两样各买一张，全茶楼都笑他。',
  poster: { beat: 'stall', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'stall', enter: 'cut', cues: [{ at: { line: 0, f: .12 }, sfx: 'page' }, { at: { line: 0, f: .4 }, sfx: 'page' }],
      lines: [
        { who: 'husan', text: '雨票四十，晴票五十！明年今天，押中付一百！', style: 'hawking at the top of his lungs' },
        { who: 'husan', text: '买卖一个价，要卖我也收！', style: 'bragging' },
        { who: 'aman', text: '明年今天……会下雨吗？', style: 'puzzling hard' },
      ],
      scene: c => <Cam c={c} path={[[0, 900, 400, 1.2], [c.at(1), 900, 400, 1.2], [c.at(1) + .7, 880, 440, 1.06], [c.at(2) - .2, 860, 440, 1.06], [c.at(2) + .5, 680, 430, 1.2]]}><Backdrop set="market" />
        <Board x={880} y={800} h={410} lines={['明年今天', '押中付100', '买卖同价']} size={37} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1) - .05, 'smug']]} x={1200} y={850} h={600} />
        <Actor c={c} who="aman" pose="think" x={[[c.at(1), 60], [c.at(2), 480, E.out]]} y={850} h={600} o={ramp(c.t, c.at(1), c.at(1) + .3)} />
        <Fade c={c} from={c.at(0, .08)} dy={-30}><Half kind="rain" x={820} y={180} k={.62} rot={-3} /><T x={716} y={330} size={56} halo color={C.shiqing}>40 元</T></Fade>
        <Fade c={c} from={c.at(0, .34)} dy={-30}><Half kind="sun" x={880} y={180} k={.62} rot={3} /><T x={985} y={330} size={56} halo color={C.zhusha}>50 元</T></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'both', enter: 'cut', cues: [{ at: { line: 0, f: .3 }, sfx: 'page' }, { at: { line: 0, f: .8 }, sfx: 'page' }],
      lines: [
        { who: 'laozhou', text: '雨票一张。晴票，也来一张。', style: 'casual, as if ordering tea' },
        { who: 'aman', text: '老周！老周！总有一张要作废啊！', style: 'alarmed, tugging his sleeve' },
        { who: 'laozhou', text: '嗯。总有一张。', style: 'serene, amused' },
      ],
      scene: c => <Cam c={c} path={[[0, 1040, 400, 1.12], [c.at(1) - .2, 1040, 400, 1.12], [c.at(1) + .5, 760, 440, 1], [c.at(2), 760, 440, 1], [c.at(2) + .8, 1000, 380, 1.28]]}><Backdrop set="market" soft={.9} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'shock']]} x={270} y={1190} h={1010} shadow={false} />
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(2) - .05, 'laugh']]} x={1270} y={1190} h={1020} shadow={false} />
        <Fade c={c} from={c.at(0, .2)} dy={40}><Half kind="rain" x={770} y={250} k={.72} rot={-5} /></Fade><Fade c={c} from={c.at(0, .7)} dy={40}><Half kind="sun" x={750} y={520} k={.72} rot={4} /></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'bet', options: [{ id: 'rain', text: '雨票，40 元' }, { id: 'sun', text: '晴票，50 元' }, { id: 'both', text: '学老周，各买一张' }], auto: 'both',
      lines: [{ who: 'husan', text: '客官，您押哪边？', style: 'oily, leaning in' }],
      prompt: '你买哪张？下一场就看明年今天的天',
      scene: c => { const v = String(c.vars.bet), on = (k: string) => v === k || v === 'both', lift = (k: string) => on(k) ? -26 + sway(c.t, 5, 2) : 0
        return <g><Backdrop set="market" soft={.7} dim={.12} /><Actor c={c} who="husan" pose="whisper" x={1290} y={1130} h={960} shadow={false} />
          <Half kind="rain" x={600} y={250 + lift('rain')} k={.95} rot={-3} o={v && !on('rain') ? .45 : 1} /><Half kind="sun" x={700} y={250 + lift('sun')} k={.95} rot={3} o={v && !on('sun') ? .45 : 1} />
          <T x={445} y={490} size={64} halo color={C.shiqing}>40 元</T><T x={850} y={490} size={64} halo color={C.zhusha}>50 元</T>{v && <You x={v === 'rain' ? 445 : v === 'sun' ? 850 : 650} y={590} size={92} />}</g> },
    },
    {
      kind: 'shot', id: 'day', enter: 'scroll', pad: .8, cues: v => v.bet === 'both' ? [{ at: { line: 0, f: .4 }, sfx: 'coins' }, { at: { line: 0, f: .95 }, sfx: 'coins' }] : [{ at: { line: 0, f: .9 }, sfx: 'stamp' }],
      lines: { by: 'bet', cases: {
        rain: [{ who: 'narrator', text: '一年后，偏偏是个大晴天。你的雨票，作废。', style: 'mock sorrow' }, { who: 'husan', text: '四十块，归我喽！', style: 'gleeful' }],
        sun: [{ who: 'narrator', text: '一年后，偏偏哗哗下雨。你的晴票，作废。', style: 'mock sorrow' }, { who: 'husan', text: '五十块，归我喽！', style: 'gleeful' }],
        both: [{ who: 'narrator', text: '一年后要是下雨，雨票付一百。要是天晴，晴票付一百。' }, { who: 'aman', text: '怎么都是一百？', style: 'eyes widening' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.bet)
        if (v === 'both') { const m = c.at(0, .54), wet = 1 - ramp(c.t, m - .2, m + .5), q = c.t < m
          return <Cam c={c} path={[[0, 800, 450, 1.03], [c.at(1) - .1, 800, 450, 1.03], [c.at(1) + .6, 780, 446, 1.05]]}><Sky c={c} wet={wet}>
            <Actor c={c} who="aman" pose={[[0, 'proud'], [m, 'think'], [c.at(1) - .05, 'shock']]} x={390} y={850} h={620} />
            <g opacity={q ? 1 : .4}><Half kind="rain" x={1040} y={240} k={.74} rot={-3} dead={ramp(c.t, m, m + .3)} /></g><g opacity={q ? .4 : 1}><Half kind="sun" x={1080} y={240} k={.74} rot={3} dead={1 - ramp(c.t, m, m + .2)} /></g>
            <BigNum v={PAY * ramp(c.t, c.at(0, .3), c.at(0, .48))} x={920} y={480} size={92} unit="元" color={C.zhusha} o={1 - .6 * ramp(c.t, m, m + .3)} /><BigNum v={PAY * ramp(c.t, c.at(0, .78), c.at(0, .98))} x={1240} y={480} size={92} unit="元" color={C.zhusha} o={ramp(c.t, m, m + .3)} /></Sky></Cam> }
        const rain = v === 'rain', z = c.at(0, .85)
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.at(1) - .1, 800, 450, 1.03], [c.at(1) + .6, 880, 440, 1.1]]}><Sky c={c} wet={rain ? 0 : 1}>
          <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .05, 'hype']]} x={1210} y={850} h={640} />
          <Half kind={rain ? 'rain' : 'sun'} x={rain ? 660 : 350} y={300} k={1.02} rot={rain ? -4 : 4} dead={ramp(c.t, z, z + .25)} /><You x={rain ? 330 : 680} y={490} size={84} /><Pile x={lerp(520, 1010, ramp(c.t, c.at(1), c.at(1) + .7))} y={840} n={(rain ? RAIN : SUN) / 5} w={84} per={10} cols={1} /></Sky></Cam> },
    },
    {
      kind: 'shot', id: 'join', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .22 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '下雨一百，天晴也一百。', style: 'setting it up' },
        { who: 'laozhou', text: '拼起来，就是一张明年稳拿一百的票。', style: 'the penny drops' },
        { who: 'aman', text: '那明年到底下不下雨？' },
        { who: 'laozhou', text: '不知道。用不着。', style: 'cheerful shrug' },
      ],
      scene: c => { const g = ramp(c.t, c.at(1) - .1, c.at(1, .22), E.in), d = lerp(150, 0, g), hit = pulse(c.t, c.at(1, .22), .35), s = ramp(c.t, c.at(1, .5), c.at(1, .62))
        return <Cam c={c} path={[[0, 800, 330, 1.12], [c.at(2) - .2, 800, 330, 1.12], [c.at(2) + .6, 800, 450, 1]]}><Backdrop set="silk" dim={.06} />
          <g transform={`translate(800 330) scale(${1 + hit * .05}) translate(-800 -330)`}><Half kind="rain" x={800 - d} y={330} k={1.25} rot={-4 * (1 - g)} word={g < .98} /><Half kind="sun" x={800 + d} y={330} k={1.25} rot={4 * (1 - g)} word={g < .98} />
            {g >= .98 && <><T x={800} y={330} size={104} halo>一百元</T><T x={800} y={420} size={46} halo o={s} color={C.zhusha}>明年今天，凭票照付</T></>}</g>
          {c.t > c.at(2) - .3 && <><Actor c={c} who="aman" pose="doubt" x={[[c.at(2) - .3, -200], [c.at(2) + .5, 260, E.out]]} y={1010} h={640} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(3) - .05, 'laugh']]} x={[[c.at(2) - .3, 1800], [c.at(2) + .5, 1350, E.out]]} y={1010} h={640} shadow={false} /></>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'worth', enter: 'scroll', cues: [{ at: { line: 0, f: .5 }, sfx: 'coins' }, { at: { line: 2, f: .25 }, sfx: 'page' }, { at: { line: 2, f: .85 }, sfx: 'coin' }],
      lines: [
        { who: 'laozhou', text: '婆婆，借我九十五块二毛四。明年还一百。' },
        { who: 'qianpo', text: '年利百分之五，正好。', style: 'nodding, quick' },
        { who: 'laozhou', text: '两张票，九十。剩下五块二毛四，当场进兜。', style: 'savoring it' },
      ],
      scene: c => { const a = c.at(0, .35), b = c.at(2, .1), z = c.at(2, .55), go = ramp(c.t, b, b + .7)
        return <Cam c={c} path={[[0, 840, 450, 1.05], [c.at(2) - .1, 840, 450, 1.05], [c.at(2) + .7, 700, 470, 1.14]]}><Backdrop set="bank" />
          <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1) - .05, 'invite']]} x={1330} y={850} h={640} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [z, 'laugh']]} face="R" x={240} y={850} h={640} />
          <BigNum v={PV * ramp(c.t, a, a + .8)} x={800} y={500} size={96} fmt={m2} unit="元" o={ramp(c.t, a - .1, a) * (1 - go)} />
          <Pile x={lerp(800, 890, go)} y={790} n={(PV - GAP * go) / 5 * ramp(c.t, a, a + .8)} w={96} per={10} cols={2} /><Pile x={lerp(800, 520, ramp(c.t, z - .2, z + .5))} y={790} n={go > 0 ? GAP / 5 : 0} w={96} per={10} cols={1} />
          <Fade c={c} from={b + .5}><T x={900} y={500} size={42} halo>两张票</T><T x={900} y={570} size={66} halo>90</T></Fade><Fade c={c} from={z + .3}><T x={530} y={560} size={42} halo>进兜</T><T x={530} y={655} size={92} halo color={C.shilv}>{signed(GAP, 2)}</T></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'whose', enter: 'cut', pad: .7,
      lines: [
        { who: 'laozhou', text: '明年两张票兑一百，正好还债。' },
        { who: 'aman', text: '白捡的？这是谁的钱？', style: 'incredulous' },
        { who: 'laozhou', text: '谁标错价，就是谁的。', style: 'dry, deadly' },
      ],
      scene: c => { const a = c.at(0, .25), b = c.at(0, .7), x = c.at(0, .95)
        return <Cam c={c} path={[[0, 800, 420, 1.02], [c.at(2), 800, 420, 1.02], [c.at(2) + .9, 1060, 400, 1.3]]}><Backdrop set="bank" soft={1} dim={.12} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .05, 'shock']]} x={250} y={1210} h={1050} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2) - .05, 'wait']]} x={1330} y={1210} h={1050} shadow={false} />
          <T x={800} y={120} size={48} halo o={1 - ramp(c.t, c.at(2), c.at(2) + .3)}>明年今天</T><g opacity={1 - ramp(c.t, c.at(2), c.at(2) + .3)}><Fade c={c} from={a}><T x={690} y={230} size={46} halo>票兑来</T><T x={900} y={236} size={72} halo color={C.shilv}>+100</T></Fade><Fade c={c} from={b}><T x={690} y={330} size={46} halo>还婆婆</T><T x={900} y={336} size={72} halo color={C.zhusha}>−100</T></Fade>
            <Underline x={600} y={368} w={400} p={ramp(c.t, x - .2, x + .2)} /><T x={800} y={460} size={64} halo o={ramp(c.t, x + .1, x + .4)}>两清</T></g>
        </Cam> },
    },
    {
      kind: 'shot', id: 'mob', enter: 'cut', cues: [{ at: { line: 0 }, sfx: 'drum' }, { at: { line: 1, f: .2 }, sfx: 'coins' }],
      lines: [
        { who: 'aman', text: '老板！雨票晴票，各一张！', style: 'shouting over a crowd' },
        { who: 'husan', text: '发财喽！排好队，都有！', style: 'ecstatic' },
        { who: 'laozhou', text: '卖一对，亏五块二毛四。', style: 'aside, counting' },
      ],
      scene: c => { const n = track(c.t, [[.2, 1], [c.at(1), 4], [c.at(2, .6), 7, E.lin]])
        return <Cam c={c} path={[[0, 900, 470, 1.25], [c.at(1), 900, 470, 1.2], [c.at(1, .8), 760, 450, 1]]}><Backdrop set="market" />
          <Actor c={c} who="laozhou" pose="sigh" x={1470} y={800} h={470} o={ramp(c.t, c.at(2) - .5, c.at(2) - .2)} />
          <Actor c={c} who="husan" pose="hype" x={1180} y={850} h={620} />
          <Queue c={c} n={n} side={-1} x0={690} gap={118} y={842} h={490} paper={TICKET} /><Actor c={c} who="aman" pose="cheer" x={880} y={862} h={590} />
          <T x={620} y={170} size={84} halo color={C.zhusha} o={ramp(c.t, c.at(2, .3), c.at(2, .5))}>{`每对 ${signed(-GAP, 2)}`}</T>
        </Cam> },
    },
    {
      // 一格 1.31，五十往上数四格正好是 55.24
      kind: 'dial', id: 'price', min: 44.76, max: 65.72, step: 1.31, start: 50, auto: 55.24, show: '{} 元', bands: [{ max: 54.5, id: 'low' }, { max: 55.9, id: 'fair' }, { max: 65.72, id: 'high' }],
      lines: [{ who: 'laozhou', text: '买卖一个价，是你说的。晴票标多少，才没人占得到便宜？', style: 'gentle challenge' }],
      prompt: '给晴票标个价，让两边的队都散掉',
      scene: c => { const p = +c.vars.price, g = PV - RAIN - p, n = Math.abs(g) < .01 ? 0 : clamp(Math.abs(g) / 1.31, 1, 6)
        return <g><Backdrop set="market" dim={.05} />
          <path d="M330 50H1270V262H330Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" /><T x={800} y={122} size={50}>{`雨票 ${RAIN} + 晴票 ${m2(p)} = ${m2(RAIN + p)}`}</T><T x={800} y={182} size={40} color={C.shiqing}>{`明年的 100，今天值 ${m2(PV)}`}</T>
          <T x={800} y={242} size={44} color={Math.abs(g) < .01 ? C.shilv : C.zhusha}>{Math.abs(g) < .01 ? '一分便宜也没有' : g > 0 ? `买一对，白捡 ${m2(g)}` : `卖他一对，白捡 ${m2(-g)}`}</T>
          <Queue c={c} n={g > .01 ? n : 0} side={-1} x0={575} gap={104} /><Queue c={c} n={g < -.01 ? n : 0} side={1} x0={575} gap={104} paper={TICKET} />
          <Actor c={c} who="husan" pose={Math.abs(g) < .01 ? 'smug' : g > 0 ? 'hype' : 'panic'} x={800} y={712} h={420} />
          </g> },
    },
    {
      kind: 'shot', id: 'settle', enter: 'cut', pad: .6,
      lines: { by: 'price', cases: {
        low: [{ who: 'aman', text: '还是便宜！加起来，不到九十五块二毛四。', style: 'waving others over' }, { who: 'husan', text: '怎么还在排啊！', style: 'wailing' }],
        fair: [{ who: 'aman', text: '加起来，正好九十五块二毛四。没便宜喽。', style: 'losing interest' }, { who: 'husan', text: '咦，人呢？', style: 'baffled' }],
        high: [{ who: 'aman', text: '标贵了！大伙自己写两张，卖给他！', style: 'rallying' }, { who: 'husan', text: '可不能卖给我啊！', style: 'panicking' }, { who: 'laozhou', text: '你说的，要卖你也收。', style: 'deadpan' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars['price.band']), side = v === 'high' ? 1 : -1
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1.03], [c.at(1) + .5, 900, 420, 1.35], ...(v === 'high' ? [[c.at(2) - .1, 900, 420, 1.35], [c.at(2) + .5, 760, 450, 1.05]] as [number, number, number, number][] : [])]}><Backdrop set="market" />
          {v !== 'fair' && <Queue c={c} n={6} side={side} x0={560} gap={112} y={842} h={490} paper={TICKET} />}{v === 'fair' && [0, 1, 2, 3].map(i => <Passer key={i} c={c} i={i} face="L" x={track(c.t, [[.9 + i * .15, 470 - i * 120], [3.2 + i * .2, -250 - i * 100, E.in]])} y={842} h={490} />)}
          <Actor c={c} who="husan" pose={v === 'fair' ? [[0, 'hype'], [c.at(1) - .05, 'smug']] : [[0, 'hype'], [c.at(1) - .05, 'panic']]} x={900} y={860} h={620} />
          <Actor c={c} who="aman" pose={v === 'fair' ? 'doubt' : 'point'} face={v === 'high' ? 'R' : 'R'} x={v === 'high' ? 480 : 590} y={880} h={600} />
          {v === 'high' && <Actor c={c} who="laozhou" pose="wait" face="R" x={210} y={850} h={600} o={ramp(c.t, c.at(2) - .4, c.at(2))} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'change', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .5 }, sfx: 'stamp' }],
      lines: [
        { who: 'husan', text: '兜都掏空了……', style: 'pitiful' },
        { who: 'husan', text: '改！晴票，五十五块二毛四！', style: 'slapping it down' },
        { who: 'laozhou', text: '一样的东西，不该有两个价钱。', style: 'quiet, the lesson of the day' },
      ],
      scene: c => { const z = c.at(1, .45), k = ramp(c.t, z, z + .25, E.in)
        return <Cam c={c} path={[[0, 1060, 420, 1.3], [c.at(1) - .1, 1060, 420, 1.3], [c.at(1) + .5, 820, 430, 1.08]]}><Backdrop set="market" />
          <Actor c={c} who="laozhou" pose="sigh" face="R" x={330} y={850} h={620} o={ramp(c.t, c.at(1), c.at(1) + .3)} />
          <Board x={760} y={830} h={470} lines={[`雨票 ${RAIN}`, '晴票', ' ']} size={54} />
          <T x={760} y={646} size={56} o={1 - k}>50</T><g transform={`translate(760 646) scale(${2 - k})`} opacity={k}><T x={0} y={0} size={60} color={C.zhusha}>{m2(FAIR)}</T></g>
          <Actor c={c} who="husan" pose={[[0, 'broke'], [c.at(1) - .05, 'hype'], [c.at(2), 'broke']]} x={1140} y={850} h={640} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.4, lead: 1.3, cues: [{ at: .4, sfx: 'whoosh' }, { at: { line: 0, f: 1, dt: .9 }, sfx: 'drop' }],
      lines: [{ who: 'husan', text: '都……不争明年下不下雨了？', style: 'small voice in an empty street' }],
      scene: c => { const d = c.at(0, 1) + .75, y = lerp(-40, 372, ramp(c.t, d, d + .35, E.in)), up = c.at(0, 1) + 1.1
        return <Cam c={c} path={[[0, 800, 450, 1], [1.2, 800, 450, 1], [c.at(0, 1) + .2, 800, 460, 1.18]]}><Backdrop set="market" />
          {Array.from({ length: 6 }, (_, i) => <Passer key={i} c={c} i={i} face={i % 2 ? 'L' : 'R'} x={track(c.t, [[0, 480 + i * 130], [1.6 + i * .1, i % 2 ? -260 : 1860, E.in]])} y={760 + (i % 3) * 30} h={420} />)}
          <Board x={640} y={800} h={380} lines={[`雨票 ${RAIN}`, `晴票 ${m2(FAIR)}`]} size={36} />
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(0) - .1, 'broke'], [up, 'smug']]} x={960} y={840} h={560} />
          {c.t > d && c.t < up && <path d={`M948 ${y - 30}q-13 26 0 34q13 -8 0 -34`} fill="#cfe6ee" stroke={C.touqing} strokeWidth="3" />}
        </Cam> },
    },
  ],
}
export default film

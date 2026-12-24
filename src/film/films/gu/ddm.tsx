import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, E, Fade, Formula, Pile, T, Tag, clamp, fmt, hash, lerp, pulse, ramp, step, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文例题：刚分过 2 元，以后每年多分 5%，股东要求 11%
const D0 = 2, R = 11, G = 5
/** 要求回报 R%、增长 g% 时，一股值多少 */
const worth = (g: number) => D0 * (1 + g / 100) / ((R - g) / 100)
const div = (y: number, g = G) => D0 * (1 + g / 100) ** y
const pv = (y: number, g = G) => div(y, g) / (1 + R / 100) ** y
const P0 = worth(G), P1 = P0 * (1 + G / 100) // 35、36.75
const upto = (n: number) => { let s = 0; for (let y = 1; y <= Math.floor(n); y++) s += pv(y); return s + pv(Math.floor(n) + 1) * (n % 1) }

/* —— 漆匣：一股 —— (x,y) 是匣底中点。weight 越轻，匣盖缝里透出的光越弱 */
function Casket({ x, y, w = 170, rot = 0, open = 0, o }: { x: number; y: number; w?: number; rot?: number; open?: number; o?: number }) {
  const h = w * .52, t = w * .2
  return <g transform={`translate(${x} ${y}) rotate(${rot} 0 ${-h / 2})`} opacity={o}>
    <ellipse cx="0" cy="2" rx={w * .54} ry={w * .07} fill="#1a0d06" opacity=".4" />
    <path d={`M${-w / 2} ${-h}H${w / 2}L${w * .47} 0H${-w * .47}Z`} fill="#8e2418" stroke="#3a0f08" strokeWidth={w * .02} />
    {open > 0 && <path d={`M${-w / 2} ${-h}H${w / 2}V${-h - 2}H${-w / 2}Z`} fill="#160905" />}
    <g transform={`rotate(${-open * 34} ${-w / 2} ${-h})`}><path d={`M${-w * .54} ${-h}L${-w * .46} ${-h - t}H${w * .46}L${w * .54} ${-h}Z`} fill="#b23a28" stroke="#3a0f08" strokeWidth={w * .02} strokeLinejoin="round" /><path d={`M${-w * .46} ${-h - t * .16}H${w * .46}`} stroke="#e3b95e" strokeWidth={w * .018} /></g>
    <path d={`M${-w * .4} ${-h * .14}H${w * .4}M${-w * .42} ${-h * .84}H${w * .42}`} stroke="#e3b95e" strokeWidth={w * .016} /><circle cx="0" cy={-h * .52} r={w * .1} fill="#e3b95e" stroke="#6b3d1c" strokeWidth={w * .012} /><rect x={-w * .03} y={-h * .52 - w * .03} width={w * .06} height={w * .06} fill="#3a0f08" />
  </g>
}

/* —— 一排越来越小的下家，一直排进雾里 —— */
const VP = [230, 372] as const, FIRST = [1390, 1000] as const, SHRINK = .79, H0 = 800, N = 13
const spotAt = (f: number) => { const s = SHRINK ** f; return { s, x: lerp(VP[0], FIRST[0], s), y: lerp(VP[1], FIRST[1], s), h: H0 * s } }
type P = 'hype' | 'smug' | 'whisper' | 'panic' | 'broke'
const FOLK = [['sao', 'gossip', 'L'], ['nong', 'wait', 'L'], ['sheng', 'peer', 'L'], ['lu', 'back', 'R']] as const
/** 排第 i 的人：打头的是胡三，后面是路人。away 时扭过脸去 */
function Next({ c, i, x, y, h, pose, away }: { c: FrameCtx; i: number; x: number; y: number; h: number; pose: P; away?: boolean }) {
  if (i === 0) return <Actor c={c} who="husan" pose={pose} x={x} y={y} h={h} />
  const [who, p, f] = FOLK[(i - 1) % 4], face = away ? (f === 'L' ? 'R' : 'L') : f, q = { c, x, y, h, face } as const
  return who === 'sao' ? <Actor who="sao" pose="gossip" {...q} /> : who === 'nong' ? <Actor who="nong" pose="wait" {...q} /> : who === 'sheng' ? <Actor who="sheng" pose="peer" {...q} /> : <Actor who="lu" pose={p as 'back'} {...q} />
}
function Queue({ c, pose, away = () => false, box, leak = () => 0, children }: { c: FrameCtx; pose: P | readonly (readonly [number, P])[]; /** 第 i 个人扭头不要了 */ away?: (i: number) => boolean; /** 匣子在第几个人手上，可带小数 */ box?: number; /** 第 i 个人脚下漏了几成 */ leak?: (i: number) => number; children?: ReactNode }) {
  const id = useId(), b = box === undefined ? null : spotAt(box)
  return <g><Backdrop set="silk" />
    <path d={`M${VP[0]} ${VP[1]}L1700 ${1000 + 60}V960H${VP[0] - 330}Z`} fill="#8a6a3c" opacity=".22" />
    <radialGradient id={id}><stop offset="0" stopColor="#f3ead2" /><stop offset=".45" stopColor="#efe2c0" stopOpacity=".92" /><stop offset="1" stopColor="#e2cf9f" stopOpacity="0" /></radialGradient>
    {Array.from({ length: N }, (_, k) => N - 1 - k).map(i => { const q = spotAt(i), l = leak(i); return <g key={i} opacity={clamp(1.25 - i * .085)}>
      <Next c={c} i={i} pose={typeof pose === 'string' ? pose : step(c.t, pose)} away={away(i)} x={q.x} y={q.y} h={q.h * (i % 4 === 2 && i ? .9 : 1)} />
      {l > 0 && <Pile x={q.x - 190 * q.s} y={lerp(q.y - 260 * q.s, q.y + 4, E.drop(clamp(l)))} n={div(i + 1)} w={96 * q.s} per={6} cols={1} />}</g> })}
    <ellipse cx={VP[0] - 30} cy={VP[1] - 10} rx="250" ry="180" fill={`url(#${id})`} />
    {b && <Casket x={b.x - 120 * b.s} y={b.y - 330 * b.s - Math.abs(Math.sin((box ?? 0) * Math.PI)) * 60 * b.s} w={210 * b.s} rot={sway(c.t, 5, .8)} />}
    {children}</g>
}

/* —— 开场：击鼓传花 —— */
function Drum({ x, y, w = 210, hit }: { x: number; y: number; w?: number; hit: number }) {
  return <g transform={`translate(${x} ${y}) scale(${1 + hit * .05} ${1 - hit * .04})`}><ellipse cx="0" cy="0" rx={w * .5} ry={w * .1} fill="#1a0d06" opacity=".4" /><path d={`M${-w * .42} ${-w * .62}C${-w * .6} ${-w * .4} ${-w * .6} ${-w * .2} ${-w * .4} 0H${w * .4}C${w * .6} ${-w * .2} ${w * .6} ${-w * .4} ${w * .42} ${-w * .62}Z`} fill="#a8301f" stroke="#3a0f08" strokeWidth="5" />
    <ellipse cx="0" cy={-w * .62} rx={w * .44} ry={w * .13} fill="#ecd9ae" stroke="#5a3318" strokeWidth="5" />{[-.4, -.27, -.13, 0, .13, .27, .4].map(q => <circle key={q} cx={w * q} cy={-w * .5 + Math.sqrt(1 - (q / .44) ** 2) * w * .12} r="6" fill="#e3b95e" />)}</g>
}
const ask = (first: string): Line[] => [
  { who: 'laozhou', text: first, style: 'dry, patient' },
  { who: 'narrator', text: '下家图下下家，下下家再图下一家。一个个问过去，一直问进雾里。' },
  { who: 'husan', text: '这……没个头啊？', style: 'uneasy' },
]

const film: Film = {
  id: 'ddm', title: '传匣', music: 'xing',
  logline: '一只匣子传来传去，人人都说：再加点价，卖给下家。',
  poster: { beat: 'chain', t: 7 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', lead: 1.5, cues: [0, .35, .7, 1.05].map((t, i) => ({ at: t, sfx: 'drum' as const, gain: i === 3 ? .9 : .5 })),
      lines: [
        { who: 'husan', text: '鼓停了！匣子归我！满记一股，三十五！', style: 'triumphant shout' },
        { who: 'aman', text: '它一年才分两块钱，你图这个？', style: 'curious' },
        { who: 'husan', text: '谁图分红！明年加个价，卖给下家！', style: 'as if it were obvious' },
      ],
      scene: c => { const hit = [0, .35, .7, 1.05].reduce((a, t) => a + pulse(c.t, t, .2), 0), k = ramp(c.t, .15, 1.15), got = k >= 1, x = lerp(470, 925, k), y = lerp(560, 690, k) - Math.sin(k * Math.PI) * 290; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(0), 800, 450, 1.02], [c.at(0) + .5, 930, 430, 1.22], [c.at(1), 930, 430, 1.22], [c.at(1) + .8, 800, 450, 1]]}><Backdrop set="tea" />
        <Actor c={c} who="aman" pose={got ? [[0, 'shock'], [c.at(1) - .1, 'think']] : 'shock'} x={380} y={850} h={620} />
        <Drum x={640} y={840} hit={hit} />
        <Actor c={c} who="husan" pose={[[0, 'whisper'], [1.1, 'hype'], [c.at(2) - .1, 'smug']]} x={1130} y={850} h={620} />
        <path d="M850 712V850M1000 712V850" stroke="#5a3318" strokeWidth="18" /><rect x="820" y="690" width="210" height="26" rx="5" fill="#8a5630" stroke="#3a1d0e" strokeWidth="5" /><Casket x={x} y={y} w={165} rot={got ? 0 : k * 360} />
        <Fade c={c} from={c.at(0, .7)} to={c.at(1)}><BigNum v={P0} x={890} y={300} size={120} fmt={v => fmt(v, 0)} unit="元" /></Fade>
      </Cam> },
    },
    {
      kind: 'choose', id: 'who', enter: 'fade', auto: 'next',
      lines: [{ who: 'laozhou', text: '卖给下家，三十六块七毛五。下家凭什么掏这个钱？', style: 'raising a finger' }],
      prompt: '下家为什么肯掏 36.75 元？',
      options: [{ id: 'next', text: '他也能再卖一手' }, { id: 'div', text: '图往后的分红' }, { id: 'box', text: '匣子好看' }],
      scene: c => { const v = String(c.vars.who); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="tea" soft={1} dim={.22} />
        <Actor c={c} who="husan" pose={v === 'div' ? 'whisper' : v === 'box' ? 'hype' : 'smug'} x={1240} y={1130} h={960} shadow={false} /><Actor c={c} who="laozhou" face="R" pose="wait" x={330} y={1130} h={960} shadow={false} />
        <Casket x={790} y={600 + sway(c.t, 8, 3)} w={300} open={v === 'div' ? 1 : 0} />{v === 'div' && [-50, 0, 50].map((d, i) => <Coin key={d} x={800 + d} y={400 - i % 2 * 30} w={64} />)}
        <Fade c={c} from={c.at(0, .3)}><BigNum v={P1} x={790} y={250} size={130} fmt={v => fmt(v, 2)} unit="元" color={C.zhusha} /></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'chain', enter: 'fade', cues: [{ at: { line: 1 }, sfx: 'sweep', gain: .45 }], pad: .5,
      lines: { by: 'who', cases: { next: ask('那下下家，又图什么？'), div: ask('有眼光。先别说破，一个个问。'), box: ask('匣子打开看过，里头是空的。') }, fallback: ask('一个个问。') },
      scene: c => { const n = track(c.t, [[0, 0], [c.at(1), 0], [c.at(1, .95), 10.5, E.lin]]); return <Cam c={c} path={[[0, 1240, 560, 1.7], [c.at(1), 1240, 560, 1.65], [c.at(1, .4), 800, 450, 1], [c.at(1, .7), 800, 450, 1], [c.at(1, 1), 400, 420, 1.9], [c.at(2) - .1, 400, 420, 1.9], [c.at(2) + .4, 1180, 560, 1.4]]}>
        <Queue c={c} pose={[[0, 'smug'], [c.at(2) - .1, 'panic']]} box={n} /></Cam> },
    },
    {
      kind: 'shot', id: 'leak', enter: 'cut', cues: [0, 1, 2, 3].map(i => ({ at: { line: 0, f: .25, dt: i * .4 }, sfx: 'coins' as const, gain: .5 - i * .08 })), pad: .5,
      lines: [
        { who: 'narrator', text: '可匣子每过一手，就漏出两枚多的钱。这叫股利。' },
        { who: 'narrator', text: '一路加的价，是一个人付给另一个人。只有漏出来的，才是铺子真给的。' },
      ],
      scene: c => { const t0 = c.at(0, .22), n = track(c.t, [[t0, 0], [c.at(1, .3), 11, E.lin]]); return <Cam c={c} path={[[0, 1150, 600, 1.35], [t0 + .5, 1150, 600, 1.35], [c.at(1), 760, 450, 1], [c.dur, 760, 450, 1]]}>
        <Queue c={c} pose="whisper" box={n} leak={i => clamp((n - i + .1) * 2.2)} />
        <Fade c={c} from={c.at(0, .6)} to={c.at(1, .1)}><Tag x={920} y={330} size={46} to={[1215, 960]}>{`明年 ${fmt(div(1), 2)} 元`}</Tag></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'sum', enter: 'scroll', cues: [{ at: { line: 0, f: .3 }, sfx: 'coins', gain: .7 }], pad: .5,
      lines: [{ who: 'narrator', text: '把往后年年漏的钱，全折回今天，堆成一堆，正好三十五。' }],
      scene: c => <Sum c={c} />,
    },
    {
      kind: 'shot', id: 'rule', enter: 'cut', pad: 1.3,
      lines: [
        { who: 'laozhou', text: '明年分两块一。你要的一成一，减去它每年多分的半成，一除就是。', style: 'enjoying the arithmetic' },
      ],
      scene: c => <Sum c={c} rule />,
    },
    {
      kind: 'dial', id: 'grow', enter: 'fade', min: 0, max: 9, step: 1, start: G, auto: 9, show: '{}%',
      lines: [{ who: 'narrator', text: '股利要是长得更快呢？你来拨。' }],
      prompt: '股利每年多分百分之几？（股东要求 11%）',
      scene: c => { const g = +c.vars.grow, v = worth(g); return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="study" soft={1} dim={.25} />
        <Pile x={475} y={680} n={v} w={118} per={14} cols={6} />
        <T x={1250} y={170} size={46} color="#f3e2b8">这一股值</T><BigNum v={v} x={1250} y={300} size={130} fmt={v => fmt(v, 1)} unit="元" color={g > 7 ? C.zhusha : C.mo} />
        <T x={1250} y={420} size={46} color="#f3e2b8">{`${fmt(div(1, g), 2)} ÷ ${R - g}%`}</T>
        <g transform="translate(1050 540)"><path d={`M0 0H400`} stroke="#f3e2b8" strokeWidth="8" /><path d={`M0 0H${400 * g / R}`} stroke={C.zhusha} strokeWidth="14" /><path d="M400 -34V34" stroke="#f3cf74" strokeWidth="7" /><circle cx={400 * g / R} r="16" fill={C.zhusha} stroke="#fbeecb" strokeWidth="4" /><T x={0} y={62} size={36} color="#f3e2b8">0</T><T x={400} y={62} size={36} color="#f3cf74">11%</T></g>
      </Cam> },
    },
    {
      kind: 'dial', id: 'last', enter: 'ink', min: 0, max: 35, step: 1, start: 20, auto: 0, show: '{} 元', bands: [{ max: 0, id: 'zero' }, { max: 35, id: 'pay' }],
      lines: [
        { who: 'laozhou', text: '越挨近一成一，价钱越往天上蹿。算出天价，先疑心那个数。', style: 'cautioning' },
        { who: 'narrator', text: '现在去雾里，问最后一个人：这匣子永远不再分钱，也不退本。' },
      ],
      prompt: '永远不分钱，也不退本。你替他出多少？',
      scene: c => { const v = +c.vars.last, q = c.t < c.at(1) - .2; return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1], [c.dur, 800, 450, 1.03]]}>
        {q ? <><Backdrop set="study" soft={1} dim={.25} /><Actor c={c} who="laozhou" pose="wait" x={1150} y={1150} h={1000} shadow={false} /><Pile x={480} y={720} n={Math.min(worth(9), worth(G + 4 * ramp(c.t, .4, c.at(0, .5))))} w={118} per={14} cols={6} /></>
          : <><Backdrop set="silk" /><Mist t={c.t} back /><Actor c={c} who="nong" pose="wait" face={v === 0 ? 'R' : 'L'} x={1080} y={840} h={660} /><Casket x={700} y={590} w={250} open={1} /><Mist t={c.t} />
            <Tag x={700} y={654} size={44} color={C.zhusha}>往后一文不分</Tag><T x={440} y={150} size={44} halo>最后一个人肯出</T><BigNum v={v} x={440} y={276} size={130} fmt={n => fmt(n, 0)} unit="元" color={v ? C.mo : C.zhusha} /></>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'fall', enter: 'cut', pad: 1,
      cues: v => v.last === 0 ? [0, 1, 2, 3, 4, 5].map(i => ({ at: { line: 0, f: .1, dt: i * .42 }, sfx: 'wood' as const, gain: .3 + i * .08 })) : [{ at: { line: 0, f: .4 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'last', cases: {
        zero: [
          { who: 'narrator', text: '他不要，前一个也不要。再前一个，也扭过了头。' },
          { who: 'husan', text: '哎哎，别都撒手啊！我这三十五……', style: 'rising panic' },
          { who: 'laozhou', text: '撑着价钱的，从来就是漏出来的那几枚。', style: 'gentle, certain' },
        ],
        pay: [
          { who: 'narrator', text: '钱付了，匣子归他。没有下家，也没有分红。' },
          { who: 'husan', text: '嘿，真有人接！', style: 'delighted and relieved' },
          { who: 'laozhou', text: '头一个不接的人一露面，前头的价，全得塌回来。', style: 'gentle, certain' },
        ],
      }, fallback: [] },
      scene: c => {
        if (c.vars.last !== 0) { const back = c.t > c.at(1) - .1; return <Cam c={c} path={back ? [[0, 1150, 560, 1.4], [c.at(2), 1150, 560, 1.4], [c.at(2, .8), 800, 450, 1]] : [[0, 800, 450, 1], [c.at(1), 820, 470, 1.12]]}>{back ? <Queue c={c} pose={[[0, 'hype'], [c.at(2, .75), 'panic']]} away={i => c.t > c.at(2) && i >= 11 - (c.t - c.at(2, .1)) * 4.5} />
          : <><Backdrop set="silk" /><Mist t={c.t} back /><Actor c={c} who="nong" pose="wait" face="L" x={1000} y={840} h={660} /><Casket x={640} y={840} w={270} open={1} /><BigNum v={+c.vars.last} x={640} y={330} size={130} fmt={n => fmt(n, 0)} unit="元" color={C.zhusha} /><Mist t={c.t} /></>}</Cam> }
        const f = 11 - Math.max(0, c.t - c.at(0, .08)) / Math.max(1, c.at(0, .98) - c.at(0, .08)) * 10.4, price = P0 * clamp((c.at(2) - c.t) / (c.at(2) - c.at(0, .3)))
        return <g><Cam c={c} path={[[0, 420, 420, 1.8], [c.at(0, .3), 420, 420, 1.8], [c.at(0, 1), 800, 450, 1], [c.at(1), 1100, 560, 1.35], [c.at(2), 1100, 560, 1.35], [c.at(2) + .7, 800, 450, 1]]}>
          <Queue c={c} pose={[[0, 'hype'], [c.at(1) - .1, 'panic']]} away={i => i >= f} box={0} leak={i => c.t > c.at(2) ? clamp((c.t - c.at(2, .3) - i * .06) * 2) : 0} />
        </Cam><BigNum v={price} x={300} y={190} size={130} fmt={n => fmt(n, 0)} unit="元" color={C.zhusha} /></g>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', lead: 1.3, cues: [0, .35, .7, 1].map(t => ({ at: t, sfx: 'drum' as const, gain: .5 })), pad: 1.7,
      lines: [
        { who: 'aman', text: '匣子又传回来了，接不接？', style: 'teasing' },
        { who: 'husan', text: '……先告诉我，明年还分不分钱？', style: 'hand out, then pulling back, wary' },
      ],
      scene: c => { const hit = [0, .35, .7, 1].reduce((a, t) => a + pulse(c.t, t, .2), 0), k = ramp(c.t, .1, 1), x = lerp(-120, 740, k); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 800, 450, 1.05], [c.at(1) + .8, 960, 470, 1.3]]}><Backdrop set="tea" soft={.6} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(0), 'point']]} x={390} y={870} h={700} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1) - .5, 'whisper'], [c.at(1, .5), 'smug']]} x={1190} y={870} h={700} />
        <Drum x={740} y={860} w={230} hit={hit} /><Casket x={x} y={716 - Math.sin(k * Math.PI) * 260} w={170} rot={k < 1 ? k * 360 : 0} />
        {k >= 1 && [0, 1].map(i => <Coin key={i} x={640 + i * 200} y={lerp(690, 846, E.drop(clamp((c.t - c.at(1, .75) - i * .25) * 2)))} w={54} o={+(c.t > c.at(1, .75) + i * .25)} />)}
      </Cam> },
    },
  ],
}
/** 往后的钱折回今天，堆成三十五；rule 时老周写出那道除法 */
function Sum({ c, rule }: { c: FrameCtx; rule?: boolean }) {
  const y = rule ? 160 : track(c.t, [[c.at(0, .15), 0], [c.at(0, .6), 14, E.lin], [c.at(0, .95), 160, E.in]]), v = y >= 160 ? P0 : upto(y); return <Cam c={c} path={rule ? [[0, 800, 450, 1], [c.dur, 860, 440, 1.08]] : [[0, 560, 480, 1.3], [c.at(0, .7), 560, 480, 1.3], [c.dur, 800, 450, 1]]}><Backdrop set="study" soft={.85} dim={.32} />
        <Actor c={c} who="laozhou" pose={rule ? 'laugh' : 'abacus'} x={1330} y={1170} h={960} shadow={false} />
        <Pile x={430} y={690} n={v} w={118} per={9} cols={4} />
        <BigNum v={v} x={430} y={290} size={130} fmt={v => fmt(v, v > 34.9 ? 0 : 1)} unit="元" />
        {rule && <Formula c={c} x={850} y={420} size={62} at={c.at(0)} color="#f6e6c8" tex={String.raw`\frac{\k{d}{2.10}}{\k{r}{11\%}\k{g}{-5\%}}\k{p}{=35}`} parts={{ d: { color: '#ffc2ae' }, r: { at: c.at(0, .3), color: '#b9dcf2' }, g: { at: c.at(0, .55), color: '#bfe3cc' }, p: { at: c.at(0, .9), color: '#ffd76a' } }} />}
      </Cam>
}
/** 雾：几团慢慢飘的白 */
function Mist({ t, back }: { t: number; back?: boolean }) {
  const id = useId()
  return <g><radialGradient id={id}><stop offset="0" stopColor="#f6eed8" stopOpacity=".95" /><stop offset="1" stopColor="#f0e4c4" stopOpacity="0" /></radialGradient>
    {Array.from({ length: back ? 7 : 4 }, (_, i) => <ellipse key={i} cx={(back ? 120 : 0) + i * (back ? 240 : 480) + sway(t, 60, 9, i * .7)} cy={(back ? 430 : 830) + hash(i, 4) * 120} rx={back ? 330 : 420} ry={back ? 200 : 120} fill={`url(#${id})`} />)}</g>
}
export default film

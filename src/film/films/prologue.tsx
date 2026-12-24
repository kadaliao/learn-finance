import { NODES, NODE_BY_ID, RIVERS } from '../../content/graph.ts'
import { Actor, Arrow, Backdrop, Boat, C, Cam, Clip, Coin, E, Fade, Flow, Seal, Spring, T, clamp, hash, onScene, ramp, spot, sway, through, track, type Film, type FrameCtx, type Pt } from '../kit/index.ts'

/** 从源头到期权，图谱里真实的一条水路 */
const WAY = ['money', 'interest', 'compound', 'tvm', 'no-arbitrage', 'forwards', 'options']
const AT = ([[.097, .215], [.13, .3], [.18, .385], [.236, .465], [.3, .54], [.368, .61], [.44, .672]] as const).map(([x, y]) => onScene('cover', x, y, { pan: 0 }))
const COVER = [[.097, .21], [.118, .29], [.16, .365], [.2, .405], [.207, .45], [.258, .505], [.258, .545], [.3, .58], [.36, .612], [.385, .66], [.43, .7], [.474, .722], [.478, .77], [.54, .79]] as const
/** 归海图上八条河：河口位置，和往山里去的方向 */
const MOUTH = [[.1, .42], [.22, .46], [.305, .42], [.43, .37], [.575, .4], [.7, .4], [.82, .42], [.925, .42]] as const

/** 八条河、七十二眼泉。wet 是水通到画面横向几成 */
function Waters({ c, pan, show, wet }: { c: FrameCtx; pan: number; show: number; wet: number }) {
  return <>{RIVERS.map((r, i) => {
    const [mx, my] = MOUTH[i], [x, y] = onScene('sea', mx, my, { pan }), ns = NODES.filter(n => n.river === r.id), k = clamp(show * 9 - i)
    if (x < -260 || x > 1860 || k <= 0) return null
    const pts = ns.map((_, j): Pt => { const u = j / (ns.length - 1); return [x + Math.sin(u * 4 + i) * 46 + (hash(i, j) - .5) * 34, y - 14 - (1 - u) * 215] })
    const on = clamp((wet * 1.15 - mx) * 9)
    return <g key={r.id} opacity={k}><path d={through(pts)} fill="none" stroke={C.zhe} strokeWidth="6" opacity=".6" />{on > 0 && <Flow c={c} d={through(pts)} p={on} w={13} bed={false} />}
      {pts.map(([px, py], j) => <g key={j}><ellipse cx={px} cy={py} rx={15} ry={9} fill={on * 9 > j ? '#59b9b2' : '#5a3a20'} stroke={on * 9 > j ? C.nijin : '#c39a62'} strokeWidth="4.5" /></g>)}
      <T x={x} y={y + 112} size={52} halo color={on > .6 ? C.touqing : C.zhe}>{r.name}</T></g>
  })}</>
}
/** 山坡上的那条水路。fill 0..7 是通到第几眼 */
function Chain({ c, fill }: { c: FrameCtx; fill: number }) {
  return <><Flow c={c} d={through(AT)} p={clamp((fill - .5) / 6)} w={16} />{WAY.map((id, i) => <Spring key={id} c={c} x={AT[i][0]} y={AT[i][1]} r={i === 6 ? 42 : 30} water={clamp(fill - i)} label={id === 'options' ? '期权' : NODE_BY_ID[id].title} size={i === 6 ? 56 : 42} />)}</>
}

const film: Film = {
  id: 'prologue', title: '钱，古时候叫泉', music: 'yuan', logline: '旧伞里掉出一枚钱，上面写着一个「泉」字。', poster: { beat: 'water', t: 5.5 },
  beats: [
    {
      kind: 'shot', id: 'coin', enter: 'cut', lead: 1.5, pad: .35, cues: [{ at: .95, sfx: 'coin', gain: .9 }],
      lines: [{ who: 'aman', text: '咦？旧伞里，掉出一枚铜钱。写的是……货泉？', style: 'curious, clear articulation, unhurried' }],
      scene: c => {
        const y = track(c.t, [[0, -260], [.95, 390, E.in], [1.2, 330, E.out], [1.45, 390, E.in]]), spin = c.t < 1.45 ? Math.cos(c.t * 11) : 1, z = c.t > c.at(0, .9)
        return <Cam c={c} path={[[0, 800, 450, 1], [1.5, 800, 450, 1], [c.dur, 860, 410, 1.26]]}>
          <Backdrop set="shop" soft={1} dim={.3} />
          <Actor c={c} who="aman" pose={[[0, 'proud'], [1.2, 'think']]} x={330} y={1120} h={1000} shadow={false} />
          <Coin x={1010} y={y} w={470} turn={spin} />
          {c.t > 1.45 && <g opacity={ramp(c.t, 1.45, 1.8)}><T x={1163} y={424} size={104} color="#4a2c08">货</T><T x={857} y={424} size={104} color={z ? C.zhusha : '#4a2c08'}>泉</T></g>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'trio', enter: 'cut', pad: .4, cues: [{ at: { line: 0, dt: -.1 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'husan', text: '泉？快，拿它打水去！' },
        { who: 'laozhou', text: '王莽那会儿铸的。古人管钱，本来就叫泉。', style: 'patient, faintly amused' },
      ],
      scene: c => { const t1 = c.at(1), h = spot('aman', 'think', 'hand', { x: 330, y: 856, h: 640 }); return <Cam c={c} path={[[0, 1030, 430, 1.41], [t1 - .1, 1036, 430, 1.44], [t1 + .9, 790, 440, 1.16], [c.dur, 780, 430, 1.22]]}>
        <Backdrop set="tea" />
        <Actor c={c} who="laozhou" pose={[[0, 'sigh'], [t1, 'write']]} x={835} y={806} h={620} />
        <Actor c={c} who="aman" pose="think" x={330} y={856} h={640} /><Coin x={h[0] + 2} y={h[1] - 4} w={46} />
        <Actor c={c} who="husan" pose="hype" x={[[0, 1700], [.55, 1270, E.out]]} y={858 - (c.who === 'husan' ? Math.abs(Math.sin(c.t * 9)) * 22 : 0)} h={650} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'water', enter: 'ink', pad: .5, cues: [{ at: .3, sfx: 'water', gain: .8 }, { at: { line: 0, dt: 1.4 }, sfx: 'sweep', gain: .4 }],
      lines: [{ who: 'narrator', text: '因为它跟水一个脾气：从高处来，往低处去。流到哪儿，哪儿就活了。' }],
      scene: c => { const river = COVER.map(([x, y]) => onScene('cover', x, y)), p = ramp(c.t, .9, c.dur - 1.6, E.io)
        return <Cam c={c} path={[[0, 215, 210, 2.3], [1.2, 215, 230, 2.2], [c.dur - 1.4, 760, 520, 1.45], [c.dur, 800, 450, 1]]}>
          <Backdrop scene="cover" depth={1} dry={1 - ramp(c.t, .6, c.dur - 1.2, E.io)} />
          <Flow c={c} d={through(river)} p={p} w={6} bed={false} />
          {c.t > c.dur - 1.9 && <Coin x={track(c.t, [[c.dur - 1.9, 1120], [c.dur, 1210]])} y={262 + sway(c.t, 6, 2.4)} w={190} rot={(c.t - c.dur) * 30} o={ramp(c.t, c.dur - 1.9, c.dur - 1.2)} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'dry', enter: 'scroll', pad: .5, cues: [{ at: { line: 0, f: .4 }, sfx: 'sweep', gain: .35 }],
      lines: [{ who: 'narrator', text: '金融这门学问，也是一片山水：八条河，七十二眼泉。只是现在，它还荒着。' }],
      scene: c => { const pan = track(c.t, [[.3, .07], [c.dur - 1.1, .923]], E.io); return <g>
        <Backdrop scene="sea" pan={pan} depth={1} dry={1} /><Waters c={c} pan={pan} show={ramp(c.t, .4, c.dur - 2, E.lin)} wet={0} />
        <Fade c={c} from={c.at(0, .42)}><T x={800} y={720} size={96} halo>8 条河，72 眼泉</T></Fade>
      </g> },
    },
    {
      kind: 'choose', id: 'first', enter: 'fade', auto: 'up',
      lines: [
        { who: 'aman', text: '我就想学期权！直接挖这一口，行不行？', style: 'impatient, eager' },
        { who: 'narrator', text: '这口泉是干的。想让它出水，你先去哪儿？' },
      ],
      prompt: '想让「期权」出水，先去哪儿？', options: [{ id: 'dig', text: '就在这儿往下挖' }, { id: 'up', text: '上山，先通源头' }],
      scene: c => { const v = c.vars.first, k = v ? .5 + .5 * Math.sin(c.t * 5) : 0; return <g>
        <Backdrop scene="cover" pan={0} depth={1} dry={1} />
        <Chain c={c} fill={0} />
        {v === 'dig' && <Arrow from={[AT[6][0] + 190, AT[6][1] - 200]} to={[AT[6][0] + 34, AT[6][1] - 34]} bend={-.2} w={13} p={1} />}
        {v === 'up' && <Arrow from={[AT[6][0] + 40, AT[6][1] - 60]} to={[AT[0][0] + 330, AT[0][1] + 30]} bend={.3} w={13} p={1} o={.75 + .25 * k} />}
        <Actor c={c} who="aman" pose={v === 'up' ? 'think' : c.said(1) ? 'shock' : 'cheer'} face="L" x={1290} y={1080} h={900} shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'flow', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .3 }, sfx: 'water', gain: .8 }, { at: { line: 1, f: .42 }, sfx: 'sweep', gain: .6 }],
      lines: { by: 'first', cases: {
        dig: [{ who: 'aman', text: '挖了三天，就一把土。', style: 'exhausted, grumpy' }, { who: 'narrator', text: '上游没通，挖多深都是干的。从源头一眼一眼通下来，水自己会找到它。' }],
        up: [{ who: 'aman', text: '那我先上山！', style: 'determined' }, { who: 'narrator', text: '对，水只认一个方向。从源头一眼一眼通下来，它自己就到了。' }],
      }, fallback: [] },
      scene: c => { const t0 = c.at(1, .3), f = track(c.t, [[t0, 0], [c.dur - .9, 7]], E.lin), dig = c.vars.first === 'dig'; return <Cam c={c} path={[[0, 800, 450, 1], [t0, 700, 420, 1.1], [c.dur - .8, 740, 450, 1.06]]}>
        <Backdrop scene="cover" pan={0} depth={1} dry={1 - .92 * clamp((f - .4) / 6.4)} />
        {dig && <g opacity={1 - ramp(f, 5.6, 6.6)}><path d={`M${AT[6][0] - 74} ${AT[6][1] + 4}q74 60 148 0l-20 ${70}q-54 26 -108 0z`} fill="#2c1a0c" /><path d={`M${AT[6][0] + 70} ${AT[6][1] + 40}q60 -66 128 4q-66 26 -128 -4z`} fill="#8a5a2b" stroke={C.zhe} strokeWidth="3" /></g>}
        <Chain c={c} fill={f} />
        <Actor c={c} who="aman" pose={[[0, dig ? 'shock' : 'proud'], [c.dur - 1.7, 'cheer']]} face="L" x={1290} y={880} h={640} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'green', enter: 'fade', pad: .5, cues: [{ at: { line: 0, dt: .2 }, sfx: 'sweep', gain: .6 }, { at: { line: 0, dt: 3.2 }, sfx: 'water', gain: .6 }],
      lines: [{ who: 'narrator', text: '学通一眼，就有一座山转青。七十二眼全通了，这幅画，就是你画绿的。' }],
      scene: c => { const pan = track(c.t, [[.2, .07], [c.dur - 1.1, .923]], E.io), wet = ramp(c.t, .3, c.dur - 1.4, E.lin) * 1.12, edge = onScene('sea', wet, 0, { pan })[0]; return <g>
        <Backdrop scene="sea" pan={pan} depth={1} dry={1} />
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <Clip key={i} x={-10} y={0} w={Math.max(0, edge + 10 + i * 30)} h={900}><g opacity=".2"><Backdrop scene="sea" pan={pan} depth={1} /></g></Clip>)}
        <Clip x={-10} y={0} w={Math.max(0, edge)} h={900}><Backdrop scene="sea" pan={pan} depth={1} /></Clip>
        <Waters c={c} pan={pan} show={1} wet={wet} />
      </g> },
    },
    {
      kind: 'shot', id: 'boat', enter: 'fade', pad: 2.6, cues: [{ at: { line: 1, f: 1, dt: .9 }, sfx: 'pluck', gain: .8 }],
      lines: [
        { who: 'aman', text: '那，第一眼泉在哪儿？', style: 'softly, looking up' },
        { who: 'laozhou', text: '最高的那处。它只问一件事：钱，到底是什么。', style: 'quiet, inviting' },
      ],
      scene: c => { const x = track(c.t, [[0, 440], [c.dur, 590, E.lin]]), y = 742 + sway(c.t, 5, 3.1), end = c.dur - 2.4; return <Cam c={c} path={[[0, 800, 500, 1.22], [c.dur, 800, 450, 1]]}>
        <Backdrop scene="sea" pan={.96} depth={.9} />
        <Boat c={c} kind="skiff" x={x} y={750} w={640} />
        <Actor c={c} who="aman" pose="think" x={x - 110} y={y - 74} h={330} shadow={false} /><Actor c={c} who="laozhou" pose="sigh" x={x + 100} y={y - 74} h={330} shadow={false} />
        <Clip x={x - 330} y={y - 86} w={660} h={120}><Boat c={c} kind="skiff" x={x} y={750} w={640} wake={false} /></Clip>
        <Fade c={c} from={end} d={.9}><T x={1110} y={640} size={190} halo>泉脉</T></Fade><Seal c={c} at={end + 1} x={1385} y={590} text="开卷" size={118} />
      </Cam> },
    },
  ],
}
export default film

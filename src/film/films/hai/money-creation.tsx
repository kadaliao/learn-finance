import type { ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Clip, E, Prop, Ring, Scale, Seal, Slip, Stack, T, Tag, clamp, fmt, hash, lerp, propH, ramp, spot, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数。一枚铜钱代表 100 元。和 bank-run 是同一家钱庄
const HOMES = 100, EACH = 100, SAVED = HOMES * EACH, CASH = 1500, OWN = 500, LEND = 3000, BACK = 500
const n0 = (v: number) => fmt(v, 0), coins = (v: number) => v / 100
/** 胡三那笔写了多少 */
const wine = (c: FrameCtx) => +c.vars.husan

/* —— 账本 —— spine 是书脊的 x，w 是整本的宽。turn 0 摊开，1 右页整个翻过来压在左页上 */
function Book({ x, y, w, turn = 0, left, right }: { x: number; y: number; w: number; turn?: number; left?: ReactNode; right?: ReactNode }) {
  const h = propH('ledger', w), a = turn * Math.PI, k = Math.cos(a), lift = Math.sin(a)
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={h * .49} rx={w * .5} ry={h * .035} fill="#1a1008" opacity=".34" />
    {turn <= 0 ? <><Prop name="ledger" x={0} y={0} w={w} anchor="center" />{left}{right}</> : <>
      <Clip x={-w / 2 - 4} y={-h / 2} w={w / 2 + 4 + 14 * lift} h={h}><Prop name="ledger" x={0} y={0} w={w} anchor="center" /></Clip>{k > -.94 && left}
      <g transform={`matrix(${k} ${-lift * .16} 0 1 0 ${-lift * h * .02})`}>
        {k > 0 ? <><Clip x={0} y={-h / 2} w={w / 2 + 4} h={h}><Prop name="ledger" x={0} y={0} w={w} anchor="center" /></Clip>{right}<rect x={0} y={-h * .47} width={w * .47} height={h * .93} fill="#3a2410" opacity={lift * .34} /></>
          : <><path d={`M0 ${-h * .485}H${w * .485}Q${w * .498} ${-h * .485} ${w * .498} ${-h * .46}V${h * .47}Q${w * .498} ${h * .495} ${w * .485} ${h * .495}H0Z`} fill="#2f6675" stroke="#1b3d47" strokeWidth={w * .005} /><path d={`M${w * .02} ${-h * .455}H${w * .47}V${h * .465}H${w * .02}`} fill="none" stroke="#c99a4c" strokeWidth={w * .0035} />
            <g transform={`translate(${w * .39} ${-h * .22}) scale(-1 1)`}><rect x={-w * .045} y={-h * .17} width={w * .09} height={h * .36} fill="#f0e0b8" stroke="#7a5a30" strokeWidth={w * .003} /><T x={0} y={-h * .02} size={w * .06}>总</T><T x={0} y={h * .115} size={w * .06}>账</T></g>
            <rect x={0} y={-h * .485} width={w * .498} height={h * .98} fill="#0b2233" opacity={lift * .3} /></>}</g></>}
  </g>
}
/** 「甲 欠 乙 若干」。side 决定写在哪一页：右页和左页隔着书脊对称，所以同一方墨印过去，次序正好反过来。mirror 1 是刚印上去的反字，0 是正字 */
function Owes({ side, w, who, n, ink = 1, mirror = 0, color = C.mo, o = 1, unit = true, hot = 0 }: { side: 'L' | 'R'; w: number; who: string; n: ReactNode; ink?: number; mirror?: number; color?: string; o?: number; unit?: boolean; hot?: number }) {
  const s = w * .07, d = side === 'L' ? -1 : 1, flip = 1 - 2 * mirror, at = (i: number) => clamp(ink * 5 - i)
  const word = (t: string, px: number, py: number, size: number, i: number, col = color) => <g key={i} opacity={at(i)} transform={`translate(${px * d} ${py}) scale(${Math.abs(flip) < .05 ? .05 : flip} 1)`}><T x={0} y={size * .36} size={size} color={col}>{t}</T></g>
  return <g opacity={o}>{word(who, w * .345, -w * .12, s, 0)}{word('欠', w * .232, -w * .12, s * 1.05, 1, C.zhusha)}{word('钱庄', w * .119, -w * .12, s, 2)}
    <g opacity={clamp(ink * 5 - 3)} transform={`translate(${w * .232 * d} ${w * .05}) scale(${Math.abs(flip) < .05 ? .05 : flip} 1)`}><T x={0} y={w * .045} size={w * .125 * (1 + .1 * hot)} color={hot > .5 ? C.zhusha : color}>{n}{unit && <tspan fontSize={w * .045}> 元</tspan>}</T></g></g>
}
/** 毛笔，笔尖在 (x,y) */
const Brush = ({ x, y, h = 300, rot = 24, o = 1 }: { x: number; y: number; h?: number; rot?: number; o?: number }) => <g opacity={o} transform={`translate(${x} ${y}) rotate(${rot}) scale(${h / 300})`}>
  <path d="M0 0C-5 -16 -13 -30 -11 -56L11 -56C13 -30 5 -16 0 0Z" fill="#20160f" /><path d="M-11 -56H11L9 -78H-9Z" fill="#b8862f" /><path d="M-8 -78H8L6 -292Q0 -300 -6 -292Z" fill="#7b3f22" stroke="#40200f" strokeWidth="2" /><path d="M-3 -84L-2.5 -284" stroke="#c98a55" strokeWidth="2.4" opacity=".7" /></g>

/** 一块湿抹布 */
const Rag = ({ x, y, rot }: { x: number; y: number; rot: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><path d="M-128 -58C-96 -92 -60 -70 -28 -96C8 -112 52 -84 92 -92C128 -76 112 -40 138 -14C150 22 112 42 104 76C64 104 34 76 -4 100C-44 112 -78 84 -118 88C-146 58 -118 28 -138 -4Z" fill="#33566b" stroke="#16303f" strokeWidth="5" />
  <path d="M-104 -30C-62 -66 -20 -30 26 -58S92 -52 108 -34M-116 24C-70 -8 -34 30 10 2S82 18 112 8M-92 66C-50 36 -10 68 32 44S78 60 92 52" fill="none" stroke="#7fa3b0" strokeWidth="7" strokeLinecap="round" opacity=".75" /></g>

/* —— 抽屉 —— 一户一只，里面是他的存款 */
function Drawer({ x, y, w, h, open = 0, n, name, glow = 0 }: { x: number; y: number; w: number; h: number; open?: number; n?: string; name?: string; glow?: number }) {
  const d = name ? h * .34 * open : 0, cut = (name ? .26 : .46) * h * open
  return <g><rect x={x} y={y} width={w} height={h} fill="#2b140c" stroke="#1b0c07" strokeWidth={h * .03} />
    {open > .25 && !name && <Prop name="coin-flat" x={x + w / 2} y={y + h * .5} w={w * .5} o={clamp(open * 2 - .5)} />}
    <g transform={`translate(0 ${d})`}><rect x={x + w * .03} y={y + h * .05 + cut} width={w * .94} height={h * .9 - cut} fill={glow > 0 ? '#9a5a2a' : '#6b3420'} stroke="#c99a4c" strokeWidth={Math.max(1.4, h * .028)} />
      {name ? <T x={x + w / 2} y={y + h * .535} size={h * .2} color="#f3dfa8">{name}</T> : null}
      {n ? <T x={x + w / 2} y={y + h * (name ? .82 : .84)} size={h * (name ? .24 : .36)} color="#ffe9b0">{n}</T> : <circle cx={x + w / 2} cy={y + h * .55} r={h * .1} fill="none" stroke="#e0b45c" strokeWidth={h * .045} />}</g></g>
}
/** 一百只抽屉。sweep 0..1 是查到第几只 */
function Wall({ x, y, cols, s, sweep = 0 }: { x: number; y: number; cols: number; s: number; sweep?: number }) {
  const rows = HOMES / cols
  return <g><path d={`M${x - 22} ${y - 26}H${x + cols * s + 22}V${y + rows * s * .86 + 20}H${x - 22}Z`} fill="#4a2214" stroke="#c99a4c" strokeWidth="5" /><path d={`M${x - 36} ${y - 26}h${cols * s + 72}v-20h${-cols * s - 72}Z`} fill="#5d2d1a" stroke="#c99a4c" strokeWidth="3" />
    {Array.from({ length: HOMES }, (_, i) => { const col = i % cols, row = Math.floor(i / cols), k = clamp(sweep * (HOMES + 8) - i, 0, 8) / 8
      return <Drawer key={i} x={x + col * s} y={y + row * s * .86} w={s * .96} h={s * .82} open={k > 0 ? E.out(clamp(k * 2)) : 0} n={k > .35 ? `${EACH}` : undefined} glow={k > 0 && k < 1 ? 1 : 0} /> })}</g>
}
/** 银箱，里面的现银按 5 摞摆 */
function Vault({ x, y, w, n }: { x: number; y: number; w: number; n: number }) {
  const h = propH('chest', w)
  return <g><Prop name="chest" x={x} y={y} w={w} shadow />{Array.from({ length: 5 }, (_, i) => <Stack key={i} x={x + (i - 2) * w * .235} y={y + h * .34} n={clamp(n - i * 3, 0, 3)} w={w * .22} seed={i + 2} shadow={i < 5} />)}</g>
}
/** 从 a 飞到 b 的一枚钱 */
function Hop({ a, b, k, w = 70, high = 150, i = 0 }: { a: [number, number]; b: [number, number]; k: number; w?: number; high?: number; i?: number }) {
  const q = E.io(clamp(k)); return <Prop name={q <= 0 || q >= 1 ? 'coin-flat' : 'coin'} anchor={q <= 0 || q >= 1 ? 'base' : 'center'} x={lerp(a[0], b[0], q)} y={lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * high} w={w} rot={q > 0 && q < 1 ? q * 360 * (i % 2 ? 1 : -1) : 0} />
}
const Jars = ({ n, x, y, h = 150, cols = 5, sour = 0, c }: { n: number; x: number; y: number; h?: number; cols?: number; sour?: number; c: FrameCtx }) => <g>{Array.from({ length: Math.ceil(n) }, (_, i) => { const row = Math.floor(i / cols), k = clamp(n - i), px = x + (i % cols) * h * .72 + (row % 2) * h * .36, py = y - row * h * .52
  return { row, el: <g key={i} opacity={k}><g transform={`translate(${px} ${py - (1 - k) * 60})`}><Prop name="jar" x={0} y={0} h={h} shadow={row === 0} /><path d={`M${-h * .17} ${-h * .985}Q0 ${-h * 1.06} ${h * .17} ${-h * .985}L${h * .2} ${-h * .84}Q${h * .1} ${-h * .8} 0 ${-h * .83}T${-h * .2} ${-h * .84}Z`} fill="#b5342a" stroke="#5c1710" strokeWidth={h * .012} /><path d={`M${-h * .19} ${-h * .88}Q0 ${-h * .84} ${h * .19} ${-h * .88}`} stroke="#e0b45c" strokeWidth={h * .022} fill="none" /><rect x={-h * .165} y={-h * .735} width={h * .33} height={h * .33} transform={`rotate(45 0 ${-h * .57})`} fill="#b5342a" stroke="#e0b45c" strokeWidth={h * .014} /><g data-loose=""><T x={0} y={-h * .485} size={h * .24} color="#f6e0a8">酒</T></g></g>
    {sour > 0 && [0, 1].map(j => { const u = (c.t * .4 + hash(i, j)) % 1; return <path key={j} d={`M${px + (j - .5) * 24} ${py - h - 6 - u * 90}q${16 * Math.sin(u * 9 + i)} -16 0 -34t0 -34`} fill="none" stroke="#7f9a3a" strokeWidth="7" strokeLinecap="round" opacity={sour * Math.sin(u * Math.PI) * .75} /> })}</g> } }).sort((a, b) => b.row - a.row).map(q => q.el)}</g>

const total = (c: FrameCtx) => SAVED + LEND + wine(c)

const film: Film = {
  id: 'money-creation', title: '凭空三千', music: 'xing',
  logline: '钱婆婆借出去三千块，胡三上门抓贼。查遍全城，没有一个人丢钱。',
  poster: { beat: 'storm', t: 2.4 },
  beats: [
    {
      kind: 'shot', id: 'storm', enter: 'cut', cues: [{ at: .1, sfx: 'wood', gain: .7 }, { at: { line: 1, dt: 0 }, sfx: 'pluck', gain: .4 }],
      lines: [
        { who: 'husan', text: '抓贼啊！你借给阿满三千块，那里头有我的钱！', style: 'bursting in, indignant' },
        { who: 'qianpo', text: '你在我这儿，一共存了一百。', style: 'flat, unimpressed' },
        { who: 'husan', text: '一百也是钱！', style: 'stung, defensive' },
      ],
      scene: c => <Cam c={c} path={[[0, 760, 450, 1.02], [c.at(1) - .1, 760, 450, 1.05], [c.at(1) + .7, 1060, 400, 1.5], [c.at(2) - .15, 1060, 400, 1.52], [c.at(2) + .25, 560, 400, 1.5]]}>
        <Backdrop set="bank" />
        <Actor c={c} who="qianpo" pose="weigh" x={1130} y={850} h={690} />
        <Actor c={c} who="husan" pose="hype" face="R" x={[[0, -260], [1.25, 500, E.out]]} y={858} h={690} tilt={[[0, 9], [1.2, 6], [1.6, 0]]} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'thief', auto: 'savers',
      lines: [{ who: 'narrator', text: '三千块是借出去了。你猜，从哪儿拿的？', style: 'playful, inviting a bet' }],
      prompt: '借给阿满的 3,000 元，是从哪儿来的？',
      options: [{ id: 'savers', text: '大伙儿的存款' }, { id: 'vault', text: '钱庄的银箱' }, { id: 'none', text: '哪儿也没拿' }],
      scene: c => { const v = String(c.vars.thief), hint = (k: string) => v === k ? 1 : 0, q = Math.sin(c.t * 2.4) * 8
        return <Cam c={c} path={[[0, 800, 440, 1.05], [2, 800, 440, 1]]}><Backdrop set="bank" soft={1} dim={.34} />
          <g opacity={v && !hint('savers') ? .45 : 1}><Wall x={95} y={150} cols={10} s={41} /><Tag x={300} y={575} size={38}>{`存款 ${n0(SAVED)}`}</Tag></g>
          <g opacity={v && !hint('vault') ? .45 : 1}><Vault x={1310} y={440} w={280} n={coins(CASH)} /><Tag x={1310} y={600} size={38}>{`现银 ${n0(CASH)}`}</Tag></g>
          {[-1, 0, 1].map(i => <Stack key={i} x={800 + i * 104} y={550} n={coins(LEND) / 3} w={100} seed={i + 4} />)}
          <T x={800} y={320 + q} size={150} color={C.zhusha} halo>？</T><Tag x={800} y={600} size={38}>借给阿满</Tag>
          {hint('savers') > 0 && <Arrow from={[540, 320]} to={[690, 430]} bend={-.2} w={16} />}{hint('vault') > 0 && <Arrow from={[1140, 320]} to={[925, 430]} bend={.2} w={16} />}{hint('none') > 0 && <Ring x={800} y={265} rx={96} ry={104} w={11} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'check', enter: 'cut', cues: vars => vars.thief === 'vault' ? [{ at: .3, sfx: 'wood' }, { at: 1, sfx: 'coins', gain: .5 }] : [{ at: .4, sfx: 'wood', gain: .5 }, { at: 1.1, sfx: 'wood', gain: .4 }, { at: 1.8, sfx: 'wood', gain: .3 }],
      lines: { by: 'thief', cases: {
        savers: [{ who: 'laozhou', text: '一百户，一户一百。挨个查了，一块没少。', style: 'brisk, reporting' }],
        vault: [{ who: 'laozhou', text: '银箱里现银一千五。数了两遍，一块没少。', style: 'brisk, reporting' }],
        none: [{ who: 'laozhou', text: '哟，你怎么知道？真是哪儿都没少。', style: 'surprised, impressed' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.thief), k = ramp(c.t, .3, c.dur - .9, E.lin), done = c.dur - .85
        return <Cam c={c} path={v === 'vault' ? [[0, 640, 420, 1.32], [c.dur * .7, 800, 450, 1]] : [[0, 330, 330, 2.6], [c.dur * .3, 420, 330, 2.5], [c.dur * .72, 800, 450, 1]]}>
          <Backdrop set="bank" soft={1} dim={.2} />
          {v === 'savers' && <><Wall x={95} y={250} cols={20} s={51} sweep={k} /><BigNum v={SAVED * clamp(k * 1.08)} x={600} y={168} size={104} unit="元" o={ramp(k, .5, .68)} /></>}
          {v === 'vault' && <><Vault x={690} y={520} w={430} n={coins(CASH) * k} /><BigNum v={CASH * k} x={270} y={360} size={110} unit="元" /></>}
          {v !== 'savers' && v !== 'vault' && <><Wall x={80} y={200} cols={10} s={50} sweep={k} /><Vault x={890} y={510} w={300} n={coins(CASH) * k} /><T x={330} y={138} size={56} halo>{n0(SAVED * clamp(k * 1.08))}</T><T x={890} y={138} size={56} halo>{n0(CASH * k)}</T></>}
          <Seal c={c} at={done} x={v === 'none' ? 330 : v === 'vault' ? 270 : 1010} y={v === 'none' ? 430 : v === 'vault' ? 540 : 620} text="没少" size={170} color={C.shilv} />{v === 'none' && <Seal c={c} at={done + .3} x={890} y={410} text="没少" size={170} color={C.shilv} rot={5} />}
          <Actor c={c} who="laozhou" pose={v === 'none' ? [[0, 'write'], [c.at(0, .5), 'laugh']] : 'write'} x={1370} y={1190} h={1050} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'extra', cues: [{ at: { line: 0, f: .62 }, sfx: 'gong', gain: .45 }],
      lines: [
        { who: 'laozhou', text: '可是全城的存款，昨天一万，今天一万三。', style: 'puzzled, then pointed' },
        { who: 'husan', text: '多出三千？那……是谁丢的？', style: 'baffled, voice rising' },
        { who: 'qianpo', text: '谁也没丢。', style: 'calm, savoring it' },
      ],
      scene: c => { const go = c.at(0, .5), k = ramp(c.t, go, go + 1), v = lerp(SAVED, SAVED + LEND, ramp(c.t, go + .5, go + 1.4))
        return <Cam c={c} path={[[0, 645, 368, 1.24], [go - .2, 655, 368, 1.24], [go + 1, 800, 450, 1], [c.dur, 820, 450, 1.03]]}><Backdrop set="bank" soft={.8} dim={.15} />
          <Wall x={90} y={215} cols={10} s={54} sweep={1} />
          <g opacity={k}><Drawer x={700} y={215 - (1 - k) * 60} w={330} h={290} open={k} name="满记" n={n0(LEND)} glow={1} />{[-1, 0, 1].map(i => <Stack key={i} x={865 + i * 88} y={338} n={coins(LEND) / 3 * k} w={84} seed={i + 4} shadow={false} />)}</g>
          <T x={150} y={106} size={48} halo anchor="start">全城的存款</T><BigNum v={v} x={655} y={118} size={120} unit="元" color={k > .5 ? C.zhusha : C.mo} />
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1) - .1, 'panic']]} x={[[0, 1560], [go, 1560], [go + 1.1, 1300, E.out]]} y={856} h={690} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'ink', enter: 'ink', pad: 1.1, cues: [{ at: { line: 1, f: .1 }, sfx: 'sweep', gain: .4 }, { at: { line: 2, f: .6 }, sfx: 'page' }, { at: { line: 2, f: .55, dt: .8 }, sfx: 'drum', gain: .5 }, { at: { line: 2, f: 1, dt: .15 }, sfx: 'page' }],
      lines: [
        { who: 'qianpo', text: '看好喽，就一笔。', style: 'beckoning, playful' },
        { who: 'qianpo', text: '这一页，她欠我三千。', style: 'reading aloud while writing' },
        { who: 'qianpo', text: '趁墨没干，合上。', style: 'unhurried, savoring, crisp diction', rest: .4 },
        { who: 'qianpo', text: '再翻开。这一页，我欠她三千。', style: 'a conjurer revealing the trick' },
      ],
      scene: c => {
        const W = 1130, write = ramp(c.t, c.at(1, .05), c.at(1, .95), E.lin), shut = ramp(c.t, c.at(2, .55), c.at(2, .55) + .85), open = ramp(c.t, c.at(3) - .1, c.at(3) + .85), printed = c.t > c.at(2, .55) + .85
        const mirror = 1 - ramp(c.t, c.at(3) + 1.55, c.at(3) + 2.15), tip = [lerp(-420, -60, (write * 5 % 1.67) / 1.67), write < .6 ? -110 : 80]
        return <Cam c={c} path={[[0, 640, 430, 1.12], [c.at(1), 480, 430, 1.22], [c.at(2) - .1, 660, 440, 1.04], [c.dur, 760, 445, 1.02]]}>
          <Backdrop set="study" soft={1} dim={.25} />
          <Book x={665} y={412} w={W} turn={shut - open} left={<Owes side="L" w={W} who="满记" n={n0(LEND)} ink={write} />}
            right={printed && <Owes side="R" w={W} who="满记" n={n0(LEND)} mirror={mirror} color={mirror > .5 ? '#5c4a38' : C.mo} />} />
          {write > 0 && write < 1 && <Brush x={665 + tip[0]} y={412 + tip[1] + Math.sin(c.t * 16) * 14} h={330} />}
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh'], [c.at(3), 'invite']]} x={1440} y={1210} h={1060} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'air', enter: 'cut', cues: [{ at: { line: 2, dt: 0 }, sfx: 'pluck' }],
      lines: [
        { who: 'narrator', text: '放贷就是这一笔。她欠的，和她能花的，同时写出来。', style: 'clear, quietly delighted' },
        { who: 'husan', text: '这……这不就是凭空写的？', style: 'spluttering' },
        { who: 'qianpo', text: '你今天，总算说对一句。', style: 'dry, amused' },
      ],
      scene: c => { const W = 760, a = ramp(c.t, c.at(0, .38), c.at(0, .5)), b = ramp(c.t, c.at(0, .56), c.at(0, .7))
        return <Cam c={c} path={[[0, 800, 420, 1.12], [c.at(1) - .2, 800, 430, 1], [c.at(2), 800, 430, 1], [c.at(2) + .8, 1010, 400, 1.2]]}>
          <Backdrop set="bank" soft={1} dim={.1} />
          <Book x={800} y={330} w={W} left={<Owes side="L" w={W} who="满记" n={n0(LEND)} />} right={<Owes side="R" w={W} who="满记" n={n0(LEND)} />} />
          <Tag x={622} y={522} size={42} color={C.zhusha} o={a}>借条</Tag><Tag x={978} y={522} size={42} color={C.shiqing} o={b}>存款</Tag>
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1) - .1, 'panic']]} face="R" x={250} y={1130} h={900} shadow={false} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(2) - .1, 'giggle']]} x={1370} y={1130} h={900} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'spend', enter: 'scroll', cues: [{ at: { line: 1, f: .05 }, sfx: 'coins' }],
      lines: [
        { who: 'aman', text: '竹子钱三千，劳驾，划给竹行！', style: 'breezy, businesslike' },
        { who: 'narrator', text: '钱花出去了，一块没少。换了个抽屉而已。', style: 'light' },
      ],
      scene: c => { const t0 = c.at(0, .7), N = coins(LEND), k = (i: number) => ramp(c.t, t0 + i * .055, t0 + i * .055 + .7, E.lin), gone = Array.from({ length: N }, (_, i) => k(i)).filter(q => q >= 1).length
        const seat = (i: number, X: number): [number, number] => [X + (i % 3 - 1) * 104, 430 - Math.floor(i / 3) * 100 * .105]
        return <Cam c={c} path={[[0, 760, 440, 1.08], [t0, 820, 450, 1]]}><Backdrop set="bank" soft={1} dim={.24} />
          <T x={655} y={110} size={48} halo>全城的存款</T><BigNum v={SAVED + LEND} x={1090} y={122} size={118} unit="元" />
          <Drawer x={440} y={300} w={400} h={330} open={1} name="满记" n={n0(gone >= N ? 0 : LEND - gone * 100)} glow={1} /><Drawer x={1020} y={300} w={400} h={330} open={1} name="竹行" n={n0(EACH + gone * 100)} glow={1} />
          {Array.from({ length: N }, (_, i) => N - 1 - i).reverse().map(j => { const i = N - 1 - j, q = k(i), a = seat(j, 640), b = seat(i, 1220); return q <= 0 ? <Prop key={j} name="coin-flat" x={a[0]} y={a[1]} w={100} /> : <Hop key={j} a={a} b={b} k={q} w={100} high={190} i={i} /> })}
          <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'proud']]} x={205} y={1010} h={850} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'greed', enter: 'cut', pad: .3, cues: [{ at: { line: 0, f: .55 }, sfx: 'wood', gain: .4 }],
      lines: [{ who: 'husan', text: '笔一动就有钱？快，给我也写一笔！我囤年酒去！', style: 'greedy, breathless' }],
      scene: c => <Cam c={c} path={[[0, 760, 400, 1.15], [c.dur, 700, 430, 1.02]]}><Backdrop set="market" soft={1} dim={.05} />
        <Jars c={c} n={1 + 9 * ramp(c.t, c.at(0, .3), c.at(0, .95), E.lin)} x={120} y={770} h={240} cols={5} />
        <Actor c={c} who="husan" pose="hype" x={1180} y={1230} h={1060} shadow={false} /></Cam>,
    },
    {
      kind: 'dial', id: 'husan', min: 0, max: 1000, step: 100, start: 300, auto: 300, show: '{} 元', bands: [{ max: 0, id: 'none' }, { max: OWN, id: 'dent' }, { max: 1000, id: 'broke' }],
      lines: [{ who: 'narrator', text: '你来当钱婆婆。给胡三，写多少？', style: 'handing over the brush' }],
      prompt: `给胡三写多少？钱庄自己的老本，只有 ${OWN} 元`,
      scene: c => { const v = wine(c), W = 800; return <Cam c={c} path={[[0, 800, 430, 1.05], [1.5, 800, 430, 1]]}><Backdrop set="study" soft={1} dim={.2} />
        <Jars c={c} n={v / 100} x={62} y={690} h={150} cols={4} />
        <Book x={840} y={330} w={W} left={<Owes side="L" w={W} who="胡三" n={n0(v)} o={v ? 1 : .25} />} right={<Owes side="R" w={W} who="胡三" n={n0(v)} o={v ? 1 : .25} />} />
        <Stack x={1420} y={600} n={coins(OWN)} w={150} /><Tag x={1420} y={660} size={38}>{`老本 ${OWN}`}</Tag>
        <Brush x={560 + v * .16} y={500 + sway2(c.t)} h={270} rot={-26} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'sour', enter: 'fan', cues: [{ at: { line: 0, dt: .1 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'husan', cases: {
        none: [{ who: 'husan', text: '哼，我找别人借！……哎哟，酒全酸成醋了！', style: 'huffy, then wailing' }],
        dent: [{ who: 'husan', text: '哎哟，酒全酸成醋了！钱……还不上了。', style: 'wailing, quick, then sheepish' }],
        broke: [{ who: 'husan', text: '哎哟，一院子酒，全酸成醋了！钱……还不上了。', style: 'wailing, quick, then sheepish' }],
      }, fallback: [] },
      scene: c => { const n = wine(c) ? wine(c) / 100 : 4; return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 780, 480, 1.14]]}><Backdrop set="market" />
        <Jars c={c} n={n} x={n > 5 ? 260 : 330} y={800} h={190} cols={5} sour={ramp(c.t, .4, 1.4)} />
        <Actor c={c} who="husan" pose={+c.vars.husan ? [[0, 'panic'], [c.at(0, .68), 'broke']] : [[0, 'smug'], [c.at(0, .45), 'panic']]} x={1150} y={852} h={640} />
        {[0, 1, 2].map(i => <T key={i} x={430 + i * 190} y={250 + (i % 2) * 70 - ramp(c.t, .5 + i * .4, 2.2 + i * .4) * 30} size={96 - i * 10} color="#6f8a2a" halo o={ramp(c.t, .5 + i * .4, .9 + i * .4)} rot={-10 + i * 9}>酸</T>)}
      </Cam> },
    },
    {
      kind: 'shot', id: 'hole', enter: 'cut', pad: .9, cues: vars => vars.husan === 0 ? [{ at: .4, sfx: 'pluck' }] : [{ at: 1.2, sfx: 'wood', gain: .8 }, ...Array.from({ length: Math.min(5, +vars.husan / 100) }, (_, i) => ({ at: 2.45 + i * .3, sfx: 'coin' as const, gain: .5 })), ...(+vars.husan > OWN ? [{ at: 3.9, sfx: 'gong' as const, gain: .6 }] : [])],
      lines: { by: 'husan', cases: {
        none: hole('写字不要钱，收不回来才要钱。这笔，我没写。', 'smug, tapping the empty page'),
        dent: hole('写字不要钱，收不回来才要钱。这个坑，拿我的老本填。', 'grim, matter-of-fact'),
        broke: hole('坑比我的老本还深！胡三，你那院子归我了。', 'furious, cold'),
      }, fallback: [] },
      scene: c => {
        const L = wine(c), own = coins(OWN), fill = Math.min(coins(L), own), sx = 490, sy = 812, sh = 500, off = ramp(c.t, .7, 1.4, E.in), t = (i: number) => ramp(c.t, 1.9 + i * .3, 2.5 + i * .3, E.lin)
        const flying = Array.from({ length: fill }, (_, i) => t(i)), put = flying.filter(q => q >= 1).length, rest = own - flying.filter(q => q > 0).length, l = L * (1 - ramp(c.t, 1.15, 1.7)) + put * 100
        // 天平自己按重量歪；盘子的位置照着同一个角度算，飞过去的钱才落得准
        const q = L ? clamp((L - l) / (L + l), -1, 1) * Math.PI / 12 : 0, arm = sh * 1.5 * .487, pan: [number, number] = [sx - Math.cos(q) * arm, sy - sh * .965 - Math.sin(q) * arm + sh * .62 * .9 + 14]
        return <Cam c={c} path={[[0, 420, 520, 1.3], [1.3, 640, 460, 1.06], [c.dur, 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.16} />
          <Scale x={sx} y={sy} h={sh} l={L ? l : 1} r={L || 1}
            left={<>{L > 0 && <g transform={`translate(${-off * 190} ${off * off * 420}) rotate(${-off * 70})`} opacity={1 - ramp(off, .8, 1)}><Slip x={0} y={-108} h={220} cols={[{ text: '借条', color: C.zhusha }, '胡三']} size={44} top={.2} /></g>}{put > 0 && <Stack x={0} y={6} n={put} w={92} shadow={false} />}</>}
            right={L > 0 && <Stack x={0} y={6} n={L / 100} w={92} seed={3} shadow={false} />} />
          <Tag x={sx - arm} y={238} size={38}>{L ? '胡三欠我的' : '没写，不欠'}</Tag><Tag x={sx + arm} y={238} size={38}>{L ? `我欠酒家的 ${L}` : '没写，不欠'}</Tag>
          <Stack x={1110} y={790} n={rest} w={120} /><Tag x={1110} y={630} size={38} color={L >= OWN && rest === 0 ? C.zhusha : C.mo}>{`老本 ${OWN - put * 100}`}</Tag>
          {flying.map((k, i) => k > 0 && k < 1 && <Hop key={i} a={[1110, 750]} b={[pan[0], pan[1]]} k={k} w={92} high={300} i={i} />)}
          {L > OWN && <T x={sx - arm} y={760} size={58} color={C.zhusha} halo o={ramp(c.t, 3.9, 4.2)}>{`还差 ${L - OWN}`}</T>}
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [1.8, L ? 'stern' : 'giggle']]} x={1440} y={1130} h={930} shadow={false} />
        </Cam> },
    },
    {
      kind: 'choose', id: 'where', auto: 'box', lead: .5,
      lines: [
        { who: 'aman', text: '伞卖得好！从我账上划五百，先还您！', style: 'cheerful, proud' },
        { who: 'narrator', text: '这五百块，接下来去哪儿？', style: 'playful, inviting a bet' },
      ],
      prompt: '阿满还了 500 元，这 500 元去哪儿了？',
      options: [{ id: 'box', text: '进了银箱' }, { id: 'split', text: '分给存钱的人' }, { id: 'gone', text: '没了' }],
      scene: c => { const v = String(c.vars.where), up = Math.sin(c.t * 2) * 8, k = ramp(c.t, .5, 1.2, E.out); return <Cam c={c} path={[[0, 800, 440, 1.03]]}><Backdrop set="bank" />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'think']]} x={300} y={862} h={700} /><Actor c={c} who="qianpo" pose="weigh" x={1330} y={862} h={700} />
        <g opacity={v === 'gone' ? .3 : 1}>{Array.from({ length: coins(BACK) }, (_, i) => <Prop key={i} name="coin" anchor="center" x={800 + (i - 2) * 92 * k} y={330 + up + Math.abs(i - 2) * 16} w={84} />)}</g>
        <BigNum v={BACK} x={800} y={236} size={100} unit="元" />
        <Vault x={960} y={655} w={190} n={coins(CASH)} />{v === 'box' && <Arrow from={[860, 400]} to={[950, 520]} bend={-.2} w={15} />}
        <Wall x={560} y={505} cols={10} s={20} />{v === 'split' && <Arrow from={[750, 400]} to={[660, 455]} bend={.2} w={15} />}
        {v === 'gone' && <T x={800} y={420} size={130} halo color={C.zhusha}>？</T>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'wipe', enter: 'ink', pad: .9, cues: [{ at: { line: 1, f: .3 }, sfx: 'water', gain: .6 }, { at: { line: 1, f: .95 }, sfx: 'drop' }],
      lines: { by: 'where', cases: {
        box: wipe('银箱？还是一千五，一块没多。'), split: wipe('大伙儿的抽屉，一块没多。'), gone: wipe('嗯，这回你看懂了。'),
      }, fallback: [] },
      scene: c => {
        const W = 1130, k = ramp(c.t, c.at(1, .25), c.at(1, .85)), D = total(c), x = 665, y = 412, cx = lerp(-W * .4, W * .42, k), wet = clamp(k * 1.4), left = ramp(k, .12, .36), right = ramp(k, .62, .9)
        return <Cam c={c} path={[[0, 700, 440, 1.1], [c.at(1), 700, 440, 1.03], [c.dur, 760, 445, 1.02]]}><Backdrop set="study" soft={1} dim={.25} />
          <Book x={x} y={y} w={W} left={<Owes side="L" w={W} who="满记" n={n0(LEND - BACK * left)} hot={left * (1 - left) * 4} />} right={<Owes side="R" w={W} who="大伙" n={n0(D - BACK * right)} hot={right * (1 - right) * 4} />} />
          {wet > 0 && <g style={{ mixBlendMode: 'multiply' }}>{[-.3, -.17, .17, .32].map((q, i) => { const s = clamp((cx / W - q) * 6 + .4), f = 1 - ramp(c.t, c.at(1, .85), c.dur, E.lin) * .7; return s > 0 && <ellipse key={i} cx={x + q * W} cy={y + 175 + (i % 2) * 20} rx={W * .1 * s} ry={34 * s} fill="#4a4038" opacity={.3 * f} style={{ filter: 'blur(9px)' }} /> })}</g>}
          {k > 0 && k < 1 && <Rag x={x + cx} y={y + 40 + Math.sin(k * 26) * 46} rot={Math.sin(k * 26) * 16} />}
          <T x={x - W * .232} y={y + 250} size={60} color={C.shilv} halo o={ramp(k, .3, .5)}>{`− ${BACK}`}</T><T x={x + W * .232} y={y + 250} size={60} color={C.shilv} halo o={ramp(k, .84, 1)}>{`− ${BACK}`}</T>
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh']]} x={1440} y={1210} h={1060} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.2, cues: [{ at: { line: 1, dt: 0 }, sfx: 'drop' }, { at: { line: 3, f: 1, dt: .3 }, sfx: 'gong', gain: .4 }],
      lines: [
        { who: 'husan', text: '五百块呢？谁捡走了？', style: 'searching around, suspicious' },
        { who: 'qianpo', text: '没了。写出来的，擦掉了。', style: 'simple, final', rest: .5 },
        { who: 'husan', text: '等等……那我存的一百，也只是你写的几个字？', style: 'dawning horror', rest: .7 },
        { who: 'qianpo', text: '小点声。', style: 'low, urgent' },
      ],
      scene: c => { const a = c.at(2), b = c.at(3), head = spot('qianpo', 'invite', 'head', { x: 1150, y: 858, h: 690 })
        return <Cam c={c} path={[[0, 800, 520, 1.1], [c.at(1), 800, 470, 1.05], [a, 800, 470, 1.05], [b - .3, 860, 420, 1.2], [b + .5, head[0] - 60, head[1] + 60, 2]]}>
          <Backdrop set="bank" dim={.32 * ramp(c.t, a, b + .4)} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [b - .1, 'giggle']]} x={1150} y={858} h={690} />
          <Actor c={c} who="husan" pose={[[0, 'hype'], [a, 'panic']]} face={[[0, 'L'], [1.4, 'R']]} x={[[0, 900], [1.2, 640], [c.at(1), 640], [a - .2, 560]]} y={866} h={690} tilt={[[0, 0], [.6, 12], [c.at(1), 10], [a, 0]]} />
        </Cam> },
    },
  ],
}
function hole(text: string, style: string): Line[] { return [{ who: 'qianpo', text, style }] }
function wipe(text: string): Line[] { return [{ who: 'qianpo', text }, { who: 'narrator', text: '她欠的，少了五百。全城的存款，也少了五百。两边一块儿擦掉。', style: 'gentle, matter-of-fact' }] }
const sway2 = (t: number) => Math.sin(t * 3) * 6
export default film

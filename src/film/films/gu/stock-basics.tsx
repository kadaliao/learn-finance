import { useId } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Pile, Prop, Ring, T, Tag, clamp, fmt, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 单位万元，和课文面馆同比例（值 100 欠 70）：铺子值 10 万，欠 7 万
const V0 = 10, OWE = [1, 1, 5], NAMES = ['工钱', '税钱', '借款'], D = OWE.reduce((a, b) => a + b, 0), CUT = .1
/** 值 v 万时，四只碗各盛多少：前三只到线为止，最后一只是剩下的 */
function pour(v: number) { let left = v; const got = OWE.map(o => { const q = clamp(left, 0, o); left -= q; return q }); return [...got, left] }
const rest = (v: number) => Math.max(v - D, 0), mine = (v: number) => rest(v) * CUT * 1e4
const LOW = 5, HIGH = 30

/* —— 桌、碗、桶 —— */
const TOP = 640, U = 24 // 一万元的粥有多高（所有碗一把尺子）
function Table() {
  return <g><path d="M-500 602H2200V668H-500Z" fill="#9a6a3c" /><path d="M-500 602H2200" stroke="#c79a5e" strokeWidth="5" /><path d="M-500 668H2200V960H-500Z" fill="#54301a" /><path d="M-500 668H2200" stroke="#2c140b" strokeWidth="7" />
    <g stroke="#6f4425" strokeWidth="3" fill="none" opacity=".8"><path d="M-500 620q400 8 840 0t1700 4M-500 642q300 -8 700 0t1800 -4" /><path d="M-500 760q500 10 900 -4t1700 4" opacity=".5" /></g></g>
}
/** 直筒碗的剖面。n 是盛了多少万，line 是画在碗上的线；没有 line 就是末座的碗。满了从两边溢出来 */
function Bowl({ c, x, w = 190, h = 156, n, line, lit = 0 }: { c: FrameCtx; x: number; w?: number; h?: number; n: number; line?: number; lit?: number }) {
  const id = useId(), y = TOP, l = x - w / 2, r = x + w / 2, over = Math.max(0, n * U - (h - 10)), lv = Math.min(n * U, h - 4), k = clamp(over / 300), top = y - 10 - lv
  const body = `M${l} ${y - h}L${l + 12} ${y - 26}Q${l + 16} ${y - 4} ${l + 44} ${y - 2}H${r - 44}Q${r - 16} ${y - 4} ${r - 12} ${y - 26}L${r} ${y - h}Z`
  const wall = `M${l} ${y - h}L${l + 12} ${y - 26}Q${l + 16} ${y - 4} ${l + 44} ${y - 2}H${r - 44}Q${r - 16} ${y - 4} ${r - 12} ${y - 26}L${r} ${y - h}`
  const wave = Array.from({ length: 13 }, (_, i) => `${l + w * i / 12} ${(top + Math.sin(i * 1.1 + c.t * 2.4) * 2.4 - (over > 0 ? Math.sin(i / 12 * Math.PI) * (10 + 34 * k) : 0)).toFixed(1)}`).join('L')
  return <g>
    <ellipse cx={x} cy={y + 4} rx={w * .5} ry="13" fill="#1a0d06" opacity=".45" />
    <clipPath id={id}><path d={over > 0 ? `M${l} ${y - h - 80}H${r}V${y - h}L${r - 12} ${y}H${l + 12}L${l} ${y - h}Z` : body} /></clipPath>
    <path d={`M${x - w * .24} ${y - 4}h${w * .48}l-6 16h${-w * .48 + 12}Z`} fill="#dfe8e4" stroke={C.touqing} strokeWidth="3" /><path d={body} fill="#4b3322" /><path d={`M${l} ${y - h}H${r}L${r - 3} ${y - h + 22}H${l + 3}Z`} fill="#2e1d12" opacity=".6" />
    <g clipPath={`url(#${id})`}>{n > .01 && <><path d={`M${wave}L${r} ${y}H${l}Z`} fill="#f3ead2" /><path d={`M${wave}`} fill="none" stroke="#fffaf0" strokeWidth="6" />{[.25, .55, .8].map((q, i) => lv > 30 + i * 14 && <ellipse key={i} cx={l + w * q} cy={top + 18 + i * 12} rx="9" ry="4" fill="#dccfa8" />)}</>}</g>
    <path d={wall} fill="none" stroke={C.touqing} strokeWidth="23" strokeLinejoin="round" /><path d={wall} fill="none" stroke="#eef2ea" strokeWidth="17" strokeLinejoin="round" /><path d={wall} fill="none" stroke={C.shiqing} strokeWidth="6" strokeDasharray="3 15" strokeLinecap="round" /><path d={`M${l - 12} ${y - h}h22M${r - 10} ${y - h}h22`} stroke={C.shiqing} strokeWidth="9" strokeLinecap="round" />
    {over > 0 && [-1, 1].map(s => <path key={s} d={`M${x + s * (w / 2 - 14)} ${y - h - 6}q${s * 26} 4 ${s * 28} 50V${y + 8}q${s * 6} 16 ${s * (30 + 60 * k)} 18h${-s * (60 + 60 * k)}Z`} fill="#f3ead2" stroke="#dccfa8" strokeWidth="2" opacity={clamp(k * 6)} />)}
    {line !== undefined && <><path d={`M${l - 16} ${y - 10 - line * U}H${r + 16}`} stroke={C.zhusha} strokeWidth="8" strokeLinecap="round" /></>}
    {lit > 0 && <Ring x={x} y={y - h * .5} rx={w * .72} ry={h * .74} p={lit} w={9} />}
    {n > .05 && <g fill="none" stroke="#fffaf0" strokeWidth="5" strokeLinecap="round" opacity=".5">{[-34, 6, 42].map((d, i) => { const q = (c.t * .4 + i * .33) % 1; return <path key={i} d={`M${x + d} ${y - h - 14 - q * 50}q${10} -14 0 -28t0 -26`} opacity={Math.sin(q * Math.PI)} /> })}</g>}
  </g>
}
/** 一口大锅：n 万的粥。截面积和碗用同一把尺子 */
function Pot({ x, w = 330, n }: { x: number; w?: number; n: number }) {
  const id = useId(), y = TOP, h = 196, l = x - w / 2, r = x + w / 2, lv = n * U * 190 / w, body = `M${l} ${y - h}C${l - 4} ${y - 60} ${l + 40} ${y} ${x} ${y}S${r + 4} ${y - 60} ${r} ${y - h}Z`
  return <g><clipPath id={id}><path d={body} /></clipPath><path d={body} fill="#23150e" /><g clipPath={`url(#${id})`}>{n > .02 && <rect x={l} y={y - 12 - lv} width={w} height={lv + 20} fill="#f3ead2" />}{n > .02 && <path d={`M${l} ${y - 12 - lv}H${r}`} stroke="#fffaf0" strokeWidth="6" />}</g>
    <path d={body} fill="none" stroke="#3b2a22" strokeWidth="18" strokeLinejoin="round" /><path d={body} fill="none" stroke="#a98254" strokeWidth="3" /><path d={`M${l - 26} ${y - h}H${r + 26}`} stroke="#3b2a22" strokeWidth="20" strokeLinecap="round" /></g>
}
/** 从 a 到碗里的一股粥 */
const Stream = ({ x, on, to = TOP - 30, y = 330 }: { x: number; on: boolean; to?: number; y?: number }) => on ? <g><path d={`M${x} ${y}V${to}`} stroke="#f3ead2" strokeWidth="18" strokeLinecap="round" /><path d={`M${x - 4} ${y}V${to}`} stroke="#fffaf0" strokeWidth="5" strokeDasharray="60 30" />
  <g transform={`translate(${x} ${y}) rotate(-28)`}><path d="M70 -22L250 -96" stroke="#5a3318" strokeWidth="26" strokeLinecap="round" /><path d="M70 -22L250 -96" stroke="#a9743b" strokeWidth="18" strokeLinecap="round" /><path d="M-22 -46H100C98 20 66 40 40 40S-14 20 -22 -46Z" fill="#a9743b" stroke="#5a3318" strokeWidth="5" /><ellipse cx="39" cy="-46" rx="61" ry="13" fill="#f3ead2" stroke="#5a3318" strokeWidth="5" /></g></g> : null
function Bucket({ x, y, w = 260 }: { x: number; y: number; w?: number }) {
  const h = w * .92, l = x - w / 2, r = x + w / 2, k = w * .07
  return <g><ellipse cx={x} cy={y} rx={w * .5} ry={w * .07} fill="#1a0d06" opacity=".4" /><path d={`M${l + 6} ${y - h}C${l + 10} ${y - h * 1.7} ${r - 10} ${y - h * 1.7} ${r - 6} ${y - h}`} fill="none" stroke="#6b4526" strokeWidth={w * .05} />
    <path d={`M${l} ${y - h}L${l + k} ${y}H${r - k}L${r} ${y - h}Z`} fill="#b07a42" stroke={C.zhe} strokeWidth="5" />{[.18, .36, .54, .72, .88].map(q => <path key={q} d={`M${l + w * q} ${y - h}L${l + k + (w - k * 2) * q} ${y}`} stroke="#7c5029" strokeWidth="4" />)}
    {[.22, .74].map(q => <path key={q} d={`M${l + k * q} ${y - h * (1 - q)}Q${x} ${y - h * (1 - q) + 20} ${r - k * q} ${y - h * (1 - q)}`} fill="none" stroke={C.touqing} strokeWidth={w * .05} />)}
    <ellipse cx={x} cy={y - h} rx={w / 2} ry={w * .09} fill="#3f2715" stroke={C.zhe} strokeWidth="5" /></g>
}
const wan = (n: number) => `${fmt(n, n % 1 ? 1 : 0)} 万`
/** 四只碗和它们的名签 */
const XS = [250, 520, 790, 1200]
function Bowls({ c, v, xs = XS, w = 190, names = 1, lit = 0, sum = true }: { c: FrameCtx; v: number; xs?: number[]; w?: number; names?: number; lit?: number; sum?: boolean }) {
  const q = pour(v)
  return <g>{q.map((n, i) => <g key={i}><Bowl c={c} x={xs[i]} w={i === 3 ? w * 1.0 : w} n={n} line={OWE[i]} lit={i === 3 ? lit : 0} />
    {names > 0 && <g opacity={names}><Tag x={xs[i]} y={702} size={34}>{i < 3 ? `${NAMES[i]} ${OWE[i]} 万` : sum ? `末座 ${wan(n)}` : '末座'}</Tag></g>}</g>)}</g>
}
const Room = ({ soft = .85, dim = .12 }: { soft?: number; dim?: number }) => <Backdrop set="shop" soft={soft} dim={dim} />

const seat = (first: string): Line[] => [
  { who: 'laozhou', text: first },
  { who: 'laozhou', text: '铺子全部家当，值十万。就当是这锅粥。' },
]
const film: Film = {
  id: 'stock-basics', title: '末座', music: 'xing',
  logline: '胡三买下满记一成的股，第二天就扛着麻袋上门搬伞。',
  poster: { beat: 'ladle', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .55 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'husan', text: '让一让！满记有一成是我的！这面墙的伞，我搬一成！', style: 'barging in, gleeful' },
        { who: 'aman', text: '哎！放下！', style: 'alarmed, sharp' },
        { who: 'laozhou', text: '先别搬。坐下，喝碗粥。', style: 'unruffled' },
      ],
      scene: c => { const x = track(c.t, [[0, 1500], [1.6, 1010, E.out]]), run = c.t > c.at(1) - .1; return <Cam c={c} path={[[0, 1000, 430, 1.25], [c.at(1), 1000, 430, 1.25], [c.at(2), 780, 450, 1.04], [c.dur, 780, 450, 1]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1) - .1, 'shock']]} x={[[0, 480], [c.at(1), 480], [c.at(1) + .5, 660, E.out]]} y={850} h={600} />
        <Prop name="sack" x={x + 210} y={850} w={210} shadow />{[-46, -14, 20, 50].map((d, i) => <Prop key={d} name="umbrella-shut" x={x + 210 + d} y={700} h={230} rot={d * .35} o={c.t > c.at(0, .3 + i * .12) ? 1 : 0} />)}<Prop name="sack" x={x + 210} y={850} w={210} />
        <Actor c={c} who="husan" pose={run ? 'smug' : 'hype'} x={x} y={850} h={600} />
        <Actor c={c} who="laozhou" face="R" pose="wait" x={[[0, -200], [c.at(2) - .5, -200], [c.at(2) + .3, 300, E.out]]} y={858} h={600} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'slice', enter: 'fade', auto: 'umb',
      lines: [{ who: 'narrator', text: '胡三掏钱买了满记一成的股。这一成，是什么的一成？' }],
      prompt: '一成的股，买到的是什么的一成？',
      options: [{ id: 'umb', text: '铺子里的伞' }, { id: 'cash', text: '抽屉里的钱' }, { id: 'left', text: '还完债剩下的' }],
      scene: c => { const v = String(c.vars.slice), O = (id: string) => v && v !== id ? .4 : 1; return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Room soft={1} dim={.3} />
        <Actor c={c} who="husan" face="R" pose="smug" x={300} y={1130} h={980} shadow={false} />
        <Fade c={c} from={c.at(0, .5)}><g opacity={O('umb')}>{[-60, 0, 60].map(d => <Prop key={d} name="umbrella-shut" x={700 + d} y={600} h={330} rot={d * .2} />)}</g></Fade>
        <Fade c={c} from={c.at(0, .62)}><g opacity={O('cash')}><Pile x={1000} y={600} n={30} w={92} per={8} cols={3} /></g></Fade>
        <Fade c={c} from={c.at(0, .74)}><g opacity={O('left')} transform="translate(0 -40)"><Bowl c={c} x={1320} w={210} n={0} /></g></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'pot', enter: 'scroll', cues: [{ at: { line: 1, f: .5 }, sfx: 'water', gain: .5 }], pad: 1.2,
      lines: { by: 'slice', cases: { umb: seat('伞是铺子的，不是他的。'), cash: seat('钱也是铺子的，不是他的。'), left: seat('懂行。可胡三不信，得摆给他看。') }, fallback: seat('摆给他看。') },
      scene: c => <Cam c={c} path={[[0, 560, 430, 1.5], [c.at(1, .3), 560, 430, 1.45], [c.dur, 800, 450, 1]]}><Room />
        <Actor c={c} who="laozhou" face="R" pose={[[0, 'wait'], [c.at(1), 'laugh']]} x={250} y={900} h={680} shadow={false} />
        <Actor c={c} who="aman" pose="doubt" x={620} y={900} h={680} shadow={false} /><Actor c={c} who="qianpo" pose="stern" x={950} y={900} h={680} shadow={false} /><Actor c={c} who="husan" pose="smug" x={1330} y={900} h={680} shadow={false} />
        <Table /><Pot x={250} n={V0 * ramp(c.t, c.at(1, .1), c.at(1, .6))} />
        {[590, 810, 1030, 1330].map((x, i) => <Bowl key={x} c={c} x={x} w={170} n={0} line={OWE[i]} />)}
        <Fade c={c} from={c.at(1, .5)}><T x={250} y={736} size={52} color="#f6e6c8">家当 10 万</T></Fade>
      </Cam>,
    },
    {
      kind: 'shot', id: 'ladle', enter: 'cut', cues: [{ at: { line: 0, f: .1 }, sfx: 'water', gain: .5 }, { at: { line: 2, f: .2 }, sfx: 'pluck', gain: .4 }], pad: 1.3,
      lines: [
        { who: 'laozhou', text: '工钱一万，税钱一万，盛到线为止。', read: '工钱一万，税钱一万，成到线为止。', style: 'counting out portions' },
        { who: 'qianpo', text: '欠我的五万，也到线。多了我不要，少了可不行。', style: 'firm, amused' },
        { who: 'husan', text: '我这碗，怎么没画线？', style: 'suspicious' },
      ],
      scene: c => { const v = track(c.t, [[c.at(0, .05), 0], [c.at(0, .25), 1], [c.at(0, .4), 1], [c.at(0, .6), 2], [c.at(1, .08), 2], [c.at(1, .5), 7]], E.lin), xs = [590, 810, 1030, 1330], on = (i: number) => { const a = [0, 1, 2][i], b = [1, 2, 7][i]; return v > a + .01 && v < b - .01 }
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 830, 450, 1.04], [c.at(2) - .1, 830, 450, 1.04], [c.at(2) + .5, 1100, 500, 1.34]]}><Room />
          <Actor c={c} who="laozhou" face="R" pose="abacus" x={250} y={900} h={680} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'invite']]} x={990} y={900} h={680} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(2) - .1, 'whisper']]} x={1400} y={900} h={680} shadow={false} />
          <Table />{xs.slice(0, 3).map((x, i) => <Stream key={x} x={x} on={on(i)} />)}<Pot x={250} n={V0 - v} /><Bowls c={c} v={v} xs={xs} w={170} names={ramp(c.t, 0, .4)} sum={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'last', enter: 'cut', cues: [{ at: { line: 1, f: .1 }, sfx: 'water', gain: .5 }, { at: { line: 2 }, sfx: 'coin', gain: .5 }], pad: 1.6,
      lines: [
        { who: 'laozhou', text: '没人答应过你多少。锅底剩下的，全归末座。', style: 'matter-of-fact' },
        { who: 'aman', text: '剩三万。九成是我的，我也坐末座。', style: 'good-humoured' },
        { who: 'husan', text: '那我的一成……三千？', style: 'doing the sum, deflated' },
      ],
      scene: c => { const v = D + (V0 - D) * ramp(c.t, c.at(0, .55), c.at(1, .1), E.lin), on = v > D + .01 && v < V0 - .01, k = ramp(c.t, c.at(2, .5), c.at(2, .5) + .4); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .8), 960, 450, 1.12], [c.dur, 960, 450, 1.12]]}><Room />
        <Actor c={c} who="laozhou" face="R" pose="abacus" x={420} y={900} h={680} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point']]} x={960} y={900} h={700} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(2) - .1, 'broke']]} x={1440} y={900} h={700} shadow={false} />
        <Table /><Stream x={1200} on={on} /><Bowls c={c} v={v} xs={[430, 640, 850, 1200]} w={170} />
        <Fade c={c} from={c.at(1, .05)} to={c.at(2) - .1}><T x={860} y={166} size={62} halo>10 − 7 = 剩 3 万</T></Fade>
        {k > 0 && <g opacity={k}><T x={860} y={120} size={44} halo>胡三那一成</T><BigNum v={mine(V0) * k} x={860} y={232} size={108} unit="元" /></g>}
      </Cam> },
    },
    {
      kind: 'dial', id: 'worth', enter: 'fade', min: 5, max: 30, step: 1, start: V0, auto: 24, show: '{} 万',
      lines: [{ who: 'narrator', text: '铺子值多少，你来拨。看哪几只碗在动。' }],
      prompt: '欠着 7 万。铺子的家当，能卖多少？',
      scene: c => { const v = +c.vars.worth; return <Cam c={c} path={[[0, 800, 450, 1]]}><Room soft={1} dim={.2} />
        <Table /><g transform="translate(0 -92)"><Table /><Bowls c={c} v={v} /></g>
        <T x={250} y={104} size={44} halo>铺子值</T><BigNum v={v} x={250} y={208} size={104} fmt={n => fmt(n, 0)} unit="万" />
        <T x={790} y={104} size={44} halo>前三只要</T><BigNum v={D} x={790} y={208} size={104} fmt={n => fmt(n, 0)} unit="万" />
        <T x={1200} y={104} size={44} halo>末座得</T><BigNum v={rest(v)} x={1200} y={208} size={104} fmt={n => fmt(n, 0)} unit="万" color={rest(v) ? C.shilv : C.zhusha} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'swap', enter: 'cut', cues: [{ at: { line: 0, f: .7 }, sfx: 'wood', gain: .5 }], pad: 1.5,
      lines: [
        { who: 'husan', text: '末座太悬！我要坐婆婆那个座！', style: 'panicky, demanding' },
        { who: 'qianpo', text: '行啊。往后铺子再旺，你也只有线上那么多。', style: 'sweetly dangerous' },
        { who: 'husan', text: '……我还是坐这儿吧。', style: 'backing down quickly' },
      ],
      scene: c => { const v = track(c.t, [[c.at(1, .3), V0], [c.at(1, .9), 14]]); return <Cam c={c} path={[[0, 930, 420, 1.35], [c.at(2), 930, 420, 1.35], [c.at(2) + .5, 1080, 430, 1.55]]}><Room />
        <Actor c={c} who="qianpo" face="R" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={640} y={900} h={700} shadow={false} />
        <Actor c={c} who="husan" pose={[[0, 'panic'], [c.at(1), 'whisper'], [c.at(2) - .1, 'smug']]} x={[[0, 1330], [c.at(0, .5), 1330], [c.at(0, .95), 960], [c.at(2) - .5, 960], [c.at(2) + .1, 1360, E.out]]} y={900} h={700} shadow={false} />
        <Table /><Bowls c={c} v={v} xs={[200, 400, 760, 1160]} w={190} names={0} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'fate', enter: 'fade', auto: 'low',
      lines: [
        { who: 'narrator', text: '前头的碗，到线就停。只有末座那只，可能空着，也可能装不下。' },
        { who: 'laozhou', text: '真到散伙那天，铺子卖了多少？', style: 'gravely' },
      ],
      prompt: '真散伙了，这间铺子卖了多少？',
      options: [{ id: 'low', text: '只卖了 5 万' }, { id: 'high', text: '卖了 30 万' }],
      scene: c => { const w = String(c.vars.fate), k = ramp(c.t, c.at(0, .42), c.at(0, .56)); return <Cam c={c} path={[[0, 1000, 470, 1.25], [c.at(1), 1000, 470, 1.25], [c.at(1) + .7, 800, 450, 1]]}><Room soft={1} dim={.3} />
        <Actor c={c} who="laozhou" face="R" pose="sigh" x={350} y={900} h={700} shadow={false} /><Actor c={c} who="husan" pose={w === 'low' ? 'panic' : w === 'high' ? 'hype' : 'whisper'} x={1420} y={900} h={700} shadow={false} />
        <Table />{[590, 780, 970].map((x, i) => <Bowl key={x} c={c} x={x} w={150} n={0} line={OWE[i]} />)}<Bowl c={c} x={1230} n={0} lit={k} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'split', enter: 'ink', pad: 1.9,
      cues: v => v.fate === 'low' ? [{ at: .3, sfx: 'water', gain: .5 }, { at: { line: 1 }, sfx: 'drum', gain: .7 }] : [{ at: .3, sfx: 'water', gain: .7 }, { at: { line: 1, f: .2 }, sfx: 'coins', gain: .6 }],
      lines: { by: 'fate', cases: {
        low: [
          { who: 'qianpo', text: '欠我五万，才收回三万。', style: 'displeased' },
          { who: 'husan', text: '还差两万……不会要我掏吧？', style: 'terrified' },
          { who: 'laozhou', text: '不用。本钱赔光，到此为止。这叫有限责任。', style: 'reassuring in a dry way' },
        ],
        high: [
          { who: 'qianpo', text: '我还是五万，一个子儿不多。', style: 'a little envious' },
          { who: 'husan', text: '哎哎，碗！碗不够大！', style: 'overjoyed panic' },
          { who: 'laozhou', text: '剩二十三万。你那一成，两万三。', style: 'dry' },
        ],
      }, fallback: [] },
      scene: c => { const low = c.vars.fate === 'low', V = low ? LOW : HIGH, v = V * ramp(c.t, .3, c.at(1, .1), E.lin), q = pour(v), xs = [330, 540, 760, 1200], on = q.map((n, i) => v < V - .01 && n > .01 && n < (OWE[i] ?? 99) - .01), k = ramp(c.t, c.at(2, .3), c.at(2, .3) + .5)
        return <Cam c={c} path={[[0, 760, 450, 1.05], [c.at(1), 760, 450, 1.05], [c.at(1) + .6, 960, 450, 1.12]]}><Room dim={low ? .3 : .05} />
          <Actor c={c} who="qianpo" face="R" pose={low ? 'stern' : 'weigh'} x={600} y={900} h={680} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2), low ? 'wait' : 'laugh']]} x={940} y={900} h={680} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(1) - .1, 'panic'], [c.at(2, .5), low ? 'broke' : 'hype']]} x={1440} y={900} h={700} shadow={false} />
          <Table />{xs.map((x, i) => <Stream key={x} x={x} on={on[i]} />)}<Bowls c={c} v={v} xs={xs} w={176} />
          {k > 0 && <g opacity={k}><T x={1110} y={130} size={44} halo>胡三那一成</T><BigNum v={mine(V) * k} x={1110} y={246} size={112} unit="元" color={low ? C.zhusha : C.shilv} /></g>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', cues: [{ at: { line: 0, f: 0, dt: -.2 }, sfx: 'wood', gain: .7 }], pad: 1.9,
      lines: [
        { who: 'husan', text: '伞，我不要了。', style: 'magnanimous' },
        { who: 'aman', text: '那你扛个桶来干什么？', style: 'puzzled' },
        { who: 'husan', text: '下回分粥，我用这个。', style: 'sly, very pleased' },
      ],
      scene: c => { const k = ramp(c.t, c.at(0) - .5, c.at(0) - .1, E.in); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(2), 800, 450, 1], [c.at(2) + .8, 960, 520, 1.3]]}><Backdrop set="shop" soft={.4} />
        <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(1), 'doubt']]} x={470} y={860} h={660} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(2) - .1, 'whisper']]} x={1270} y={860} h={660} />
        <g transform={`translate(0 ${-(1 - k) * 420}) rotate(${sway(c.t, .3, 3)} 930 850)`}><Bucket x={930} y={862} w={270} /></g>
      </Cam> },
    },
  ],
}
export default film

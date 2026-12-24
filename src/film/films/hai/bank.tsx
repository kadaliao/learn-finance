import { Actor, Backdrop, BigNum, C, Cam, E, Pile, Prop, Seal, Slip, Stack, T, Tag, clamp, fmt, hash, lerp, ramp, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Night, wave } from './_hai.tsx'

// 课文例题缩小一百万倍：放出去一万，收四厘；其中九千是别人的存款，付一厘八；柜上开销一百
const LEND = 10000, DEP = 9000, RL = .04, RD = .018, OPEX = 100, LOAN = 300
const IN = LEND * RL, OUT = DEP * RD, LEFT = IN - OUT - OPEX // 400，162，剩 138
const n0 = (v: number) => fmt(v, 0)

/* —— 长桥 —— 桥面是一块块只管一天的板，桥下是河 */
const N = 12, PW = 116, BY = 520
/** 一块桥板。word 写在板面上 */
function Plank({ x, y, w = PW, rot = 0, word = '明天取', fresh, o = 1, hot }: { x: number; y: number; w?: number; rot?: number; word?: string; fresh?: boolean; o?: number; hot?: boolean }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}><path d={`M${-w / 2 + 3} -16L${w / 2 - 3} -18V14L${-w / 2 + 3} 16Z`} fill={hot ? '#c98d5a' : fresh ? '#d9b578' : '#9a6a3c'} stroke={C.zhe} strokeWidth="4" /><path d={`M${-w / 2 + 10} -6H${w / 2 - 12}M${-w / 2 + 14} 8H${w / 2 - 10}`} stroke={C.zhe} strokeWidth="2" opacity=".35" />
    <g transform="translate(0 16)"><path d="M-26 0H26V122H-26Z" fill={hot ? '#f3d9c4' : '#ecdcb2'} stroke={C.zhe} strokeWidth="3" />{[...word].map((ch, i) => <T key={i} x={0} y={40 + i * 36} size={36} color={hot ? C.zhusha : C.mo}>{ch}</T>)}</g></g>
}
interface BridgeP { c: FrameCtx; gone?: number; /** 抽走的那块掉下去多少 */ fall?: number; /** 补上来的新板 0..1 */ patch?: number; patchWord?: string; walk?: number; flip?: (i: number) => number; night?: number; who?: boolean; hot?: boolean }
const PX = (i: number) => 162 + i * PW
function Bridge({ c, gone = -1, fall = 0, patch = 0, patchWord = '补上', walk = .2, flip, night = 0, who = true, hot }: BridgeP) {
  const sag = (x: number) => Math.sin(clamp((x - 100) / 1400) * Math.PI) * 26, wx = lerp(140, 1470, walk)
  return <><g transform="translate(0 -210)"><Backdrop set="river" soft={.3} depth={1} /></g><Night o={night} />
    <path d={`M${wave(-250, 1850, 682, c.t, 6)}V1200H-250Z`} fill="#1f5c69" opacity=".92" /><path d={`M${wave(-250, 1850, 682, c.t, 6)}`} fill="none" stroke={C.nijin} strokeWidth="4" opacity=".7" />
    {[0, 1].map(k => <g key={k}><path d={k ? 'M1545 496H1900V1000H1500L1518 620Z' : 'M55 496H-300V1000H100L82 620Z'} fill="#8a6a44" stroke={C.zhe} strokeWidth="5" /><path d={k ? 'M1530 486H1900v22H1526Z' : 'M70 486H-300v22H74Z'} fill="#c2ab7d" stroke={C.zhe} strokeWidth="3" /></g>)}
    {[330, 600, 870, 1140, 1400].map(x => <path key={x} d={`M${x} ${BY + sag(x)}V760`} stroke="#4a2c16" strokeWidth="13" />)}
    <path d={`M60 ${BY - 104}Q800 ${BY - 46} 1540 ${BY - 104}`} fill="none" stroke="#6b4320" strokeWidth="7" />{Array.from({ length: 8 }, (_, i) => 70 + i * 209).map(x => <path key={x} d={`M${x} ${BY - 100 + sag(x)}V${BY + sag(x)}`} stroke="#6b4320" strokeWidth="9" />)}
    {Array.from({ length: N }, (_, i) => { const x = PX(i), y = BY + sag(x), g = i === gone, f = g ? fall : 0, q = flip?.(i) ?? 0
      return <g key={i}>{(!g || f < 1) && <Plank x={x + (g ? f * 40 : 0)} y={y + E.in(f) * 520 + Math.sin(q * Math.PI) * -34} rot={f * 60} hot={g && hot} o={q > .3 && q < .5 ? .2 : 1} fresh={q >= .5} />}{g && patch > 0 && <Plank x={x} y={y - (1 - E.drop(patch)) * 220} word={patchWord} fresh o={clamp(patch * 4)} />}</g> })}
    {who && <Actor c={c} who="lu" pose="back" face="R" x={wx} y={BY + sag(wx) - 12 - Math.abs(Math.sin(walk * 90)) * 5} h={230} />}</>
}

/* —— 四厘利被一层层削掉 —— 一块长条，宽就是钱 */
const BX = 220, BW = 1160, bx = (v: number) => v / IN * BW
function Strip({ c, a = 1, b = 0, bad = 0 }: { c: FrameCtx; /** 付存款 0..1 */ a?: number; b?: number; bad?: number }) {
  const left = LEFT - bad, seg = (x: number, w: number, y: number, fill: string, label: string, v: string, k: number, o = 1) => w > 1 && <g transform={`translate(0 ${y})`} opacity={o}><rect x={x} y={250} width={w} height={180} fill={fill} stroke={C.zhe} strokeWidth="5" />{w > 96 && <><T x={x + w / 2} y={322} size={42} color="#f6e6c8">{label}</T><T x={x + w / 2} y={396} size={62} color="#f6e6c8">{v}</T></>}{k > 0 && w <= 96 && <Tag x={x + w / 2} y={222} size={36}>{`${label} ${v}`}</Tag>}</g>
  const x1 = BX + bx(OUT), x2 = x1 + bx(OPEX); void c
  return <g>
    <T x={BX} y={196} size={52} anchor="start" halo>{`借出去一万，收四厘：${n0(IN)}`}</T>
    {b < 1 && <rect x={BX} y={250} width={BW} height={180} fill="#c9a25a" stroke={C.zhe} strokeWidth="5" />}
    {seg(BX, bx(OUT), a * 18, '#1d5c87', '付存款', n0(OUT), 0, clamp(a * 3))}{seg(x1, bx(OPEX), b * 18, '#7a5a3a', '柜上开销', n0(OPEX), 0, clamp(b * 3))}
    {b >= 1 && <><rect x={x2} y={250} width={bx(LEFT)} height={180} fill="none" stroke={C.zhe} strokeWidth="4" strokeDasharray="12 9" />{seg(x2 + bx(Math.min(bad, LEFT)), bx(Math.max(0, left)), 0, '#3f8f7a', '剩下', n0(left), 0)}{bad > 0 && seg(x2, bx(Math.min(bad, LEFT)), 18, C.zhusha, '坏账', n0(bad), 0)}
      {left < 0 && <g><rect x={x2 + bx(LEFT)} y={268} width={bx(-left)} height={180} fill={C.zhusha} opacity=".55" stroke={C.zhusha} strokeWidth="5" strokeDasharray="14 9" /></g>}</>}
  </g>
}
const Keys = ({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><circle r="26" fill="none" stroke="#b98a3a" strokeWidth="8" />{[-24, 4, 30].map((a, i) => <g key={i} transform={`rotate(${a})`}><path d="M0 24V112M0 88H18M0 106H22" stroke={i % 2 ? '#8d6a2c' : '#c99a4c'} strokeWidth="10" fill="none" strokeLinecap="round" /></g>)}</g>

const tally = (first: string): Line[] => [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '一万块里头，坏掉一百三十八，这一年就白干。', style: 'laying it down, dry' }]
const film: Film = {
  id: 'bank', title: '借一天，放三十年', music: 'xing',
  logline: '存进来给一厘八，借出去收四厘。阿满说这钱躺着都能赚，钱婆婆就让她来躺一天。',
  poster: { beat: 'bridge', t: 6.5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, f: .2 }, sfx: 'coin', gain: .8 }],
      lines: [
        { who: 'aman', text: '存进来，给人一厘八。借出去，收人四厘。这钱，躺着都能赚！', style: 'cocky, thinking it is easy' },
        { who: 'qianpo', text: '钥匙给你。明天，你来躺。', style: 'sweetly dangerous' },
      ],
      scene: c => { const a = c.at(1) - .1, k = ramp(c.t, c.at(1, .05), c.at(1, .3), E.drop); return <Cam c={c} path={[[0, 760, 450, 1.05], [a, 760, 450, 1.05], [a + .8, 960, 440, 1.32]]}><Backdrop set="bank" />
        <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(0, .6), 'proud'], [c.at(1, .45), 'shock']]} x={500} y={852} h={690} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [a, 'invite']]} x={1200} y={852} h={700} />
        {k > 0 && <Keys x={920} y={lerp(300, 500, k)} s={1.15} rot={Math.sin(c.t * 5) * 7 * (1 - ramp(c.t, a, a + 2))} />}</Cam> },
    },
    {
      kind: 'shot', id: 'desk', enter: 'fade', cues: [{ at: { line: 1, f: .3 }, sfx: 'page', gain: .7 }],
      lines: [
        { who: 'aman', text: '柜上有九千存款！归我管啦！', style: 'thrilled' },
        { who: 'qianpo', text: '那是你欠人家的。放出去的借条，才是人家欠你的。', style: 'correcting, unhurried' },
      ],
      scene: c => { const k = ramp(c.t, c.at(1, .05), c.at(1, .2)), q = ramp(c.t, c.at(1, .5), c.at(1, .66)); return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.1} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1, .2), 'doubt']]} x={270} y={1130} h={960} shadow={false} /><Actor c={c} who="qianpo" pose="stern" x={1370} y={1150} h={960} shadow={false} />
        <g opacity={ramp(c.t, .2, .6)}><Prop name="ledger" x={810} y={400} w={620} anchor="center" />
          <T x={956} y={300} size={46}>存款</T><T x={956} y={376} size={72}>{n0(DEP)}</T><T x={956} y={450} size={46} color={C.zhusha} o={k}>欠人家的</T>
          <T x={664} y={300} size={46} o={q}>借条</T><T x={664} y={376} size={68} o={q}>{n0(LEND)}</T><T x={664} y={450} size={46} color={C.shilv} o={q}>人家欠的</T></g></Cam> },
    },
    {
      kind: 'shot', id: 'margin', cues: [{ at: { line: 0, f: .55 }, sfx: 'wood', gain: .6 }, { at: { line: 1, f: .3 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'laozhou', text: '一年收四百。付存款的利钱，一百六十二。', style: 'counting' },
        { who: 'laozhou', text: '柜上吃用，一百。剩下一百三十八。', style: 'counting, dry' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 420, 1.08], [2, 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".34" /><Strip c={c} a={ramp(c.t, c.at(0, .5), c.at(0, .7))} b={ramp(c.t, c.at(1, .1), c.at(1, .3))} />
        {c.t > c.at(1, .55) && <><Pile x={1030} y={680} n={LEFT / 10} w={86} per={5} cols={3} drop /><BigNum v={LEFT} x={1310} y={620} size={130} unit="元" color={C.shilv} /></>}</Cam>,
    },
    {
      kind: 'dial', id: 'bad', min: 0, max: 240, step: 2, start: 50, auto: 138, show: '坏账 {} 元', bands: [{ max: 136, id: 'ok' }, { max: 140, id: 'even' }, { max: 240, id: 'loss' }],
      lines: [{ who: 'laozhou', text: '可总有人还不上。你拨拨看，坏多少账，这一年白干？' }],
      prompt: '一万块里，有多少收不回来？拨到「白干」为止',
      scene: c => { const v = +c.vars.bad, l = LEFT - v; return <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".34" /><Strip c={c} a={1} b={1} bad={v} />
        <Pile x={330} y={668} n={Math.max(0, l) / 10} w={86} per={5} cols={3} /><T x={900} y={590} size={104} halo color={l > 0 ? C.shilv : C.zhusha}>{l > 0 ? `还赚 ${n0(l)}` : l === 0 ? '白干一年' : `赔进老本 ${n0(-l)}`}</T></Cam> },
    },
    {
      kind: 'shot', id: 'tally', enter: 'cut', cues: [{ at: { line: 1, f: .9 }, sfx: 'stamp', gain: .7 }],
      lines: { by: 'bad', cases: { ok: tally('这样还有得赚。坏账再多一点呢？'), even: tally('正好，一文不剩。'), loss: tally('过头了，这都赔进老本里去了。') }, fallback: [] },
      scene: c => { const v = track(c.t, [[c.at(1), +c.vars.bad], [c.at(1, .5), LEFT]]); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.05} /><rect x={-200} y={-200} width={2000} height={1300} fill="#ecd9ae" opacity=".34" /><Strip c={c} a={1} b={1} bad={v} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1, .5), 'wait']]} face="R" x={270} y={1370} h={960} shadow={false} />{c.t > c.at(1, .8) && <><T x={900} y={620} size={84} halo color={C.zhusha}>{`${n0(LEND)} 里坏 ${n0(LEFT)}`}</T><Seal c={c} at={c.at(1, .86)} x={1390} y={590} text="白干" size={150} /></>}</Cam> },
    },
    {
      kind: 'choose', id: 'loan', auto: 'husan',
      lines: [
        { who: 'husan', text: '借我三百！明年还，两成利！', style: 'big spender act' },
        { who: 'narrator', text: '竹行也要借三百，盖作坊。只出四厘，要分三十年还。' },
      ],
      prompt: '这三百块，借给谁？', options: [{ id: 'husan', text: '胡三：两成利，明年还' }, { id: 'bamboo', text: '竹行：四厘利，三十年' }],
      scene: c => { const v = String(c.vars.loan), b = c.said(1); return <Cam c={c} path={[[0, 1100, 440, 1.25], [c.at(1), 1100, 440, 1.25], [c.at(1) + .8, 800, 450, 1]]}><Backdrop set="bank" />
        <Actor c={c} who="aman" pose="think" face="R" x={790} y={858} h={600} /><Actor c={c} who="husan" pose="hype" x={1290} y={862} h={v === 'husan' ? 720 : 680} o={v === 'bamboo' ? .5 : 1} />
        <Tag x={990} y={210} size={44} color={C.zhusha} o={v === 'bamboo' ? .5 : 1}>{`一年利钱 ${n0(LOAN * .2)}`}</Tag>
        {b && <g opacity={v === 'husan' ? .5 : ramp(c.t, c.at(1), c.at(1) + .5)}><Actor c={c} who="nong" pose="wait" x={330} y={862} h={v === 'bamboo' ? 700 : 650} /><g>{[0, 1, 2, 3].map(i => <path key={i} d={`M${120 + i * 26} 862L${150 + i * 22} 330`} stroke={i % 2 ? '#7d9a4a' : '#94ae5a'} strokeWidth="17" />)}</g><Tag x={480} y={210} size={44}>{`一年利钱 ${n0(LOAN * RL)}`}</Tag></g>}</Cam> },
    },
    {
      kind: 'shot', id: 'lent', enter: 'cut', cues: [{ at: { line: 1, f: .4 }, sfx: 'stamp', gain: .6 }],
      lines: { by: 'loan', cases: {
        husan: [{ who: 'aman', text: '两成！这买卖划算！', style: 'eyes lighting up' }, { who: 'qianpo', text: '他肯出两成，是因为四厘没人肯借他。', style: 'aside, amused' }],
        bamboo: [{ who: 'aman', text: '利钱薄，可竹行跑不了。', style: 'reasoning it through' }, { who: 'qianpo', text: '嗯。先问还不还得上，再问给多少利。', style: 'approving, amused' }],
      }, fallback: [] },
      scene: c => { const h = c.vars.loan === 'husan'; return <Cam c={c} path={[[0, 640, 440, 1.12], [c.at(1), 700, 440, 1.12], [c.at(1) + .8, 980, 440, 1.2]]}><Backdrop set="bank" soft={.7} /><Actor c={c} who="aman" pose={[[0, h ? 'cheer' : 'point'], [c.at(1, .5), h ? 'shock' : 'proud']]} x={420} y={860} h={690} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), h ? 'giggle' : 'invite']]} x={1240} y={860} h={700} />
        <Slip x={850} y={350} h={440} cols={h ? ['胡三', '借三百', { text: '两成利', color: C.zhusha }] : ['竹行', '借三百', { text: '三十年', color: C.zhusha }]} size={46} /><Seal c={c} at={c.at(1, .42)} x={800} y={500} text="准" size={84} /></Cam> },
    },
    {
      kind: 'shot', id: 'bridge', enter: 'scroll', pad: .8, cues: [{ at: .3, sfx: 'water', gain: .5 }, { at: { line: 1, dt: .2 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'narrator', text: '放出去的钱，要走三十年才回得来。', style: 'calm' },
        { who: 'narrator', text: '可存进来的钱，人家明天就能取。', style: 'a shade darker' },
        { who: 'aman', text: '这些板子……只能用一天？', style: 'realising, uneasy' },
      ],
      scene: c => { const a = c.at(1); return <Cam c={c} path={[[0, 420, 400, 1.7], [c.at(0, .8), 560, 420, 1.35], [a, 620, 500, 1.3], [a + 2.2, 960, 500, 1.3], [c.at(2), 800, 450, 1]]}><Bridge c={c} walk={.1 + c.t * .012} /><Tag x={1420} y={330} size={42}>三十年后</Tag><Tag x={190} y={222} size={42}>今天</Tag></Cam> },
    },
    {
      kind: 'choose', id: 'patch', enter: 'fade', auto: 'cash', cues: [{ at: .3, sfx: 'wood', gain: .8 }, { at: .6, sfx: 'wood', gain: .8 }],
      lines: [
        { who: 'azhou', text: '掌柜的！我那三百，现在就要！', style: 'pounding on the door at night' },
        { who: 'aman', text: '半夜三更……拿什么补？', style: 'half awake, panicking' },
      ],
      prompt: '板子抽走了一块。拿什么补上？', options: [{ id: 'cash', text: '箱里留的现银' }, { id: 'borrow', text: '找同行借一晚' }, { id: 'sell', text: '把长借条卖了' }],
      scene: c => { const v = String(c.vars.patch), f = ramp(c.t, .5, 1.6, E.lin); return <Cam c={c} path={[[0, 800, 500, 1.35], [1.8, 800, 450, 1.04]]}><Bridge c={c} night={.42} gone={6} fall={f} patch={v ? 1 : 0} patchWord={v === 'cash' ? '现银' : v === 'borrow' ? '借一晚' : '贱卖'} walk={.4 + .004 * Math.sin(c.t * 3)} hot /><Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(1), 'carry']]} face="L" x={1120} y={544} h={250} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'patched', enter: 'cut', cues: [{ at: .25, sfx: 'wood', gain: .8 }],
      lines: { by: 'patch', cases: {
        cash: [{ who: 'laozhou', text: '补上了。这箱银子平日不生利，等的就是今晚。', style: 'steady' }],
        borrow: [{ who: 'laozhou', text: '借到了。只管这一晚。明天天黑前，你还得再借一回。', style: 'steady, not comforting' }],
        sell: [{ who: 'laozhou', text: '补上了。三十年的条子半夜卖，人家只肯给七折。', style: 'wincing' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.patch), w = v === 'cash' ? '现银' : v === 'borrow' ? '借一晚' : '贱卖'; return <Cam c={c} path={[[0, 860, 500, 1.55], [c.dur, 860, 490, 1.42]]}><Bridge c={c} night={.42} gone={6} fall={1} patch={ramp(c.t, .05, .5, E.lin)} patchWord={w} walk={.4 + ramp(c.t, 1, c.dur, E.lin) * .06} />
        <g transform="translate(1090 330)">{v === 'cash' ? <><Prop name="chest" x={0} y={224} w={170} /><Stack x={0} y={112} n={3} w={72} shadow={false} /></> : v === 'borrow' ? <Slip x={0} y={0} h={250} cols={['明晚还', '借一晚']} size={34} /> : <g><Slip x={0} y={0} h={290} cols={['三十年']} size={40} top={.08} /><Seal x={10} y={82} text="七折" size={84} /></g>}</g></Cam> },
    },
    {
      kind: 'shot', id: 'night', enter: 'cut', pad: .7, cues: [0, 1, 2, 3, 4, 5, 6].map(i => ({ at: .5 + i * .62, sfx: 'wood' as const, gain: .35 + (i % 3) * .1 })),
      lines: [{ who: 'narrator', text: '一块抽走，一块补上。这一夜，桥没塌过，她也没坐下过。', style: 'wry, building pace' }],
      scene: c => { const f = (i: number) => { const s = .4 + hash(i, 3) * (c.dur - 1.6); return clamp((c.t - s) / .55) }; return <Cam c={c} path={[[0, 500, 480, 1.15], [c.dur, 1000, 480, 1.15]]}><Bridge c={c} night={track(c.t, [[0, .42], [c.dur - 1, .4], [c.dur, .1]])} flip={f} walk={.46 + c.t * .01} />
        <Actor c={c} who="aman" pose={[[0, 'shock'], [c.dur * .33, 'work'], [c.dur * .6, 'shock'], [c.dur * .8, 'work']]} x={[[0, 120], [c.dur * .3, 640], [c.dur * .34, 640], [c.dur * .6, 1330], [c.dur * .64, 1330], [c.dur, 800]]} y={556} h={270} shadow={false} face={[[0, 'R'], [c.dur * .62, 'L']]} /></Cam> },
    },
    {
      kind: 'shot', id: 'dawn', enter: 'fade', cues: [{ at: { line: 0, f: .2 }, sfx: 'coin', gain: .5 }],
      lines: { by: 'loan', cases: {
        husan: [{ who: 'husan', text: '那三百……容我缓两年？', style: 'sheepish, very small voice' }, { who: 'aman', text: '三百？我得白干两年多！', style: 'doing the sum, horrified' }],
        bamboo: [{ who: 'laozhou', text: '头一笔，还上了。往后，还有二十九年。', style: 'cheerful, dry' }, { who: 'aman', text: '那这桥……还得搭二十九年？', style: 'faint' }],
      }, fallback: [] },
      scene: c => { const h = c.vars.loan === 'husan'; return <Cam c={c} path={[[0, 940, 440, 1.2], [c.at(1), 900, 440, 1.2], [c.at(1) + .6, 720, 430, 1.22]]}><Backdrop set="bank" /><rect x={-200} y={-200} width={2000} height={1300} fill="#f6d9a0" opacity=".16" />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'shock']]} x={480} y={860} h={690} />{h ? <Actor c={c} who="husan" pose="broke" x={1180} y={862} h={680} /> : <Actor c={c} who="laozhou" pose="write" x={1180} y={862} h={680} />}
        <Tag x={840} y={250} size={44} color={h ? C.zhusha : C.mo}>{h ? `${LOAN} ÷ ${n0(LEFT)} ≈ ${fmt(LOAN / LEFT, 1)} 年` : '第一年，共三十年'}</Tag></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2.2, cues: [{ at: { line: 1, dt: -.5 }, sfx: 'coin', gain: .8 }, { at: { line: 1, f: .9 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'qianpo', text: '借一天的，放三十年的。赚的就是夜里这份提心吊胆。再坐一天？', style: 'mild, knowing' },
        { who: 'aman', text: '不坐了！不坐了！', style: 'already running away' },
      ],
      scene: c => { const a = c.at(1) - .4, k = ramp(c.t, a, a + .35, E.out), run = c.at(1, .25); return <Cam c={c} path={[[0, 1040, 440, 1.25], [a, 940, 440, 1.2], [a + .8, 800, 450, 1], [c.dur - 1.4, 800, 450, 1], [c.dur, 1000, 470, 1.3]]}><Backdrop set="bank" />
        <Actor c={c} who="aman" pose={[[0, 'regret'], [a, 'shock']]} face={[[0, 'R'], [run, 'L']]} x={[[run, 560], [run + 1.5, -260, E.in]]} y={856} h={680} />
        <Actor c={c} who="qianpo" pose={[[0, 'invite'], [a + .4, 'stern'], [c.dur - 1.9, 'giggle']]} x={1200} y={856} h={700} />
        <Keys x={lerp(700, 716, k)} y={c.t < a ? 520 : lerp(520, 446, k) - Math.sin(k * Math.PI) * 130} s={lerp(1.1, .62, k)} rot={lerp(c.t < a ? Math.sin(c.t * 9) * 6 : 0, 82, k)} /></Cam> },
    },
  ],
}
export default film

import type { ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Coin, E, Fade, Formula, Prop, Ring, Slip, T, Tag, fmt, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 课文开头的两件事：10 → 15，1,000 → 1,200，资本成本一成。胡三的帆又高又窄，阿舟的又矮又宽，面积就是挣到手的钱
const SMALL = { p: 10, r: .5 }, BIG = { p: 1000, r: .2 }, K = .1
const npv = (d: { p: number; r: number }, k: number) => d.p * (1 + d.r) / (1 + k) - d.p // 3.64、90.91
const two = (v: number) => fmt(v, 2).replace('-', '−')

/* —— 帆：高是收益率（每 1% 十个像素），宽是本钱（每块钱 0.7 个像素）。船沉多深是钱的要价 —— */
const U = 1000, W = .7, SEA = 640
function Sail({ x, y, w, h, color, o = 1 }: { x: number; y: number; w: number; h: number; color: string; o?: number }) {
  if (h < 1) return null
  const n = Math.max(1, Math.round(h / 52)), thin = w < 20, m = w > 300 ? [-.32, 0, .32] : [0], e = 9
  return <g opacity={o}>{!thin && m.map(k => <g key={k}><path d={`M${x + k * w} ${y + 40}V${y - h - 62}`} stroke="#7b4a28" strokeWidth="14" /><path d={`M${x + k * w} ${y - h - 62}q34 6 58 -4q-22 22 -58 22Z`} fill={C.zhusha} stroke={C.zhe} strokeWidth="2.5" /></g>)}
    <path d={thin ? `M${x - w / 2} ${y}V${y - h}h${w}V${y}Z` : `M${x - w / 2} ${y}Q${x - w / 2 + e} ${y - h / 2} ${x - w / 2} ${y - h}H${x + w / 2}Q${x + w / 2 + e} ${y - h / 2} ${x + w / 2} ${y}Z`} fill={color} stroke={C.zhe} strokeWidth={thin ? 1.5 : 4} />
    {!thin && <path d={`M${x - w / 2} ${y}Q${x - w / 2 + e} ${y - h / 2} ${x - w / 2} ${y - h}h${w * .06}V${y}Z`} fill="#8a5a2c" opacity=".16" />}
    {!thin && Array.from({ length: n + 1 }, (_, i) => <path key={i} d={`M${x - w / 2 - 12} ${y - h + i * h / n + 3}Q${x} ${y - h + i * h / n - 5} ${x + w / 2 + 14} ${y - h + i * h / n + 3}`} fill="none" stroke="#a5713c" strokeWidth="6" strokeLinecap="round" />)}</g>
}
interface Look { k?: number; hs?: number; hb?: number; ws?: number; wb?: number; dxs?: number; dxb?: number; crew?: boolean }
/** 两条船。k 是要价：船往下沉 k，帆尖没进水里那一刻，k 就是内部收益率 */
function Fleet({ c, k = 0, hs = 1, hb = 1, ws = 1, wb = 1, dxs = 0, dxb = 0, crew = true, children }: Look & { c: FrameCtx; children?: ReactNode }) {
  const y = SEA + k * U, xs = 330 + dxs, xb = 1050 + dxb, bob = sway(c.t, 4, 3.4), bob2 = sway(c.t, 3, 4.4, .4), hw = 800, sw = 230
  return <><Backdrop set="river" depth={1} />
    <g transform={`translate(0 ${bob2})`}>{crew && <Actor c={c} who="azhou" pose="muse" face="L" x={xb + 320} y={y + 66} h={190} shadow={false} />}
      <Sail x={xb} y={y} w={Math.max(8, BIG.p * W * wb)} h={BIG.r * U * hb} color="#efe3bf" /><Prop name="skiff" x={xb} y={y + 150} w={hw} /></g>
    <g transform={`translate(0 ${bob})`}>{crew && <Actor c={c} who="husan" pose="smug" face="R" x={xs - 62} y={y + 36} h={170} shadow={false} />}
      <Sail x={xs + 10} y={y + 10} w={SMALL.p * W * ws} h={SMALL.r * U * hs + 10} color={C.zhusha} /><Prop name="skiff" x={xs} y={y + 46} w={sw} /></g>
    <path d={`M-200 ${SEA + 24}Q400 ${SEA + 16 + bob} 800 ${SEA + 24}T1800 ${SEA + 24}V1300H-200Z`} fill="#3c8d88" opacity=".82" /><path d={`M-200 ${SEA + 24}Q400 ${SEA + 16 + bob} 800 ${SEA + 24}T1800 ${SEA + 24}`} fill="none" stroke="#f3edcb" strokeWidth="5" opacity=".9" />
    {children}</>
}
/** 折回今天，各多赚多少 */
function Gain({ k, y = 90, size = 74 }: { k: number; y?: number; size?: number }) {
  const col = (v: number) => v < -.005 ? C.zhusha : C.touqing
  return <>{([[330, SMALL], [1050, BIG]] as const).map(([x, d]) => { const v = npv(d, k); return <g key={x}><T x={x} y={y} size={36} halo>净现值</T><BigNum v={v} x={x} y={y + size} size={size} fmt={two} unit="元" color={col(v)} /></g> })}</>
}

const wind: Line = { who: 'narrator', text: '风一来，走得动的是那面宽帆。收益率乘上本钱，才是挣到手的：五块，对两百块。' }
const film: Film = {
  id: 'irr', title: '一年挣五成', music: 'xing',
  logline: '胡三一年挣五成，阿舟一年挣两成。只能跟一个，你跟谁？',
  poster: { beat: 'wind', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .1, sfx: 'drum' }],
      lines: [
        { who: 'husan', text: '一年，挣五成！满茶楼，谁比得过我？', style: 'boasting to the whole room' },
        { who: 'azhou', text: '我那趟船，一年两成。', style: 'unhurried, honest' },
        { who: 'aman', text: '五成！两成！我都要！', style: 'greedy, delighted' },
      ],
      scene: c => <Cam c={c} path={[[0, 850, 440, 1.18], [c.at(1) - .1, 850, 440, 1.2], [c.at(1) + .5, 800, 450, 1.02]]}>
        <Backdrop set="tea" />
        <Actor c={c} who="azhou" pose="muse" x={360} y={850} h={640} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .1, 'cheer']]} x={720} y={855} h={640} />
        <Actor c={c} who="husan" pose="hype" x={1180} y={850} h={690} />
        <Fade c={c} from={c.at(0, .3)}><T x={910} y={200} size={92} halo color={C.zhusha}>50%</T></Fade>
        <Fade c={c} from={c.at(1, .5)}><T x={340} y={118} size={72} halo color={C.shiqing}>20%</T></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'pick', auto: 'husan',
      lines: [{ who: 'laozhou', text: '人手只有一份，两桩买卖，只能跟一家。', style: 'spoiling the fun' }],
      prompt: '只能跟一家。你跟谁？',
      options: [{ id: 'husan', text: '胡三，一年 50%' }, { id: 'azhou', text: '阿舟，一年 20%' }],
      scene: c => { const v = String(c.vars.pick), o = (id: string) => v && v !== id ? .45 : 1; return <Cam c={c} path={[[0, 800, 450, 1.03]]}>
        <Backdrop set="tea" soft={.7} />
        <g opacity={o('azhou')}><Actor c={c} who="azhou" pose="muse" x={400} y={1150} h={930} shadow={false} /><T x={650} y={190} size={110} halo color={C.shiqing}>20%</T></g>
        <g opacity={o('husan')}><Actor c={c} who="husan" pose="smug" x={1200} y={1150} h={930} shadow={false} /><T x={950} y={190} size={110} halo color={C.zhusha}>50%</T></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'sails', enter: 'scroll', cues: [{ at: .3, sfx: 'water', gain: .4 }, { at: { line: 0, f: .45 }, sfx: 'whoosh' }],
      lines: [
        { who: 'narrator', text: '收益率是帆的高，胡三的高出一大截。' },
        { who: 'aman', text: '那帆的宽呢？' },
        { who: 'azhou', text: '是本钱。我出一千。', style: 'plain' },
        { who: 'husan', text: '……十块。', style: 'tiny embarrassed voice' },
      ],
      scene: c => { const h = ramp(c.t, c.at(0, .3), c.at(0, .8), E.out); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(3) - .2, 800, 450, 1], [c.at(3) + .5, 440, 400, 1.7, E.out]]}>
        <Fleet c={c} hs={h} hb={h} wb={ramp(c.t, c.at(2, .1), c.at(2, .8), E.back)} />
        <Fade c={c} from={c.at(0, .6)} to={c.at(3) - .3}><T x={410} y={230} size={64} halo anchor="start" color={C.zhusha}>50%</T></Fade><Fade c={c} from={c.at(0, .6)} to={c.at(2)}><T x={1050} y={372} size={64} halo color={C.shiqing}>20%</T></Fade>
        <Fade c={c} from={c.at(2, .6)}><T x={1050} y={372} size={64} halo>1,000 元</T></Fade><Fade c={c} from={c.at(3, .3)}><T x={372} y={250} size={42} halo anchor="start" color={C.zhusha}>10 元</T></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'wind', enter: 'cut', pad: .8, cues: [{ at: .1, sfx: 'sweep', gain: .5 }, { at: { line: 1, dt: 0 }, sfx: 'coins', gain: .4 }],
      lines: { by: 'pick', cases: {
        husan: [wind, { who: 'aman', text: '我押了根牙签？！', style: 'aghast' }],
        azhou: [wind, { who: 'husan', text: '……我这是，轻便。', style: 'saving face' }],
      }, fallback: [] },
      scene: c => { const go = c.at(0, .06), run = (v: number) => v * Math.max(0, c.t - go) ** 1.2
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1], [c.at(1) + .4, 420, 430, 1.45, E.out]]}>
          <Fleet c={c} dxs={run(1.2)} dxb={Math.min(210, run(15))} />
          {[0, 1, 2, 3, 4].map(i => { const q = ((c.t - go) * .5 + i * .37) % 1; return c.t > go && <path key={i} d={`M${lerp(-300, 1500, q)} ${120 + i * 62}q90 -26 180 0t180 0`} fill="none" stroke="#f6edd0" strokeWidth="6" strokeLinecap="round" opacity={Math.sin(q * Math.PI) * .8} /> })}
          <Fade c={c} from={c.at(0, .7)}><T x={450} y={300} size={66} halo anchor="start" color={C.zhusha}>+5 元</T></Fade>
          <Fade c={c} from={c.at(0, .84)} to={c.at(1)}><T x={1200} y={380} size={92} halo color={C.shiqing}>+200 元</T></Fade>
        </Cam> },
    },
    {
      kind: 'shot', id: 'name', enter: 'ink', pad: .7, cues: [{ at: { line: 0, f: .2 }, sfx: 'water', gain: .5 }, { at: { line: 1, f: .72 }, sfx: 'stamp' }],
      lines: [
        { who: 'narrator', text: '用钱也有个要价，像重货，压着船往下沉。' },
        { who: 'narrator', text: '沉到帆尖刚好没进水里，一分不赚，这时的要价，就叫内部收益率。' },
      ],
      scene: c => { const k = track(c.t, [[c.at(0, .3), 0], [c.at(0, 1), .1], [c.at(1, .08), .1], [c.at(1, .42), .5, E.io]]), f = c.at(1, .55); return <Cam c={c} path={[[0, 420, 420, 1.35], [c.at(1, .5), 420, 420, 1.35], [f + .3, 640, 440, 1.08]]}>
        <Fleet c={c} k={k} />
        <Arrow from={[250, 300]} to={[250, 520]} bend={0} w={10} p={ramp(c.t, c.at(0, .5), c.at(0, .9))} />
        <T x={520} y={420} size={62} halo anchor="start" color={C.zhusha}>{`要价 ${fmt(k * 100, 0)}%`}</T>
        {c.t > c.at(1, .42) && <Ring x={341} y={SEA + 14} rx={56} ry={30} p={ramp(c.t, c.at(1, .42), c.at(1, .56))} />}
        <Formula c={c} at={f} x={1130} y={215} size={64} tex={String.raw`-10+\frac{\k{a}{15}}{1+\k{r}{50\%}}=\k{z}{0}`} parts={{ r: { at: f, color: C.zhusha }, z: { at: f, color: C.shiqing } }} />
      </Cam> },
    },
    {
      kind: 'dial', id: 'cost', min: 5, max: 50, step: 1, start: 10, auto: 24, show: '{}%', bands: [{ max: 19, id: 'low' }, { max: 50, id: 'high' }],
      lines: [{ who: 'laozhou', text: '眼下要价一成。你往上拨，看谁先沉。' }],
      prompt: '用一年钱要价多少？看两条船谁先沉',
      scene: c => { const k = +c.vars.cost / 100; return <Cam c={c} path={[[0, 800, 450, 1]]}><Fleet c={c} k={k}><Gain k={k} />
        {npv(BIG, k) > npv(SMALL, k) ? <Tag x={690} y={110} size={40}>大船赚得多</Tag> : npv(SMALL, k) > .005 ? <Tag x={690} y={110} size={40} color={C.zhusha}>大船沉了</Tag> : <Tag x={690} y={110} size={40} color={C.zhusha}>都不赚了</Tag>}</Fleet></Cam> },
    },
    {
      kind: 'shot', id: 'rank', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .4 }],
      lines: { by: 'cost', cases: {
        low: [{ who: 'laozhou', text: '要价不到两成，大船都赚得多。牙签再高，才几块钱。', style: 'amused' }, { who: 'aman', text: '一成的话，九十块，对三块六。跟阿舟！', style: 'decisive' }],
        high: [{ who: 'laozhou', text: '要价过了两成，大船先沉。可眼下，才要一成。', style: 'measured' }, { who: 'aman', text: '那就是九十块，对三块六。跟阿舟！', style: 'decisive' }],
      }, fallback: [] },
      scene: c => { const k = lerp(+c.vars.cost / 100, K, ramp(c.t, c.at(0, .45), c.at(0, .95))); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 860, 450, 1.03], [c.dur, 900, 440, 1.09]]}><Fleet c={c} k={k}><Gain k={k} y={100} size={96} /></Fleet>
        <Actor c={c} who="aman" pose="point" x={650} y={1180} h={760} shadow={false} o={ramp(c.t, c.at(1) - .3, c.at(1))} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'rule', enter: 'fade', pad: .8, cues: [{ at: { line: 1, f: .5 }, sfx: 'wood', gain: .5 }, { at: { line: 1, f: .92 }, sfx: 'stamp' }],
      lines: [
        { who: 'aman', text: '那收益率，就一点儿用没有？', style: 'puzzled' },
        { who: 'laozhou', text: '有。先掏钱、后收钱的买卖，单看值不值，它好使。两桩里挑一桩，就得比挣多少钱。', style: 'patient, counting on fingers' },
        { who: 'aman', text: '帆再高，也得够宽。', style: 'getting it' },
      ],
      scene: c => { const a = c.at(1, .3), b = c.at(1, .66); return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 450, 1], [c.dur, 800, 450, 1.05]]}><Backdrop set="study" soft={.7} dim={.06} />
        <Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1, .5), 'think'], [c.at(2) - .1, 'proud']]} x={240} y={1110} h={860} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1) - .1, 'wait']]} x={1385} y={1110} h={840} shadow={false} />
        <Fade c={c} from={a}><path d="M480 110H1130V340H480Z" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><T x={805} y={180} size={44}>只有一桩，做不做？</T><T x={805} y={285} size={60} color={C.zhusha}>收益率 50% &gt; 要价 10%</T></Fade>
        <Fade c={c} from={b}><path d="M480 390H1130V640H480Z" fill="#f0e0b8" stroke={C.zhe} strokeWidth="5" /><T x={805} y={460} size={44}>两桩里挑一桩</T><T x={805} y={580} size={62} color={C.shiqing}>{`净现值 ${(1200 / (1 + K) - 1000).toFixed(2)} > ${(15 / (1 + K) - 10).toFixed(2)}`}</T></Fade></Cam> },
    },
    {
      kind: 'shot', id: 'deposit', enter: 'fade', cues: [{ at: { line: 0, f: .55 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'husan', text: '慢着！还有一桩：今天先收一百，明年还一百二。', style: 'hurrying back, conspiratorial glee' },
        { who: 'aman', text: '也是两成，还先拿钱？', style: 'tempted' },
      ],
      scene: c => <Cam c={c} path={[[0, 860, 450, 1.05], [c.dur, 780, 430, 1.16]]}><Backdrop set="shop" soft={.5} />
        <Actor c={c} who="aman" pose="think" x={480} y={870} h={740} />
        <Actor c={c} who="husan" pose="whisper" x={[[0, 1750], [.9, 1110, E.out]]} y={870} h={740} />
        <Fade c={c} from={c.at(0, .4)}><Tag x={760} y={150} size={46} color={C.shilv}>今天 +100</Tag></Fade><Fade c={c} from={c.at(0, .75)}><Tag x={1110} y={150} size={46} color={C.zhusha}>明年 −120</Tag></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'take', auto: 'yes',
      lines: [{ who: 'husan', text: '伸伸手的事！', style: 'dangling the purse' }],
      prompt: '今天收 100，明年还 120。收不收？',
      options: [{ id: 'yes', text: '收！也是两成' }, { id: 'no', text: '不收' }],
      scene: c => { const v = String(c.vars.take); return <Cam c={c} path={[[0, 800, 440, 1.06]]}><Backdrop set="shop" soft={1} dim={.1} />
        <Actor c={c} who="aman" pose={v === 'no' ? 'doubt' : v === 'yes' ? 'cheer' : 'think'} x={420} y={1150} h={940} shadow={false} />
        <Actor c={c} who="husan" pose="whisper" x={1230} y={1150} h={930} shadow={false} />
        {[0, 1, 2].map(i => <Coin key={i} x={760 + i * 64 - (v === 'yes' ? 110 : 0)} y={330 - (i % 2) * 26 + sway(c.t, 8, 1.6, i * .3)} w={104} rot={i * 20 + c.t * 14} />)}
      </Cam> },
    },
    {
      kind: 'shot', id: 'year', enter: 'scroll', pad: .8, cues: v => v.take === 'yes' ? [{ at: { line: 0, dt: 0 }, sfx: 'drum' }] : [{ at: .4, sfx: 'whoosh', gain: .4 }],
      lines: { by: 'take', cases: {
        yes: [{ who: 'husan', text: '一年到了。一百二，拿来！', style: 'sing-song, hand out' }, { who: 'aman', text: '我挣的两成呢？', style: 'bewildered' }, { who: 'laozhou', text: '你管那叫挣？那叫借。两成，是你付的利钱。', style: 'dry' }],
        no: [{ who: 'laozhou', text: '不收就对了。先收后还，那叫借。两成，是你付的利钱。', style: 'approving' }, { who: 'husan', text: '……让你看出来了。', style: 'caught' }],
      }, fallback: [] },
      scene: c => c.vars.take === 'yes' ? <Cam c={c} path={[[0, 900, 450, 1.12], [c.at(2) - .1, 860, 450, 1.12], [c.at(2) + .5, 700, 440, 1.02]]}><Backdrop set="shop" />
          <Actor c={c} who="husan" pose="smug" x={1190} y={850} h={680} /><Actor c={c} who="aman" pose={[[0, 'shock'], [c.at(2, .4), 'regret']]} x={680} y={850} h={660} /><Actor c={c} who="laozhou" pose="wait" face="R" x={270} y={850} h={660} />
          <Fade c={c} from={c.at(0, .4)}><Slip x={940} y={280} h={330} rot={5} size={44} top={.2} cols={['借一百', '还一百二']} /></Fade></Cam>
        : <Cam c={c} path={[[0, 780, 450, 1.08], [c.at(1) - .1, 780, 450, 1.1], [c.at(1) + .5, 1000, 440, 1.28]]}><Backdrop set="shop" />
          <Actor c={c} who="aman" pose="doubt" x={660} y={850} h={660} /><Actor c={c} who="laozhou" pose="laugh" face="R" x={270} y={850} h={660} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [c.at(0, .5), 'broke']]} x={1190} y={850} h={680} /></Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 2, cues: [{ at: { line: 1, f: 1, dt: .5 }, sfx: 'pluck' }],
      lines: [
        { who: 'husan', text: '听着！这回，一年挣十成！', style: 'top of his lungs, back on form' },
        { who: 'aman', text: '多大的买卖？', style: 'calm, sweet, deadly', rest: .6 },
      ],
      scene: c => { const hush = c.at(1, .9); return <Cam c={c} path={[[0, 980, 430, 1.2], [c.at(1) - .1, 960, 430, 1.2], [c.at(1) + .4, 800, 450, 1.05], [hush + .4, 800, 450, 1.05], [c.dur, 930, 420, 1.26]]}><Backdrop set="tea" />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'doubt']]} x={520} y={855} h={660} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1, .5), 'laugh']]} face="R" x={230} y={840} h={620} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [hush + .3, 'broke']]} x={1130} y={855} h={690} />
        <Fade c={c} from={c.at(0, .5)} to={hush + .2}><T x={900} y={190} size={92} halo color={C.zhusha}>100%</T></Fade>
      </Cam> },
    },
  ],
}
export default film

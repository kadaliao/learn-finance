import { Actor, Backdrop, BigNum, C, Cam, Clip, E, Fade, Formula, Prop, T, Tag, clamp, fmt, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Rain, Sea } from './_heng.tsx'

// 课文的例子：一百箱家当，六十四箱在船上，十趟沉一趟。阿满的脾气：分量按家当开平方根
const W0 = 100, LOSS = 64, P = .1, ASK = 7
const u = Math.sqrt
const eu = (w: number) => (1 - P) * u(w) + P * u(w - LOSS) // 9.6
const fee = (w: number) => w - eu(w) ** 2 // 7.84
const fair = P * LOSS // 6.4

/** 一摞钱：第 i 枚的厚度是 √i − √(i−1)，所以 n 枚正好高 √n。一格 K 像素 */
function Thin({ x, y, n, K = 44, w = 190, from = 0, color = '#d9a441', o = 1, cap = true }: { x: number; y: number; n: number; K?: number; w?: number; from?: number; color?: string; o?: number; cap?: boolean }) {
  if (n <= from) return null
  const top = y - u(n) * K, base = y - u(from) * K, ry = w * .085, ticks: number[] = []
  let last = 0; for (let i = Math.floor(from) + 1; i < n; i++) { const q = u(i) * K; if (q - last > 2.6) { ticks.push(y - q); last = q } }
  return <g opacity={o}><path d={`M${x - w / 2} ${top}V${base}A${w / 2} ${ry} 0 0 0 ${x + w / 2} ${base}V${top}Z`} fill={color} stroke={C.mo} strokeWidth="4" strokeLinejoin="round" />
    <path d={`M${x + w * .3} ${top}V${base + ry * .7}`} stroke="#8a5a20" strokeWidth={w * .16} opacity=".28" /><path d={`M${x - w * .36} ${top}V${base + ry * .6}`} stroke="#fff0be" strokeWidth={w * .06} opacity=".5" />
    {ticks.map((t, i) => <path key={i} d={`M${x - w / 2} ${t}A${w / 2} ${ry} 0 0 0 ${x + w / 2} ${t}`} fill="none" stroke="#6d4414" strokeWidth={Math.min(4, 1.2 + (i ? Math.abs(t - ticks[i - 1]) : 40) * .12)} />)}
    {cap && <g><ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill="#efc868" stroke={C.mo} strokeWidth="4" /><path d={`M${x - w * .08} ${top}L${x} ${top - ry * .42}L${x + w * .08} ${top}L${x} ${top + ry * .42}Z`} fill="#6d4414" /></g>}</g>
}
/** 一格一格的刻度 */
const Rule = ({ x, y, K, n = 13, step = 1, x1 }: { x: number; y: number; K: number; n?: number; step?: number; x1: number }) => <g>{Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => <path key={i} d={`M${x} ${y - i * step * K}H${x1}`} stroke={C.mo} strokeWidth={i ? 2 : 5} opacity={i ? .22 : 1} />)}</g>

/** 一百口箱子，前 k 口装上船 */
const Boxes = ({ x, y, p, o = 1 }: { x: number; y: number; p: number; o?: number }) => <g opacity={o}>{Array.from({ length: 100 }, (_, i) => { const on = i < LOSS, q = on ? ramp(p, i / 90, i / 90 + .28, E.io) : 0, a = [x + (i % 20) * 42, y + Math.floor(i / 20) * 40], b = [990 + (i % 16) * 30, 610 - Math.floor(i / 16) * 27]; return <Prop key={i} name="chest" x={lerp(a[0], b[0], q)} y={lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * 70} w={lerp(40, 32, q)} shadow={false} /> })}</g>

/** 一百条里沉掉的十条 */
const SUNK = [7, 18, 26, 33, 41, 58, 63, 72, 85, 94]
/** 夜里那条船 */
function Night({ c, y = 560, amp = 70 }: { c: FrameCtx; y?: number; amp?: number }) {
  const s = (x: number) => y + Math.sin(x / 190 + c.t * 2.1) * amp + Math.sin(x / 70 - c.t * 3) * amp * .18, X = 1190, r = Math.atan((s(X + 50) - s(X - 50)) / 100) * 57.3
  return <g><Backdrop set="river" /><rect x={-200} y={-200} width="2200" height="1400" fill="#0f2437" opacity=".62" /><g transform={`translate(${X} ${s(X) + 36}) rotate(${r})`}><Prop name="ship" x={0} y={0} h={360} /></g><Sea id="ra-sea" surf={s} t={c.t * 1.4} y={y} o={.95} x0={600} /><rect x={-200} y={-200} width="2200" height="1400" fill="#0f2437" opacity=".25" /><Rain c={c} o={.5} x0={760} n={70} /></g>
}

const film: Film = {
  id: 'risk-aversion', title: '越来越薄的钱', music: 'you',
  logline: '钱婆婆这份保票，算下来明明多收了。阿满该不该买？',
  poster: { beat: 'offer', t: 4 },
  beats: [
    {
      kind: 'shot', id: 'offer', enter: 'cut', cues: [{ at: .1, sfx: 'drum' }, { at: { line: 2 }, sfx: 'page' }],
      lines: [
        { who: 'qianpo', text: '阿满，变天了。你那船货，要是沉了呢？', style: 'sly, warning' },
        { who: 'aman', text: '六十四箱都在船上！我统共才一百箱！', style: 'panicked' },
        { who: 'qianpo', text: '交我七箱。真沉了，六十四箱全赔你。', style: 'smooth offer' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 460, 1.08], [c.at(1), 860, 450, 1.12], [c.at(2), 760, 450, 1.05]]}><Backdrop set="shop" /><rect x={-200} y={-200} width="2200" height="1400" fill="#14304a" opacity=".22" />
        <Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1) - .2, 'shock'], [c.at(2), 'doubt']]} x={510} y={850} h={640} />
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(2), 'invite']]} x={[[0, 1700], [.8, 1080, E.out]]} y={852} h={600} />
        <g opacity={clamp(1 - (c.t - .25) * 3) * .5}><rect x={-200} y={-200} width="2200" height="1400" fill="#fff" opacity={c.t > .12 ? 1 : 0} /></g>
      </Cam>,
    },
    {
      kind: 'shot', id: 'sum', enter: 'scroll', cues: [{ at: { line: 0, f: .3 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'husan', text: '别买！十趟才沉一趟。六十四箱的一成，六箱四。她收你七箱！', style: 'rapid, triumphant' },
        { who: 'aman', text: '……这回还真没算错。', style: 'reluctant admission' },
      ],
      scene: c => { const p = ramp(c.t, 0, c.at(0, .45), E.lin); return <g><Backdrop set="silk" />
        <Prop name="ship" x={1220} y={690} h={430} /><Boxes x={130} y={190} p={p} />
        <T x={170} y={140} size={46} anchor="start">家里 36 箱</T><T x={1220} y={226} size={46} o={ramp(c.t, c.at(0, .2), c.at(0, .3))}>船上 64 箱</T>
        <Formula c={c} at={c.at(0, .5)} x={530} y={610} size={92} tex={String.raw`\k{a}{\tfrac{1}{10}}\times\k{b}{64}=\k{e}{6.4}`} parts={{ a: { at: c.at(0, .25), color: C.shiqing }, b: { at: c.at(0, .5) }, e: { at: c.at(0, .68), color: C.zhusha } }} />
        <g opacity={ramp(c.t, c.at(0, .85), c.at(0, .95))}><Tag x={530} y={450} color={C.zhusha}>她要 7 箱</Tag></g>
      </g> },
    },
    {
      kind: 'dial', id: 'pay', enter: 'fade', min: 0, max: 20, step: .2, start: 4, auto: 7.8, show: '{} 箱', bands: [{ max: 6.9, id: 'no' }, { max: 20, id: 'yes' }],
      lines: [{ who: 'qianpo', text: '账没错。可你肯出几箱，换今晚一个安稳觉？', style: 'knowing' }],
      prompt: '换成是你，最多肯出几箱？',
      scene: c => { const v = +c.vars.pay, k = Math.floor(v + 1e-6); return <g><Backdrop set="shop" soft={1} dim={.35} />
        <Actor c={c} who="qianpo" pose="weigh" x={1330} y={1200} h={940} shadow={false} /><Actor c={c} who="aman" pose="doubt" x={250} y={1200} h={940} shadow={false} />
        <rect x={470} y={300} width="640" height="392" rx="10" fill={C.juanLight} stroke={C.zhe} strokeWidth="5" /><BigNum v={v} x={790} y={420} size={130} unit="箱" fmt={q => fmt(q, 1)} color={v >= ASK ? C.shilv : C.zhusha} />
        {Array.from({ length: 20 }, (_, i) => { const on = i < k ? 1 : i === k ? v - k : 0; return <Prop key={i} name="chest" x={520 + (i % 10) * 60} y={560 + Math.floor(i / 10) * 74} w={54} o={.16 + .84 * on} shadow={false} /> })}
        <path d={`M${490 + ASK * 60} 500V570`} stroke={C.zhusha} strokeWidth="6" /><T x={490 + ASK * 60} y={486} size={36} color={C.zhusha}>开价 7</T>
      </g> },
    },
    {
      kind: 'shot', id: 'night', enter: 'ink', pad: .9, cues: [{ at: .1, sfx: 'water', gain: .8 }, { at: { line: 1, dt: -.2 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'pay', cases: {
        no: [{ who: 'husan', text: '听见没？省下七箱！', style: 'pleased with himself' }, { who: 'aman', text: '几更了？……沉了没有？', style: 'wide awake, anxious' }, { who: 'husan', text: '才二更。你都问八遍了！', style: 'exasperated, sleepy' }],
        yes: [{ who: 'qianpo', text: '成交。', style: 'satisfied' }, { who: 'husan', text: '打这么大的雷，她睡得着？', style: 'incredulous' }, { who: 'qianpo', text: '沉不沉，都是九十三箱。换你，你也睡得着。', style: 'amused' }],
      }, fallback: [] },
      scene: c => { const no = +c.vars.pay < ASK, fl = [c.at(1) - .2, c.dur - .8].some(t => c.t > t && c.t < t + .09); return <g><Night c={c} />
        <Clip x={-20} y={-20} w={820} h={940}><Backdrop set="shop" /><rect x={-20} y={-20} width="830" height="940" fill="#0f2437" opacity=".5" />
          <rect x={90} y={700} width="650" height="50" rx="8" fill="#7a4d2c" stroke={C.mo} strokeWidth="5" /><path d="M120 750V860M710 750V860" stroke="#7a4d2c" strokeWidth="34" />
          {no ? <g><Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(1), 'shock'], [c.at(2), 'regret']]} x={320} y={1010} h={680} shadow={false} /><path d="M80 740Q200 672 400 690Q540 694 600 740V930H80Z" fill="#4c7a70" stroke={C.mo} strokeWidth="5" /><path d="M150 712V930M250 692V930M350 690V930M450 696V930M540 712V930" stroke="#d8c48c" strokeWidth="5" opacity=".6" /></g>
            : <g><g transform={`translate(240 690) rotate(-86) scale(${1 + sway(c.t, .012, 2.6)})`}><Clip x={-230} y={-10} w={460} h={650}><Actor c={c} who="aman" pose="regret" x={0} y={600} h={600} shadow={false} /></Clip></g><path d={`M290 720Q330 ${600 + sway(c.t, 10, 2.6)} 460 ${612 + sway(c.t, 12, 2.6)}Q590 616 620 720V800H290Z`} fill="#4c7a70" stroke={C.mo} strokeWidth="5" /><path d={`M370 ${640 + sway(c.t, 8, 2.6)}V798M450 ${622 + sway(c.t, 10, 2.6)}V798M530 ${636 + sway(c.t, 6, 2.6)}V798`} stroke="#d8c48c" strokeWidth="5" opacity=".6" />
              {[0, 1, 2].map(i => { const q = (c.t / 2.6 + i / 3) % 1; return <T key={i} x={190 + q * 120} y={520 - q * 210} size={50 + q * 50} color={C.juanLight} o={Math.sin(q * Math.PI)}>呼</T> })}</g>}
          {!no && <><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'whisper']]} x={545} y={1010} h={600} face="L" shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(2), 'invite']]} x={700} y={1050} h={570} shadow={false} /></>}
          {no && <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'broke'], [c.at(2), 'panic']]} x={650} y={1000} h={600} shadow={false} />}
        </Clip>
        <path d="M800 -20V920" stroke={C.mo} strokeWidth="14" />{fl && <rect x={-20} y={-20} width="1640" height="940" fill="#eef6ff" opacity=".55" />}
      </g> },
    },
    {
      kind: 'shot', id: 'dawn', enter: 'fade', cues: [{ at: .3, sfx: 'gong', gain: .5 }],
      lines: { by: 'pay', cases: {
        no: [{ who: 'husan', text: '瞧，船好好的！你怕什么？', style: 'gloating' }, { who: 'qianpo', text: '你把每一箱，都算得一样厚。', style: 'cool, pointed' }],
        yes: [{ who: 'husan', text: '瞧，船好好的！七箱白花了！', style: 'gloating' }, { who: 'qianpo', text: '你把每一箱，都算得一样厚。', style: 'cool, pointed' }],
      }, fallback: [] },
      scene: c => <Cam c={c} path={[[0, 800, 440, 1], [c.at(1) - .1, 800, 440, 1], [c.at(1), 960, 460, 1.3, E.lin], [c.dur, 960, 460, 1.34]]}><Backdrop set="river" /><Prop name="ship" x={track(c.t, [[0, 330], [c.at(1), 470, E.out]])} y={650} h={430} /><Sea id="ra-dawn" surf={x => 640 + Math.sin(x / 150 + c.t) * 5} t={c.t} y={640} o={.9} />
        <path d="M560 812Q900 776 1250 790T1900 780V1200H560Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" />
        <Actor c={c} who="aman" pose={+c.vars.pay < ASK ? 'regret' : 'proud'} x={1340} y={850} h={520} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={760} y={862} h={520} /><Actor c={c} who="qianpo" pose={[[0, 'giggle'], [c.at(1), 'stern']]} x={1070} y={856} h={490} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'thin', enter: 'cut', cues: [{ at: .3, sfx: 'coin' }, { at: { line: 1, f: .2 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'qianpo', text: '头一箱，是明天的饭。抽了它，要命。', style: 'grave' },
        { who: 'qianpo', text: '越往上，越薄。第一百箱，不过是多一匹绸子。', style: 'light, dismissive' },
      ],
      scene: c => { const n = track(c.t, [[0, .25], [.15, .25], [.55, 1, E.back], [c.at(1), 1], [c.at(1, .55), 100, E.out]]); return <Cam c={c} path={[[0, 560, 560, 1.9], [c.at(1), 560, 560, 1.9], [c.at(1, .5), 800, 450, 1]]}><Backdrop set="silk" /><Rule x={330} y={680} K={44} x1={960} n={11} />
        <Thin x={560} y={680} n={n} w={300} />
        <Fade c={c} from={.6}><T x={740} y={670} size={40} anchor="start" halo>第 1 箱</T></Fade><Fade c={c} from={c.at(1, .55)}><T x={740} y={252} size={40} anchor="start" halo>第 100 箱</T></Fade>
        <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'invite']]} x={1330} y={1200} h={920} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'both', enter: 'fade', pad: .8, cues: [{ at: { line: 0, f: .35 }, sfx: 'drop' }],
      lines: [
        { who: 'narrator', text: '抽走六十四箱，矮下去四格。再添六十四箱，长高不到三格。' },
        { who: 'aman', text: '一样多的钱，丢了比赚了疼！', style: 'realizing' },
      ],
      scene: c => { const K = 42, y = 690, a = ramp(c.t, c.at(0, .15), c.at(0, .4)), b = ramp(c.t, c.at(0, .6), c.at(0, .85)); return <g><Backdrop set="silk" /><Rule x={110} y={y} K={K} x1={1240} n={13} />
        {([[270, '剩 36'], [640, '本来 100'], [1010, '添到 164']] as const).map(([x, s], i) => <T key={i} x={x} y={764} size={42}>{s}</T>)}
        <Thin x={270} y={y} n={36} K={K} /><Thin x={270 - a * 150} y={y + a * 60} n={100} from={36} K={K} color="#cf7a5c" o={(1 - a) * .95} />
        <Thin x={640} y={y} n={100} K={K} /><Thin x={1010} y={y} n={100} K={K} cap={b < .02} /><Thin x={1010} y={y - (1 - b) * 140} n={164} from={100} K={K} color="#7fae86" o={b} />
        <g opacity={a}><path d={`M400 ${y - 10 * K}V${y - 6 * K}M386 ${y - 6 * K - 16}l14 18l14 -18`} fill="none" stroke={C.zhusha} strokeWidth="7" strokeLinecap="round" /><T x={424} y={y - 8 * K + 16} size={52} anchor="start" halo color={C.zhusha}>−4</T></g>
        <g opacity={b}><path d={`M1140 ${y - 10 * K}V${y - u(164) * K}M1126 ${y - u(164) * K + 18}l14 -18l14 18`} fill="none" stroke={C.shilv} strokeWidth="7" strokeLinecap="round" /><T x={1164} y={y - 11.2 * K + 16} size={52} anchor="start" halo color={C.shilv}>+2.8</T></g>
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'shock']]} x={1430} y={1190} h={800} face="L" shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'price', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .6 }, sfx: 'pluck' }],
      lines: [
        { who: 'laozhou', text: '照阿满这个脾气，不买，十回里九回十格，一回六格。平均九格六。', style: 'working it out' },
        { who: 'laozhou', text: '九格六，抵得上稳稳的九十二箱。所以，她最多肯出七箱八。', style: 'concluding' },
      ],
      scene: c => { const K = 40, y = 660, a = ramp(c.t, c.at(0, .2), c.at(0, .8), E.lin), m = ramp(c.t, c.at(0, .85), c.at(0, 1)), z = ramp(c.t, c.at(1, .1), c.at(1, .4)); return <g><Backdrop set="silk" /><Rule x={90} y={y} K={K} x1={890} n={10} step={2} />
        {Array.from({ length: 10 }, (_, i) => <Thin key={i} x={135 + i * 76} y={y} n={i === 6 ? 36 : 100} K={K} w={66} o={clamp(a * 10 - i)} color={i === 6 ? '#cf7a5c' : '#d9a441'} />)}
        {m > 0 && <><path d={`M90 ${y - eu(W0) * K}H${lerp(90, 1090, m)}`} stroke={C.zhusha} strokeWidth="6" strokeDasharray="16 10" /><T x={96} y={y - 10 * K - 34} size={44} anchor="start" color={C.zhusha} o={m}>{`平均 ${fmt(eu(W0), 1)} 格`}</T></>}
        <Thin x={1040} y={y} n={eu(W0) ** 2} K={K} w={170} o={z} color="#7fae86" /><T x={1040} y={730} size={42} color={C.shilv} o={z}>{`稳稳的 ${fmt(eu(W0) ** 2, 2)}`}</T><T x={480} y={730} size={42} o={a}>九回 100，一回 36</T>
        <Formula c={c} at={c.at(1, .5)} x={640} y={130} size={74} tex={String.raw`100-\k{a}{92.16}=\k{e}{7.84}`} parts={{ a: { at: c.at(1, .5), color: C.shilv }, e: { at: c.at(1, .65), color: C.zhusha } }} />
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1, .5), 'wait']]} x={1400} y={1200} h={860} shadow={false} />
      </g> },
    },
    {
      kind: 'dial', id: 'rich', enter: 'fade', min: 100, max: 1000, step: 50, start: 100, auto: 800, show: '{} 箱', bands: [{ max: 350, id: 'thin' }, { max: 1000, id: 'thick' }],
      lines: [{ who: 'husan', text: '那我呢？等我发了财，还怕这个？', style: 'daydreaming' }],
      prompt: '家底厚起来，还肯为这六十四箱出多少？',
      scene: c => { const w = +c.vars.rich, K = 15.5, y = 700; return <g><Backdrop set="silk" /><path d={`M80 ${y}H1240`} stroke={C.mo} strokeWidth="5" />
        <Thin x={250} y={y} n={w - LOSS} K={K} w={230} /><Thin x={250} y={y} n={w} from={w - LOSS} K={K} w={230} color="#cf7a5c" /><T x={400} y={y - (u(w) + u(w - LOSS)) / 2 * K + 14} size={42} anchor="start" color={C.zhusha}>这 64 箱</T>
        <T x={960} y={210} size={48}>最多肯出</T><BigNum v={fee(w)} x={960} y={360} size={150} unit="箱" fmt={v => fmt(v, 2)} color={C.zhusha} />
        <path d="M700 520H1220" stroke={C.mo} strokeWidth="5" /><path d={`M700 520H${700 + (fee(w) - fair) / 1.5 * 520}`} stroke={C.zhusha} strokeWidth="16" /><circle cx={700 + (fee(w) - fair) / 1.5 * 520} cy="520" r="20" fill={C.zhusha} stroke={C.mo} strokeWidth="4" /><T x={700} y={590} size={40}>胡三的账 6.4</T>
        <Actor c={c} who="husan" pose="whisper" x={1430} y={1160} h={760} shadow={false} />
      </g> },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', cues: [{ at: { line: 1, f: .2 }, sfx: 'coins', gain: .6 }],
      lines: { by: 'rich', cases: {
        thin: why('家底再厚些，这一刀就不疼了。'), thick: why('家底厚了，这一刀不疼，就不肯多出了。'),
      }, fallback: why('家底厚了，这一刀就不疼了。') },
      scene: c => <g><Backdrop set="bank" />
        <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'giggle']]} x={1090} y={852} h={500} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'proud']]} x={470} y={850} h={500} />
        <Fade c={c} from={c.at(1, .1)}><rect x={90} y={70} width="1420" height="250" rx="10" fill={C.juanLight} stroke={C.zhe} strokeWidth="5" />{Array.from({ length: 100 }, (_, i) => { const x = 130 + i % 25 * 55.8, y = 120 + Math.floor(i / 25) * 56, bad = SUNK.includes(i); return bad ? <g key={i} transform={`translate(${x} ${y - 4}) rotate(52)`}><Prop name="skiff" x={0} y={12} w={44} shadow={false} /></g> : <Prop key={i} name="skiff" x={x} y={y + sway(c.t, 3, 1.7, i / 7)} w={46} shadow={false} /> })}{[0, 1, 2, 3].map(k => <path key={k} d={`M106 ${124 + k * 56}H1494`} stroke={C.shiqing} strokeWidth="5" />)}</Fade>
      </g>,
    },
    {
      kind: 'shot', id: 'thick', enter: 'fade', pad: 1.7, cues: [{ at: { line: 1, dt: .75 }, sfx: 'drum', gain: 1 }],
      lines: [
        { who: 'husan', text: '胆小！我拿全部家当，去赌一条船！', style: 'swaggering' },
        { who: 'husan', text: '呃……就剩这一枚。怎么这么沉？', style: 'straining, then puzzled' },
      ],
      scene: c => { const t0 = c.at(1) + .45, q = ramp(c.t, t0, t0 + .35, E.in), hit = t0 + .35, sh = c.t > hit ? Math.exp(-(c.t - hit) * 7) * 12 * Math.sin(c.t * 60) : 0, w = 250, hgt = 200, x = 640, y = 800; return <g transform={`translate(0 ${sh})`}><Cam c={c} path={[[0, 860, 450, 1.05], [c.at(1), 860, 450, 1.05], [hit + .3, 760, 500, 1.22]]}><Backdrop set="market" />
        <Actor c={c} who="aman" pose={[[0, 'doubt'], [hit, 'shock']]} x={1270} y={848} h={570} face="L" />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug'], [t0, 'panic'], [hit + .5, 'broke']]} x={940} y={846} h={590} />
        {q > 0 && <g transform={`translate(${lerp(230, 0, q)} ${(1 - q) * -300})`}><path d={`M${x - w / 2} ${y - hgt}V${y}A${w / 2} 30 0 0 0 ${x + w / 2} ${y}V${y - hgt}Z`} fill="#c98f35" stroke={C.mo} strokeWidth="6" /><path d={`M${x + w * .32} ${y - hgt}V${y + 20}`} stroke="#6d4414" strokeWidth="40" opacity=".3" /><path d={`M${x - w * .36} ${y - hgt}V${y + 16}`} stroke="#fff0be" strokeWidth="14" opacity=".5" /><ellipse cx={x} cy={y - hgt} rx={w / 2} ry="34" fill="#efc868" stroke={C.mo} strokeWidth="6" /><path d={`M${x - 26} ${y - hgt}L${x} ${y - hgt - 13}L${x + 26} ${y - hgt}L${x} ${y - hgt + 13}Z`} fill="#6d4414" /></g>}
      </Cam></g> },
    },
  ],
}
function why(first: string): Line[] { return [{ who: 'qianpo', text: first, style: 'matter of fact' }, { who: 'qianpo', text: '我保一百条船，沉几条都赔得起。所以这生意，两头都愿意。', style: 'pleased' }] }
export default film

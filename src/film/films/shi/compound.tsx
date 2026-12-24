import { useId } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, Clip, CoinRain, E, Fade, Formula, Pile, Ring, Scroll, Seal, Slip, Stack, T, Tag, Timeline, Underline, clamp, fmt, lerp, ramp, spot, stackH, track, type Film, type FrameCtx } from '../../kit/index.ts'

// 全片只有这几个数，画面和台词都从这里来。一枚铜钱代表 100 元
const P = 100, R = .08, Y = 60, WAN = P * (1 + R) ** Y // 10,125.71
const simple = (t: number, r = R) => P * (1 + r * t), comp = (t: number, r = R) => P * (1 + r) ** t
const yuan = (v: number) => fmt(v, v < 1000 && v % 1 ? 2 : 0), coins = (v: number) => v / 100

/** 那张旧条子。fold 是抬头折着（1）还是翻开（0）；stain 是伞油渍；last 是最后一行写的字 */
function Note({ x, y, h, rot = 0, fold = 1, stain = 1, last = '息不滚本', lastO = 0, lastColor = C.mo }: { x: number; y: number; h: number; rot?: number; fold?: number; stain?: number; last?: string; lastO?: number; lastColor?: string }) {
  const w = h * .547, s = h * .083, col = w * .235, top = -h * .36, cut = w * (.5 - .262 * fold)
  // 一大滩、旁边溅出几小滴；中间淡、边上一圈深，跟真的油渍一样
  const id = useId(), blots = [[-.31, -.2, .3], [-.36, .02, .17], [-.17, -.36, .06], [-.2, .1, .035], [-.4, .19, .05]] as const
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}><Clip x={-w} y={-h} w={w + cut} h={h * 2}><Slip x={0} y={0} h={h}>
    <g data-loose={fold > .3 ? '' : undefined}><Col text="借据" x={w * .36} y={top} s={s * 1.25} color={C.zhusha} /></g>
    <Col text="本金一百元" x={w * .345 - col} y={top} s={s} /><Col text="年利八厘" x={w * .345 - col * 2} y={top} s={s} />
    <Col text={last} x={w * .345 - col * 3} y={top} s={s} o={lastO} color={lastColor} />
    {stain > 0 && <g opacity={stain}><radialGradient id={id}><stop offset="0" stopColor="#7a5216" stopOpacity=".5" /><stop offset=".66" stopColor="#7a5216" stopOpacity=".46" /><stop offset=".84" stopColor="#5e3a0c" stopOpacity=".56" /><stop offset="1" stopColor="#7a5216" stopOpacity="0" /></radialGradient>
      {lastO <= 0 && <g data-loose="" opacity=".42" style={{ filter: `blur(${s * .085}px)` }}><Col text="息不滚本" x={w * .345 - col * 3} y={top} s={s} /></g>}
      <g style={{ mixBlendMode: 'multiply' }}>{blots.map(([bx, by, r], i) => <ellipse key={i} cx={bx * w} cy={by * h} rx={r * w * (i ? 1 : .92)} ry={r * w * (i ? 1.1 : 1.45)} fill={`url(#${id})`} transform={`rotate(${i * 40 - 12} ${bx * w} ${by * h})`} />)}</g></g>}
  </Slip></Clip>
    {fold > .02 && <><path d={`M${cut - 1} ${-h * .492}L${cut - w * .05 * fold} ${-h * .487}L${cut - w * .035 * fold} ${h * .484}L${cut - 1} ${h * .488}Z`} fill="#8a6a3a" opacity=".38" /><path d={`M${cut} ${-h * .492}V${h * .488}`} stroke="#5a3f1c" strokeWidth={h * .006} /></>}</g>
}
const Col = ({ text, x, y, s, color, o = 1 }: { text: string; x: number; y: number; s: number; color?: string; o?: number }) => <g opacity={o}>{[...text].map((ch, i) => <T key={i} x={x} y={y + i * s * 1.18 + s * .36} size={s} color={color}>{ch}</T>)}</g>

const Money = ({ c, v, x, y, size = 110, label, color }: { c?: FrameCtx; v: number; x: number; y: number; size?: number; label?: string; color?: string }) => <><BigNum v={v} x={x} y={y} size={size} fmt={yuan} unit="元" color={color} />{label && <T x={x} y={y - size * 1.05} size={40} halo>{label}</T>}{c && null}</>

/** 拨利率：左边一直是 8% 的那堆，右边随拨杆变 */
function Rates({ c, diff }: { c: FrameCtx; diff?: boolean }) {
  const r = +c.vars.rate / 100, v = comp(Y, r), d = Math.log(2) / Math.log(1 + r), n = Math.floor(Y / d), gap = Math.round(v) - Math.round(WAN), k = diff ? ramp(c.t, .2, .7) : 0
  return <Cam c={c} path={diff ? [[0, 800, 450, 1], [c.dur, 850, 470, 1.08]] : [[0, 800, 450, 1]]}><Backdrop set="bank" depth={1} />
    <Pile x={400} y={664} n={coins(WAN)} w={92} per={21} cols={5} /><Tag x={400} y={398} size={38}>年利率 8%</Tag>
    <Pile x={1110} y={664} n={coins(v)} w={92} per={26} cols={7} />{!diff && <Tag x={1110} y={664 - Math.min(26, coins(v)) * 9.7 - 100} size={38}>{`年利率 ${c.vars.rate}%`}</Tag>}
    <path d="M250 34H1420V152H250Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="3" /><T x={420} y={106} size={38}>{`${fmt(d, 1)} 年翻一倍`}</T>
    <Timeline x={620} y={78} w={740} to={Y} now={Y} coin={false} ticks={Array.from({ length: n }, (_, i): [number, string] => [(i + 1) * d, (n - 1 - i) % (n > 5 ? 2 : 1) ? '' : `${2 ** (i + 1)} 倍`])} size={34} />
    <BigNum v={v} x={800} y={292} size={120} fmt={yuan} unit="元" color={gap < 0 ? C.shiqing : gap > 0 ? C.zhusha : C.mo} />
    {gap !== 0 && k > 0 && <T x={760} y={372} size={56} halo o={k} color={gap < 0 ? C.shiqing : C.zhusha}>{`${gap < 0 ? '少' : '多'}了 ${yuan(Math.abs(gap))}`}</T>}
  </Cam>
}

const film: Film = {
  id: 'compound', title: '一把伞钱', music: 'xing',
  logline: '六十年前的一张条子，一百块钱，利滚利。阿满以为自己发财了。',
  poster: { beat: 'knock', t: 3.4 },
  beats: [
    {
      kind: 'shot', id: 'knock', enter: 'cut', cues: [{ at: .2, sfx: 'wood', gain: .4 }, { at: { line: 0, dt: 1.6 }, sfx: 'page' }],
      lines: [
        { who: 'qianpo', text: '阿满，我娘留下的箱子里，翻出你家一张条子。' },
        { who: 'aman', text: '一百块，六十年前的？嗐，一把伞钱。', style: 'waving it off, amused' },
      ],
      scene: c => {
        const qx = track(c.t, [[0, 1820], [1.9, 1230, E.out]]), hand = spot('qianpo', 'invite', 'hand', { x: qx, y: 850, h: 690 })
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 830, 500, 1.2]]}>
          <Backdrop set="shop" />
          <Actor c={c} who="aman" pose="proud" x={500} y={848} h={690} />
          <Actor c={c} who="qianpo" pose="invite" x={[[0, 1820], [1.9, 1230, E.out]]} y={850} h={690}><Note x={hand[0] - 14} y={hand[1] - 62} h={210} rot={-10} /></Actor>
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'slip', cues: [{ at: 0, sfx: 'page' }],
      lines: [{ who: 'laozhou', text: '年利八厘，就是百分之八。要是利滚利，滚了六十年……', style: 'teasing, trailing off' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 700, 430, 1.1]]}>
        <Backdrop set="shop" soft={1} dim={.25} />
        <Actor c={c} who="laozhou" pose="abacus" x={1190} y={1250} h={1130} shadow={false} />
        <Note x={500} y={395} h={700} rot={-3} />
        {c.t > c.at(0, .1) && <Ring x={440} y={275} rx={66} ry={160} p={ramp(c.t, c.at(0, .1), c.at(0, .3))} />}
      </Cam>,
    },
    {
      kind: 'guess', id: 'guess', min: 0, max: 20000, step: 100, start: 500, auto: 1500, truth: WAN, show: '{} 元',
      lines: [{ who: 'laozhou', text: '一百块，现在变成多少？猜猜看。', style: 'teasing' }],
      prompt: '100 元，年利率 8%，利滚利，60 年后有多少？',
      scene: c => { const v = +c.vars.guess; return <Cam c={c} path={[[0, 800, 450, 1.04]]}>
        <Backdrop set="study" />
        <Stack x={640} y={664} n={1} w={120} /><Tag x={640} y={560} size={36}>六十年前</Tag>
        <Pile x={1040} y={672} n={coins(v)} w={92} per={15} cols={5} />
        <Money v={v} x={1040} y={238} label="你猜的" size={104} />
        <Actor c={c} who="aman" pose="think" x={215} y={1210} h={1080} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'straight', enter: 'scroll', cues: [{ at: 1, sfx: 'page' }],
      lines: [{ who: 'aman', text: '这有什么难？一年八块，六十年四百八，加上本钱，五百八呗。', style: 'rattling off mental arithmetic, confident' }],
      scene: c => {
        const yr = Y * ramp(c.t, c.at(0, .3), c.at(0, .8), E.io), x0 = 590, w = 780, base = 588, k = .6, X = (t: number) => x0 + t / Y * w, H = (v: number) => base - v * k
        return <g><Backdrop set="silk" dim={.12} />
          <Scroll x={985} y={405} w={1190} h={790} open={ramp(c.t, .25, 1.25, E.out)}>
            <g opacity={ramp(c.t, c.at(0, .2), c.at(0, .3))}><rect x={x0} y={H(P)} width={w * yr / Y} height={P * k} fill={C.zheshi} /><path d={`M${x0} ${H(P)}L${X(yr)} ${H(P)}L${X(yr)} ${H(simple(yr))}Z`} fill={C.shilv} />
              {Array.from({ length: Math.floor(yr) }, (_, i) => <path key={i} d={`M${X(i + 1)} ${H(P)}V${H(simple(i + 1))}`} stroke="#e9f0da" strokeWidth="2" opacity=".45" />)}</g>
            <Timeline x={x0} y={base + 4} w={w} to={Y} now={yr} ticks={[[0, '存下'], [20, '20 年'], [40, '40 年'], [60, '60 年']]} size={36} p={ramp(c.t, .7, 1.5)} />
            {yr > 14 && <T x={X(yr * .5)} y={H(P * .33)} size={38} color="#f6e6c8">本钱 100</T>}
            {yr > 45 && <T x={X(44)} y={H(P + 88)} size={38} color="#f6e6c8">每年 8 块，8 × 60</T>}
            {c.t > c.at(0, .28) && <BigNum v={simple(yr)} x={800} y={262} size={130} fmt={v => yuan(Math.round(v))} unit="元" halo={false} />}
          </Scroll>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.dur - 1.7, 'proud']]} x={235} y={862} h={720} />
        </g>
      },
    },
    {
      kind: 'shot', id: 'snow', enter: 'fade', pad: .9, cues: [{ at: { line: 1, f: .06 }, sfx: 'coin' }, { at: { line: 1, f: .34 }, sfx: 'coin' }, { at: { line: 1, f: .8 }, sfx: 'coins' }, { at: { line: 2, dt: 0 }, sfx: 'gong', gain: .5 }],
      lines: { by: 'guess', cases: {
        low: snow('你猜少啦。看好了。'), near: snow('哟，行家。看好了。'), high: snow('没那么夸张。看好了。'),
      }, fallback: snow('看好了。') },
      scene: c => {
        const y1 = c.at(1, .06), y2 = c.at(1, .34), go = c.at(1, .74), e = c.at(2), yr = track(c.t, [[y1, 0], [y1 + .5, 1], [y2, 1], [y2 + .5, 2], [go, 2], [e, Y, x => x ** .82]]), v = comp(yr), big = ramp(c.t, e, e + .3)
        const near = clamp((3 - yr) * 1.5), k1 = ramp(c.t, y1, y1 + .45, E.back), k2 = ramp(c.t, y2, y2 + .45, E.back), k3 = ramp(c.t, c.at(1, .5), c.at(1, .58))
        return <Cam c={c} path={[[0, 830, 735, 3.3], [go, 850, 728, 3.1], [e, 800, 450, 1], [c.dur, 800, 470, 1.05]]}>
          <Backdrop set="bank" />
          <Actor c={c} who="aman" pose={[[0, 'think'], [e - .5, 'shock']]} x={300} y={838} h={600} />
          <Actor c={c} who="laozhou" pose="abacus" x={1330} y={838} h={600} />
          <Pile x={800} y={818} n={yr <= 2 ? 1 : coins(v)} w={150} per={21} cols={5} drop={yr < 58} />
          {near > 0 && <g opacity={near}><T x={800} y={668} size={17} halo>{yr < .5 ? '存下' : `第 ${Math.round(yr)} 年`}</T><BigNum v={v} x={800} y={706} size={36} fmt={x => fmt(x, 2)} unit="元" />
            {k1 > 0 && <><Stack x={925} y={790} n={1} w={38 * k1} /><T x={925} y={808} size={14} halo>8 元</T></>}
            {k2 > 0 && <><Stack x={990} y={790} n={1} w={38 * k2} /><T x={990} y={808} size={14} halo>8 元</T></>}
            {k3 > 0 && <><Arrow from={[925, 768]} to={[985, 745]} bend={.35} w={2.6} p={k3} /><Stack x={1003} y={752} n={1} w={12} shadow={false} /><T x={1016} y={752} size={14} anchor="start" halo color={C.zhusha} o={k3}>0.64</T></>}</g>}
          {yr > 3.2 && <><T x={800} y={150} size={46} halo>{`第 ${Math.round(yr)} 年`}</T><BigNum v={v} x={800} y={285} size={130 + 26 * big} fmt={yuan} unit="元" color={big > .5 ? C.zhusha : C.mo} /></>}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'why', enter: 'ink', cues: [{ at: { line: 0, f: .74 }, sfx: 'whoosh', gain: .5 }],
      lines: [{ who: 'narrator', text: '五百八，是每年加一份，叫单利。一万，是每年乘一回，叫复利。年数不趴在底下了，它爬到了肩膀上。' }],
      scene: c => {
        const t0 = c.at(0), half = c.at(0, .38), climb = c.at(0, .74), fly = ramp(c.t, climb, climb + 1.1), x = lerp(854, 910, fly), y = lerp(309, 519, fly) - Math.sin(fly * Math.PI) * 110
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.dur, 760, 450, 1.03]]}><Backdrop set="study" dim={.3} soft={1} />
          <Scroll x={655} y={410} w={1330} h={740} open={ramp(c.t, .1, 1.1, E.out)}>
            <Fade c={c} from={t0 + .3}><T x={172} y={310} size={60} color={C.zheshi}>单利</T></Fade>
            <Fade c={c} from={half}><T x={172} y={554} size={60} color={C.shiqing}>复利</T></Fade>
            </Scroll>
          {fly > 0 && fly < 1 && <T x={x} y={y} size={lerp(66, 48, fly)} color={C.zhusha}>60</T>}
          <Actor c={c} who="laozhou" pose="write" x={1390} y={1010} h={860} shadow={false} />
          <Formula c={c} at={t0 + .2} x={735} y={288} size={62} tex={String.raw`\k{p}{100}\times(1+\k{r}{8\%}\times\k{n}{60})=\k{f}{580}`} parts={{ p: { at: t0 + .2, color: C.zheshi }, r: { at: t0 + .5 }, n: { at: t0 + .8, color: C.zhusha }, f: { at: t0 + 1.6 } }} />
          <Formula c={c} at={half + .1} x={735} y={532} size={62} tex={String.raw`\k{p}{100}\times(1+\k{r}{8\%})^{\k{n}{60}}=\k{f}{10{,}126}`} parts={{ p: { at: half + .1, color: C.zheshi }, r: { at: half + .3 }, n: { at: climb + 1, color: C.zhusha }, f: { at: half + 1.2 } }} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'double', cues: [0, 1, 2, 3, 4, 5].map(i => ({ at: { line: 0, f: .52 + i * .075 }, sfx: 'coin' as const, gain: .3 + i * .05 })),
      lines: [{ who: 'laozhou', text: '有个心算的法子：七十二除以八，九年翻一番。六十年，翻了六回半还多。', style: 'sharing a trade secret' }],
      scene: c => {
        const yr = track(c.t, [[c.at(0, .42), 0], [c.at(0, .5), 9], [c.at(0, .6), 9], [c.at(0, .97), Y, E.lin]]), t72 = c.at(0, .24), hop = ramp(c.t, c.at(0, .42), c.at(0, .5)), x0 = 560, w = 900, base = 706, X = (t: number) => x0 + t / Y * w, gap = 4.7
        return <Cam c={c} path={[[0, 420, 330, 1.75], [t72 - .7, 440, 335, 1.8], [t72 + .1, 800, 450, 1]]}><Backdrop set="silk" />
          <T x={672} y={210} size={128} anchor="end" o={ramp(c.t, t72, t72 + .3)}>72</T><T x={850} y={210} size={128} anchor="end" o={ramp(c.t, t72 + .6, t72 + .9)}>÷ 8</T><T x={880} y={210} size={128} anchor="start" color={C.zhusha} o={ramp(c.t, t72 + 1.2, t72 + 1.5)}>= 9 年</T><Underline x={930} y={246} w={300} p={ramp(c.t, t72 + 1.5, t72 + 2)} />
          {hop > 0 && <g opacity={1 - ramp(yr, 14, 22)}><Arrow from={[X(0), base - 96]} to={[X(9), base - 96]} bend={-.55} w={8} p={hop} /><T x={X(4.5)} y={base - 166} size={44} color={C.zhusha} o={hop}>翻一倍</T></g>}
          {[0, 9, 18, 27, 36, 45, 54, 60].map(t => { const n = coins(comp(t)), k = ramp(yr, t - 4, t); return t === 0 || k > 0 ? <g key={t}><Stack x={X(t)} y={base} n={n * (t ? k : 1)} w={86} gap={gap} seed={t} drop={k < 1} />{(t === 0 || k >= 1) && <T x={X(t) - (t === 54 ? 26 : 0)} y={base - stackH(n, 92, gap) - 18} size={t === 60 ? 50 : 38} color={t === 60 ? C.zhusha : C.touqing}>{t === 60 ? yuan(comp(t)) : t ? `${2 ** (t / 9)} 倍` : '100'}</T>}</g> : null })}
          <Timeline x={x0} y={base + 8} w={w} to={Y} now={yr} coin={false} ticks={[[0, '0'], [9, '9'], [18, '18'], [27, '27'], [36, '36'], [45, '45'], [54, '54'], [60, '60 年']]} size={36} />
          <Actor c={c} who="laozhou" pose="abacus" face="R" x={235} y={850} h={690} />
        </Cam>
      },
    },
    {
      kind: 'dial', id: 'rate', min: 2, max: 10, step: .5, start: 8, auto: 6, show: '{}%', bands: [{ max: 6.5, id: 'less' }, { max: 7.5, id: 'near' }, { max: 8, id: 'same' }, { max: 9, id: 'near' }, { max: 10, id: 'more' }],
      lines: [{ who: 'narrator', text: '利率你来拨。只差一两个点，六十年后差多少？' }],
      prompt: '拨一拨年利率，看 100 元 60 年后变成多少',
      scene: c => <Rates c={c} />,
    },
    {
      kind: 'shot', id: 'react', enter: 'cut', pad: .3,
      lines: { by: 'rate', cases: {
        less: [{ who: 'narrator', text: '才低这么一点，一大半没了。' }], near: [{ who: 'narrator', text: '差一点点，就差出几千块。' }],
        same: [{ who: 'narrator', text: '八个点，没舍得动。' }], more: [{ who: 'narrator', text: '才高这么一点，成了两三倍。' }],
      }, fallback: [] },
      scene: c => <Rates c={c} diff />,
    },
    {
      kind: 'shot', id: 'rich', cues: [{ at: { line: 0, dt: .2 }, sfx: 'coins' }],
      lines: [
        { who: 'aman', text: '不管几个点，我有一万块了！发财啦！', style: 'whooping with joy' },
        { who: 'qianpo', text: '孩子，你再看看抬头那两个字。', style: 'quietly enjoying this' },
      ],
      scene: c => { const j = c.who === 'aman' ? Math.abs(Math.sin(c.t * 7)) * 34 : 0; return <Cam c={c} path={[[0, 640, 420, 1.12], [c.at(1) - .1, 640, 420, 1.16], [c.at(1) + 1.1, 1010, 430, 1.42], [c.dur, 1030, 430, 1.48]]}>
        <Backdrop set="shop" soft={.85} />
        <Actor c={c} who="aman" pose="cheer" x={520} y={870 - j} h={760} shadow={j < 2} />
        <Actor c={c} who="qianpo" pose="weigh" x={1180} y={870} h={760} />
        <CoinRain c={c} from={.3} x={560} y={850} n={26} spread={820} d={2.2} w={64} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'twist', enter: 'cut', cues: [{ at: .5, sfx: 'page' }, { at: 1.1, sfx: 'drum', gain: .9 }], lead: 1.3,
      lines: [
        { who: 'aman', text: '借……借据？', style: 'voice cracking, tiny' },
        { who: 'qianpo', text: '你爷爷做头一把伞的本钱，跟我娘借的。', style: 'matter-of-fact' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.05], [1, 930, 330, 1.35, E.out], [c.dur, 900, 400, 1.18]]}>
        <Backdrop set="shop" soft={1} dim={.42} />
        <Note x={1060} y={430} h={760} rot={2} fold={1 - ramp(c.t, .4, 1.1)} />
        {c.t > 1.1 && <Ring x={1206} y={185} rx={68} ry={104} p={ramp(c.t, 1.15, 1.7)} />}
        <Actor c={c} who="aman" pose={[[0, 'think'], [1.15, 'shock']]} x={360} y={1190} h={1060} shadow={false} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'blade', enter: 'fade', cues: [{ at: { line: 0, f: .62 }, sfx: 'drum' }],
      lines: [{ who: 'narrator', text: '复利不认人。存钱的时候，它替你干活；欠钱的时候，它替别人干活。' }],
      scene: c => {
        const mid = c.at(0, .62), turn = ramp(c.t, mid - .3, mid + .15), a = ramp(c.t, c.at(0, .3), c.at(0, .42)) * (1 - ramp(c.t, mid - .6, mid - .3)), b = ramp(c.t, mid + .2, mid + .7), b2 = ramp(c.t, mid + .7, mid + 1.2)
        return <Cam c={c} path={[[0, 800, 450, 1.06], [c.dur, 800, 450, 1]]}><Backdrop set="bank" dim={.1 + .34 * turn} />
          <Actor c={c} who="aman" pose={[[0, 'cheer'], [mid, 'shock']]} x={270} y={838} h={640} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [mid + .5, 'invite']]} x={1340} y={838} h={640} />
          <Pile x={800} y={800} n={coins(WAN)} w={120} per={21} cols={5} />
          <g transform={`translate(800 230) scale(${Math.max(.05, Math.abs(1 - 2 * turn))} 1)`}><Seal x={0} y={0} text={turn < .5 ? '存' : '欠'} size={190} rot={0} color={turn < .5 ? C.shilv : C.zhusha} /></g>
          {a > 0 && <Arrow from={[620, 520]} to={[430, 450]} bend={.28} p={a} w={15} color={C.nijin} />}
          {b > 0 && <><Arrow from={[430, 450]} to={[620, 520]} bend={-.28} p={b} w={15} /><Arrow from={[985, 520]} to={[1140, 450]} bend={-.3} p={b2} w={15} /></>}
        </Cam>
      },
    },
    {
      kind: 'choose', id: 'line', auto: 'simple',
      lines: [
        { who: 'laozhou', text: '慢着。最后一行，让伞油糊住了。', style: 'perking up' },
        { who: 'narrator', text: '想救阿满，那行字写的最好是什么？' },
      ],
      prompt: '哪一行字，能让阿满少还最多的钱？',
      options: [{ id: 'rate', text: '利率减一厘' }, { id: 'simple', text: '利息不并进本金' }, { id: 'wait', text: '宽限一年再还' }],
      scene: c => { const v = String(c.vars.line), pick = v ? 1 : 0; return <Cam c={c} path={[[0, 800, 420, 1.05], [c.dur, 760, 390, 1.16]]}>
        <Backdrop set="study" soft={1} dim={.2} />
        <Actor c={c} who="laozhou" pose="write" x={1200} y={1080} h={1000} shadow={false} />
        <Note x={620} y={345} h={650} rot={-2} fold={0} stain={1 - .75 * pick} last={LINES[v] ?? ''} lastO={pick} lastColor={C.zhusha} />
        {!pick && <Ring x={468} y={250} rx={62} ry={168} p={ramp(c.since(0), 1, 1.8)} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'read', cues: [{ at: { line: 1, dt: 0 }, sfx: 'stamp', gain: .8 }], pad: .7,
      lines: { by: 'line', cases: {
        rate: read('减一厘？那也还得五千八。'), simple: read('好眼力。只算本钱的利息。'), wait: read('多滚一年，更多了，一万零九百多。'),
      }, fallback: read('来，看看。') },
      scene: c => {
        const pick = String(c.vars.line), mid = pick === 'rate' ? comp(Y, .07) : pick === 'wait' ? comp(Y + 1) : WAN, s1 = c.since(1), v = s1 < 0 ? lerp(WAN, mid, ramp(c.since(0), .4, 1.4)) : lerp(mid, simple(Y), ramp(s1, .9, 2.1, E.out))
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.05]]}><Backdrop set="study" dim={.08} />
          <Pile x={1130} y={735} n={coins(v)} w={104} per={21} cols={5} />
          <BigNum v={v} x={1130} y={260} size={128} fmt={yuan} unit="元" color={c.since(1) > 2 ? C.shilv : C.zhusha} />
          <Note x={600} y={385} h={690} rot={-2} fold={0} stain={1 - ramp(s1, 0, .7)} lastO={ramp(s1, .1, .7)} />
          {s1 > .8 && <Ring x={441} y={278} rx={66} ry={180} p={ramp(s1, .8, 1.5)} />}
          <Actor c={c} who="aman" pose={c.since(2) >= 0 ? 'cheer' : 'shock'} x={c.since(2) >= 0 ? 130 : 190} y={1010} h={840} shadow={false} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 1.6, cues: [{ at: { line: 2, dt: .6 }, sfx: 'pluck' }],
      lines: [
        { who: 'narrator', text: '四个字，值九千五百多块。', rest: .3 },
        { who: 'qianpo', text: '你铺子新借的那笔，一年结一回息，还是一月结一回？', style: 'over her shoulder, sly' },
        { who: 'aman', text: '……这也有讲究？', style: 'sinking feeling' },
      ],
      scene: c => {
        const t1 = c.at(1)
        return <Cam c={c} path={[[0, 790, 445, 1.02], [t1, 790, 455, 1.03], [c.dur, 940, 520, 1.22]]}>
          <Backdrop set="shop" />
          <Fade c={c} from={.9} to={t1 - .1}><T x={215} y={150} size={44} halo>{`${yuan(WAN)} − ${yuan(simple(Y))} =`}</T><BigNum v={Math.round(WAN) - simple(Y)} x={215} y={258} size={104} unit="元" color={C.zhusha} /></Fade>
          <Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(2) - .1, 'shock']]} x={640} y={850} h={680} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [t1, 'invite']]} x={[[.9, 1080], [t1 - .1, 1250, E.lin]]} face={[[0, 'R'], [t1 + .1, 'L']]} y={850} h={680} />
        </Cam>
      },
    },
  ],
}
function snow(first: string): import('../../kit/index.ts').Line[] {
  return [{ who: 'laozhou', text: first }, { who: 'narrator', text: '第一年，八块。第二年，那八块也跟着生利息。一年叠一年……' }, { who: 'laozhou', text: '一万零一百二十六。', style: 'in Mandarin Chinese, matter-of-fact' }]
}
function read(first: string): import('../../kit/index.ts').Line[] {
  return [{ who: 'laozhou', text: first }, { who: 'laozhou', text: '好在写的是：息不滚本。', style: 'relieved, a small smile' }, { who: 'aman', text: '五百八！我还得起！', style: 'huge relief' }]
}
const LINES: Record<string, string> = { rate: '减利一厘', simple: '息不滚本', wait: '宽限一年' }
export default film

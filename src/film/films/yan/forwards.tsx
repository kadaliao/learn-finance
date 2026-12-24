import { Actor, Arrow, Backdrop, BigNum, Board, Boat, C, Cam, Coin, E, Fade, Pile, Prop, Seal, Shadow, Slip, Stroke, T, Tag, Umbrella, arc, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { signed } from './_yan.tsx'

// 桐油今天每吨 6,000，年利 4%，存一年；客商出 6,400；第二年市价 5,000
const S = 6000, R = .04, BID = 6400, LATER = 5000
const INT = S * R, F = S + INT, KEEP = BID - F, COIN = INT / 12 // 240、6,240、160；一枚利息钱 20
const yuan = (v: number) => fmt(v, 0)

/** 长了腿的油坛子。(x,y) 是脚底；n 是背上的利息钱；step 是走了多少（决定迈步） */
function Jar({ x, y, h = 260, n = 0, step = 0, rot = 0 }: { x: number; y: number; h?: number; n?: number; step?: number; rot?: number }) {
  const k = h / 260, a = Math.sin(step) * 17, hop = Math.abs(Math.cos(step)) * 7
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}><Shadow x={0} y={0} rx={78} />
    {[a, -a].map((q, i) => <g key={i} transform={`translate(${i ? 26 : -22} -64) rotate(${q})`}><path d="M0 0V50" stroke={C.zhe} strokeWidth="24" strokeLinecap="round" /><path d="M0 0V50" stroke="#7a4b2a" strokeWidth="16" strokeLinecap="round" /><path d="M-9 60Q-10 46 6 46Q28 48 30 62Z" fill="#2a1d16" stroke={C.zhe} strokeWidth="3" /></g>)}
    <g transform={`translate(0 ${-hop}) rotate(${Math.sin(step) * 2.4})`}>
      {Array.from({ length: Math.ceil(n) }, (_, i) => { const q = clamp(n - i), row = Math.floor(i / 2); return <g key={i} opacity={q}><Coin x={-104 - (i % 2) * 38 - (1 - q) * 40} y={-84 - row * 27 - (1 - q) * 60} w={54} rot={i * 31} /></g> })}
      <Prop name="jar" x={0} y={-42} h={198} />
      <path d="M-58 -192Q-104 -150 -86 -78" fill="none" stroke={C.zhusha} strokeWidth="10" strokeLinecap="round" />{n > 0 && <path d="M-58 -192Q0 -160 54 -116" fill="none" stroke={C.zhusha} strokeWidth="10" strokeLinecap="round" />}
      <path d="M-26 -108L0 -142L26 -108L0 -74Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="3" /><T x={0} y={-94} size={36}>油</T>
    </g></g>
}
/** 一年的路：下头十二个月 */
const X0 = 200, X1 = 1330, at = (m: number) => lerp(X0, X1, m / 12)
function Road({ y, m, w = 12, months = true }: { y: number; m: number; w?: number; months?: boolean }) {
  return <g><Stroke pts={Array.from({ length: 31 }, (_, i) => [lerp(X0 - 50, X1 + 90, i / 30), y + Math.sin(i * .7) * 3] as const)} w={w} color={C.zhe} />{months && Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${at(i)} ${y - 4}v${i % 12 ? 16 : 28}`} stroke={i <= m + .01 ? C.zhusha : C.zhe} strokeWidth="6" strokeLinecap="round" />)}</g>
}
const Paper = ({ x, y, k = 1, rot = 0, sealed = 0, c }: { x: number; y: number; k?: number; rot?: number; sealed?: number; c?: FrameCtx }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}><path d="M-92 -120L88 -124L94 118L-88 122Z" fill="#1a1008" opacity=".25" transform="translate(8 10)" /><path d="M-92 -120L88 -124L94 118L-88 122Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={-66} size={40}>明年今天</T><T x={0} y={-10} size={40}>一吨桐油</T><T x={0} y={62} size={54} color={C.zhusha}>{yuan(F)}</T>{sealed > 0 && c && <Seal c={c} at={sealed} x={58} y={88} text="约" size={62} />}</g>

const film: Film = {
  id: 'forwards', title: '背着利息的油坛子', music: 'yuan',
  logline: '伞要明年交，油价今天就想说定。可谁知道明年是多少？',
  poster: { beat: 'letter', t: 4.4 },
  beats: [
    {
      kind: 'shot', id: 'letter', enter: 'cut', cues: [{ at: .3, sfx: 'page' }, { at: { line: 2 }, sfx: 'pluck' }],
      lines: [
        { who: 'aman', text: '来信了！明年秋天，一千把伞！价钱都写死啦！', style: 'whooping with joy' },
        { who: 'azhou', text: '那……明年桐油要是涨了呢？', style: 'scratching his head' },
        { who: 'aman', text: '……这单白干。', style: 'all the air going out of her' },
      ],
      scene: c => <Cam c={c} path={[[0, 700, 420, 1.16], [c.at(1) - .2, 700, 420, 1.16], [c.at(1) + .6, 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .5, 520, 420, 1.42]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1) + .3, 'think'], [c.at(2) - .05, 'regret']]} x={480} y={850} h={650} />
        <Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1) - .05, 'oops']]} face="L" x={[[c.at(1) - 1, 1800], [c.at(1) + .1, 1180, E.out]]} y={850} h={640} />
        <g opacity={1 - ramp(c.t, c.at(2) - .2, c.at(2) + .1)}><Slip x={800} y={330} h={440} size={42} rot={3} cols={['明年秋天', '伞一千把', { text: '价钱不改', color: C.zhusha }]} /></g>
      </Cam>,
    },
    {
      kind: 'shot', id: 'ask', enter: 'scroll',
      lines: [
        { who: 'aman', text: '阿舟！明年的油，今天就把价说定！', style: 'marching up to him' },
        { who: 'azhou', text: '行啊！那得先猜猜，明年油价多少？', style: 'game for a bet' },
        { who: 'aman', text: '猜？那还不如不说。', style: 'exasperated' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 450, 1.02], [c.at(1) + .7, 940, 430, 1.16], [c.at(2) - .1, 940, 430, 1.16], [c.at(2) + .5, 640, 430, 1.16]]}><Backdrop set="market" />
        {[0, 1, 2, 3].map(i => <Prop key={i} name="jar" x={760 + i * 96 - (i > 2 ? 144 : 0)} y={i > 2 ? 668 : 780} h={150} shadow />)}
        <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1), 'think'], [c.at(2) - .05, 'doubt']]} x={[[0, 200], [.9, 470, E.out]]} y={850} h={650} />
        <Actor c={c} who="azhou" pose={[[0, 'muse'], [c.at(1) - .05, 'hail']]} face="L" x={1220} y={850} h={650} />
      </Cam>,
    },
    {
      kind: 'guess', id: 'bid', min: 5000, max: 8000, step: 20, start: 5500, auto: 7000, truth: F, show: '{} 元', bands: [{ max: 6180, id: 'low' }, { max: 6300, id: 'near' }, { max: 8000, id: 'high' }],
      lines: [{ who: 'laozhou', text: '今天一吨六千，年利百分之四。仓租、损耗先不算。你替阿舟出个价。', style: 'inviting a guess' }],
      prompt: '明年交货，一吨该收多少？（仓租、损耗先不算）',
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02]]}><Backdrop set="market" soft={.9} dim={.12} />
        <Prop name="jar" x={440} y={680} h={270} shadow /><T x={440} y={290} size={44} halo>今天一吨</T><BigNum v={S} x={440} y={375} size={84} unit="元" />
        <Arrow from={[620, 560]} to={[940, 560]} bend={-.18} w={12} color={C.zheshi} p={ramp(c.t, .4, 1)} /><T x={780} y={500} size={44} halo>一年，年利 4%</T>
        <g opacity=".55"><Prop name="jar" x={1140} y={680} h={270} /></g><T x={1140} y={290} size={44} halo>明年交货，收</T><BigNum v={+c.vars.bid} x={1140} y={375} size={104} unit="元" color={C.zhusha} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'reply', enter: 'cut',
      lines: { by: 'bid', cases: {
        low: [{ who: 'laozhou', text: '太少。这个价，阿舟得倒贴利息。', style: 'shaking his head' }],
        near: [{ who: 'laozhou', text: '差不离！可你凭什么这么算？', style: 'impressed' }],
        high: [{ who: 'laozhou', text: '你在猜明年涨价吧？用不着猜。', style: 'caught you' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars['bid.band']); return <Cam c={c} path={[[0, 900, 420, 1.12], [c.dur, 900, 420, 1.18]]}><Backdrop set="market" soft={1} />
        <Actor c={c} who="azhou" pose={v === 'low' ? 'oops' : 'muse'} x={330} y={1190} h={1000} shadow={false} /><Actor c={c} who="laozhou" pose={v === 'near' ? 'laugh' : 'wait'} x={1230} y={1200} h={1040} shadow={false} />
        <T x={770} y={250} size={44} halo>你出的价</T><BigNum v={+c.vars.bid} x={770} y={345} size={92} unit="元" color={C.zhusha} /></Cam> },
    },
    {
      kind: 'shot', id: 'walk', enter: 'scroll', cues: [{ at: { line: 0, f: .5 }, sfx: 'wood' }, { at: { line: 1, f: .6 }, sfx: 'coin' }, { at: { line: 2, f: .6 }, sfx: 'coins' }],
      lines: [
        { who: 'laozhou', text: '今天借六千，买一吨油，存着。', style: 'starting a tale' },
        { who: 'narrator', text: '油坛子上路了。每过一个月，背上多一个月的利息。', style: 'fond, storybook' },
        { who: 'narrator', text: '走到明年今天，六千，变成了六千二百四。' },
      ],
      scene: c => { const m = 12 * ramp(c.t, c.at(1, .12), c.at(2, .55), E.lin), x = at(m), z = Math.min(1, ramp(c.t, c.at(1), c.at(1) + .8)), near = lerp(1.3, 1.02, ramp(c.t, c.at(2), c.at(2) + 1))
        return <g><Backdrop scene="yan" pan={.3 + m * .012} dry={.55} tilt={.6} dim={.05} /><Cam c={c} path={[[0, 460, 520, 1.25], [c.at(1), 460, 520, 1.25], [c.at(2), 960, 500, 1.2], [c.at(2) + 1.2, 800, 450, 1]]}>
          <path d="M-900 640Q300 618 800 634T2500 640V1500H-900Z" fill="#b79a63" opacity=".72" /><Road y={664} m={m} /><T x={X0} y={742} size={40} halo>今天</T><T x={X1} y={742} size={40} halo>明年今天</T>
          <Jar x={x} y={662} h={290} n={Math.floor(m + .001)} step={m * 5.2} />
          <g opacity={ramp(c.t, c.at(0, .2), c.at(0, .4))}><T x={x + 20} y={300 - (near - 1.02) * 40} size={40} halo>{z > 0 ? '本钱加利息' : '借来'}</T><BigNum v={S + COIN * Math.floor(m + .001)} x={x + 20} y={372} size={74} unit="元" color={m > 11.9 ? C.zhusha : C.mo} /></g>
        </Cam></g> },
    },
    {
      kind: 'shot', id: 'same', enter: 'fade', pad: .8, cues: [{ at: { line: 0, f: .3 }, sfx: 'page' }, { at: { line: 1, f: .8 }, sfx: 'stamp' }],
      lines: [
        { who: 'laozhou', text: '另一条路：只签一张纸，空着手走一年。', style: 'laying out the second road' },
        { who: 'laozhou', text: '到头都是一吨油。价钱，也得一样。', style: 'the click' },
        { who: 'azhou', text: '嘿！明年油价多少，根本没用上！', style: 'delighted' },
      ],
      scene: c => { const p = ramp(c.t, c.at(0, .3), c.at(1, .1), E.io), x = lerp(X0 + 20, X1 - 40, p), z = c.at(1, .7)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(2) - .1, 800, 450, 1], [c.at(2) + .6, 830, 452, 1.02]]}><Backdrop set="silk" dim={.04} />
          <T x={150} y={100} size={46} anchor="start" halo>买来存一年</T><Road y={352} m={12} months={false} /><Jar x={X1 - 40} y={350} h={230} n={12} /><Stroke pts={arc([260, 338], [1080, 338], .05)} w={5} color={C.zheshi} o={.4} />
          <T x={150} y={452} size={46} anchor="start" halo o={1 - ramp(c.t, c.at(2) - .3, c.at(2))}>签张纸，等一年</T><Road y={690} m={12} months={false} /><g transform={`translate(0 ${-Math.abs(Math.sin(p * 26)) * 14})`}><Paper c={c} x={x} y={560} k={.94} rot={Math.sin(p * 26) * 3} sealed={z} /></g>
          <Fade c={c} from={c.at(1, .1)}><BigNum v={F} x={790} y={250} size={84} unit="元" color={C.zheshi} /><BigNum v={F} x={790} y={600} size={84} unit="元" color={C.shiqing} /></Fade><g opacity={ramp(c.t, c.at(1, .55), c.at(1, .7))}><T x={790} y={440} size={96} color={C.zhusha}>=</T></g>
          <Actor c={c} who="azhou" pose="hail" x={330} y={1010} h={620} shadow={false} o={ramp(c.t, c.at(2) - .15, c.at(2) + .15)} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'sign', enter: 'cut', cues: [{ at: { line: 0, f: .9 }, sfx: 'stamp' }],
      lines: [
        { who: 'azhou', text: '六千二百四，明年交货。盖印！', style: 'booming' },
        { who: 'aman', text: '伞的价钱定死了，油的价钱也定死了。今晚能睡着啦！', style: 'relieved, giddy' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 440, 1.12], [c.at(1), 800, 440, 1.12], [c.at(1) + .6, 660, 430, 1.22]]}><Backdrop set="shop" />
        <Actor c={c} who="azhou" pose="muse" face="L" x={1170} y={850} h={660} /><Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1) - .05, 'cheer']]} x={420} y={850} h={650} /><Paper c={c} x={800} y={450} k={1.25} rot={-2} sealed={c.at(0, .85)} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'offer', options: [{ id: 'take', text: '接：借钱买油，存一年' }, { id: 'wait', text: '等等：说不定还能涨' }], auto: 'take',
      lines: [{ who: 'azhou', text: '又来个外乡客商！也要明年的油，出六千四！', style: 'breathless news' }],
      prompt: `他出 ${yuan(BID)} 元，明年收一吨油。今天油价还是 ${yuan(S)}`,
      scene: c => { const v = String(c.vars.offer); return <g><Backdrop set="market" /><Actor c={c} who="sheng" pose="peer" face="L" x={1180} y={706} h={500} /><Actor c={c} who="azhou" pose={v === 'wait' ? 'muse' : 'oops'} x={330} y={860} h={640} />
        <Tag x={1180} y={130} size={52} color={C.zhusha}>{`出 ${yuan(BID)}`}</Tag>
        <g opacity={v === 'wait' ? .35 : 1}>{[0, 1, 2].map(i => <Prop key={i} name="jar" x={660 + i * 110} y={690} h={150} shadow />)}<T x={770} y={500} size={44} halo>{`借 ${yuan(S)} 买一吨`}</T></g></g> },
    },
    {
      kind: 'shot', id: 'result', enter: 'fade', pad: .8, cues: v => v.offer === 'take' ? [{ at: { line: 1, f: .2 }, sfx: 'coins' }] : [{ at: { line: 0, f: .3 }, sfx: 'water', gain: .4 }],
      lines: { by: 'offer', cases: {
        take: [{ who: 'azhou', text: '借六千，买油存一年，连本带利欠六千二百四。' }, { who: 'azhou', text: '收他六千四，还落一百六！', style: 'triumphant' }, { who: 'laozhou', text: '油价涨到天上，也是这一百六。', style: 'dry' }],
        wait: [{ who: 'narrator', text: '等到第三天，客商的船开走了。', style: 'rueful' }, { who: 'azhou', text: '他……去别家签了。', style: 'crestfallen' }, { who: 'laozhou', text: '借钱买油存一年，稳落一百六。你拿它去赌？', style: 'raising an eyebrow' }],
      }, fallback: [] },
      scene: c => { if (c.vars.offer === 'wait') return <Cam c={c} path={[[0, 1000, 420, 1.1], [c.at(1) - .2, 900, 440, 1.02], [c.at(2), 900, 440, 1.02], [c.at(2) + .7, 800, 450, 1]]}><Backdrop set="river" /><Boat c={c} kind="ship" x={track(c.t, [[0, 1050], [c.dur, 1420, E.lin]])} y={650} w={track(c.t, [[0, 420], [c.dur, 270, E.lin]])} />
          <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1) - .05, 'oops']]} x={430} y={1190} h={960} shadow={false} /><Actor c={c} who="laozhou" pose="wait" x={[[c.at(2) - .6, 1950], [c.at(2) + .1, 1310, E.out]]} y={1200} h={960} shadow={false} />
          <Fade c={c} from={c.at(2, .45)}><T x={860} y={190} size={46} halo>没拿到的</T><T x={860} y={285} size={92} halo color={C.zhusha}>{yuan(KEEP)}</T></Fade></Cam>
        const a = c.at(0, .05), b = c.at(0, .6), d = c.at(1, .05), z = c.at(1, .5)
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(2) - .1, 800, 450, 1.02], [c.at(2) + .7, 850, 446, 1.07]]}><Backdrop set="market" soft={.6} dim={.08} />
          <path d="M470 60H1130V480H470Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="5" opacity=".97" />
          <Fade c={c} from={a}><T x={520} y={140} size={46} anchor="start">还本钱</T><T x={1080} y={142} size={60} anchor="end">{signed(-S)}</T></Fade><Fade c={c} from={b}><T x={520} y={230} size={46} anchor="start">还利息</T><T x={1080} y={232} size={60} anchor="end">{signed(-INT)}</T></Fade><Fade c={c} from={d}><T x={520} y={320} size={46} anchor="start">客商给</T><T x={1080} y={322} size={60} anchor="end" color={C.shilv}>{signed(BID)}</T></Fade>
          <Stroke pts={[[510, 356], [800, 352], [1090, 356]]} w={6} p={ramp(c.t, z - .3, z)} /><g opacity={ramp(c.t, z, z + .3)}><T x={520} y={436} size={52} anchor="start">每吨落</T><T x={1080} y={440} size={80} anchor="end" color={C.zhusha}>{signed(KEEP)}</T></g>
          <Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1) - .05, 'hail']]} x={270} y={870} h={640} /><Actor c={c} who="laozhou" pose="laugh" x={1330} y={870} h={640} /><Pile x={800} y={745} n={KEEP / COIN * ramp(c.t, z, z + .5)} w={92} per={4} cols={2} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'fall', enter: 'scroll', pad: .8, cues: [{ at: { line: 0, f: .7 }, sfx: 'wood' }, { at: { line: 1, f: .6 }, sfx: 'coins' }],
      lines: [
        { who: 'narrator', text: '第二年秋天。桐油，跌到五千。' },
        { who: 'azhou', text: '那……照约，六千二百四？', style: 'embarrassed to ask' },
        { who: 'aman', text: '照约付。一文不少。', style: 'breezy' },
        { who: 'azhou', text: '你多花了一千二百四，不心疼？', style: 'baffled' },
      ],
      scene: c => { const z = c.at(0, .7), k = ramp(c.t, z, z + .25, E.in), pay = ramp(c.t, c.at(2, .1), c.at(2, .1) + .8)
        return <Cam c={c} path={[[0, 800, 420, 1.22], [c.at(1) - .2, 800, 420, 1.22], [c.at(1) + .5, 800, 450, 1.02], [c.at(3) - .1, 800, 450, 1.02], [c.at(3) + .6, 1010, 430, 1.25]]}><Backdrop set="market" />
          {c.t < c.at(1) - .1 || <><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .05, 'point']]} x={390} y={850} h={640} /><Actor c={c} who="azhou" pose="oops" face="L" x={1210} y={850} h={650} /></>}
          <Board x={800} y={730} h={420} lines={['桐油', ' ', '元一吨']} size={48} /><T x={800} y={492} size={56} o={1 - k}>{yuan(S)}</T><g transform={`translate(800 492) scale(${2 - k})`} opacity={k}><T x={0} y={0} size={60} color={C.zhusha}>{yuan(LATER)}</T></g>
          <Pile x={lerp(560, 1010, pay)} y={800} n={c.t > c.at(2) ? F / 500 : 0} w={84} per={5} cols={3} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'sleep', enter: 'fade', lead: 3, pad: 2, min: 7, cues: [{ at: .8, sfx: 'pluck', gain: .3 }],
      lines: [{ who: 'azhou', text: '……睡着了？', style: 'hushed, amused' }],
      scene: c => { const br = Math.sin(c.t * 1.7), z = (i: number) => (c.t * .32 + i / 3) % 1
        return <Cam c={c} path={[[0, 1050, 420, 1.35], [1.8, 640, 500, 1.3], [c.dur, 640, 500, 1.36]]}><Backdrop set="shop" dim={.26} />
          <Actor c={c} who="azhou" pose={[[0, 'oops'], [c.at(0) - .1, 'muse']]} face="L" x={1180} y={850} h={620} />
          <Prop name="jar" x={330} y={744} h={300} shadow /><Prop name="jar" x={205} y={774} h={230} shadow />
          <Shadow x={650} y={752} rx={300} /><g transform={`translate(870 742) rotate(-86)`}><Actor c={c} who="aman" pose="regret" x={0} y={0} h={500} shadow={false} /></g>
          <g transform={`rotate(${br * 1.6} 420 740)`}><Umbrella x={600} y={780} h={390} rot={-46} /></g>
          {[0, 1, 2].map(i => <T key={i} x={520 + z(i) * 90} y={390 - z(i) * 170} size={40 + z(i) * 30} halo o={Math.sin(z(i) * Math.PI)}>呼</T>)}
        </Cam> },
    },
  ],
}
export default film

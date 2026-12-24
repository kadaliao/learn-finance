import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Boat, C, Cam, Clip, E, Fade, Formula, Ledger, Prop, Ring, Scale, Slip, T, Tag, Umbrella, clamp, fmt, hash, lerp, propH, ramp, track, type Film, type FrameCtx, type Line, type PoseOf } from '../../kit/index.ts'

// 课文公务机那笔账去掉「万」：花 9,000，省 4,000，亏 5,000；胡三占 1%。一滴雨是 50 元，亏的五千正好一百滴
const COST = 9000, SAVE = 4000, L = COST - SAVE, A0 = 1, DROP = 50, N = L / DROP, B = 800 // 八百除以五千：过了 16% 他才嫌亏
const CRANE = 1000, OWN = .6
const yuan = (v: number) => fmt(v, 0), his = (a: number) => a / 100 * L

/* —— 雨：每滴都是一枚五十块，中间有方孔。拿伞的人挪一挪，雨就换个人淋 —— */
const Drip = ({ x, y, s = 40, o = 1, color = '#1d5c87' }: { x: number; y: number; s?: number; o?: number; color?: string }) => <g transform={`translate(${x} ${y}) scale(${s / 40})`} opacity={o < 1 ? o : undefined}>
  <path d="M0 -26C4 -12 15 -3 15 9A15 15 0 0 1 -15 9C-15 -3 -4 -12 0 -26Z" fill={color} stroke="#e9dcb4" strokeWidth="2.5" /><rect x="-4.5" y="4.5" width="9" height="9" fill="#f0e0b8" /></g>
const Splash = ({ x, y, p, r = 26 }: { x: number; y: number; p: number; r?: number }) => p > 0 && p < 1 ? <g fill="none" stroke="#e6efe6" strokeWidth="3" opacity={1 - p}><ellipse cx={x} cy={y} rx={6 + r * p} ry={2 + r * .3 * p} /><path d={`M${x - 10 - 14 * p} ${y - 10 - 18 * p}l-4 -7M${x + 10 + 14 * p} ${y - 10 - 18 * p}l4 -7`} /></g> : null
const HX = 400, UW = 570, UX = (a: number) => HX + 128 + a * 6.6, edgeL = (a: number) => UX(a) - UW / 2, edgeR = (a: number) => UX(a) + UW / 2
/** n 滴雨循环着下，前 a 滴落在胡三那边，其余落在出钱的人那边 */
function Rain({ c, a, from = 0, y = 842, n = N, period = 2.3 }: { c: FrameCtx; a: number; from?: number; y?: number; n?: number; period?: number }) {
  return <>{Array.from({ length: n }, (_, i) => {
    const t = c.t - from - hash(i, 11) * period; if (t < 0) return null
    const k = Math.floor(t / period), p = t % period, fall = .8, mine = i < a, u = hash(i, 20 + k), x = mine ? lerp(HX - 175, Math.min(HX + 150, Math.max(HX - 160, edgeL(a) - 14)), u) : lerp(Math.min(edgeR(a) + 24, 1330), 1560, u), gy = y + (hash(i, 31 + k) - .5) * 34
    return p < fall ? <Drip key={i} x={x} y={lerp(-50, gy - 12, (p / fall) ** 1.5)} s={mine ? 44 : 36} color={mine ? C.zhusha : C.shiqing} /> : <Splash key={i} x={x} y={gy} p={(p - fall) / .4} />
  })}</>
}
/** 立在地上的大伞：y 是地面，lift 是伞柄末端离地多高，下面接一截竹竿 */
const BigUmbrella = ({ x, y = 850, lift = 150, w = UW }: { x: number; y?: number; lift?: number; w?: number }) => <g><path d={`M${x - 8} ${y - lift - 24}V${y}h16V${y - lift - 24}Z`} fill="#c9a05a" stroke={C.zhe} strokeWidth="3" /><Umbrella x={x} y={y - lift} h={propH('umbrella-red', w)} red /></g>
/** 胡三站在船头：先画人再画船，船舷挡住他的腿 */
const ShipHusan = ({ c, x, y, w, pose = 'hype', o }: { c: FrameCtx; x: number; y: number; w: number; pose?: PoseOf<'husan'>; o?: number }) => <g opacity={o}><Actor c={c} who="husan" pose={pose} x={x + w * .33} y={y - w * .12} h={w * .33} shadow={false} /><Boat c={c} kind="ship" x={x} y={y} w={w} /></g>
/** 两只鹤 */
const Crane = ({ c, x, y, w = 260, flip, seed = 0 }: { c: FrameCtx; x: number; y: number; w?: number; flip?: boolean; seed?: number }) => { const up = Math.sin(c.t * 5 + seed) > 0; return <Prop name={up ? 'crane-up' : 'crane-down'} x={x} y={y + (up ? 0 : w * .08)} w={w} anchor="center" flip={flip} /> }

/** 让胡三也淋点儿：伞往外挪多少，由他占的股数定 */
function Share({ c }: { c: FrameCtx }) {
  const a = +c.vars.share, v = his(a), hurt = v > B
  return <><Backdrop set="shop" dim={.42} soft={.5} />
    <BigUmbrella x={UX(a)} />
    <Actor c={c} who="aman" pose={a > 35 ? 'think' : 'shock'} face="L" x={1150} y={850} h={500} /><Actor c={c} who="laozhou" pose="sigh" x={1400} y={850} h={500} />
    <Actor c={c} who="husan" pose={hurt ? 'panic' : 'hype'} x={HX} y={850} h={500} />
    <Rain c={c} a={a} from={-6} y={850} />
    <path d="M60 34H1540V186H60Z" fill="#ead7ab" stroke={C.zhe} strokeWidth="3" />
    <T x={250} y={88} size={38}>他的舒服</T><BigNum v={B} x={250} y={162} size={74} fmt={yuan} color={C.shilv} halo={false} unit="元" />
    <T x={500} y={132} size={76} color={C.zhusha}>{v > B ? '<' : v < B ? '>' : '='}</T>
    <T x={760} y={88} size={38}>{`他摊的亏 ${a} 滴`}</T><BigNum v={v} x={760} y={162} size={74} fmt={yuan} color={C.zhusha} halo={false} unit="元" />
    <T x={1260} y={88} size={38}>{`别人摊 ${N - a} 滴`}</T><BigNum v={L - v} x={1260} y={162} size={74} fmt={yuan} color={C.shiqing} halo={false} unit="元" />
  </>
}

const seat = (first: Line): Line[] => [first, { who: 'laozhou', text: '不怪他。账就是这么摆的。', style: 'dry' }]
const film: Film = {
  id: 'agency', title: '好大的伞', music: 'xing',
  logline: '胡三用铺子的钱给自己买了条大船。先别骂他，你坐他那个位子试试。',
  poster: { beat: 'rain', t: 9 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', pad: .4, cues: [{ at: 0, sfx: 'water' }, { at: .9, sfx: 'gong', gain: .4 }],
      lines: [
        { who: 'aman', text: '好气派的船！谁家娶亲啊？', style: 'delighted, craning her neck' },
        { who: 'husan', text: '掌柜的！是咱家的！', style: 'shouting from the bow, ecstatic' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .2, 800, 450, 1.02], [c.at(1) + .5, 900, 480, 1.42, E.out]]}>
        <Backdrop set="river" />
        <ShipHusan c={c} x={track(c.t, [[0, -160], [c.at(1), 700, E.out]])} y={780} w={840} />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1) + .7, 'shock']]} face="L" x={1390} y={1180} h={860} shadow={false} />
      </Cam>,
    },
    {
      kind: 'shot', id: 'bill', enter: 'cut', cues: [{ at: 0, sfx: 'page' }, { at: { line: 2, f: .6 }, sfx: 'drum' }],
      lines: [
        { who: 'aman', text: '我让你管分号，你买了条船？九千块？！' },
        { who: 'husan', text: '送伞用的！前前后后，能省四千脚钱呢！', style: 'defensive, quick' },
        { who: 'laozhou', text: '花九千，省四千。净亏五千。', style: 'flat' },
        { who: 'husan', text: '……气派嘛。', style: 'tiny voice' },
      ],
      scene: c => <Cam c={c} path={[[0, 700, 450, 1.08], [c.at(1), 760, 450, 1.08], [c.at(2) - .1, 800, 450, 1], [c.dur, 800, 450, 1.03]]}>
        <Backdrop set="shop" soft={.6} />
        <Actor c={c} who="laozhou" pose="abacus" face="R" x={250} y={870} h={680} />
        <Actor c={c} who="aman" pose="shock" x={620} y={870} h={700} />
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(2, .7), 'panic']]} x={1330} y={870} h={700} />
        <Slip x={960} y={340} h={480} rot={3} size={50} cols={['大船一条', '九千元整', '记满记账']} />
        <Fade c={c} from={c.at(2, .5)}><T x={330} y={128} size={92} halo color={C.zhusha}>{`−${yuan(L)}`}</T></Fade>
      </Cam>,
    },
    {
      kind: 'choose', id: 'seat', auto: 'big',
      lines: [{ who: 'narrator', text: '先别骂。你来当一回胡三：分号归你管，船钱铺子出，一百股里，你占一股。' }],
      prompt: '你是胡三。坐哪条？',
      options: [{ id: 'big', text: '大船，亏的我摊 50' }, { id: 'small', text: '小渡船，不亏' }],
      scene: c => { const v = String(c.vars.seat), k = (id: string) => v === id ? 1.07 : 1, o = (id: string) => v && v !== id ? .5 : 1; return <Cam c={c} path={[[0, 800, 450, 1.03]]}>
        <Backdrop set="river" />
        <g opacity={o('big')} transform={`translate(520 690) scale(${k('big')}) translate(-520 -690)`}>{v === 'big' ? <ShipHusan c={c} x={520} y={700} w={600} /> : <Boat c={c} kind="ship" x={520} y={700} w={600} />}</g>
        <g opacity={o('small')} transform={`translate(1220 690) scale(${k('small')}) translate(-1220 -690)`}><Boat c={c} kind="boat" x={1220} y={690} w={330} /></g>
        <Tag x={520} y={120} size={44} color={C.zhusha}>{`铺子亏 ${yuan(L)}，你摊 ${yuan(his(A0))}`}</Tag>
        <Tag x={1220} y={330} size={44}>铺子不亏，坐着硌人</Tag>
      </Cam> },
    },
    {
      kind: 'shot', id: 'judge', enter: 'cut', pad: .3,
      lines: { by: 'seat', cases: {
        big: seat({ who: 'husan', text: '知己啊！五十块，天天吹江风，换谁不换？', style: 'overjoyed, conspirator laugh' }),
        small: seat({ who: 'husan', text: '哟，清高。才五十块的事，你就一点儿不眼馋？', style: 'needling' }),
      }, fallback: [] },
      scene: c => { const big = c.vars.seat === 'big'; return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1), 800, 450, 1.06], [c.at(1) + .7, 860, 440, 1.12]]}>
        <Backdrop set="river" soft={.5} />
        {big ? <><Boat c={c} kind="ship" x={330} y={1130} w={1560} wake={false} /><Actor c={c} who="husan" pose="hype" x={850} y={820} h={620} shadow={false} /><Clip x={-600} y={700} w={2200} h={600}><Boat c={c} kind="ship" x={330} y={1130} w={1560} wake={false} /></Clip></>
          : <><Actor c={c} who="husan" pose="hype" x={790} y={705} h={440} shadow={false} /><Boat c={c} kind="boat" x={560} y={770} w={760} /></>}
        <Actor c={c} who="laozhou" pose="sigh" x={1290} y={1170} h={930} shadow={false} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'rain', enter: 'ink', pad: 1.2, cues: [{ at: { line: 0, f: .92 }, sfx: 'drop', gain: 1 }, { at: { line: 1, f: .5 }, sfx: 'water', gain: .9 }],
      lines: [
        { who: 'narrator', text: '亏掉的五千，是一场雨。一滴五十，一共一百滴。伞在胡三手里，落到他身上的，一滴。', rest: .5 },
        { who: 'aman', text: '那剩下九十九滴呢？！', style: 'yelling through heavy rain' },
        { who: 'laozhou', text: '全淋在出钱的人身上。', style: 'resigned' },
      ],
      scene: c => {
        const t1 = c.at(0, .93), pour = c.at(1) - .5, q = clamp((c.t - t1 + .7) / .7), x1 = HX - 140, fan = 352
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .6), 800, 450, 1], [t1 - .5, 470, 470, 1.6], [pour, 470, 470, 1.6], [pour + .7, 820, 450, 1]]}>
          <Backdrop set="shop" dim={.4} soft={.5} />
          <BigUmbrella x={UX(A0)} />
          <Actor c={c} who="aman" pose={[[0, 'think'], [pour + .4, 'shock']]} face="L" x={1070} y={850} h={500} /><Actor c={c} who="laozhou" pose={[[0, 'write'], [pour + .4, 'sigh']]} x={1370} y={850} h={500} />
          <Actor c={c} who="husan" pose="hype" x={HX} y={850} h={500} />
          {c.t > t1 - .7 && c.t < t1 && <Drip x={x1} y={lerp(-60, fan - 14, q ** 1.5)} s={50} color={C.zhusha} />}
          <Splash x={x1} y={fan} p={(c.t - t1) / .6} r={60} />
          <Fade c={c} from={t1 + .05} to={pour + .4}><T x={x1 - 96} y={350} size={44} halo color={C.zhusha}>{`−${DROP}`}</T></Fade>
          <Fade c={c} from={c.at(0, .04)} to={c.at(0, .3)}><BigNum v={L} x={1090} y={180} size={150} fmt={v => '−' + yuan(v)} color={C.shiqing} /></Fade>
          {/* 一百滴先挂在天上，数得过来；轮到谁再落 */}
          {c.t < pour + .8 && Array.from({ length: N }, (_, i) => { const k = ramp(c.t, c.at(0, .3) + i * .012, c.at(0, .3) + i * .012 + .3, E.back), f = clamp((c.t - pour - hash(i, 4) * .5) / .5); return k > 0 && (i || c.t < t1 - .7) && <Drip key={i} x={700 + i % 20 * 43} y={lerp(120, 46 + Math.floor(i / 20) * 46, k) + f * f * 500} s={32 * k} o={1 - f} color={i ? C.shiqing : C.zhusha} /> })}
          <Rain c={c} a={0} from={pour} y={850} n={N - 1} />
          <Fade c={c} from={pour + .7}><T x={HX - 200} y={250} size={64} halo color={C.zhusha}>1 滴</T><T x={1250} y={130} size={64} halo color={C.shiqing}>99 滴</T></Fade>
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', pad: .3, cues: [{ at: { line: 0, f: .3 }, sfx: 'coin' }, { at: { line: 0, f: .95 }, sfx: 'drop' }],
      lines: [{ who: 'laozhou', text: '坐这船，他心里舒坦，值八百。船亏的钱，他只摊五十。' }],
      scene: c => {
        const l = B * ramp(c.t, c.at(0, .22), c.at(0, .5)), r = his(A0) * ramp(c.t, c.at(0, .85), c.at(0, 1))
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 780, 450, 1.05]]}><Backdrop set="silk" />
          <Scale x={580} y={770} h={480} l={l + 1} r={r + 1} left={l > 1 ? <Prop name="ship" x={0} y={-2} w={150 * clamp(l / B)} /> : undefined} right={r > 1 ? <Drip x={0} y={-24} s={56} color={C.zhusha} /> : undefined} />
          <Fade c={c} from={c.at(0, .35)}><T x={225} y={330} size={44} halo color={C.shilv}>心里舒坦 800</T></Fade><Fade c={c} from={c.at(0, .9)}><T x={940} y={650} size={44} halo color={C.zhusha}>他摊 50</T></Fade>
          <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(0, .6), 'whisper']]} x={1330} y={1170} h={900} shadow={false} />
          <Formula c={c} at={c.at(0, .4)} x={580} y={150} size={76} tex={String.raw`\k{b}{800}>\k{a}{1\%}\times\k{l}{5{,}000}`} parts={{ b: { at: c.at(0, .4), color: C.shilv }, a: { at: c.at(0, .75), color: C.zhusha }, l: { at: c.at(0, .85) } }} />
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'nod', enter: 'cut',
      lines: [{ who: 'narrator', text: '替人做主，好处归自己，坏处大家摊。不用是坏人，也会点头。这就叫代理问题。' }],
      scene: c => <Cam c={c} path={[[0, 640, 430, 1.32], [c.at(0, .34), 640, 430, 1.34], [c.at(0, .42), 800, 450, 1.02], [c.dur, 800, 450, 1.06]]}><Backdrop set="shop" dim={.25} soft={.6} />
        <Actor c={c} who="husan" pose="smug" x={560} y={1150} h={880} shadow={false} />
        {/* 退开一步：同一笔船钱，他摊一滴，后面的人摊九十九滴 */}
        <Actor c={c} who="aman" pose={[[0, 'doubt'], [c.at(0, .75), 'regret']]} x={1050} y={1130} h={720} shadow={false} /><Actor c={c} who="laozhou" pose="sigh" x={1360} y={1130} h={720} shadow={false} />
        <Drip x={330} y={330} s={92} color={C.zhusha} />{Array.from({ length: 99 }, (_, i) => <Drip key={i} x={985 + i % 11 * 50} y={62 + Math.floor(i / 11) * 38} s={34} color={C.shiqing} o={ramp(c.t, c.at(0, .3) + i * .006, c.at(0, .32) + i * .006 + .25)} />)}
        <Fade c={c} from={c.at(0, .84)}><T x={800} y={690} size={92} halo color={C.zhusha}>代理问题</T></Fade></Cam>,
    },
    {
      kind: 'shot', id: 'plan', enter: 'cut',
      lines: [
        { who: 'aman', text: '那我天天盯着他！', style: 'rolling up her sleeves' },
        { who: 'laozhou', text: '派人盯，也得花工钱。不如，让他也淋点雨。', style: 'sly' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 420, 1.12], [c.at(1), 660, 420, 1.14], [c.at(1) + .8, 940, 420, 1.3]]}>
        <Backdrop set="study" soft={.5} dim={.1} />
        <Actor c={c} who="aman" pose="cheer" x={480} y={1150} h={980} shadow={false} />
        <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1, .4), 'abacus']]} x={1080} y={1150} h={960} shadow={false} />
      </Cam>,
    },
    {
      kind: 'dial', id: 'share', min: 1, max: 60, step: 1, start: 1, auto: 20, show: '{}%', bands: [{ max: 16, id: 'keep' }, { max: 35, id: 'quit' }, { max: 60, id: 'timid' }],
      lines: [{ who: 'laozhou', text: '叫他自己掏钱入股。占到多少，他才舍得退船？' }],
      prompt: '胡三占多少股，他才舍得退船？',
      scene: c => <Cam c={c} path={[[0, 800, 450, 1]]}><Share c={c} /></Cam>,
    },
    {
      kind: 'shot', id: 'result', enter: 'cut', cues: v => v['share.band'] === 'keep' ? [{ at: { line: 2, dt: 0 }, sfx: 'whoosh' }] : [{ at: .1, sfx: 'whoosh' }],
      lines: { by: 'share', cases: {
        keep: [{ who: 'husan', text: '毛毛雨！船我留着！', style: 'breezy' }, { who: 'laozhou', text: '还没淋透。再加，加到两成。' }, { who: 'husan', text: '摊一千？！退，这就退！', style: 'panicking' }],
        quit: [{ who: 'husan', text: '我得摊这么多？！退！这船，退了！', style: 'panicking' }, { who: 'aman', text: '自己掏一份，就知道疼了。', style: 'relieved, teasing' }],
        timid: [{ who: 'husan', text: '退！全退！新花样的伞，也不敢进了！', style: 'panicking' }, { who: 'laozhou', text: '这回淋过头了。家当全押在这儿，该冒的险，他也不敢冒了。' }],
      }, fallback: [] },
      scene: c => <Result c={c} />,
    },
    {
      kind: 'shot', id: 'cranes', enter: 'scroll', cues: [{ at: .6, sfx: 'sweep', gain: .4 }, { at: { line: 0, f: .5 }, sfx: 'page' }],
      lines: [
        { who: 'laozhou', text: '掌柜的，账上还有两只仙鹤，一千块。也是送伞用的？', style: 'innocent, deadly' },
        { who: 'aman', text: '……招财。', style: 'caught out, very small voice' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(1) - .1, 800, 450, 1.05], [c.at(1) + .3, 470, 400, 1.35, E.out]]}>
        <Backdrop set="study" />
        <Crane c={c} x={track(c.t, [[0, 1500], [c.dur, 640, E.lin]])} y={210} w={250} flip /><Crane c={c} x={track(c.t, [[0, 1680], [c.dur, 860, E.lin]])} y={330} w={190} flip seed={2} />
        <Ledger x={770} y={600} w={560} size={38} rows={[['油纸', '1,200'], ['竹骨', '800'], ['仙鹤两只', '1,000']]} show={c.t * 3} />
        {c.t > c.at(0, .45) && <Ring x={770} y={600 - propH('ledger', 560) * .3 + 2 * 38 * 1.75 + 4} rx={262} ry={46} p={ramp(c.t, c.at(0, .45), c.at(0, .7))} />}
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .5), 'shock']]} x={330} y={1160} h={1000} shadow={false} />
        <Actor c={c} who="laozhou" pose="write" x={1260} y={1160} h={1000} shadow={false} />
      </Cam>,
    },
    {
      kind: 'choose', id: 'crane', auto: 'shop',
      lines: [{ who: 'laozhou', text: '夏天招了股，这铺子只有六成是你的。这两只鹤，记谁账上？', style: 'gentle' }],
      prompt: '阿满占六成股。两只鹤一千块，怎么办？',
      options: [{ id: 'shop', text: '记铺子账上' }, { id: 'self', text: '自己掏钱' }, { id: 'free', text: '放了吧' }],
      scene: c => { const v = String(c.vars.crane), mine = v === 'shop' ? CRANE * OWN : v === 'self' ? CRANE : 0, other = v === 'shop' ? CRANE * (1 - OWN) : 0; return <Cam c={c} path={[[0, 800, 450, 1.02]]}>
        <Backdrop set="silk" />
        <Crane c={c} x={960} y={v === 'free' ? 190 : 300} w={360} /><Crane c={c} x={1260} y={v === 'free' ? 300 : 420} w={280} seed={2} />
        <Actor c={c} who="aman" pose="think" x={330} y={1120} h={980} shadow={false} />
        {!v && <Tag x={1110} y={620} size={48}>两只鹤，1,000</Tag>}
        {v && <><T x={860} y={600} size={42} halo>阿满出</T><BigNum v={mine} x={860} y={680} size={78} fmt={yuan} unit="元" color={C.zhusha} /><T x={1240} y={600} size={42} halo>别的股东出</T><BigNum v={other} x={1240} y={680} size={78} fmt={yuan} unit="元" color={C.shiqing} /></>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'mirror', enter: 'cut', pad: 1.2, cues: v => v.crane === 'free' ? [{ at: .3, sfx: 'sweep' }] : [{ at: { line: 1, dt: 0 }, sfx: 'pluck' }],
      lines: { by: 'crane', cases: {
        shop: [{ who: 'aman', text: '记铺子……我也摊了六百嘛。', style: 'weakly justifying' }, { who: 'husan', text: '掌柜的，你这把伞，也不小啊。', style: 'delighted, for once he is right' }],
        self: [{ who: 'aman', text: '自己养的，自己掏！', style: 'gritting her teeth' }, { who: 'husan', text: '哟，掌柜的这回，没打伞。', style: 'genuinely impressed' }],
        free: [{ who: 'aman', text: '一千块全自己掏……那还是放了吧。', style: 'reluctant' }, { who: 'husan', text: '瞧，自己掏钱，就没那么喜欢了。', style: 'knowing, amused' }],
      }, fallback: [] },
      scene: c => <Mirror c={c} />,
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.6, cues: [{ at: .2, sfx: 'page' }, { at: { line: 0, f: .95 }, sfx: 'pluck' }],
      lines: [{ who: 'laozhou', text: '对门想把铺子卖给咱们。你要是买下来，是替铺子买，还是替自己买？', style: 'mild, pointed' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 760, 430, 1.16]]}>
        <Backdrop set="shop" soft={.8} dim={.15} />
        <Actor c={c} who="aman" pose="proud" x={420} y={1170} h={960} shadow={false} />
        <RedCard x={1050} y={lerp(700, 500, ramp(c.t, .15, .8, E.back))} rot={-13} />
        <Actor c={c} who="laozhou" pose="sigh" x={1240} y={1170} h={960} shadow={false} />
      </Cam>,
    },
  ],
}
function RedCard({ x, y, rot }: { x: number; y: number; rot: number }) { return <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-92" y="-150" width="184" height="300" fill="#1a1008" opacity=".25" transform="translate(9 11)" /><rect x="-92" y="-150" width="184" height="300" fill={C.zhusha} stroke={C.nijin} strokeWidth="7" /><T x={0} y={-30} size={84} color="#f3d58a">出</T><T x={0} y={74} size={84} color="#f3d58a">让</T></g> }
function Result({ c }: { c: FrameCtx }): ReactNode {
  const b = c.vars['share.band'], turn = b === 'keep' ? c.at(2) : c.at(0, .3), leave = turn + .5
  // 船掉头，越开越远
  const q = ramp(c.t, leave, leave + 4.5, E.io)
  return <Cam c={c} path={[[0, 800, 460, 1.06], [c.dur, 800, 450, 1]]}><Backdrop set="market" />
    <Boat c={c} kind="ship" flip={c.t > leave} x={lerp(790, 640, q)} y={lerp(556, 480, q)} w={lerp(470, 130, q)} />
    {b === 'timid' && <Prop name="chest" x={860} y={850} h={190} shadow />}
    <Actor c={c} who="husan" pose={b === 'keep' ? [[0, 'hype'], [turn - .1, 'panic']] : 'panic'} x={1100} y={860} h={700} />
    {b === 'quit' ? <Actor c={c} who="aman" pose="proud" x={400} y={860} h={680} /> : <Actor c={c} who="laozhou" pose="sigh" face="R" x={400} y={860} h={680} />}
  </Cam>
}
/** 一千块是二十滴。记铺子：她撑着伞，别人淋；自己掏：没有伞；放了：鹤飞走 */
function Mirror({ c }: { c: FrameCtx }): ReactNode {
  const v = c.vars.crane, two = c.at(1), n = CRANE / DROP, others = n * (1 - OWN)
  const rain = (k: number, x0: number, x1: number, y: number, seed: number, color: string) => Array.from({ length: k }, (_, i) => { const t = c.t + 2 - hash(i, seed) * 1.9, q = Math.floor(t / 1.9), p = t % 1.9, x = lerp(x0, x1, (i + .2 + .6 * hash(i, seed + q)) / k); return p < .75 ? <Drip key={i} x={x} y={lerp(-60, y, (p / .75) ** 1.5)} s={40} color={color} /> : <Splash key={i} x={x} y={y} p={(p - .75) / .4} /> })
  if (v === 'free') return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 430, 1.06]]}><Backdrop set="shop" />
    <Crane c={c} x={track(c.t, [[0, 620], [c.dur, 130, E.in]])} y={track(c.t, [[0, 420], [c.dur, 90, E.io]])} w={260} flip /><Crane c={c} x={track(c.t, [[.2, 1000], [c.dur, 480, E.in]])} y={track(c.t, [[.2, 330], [c.dur, 120, E.io]])} w={210} flip seed={2} />
    <Actor c={c} who="aman" pose="shock" face="L" x={800} y={850} h={600} /><Actor c={c} who="husan" pose="hype" x={1200} y={850} h={600} /></Cam>
  const shop = v === 'shop'
  return <Cam c={c} path={[[0, 800, 450, 1.05], [two, 800, 450, 1.02], [c.dur, 820, 440, 1.12]]}><Backdrop set="shop" dim={.35} soft={.4} />
    {shop && <Actor c={c} who="azhou" pose="muse" face="L" x={1310} y={850} h={600} />}
    {!shop && <BigUmbrella x={1250} />}
    <Actor c={c} who="aman" pose={shop ? 'proud' : 'think'} x={820} y={850} h={640} />
    <Actor c={c} who="husan" pose="hype" face={shop ? 'R' : 'L'} x={shop ? 330 : 1230} y={850} h={600} />
    {shop ? <>{rain(n - others, 640, 900, 262, 5, C.zhusha)}{rain(others, 1130, 1490, 840, 9, C.shiqing)}<Fade c={c} from={.5}><T x={1310} y={150} size={56} halo color={C.shiqing}>{`别人 ${yuan(CRANE * (1 - OWN))}`}</T><T x={620} y={130} size={56} halo color={C.zhusha}>{`阿满 ${yuan(CRANE * OWN)}`}</T></Fade></>
      : <>{rain(n, 600, 1000, 840, 5, C.zhusha)}<Fade c={c} from={.5}><T x={470} y={300} size={64} halo color={C.zhusha}>{`阿满 ${yuan(CRANE)}`}</T></Fade></>}
  </Cam>
}
export default film

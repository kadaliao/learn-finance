import { Actor, Backdrop, C, Cam, CoinRain, E, Fade, Pile, Prop, Seal, Stack, T, Tag, clamp, fmt, hash, lerp, ramp, spot, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数：要借五万元，切成五百张，一张一百元，一年付五元，五年还清
const NEED = 50000, F = 100, CPN = 5, YRS = 5, SHEETS = NEED / F
/** 街上六十家，家里的闲钱从一百到六千不等，加起来比五万多 */
const PURSE = Array.from({ length: 60 }, (_, i) => Math.round(F * 60 ** (i / 59))), SEAT = PURSE.map((_, i) => i).sort((a, b) => hash(a, 7) - hash(b, 7))
const able = (each: number) => PURSE.filter(v => v >= each).length
const CN = ['一', '二', '三', '四', '五']

/** 满记票。上半截写死四件事，下缘连着五个小角，一年剪一角。cut 是剪掉了几角（带小数是正在剪） */
const BW = 700, BH = 330, SW = BW / YRS, SH = 150
function Bill({ x, y, s = 1, rot = 0, cut = 0, show = 9, rest }: { x: number; y: number; s?: number; rot?: number; cut?: number; show?: number; rest?: boolean }) {
  const paper = '#ecd9ae', edge = C.zhe
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-BW / 2 + 12} y={-BH / 2 + 14} width={BW} height={BH + (cut < 1 ? SH : 0)} fill="#1a1008" opacity=".2" />
    {Array.from({ length: YRS }, (_, i) => { const q = clamp(cut - i), e = E.in(q), x0 = -BW / 2 + i * SW; return e >= 1 ? null : <g key={i} transform={`translate(${x0 + SW / 2 + e * 60} ${BH / 2 + SH / 2 + e * 520}) rotate(${e * (40 + i * 9)})`} opacity={1 - clamp(e * 2 - 1)}>
      <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} fill={i % 2 ? '#e6d09d' : paper} stroke={edge} strokeWidth="2.5" strokeDasharray="9 7" />
      <T x={0} y={-12} size={36}>{`第${CN[i]}年`}</T><T x={0} y={46} size={50} color={C.zhusha}>5 元</T></g> })}
    <rect x={-BW / 2} y={-BH / 2} width={BW} height={BH} fill={paper} stroke={edge} strokeWidth="4" /><rect x={-BW / 2 + 14} y={-BH / 2 + 14} width={BW - 28} height={BH - 28} fill="none" stroke={C.zheshi} strokeWidth="2.5" />
    {rest ? <T x={0} y={42} size={128} color={C.zhusha}>一百元</T> : <>
      <T x={-BW / 2 + 46} y={-68} size={62} anchor="start" color={C.zhusha} o={clamp(show)}>满记票</T><T x={BW / 2 - 46} y={-68} size={62} anchor="end" o={clamp(show - 1)}>一百元</T>
      <T x={0} y={26} size={48} o={clamp(show - 2)}>每年付五元</T><T x={0} y={104} size={48} o={clamp(show - 3)}>满五年，还一百元</T></>}
  </g>
}
/** 剪刀，尖朝上。open 0..1 */
const Shears = ({ x, y, s = 1, open }: { x: number; y: number; s?: number; open: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{[-1, 1].map(k => <g key={k} transform={`rotate(${k * (4 + open * 20)}) scale(${k} 1)`}>
  <path d="M-3 10L-9 -128Q-2 -150 6 -126L15 8Z" fill="#5d6f77" stroke={C.mo} strokeWidth="4" /><path d="M4 6Q-8 44 -30 60A34 38 0 1 0 -2 104Q10 70 12 8Z" fill="none" stroke="#2f3f47" strokeWidth="13" strokeLinejoin="round" /></g>)}<circle r="8" fill={C.nijin} stroke={C.mo} strokeWidth="3" /></g>

/** 街上的钱袋：够买一张的亮着，不够的暗着 */
function Street({ each, pop = 1 }: { each: number; pop?: number }) {
  return <g>{SEAT.map((who, k) => { const row = Math.floor(k / 15), j = k % 15, z = 1 + row * .28, w = 54 * z, x = 800 + (j - 7) * 88 * (.86 + row * .1) + (row % 2 ? 22 : -22), y = 486 + row * 66, on = PURSE[who] >= each, big = .72 + .5 * Math.log(PURSE[who] / F) / Math.log(60)
    return <g key={k}>{on && <ellipse cx={x} cy={y - w * .5} rx={w * .74} ry={w * .74} fill="#ffd76b" opacity=".34" />}<Prop name="sack" x={x} y={y} w={w * big * (on ? pop : 1)} o={on ? 1 : .3} /></g> })}</g>
}
const Sum = ({ n }: { n: number }) => <><T x={800} y={132} size={84} halo color={C.zhusha}>{`一张 ${fmt(NEED / n, 0)} 元`}</T><T x={800} y={206} size={48} halo>{`掏得起的：${able(NEED / n)} 家`}</T></>
const cry = (text: string, style: string): Line => ({ who: 'husan', text, style })
const PAY = { h: 690, y: 850 } as const

const film: Film = {
  id: 'bond-basics', title: '一张票，五把剪刀', music: 'xing',
  logline: '阿满要借五万块，全城没有一个人拿得出来。',
  poster: { beat: 'terms', t: 6 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, dt: .1 }, sfx: 'coin', gain: .6 }],
      lines: [
        { who: 'aman', text: '一船竹料，五万块！谁借我？', style: 'calling out, urgent' },
        { who: 'husan', text: '五万？我兜里就剩一百二！', style: 'horrified, comic' },
        { who: 'qianpo', text: '把全城问遍，也没有一个人拿得出五万。', style: 'calm, matter-of-fact' },
      ],
      scene: c => { const q = c.at(2); return <Cam c={c} path={[[0, 640, 450, 1.12], [c.at(1) - .1, 700, 450, 1.12], [c.at(1) + .6, 860, 450, 1.12], [q - .1, 860, 450, 1.12], [q + .8, 800, 450, 1]]}><Backdrop set="shop" />
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [q, 'weigh']]} x={[[q - .5, 1780], [q + .5, 1340, E.out]]} y={842} h={670} />
        <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1), 'shock'], [q + .4, 'regret']]} x={470} y={850} h={690} />
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1) - .1, 'broke']]} x={[[c.at(1), 930], [c.at(1) + 1, 980]]} y={850} h={690} />
      </Cam> },
    },
    {
      kind: 'dial', id: 'cut', min: 1, max: SHEETS, step: 1, start: 1, auto: SHEETS, show: '{} 张', bands: [{ max: 20, id: 'few' }, { max: 250, id: 'some' }, { max: SHEETS, id: 'all' }],
      lines: [{ who: 'qianpo', text: '那就别找一个人。五万切成小张，满街去借。你来切。', style: 'clever, leading' }],
      prompt: '五万元切成几张？看街上几家掏得起一张',
      scene: c => { const n = Math.max(1, +c.vars.cut), h = 250 * n ** -.16; return <Cam c={c} path={[[0, 800, 440, 1.05], [2, 800, 440, 1]]}><Backdrop set="market" dim={.16} />
        <Street each={NEED / n} /><Sum n={n} />
        <g opacity={ramp(c.t, .3, .8)} transform={`translate(800 ${330}) scale(${h / 250})`}><rect x={-170} y={-84} width={340} height={168} fill="#ecd9ae" stroke={C.zhe} strokeWidth={4 * 250 / h} /><T x={0} y={24} size={72} color={C.zhusha}>{fmt(NEED / n, 0)}</T></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'sold', enter: 'cut', pad: .8, cues: [{ at: { line: 1, dt: 0 }, sfx: 'coins', gain: .7 }],
      lines: { by: 'cut', cases: {
        few: [cry('还是太大张，我看看就好。', 'shrinking back'), { who: 'aman', text: '再切小点！一张一百，五百张！', style: 'decisive' }],
        some: [cry('就差一点点，再小点嘛！', 'wheedling'), { who: 'aman', text: '那就一张一百，五百张！', style: 'decisive' }],
        all: [cry('一百块？这我买得起！', 'excited'), { who: 'aman', text: '五百张，凑齐了！', style: 'triumphant' }],
      }, fallback: [] },
      scene: c => { const q = c.at(1), got = ramp(c.t, q, q + 1.3) * SHEETS, o = { x: 1080, ...PAY }; return <Cam c={c} path={[[0, 1000, 450, 1.16], [q - .1, 1000, 450, 1.16], [q + .7, 760, 450, 1]]}><Backdrop set="market" />
        {[250, 380, 1290, 1420].map((x, i) => <Prop key={i} name="sack" x={x + (i % 2) * 14} y={660 + (i % 2) * 70} w={100} shadow />)}
        <Actor c={c} who="husan" pose={String(c.vars['cut.band']) === 'all' ? 'hype' : [[0, 'broke'], [q + .5, 'hype']]} {...o} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [q, 'cheer']]} x={520} {...PAY} />
        {got > 0 && <Pile x={800} y={862} n={got / 5} w={66} per={16} cols={6} />}<CoinRain c={c} from={q} x={800} y={850} n={16} spread={420} />
        <Fade c={c} from={q + .3}><T x={800} y={120} size={86} halo color={C.zhusha}>{`${fmt(got * F, 0)} 元`}</T></Fade>
      </Cam> },
    },
    {
      kind: 'shot', id: 'terms', enter: 'scroll', pad: .9, cues: [{ at: { line: 0, f: .1 }, sfx: 'page' }, { at: { line: 1, f: .95 }, sfx: 'stamp' }],
      lines: [
        { who: 'aman', text: '满记，借你一百。一年付五块，满五年，还你一百。', style: 'reading aloud what she writes, proud' },
        { who: 'narrator', text: '谁借的、借多少、付多少、哪天还，全写死在纸上。这张纸，就叫债券。', style: 'clear' },
      ],
      scene: c => { const s = track(c.t, [[c.at(0, .02), 0], [c.at(0, .1), 1], [c.at(0, .2), 1], [c.at(0, .3), 2], [c.at(0, .4), 2], [c.at(0, .56), 3], [c.at(0, .7), 3], [c.at(0, .9), 4]], E.lin), k = c.at(1)
        return <Cam c={c} path={[[0, 860, 430, 1.22], [k - .1, 860, 430, 1.24], [k + 1, 800, 450, 1]]}><Backdrop set="study" soft={.5} dim={.1} />
          <Actor c={c} who="aman" pose="work" x={250} y={1130} h={960} shadow={false} />
          <Bill x={960} y={340} s={1.12} show={s} rot={-1} /><Seal c={c} at={c.at(1, .95)} x={1270} y={452} text="债券" size={140} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'owner', enter: 'cut', pad: .7, cues: [{ at: { line: 1, dt: 0 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'husan', text: '那我也算伞铺的东家啦？', style: 'putting on airs' },
        { who: 'qianpo', text: '你是债主，不是东家。铺子赚翻了，你一年也只有五块。', style: 'pricking the balloon' },
        { who: 'aman', text: '那铺子要是赔了呢？', style: 'nervous' },
        { who: 'qianpo', text: '先还他们。剩下的，才是你的。', style: 'level' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2), w = c.at(3), l = ramp(c.t, w, w + .6); return <Cam c={c} path={[[0, 1060, 440, 1.2], [q, 1060, 440, 1.2], [q + .7, 900, 450, 1.08], [z - .1, 900, 450, 1.08], [z + .5, 480, 440, 1.24], [w - .1, 480, 440, 1.24], [w + .7, 800, 450, 1]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose={[[0, 'proud'], [z - .1, 'doubt']]} x={370} {...PAY} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [w, 'invite']]} x={820} y={842} h={640} face={[[0, 'R'], [z, 'L']]} /><Actor c={c} who="husan" pose={[[0, 'smug'], [q + 1.2, 'broke']]} x={1220} {...PAY} />
        {l > 0 && <g opacity={l}><Tag x={1220} y={140} size={48} color={C.zhusha}>先还债主</Tag><Tag x={370} y={140} size={48}>后归东家</Tag></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'claim', enter: 'cut', cues: [{ at: .1, sfx: 'gong', gain: .35 }, { at: { line: 2, dt: .1 }, sfx: 'wood', gain: .8 }],
      lines: [
        { who: 'narrator', text: '一年后，付利钱的日子。' },
        { who: 'husan', text: '这票当初是我买的，五块归我！', style: 'pushy, loud' },
        { who: 'azhou', text: '票在我手里。', style: 'short, flat' },
      ],
      scene: c => { const a = { x: 1220, ...PAY, face: 'L' as const }, [hx, hy] = spot('azhou', 'muse', 'hand', a); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 680, 450, 1.12], [c.at(2) - .1, 700, 450, 1.12], [c.at(2) + .5, 1080, 420, 1.24]]}><Backdrop set="shop" />
        <Actor c={c} who="aman" pose="think" x={330} {...PAY} />
        <Actor c={c} who="husan" pose="hype" x={[[.2, 1500], [1.5, 760, E.out]]} {...PAY} />
        <Actor c={c} who="azhou" pose="muse" {...a} x={[[c.at(1, .6), 1800], [c.at(2) - .1, 1220, E.out]]}>{c.t > c.at(2) - .2 && <Bill x={hx - 76} y={hy - lerp(30, 120, ramp(c.t, c.at(2) - .2, c.at(2) + .3, E.back))} s={.36} rot={-7} />}</Actor>
      </Cam> },
    },
    {
      kind: 'choose', id: 'who', auto: 'husan',
      lines: [{ who: 'aman', text: '一份利钱，两个人伸手？', style: 'puzzled' }], prompt: '这五块利钱，付给谁？',
      options: [{ id: 'husan', text: '胡三：当初他买的' }, { id: 'azhou', text: '阿舟：票在他手里' }],
      scene: c => { const p = String(c.vars.who); return <Cam c={c} path={[[0, 800, 440, 1.04]]}><Backdrop set="shop" soft={1} dim={.12} />
        <Actor c={c} who="husan" pose={p === 'husan' ? 'hype' : 'smug'} x={360} y={1010} h={860} face="R" shadow={false} /><Actor c={c} who="azhou" pose="muse" face="L" x={1250} y={1010} h={860} shadow={false} />
        <Bill x={1130} y={300} s={.44} rot={-6} />
        <g transform={`translate(${p === 'husan' ? 640 : p === 'azhou' ? 930 : 780} 0)`}><Stack x={0} y={560} n={CPN} w={130} /><T x={0} y={410} size={64} halo color={C.zhusha}>5 元</T></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'pay', enter: 'cut', pad: .8, cues: v => v.who === 'husan' ? [{ at: { line: 0, dt: 0 }, sfx: 'coin' }, { at: { line: 1, dt: 0 }, sfx: 'drum' }] : [{ at: { line: 0, dt: .1 }, sfx: 'coin' }],
      lines: { by: 'who', cases: {
        husan: [{ who: 'husan', text: '谢掌柜！', style: 'gleeful, quick' }, { who: 'azhou', text: '那我这张票，白拿的？', style: 'slapping it down, annoyed' }, { who: 'qianpo', text: '认票，不认人。阿满，再掏五块。', style: 'final' }],
        azhou: [{ who: 'husan', text: '凭什么呀！', style: 'indignant' }, { who: 'qianpo', text: '上个月，你把票卖给他了。', style: 'dry' }, { who: 'husan', text: '……哦，对。', style: 'deflated' }],
      }, fallback: [] },
      scene: c => { const h = c.vars.who === 'husan', q1 = c.at(1), q2 = c.at(2); return <Cam c={c} path={h ? [[0, 640, 450, 1.18], [q1 - .1, 640, 450, 1.18], [q1 + .5, 960, 450, 1.18], [q2, 960, 450, 1.18], [q2 + .8, 800, 450, 1]] : [[0, 800, 450, 1.06], [q2 - .2, 800, 450, 1.06], [q2 + .5, 690, 420, 1.36]]}><Backdrop set="shop" />
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [h ? q2 : q1, 'invite']]} x={h ? [[q2 - .4, 1800], [q2 + .4, 1440, E.out]] : 1400} y={842} h={650} />
        <Actor c={c} who="aman" pose={h ? [[0, 'point'], [q1, 'shock'], [q2 + .8, 'regret']] : 'point'} x={h ? 330 : 300} {...PAY} />
        <Actor c={c} who="husan" pose={h ? [[0, 'hype'], [q2, 'smug']] : [[0, 'panic'], [q1 + .6, 'smug'], [q2 - .1, 'broke']]} x={680} {...PAY} />
        <Actor c={c} who="azhou" pose={h ? 'muse' : [[0, 'muse'], [q1, 'hail']]} face="L" x={1060} {...PAY} />
        {(h || c.t < q1) && <Bill x={940} y={h ? lerp(420, 560, ramp(c.t, q1 - .1, q1 + .25, E.in)) : 430} s={.36} rot={-7} />}
        <Stack x={h ? 560 : 1190} y={860} n={CPN} w={80} />{h && c.t > q2 + 1.3 && <Stack x={940} y={860} n={CPN * ramp(c.t, q2 + 1.3, q2 + 1.9)} w={80} drop />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'pass', enter: 'fade', pad: .8, cues: [{ at: { line: 1, f: .12 }, sfx: 'whoosh', gain: .5 }, { at: { line: 1, f: .5 }, sfx: 'whoosh', gain: .5 }],
      lines: [
        { who: 'azhou', text: '五年才还本。我哪天急用钱，怎么办？', style: 'practical question' },
        { who: 'qianpo', text: '转手卖掉。票到谁手里，利钱就归谁，满记一分也不多付。', style: 'brisk' },
      ],
      scene: c => { const q = c.at(1), m = track(c.t, [[q + .1, 0], [c.at(1, .3), 1], [c.at(1, .46), 1], [c.at(1, .7), 2]]), X = m < 1 ? lerp(330, 830, m) : lerp(830, 1290, m - 1), Y = 420 - Math.abs(Math.sin(m * Math.PI)) * 190 + (1 - Math.abs(m - 1)) * 150
        return <Cam c={c} path={[[0, 460, 450, 1.24], [q - .1, 460, 450, 1.24], [q + .7, 800, 450, 1]]}><Backdrop set="market" />
          <Actor c={c} who="azhou" pose={[[0, 'oops'], [q + .8, 'hail']]} x={260} y={850} h={680} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [q + .5, 'weigh']]} x={820} y={820} h={630} face="L" /><Actor c={c} who="husan" pose={m > 1.8 ? 'hype' : 'smug'} x={1370} y={850} h={680} />
          <Bill x={X + 90} y={Y} s={.42} rot={Math.sin(m * Math.PI) * 9 - 5} />{c.t > c.at(1, .72) && <Tag x={1330} y={210} size={44} color={C.zhusha}>往后利钱归他</Tag>}
        </Cam> },
    },
    {
      kind: 'dial', id: 'year', min: 0, max: YRS, step: 1, start: 1, auto: YRS, show: '第 {} 年', bands: [{ max: 4, id: 'mid' }, { max: 5, id: 'done' }], cues: [{ at: .3, sfx: 'page' }],
      lines: [{ who: 'qianpo', text: '票上有五个角，一年剪一个，换五块。剪子给你。', style: 'handing over the scissors' }],
      prompt: '一年一年往下剪，看手里收了多少、还剩什么',
      scene: c => <Cut c={c} k={+c.vars.year} />,
    },
    {
      kind: 'shot', id: 'redeem', enter: 'cut', pad: 1.1, cues: v => [...Array.from({ length: YRS - +v.year }, (_, i) => ({ at: .5 + i * .35, sfx: 'page' as const, gain: .5 })), { at: { line: 0, f: .72 }, sfx: 'coins' }],
      lines: [{ who: 'narrator', text: '五个角剪完，剩下光秃秃一张纸。拿回来，换一百块本钱。', style: 'satisfied' }],
      scene: c => { const a = +c.vars.year, k = track(c.t, [[.4, a], [.4 + (YRS - a) * .35 + .1, YRS, E.lin]]); return <Cut c={c} k={k} back={ramp(c.t, c.at(0, .66), c.at(0, .92))} /> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 1.8, cues: [{ at: { line: 0, dt: 0 }, sfx: 'drum', gain: .6 }],
      lines: [
        { who: 'husan', text: '满记票！九十八，收！', style: 'street hawker shouting' },
        { who: 'aman', text: '九十八？我写的明明是一百！', style: 'startled, offended' },
        { who: 'qianpo', text: '纸上写的归你。街上喊的，归街上。', style: 'dry, amused' },
      ],
      scene: c => { const q = c.at(1), o = { x: 1170, y: 820, h: 620 }, [hx, hy] = spot('husan', 'hype', 'hand', o); return <Cam c={c} path={[[0, 1120, 430, 1.3], [q - .1, 1120, 430, 1.3], [q + .8, 760, 450, 1.06], [c.at(2), 760, 450, 1.06], [c.at(2) + .8, 560, 450, 1.24]]}><Backdrop set="market" />
        <Actor c={c} who="husan" pose="hype" {...o}><Bill x={hx - 60} y={hy + 120} s={.34} rot={-8} /></Actor><Tag x={1430} y={330} size={54} color={C.zhusha}>98 元收</Tag>
        <Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(2), 'giggle']]} face="R" x={330} y={846} h={680} />
        <Actor c={c} who="aman" pose={[[0, 'proud'], [q - .1, 'shock']]} x={650} y={852} h={690} />
      </Cam> },
    },
  ],
}
function Cut({ c, k, back = 0 }: { c: FrameCtx; k: number; back?: number }) {
  const at = Math.min(YRS - 1, Math.floor(k)), f = k - Math.floor(k), done = k >= YRS
  return <Cam c={c} path={[[0, 800, 440, 1.02]]}><Backdrop set="silk" />
    <Bill x={580} y={236 + back * 150} s={1.12} cut={k} rest={done && back > 0} />
    {!done && <Shears x={580 + (-BW / 2 + (at + .5) * SW) * 1.12} y={622} s={.6} open={f > 0 ? 1 - f : .8} />}
    <T x={1290} y={92} size={48}>利钱</T><Stack x={1290} y={440} n={Math.floor(k + .001) * CPN} w={104} /><T x={1290} y={500} size={66} color={C.zhusha}>{`${Math.floor(k + .001) * CPN} 元`}</T>
    {back > 0 && <g opacity={back}><Pile x={1290} y={706} n={F * back} w={48} per={20} cols={5} /><T x={1440} y={640} size={54} anchor="start" color={C.zhusha}>+100</T></g>}
  </Cam>
}
export default film

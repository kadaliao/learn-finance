import { Actor, Arrow, Axes, Backdrop, BigNum, C, Cam, Clip, Curve, E, Fade, Formula, Prop, T, Tag, clamp, fmt, fx, fy, hash, lerp, ramp, sway, track, type Film, type Frame, type FrameCtx, type Line } from '../../kit/index.ts'
import type { ReactNode } from 'react'
import { Sea } from './_heng.tsx'

// 课文：无风险 2%，市场溢价 6%，市场波动 20%。两条船都颠 40%，和市场的相关系数 0.6、0.1
const RF = 2, MRP = 6, SM = 20, SI = 40
const beta = (rho: number) => rho * SI / SM // 1.2 和 0.2
const CARGO = beta(.6), HUNT = beta(.1), pay = (b: number) => RF + b * MRP // 9.2 和 3.2

/** 带旗号的船。x 是中线，y 是吃水线 */
const Ship = ({ x, y, kind, h = 300, rot = 0 }: { x: number; y: number; kind: 'cargo' | 'hunt'; h?: number; rot?: number }) => { const dig = kind === 'hunt'; return <g transform={`translate(${x} ${y}) rotate(${rot})`}>{dig ? <><Prop name="boat" x={0} y={h * .1} h={h * .8} shadow={false} /><g transform={`translate(${h * .2} ${-h * .18}) rotate(28)`}><path d={`M0 0V${-h * .5}`} stroke={C.zhe} strokeWidth={h * .035} strokeLinecap="round" /><path d={`M${-h * .07} ${-h * .5}Q${-h * .08} ${-h * .68} 0 ${-h * .7}Q${h * .08} ${-h * .68} ${h * .07} ${-h * .5}Z`} fill="#8fa3a6" stroke={C.mo} strokeWidth="4" /></g></> : <Prop name="ship" x={0} y={h * .1} h={h} shadow={false} />}
  <g transform={`translate(${-h * .02} ${-h * .11})`}><rect x={-h * .15} y={-h * .15} width={h * .3} height={h * .24} rx="4" fill={dig ? C.shiqing : C.zhusha} stroke={C.mo} strokeWidth="4" /><T x={0} y={h * .045} size={h * .19} color={C.juanLight}>{dig ? '寻' : '货'}</T></g></g> }

/** 一间水槽：水面随潮升降，一尺 F 像素 */
const F = 150, REST = 520
function Dock({ x, w = 330, lift, name, t, id, children, tag, o = 1 }: { x: number; w?: number; lift: number; name: string; t: number; id: string; children?: (y: number) => ReactNode; tag?: string; o?: number }) {
  const y = REST - lift * F
  return <g><Clip x={x - w / 2} y={60} w={w} h={620}>{children?.(y)}<Sea id={id} surf={() => y} t={t} x0={x - w / 2 - 10} x1={x + w / 2 + 10} y={y} o={.88} lines={2} bottom={700} /></Clip>
    <path d={`M${x - w / 2} 210V682H${x + w / 2}V210`} fill="none" stroke={C.zhe} strokeWidth="14" strokeLinejoin="round" /><path d={`M${x - w / 2 + 8} ${REST}H${x + w / 2 - 8}`} stroke={C.zhusha} strokeWidth="5" strokeDasharray="14 10" />
    <T x={x} y={748} size={46}>{name}</T>{tag && <g opacity={o}><path d={`M${x + w / 2 - 44} ${REST}V${y}`} stroke={C.zhusha} strokeWidth="10" /><path d={`M${x + w / 2 - 62} ${y}h36M${x + w / 2 - 62} ${REST}h36`} stroke={C.zhusha} strokeWidth="6" /><T x={x} y={150} size={58} color={C.zhusha} halo>{tag}</T></g>}</g>
}

/** 满江的小船，各晃各的；tide 是大潮抬了多少像素 */
const N = 36
const own = (i: number, t: number) => Math.sin(t * (1.3 + hash(i, 61) * 1.6) + hash(i, 62) * 6.28) * 46
function Many({ c, tide, amp = 1, y = 470, hunt = false }: { c: FrameCtx; tide: number; amp?: number; y?: number; hunt?: boolean }) {
  const all = Array.from({ length: N }, (_, i) => own(i, c.t) * amp), m = all.reduce((a, b) => a + b, 0) / N
  return <g>{all.map((d, i) => { const r = i % 3, x = 110 + Math.floor(i / 3) * 124 + r * 40, Y = y + (r - 1) * 74 - d - tide; return <g key={i}><Prop name="skiff" x={x} y={Y} w={108} shadow={false} rot={d * .16} />{hunt && <path d={`M${x + 8} ${Y - 20}l20 -46m-8 -14q14 -14 18 6z`} stroke={C.zhe} strokeWidth="6" fill="#8fa3a6" strokeLinecap="round" />}</g> })}
    <path d={`M60 ${y - m - tide}H1540`} stroke={C.zhusha} strokeWidth="8" strokeDasharray="22 12" /></g>
}

const SML: Frame = { x: 760, y: 150, w: 640, h: 500, x0: 0, x1: 2.1, y0: 0, y1: 15 }

const film: Film = {
  id: 'capm', title: '水线', music: 'xing',
  logline: '两条船，一样颠，工钱差了快三倍。凭什么？',
  poster: { beat: 'unfair', t: 4.5 },
  beats: [
    {
      kind: 'shot', id: 'unfair', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .7 }],
      lines: [
        { who: 'husan', text: '不公平！我们寻宝船，跟他货船一样颠！', style: 'furious protest' },
        { who: 'husan', text: '他拿的工钱，快有我们三倍！', style: 'outraged' },
        { who: 'qianpo', text: '你颠你的，与我何干？', style: 'icy' },
      ],
      scene: c => { const s = (x: number) => 560 + Math.sin(x / 170 + c.t * 1.7) * 30, a = Math.cos(420 / 170 + c.t * 1.7) * 9, b = Math.cos(1160 / 170 + c.t * 1.7) * 9; return <Cam c={c} path={[[0, 940, 430, 1.12], [c.at(1), 800, 440, 1], [c.at(2) - .15, 800, 440, 1], [c.at(2) + .35, 1060, 520, 1.25]]}><Backdrop set="river" />
        <Ship x={300} y={s(300) + 8} kind="cargo" h={440} rot={a} /><Ship x={730} y={s(730) + 8} kind="hunt" h={400} rot={b} /><Sea id="cp-open" surf={s} t={c.t} y={560} o={.88} />
        <path d="M860 1300Q850 760 980 742Q1300 716 2000 736V1300Z" fill="#a98450" stroke={C.zhe} strokeWidth="5" />
        <Fade c={c} from={c.at(1, .1)} to={c.at(2) - .1}><Tag x={330} y={100} color={C.zhusha}>工钱 三份</Tag><Tag x={730} y={170} color={C.shiqing} o={ramp(c.t, c.at(1, .5), c.at(1, .6))}>工钱 一份</Tag></Fade>
        <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'panic'], [c.at(2), 'smug']]} x={1070} y={862} h={520} face="R" /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(2), 'stern']]} x={1390} y={862} h={500} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'bet', auto: 'same', enter: 'fade',
      lines: [{ who: 'aman', text: '两条船，都颠四成。工钱怎么算才公道？', style: 'puzzled' }],
      prompt: '一样颠，谁该多拿？',
      options: [{ id: 'same', text: '一样多才公平' }, { id: 'cargo', text: '货船多拿' }, { id: 'hunt', text: '寻宝船多拿' }],
      scene: c => { const v = c.vars.bet, h = (w: number, x: number) => 545 + Math.sin(x / 120 + c.t * w) * 26, W = 1.7; return <g><Backdrop set="river" soft={.8} />{([['cargo', 400, W], ['hunt', 1190, W]] as const).map(([k, x, w]) => <g key={k} opacity={!v || v === k || v === 'same' ? 1 : .5}><Ship x={x} y={h(w, x) + 6} kind={k} h={420} rot={Math.cos(x / 120 + c.t * w) * 10} /><T x={x} y={110} size={50} halo>颠 40%</T></g>)}<Sea id="cp-bet" surf={x => h(W, x)} t={c.t} y={545} o={.9} />
        {[-1, 1].map(s => { const n = v === 'same' ? 3 : (v === 'cargo') === (s < 0) && v ? 5 : v ? 1 : 0; return <g key={s}>{Array.from({ length: n }, (_, i) => <Prop key={i} name="coin" x={795 + s * 395 - (n - 1) * 34 + i * 68} y={690} w={62} shadow={false} />)}</g> })}</g> },
    },
    {
      kind: 'shot', id: 'rush', enter: 'cut', pad: .6, cues: v => v.bet === 'cargo' ? [{ at: .2, sfx: 'wood' }] : [{ at: .2, sfx: 'gong' }, { at: { line: 1 }, sfx: 'whoosh' }],
      lines: { by: 'bet', cases: {
        cargo: [{ who: 'husan', text: '还多给他？我们就不冒险？', style: 'indignant' }, { who: 'qianpo', text: '你一条船挖空了，别人那条挖着了。我各拿一点，正好补上。', style: 'smug explanation' }],
        same: rush('那就一样多！'), hunt: rush('好！寻宝船加钱！'),
      }, fallback: [] },
      scene: c => c.vars.bet === 'cargo' ? <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 900, 450, 1.05]]}><Backdrop set="river" soft={1} /><Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={420} y={1140} h={900} face="R" shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={1240} y={1160} h={880} shadow={false} />
        <Fade c={c} from={c.at(1)}>{Array.from({ length: 10 }, (_, i) => <g key={i}><rect x={300 + i * 104} y={96} width="92" height="92" rx="8" fill={C.juanLight} stroke={C.zhe} strokeWidth="4" />{i === 3 || i === 7 ? <Prop name="chest" x={346 + i * 104} y={176} w={70} shadow={false} /> : <Prop name="skiff" x={346 + i * 104} y={158} w={76} shadow={false} />}</g>)}</Fade></Cam>
        : <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(1), 800, 450, 1]]}><Backdrop set="river" /><Sea id="cp-rush" surf={x => 420 + Math.sin(x / 130 + c.t) * 5} t={c.t} y={420} o={.92} /><g transform={`translate(${lerp(-1650, 0, ramp(c.t, .2, c.at(1), E.out))} 0)`}><Many c={c} tide={0} y={560} hunt amp={c.t > c.at(1) ? .9 : .5} /></g>
          <Actor c={c} who="husan" pose={[[0, 'hype'], [c.at(1), 'smug']]} x={350} y={1120} h={740} face="R" shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [c.at(1), 'giggle']]} x={1330} y={1130} h={760} shadow={false} /></Cam>,
    },
    {
      kind: 'shot', id: 'tide', enter: 'fade', pad: .8, cues: [{ at: { line: 1, f: .35 }, sfx: 'water', gain: 1 }],
      lines: [
        { who: 'qianpo', text: '船一多，你高我低，自己抵掉了。这份颠，我凭什么加钱？', style: 'matter of fact' },
        { who: 'qianpo', text: '只有大潮抵不掉。它一退，满江的船一块儿往下坐！', style: 'grave' },
      ],
      scene: c => { const d = track(c.t, [[c.at(1, .35), 0], [c.at(1, .6), -190, E.in]]); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1, .3), 800, 450, 1], [c.at(1, .6), 800, 480, 1.05]]}><Backdrop set="river" /><Sea id="cp-tide" surf={x => 390 - d + Math.sin(x / 150 + c.t) * 5} t={c.t} y={390 - d} o={.92} lines={2} /><Many c={c} tide={d} y={490} />
        <T x={96} y={458 - d} size={46} anchor="start" halo color={C.zhusha} o={ramp(c.t, c.at(0, .3), c.at(0, .45))}>平均</T>{d < -4 && <Arrow from={[1470, 480]} to={[1470, 480 - d]} p={1} color={C.zhusha} w={13} bend={0} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'line', enter: 'scroll', cues: [{ at: { line: 0, f: .1 }, sfx: 'water', gain: .7 }],
      lines: [
        { who: 'azhou', text: '我量过。潮涨一尺，货船抬一尺二。寻宝船，才抬两寸。', style: 'reporting' },
        { who: 'narrator', text: '跟着大潮动多少，叫贝塔。货船一点二，寻宝船零点二。' },
      ],
      scene: c => { const k = ramp(c.t, c.at(0, .15), c.at(0, .5)), o = ramp(c.t, c.at(1, .2), c.at(1, .5)), q = c.t > c.at(1) ? Math.cos((c.t - c.at(1)) * 1.3) : 1, l = k * q; return <g><Backdrop set="silk" />
        <Dock x={270} lift={l} name="大潮" id="cp-d1" t={c.t} tag="1" o={k} />
        <Dock x={680} lift={l * CARGO} name="货船" id="cp-d2" t={c.t} tag={o > .4 ? 'β 1.2' : '1.2'} o={k}>{y => <Ship x={660} y={y + 6} kind="cargo" h={250} />}</Dock>
        <Dock x={1090} lift={l * HUNT} name="寻宝船" id="cp-d3" t={c.t} tag={o > .4 ? 'β 0.2' : '0.2'} o={k}>{y => <Ship x={1070} y={y + 6} kind="hunt" h={250} />}</Dock>
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1), 'muse']]} x={1430} y={1180} h={820} face="L" shadow={false} />
      </g> },
    },
    {
      kind: 'guess', id: 'due', enter: 'fade', min: 0, max: 12, step: .2, start: 8, auto: 3.2, truth: pay(HUNT), show: '{} 个点',
      lines: [{ who: 'qianpo', text: '钱白放着，两个点。跟满大潮，再添六个。寻宝船只跟两成，该拿几个？', style: 'quizzing' }],
      prompt: '寻宝船跟潮 0.2，该拿几个点？',
      scene: c => { const v = +c.vars.due, K = 40, y = 690; return <g><Backdrop set="silk" /><path d={`M150 ${y}H1090`} stroke={C.mo} strokeWidth="6" />
        {([[270, 0, '白放着'], [560, 1, '跟满潮']] as const).map(([x, b, n]) => <g key={n}><rect x={x - 70} y={y - RF * K} width="140" height={RF * K} fill={C.zhe} opacity=".6" stroke={C.mo} strokeWidth="4" />{b > 0 && <rect x={x - 70} y={y - pay(b) * K} width="140" height={MRP * K * b} fill={C.nijin} stroke={C.mo} strokeWidth="4" />}<T x={x} y={y - pay(b) * K - 22} size={58}>{fmt(pay(b), 0)}</T><T x={x} y={y - 28} size={38} color={C.juanLight}>{n}</T></g>)}
        <rect x={840} y={y - v * K} width="140" height={v * K} fill={C.shiqing} opacity=".75" stroke={C.mo} strokeWidth="4" /><T x={910} y={y - v * K - 22} size={62} color={C.zhusha} halo>{fmt(v, 1)}</T><T x={910} y={y - v * K - 92} size={44} halo>寻宝船</T>
        <Actor c={c} who="qianpo" pose="weigh" x={1370} y={1190} h={860} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'fair', enter: 'cut', cues: [{ at: { line: 1, f: .4 }, sfx: 'coins', gain: .6 }],
      lines: { by: 'due', cases: { low: due('给少了。'), near: due('会算。'), high: due('给多了。') }, fallback: due('算给你看。') },
      scene: c => <g><Backdrop set="bank" soft={1} dim={.15} /><rect x={110} y={110} width="880" height="580" rx="10" fill={C.juanLight} stroke={C.zhe} strokeWidth="6" />
        <T x={160} y={270} size={46} anchor="start" color={C.shiqing}>寻宝船</T><Formula c={c} at={c.at(1, .02)} x={630} y={256} size={62} tex={String.raw`\k{a}{2}+\k{b}{0.2}\times\k{d}{6}=\k{e}{3.2}`} parts={{ a: { at: c.at(1, .02) }, b: { at: c.at(1, .2), color: C.shiqing }, d: { at: c.at(1, .35) }, e: { at: c.at(1, .6), color: C.zhusha } }} />
        <T x={160} y={450} size={46} anchor="start" color={C.zhusha}>货船</T><Formula c={c} at={c.at(2, .05)} x={630} y={436} size={62} tex={String.raw`\k{a}{2}+\k{b}{1.2}\times\k{d}{6}=\k{e}{9.2}`} parts={{ b: { color: C.shiqing }, e: { at: c.at(2, .4), color: C.zhusha } }} />
        <Fade c={c} from={c.at(2, .4)}><T x={550} y={620} size={46}>同样颠 40，只差跟潮多少</T></Fade>
        <Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'whisper'], [c.at(2), 'broke']]} x={1290} y={1170} h={920} shadow={false} />
      </g>,
    },
    {
      kind: 'dial', id: 'rope', enter: 'fade', min: 0, max: 2, step: .1, start: 0, auto: 1, show: 'β {}', bands: [{ max: .65, id: 'loose' }, { max: 1.45, id: 'mid' }, { max: 2, id: 'tight' }],
      lines: [{ who: 'azhou', text: '跟潮跟多紧，你来调。看工钱怎么走。', style: 'inviting' }],
      prompt: '跟潮越紧，工钱越高。你要多紧？',
      scene: c => { const b = +c.vars.rope, l = Math.sin(c.t * 1.8) * .55; return <g><Backdrop set="silk" /><Dock x={330} w={430} lift={l * b * .8 - .15} name="" id="cp-dial" t={c.t}>{y => <Ship x={330} y={y + 6} kind="cargo" h={260} />}</Dock>
        <Axes f={SML} xt={[[0, '0'], [1, '1'], [2, '2']]} yt={[[2, '2'], [8, '8'], [14, '14']]} /><Curve f={SML} fn={pay} color={C.shiqing} dash /><Curve f={SML} fn={pay} to={Math.max(.001, b)} color={C.zhusha} /><circle cx={fx(SML, b)} cy={fy(SML, pay(b))} r="22" fill={C.zhusha} stroke={C.juanLight} strokeWidth="6" />
        <BigNum v={pay(b)} x={fx(SML, b) + (b > 1.2 ? -170 : 150)} y={Math.min(fy(SML, 0) - 16, fy(SML, pay(b)) + (b > 1.2 ? -20 : 70))} size={84} unit="%" fmt={v => fmt(v, 1)} color={C.zhusha} /><T x={1470} y={664} size={44}>β</T><T x={800} y={120} size={44} anchor="start">该拿的工钱</T></g> },
    },
    {
      kind: 'shot', id: 'caveat', enter: 'cut', cues: [{ at: { line: 1 }, sfx: 'page', gain: .6 }],
      lines: { by: 'rope', cases: { loose: law('不跟潮，就拿白放着的钱。'), mid: law('跟满潮，八个点上下。'), tight: law('跟得越紧，退潮也摔得越狠。') }, fallback: law('一条直线，跟多少，给多少。') },
      scene: c => { const f: Frame = { ...SML, x: 200, w: 760 }, o = ramp(c.t, c.at(1), c.at(1, .6)); return <g><Backdrop set="silk" /><Axes f={f} xt={[[0, '0'], [1, '1'], [2, '2']]} yt={[[2, '2'], [8, '8'], [14, '14']]} /><Curve f={f} fn={pay} color={C.zhusha} />
        {([[0, '白放着', 1], [HUNT, '寻宝', -1], [1, '大潮', 1], [CARGO, '货船', -1]] as const).map(([b, n, s]) => <g key={n}><circle cx={fx(f, b)} cy={fy(f, pay(b))} r="17" fill={C.shiqing} stroke={C.juanLight} strokeWidth="5" /><T x={fx(f, b) + s * -14} y={fy(f, pay(b)) + (s > 0 ? -34 : 62)} size={40} anchor={s > 0 ? 'middle' : 'start'} halo>{n}</T></g>)}
        <g opacity={o}><path d={`M${fx(f, 0)} ${fy(f, 4)}L${fx(f, 2.1)} ${fy(f, 10.6)}`} stroke={C.zhe} strokeWidth="7" strokeDasharray="16 12" /><T x={fx(f, 1.62)} y={fy(f, 5.4)} size={42} halo color={C.zhe}>真账更平些</T></g><T x={1020} y={664} size={44}>β</T>
        <Actor c={c} who="laozhou" pose={[[0, 'write'], [c.at(1), 'wait']]} x={1330} y={1190} h={900} shadow={false} /></g> },
    },
    {
      kind: 'shot', id: 'sign', enter: 'fade', pad: 1.8, cues: [{ at: { line: 0, f: .35 }, sfx: 'whoosh', gain: .4 }, { at: { line: 2, f: 1, dt: .4 }, sfx: 'stamp' }],
      lines: [
        { who: 'aman', text: '我的伞船也要雇人。这一栏「颠簸」，我得改改。', style: 'thoughtful' },
        { who: 'qianpo', text: '哟。这一笔，谁教你的？', style: 'quick, amused, caught off guard' },
        { who: 'aman', text: '您刚教的。', style: 'cheerful' },
      ],
      scene: c => { const x = ramp(c.t, c.at(0, .55), c.at(0, .75)), w = ramp(c.t, c.at(0, .75), c.at(1), E.lin), s = '跟着大潮的颠簸', st = c.at(2, 1) + .4, q = ramp(c.t, st, st + .18, E.in); return <Cam c={c} path={[[0, 760, 430, 1.12], [c.at(1), 800, 450, 1]]}><Backdrop set="shop" soft={1} dim={.12} />
        <Actor c={c} who="aman" pose={[[0, 'work'], [c.at(1), 'think'], [c.at(2), 'cheer']]} x={260} y={1140} h={860} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), 'stern'], [c.at(2, .8), 'giggle']]} x={1370} y={1150} h={840} shadow={false} />
        <rect x={510} y={110} width="600" height="620" rx="8" fill={C.juanLight} stroke={C.zhe} strokeWidth="6" /><T x={810} y={190} size={54}>伞船契</T><path d="M550 220H1070M550 330H1070M550 600H1070" stroke={C.zhe} strokeWidth="4" opacity=".6" /><T x={570} y={296} size={44} anchor="start">工钱，照这栏给：</T>
        <T x={590} y={420} size={58} anchor="start" o={1 - x * .55}>颠簸</T><path d={`M580 402H${580 + 140 * x}`} stroke={C.zhusha} strokeWidth="9" strokeLinecap="round" opacity={x > 0 ? 1 : 0} />
        <T x={590} y={540} size={60} anchor="start" color={C.zhusha}>{s.slice(0, Math.floor(w * s.length + .01))}</T>
        {q > 0 && <g transform={`translate(985 660) scale(${lerp(2, 1, q)}) rotate(-6)`} opacity={q}><rect x="-62" y="-46" width="124" height="92" rx="8" fill="none" stroke={C.zhusha} strokeWidth="8" /><T x={0} y={18} size={52} color={C.zhusha}>满记</T></g>}
      </Cam> },
    },
  ],
}
function rush(first: string): Line[] { return [{ who: 'husan', text: first + '都来寻宝喽！', style: 'whooping' }, { who: 'qianpo', text: '满江都改行了。那我各拿一点，有空的，有挖着的，正好补上。', style: 'smug' }] }
function due(first: string): Line[] { return [{ who: 'qianpo', text: first, style: 'crisp' }, { who: 'qianpo', text: '两个，加上六个的两成。三个点二，一厘不少你的。', style: 'reciting' }, { who: 'husan', text: '……货船也对，九个点二。', style: 'defeated mumble' }] }
function law(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'summing up' }, { who: 'laozhou', text: '照这个算法是这样。可真拿账去对，线没这么直，别当铁律。', style: 'cautioning' }] }
export default film

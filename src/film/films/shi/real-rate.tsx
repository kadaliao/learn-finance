import { useId, type ReactNode } from 'react'
import { Actor, Arrow, Backdrop, BigNum, C, Cam, E, Fade, Formula, Prop, Shadow, Slip, Stack, T, Tag, clamp, fmt, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片的数：存一万，名义 2%；米价十块一斤，涨 3%
const P = 10000, NOM = .02, INF = .03, RICE = 10
const real = (n: number, i: number) => (1 + n) / (1 + i) - 1
const JIN = P * (1 + NOM) / (RICE * (1 + INF)) // 990.29 斤
const WANT = .03, EXPECT = .04, ASKED = (1 + WANT) * (1 + EXPECT) - 1, CAME = .06 // 想真赚 3%，以为涨 4%，该写 7.12%；真来了 6%
const sg = (x: number, d = 2) => { const v = (x * 100).toFixed(d); return (+v > 0 ? '+' : +v < 0 ? '−' : '') + v.replace('-', '') + '%' }

// —— 江、船、木桩。岸不动，船在岸上的位置就是「实际」 ——
const WATER = 640
/** 江水：波纹顺着水流走；off 是已经流过去多少像素，往左为正 */
function River({ c, off, children }: { c: FrameCtx; off: number; children?: ReactNode }) {
  const id = useId()
  return <g><Backdrop scene="yan" pan={.3} /><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d9a97" /><stop offset="1" stopColor="#1d5560" /></linearGradient>
    <rect x="-200" y={WATER - 60} width="2000" height="700" fill={`url(#${id})`} />{children}
    {Array.from({ length: 26 }, (_, i) => { const row = i % 6, y = WATER + 20 + row * 40, w = 90 + row * 26, X = (((i * 331 - off * (.6 + row * .14)) % 2100) + 2100) % 2100 - 250; return <path key={i} d={`M${X} ${y}q${w / 4} ${-9 - row} ${w / 2} 0t${w / 2} 0`} fill="none" stroke="#d8efe6" strokeWidth={3 + row * .6} strokeLinecap="round" opacity={.3 + .05 * row} /> })}
</g>
}
/** 岸上一根木桩，写着字 */
const Post = ({ x, y = WATER - 40, text, color = C.mo, h = 150 }: { x: number; y?: number; text?: string; color?: string; h?: number }) => <g><rect x={x - 13} y={y - h} width="26" height={h + 24} rx="6" fill="#7a5230" stroke={C.zhe} strokeWidth="5" /><path d={`M${x - 5} ${y - h + 12}V${y}`} stroke="#4c2f18" strokeWidth="3" opacity=".6" />{text && <Tag x={x} y={y - h - 26} size={36} color={color}>{text}</Tag>}</g>
/** 一条平底船。(x,y) 是甲板中点；甲板宽 760，站人 */
function Barge({ c, x, y, children, w = 760, plank = 0 }: { c: FrameCtx; x: number; y: number; children?: ReactNode; w?: number; plank?: number }) {
  const h = w / 2
  return <g transform={`translate(${x} ${y + sway(c.t, 4, 3.4)}) rotate(${sway(c.t, .5, 4.1)})`}><path d={`M${-h - 90} -18Q${-h - 30} 100 ${-h + 40} 112H${h - 40}Q${h + 40} 100 ${h + 110} -34L${h} 0H${-h}Z`} fill="#6e4420" stroke={C.zhe} strokeWidth="7" strokeLinejoin="round" /><path d={`M${-h - 50} 34Q0 66 ${h + 60} 24M${-h - 10} 74Q0 98 ${h + 20} 66`} fill="none" stroke="#3f2612" strokeWidth="4" opacity=".6" />
    <rect x={-h} y="-10" width={w} height="22" rx="5" fill="#a5713a" stroke={C.zhe} strokeWidth="5" />{Array.from({ length: Math.floor(w / 76) }, (_, i) => <path key={i} d={`M${-h + 38 + i * 76} -8V10`} stroke={C.zhe} strokeWidth="3" opacity={.5 + .5 * plank} />)}{children}</g>
}
/** 一斗米：木斗里冒尖 */
const Rice = ({ x, y, s = 1, k = 1 }: { x: number; y: number; s?: number; k?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><Shadow x={0} y={0} rx={130} /><path d={`M-104 -120Q0 ${-120 - 96 * k} 104 -120Z`} fill="#fdf6e3" stroke="#b99b67" strokeWidth="4" />{Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={-76 + (i * 41) % 152} cy={-128 - ((i * 23) % 36) * k} rx="6" ry="3" fill="#e2cfa3" transform={`rotate(${i * 37} ${-76 + (i * 41) % 152} ${-128 - ((i * 23) % 36) * k})`} />)}<path d="M-120 -124H120L98 0H-98Z" fill="#a5713a" stroke={C.zhe} strokeWidth="6" /><path d="M-114 -84H114M-106 -36H106" stroke={C.zhe} strokeWidth="5" /></g>

const paid = (first: Line, last: Line): Line[] => [first, { who: 'azhou', text: '真对不住！今年什么都涨，涨了六个点！', style: 'out of breath, apologetic' }, last]
const film: Film = {
  id: 'real-rate', title: '倒退的船', music: 'you',
  logline: '钱多了两百块，米却少了十斤。',
  poster: { beat: 'deck', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'rich', enter: 'cut', cues: [{ at: .2, sfx: 'coins' }, { at: { line: 1, f: .3 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'aman', text: '存了一年，一万变一万零二百！我发财啦！', style: 'gleeful' },
        { who: 'husan', text: '巧了，米也涨啦！十块一斤，今天十块三！', style: 'cheerful hawker' },
      ],
      scene: c => <Cam c={c} path={[[0, 620, 420, 1.22], [c.at(1) - .1, 640, 420, 1.25], [c.at(1) + .4, 930, 430, 1.12, E.out]]}><Backdrop set="market" />
        <Rice x={820} y={850} s={1.1} /><Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1, .5), 'doubt']]} x={510} y={846} h={650} /><Actor c={c} who="husan" pose={[[0, 'smug'], [c.at(1), 'hype']]} x={1110} y={846} h={650} />
        <Fade c={c} from={c.at(0, .3)} to={c.at(1) - .1}><Tag x={870} y={140} size={50} color={C.zhusha}>10,000 → 10,200</Tag></Fade><Fade c={c} from={c.at(1, .5)}><Tag x={820} y={590} size={48} color={C.zhusha}>一斤 10.3 元</Tag></Fade></Cam>,
    },
    {
      kind: 'guess', id: 'jin', min: 900, max: 1100, step: 1, start: 1020, auto: 1020, truth: JIN, show: '{} 斤', bands: [{ max: 985, id: 'low' }, { max: 999, id: 'near' }, { max: 1100, id: 'high' }],
      lines: [{ who: 'narrator', text: '去年的一万，能买一千斤。今年这一万零二百呢？' }],
      prompt: '10,200 元，米 10.3 元一斤，能买多少斤？',
      scene: c => { const v = +c.vars.jin; return <g><Backdrop set="market" soft={1} dim={.2} /><Rice x={460} y={620} s={1.5} /><T x={460} y={270} size={48} halo>去年 1,000 斤</T><Rice x={1080} y={620} s={1.5} k={clamp(1 + (v - 1000) / 100, 0, 2)} /><BigNum v={v} x={1080} y={250} size={130} fmt={n => fmt(n, 0)} unit="斤" color={C.zhusha} /></g> },
    },
    {
      kind: 'shot', id: 'short', enter: 'cut', pad: 1, cues: [{ at: { line: 1, f: .5 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .8 }, sfx: 'gong', gain: .35 }],
      lines: { by: 'jin', cases: Object.fromEntries([['low', '还没那么惨吧？'], ['near', '果然少了！'], ['high', '不是该多几斤吗？']].map(([k, t]) => [k, [{ who: 'aman', text: t, style: k === 'near' ? 'vindicated, annoyed' : 'puzzled' }, { who: 'laozhou', text: '九百九十斤。钱多了两百，米少了十斤。', style: 'deadpan' }, { who: 'aman', text: '那我到底是赚了，还是亏了？', style: 'bewildered' }]])) as never, fallback: [] },
      scene: c => { const a = ramp(c.t, c.at(1, .35), c.at(1, .6)), b = ramp(c.t, c.at(1, .65), c.at(1, .9)); return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 820, 440, 1.05]]}><Backdrop set="study" soft={.8} dim={.15} />
        <Stack x={330} y={650} n={20} w={150} /><Stack x={330} y={650 - 20 * 150 * .155} n={Math.round(3 * a)} w={150} /><T x={330} y={740} size={44} halo>钱</T><Fade c={c} from={c.at(1, .4)}><T x={330} y={110} size={64} halo color={C.shilv}>+200 元</T></Fade>
        <Rice x={760} y={660} s={1.35} k={1 - .75 * b} /><T x={760} y={740} size={44} halo>米</T><Fade c={c} from={c.at(1, .7)}><T x={760} y={330} size={64} halo color={C.zhusha}>−10 斤</T></Fade>
        <Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(2), 'wait']]} x={1420} y={1130} h={760} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1, .7), 'shock'], [c.at(2), 'doubt']]} face="L" x={1130} y={1130} h={840} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'deck', enter: 'ink', pad: 1.1, lead: .8, cues: [{ at: .2, sfx: 'water', gain: .6 }, { at: { line: 1, f: .2 }, sfx: 'wood' }, { at: { line: 1, f: .5 }, sfx: 'whoosh', gain: .4 }],
      lines: [
        { who: 'laozhou', text: '上船。你在甲板上，往前走两步。', style: 'dry, instructing' },
        { who: 'narrator', text: '脚往前走了两步，水把船往后推了三步。对着岸上的木桩看，你退了。' },
      ],
      // 一步 = 120 像素。脚下往右 2 步，船往左 3 步，岸上看退了 1 步
      scene: c => { const S = 120, walk = 2 * ramp(c.t, c.at(0, .75), c.at(1, .3)), drift = 3 * ramp(c.t, c.at(1, .2), c.at(1, .65)), X0 = 860, bx = X0 - drift * S, px = bx + walk * S, seen = c.at(1, .68), moving = walk > 0 && walk < 2
        return <Cam c={c} path={[[0, 860, 450, 1.05], [seen, 800, 450, 1], [seen + .8, 760, 430, 1.22]]}><River c={c} off={drift * S * 1.4 + c.t * 24}><Post x={X0} y={WATER - 50} h={300} text="出发" />
          <Barge c={c} x={bx} y={WATER + 60} plank={1}><Actor c={c} who="laozhou" pose="wait" x={-250} y={0} h={360} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'proud'], [seen, 'shock']]} x={(px - bx)} y={moving ? -Math.abs(Math.sin(c.t * 9)) * 9 : 0} h={380} shadow={false} />
            {walk > .05 && <Arrow from={[0, 60]} to={[walk * S, 60]} bend={0} w={11} color="#ffe0a0" />}</Barge>
          <Fade c={c} from={c.at(1, .3)}><Arrow from={[1330, WATER + 190]} to={[1330 - 3 * S, WATER + 190]} bend={0} w={16} color="#e8f3ea" /><T x={1150} y={WATER + 160} size={44} color="#e8f3ea">水退三步</T></Fade>
          <Fade c={c} from={seen}><Arrow from={[X0, 196]} to={[X0 - S, 196]} bend={0} w={15} p={ramp(c.t, seen, seen + .4)} /><T x={X0 - 60} y={160} size={48} halo color={C.zhusha}>退了一步</T></Fade></River></Cam> },
    },
    {
      kind: 'dial', id: 'flow', min: -4, max: 8, step: 1, start: 3, auto: -2, show: '物价 {}%',
      lines: [{ who: 'laozhou', text: '脚步不变，还是两个点。水，你来推。', style: 'handing over' }],
      prompt: '名义利率 2% 不变。物价一年涨多少，你才真的在前进？',
      scene: c => { const v = +c.vars.flow, r = real(NOM, v / 100) * 100, S = 62, X0 = 800, bx = X0 - v * S * .8, px = X0 + r * S * .8, dir = Math.sign(v)
        return <g><River c={c} off={c.t * v * 26}><Post x={X0} y={WATER - 50} h={300} text="出发" /><Barge c={c} x={bx} y={WATER + 10} w={620}><Actor c={c} who="aman" pose={r > .01 ? 'cheer' : r < -.01 ? 'regret' : 'think'} x={clamp(px - bx, -230, 230)} y={0} h={330} shadow={false} /></Barge></River>
          {dir !== 0 && <><Arrow from={[1300 + dir * 80, 470]} to={[1300 - dir * (40 + Math.abs(v) * 14), 470]} bend={0} w={16} color="#12404a" /><T x={1300} y={430} size={42} halo>{v > 0 ? '水往后推' : '水往前送'}</T></>}
          <T x={400} y={110} size={44} halo>岸上看，实际</T><BigNum v={r} x={400} y={240} size={140} fmt={n => sg(n / 100)} color={r > .004 ? C.shilv : r < -.004 ? C.zhusha : C.mo} /></g> },
    },
    {
      kind: 'shot', id: 'law', enter: 'scroll', pad: 1.1, cues: [{ at: { line: 1, f: .2 }, sfx: 'page', gain: .4 }],
      lines: [
        { who: 'narrator', text: '水要是倒着流，站着不动也在前进。那叫通缩。' },
        { who: 'laozhou', text: '脚步是名义利率，水流是涨价。岸上看见的，才是实际利率。', style: 'summing up, dry' },
      ],
      scene: c => { const f = c.at(1), bx = lerp(600, 1040, ramp(c.t, c.at(0, .1), c.at(0, .9), E.io)); return <g>{c.t < f && <River c={c} off={-c.t * 90}><Post x={600} y={WATER - 50} h={310} text="出发" /><Barge c={c} x={bx} y={WATER + 10} w={560}><Actor c={c} who="aman" pose="proud" x={0} y={0} h={360} shadow={false} /></Barge>
          <Arrow from={[430, 760]} to={[860, 760]} bend={0} w={16} color="#e8f3ea" p={ramp(c.t, .3, 1)} /><Fade c={c} from={c.at(0, .7)}><Tag x={1130} y={130} size={56} color={C.shiqing}>通缩：物价往下走</Tag></Fade></River>}
        {c.t >= f && <><River c={c} off={c.t * 60} /><rect width="1600" height="900" fill="#0b1d33" opacity=".28" /><rect x="150" y="90" width="1300" height="230" fill="#f0e0b8" stroke={C.zhe} strokeWidth="6" />
          <Formula c={c} x={800} y={205} size={88} at={f + .1} tex={String.raw`\k{r}{r}=\frac{1+\k{n}{2\%}}{1+\k{i}{3\%}}-1\approx\k{v}{-0.97\%}`} parts={{ n: { at: f + .2, color: C.shilv }, i: { at: c.at(1, .35), color: C.shiqing }, r: { at: c.at(1, .7), color: C.zhusha }, v: { at: c.at(1, .8), color: C.zhusha } }} />
          <Barge c={c} x={800} y={WATER + 40} w={560}><Actor c={c} who="aman" pose="think" x={60} y={0} h={290} shadow={false} /></Barge>
          <Fade c={c} from={f + .2}><Tag x={330} y={420} size={42} color={C.shilv}>脚步：名义 2%</Tag></Fade><Fade c={c} from={c.at(1, .35)}><Tag x={330} y={510} size={42} color={C.shiqing}>水流：涨价 3%</Tag></Fade><Fade c={c} from={c.at(1, .7)}><Tag x={1280} y={420} size={42} color={C.zhusha}>岸上：实际 −0.97%</Tag></Fade></>}</g> },
    },
    {
      kind: 'choose', id: 'rate', auto: 'three',
      lines: [
        { who: 'azhou', text: '阿满，借我一万，一年还！', style: 'bright, in a hurry' },
        { who: 'aman', text: '我要真赚三个点。估摸着，物价得涨四个点。', style: 'calculating' },
      ],
      prompt: '想真赚 3%，预计物价涨 4%。借条上写多少？',
      options: [{ id: 'three', text: '年利 3%' }, { id: 'seven', text: '年利 7.12%' }, { id: 'twelve', text: '年利 12%' }],
      scene: c => { const v = c.vars.rate; return <Cam c={c} path={[[0, 800, 450, 1.06]]}><Backdrop set="river" soft={.6} /><Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1), 'look']]} x={330} y={1100} h={860} shadow={false} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'point']]} face="L" x={1290} y={1110} h={880} shadow={false} />
        <Slip x={800} y={400} h={470} size={50} cols={['借一万', `年利${v === 'three' ? '三厘' : v === 'seven' ? '七厘一二' : v === 'twelve' ? '一分二' : '……'}`]} /></Cam> },
    },
    {
      kind: 'shot', id: 'year', enter: 'ink', pad: 1.1, lead: .8,
      cues: v => v.rate === 'twelve' ? [{ at: .3, sfx: 'whoosh' }, { at: { line: 1, f: .8 }, sfx: 'wood' }] : [{ at: .3, sfx: 'water', gain: .5 }, { at: { line: 1, dt: .2 }, sfx: 'coins', gain: .5 }],
      lines: { by: 'rate', cases: {
        three: paid({ who: 'aman', text: '一万零三百，连本带利！', style: 'counting happily' }, { who: 'aman', text: '那我这三个点，全冲走了？', style: 'crushed' }),
        seven: paid({ who: 'aman', text: '一万零七百一十二！', style: 'pleased' }, { who: 'aman', text: '还好垫了一层，好歹剩一个点。', style: 'relieved' }),
        twelve: [{ who: 'azhou', text: '一分二？我找钱婆婆去！', style: 'leaving at once' }, { who: 'aman', text: '哎！那我压箱底，总不会少吧？', style: 'calling after, then stubborn' }, { who: 'laozhou', text: '物价涨了六个点。一文没动，也退了五步多。', style: 'deadpan' }],
      }, fallback: [] },
      scene: c => { const id = String(c.vars.rate), n = id === 'three' ? .03 : id === 'seven' ? ASKED : 0, r = real(n, CAME), out = id === 'twelve', t0 = out ? c.at(2) : c.at(1, .5), k = ramp(c.t, t0, t0 + 1.4), X0 = 700, S = 48, bx = X0 - 6 * S * k, px = X0 + r * 100 * S * k, money = P * (1 + n)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 760, 445, 1.1]]}><River c={c} off={c.t * (30 + 90 * k)}><Post x={X0} y={WATER - 50} h={330} text="出发" />
          <Barge c={c} x={bx} y={WATER + 50} w={820}><Actor c={c} who="aman" pose={out ? [[0, 'point'], [c.at(1, .4), 'proud'], [c.at(2, .4), 'regret']] : id === 'three' ? [[0, 'cheer'], [c.at(1, .5), 'shock'], [c.at(2), 'regret']] : [[0, 'cheer'], [c.at(1, .5), 'think'], [c.at(2), 'proud']]} x={px - bx} y={0} h={370} shadow={false} />
            {out && <Prop name="chest" x={px - bx + 160} y={0} h={130} />}{!out && <Prop name="chest" x={px - bx + 150} y={0} h={120} />}
            {out ? <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(2), 'sigh']]} x={-255} y={0} h={350} shadow={false} o={ramp(c.t, c.at(1, .5), c.at(1, .8))} /> : <Actor c={c} who="azhou" pose={[[0, 'carry'], [c.at(1), 'oops']]} x={-290} y={0} h={350} shadow={false} />}</Barge>
          {out && [1190, 1380, 1570].map(x => <rect key={x} x={x} y={WATER - 10} width="22" height="120" fill="#5a3318" />)}{out && <rect x="1150" y={WATER - 14} width="800" height="30" rx="5" fill="#a5713a" stroke={C.zhe} strokeWidth="5" />}{out && <Actor c={c} who="azhou" pose="carry" x={[[0, 1300], [c.at(0, .5), 1300], [c.at(1, .4), 1900, E.in]]} y={WATER} h={340} />}</River>
          <Fade c={c} from={t0}><Arrow from={[X0, 165]} to={[X0 + r * 100 * S, 165]} bend={0} w={15} color={r > 0 ? C.shilv : C.zhusha} p={k} /></Fade>
          <T x={1240} y={130} size={42} halo>{out ? '箱底名义 0%' : `名义 ${sg(n, id === 'three' ? 0 : 2)}`}</T><Fade c={c} from={t0}><T x={1240} y={190} size={42} halo color={C.shiqing}>物价 +6%</T><T x={1240} y={300} size={84} halo color={r > 0 ? C.shilv : C.zhusha}>{`实际 ${sg(r)}`}</T></Fade>{!out && <Fade c={c} from={.2} to={t0 - .2}><Tag x={1240} y={240} size={50} color={C.zhusha}>{`${fmt(money, 0)} 元`}</Tag></Fade>}</Cam> },
    },
    {
      kind: 'shot', id: 'shore', enter: 'fade', pad: 2, lead: 1, cues: [{ at: .2, sfx: 'water', gain: .5 }],
      lines: [{ who: 'narrator', text: '涨多少，谁也说不准，所以借条上总要垫一层。数钱的时候，别忘了看岸。' }],
      scene: c => { const k = ramp(c.t, .5, c.dur, E.lin), look = c.at(0, .65); return <Cam c={c} path={[[0, 760, 450, 1.25], [c.dur, 800, 450, 1]]}><River c={c} off={c.t * 60}>{[260, 560, 860, 1160, 1460].map((x, i) => <Post key={x} x={x} y={WATER - 52} h={96 + (i % 2) * 14} />)}
        <Barge c={c} x={lerp(900, 640, k)} y={WATER + 70} w={600}><Actor c={c} who="aman" pose={[[0, 'work'], [look, 'think']]} face={[[0, 'R'], [look, 'L']]} x={80} y={0} h={340} shadow={false} /><Stack x={-110} y={-8} n={9} w={66} /></Barge></River></Cam> },
    },
  ],
}
export default film

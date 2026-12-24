import { useId, type ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, E, Fade, Prop, Stack, Stroke, T, Tag, Seal, spot, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'
import { Plaque } from './_parts.tsx'

// 课文例题的数：好结局值 30，坏结局值 10
const UP = 30, DOWN = 10, P0 = .6
const price = (p: number) => p * UP + (1 - p) * DOWN, jump = (p: number) => (UP / price(p) - 1) * 100
const NOW = price(P0) // 22

const Letter = ({ x, y, w = 110, rot = 0, o }: { x: number; y: number; w?: number; rot?: number; o?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${w / 110})`} opacity={o}><rect x="-49" y="-66" width="110" height="144" fill="#1a1008" opacity=".28" /><rect x="-55" y="-72" width="110" height="144" fill="#f4e7c6" stroke={C.zhe} strokeWidth="4" /><rect x="-18" y="-72" width="36" height="144" fill={C.zhusha} opacity=".85" /><path d="M-42 -48V44M42 -48V44M-30 -48V20M30 -48V30" stroke="#6b5637" strokeWidth="4" strokeDasharray="13 7" /><path d="M0 -50V48" stroke="#f4e7c6" strokeWidth="6" strokeDasharray="17 9" /></g>
/** 江边路旁一根桩，挂着价牌；q 0→1 翻过去 */
function Post({ c, x, y, from, to, q }: { c: FrameCtx; x: number; y: number; from: number; to: number; q: number }) {
  const s = Math.abs(Math.cos(q * Math.PI)), v = q < .5 ? from : to
  return <g><ellipse cx={x - 80} cy={y} rx="46" ry="10" fill="#1a0d06" opacity=".4" /><path d={`M${x - 80} ${y}V${y - 420}H${x + 86}`} fill="none" stroke="#3b2214" strokeWidth="24" strokeLinejoin="round" /><path d={`M${x - 80} ${y}V${y - 420}H${x + 86}`} fill="none" stroke="#84522d" strokeWidth="15" strokeLinejoin="round" />
    <g transform={`translate(${x + 16} 0) scale(${Math.max(.06, s)} 1) translate(${-x - 16} 0)`}><Plaque c={c} x={x + 16} y={y - 366} w={150} text={fmt(v, 0)} size={.46} lit={q > .02 && q < 1 ? 1 : +(q >= 1) * .5} tone={q >= .5 ? '#ffd9a0' : undefined} /></g></g>
}
const STEP = 470
/** 沿江跑：scroll 是走过的路；人的位置不动，路往后退 */
function Road({ c, scroll, children, ahead = 400, x0 = 470, pan = .1 }: { c: FrameCtx; scroll: number; children?: ReactNode; ahead?: number; x0?: number; pan?: number }) {
  return <g><Backdrop scene="heng" pan={clamp(pan + scroll / 5200)} />
    <path d="M-200 742C300 726 900 752 1800 734V1000H-200Z" fill="#a58450" /><path d="M-200 742C300 726 900 752 1800 734" fill="none" stroke="#5f7a48" strokeWidth="15" />
    {Array.from({ length: 30 }, (_, i) => { const x = ((i * 137 - scroll) % 2000 + 2000) % 2000 - 200; return <path key={i} d={`M${x} ${775 + hash(i, 3) * 110}q24 -7 48 0`} stroke="#7a5d34" strokeWidth="5" fill="none" /> })}
    {Array.from({ length: 12 }, (_, i) => { const x = 330 + i * STEP - scroll; if (x < -260 || x > 1900) return null; const q = ramp(x0 + ahead + 170 - x, 0, 150, E.io); return <Post key={i} c={c} x={x} y={764} from={Math.min(UP, NOW + Math.max(0, i - 2) * 2)} to={Math.min(UP, NOW + Math.max(0, i - 1) * 2)} q={i < 2 ? 0 : q} /> })}
    {children}</g>
}
/** 跑：上下颠、前后晃，脚底冒土 */
function dash(t: number, s = 0) { const a = Math.sin(t * 13 + s); return { dy: -Math.abs(a) * 26, tilt: 7 + a * 4 } }
function Kick({ t, x, y }: { t: number; x: number; y: number }) { return <g fill="#d8bf8b">{Array.from({ length: 5 }, (_, i) => { const q = (t * 1.6 + i / 5) % 1; return <ellipse key={i} cx={x - 40 - q * 170} cy={y - q * 34} rx={12 + q * 30} ry={8 + q * 18} opacity={(1 - q) * .7} /> })}</g> }

/** 茶楼里的听众 */
const Folks = ({ c, y = 860, h = 520 }: { c: FrameCtx; y?: number; h?: number }) => <><Actor c={c} who="sheng" pose="peer" x={250} y={y} h={h} /><Actor c={c} who="sao" pose="gossip" x={1330} y={y} h={h} /><Actor c={c} who="nong" pose="wait" face="L" x={1500} y={y + 20} h={h} /></>
const Tea = ({ soft = .3, dim = 0 }: { soft?: number; dim?: number }) => <Backdrop set="tea" soft={soft} dim={dim} />

const late = (last: string): Line[] => [
  { who: 'husan', text: '二十二的，给我来一千股！', style: 'gasping for breath, triumphant' },
  { who: 'laozhou', text: '三十了。', style: 'flat', rest: .3 },
  { who: 'husan', text: '我可是头一个知道的！', style: 'indignant' },
  { who: 'laozhou', text: last, style: 'dry, amused' },
]
const why = (a: string, style: string, b: string): Line[] => [{ who: 'husan', text: a, style }, { who: 'laozhou', text: b }, { who: 'narrator', text: '推得动价钱的，是大伙儿没猜到的那一截。' }]

const film: Film = {
  id: 'market-efficiency', title: '跑得最快的人', music: 'xing',
  logline: '头一个拿到好消息的人，拔腿就往茶楼跑。',
  poster: { beat: 'run', t: 1.3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: .2, sfx: 'page', gain: .7 }],
      lines: [
        { who: 'husan', text: '信到了！阿舟的船平安，满记的货全在！', style: 'bursting with excitement' },
        { who: 'husan', text: '这消息，全城我头一个知道！', style: 'lowered voice, thrilled' },
        { who: 'aman', text: '那你还站着跟我说？', style: 'amused' },
      ],
      scene: c => { const [x, y] = [890, 520]; return <Cam c={c} path={[[0, 860, 480, 1.5], [c.at(0, .5), 860, 480, 1.5], [c.at(1) - .1, 800, 450, 1], [c.at(2) - .1, 860, 450, 1.15], [c.dur, 860, 450, 1.1]]}><Backdrop set="market" />
        <Actor c={c} who="aman" face="L" pose={[[0, 'think'], [c.at(2) - .1, 'proud']]} x={1230} y={850} h={600} />
        <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1) - .1, 'whisper'], [c.at(2, .6), 'panic']]} x={760} y={850} h={620} />
        <Letter x={x + (c.t > c.at(1) - .1 ? 100 : 60)} y={y - (c.t > c.at(1) - .1 ? 30 : 150)} w={130} rot={10 + sway(c.t, 6, .7)} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'bet', enter: 'fade', auto: 'first',
      lines: [{ who: 'narrator', text: '船回来，满记一股值三十。沉了，只值十块。这会儿牌子上写着二十二。' }],
      prompt: '等他跑到茶楼，一股多少钱？',
      options: [{ id: 'first', text: '还是 22' }, { id: 'mid', text: '涨到 25' }, { id: 'full', text: '已经 30' }],
      scene: c => { const a = ramp(c.t, 0, .4), b = ramp(c.t, c.at(0, .42), c.at(0, .55)), k = ramp(c.t, c.at(0, .7), c.at(0, .82)); return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Tea soft={1} dim={.25} />
        <g opacity={a}><Prop name="ship" x={330} y={560 + sway(c.t, 6, 3)} h={300} /><T x={330} y={650} size={56} color="#f6e6c8">船回来 30 元</T></g>
        <g opacity={b}><g transform={`rotate(38 1270 470)`}><Prop name="ship" x={1270} y={560} h={300} /></g><path d={`M1040 510q60 -24 115 0t115 0t115 0t115 0V600H1040Z`} fill="#2f6f7f" opacity=".94" /><T x={1270} y={680} size={56} color="#f6e6c8">船沉了 10 元</T></g>
        {k > 0 && <g transform={`translate(0 ${-(1 - k) * 400})`}><Plaque c={c} x={800} y={130} w={280} text={fmt(NOW, 0)} size={.5} lit={1} /></g>}
      </Cam> },
    },
    {
      kind: 'shot', id: 'run', enter: 'scroll', pad: .6, cues: [{ at: .4, sfx: 'whoosh', gain: .4 }, ...[0, 1, 2, 3].map(i => ({ at: 1.4 + i * 1.75, sfx: 'wood' as const, gain: .5 }))],
      lines: [
        { who: 'husan', text: '让开让开！我赶着去买！', style: 'running, out of breath' },
        { who: 'narrator', text: '他往前跑一步，前头的牌子就翻过去一块。' },
        { who: 'husan', text: '哎！你倒是等等我啊！', style: 'running, pleading with a signboard' },
      ],
      scene: c => { const s = c.t * 268, d = dash(c.t); return <Cam c={c} path={[[0, 640, 520, 1.3], [c.at(1), 640, 520, 1.3], [c.at(1) + .8, 800, 450, 1]]}><Road c={c} scroll={s}><Kick t={c.t} x={440} y={846} /><Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1, .8), 'panic']]} x={470} y={850 + d.dy} h={540} tilt={d.tilt} shadow={false} /></Road></Cam> },
    },
    {
      kind: 'shot', id: 'tea', enter: 'fade', pad: .8, cues: [{ at: { line: 1, dt: -.1 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'bet', cases: { first: late('送信的一路过来，歇过两回茶棚。'), mid: late('不止涨一点。送信的，路上歇过两回茶棚。'), full: late('看戏的都猜着了。送信的，路上歇过两回茶棚。') }, fallback: late('送信的一路过来，歇过两回茶棚。') },
      scene: c => { const k = ramp(c.t, c.at(1) - .15, c.at(1) + .05); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1], [c.at(1) + .3, 860, 400, 1.18], [c.at(3), 860, 400, 1.18], [c.at(3) + .6, 800, 450, 1]]}><Tea />
        <Folks c={c} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'sigh'], [c.at(3), 'laugh']]} x={1080} y={850} h={600} /><Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1) + .1, 'panic']]} x={[[0, 300], [.7, 580, E.out]]} y={850} h={600} />
        <Plaque c={c} x={850} y={40} w={210} text={fmt(UP, 0)} size={.5} lit={k} />
      </Cam> },
    },
    {
      kind: 'dial', id: 'odds', enter: 'fade', min: 10, max: 90, step: 10, start: 60, auto: 90, show: '{}%', bands: [{ max: 40, id: 'low' }, { max: 70, id: 'mid' }, { max: 90, id: 'high' }],
      lines: [{ who: 'laozhou', text: '再说，信没到的时候，大伙儿早就猜过一轮了。', style: 'explaining' }, { who: 'narrator', text: '船能回来，原先有几成把握？你来拨。' }],
      prompt: '信没到时，大家觉得船能回来的把握有几成？',
      scene: c => { const p = +c.vars.odds / 100, v = price(p), X = (n: number) => lerp(270, 1330, (n - DOWN) / (UP - DOWN)), x = X(v), y = 400; return <Cam c={c} path={[[0, 800, 450, 1]]}><Tea soft={1} dim={.38} />
        <rect x="150" y="386" width="1300" height="26" rx="8" fill="#5a2a1a" stroke="#2c140b" strokeWidth="4" /><path d={`M${X(DOWN)} 399H${x}`} stroke="#d8ae56" strokeWidth="14" /><path d={`M${x} 399H${X(UP)}`} stroke={C.zhusha} strokeWidth="22" />
        {[[DOWN, '沉了'], [UP, '回来']].map(([n, s]) => <g key={s}><path d={`M${X(+n)} 370V428`} stroke="#f3cf74" strokeWidth="8" /><T x={X(+n) + (+n === UP ? 98 : -118)} y={490} size={44} color="#f6e6c8">{`${s} ${n}`}</T></g>)}
        <Plaque c={c} x={x} y={y + 40} w={190} text={fmt(v, 0)} size={.48} lit={1} /><Tag x={x} y={316} size={38}>信到之前</Tag>
        <T x={(x + X(UP)) / 2 + (p > .75 ? 60 : 0)} y={230} size={46} color="#ffc2ae">信一到</T><T x={(x + X(UP)) / 2 + (p > .75 ? 60 : 0)} y={150} size={84} color="#ffc2ae">{`+${fmt(jump(p), 1)}%`}</T>
        <T x={300} y={150} size={44} color="#f3e2b8" anchor="start">{`${fmt(p, 1)} × 30 + ${fmt(1 - p, 1)} × 10`}</T>
      </Cam> },
    },
    {
      kind: 'shot', id: 'why', enter: 'cut', pad: .9, cues: v => [{ at: { line: 0, dt: -.25 }, sfx: +v.odds >= 80 ? 'coin' : 'coins', gain: .7 }],
      lines: { by: 'odds', cases: {
        low: why('嚯！一下蹿这么高！', 'astonished', '没什么人信的事成了真，才叫消息。'),
        mid: why('涨是涨了，没我想的多。', 'a bit let down', '猜着的那几成，早就装进价钱里了。'),
        high: why('天大的好消息，才涨这么一丁点？', 'crushed', '大伙儿早猜着了，早就装进价钱里了。'),
      }, fallback: [] },
      scene: c => { const p = +c.vars.odds / 100, a = price(p), k = ramp(c.t, .15, .6, E.out), z = ramp(c.t, c.at(2, .1), c.at(2, .4)); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(2), 800, 450, 1], [c.dur, 760, 450, 1.05]]}><Tea soft={.85} dim={.25} />
        <Actor c={c} who="husan" pose={[[0, p > .75 ? 'broke' : p < .45 ? 'hype' : 'whisper']]} x={1080} y={860} h={620} /><Actor c={c} who="laozhou" pose={[[0, 'abacus'], [c.at(1), 'wait']]} x={1390} y={860} h={640} />
        <path d="M210 712H700" stroke="#f3e2b8" strokeWidth="7" /><Stack x={440} y={704} n={Math.round(a)} w={190} gap={15} />
        {Array.from({ length: Math.round(UP - a) }, (_, i) => { const q = ramp(c.t, .1 + i * .05, .35 + i * .05, E.in); return q > 0 && <g key={i} opacity={clamp(q * 3)}><Prop name="coin-flat" x={440 + (hash(i, 9) - .5) * 10} y={704 - (Math.round(a) + i) * 15 - (1 - q) * 260} w={190} /></g> })}
        <g opacity={k}><rect x="332" y={704 - UP * 15 - 58} width="216" height={(UP - a) * 15 + 44} rx="10" fill={C.zhusha} opacity=".5" /><T x={580} y={704 - (UP + a) * 7.5 + 8} size={58} color="#ffc2ae" anchor="start">{`没猜到 ${fmt(UP - a, 0)}`}</T></g>
        <T x={580} y={704 - a * 7.5 + 40} size={50} color="#f6e6c8" anchor="start">{`猜到的 ${fmt(a, 0)}`}</T><g opacity={z}><path d={`M306 ${704 - a * 15 - 20}h-28V${704 - UP * 15 - 54}h28`} fill="none" stroke="#ffc2ae" strokeWidth="8" /></g>
      </Cam> },
    },
    {
      kind: 'shot', id: 'next', enter: 'scroll', pad: .8, cues: [{ at: { line: 2, f: .3 }, sfx: 'pluck', gain: .5 }],
      lines: [
        { who: 'husan', text: '那明天呢？往上还是往下？', style: 'eager' },
        { who: 'laozhou', text: '你猜得着的，今天已经在价钱里了。', style: 'patient' },
        { who: 'narrator', text: '剩下的，全是没人想到的。所以下一步往哪儿走，谁也说不准。' },
      ],
      scene: c => { const k = ramp(c.t, c.at(2, .05), c.at(2, .95), E.lin); return <Cam c={c} path={[[0, 500, 460, 1.25], [c.at(2) - .2, 500, 460, 1.25], [c.at(2) + .9, 800, 450, 1]]}><Backdrop set="silk" />
        <Actor c={c} who="husan" face="R" pose={[[0, 'hype'], [c.at(1), 'whisper']]} x={210} y={860} h={560} /><Actor c={c} who="laozhou" pose="wait" x={560} y={860} h={580} />
        <g transform="translate(760 0)">{WAYS.map((w, i) => k > .04 && <Stroke key={i} pts={w.slice(0, Math.max(2, Math.ceil(k * w.length)))} w={7} color={[C.zhusha, C.shilv, C.shiqing, C.zhe, C.zhusha, C.shiqing][i]} />)}</g>
        <Plaque c={c} x={760} y={190} w={170} text={fmt(UP, 0)} size={.5} lit={1} /><T x={1530} y={420} size={130} o={k} halo>？</T>
      </Cam> },
    },
    {
      kind: 'choose', id: 'how', enter: 'fade', auto: 'fast',
      lines: [{ who: 'aman', text: '价钱跑得比你快，你抢什么？', style: 'teasing' }, { who: 'husan', text: '下回，我非得抢在价钱前头！', style: 'stubborn vow' }],
      prompt: '胡三想抢在价钱前头，给他支哪一招？',
      options: [{ id: 'peek', text: '偷看没公开的信' }, { id: 'fast', text: '跑得更快' }, { id: 'stay', text: '不抢了，喝茶' }],
      scene: c => { const v = String(c.vars.how); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.dur, 800, 450, 1]]}><Tea soft={1} dim={.12} /><Actor c={c} who="husan" face="R" pose={v === 'peek' ? 'whisper' : v === 'fast' ? 'hype' : 'smug'} x={620} y={1080} h={920} shadow={false} />
        {!v && <Actor c={c} who="aman" face="L" pose={[[0, 'doubt'], [c.at(1), 'think']]} x={1130} y={1080} h={880} shadow={false} />}
        {v === 'peek' && <g><Letter x={1130} y={400} w={230} rot={6} /><Seal x={1130} y={400} text="密" size={110} /></g>}{v === 'fast' && [0, 1, 2, 3].map(i => <path key={i} d={`M${980 + i * 40} ${280 + i * 90}h${260 - i * 20}`} stroke="#f3e2b8" strokeWidth="12" strokeLinecap="round" opacity=".7" />)}{v === 'stay' && <Cup c={c} x={1130} y={520} w={230} />}
      </Cam> },
    },
    {
      kind: 'shot', id: 'after', enter: 'ink', pad: .9,
      cues: v => v.how === 'peek' ? [{ at: { line: 1, f: .35 }, sfx: 'gong', gain: .7 }] : v.how === 'fast' ? [{ at: .3, sfx: 'whoosh', gain: .5 }] : [{ at: .5, sfx: 'water', gain: .4 }],
      lines: { by: 'how', cases: {
        peek: [{ who: 'narrator', text: '没公开的消息，价钱里可能真没有。' }, { who: 'laozhou', text: '可拿它做买卖，犯法。挣的要吐出来，人还得关进去。', style: 'stern for once' }, { who: 'husan', text: '我就看了一眼！', style: 'wailing' }],
        fast: [{ who: 'husan', text: '让开！……怎么人人都在跑？', style: 'running, bewildered' }, { who: 'narrator', text: '你快，别人也快。抢先一步挣来的，大概刚够买鞋。' }],
        stay: [{ who: 'husan', text: '坐着喝茶，价钱也是三十。', style: 'surprised at himself' }, { who: 'narrator', text: '有那么多人抢着跑，价钱才跟得上消息。坐着的，也沾了光。' }],
      }, fallback: [] },
      scene: c => {
        const v = c.vars.how
        if (v === 'fast') { const s = 900 + c.t * 300; return <Cam c={c} path={[[0, 800, 450, 1.12], [c.dur, 800, 450, 1]]}><Road c={c} scroll={s} x0={1100} ahead={420} pan={.2}>{([['sao', 330, 1], ['sheng', 1060, 2], ['nong', 850, 3], ['husan', 590, 0]] as const).map(([who, x, i]) => { const d = dash(c.t, i * 1.3), q = { c, x: x + sway(c.t, 40, 3, i * .3), y: 842 + d.dy + (i ? -14 : 18), h: i ? 470 : 540, tilt: d.tilt, shadow: false } as const; return <g key={who}><Kick t={c.t + i * .2} x={q.x} y={846} />{who === 'sao' ? <Actor who="sao" pose="gossip" face="R" {...q} /> : who === 'sheng' ? <Actor who="sheng" pose="peer" {...q} /> : who === 'nong' ? <Actor who="nong" pose="wait" {...q} /> : <Actor who="husan" face="R" pose={[[0, 'hype'], [c.at(0, .5), 'panic']]} {...q} />}</g> })}</Road></Cam> }
        if (v === 'stay') return <Cam c={c} path={[[0, 760, 450, 1.25], [c.at(1), 760, 450, 1.25], [c.dur, 800, 450, 1]]}><Tea soft={.2} /><Plaque c={c} x={1180} y={40} w={190} text={fmt(UP, 0)} size={.5} lit={1} /><Actor c={c} who="husan" face="R" pose="smug" x={620} y={850} h={600} /><Cup c={c} x={880} y={700} w={92} table /><g transform={`translate(${track(c.t, [[c.at(1, .1), 1900], [c.dur, 900, E.lin]])} 0)`}><Actor c={c} who="sheng" pose="peer" face="L" x={0} y={800 + dash(c.t).dy} h={430} tilt={-6} shadow={false} /><Actor c={c} who="sao" pose="gossip" x={230} y={806 + dash(c.t, 1).dy} h={430} tilt={-6} shadow={false} /></g></Cam>
        const k = ramp(c.t, c.at(1, .3), c.at(1, .3) + .3, E.in)
        return <Cam c={c} path={[[0, 800, 450, 1.3], [c.at(1, .3), 800, 450, 1.25], [c.at(1, .6), 800, 450, 1]]}><Backdrop set="bank" soft={1} dim={.55} />
          <Actor c={c} who="husan" face="R" pose={[[0, 'whisper'], [c.at(1, .3), 'panic']]} x={700} y={1020} h={840} shadow={false} />{k < .5 && <><Letter x={1010} y={390} w={170} rot={8} /><Seal x={1010} y={390} text="密" size={80} /></>}
          <g transform={`translate(0 ${-(1 - k) * 950})`}><Bars /><Tag x={1290} y={300} size={62} color={C.zhusha}>犯法</Tag></g>{k >= 1 && <Actor c={c} who="laozhou" pose="wait" x={1390} y={1130} h={760} shadow={false} />}
        </Cam>
      },
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', pad: 1.4, cues: [{ at: { line: 1, f: 1, dt: .15 }, sfx: 'page', gain: .8 }],
      lines: [
        { who: 'husan', text: '哎，我听说啊……', style: 'conspiring, eager' },
        { who: 'aman', text: '你听谁说的？', style: 'teasing', rest: 1.5 },
        { who: 'husan', text: '……当我没说。', style: 'deflated' },
      ],
      scene: c => { const t0 = c.at(1, 1) + .1, up = (i: number) => ramp(c.t, t0 + i * .14, t0 + i * .14 + .3, E.back); return <Cam c={c} path={[[0, 800, 440, 1.35], [t0, 800, 440, 1.35], [t0 + .5, 800, 450, 1], [c.at(2), 800, 450, 1], [c.at(2) + .6, 800, 450, 1.08]]}><Tea />
        <Folks c={c} y={820} h={500} /><Actor c={c} who="lu" pose="back" x={1110} y={810} h={470} />{HELD.map(([x, y], i) => <g key={i} opacity={clamp(up(i) * 3)}><Letter x={x} y={y + (1 - up(i)) * 90} w={84} rot={(hash(i, 5) - .5) * 26 + sway(c.t, 3, 1.4, i * .3)} /></g>)}
        <Actor c={c} who="husan" face="R" pose={[[0, 'whisper'], [t0 + .4, 'panic'], [c.at(2) - .1, 'broke']]} x={620} y={870} h={640} /><Actor c={c} who="aman" face="L" pose={[[0, 'think'], [c.at(1), 'doubt'], [t0, 'point']]} x={950} y={870} h={640} />
        {(() => { const [x, y] = spot('aman', 'point', 'hand', { x: 950, y: 870, h: 640, face: 'L' }), q = ramp(c.t, t0, t0 + .25, E.back); return q > 0 && <Letter x={x} y={y - 20 + (1 - q) * 80} w={118} rot={-8} o={clamp(q * 3)} /> })()}
      </Cam> },
    },
  ],
}
/** 收尾：每人手里一封同样的信 */
const HELD = [spot('sheng', 'peer', 'hand', { x: 250, y: 820, h: 500 }), spot('sao', 'gossip', 'hand', { x: 1330, y: 820, h: 500 }), spot('nong', 'wait', 'hand', { x: 1500, y: 840, h: 500, face: 'L' }), spot('lu', 'back', 'hand', { x: 1110, y: 810, h: 470 })]
/** 从今天的价往后，六条都走得通的路：每一步随便往上往下 */
const WAYS = Array.from({ length: 6 }, (_, i) => { let y = 340; return Array.from({ length: 26 }, (_, k): [number, number] => { if (k) y += (hash(k, 40 + i * 7) - .5) * 84 + (i - 2.5) * 2.4; return [90 + k * 24, y] }) })
/** 一盏热茶 */
function Cup({ c, x, y, w, table }: { c: FrameCtx; x: number; y: number; w: number; table?: boolean }) {
  const id = useId(), h = w * .56
  return <g>{table && <><rect x={x - w * 1.3} y={y} width={w * 2.6} height={w * .16} fill="#8a5630" stroke="#3a1d0e" strokeWidth="5" /><path d={`M${x - w} ${y + w * .16}V${y + 160}M${x + w} ${y + w * .16}V${y + 160}`} stroke="#5a3318" strokeWidth="20" /></>}
    <radialGradient id={id}><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <path d={`M${x - w / 2} ${y - h}C${x - w / 2} ${y - h * .2} ${x - w * .26} ${y} ${x - w * .18} ${y}H${x + w * .18}C${x + w * .26} ${y} ${x + w / 2} ${y - h * .2} ${x + w / 2} ${y - h}Z`} fill="#eaf0ea" stroke={C.touqing} strokeWidth="4" /><ellipse cx={x} cy={y - h} rx={w / 2} ry={w * .1} fill="#9a7a3a" stroke={C.touqing} strokeWidth="4" /><path d={`M${x - w * .36} ${y - h * .62}q${w * .18} ${w * .1} ${w * .36} 0t${w * .36} 0`} fill="none" stroke={C.shiqing} strokeWidth="6" />
    {[0, 1, 2, 3, 4].map(i => { const q = (c.t * .22 + i / 5) % 1; return <ellipse key={i} cx={x + Math.sin(i * 2 + q * 5) * w * .12} cy={y - h - q * w * 1.1} rx={w * (.14 + q * .2)} ry={w * (.12 + q * .16)} fill={`url(#${id})`} opacity={Math.sin(q * Math.PI)} /> })}</g>
}
/** 牢门的木栅 */
const Bars = () => <g>{Array.from({ length: 8 }, (_, i) => <rect key={i} x={270 + i * 118} y="-20" width="34" height="960" fill="#6b4526" stroke="#2c140b" strokeWidth="5" />)}{[120, 640].map(y => <rect key={y} x="230" y={y} width="940" height="40" fill="#7d522f" stroke="#2c140b" strokeWidth="5" />)}</g>
export default film

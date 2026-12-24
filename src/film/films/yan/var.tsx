import { useMemo, type ReactNode } from 'react'
import { Actor, Backdrop, C, Cam, E, Fade, Prop, T, Tag, clamp, fmt, hash, lerp, ramp, sway, track, type Film, type FrameCtx } from '../../kit/index.ts'
import { Rain, You } from './_yan.tsx'

// 一百万的货，日波动 1%，按正态算：99% 的线＝2.326 倍，约 23,260；线外平均约 26,650
const GOODS = 1_000_000, SD = .01, Z = 2.326, VAR = Math.round(Z * SD * GOODS / 10) * 10
/** 一百天每天的亏损（元），从小到大是正态的一百个分位；顺序打乱。只有一天越过 VAR */
const inv = (p: number) => { const q = p < .5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q)), z = t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t ** 3); return p < .5 ? -z : z }
const DAYS = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => hash(a, 6) - hash(b, 6)).map(i => Math.round(inv((i + .5) / 100) * SD * GOODS))
const over = (v: number) => DAYS.filter(d => d > v).length
const [TOP1, TOP2] = [...DAYS].sort((a, b) => b - a), ten = (v: number) => Math.floor((v - 1) / 10) * 10 // 最深一天、第二深一天；线落在两者之间，刚好越过一天
const yuan = (v: number) => fmt(v, 0)

/** 码头石碑。水线刻在碑上，line 是离碑底多高；flood 是这会儿水位 */
const TOPH = 470, LINE = 250
function Stele({ x, y, k = 1, weed = 0, words = true }: { x: number; y: number; k?: number; weed?: number; words?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse cx="0" cy="4" rx="190" ry="18" fill="#1a1008" opacity=".3" /><path d="M-170 -46H170L184 6H-184Z" fill="#7c7a6c" stroke={C.zhe} strokeWidth="6" strokeLinejoin="round" /><path d={`M-128 -46V${-TOPH + 40}Q-120 ${-TOPH - 6} 0 ${-TOPH - 14}Q120 ${-TOPH - 6} 128 ${-TOPH + 40}V-46Z`} fill="#a9a591" stroke={C.zhe} strokeWidth="7" strokeLinejoin="round" /><path d={`M-108 -62V${-TOPH + 50}Q-100 ${-TOPH + 16} 0 ${-TOPH + 8}Q100 ${-TOPH + 16} 108 ${-TOPH + 50}V-62Z`} fill="none" stroke="#6d6a5c" strokeWidth="3" />
    {words && <><T x={0} y={-TOPH + 82} size={40}>百日里</T><T x={0} y={-TOPH + 132} size={40}>九十九日</T><T x={0} y={-TOPH + 182} size={40}>水不过此</T></>}
    <path d={`M-150 ${-LINE}H150`} stroke={C.zhusha} strokeWidth="11" strokeLinecap="round" />
    {weed > 0 && <g opacity={weed} stroke="#3f6b4a" strokeWidth="9" strokeLinecap="round" fill="none">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${[-126, -114, -98, -128, 126, 112, 98, 128, 40][i]} ${[-420, -462, -478, -340, -430, -466, -480, -300, -486][i]}q${i % 2 ? 14 : -14} 34 ${i % 2 ? -6 : 6} ${[96, 80, 44, 90, 110, 70, 50, 60, 34][i]}`} />)}</g>}</g>
}
/** 半透明的水，盖在前面。top 是水面 y */
const Water = ({ t, top, o = .72, rough = 1 }: { t: number; top: number; o?: number; rough?: number }) => { const line = (ph: number, d: number) => Array.from({ length: 34 }, (_, i) => `${-200 + i * 62} ${(top + d + Math.sin(i * .8 + t * 2.2 + ph) * 12 * rough + Math.sin(i * .31 - t * 1.4 + ph) * 9 * rough).toFixed(1)}`).join('L'); return <g><path d={`M${line(0, 0)}V1500H-200Z`} fill="#1f6470" opacity={o} /><path d={`M${line(0, 0)}`} fill="none" stroke="#e6f1e6" strokeWidth="7" opacity=".85" /><path d={`M${line(1.6, 48)}`} fill="none" stroke="#a9d3cf" strokeWidth="4" opacity=".6" /><path d={`M${line(3.1, 118)}`} fill="none" stroke="#a9d3cf" strokeWidth="4" opacity=".4" /></g> }
/** 沿线码着的货 */
const Cargo = ({ x, y, k = 1, o }: { x: number; y: number; k?: number; o?: number }) => <g opacity={o}><Prop name="sack" x={x} y={y} h={120 * k} shadow /><Prop name="chest" x={x + 130 * k} y={y + 6} h={120 * k} shadow /><Prop name="jar" x={x + 250 * k} y={y} h={130 * k} shadow /></g>
/** 一百天的水位，一天一根 */
const BX = 130, BW = 1340, BY = 560, VH = 400, by = (v: number) => BY - v / 32_000 * VH
function Hundred({ line, p = 1, last = 1, ends = true }: { line?: number; p?: number; last?: number; ends?: boolean }) {
  const max = useMemo(() => DAYS.indexOf(Math.max(...DAYS)), [])
  return <g><path d={`M${BX - 50} 90H${BX + BW + 50}V648H${BX - 50}Z`} fill="#f1e3bd" stroke={C.zhe} strokeWidth="5" /><path d={`M${BX - 20} ${BY}H${BX + BW + 20}`} stroke={C.zhe} strokeWidth="5" />{DAYS.map((d, i) => { const q = clamp(p * 100 - i) * (i === max ? last : 1), h = Math.max(0, d) / 32_000 * VH * q, hot = line !== undefined && d > line; return <path key={i} d={d > 0 ? `M${BX + i * 13.4} ${BY}V${BY - h}` : `M${BX + i * 13.4} ${BY}v${10 * q}`} stroke={hot ? C.zhusha : d > 0 ? '#3f8794' : '#9fb8a4'} strokeWidth="9" /> })}
    {ends && <><T x={BX - 20} y={626} size={36} anchor="start">第 1 天</T><T x={BX + BW + 20} y={626} size={36} anchor="end">第 100 天</T></>}</g>
}
const Port = ({ dim = 0, soft = 0, children }: { dim?: number; soft?: number; children?: ReactNode }) => <g><Backdrop set="market" dim={dim} soft={soft} shade="#101d2e" />{children}</g>
/** 山坡：左下到右上 */
const Hill = ({ children }: { children?: ReactNode }) => <g><Backdrop scene="yan" pan={.66} /><path d="M-300 1400V760Q200 700 560 640T1200 470T1900 400V1400Z" fill="#7d8a55" stroke={C.zhe} strokeWidth="6" /><path d="M-300 900Q300 800 760 720T1900 520" fill="none" stroke="#5c6a3c" strokeWidth="5" opacity=".6" />{children}</g>
const Crowd = ({ c }: { c: FrameCtx }) => <><Actor c={c} who="nong" pose="wait" x={170} y={748} h={400} /><Actor c={c} who="sao" pose="gossip" x={1450} y={752} h={390} /></>

const film: Film = {
  id: 'var', title: '百日一遇', music: 'you',
  logline: '碑上刻着一道水线：百日里九十九日，水不过此。满城都信了。',
  poster: { beat: 'stele', t: 4.4 },
  beats: [
    {
      kind: 'shot', id: 'stele', enter: 'cut', cues: [{ at: .3, sfx: 'gong' }],
      lines: [
        { who: 'narrator', text: '码头立了块新碑：百日里九十九日，水不过此。', style: 'solemn proclamation' },
        { who: 'azhou', text: '线底下才会湿。货摆线上头，稳当！', style: 'confident, slapping a crate' },
        { who: 'aman', text: '都照着这条线摆！快快快！', style: 'bustling' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 400, 1.45], [c.at(1) - .3, 800, 420, 1.35], [c.at(1) + .5, 800, 450, 1]]}><Port /><Crowd c={c} /><path d={`M-100 516H1700`} stroke={C.zhusha} strokeWidth="4" strokeDasharray="18 14" opacity={.55 * ramp(c.t, c.at(1), c.at(1) + .8)} /><Stele x={800} y={766} />
        <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1) - .05, 'hail']]} x={430} y={850} h={600} /><Actor c={c} who="aman" pose={[[0, 'think'], [c.at(2) - .05, 'point']]} face="L" x={1180} y={850} h={580} /></Cam>,
    },
    {
      kind: 'shot', id: 'hill', enter: 'scroll', cues: [{ at: { line: 1, f: .2 }, sfx: 'drum', gain: .4 }],
      lines: [
        { who: 'azhou', text: '胡三！你扛着家当上哪去？', style: 'shouting uphill, laughing' },
        { who: 'husan', text: '上山！碑上说，还有一天呢！', style: 'puffing, stubborn' },
        { who: 'husan', text: '那一天，可没说是哪天！', style: 'muttering darkly' },
        { who: 'aman', text: '一百天里才那么一天，看把他吓的。', style: 'giggling' },
      ],
      scene: c => { const w = c.t, x = track(c.t, [[0, 820], [c.dur, 1250, E.lin]]), y = lerp(640, 545, (x - 820) / 430); return <Cam c={c} path={[[0, 700, 470, 1.02], [c.at(1) - .1, 700, 470, 1.02], [c.at(1) + .6, 1010, 420, 1.3], [c.at(3) - .1, 1060, 420, 1.3], [c.at(3) + .5, 760, 470, 1]]}><Hill><g transform={`translate(0 ${-Math.abs(Math.sin(w * 4)) * 9})`}><Actor c={c} who="husan" pose="whisper" face="R" x={x} y={y} h={400} /><Prop name="chest" x={x - 90} y={y - 190} h={120} rot={-12} /><Prop name="sack" x={x - 60} y={y - 285} h={100} rot={8} /></g>
        <Actor c={c} who="azhou" pose="hail" x={300} y={870} h={540} /><Actor c={c} who="aman" pose={[[0, 'proud'], [c.at(3) - .05, 'cheer']]} x={560} y={880} h={490} /></Hill></Cam> },
    },
    {
      kind: 'dial', id: 'line', min: 0, max: 32000, step: 10, start: 6000, auto: VAR, show: '亏 {} 元', bands: [{ max: ten(TOP2), id: 'low' }, { max: ten(TOP1), id: 'hit' }, { max: 32000, id: 'high' }],
      lines: [{ who: 'laozhou', text: '一百万的货，摊开一百天。这条线划在哪，刚好只有一天越过？', style: 'setting the task' }],
      prompt: '一根是一天亏多少。线划在哪，只有一天越过？',
      scene: c => { const v = +c.vars.line, n = over(v); return <g><Backdrop set="river" dim={.1} /><Hundred line={v} /><path d={`M${BX - 40} ${by(v)}H${BX + BW + 40}`} stroke={C.zhusha} strokeWidth="8" /><Tag x={800} y={150} size={56} color={n === 1 ? C.shilv : C.zhusha}>{`越过 ${n} 天`}</Tag></g> },
    },
    {
      kind: 'shot', id: 'found', enter: 'cut', pad: .4, cues: [{ at: { line: 1, f: .3 }, sfx: 'stamp' }],
      lines: { by: 'line', cases: {
        low: [{ who: 'laozhou', text: '低了，越过这条线的，不止一天。', style: 'tutting' }, ...found()], hit: [{ who: 'laozhou', text: '就是这儿。', style: 'satisfied' }, ...found()], high: [{ who: 'laozhou', text: '高了，一天都越不过。', style: 'tutting' }, ...found()],
      }, fallback: [] },
      scene: c => { const v = lerp(+c.vars.line, VAR, ramp(c.t, c.at(1, 0), c.at(1, .35))), k = ramp(c.t, c.at(1, .4), c.at(1, .55)); return <Cam c={c} path={[[0, 800, 440, 1.03], [c.at(2) - .1, 800, 440, 1.03], [c.at(2) + .7, 800, 440, 1.05]]}><Backdrop set="river" dim={.1} /><Hundred line={v} ends={false} /><path d={`M${BX - 40} ${by(v)}H${BX + BW + 40}`} stroke={C.zhusha} strokeWidth="8" /><g opacity={k}><T x={BX + BW} y={by(VAR) - 26} size={64} anchor="end" color={C.zhusha}>{`约 ${yuan(VAR)} 元`}</T></g>
        <Actor c={c} who="laozhou" pose={[[0, 'wait'], [c.at(1), 'abacus'], [c.at(2), 'wait']]} face="R" x={210} y={1080} h={620} shadow={false} /></Cam> },
    },
    {
      kind: 'guess', id: 'above', min: 0, max: 970000, step: 10000, start: 20000, auto: 60000, truth: 280000, show: '再多亏 {} 元', bands: [{ max: 200000, id: 'low' }, { max: 970000, id: 'high' }],
      lines: [{ who: 'laozhou', text: '那越过线的那一天呢？你猜，要比线多亏多少？', style: 'too casual' }],
      prompt: '越线那天，比线再多亏多少？碑上找找看',
      scene: c => { const v = +c.vars.above, lv = lerp(516, 170, clamp(v / 1e6)); return <g><Port dim={.18} soft={.5} /><Stele x={800} y={766} /><Water t={c.t} top={lv} o={.5} rough={.7} /><Actor c={c} who="laozhou" pose="wait" x={1290} y={1090} h={820} shadow={false} /><T x={430} y={250} size={46} halo>越线的那一天</T><T x={430} y={350} size={92} halo color={C.zhusha}>？</T></g> },
    },
    {
      kind: 'shot', id: 'silent', enter: 'cut', pad: .9, cues: [{ at: { line: 1, f: .3 }, sfx: 'drum' }],
      lines: { by: 'above', cases: {
        low: [{ who: 'laozhou', text: '写在哪儿了？', style: 'mild' }, ...blank()], high: [{ who: 'laozhou', text: '胆子大。写在哪儿了？', style: 'mild' }, ...blank()],
      }, fallback: [] },
      scene: c => { const s = ramp(c.t, c.at(1), c.at(1) + .7); return <Cam c={c} path={[[0, 800, 450, 1.05], [c.at(0, .8), 800, 450, 1.05], [c.at(1) + .3, 800, 480, 1.75], [c.at(2) - .1, 800, 520, 1.75], [c.at(2) + .7, 800, 450, 1.02]]}><Port dim={.2} soft={.5} /><Stele x={800} y={766} /><You x={800} y={582} size={72} o={ramp(c.t, .1, .4) * (1 - ramp(c.t, c.at(1), c.at(1) + .3))} /><T x={800} y={600} size={50} color={C.zhusha} o={ramp(c.t, c.at(1, .5), c.at(1, .7))}>线外多深</T><T x={800} y={666} size={50} color={C.zhusha} o={ramp(c.t, c.at(1, .7), c.at(1, .9))}>没写</T>
        <Actor c={c} who="laozhou" pose="sigh" x={1420} y={1090} h={780} shadow={false} o={s < 1 || c.t > c.at(2) - .2 ? 1 : .9} /><Actor c={c} who="aman" pose="shock" x={[[c.at(2) - .4, -200], [c.at(2) + .2, 330, E.out]]} y={1090} h={800} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'storm', enter: 'ink', pad: .5, cues: [{ at: .1, sfx: 'whoosh' }, { at: .8, sfx: 'drum' }, { at: { line: 1 }, sfx: 'gong' }],
      lines: [
        { who: 'azhou', text: '台风！台风来了！水要上来了！', style: 'bellowing through wind' },
        { who: 'laozhou', text: '先别看线。今晚大堤要是破了，你先搬什么？', style: 'urgent for once' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1.12], [c.dur, 800, 450, 1.02]]}><Port dim={.55} /><Stele x={1010} y={766} /><Cargo x={1180} y={800} k={1.1} /><Water t={c.t * 1.6} top={lerp(790, 690, ramp(c.t, 0, c.dur, E.lin))} rough={1.7} /><Actor c={c} who="azhou" pose="hail" x={400} y={900} h={640} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'sigh'], [c.at(1) - .05, 'wait']]} x={730} y={900} h={600} shadow={false} /><g transform="translate(0 -60)"><Rain t={c.t * 1.5} o={1.2} n={120} slant={.7} /></g></Cam>,
    },
    {
      kind: 'choose', id: 'save', options: [{ id: 'book', text: '账本' }, { id: 'cargo', text: '货' }, { id: 'folk', text: '人' }], auto: 'cargo',
      lines: [{ who: 'azhou', text: '只来得及搬一样！', style: 'yelling' }],
      prompt: '堤破的那一夜，先搬什么？',
      scene: c => { const v = String(c.vars.save); return <g><Port dim={.55} /><Water t={c.t * 1.5} top={655} rough={1.5} />{([['book', 320], ['cargo', 800], ['folk', 1280]] as const).map(([id, x]) => <g key={id} transform={`translate(0 ${v === id ? -50 : 0})`} opacity={v && v !== id ? .45 : 1}><path d={`M${x - 190} 610H${x + 190}L${x + 150} 668H${x - 150}Z`} fill="#8a5a34" stroke={C.zhe} strokeWidth="6" />{id === 'book' ? <><Prop name="ledger" x={x} y={612} h={150} /></> : id === 'cargo' ? <Cargo x={x - 125} y={612} /> : <><Actor c={c} who="sao" pose="gossip" x={x - 70} y={614} h={330} shadow={false} /><Actor c={c} who="nong" pose="wait" x={x + 80} y={614} h={330} shadow={false} /></>}</g>)}<Rain t={c.t * 1.5} o={1} n={90} slant={.7} /></g> },
    },
    {
      kind: 'shot', id: 'night', enter: 'fade', pad: .8, cues: [{ at: .2, sfx: 'whoosh' }, { at: { line: 0, f: .1 }, sfx: 'water' }],
      lines: { by: 'save', cases: {
        book: [{ who: 'narrator', text: '水过了线，还在涨。天亮时，账本还在，货没了。', style: 'hushed' }, { who: 'laozhou', text: '好歹知道，亏了多少。', style: 'bleak dry humour' }],
        cargo: [{ who: 'narrator', text: '水过了线，还在涨。货才搬走一半，堤就塌了。', style: 'hushed' }, { who: 'azhou', text: '早知道水有这么深，昨天就该搬！', style: 'hoarse regret' }],
        folk: [{ who: 'narrator', text: '水过了线，还在涨。货全没了。人，一个没少。', style: 'hushed' }, { who: 'aman', text: '都在……都在就好。', style: 'shaky relief' }],
      }, fallback: [] },
      scene: c => { const v = String(c.vars.save), top = track(c.t, [[0, 740], [c.at(0, .3), 614], [c.at(0, .6), 450], [c.dur, 400, E.lin]]), bob = sway(c.t, 10, 2.4); return <Cam c={c} path={[[0, 960, 520, 1.25], [c.at(0, .35), 960, 500, 1.25], [c.at(1) - .1, 800, 450, 1], [c.dur, 800, 450, 1]]}><Port dim={.62} /><Stele x={1190} y={864} /><Water t={c.t * 1.4} top={top} o={.86} rough={1.5} />
        <g transform={`translate(${lerp(-60, 60, c.p)} ${top + 70 + bob}) rotate(${sway(c.t, 3, 2.9)} 520 0)`}><path d="M190 -30H870L800 60H260Z" fill="#8a5a34" stroke={C.zhe} strokeWidth="7" strokeLinejoin="round" />{v === 'book' && <><Actor c={c} who="laozhou" pose="sigh" x={540} y={-24} h={330} shadow={false} /><Prop name="ledger" x={380} y={-26} h={96} /></>}{v === 'cargo' && <><Actor c={c} who="azhou" pose="oops" x={400} y={-24} h={340} shadow={false} /><Prop name="chest" x={610} y={-26} h={100} /><Prop name="sack" x={730} y={-26} h={96} /></>}{v === 'folk' && <><Actor c={c} who="sao" pose="gossip" x={290} y={-24} h={280} shadow={false} /><Actor c={c} who="aman" pose="regret" x={430} y={-24} h={310} shadow={false} /><Actor c={c} who="nong" pose="wait" x={590} y={-24} h={290} shadow={false} /><Actor c={c} who="azhou" pose="look" x={750} y={-24} h={325} shadow={false} /></>}</g><Rain t={c.t * 1.5} o={1.1} n={110} slant={.7} /></Cam> },
    },
    {
      kind: 'shot', id: 'after', enter: 'ink', pad: .9, lead: 1.4, cues: [{ at: .4, sfx: 'drop', gain: .4 }],
      lines: [
        { who: 'aman', text: '石碑没说错。一百天，它只过了一天。', style: 'flat, exhausted' },
        { who: 'laozhou', text: '它只说多久来一回。没说来的那回，有多深。', style: 'quiet' },
      ],
      scene: c => <Cam c={c} path={[[0, 800, 330, 1.7], [1.2, 800, 330, 1.7], [c.at(0, .8), 800, 450, 1.02]]}><Port dim={.24} /><Stele x={800} y={766} weed={1} /><Fade c={c} from={c.at(1, .5)}><path d="M960 300V514" stroke={C.shiqing} strokeWidth="8" /><path d="M946 318L960 296L974 318M946 496L960 518L974 496" fill="none" stroke={C.shiqing} strokeWidth="8" /><T x={990} y={424} size={52} halo anchor="start" color={C.shiqing}>没写的</T></Fade>
        <Actor c={c} who="aman" pose="regret" x={420} y={850} h={580} /><Actor c={c} who="laozhou" pose="sigh" x={1330} y={850} h={590} /><Prop name="chest" x={180} y={850} h={100} rot={-24} /><Prop name="jar" x={1510} y={860} h={110} rot={76} /></Cam>,
    },
    {
      kind: 'shot', id: 'end', enter: 'fade', lead: 3.4, pad: 3.2, cues: [{ at: { line: 0, f: 1, dt: .9 }, sfx: 'drum', gain: .4 }],
      lines: [{ who: 'husan', text: '钱庄门口……怎么排起队来了？', style: 'sober, uneasy, no showmanship at all' }],
      scene: c => { const z = c.at(0) - .3, q = ramp(c.t, z, z + .9, E.io); return <g><g opacity={1 - q}><Cam c={c} path={[[0, 880, 440, 1.1], [z, 800, 450, 1]]}><Hill><Actor c={c} who="husan" pose="broke" x={track(c.t, [[0, 1180], [z, 960, E.lin]])} y={track(c.t, [[0, 566], [z, 612, E.lin]])} h={400} /><Actor c={c} who="azhou" pose="look" x={260} y={880} h={520} /><Actor c={c} who="aman" pose="regret" x={480} y={885} h={470} /></Hill></Cam></g>
        {q > 0 && <g opacity={q}><Cam c={c} path={[[z, 900, 450, 1.02], [c.dur, 700, 450, 1.12]]}><Backdrop set="bank" dim={.32} shade="#101d2e" />{Array.from({ length: 9 }, (_, i) => { const x = 1520 - i * 150 + (1 - q) * 80, y = 800 + (i % 2) * 14, a = { c, x, y, h: 480 }; return clamp((c.t - z) * 1.6 - (8 - i) * .35) > 0 && <g key={i} opacity={clamp((c.t - z) * 1.6 - (8 - i) * .35)}>{i % 4 === 0 ? <Actor {...a} who="lu" pose="back" /> : i % 4 === 1 ? <Actor {...a} who="sao" pose="gossip" /> : i % 4 === 2 ? <Actor {...a} who="nong" pose="wait" face="L" /> : <Actor {...a} who="sheng" pose="peer" face="L" />}</g> })}</Cam></g>}</g> },
    },
  ],
}
function found() { return [{ who: 'laozhou' as const, text: '按平常日子算，两万三千来块。一百天里头，就一天比这亏得多。' }, { who: 'aman' as const, text: '那剩下九十九天，都安心啦！', style: 'cheerful' }] }
function blank() { return [{ who: 'laozhou' as const, text: '那条线外头有多深，碑上没写。', style: 'low, grave' }, { who: 'aman' as const, text: '一个字都没有？', style: 'suddenly cold' }] }
export default film

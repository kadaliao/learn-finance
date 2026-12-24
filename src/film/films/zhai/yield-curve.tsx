import { Actor, Backdrop, Board, C, Cam, E, Fade, Seal, T, Tag, clamp, fmt, lerp, ramp, sway, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数：同一个东家，存一年 2%，存两年每年 3%。一万元放两年。一枚铜钱代表 100 元
const S1 = .02, S2 = .03, M = 10000, END = M * (1 + S2) ** 2, HALF = M * (1 + S1), FWD = END / HALF - 1 // 10,609、10,200、4.01%
const yuan = (v: number) => `${fmt(v, 0)} 元`

/* —— 绸 —— 四根竹竿：一年、两年、五年、十年。竿头高低就是利率，绸搭在竿头上，它的样子就是收益率曲线。
 * 长的一头守着 3.9% 不动，短的一头是 s，中间按同一条衰减往长头靠；s = 2% 时两年正好 3% */
const LONG = 3.9, DEC = (LONG - 3) / (LONG - 2), yc = (T0: number, s: number) => LONG + (s - LONG) * DEC ** (T0 - 1)
const POLES = [{ t: 1, x: 330, n: '一年' }, { t: 2, x: 560, n: '两年' }, { t: 5, x: 900, n: '五年' }, { t: 10, x: 1300, n: '十年' }]
const PY = (r: number) => 660 - r * 85, TX = (x: number) => { const i = x < 560 ? 0 : x < 900 ? 1 : 2, a = POLES[i], b = POLES[i + 1]; return a.t + (x - a.x) / (b.x - a.x) * (b.t - a.t) }
function Silk({ c, s, up = 1, hang = 1 }: { c: FrameCtx; s: number; up?: number; hang?: number }) {
  const xs = Array.from({ length: 61 }, (_, i) => 230 + i * 19.5), top = (x: number) => { const t = Math.max(.6, x > 1300 ? 10 + (x - 1300) / 90 : TX(x)), sag = POLES.reduce((m, p) => Math.min(m, Math.abs(x - p.x)), 999) * .06; return PY(yc(t, s)) + sag + sway(c.t + x / 400, 3, 3.2) }
  const drop = (x: number) => (150 + Math.sin(x / 46 + c.t * 1.1) * 9) * hang, last = xs.filter((_, i) => i / 60 <= hang)
  return <g>
    {POLES.map(p => { const y = lerp(760, PY(yc(p.t, s)), up); return <g key={p.t}><path d={`M${p.x - 9} 770L${p.x - 7} ${y - 20}h14L${p.x + 9} 770Z`} fill="#7f9a4c" stroke="#3f4f22" strokeWidth="4" />{Array.from({ length: Math.max(0, Math.floor((770 - y) / 84)) }, (_, i) => <path key={i} d={`M${p.x - 9} ${756 - i * 84}h18`} stroke="#3f4f22" strokeWidth="4" />)}</g> })}
    {hang > 0 && last.length > 1 && <g><path d={`M${last.map(x => `${x} ${top(x)}`).join('L')}L${[...last].reverse().map(x => `${x} ${top(x) + drop(x)}`).join('L')}Z`} fill="#b8432f" stroke="#7a2a1e" strokeWidth="4" strokeLinejoin="round" />
      {last.filter((_, i) => i % 3 === 1).map(x => <path key={x} d={`M${x} ${top(x) + 8}q6 ${drop(x) * .5} -2 ${drop(x) - 14}`} stroke={x % 2 > 1 ? '#8c2f21' : '#d9715a'} strokeWidth="5" fill="none" opacity=".6" />)}
      <path d={`M${last.map(x => `${x} ${top(x)}`).join('L')}`} fill="none" stroke="#f3cf86" strokeWidth="9" strokeLinejoin="round" /></g>}
    {POLES.map(p => <g key={p.t} opacity={clamp(up * 2 - 1)}><T x={p.x} y={PY(yc(p.t, s)) - 34} size={48} halo color={C.zhusha}>{`${fmt(yc(p.t, s), 1)}%`}</T>{hang > .6 ? <T x={p.x} y={PY(yc(p.t, s)) + 98} size={44} color="#fbe9bd">{p.n}</T> : <T x={p.x + 24} y={PY(yc(p.t, s)) + 60} size={44} halo anchor="start" o={1 - clamp(hang * 3)}>{p.n}</T>}</g>)}
  </g>
}

/* —— 两条路 —— 上头一口气两年，下头在第一年歇一脚 */
const A0 = [230, 470] as const, A1 = [1330, 470] as const, MID = [780, 610] as const
const upper = (q: number) => [lerp(A0[0], A1[0], q), 470 - Math.sin(q * Math.PI) * 190] as const, lower = (q: number) => q < .5 ? [lerp(A0[0], MID[0], q * 2), lerp(470, 610, E.io(q * 2))] as const : [lerp(MID[0], A1[0], q * 2 - 1), lerp(610, 470, E.io(q * 2 - 1))] as const
const line = (f: (q: number) => readonly [number, number], b = 1) => Array.from({ length: 41 }, (_, i) => f(i / 40 * b)).map(p => p.join(' ')).join('L')
function Roads({ c, go, on, f, fShow, sums = 0 }: { c: FrameCtx; go: number; on: 'two' | 'roll'; f?: number; fShow?: string; sums?: number }) {
  const w = on === 'two' ? upper(go) : lower(go), road = (g: (q: number) => readonly [number, number], hot: boolean) => <><path d={`M${line(g)}`} stroke={C.zhe} strokeWidth="44" fill="none" strokeLinecap="round" /><path d={`M${line(g)}`} stroke={hot ? '#ead09a' : '#c2a570'} strokeWidth="35" fill="none" strokeLinecap="round" /></>
  return <g>{road(lower, on === 'roll')}{road(upper, on === 'two')}
    {([[A0[0], 470, '今天'], [MID[0], 610, '第一年'], [A1[0], 470, '第二年']] as const).map(([x, y, n]) => <g key={n}><circle cx={x} cy={y} r="19" fill={C.zhusha} stroke={C.paper} strokeWidth="5" /><T x={x} y={y + 74} size={42} halo>{n}</T></g>)}
    <T x={780} y={244} size={48} halo color={C.shiqing}>一口气存两年，每年 3%</T><T x={470} y={634} size={44} halo color={C.shiqing}>头一年 2%</T><T x={1120} y={634} size={44} halo color={C.zhusha}>{fShow ?? '第二年 ？'}</T>
    <Actor c={c} who="aman" pose={go > 0 && go < 1 ? 'work' : go >= 1 ? 'cheer' : 'think'} x={w[0]} y={w[1] + 6} h={230} />
    {sums > 0 && f !== undefined && <g opacity={sums}><Tag x={1450} y={286} size={42}>{yuan(END)}</Tag><Tag x={1450} y={652} size={42} color={Math.abs(HALF * (1 + f) - END) < 30 ? C.shilv : C.zhusha}>{yuan(HALF * (1 + f))}</Tag></g>}
  </g>
}
const shout = (first: string): Line[] => [{ who: 'qianpo', text: first, style: 'judging quickly' }, { who: 'qianpo', text: '四厘零一。头一年少拿的，得靠第二年补回来，两条路才一样多。', style: 'laying it out' }]

const film: Film = {
  id: 'yield-curve', title: '竹竿上的绸', music: 'yuan',
  logline: '同一家钱庄，存一年两厘，存两年三厘。多出来的一厘，在付什么？',
  poster: { beat: 'path', t: 3 },
  beats: [
    {
      kind: 'shot', id: 'open', enter: 'cut', cues: [{ at: { line: 1, dt: 0 }, sfx: 'wood', gain: .6 }],
      lines: [
        { who: 'aman', text: '存一年两厘，存两年三厘。我先存一年，到期再存，多灵活！', style: 'thinking she is clever' },
        { who: 'qianpo', text: '行啊。那第二年，你打算拿几厘？', style: 'mild trap' },
        { who: 'aman', text: '……到时候再说？', style: 'hesitant' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2); return <Cam c={c} path={[[0, 800, 450, 1], [c.at(0, .5), 780, 440, 1.1], [q - .1, 780, 440, 1.1], [q + .6, 1150, 440, 1.26], [z - .1, 1150, 440, 1.26], [z + .5, 670, 440, 1.2]]}><Backdrop set="bank" />
        <Board x={700} y={846} h={500} lines={['存一年', '两厘']} size={56} /><Board x={1010} y={846} h={500} lines={['存两年', '三厘']} size={56} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .4), 'proud'], [z - .1, 'doubt']]} x={380} y={852} h={690} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [q, 'invite']]} x={1370} y={846} h={670} />
      </Cam> },
    },
    {
      kind: 'choose', id: 'path', auto: 'roll',
      lines: [{ who: 'qianpo', text: '一万块，要放两年。两条路，你走哪条？', style: 'offering' }], prompt: '一万元放两年，走哪条路？',
      options: [{ id: 'two', text: '一口气存两年' }, { id: 'roll', text: '存一年，再存一年' }],
      scene: c => { const p = c.vars.path === 'two' ? 'two' : 'roll'; return <Cam c={c} path={[[0, 780, 440, 1.03]]}><Backdrop scene="zhang" pan={.3} dim={.12} soft={0} /><Roads c={c} go={0} on={p} /></Cam> },
    },
    {
      kind: 'shot', id: 'walk', enter: 'cut', pad: .7, cues: [{ at: { line: 0, f: .8 }, sfx: 'coins', gain: .6 }],
      lines: { by: 'path', cases: {
        two: [{ who: 'aman', text: '两年走到头，一万零六百零九！', style: 'happy' }, { who: 'aman', text: '那要是走底下那条呢？', style: 'curious' }, { who: 'qianpo', text: '头一年到手，一万零两百。后一年，得另外说。', style: 'matter-of-fact' }],
        roll: [{ who: 'aman', text: '头一年，一万零两百！然后呢？', style: 'cheerful then unsure' }, { who: 'qianpo', text: '一口气存两年的，到头有一万零六百零九。你得追上。', style: 'pointed' }],
      }, fallback: [] },
      scene: c => { const two = c.vars.path === 'two', go = two ? ramp(c.t, .3, c.at(0, .85), E.io) : ramp(c.t, .3, c.at(0, .6), E.io) * .5, q = c.at(1); return <Cam c={c} path={two ? [[0, 620, 440, 1.16], [c.at(0, .8), 1040, 440, 1.16], [q + .7, 790, 440, 1.02]] : [[0, 560, 500, 1.2], [c.at(0, .6), 780, 500, 1.2], [q - .1, 780, 500, 1.2], [q + .8, 830, 440, 1.02]]}><Backdrop scene="zhang" pan={.3} dim={.12} />
        <Roads c={c} go={go} on={two ? 'two' : 'roll'} />
        {<Fade c={c} from={two ? c.at(2, .3) : c.at(0, .5)}><Tag x={780} y={560 - 230} size={44}>{yuan(HALF)}</Tag></Fade>}<Fade c={c} from={two ? c.at(0, .7) : c.at(1, .5)}><Tag x={1390} y={186} size={44}>{yuan(END)}</Tag></Fade>
      </Cam> },
    },
    {
      kind: 'guess', id: 'f', min: 1, max: 7, step: .1, start: 3, auto: 3, truth: FWD * 100, show: '{}%', bands: [{ max: 3.7, id: 'low' }, { max: 4.3, id: 'near' }, { max: 7, id: 'high' }],
      lines: [{ who: 'qianpo', text: '猜猜看。第二年给几厘，两条路才一样多？', style: 'testing' }], prompt: '第二年要给百分之几，两条路到头才一样多？',
      scene: c => <Cam c={c} path={[[0, 830, 440, 1.02]]}><Backdrop scene="zhang" pan={.3} dim={.12} /><Roads c={c} go={.5} on="roll" fShow={`第二年 ${fmt(+c.vars.f, 1)}%`} /><Tag x={1450} y={286} size={42}>{yuan(END)}</Tag><Tag x={780} y={330} size={44}>{yuan(HALF)}</Tag></Cam>,
    },
    {
      kind: 'shot', id: 'tie', enter: 'fade', pad: 1.4, cues: [{ at: { line: 1, f: .22 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: 1 }, sfx: 'stamp' }],
      lines: { by: 'f', cases: { low: shout('少了，追不上。'), near: shout('眼力不错。'), high: shout('多了，超过去了。') }, fallback: [] },
      scene: c => { const g = track(c.t, [[c.at(1) - .1, +c.vars.f / 100], [c.at(1, .25), FWD]]), v = HALF * (1 + g), a = ramp(c.t, .1, .7), Y0 = 650; return <Cam c={c} path={[[0, 800, 440, 1.02], [c.dur, 800, 440, 1.05]]}><Backdrop set="silk" />
        {/* 只比多出来的钱：底下一万元两边一样，压在线下 */}
        {([[430, 0, '一口气两年'], [1080, 1, '一年，再一年']] as const).map(([x, r, n]) => { const parts = r ? [[HALF - M, C.shiqing, '头一年 +200'], [v - HALF, C.zhusha, `第二年 +${fmt(v - HALF, 0)}`]] as const : [[END - M, '#2c7560', `两年 +${fmt(END - M, 0)}`]] as const; let y = Y0; return <g key={n}>
          {parts.map(([d, color, t], i) => { const h = d * .5 * a; y -= h; return <g key={i}><rect x={x - 100} y={y} width={200} height={h} fill={color} stroke={C.mo} strokeWidth="4" /><T x={x + 124} y={y + h / 2 + 15} size={44} anchor="start" color={color}>{t}</T></g> })}
          <rect x={x - 130} y={Y0} width={260} height={64} fill="#c9a468" stroke={C.mo} strokeWidth="4" /><T x={x} y={Y0 + 47} size={42}>本钱 10,000</T><T x={x} y={120} size={50}>{n}</T></g> })}
        <path d={`M250 ${Y0 - (END - M) * .5}H1420`} stroke={C.mo} strokeWidth="4" strokeDasharray="14 10" /><T x={1080} y={300} size={62} color={C.zhusha} o={ramp(c.t, c.at(1, .2), c.at(1, .32))}>{`第二年 ${fmt(g * 100, 2)}%`}</T>
      </Cam> },
    },
    {
      kind: 'shot', id: 'lock', enter: 'cut', pad: 0.9, cues: [{ at: { line: 0, f: .9 }, sfx: 'stamp' }],
      lines: [
        { who: 'qianpo', text: '你要踏实，这四厘，我今天就能跟你签死。', style: 'offering a contract' },
        { who: 'aman', text: '所以明年就是四厘？', style: 'jumping to conclusions' },
        { who: 'qianpo', text: '我说的是今天锁得住的价。明年到底几厘，我可没说。', style: 'precise, firm' },
      ],
      scene: c => { const q = c.at(1), z = c.at(2); return <Cam c={c} path={[[0, 880, 440, 1], [q - .1, 870, 440, 1.03], [q + .5, 690, 440, 1.08], [z - .1, 690, 440, 1.08], [z + .6, 880, 440, 1.04]]}><Backdrop set="bank" soft={1} dim={.1} />
        <Actor c={c} who="aman" pose={[[0, 'think'], [q - .1, 'cheer'], [z + .4, 'doubt']]} x={380} y={1080} h={920} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'invite'], [z - .1, 'stern']]} x={1330} y={1090} h={920} shadow={false} />
        <g transform="translate(860 400) rotate(-3)"><path d="M-190 -230L188 -226L190 232L-186 228Z" fill="#ecd9ae" stroke={C.zhe} strokeWidth="4" /><T x={0} y={-140} size={48}>第二年这一年</T><T x={0} y={-10} size={100} color={C.zhusha}>{`${fmt(FWD * 100, 2)}%`}</T><T x={0} y={80} size={44}>今天说定</T></g><Seal c={c} at={c.at(0, .9)} x={960} y={556} text="锁定" size={116} />
      </Cam> },
    },
    {
      kind: 'shot', id: 'silk', enter: 'scroll', pad: 1.6, cues: [...[0, 1, 2, 3].map(i => ({ at: { line: 0, f: .3 + i * .13 }, sfx: 'wood' as const, gain: .5 })), { at: { line: 1, f: .02 }, sfx: 'whoosh' }],
      lines: [
        { who: 'narrator', text: '同一个东家，同一天。借一年、两年、五年、十年，各插一根竹竿，利率多高，竿子多高。', style: 'painterly' },
        { who: 'narrator', text: '搭上一匹绸。这就是收益率曲线。', style: 'revealing' },
      ],
      scene: c => <Cam c={c} path={[[0, 640, 470, 1.18], [c.at(0, .9), 940, 470, 1.18], [c.at(1) + .6, 800, 445, 1]]}><Backdrop set="river" /><Silk c={c} s={2} up={ramp(c.t, c.at(0, .26), c.at(0, .8), E.back)} hang={ramp(c.t, c.at(1), c.at(1, .6))} /></Cam>,
    },
    {
      kind: 'shot', id: 'long', enter: 'cut', pad: .7,
      lines: [
        { who: 'husan', text: '竿子越长，插得越高？凭什么？', style: 'nosy' },
        { who: 'qianpo', text: '一半，是大伙估摸往后的利率。一半，是钱锁得久，要点补偿。两样掺在一起，分不干净。', style: 'honest expert' },
      ],
      scene: c => { const q = c.at(1); return <Cam c={c} path={[[0, 1060, 470, 1.18], [q, 1060, 470, 1.18], [q + .8, 800, 445, 1]]}><Backdrop set="river" /><Silk c={c} s={2} /><Actor c={c} who="husan" pose={[[0, 'whisper'], [q + .5, 'smug']]} face="R" x={1010} y={1090} h={520} shadow={false} />
        <Actor c={c} who="qianpo" pose="invite" x={1450} y={1100} h={560} shadow={false} /><Fade c={c} from={c.at(1, .08)}><Tag x={330} y={130} size={44}>往后的利率，大伙怎么估</Tag></Fade><Fade c={c} from={c.at(1, .42)}><Tag x={330} y={226} size={44} color={C.zhusha}>钱锁得久，要的补偿</Tag></Fade></Cam> },
    },
    {
      kind: 'dial', id: 's', min: 1, max: 6, step: .1, start: 2, auto: 5, show: '{}%', bands: [{ max: 3.4, id: 'up' }, { max: 4.4, id: 'flat' }, { max: 6, id: 'down' }],
      lines: [{ who: 'qianpo', text: '城里手头一紧，短的那根先蹿。你来拔拔看。', style: 'inviting' }], prompt: '把「一年」那根竿子往上拔，看绸子变什么样',
      scene: c => <Cam c={c} path={[[0, 800, 445, 1]]}><Backdrop set="river" /><Silk c={c} s={+c.vars.s} /></Cam>,
    },
    {
      kind: 'shot', id: 'flip', enter: 'cut', pad: .6, cues: [{ at: { line: 1, dt: 0 }, sfx: 'whoosh', gain: .8 }],
      lines: { by: 's', cases: {
        up: [{ who: 'husan', text: '左低右高，顺溜！', style: 'pleased' }, { who: 'narrator', text: '第二天一早，短的那根蹿过了头。', style: 'ominous turn' }],
        flat: [{ who: 'husan', text: '咦，平了？', style: 'puzzled' }, { who: 'narrator', text: '第二天一早，短的那根又蹿了一截。', style: 'ominous turn' }],
        down: [{ who: 'husan', text: '哎，倒过来了！', style: 'startled' }, { who: 'narrator', text: '借一年，反倒比借十年还贵。', style: 'ominous' }],
      }, fallback: [] },
      scene: c => { const a = +c.vars.s, s = track(c.t, [[c.at(1, .2), a], [c.at(1, .8), Math.max(a, 5)]]); return <Cam c={c} path={[[0, 900, 445, 1.08], [c.at(1), 860, 445, 1.08], [c.dur, 800, 445, 1]]}><Backdrop set="river" dim={.18 * ramp(c.t, c.at(1), c.at(1) + 1)} /><Silk c={c} s={s} /><Actor c={c} who="husan" pose={c.vars['s.band'] === 'up' ? 'hype' : 'whisper'} x={1500} y={1090} h={560} shadow={false} /></Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'cut', pad: 2.4, cues: [{ at: { line: 1, f: 1, dt: .5 }, sfx: 'gong', gain: .35 }],
      lines: [
        { who: 'husan', text: '绸子倒挂，是不是要出事了？', style: 'spooked' },
        { who: 'qianpo', text: '有几回是，有几回，不是。', style: 'unhurried, leaving it open' },
      ],
      scene: c => { const s = Math.max(5, +c.vars.s), q = c.at(1), z = c.at(1, 1); return <Cam c={c} path={[[0, 790, 455, 1.04], [z, 800, 455, 1.04], [z + 1.4, 800, 430, 1]]}><Backdrop set="river" dim={.18} /><Silk c={c} s={s} />
        <g opacity={1 - ramp(c.t, z + .5, z + 1.3)}><Actor c={c} who="husan" pose={[[0, 'panic'], [q, 'whisper']]} face="R" x={445} y={1090} h={590} shadow={false} /><Actor c={c} who="qianpo" pose={[[0, 'stern'], [q + .8, 'weigh']]} x={1100} y={1095} h={590} shadow={false} /></g>
      </Cam> },
    },
  ],
}
export default film

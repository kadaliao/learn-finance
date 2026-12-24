import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, C, Cam, Coin, E, Face, Prop, Ring, Seal, Slip, T, Tag, Umbrella, clamp, fmt, hash, lerp, ramp, sway, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 单位：千元。满记是课文「第二年末」的数；大厂只有「欠一千二百六十万」来自课文，总资产是自设的假设
const FA = 199.5, STOCK = 84, FL = 126, ASSETS = 243.5, DEBT = 126 // 流动资产 = 现金 25.5 + 应收 90 + 存货 84
const QUICK = FA - STOCK, CASH = 25.5
const BIG_DEBT = 12600, BIG = 42000, BIG_RED = BIG_DEBT / BIG * 100, OUR_RED = DEBT / ASSETS * 100 // 30；51.7
const yuan = (v: number) => fmt(v * 1000, 0)

/* —— 一百片瓦：十列十行 —— */
const TW = 54, TH = 40
function Tile({ x, y, w = TW, h = TH, red = 0, gone = 0, rot = 0 }: { x: number; y: number; w?: number; h?: number; /** 涂红了几成 */ red?: number; gone?: number; rot?: number }) {
  const d = `M${-w / 2} ${-h * .62}Q0 ${-h * .3} ${w / 2} ${-h * .62}V${h * .3}Q${w / 2} ${h * .62} 0 ${h * .62}Q${-w / 2} ${h * .62} ${-w / 2} ${h * .3}Z`
  return <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={1 - gone}><path d={d} fill="#5f7f86" stroke="#14262c" strokeWidth="2.5" />{red > 0 && <g transform={`scale(${red < 1 ? red : 1} 1)`} style={{ transformOrigin: `${-w / 2}px 0px` }}><path d={d} fill="#c0392b" stroke="#4a140c" strokeWidth="2.5" /></g>}<path d={`M${-w * .3} ${h * .34}Q0 ${h * .5} ${w * .3} ${h * .34}`} fill="none" stroke="#fff" strokeWidth="2.5" opacity=".28" /></g>
}
/** 一家铺子的屋顶。(x,y) 是屋顶正中的上沿。red 是红瓦片数；drop 0..1 瓦从天上落进来；gone(i) 标出漏掉的瓦 */
function Roof({ c, x, y, red, name, k = 1, land = 1, tint, face = true, children }: { c: FrameCtx; x: number; y: number; red: number; name?: string; k?: number; land?: number; tint?: (i: number) => { red?: number; gone?: number; y?: number; rot?: number } | undefined; face?: boolean; children?: ReactNode }) {
  const W = TW * 10, H = TH * 10
  return <g transform={`translate(${x} ${y}) scale(${k})`}>
    {face && <><path d={`M${-W * .44} ${H - 6}V${H + 178}H${W * .44}V${H - 6}Z`} fill="#5a3420" stroke="#22110a" strokeWidth="5" /><path d={`M-52 ${H + 178}V${H + 44}H52V${H + 178}Z`} fill="#26140b" /><path d={`M${-W * .36} ${H + 50}h92v70h-92ZM${W * .36 - 92} ${H + 50}h92v70h-92Z`} fill="#e9b765" stroke="#22110a" strokeWidth="4" /></>}
    <path d={`M${-W / 2 - 40} ${H + 20}Q${-W / 2 - 6} ${H - 30} ${-W / 2 - 4} -14H${W / 2 + 4}Q${W / 2 + 6} ${H - 30} ${W / 2 + 40} ${H + 20}Z`} fill="#33302c" stroke="#160b05" strokeWidth="4" />{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-W / 2 - 2} ${i * TH + 24}H${W / 2 + 2}`} stroke="#1a1512" strokeWidth="5" opacity=".7" />)}
    {Array.from({ length: 100 }, (_, i) => { const row = 9 - Math.floor(i / 10), col = i % 10, q = tint?.(i), fall = clamp(land * 2.2 - i / 100 * 1.2); return fall > 0 && <Tile key={i} x={(col - 4.5) * TW} y={row * TH + 20 - (1 - E.out(fall)) * 260 + (q?.y ?? 0)} red={q?.red ?? clamp(red - i)} gone={q?.gone} rot={q?.rot} /> })}
    <path d={`M${-W / 2 - 26} -2Q${-W / 2 - 60} -44 ${-W / 2 - 74} -58M${W / 2 + 26} -2Q${W / 2 + 60} -44 ${W / 2 + 74} -58`} stroke="#160b05" strokeWidth="16" fill="none" strokeLinecap="round" /><path d={`M${-W / 2 - 30} -8H${W / 2 + 30}`} stroke="#160b05" strokeWidth="26" strokeLinecap="round" />
    {name && <Tag x={0} y={H + 24} size={44 / k}>{name}</Tag>}{children}</g>
}
const Night = ({ children, dim = .35 }: { children?: ReactNode; dim?: number }) => <g><Backdrop set="market" soft={.75} dim={dim + .12} shade="#0c2030" />{children}</g>
/** 一百片瓦盖「一年内要还的」：钱只够盖九十二片，漏八片。u 是伞撑到几成，off 是伞飞走几成 */
function Leak({ c, a, u, off = 0, rain, ring = 0, n1, n2 }: { c: FrameCtx; a: number; u: number; off?: number; rain?: boolean; ring?: number; n1?: boolean; n2?: boolean }) {
  const n = QUICK / FL * 100 * a
  return <Night dim={.5}>
    {rain && Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${120 + hash(i, 3) * 940} ${((hash(i, 4) + c.t * 1.1) % 1) * 170 - 60}l-6 46`} stroke="#cfe5ea" strokeWidth="4" opacity=".6" strokeLinecap="round" />)}
    <Roof c={c} x={590} y={180} k={.98} red={0} tint={i => i < Math.ceil(n) ? { red: 0, y: -(1 - clamp(n - i)) * 60 } : { red: 0, gone: .84 }} />
    {rain && Array.from({ length: 8 }, (_, i) => { const x = 590 + (i + 2 - 4.5) * TW * .98, q = (c.t * 1.3 + hash(i, 9)) % 1; return <path key={i} d={`M${x} ${210 + q * 440}v26`} stroke="#9fd0dc" strokeWidth="6" strokeLinecap="round" opacity={(1 - q) * (1 - u * (1 - off))} /> })}
    {u > 0 && off < 1 && <g transform={`translate(${off * 300} ${-off * 420}) rotate(${off * 60} 590 60)`} opacity={1 - off * .8}>{[0, 1, 2].map(i => <Umbrella key={i} x={450 + i * 150} y={270 - (1 - u) * 200} h={215} red={i === 1} />)}</g>}
    <T x={1040} y={210} size={42} anchor="start" color="#f3dfae">一年内要还</T><BigNum v={FL * 1000} x={1040} y={288} size={68} anchor="start" color={C.zhusha} /><T x={1040} y={380} size={42} anchor="start" color="#f3dfae">现钱加欠条</T><BigNum v={QUICK * 1000} x={1040} y={458} size={68} anchor="start" />
    {n1 && <Tag x={1240} y={560} size={46}>{`算上伞 流动比率 ${(FA / FL).toFixed(2)}`}</Tag>}{n2 && <Tag x={1240} y={650} size={46} color={C.zhusha}>{`不算伞 速动比率 ${(QUICK / FL).toFixed(2)}`}</Tag>}
    {ring > 0 && <Ring x={643} y={198} rx={250} ry={42} p={ring} />}
  </Night>
}

const film: Film = {
  id: 'ratios', title: '一百片瓦', music: 'you',
  logline: '一家欠一千二百万，一家欠十二万。谁欠得更凶？先把屋顶掀开，数一百片瓦。',
  poster: { beat: 'tiles', t: 3.6 },
  beats: [
    {
      kind: 'shot', id: 'boast', enter: 'cut', cues: [{ at: { line: 0, f: 0 }, sfx: 'wood', gain: .5 }],
      lines: [
        { who: 'husan', text: '满记才欠十二万六？城东大厂，欠一千二百六十万！那才叫胆子！', style: 'loud bragging gossip' },
        { who: 'aman', text: '我欠多少，全城都知道了？！', style: 'mortified, clearly articulated' },
        { who: 'qianpo', text: '我只问一句：钱借给谁，我睡得着？', style: 'cool, unhurried' },
      ],
      scene: c => { const t1 = c.at(1), t2 = c.at(2)
        return <Cam c={c} path={[[0, 940, 450, 1.12], [t1 - .1, 940, 450, 1.16], [t1 + .5, 420, 420, 1.55], [t2 - .1, 420, 420, 1.58], [t2 + .7, 860, 450, 1.06]]}><Backdrop set="bank" dim={.1} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [t2 - .1, 'stern']]} x={1190} y={850} h={600} /><Actor c={c} who="husan" pose={[[0, 'hype'], [t2, 'smug']]} x={800} y={860} h={640} face="R" />
          <Actor c={c} who="aman" pose={[[0, 'doubt'], [t1 - .1, 'shock']]} x={360 + (1 - ramp(c.t, .8, 1.6)) * -90} y={860} h={590} /><path d="M196 -20H318V920H196Z" fill="#7d2a1c" stroke="#2b0d07" strokeWidth="6" /><path d="M218 -20V920" stroke="#b5523a" strokeWidth="9" opacity=".6" /><path d="M176 840H338V920H176Z" fill="#8a7a62" stroke="#2b170c" strokeWidth="5" />
        </Cam> },
    },
    {
      kind: 'shot', id: 'tiles', enter: 'fade', pad: .7, cues: [{ at: { line: 1, f: .1 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .55 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'aman', text: '一家大，一家小，这怎么比？', style: 'fair complaint' },
        { who: 'laozhou', text: '各自的家当，都换成一百片瓦。欠来的，涂红。大小，就不作数了。', style: 'setting up a neat trick' },
      ],
      scene: c => { const a = c.at(1, .05), g = ramp(c.t, a, a + 1.6), l = ramp(c.t, a + .2, c.at(1, .55), E.lin)
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Night>
          <Roof c={c} x={lerp(1090, 1150, g)} y={lerp(60, 130, g)} k={lerp(1.18, 1, g)} red={0} land={l} name={g > .9 ? '城东大厂' : undefined} />
          <Roof c={c} x={lerp(330, 450, g)} y={lerp(590, 130, g)} k={lerp(.2, 1, g)} red={0} land={l} name={g > .9 ? '满记' : undefined} />
          {c.t < a + .3 && <><Tag x={330} y={540} size={42}>满记</Tag><Tag x={1090} y={700} size={42}>城东大厂</Tag></>}{g < 1 && <g opacity={1 - g}><Actor c={c} who="aman" pose="doubt" x={620} y={850} h={430} /></g>}
        </Night></Cam> },
    },
    {
      kind: 'guess', id: 'red', min: 0, max: 100, step: 1, start: 0, auto: 80, truth: BIG_RED, show: '{} 片',
      lines: [{ who: 'narrator', text: '先看大厂。一百片瓦里，几片是红的？' }],
      prompt: '大厂欠一千二百六十万，一百片瓦里几片是红的？',
      scene: c => <Night><Roof c={c} x={620} y={120} k={1.02} red={+c.vars.red} name="城东大厂" /><T x={1000} y={230} size={44} anchor="start" color="#f3dfae">欠着</T><BigNum v={BIG_DEBT * 1000} x={1000} y={318} size={74} anchor="start" /><T x={1000} y={430} size={44} anchor="start" color="#f3dfae">你猜，红瓦</T><BigNum v={+c.vars.red} x={1000} y={540} size={104} unit="片" anchor="start" color={C.zhusha} /></Night>,
    },
    {
      kind: 'shot', id: 'both', enter: 'cut', pad: 1, cues: [{ at: { line: 1, f: .1 }, sfx: 'sweep' }, { at: { line: 1, f: .6 }, sfx: 'sweep' }],
      lines: { by: 'red', cases: { low: both('没那么清白。'), near: both('好眼力。'), high: both('被大数吓着了吧。') }, fallback: both('数一数。') },
      scene: c => { const a = ramp(c.t, c.at(1, .05), c.at(1, .4), E.out), b = ramp(c.t, c.at(1, .5), c.at(1, .95), E.out)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 444, 1.02]]}><Night>
          <Roof c={c} x={450} y={130} red={OUR_RED * b} name="满记" /><Roof c={c} x={1150} y={130} red={BIG_RED * a} name="城东大厂" />
          <BigNum v={BIG_RED * a} x={1150} y={88} size={72} color={C.zhusha} unit="片" />{b > 0 && <BigNum v={OUR_RED * b} x={450} y={88} size={72} color={C.zhusha} unit="片" fmt={v => v.toFixed(1)} />}
          {c.t > c.at(1, 1) && <><Tag x={1150} y={712} size={36}>假设：大厂家当 42,000,000</Tag><Tag x={450} y={712} size={36}>{`满记家当 ${yuan(ASSETS)}`}</Tag></>}
        </Night></Cam> },
    },
    {
      kind: 'choose', id: 'lend', auto: 'aman',
      lines: [{ who: 'qianpo', text: '钱只有一份。换了你，借给谁？', style: 'putting the listener on the spot' }],
      prompt: '你来替钱婆婆拿主意：借给谁？',
      options: [{ id: 'big', text: '大厂：红瓦少' }, { id: 'aman', text: '满记：知根知底' }, { id: 'none', text: '都先不借' }],
      scene: c => { const v = String(c.vars.lend), pick = (k: string) => v === k ? 1 : v ? .45 : 1
        return <g><Backdrop set="bank" soft={.8} dim={.3} /><Actor c={c} who="qianpo" pose={v ? 'stern' : 'invite'} x={800} y={1330} h={1290} shadow={false} />
          <g opacity={pick('aman')}><Roof c={c} x={290} y={170} k={.66} red={OUR_RED} name="满记" /></g><g opacity={pick('big')}><Roof c={c} x={1310} y={170} k={.66} red={BIG_RED} name="大厂" /></g>
          <g transform={`translate(${v === 'aman' ? -330 : v === 'big' ? 330 : 0} 0)`}><Prop name="sack" x={800} y={712} w={150} /></g></g> },
    },
    {
      kind: 'shot', id: 'late', enter: 'cut', pad: .4, cues: [{ at: 0, sfx: 'wood' }, { at: { line: 1, f: 0 }, sfx: 'drum', gain: .5 }],
      lines: { by: 'lend', cases: {
        big: late('大厂押后再谈。满记也想借？先答我一句：'), aman: late('银子先别动。阿满，答我一句：'), none: late('不借是对的，先问清。阿满，答我一句：'),
      }, fallback: late('阿满，答我一句：') },
      scene: c => { const t1 = c.at(1), t2 = c.at(2)
        return <Cam c={c} path={[[0, 420, 440, 1.35], [t1 - .1, 440, 440, 1.38], [t1 + .5, 1080, 430, 1.35], [t2 - .1, 1080, 430, 1.42], [t2 + .5, 820, 450, 1.06]]}><Backdrop set="bank" dim={.12} />
          <Actor c={c} who="azhou" pose={[[0, 'hail'], [t1, 'oops']]} x={300 + (1 - ramp(c.t, 0, .5, E.out)) * -260} y={860} h={640} face="R" />{c.t < t1 && <Slip x={520} y={330} h={230} cols={['再缓三月']} size={38} rot={8 + sway(c.t, 3, 1)} />}
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [t1 - .1, 'stern']]} x={1200} y={850} h={610} /><Actor c={c} who="aman" pose={[[0, 'think'], [t1, 'doubt'], [t2 - .1, 'shock']]} x={760} y={860} h={590} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'leak', enter: 'fade', pad: .7, cues: [{ at: { line: 0, f: .5 }, sfx: 'coins', gain: .5 }, { at: { line: 1, f: .2 }, sfx: 'water', gain: .6 }],
      lines: [
        { who: 'laozhou', text: '一年内要还的，铺成一百片。现钱和欠条盖上去，盖住九十二。', style: 'careful, laying tiles' },
        { who: 'aman', text: '漏八片……我有伞！八万四的伞！', style: 'grasping at it' },
      ],
      scene: c => { const a = ramp(c.t, c.at(0, .4), c.at(0, .95), E.lin), u = ramp(c.t, c.at(1, .35), c.at(1, .8), E.back)
        return <Cam c={c} path={[[0, 640, 400, 1.12], [c.at(1), 660, 380, 1.14], [c.dur, 660, 380, 1.17]]}><Leak c={c} a={a} u={u} rain={c.t > c.at(1) - .3} ring={ramp(c.t, c.at(1, 0), c.at(1, .25))} /></Cam> },
    },
    {
      kind: 'shot', id: 'name', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .6 }, sfx: 'whoosh' }, { at: { line: 1, f: .8 }, sfx: 'pluck' }],
      lines: [
        { who: 'qianpo', text: '今晚要钱，伞卖得掉吗？', style: 'soft but deadly' },
        { who: 'laozhou', text: '连伞一块儿算，叫流动比率。把伞刨掉再算，叫速动比率。', style: 'naming the two neatly, clearly articulated' },
      ],
      scene: c => <Cam c={c} path={[[0, 700, 400, 1.12], [c.at(1) - .1, 700, 400, 1.14], [c.at(1) + .5, 800, 450, 1]]}><Leak c={c} a={1} u={1} off={ramp(c.t, c.at(0, .5), c.at(0, .95), E.in)} rain n1={c.t > c.at(1, .1)} n2={c.t > c.at(1, .55)} /></Cam>,
    },
    {
      kind: 'dial', id: 'repay', min: 0, max: 25000, step: 500, start: 0, auto: 20000, show: '还 {} 元', bands: [{ max: 0, id: 'none' }, { max: 25000, id: 'some' }],
      lines: [
        { who: 'husan', text: '教你一招！看账前一天，把现钱拿去还货款，流动比率立马好看！', style: 'whispering loudly, proud of the trick' },
        { who: 'narrator', text: '真管用吗？你来还。' },
      ],
      prompt: '看账前一天，拿现钱还掉多少货款？',
      scene: c => { const x = +c.vars.repay / 1000, r1 = (FA - x) / (FL - x), r2 = (QUICK - x) / (FL - x), g = ramp(c.t, c.at(1) - .4, c.at(1) + .2), pole = (px: number, v: number, name: string, color: string, base: number) => <g><path d={`M${px} 590V170`} stroke="#22110a" strokeWidth="16" strokeLinecap="round" /><path d={`M${px} ${590 - base * 240}h-96`} stroke="#f3dfae" strokeWidth="4" strokeDasharray="10 8" /><path d={`M${px} ${590 - v * 240}h150l-34 34 34 34h-150Z`} fill={color} stroke="#22110a" strokeWidth="4" /><BigNum v={v} x={px - 22} y={590 - v * 240 + 58} size={74} fmt={n => n.toFixed(2)} anchor="end" /><T x={px + 10} y={646} size={44} color="#f3dfae">{name}</T></g>
        return <g><Backdrop set="bank" soft={1} dim={.2 + g * .36} shade="#0c2030" />{g < 1 && <g opacity={1 - g}><Actor c={c} who="aman" pose="think" x={470} y={1200} h={900} shadow={false} /><Actor c={c} who="husan" pose="whisper" x={1010} y={1200} h={980} shadow={false} /></g>}
          {g > 0 && <g opacity={g}>{pole(330, r1, '流动比率', '#2f7a66', FA / FL)}{pole(800, r2, '速动比率', '#b5402a', QUICK / FL)}
            <path d="M1100 330H1500V470H1100Z" fill="#4e2b1a" stroke="#22110a" strokeWidth="6" />{Array.from({ length: Math.round(CASH - x) }, (_, i) => <Coin key={i} x={1132 + i % 13 * 28} y={362 + Math.floor(i / 13) * 40} w={46} rot={i * 37} />)}<path d="M1088 462H1512V506H1088Z" fill="#8d5b34" stroke="#22110a" strokeWidth="5" />
            <T x={1300} y={230} size={44} color="#f3dfae">抽屉里</T><BigNum v={(CASH - x) * 1000} x={1300} y={306} size={72} /><T x={1300} y={570} size={42} color="#f3dfae">多卖的伞</T><BigNum v={0} x={1300} y={644} size={72} unit="把" /></g>}
        </g> },
    },
    {
      kind: 'shot', id: 'trick', enter: 'cut', pad: .4,
      lines: { by: 'repay', cases: {
        some: [{ who: 'qianpo', text: '流动比率往上走，速动比率往下走。抽屉，也空了一截。', style: 'reading it out, unimpressed' }, { who: 'qianpo', text: '生意，一点没变。', style: 'flat' }, { who: 'husan', text: '我……我听别人说的。', style: 'shrinking' }],
        none: [{ who: 'qianpo', text: '不玩花样，好。真还了，数好看，生意一点没变。', style: 'approving' }, { who: 'husan', text: '我……我听别人说的。', style: 'shrinking' }],
      }, fallback: [] },
      scene: c => { const last = c.at(c.vars.repay === 0 || c.vars['repay.band'] === 'none' ? 1 : 2)
        return <Cam c={c} path={[[0, 940, 430, 1.1], [last - .1, 920, 430, 1.16], [last + .4, 560, 430, 1.3]]}><Backdrop set="bank" soft={1} dim={.18} />
          <Actor c={c} who="qianpo" pose={[[0, 'stern'], [last, 'weigh']]} x={1170} y={1190} h={930} shadow={false} /><Actor c={c} who="husan" pose={[[0, 'smug'], [last - .15, 'broke']]} x={480} y={1220} h={960} face="R" shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'stamp', enter: 'cut', pad: 1.8, cues: [{ at: .5, sfx: 'stamp', gain: 1 }], lead: 1.2,
      lines: [
        { who: 'aman', text: '借，还是不借？就盖一个字？', style: 'bewildered' },
        { who: 'laozhou', text: '速，速动比率。先养回一，再来。', style: 'gently decoding' },
        { who: 'aman', text: '那……谁去客栈讨钱？', style: 'dawning, looking around' },
      ],
      scene: c => { const s = ramp(c.t, .1, .5, E.in), up = ramp(c.t, .75, 1.2), t2 = c.at(2)
        return <Cam c={c} path={[[0, 800, 440, 1.5], [.5, 800, 440, 1.5], [.55, 800, 446, 1.46], [1.3, 800, 440, 1.02], [t2, 800, 440, 1.05], [c.dur, 760, 440, 1.12]]}><Backdrop set="bank" soft={1} dim={.3} />
          <Slip x={800} y={400} h={640} cols={['满记借条']} size={64} rot={-2} />{c.t >= .5 && <Seal c={c} at={.5} x={800} y={560} text="速" size={190} />}
          {up < 1 && <g transform={`translate(800 ${lerp(-60, 470, s) - up * 700})`}><path d="M-104 -20H104V70H-104Z" fill="#7a2a1c" stroke="#2b0d07" strokeWidth="6" /><path d="M-46 -210Q0 -250 46 -210L62 -20H-62Z" fill="#9c6a3a" stroke="#2b0d07" strokeWidth="6" /></g>}
          {c.t > .9 && <><Actor c={c} who="aman" pose={[[0, 'doubt'], [t2 - .1, 'shock']]} x={330} y={1190} h={910} shadow={false} /><Actor c={c} who="laozhou" pose={[[0, 'wait'], [t2 + .7, 'laugh']]} x={1290} y={1190} h={910} shadow={false} /></>}
        </Cam> },
    },
  ],
}
function both(first: string): Line[] { return [{ who: 'laozhou', text: first, style: 'teasing' }, { who: 'laozhou', text: '大厂，三十片。满记，快五十二片。', style: 'brisk, matter-of-fact' }, { who: 'aman', text: '欠得凶的……是我？', style: 'tiny voice' }] }
function late(ask: string): Line[] { return [{ who: 'azhou', text: '客栈捎话，欠你的九万，再缓三个月！', style: 'panting, just ran in' }, { who: 'qianpo', text: ask, style: 'composed' }, { who: 'qianpo', text: '一年内要还的，你凑得出几成？', style: 'pointed question' }] }
export default film

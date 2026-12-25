import type { ReactNode } from 'react'
import { Actor, Backdrop, BigNum, Board, C, Cam, Coin, CoinRain, E, Fade, Pile, Ring, Slip, Stack, T, Tag, Timeline, Underline, clamp, fmt, lerp, pulse, ramp, spot, step, track, type Film, type FrameCtx, type Line } from '../../kit/index.ts'

// 全片只有这几个数：面值 100，旧票一年 3 块，外头的利率从 3% 涨到 4%。一枚铜钱代表 1 元
const F = 100, OLD = 3, Y0 = .03, Y1 = .04, SHORT = 5, LONG = 30
const price = (y: number, n: number) => { const v = (1 + y) ** -n; return OLD * (1 - v) / y + F * v }
const df = (t: number, y = Y1) => (1 + y) ** -t
const FAIR = price(Y1, SHORT), GAP = F - FAIR // 95.55、4.45
const yuan = (v: number) => fmt(v, 2), YEARS = [1, 2, 3, 4, 5]

/** 修堤票。小的时候只写三个字，大的时候把条款写全 */
function Ticket({ x, y, h, rot = 0, full, tag = '修堤票' }: { x: number; y: number; h: number; rot?: number; full?: boolean; tag?: string }) {
  return full ? <Slip x={x} y={y} h={h} rot={rot} size={h * .083} cols={[{ text: '修堤票', color: C.zhusha, size: h * .105 }, '一年给三块', '到期还一百']} />
    : <Slip x={x} y={y} h={h} rot={rot} size={h * .2} top={.16} cols={[{ text: tag, color: C.zhusha }]} />
}

/* —— 一根轴，三只辘轳 ——
 * 轴转 TURN 弧度，利率动 1 个百分点。辘轳半径 = 吊着的东西在 3% 附近每个百分点走多少像素 ÷ TURN，所以三十年那只粗，是算出来的 */
const AXLE = 130, LEVEL = 336, PX = 6, TURN = 2, SIGN = 60, TH = 196
const slope = (n: number) => (price(Y0 - .001, n) - price(Y0 + .001, n)) / .2 // 每 1 个百分点动几块钱
const DRUMS = [{ x: 610, r: SIGN / TURN, w: 116 }, { x: 828, r: slope(SHORT) * PX / TURN, w: 116 }, { x: 1102, r: slope(LONG) * PX / TURN, w: 130 }]
const dropOf = (y: number, n: number) => (F - price(y, n)) * PX
function Windlass({ y, hidePrice, glow = 0 }: { y: number; hidePrice?: boolean; glow?: number }) {
  const th = (y - Y0) * 100 * TURN, wood = '#6d4a2b', dark = C.zhe, sy = LEVEL - (y - Y0) * 100 * SIGN
  const drum = (i: number, dir: number) => { const { x, r, w } = DRUMS[i], n = 7, off = ((th * dir / (Math.PI * 2)) % 1 + 1) % 1
    return <g key={i}><rect x={x - w / 2} y={AXLE - r} width={w} height={r * 2} rx={5} fill="#c9a468" stroke={dark} strokeWidth="4" /><rect x={x - w / 2} y={AXLE - r + r * .24} width={w} height={r * .4} fill="#d9b57c" opacity=".35" />
      {Array.from({ length: n + 1 }, (_, k) => { const q = x - w / 2 + (k - 1 + off) * w / n; return <path key={k} d={`M${clamp(q, x - w / 2, x + w / 2)} ${AXLE - r}L${clamp(q + 9 * dir, x - w / 2, x + w / 2)} ${AXLE + r}`} stroke="#5a3a1c" strokeWidth="4" opacity=".75" /> })}
      <rect x={x - w / 2 - 9} y={AXLE - r - 9} width={12} height={r * 2 + 18} rx={3} fill={wood} stroke={dark} strokeWidth="3" /><rect x={x + w / 2 - 3} y={AXLE - r - 9} width={12} height={r * 2 + 18} rx={3} fill={wood} stroke={dark} strokeWidth="3" /></g> }
  const rope = (x: number, from: number, to: number) => <><path d={`M${x} ${from}V${to}`} stroke={dark} strokeWidth="8" /><path d={`M${x} ${from}V${to}`} stroke="#e8d3a2" strokeWidth="4" strokeDasharray="9 5" /></>
  const hang = (i: number, n: number, name: string) => { const d = DRUMS[i], top = LEVEL + dropOf(y, n), p = price(y, n); return <g>{rope(d.x, AXLE + d.r, top + 6)}<Ticket x={d.x} y={top + TH / 2} h={TH} tag={name} />
    {!hidePrice && <T x={d.x + 64} y={top + TH / 2 + 18} size={50} anchor="start" halo color={p < F - .005 ? C.zhusha : p > F + .005 ? C.shilv : C.mo}>{yuan(p)}</T>}</g> }
  return <g>
    {[388, 1296].map(x => <g key={x}><path d={`M${x - 15} ${AXLE - 78}h30l8 ${850 - AXLE + 78}h-46Z`} fill={wood} stroke={dark} strokeWidth="4" /><path d={`M${x - 5} ${AXLE + 40}L${x - 9} 830M${x + 6} ${AXLE + 70}L${x + 7} 820`} stroke={dark} strokeWidth="2.5" opacity=".5" /></g>)}
    <path d={`M356 ${AXLE - 92}H1328v26H356Z`} fill={wood} stroke={dark} strokeWidth="4" />
    <rect x={330} y={AXLE - 9} width={994} height={18} rx={8} fill="#9c7243" stroke={dark} strokeWidth="4" />
    <path d={`M416 ${LEVEL}H1272`} stroke={C.paper} strokeWidth="6" strokeDasharray="4 15" strokeLinecap="round" /><T x={456} y={LEVEL - 20} size={36} halo>100 元</T>
    {drum(0, -1)}{drum(1, 1)}{drum(2, 1)}
    {rope(DRUMS[0].x, AXLE + DRUMS[0].r, sy + 4)}
    <g transform={`translate(${DRUMS[0].x} ${sy})`}><path d="M-104 0L104 3L101 128L-102 124Z" fill="#7a2a1e" stroke={C.nijin} strokeWidth="5" /><T x={0} y={45} size={34} color="#f0d9a4">外头利率</T><T x={0} y={106} size={56} color="#fbe9bd">{`${fmt(y * 100, 1)}%`}</T></g>
    {hang(1, SHORT, '五年')}{hang(2, LONG, '三十年')}{glow > 0 && <Ring x={DRUMS[2].x + 134} y={LEVEL + dropOf(y, LONG) + TH / 2} rx={92} ry={52} p={glow} />}
    {/* 拉绳的轮子：绳圈垂到人手边 */}
    <path d={`M${316 - 30} ${AXLE}V486q30 34 60 0V${AXLE}`} fill="none" stroke={dark} strokeWidth="9" /><path d={`M${316 - 30} ${AXLE}V486q30 34 60 0V${AXLE}`} fill="none" stroke="#e8d3a2" strokeWidth="4.5" strokeDasharray="14 7" strokeDashoffset={-th * 40} />
    <circle cx={316} cy={AXLE} r={32} fill={wood} stroke={dark} strokeWidth="5" />{[0, 1, 2].map(i => <path key={i} d={`M${316 + Math.cos(th + i * 1.047) * 28} ${AXLE + Math.sin(th + i * 1.047) * 28}L${316 - Math.cos(th + i * 1.047) * 28} ${AXLE - Math.sin(th + i * 1.047) * 28}`} stroke={dark} strokeWidth="4" />)}
  </g>
}
const PULL = { x: 176, y: 846, h: 640 } as const
const Rig = ({ c, y, children, ...o }: { c: FrameCtx; y: number; hidePrice?: boolean; glow?: number; children?: ReactNode }) => <><Backdrop set="bank" dim={.28} /><Windlass y={y} {...o} /><Actor c={c} who="qianpo" pose="invite" face="R" {...PULL} />{children}</>

const film: Film = {
  id: 'bond-pricing', title: '原价让给你', music: 'xing',
  logline: '阿舟把一张稳稳当当的票原价让给阿满，一分不赚。便宜在哪儿？',
  poster: { beat: 'board', t: 5 },
  beats: [
    {
      kind: 'shot', id: 'offer', enter: 'cut', cues: [{ at: .1, sfx: 'water', gain: .35 }, { at: { line: 1, dt: 0 }, sfx: 'coins', gain: .5 }],
      lines: [
        { who: 'azhou', text: '阿满！我赶着开船，这张修堤的票，原价让你，一百块！', style: 'in a hurry, generous' },
        { who: 'aman', text: '去年抢都抢不到的票！我要！', style: 'delighted, blurting' },
      ],
      scene: c => { const x = 960, [hx, hy] = spot('azhou', 'muse', 'hand', { x, y: 846, h: 690, face: 'L' }), out = ramp(c.t, c.at(0, .5), c.at(0, .7), E.back)
        return <Cam c={c} path={[[0, 860, 440, 1.16], [c.at(0, .5), 860, 440, 1.16], [c.dur, 760, 450, 1.02]]}>
          <Backdrop set="market" />
          <Actor c={c} who="azhou" pose={[[0, 'hail'], [c.at(0, .46), 'muse']]} face="L" x={x} y={846} h={690}>{c.t > c.at(0, .48) && <Ticket x={lerp(hx - 24, hx - 150, out)} y={lerp(hy - 40, hy - 96, out)} h={lerp(150, 214, out)} rot={lerp(-24, -8, out)} />}</Actor>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1), 'cheer']]} x={[[.2, -260], [2, 450, E.out]]} y={856} h={690} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'terms', enter: 'scroll', cues: [...YEARS.map(i => ({ at: { line: 0, f: .06 + i * .07 }, sfx: 'coin' as const, gain: .35 })), { at: { line: 0, f: .62 }, sfx: 'coins' }],
      lines: [{ who: 'azhou', text: '一年给三块，再过五年，还你一百。城里出的，稳当！', style: 'proud salesman' }],
      scene: c => { const x0 = 560, w = 640, X = (t: number) => x0 + t / 5 * w, now = ramp(c.t, c.at(0, .02), c.at(0, .5), E.lin) * 5, big = ramp(c.t, c.at(0, .56), c.at(0, .74), E.out)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 850, 460, 1.07]]}><Backdrop set="river" />
          <Ticket full x={270} y={400} h={620} rot={-3} />
          {YEARS.map(i => now > i - .55 && <g key={i}>{[0, 1, 2].map(j => <Coin key={j} x={X(i)} y={572 - j * 62} w={64} o={ramp(now, i - .5 + j * .12, i - .3 + j * .12)} />)}<T x={X(i)} y={394} size={40} halo o={ramp(now, i - .3, i)}>3 元</T></g>)}
          {big > 0 && <><Pile x={1376} y={596} n={F * big} w={62} per={21} cols={4} drop={big < 1} /><T x={1376} y={398} size={62} halo color={C.zhusha} o={big}>100 元</T></>}
          <Timeline x={x0} y={626} w={w} to={5} now={now} ticks={[[0, '今天'], [1, '一年'], [2, '两年'], [3, '三年'], [4, '四年'], [5, '五年']]} size={38} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'board', cues: [{ at: { line: 0, f: .16 }, sfx: 'wood', gain: .9 }, { at: { line: 0, f: .82 }, sfx: 'drum', gain: .6 }],
      lines: [
        { who: 'qianpo', text: '慢着。今早新出的票，也是一百块，也是五年，一年给四块。', style: 'calm, putting her foot down' },
        { who: 'azhou', text: '……船要开了。', style: 'caught out, mumbling' },
      ],
      scene: c => { const up = ramp(c.t, c.at(0, .04), c.at(0, .16), E.back), four = ramp(c.t, c.at(0, .8), c.at(0, .92))
        return <Cam c={c} path={[[0, 800, 450, 1.02], [c.at(0, .3), 850, 450, 1.04], [c.at(1) - .1, 940, 450, 1.12], [c.at(1) + .7, 420, 440, 1.3]]}>
          <Backdrop set="bank" />
          <Board x={920} y={lerp(1420, 846, up)} h={560} lines={['新出的票', '一年四块']} size={58} />
          {four > 0 && <Underline x={806} y={550} w={230} p={four} />}
          <Actor c={c} who="qianpo" pose="invite" x={1290} y={846} h={690} />
          <Actor c={c} who="azhou" pose={[[0, 'look'], [c.at(1) - .15, 'oops']]} x={[[0, 236], [c.at(1), 236], [c.at(1) + 1.1, 190]]} face={[[0, 'R'], [c.at(1) - .1, 'L']]} y={842} h={670} />
          <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(0, .1), 'think'], [c.at(0, .88), 'shock']]} x={540} y={852} h={690} />
        </Cam> },
    },
    {
      kind: 'guess', id: 'bid', min: 85, max: 104, step: .5, start: 100, auto: 99, truth: FAIR, show: '{} 元', bands: [{ max: 94.5, id: 'low' }, { max: 96.5, id: 'near' }, { max: 104, id: 'high' }],
      lines: [{ who: 'qianpo', text: '旧票一年少给一块。阿满，你说，出多少才公平？', style: 'testing her' }],
      prompt: '旧票每年比新票少 1 元，还剩 5 年。你出几元？',
      scene: c => { const v = +c.vars.bid; return <Cam c={c} path={[[0, 800, 440, 1.03]]}><Backdrop set="bank" />
        <Pile x={800} y={694} n={v} w={92} per={22} cols={5} />
        <BigNum v={v} x={800} y={262} size={124} fmt={x => fmt(x, x % 1 ? 1 : 0)} unit="元" />
        <T x={800} y={132} size={42} halo>阿满出价</T>
        <Actor c={c} who="aman" pose="think" x={330} y={842} h={690} />
        <Actor c={c} who="azhou" pose="muse" face="L" x={1290} y={842} h={690}><Ticket x={1156} y={512} h={190} rot={-10} /></Actor>
      </Cam> },
    },
    {
      kind: 'shot', id: 'deal', enter: 'cut', cues: v => String(v['bid.band']) === 'high' ? [{ at: { line: 0, dt: 0 }, sfx: 'coins' }, { at: { line: 1, dt: 0 }, sfx: 'wood', gain: .9 }] : String(v['bid.band']) === 'near' ? [{ at: { line: 0, dt: 0 }, sfx: 'pluck' }] : [{ at: { line: 0, dt: .1 }, sfx: 'drum', gain: .7 }],
      lines: { by: 'bid', cases: {
        low: [{ who: 'azhou', text: '你当我逃难呢？不卖了！', style: 'offended' }, { who: 'qianpo', text: '回来。她砍狠了，我摆给你们看。', style: 'unbothered' }],
        near: [{ who: 'azhou', text: '嚯，一点便宜没让我占着。', style: 'impressed, laughing' }, { who: 'qianpo', text: '准。差多少，我摆给你们看。', style: 'pleased' }],
        high: [{ who: 'azhou', text: '成交！钱归我！', style: 'snapping it up, gleeful' }, { who: 'qianpo', text: '手放下。阿满还亏着呢，看好了。', style: 'sharp, stopping them' }],
      }, fallback: [] },
      scene: c => { const band = String(c.vars['bid.band']), v = +c.vars.bid, q = c.at(1)
        // 出低了：阿舟扭头就走，被叫住；出准了：抱臂站着，服气；出高了：一步上前，把钱往自己那边搂，又被拦下
        const low = band === 'low', high = band === 'high', pull = high ? track(c.t, [[.25, 0], [1.1, 1, E.out], [q + .25, 1], [q + .9, 0]]) : 0
        const ax: [number, number][] = low ? [[.2, 1010], [q - .1, 1430], [q + .4, 1430], [q + 1.4, 1290]] : high ? [[0, 1190], [.8, 980]] : [[0, 1090]]
        return <Cam c={c} path={high ? [[0, 760, 480, 1.2], [q, 760, 480, 1.24], [q + .7, 860, 450, 1.03]] : low ? [[0, 780, 450, 1.08], [q, 960, 450, 1.14], [q + .8, 820, 450, 1.03]] : [[0, 880, 440, 1.14], [q, 880, 440, 1.17], [q + .8, 840, 450, 1.03]]}>
          <Backdrop set="bank" />
          <Actor c={c} who="qianpo" pose={[[0, high ? 'stern' : 'weigh'], [q, high ? 'stern' : 'invite'], [q + 1.1, 'invite']]} face={low ? 'R' : 'L'} x={low ? 760 : high ? [[q - .4, 1760], [q + .5, 1370, E.out]] : 1430} y={low ? 806 : 838} h={low ? 600 : 660} />
          <Actor c={c} who="aman" pose={low ? 'shock' : band === 'near' ? 'proud' : [[0, 'cheer'], [q + .3, 'doubt']]} x={low ? 320 : 390} y={852} h={690} />
          <Actor c={c} who="azhou" pose={low ? [[0, 'look'], [q + .4, 'muse']] : high ? [[0, 'look'], [q + .25, 'oops']] : 'muse'} face={low ? [[0, 'R'], [q + .35, 'L']] : 'L'} x={ax} y={850} h={690} />
          <Pile x={(low ? 540 : 650) + pull * 190} y={864} n={v} w={76} per={22} cols={4} />
          {high && <CoinRain c={c} from={.4} x={840} y={868} n={8} spread={300} w={48} />}
        </Cam> },
    },
    {
      kind: 'shot', id: 'gap', enter: 'ink', pad: 1.3, cues: [...YEARS.map(i => ({ at: { line: 0, f: .5 + i * .085 }, sfx: 'wood' as const, gain: .35 })), { at: { line: 2, f: .3 }, sfx: 'whoosh', gain: .5 }, { at: { line: 2, f: .86 }, sfx: 'stamp' }],
      lines: [
        { who: 'qianpo', text: '新票一年四块，旧票三块。一年一个窟窿，五年五个。', style: 'laying it out piece by piece' },
        { who: 'aman', text: '那就便宜五块！', style: 'quick, certain' },
        { who: 'qianpo', text: '那是往后的五块。折到今天，四块四毛五。', style: 'gently correcting' },
      ],
      scene: c => { const X = (i: number) => 392 + (i - 1) * 152, w = 66, base = 700, fly = ramp(c.t, c.at(2, .04), c.at(2, .42)), sh = ramp(c.t, c.at(2, .46), c.at(2, .74)), end = c.at(2, .84), five = ramp(c.t, c.at(1, .3), c.at(1, .7)), k = c.at(0, .02)
        const sum = lerp(5, GAP, sh), done = ramp(c.t, end, end + .5), Y = (j: number) => base - w / 2 - j * (w - 2)
        return <Cam c={c} path={[[0, 720, 560, 1.36], [c.at(1), 720, 560, 1.36], [c.at(2), 800, 470, 1.03], [c.dur, 800, 450, 1]]}><Backdrop set="study" />
          <Actor c={c} who="qianpo" pose={[[0, 'invite'], [c.at(1), 'weigh']]} x={1420} y={1140} h={960} shadow={false} />
          {YEARS.map(i => { const nw = ramp(c.t, k + i * .1, k + i * .1 + .5, E.out) * 4, od = ramp(c.t, c.at(0, .26) + i * .08, c.at(0, .26) + i * .08 + .4, E.out) * 3, h = ramp(c.t, c.at(0, .5 + i * .085), c.at(0, .5 + i * .085) + .2, E.back)
            const e = E.io(clamp(fly * 1.6 - (i - 1) * .15)), x1 = X(i) - 35, x2 = X(i) + 35, cx = lerp(x2, 480 + (i - 1) * 150, e), cy = lerp(Y(3), 348, e), d = lerp(1, df(i), sh)
            return <g key={i}><g opacity={1 - .35 * e}>{[0, 1, 2, 3].map(j => nw > j && <Coin key={j} x={x1} y={Y(j)} w={w} o={clamp(nw - j)} />)}{[0, 1, 2].map(j => od > j && <Coin key={j} x={x2} y={Y(j)} w={w} o={clamp(od - j)} />)}</g>
              {h > 0 && <circle cx={x2} cy={Y(3)} r={Math.max(0, w / 2 * h - 2)} fill="#f0e0b8" fillOpacity=".5" stroke="#d63a24" strokeWidth="6" strokeDasharray="10 7" opacity={1 - .4 * e} />}
              {i === 1 && nw > 3.5 && <T x={x1} y={Y(4) + 20} size={46} halo>新</T>}{i === 1 && od > 2.5 && <T x={x2 + 4} y={Y(4) + 20} size={46} halo color={C.zhusha}>旧</T>}{c.t > k + .3 && <T x={X(i)} y={base + 40} size={34} halo>{`第 ${i} 年`}</T>}
              {e > 0 && <><circle cx={cx} cy={cy} r={lerp(w / 2, 64, e)} fill="none" stroke={C.zhusha} strokeWidth="4" strokeDasharray="9 8" opacity={clamp(e * 2 - 1)} /><Coin x={cx} y={cy} w={lerp(w, 126, e) * d} o={clamp(e * 4)} /></>}</g> })}
          {five > 0 && done < 1 && <T x={780} y={232} size={112} halo color={C.zhusha} o={five * (1 - done)}>{sh > 0 ? fmt(sum, 2) : '5'}<tspan fontSize="48" dx="8">元</tspan></T>}
          {done > 0 && <g opacity={done}><T x={780} y={224} size={92} halo>100 − {fmt(GAP, 2)} = <tspan fill={C.zhusha} fontSize="112">{yuan(FAIR)}</tspan></T></g>}
        </Cam> },
    },
    {
      kind: 'shot', id: 'why', enter: 'fade', pad: 1, cues: [{ at: { line: 0, f: .62 }, sfx: 'whoosh', gain: .5 }],
      lines: [{ who: 'narrator', text: '票上的三块、一百块，写死了，动不了。能动的只有外头的利率。它压在底下，它一涨，上头折到今天就缩水。' }],
      scene: c => { const y = track(c.t, [[c.at(0, .6), .03], [c.at(0, .72), .04], [c.at(0, .8), .04], [c.at(0, .97), .05]]), lock = ramp(c.t, c.at(0, .1), c.at(0, .2)), red = ramp(c.t, c.at(0, .34), c.at(0, .42)), X = (i: number) => 148 + (i - 1) * 146, PX5 = 976, bar = 442, up = (y - .03) * 100
        // 底下那块红的是利率：它往上顶，分母变大，上头的钱按现值缩
        const under = (x: number, i: number) => <T x={x} y={bar + 62 - up * 3} size={48 + (1 / df(i, y) - 1) * 80} color={red > .5 ? C.zhusha : C.mo}>{(1 / df(i, y)).toFixed(2)}</T>, top = 610 - up * 34
        return <Cam c={c} path={[[0, 800, 450, 1.04], [c.dur, 800, 450, 1]]}><Backdrop set="silk" />
          {YEARS.map(i => { const d = df(i, y); return <g key={i}><g transform={`translate(${X(i)} ${bar - 18}) scale(${d})`}>{[0, 1, 2].map(j => <Coin key={j} x={0} y={-30 - j * 58} w={60} />)}</g>{under(X(i), i)}
            <path d={`M${X(i) - 52} ${bar}h104`} stroke={C.mo} strokeWidth="7" strokeLinecap="round" /><T x={X(i) + 73} y={bar + 14} size={44}>+</T></g> })}
          <g transform={`translate(${PX5} ${bar - 14}) scale(${df(5, y)})`}><Pile x={0} y={0} n={F} w={68} per={21} cols={4} /></g>{under(PX5, 5)}<path d={`M${PX5 - 128} ${bar}h256`} stroke={C.mo} strokeWidth="7" strokeLinecap="round" />
          {lock > 0 && <g opacity={lock}><T x={X(3)} y={bar - 216} size={42}>每年 3 块</T><T x={PX5} y={bar - 216} size={42}>到期 100</T></g>}
          {red > 0 && <g opacity={red}><path d={`M78 ${top}L1120 ${top + 4}L1116 742L82 738Z`} fill="#8c2f21" stroke={C.nijin} strokeWidth="5" /><T x={600} y={(top + 740) / 2 + 24} size={64} color="#fbe9bd">{`外头的利率 ${fmt(y * 100, 1)}%`}</T></g>}
          <Fade c={c} from={c.at(0, .1)} to={c.at(0, .34)}><Tag x={600} y={118} size={46}>写死了，动不了</Tag></Fade>
          <Fade c={c} from={c.at(0, .44)}><T x={600} y={142} size={96} color={up > .01 ? C.zhusha : C.mo}>{`今天值 ${fmt(price(Math.round(y * 1000) / 1000, SHORT), 2)}`}</T></Fade>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(0, .7), 'shock']]} face="L" x={1390} y={1140} h={980} shadow={false} />
        </Cam> },
    },
    {
      kind: 'shot', id: 'gloat', enter: 'cut', cues: [{ at: { line: 2, dt: .1 }, sfx: 'page' }],
      lines: [
        { who: 'aman', text: '哈哈，阿舟，一夜亏了四块多！', style: 'laughing at him' },
        { who: 'azhou', text: '你不也有一张三块的？', style: 'deadpan' },
        { who: 'aman', text: '我那张还剩三十年呢，稳当！', style: 'smug' },
      ],
      scene: c => { const t2 = c.at(2), o = { x: 500, y: 1090, h: 940 }, [hx, hy] = spot('aman', 'think', 'hand', o)
        return <Cam c={c} path={[[0, 800, 450, 1.03], [c.at(1) - .1, 800, 450, 1.05], [c.at(1) + .5, 960, 440, 1.16], [t2, 960, 440, 1.16], [t2 + .6, 640, 420, 1.14]]}><Backdrop set="market" soft={1} dim={.1} />
          <Actor c={c} who="azhou" pose="muse" face="L" x={1160} y={1090} h={940} shadow={false} />
          <Actor c={c} who="aman" pose={[[0, 'point'], [c.at(1), 'think']]} {...o} shadow={false}>{c.t > t2 - .1 && <Ticket x={hx + 34} y={hy - lerp(20, 78, ramp(c.t, t2 - .1, t2 + .35, E.back))} h={280} rot={7} tag="三十年" />}</Actor>
        </Cam> },
    },
    {
      kind: 'choose', id: 'bet', auto: 'same', cues: [{ at: .4, sfx: 'wood', gain: .5 }],
      lines: [{ who: 'qianpo', text: '两张都是一年三块。利率从三厘涨到四厘，哪张跌得狠？', style: 'setting a trap' }],
      prompt: '利率 3% 涨到 4%，哪张票跌得狠？',
      options: [{ id: 'five', text: '五年的' }, { id: 'same', text: '一样狠' }, { id: 'thirty', text: '三十年的' }],
      scene: c => { const p = String(c.vars.bet); return <Cam c={c} path={[[0, 800, 420, 1.06], [2.4, 800, 440, 1]]}><Rig c={c} y={Y0} hidePrice>
        <Actor c={c} who="aman" pose="think" face="L" x={1430} y={846} h={640} />
        {(p === 'five' || p === 'same') && <Ring x={DRUMS[1].x} y={LEVEL + TH / 2} rx={92} ry={128} w={9} />}{(p === 'thirty' || p === 'same') && <Ring x={DRUMS[2].x} y={LEVEL + TH / 2} rx={92} ry={128} w={9} />}
      </Rig></Cam> },
    },
    {
      kind: 'shot', id: 'wind', enter: 'cut', pad: 1, cues: [{ at: { line: 0, f: .7 }, sfx: 'wood' }, { at: { line: 0, f: 1, dt: .35 }, sfx: 'drum', gain: .9 }],
      lines: { by: 'bet', cases: {
        five: wind('五年的？你盯着它看。'), same: wind('一样狠？看好了。'), thirty: wind('三十年的？看好了。'),
      }, fallback: [] },
      scene: c => { const a = c.at(0, .7), y = track(c.t, [[a, Y0], [c.at(1) - .1, Y1, E.io]]), q = c.at(2)
        return <Cam c={c} path={[[0, 800, 440, 1], [a, 820, 430, 1.06], [c.at(1), 1130, 440, 1.36], [q - .1, 1130, 440, 1.38], [q + .8, 800, 440, 1]]}><Rig c={c} y={y} glow={ramp(c.t, c.at(1) + .2, c.at(1) + .8)}>
          <Actor c={c} who="aman" pose={[[0, 'think'], [c.at(1) - .1, 'shock']]} face="L" x={1430} y={846} h={640} />
        </Rig></Cam> },
    },
    {
      kind: 'dial', id: 'rate', min: 2, max: 5, step: .1, start: 4, auto: 2, show: '{}%', bands: [{ max: 2.95, id: 'up' }, { max: 3.05, id: 'flat' }, { max: 5, id: 'down' }],
      lines: [{ who: 'qianpo', text: '绳子给你。你想让它往哪边走？', style: 'amused, handing it over' }],
      prompt: '拉绳子：外头的利率动一动，看两张票往哪走',
      scene: c => { const y = +c.vars.rate / 100; return <Cam c={c} path={[[0, 800, 440, 1]]}><Rig c={c} y={y}>
        <Actor c={c} who="aman" pose={y < .0295 ? 'cheer' : y < .035 ? 'think' : 'shock'} face="L" x={1440} y={846} h={640} />
      </Rig></Cam> },
    },
    {
      kind: 'shot', id: 'after', enter: 'cut', cues: v => String(v['rate.band']) === 'up' ? [{ at: { line: 0, dt: 0 }, sfx: 'coins', gain: .5 }] : [],
      lines: { by: 'rate', cases: {
        up: [{ who: 'aman', text: '涨了涨了！还是三十年的好！', style: 'thrilled' }, { who: 'qianpo', text: '刚才谁心疼来着？', style: 'teasing' }],
        flat: [{ who: 'aman', text: '一百，不多不少。', style: 'relieved' }, { who: 'qianpo', text: '票给三块，外头也给三块，谁也不欠谁。', style: 'matter-of-fact' }],
        down: [{ who: 'aman', text: '别拉了婆婆，再拉就没了！', style: 'pleading' }, { who: 'qianpo', text: '没人赖你的账。三块照给，变的是价。', style: 'calm' }],
      }, fallback: [] },
      scene: c => { const band = String(c.vars['rate.band']), y = +c.vars.rate / 100, p = price(y, LONG), up = band === 'up', o = { x: up ? 350 : 420, y: 1160, h: 1020 }, j = up && c.who === 'aman' ? Math.abs(Math.sin(c.t * 7)) * 22 : 0
        return <Cam c={c} path={[[0, 760, 440, 1.04], [c.at(1), 780, 440, 1.06], [c.dur, 860, 440, 1.1]]}><Backdrop set="bank" soft={1} dim={.12} />
          <Actor c={c} who="aman" pose={up ? 'cheer' : band === 'flat' ? 'think' : [[0, 'shock'], [c.at(1, .3), 'regret']]} {...o} y={o.y - j} shadow={false} />
          <Actor c={c} who="qianpo" pose={[[0, 'weigh'], [c.at(1), up ? 'giggle' : 'invite']]} x={1330} y={1150} h={1020} shadow={false} />
          <Ticket x={860} y={430} h={330} tag="三十年" rot={4} /><T x={860} y={210} size={104} halo color={p < F - .005 ? C.zhusha : p > F + .005 ? C.shilv : C.mo}>{yuan(p)}</T>
        </Cam> },
    },
    {
      kind: 'shot', id: 'end', enter: 'scroll', pad: 2, cues: [{ at: { line: 2, dt: .9 }, sfx: 'pluck' }],
      lines: [
        { who: 'husan', text: '我九十块收了张三块的旧票，捡着了吧？', style: 'bragging' },
        { who: 'qianpo', text: '九十块……那你一年合几厘？', style: 'mild, deadly' },
        { who: 'husan', text: '……啊？', style: 'blank, deflating' },
      ],
      scene: c => { const o = { x: 1010, y: 850, h: 690 }, pose = step(c.t, [[0, 'hype'], [c.at(2) - .1, 'panic']] as const), [hx, hy] = spot('husan', 'hype', 'hand', o), t = c.at(2)
        return <Cam c={c} path={[[0, 800, 450, 1], [c.at(1) - .1, 800, 450, 1.03], [t - .1, 800, 440, 1.08], [t + .7, 960, 400, 1.42]]}><Backdrop set="tea" />
          <Actor c={c} who="husan" pose={pose} {...o}>{pose === 'hype' && <Ticket x={hx - 74} y={hy + 96} h={190} rot={-14 + pulse(c.t, .6, .6) * 8} />}</Actor>
          <Actor c={c} who="qianpo" pose="weigh" face="R" x={[[0, 560], [1, 560]]} y={846} h={680} />
          <Fade c={c} from={c.at(1, .3)} to={t - .3} d={.3}><Tag x={330} y={136} size={44}>90 元买的，一年 3 元</Tag></Fade>
        </Cam> },
    },
  ],
}
function wind(first: string): Line[] {
  return [{ who: 'qianpo', text: first, style: 'brisk' }, { who: 'aman', text: '八……八十二块七？', style: 'voice cracking', rest: .2 }, { who: 'qianpo', text: '补五回，跟补三十回，能一样么？', style: 'dry' }]
}
export default film

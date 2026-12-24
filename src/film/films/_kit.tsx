// 工具箱样张：每一拍摆一类组件，拿来抄。看图：node scripts/film-check.ts _kit --board；浏览器里看：/film.html?id=_kit
import { Actor, Arrow, Area, Axes, Backdrop, Bar, BigNum, Board, Boat, C, Cam, Coin, CoinRain, Curve, Drip, E, Face, Flow, Formula, Ledger, PEOPLE, Pile, Pool, Prop, Rain, Ring, Scale, Scroll, Seal, Slip, Splash, Spring, Stack, T, Tag, Timeline, Umbrella, Underline, fmt, fx, fy, ramp, scalePans, scrollInner, spot, track, type Film, type PropName, type Folk, type Who } from '../kit/index.ts'

const CN: Record<Who | Folk, string> = { nong: '老农', sao: '大嫂', sheng: '书生', lu: '路人', aman: '阿满', laozhou: '老周', azhou: '阿舟', qianpo: '钱婆婆', husan: '胡三' }
const all = (Object.keys(PEOPLE) as (Who | Folk)[]).flatMap(w => Object.keys(PEOPLE[w].poses).map(p => [w, p] as const))
const NAMES: PropName[] = ['string', 'heap', 'abacus', 'chest', 'jar', 'sack', 'umbrella-shut', 'umbrella', 'umbrella-red', 'ship', 'skiff', 'boat', 'crane-up', 'crane-down', 'pavilion', 'village', 'tower', 'bridge', 'pine', 'pines', 'grove', 'trees', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8']
const shot = (id: string, scene: Film['beats'][number]['scene'], cap: string) => ({ kind: 'shot' as const, id, enter: 'cut' as const, min: 6, lines: [{ who: 'narrator' as const, text: cap }], scene })

const film: Film = {
  id: '_kit', title: '工具箱样张', logline: '给编剧抄的', beats: [
    shot('cast', c => <g><Backdrop set="silk" />{all.map(([who, pose], i) => { const x = 85 + i % 11 * 143, y = 280 + Math.floor(i / 11) * 270, o = { x, y, h: 210 }, [hx, hy] = spot(who, pose as never, 'hand', o)
      return <g key={who + pose}><Actor c={c} who={who} pose={pose as never} {...o} /><circle cx={hx} cy={hy} r="9" fill="none" stroke={C.zhusha} strokeWidth="4" /><T x={x} y={y + 28} size={24} halo>{`${CN[who]} ${pose}`}</T></g> })}</g>, '全部姿势，红圈是手'),
    shot('props', () => <g><Backdrop set="silk" />{NAMES.map((n, i) => { const x = 90 + i % 10 * 158, y = 240 + Math.floor(i / 10) * 280; return <g key={n}><Prop name={n} x={x} y={y} h={n.startsWith('m') ? 90 : 170} o={1} /><T x={x} y={y + 34} size={24}>{n}</T></g> })}</g>, '画好的器物'),
    shot('money', c => <Cam c={c} path={[[0, 800, 450, 1], [c.dur, 800, 450, 1.04]]}><Backdrop set="bank" />
      <Stack x={250} y={790} n={7.4} w={110} /><Tag x={250} y={600} size={36}>Stack 7.4</Tag>
      <Pile x={640} y={790} n={43} w={96} per={12} cols={4} /><Tag x={640} y={540} size={36} to={[600, 640]}>Pile 43</Tag>
      <CoinRain c={c} from={1} x={1010} y={790} n={16} spread={240} /><BigNum v={track(c.t, [[.5, 0], [3, 10126]])} x={1010} y={300} unit="元" color={C.zhusha} />
      <Coin x={1330} y={300} w={180} /><Seal c={c} at={1} x={1330} y={620} text="钱庄" size={150} /></Cam>, 'Stack Pile CoinRain Coin BigNum Tag Seal'),
    shot('paper', c => { const s = { x: 1060, y: 330, w: 980, h: 560 }, q = scrollInner(s); return <g><Backdrop set="study" soft={1} dim={.2} />
      <Slip x={280} y={400} h={640} cols={['立此为据', '借银一百两', '三年为期']} size={52} chars={c.t * 5} /><Ring x={280} y={330} rx={52} ry={200} p={ramp(c.t, 2, 3)} />
      <Scroll {...s} open={ramp(c.t, .2, 1.4, E.out)}><T x={q.x0} y={q.y0 + 60} size={48} anchor="start">scrollInner 之内写字</T><Underline x={q.x0} y={q.y0 + 80} w={q.w * .6} p={ramp(c.t, 1.5, 2.2)} />
        <Timeline x={q.x0 + 40} y={q.y1 - 60} w={q.w - 90} to={10} now={track(c.t, [[1, 0], [4, 10]])} ticks={[[0, '今天'], [5, '五年'], [10, '十年']]} /></Scroll>
      <Ledger x={820} y={690} w={420} size={30} rows={[['本钱', '100'], ['利息', '8'], ['合计', '108']]} /><Board x={1290} y={860} h={300} lines={['今日收伞', '每把五十']} size={34} /></g> }, 'Slip Ring Scroll Underline Timeline Ledger Board'),
    shot('chart', c => { const f = { x: 180, y: 130, w: 760, h: 520, x0: 0, x1: 20, y1: 500 }, g = (t: number) => 100 * 1.08 ** t, now = track(c.t, [[1, 0], [4, 20]], E.lin); return <g><Backdrop set="silk" />
      <Axes f={f} xt={[[0, '0'], [10, '10 年'], [20, '20 年']]} yt={[[100, '100'], [400, '400']]} p={ramp(c.t, 0, .8)} /><Area f={f} fn={g} to={now} /><Curve f={f} fn={g} to={now} /><Curve f={f} fn={t => 100 + 8 * t} to={now} color={C.zheshi} dash w={7} />
      <circle cx={fx(f, now)} cy={fy(f, g(now))} r="12" fill={C.zhusha} /><T x={fx(f, now) - 30} y={fy(f, g(now)) - 24} size={44} color={C.zhusha} anchor="end">{fmt(g(now), 0)}</T>
      <Bar x={1080} y={650} w={90} h={200} label="单利" value="260" /><Bar x={1230} y={650} w={90} h={360} color={C.zhusha} label="复利" value="466" />
      <Arrow from={[1125, 380]} to={[1262, 262]} bend={.3} p={ramp(c.t, 2, 3)} /><Formula c={c} at={.5} x={1220} y={150} size={64} tex={String.raw`\k{p}{P}(1+\k{r}{r})^{\k{n}{t}}`} parts={{ p: { at: .5, color: C.zheshi }, r: { at: 1, color: C.shiqing, to: [1430, 330], say: '每年涨几成' }, n: { at: 1.5, color: C.zhusha } }} /></g> }, 'Axes Curve Area Bar Arrow Formula'),
    shot('things', c => <g><Backdrop set="silk" /><Scale x={450} y={800} h={470} l={3} r={4} left={<Stack x={0} y={0} n={3} w={90} shadow={false} />} right={<Stack x={0} y={0} n={4} w={90} shadow={false} />} />
      <Umbrella x={960} y={420} h={330} open={ramp(c.t, .3, 1)} /><Umbrella x={1330} y={420} h={330} red open={ramp(c.t, .6, 1.3)} rot={8} />
      <Pool c={c} x={960} y={790} w={480} h={260} level={track(c.t, [[0, .2], [5, .8]])} inflow={18} outflow={8} label={<T x={0} y={0} size={40} color="#f6e6c8">水位</T>} /></g>, 'Scale Umbrella Pool'),
    shot('water', c => <Cam c={c} path={[[0, 800, 450, 1]]}><Backdrop set="river" />
      <Boat c={c} kind="ship" x={300 + c.t * 20} y={620} w={360} /><Boat c={c} kind="skiff" x={760} y={700} w={260} flip />
      <Flow c={c} d="M980 260C1100 320 1040 460 1180 520S1330 640 1300 740" p={ramp(c.t, .5, 4)} />{([[980, 260, '上游'], [1180, 520, '中游'], [1300, 740, '下游']] as const).map(([x, y, s], i) => <Spring key={s} c={c} x={x} y={y} label={s} water={ramp(c.t, .5 + i * 1.6, 1.2 + i * 1.6)} />)}</Cam>, 'Boat Flow Spring'),
    shot('more', c => { const s = { x: 1130, y: 860, h: 330, l: 100, r: 104, keen: 20 }, p = scalePans(s); return <g><Backdrop set="river" soft={1} /><Rain c={c} x={-60} w={1000} h={760} />
      <Umbrella x={250} y={850} h={400} red stand={130} /><Actor c={c} who="aman" pose="doubt" x={190} y={850} h={400} />{[0, 1, 2].map(i => { const q = (c.t * .7 + i / 3) % 1; return q < .75 ? <Drip key={i} x={470 + i * 44} y={420 + q / .75 * 420} color={i ? C.shiqing : C.zhusha} /> : <Splash key={i} x={470 + i * 44} y={850} p={(q - .75) * 4} /> })}
      <Boat c={c} kind="ship" x={470} y={330} w={420}><Actor c={c} who="husan" pose="hype" x={470 + 420 * .33} y={330 - 420 * .12} h={150} shadow={false} /></Boat><Boat c={c} kind="skiff" x={720} y={840} w={250}><Stack x={720} y={840 - 25} n={9} w={54} shadow={false} /></Boat>
      <Face c={c} who="aman" pose="proud" x={960} y={170} r={92} name="阿满" /><Face c={c} who="qianpo" pose="giggle" x={1220} y={170} r={92} ring={C.zhusha} name="钱婆婆" /><Face c={c} who="nong" pose="wait" x={1460} y={170} r={72} />
      <Scale {...s} /><T x={p.l[0]} y={p.l[1] - 16} size={44} halo>100</T><T x={p.r[0]} y={p.r[1] - 16} size={44} halo color={C.zhusha}>104</T><Actor c={c} who="qianpo" pose="weigh" x={1500} y={850} h={300} real /></g> }, 'Rain Umbrella-stand Drip Splash Boat 载人 Face Scale-keen scalePans Actor-real'),
  ],
}
export default film

import { useEffect, useMemo, useRef, useState } from 'react'
import { loadLesson } from '../content/load.ts'
import { NODE_BY_ID, NODES } from '../content/graph.ts'
import type { Question as Q } from '../content/types.ts'
import { useStore } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { Scene } from '../app/art.tsx'
import { RichText } from '../app/RichText.tsx'
import { reduced, useArrive, useTitle } from '../app/hooks.ts'
import { Question, type Outcome } from '../quiz/Question.tsx'
import { answerOf, newSeed, stemOf } from '../quiz/pick.ts'
import { markSeen } from '../quiz/seen.ts'
import './xunqi.css'

interface Card { q: Q; node: string; seed: number }
interface End { score: number; best: boolean; secs: number; right: number; total: number; streak: number; wrong: Card[] }
const shuffle = <T,>(a: T[]) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
const quick = (q: Q) => q.type === 'single' || q.type === 'judge' || q.type === 'numeric'

/** 从已通和读过的泉里抽快题；不够就从全图补简单的 */
async function deck(own: string[]): Promise<Card[]> {
  const take = async (ids: string[], easy: boolean) => (await Promise.allSettled(ids.map(loadLesson))).flatMap(r => r.status === 'fulfilled' ? r.value.questions.filter(q => quick(q) && (!easy || q.level < 3)).map(q => ({ q, node: r.value.id, seed: newSeed() })) : [])
  let all = await take(shuffle(own).slice(0, 24), false)
  if (all.length < 16) all = [...all, ...(await take(shuffle(NODES.map(n => n.id).filter(x => !own.includes(x))).slice(0, 18), true))]
  // 计算题费时间，掺得稀一些；开头几题先松快
  const nums = shuffle(all.filter(c => c.q.type === 'numeric')), rest = shuffle(all.filter(c => c.q.type !== 'numeric')), out: Card[] = []
  const warm = rest.filter(c => c.q.level === 1).slice(0, 3); out.push(...warm); const more = rest.filter(c => !warm.includes(c))
  while (more.length) { out.push(...more.splice(0, 4)); if (nums.length) out.push(nums.pop()!) }
  return out.length ? out : nums
}

export function Xunqi() {
  useTitle('汛期'); const h1 = useArrive(0), progress = useStore(s => s.progress), best = useStore(s => s.stormBest)
  const own = useMemo(() => Object.entries(progress).filter(([, p]) => p.flowingAt || p.read).map(([k]) => k), [progress])
  const [cards, setCards] = useState<Card[]>(), [end, setEnd] = useState<End>(), [busy, setBusy] = useState(false), [none, setNone] = useState(false)
  const start = async () => { setBusy(true); const d = await deck(own); setBusy(false); setEnd(undefined); if (d.length) { setCards(d); sfx.surge() } else setNone(true) }
  return <main className={`xq ${cards && !end ? 'playing' : ''}`}><h1 ref={h1} tabIndex={-1} className={cards || end ? 'sr' : 'xq-title'}>汛期</h1>
    {cards && !end ? <Game cards={cards} onEnd={e => { setEnd(e); setCards(undefined); scrollTo({ top: 0, behavior: 'instant' }) }} />
      : end ? <Result e={end} again={start} busy={busy} /> : <>
        <Scene name="hai" className="xq-bg" />
        <div className="xq-intro"><p className="xq-lead">水在涨，一刻不停。答对一题，开闸放一次水；答错，水就猛涨一截。漫过堤顶，这一汛就结束了。</p>
          <p>{own.length >= 3 ? `题从你读过和学通的 ${own.length} 眼泉里出。` : '你学过的泉还少，题会从全图里挑简单的出。'}连着答对，闸会越开越大。计算题会涨得慢些，可以直接写算式。</p>
          <p>{best ? <>最好的一次泄洪 <b className="num">{best.toLocaleString()}</b> 万方。</> : '还没有纪录。'}</p>
          {none ? <p>题库还空着，先去<a href={to.shuijing}>水经</a>里学一眼泉。</p> : <button className="btn big" disabled={busy} onClick={start}>守堤</button>}</div></>}
  </main>
}

const TOP = .15 // 堤顶在画面里的高度
function Game({ cards, onEnd }: { cards: Card[]; onEnd(e: End): void }) {
  const cv = useRef<HTMLCanvasElement>(null), front = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), scoreEl = useRef<HTMLElement>(null), warn = useRef<HTMLParagraphElement>(null)
  const [i, setI] = useState(0), [flash, setFlash] = useState<{ ok: boolean; text: string; k: number }>(), [combo, setCombo] = useState(0)
  const g = useRef({ level: 26, shown: 26, t: 0, kick: 0, hold: 0, over: false, score: 0, right: 0, total: 0, streak: 0, top: 0, wrong: [] as Card[], numeric: false, asked: 0 })
  const card = cards[i % cards.length]
  g.current.numeric = card.q.type === 'numeric'
  useEffect(() => { g.current.asked = g.current.t; root.current?.querySelector<HTMLElement>('.q-stem')?.focus({ preventScroll: true }) }, [i])

  const finish = useRef(() => {}); finish.current = () => { const s = g.current; if (s.over) return; s.over = true; sfx.collapse()
    const b = useStore.getState().stormBest; useStore.getState().setStormBest(s.score)
    setTimeout(() => onEnd({ score: s.score, best: s.score > b, secs: s.t, right: s.right, total: s.total, streak: s.top, wrong: s.wrong }), reduced() ? 200 : 1500) }

  const onDone = ({ ok, seed }: Outcome) => { const s = g.current; if (s.over) return
    s.total++; useStore.getState().recordAnswer({ qid: card.q.id, node: card.node, seed, ok }); markSeen(card.q.id, ok)
    if (ok) { s.streak++; s.top = Math.max(s.top, s.streak); s.right++
      const fast = Math.max(0, 1 - (s.t - s.asked) / 12), pour = Math.round((60 + 40 * card.q.level) * (1 + .25 * Math.min(8, s.streak - 1)) * (1 + .5 * fast) / 10) * 10
      s.score += pour; s.level = Math.max(4, s.level - 15 - Math.min(12, 2.4 * s.streak)); s.kick = 1; s.hold = .7; sfx.sluice(); sfx.right(s.streak)
      setFlash({ ok, text: `泄洪 ${pour}`, k: s.total }) }
    else { s.streak = 0; s.level = Math.min(100, s.level + 13); s.kick = 1.6; s.hold = 2.1; s.wrong.push({ ...card, seed }); sfx.surge(); sfx.wrong(); setFlash({ ok, text: '水涨了一截', k: s.total }) }
    setCombo(s.streak); setTimeout(() => { if (!g.current.over) setI(x => x + 1) }, ok ? 750 : 2100) }

  useEffect(() => { const c = cv.current!, x = c.getContext('2d')!, css = getComputedStyle(document.documentElement), col = (k: string) => css.getPropertyValue(k).trim()
    const C = { deep: col('--touqing'), mid: col('--shiqing'), lv: col('--shilv'), gold: col('--nijin'), pale: col('--yuebai-hi'), stone: col('--juan-light'), earth: col('--zheshi'), red: col('--zhusha') }
    let W = 0, H = 0, h = 0, last = performance.now(), clock = 0; const still = reduced()
    const size = () => { const d = Math.min(2, devicePixelRatio), r = c.parentElement!.getBoundingClientRect(); W = r.width; H = r.height; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0) }
    size(); const ro = new ResizeObserver(size); ro.observe(c.parentElement!)
    const drops = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .6 + Math.random() * .8])
    const yAt = (lv: number) => H * (1 - lv / 100 * (1 - TOP))
    const wave = (px: number, k: number, amp: number) => Math.sin(px * .009 * k + clock * 1.5 * k) * amp + Math.sin(px * .021 - clock * 2.1 + k) * amp * .45
    const fill = (y: number, k: number, amp: number, color: string, a: number) => { x.globalAlpha = a; x.fillStyle = color; x.beginPath(); x.moveTo(0, H); for (let p = 0; p <= W + 12; p += 12) x.lineTo(p, y + wave(p, k, amp)); x.lineTo(W, H); x.fill(); x.globalAlpha = 1 }
    const loop = (n: number) => { const dt = Math.min(.05, (n - last) / 1000), s = g.current; last = n; if (!still) clock += dt
      if (!s.over) { if (s.hold > 0) s.hold -= dt; else { s.t += dt; s.level += dt * (1.15 + s.t * .0125) * (s.numeric ? .42 : 1) } if (s.level >= 100) { s.level = 100; finish.current() } } else s.level = Math.min(128, s.level + dt * 24)
      s.shown += (s.level - s.shown) * (1 - Math.exp(-dt * (s.level < s.shown ? 3.4 : 5))); s.kick *= Math.exp(-dt * 1.9)
      const danger = Math.min(1, Math.max(0, (s.shown - 45) / 50)), y = yAt(s.shown), amp = 4 + danger * 6 + s.kick * 13, top = yAt(100)
      x.clearRect(0, 0, W, H)
      // 雨
      if (!still) { x.strokeStyle = C.pale; x.lineWidth = 1; x.globalAlpha = .1 + danger * .28; x.beginPath(); for (const d of drops) { const px = (d[0] * 1.3 * W + clock * -60) % (W * 1.1), py = ((d[1] + clock * d[2] * 1.3) % 1) * H; const q = px < 0 ? px + W * 1.1 : px; x.moveTo(q, py); x.lineTo(q - 5, py + 22 * d[2]) } x.stroke(); x.globalAlpha = 1 }
      fill(y - 10, .7, amp * 1.1, C.lv, .55); fill(y, 1, amp, C.mid, .93); fill(y + H * .16, .8, amp * .8, C.deep, .5); fill(y + H * .36, .6, amp * .6, C.deep, .6)
      // 网巾水纹：一层一层的鱼鳞弧，越深越淡
      const cell = 44; x.strokeStyle = C.gold; x.lineWidth = 1.1
      for (let r = 0; r < 9; r++) { x.globalAlpha = .62 * (1 - r / 9); x.beginPath(); const oy = y + 9 + r * 15, off = ((clock * 16 * (r % 2 ? 1 : .6)) % cell) + (r % 2 ? cell / 2 : 0)
        for (let p = -cell * 2 + off; p < W + cell; p += cell) { const a = oy + wave(p, 1, amp * (1 - r / 12)), b = oy + wave(p + cell, 1, amp * (1 - r / 12)); x.moveTo(p, a); x.quadraticCurveTo(p + cell / 2, (a + b) / 2 - 13, p + cell, b) } x.stroke() }
      x.globalAlpha = 1; x.strokeStyle = C.pale; x.lineWidth = 2.2; x.beginPath(); for (let p = 0; p <= W + 8; p += 8) x.lineTo(p, y + wave(p, 1, amp)); x.stroke()
      // 堤顶和水尺
      const sw = W < 700 ? 16 : 30; for (const sx of [0, W - sw]) { x.fillStyle = C.stone; x.globalAlpha = .9; x.fillRect(sx, top, sw, H - top); x.fillStyle = C.mid; x.globalAlpha = .62; x.fillRect(sx, Math.max(top, y), sw, H); x.globalAlpha = 1; x.fillStyle = C.earth
        for (let k = 0; k <= 20; k++) { const yy = top + (H - top) * k / 20; x.fillRect(sx ? sx : sw - (k % 5 ? 7 : 14), yy, k % 5 ? 7 : 14, 1.5) } }
      x.strokeStyle = danger > .7 ? C.red : C.stone; x.lineWidth = 3; x.setLineDash([22, 7]); x.beginPath(); x.moveTo(0, top); x.lineTo(W, top); x.stroke(); x.setLineDash([])
      if (front.current) front.current.style.transform = `translateY(${y}px)`
      if (scoreEl.current) scoreEl.current.textContent = s.score.toLocaleString()
      if (warn.current) { const m = Math.ceil(100 - s.level); warn.current.textContent = s.over ? '水漫过来了' : `离堤顶 ${m} 尺`; warn.current.classList.toggle('hot', m < 28) }
      h = requestAnimationFrame(loop) }
    h = requestAnimationFrame(loop); return () => { cancelAnimationFrame(h); ro.disconnect() } }, [])

  return <div className={`xq-game ${flash && !flash.ok ? 'hit' : ''}`} ref={root} key="game"><Scene name="hai" className="xq-bg" /><canvas ref={cv} aria-hidden="true" />
    <div className="xq-hud"><p><b ref={scoreEl} className="num">0</b><span>万方</span></p><p ref={warn} className="xq-warn num" /><p className={`xq-combo ${combo > 1 ? 'on' : ''}`}>{combo > 1 ? `连对 ${combo}` : ''}</p></div>
    <div className="xq-board" key={i}><Question q={card.q} seed={card.seed} onDone={onDone} fast heading={<p className="q-no">{NODE_BY_ID[card.node].title}</p>} /></div>
    <div className="xq-front" ref={front} aria-hidden="true" />
    {flash && <p key={`f${flash.k}`} className={`xq-flash ${flash.ok ? 'ok' : 'no'}`} role="status">{flash.text}</p>}
    <button className="btn quiet xq-quit" onClick={() => finish.current()}>不守了</button></div>
}

function Result({ e, again, busy }: { e: End; again(): void; busy: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null), best = useStore(s => s.stormBest); useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  return <div className="xq-end"><header><h2 ref={ref} tabIndex={-1}>{e.best && e.score > 0 ? '堤没守住，纪录守住了' : '水漫过了堤顶'}</h2>
    <p className="xq-score"><b className="num">{e.score.toLocaleString()}</b>万方</p>
    <p>守了 {Math.floor(e.secs / 60) ? `${Math.floor(e.secs / 60)} 分 ` : ''}{Math.floor(e.secs % 60)} 秒，{e.total} 题对了 {e.right} 题，最长连对 {e.streak} 题。{e.best && e.score > 0 ? '这是你最好的一次。' : `最好的一次是 ${best.toLocaleString()} 万方。`}</p>
    <div className="row"><button className="btn big" disabled={busy} onClick={again}>再守一次</button><a className="btn quiet" href={to.map}>回到山水</a></div></header>
    {e.wrong.length > 0 && <section className="missed"><h3>冲开口子的 {e.wrong.length} 题</h3>{e.wrong.map((c, i) => <article key={i}><p className="m-stem"><RichText>{stemOf(c.q, c.seed)}</RichText></p>{answerOf(c.q, c.seed).map((t, k) => <p key={k} className="m-ans"><RichText>{t}</RichText></p>)}<p><RichText>{c.q.explain}</RichText></p><p className="m-go">去看<a href={to.lesson(c.node)}>{NODE_BY_ID[c.node].title}</a></p></article>)}<p>这些题也放进了<a href={to.wengu}>温故</a>。</p></section>}</div>
}

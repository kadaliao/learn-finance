import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { NODE_BY_ID, RIVER_BY_ID } from '../content/graph.ts'
import type { Lesson, Question as Q } from '../content/types.ts'
import { useStore } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { Coin, MADE, Seal } from '../app/art.tsx'
import { RichText } from '../app/RichText.tsx'
import { useArrive, useLesson, useTitle, useWater } from '../app/hooks.ts'
import { ui } from '../app/ui.ts'
import { Question, type Outcome } from '../quiz/Question.tsx'
import { answerOf, linked, newSeed, pickFive, sectionFor, stemOf } from '../quiz/pick.ts'
import { markSeen } from '../quiz/seen.ts'
import './trial.css'

export function TrialPage({ id }: { id: string }) {
  const lesson = useLesson(id), n = NODE_BY_ID[id], h1 = useArrive(id), [round, setRound] = useState(0)
  useTitle(`试水：${n.title}`)
  return <main className="trial" style={{ '--rc': `var(--r-${n.river})` } as CSSProperties}>
    <h1 ref={h1} tabIndex={-1} className="tr-name">试水<a href={to.lesson(id)}>{n.title}</a></h1>
    {lesson ? lesson.questions.length ? <Run key={round} L={lesson} again={() => { setRound(r => r + 1); scrollTo({ top: 0 }) }} /> : <Empty id={id} /> : lesson === null ? <Empty id={id} /> : <div className="ls-wait" aria-busy="true" />}
  </main>
}
const Empty = ({ id }: { id: string }) => <div className="tr-empty"><p>这眼泉的题还没出好，暂时试不了水。</p><a className="btn" href={to.lesson(id)}>先看讲解</a></div>

interface Done { q: Q; seed: number; ok: boolean }

/** 水面：答对一题涨一截。水涨到第四刻，泉就通了 */
export function Tide({ level, total }: { level: number; total: number }) {
  return <div className="tide" aria-hidden="true" style={{ '--lv': level / total } as CSSProperties}><svg viewBox="0 0 1200 24" preserveAspectRatio="none"><path d="M0 12Q50 2 100 12T200 12 300 12 400 12 500 12 600 12 700 12 800 12 900 12 1000 12 1100 12 1200 12V24H0Z" /><path className="gold" d="M0 12Q50 2 100 12T200 12 300 12 400 12 500 12 600 12 700 12 800 12 900 12 1000 12 1100 12 1200 12" /></svg></div>
}

function Run({ L, again }: { L: Lesson; again(): void }) {
  const five = useMemo(() => pickFive(L.questions).map(q => ({ q, seed: newSeed() })), [L]), total = five.length, need = Math.ceil(total * .8)
  const [at, setAt] = useState(0), [log, setLog] = useState<Done[]>([]), [end, setEnd] = useState<{ first: boolean }>(), store = useStore.getState, top = useRef<HTMLDivElement>(null)
  const right = log.filter(x => x.ok).length, answered = log.length > at
  const onDone = ({ ok, seed }: Outcome) => { const q = five[at].q; setLog(l => [...l, { q, seed, ok }]); store().recordAnswer({ qid: q.id, node: L.id, seed, ok }); markSeen(q.id, ok); if (ok) sfx.right(right + 1); else sfx.wrong() }
  const next = () => { if (!answered) return
    if (at + 1 < total) { setAt(at + 1); requestAnimationFrame(() => { scrollTo({ top: 0, behavior: 'instant' }); top.current?.querySelector<HTMLElement>('.q-stem')?.focus({ preventScroll: true }) }) }
    else { const first = store().finishTrial(L.id, right, total); if (first) ui().set({ fresh: L.id, selected: L.id, route: undefined }); setEnd({ first }); scrollTo({ top: 0, behavior: 'instant' }) } }
  const nx = useRef(next); nx.current = next
  useEffect(() => { if (!answered || end) return; const f = (e: KeyboardEvent) => { if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('a,button,dialog')) { e.preventDefault(); nx.current() } }
    const h = setTimeout(() => addEventListener('keydown', f), 250); return () => { clearTimeout(h); removeEventListener('keydown', f) } }, [answered, at, end])
  if (end) return right >= need ? <Pass L={L} log={log} first={end.first} again={again} /> : <Short L={L} log={log} need={need} again={again} />
  return <div ref={top} className="tr-run"><Tide level={right} total={total} />
    <Staff log={log} total={total} need={need} at={at} />
    <Question key={five[at].q.id} q={five[at].q} seed={five[at].seed} onDone={onDone}
      heading={<p className="q-no">第 {at + 1} 题，共 {total} 题</p>}
      after={<button className="btn" onClick={next}>{at + 1 < total ? '下一题' : '看结果'}</button>} /></div>
}
/** 水尺：石壁上的五道刻痕，第四道旁边写着「通」 */
function Staff({ log, total, need, at }: { log: Done[]; total: number; need: number; at: number }) {
  const right = log.filter(x => x.ok).length
  return <div className="staff" role="img" aria-label={`答对 ${right} 题，对 ${need} 题就通`}>
    <ol>{Array.from({ length: total }, (_, i) => total - i).map(k => <li key={k} className={`${k <= right ? 'wet' : ''} ${k === need ? 'need' : ''}`}>{k === need && <b>通</b>}</li>)}</ol>
    <div className="beads">{Array.from({ length: total }, (_, i) => <i key={i} className={i < log.length ? log[i].ok ? 'ok' : 'no' : i === at ? 'now' : ''} />)}</div></div>
}

function Pass({ L, log, first, again }: { L: Lesson; log: Done[]; first: boolean; again(): void }) {
  const n = NODE_BY_ID[L.id], r = RIVER_BY_ID[n.river], ref = useRef<HTMLHeadingElement>(null), right = log.filter(x => x.ok).length
  useEffect(() => { ref.current?.focus({ preventScroll: true }); if (first) sfx.mint(); else sfx.right(5) }, [first])
  return <div className={`tr-pass ${first ? 'mint' : ''}`}><Tide level={1} total={1} />
    <div className="mint-stage"><Coin river={n.river} /><Seal text={n.title} size={104} /></div>
    <div className="tr-word"><h2 ref={ref} tabIndex={-1}>通了</h2><p>{log.length} 题对了 {right} 题。{first ? `${MADE[n.river]}「${n.title}」${r.coin}一枚，收进钱谱。` : `这枚${r.coin}早就在你的钱谱里了。`}</p>
      <div className="row"><a className="btn big" href={to.map}>回到山水</a><a className="btn quiet" href={to.qianpu}>翻开钱谱</a></div></div>
    <Missed log={log} L={L} title="没答对的那题" /><p className="tr-more"><button className="lnk" onClick={again}>再试一次</button>会换一批题。</p></div>
}

function Short({ L, log, need, again }: { L: Lesson; log: Done[]; need: number; again(): void }) {
  const right = log.filter(x => x.ok).length, ref = useRef<HTMLHeadingElement>(null), water = useWater(), n = NODE_BY_ID[L.id]
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  const dry = n.prereqs.filter(x => water[x] !== 'flowing'), named = new Set(log.filter(x => !x.ok).flatMap(x => linked(x.q)).filter(x => x !== L.id && NODE_BY_ID[x]))
  const up = [...new Set([...dry, ...named])].slice(0, 3)
  return <div className="tr-short"><Tide level={right} total={log.length} />
    <h2 ref={ref} tabIndex={-1}>还差一点</h2><p className="lead">{log.length} 题对了 {right} 题，对 {need} 题水才过得去，差 {need - right} 题。错的题放进温故了，随时能重做，做对以后隔几天还会再问。</p>
    <div className="row"><button className="btn big" onClick={again}>再试一次</button><a className="btn quiet" href={to.lesson(L.id)}>回去看讲解</a></div>
    <Missed log={log} L={L} title={`差在这 ${log.length - right} 题`} />
    {up.length > 0 && <section className="tr-up"><h3>{dry.length ? '也可能是上游的水没到' : '题里用到了上游的东西'}</h3><ul>{up.map(x => <li key={x}><a href={to.lesson(x)}>{NODE_BY_ID[x].title}</a><span><RichText links={false}>{L.upstream[x] ?? NODE_BY_ID[x].gist}</RichText></span></li>)}</ul></section>}</div>
}
function Missed({ log, L, title }: { log: Done[]; L: Lesson; title: string }) {
  const bad = log.filter(x => !x.ok); if (!bad.length) return null
  return <section className="missed"><h3>{title}</h3>{bad.map(({ q, seed }) => { const s = sectionFor(L, q)
    return <article key={q.id}><p className="m-stem"><RichText>{stemOf(q, seed)}</RichText></p>{answerOf(q, seed).map((t, i) => <p key={i} className="m-ans"><RichText>{t}</RichText></p>)}<p><RichText>{q.explain}</RichText></p>{s && <p className="m-go">回看这一节：<a href={to.lesson(L.id, s.index)}>{s.title}</a></p>}</article> })}</section>
}

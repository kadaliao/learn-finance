import { useMemo, useRef, useState } from 'react'
import { NODE_BY_ID } from '../content/graph.ts'
import { dueWrong, nextUp, useStore, type WrongItem } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { day, useArrive, useLesson, useTitle } from '../app/hooks.ts'
import { Question, type Outcome } from '../quiz/Question.tsx'
import { markSeen } from '../quiz/seen.ts'
import './wengu.css'

export function Wengu() {
  useTitle('温故'); const h1 = useArrive(0), wrong = useStore(s => s.wrong)
  const [queue, setQueue] = useState<WrongItem[]>(() => dueWrong({ wrong })), [at, setAt] = useState(0), [log, setLog] = useState<boolean[]>([])
  const cur = queue[at], left = queue.length - at
  const reload = () => { setQueue(dueWrong(useStore.getState())); setAt(0); setLog([]); scrollTo({ top: 0 }) }
  return <main className="wg"><header><h1 ref={h1} tabIndex={-1}>温故</h1>
    {cur ? <p>{log.length ? `还有 ${left} 题。` : `有 ${left} 题到了该再问一遍的时候。`}</p> : null}
    {queue.length > 0 && <div className="wg-beads" aria-hidden="true">{queue.map((_, i) => <i key={i} className={i < log.length ? log[i] ? 'ok' : 'no' : i === at ? 'now' : ''} />)}</div>}</header>
    {cur ? <One key={cur.qid + at} item={cur} onOk={ok => setLog(l => [...l, ok])} next={() => { setAt(a => a + 1); scrollTo({ top: 0 }) }} last={left === 1} /> : <Rest log={log} reload={reload} />}</main>
}
function One({ item, onOk, next, last }: { item: WrongItem; onOk(ok: boolean): void; next(): void; last: boolean }) {
  const L = useLesson(item.node), q = L?.questions.find(x => x.id === item.qid), [res, setRes] = useState<Outcome>()
  const gap = useRef(item.gap)
  if (L === undefined) return <div className="ls-wait" />
  if (!q) return <div className="wg-gone"><p>「{NODE_BY_ID[item.node].title}」的这道题已经换掉了。</p><button className="btn" onClick={() => { useStore.getState().recordAnswer({ qid: item.qid, node: item.node, seed: 0, ok: true }); onOk(true); next() }}>{last ? '收工' : '下一题'}</button></div>
  const onDone = (o: Outcome) => { setRes(o); onOk(o.ok); useStore.getState().recordAnswer({ qid: q.id, node: item.node, seed: o.seed, ok: o.ok }); markSeen(q.id, o.ok); if (o.ok) sfx.right(2); else sfx.wrong() }
  const when = !res ? '' : !res.ok ? '它会留在这里，随时可以再试。' : gap.current >= 7 ? '隔了这么久还答得对，这题可以放下了。' : `${gap.current} 天以后再问你一次。`
  return <Question q={q} seed={item.seed} onDone={onDone} heading={<p className="q-no">来自<a href={to.lesson(item.node)}>{NODE_BY_ID[item.node].title}</a>，错过 {item.times} 次</p>}
    after={<><p className="wg-when">{when}</p><button className="btn" onClick={next}>{last ? '收工' : '下一题'}</button></>} />
}
function Rest({ log, reload }: { log: boolean[]; reload(): void }) {
  const wrong = useStore(s => s.wrong), progress = useStore(s => s.progress), all = Object.values(wrong), now = Date.now(), due = all.filter(w => w.due <= now)
  const later = all.filter(w => w.due > now).sort((a, b) => a.due - b.due), next = nextUp({ progress, preview: false })
  const by = useMemo(() => { const m = new Map<string, WrongItem[]>(); later.forEach(w => { const k = when(w.due); m.set(k, [...(m.get(k) ?? []), w]) }); return [...m] }, [wrong])
  return <section className="wg-rest">
    {log.length > 0 && <p className="wg-big">{log.every(Boolean) ? `${log.length} 题都想起来了。` : `${log.length} 题想起来 ${log.filter(Boolean).length} 题。`}</p>}
    {due.length > 0 && log.length > 0 ? <><p>没对的 {due.length} 题可以趁热再来一遍。</p><button className="btn" onClick={reload}>再来一遍</button></> : null}
    {all.length === 0 ? <><p className={log.length ? '' : 'wg-big'}>{log.length ? '错题清空了。' : '这里没有积着的错题。'}</p><p>试水和汛期里答错的题会沉到这里，隔一天、隔三天各问你一次，都对了才算过去。</p>{next && <a className="btn" href={to.lesson(next)}>去学「{NODE_BY_ID[next].title}」</a>}</>
      : due.length === 0 && <><p className={log.length ? '' : 'wg-big'}>{log.length ? '' : '现在没有到期的题。'}下一次是{when(later[0].due)}。</p><ul className="wg-line">{by.map(([k, ws]) => <li key={k}><b>{k}</b><span>{ws.length} 题，{[...new Set(ws.map(w => w.node))].map((x, i) => <span key={x}>{i > 0 && '、'}<a href={to.lesson(x)}>{NODE_BY_ID[x].title}</a></span>)}</span></li>)}</ul></>}
  </section>
}
function when(t: number) {
  const a = new Date(), b = new Date(t), d = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / 864e5), hm = `${b.getHours()}:${String(b.getMinutes()).padStart(2, '0')}`
  return d <= 0 ? `今天 ${hm}` : d === 1 ? `明天 ${hm}` : d === 2 ? `后天` : day(t)
}

import { useEffect, useRef, useState } from 'react'
import { ancestors, CHILDREN, NODE_BY_ID, RIVER_BY_ID, STUDY_ORDER } from '../content/graph.ts'
import { useStore, type NodeProgress, type Water } from '../state/store.ts'
import { sfx } from '../lib/audio.ts'
import { to } from '../lib/router.ts'
import { Icon, Spring } from './art.tsx'
import { RichText } from './RichText.tsx'
import { CN, day, prefetch, useLesson } from './hooks.ts'
import { hasFilm, useFilms } from './films.ts'
import { ui, useUi } from './ui.ts'

export function waterText(w: Water, lack: number, p?: NodeProgress) {
  if (w === 'flowing') return p?.flowingAt ? `${day(p.flowingAt)}通的水。` : '全部通水时，这里是这个样子。'
  if (w === 'trickle') return p?.tries ? `有一线细流：试过 ${p.tries} 次，最好一次对了 ${Math.round(p.best * 5)} 题，对 4 题就通。` : '有一线细流：讲解读过了，还没试水。'
  if (w === 'ready') return '上游的水已经到了，现在就可以开挖。'
  return `河床还是干的，直接上游有${CN[lack] ?? lack}眼没通。硬要先学也行，会多费点力气。`
}

/** 选中一眼泉：左边一条河，从上游经过它流到下游 */
export function Card({ id, water }: { id: string; water: Record<string, Water> }) {
  const n = NODE_BY_ID[id], river = RIVER_BY_ID[n.river], lesson = useLesson(id), p = useStore(s => s.progress[id]), route = useUi(s => s.route), seen = useFilms(s => s.seen[id])
  const [tall, setTall] = useState(false), box = useRef<HTMLElement>(null), drag = useRef<number | undefined>(undefined)
  const missing = STUDY_ORDER.filter(x => ancestors(id).has(x) && water[x] !== 'flowing'), kids = CHILDREN[id]
  const pick = (x: string) => { sfx.pluck(x); ui().set({ selected: x, route: undefined }) }
  useEffect(() => { box.current?.scrollTo(0, 0); setTall(false) }, [id])
  const w = water[id], lack = n.prereqs.filter(x => water[x] !== 'flowing').length
  return <aside ref={box} className={`card ${tall ? 'tall' : ''}`} aria-label={n.title} style={{ '--rc': `var(--r-${n.river})` } as React.CSSProperties}>
    <button className="grab" aria-label={tall ? '收起一些' : '展开'} onClick={() => setTall(!tall)}
      onPointerDown={e => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerUp={e => { const d = e.clientY - (drag.current ?? e.clientY); drag.current = undefined; if (d < -30) setTall(true); else if (d > 30) { if (tall) setTall(false); else ui().set({ selected: undefined, route: undefined }) } }} />
    <button className="ib card-x" aria-label="收起信息卡" onClick={() => ui().set({ selected: undefined, route: undefined })}>{Icon.close}</button>
    <h2>{n.title}</h2>
    <p className="card-river">{river.name}，{river.field}</p>
    <p className="card-gist">{n.gist}</p>
    <div className={`card-act ${hasFilm(id) ? 'has-film' : ''}`}>{hasFilm(id) && <a className="btn" href={to.film(id)}>{seen ? '再看影片' : '看影片'}</a>}<a className={`btn ${hasFilm(id) ? 'quiet' : ''}`} href={to.lesson(id)} onPointerEnter={() => prefetch(id)}>{w === 'trickle' ? '接着读讲解' : w === 'flowing' ? '重温讲解' : '读讲解'}</a><a className="btn quiet" href={to.trial(id)}>{w === 'flowing' ? '再试一次' : '开始试水'}</a></div>
    <div className={`reach ${w}`}>
      {n.prereqs.length > 0 && <><h3 className={water[n.prereqs[0]] === 'flowing' ? 'wet' : ''}>上游</h3><ul>{n.prereqs.map(x => <li key={x} className={water[x] === 'flowing' ? 'wet' : ''}><button onClick={() => pick(x)} className={water[x]}><Spring water={water[x]} size={24} /><b>{NODE_BY_ID[x].title}</b><em>{water[x] === 'flowing' ? '已通' : '未通'}</em>
        <span>{lesson ? <RichText links={false}>{lesson.upstream[x] ?? NODE_BY_ID[x].gist}</RichText> : NODE_BY_ID[x].gist}</span></button></li>)}</ul></>}
      <div className={`here ${w === 'flowing' ? 'wet' : lack ? '' : 'come'}`}><Spring water={w} size={34} /><p>{n.prereqs.length ? '' : '这是一处源头，上面没有别的泉。'}{waterText(w, lack, p)}</p></div>
      {kids.length > 0 && <><h3 className={w === 'flowing' ? 'wet' : ''}>{w === 'flowing' ? '往下流到' : '通了以后，水会流到'}</h3><ul className="kids">{kids.map(x => <li key={x} className={w === 'flowing' ? 'wet' : ''}><button onClick={() => pick(x)} className={water[x]}><Spring water={water[x]} size={24} /><b>{NODE_BY_ID[x].title}</b></button></li>)}</ul></>}
      {!kids.length && <p className="end">水从这里直接入海，下面没有别的泉了。</p>}
    </div>
    {missing.length > 0 && <div className="lack"><p>到这里还差 <b className="num">{missing.length}</b> 眼泉，从「<button className="lnk" onClick={() => pick(missing[0])}>{NODE_BY_ID[missing[0]].title}</button>」学起。</p>
      <button className="btn quiet" aria-pressed={!!route} onClick={() => { ui().set({ route: route ? undefined : [...missing, id] }); sfx.drop() }}>{route ? '收起路线' : '在山水里标出路线'}</button>
      {route && <ol>{route.map(x => <li key={x}><button className="lnk" onClick={() => pick(x)}>{NODE_BY_ID[x].title}</button></li>)}</ol>}</div>}
  </aside>
}

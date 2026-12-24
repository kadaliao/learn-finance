import { Suspense, useEffect, useState } from 'react'
import { NODE_BY_ID, NODES, RIVER_BY_ID, RIVERS, STUDY_ORDER } from '../content/graph.ts'
import { FILM_IDS, hasFilm, useFilm, useFilms } from '../app/films.ts'
import { nextShow, Play, Reel, Still } from '../app/Film.tsx'
import { Icon, Seal } from '../app/art.tsx'
import { useArrive, useTitle } from '../app/hooks.ts'
import { go, to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'

/** 影戏：上面一块灯幕，下面八条水系的水牌，点哪块牌，幕上就亮哪一出 */
export function Yingxi() {
  useTitle('影戏'); const h1 = useArrive(0), seen = useFilms(s => s.seen), order = ['prologue', ...STUDY_ORDER].filter(hasFilm)
  const [at, setAt] = useState<string | undefined>(() => order.find(x => !seen[x]) ?? order[0]), n = order.filter(x => seen[x]).length
  const pick = (id: string) => { setAt(id); if (NODE_BY_ID[id]) sfx.pluck(id); if (scrollY > 420) scrollTo({ top: 0, behavior: 'smooth' }) }
  return <main className="yx"><div className="yx-stage">
    {at ? <a className="reel" href={to.film(at)} aria-label="开演"><Suspense fallback={<Still id={at} />}><Screen id={at} /></Suspense></a> : <div className="reel"><Still id="cover" /></div>}
    <div className="yx-now"><h1 ref={h1} tabIndex={-1}>影戏</h1><p className="yx-note">{FILM_IDS.length ? `${FILM_IDS.length} 出戏，演到关键处会停下来，等你动手。${n ? `看过 ${n} 出。` : ''}` : '戏班还在路上，过些天再来看。讲解和试水现在就能用。'}</p>
      {at && <Suspense fallback={<div style={{ height: 240 }} />}><Now id={at} seen={!!seen[at]} /></Suspense>}</div></div>
    <div className="yx-bills">{RIVERS.map(r => { const ns = NODES.filter(x => x.river === r.id); return <section key={r.id} className="yx-river"><h2>{r.name}<small>{r.field}</small></h2><ul>{ns.map(x => <li key={x.id}><button className="bill" disabled={!hasFilm(x.id)} aria-pressed={at === x.id} aria-label={`${x.title}${seen[x.id] ? '，看过' : hasFilm(x.id) ? '' : '，还没排好'}`} onClick={() => pick(x.id)}><span>{x.title}</span>{seen[x.id] && <Seal text="看过" size={34} />}</button></li>)}</ul></section> })}</div></main>
}
function Screen({ id }: { id: string }) { return <><Still film={useFilm(id)} id={id} /><span className="poster-t"><Play /></span></> }
function Now({ id, seen }: { id: string; seen: boolean }) {
  const f = useFilm(id), n = NODE_BY_ID[id]; if (!f) return <p className="log">这一出还没排好，先看别的。</p>
  return <div aria-live="polite"><h2>{f.title}</h2><p className="of">{n ? `讲的是「${n.title}」，${RIVER_BY_ID[n.river].name}` : '序片'}</p><p className="log">{f.logline}</p><div className="row"><a className="btn big" href={to.film(id)}>{seen ? '再演一遍' : '开演'}</a>{n && <a className="btn quiet" href={to.lesson(id)}>读讲解</a>}</div></div>
}

/** 影院：只有影片。演完去试水，或者接着看下一出 */
export function Theatre({ id }: { id: string }) {
  const n = NODE_BY_ID[id]; useTitle(n ? `影片：${n.title}` : '序片')
  const [auto] = useState(() => navigator.userActivation?.hasBeenActive ?? false)
  const leave = n ? to.lesson(id) : to.map
  useEffect(() => { document.documentElement.classList.add('on-map'); const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('dialog[open]')) go(leave) }; addEventListener('keydown', f); return () => { removeEventListener('keydown', f); document.documentElement.classList.remove('on-map') } }, [leave])
  return <main className="theatre"><h1 className="sr">{n?.title ?? '序片'}</h1>
    <Reel id={id} auto={auto} onJump={nextShow} />
    <div className="theatre-x"><a className="ib" href={leave} aria-label={n ? '离开影院，读讲解' : '回到山水'}>{Icon.close}</a></div></main>
}

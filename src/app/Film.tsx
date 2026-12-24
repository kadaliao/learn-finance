import { Suspense, lazy, useMemo, useState } from 'react'
import { buildPlan } from '../film/engine.ts'
import type { Film } from '../film/types.ts'
import { NODE_BY_ID } from '../content/graph.ts'
import { useStore } from '../state/store.ts'
import { go, to } from '../lib/router.ts'
import { Boundary, Scene } from './art.tsx'
import { FilmPlayer, hasFilm, useFilm, useFilms } from './films.ts'
import './film.css'

const Stage = lazy(() => import('../film/Stage.tsx').then(m => ({ default: m.Stage })))
const riverOf = (id: string) => NODE_BY_ID[id]?.river ?? 'cover'
/** 定格的一帧，用影片自己的舞台画；画不出就用水系画卷 */
export function Still({ film, id }: { film?: Film | null; id: string }) {
  const frame = useMemo(() => { if (!film) return; try { const plan = buildPlan(film), i = Math.max(0, film.beats.findIndex(b => b.id === film.poster?.beat)); return { plan, index: i, t: film.poster?.t ?? plan.beats[i].dur / 2 } } catch { return } }, [film])
  const back = <Scene name={riverOf(id)} className="still" />
  return frame ? <Boundary key={id} fallback={back}><Suspense fallback={back}><div className="still" aria-hidden="true"><Stage {...frame} reduced /></div></Suspense></Boundary> : back
}
export const Play = () => <svg className="play" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" /><path d="M32 24L58 40 32 56Z" /></svg>

const watched = (id: string) => { useFilms.getState().mark(id); if (NODE_BY_ID[id]) useStore.getState().markRead(id) }

function Inner({ id, auto, onJump, onOn }: { id: string; auto: boolean; onJump(id: string): void; onOn(): void }) {
  const film = useFilm(id), [on, setOn] = useState(auto), seen = useFilms(s => s.seen[id])
  if (!film) return <><Still id={id} /><p className="reel-bad">这部片子放不出来，先看下面的讲解。</p></>
  if (!on) return <button className="poster" onClick={() => { setOn(true); onOn() }} aria-label={`看影片：${film.title}`}><Still film={film} id={id} /><span className="poster-t"><Play /><span><b>{film.title}</b><i>{seen ? '看过了，再看一遍' : film.logline}</i></span></span></button>
  return <Boundary fallback={<p className="reel-bad">这部片子放不出来，先看讲解。</p>}><Suspense fallback={<Still film={film} id={id} />}><FilmPlayer film={film} autoPlay onEnd={() => watched(id)} onTrial={() => go(to.trial(id))} onJump={onJump} /></Suspense></Boundary>
}
/** 影片位：静止时是 16:9 的封面，点开后换成播放器，高度由播放器自己定 */
export function Reel({ id, auto = false, onJump = x => go(to.lesson(x)) }: { id: string; auto?: boolean; onJump?(id: string): void }) {
  const [on, setOn] = useState(auto)
  return <div className={`reel ${on ? 'on' : ''}`}><Suspense fallback={<Still id={id} />}><Inner id={id} auto={auto} onJump={onJump} onOn={() => setOn(true)} /></Suspense></div>
}
/** 影院里的「下一眼泉」：有影片就接着放，没有就去读讲解 */
export const nextShow = (id: string) => go(hasFilm(id) ? to.film(id) : to.lesson(id))

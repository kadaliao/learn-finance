import { Suspense, useState } from 'react'
import { NODE_BY_ID } from '../content/graph.ts'
import { useStore } from '../state/store.ts'
import { go, to } from '../lib/router.ts'
import { Boundary, Scene } from './art.tsx'
import { FilmPlayer, hasFilm, posterUrl, useCard, useFilm, useFilms } from './films.ts'
import './film.css'

const riverOf = (id: string) => NODE_BY_ID[id]?.river ?? 'cover'
/** 封面，影片自己的一帧（scripts/film-poster.mjs 预先截好）。没有就用水系画卷 */
export function Still({ id }: { id: string }) {
  const [bad, setBad] = useState<string>()
  return hasFilm(id) && bad !== id ? <img className="still" src={posterUrl(id)} alt="" onError={() => setBad(id)} /> : <Scene name={riverOf(id)} className="still" />
}
export const Play = () => <svg className="play" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" /><path d="M32 24L58 40 32 56Z" /></svg>

const watched = (id: string) => { useFilms.getState().mark(id); if (NODE_BY_ID[id]) useStore.getState().markRead(id) }

function Inner({ id, auto, onJump, onOn }: { id: string; auto: boolean; onJump(id: string): void; onOn(): void }) {
  const card = useCard(id), [on, setOn] = useState(auto), seen = useFilms(s => s.seen[id]), title = card?.title ?? NODE_BY_ID[id]?.title ?? '序片'
  if (!on) return <button className="poster" onClick={() => { setOn(true); onOn() }} aria-label={`看影片：${title}`}><Still id={id} /><span className="poster-t"><Play /><span><b>{title}</b><i>{seen ? '看过了，再看一遍' : card?.logline}</i></span></span></button>
  return <Boundary fallback={<p className="reel-bad">这部片子放不出来，先看讲解。</p>}><Suspense fallback={<Still id={id} />}><Show id={id} onJump={onJump} /></Suspense></Boundary>
}
function Show({ id, onJump }: { id: string; onJump(id: string): void }) {
  const film = useFilm(id)
  if (!film) return <><Still id={id} /><p className="reel-bad">这部片子放不出来，先看下面的讲解。</p></>
  return <FilmPlayer film={film} autoPlay onEnd={() => watched(id)} onTrial={() => go(to.trial(id))} onJump={onJump} />
}
/** 影片位：静止时是 16:9 的封面，点开后换成播放器，高度由播放器自己定 */
export function Reel({ id, auto = false, onJump = x => go(to.lesson(x)) }: { id: string; auto?: boolean; onJump?(id: string): void }) {
  const [on, setOn] = useState(auto)
  return <div className={`reel ${on ? 'on' : ''}`}><Suspense fallback={<Still id={id} />}><Inner id={id} auto={auto} onJump={onJump} onOn={() => setOn(true)} /></Suspense></div>
}
/** 影院里的「下一眼泉」：有影片就接着放，没有就去读讲解 */
export const nextShow = (id: string) => go(hasFilm(id) ? to.film(id) : to.lesson(id))

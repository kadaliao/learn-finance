import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { CHILDREN, NODE_BY_ID } from '../content/graph.ts'
import { CAST } from './cast.ts'
import { captionAt, isAsk, showVal } from './engine.ts'
import { Playhead } from './playhead.ts'
import { posterUrl } from './registry.ts'
import { lost } from './sound.ts'
import { Stage, type StageProps } from './Stage.tsx'
import type { Ask, Film } from './types.ts'
import { loadVoice } from './voice.ts'

export interface FilmPlayerProps {
  film: Film; onEnd?(): void; autoPlay?: boolean
  /** 片尾「下一眼泉」。不给就跳 #/n/<id> */ onJump?(nodeId: string): void
  /** 片尾「去试水」。不给就跳 #/n/<id>/trial */ onTrial?(): void
}
const RATES = [.75, 1, 1.25, 1.5]
const pref = { get(): { cc?: boolean; mute?: boolean; rate?: number; turn?: boolean } { try { return JSON.parse(localStorage.getItem('quanmai-film') ?? '{}') } catch { return {} } }, set(p: object) { try { localStorage.setItem('quanmai-film', JSON.stringify({ ...pref.get(), ...p })) } catch { /* 隐私模式 */ } } }
/** 竖着拿的手机：画面只有巴掌宽，小字看不清 */
const upright = () => matchMedia('(orientation: portrait) and (pointer: coarse)').matches
const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const useReduced = () => useSyncExternalStore(f => { const m = matchMedia('(prefers-reduced-motion: reduce)'); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia('(prefers-reduced-motion: reduce)').matches)

export default function FilmPlayer({ film, onEnd, autoPlay, onJump, onTrial }: FilmPlayerProps) {
  const root = useRef<HTMLDivElement>(null), end = useRef(onEnd); end.current = onEnd
  const [ph, setPh] = useState<Playhead>(), [cc, setCc] = useState(() => pref.get().cc ?? true), [mute, setMute] = useState(() => pref.get().mute ?? false), [full, setFull] = useState(false), [turn, setTurn] = useState(false), [hint, setHint] = useState(() => !pref.get().turn && upright() && innerWidth < 620)
  const reduced = useReduced(), [bad, setBad] = useState<string>()
  useEffect(() => {
    const p = new Playhead(film, () => end.current?.()); p.rate = pref.get().rate ?? 1; p.sound.setMuted(pref.get().mute ?? false); setPh(p)
    let live = true; if (import.meta.env.DEV) (window as unknown as { __ph: Playhead }).__ph = p
    setBad(undefined); const miss = (m: string) => setBad(b => b ?? (import.meta.env.DEV ? m : '有几句配音没有取到，字幕照常。')); lost.add(miss)
    void loadVoice(film.id).then(v => { if (!live) return; setBad(v.bad); p.setVoice(v.voice); if (autoPlay) p.play() })
    const hide = () => { if (document.hidden && p.playing) p.pause() }; document.addEventListener('visibilitychange', hide)
    return () => { live = false; lost.delete(miss); document.removeEventListener('visibilitychange', hide); p.destroy() }
  }, [film, autoPlay])
  useEffect(() => { ph?.sound.setMuted(mute); pref.set({ mute }) }, [ph, mute])
  useEffect(() => pref.set({ cc }), [cc])
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setFull(false) }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const toggleFull = useCallback(() => setFull(on => {
    const el = root.current as (HTMLDivElement & { requestFullscreen?: () => Promise<void> }) | null
    if (on) { if (document.fullscreenElement) void document.exitFullscreen(); setTurn(false); return false }
    // 竖着拿的手机：能锁横屏就锁；锁不了（iPhone 没有这些接口）就把画面自己转 90 度铺满。手机真横过来时样式里会自动转正。
    // 这时全屏的是整个页面：浏览器不许给全屏的那个元素加旋转
    const lie = upright(), lock = () => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> } | undefined)?.lock?.('landscape')
    void (async () => { try { await (lie ? document.documentElement : el)?.requestFullscreen?.() } catch { /* 靠 .full 铺满视口 */ } if (!lie) return; try { const l = lock(); if (!l) throw 0; await l } catch { setTurn(true) } })()
    return true
  }), [])
  const seen = !!ph && hint; useEffect(() => { if (seen) pref.set({ turn: true }) }, [seen])
  if (!ph) return <div className="film"><div className="film-view"><First id={film.id} /></div></div>

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const el = e.target as HTMLElement, range = el instanceof HTMLInputElement, a = ph.waiting ? ph.ask : undefined, k = e.key
    if (k === ' ' && !(el instanceof HTMLButtonElement && el.closest('.film-ask'))) ph.toggle()
    else if (k === 'ArrowLeft' && !range) ph.seek(ph.time - 5)
    else if (k === 'ArrowRight' && !range) ph.seek(ph.time + 5)
    else if (a?.kind === 'choose' && a.options[+k - 1]) ph.pick(a.options[+k - 1].id)
    else if (k === 'Enter' && a && a.kind !== 'choose' && !(el instanceof HTMLButtonElement)) ph.pick(ph.shown ?? a.start)
    else if (k === 'Enter' && !ph.started) ph.play()
    else if (k === 'f') toggleFull()
    else if (k === 'c') setCc(x => !x)
    else if (k === 'm') setMute(x => !x)
    else if (k === 'Escape' && full) { if (document.fullscreenElement) void document.exitFullscreen(); setFull(false) }
    else return
    e.preventDefault(); e.stopPropagation()
  }
  return <div ref={root} className={`film${full ? ' full' : ''}${full && turn ? ' turn' : ''}`} tabIndex={0} role="group" aria-label={`影片：${film.title}`} onKeyDown={key}>
    <Screen ph={ph} cc={cc} reduced={reduced} onStart={() => { ph.play(); root.current?.focus({ preventScroll: true }) }} onJump={onJump} onTrial={onTrial} />
    {bad && <p className="film-bad" role="alert"><span>{bad}</span><button aria-label="关掉提示" onClick={() => setBad(undefined)}><Icon n="close" /></button></p>}
    {hint && !full && <p className="film-turn"><Icon n="turn" /><span>横过来看更清楚</span><button className="go" onClick={() => { setHint(false); toggleFull() }}>横屏铺满</button><button aria-label="关掉提示" onClick={() => setHint(false)}><Icon n="close" /></button></p>}
    <Bar ph={ph} cc={cc} setCc={setCc} mute={mute} setMute={setMute} full={full} toggleFull={toggleFull} />
  </div>
}
/** 画还没到时先放封面 */
const First = ({ id }: { id: string }) => <div className="film-stage"><img className="film-first" src={posterUrl(id)} alt="" onError={e => { e.currentTarget.hidden = true }} /></div>
const useTick = (ph: Playhead) => useSyncExternalStore(ph.subscribe, ph.version)

function Screen({ ph, cc, reduced, onStart, onJump, onTrial }: { ph: Playhead; cc: boolean; reduced: boolean; onStart(): void } & Pick<FilmPlayerProps, 'onJump' | 'onTrial'>) {
  useTick(ph)
  const film = ph.film, poster = !ph.started ? posterAt(ph) : undefined, index = poster?.index ?? ph.index, t = poster?.t ?? ph.t, cap = !poster && ph.pictured && !ph.waiting && !ph.ended ? captionAt(ph.beat, ph.t) : undefined
  const next = (film.id === 'prologue' ? ['money'] : CHILDREN[film.id] ?? []).slice(0, 2), jump = (id: string) => onJump ? onJump(id) : void (location.hash = `#/n/${id}`)
  // 图没到齐时留着上一帧；一帧都还没有就先放封面
  const good = useRef<StageProps>(undefined), box = useRef<HTMLDivElement>(null), show = ph.pictured ? { plan: ph.plan, index, t, live: poster ? undefined : ph.shown, picked: ph.picked } : good.current
  useLayoutEffect(() => { if (ph.pictured && show && box.current && ph.settled(box.current)) good.current = show })
  const slow = !ph.pictured && ph.started, waiting = ph.waiting && ph.pictured
  return <div className="film-view" data-wait={slow ? '' : undefined}>
    <div className="film-hit" ref={box} onClick={() => ph.started && !ph.ended && !ph.waiting ? ph.toggle() : undefined}>
      {show ? <Stage {...show} reduced={reduced} /> : <First id={film.id} />}
      {slow && <p className="film-load">画还在路上</p>}
    </div>
    {poster && <button className="film-poster" onClick={onStart}><span className="film-title">{film.title}</span><span className="film-log">{film.logline}</span><span className="film-go"><Icon n="play" />开演<small>{mm(ph.plan.total)}</small></span></button>}
    <div className={`film-desk${waiting ? ' ask' : ''}`} aria-live="polite">
      {cap && cc && <p className="film-cap">{CAST[cap.who].name && <b style={{ '--who': CAST[cap.who].color } as CSSProperties}>{CAST[cap.who].name}</b>}<span>{cap.text}</span></p>}
      {!poster && waiting && ph.ask && <AskPanel key={ph.ask.id} ph={ph} ask={ph.ask} />}
    </div>
    {ph.ended && <div className="film-end"><p>{film.title}</p><div>
      <button onClick={() => ph.play()}>再看一遍</button>
      {film.id !== 'prologue' && <button className="main" onClick={() => onTrial ? onTrial() : void (location.hash = `#/n/${film.id}/trial`)}>去试水</button>}
      {next.map(id => <button key={id} className={film.id === 'prologue' ? 'main' : ''} onClick={() => jump(id)}><small>{film.id === 'prologue' ? '第一眼泉' : '下一眼泉'}</small>{NODE_BY_ID[id]?.title}</button>)}
    </div></div>}
  </div>
}
function posterAt(ph: Playhead) { const p = ph.film.poster, i = ph.cover; return { index: i, t: p?.t ?? ph.plan.beats[0].dur / 2 } }

/** 互动点的操作台：选签、拨杆、猜数 */
export function AskPanel({ ph, ask, count }: { ph: Pick<Playhead, 'shown' | 'picked' | 'setLive' | 'pick'>; ask: Ask; /** 导出视频时的倒数 */ count?: number }) {
  const v = ph.shown, done = ph.picked >= 0, range = useRef<HTMLInputElement>(null)
  useEffect(() => { range.current?.focus({ preventScroll: true }) }, [])
  return <div className={`film-ask ${ask.kind}${done ? ' done' : ''}`}>
    <p className="film-q">{ask.prompt}</p>
    {ask.kind === 'choose' ? <div className="film-opts" onPointerLeave={() => !done && ph.setLive(undefined)}>{ask.options.map((o, i) => <button key={o.id} disabled={done} aria-pressed={v === o.id} className={v === o.id ? 'on' : ''}
      onPointerEnter={e => e.pointerType === 'mouse' && !done && ph.setLive(o.id)} onFocus={e => e.currentTarget.matches(':focus-visible') && !done && ph.setLive(o.id)} onClick={() => ph.pick(o.id)}><kbd>{i + 1}</kbd>{o.text}</button>)}</div>
      : <div className="film-dial"><output>{showVal(ask, v ?? ask.start)}</output>
        <input ref={range} type="range" min={ask.min} max={ask.max} step={ask.step} value={Number(v ?? ask.start)} disabled={done} aria-label={ask.prompt} aria-valuetext={showVal(ask, v ?? ask.start)} style={{ '--p': (Number(v ?? ask.start) - ask.min) / (ask.max - ask.min) } as CSSProperties} onChange={e => ph.setLive(+e.target.value)} />
        <button className="film-ok" disabled={done} onClick={() => ph.pick(Number(v ?? ask.start))}>{ask.kind === 'guess' ? '就猜这个' : '就这样'}</button></div>}
    {count !== undefined && <span className="film-count" aria-hidden>{count}</span>}
  </div>
}

function Bar({ ph, cc, setCc, mute, setMute, full, toggleFull }: { ph: Playhead; cc: boolean; setCc(f: (x: boolean) => boolean): void; mute: boolean; setMute(f: (x: boolean) => boolean): void; full: boolean; toggleFull(): void }) {
  useTick(ph)
  const line = useRef<HTMLDivElement>(null), drag = useRef(false), was = useRef(false), total = ph.plan.total, p = ph.started ? ph.time / total : 0
  const go = (e: PointerEvent) => { const r = line.current!.getBoundingClientRect(), lie = r.height > r.width; ph.seek(Math.max(0, Math.min(1, lie ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width)) * total) }
  const asks = useMemo(() => ph.plan.beats.filter(b => isAsk(b.beat)), [ph.plan])
  return <div className="film-bar">
    <button onClick={() => ph.toggle()} aria-label={ph.playing ? '停' : '放'}><Icon n={ph.playing ? 'pause' : 'play'} /></button>
    <div className="film-line" ref={line} role="slider" tabIndex={0} aria-label="进度" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(ph.started ? ph.time : 0)} aria-valuetext={`${mm(ph.started ? ph.time : 0)}，共 ${mm(total)}`}
      onPointerDown={e => { if ((e.target as HTMLElement).closest('.film-mark')) return; drag.current = true; was.current = ph.playing; ph.pause(); e.currentTarget.setPointerCapture(e.pointerId); go(e) }} onPointerMove={e => drag.current && go(e)}
      onPointerUp={() => { if (!drag.current) return; drag.current = false; if (was.current) ph.play() }} onPointerCancel={() => { drag.current = false }}>
      <i style={{ width: `${p * 100}%` }} />
      {asks.map((b, i) => { const a = b.beat as Ask, val = ph.picks[a.id]; return <button key={a.id} className={`film-mark${val !== undefined ? ' on' : ''}`} style={{ left: `${(b.start + b.dur) / total * 100}%` }} title={val === undefined ? a.prompt : `${a.prompt}（选了 ${showVal(a, val)}，点这里重选）`} aria-label={`第 ${i + 1} 个互动点：${a.prompt}`} onClick={() => { ph.goto(b.index); if (!ph.playing) ph.play() }} /> })}
      <b style={{ left: `${p * 100}%` }} />
    </div>
    <time>{mm(ph.started ? ph.time : 0)} / {mm(total)}</time>
    <button className={cc ? 'on' : ''} aria-pressed={cc} aria-label="字幕" onClick={() => setCc(x => !x)}>字</button>
    <button aria-label={`倍速，现在 ${ph.rate} 倍`} onClick={() => { const r = RATES[(RATES.indexOf(ph.rate) + 1) % RATES.length]; ph.setRate(r); pref.set({ rate: r }) }}>{ph.rate}×</button>
    <button aria-pressed={mute} aria-label={mute ? '出声' : '静音'} onClick={() => setMute(x => !x)}><Icon n={mute ? 'mute' : 'sound'} /></button>
    <button aria-label={full ? '退出全屏' : '全屏'} onClick={toggleFull}><Icon n={full ? 'small' : 'full'} /></button>
  </div>
}
const PATHS = { play: 'M7 4.5v15l12.5-7.5z', pause: 'M7 5h3.6v14H7zM13.6 5h3.6v14h-3.6z', sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15 9q2.4 3 0 6M17.6 6.4q4.6 5.6 0 11.2', mute: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9.5l5 5m0-5l-5 5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', turn: 'M8 3h8v12H8zM4 12v6q0 3 3 3h4m0 0l-2.4-2.4M11 21l-2.4 2.4', close: 'M6 6l12 12M18 6L6 18', small: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' }
const Icon = ({ n }: { n: keyof typeof PATHS }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill={n === 'play' || n === 'pause' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={PATHS[n]} /></svg>

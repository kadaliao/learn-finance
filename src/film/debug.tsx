// film.html：调试、故事板、导出都走这里。
//   ?id=compound                 播放器（&auto 自动开演）
//   ?id=compound&beat=3&t=2.5    定格到某一拍（beat 可以是序号或 id）第几秒；t 可写成 50%
//   &vars=ask1:580,ask2:up       指定选择
//   ?id=compound&board=1         故事板；&beat=3&n=12 是某一拍的连续帧
//   ?id=compound&render=1        导出用：window.__film.seek(秒) 逐帧定格
import { StrictMode, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import '@free-fonts/zhuque-fangsong/zhuque-fangsong.css'
import '@fontsource-variable/noto-sans-sc'
import '../styles/tokens.css'
import FilmPlayer, { AskPanel } from './FilmPlayer.tsx'
import { CAST } from './cast.ts'
import { ASK_HOLD, PICKED, buildPlan, captionAt, isAsk, type Plan } from './engine.ts'
import { FILM_IDS, loadFilm } from './registry.ts'
import { Stage } from './Stage.tsx'
import { auditText } from './audit.ts'
import type { Vars, VoiceManifest } from './types.ts'

const q = new URLSearchParams(location.search), id = q.get('id')
const root = createRoot(document.getElementById('root')!)

/** 一帧完整的画面：舞台 + 字幕 + 互动点。waited 是互动点停下后的秒数 */
function Still({ plan, index, t, waited = -1, hold = ASK_HOLD, reduced }: { plan: Plan; index: number; t: number; waited?: number; hold?: number; reduced?: boolean }) {
  const b = plan.beats[index], a = isAsk(b.beat) ? b.beat : undefined, cap = waited < 0 ? captionAt(b, t) : undefined
  let live: number | string | undefined, picked = -1
  if (a && waited >= 0) { // 自动演示：先停在起点，再拨到 auto，再按下
    const k = Math.max(0, Math.min(1, (waited / hold - .3) / .5)), e = k * k * (3 - 2 * k)
    live = a.kind === 'choose' ? (k > .5 ? a.auto : '') : Math.round((a.start + (a.auto - a.start) * e - a.min) / a.step) * a.step + a.min
    if (waited >= hold) { live = a.auto; picked = waited - hold }
  } else if (a) live = a.kind === 'choose' ? '' : a.start
  return <div className="film film-still"><Stage plan={plan} index={index} t={t + Math.max(0, waited)} live={live} picked={picked} reduced={reduced} />
    <div className={`film-desk${a && waited >= 0 ? ' ask' : ''}`}>
      {cap && <p className="film-cap">{CAST[cap.who].name && <b style={{ '--who': CAST[cap.who].color } as CSSProperties}>{CAST[cap.who].name}</b>}<span>{cap.text}</span></p>}
      {a && waited >= 0 && <AskPanel ph={{ shown: live, picked, setLive() {}, pick() {} }} ask={a} count={picked < 0 ? Math.max(1, Math.ceil(hold - waited)) : undefined} />}
    </div></div>
}
const pics = new Map<string, Promise<unknown>>()
const pic = (u: string) => { let p = pics.get(u); if (!p) { const im = new Image(); im.src = u; pics.set(u, p = im.decode().then(() => im, () => { console.error('图片没有加载：' + u) })) } return p }
async function settle() { await document.fonts.ready; await Promise.all([...document.querySelectorAll('image')].map(i => pic(i.getAttribute('href')!))) }
const tick = () => new Promise(r => requestAnimationFrame(r))

async function main() {
  if (!id) return root.render(<ul style={{ color: '#f1e5c6', font: '18px/2 sans-serif' }}>{FILM_IDS.map(x => <li key={x}><a style={{ color: '#d8ae56' }} href={`?id=${x}`}>{x}</a>　<a style={{ color: '#a9cdb8' }} href={`?id=${x}&board=1`}>故事板</a></li>)}</ul>)
  const film = id === '_kit' ? (await import('./films/_kit.tsx')).default : await loadFilm(id), vars: Vars = Object.fromEntries((q.get('vars') ?? '').split(',').filter(Boolean).map(s => { const [k, v] = s.split(':'); return [k, isNaN(+v) ? v : +v] }))
  const voice: VoiceManifest = await fetch(`${import.meta.env.BASE_URL}film/${id}/voice.json`).then(r => r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : {}).catch(() => ({}))
  const plan = buildPlan(film, vars, voice), beatQ = q.get('beat'), bi = beatQ === null ? 0 : isNaN(+beatQ) ? plan.beats.findIndex(b => b.beat.id === beatQ) : +beatQ
  const reduced = q.has('reduced'), frame = async (n: ReactNode) => { flushSync(() => root.render(n)); await settle(); await tick(); await tick(); document.body.dataset.ready = '1' }

  if (q.has('audit')) { // 给 film-check.ts：换一组选择，从头到尾隔一会儿看一帧，记下有毛病的字
    const w = window as unknown as { __audit: unknown }
    w.__audit = async (picks: Vars, step: number, only: number[] | null) => { const pl = buildPlan(film, picks, voice), out: object[] = []
      for (const [i, b] of pl.beats.entries()) { if (only && !only.includes(i)) continue
        const a = isAsk(b.beat) ? b.beat : undefined, fs: { t: number; live?: number | string; wait?: boolean }[] = []
        for (let t = .9; t < b.dur - .2; t += step) fs.push({ t }); fs.push({ t: b.dur - .15 })
        if (a) for (const live of a.kind === 'choose' ? ['', ...a.options.map(o => o.id)] : [...new Set([a.min, a.start, a.auto, picks[a.id] ?? a.auto, a.max])]) fs.push({ t: b.dur, live, wait: true })
        for (const [k, f] of fs.entries()) { flushSync(() => root.render(f.wait ? <div className="film film-still"><Stage plan={pl} index={i} t={b.dur + 1} live={f.live} /><div className="film-desk ask"><AskPanel key={i} ph={{ shown: f.live, picked: -1, setLive() {}, pick() {} }} ask={a!} /></div></div> : <Still plan={pl} index={i} t={f.t} />)); await settle()
          for (const h of await auditText(document)) out.push({ ...h, beat: b.beat.id, i, k, last: k === fs.length - 1 || !!f.wait, t: +f.t.toFixed(2), live: f.wait ? String(f.live) : undefined }) } }
      return out }
    root.render(<Still plan={plan} index={0} t={0} />); await tick(); await settle(); document.body.dataset.ready = '1'; return
  }
  if (q.has('render')) {
    // 成片时间轴：互动点后面插入 hold + 反馈
    const hold = +(q.get('hold') ?? ASK_HOLD), segs = plan.beats.map(b => ({ b, dur: b.dur + (isAsk(b.beat) ? hold + PICKED : 0) })), starts: number[] = []
    let T = 0; for (const s of segs) { starts.push(T); T += s.dur }
    const draw = (at: number) => { const i = Math.max(0, starts.findLastIndex(s => s <= at + 1e-6)), t = Math.min(at - starts[i], segs[i].dur), b = plan.beats[i]; flushSync(() => root.render(<Still plan={plan} index={i} t={Math.min(t, b.dur)} waited={isAsk(b.beat) && t >= b.dur ? t - b.dur : -1} hold={hold} />)) }
    ;(window as unknown as { __film: unknown }).__film = {
      total: T, music: film.music ?? 'yuan', title: film.title,
      audio: segs.flatMap((s, i) => s.b.lines.map(l => ({ file: l.file, at: starts[i] + l.at, dur: l.dur }))),
      cues: segs.flatMap((s, i) => [...s.b.cues.map(c => ({ ...c, at: starts[i] + c.at })), ...(isAsk(s.b.beat) ? [{ sfx: 'drop', gain: .5, at: starts[i] + s.b.dur }, { sfx: 'pluck', gain: .7, at: starts[i] + s.b.dur + hold }] : [])]),
      async seek(at: number) { draw(at); await settle() },
    }
    draw(0); await settle(); document.body.dataset.ready = '1'; return
  }
  if (q.has('board') || q.has('cells')) {
    const n = +(q.get('cells') || q.get('n') || (beatQ === null ? 1 : 9)), cells: { i: number; t: number; w: number }[] = []
    plan.beats.forEach((b, i) => { if (beatQ !== null && i !== bi) return; const ask = isAsk(b.beat), full = b.dur + (ask && beatQ !== null ? 4 : 0)
      for (let k = 0; k < n; k++) { const t = full * (n === 1 ? .55 : (k + .5) / n); cells.push(ask && n === 1 ? { i, t: b.dur, w: 2.9 } : { i, t: Math.min(t, b.dur), w: ask && t >= b.dur ? t - b.dur : -1 }) } })
    if (q.has('cells')) { // 给 film-check.ts 一格一格截图
      const w = window as unknown as { __cells: unknown; __cell: unknown }
      w.__cells = cells.map(c => { const b = plan.beats[c.i]; return { label: `${c.i} ${b.beat.id}  ${b.beat.kind}  ${b.dur.toFixed(1)}s  t=${(c.t + Math.max(0, c.w)).toFixed(1)}  从 ${b.start.toFixed(0)}s`, lines: n === 1 ? b.lines.map(l => `${CAST[l.line.who].name || '旁白'}：${l.line.text}`) : [] } })
      w.__cell = async (k: number) => { const c = cells[k]; flushSync(() => root.render(<Still key={k} plan={plan} index={c.i} t={c.t} waited={c.w} reduced={reduced} />)); await settle(); await tick() }
      await (w.__cell as (k: number) => Promise<void>)(0); document.body.dataset.ready = '1'; return
    }
    return frame(<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, padding: 10, color: '#f1e5c6', font: '15px/1.45 var(--font-body)' }}>{cells.map((c, k) => { const b = plan.beats[c.i]; return <div key={k}><div style={{ containerType: 'inline-size' }}><Still plan={plan} index={c.i} t={c.t} waited={c.w} reduced={reduced} /></div>
      <div style={{ padding: '5px 2px 8px' }}><b style={{ color: '#d8ae56' }}>{c.i} {b.beat.id}</b>　{b.beat.kind}　{b.dur.toFixed(1)}s　t={(c.t + Math.max(0, c.w)).toFixed(1)}　从 {b.start.toFixed(0)}s　{b.beat.enter ?? ''}{n === 1 && b.lines.map((l, j) => <div key={j}><span style={{ color: CAST[l.line.who].color }}>{CAST[l.line.who].name || '旁白'}</span>：{l.line.text}</div>)}</div></div> })}</div>)
  }
  if (beatQ !== null || q.has('t')) {
    const b = plan.beats[bi], s = q.get('t') ?? '50%', t = s.endsWith('%') ? b.dur * +s.slice(0, -1) / 100 : +s
    return frame(<Still plan={plan} index={bi} t={Math.min(t, b.dur)} waited={isAsk(b.beat) && t >= b.dur ? t - b.dur : -1} reduced={reduced} />)
  }
  root.render(<StrictMode><Player film={film} /></StrictMode>)
}
function Player({ film }: { film: Awaited<ReturnType<typeof loadFilm>> }) {
  const [log, set] = useState(''); useEffect(() => { document.title = film.title }, [film])
  return <><FilmPlayer film={film} onEnd={() => set('演完了')} autoPlay={q.has('auto')} /><p id="log" style={{ color: '#d8ae56', margin: 8 }}>{log}</p></>
}
void main()

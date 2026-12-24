import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CHILDREN, NODE_BY_ID, RIVER_BY_ID, type KNode } from '../content/graph.ts'
import type { Block, Lesson } from '../content/types.ts'
import { labFor } from '../labs/registry.ts'
import { useStore } from '../state/store.ts'
import { restoreY, to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { Boundary, Scene, Seal } from '../app/art.tsx'
import { RichText, Tex } from '../app/RichText.tsx'
import { prefetch, reduced, useArrive, useLesson, useTitle, useWater } from '../app/hooks.ts'
import { waterText } from '../app/Card.tsx'
import { hasFilm } from '../app/films.ts'
import { Reel } from '../app/Film.tsx'
import { Waters } from './Waters.tsx'
import './lesson.css'

export function LessonPage({ id, section }: { id: string; section?: number }) {
  const n = NODE_BY_ID[id], lesson = useLesson(id), h1 = useArrive(id), water = useWater()
  useTitle(n.title)
  useEffect(() => { [...n.prereqs, ...CHILDREN[id]].forEach(prefetch) }, [id, n])
  return <main className="lesson" style={{ '--rc': `var(--r-${n.river})` } as CSSProperties}>
    <Banner n={n} h1={h1} />
    {lesson ? <Body key={id} n={n} L={lesson} section={section} water={water} /> : lesson === null ? <Unwritten n={n} water={water} /> : <div className="ls-wait" aria-busy="true" />}
  </main>
}

/** 竖排题签：太长就分两行，尽量断在「与」「和」后面 */
function titleCols(t: string): string[] {
  const c = [...t]; if (c.length <= 7) return [t]
  const cost = (i: number) => Math.abs(i - c.length / 2 - .5) - (/[与和–]/.test(c[i - 1]) ? 3 : 0); let k = 2
  for (let i = 2; i < c.length - 1; i++) if (cost(i) < cost(k)) k = i
  return [c.slice(0, k).join(''), c.slice(k).join('')]
}

export function Banner({ n, h1 }: { n: KNode; h1?: React.Ref<HTMLHeadingElement> }) {
  const r = RIVER_BY_ID[n.river], cols = titleCols(n.title)
  return <div className={`banner ${hasFilm(n.id) ? 'short' : ''}`}><Scene name={n.river} className="unroll" />
    <div className="label ls-label" style={{ '--n': Math.max(...cols.map(c => c.length)) } as CSSProperties}><h1 ref={h1} tabIndex={-1}><span>{cols[0]}{cols[1] && <><br />{cols[1]}</>}</span></h1></div>
    <Seal text={r.name} size={46} className="ls-seal" /><span className="sr">{r.name}，{r.field}</span></div>
}

/** 内容还没写好的泉：图谱知道多少就说多少 */
function Unwritten({ n, water }: { n: KNode; water: ReturnType<typeof useWater> }) {
  return <div className="ls-empty"><p className="ls-essence">{n.gist}</p><p>这眼泉的讲解还没写好。它在水系里的位置已经定了，可以先从上下游的泉学起。</p>
    {n.prereqs.length > 0 && <><h2>上游</h2><Waters self={n.id} dir="in" water={water} streams={n.prereqs.map(x => ({ id: x, text: NODE_BY_ID[x].gist }))} /></>}
    {CHILDREN[n.id].length > 0 && <><h2>往下流到</h2><Waters self={n.id} dir="out" water={water} streams={CHILDREN[n.id].map(x => ({ id: x, text: NODE_BY_ID[x].gist }))} /></>}
    <a className="btn" href={to.map}>回到山水</a></div>
}

function Blocks({ blocks, heads }: { blocks: Block[]; heads(i: number): string }) {
  let k = -1
  return <>{blocks.map((b, i) => {
    switch (b.kind) {
      case 'h': return <h2 key={i} id={heads(++k)} tabIndex={-1}>{b.text}</h2>
      case 'p': return <p key={i}><RichText>{b.text}</RichText></p>
      case 'list': { const L = b.ordered ? 'ol' : 'ul'; return <L key={i} className="ls-list">{b.items.map((t, j) => <li key={j}><RichText>{t}</RichText></li>)}</L> }
      case 'formula': return <figure key={i} className="formula"><Tex tex={b.tex} display />{b.legend && <dl>{b.legend.map((l, j) => <div key={j}><dt><Tex tex={l.sym} /></dt><dd><RichText>{l.mean}</RichText></dd></div>)}</dl>}{b.caption && <figcaption><RichText>{b.caption}</RichText></figcaption>}</figure>
      case 'table': return <figure key={i} className="ls-table"><div tabIndex={0} role="region" aria-label="表格，可以左右滚动"><table><thead><tr>{b.head.map((t, j) => <th key={j}><RichText>{t}</RichText></th>)}</tr></thead><tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((t, c) => <td key={c} className={c && /^[-−+¥\d$]/.test(t) ? 'num' : ''}><RichText>{t}</RichText></td>)}</tr>)}</tbody></table></div>{b.caption && <figcaption><RichText>{b.caption}</RichText></figcaption>}</figure>
      case 'note': return <aside key={i} className="ls-note"><h3>{b.title}</h3><p><RichText>{b.text}</RichText></p></aside>
    }
  })}</>
}

function Body({ n, L, section, water }: { n: KNode; L: Lesson; section?: number; water: ReturnType<typeof useWater> }) {
  const Lab = labFor(n.id), film = hasFilm(n.id), kids = CHILDREN[n.id], end = useRef<HTMLDivElement>(null), art = useRef<HTMLElement>(null)
  const hid = (i: number) => `s${i}`, w = water[n.id], prog = useStore(s => s.progress[n.id])
  const toc = useMemo(() => [
    ...(n.prereqs.length ? [{ id: 'up', text: '上游带来的水' }] : []), ...L.body.filter(b => b.kind === 'h').map((b, i) => ({ id: hid(i), text: b.text })),
    ...(Lab ? [{ id: 'lab', text: '动手拨一拨' }] : []), { id: 'eg', text: L.example.title }, { id: 'myth', text: '容易想岔的地方' }, { id: 'story', text: L.story.title }, { id: 'keep', text: '带走三句话' }], [L, n, Lab])
  // 读到末尾才算读过
  useEffect(() => { const el = end.current!; const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && scrollY > 200) { useStore.getState().markRead(n.id); o.disconnect() } }, { threshold: .4 }); o.observe(el); return () => o.disconnect() }, [n.id])
  useLayoutEffect(() => { if (restoreY !== undefined) scrollTo({ top: restoreY, behavior: 'instant' }); else if (section !== undefined && !Number.isNaN(section)) document.getElementById(hid(section))?.scrollIntoView({ behavior: 'instant' }) }, [section])
  return <>{film && <div className="ls-open"><div><p className="ls-hook"><RichText>{L.hook}</RichText></p><p className="ls-or">影片和下面的讲解说的是同一件事，挑一样就行。</p></div><Reel key={n.id} id={n.id} /></div>}
  <div className="ls-grid">
    <RiverNav toc={toc} article={art} />
    <article ref={art} className="ls-main">
      {!film && <p className="ls-hook"><RichText>{L.hook}</RichText></p>}
      <p className="ls-essence"><RichText>{L.essence}</RichText></p>
      {n.prereqs.length > 0 && <section className="ls-up" aria-labelledby="up"><h2 id="up" tabIndex={-1}>上游带来的水</h2><Waters self={n.id} dir="in" water={water} streams={n.prereqs.map(x => ({ id: x, text: L.upstream[x] ?? NODE_BY_ID[x].gist }))} /></section>}
      <div className="prose"><Blocks blocks={L.body} heads={hid} /></div>
      {Lab && <section className="ls-lab" aria-labelledby="lab"><h2 id="lab" tabIndex={-1}>动手拨一拨</h2><Boundary fallback={<p>这个机关卡住了，不影响读讲解和试水。刷新一次多半能好。</p>}><Suspense fallback={<div className="lab-wait" aria-busy="true" />}><Lab /></Suspense></Boundary></section>}
      <Example L={L} />
      <section className="ls-myth" aria-labelledby="myth"><h2 id="myth" tabIndex={-1}>容易想岔的地方</h2>{L.pitfalls.map((p, i) => <div key={i}><p className="myth"><RichText>{p.myth}</RichText></p><p><RichText>{p.truth}</RichText></p></div>)}</section>
      <section className="ls-story" aria-labelledby="story"><p className="when">{L.story.when}</p><div><h2 id="story" tabIndex={-1}>{L.story.title}</h2><p><RichText>{L.story.text}</RichText></p></div></section>
      <section className="ls-keep" aria-labelledby="keep"><h2 id="keep" tabIndex={-1}>带走三句话</h2><ul>{L.takeaways.map((t, i) => <li key={i}><RichText>{t}</RichText></li>)}</ul></section>
      <div className="ls-trial" ref={end}><p>{w === 'flowing' ? waterText(w, 0, prog) : '五道题，对四道，这眼泉就通了。'}</p><a className="btn big" href={to.trial(n.id)}>{w === 'flowing' ? '再试一次' : '开始试水'}</a></div>
    </article>
    <section className="ls-down" aria-label="下游">{kids.length ? <><h2>{w === 'flowing' ? '水已经流到这里' : '通了以后，水会流到这里'}</h2><Waters self={n.id} dir="out" water={water} streams={kids.map(x => ({ id: x, text: NODE_BY_ID[x].gist }))} /></> : <><h2>水从这里入海</h2><p>这是一处末梢，下面没有别的泉了。<a href={to.map}>回到山水</a>，看看还有哪里是干的。</p></>}</section>
  </div></>
}

/** 例题：一步一步揭开，先自己想 */
function Example({ L }: { L: Lesson }) {
  const { title, problem, steps, answer } = L.example, [k, setK] = useState(0), last = useRef<HTMLLIElement>(null), out = useRef<HTMLParagraphElement>(null)
  const next = (to: number) => { setK(to); sfx.drop(); requestAnimationFrame(() => (to > steps.length ? out : last).current?.focus({ preventScroll: true })) }
  return <section className="ls-eg" aria-labelledby="eg"><h2 id="eg" tabIndex={-1}>{title}</h2><p className="eg-q"><RichText>{problem}</RichText></p>
    <ol>{steps.slice(0, k).map((s, i) => <li key={i} ref={i === k - 1 ? last : undefined} tabIndex={-1}><RichText>{s}</RichText></li>)}</ol>
    {k > steps.length && <p ref={out} className="eg-a" tabIndex={-1}><RichText>{answer}</RichText></p>}
    {k <= steps.length && <div className="row"><button className="btn" onClick={() => next(k + 1)}>{k === 0 ? '看第一步' : k === steps.length ? '看答案' : '看下一步'}</button><button className="btn quiet" onClick={() => next(steps.length + 1)}>全部摊开</button></div>}</section>
}

/** 侧边的小河：水走到哪，就读到哪。各小节是河边的泉眼 */
function RiverNav({ toc, article }: { toc: { id: string; text: string }[]; article: React.RefObject<HTMLElement | null> }) {
  const [at, setAt] = useState(0), clip = useRef<SVGRectElement>(null), bar = useRef<HTMLDivElement>(null), H = 62, total = toc.length * H
  const d = useMemo(() => { let s = 'M20,0'; for (let i = 0; i < toc.length; i++) { const x = i % 2 ? -1 : 1; s += `C${20 + x * 13},${i * H + H * .3} ${20 + x * 13},${i * H + H * .7} 20,${(i + 1) * H}` } return s }, [toc.length])
  useEffect(() => { let h = 0
    const f = () => { h = 0; const line = innerHeight * .42, ys = toc.map(t => document.getElementById(t.id)?.getBoundingClientRect().top ?? 1e6)
      let i = -1; ys.forEach((y, k) => { if (y < line) i = k }); setAt(i)
      const y0 = i < 0 ? article.current?.getBoundingClientRect().top ?? 0 : ys[i], y1 = i + 1 < ys.length ? ys[i + 1] : article.current?.getBoundingClientRect().bottom ?? y0 + 1
      const f = Math.min(1, Math.max(0, (line - y0) / Math.max(1, y1 - y0)))
      const y = i < 0 ? f * H * .5 : (i + .5 + f * (i === ys.length - 1 ? .5 : 1)) * H
      clip.current?.setAttribute('height', String(y)); if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, y / total)})` }
    const on = () => { h ||= requestAnimationFrame(f) }
    f(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(h) } }, [toc, article, total])
  const jump = (id: string) => { const el = document.getElementById(id); if (!el) return; el.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth', block: 'start' }); el.focus({ preventScroll: true }) }
  return <><div className="ls-bar" ref={bar} aria-hidden="true" /><nav className="ls-nav" aria-label="这一课的小节"><svg width="40" height={total} aria-hidden="true"><defs><clipPath id="read"><rect ref={clip} width="40" height="0" /></clipPath></defs><path className="bed" d={d} /><g clipPath="url(#read)"><path className="full" d={d} /><path className="glint" d={d} /></g>
    {toc.map((_, i) => <circle key={i} className={i <= at ? 'on' : ''} cx={20 + (i % 2 ? -9.75 : 9.75)} cy={(i + .5) * H} r={i === at ? 7 : 5} />)}</svg>
    <ul>{toc.map((t, i) => <li key={t.id} style={{ height: H }}><button aria-current={i === at ? 'location' : undefined} onClick={() => jump(t.id)}>{t.text}</button></li>)}</ul></nav></>
}

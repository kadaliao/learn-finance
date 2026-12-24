import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Question as Q } from '../content/types.ts'
import { rng } from '../lib/rng.ts'
import { Icon } from '../app/art.tsx'
import { RichText, plain } from '../app/RichText.tsx'
import { calc, show, showBy } from './calc.ts'
import { hash, newSeed } from './pick.ts'
import './quiz.css'

type By<T extends Q['type']> = Extract<Q, { type: T }>
export interface Outcome { ok: boolean; seed: number }
interface Props { q: Q; seed: number; onDone(o: Outcome): void
  /** 汛期：点了就算，不等确认，也不出讲解 */
  fast?: boolean
  /** 答完以后跟在讲解下面的东西（下一题按钮） */
  after?: ReactNode; heading?: ReactNode }

const LETTER = ['一', '二', '三', '四', '五', '六']
const isTyping = (e: KeyboardEvent) => !!(e.target as HTMLElement).closest?.('input,textarea,dialog')

/** 一道题。答案打乱由 seed 决定，同一个 seed 看到的完全一样 */
export function Question({ q, seed: seed0, onDone, fast, after, heading }: Props) {
  const [seed, setSeed] = useState(seed0), [res, setRes] = useState<Outcome>(), said = useRef<HTMLDivElement>(null)
  const done = (ok: boolean) => { if (res) return; const o = { ok, seed }; setRes(o); onDone(o) }
  useEffect(() => { if (res && !fast) said.current?.focus({ preventScroll: true }) }, [res, fast])
  useEffect(() => { if (res && !fast) said.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [res, fast])
  const p = { seed, res, done, fast: !!fast }
  const ins = useMemo(() => q.type === 'numeric' ? q.make(rng(seed)) : undefined, [q, seed])
  const stem = q.type === 'numeric' ? ins!.stem : q.stem
  return <section className={`q ${q.type} ${fast ? 'fast' : ''} ${res ? 'answered' : ''}`} aria-label="题目">
    {heading}
    <h2 className="q-stem" tabIndex={-1}><RichText links={!fast}>{stem}</RichText></h2>
    {q.type === 'single' && <Choice {...p} q={q} />}
    {q.type === 'multi' && <Multi {...p} q={q} />}
    {q.type === 'judge' && <Judge {...p} q={q} />}
    {q.type === 'order' && <Order {...p} q={q} />}
    {q.type === 'match' && <Match {...p} q={q} />}
    {q.type === 'numeric' && <Numeric {...p} key={seed} ins={ins!} again={fast ? undefined : () => setSeed(newSeed())} />}
    {res && !fast && <div className={`q-say ${res.ok ? 'ok' : 'no'}`} ref={said} tabIndex={-1} aria-live="polite">
      <p className="q-verdict">{res.ok ? '对了' : '没对'}</p>
      {q.type === 'numeric' && <ol className="q-steps">{ins!.steps.map((s, i) => <li key={i}><RichText>{s}</RichText></li>)}</ol>}
      {q.type === 'judge' && <p className="q-truth">这句话是{q.answer ? '对' : '错'}的。</p>}
      <p><RichText>{q.explain}</RichText></p>
      {after}
    </div>}
  </section>
}

interface Part<T extends Q['type']> { q: By<T>; seed: number; res?: Outcome; done(ok: boolean): void; fast: boolean }
const Go = ({ on, onClick, children = '就这个' }: { on: boolean; onClick(): void; children?: ReactNode }) => <button className="btn q-go" disabled={!on} onClick={onClick}>{children}</button>
/** 数字键选、回车交 */
function useKeys(on: boolean, n: number, pick: (i: number) => void, submit?: () => void) {
  const f = useRef({ pick, submit }); f.current = { pick, submit }
  useEffect(() => { if (!on) return; const h = (e: KeyboardEvent) => { if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return
    const i = +e.key - 1; if (i >= 0 && i < n) { e.preventDefault(); f.current.pick(i) } else if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('a,button:not(.opt)')) { e.preventDefault(); f.current.submit?.() } }
    addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [on, n])
}

function Choice({ q, seed, res, done, fast }: Part<'single'>) {
  const order = useMemo(() => rng(seed + hash(q.id)).shuffle(q.options.map((_, i) => i)), [q, seed]), [sel, setSel] = useState<number>()
  const pick = (i: number) => { if (res) return; setSel(i); if (fast) done(i === q.answer) }
  useKeys(!res, order.length, k => pick(order[k]), () => sel !== undefined && done(sel === q.answer))
  return <><div className="opts" role="radiogroup" aria-label="选一个">{order.map((i, k) => <button key={i} className={`opt ${res ? i === q.answer ? 'yes' : i === sel ? 'no' : 'rest' : ''}`} role="radio" aria-checked={sel === i} aria-disabled={!!res} onClick={() => pick(i)}>
    <i aria-hidden="true">{LETTER[k]}</i><span><RichText links={false}>{q.options[i].text}</RichText>{res && !fast && <small><RichText links={false}>{q.options[i].why}</RichText></small>}</span></button>)}</div>
    {!res && !fast && <Go on={sel !== undefined} onClick={() => done(sel === q.answer)} />}</>
}
function Multi({ q, seed, res, done }: Part<'multi'>) {
  const order = useMemo(() => rng(seed + hash(q.id)).shuffle(q.options.map((_, i) => i)), [q, seed]), [sel, setSel] = useState<number[]>([])
  const flip = (i: number) => { if (!res) setSel(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i]) }
  const submit = () => sel.length && done(sel.length === q.answer.length && sel.every(i => q.answer.includes(i)))
  useKeys(!res, order.length, k => flip(order[k]), submit)
  return <><p className="q-how">不止一个是对的，都挑出来。</p><div className="opts" role="group" aria-label="选出所有对的">{order.map((i, k) => { const right = q.answer.includes(i), on = sel.includes(i)
    return <button key={i} className={`opt sq ${res ? right ? on ? 'yes' : 'missed' : on ? 'no' : 'rest' : ''}`} role="checkbox" aria-checked={on} aria-disabled={!!res} onClick={() => flip(i)}>
      <i aria-hidden="true">{LETTER[k]}</i><span><RichText links={false}>{q.options[i].text}</RichText>{res && <small>{right && !on && <b>漏了这个。</b>}<RichText links={false}>{q.options[i].why}</RichText></small>}</span></button> })}</div>
    {!res && <Go on={sel.length > 0} onClick={submit}>{sel.length ? `选好了，${sel.length} 个` : '选好了'}</Go>}</>
}
function Judge({ q, res, done }: Part<'judge'>) {
  const [sel, setSel] = useState<boolean>(), pick = (v: boolean) => { if (res) return; setSel(v); done(v === q.answer) }
  useKeys(!res, 2, i => pick(i === 0))
  return <div className="judge-row">{[true, false].map(v => <button key={+v} aria-disabled={!!res} className={`opt judge-b ${res ? v === q.answer ? 'yes' : v === sel ? 'no' : 'rest' : ''}`} onClick={() => pick(v)}><b>{v ? '对' : '错'}</b></button>)}</div>
}

/** 排序：拖把手、点上下箭头、或者聚焦后按 ↑ ↓ */
function Order({ q, seed, res, done }: Part<'order'>) {
  const start = useMemo(() => { const r = rng(seed + hash(q.id)); let o = q.items.map((_, i) => i); do o = r.shuffle(o); while (o.every((x, i) => x === i)); return o }, [q, seed])
  const [ord, setOrd] = useState(start), [said, setSaid] = useState(''), list = useRef<HTMLOListElement>(null), before = useRef(new Map<number, number>())
  const drag = useRef<{ id: number; y0: number } | undefined>(undefined), [held, setHeld] = useState<number>()
  const li = (id: number) => list.current!.querySelector<HTMLElement>(`[data-i="${id}"]`)!
  const move = (id: number, to: number) => { if (res || to < 0 || to >= ord.length) return
    ord.forEach(x => before.current.set(x, li(x).offsetTop))
    setOrd(o => { const n = o.filter(x => x !== id); n.splice(to, 0, id); return n }); setSaid(`${plain(q.items[id])}，移到第 ${to + 1} 位`) }
  // 让位的几条滑过去，而不是跳过去
  useLayoutEffect(() => { ord.forEach(x => { const a = before.current.get(x), el = li(x); if (a === undefined || x === drag.current?.id) return; const d = a - el.offsetTop
    if (d && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,.8,.24,1)' }) }); before.current.clear() }, [ord])
  const onMove = (e: React.PointerEvent) => { const d = drag.current; if (!d) return
    const top = list.current!.getBoundingClientRect().top, el = li(d.id), mid = e.clientY - top - d.y0 + el.offsetHeight / 2
    const at = ord.indexOf(d.id); let to = at
    ord.forEach((x, i) => { if (x === d.id) return; const o = li(x), m = o.offsetTop + o.offsetHeight / 2; if (i < at && mid < m) to = Math.min(to, i); if (i > at && mid > m) to = Math.max(to, i) })
    if (to !== at) move(d.id, to)
    requestAnimationFrame(() => { if (drag.current) el.style.transform = `translateY(${e.clientY - top - d.y0 - el.offsetTop}px)` }) }
  const drop = () => { const d = drag.current; if (!d) return; drag.current = undefined; li(d.id).style.transform = ''; setHeld(undefined) }
  return <><p className="q-how">{res ? '' : '拖动排好先后，也可以点箭头，或用键盘 ↑ ↓。'}</p>
    <ol className="order" ref={list}>{ord.map((id, i) => <li key={id} data-i={id} className={`${held === id ? 'held' : ''} ${res ? id === i ? 'yes' : 'no' : ''}`}>
      <button className="order-t" disabled={!!res} aria-label={`第 ${i + 1} 位：${plain(q.items[id])}。按上下键移动`}
        onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(id, i + (e.key === 'ArrowUp' ? -1 : 1)) } }}
        onPointerDown={e => { if (res || e.button) return; const r = li(id).getBoundingClientRect(); drag.current = { id, y0: e.clientY - r.top }; e.currentTarget.setPointerCapture(e.pointerId); setHeld(id) }} onPointerMove={onMove} onPointerUp={drop} onPointerCancel={drop}>
        {!res && Icon.grip}<span><RichText links={false}>{q.items[id]}</RichText>{res && id !== i && <small>应该在第 {id + 1} 位</small>}</span></button>
      {!res && <span className="order-b"><button className="ib" aria-label="上移" disabled={i === 0} onClick={() => move(id, i - 1)}>{Icon.up}</button><button className="ib" aria-label="下移" disabled={i === ord.length - 1} onClick={() => move(id, i + 1)}>{Icon.down}</button></span>}
    </li>)}</ol><span className="sr" aria-live="polite">{said}</span>
    {res && !res.ok && <div className="q-right"><p>正确的先后：</p><ol>{q.items.map((t, i) => <li key={i}><RichText>{t}</RichText></li>)}</ol></div>}
    {!res && <Go on onClick={() => done(ord.every((x, i) => x === i))}>排好了</Go>}</>
}

/** 配对：在两岸之间引一条水。点左再点右，或者从一边拖到另一边 */
function Match({ q, seed, res, done }: Part<'match'>) {
  const n = q.pairs.length, right = useMemo(() => { const r = rng(seed + hash(q.id)); let o = q.pairs.map((_, i) => i); do o = r.shuffle(o); while (o.every((x, i) => x === i)); return o }, [q, seed])
  const [link, setLink] = useState<Record<number, number>>({}), [hold, setHold] = useState<{ side: 'l' | 'r'; i: number }>(), [pt, setPt] = useState<{ x: number; y: number }>()
  const box = useRef<HTMLDivElement>(null), [geo, setGeo] = useState<{ l: number[]; r: number[]; x0: number; x1: number; w: number; h: number }>(), from = useRef<{ x: number; y: number } | undefined>(undefined)
  useLayoutEffect(() => { const el = box.current!; const f = () => { const b = el.getBoundingClientRect(), g = (s: string) => Array.from({ length: n }, (_, i) => el.querySelector<HTMLElement>(`[data-${s}="${i}"]`)!.getBoundingClientRect()), L = g('l'), R = g('r')
    setGeo({ l: L.map(r => r.top + r.height / 2 - b.top), r: R.map(r => r.top + r.height / 2 - b.top), x0: L[0].right - b.left, x1: R[0].left - b.left, w: b.width, h: b.height }) }
    f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect() }, [n, res])
  const join = (l: number, r: number) => setLink(m => { const x = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== r)); x[l] = r; return x })
  const tap = (side: 'l' | 'r', i: number) => { if (res) return
    if (hold && hold.side !== side) { join(side === 'r' ? hold.i : i, side === 'r' ? i : hold.i); setHold(undefined) }
    else if (hold?.i === i && hold.side === side) setHold(undefined)
    else { setHold({ side, i }); if (side === 'l') setLink(m => { const { [i]: _, ...x } = m; void _; return x }) } }
  const down = (side: 'l' | 'r', i: number) => (e: React.PointerEvent) => { if (res || e.button) return; from.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.setAttribute('data-drag', side + i) }
  const mv = (side: 'l' | 'r', i: number) => (e: React.PointerEvent) => { const f = from.current; if (!f || Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) return
    if (hold?.i !== i || hold.side !== side) setHold({ side, i }); const b = box.current!.getBoundingClientRect(); setPt({ x: e.clientX - b.left, y: e.clientY - b.top }) }
  const moved = useRef(false)
  const upf = (side: 'l' | 'r', i: number) => (e: React.PointerEvent) => { from.current = undefined; if (!pt) return; moved.current = true; setTimeout(() => { moved.current = false }, 0); setPt(undefined); setHold(undefined)
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(side === 'l' ? '[data-r]' : '[data-l]'); if (!t || !box.current!.contains(t)) return
    const j = +(side === 'l' ? t.dataset.r! : t.dataset.l!); join(side === 'l' ? i : j, side === 'l' ? j : i) }
  const curve = (x0: number, y0: number, x1: number, y1: number) => { const k = (x1 - x0) * .5; return `M${x0},${y0}C${x0 + k},${y0} ${x1 - k},${y1} ${x1},${y1}` }
  const ready = Object.keys(link).length === n
  const item = (side: 'l' | 'r', i: number, text: string) => { const linked = side === 'l' ? link[i] !== undefined : Object.values(link).includes(i), good = res && (side === 'l' ? right[link[i]] === i : link[right[i]] === i)
    return <button key={i} {...{ [`data-${side}`]: i }} className={`bank ${side} ${linked ? 'linked' : ''} ${hold?.side === side && hold.i === i ? 'hold' : ''} ${res ? good ? 'yes' : 'no' : ''}`} aria-disabled={!!res}
      aria-label={`${plain(text)}${side === 'l' && linked ? `，已连到${plain(q.pairs[right[link[i]]][1])}` : ''}`} aria-pressed={hold?.side === side && hold.i === i}
      onPointerDown={down(side, i)} onPointerMove={mv(side, i)} onPointerUp={upf(side, i)} onPointerCancel={() => { from.current = undefined; setPt(undefined) }} onClick={() => { if (!moved.current) tap(side, i) }}><RichText links={false}>{text}</RichText></button> }
  return <><p className="q-how">{res ? '' : hold && !pt ? (hold.side === 'l' ? '再点右边与它相配的一个。' : '再点左边与它相配的一个。') : '点左边一个，再点右边一个，水就通过去；直接拖过去也行。'}</p>
    <div className="match-box" ref={box}><div>{q.pairs.map((p, i) => item('l', i, p[0]))}</div>
      {geo && <svg className="match-w" width={geo.w} height={geo.h} aria-hidden="true">{Object.entries(link).map(([l, r]) => <g key={l} className={res ? right[r] === +l ? 'yes' : 'no' : ''}><path className="bed" d={curve(geo.x0, geo.l[+l], geo.x1, geo.r[r])} /><path className="run" d={curve(geo.x0, geo.l[+l], geo.x1, geo.r[r])} /></g>)}
        {hold && pt && <path className="bed" d={hold.side === 'l' ? curve(geo.x0, geo.l[hold.i], pt.x, pt.y) : curve(pt.x, pt.y, geo.x1, geo.r[hold.i])} />}</svg>}
      <div>{right.map((p, i) => item('r', i, q.pairs[p][1]))}</div></div>
    {res && !res.ok && <div className="q-right"><p>正确的配对：</p><dl>{q.pairs.map(([a, b], i) => <div key={i}><dt><RichText>{a}</RichText></dt><dd><RichText>{b}</RichText></dd></div>)}</dl></div>}
    {!res && <Go on={ready} onClick={() => done(q.pairs.every((_, i) => right[link[i]] === i))}>连好了</Go>}</>
}

function Numeric({ ins, res, done, fast, again }: { ins: { answer: number; unit: string; tol: number }; res?: Outcome; done(ok: boolean): void; fast: boolean; again?(): void }) {
  const [t, setT] = useState(''), v = calc(t, ins.unit), id = useId(), inp = useRef<HTMLInputElement>(null), expr = /[-+*/^(×÷%]/.test(t.trim().slice(1))
  useEffect(() => { if (fast || matchMedia('(hover: hover)').matches) inp.current?.focus({ preventScroll: true }) }, [fast])
  const submit = () => { if (v !== undefined) done(Math.abs(v - ins.answer) <= ins.tol * 1.0001 + 1e-9) }
  return <form className="num-f" onSubmit={e => { e.preventDefault(); submit() }}>
    <div className={`num-in ${res ? res.ok ? 'yes' : 'no' : ''}`}><input ref={inp} id={id} value={t} readOnly={!!res} autoComplete="off" inputMode="text" enterKeyHint="done" placeholder="写数字或算式" aria-label={ins.unit ? `答案，单位${ins.unit}` : '答案'} onChange={e => setT(e.target.value)} />{ins.unit && <label htmlFor={id}>{ins.unit}</label>}</div>
    <p className="num-hint" aria-live="polite">{res ? !res.ok && <>答案是 <b className="num">{showBy(ins.answer, ins.tol)}{ins.unit && ` ${ins.unit}`}</b>，你写的是 {show(v!)}。</> : t && v === undefined ? '还算不出来，检查一下括号和符号。' : expr && v !== undefined ? <>＝ <b className="num">{show(v)}</b>{ins.unit && ` ${ins.unit}`}</> : fast ? '' : '可以直接写算式，比如 1000*(1+5%)^3，会替你算好。'}</p>
    {!res && <div className="row"><button className="btn q-go" disabled={v === undefined}>{fast ? '开闸' : '就这个'}</button>{again && <button type="button" className="btn quiet" onClick={again}>换一组数</button>}</div>}
  </form>
}

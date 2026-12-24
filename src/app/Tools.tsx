import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { NODES, RIVER_BY_ID, NODE_BY_ID, type KNode } from '../content/graph.ts'
import { dueWrong, useStore } from '../state/store.ts'
import { ambient, sfx } from '../lib/audio.ts'
import { go, to, type Route } from '../lib/router.ts'
import { forgetSeen } from '../quiz/seen.ts'
import { Icon, Spring, WATER_WORD } from './art.tsx'
import { useFilms } from './films.ts'
import { ui, useUi } from './ui.ts'
import { useWater } from './hooks.ts'

export function setSound(on: boolean) { useStore.getState().setSound(on); if (on) sfx.roll() }

/** 全站唯一的工具栏。地图上浮着，别的页面上是画卷顶端的一条天头 */
export function Tools({ route }: { route: Route }) {
  const due = useStore(s => dueWrong(s).length), sound = useStore(s => s.sound), preview = useStore(s => s.preview)
  const onMap = route.name === 'map'
  const link = (name: 'yingxi' | 'shuijing' | 'qianpu' | 'wengu' | 'xunqi', text: string, n = 0) =>
    <a href={to[name]} aria-current={route.name === name ? 'page' : undefined}>{text}{n > 0 && <b className="due num" aria-label={`${n} 题到期`}>{n}</b>}</a>
  const back = 'id' in route ? () => ui().set({ selected: route.id }) : undefined
  return <header className={`tools ${onMap ? 'float' : 'band'}`}>
    {!onMap && <a className="back" href={to.map} onClick={back}>{Icon.hills}<span>回到山水</span></a>}
    <nav aria-label="主要页面">{link('yingxi', '影戏')}{link('shuijing', '水经')}{link('qianpu', '钱谱')}{link('wengu', '温故', due)}{link('xunqi', '汛期')}</nav>
    <div className="tools-end">
      <button className="ib" aria-label="搜索泉名" title="搜索泉名（/）" onClick={() => ui().set({ search: true })}>{Icon.search}</button>
      <button className="ib wide-only" aria-label="声音" aria-pressed={sound} title={sound ? '关掉声音' : '打开声音'} onClick={() => setSound(!sound)}>{sound ? Icon.sound : Icon.mute}</button>
      {onMap && <button className="ib wide-only" aria-label="看全部通水的样子" title="看全部通水的样子" aria-pressed={preview} onClick={() => useStore.getState().setPreview(!preview)}>{Icon.hills}</button>}
      <button className="ib" aria-label="设置" title="设置" onClick={() => ui().set({ settings: true })}>{Icon.tune}</button>
    </div>
  </header>
}

export function findNodes(q: string): KNode[] {
  const t = q.trim().toLowerCase(); if (!t) return []
  const rank = (n: KNode) => { const r = RIVER_BY_ID[n.river]
    return n.title.toLowerCase().startsWith(t) ? 0 : n.title.toLowerCase().includes(t) ? 1 : n.id.replace(/-/g, ' ').includes(t.replace(/-/g, ' ')) ? 2 : r.name.includes(t) || r.field.includes(t) ? 3 : n.gist.includes(t) ? 4 : 9 }
  return NODES.map(n => [n, rank(n)] as const).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).map(x => x[0])
}

/** 原生 dialog：自带焦点圈定和 Esc */
export function Dialog({ open, onClose, label, className = '', children }: { open: boolean; onClose(): void; label: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return <dialog ref={ref} className={`dlg ${className}`} aria-label={label} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose() }}>{open && children}</dialog>
}

export function Search({ onPick }: { onPick(id: string): void }) {
  const open = useUi(s => s.search), [q, setQ] = useState(''), [at, setAt] = useState(0), water = useWater(), lid = useId()
  const hits = useMemo(() => findNodes(q).slice(0, 12), [q]), list = useRef<HTMLUListElement>(null)
  useEffect(() => { if (open) { setQ(''); setAt(0) } }, [open])
  useEffect(() => { list.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [at])
  const close = () => ui().set({ search: false }), pick = (id: string) => { close(); onPick(id) }
  return <Dialog open={open} onClose={close} label="搜索泉名" className="search">
    <div className="search-in">{Icon.search}
      <input autoFocus value={q} placeholder="找一眼泉：复利、capm、债券……" role="combobox" aria-expanded={hits.length > 0} aria-controls={lid} aria-activedescendant={hits[at] ? `${lid}-${at}` : undefined} aria-label="泉名"
        onChange={e => { setQ(e.target.value); setAt(0) }}
        onKeyDown={e => { if (e.nativeEvent.isComposing) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt(a => Math.min(hits.length - 1, a + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setAt(a => Math.max(0, a - 1)) }
          if (e.key === 'Enter' && hits[at]) pick(hits[at].id) }} />
      <button className="ib" aria-label="关闭" onClick={close}>{Icon.close}</button></div>
    <ul ref={list} id={lid} role="listbox" aria-label="搜到的泉">{hits.map((n, i) => <li key={n.id} id={`${lid}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => pick(n.id)}>
      <Spring water={water[n.id]} /><b>{n.title}</b><i style={{ color: `var(--r-${n.river})` }}>{RIVER_BY_ID[n.river].name}</i><span>{n.gist}</span></li>)}</ul>
    {q.trim() && !hits.length && <p className="search-none">没有叫这个名字的泉。换个说法试试，或者去<a href={to.shuijing} onClick={close}>水经</a>里翻一翻。</p>}
  </Dialog>
}

const Toggle = ({ on, set, title, sub }: { on: boolean; set(v: boolean): void; title: string; sub: string }) =>
  <button className="toggle" role="switch" aria-checked={on} onClick={() => set(!on)}><span><b>{title}</b><small>{sub}</small></span><i aria-hidden="true" /></button>

export function Settings() {
  const { settings, stream } = useUi(), s = useStore(), [step, setStep] = useState(0)
  const close = () => ui().set({ settings: false }), done = Object.values(s.progress).filter(p => p.flowingAt).length
  useEffect(() => { if (settings) setStep(0) }, [settings])
  return <Dialog open={settings} onClose={close} label="设置" className="settings">
    <div className="dlg-head"><h2>设置</h2><button className="ib" aria-label="关闭" onClick={close}>{Icon.close}</button></div>
    <Toggle on={s.sound} set={setSound} title="声音" sub="琴声、水滴、铜钱落地，只在你动手时响" />
    <Toggle on={stream} set={v => { ui().set({ stream: v }); try { localStorage.setItem('quanmai-stream', v ? '1' : '0') } catch { /* 无痕模式 */ } if (v && !s.sound) setSound(true) }} title="流水声" sub="一直在背后轻轻地流" />
    <Toggle on={s.preview} set={v => { s.setPreview(v); if (v) { close(); go(to.map) } }} title="看全部通水的样子" sub="先看看学完是什么景色，不会改动进度" />
    <p className="tally">{s.answered ? <>学了 {s.days.length} 天，通了 {done} 眼泉，答过 {s.answered} 题，对了 {s.correct} 题。</> : '还没有学习记录。'}进度只存在这台设备的浏览器里。</p>
    <div className="danger" aria-live="polite">{step === 0 ? <button className="btn quiet" onClick={() => setStep(1)}>清空进度</button>
      : step === 1 ? <><p>通了的 {done} 眼泉会重新干掉，铸好的钱、错题和纪录也一起没了，找不回来。</p><div className="row"><button className="btn red" autoFocus onClick={() => { s.reset(); forgetSeen(); useFilms.getState().forget(); setStep(2) }}>确定清空</button><button className="btn quiet" onClick={() => setStep(0)}>留着</button></div></>
      : <p>清空了。从头来过。</p>}</div>
  </Dialog>
}

/** 正文里泉名的悬浮小签 */
export function Tip() {
  const tip = useUi(s => s.tip), water = useWater(); if (!tip) return null
  const n = NODE_BY_ID[tip.id], x = Math.min(innerWidth - 150, Math.max(150, tip.x))
  return <div className={`tip ${tip.below ? 'below' : ''}`} role="tooltip" style={{ left: x, top: tip.y }}><b>{n.title}</b><span>{n.gist}</span><small><Spring water={water[n.id]} size={15} />{RIVER_BY_ID[n.river].name}，{WATER_WORD[water[n.id]]}</small></div>
}
export function useStream() {
  const stream = useUi(s => s.stream), sound = useStore(s => s.sound)
  useEffect(() => { const want = stream && sound
    if (!want) { ambient(false); return }
    if (navigator.userActivation?.hasBeenActive) { ambient(true); return }
    const f = () => ambient(true); addEventListener('pointerdown', f, { once: true }); return () => removeEventListener('pointerdown', f) }, [stream, sound])
}

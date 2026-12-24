import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { CHILDREN, NODE_BY_ID, NODES, RIVERS, type RiverId } from '../content/graph.ts'
import { nextUp, useStore, type Water } from '../state/store.ts'
import { sfx } from '../lib/audio.ts'
import { go, to } from '../lib/router.ts'
import { Boundary, Icon, Scene, Spring, WATER_WORD } from './art.tsx'
import { Card } from './Card.tsx'
import { Dialog, setSound } from './Tools.tsx'
import { prefetch, reduced, useWater } from './hooks.ts'
import { hasFilm, useCard, useFilms } from './films.ts'
import { Still } from './Film.tsx'
import { ui, useUi } from './ui.ts'

/* 地图组件的约定见 docs/DESIGN.md 第六节 */
interface WatershedProps {
  water: Record<string, Water>; selected?: string; focusRiver?: RiverId; route?: string[]; active: boolean
  intro?: 'hold' | 'fly' | 'done'; onIntroEnd?(): void; onSelect(id: string | undefined): void; onOpen(id: string): void; onHover?(id: string | undefined): void
}
const mods = import.meta.glob<{ default: ComponentType<WatershedProps>; webglOk(): boolean }>('../map/index.tsx')
const loadMap = mods['../map/index.tsx']
/** 画不了立体山水时（没有 WebGL）让位给水经 */
function NoMap() { useEffect(() => ui().set({ noMap: true }), []); return null }
const Watershed = lazy(async () => { const m = await loadMap?.(); return m?.webglOk() ? m : { default: NoMap as ComponentType<WatershedProps> } })

type Intro = 'hold' | 'fly' | 'done'

/** 地图常驻底层。active=false 时藏起来但不卸载 */
export function Home({ active }: { active: boolean }) {
  const live = useWater(), preview = useStore(s => s.preview), entered = useStore(s => s.entered)
  const { selected, route, focusRiver, fresh } = useUi()
  const [intro, setIntro] = useState<Intro>(entered ? 'done' : 'hold'), [hover, setHover] = useState<string>(), [grand, setGrand] = useState(false)
  // 地图看到的水况。在别的页面学通时先扣住，回到山水、镜头站稳了再放水
  const [shown, setShown] = useState(live)
  useEffect(() => { if (!active || live === shown) return
    if (!fresh || preview) { setShown(live); return }
    const h = setTimeout(() => { setShown(live); sfx.flood(fresh) }, 1100); return () => clearTimeout(h) }, [active, live, fresh, preview, shown])
  const done = NODES.filter(n => live[n.id] === 'flowing').length
  useEffect(() => { if (active && fresh && done === 72) { const h = setTimeout(() => setGrand(true), 7000); return () => clearTimeout(h) } }, [active, fresh, done])
  useEffect(() => { document.documentElement.classList.toggle('on-map', active); if (active) document.title = '泉脉' }, [active])

  const select = (id: string | undefined) => { if (id && id !== selected) sfx.pluck(id); ui().set({ selected: id, route: undefined, fresh: undefined }) }
  useEffect(() => { if (!active) return
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (ui().selected) ui().set({ selected: undefined, route: undefined, fresh: undefined }); else ui().set({ focusRiver: undefined }) } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [active])

  // 从别的页面直接进来时先不搭山水，等那一页安顿好了再在后台备着
  const [born, setBorn] = useState(active)
  useEffect(() => { if (born) return; if (active) { setBorn(true); return } const h = setTimeout(() => setBorn(true), 9000); return () => clearTimeout(h) }, [active, born])

  const enter = () => { useStore.getState().setEntered(); setIntro(reduced() ? 'done' : 'fly'); sfx.roll() }
  const asked = useFilms(s => s.prologue), invited = hasFilm('prologue') && !asked && done === 0
  const cover = <Scene name="cover" className="map-wait" />
  const hudOn = intro === 'done'
  return <div className={`home ${active ? '' : 'away'}`} inert={!active}>
    <Boundary fallback={cover} onFail={() => ui().set({ noMap: true })}>
      <Suspense fallback={cover}>{!born ? cover : <Watershed water={shown} selected={selected} focusRiver={focusRiver} route={route} active={active} intro={intro} onIntroEnd={() => setIntro('done')} onSelect={select} onOpen={id => go(to.lesson(id))} onHover={id => { setHover(id); if (id) prefetch(id) }} />}</Suspense>
    </Boundary>
    {active && intro === 'hold' && <Opening onEnter={enter} />}
    {active && intro === 'fly' && <button className="btn skip" onClick={() => setIntro('done')}>直接看全图</button>}
    {active && hudOn && <>
      <button className="label title-label" onClick={() => ui().set({ selected: undefined, route: undefined, focusRiver: undefined, fresh: undefined })} aria-label="泉脉，看全图"><span>泉脉</span></button>
      {preview && <p className="preview-note"><span>这是七十二眼泉全部通水的样子，不是你的进度。</span><button className="btn" onClick={() => useStore.getState().setPreview(false)}>看我自己的</button></p>}
      {selected && !fresh ? <Card id={selected} water={live} /> : fresh ? <Fresh id={fresh} water={live} onPick={select} /> : <Shore water={live} done={done} onPick={select} focus={focusRiver} />}
      {invited && !selected && <Boundary fallback={null}><Suspense><Invite /></Suspense></Boundary>}
      {hover && hover !== selected && <HoverTip id={hover} water={live} />}
    </>}
    <Dialog open={grand} onClose={() => setGrand(false)} label="万流归海" className="grand"><Scene name="sea" /><div><h2>万流归海</h2><p>七十二眼泉都通了。从「货币是什么」一路走到这里，整幅山水都是你浇绿的。</p><div className="row"><button className="btn" autoFocus onClick={() => setGrand(false)}>看看这幅山水</button><a className="btn quiet" href={to.qianpu} onClick={() => setGrand(false)}>翻开钱谱</a></div></div></Dialog>
  </div>
}

/** 开场 */
function Opening({ onEnter }: { onEnter(): void }) {
  const sound = useStore(s => s.sound)
  return <section className="opening" aria-label="开场">
    <div className="verse"><h1>古人管钱叫「泉」。</h1><p>它从高处来，往低处去。</p><p>金融学的七十二个知识点，<br />是这片山里的七十二眼泉。</p><p>眼下都还干着，等你来挖通。</p></div>
    <div className="gate"><button className="btn big" onClick={onEnter}>入山</button><button className="btn quiet" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? Icon.sound : Icon.mute}<span>{sound ? '声音开着' : '声音关着'}</span></button></div>
  </section>
}

/** 第一次进山：请看序片，只请这一次 */
function Invite() {
  const f = useCard('prologue'), skip = () => useFilms.getState().skipPrologue(); if (!f) return null
  return <section className="invite" aria-label="序片"><div className="reel"><Still id="prologue" /></div><div><h2>{f.title}</h2><p>{f.logline}</p><div className="row"><a className="btn" href={to.film('prologue')} onClick={skip}>看序片</a><button className="btn quiet" onClick={skip}>先不看</button></div></div></section>
}

/** 岸边：没选泉时，左下角告诉你从哪里接着走，八把水尺记着八条水系的水位 */
function Shore({ water, done, onPick, focus }: { water: Record<string, Water>; done: number; onPick(id: string): void; focus?: RiverId }) {
  const progress = useStore(s => s.progress), next = nextUp({ progress, preview: false })
  const level = useMemo(() => RIVERS.map(r => NODES.filter(n => n.river === r.id && water[n.id] === 'flowing').length), [water])
  return <div className="shore">
    {next ? <button className="next" onClick={() => onPick(next)}><span>{done ? `通了 ${done} 眼，接着学` : '从源头开始'}</span><b>{NODE_BY_ID[next].title}</b></button>
      : <p className="next"><span>七十二眼泉都通了</span><b>山水常青</b></p>}
    <div className="staffs" role="group" aria-label="只看一条水系">{RIVERS.map((r, i) => <button key={r.id} aria-pressed={focus === r.id} title={`${r.field}：通了 ${level[i]} / 9`} aria-label={`${r.name}，${r.field}，通了 ${level[i]} 眼，共 9 眼`} style={{ '--rc': `var(--r-${r.id})`, '--lv': level[i] / 9 } as React.CSSProperties}
      onClick={() => { ui().set({ focusRiver: focus === r.id ? undefined : r.id }); sfx.drop() }}><span>{r.name}</span></button>)}</div>
  </div>
}

/** 刚通水：先让人看水流，再说水流到了哪 */
function Fresh({ id, water, onPick }: { id: string; water: Record<string, Water>; onPick(id: string): void }) {
  const opened = CHILDREN[id].filter(x => water[x] === 'ready' || water[x] === 'trickle'), waiting = CHILDREN[id].filter(x => water[x] === 'dry')
  return <section className="fresh" role="status"><h2>「{NODE_BY_ID[id].title}」通了</h2>
    {opened.length > 0 ? <><p>水往下流，这{opened.length > 1 ? '几' : ''}眼可以开挖了：</p><div className="row">{opened.map(x => <button key={x} className="btn" onClick={() => onPick(x)}>{NODE_BY_ID[x].title}</button>)}</div></>
      : waiting.length > 0 ? <p>水流到了{waiting.map(x => `「${NODE_BY_ID[x].title}」`).join('')}门口，那边还缺别的上游。</p> : <p>{CHILDREN[id].length ? '下游早就通着，水又足了一些。' : '水从这里直接入了海。'}</p>}
    <button className="ib card-x" aria-label="收起" onClick={() => ui().set({ fresh: undefined, selected: undefined })}>{Icon.close}</button></section>
}

function HoverTip({ id, water }: { id: string; water: Record<string, Water> }) {
  const ref = useRef<HTMLDivElement>(null), n = NODE_BY_ID[id]
  useEffect(() => { const el = ref.current!
    const f = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const w = el.offsetWidth, h = el.offsetHeight
      el.style.transform = `translate(${Math.min(innerWidth - w - 12, e.clientX + 18)}px,${e.clientY + 24 + h > innerHeight ? e.clientY - h - 14 : e.clientY + 24}px)`; el.style.opacity = '1' }
    addEventListener('pointermove', f); return () => removeEventListener('pointermove', f) }, [])
  return <div ref={ref} className="tip hover" aria-hidden="true"><b>{n.title}</b><span>{n.gist}</span><small><Spring water={water[id]} size={15} />{WATER_WORD[water[id]]}</small></div>
}

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { NODE_BY_ID, NODES, RIVERS, type River } from '../content/graph.ts'
import { isFlowing, useStore } from '../state/store.ts'
import { to } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { Coin, Icon, MADE, Seal } from '../app/art.tsx'
import { Dialog } from '../app/Tools.tsx'
import { RichText } from '../app/RichText.tsx'
import { day, reduced, useArrive, useLesson, useTitle } from '../app/hooks.ts'
import './qianpu.css'

export function Qianpu() {
  useTitle('钱谱'); const h1 = useArrive(0), progress = useStore(s => s.progress), s = { progress, preview: false }
  const minted = (r: River) => NODES.filter(n => n.river === r.id && isFlowing(s, n.id)).length, total = RIVERS.reduce((a, r) => a + minted(r), 0)
  // 翻开时停在最近铸的那枚所在的一页
  const [at, setAt] = useState(() => { const last = Object.entries(progress).filter(([, p]) => p.flowingAt).sort((a, b) => b[1].flowingAt! - a[1].flowingAt!)[0]; return last ? RIVERS.findIndex(r => r.id === NODE_BY_ID[last[0]].river) : 0 })
  const [open, setOpen] = useState<string>(), leaf = useRef<HTMLDivElement>(null), r = RIVERS[at]
  const turn = (i: number) => { if (i < 0 || i > 7 || i === at) return; const fwd = i > at; setAt(i); sfx.drop()
    if (!reduced()) leaf.current?.animate([{ transform: `perspective(2200px) rotateY(${fwd ? -64 : 64}deg)`, opacity: .2 }, { transform: 'perspective(2200px) rotateY(0)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.22,.8,.24,1)' })
    if (leaf.current) leaf.current.style.transformOrigin = fwd ? 'left center' : 'right center' }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') turn(at + 1); if (e.key === 'ArrowLeft') turn(at - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return <main className="qp">
    <header className="qp-head"><h1 ref={h1} tabIndex={-1}>钱谱</h1><p>{total ? `学通一眼泉，得一枚钱。八种七十二枚，已经有了 ${total} 枚。` : '学通一眼泉，得一枚钱。八种七十二枚，眼下都还空着。'}</p></header>
    <nav className="qp-tabs" aria-label="八种钱">{RIVERS.map((x, i) => <button key={x.id} aria-current={i === at ? 'page' : undefined} onClick={() => turn(i)}><Coin river={x.id} cast={minted(x) > 0} /><span>{x.coin}</span></button>)}</nav>
    <div className="qp-book"><div className="qp-leaf" ref={leaf} style={{ '--rc': `var(--r-${r.id})` } as CSSProperties}>
      <section className="qp-l" aria-live="polite"><div className="plate"><Coin river={r.id} /></div><h2>{r.coin}</h2><p>{r.coinNote}</p><p className="qp-of">{r.name}的钱，{minted(r) === 9 ? '九枚全了。' : `九枚里有了 ${minted(r)} 枚。`}</p></section>
      <div className="qp-spine" aria-hidden="true"><span>泉脉钱谱</span></div>
      <ul className="qp-r">{NODES.filter(n => n.river === r.id).map(n => { const ok = isFlowing(s, n.id)
        return <li key={n.id}><button className={ok ? 'cast' : 'empty'} onClick={() => { setOpen(n.id); if (ok) sfx.pluck(n.id) }} aria-label={`${n.title}，${ok ? '已到手' : '还空着'}`}><span className="well"><Coin river={r.id} cast={ok} />{ok && <Seal text={n.title} size={44} />}</span><b>{n.title}</b></button></li> })}</ul>
    </div>
      <button className="ib turn prev" disabled={at === 0} aria-label="上一页" onClick={() => turn(at - 1)}>{Icon.left}</button><button className="ib turn nextp" disabled={at === 7} aria-label="下一页" onClick={() => turn(at + 1)}>{Icon.right}</button></div>
    <Dialog open={!!open} onClose={() => setOpen(undefined)} label={open ? NODE_BY_ID[open].title : ''} className="qp-dlg">{open && <Detail id={open} at={progress[open]?.flowingAt} close={() => setOpen(undefined)} />}</Dialog>
  </main>
}
function Detail({ id, at, close }: { id: string; at?: number; close(): void }) {
  const n = NODE_BY_ID[id], L = useLesson(id), r = RIVERS.find(x => x.id === n.river)!
  return <div className={`qp-one ${at ? 'cast' : ''}`}><button className="ib card-x" aria-label="合上" onClick={close}>{Icon.close}</button>
    <div className="qp-big"><Coin river={n.river} cast={!!at} />{at && <Seal text={n.title} size={78} />}</div>
    <div><h2>{n.title}</h2><p className="qp-when">{at ? `${day(at)}${MADE[n.river]}` : `还没到手。去试水，5 题对 4 题，这枚${r.coin}就是你的。`}</p>
      {at ? L && <ul>{L.takeaways.map((t, i) => <li key={i}><RichText>{t}</RichText></li>)}</ul> : <p>{n.gist}</p>}
      <div className="row"><a className="btn" href={to.lesson(id)}>{at ? '重温讲解' : '读讲解'}</a>{!at && <a className="btn quiet" href={to.trial(id)}>开始试水</a>}</div></div></div>
}

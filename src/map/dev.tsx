// 独立调试页 /map.html。参数全走 URL：
//   ?p=0|30|70|100 进度   &sel=<id> 选中   &river=<水系>   &route=a,b,c   &intro=hold|fly   &flow=<id> 先干后通，再在控制台 __dev.go('<id>') 播「通水」   &ui=0 隐藏调试条
import { StrictMode, useMemo, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@free-fonts/zhuque-fangsong/zhuque-fangsong.css'
import '../styles/tokens.css'
import { NODES, NODE_BY_ID, STUDY_ORDER, RIVERS, ancestors, type RiverId } from '../content/graph.ts'
import { waterMap, type NodeProgress } from '../state/store.ts'
import Watershed from './index.tsx'

const q = new URLSearchParams(location.search)
const upto = (k: number): Set<string> => new Set(STUDY_ORDER.slice(0, Math.round(NODES.length * k / 100)))
const water = (s: Set<string>, read: string[] = []) => waterMap({ preview: false, progress: Object.fromEntries([...[...s].map(i => [i, { best: 1, tries: 1, read: true, flowingAt: 1 }]), ...read.filter(i => !s.has(i)).map(i => [i, { best: 0, tries: 0, read: true }])] as [string, NodeProgress][]) })
function Dev() {
  const flow = q.get('flow') ?? undefined
  const [set, setSet] = useState(() => { const s = upto(+(q.get('p') ?? 70)); if (flow) { for (const a of ancestors(flow)) s.add(a); s.delete(flow) } return s })
  const [sel, setSel] = useState<string | undefined>(q.get('sel') ?? undefined), [river, setRiver] = useState(q.get('river') as RiverId ?? undefined), [route] = useState(q.get('route')?.split(',')), [intro, setIntro] = useState((q.get('intro') ?? 'done') as 'hold' | 'fly' | 'done'), [active, setActive] = useState(true), [log, setLog] = useState('')
  const w = useMemo(() => water(set, STUDY_ORDER.filter(i => !set.has(i)).slice(0, set.size ? 3 : 0)), [set])
  const go = (id: string) => setSet(s => new Set([...s, id])), dry = (id: string) => setSet(s => { const n = new Set(s); n.delete(id); return n })
  useEffect(() => { Object.assign(window, { __dev: { go, dry, setSel, setIntro, setActive, setSet, upto } }) })
  return <>
    <div style={{ position: 'fixed', inset: 0 }}><Watershed water={w} selected={sel} focusRiver={river} route={route} active={active} intro={intro} onIntroEnd={() => { setIntro('done'); setLog('introEnd') }} onSelect={setSel} onOpen={id => setLog('open ' + id)} /></div>
    {q.get('ui') !== '0' && <div style={{ position: 'fixed', left: 8, bottom: 8, display: 'flex', gap: 6, flexWrap: 'wrap', font: '13px sans-serif' }}>
      {[0, 30, 70, 100].map(k => <button key={k} onClick={() => setSet(upto(k))}>{k}%</button>)}
      <button onClick={() => { const id = sel ?? STUDY_ORDER.find(i => !set.has(i)); if (id) go(id) }}>通水</button><button onClick={() => sel && dry(sel)}>变干</button>
      <button onClick={() => setIntro('hold')}>hold</button><button onClick={() => setIntro('fly')}>fly</button><button onClick={() => setActive(a => !a)}>{active ? '停' : '走'}</button>
      <select value={river ?? ''} onChange={e => setRiver((e.target.value || undefined) as RiverId)}><option value="">全图</option>{RIVERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select><span>{sel && NODE_BY_ID[sel].title} {log}</span></div>}
  </>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Dev /></StrictMode>)

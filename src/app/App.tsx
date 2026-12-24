import { useEffect } from 'react'
import { useStore } from '../state/store.ts'
import { NODE_BY_ID } from '../content/graph.ts'
import { go, to, useRoute } from '../lib/router.ts'
import { sfx } from '../lib/audio.ts'
import { Boundary } from './art.tsx'
import { Home } from './Home.tsx'
import { Search, Settings, Tip, Tools, useStream } from './Tools.tsx'
import { ui, useUi } from './ui.ts'
import { useArrive, useTitle } from './hooks.ts'
import { LessonPage } from '../pages/Lesson.tsx'
import { TrialPage } from '../pages/Trial.tsx'
import { Shuijing } from '../pages/Shuijing.tsx'
import { Qianpu } from '../pages/Qianpu.tsx'
import { Wengu } from '../pages/Wengu.tsx'
import { Xunqi } from '../pages/Xunqi.tsx'
import { Theatre, Yingxi } from '../pages/Yingxi.tsx'

export function App() {
  const route = useRoute(), noMap = useUi(s => s.noMap)
  const onMap = route.name === 'map' && !noMap
  useStream()
  useEffect(() => { // 离开地图就把「全部通水」的预览收起来，免得别处看到假进度
    ui().set({ tip: undefined }); if (route.name !== 'map' && useStore.getState().preview) useStore.getState().setPreview(false)
    if ('id' in route && NODE_BY_ID[route.id] && ui().selected !== route.id) ui().set({ selected: route.id, route: undefined, fresh: undefined })
  }, [route])
  useEffect(() => { const f = (e: KeyboardEvent) => {
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !(e.target as HTMLElement).closest?.('input,textarea,select,dialog')) { e.preventDefault(); ui().set({ search: true }) } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const entered = useStore(s => s.entered)
  const page = route.name === 'lesson' ? <LessonPage key={route.id} id={route.id} section={route.section} />
    : route.name === 'trial' ? <TrialPage key={route.id} id={route.id} />
    : route.name === 'shuijing' || (route.name === 'map' && noMap) ? <Shuijing home={route.name === 'map'} />
    : route.name === 'qianpu' ? <Qianpu /> : route.name === 'wengu' ? <Wengu /> : route.name === 'xunqi' ? <Xunqi /> : route.name === 'yingxi' ? <Yingxi /> : route.name === 'film' ? <Theatre key={route.id} id={route.id} /> : route.name === 'lost' ? <Lost /> : null
  return <>
    <Home active={onMap} />
    {(!onMap || entered) && route.name !== 'film' && <Tools route={noMap && route.name === 'map' ? { name: 'shuijing' } : route} />}
    {page && <Boundary key={route.name + ('id' in route ? route.id : '')} fallback={<Broken />}>{page}</Boundary>}
    <Search onPick={id => { sfx.pluck(id); if (onMap) ui().set({ selected: id, route: undefined, fresh: undefined }); else go(to.lesson(id)) }} />
    <Settings /><Tip />
  </>
}
function Lost() {
  useTitle('没有这一页'); const h = useArrive(0)
  return <main className="plain"><h1 ref={h} tabIndex={-1}>这里没有泉</h1><p>地址可能写错了。去<a href={to.shuijing}>水经</a>里按名字找，或者<a href={to.map}>回到山水</a>。</p></main>
}
const Broken = () => <main className="plain"><h1>这一页出了故障</h1><p>进度没有丢。刷新一次试试；还不行的话，先<a href={to.map}>回到山水</a>学别的。</p></main>

import { Fragment, memo, useLayoutEffect, useRef, type ReactNode } from 'react'
import katex from 'katex'
import { NODE_BY_ID } from '../content/graph.ts'
import { to } from '../lib/router.ts'
import { ui } from './ui.ts'

const TOKEN = /\$([^$]+)\$|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\*\*((?:\$[^$]*\$|[^$])+?)\*\*/

function parse(s: string, live: boolean, depth = 0): ReactNode[] {
  const out: ReactNode[] = []; let k = 0
  while (s) {
    const m = TOKEN.exec(s)
    if (!m) { out.push(s); break }
    if (m.index) out.push(s.slice(0, m.index))
    if (m[1] !== undefined) out.push(<Tex key={k++} tex={m[1]} />)
    else if (m[2] !== undefined) {
      const n = NODE_BY_ID[m[2].trim()], text = m[3] ?? n?.title ?? m[2]
      out.push(n && live ? <NodeLink key={k++} id={n.id}>{text}</NodeLink> : text)
    } else out.push(<strong key={k++}>{depth < 2 ? parse(m[4], live, depth + 1).map((x, i) => <Fragment key={i}>{x}</Fragment>) : m[4]}</strong>)
    s = s.slice(m.index + m[0].length)
  }
  return out
}

const texCache = new Map<string, string>()
export function texHtml(tex: string, display = false) {
  const k = (display ? 'D' : 'I') + tex; let h = texCache.get(k)
  if (h === undefined) texCache.set(k, h = katex.renderToString(tex.replace(/(\d),(?=\d{3})/g, '$1{,}'), { displayMode: display, throwOnError: false, strict: false }))
  return h
}
/** 独立公式：放不下就缩字，最多缩到六成多；还放不下才横向滚动，右边渐隐提示后面还有 */
function TexBlock({ tex }: { tex: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, inner = el.firstElementChild as HTMLElement
    const fit = () => {
      inner.style.fontSize = ''
      const k = el.clientWidth / el.scrollWidth
      if (k < 1) inner.style.fontSize = `${Math.max(.64, k * .985)}em`
      el.classList.toggle('more', el.scrollWidth > el.clientWidth + 2)
    }
    fit(); document.fonts?.ready.then(fit)
    let w = el.clientWidth; const o = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; fit() } })
    o.observe(el); return () => o.disconnect()
  }, [tex])
  return <div ref={ref} className="tex-d" tabIndex={-1} dangerouslySetInnerHTML={{ __html: texHtml(tex, true) }} />
}
export const Tex = memo(({ tex, display }: { tex: string; display?: boolean }) =>
  display ? <TexBlock tex={tex} /> : <span className="tex" dangerouslySetInnerHTML={{ __html: texHtml(tex) }} />)

/** 行内记号：**重点**、$公式$、[[泉]]。links=false 时泉名只当文字（放在按钮里用） */
export const RichText = memo(({ children, links = true }: { children: string; links?: boolean }) =>
  <>{parse(children, links).map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>)

export function NodeLink({ id, children }: { id: string; children?: ReactNode }) {
  const show = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getClientRects()[0] ?? e.currentTarget.getBoundingClientRect(), below = r.top < 150
    ui().set({ tip: { id, x: r.left + r.width / 2, y: below ? r.bottom : r.top, below } })
  }
  const hide = () => ui().set({ tip: undefined })
  return <a className="nlink" href={to.lesson(id)} onPointerEnter={e => e.pointerType === 'mouse' && show(e)} onPointerLeave={hide} onFocus={e => e.currentTarget.matches(':focus-visible') && show(e)} onBlur={hide} onClick={hide}>{children ?? NODE_BY_ID[id].title}</a>
}

/** 去掉记号，留纯文字（给朗读标签、相似度比较用） */
export const plain = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b ?? NODE_BY_ID[a]?.title ?? a).replace(/\*\*/g, '').replace(/\$([^$]*)\$/g, '$1')

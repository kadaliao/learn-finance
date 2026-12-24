// 查一帧画面里的字：有没有被画边切掉、被人和道具盖住、互相压着、被字幕和操作台挡住。film-check 用。
// 组件外面包一层 <g data-loose> 就不查里面的字（故意遮住的，比如店招）。
export interface TextHit { text: string; kind: '出画' | '被切' | '被盖' | '叠字' | '压字幕'; share: number; by: string; /** 字和裁切边的位置（舞台坐标），用来判断是不是正在动 */ pos: [number, number, number] }
interface R { l: number; t: number; r: number; b: number }
const area = (a: R) => Math.max(0, a.r - a.l) * Math.max(0, a.b - a.t), cross = (a: R, b: R): R => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) })
const alphas = new Map<string, { w: number; h: number; d: Uint8Array } | null>()
/** 图片的透明度小样，用来判断某一点上到底有没有画 */
async function alpha(href: string) {
  if (alphas.has(href)) return alphas.get(href)!
  try { const im = new Image(); im.src = href; await im.decode(); const w = 200, h = Math.max(1, Math.round(200 * im.naturalHeight / im.naturalWidth)), cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3]; alphas.set(href, { w, h, d }) } catch { alphas.set(href, null) }
  return alphas.get(href)!
}
const quad = (m: DOMMatrix, x: number, y: number, w: number, h: number): R => { const p = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => new DOMPoint(a, b).matrixTransform(m)); return { l: Math.min(...p.map(q => q.x)), r: Math.max(...p.map(q => q.x)), t: Math.min(...p.map(q => q.y)), b: Math.max(...p.map(q => q.y)) } }
/** 圆的、随便什么形状的裁切：一点在不在里面，得逐点问 */
interface Cut { inv: DOMMatrix; shapes: SVGGeometryElement[] }
const within = (cuts: Cut[], x: number, y: number) => cuts.every(c => { const p = new DOMPoint(x, y).matrixTransform(c.inv); return c.shapes.some(s => { const m = s.transform.baseVal.consolidate()?.matrix; return s.isPointInFill(m ? p.matrixTransform(DOMMatrix.fromMatrix(m).inverse()) : p) }) })
/** 祖先们裁出来的可见范围（形状不是方的，就取它的外框）、逐点判断用的形状、累计透明度 */
function seen(el: Element, svg: Element, stage: R): { clip: R; o: number; cuts: Cut[] } {
  let clip = stage, o = 1; const cuts: Cut[] = []
  for (let e: Element | null = el; e && e !== svg; e = e.parentElement) {
    o *= +(e.getAttribute('opacity') ?? 1); const c = e.getAttribute('clip-path')?.match(/#([^)"']+)/)?.[1]
    const shapes = c ? [...document.getElementById(c)?.children ?? []].filter((x): x is SVGGeometryElement => x instanceof SVGGeometryElement) : []
    if (shapes.length) { const ctm = (e as SVGGElement).getScreenCTM()!, bs = shapes.map(s => { const b = s.getBBox(), m = s.transform.baseVal.consolidate()?.matrix; return quad(m ? ctm.multiply(m) : ctm, b.x, b.y, b.width, b.height) })
      clip = cross(clip, bs.reduce((a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }))); if (shapes.length > 1 || !(shapes[0] instanceof SVGRectElement)) cuts.push({ inv: ctm.inverse(), shapes }) }
    if (e !== el && e instanceof SVGSVGElement && e.parentElement) clip = cross(clip, quad((e.parentElement as unknown as SVGGElement).getScreenCTM()!, e.x.baseVal.value, e.y.baseVal.value, e.width.baseVal.value, e.height.baseVal.value))
  }
  return { clip, o, cuts }
}
const nameOf = (href: string) => { const m = href.match(/art\/(\w+)\/([\w-]+)/); return m?.[1] === 'cast' ? ({ aman: '阿满', laozhou: '老周', azhou: '阿舟', qianpo: '钱婆婆', husan: '胡三' } as Record<string, string>)[m[2].split('-')[0]] ?? m[2] : `道具 ${m?.[2] ?? '?'}` }

export async function auditText(root: ParentNode): Promise<TextHit[]> {
  const box = root.querySelector('.film-stage')!, svg = box.querySelector('svg')!, s = box.getBoundingClientRect(), stage: R = { l: s.left, t: s.top, r: s.right, b: s.bottom }, k = 1600 / s.width, out: TextHit[] = []
  const all = [...svg.querySelectorAll('text, image')], order = new Map(all.map((e, i) => [e, i])), panel = [...root.querySelectorAll('.film-cap, .film-ask')].map(e => e.getBoundingClientRect())
  const covers = await Promise.all(all.filter((e): e is SVGImageElement => e.tagName === 'image' && !/\/(scenes|scenes-dry|sets)\//.test(e.getAttribute('href') ?? '')).map(async e => ({ e, i: order.get(e)!, ...seen(e, svg, stage), a: await alpha(e.getAttribute('href')!), inv: e.getScreenCTM()!.inverse(), box: e.getBoundingClientRect() })))
  type Txt = { text: string; r: R; i: number; html: boolean; clip: R }; const texts: Txt[] = []
  for (const e of all) if (e.tagName === 'text' && e.textContent?.trim() && !e.closest('[data-loose]')) { const v = seen(e, svg, stage); if (v.o < .5) continue
    // 字框上下留白大，收掉一点再量
    const b = (e as SVGTextElement).getBBox(), r = quad((e as SVGTextElement).getScreenCTM()!, b.x, b.y + b.height * .2, b.width, b.height * .62); texts.push({ text: e.textContent.trim(), r, i: order.get(e)!, html: false, clip: v.clip }) }
  for (const o of root.querySelectorAll('.film-over')) if (+getComputedStyle(o).opacity > .5) for (const e of o.querySelectorAll('.katex-html')) { if (+getComputedStyle(o.firstElementChild ?? o).opacity < .5) continue; const r = e.getBoundingClientRect(); texts.push({ text: '公式 ' + (e.textContent ?? '').slice(0, 14), r: { l: r.left, r: r.right, t: r.top, b: r.bottom }, i: 1e9, html: true, clip: stage }) }
  for (const x of texts) {
    const A = area(x.r) || 1, hit = (kind: TextHit['kind'], share: number, by: string, edge = 0) => out.push({ text: x.text.slice(0, 16), kind, share, by, pos: [(x.r.l - s.left) * k, (x.r.t - s.top) * k, edge * k] })
    const inStage = area(cross(x.r, stage)) / A, vis = area(cross(x.r, x.clip)) / A
    if (inStage <= .03) continue // 整个在画外，等于没画
    if (inStage < .96) hit('出画', 1 - inStage, '画面边缘')
    else if (vis < .94 && vis > .06) hit('被切', 1 - vis, '画轴或 Clip', x.clip.l + x.clip.r)
    if (vis > .06) {
      const near = covers.filter(c => c.i > x.i && c.o > .5 && c.a && area(cross(x.r, { l: c.box.left, r: c.box.right, t: c.box.top, b: c.box.bottom })) > 0), n = new Map<string, number>(), N = 16 * 4
      if (near.length) for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { const px = x.r.l + (x.r.r - x.r.l) * (i + .5) / 16, py = x.r.t + (x.r.b - x.r.t) * (j + .5) / 4
        for (let q = near.length - 1; q >= 0; q--) { const c = near[q]; if (px < c.clip.l || px > c.clip.r || py < c.clip.t || py > c.clip.b || !within(c.cuts, px, py)) continue
          const p = new DOMPoint(px, py).matrixTransform(c.inv), W = c.e.width.baseVal.value, H = c.e.height.baseVal.value, u = Math.floor((p.x - c.e.x.baseVal.value) / W * c.a!.w), w = Math.floor((p.y - c.e.y.baseVal.value) / H * c.a!.h)
          if (u >= 0 && w >= 0 && u < c.a!.w && w < c.a!.h && c.a!.d[w * c.a!.w + u] > 120) { const who = nameOf(c.e.getAttribute('href')!); n.set(who, (n.get(who) ?? 0) + 1); break } } }
      const sum = [...n.values()].reduce((a, b) => a + b, 0) / N; if (sum > .1) hit('被盖', sum, [...n].sort((a, b) => b[1] - a[1]).map(z => z[0]).join('、'))
      for (const p of panel) { const q = area(cross(x.r, { l: p.left, r: p.right, t: p.top, b: p.bottom })) / A; if (q > .15) hit('压字幕', q, '字幕或操作台') }
      for (const y of texts) if (y.i > x.i && y.text !== x.text && area(cross(y.r, y.clip)) > 0) { const q = area(cross(cross(x.r, x.clip), cross(y.r, y.clip))) / Math.min(A, area(y.r) || 1); if (q > .2) hit('叠字', q, `「${y.text.slice(0, 10)}」`) }
    }
  }
  return out
}

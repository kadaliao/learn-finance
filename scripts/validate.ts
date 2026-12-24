// 内容校验。node scripts/validate.ts [riverId|nodeId ...]；不带参数检查全部
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import katex from 'katex'
import { NODES, NODE_BY_ID, CHILDREN, ancestors, depth, RIVERS } from '../src/content/graph.ts'
import type { Lesson, Question } from '../src/content/types.ts'
import { rng } from '../src/lib/rng.ts'

const args = process.argv.slice(2); const errs: string[] = [], warns: string[] = []
// —— 图谱 ——
for (const n of NODES) { for (const p of n.prereqs) { if (!NODE_BY_ID[p]) errs.push(`图谱 ${n.id}: 上游 ${p} 不存在`)
  else if (n.prereqs.some(q => q !== p && NODE_BY_ID[q] && ancestors(q).has(p))) warns.push(`图谱 ${n.id}: 上游 ${p} 是多余的（别的上游已经包含它）`) }
  if (ancestors(n.id).has(n.id)) errs.push(`图谱 ${n.id}: 有环`) }
if (NODES.length !== 72) errs.push(`图谱应有 72 眼泉，现在 ${NODES.length}`)

const text = (v: unknown, out: string[] = []): string[] => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(x => text(x, out)); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'id' && k !== 'kind' && k !== 'type' && k !== 'tex' && k !== 'sym' && text(x, out)); return out }
const len = (s: string) => s.replace(/\$[^$]*\$/g, 'x').replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/\*\*|\s/g, '').length
function tex(where: string, t: string, display = false) { try { katex.renderToString(t, { throwOnError: true, displayMode: display, strict: (code: string) => code === 'unicodeTextInMathMode' ? 'ignore' : 'error' }) } catch (e) { errs.push(`${where}: 公式有误 ${(e as Error).message.slice(0, 120)}`) } }
function inline(where: string, s: string) {
  if ((s.match(/\$/g) ?? []).length % 2) errs.push(`${where}: $ 不成对：${s.slice(0, 40)}`)
  else for (const m of s.matchAll(/\$([^$]+)\$/g)) tex(where, m[1])
  if ((s.match(/\*\*/g) ?? []).length % 2) errs.push(`${where}: ** 不成对：${s.slice(0, 40)}`)
  for (const m of s.matchAll(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g)) if (!NODE_BY_ID[m[1]]) errs.push(`${where}: 链接 [[${m[1]}]] 不存在`)
  if (/[“”‘’]/.test(s)) errs.push(`${where}: 弯引号请改成「」：${s.slice(0, 40)}`)
  if (/undefined|NaN|Infinity|\[object/.test(s)) errs.push(`${where}: 文本里有 undefined/NaN：${s.slice(0, 60)}`)
}
function question(node: string, q: Question) {
  const w = `${node}/${q.id}`
  if (![1, 2, 3].includes(q.level)) errs.push(`${w}: level 只能是 1–3`)
  if (len(q.explain) < 40) errs.push(`${w}: explain 太短（${len(q.explain)} 字）`)
  if (q.type !== 'numeric' && /(选项|答案)\s*[A-D]\b|\b[A-D]\s*(项|对|错|正确|错误)/.test(q.explain)) errs.push(`${w}: 讲解里用字母指代选项，但选项会打乱`)
  if (q.type === 'single' || q.type === 'multi') {
    if (q.options.length < 3 || q.options.length > 5) errs.push(`${w}: 选项数 ${q.options.length}`)
    if (new Set(q.options.map(o => o.text)).size !== q.options.length) errs.push(`${w}: 选项重复`)
    q.options.forEach((o, i) => len(o.why) < 10 && errs.push(`${w}: 选项 ${i} 的 why 太短`))
    const a = q.type === 'single' ? [q.answer] : q.answer
    if (a.some(i => !(i in q.options)) || new Set(a).size !== a.length) errs.push(`${w}: answer 越界或重复`)
    if (q.type === 'multi' && a.length < 2) errs.push(`${w}: 多选题至少两个正确项`)
    if (q.type === 'single') { const L = q.options.map(o => len(o.text)), me = L[q.answer], rest = L.filter((_, i) => i !== q.answer); if (me > 14 && me > 1.6 * Math.max(...rest)) warns.push(`${w}: 正确选项明显最长，一眼就能猜到`) }
  }
  if (q.type === 'order' && (q.items.length < 3 || q.items.length > 6)) errs.push(`${w}: 排序项 3–6 个`)
  if (q.type === 'match' && (q.pairs.length < 3 || q.pairs.length > 5 || new Set(q.pairs.map(p => p[1])).size !== q.pairs.length)) errs.push(`${w}: 配对 3–5 组且右侧不能重复`)
  if (q.type === 'numeric') { const seen = new Set<string>(), e0 = errs.length
    for (let s = 1; s <= 150; s++) { try { const i = q.make(rng(s * 7919)); seen.add(i.stem)
      if (!Number.isFinite(i.answer)) errs.push(`${w}: seed ${s} 答案不是有限数`)
      if (!(i.tol > 0)) errs.push(`${w}: tol 必须 > 0`)
      if (i.steps.length < 2) errs.push(`${w}: steps 至少两步`)
      ;[i.stem, ...i.steps].forEach(t => inline(`${w} seed ${s}`, t))
    } catch (e) { errs.push(`${w}: seed ${s} 抛错 ${(e as Error).message}`) } if (errs.length > e0 + 3) return }
    if (seen.size < 12) errs.push(`${w}: 数字变化太少（150 次只有 ${seen.size} 种题面）`) }
}
const judge: Record<string, boolean[]> = {}
async function lesson(id: string) {
  const n = NODE_BY_ID[id], file = new URL(`../src/content/lessons/${n.river}/${id}.ts`, import.meta.url)
  if (!existsSync(file)) { errs.push(`${id}: 文件不存在`); return }
  let L: Lesson; try { L = (await import(pathToFileURL(file.pathname).href)).default } catch (e) { errs.push(`${id}: 加载失败 ${(e as Error).message.slice(0, 200)}`); return }
  if (L.id !== id) errs.push(`${id}: id 写成了 ${L.id}`)
  const up = Object.keys(L.upstream).sort().join(), want = [...n.prereqs].sort().join()
  if (up !== want) errs.push(`${id}: upstream 应为 [${want}]，写成 [${up}]`)
  text(L).forEach(t => inline(id, t))
  L.body.forEach(b => { if (b.kind === 'formula') { tex(id, b.tex, true); b.legend?.forEach(l => tex(`${id} legend`, l.sym)) } if (b.kind === 'table' && b.rows.some(r => r.length !== b.head.length)) errs.push(`${id}: 表格列数对不上`) })
  if (len(L.essence) > 48) errs.push(`${id}: essence ${len(L.essence)} 字，超了`)
  const hk = len(L.hook); if (hk < 50 || hk > 170) warns.push(`${id}: hook ${hk} 字`)
  const total = L.body.reduce((s, b) => s + text(b).reduce((x, t) => x + len(t), 0), 0); if (total < 650 || total > 1700) warns.push(`${id}: 正文 ${total} 字`)
  if (L.body.filter(b => b.kind === 'h').length < 3) errs.push(`${id}: 正文至少 3 个小节`)
  if (L.example.steps.length < 2) errs.push(`${id}: 例题步骤太少`)
  if (L.pitfalls.length < 2) errs.push(`${id}: 误解至少 2 条`)
  if (L.takeaways.length !== 3) errs.push(`${id}: takeaways 要 3 条`)
  if (L.questions.length < 7) errs.push(`${id}: 题目只有 ${L.questions.length} 道，至少 7 道`)
  if (new Set(L.questions.map(q => q.id)).size !== L.questions.length || L.questions.some(q => !q.id.startsWith(id + '-'))) errs.push(`${id}: 题目 id 重复或前缀不对`)
  if (new Set(L.questions.map(q => q.type)).size < 3) errs.push(`${id}: 题型至少 3 种`)
  ;([1, 2, 3] as const).forEach(l => L.questions.some(q => q.level === l) || errs.push(`${id}: 缺少 level ${l} 的题`))
  L.questions.forEach(q => { question(id, q); if (q.type === 'judge') (judge[n.river] ??= []).push(q.answer) }); return L.questions.length
}
const ids = args.length ? NODES.filter(n => args.includes(n.id) || args.includes(n.river)).map(n => n.id) : NODES.map(n => n.id)
let q = 0; for (const id of ids) q += (await lesson(id)) ?? 0
for (const [r, xs] of Object.entries(judge)) { const t = xs.filter(Boolean).length; if (xs.length >= 5 && Math.min(t, xs.length - t) / xs.length < 0.3) warns.push(`${r}: 判断题 ${t} 对 ${xs.length - t} 错，太偏，会被蒙中`) }
if (args.includes('--graph')) { for (const r of RIVERS) console.log(r.name, NODES.filter(n => n.river === r.id).map(n => `${n.id}@${depth(n.id)}`).join(' ')); console.log('末梢', NODES.filter(n => !CHILDREN[n.id].length).map(n => n.id).join(' ')) }
warns.forEach(w => console.log('提醒', w)); errs.slice(0, 80).forEach(e => console.log('错误', e))
console.log(`${ids.length} 眼泉，${q} 道题，${errs.length} 个错误，${warns.length} 条提醒`); process.exitCode = errs.length ? 1 : 0

import type { Lesson, Question } from '../content/types.ts'
import { rng } from '../lib/rng.ts'
import { plain } from '../app/RichText.tsx'
import { seenOf } from './seen.ts'

export const newSeed = () => Math.floor(Math.random() * 2 ** 31)
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }

/** 从一眼泉的题里挑 5 道：先挑做错过的和没做过的，三个难度都要有，再由浅入深排好 */
export function pickFive(qs: Question[], seed = newSeed()): Question[] {
  const r = rng(seed), rank = (q: Question) => { const s = seenOf(q.id); return s === 0 ? 0 : s === undefined ? 1 : 2 }
  const pool = r.shuffle(qs).sort((a, b) => rank(a) - rank(b)), out: Question[] = []
  for (const l of [1, 2, 3]) { const q = pool.find(x => x.level === l && !out.includes(x)); if (q) out.push(q) }
  for (const q of pool) if (out.length < 5 && !out.includes(q)) out.push(q)
  return out.slice(0, 5).sort((a, b) => a.level - b.level)
}

const STOP = new Set('的是了在和与有就不把这那一个为什么多少怎样你我他它们会要从到也都而再被让来去上下'.split(''))
function grams(s: string) { const t = plain(s).replace(/[^\p{Script=Han}a-zA-Z]/gu, ' '), out = new Set<string>(); for (let i = 0; i < t.length - 1; i++) if (t[i] !== ' ' && t[i + 1] !== ' ' && !(STOP.has(t[i]) || STOP.has(t[i + 1]))) out.add(t.slice(i, i + 2)); return out }
export const stemOf = (q: Question, seed = 1) => q.type === 'numeric' ? q.make(rng(seed)).stem : q.stem

/** 这道题最该回看讲解的哪一节：比较用词的重合，常见词降权 */
export function sectionFor(lesson: Lesson, q: Question): { index: number; title: string } | undefined {
  const secs: { title: string; text: string }[] = []
  for (const b of lesson.body) { if (b.kind === 'h') { secs.push({ title: b.text, text: b.text + b.text }); continue }
    if (!secs.length) continue
    secs.at(-1)!.text += ' ' + (b.kind === 'p' ? b.text : b.kind === 'list' ? b.items.join(' ') : b.kind === 'note' ? b.title + b.text : b.kind === 'table' ? [b.head, ...b.rows].flat().join(' ') : (b.caption ?? '') + (b.legend ?? []).map(l => l.mean).join(' ')) }
  if (!secs.length) return
  const G = secs.map(s => grams(s.text)), extra = q.type === 'single' || q.type === 'multi' ? q.options.map(o => o.text).join(' ') : q.type === 'order' ? q.items.join(' ') : q.type === 'match' ? q.pairs.flat().join(' ') : ''
  const want = grams(stemOf(q) + ' ' + q.explain + ' ' + extra)
  const score = G.map(g => { let s = 0; for (const w of want) if (g.has(w)) s += 1 / G.filter(x => x.has(w)).length; return s / Math.sqrt(g.size + 20) })
  const index = score.indexOf(Math.max(...score)); return { index, title: secs[index].title }
}
/** 错题回顾里，说清楚正确答案是什么 */
export function answerOf(q: Question, seed: number): string[] {
  switch (q.type) {
    case 'numeric': return q.make(rng(seed)).steps
    case 'single': return [`应该选：${q.options[q.answer].text}`]
    case 'multi': return [`应该选：${q.answer.map(i => q.options[i].text).join('；')}`]
    case 'judge': return [`这句话是${q.answer ? '对' : '错'}的。`]
    case 'order': return [`正确的先后：${q.items.join('，然后')}`]
    case 'match': return q.pairs.map(p => `${p[0]}：${p[1]}`)
  }
}
/** 讲解里点名的上游，用来建议回头补哪一眼泉 */
export const linked = (q: Question) => [...q.explain.matchAll(/\[\[([^\]|]+)/g)].map(m => m[1].trim())

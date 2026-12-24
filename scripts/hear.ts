// 比对台词和听写：同音字放过，增、漏、改字一个个列出来，数字单独判。voice.ts 用。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export interface Verdict { /** 数字对不上，要重录 */ number: boolean; /** 要人听一遍 */ look: boolean; /** 改了哪些，比如「收→送」「漏 又」 */ diffs: string[]; /** 只差平翘舌、前后鼻音、n/l：多半是听写的问题 */ near: boolean; /** 只多、少、换了啊呢吧、哎哼嘿这类语气词，意思没变 */ mood: boolean }
const han = (s: string) => s.replace(/[^\u4e00-\u9fff]/g, '')
const NUM = '零一二三四五六七八九', DIGIT = new Set([...NUM + '两十百千万亿点半'])
/** 系统自带的转写一个字只给一个音，常见多音字补在这里 */
const MORE: Record<string, string> = { 行: 'hang', 还: 'huan', 长: 'zhang', 重: 'chong', 得: 'dei', 了: 'liao', 着: 'zhao', 地: 'de', 的: 'di', 都: 'du', 乐: 'yue', 数: 'shu', 调: 'tiao diao', 称: 'chen', 嗯: 'en', 哪: 'nei', 那: 'nei', 这: 'zhei', 谁: 'shei shui', 差: 'chai', 折: 'she', 薄: 'bao bo', 给: 'ji', 没: 'mo', 传: 'zhuan', 会: 'kuai', 中: 'zhong', 便: 'pian', 率: 'lv shuai', 石: 'dan', 车: 'ju', 剥: 'bao bo', 藏: 'zang', 露: 'lou', 熟: 'shou', 尽: 'jin', 似: 'shi', 角: 'jue', 朝: 'zhao', 降: 'xiang', 什: 'shi', 么: 'me', 啥: 'sha' }
const LOOSE = [/[啊呀哪哇呐]/g, /[嗐嗨咳唉哎诶欸嘿]/g, /[他她它]/g, /[呵哈]/g] // 语气词、代词，各算一类

/** 全部常用字的音一次查好，存在 .shots 里，以后直接读。查不了（不是 mac）就只认同一个字 */
const BOOK = new URL('../.shots/film/.voice/pinyin.json', import.meta.url).pathname
function load(): Map<string, string[]> {
  let raw: Record<string, string> = {}
  if (existsSync(BOOK)) raw = JSON.parse(readFileSync(BOOK, 'utf8'))
  else try {
    const all = Array.from({ length: 0x9fa6 - 0x4e00 }, (_, i) => String.fromCharCode(0x4e00 + i)), out = execFileSync('osascript', ['-l', 'JavaScript', '-e', "function run(a){ObjC.import('Foundation');return ObjC.unwrap($(Array.from(a[0]).join(' ')).stringByApplyingTransformReverse('Any-Latin',false))}", all.join('')], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split(' ')
    if (out.length === all.length) { raw = Object.fromEntries(all.map((c, i) => [c, out[i].normalize('NFD').replace(/u\u0308/g, 'v').replace(/[\u0300-\u036f]/g, '')])); mkdirSync(dirname(BOOK), { recursive: true }); writeFileSync(BOOK + process.pid, JSON.stringify(raw)); renameSync(BOOK + process.pid, BOOK) }
  } catch { /* 没有 osascript */ }
  return new Map(Object.entries(raw).map(([c, p]) => [c, [...new Set([p, ...(MORE[c] ?? '').split(' ').filter(Boolean)])]]))
}
let book: Map<string, string[]> | undefined
const fuzzy = (p: string) => p.replace(/^([zcs])h/, '$1').replace(/^l/, 'n').replace(/ng$/, 'n').replace(/^f/, 'h')
/** 0 同音  1 近音  2 不同 */
function apart(a: string, b: string): 0 | 1 | 2 {
  if (a === b) return 0; if (DIGIT.has(a) && DIGIT.has(b)) return a + b === '二两' || a + b === '两二' ? 0 : 2
  book ??= load(); const x = book.get(a) ?? [], y = book.get(b) ?? []; if (x.some(p => y.includes(p))) return 0
  return x.some(p => y.some(q => fuzzy(p) === fuzzy(q))) ? 1 : 2
}
/** 阿拉伯数字换成念法：800 → 八百，4% → 百分之四 */
export function sayNum(s: string): string {
  const four = (n: number, lead: boolean): string => { let r = '', gap = false; for (const [u, w] of [[1000, '千'], [100, '百'], [10, '十'], [1, '']] as const) { const d = Math.floor(n / u) % 10; if (d) { r += (gap || lead && !r && u < 1000 ? '零' : '') + NUM[d] + w; gap = false } else if (r) gap = true } return r }
  const int = (n: number): string => n === 0 ? '零' : (n >= 1e8 ? int(Math.floor(n / 1e8)) + '亿' : '') + (n % 1e8 >= 1e4 ? four(Math.floor(n % 1e8 / 1e4), n >= 1e8) + '万' : '') + (n % 1e4 ? four(n % 1e4, n >= 1e4) : '')
  return s.replace(/(\d)[,，](?=\d{3})/g, '$1').replace(/(\d+)(?:\.(\d+))?(\s*[%％])?/g, (_, a: string, b?: string, p?: string) => { const w = (a.length > 1 && a[0] === '0' ? [...a].map(d => NUM[+d]).join('') : int(+a)).replace(/^一十/, '十') + (b ? '点' + [...b].map(d => NUM[+d]).join('') : ''); return p ? '百分之' + w : w })
}
const norm = (s: string) => { let t = han(sayNum(s).replace(/〇/g, '零').replace(/儿(?!子|女|童|孙)/g, '')); for (const r of LOOSE) t = t.replace(r, m => r.source[1] === m ? m : r.source[1]); return [...t] }

export function compare(want: string, heard: string): Verdict {
  const a = norm(want), b = norm(heard), W = b.length + 1
  const cost = new Float64Array((a.length + 1) * W); for (let i = 0; i <= a.length; i++) for (let j = 0; j <= b.length; j++) cost[i * W + j] = !i ? j : !j ? i : Math.min(cost[(i - 1) * W + j] + 1, cost[i * W + j - 1] + 1, cost[(i - 1) * W + j - 1] + [0, .6, 1.1][apart(a[i - 1], b[j - 1])])
  const ops: { x: string; y: string; near: boolean; num: boolean }[] = []
  // 单独一个「一」（看一看）不当数字
  const isNum = (s: string[], k: number) => DIGIT.has(s[k]) && s[k] !== '点' && (s[k] !== '一' && s[k] !== '半' || DIGIT.has(s[k - 1]) || DIGIT.has(s[k + 1]))
  for (let i = a.length, j = b.length; i || j;) {
    const c = cost[i * W + j], d = i && j ? apart(a[i - 1], b[j - 1]) : 2
    if (i && j && Math.abs(c - cost[(i - 1) * W + j - 1] - [0, .6, 1.1][d]) < 1e-9) { if (d) ops.push({ x: a[i - 1], y: b[j - 1], near: d === 1, num: isNum(a, i - 1) || isNum(b, j - 1) }); i--; j-- }
    else if (i && Math.abs(c - cost[(i - 1) * W + j] - 1) < 1e-9) { ops.push({ x: a[i - 1], y: '', near: false, num: isNum(a, i - 1) }); i-- }
    else { ops.push({ x: '', y: b[j - 1], near: false, num: isNum(b, j - 1) }); j-- }
  }
  const soft = (c: string) => !c || '啊呢啦吧嘛了哦嗯吗嗐呵咦哼嚯啧哟喂噢'.includes(c)
  ops.reverse(); const mood = ops.length > 0 && ops.every(o => soft(o.x) && soft(o.y)), number = ops.some(o => o.num && !o.near), near = ops.length > 0 && ops.every(o => o.near), strict = a.length <= 8 || a.some((_, k) => isNum(a, k))
  return { number, near, mood, look: number || (strict ? ops.length > 0 : ops.filter(o => !o.near).length >= 2 || ops.length >= 3), diffs: ops.map(o => !o.y ? `漏 ${o.x}` : !o.x ? `多 ${o.y}` : `${o.x}→${o.y}`) }
}

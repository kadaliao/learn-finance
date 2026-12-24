// 检查影片，出故事板。
//   node scripts/film-check.ts [id…]                 检查（查全部写 --all）：契约、分支、字数、时长、念法、每拍渲染
//                                                   连同画面里的字：出画、被人或道具盖住、叠在一起。--fast 不开浏览器，跳过这一项
//   node scripts/film-check.ts <id> --board          每拍一格 → .shots/film/<id>.jpg   （--n 3 每拍三格；--vars line:rate,guess:9000 看别的分支，互动拍也用这个值）
//   node scripts/film-check.ts <id> --grid <拍id>:<t>,<拍id>:<t> --vars 'a:1|a:2'   同样几帧 × 几条分支，一条分支一行 → .shots/film/<id>-grid.jpg   （t 是秒或 50%）
//   node scripts/film-check.ts <id> --strip <拍id>   这一拍的 12 个连续帧 → .shots/film/<id>-<拍id>.jpg   （--n 改格数）
//   node scripts/film-check.ts <id> --frame <拍id> [--t 2.5|50%]   一张 1600×900 大图 → .shots/film/<id>-<拍id>-<t>.jpg
import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Film, Line, Vars, VoiceManifest } from '../src/film/types.ts'
import { NODE_BY_ID } from '../src/content/graph.ts'
// @ts-ignore 纯 js 工具
import { ROOT, chrome, cli, filmFiles, loader, mk, openFilm, serve, stop, varsOf } from './film-lib.mjs'

const { ids, has, opt }: { ids: string[]; has(k: string): boolean; opt(k: string): string | undefined } = cli({ fast: 0, board: 0, strip: 1, frame: 1, grid: 1, n: 1, vars: 1, t: 1 }, 2), files: Record<string, string> = filmFiles()
const disk = new Map<string, boolean>(), onDisk = (href: string) => { let ok = disk.get(href); if (ok === undefined) disk.set(href, ok = existsSync(ROOT + 'public/' + href.replace(/^\.?\//, ''))); return ok }
const voiceOf = (id: string): VoiceManifest => { const p = `${ROOT}public/film/${id}/voice.json`; return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {} }

if (has('board') || has('strip') || has('frame') || has('grid')) await pictures(); else await check()

/** FILM_URL 指着别人的 dev server 时，页面会因为有人存文件而刷新。碰上了就重来一次 */
async function again<T>(f: () => Promise<T>): Promise<T> {
  try { return await f() } catch (e) { if (!/context was destroyed|navigat|has been closed|detached|__\w+\)?\.?.* is not a function/i.test((e as Error).message)) throw e; console.log('   （页面中途刷新了，重来一次）'); await new Promise(r => setTimeout(r, 2000)); return f() }
}
async function check() {
  const L = await loader(), eng = await L.load('/src/film/engine.ts') as typeof import('../src/film/engine.ts'); let bad = 0
  const S = has('fast') ? null : await serve(), B = S && await chrome()
  for (const id of ids) {
    const err: string[] = [], warn: string[] = []
    try {
      if (!files[id]) throw new Error('没有这部影片')
      const film = (await L.load(files[id])).default as Film, asks = film.beats.filter(eng.isAsk), voice = voiceOf(id), names = new Set<string>()
      if (film.id !== id) err.push(`id 是 ${film.id}，文件名是 ${id}`)
      if (id !== 'prologue') { const n = NODE_BY_ID[id]; if (!n) err.push('图谱里没有这个知识点'); else if (!files[id].includes(`/${n.river}/`)) err.push(`应该放在 films/${n.river}/ 下`) }
      for (const b of film.beats) { if (names.has(b.id)) err.push(`拍名重复：${b.id}`); names.add(b.id); if (!/^[a-z][\w-]*$/i.test(b.id)) err.push(`拍名只用字母数字：${b.id}`) }
      const [lo, hi] = id === 'prologue' ? [1, 1] : [2, 3]; if (asks.length < lo || asks.length > hi) err.push(`互动点 ${asks.length} 个，应为 ${lo}–${hi} 个`)
      if (eng.isAsk(film.beats[0])) warn.push('第一拍就停下来问，前面先给一个麻烦')
      for (const a of asks) {
        if (a.kind === 'choose') { if (!a.options.some(o => o.id === a.auto)) err.push(`${a.id}: auto「${a.auto}」不在选项里`); if (a.options.length > 4) err.push(`${a.id}: 选项太多`); if (new Set(a.options.map(o => o.id)).size < a.options.length) err.push(`${a.id}: 选项 id 重复`) }
        else { for (const [k, v] of [['start', a.start], ['auto', a.auto]] as const) if (v < a.min || v > a.max || Math.abs((v - a.min) / a.step - Math.round((v - a.min) / a.step)) > 1e-6) err.push(`${a.id}: ${k}=${v} 不在 ${a.min}–${a.max} 步长 ${a.step} 的格子上`); if (!a.show.includes('{}')) err.push(`${a.id}: show 里要有 {}`); if (a.kind === 'guess' && (a.truth < a.min || a.truth > a.max)) err.push(`${a.id}: truth 超出可猜范围`); if (a.bands && a.bands[a.bands.length - 1].max < a.max) err.push(`${a.id}: bands 没盖到 max`) }
        if ([...a.prompt].length > 34) warn.push(`${a.id}: prompt ${[...a.prompt].length} 字，手机上会折三行`)
      }
      for (const [i, b] of film.beats.entries()) if (eng.isVariant(b.lines)) {
        const v = b.lines, a = asks.find(x => x.id === v.by); if (!a) { err.push(`${b.id}: by「${v.by}」不是互动点`); continue }
        if (film.beats.indexOf(a) > i) err.push(`${b.id}: 依赖的 ${v.by} 在它后面`)
        const can = eng.bandIds(a); if (!can.length) err.push(`${b.id}: ${v.by} 是 dial 但没写 bands，没法分支`)
        for (const k of Object.keys(v.cases)) if (!can.includes(k)) err.push(`${b.id}: 分支「${k}」永远走不到，可用的是 ${can.join(' / ')}`)
        const miss = can.filter(k => !v.cases[k]); if (miss.length) warn.push(`${b.id}: ${miss.join('、')} 走 fallback`)
      }
      // 台词：念法、字数
      const len = (l: Line) => (l.text.match(/[\u4e00-\u9fff]/g) ?? []).length + (l.text.match(/\d+(?:\.\d+)?/g) ?? []).length * 2
      for (const { key, line } of eng.allLines(film)) {
        const say = line.read ?? line.text, odd = say.match(/[A-Za-z%×÷=＝+＋\-−–\/^√≈<>＜＞*_$²³½]/g); if (odd) err.push(`${key}: 「${say.slice(0, 20)}」里有念不准的 ${[...new Set(odd)].join(' ')}，写 read`)
        if (/\d/.test(say)) warn.push(`${key}: 数字按念法写进 read（${say.match(/\d[\d.,]*/)![0]}）`)
        const v = voice[key], pace = v ? len(line) / v.dur : 4; if (v && len(line) > 5 && (pace < 2.3 || pace > 7.5)) warn.push(`${key}: 念得太${pace < 4 ? '慢' : '快'}（${len(line)} 字 ${v.dur.toFixed(1)} 秒），用 voice.ts --redo ${key} 重录，或换个 style`)
        if (len(line) > 46) warn.push(`${key}: 一句 ${len(line)} 字，拆开`)
      }
      // 每条分支都算一遍：总字数、时长；并把每拍渲染几帧
      const paths: Vars[] = [{}]; for (const a of asks) if (eng.bandIds(a).length && film.beats.some(b => eng.isVariant(b.lines) && b.lines.by === a.id)) { const base = [...paths]; paths.length = 0; for (const p of base) for (const v of values(a)) paths.push({ ...p, [a.id]: v }) }
      const counts = paths.map(p => eng.buildPlan(film, p, voice).beats.reduce((s, b) => s + b.lines.reduce((x, l) => x + len(l.line), 0), 0)), mx = Math.max(...counts), mn = Math.min(...counts), plan = eng.buildPlan(film, {}, voice)
      const range = id === 'prologue' ? [180, 340] : [260, 420]; if (mn < range[0] || mx > range[1]) err.push(`台词 ${mn}${mx > mn ? `–${mx}` : ''} 字，应在 ${range.join('–')} 之间`)
      for (const p of plan.beats) { if (p.beat.kind === 'shot' && (p.dur < 3.2 || p.dur > 15.5)) (p.dur > 18 ? err : warn).push(`${p.beat.id}: 这一镜 ${p.dur.toFixed(1)} 秒，应在 4–14 秒`) }
      let frames = 0; const tried = new Set<string>()
      for (const picks of [...paths, ...asks.flatMap(a => values(a).map(v => ({ [a.id]: v })))]) { const pl = eng.buildPlan(film, picks, voice)
        for (const b of pl.beats) for (const q of [0, .02, .13, .31, .5, .72, .9, 1]) {
          const sig = `${b.index}|${q}|${JSON.stringify(picks)}`; if (tried.has(sig)) continue; tried.add(sig)
          try { const live = eng.isAsk(b.beat) ? (b.beat.kind === 'choose' && q < .6 ? '' : picks[b.beat.id]) : undefined, html = renderToStaticMarkup(createElement('svg', null, b.beat.scene(eng.ctxAt(pl, b.index, b.dur * q, live, q === 1 ? 1 : -1)))); frames++
            const m = html.search(/NaN|undefined|Infinity|\[object/); if (m >= 0) { err.push(`${b.beat.id} @${Math.round(q * 100)}% ${JSON.stringify(picks)}: 出现 ${html.slice(Math.max(0, m - 50), m + 24)}`); break }
            for (const h of html.matchAll(/href="([^"]+\.webp)"/g)) if (!onDisk(h[1])) { err.push(`${b.beat.id}: 图片不存在 ${h[1]}`); break }
            const small = [...html.matchAll(/<text[^>]*font-size="([\d.]+)"[^>]*>([^<]*)/g)].filter(x => +x[1] < 34 && x[2].trim()); if (small.length && q === .5) warn.push(`${b.beat.id}: 有 ${(+small[0][1]).toFixed(0)}px 的小字「${small[0][2].slice(0, 8)}」（若镜头推近了可忽略）`)
          } catch (e) { err.push(`${b.beat.id} @${Math.round(q * 100)}% ${JSON.stringify(picks)}: ${(e as Error).message}`); break }
        } }
      if (S && B && !err.length) warn.push(...await again(() => words(S.url, B, id, film, asks, paths)))
      // 封面会不会剧透：在第一个猜数之后，或者画面上写着答案
      const g = asks.find(a => a.kind === 'guess'), pi = film.poster ? film.beats.findIndex(b => b.id === film.poster!.beat) : 0
      if (film.poster && pi < 0) err.push(`poster 指的拍「${film.poster.beat}」不存在`)
      else if (g && g.kind === 'guess') {
        const gi = film.beats.indexOf(g as never), b = plan.beats[pi], html = renderToStaticMarkup(createElement('svg', null, b.beat.scene(eng.ctxAt(plan, pi, film.poster?.t ?? b.dur / 2)))), nums = [...html.matchAll(/>([^<]*\d[^<]*)</g)].flatMap(m => m[1].match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(x => +x.replace(/,/g, '')), hit = nums.find(x => x === g.truth || g.truth >= 100 && Math.abs(x / g.truth - 1) < .005)
        if (pi > gi || hit !== undefined) warn.push(`封面可能剧透：${b.beat.id}${pi > gi ? ` 在猜数 ${g.id} 之后` : ''}${hit !== undefined ? `${pi > gi ? '，' : ' '}画面上写着答案 ${hit}` : ''}`)
      }
      const need = eng.allLines(film), got = need.filter(x => voice[x.key]).length
      console.log(`${err.length ? '✗' : '✓'} ${id}「${film.title}」 ${film.beats.length} 拍 ${plan.total.toFixed(0)} 秒 台词 ${mn}${mx > mn ? `–${mx}` : ''} 字 互动 ${asks.length} 试渲 ${frames} 帧 配音 ${got}/${need.length}`)
    } catch (e) { err.push((e as Error).stack?.split('\n').slice(0, 4).join('\n') ?? String(e)); console.log(`✗ ${id}`) }
    ;[...new Set(err)].forEach(x => console.log('   错  ' + x)); [...new Set(warn)].forEach(x => console.log('   提醒 ' + x)); bad += err.length ? 1 : 0
  }
  await B?.close(); await S?.close(); await L.close(); process.exit(bad ? 1 : 0)
}
/** 画面里的字有没有毛病。正在移动的不算，只报停得住、看得见的 */
async function words(url: string, B: import('playwright-core').Browser, id: string, film: Film, asks: import('../src/film/types.ts').Ask[], paths: Vars[]): Promise<string[]> {
  type Hit = { text: string; kind: string; share: number; by: string; pos: number[]; beat: string; i: number; k: number; last: boolean; t: number; live?: string; vars?: string }
  const errs: string[] = [], p = await openFilm(B, url, id, 'audit=1', { width: 960, height: 540 }, errs), hits: Hit[] = [], step = .5
  const go = async (v: Vars, only: number[] | null) => { const s = Object.entries(v).map(([k, x]) => `${k}:${x}`).join(','); for (const h of await p.evaluate(([v, s, o]: readonly [Vars, number, number[] | null]) => (window as unknown as { __audit(...a: unknown[]): Promise<Hit[]> }).__audit(v, s, o), [v, step, only] as const)) hits.push({ ...h, vars: s }) }
  // 默认走法看全片；别的走法只看互动点之后的几拍
  await go({}, null)
  for (const a of asks) { const from = film.beats.indexOf(a as never), only = film.beats.map((_, i) => i).filter(i => i > from && i <= from + 4); for (const v of values(a)) if (v !== a.auto && (a.kind === 'choose' || paths.some(q => q[a.id] === v) || v === a.min || v === a.max)) await go({ [a.id]: v }, only) }
  await p.close()
  const by = new Map<string, Hit[]>(); for (const h of hits) { const k = [h.beat, h.text, h.kind, h.vars].join('|'); by.set(k, [...by.get(k) ?? [], h]) }
  const out = new Map<string, string>()
  for (const g of by.values()) { const still = g.filter(h => { if (h.live !== undefined) return true; const q = g.find(x => x.k === h.k - 1 && x.live === undefined) ?? g.find(x => x.k === h.k + 1 && x.live === undefined); return h.last && !q ? true : !!q && Math.abs(q.pos[0] - h.pos[0]) + Math.abs(q.pos[1] - h.pos[1]) < 26 * step * 2 && Math.abs(q.pos[2] - h.pos[2]) < 30 })
    if (!still.length) continue; const h = still.reduce((a, b) => b.share > a.share ? b : a), t = still.map(x => x.t), key = [h.beat, h.text, h.kind].join('|')
    if (!out.has(key)) out.set(key, `${h.beat}: 字「${h.text}」${h.kind} ${Math.round(h.share * 100)}%（${h.by}） ${h.live !== undefined ? `停在互动点${h.live ? `、拨到 ${h.live}` : ''}` : `第 ${Math.min(...t).toFixed(1)}–${Math.max(...t).toFixed(1)} 秒`}${h.vars ? `，选 ${h.vars}` : ''}`) }
  return [...out.values(), ...new Set(errs)]
}
function values(a: import('../src/film/types.ts').Ask): (string | number)[] {
  if (a.kind === 'choose') return a.options.map(o => o.id)
  const snap = (v: number) => Math.min(a.max, Math.max(a.min, a.min + Math.round((v - a.min) / a.step) * a.step)), vs = [a.min, a.max, a.start]
  if (a.bands) a.bands.forEach((b, i) => vs.push(snap(b.max), snap(((a.bands![i - 1]?.max ?? a.min) + b.max) / 2))); if (a.kind === 'guess') vs.push(snap(a.truth))
  return [...new Set(vs)]
}

async function pictures() {
  if (ids.length > 1 || has('all')) stop('出图一次只能一部片子')
  { // 名字写错当场就说，别等浏览器
    const L = await loader(), film = (await L.load(files[ids[0]])).default as Film, names = film.beats.map(b => b.id), shots = has('grid') ? opt('grid')!.split(',').map(s => s.split(':')) : [[opt('strip') ?? opt('frame'), opt('t')]]; await L.close()
    for (const [b, t] of shots) { if (b && !names.includes(b) && !(+b >= 0 && +b < names.length)) stop(`${film.id} 没有「${b}」这一拍，有：${names.join(' ')}`); if (t && !/^\d+(\.\d+)?%?$/.test(t)) stop(`时间写秒数或百分比，比如 2.5、80%，不能是「${t}」`) }
    for (const w of (opt('vars') ?? '').split(has('grid') ? '|' : '\n')) varsOf(film, w)
  }
  const S = await serve(), b = await chrome(), id = ids[0], errs: string[] = [], vars = opt('vars') && !has('grid') ? `&vars=${opt('vars')}` : ''; let code = 0
  try { await again(async () => {
    if (has('grid')) {
      const shots = opt('grid')!.split(',').map(s => s.split(':')), ways = (opt('vars') || '').split('|'), cells: string[] = [], esc = (s: string) => s.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')
      for (const w of ways) for (const [beat, t = '50%'] of shots) { const p = await openFilm(b, S.url, id, `beat=${beat}&t=${encodeURIComponent(t)}${w ? `&vars=${w}` : ''}`, { width: 960, height: 540 }, errs); cells.push(`<div><img width=484 src="data:image/jpeg;base64,${(await p.screenshot({ type: 'jpeg', quality: 86 })).toString('base64')}"><div><b style="color:#d8ae56">${esc(beat)}</b> t=${esc(t)}　${esc(w)}</div></div>`); await p.close() }
      const sheet = await b.newPage({ viewport: { width: shots.length * 492 + 10, height: 600 } }), out = `${mk(ROOT + '.shots/film')}/${id}-grid.jpg`
      await sheet.setContent(`<body style="margin:0;padding:8px;background:#0a1d29;color:#f1e5c6;font:14px/1.45 'PingFang SC';display:grid;grid-template-columns:repeat(${shots.length},484px);gap:8px">${cells.join('')}</body>`); await sheet.screenshot({ path: out, type: 'jpeg', quality: 84, fullPage: true }); console.log(out)
    } else if (has('frame')) {
      const beat = opt('frame'), t = opt('t') ?? '50%', out = `${mk(ROOT + '.shots/film')}/${id}-${beat}-${t.replace('%', 'p')}.jpg`
      const p = await openFilm(b, S.url, id, `beat=${beat}&t=${encodeURIComponent(t)}${vars}`, { width: 1600, height: 900 }, errs); await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log(out)
    } else {
      const strip = opt('strip'), n = +(opt('n') ?? (strip ? 12 : 1)), W = 640
      const p = await openFilm(b, S.url, id, `cells=${n}${strip ? `&beat=${strip}` : ''}${vars}`, { width: W, height: W * 9 / 16 }, errs)
      const cells: { label: string; lines: string[] }[] = await p.evaluate(() => (window as unknown as { __cells: unknown }).__cells), shots: string[] = []
      for (let i = 0; i < cells.length; i++) { await p.evaluate((i: number) => (window as unknown as { __cell(i: number): Promise<void> }).__cell(i), i); shots.push((await p.screenshot({ type: 'jpeg', quality: 86 })).toString('base64')) }
      const cols = strip ? 4 : n > 1 ? Math.min(n, 4) : 3, sheet = await b.newPage({ viewport: { width: cols * 492 + 10, height: 600 } }), esc = (s: string) => s.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')
      await sheet.setContent(`<body style="margin:0;padding:8px;background:#0a1d29;color:#f1e5c6;font:14px/1.45 'PingFang SC';display:grid;grid-template-columns:repeat(${cols},484px);gap:8px;align-items:start">${cells.map((c, i) => `<div><img width=484 src="data:image/jpeg;base64,${shots[i]}"><div><b style="color:#d8ae56">${esc(c.label)}</b>${c.lines.map(l => `<div>${esc(l)}</div>`).join('')}</div></div>`).join('')}</body>`)
      const out = `${mk(ROOT + '.shots/film')}/${id}${strip ? '-' + strip : ''}.jpg`; await sheet.screenshot({ path: out, type: 'jpeg', quality: 84, fullPage: true }); console.log(out)
    }
  }) } catch (e) { errs.push((e as Error).message) } finally { await b.close(); await S.close() }
  if (errs.length) { console.log([...new Set(errs)].slice(0, 12).join('\n')); code = 1 }
  process.exit(code)
}

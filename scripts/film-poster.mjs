// 影片封面 → public/film/<id>/poster.webp（1280×720），外加片名清单 public/film/cards.json。
//   node scripts/film-poster.mjs [id…] [--all]      只做缺的和影片改过的；--all 全部重做
import { existsSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { ROOT, chrome, mk, openFilm, serve } from './film-lib.mjs'
const argv = process.argv.slice(2), ids = argv.filter(a => !a.startsWith('--')), OUT = ROOT + 'public/film/', CARDS = OUT + 'cards.json', t0 = Date.now()
const files = Object.fromEntries(readdirSync(ROOT + 'src/film/films', { recursive: true }).filter(f => f.endsWith('.tsx') && !f.split('/').pop().startsWith('_')).map(f => [f.split('/').pop().replace('.tsx', ''), ROOT + 'src/film/films/' + f]))
const old = existsSync(CARDS) ? JSON.parse(readFileSync(CARDS, 'utf8')) : {}, cards = Object.fromEntries(Object.entries(old).filter(([id]) => files[id])), pic = id => `${OUT}${id}/poster.webp`
const todo = (ids.length ? ids : Object.keys(files)).filter(id => files[id] ? argv.includes('--all') || !cards[id] || !existsSync(pic(id)) || statSync(pic(id)).mtimeMs < statSync(files[id]).mtimeMs : console.log('没有影片 ' + id))
console.log(`${Object.keys(files).length} 部，要做 ${todo.length} 张`)
let bad = 0, kb = 0
if (todo.length) { const S = await serve(), b = await chrome(), n = todo.length
  try { await Promise.all(Array.from({ length: 3 }, async () => { for (let id = todo.shift(); id; id = todo.shift()) { const errs = []; let page
    try { page = await openFilm(b, S.url, id, 'poster=1', { width: 1280, height: 720 }, errs); if (errs.length) throw new Error(errs[0])
      const { data } = await (await page.context().newCDPSession(page)).send('Page.captureScreenshot', { format: 'webp', quality: 80 }), buf = Buffer.from(data, 'base64')
      mk(OUT + id); writeFileSync(pic(id) + '.tmp', buf); renameSync(pic(id) + '.tmp', pic(id)); cards[id] = JSON.parse(await page.evaluate(() => document.body.dataset.card)); kb += buf.length / 1024; console.log(`  ${id}  ${(buf.length / 1024).toFixed(0)} KB`)
    } catch (e) { bad++; console.log(`  ✗ ${id}: ${e.message.split('\n')[0]}`) } finally { await page?.close() } } })) } finally { await b.close(); await S.close() }
  console.log(`做好 ${n - bad} 张，共 ${kb.toFixed(0)} KB`) }
writeFileSync(CARDS + '.tmp', JSON.stringify(Object.fromEntries(Object.keys(cards).sort().map(k => [k, cards[k]])))); renameSync(CARDS + '.tmp', CARDS)
console.log(`cards.json ${Object.keys(cards).length} 部  用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`); process.exit(bad ? 1 : 0)

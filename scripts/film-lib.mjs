// 影片脚本共用：起一个只给自己用的 vite、开无头 Chrome。
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
export const ROOT = new URL('..', import.meta.url).pathname
/** 全部影片：片名 → 文件。样张 _kit 也认，但不算在「全部」里 */
export const filmFiles = () => Object.fromEntries(readdirSync(ROOT + 'src/film/films', { recursive: true }).filter(f => f.endsWith('.tsx') && (f === '_kit.tsx' || !f.split('/').pop().startsWith('_'))).map(f => [f.split('/').pop().replace('.tsx', ''), '/src/film/films/' + f]))
export const allFilms = () => Object.keys(filmFiles()).filter(x => x !== '_kit')
export const stop = m => { console.error('✗ ' + m); process.exit(2) }
/** 读命令行。不认识的参数、不存在的片名当场报错退出，--help 打印脚本开头的说明。
 *  known 是 { 参数名: 0 开关 | 1 后面必须跟值 | 2 可跟可不跟 }；films：0 不收片名，1 正好一部，2 一部或多部，要全部得写 --all */
export function cli(known, films = 0) {
  const argv = process.argv.slice(2), val = {}, rest = [], all = { ...known, ...(films === 2 ? { all: 0 } : {}) }, names = Object.keys(all).map(k => '--' + k).join(' ')
  if (argv.includes('--help') || argv.includes('-h')) { const src = readFileSync(process.argv[1], 'utf8').split('\n'), n = src.findIndex(l => !l.startsWith('//')); console.log(src.slice(0, n).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0) }
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('-')) { rest.push(a); continue }
    const k = a.slice(2); if (!a.startsWith('--') || !Object.hasOwn(all, k)) stop(`不认识的参数 ${a}。可用的：${names || '没有'}；--help 看说明`)
    const next = argv[i + 1], follow = next !== undefined && !next.startsWith('--'); if (all[k] === 1 && !follow) stop(`--${k} 后面要跟一个值`)
    val[k] = all[k] && follow ? argv[++i] : '' }
  const has = k => k in val, opt = (k, d) => val[k] || d, files = filmFiles()
  if (films === 1 && !rest.length) stop('没写片名。--help 看说明')
  if (films === 2 && !rest.length && !has('all')) stop('没写片名。要跑全部影片，写 --all')
  const ids = films === 1 ? rest.slice(0, 1) : films === 2 ? rest : []; for (const id of ids) if (!files[id]) { const near = Object.keys(files).filter(f => f.includes(id) || id.includes(f)); stop(`没有影片「${id}」${near.length ? `，是不是 ${near.join('、')}` : `。有：${Object.keys(files).join(' ')}`}`) }
  return { ids: films === 2 && !ids.length ? allFilms() : ids, rest: films === 1 ? rest.slice(1) : films === 2 ? [] : rest, has, opt }
}
/** 解析「互动点:值,互动点:值」。互动点名、选项、范围有一处不对就报错，不悄悄回到默认线 */
export function varsOf(film, s) {
  const asks = film.beats.filter(b => b.kind !== 'shot'), out = {}
  for (const p of (s ?? '').split(',').filter(Boolean)) { const i = p.indexOf(':'), k = i < 0 ? p : p.slice(0, i), v = i < 0 ? '' : p.slice(i + 1), a = asks.find(x => x.id === k)
    if (!a) stop(`${film.id} 没有互动点「${k}」，有：${asks.map(x => x.id).join('、')}`)
    if (a.kind === 'choose') { if (!a.options.some(o => o.id === v)) stop(`${k} 没有选项「${v}」，有：${a.options.map(o => o.id).join('、')}`); out[k] = v }
    else { if (v === '' || isNaN(+v) || +v < a.min || +v > a.max) stop(`${k} 要写 ${a.min}–${a.max} 之间的数，不能是「${v}」`); out[k] = +v } }
  return out
}
/** 临时缓存目录每个进程一份，所以多个人可以同时跑。FILM_URL 指向现成的 dev server 时直接用它 */
export async function serve() {
  if (process.env.FILM_URL) return { url: process.env.FILM_URL.replace(/\/$/, ''), close: async () => {} }
  const cacheDir = `${ROOT}.shots/film/.cache/${process.pid}`
  const s = await createServer({ configFile: false, root: ROOT, base: './', plugins: [react()], cacheDir, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { entries: ['film.html'], include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime', 'katex'] } })
  await s.listen()
  return { url: `http://127.0.0.1:${s.httpServer.address().port}`, close: async () => { await s.close(); rmSync(cacheDir, { recursive: true, force: true }) } }
}
/** 只为了在 node 里读 tsx 影片 */
export async function loader() {
  const cacheDir = `${ROOT}.shots/film/.cache/ssr-${process.pid}`
  const s = await createServer({ configFile: false, root: ROOT, base: './', plugins: [react()], cacheDir, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } })
  return { load: p => s.ssrLoadModule(p), close: async () => { await s.close(); rmSync(cacheDir, { recursive: true, force: true }) } }
}
/** 硬盘上的配音清单，没配过就是空的 */
export const voiceOn = id => { const f = `${ROOT}public/film/${id}/voice.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {} }
export const chrome = (args = []) => chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...args] })
export async function openFilm(b, url, id, query, size, errs = []) {
  const page = await b.newPage({ viewport: size }); page.setDefaultTimeout(120000)
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()))
  await page.goto(`${url}/film.html?id=${id}&${query}`, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === '1' || document.body.dataset.fail)
  const { fail, voice } = await page.evaluate(() => ({ ...document.body.dataset })), n = Object.keys(voiceOn(id)).length
  if (fail || n && voice === '0') { await page.close(); throw new Error(fail ?? `public/film/${id}/voice.json 有 ${n} 句，页面一句也没读到。重启 dev server，或者去掉 FILM_URL`) }
  return page
}
export const mk = d => (mkdirSync(d, { recursive: true }), d)

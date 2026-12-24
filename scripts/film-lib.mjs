// 影片脚本共用：起一个只给自己用的 vite、开无头 Chrome。
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright-core'
import { mkdirSync, rmSync } from 'node:fs'
export const ROOT = new URL('..', import.meta.url).pathname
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
export const chrome = (args = []) => chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...args] })
export async function openFilm(b, url, id, query, size, errs = []) {
  const page = await b.newPage({ viewport: size }); page.setDefaultTimeout(120000)
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()))
  await page.goto(`${url}/film.html?id=${id}&${query}`, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === '1')
  return page
}
export const mk = d => (mkdirSync(d, { recursive: true }), d)

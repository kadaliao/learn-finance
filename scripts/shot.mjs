// 截图 + 收集控制台错误。用法：
//   node scripts/shot.mjs <url> <out.png> [--w 1440] [--h 900] [--wait 1500] [--full] [--reduced] [--run "async (page)=>{...}"]
// --run 里可以做点击、拖动、再截图（page 是 Playwright 的 Page）。退出码 1 表示页面有报错。
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
const [url, out, ...rest] = process.argv.slice(2)
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1] }
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] })
const page = await b.newPage({ viewport: { width: +opt('w', 1440), height: +opt('h', 900) }, reducedMotion: rest.includes('--reduced') ? 'reduce' : 'no-preference' })
page.setDefaultTimeout(10000)
const errs = []
page.on('pageerror', e => errs.push('pageerror ' + e.message)); page.on('console', m => m.type() === 'error' && errs.push('console ' + m.text()))
try {
  await page.goto(url, { waitUntil: 'load', timeout: 20000 }); await page.waitForTimeout(+opt('wait', 1500))
  const run = opt('run'); if (run) { const r = await (0, eval)(`(${run})`)(page); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)) }
  mkdirSync(dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: rest.includes('--full') })
} catch (e) { errs.push('script ' + e.message) } finally { await b.close() }
if (errs.length) { console.log(errs.slice(0, 20).join('\n')); process.exitCode = 1 } else console.log('ok', out)

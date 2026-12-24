// 真开播放器，从头播到尾，用鼠标点完每个互动点。查：报错、404、空底帧（图还没到就画出来了）、等图停了多久、字幕时间、配音有没有接上、每句是不是响够了。
//   node scripts/film-play.mjs <id> [互动点:值 …]      没写到的互动点用 auto。值：选项 id，或数字，或档位名（low near high、bands 的 id）
//   node scripts/film-play.mjs <id> --all-branches     用尽量少的遍数走到每个选项、每一档（三遍同时放）；同时写了「互动点:值」就把那个固定住
//   --net 1600   限速，单位 kbps（另加 150 毫秒延迟），用来查图跟不跟得上      --cpu 6  把处理器放慢几倍，查低帧率
//   --shots  每 6 秒和每个互动点截一张 → .shots/film/play/      --size 375x812  换视口（竖屏手机）
//   --jobs 3  同时放几遍      FILM_URL=… 用现成的 dev server
// 有报错、404、空底帧、没播完，退出码是 1。按真实时长放，一遍约两分钟。
import { ROOT, chrome, cli, filmFiles, loader, mk, serve, voiceOn } from './film-lib.mjs'
const { ids: [id], rest, has, opt } = cli({ 'all-branches': 0, net: 1, cpu: 1, shots: 0, size: 1, jobs: 1 }, 1)
const L = await loader(), eng = await L.load('/src/film/engine.ts'), film = (await L.load(filmFiles()[id])).default, asks = film.beats.filter(eng.isAsk)
const [W, H] = opt('size', '1280x800').split('x').map(Number), net = +opt('net', 0), cpu = +opt('cpu', 1), out = has('shots') && mk(ROOT + '.shots/film/play')

/** 一个互动点要走到的几种情况：每个选项，或每一档里取一个数 */
function cases(a) {
  if (a.kind === 'choose') return a.options.map(o => o.id)
  const ids = eng.bandIds(a); if (!ids.length) return [a.auto]
  const n = Math.round((a.max - a.min) / a.step), every = Math.max(1, Math.floor(n / 4000)), all = []; for (let i = 0; i <= n; i += every) all.push(+(a.min + i * a.step).toFixed(6))
  return ids.map(b => { if (eng.bandOf(a, a.auto) === b) return a.auto; const vs = all.filter(v => eng.bandOf(a, v) === b); return vs[vs.length >> 1] }).filter(v => v !== undefined)
}
const fixed = {}; for (const p of rest) { const i = p.indexOf(':'), k = p.slice(0, i), v = p.slice(i + 1), a = asks.find(x => x.id === k); if (!a) { console.log(`没有互动点「${k}」，有：${asks.map(x => x.id).join('、')}`); process.exit(1) }
  const ids = eng.bandIds(a); if (a.kind === 'choose' ? !ids.includes(v) : isNaN(+v) && !ids.includes(v)) { console.log(`${k} 可以是：${a.kind === 'choose' ? '' : `${a.min}–${a.max} 的数、`}${ids.join('、')}`); process.exit(1) }
  fixed[k] = a.kind === 'choose' ? v : isNaN(+v) ? cases(a)[ids.indexOf(v)] : +v }
const todo = has('all-branches') ? Array.from({ length: Math.max(1, ...asks.map(a => a.id in fixed ? 1 : cases(a).length)) }, (_, i) => Object.fromEntries(asks.map(a => [a.id, fixed[a.id] ?? cases(a)[i % cases(a).length]]))) : [Object.fromEntries(asks.map(a => [a.id, fixed[a.id] ?? a.auto]))]

/** 页面里每一帧看一眼：台上有没有还没到的图，字幕换了没有 */
const spy = () => {
  performance.setResourceTimingBufferSize(9999)
  const w = window, P = w.__play = { blank: [], caps: [], waits: [], frames: 0, slow: 0, on: false, ask: 0, off: [], said: {} }, els = new Set(), play = HTMLMediaElement.prototype.play, got = new Set(), now = () => +((performance.now() - P.t0) / 1000).toFixed(2)
  const here = u => { if (got.has(u)) return true; if (u.startsWith('data:') || performance.getEntriesByName(u).some(e => e.responseEnd > 0 && !(e.responseStatus >= 400))) { got.add(u); return true } return false }
  HTMLMediaElement.prototype.play = function () { if (this.src.startsWith('blob:')) els.add(this); return play.call(this) }
  let last = 0; const f = t => { requestAnimationFrame(f); if (!P.on) return; const dt = last ? t - last : 0; last = t; P.frames++; if (dt > 120) P.slow++; if (document.querySelector('.film-ask')) P.ask += dt / 1000
    const stage = document.querySelector('.film-stage'); if (!stage) return; const at = document.querySelector('.film-line')?.getAttribute('aria-valuenow')
    const box = stage.getBoundingClientRect(), miss = new Set(); for (const e of stage.querySelectorAll('svg image')) { const u = new URL(e.getAttribute('href'), location.href).href; if (here(u)) continue; const r = e.getBoundingClientRect(); if (r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom || r.width < 1) continue; let o = 1; for (let p = e; p && p !== stage; p = p.parentElement) o *= +(p.getAttribute('opacity') ?? 1); if (o > .05) miss.add(u.split('/art/').pop()) }
    if (miss.size) { const b = P.blank.at(-1), k = [...miss].join(' '); if (b && b.k === k && now() - b.to < .5) { b.to = now(); b.n++ } else P.blank.push({ from: now(), to: now(), n: 1, k, at }) }
    if (document.querySelector('[data-wait]')) { const q = P.waits.at(-1); if (q && now() - q.to < .5) q.to = now(); else P.waits.push({ from: now(), to: now(), at }) }
    const h = w.__ph, l = h?.playing && h.beat.lines.find(x => h.t >= x.at && h.t < x.at + x.dur), a = l && [...els].find(e => !e.paused && !e.ended && e.currentTime > .05); if (a) P.off.push(Math.abs(h.t - l.at - a.currentTime))
    if (l?.file) { const k = h.index + ' ' + l.key, s = P.said[k] ??= { key: l.key, dur: l.dur, heard: 0 }; if (a) { let n = 0; for (let i = 0; i < a.played.length; i++) n += a.played.end(i) - a.played.start(i); s.heard = Math.max(s.heard, n) } }
    const c = document.querySelector('.film-cap')?.textContent ?? ''; if (c && c !== P.caps.at(-1)?.[1]) P.caps.push([now(), c]) }
  requestAnimationFrame(f)
}
const S = await serve(), B = await chrome(['--autoplay-policy=no-user-gesture-required']), shown = new Set(); let bad = 0
async function run(picks, k) {
  const ctx = await B.newContext({ viewport: { width: W, height: H }, ...(W < 600 ? { isMobile: true, hasTouch: true } : {}) }), p = await ctx.newPage(), errs = [], gone = [], log = [], voices = new Set()
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); p.on('response', r => { if (r.status() >= 400) gone.push(`${r.status()} ${r.url().replace(S.url, '')}`); if (/film\/[\w-]+\/[0-9a-f]{14}.*\.mp3/.test(r.url())) voices.add(r.url()) }); p.on('requestfailed', r => !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && gone.push(`没取到 ${r.url().replace(S.url, '')} ${r.failure()?.errorText}`))
  await p.addInitScript(spy)
  const cdp = await ctx.newCDPSession(p); if (net) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: net * 125, uploadThroughput: net * 125 }) }
  const shot = async n => out && p.screenshot({ path: `${out}/${id}-${k + 1}-${n}.jpg`, type: 'jpeg', quality: 80 })
  let done = false, t0 = Date.now(); const sec = () => ((Date.now() - t0) / 1000).toFixed(1)
  try {
    await p.goto(`${S.url}/film.html?id=${id}`, { waitUntil: 'commit' }); await p.waitForSelector('.film-poster', { timeout: 180_000 }); await p.waitForTimeout(net ? 200 : 900); if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await p.evaluate(() => { const P = window.__play; P.t0 = performance.now(); P.on = true }); t0 = Date.now(); await p.click('.film-go'); let n = 0; const seen = new Set(), limit = (await p.$eval('.film-line', e => +e.getAttribute('aria-valuemax'))) * 2.5e3 + (net ? 300_000 : 90_000)
    while (Date.now() - t0 < limit) {
      await p.waitForTimeout(200); if (await p.$('.film-end')) { done = true; break }
      if (await p.$('.film-ask:not(.done)')) { const q = await p.$eval('.film-q', e => e.textContent), a = asks.find(x => x.prompt === q && !seen.has(x.id)); if (!a) continue; seen.add(a.id); await p.waitForTimeout(700); const v = picks[a.id]
        if (a.kind === 'choose') { const b = p.locator('.film-opts button').nth(a.options.findIndex(o => o.id === v)); await b.hover(); await p.waitForTimeout(500); await shot('ask-' + a.id); await b.click() }
        else { const r = p.locator('.film-ask input'), x = await r.boundingBox(), X = u => x.x + 20 + (x.width - 40) * (u - a.min) / (a.max - a.min), y = x.y + x.height / 2; await p.mouse.move(X(a.start), y); await p.mouse.down(); await p.mouse.move(X((a.start + v) / 2), y, { steps: 6 }); await p.mouse.move(X(v), y, { steps: 8 }); await p.mouse.up()
          for (let j = 0; j < 80; j++) { const u = +(await r.inputValue()); if (Math.abs(u - v) < a.step / 2) break; await p.keyboard.press(u < v ? 'ArrowRight' : 'ArrowLeft') } await p.waitForTimeout(400); await shot('ask-' + a.id); await p.click('.film-ok') }
        log.push([+sec(), `［${q} → ${eng.showVal(a, v)}］`]) }
      if (out && Date.now() - t0 > n * 6000 + 2500) await shot(String(++n).padStart(2, '0'))
    }
    if (done) { await p.waitForTimeout(400); await shot('end') } else errs.push('没有播完，停在 ' + await p.$eval('.film-bar time', e => e.textContent).catch(() => '?'))
  } catch (e) { errs.push(e.message.split('\n').slice(0, 3).join(' ')) }
  const R = await p.evaluate(() => window.__play).catch(() => ({ blank: [], caps: [], waits: [] })), wall = sec(), plan = eng.buildPlan(film, picks, voiceOn(id)), lines = plan.beats.flatMap(b => b.lines), mute = lines.filter(l => !l.file), away = lines.filter(l => l.file && ![...voices].some(u => u.includes(l.file.split('/').pop())))
  await ctx.close(); const empty = R.blank.reduce((s, b) => s + b.n, 0), cutoff = Object.values(R.said ?? {}).filter(l => l.heard < l.dur * .8 - .3), wait = R.waits.reduce((s, b) => s + b.to - b.from, 0), off = (R.off ?? []).sort((a, b) => a - b), fail = !!(errs.length || gone.length || empty || !done || away.length || cutoff.length); if (fail) bad++
  console.log(`${fail ? '✗' : '✓'} ${id} ${todo.length > 1 ? `第 ${k + 1}/${todo.length} 遍 ` : ''}${Object.entries(picks).map(([a, v]) => a + ':' + v).join(' ')}  ${done ? '播完' : '没播完'}，墙钟 ${wall} 秒（片长 ${plan.total.toFixed(0)}）  空底 ${empty} 帧  等图 ${wait.toFixed(1)} 秒  比该有的慢 ${(wall - .2 - R.ask - wait - plan.total).toFixed(1)} 秒  每秒 ${(R.frames / wall).toFixed(0)} 帧（卡顿 ${R.slow}）  音画差 ${off.length ? (off[off.length * .95 | 0] * 1000).toFixed(0) : '?'} 毫秒  配音 ${lines.length - mute.length - away.length}/${lines.length}`)
  ;[...new Set(errs)].forEach(e => console.log('   报错  ' + e.slice(0, 240))); [...new Set(gone)].forEach(e => console.log('   404   ' + e)); R.blank.slice(0, 12).forEach(b => console.log(`   空底  ${b.from}–${b.to} 秒（${b.n} 帧，进度 ${b.at}）缺 ${b.k}`)); R.waits.filter(b => b.to - b.from > .3).forEach(b => console.log(`   等图  ${b.from}–${b.to} 秒（进度 ${b.at}）`)); cutoff.forEach(l => console.log(`   漏声  ${l.key} 该响 ${l.dur.toFixed(1)} 秒，只响了 ${l.heard.toFixed(1)} 秒`)); if (away.length) console.log('   没有放出来的配音  ' + away.map(l => l.key).join(' ')); if (mute.length) console.log(`   还没配音  ${mute.length} 句`)
  for (const [t, c] of [...R.caps, ...log].sort((a, b) => a[0] - b[0])) if (!shown.has(c) || todo.length === 1) { shown.add(c); console.log(`   ${String(t).padStart(6)}  ${c}`) }
}
const q = todo.map((v, i) => [v, i]); if (todo.length > 1) console.log(`${id}「${film.title}」 ${todo.length} 遍走完全部分支。字幕只在第一次出现时列出`)
await Promise.all(Array.from({ length: Math.min(+opt('jobs', 3), q.length) }, async () => { for (let x = q.shift(); x; x = q.shift()) await run(...x) }))
await B.close(); await S.close(); await L.close(); process.exit(bad ? 1 : 0)

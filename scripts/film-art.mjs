// 影片美术压制：art-src 的 png → public/art/{cast,sets,props,scenes-dry}/*.webp，并写出尺寸清单 src/film/kit/art.gen.ts。
//   node scripts/film-art.mjs [--force]      只处理比产物新的源图；加新道具就在 SHEETS 里登记
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs'
import { cli } from './film-lib.mjs'
const run = promisify(execFile)
const root = new URL('..', import.meta.url).pathname, SRC = root + 'art-src/', OUT = root + 'public/art/', GEN = root + 'src/film/kit/art.gen.ts', force = cli({ force: 0 }).has('force')
/** 一张素材表从左到右切成几件，名字按顺序 */
const SHEETS = {
  'props/coins': ['coin', 'coin-flat', 'string', 'heap'],
  'props/paper': ['slip', 'ledger', 'abacus', 'board'],
  'props/goods': ['umbrella', 'umbrella-shut', 'umbrella-red', 'chest', 'jar', 'sack'],
  'props/scale': ['scale-post', 'scale-beam', 'scale-pan'],
  'props/scroll': ['scroll'],
  'sprites/boats': ['boat', 'ship', 'skiff', 'crane-up', 'crane-down'],
  'sprites/houses': ['pavilion', 'village', 'tower', 'bridge'],
  'sprites/pines': ['pine', 'pines', 'grove', 'trees'],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(i => [`sprites/m${i}`, [`m${i}`]])),
}
const sh = async (c, a, encoding = 'utf8') => (await run(c, a, { maxBuffer: 1 << 28, encoding })).stdout
const art = existsSync(GEN) ? JSON.parse(readFileSync(GEN, 'utf8').match(/ART = (\{[\s\S]*\}) as/)[1]) : {}
const stale = (src, out) => force || !existsSync(out) || statSync(src).mtimeMs > statSync(out).mtimeMs
for (const d of ['cast', 'sets', 'props', 'scenes-dry']) mkdirSync(OUT + d, { recursive: true })
const size = async png => (await sh('magick', ['identify', '-format', '%w %h', png])).split(' ').map(Number)
async function alpha(png) { const [w, h] = await size(png); return { w, h, a: await sh('magick', [png, '-alpha', 'extract', '-depth', '8', 'gray:-'], 'buffer') } }
function box({ w, h, a }, x0 = 0, x1 = w, min = 24) {
  let l = x1, r = x0, t = h, b = 0
  for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) if (a[y * w + x] > min) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y }
  const p = 3; l = Math.max(0, l - p); t = Math.max(0, t - p); r = Math.min(w - 1, r + p); b = Math.min(h - 1, b + p)
  return { x: l, y: t, w: r - l + 1, h: b - t + 1 }
}
const webp = (png, out, q, bx) => sh('cwebp', ['-quiet', '-q', String(q), '-m', '4', ...(bx ? ['-crop', bx.x, bx.y, bx.w, bx.h].map(String) : []), png, '-o', out])
const jobs = []; let n = 0
for (const f of readdirSync(SRC + 'cast').filter(f => /^[a-z]+-[a-z]\.png$/.test(f))) jobs.push(async () => {
  const k = 'cast/' + f.slice(0, -4), png = SRC + k + '.png', out = OUT + k + '.webp'
  if (!stale(png, out) && art[k]) return
  const b = box(await alpha(png)); if (stale(png, out)) await webp(png, out, 84, b); art[k] = { w: b.w, h: b.h, ox: b.x, oy: b.y }; n++
})
for (const f of readdirSync(SRC + 'sets').filter(f => f.endsWith('.png'))) jobs.push(async () => {
  const k = 'sets/' + f.slice(0, -4), png = SRC + k + '.png', out = OUT + k + '.webp'
  if (!stale(png, out) && art[k]) return
  await webp(png, out, 82)
  // 虚焦版：人物近景时当背景
  await sh('magick', [png, '-resize', '50%', '-blur', '0x5', '-quality', '70', OUT + k + '-soft.webp'])
  const [w, h] = await size(png); art[k] = { w, h }; n++
})
jobs.push(async () => { // 素绢：取江景的天，上下对折
  const png = SRC + 'sets/river.png', out = OUT + 'sets/silk.webp'; if (!stale(png, out) && art['sets/silk']) return
  await sh('magick', [png, '-crop', '1672x340+0+0', '+repage', '(', '+clone', '-flip', ')', '-append', '-crop', '1209x680+230+0', '+repage', '-modulate', '112,72', '-quality', '80', out]); art['sets/silk'] = { w: 1209, h: 680 }; n++
})
for (const f of readdirSync(OUT + 'scenes').filter(f => f.endsWith('.webp'))) jobs.push(async () => {
  const k = 'scenes/' + f.slice(0, -5), src = OUT + k + '.webp', out = OUT + 'scenes-dry/' + f
  if (!stale(src, out) && art[k]) return
  // 荒山版：同一幅画抽掉青绿，换成赭石
  await sh('magick', [src, '(', '+clone', '-colorspace', 'Gray', '-colorspace', 'sRGB', '-sigmoidal-contrast', '4x52%', '+level-colors', '#43220e,#e2b273', ')', '-define', 'compose:args=94', '-compose', 'blend', '-composite', '-quality', '74', out])
  const [w, h] = await size(src); art[k] = { w, h }; n++
})
for (const [sheet, names] of Object.entries(SHEETS)) jobs.push(async () => {
  const png = SRC + sheet + '.png'; if (!existsSync(png)) return
  if (names.every(x => !stale(png, OUT + `props/${x}.webp`) && art['props/' + x])) return
  const im = await alpha(png), col = new Array(im.w).fill(0)
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (im.a[y * im.w + x] > 24) col[x]++
  // 找出连续有墨的列段，太窄的当噪点丢掉，段数多了就并最近的
  let runs = [], s = -1
  for (let x = 0; x <= im.w; x++) { const on = x < im.w && col[x] > 1; if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > 24) runs.push([s, x]); s = -1 } }
  while (runs.length > names.length) { let m = 0; for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1][0] - runs[i][1] < runs[m + 1][0] - runs[m][1]) m = i; runs.splice(m, 2, [runs[m][0], runs[m + 1][1]]) }
  while (runs.length < names.length) { // 贴在一起的：在最宽那段的中部找最细的一列切开
    const m = runs.reduce((a, r, i) => r[1] - r[0] > runs[a][1] - runs[a][0] ? i : a, 0), [a, b] = runs[m], w = b - a; let c = a + (w * .2 | 0)
    for (let x = c; x < b - w * .2; x++) if (col[x] < col[c]) c = x
    runs.splice(m, 1, [a, c], [c + 1, b])
  }
  if (runs.length !== names.length) { console.error(`${sheet}: 切出 ${runs.length} 件，应为 ${names.length}`); return }
  for (const [i, x] of names.entries()) { const b = box(im, ...runs[i]); await webp(png, OUT + `props/${x}.webp`, 84, b); art['props/' + x] = { w: b.w, h: b.h }; n++ }
})
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()().catch(e => { console.error(String(e.message).slice(0, 300)); process.exitCode = 1 }) }))
const keys = Object.keys(art).sort()
writeFileSync(GEN, `// scripts/film-art.mjs 生成，不要手改\nexport interface ArtInfo { w: number; h: number; ox?: number; oy?: number }\nexport const ART = {\n${keys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(art[k])}`).join(',\n')}\n} as const\nexport type ArtKey = keyof typeof ART\n`)
console.log(`压制 ${n} 件，清单 ${keys.length} 件`)

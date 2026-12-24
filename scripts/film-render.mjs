// 把一部影片渲成 1080p mp4：无头 Chrome 逐帧定格 → ffmpeg 分段编码 → 拼接 → 配上台词、音效、垫乐。
//   node scripts/film-render.mjs <id> --sound      画面和时长都没变，只换声音，几秒钟
//   node scripts/film-render.mjs <id> [--fps 24] [--jobs 4] [--out 目录] [--vars guess:9000,line:wait] [--from 0 --to 20] [--h 1080]
// 默认写 dist-video/<id>.mp4（不进网站包）
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { mixdown } from './film-mix.ts'
import { ROOT, chrome, cli, filmFiles, loader, mk, openFilm, serve, varsOf } from './film-lib.mjs'
const { ids: [id], has, opt } = cli({ sound: 0, fps: 1, jobs: 1, out: 1, vars: 1, from: 1, to: 1, h: 1 }, 1)
if (has('vars')) { const L = await loader(); varsOf((await L.load(filmFiles()[id])).default, opt('vars')); await L.close() }
const fps = +opt('fps', 24), H = +opt('h', 1080), W = Math.round(H * 16 / 9), jobs = +opt('jobs', 4), t0 = Date.now(), tmp = mk(`${ROOT}.shots/film/.render/${id}-${process.pid}`)
const dir = mk(ROOT + opt('out', 'dist-video')), out = `${dir}/${id}.mp4`
const S = await serve(), b = await chrome(), errs = [], q = `render=1${opt('vars') ? '&vars=' + opt('vars') : ''}`
let ok = false
try {
  const first = await openFilm(b, S.url, id, q, { width: W, height: H }, errs)
  const info = await first.evaluate(() => { const f = window.__film; return { total: f.total, starts: f.starts, durs: f.durs, audio: f.audio, cues: f.cues, music: f.music, title: f.title } })
  const only = has('sound'); if (only && !existsSync(out)) throw new Error('还没有 ' + out)
  const a = +opt('from', 0), z = Math.min(+opt('to', info.total), info.total), frames = Math.round((z - a) * fps), n = Math.min(jobs, Math.ceil(frames / 24)), per = Math.ceil(frames / n)
  console.log(`${id}「${info.title}」 ${(z - a).toFixed(1)} 秒，${frames} 帧，${n} 路并行`)
  if (only) await first.close()
  let done = 0; const tick = setInterval(() => console.log(`  ${done}/${frames} 帧  ${((Date.now() - t0) / 1000).toFixed(0)}s`), 20000)
  try {
    if (!only) await Promise.all(Array.from({ length: n }, async (_, k) => {
      const page = k ? await openFilm(b, S.url, id, q, { width: W, height: H }, errs) : first, cdp = await page.context().newCDPSession(page)
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-g', '120', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', `${tmp}/${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
      const end = new Promise((r, j) => { ff.on('close', c => c ? j(new Error('ffmpeg 退出 ' + c)) : r()); ff.stdin.on('error', () => {}) })
      for (let i = k * per; i < Math.min(frames, (k + 1) * per); i++) {
        await page.evaluate(t => window.__film.seek(t), a + i / fps)
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true })
        if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); done++
      }
      ff.stdin.end(); await end; await page.close()
    }))
  } finally { clearInterval(tick) }
  // 声音按 src/film/mix.ts 的规矩混，和网页里听到的一样
  writeFileSync(`${tmp}/l.txt`, Array.from({ length: n }, (_, k) => `file '${k}.mp4'`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-af', 'alimiter=limit=.84:level=false', '-c:a', 'pcm_s16le', `${tmp}/a.wav`], { input: mixdown(info, info.music, a, z), maxBuffer: 1 << 30 })
  const mute = info.audio.filter(x => !x.file || !existsSync(`${ROOT}public/film/${x.file}`)).length
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...(only ? ['-i', out] : ['-f', 'concat', '-safe', '0', '-i', `${tmp}/l.txt`]), '-i', `${tmp}/a.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', `${tmp}/out.mp4`])
  renameSync(`${tmp}/out.mp4`, out); ok = true
  if (mute) { console.log(`✗ ${mute} 句没有配音，这几处是静的。是不是正有人在给它配音？配完重渲`); process.exitCode = 1 }
} catch (e) { console.error(e.message) } finally { await b.close(); await S.close(); rmSync(tmp, { recursive: true, force: true }) }
if (errs.length) console.log([...new Set(errs)].slice(0, 8).join('\n'))
console.log(ok ? `${out}  用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒` : '没有渲成'); process.exit(ok ? process.exitCode ?? 0 : 1)

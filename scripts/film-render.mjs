// 把一部影片渲成 1080p mp4：无头 Chrome 逐帧定格 → ffmpeg 分段编码 → 拼接 → 配上台词、音效、垫乐。
//   node scripts/film-render.mjs <id> [--fps 24] [--jobs 4] [--out 目录] [--vars guess:9000,line:wait] [--from 0 --to 20] [--h 1080]
// 默认写 dist-video/<id>.mp4（不进网站包）
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { ROOT, chrome, mk, openFilm, serve } from './film-lib.mjs'
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1] }, id = argv[0]
if (!id || id.startsWith('--')) { console.log('用法见文件头'); process.exit(1) }
const fps = +opt('fps', 24), H = +opt('h', 1080), W = Math.round(H * 16 / 9), jobs = +opt('jobs', 4), t0 = Date.now(), tmp = mk(`${ROOT}.shots/film/.render/${id}-${process.pid}`)
const dir = mk(ROOT + opt('out', 'dist-video')), out = `${dir}/${id}.mp4`, FILM = ROOT + 'public/film/'
const S = await serve(), b = await chrome(), errs = [], q = `render=1${opt('vars') ? '&vars=' + opt('vars') : ''}`
let ok = false
try {
  const first = await openFilm(b, S.url, id, q, { width: W, height: H }, errs)
  const info = await first.evaluate(() => { const f = window.__film; return { total: f.total, audio: f.audio, cues: f.cues, music: f.music, title: f.title } })
  const a = +opt('from', 0), z = Math.min(+opt('to', info.total), info.total), frames = Math.round((z - a) * fps), n = Math.min(jobs, Math.ceil(frames / 24)), per = Math.ceil(frames / n)
  console.log(`${id}「${info.title}」 ${(z - a).toFixed(1)} 秒，${frames} 帧，${n} 路并行`)
  let done = 0; const tick = setInterval(() => console.log(`  ${done}/${frames} 帧  ${((Date.now() - t0) / 1000).toFixed(0)}s`), 20000)
  try {
    await Promise.all(Array.from({ length: n }, async (_, k) => {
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
  // 声音：台词和音效各自按时间摆好；垫乐循环，被台词压低（sidechain）
  const voices = info.audio.filter(x => x.file && existsSync(FILM + x.file) && x.at + x.dur > a && x.at < z), cues = info.cues.filter(c => c.at >= a && c.at < z), inp = [], fl = [], len = z - a
  const add = (file, at, gain, tag) => { const i = inp.length / 2; inp.push('-i', file); const d = Math.max(0, Math.round((at - a) * 1000)), cut = Math.max(0, a - at); fl.push(`[${i}:a]${cut ? `atrim=start=${cut},asetpts=PTS-STARTPTS,` : ''}aresample=48000,aformat=channel_layouts=stereo,volume=${gain},adelay=${d}:all=1[${tag}]`) }
  voices.forEach((v, i) => add(FILM + v.file, v.at, 1, 'v' + i)); cues.forEach((c, i) => add(`${FILM}music/sfx-${c.sfx}.mp3`, c.at, c.gain, 'c' + i))
  const m = inp.length / 2; inp.push('-i', `${FILM}music/bed-${info.music}.mp3`)
  const talk = voices.map(v => `between(t,${(v.at - a - .25).toFixed(2)},${(v.at - a + v.dur + .35).toFixed(2)})`).join('+') || '0'
  fl.push(`[${m}:a]aresample=48000,aloop=loop=-1:size=2e9,atrim=end=${len},afade=t=in:d=1.2,afade=t=out:st=${Math.max(0, len - 2)}:d=2,volume='if(gt(${talk},0),.13,.36)':eval=frame,aresample=48000[bed0]`)
  const pads = [...voices.map((_, i) => `[v${i}]`), ...cues.map((_, i) => `[c${i}]`), '[bed0]']
  fl.push(`${pads.join('')}amix=inputs=${pads.length}:normalize=0:duration=longest,atrim=end=${len},apad=whole_dur=${len},alimiter=limit=.9:level=false[a]`)
  writeFileSync(`${tmp}/f.txt`, fl.join(';\n')); writeFileSync(`${tmp}/l.txt`, Array.from({ length: n }, (_, k) => `file '${k}.mp4'`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inp, '-/filter_complex', `${tmp}/f.txt`, '-map', '[a]', '-c:a', 'pcm_s16le', `${tmp}/a.wav`])
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${tmp}/l.txt`, '-i', `${tmp}/a.wav`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', `${tmp}/out.mp4`])
  renameSync(`${tmp}/out.mp4`, out); ok = true
  if (voices.length < info.audio.length && !opt('from')) console.log(`注意：${info.audio.length - voices.length} 句还没有配音，这几处是静的`)
} catch (e) { console.error(e.message) } finally { await b.close(); await S.close(); rmSync(tmp, { recursive: true, force: true }) }
if (errs.length) console.log([...new Set(errs)].slice(0, 8).join('\n'))
console.log(ok ? `${out}  用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒` : '没有渲成'); process.exit(ok ? 0 : 1)

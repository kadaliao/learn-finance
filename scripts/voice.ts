// 给影片配音。扫描全部台词（含每条分支），按「文字+音色+风格+模型」的哈希增量生成。
//   node scripts/voice.ts [id…]            生成缺的；不写 id 就是全部影片
//   node scripts/voice.ts <id> --dry       只看还差几句
//   node scripts/voice.ts <id> --listen [n]  让听写模型抽查 n 句（默认全部），列出和台词对不上的
//   node scripts/voice.ts <id> --redo <key 的一部分>   这几句重录（换一版语气）
// 可以多个进程同时跑：全机共用 3 个名额，自动限速。
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { promisify } from 'node:util'
import { CAST, TTS_MODEL } from '../src/film/cast.ts'
import { allLines } from '../src/film/engine.ts'
import type { Film, Line, VoiceManifest } from '../src/film/types.ts'
// @ts-ignore 纯 js 工具
import { ROOT, loader } from './film-lib.mjs'

const run = promisify(execFile), sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const argv = process.argv.slice(2), has = (k: string) => argv.includes('--' + k), opt = (k: string) => { const i = argv.indexOf('--' + k); return i < 0 ? undefined : argv[i + 1] }
const ids = argv.filter((a, i) => !a.startsWith('--') && !['--listen', '--redo'].includes(argv[i - 1]))
const SCRIPTS = homedir() + '/.agents/skills/tts/scripts/', TMP = ROOT + '.shots/film/.voice', RAW = TMP + '/raw', SLOTS = ROOT + '.shots/film/.slots'
mkdirSync(RAW, { recursive: true }); mkdirSync(SLOTS, { recursive: true })

const styleOf = (l: Line) => [CAST[l.who].style, l.style].filter(Boolean).join(', ')
const rawHash = (l: Line) => createHash('sha1').update([l.read ?? l.text, CAST[l.who].tts, styleOf(l), TTS_MODEL].join('\n')).digest('hex').slice(0, 14)
const tempo = (l: Line) => CAST[l.who].tempo ?? 1
const hashOf = (l: Line) => createHash('sha1').update(rawHash(l) + tempo(l)).digest('hex').slice(0, 14)

const pidOf = (d: string) => { try { return readFileSync(d + '/pid', 'utf8') } catch { return '' } }
/** 每次请求记一笔，--cost 用它算账 */
const LEDGER = TMP + '/ledger.jsonl', note = (o: object) => appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), ...o }) + '\n')
/** 占着名额的进程已经不在了 */
const dead = (d: string) => { try { process.kill(+readFileSync(d + '/pid', 'utf8'), 0); return false } catch (e) { return (e as { code?: string }).code === 'ESRCH' } }
/** 全机 3 个名额；每个名额至少占 9 秒，合起来不超过每分钟 20 次 */
async function slot<T>(f: () => Promise<T>): Promise<T> {
  for (;;) {
    for (let i = 0; i < 3; i++) { const d = `${SLOTS}/${i}`
      try { mkdirSync(d); writeFileSync(d + '/pid', String(process.pid)) } catch { try { if (Date.now() - statSync(d).mtimeMs > 150_000 || dead(d)) { const pid = pidOf(d), q = `${d}.old-${process.pid}`; renameSync(d, q); if (pidOf(q) === pid) rmSync(q, { recursive: true, force: true }); else renameSync(q, d) } } catch { /* 别人刚放掉 */ } continue }
      const t0 = Date.now(), beat = setInterval(() => { try { utimesSync(d, new Date(), new Date()) } catch { /* 没了就算了 */ } }, 20_000)
      try { return await f() } finally { clearInterval(beat); void sleep(Math.max(0, 9000 - (Date.now() - t0))).then(() => rmSync(d, { recursive: true, force: true })) }
    }
    await sleep(700 + Math.random() * 900)
  }
}
async function speak(l: Line, out: string, fresh: boolean): Promise<{ dur: number; env: string }> {
  const raw = `${RAW}/${rawHash(l)}.wav`
  const part = `${raw.slice(0, -4)}-${process.pid}.wav`
  if (fresh || !existsSync(raw)) for (let k = 0; ; k++) {
    const t0 = Date.now()
    try { await slot(() => run('python3', [SCRIPTS + 'tts.py', l.read ?? l.text, '-o', part, '--voice', CAST[l.who].tts, '--model', TTS_MODEL, '--style', styleOf(l)], { timeout: 140_000 })); renameSync(part, raw); note({ raw: rawHash(l), ok: true, n: [...(l.read ?? l.text)].length, ms: Date.now() - t0 }); break }
    catch (e) { const m = String((e as { stderr?: string }).stderr ?? (e as Error).message).replace(/Bearer \S+/g, ''); note({ raw: rawHash(l), ok: false, ms: Date.now() - t0 }); if (k >= 6) throw new Error(m.slice(-300)); console.log(`  重试 ${k + 1}：${m.trim().split('\n').pop()?.slice(0, 110)}`); await sleep(Math.min(60_000, 4000 * 2 ** k) * (.8 + Math.random() * .5)) }
  }
  // 掐头去尾，统一到 -17 LUFS，压成 mp3
  const cut = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.09,areverse' + (tempo(l) === 1 ? '' : `,atempo=${tempo(l)}`)
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-i', raw, '-af', `${cut},loudnorm=I=-17:TP=-1.5:print_format=json`, '-f', 'null', '-'])
  const I = +(stderr.match(/"input_i"\s*:\s*"(-?[\d.]+)"/)?.[1] ?? -20)
  const af = `${cut},volume=${(-17 - I).toFixed(2)}dB,alimiter=limit=0.84:level=false`
  const pcm = (await run('ffmpeg', ['-v', 'error', '-i', raw, '-af', af, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], { encoding: 'buffer', maxBuffer: 1 << 28 })).stdout as unknown as Buffer
  await run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', af, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '64k', out])
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength >> 2), dur = x.length / 24000, n = Math.ceil(dur * 12) + 1, e: number[] = []
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i * 2000; j < Math.min(x.length, (i + 1) * 2000); j++, c++) s += x[j] * x[j]; e.push(c ? Math.sqrt(s / c) : 0) }
  const top = [...e].sort((a, b) => a - b)[Math.floor(e.length * .92)] || 1
  if (dur < .2) throw new Error('生成的声音是空的')
  return { dur: +dur.toFixed(3), env: e.map(v => Math.min(9, Math.round(v / top * 8))).join('') }
}

const L = await loader(), files = Object.fromEntries((readdirSync(ROOT + 'src/film/films', { recursive: true }) as string[]).filter(f => f.endsWith('.tsx') && !f.split('/').pop()!.startsWith('_')).map(f => [f.split('/').pop()!.replace('.tsx', ''), f]))
let failed = 0
for (const id of ids.length ? ids : Object.keys(files)) {
  if (!files[id]) { console.log(`没有影片 ${id}`); failed++; continue }
  const film = (await L.load('/src/film/films/' + files[id])).default as Film, dir = `${ROOT}public/film/${id}`, mf = dir + '/voice.json'
  mkdirSync(dir, { recursive: true })
  const all = allLines(film), old: VoiceManifest = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : {}, now: VoiceManifest = {}, redo = opt('redo'), t0 = Date.now()
  if (has('listen')) { await listen(id, all, old, dir); continue }
  const todo: typeof all = []
  // 哈希对得上就沿用（重录过的哈希带 +n）；台词挪了位置、改了拍名，也能从旧清单里认出来
  const known = new Map(Object.values(old).map(v => [v.hash.split('+')[0], v]))
  for (const x of all) { const h = hashOf(x.line), o = old[x.key]?.hash.split('+')[0] === h ? old[x.key] : known.get(h); if (o && existsSync(`${dir}/${o.file.split('/').pop()}`) && !(redo && x.key.includes(redo))) now[x.key] = o; else todo.push(x) }
  console.log(`${id}：共 ${all.length} 句，沿用 ${all.length - todo.length}，要录 ${todo.length}`); if (has('dry')) continue
  const save = () => { const o = Object.fromEntries(all.filter(x => now[x.key]).map(x => [x.key, now[x.key]])); writeFileSync(mf + '.tmp', JSON.stringify(o, null, 1)); renameSync(mf + '.tmp', mf) }
  const done = new Map<string, Promise<VoiceManifest[string]>>()
  await Promise.all(Array.from({ length: 3 }, async () => { for (let x = todo.shift(); x; x = todo.shift()) { const it = x, h = hashOf(it.line)
    try {
      let p = done.get(h); if (!p) done.set(h, p = (async () => { const take = redo ? `+${Date.now().toString(36).slice(-4)}` : '', f = `${h}${take.replace('+', '-')}.mp3`; return { file: `${id}/${f}`, hash: h + take, ...await speak(it.line, `${dir}/${f}`, !!redo) } })())
      now[it.key] = await p; save(); console.log(`  ${it.key}  ${now[it.key].dur.toFixed(1)}s  ${it.line.text.slice(0, 22)}`)
    } catch (e) { failed++; console.log(`  ✗ ${it.key}: ${(e as Error).message}`) } } }))
  save(); const keep = new Set(Object.values(now).map(v => v.file.split('/').pop())); for (const f of readdirSync(dir)) if (/^[0-9a-f]{14}.*\.mp3$/.test(f) && !keep.has(f)) rmSync(`${dir}/${f}`)
  console.log(`${id}：${Object.keys(now).length}/${all.length} 句，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`)
}
await L.close(); await sleep(50); process.exit(failed ? 1 : 0)

async function listen(id: string, all: ReturnType<typeof allLines>, m: VoiceManifest, dir: string) {
  const uniq = [...new Map(all.filter(x => m[x.key]).map(x => [m[x.key].file, x])).values()], n = +(opt('listen') ?? 0) || uniq.length, pick = uniq.filter((_, i) => i % Math.ceil(uniq.length / n) === 0)
  const norm = (s: string) => s.replace(/[^\u4e00-\u9fff0-9a-zA-Z]|[儿啊呀呢]/g, '').replace(/[她它]/g, '他').replace(/蛮/g, '满')
  for (const x of pick) { const wav = `${TMP}/listen-${process.pid}.wav`, want = norm(x.line.read ?? x.line.text)
    await run('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/${m[x.key].file.split('/').pop()}`, '-ar', '16000', '-ac', '1', wav])
    let got = ''; for (let k = 0; k < 4 && !got; k++) try { got = (await run('python3', [SCRIPTS + 'listen.py', wav, '--ask', '只逐字写出听到的中文，数字写成汉字，不要任何别的话。'], { timeout: 90_000 })).stdout.trim() } catch { await sleep(2500 * (k + 1)) }
    const g = norm(got); console.log(`${g === want ? '✓' : '？'} ${id} ${x.key}  台词：${x.line.read ?? x.line.text}${g === want ? '' : `\n     听到：${got.slice(0, 120)}`}`) }
}

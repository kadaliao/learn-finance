// 给影片配音。扫描全部台词（含每条分支），按「文字+音色+风格+模型」的哈希增量生成。
//   node scripts/voice.ts [id…]            生成缺的；不写 id 就是全部影片
//   node scripts/voice.ts <id> --dry       只看还差几句
//   node scripts/voice.ts <id> --listen [n]  让听写模型抽查 n 句（默认全部），列出和台词对不上的
//   录完会自动听写一遍：念成外语、或和台词差太远的，自己换个说法重录。--check 把已有的也补听一遍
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
/** 每次都点明说什么话；不算进哈希，早先录好的照用 */
const TONGUE = 'speaking Mandarin Chinese, '
const MAXGAP = .4
/** 这句录得比该有的语速慢多少，就加快多少；短句、本来就快的少动 */
function tempoOf(l: Line, sec: number): number { const n = ((l.read ?? l.text).match(/[\u4e00-\u9fff]/g) ?? []).length, k = CAST[l.who].pace / (n / sec); return n < 2 ? 1 : +Math.max(.95, Math.min(n < 6 ? 1.3 : 1.5, k ** (n < 6 ? .6 : .92))).toFixed(3) }
const hashOf = (l: Line) => createHash('sha1').update(rawHash(l) + CAST[l.who].pace + 'v4' + MAXGAP).digest('hex').slice(0, 14)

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
/** 句子中间超过 MAXGAP 秒的空白收到 MAXGAP：留得住语气，不拖 */
function squeeze(x: Float32Array): Float32Array {
  const F = 240, n = Math.floor(x.length / F), quiet = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += x[j] * x[j]; return Math.sqrt(s / F) < .008 }), max = Math.round(MAXGAP * 100), out: Float32Array[] = []; let from = 0
  for (let i = 0; i < n;) { if (!quiet[i]) { i++; continue } let j = i; while (j < n && quiet[j]) j++; if (j - i > max && i > 0 && j < n) { out.push(x.slice(from, (i + (max >> 1)) * F)); from = (j - (max - (max >> 1))) * F } i = j }
  out.push(x.slice(from)); const r = new Float32Array(out.reduce((s, o) => s + o.length, 0)); let p = 0
  for (const o of out) { if (p) for (let k = 0; k < 120; k++) { o[k] *= k / 120; r[p - 1 - k] *= k / 120 } r.set(o, p); p += o.length } return r
}
/** 短句偶尔会被念成外语（「看好了」念成 can holler）。录完听写一遍，不像就重录 */
const HEAR = TMP + '/heard', bare = (s: string) => s.replace(/[^\u4e00-\u9fff]/g, ''); mkdirSync(HEAR, { recursive: true })
async function hear(l: Line, wav: string): Promise<{ ok: boolean; got: string }> {
  const got = (await run('python3', [SCRIPTS + 'listen.py', wav, '--ask', '逐字写出听到的话。听到什么语言就写什么语言。数字写成汉字。'], { timeout: 60_000 })).stdout.trim(), a = [...bare(l.read ?? l.text)], b = [...bare(got)], abc = (got.match(/[a-z]+/gi) ?? []).length
  let row = new Array(b.length + 1).fill(0) as number[]; for (const c of a) { const next = [0]; b.forEach((d, j) => next.push(c === d ? row[j] + 1 : Math.max(row[j + 1], next[j]))); row = next }
  return { ok: a.length < 2 || row[b.length] / a.length >= (a.length < 6 ? .4 : .5) && abc <= ((l.read ?? l.text).match(/[a-z]+/gi) ?? []).length + 1, got }
}
async function verify(l: Line, raw: string, part: string) {
  const mark = `${HEAR}/${rawHash(l)}`; if (existsSync(mark)) return
  for (let k = 0; ; k++) {
    let h; try { h = await hear(l, raw) } catch { console.log(`  没能核对：${l.text.slice(0, 20)}`); return }
    if (h.ok) { writeFileSync(mark, h.got); return }
    console.log(`  念错了，${k < 3 ? '重录' : '留着，要人听'}：${l.text.slice(0, 20)} → ${h.got.replace(/\s+/g, ' ').slice(0, 40)}`); if (k >= 3) return
    await slot(() => run('python3', [SCRIPTS + 'tts.py', l.read ?? l.text, '-o', part, '--voice', CAST[l.who].tts, '--model', TTS_MODEL, '--style', TONGUE + (k < 1 ? styleOf(l) : CAST[l.who].style)], { timeout: 140_000 })); renameSync(part, raw); note({ raw: rawHash(l), ok: true, again: true, n: [...(l.read ?? l.text)].length })
  }
}
async function speak(l: Line, out: string, fresh: boolean): Promise<{ dur: number; env: string }> {
  const raw = `${RAW}/${rawHash(l)}.wav`
  const part = `${raw.slice(0, -4)}-${process.pid}.wav`
  if (fresh) rmSync(`${HEAR}/${rawHash(l)}`, { force: true })
  if (fresh || !existsSync(raw)) for (let k = 0; ; k++) {
    const t0 = Date.now()
    try { await slot(() => run('python3', [SCRIPTS + 'tts.py', l.read ?? l.text, '-o', part, '--voice', CAST[l.who].tts, '--model', TTS_MODEL, '--style', TONGUE + styleOf(l)], { timeout: 140_000 })); renameSync(part, raw); note({ raw: rawHash(l), ok: true, n: [...(l.read ?? l.text)].length, ms: Date.now() - t0 }); break }
    catch (e) { const m = String((e as { stderr?: string }).stderr ?? (e as Error).message).replace(/Bearer \S+/g, ''); note({ raw: rawHash(l), ok: false, ms: Date.now() - t0 }); if (k >= 6) throw new Error(m.slice(-300)); console.log(`  重试 ${k + 1}：${m.trim().split('\n').pop()?.slice(0, 110)}`); await sleep(Math.min(60_000, 4000 * 2 ** k) * (.8 + Math.random() * .5)) }
  }
  await verify(l, raw, part)
  // 掐头去尾、收紧句中空白 → 调到这个人的语速 → 统一到 -17 LUFS → 压成 mp3
  const floats = (b: Buffer) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~3)) as ArrayBuffer), PCM = ['-f', 'f32le', '-ar', '24000', '-ac', '1']
  const through = async (x: Float32Array, af: string, out: string[]) => { const p = run('ffmpeg', ['-hide_banner', '-y', ...PCM, '-i', '-', '-af', af, ...out], { encoding: 'buffer', maxBuffer: 1 << 28 }); p.child.stdin!.end(Buffer.from(x.buffer, x.byteOffset, x.byteLength)); return p as unknown as Promise<{ stdout: Buffer; stderr: Buffer }> }
  const cut = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.09,areverse'
  const dry = squeeze(floats((await run('ffmpeg', ['-v', 'error', '-i', raw, '-af', cut, ...PCM, '-'], { encoding: 'buffer', maxBuffer: 1 << 28 })).stdout as unknown as Buffer)); if (dry.length < 4800) throw new Error('生成的声音是空的')
  const speed = `atempo=${tempoOf(l, dry.length / 24000)}`, I = +(String((await through(dry, `${speed},loudnorm=I=-17:TP=-1.5:print_format=json`, ['-f', 'null', '-'])).stderr).match(/"input_i"\s*:\s*"(-?[\d.]+)"/)?.[1] ?? -20)
  const x = floats((await through(dry, `${speed},volume=${(-17 - I).toFixed(2)}dB,alimiter=limit=0.84:level=false`, [...PCM, '-'])).stdout), dur = x.length / 24000, n = Math.ceil(dur * 12) + 1, e: number[] = []
  const enc = run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', out]); enc.child.stdin!.end(Buffer.from(x.buffer)); await enc
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i * 2000; j < Math.min(x.length, (i + 1) * 2000); j++, c++) s += x[j] * x[j]; e.push(c ? Math.sqrt(s / c) : 0) }
  const top = [...e].sort((a, b) => a - b)[Math.floor(e.length * .92)] || 1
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
  for (const x of all) { const h = hashOf(x.line), o = old[x.key]?.hash.split('+')[0] === h ? old[x.key] : known.get(h); if (o && existsSync(`${dir}/${o.file.split('/').pop()}`) && !(redo && x.key.includes(redo)) && !(has('check') && !existsSync(`${HEAR}/${rawHash(x.line)}`))) now[x.key] = o; else todo.push(x) }
  console.log(`${id}：共 ${all.length} 句，沿用 ${all.length - todo.length}，要录 ${todo.length}`); if (has('dry')) continue
  /** 录到一半时，还没轮到的先用旧的顶着，别让正在看片、渲片的人听不到声音 */
  let busy = true; const still = (k: string) => busy && old[k] && existsSync(`${dir}/${old[k].file.split('/').pop()}`)
  const save = () => { const o = Object.fromEntries(all.filter(x => now[x.key] ?? still(x.key)).map(x => [x.key, now[x.key] ?? old[x.key]])); writeFileSync(mf + '.tmp', JSON.stringify(o, null, 1)); renameSync(mf + '.tmp', mf) }
  const done = new Map<string, Promise<VoiceManifest[string]>>()
  await Promise.all(Array.from({ length: 3 }, async () => { for (let x = todo.shift(); x; x = todo.shift()) { const it = x, h = hashOf(it.line)
    try {
      let p = done.get(h); if (!p) done.set(h, p = (async () => { const take = redo ? `+${Date.now().toString(36).slice(-4)}` : '', f = `${h}${take.replace('+', '-')}.mp3`; return { file: `${id}/${f}`, hash: h + take, ...await speak(it.line, `${dir}/${f}`, !!redo) } })())
      now[it.key] = await p; save(); console.log(`  ${it.key}  ${now[it.key].dur.toFixed(1)}s  ${it.line.text.slice(0, 22)}`)
    } catch (e) { failed++; console.log(`  ✗ ${it.key}: ${(e as Error).message}`) } } }))
  busy = false; save(); const keep = new Set(Object.values(now).map(v => v.file.split('/').pop())); for (const f of readdirSync(dir)) if (/^[0-9a-f]{14}.*\.mp3$/.test(f) && !keep.has(f)) rmSync(`${dir}/${f}`)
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

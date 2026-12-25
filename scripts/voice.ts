// 给影片配音。扫描全部台词（含每条分支），按「文字+音色+风格+模型」的哈希增量生成。
//   node scripts/voice.ts <id…>            生成缺的；全部影片写 --all
//   node scripts/voice.ts <id> --dry       只看还差几句
//   node scripts/voice.ts <id> --listen [n | key,key…]  让听写模型抽查 n 句，或只听 key 里含这些字的几句（snow.low#2,read）；默认全部
//   node scripts/voice.ts [id… | --all] --review   只读核对全部录音，把可疑的句子按影片列出来，不重录。听过的不再听
//   核对的规矩：同音字放过；数字不一致算错；八字以内的短句和带数字的句子，增、漏、改一个字都列出来
//   录完会自动听写一遍：念成外语、数字念错、或和台词差太远的，自己换个说法重录；别的可疑处列出来给人听。--check 把已有的也补听一遍
//   node scripts/voice.ts <id> --redo <key 的一部分>   这几句重录（换一版语气）
// 可以多个进程同时跑：全机共用 3 个名额，自动限速。旁白用本机模型录和听写（voice-local.py），一次一句，不花钱。
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { promisify } from 'node:util'
import { CAST, LOCAL_MODEL, TTS_MODEL } from '../src/film/cast.ts'
import { allLines } from '../src/film/engine.ts'
import type { Film, Line, VoiceManifest } from '../src/film/types.ts'
import { compare, type Verdict } from './hear.ts'
// @ts-ignore 纯 js 工具
import { ROOT, cli, filmFiles, loader, stop } from './film-lib.mjs'

const run = promisify(execFile), sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const { ids, has, opt }: { ids: string[]; has(k: string): boolean; opt(k: string): string | undefined } = cli({ dry: 0, check: 0, review: 0, listen: 2, redo: 1 }, 2)
if (ids.includes('_kit')) stop('_kit 是样张，不配音')
const SCRIPTS = homedir() + '/.agents/skills/tts/scripts/', TMP = ROOT + '.shots/film/.voice', RAW = TMP + '/raw', SLOTS = ROOT + '.shots/film/.slots'
mkdirSync(RAW, { recursive: true }); mkdirSync(SLOTS, { recursive: true })

const styleOf = (l: Line) => CAST[l.who].local ? CAST[l.who].style : [CAST[l.who].style, l.style].filter(Boolean).join(', ')
const rawHash = (l: Line) => createHash('sha1').update([l.read ?? l.text, CAST[l.who].tts, styleOf(l), CAST[l.who].local ? LOCAL_MODEL : TTS_MODEL].join('\n')).digest('hex').slice(0, 14)
/** 每次都点明说什么话；不算进哈希，早先录好的照用 */
const TONGUE = 'speaking Mandarin Chinese, '
const MAXGAP = .4
/** 这句录得比该有的语速慢多少，就加快多少；短句、本来就快的少动 */
function tempoOf(l: Line, sec: number): number { const n = ((l.read ?? l.text).match(/[\u4e00-\u9fff]/g) ?? []).length, k = CAST[l.who].pace / (n / sec); if (CAST[l.who].local) return n < 5 ? 1 : +Math.max(.95, Math.min(1.2, k)).toFixed(3); return n < 2 ? 1 : +Math.max(.95, Math.min(n < 6 ? 1.3 : 1.5, k ** (n < 6 ? .6 : .92))).toFixed(3) }
const hashOf = (l: Line) => createHash('sha1').update(rawHash(l) + CAST[l.who].pace + 'v4' + MAXGAP).digest('hex').slice(0, 14)

const pidOf = (d: string) => { try { return readFileSync(d + '/pid', 'utf8') } catch { return '' } }
/** 每次请求记一笔，算账用 */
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
/** 本机模型一次只跑一句 */
const LOCAL = ROOT + 'scripts/voice-local.py', TTS_HOME = process.env.TTS_HOME ?? '/Volumes/Data-External/MacCache/tts'
let queue: Promise<unknown> = Promise.resolve()
function alone<T>(f: () => Promise<T>): Promise<T> { const p = queue.then(f, f); queue = p.catch(() => {}); return p }
const quiet = { UV_CACHE_DIR: '/Volumes/Data-External/MacCache/uv', ...process.env, HF_HUB_OFFLINE: '1' }
async function record(l: Line, out: string, style: string, seed: number): Promise<void> {
  const text = l.read ?? l.text, c = CAST[l.who]
  if (c.local) await alone(() => run(TTS_HOME + '/venv/bin/python', [LOCAL, 'say', out, String(seed), c.tts, style, text], { timeout: 1_500_000, env: quiet }))
  else await slot(() => run('python3', [SCRIPTS + 'tts.py', text, '-o', out, '--voice', c.tts, '--model', TTS_MODEL, '--style', TONGUE + style], { timeout: 140_000 }))
}
/** 本机 Whisper 听写 */
const whisper = (f: string) => alone(async () => (await run('uvx', ['--offline', '--from', 'mlx-whisper', 'python', LOCAL, 'hear', f], { timeout: 300_000, env: quiet })).stdout.match(/^听到\t(.*)$/m)?.[1] ?? '')
/** 句子中间超过 MAXGAP 秒的空白收到 MAXGAP：留得住语气，不拖 */
function squeeze(x: Float32Array): Float32Array {
  const F = 240, n = Math.floor(x.length / F), quiet = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += x[j] * x[j]; return Math.sqrt(s / F) < .008 }), max = Math.round(MAXGAP * 100), out: Float32Array[] = []; let from = 0
  for (let i = 0; i < n;) { if (!quiet[i]) { i++; continue } let j = i; while (j < n && quiet[j]) j++; if (j - i > max && i > 0 && j < n) { out.push(x.slice(from, (i + (max >> 1)) * F)); from = (j - (max - (max >> 1))) * F } i = j }
  out.push(x.slice(from)); const r = new Float32Array(out.reduce((s, o) => s + o.length, 0)); let p = 0
  for (const o of out) { if (p) for (let k = 0; k < 120; k++) { o[k] *= k / 120; r[p - 1 - k] *= k / 120 } r.set(o, p); p += o.length } return r
}
/** 短句偶尔会被念成外语（「看好了」念成 can holler）。录完听写一遍，不像就重录 */
const HEAR = TMP + '/heard', bare = (s: string) => s.replace(/[^\u4e00-\u9fff]/g, ''); mkdirSync(HEAR, { recursive: true })
async function hear(l: Line, wav: string): Promise<{ ok: boolean; got: string; v: Verdict }> {
  const got = CAST[l.who].local ? await whisper(wav) : (await run('python3', [SCRIPTS + 'listen.py', wav, '--ask', '逐字写出听到的话。听到什么语言就写什么语言。数字写成汉字。'], { timeout: 60_000 })).stdout.trim(), a = [...bare(l.read ?? l.text)], b = [...bare(got)], abc = (got.match(/[a-z]+/gi) ?? []).length
  let row = new Array(b.length + 1).fill(0) as number[]; for (const c of a) { const next = [0]; b.forEach((d, j) => next.push(c === d ? row[j] + 1 : Math.max(row[j + 1], next[j]))); row = next }
  const v = compare(l.read ?? l.text, got)
  return { v, got, ok: !v.number && (a.length < 2 || row[b.length] / a.length >= (a.length < 6 ? .4 : .5) && abc <= ((l.read ?? l.text).match(/[a-z]+/gi) ?? []).length + 1) }
}
async function verify(l: Line, raw: string, part: string) {
  const mark = `${HEAR}/${rawHash(l)}`; if (existsSync(mark)) return
  for (let k = 0; ; k++) {
    let h; try { h = await hear(l, raw) } catch { console.log(`  没能核对：${l.text.slice(0, 20)}`); return }
    if (h.v.look) { try { const h2 = await hear(l, raw); if (h2.ok && !h2.v.look) h = h2 } catch { /* 用第一遍的 */ } } // 听写自己也会听错，可疑的再听一遍
    if (h.ok) { writeFileSync(mark, h.got); if (h.v.look && !h.v.mood) console.log(`  要人听一下（${h.v.diffs.join('、')}）：${l.read ?? l.text} → ${h.got.replace(/\s+/g, ' ')}`); return }
    console.log(`  念错了，${k < 3 ? '重录' : '留着，要人听'}：${l.text.slice(0, 20)} → ${h.got.replace(/\s+/g, ' ').slice(0, 40)}`); if (k >= 3) return
    await record(l, part, k < 1 ? styleOf(l) : CAST[l.who].style, 11 + k); renameSync(part, raw); note({ raw: rawHash(l), ok: true, again: true, n: [...(l.read ?? l.text)].length })
  }
}
async function speak(l: Line, out: string, fresh: boolean): Promise<{ dur: number; env: string }> {
  const raw = `${RAW}/${rawHash(l)}.wav`
  const part = `${raw.slice(0, -4)}-${process.pid}.wav`
  if (fresh) rmSync(`${HEAR}/${rawHash(l)}`, { force: true })
  if (fresh || !existsSync(raw)) for (let k = 0; ; k++) {
    const t0 = Date.now()
    try { await record(l, part, styleOf(l), fresh ? Date.now() % 9973 : 7); renameSync(part, raw); note({ raw: rawHash(l), ok: true, n: [...(l.read ?? l.text)].length, ms: Date.now() - t0 }); break }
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

const L = await loader(), files: Record<string, string> = filmFiles()
let failed = 0
for (const id of ids) {
  const film = (await L.load(files[id])).default as Film, dir = `${ROOT}public/film/${id}`, mf = dir + '/voice.json'
  if (!has('review')) mkdirSync(dir, { recursive: true })
  const all = allLines(film), old: VoiceManifest = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : {}, now: VoiceManifest = {}, redo = opt('redo'), t0 = Date.now()
  if (has('listen')) { await listen(id, all, old, dir); continue }
  if (has('review')) { await review(id, all, old, dir); continue }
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

/** 听一段成品 mp3，写出听到的字 */
async function dictate(file: string, wav: string, local?: boolean): Promise<string> {
  if (local) return whisper(file)
  await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-ar', '16000', '-ac', '1', wav]); let got = ''
  for (let k = 0; k < 4 && !got; k++) try { got = (await run('python3', [SCRIPTS + 'listen.py', wav, '--ask', '只逐字写出听到的中文，数字写成汉字，不要任何别的话。'], { timeout: 90_000 })).stdout.trim() } catch { await sleep(2500 * (k + 1)) }
  rmSync(wav, { force: true }); return got
}
function grade(v: Verdict, got: string) { return !got ? '没听到' : v.number ? '数字不对' : !v.look ? '' : v.mood ? '语气词' : v.near ? '近音' : '改了字' }
async function listen(id: string, all: ReturnType<typeof allLines>, m: VoiceManifest, dir: string) {
  const uniq = [...new Map(all.filter(x => m[x.key]).map(x => [m[x.key].file, x])).values()], arg = opt('listen'), keys = arg && !/^\d+$/.test(arg) ? arg.split(',') : undefined, n = keys ? 0 : +(arg ?? 0) || uniq.length
  const pick = keys ? all.filter(x => m[x.key] && keys.some(k => x.key.includes(k))) : uniq.filter((_, i) => i % Math.ceil(uniq.length / n) === 0)
  if (!pick.length) { console.log(`${id}：没有配过音的台词对得上「${arg}」。key 有：${all.map(x => x.key).join(' ')}`); failed++; return }
  for (const x of pick) { const want = x.line.read ?? x.line.text, got = await dictate(`${dir}/${m[x.key].file.split('/').pop()}`, `${TMP}/listen-${process.pid}.wav`, CAST[x.line.who].local), v = compare(want, got), g = grade(v, got)
    console.log(`${g ? '？' : '✓'} ${id} ${x.key}  台词：${want}${g || v.diffs.length ? `\n     听到：${got.replace(/\s+/g, ' ').slice(0, 120)}${g ? `   【${g}】` : ''}${v.diffs.length ? ` ${v.diffs.join('、')}` : ''}` : ''}`) }
}
/** 只读核对。听写结果按录音文件名记下来，改了规矩可以不花钱重判；可疑的再听一遍，两遍都可疑才列 */
async function review(id: string, all: ReturnType<typeof allLines>, m: VoiceManifest, dir: string) {
  const box = `${TMP}/dictated`; mkdirSync(box, { recursive: true })
  const todo = [...new Map(all.filter(x => m[x.key] && m[x.key].hash.split('+')[0] === hashOf(x.line)).map(x => [m[x.key].file, x])).values()], stale = all.filter(x => !m[x.key] || m[x.key].hash.split('+')[0] !== hashOf(x.line)).length, count = todo.length, out: { x: typeof all[number]; g: string; got: string; v: Verdict }[] = []
  await Promise.all(Array.from({ length: 3 }, async (_, w) => { for (let x = todo.shift(); x; x = todo.shift()) { const name = m[x.key].file.split('/').pop()!, want = x.line.read ?? x.line.text, mark = `${box}/${name.replace('.mp3', '')}.json`
    const heard: string[] = existsSync(mark) ? JSON.parse(readFileSync(mark, 'utf8')) : []
    let v = compare(want, heard[0] ?? ''), got = heard[0] ?? ''
    for (let k = 0; k < 2; k++) { if (!heard[k]) { const h = await dictate(`${dir}/${name}`, `${TMP}/review-${process.pid}-${w}.wav`, CAST[x.line.who].local); if (!h) break; heard[k] = h; writeFileSync(mark, JSON.stringify(heard)) } const q = compare(want, heard[k]); if (!k || !q.look || q.diffs.length < v.diffs.length) { v = q; got = heard[k] } if (!q.look) break }
    const g = grade(v, got); if (g) out.push({ x, g, got, v }) } }))
  const rank = ['没听到', '数字不对', '改了字', '近音', '语气词'], mood = out.filter(o => o.g === '语气词'); out.sort((a, b) => rank.indexOf(a.g) - rank.indexOf(b.g))
  console.log(`${out.length > mood.length ? '？' : '✓'} ${id}：核对 ${count} 句，可疑 ${out.length - mood.length}${mood.length ? `，另有 ${mood.length} 句只差语气词（${mood.map(o => `${o.x.key} ${o.v.diffs.join('、')}`).join('；')}）` : ''}${stale ? `，另有 ${stale} 句还没配音或台词改过` : ''}`)
  for (const { x, g, got, v } of out) if (g !== '语气词') console.log(`   【${g}】${x.key}  ${CAST[x.line.who].name || '旁白'}：${x.line.read ?? x.line.text}\n        听到：${got.replace(/\s+/g, ' ').slice(0, 120)}   ${v.diffs.join('、')}`)
}

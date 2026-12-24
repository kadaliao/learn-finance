// 成片的声音：台词、音效、垫乐按 src/film/mix.ts 的规矩混成一条，和网页里放的一致。film-render 用它；也能单独量：
//   node scripts/film-mix.ts <id…> [--vars …]        每句台词比垫乐响多少、有哪些空白、音效落在哪
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { buildPlan } from '../src/film/engine.ts'
import { BED, TAU, ducked, trackOf, type Track } from '../src/film/mix.ts'
import type { Film, Vars } from '../src/film/types.ts'
import { between, kweight, loudness } from './film-loud.ts'
const ROOT = new URL('..', import.meta.url).pathname, FILM = ROOT + 'public/film/', SR = 48000
export type Stereo = [Float32Array, Float32Array]
const cache = new Map<string, Stereo>()
function load(f: string): Stereo {
  let s = cache.get(f); if (!s) { const o = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }).stdout, x = new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.byteLength & ~7))), n = x.length >> 1; s = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { s[0][i] = x[i * 2]; s[1][i] = x[i * 2 + 1] } cache.set(f, s) } return s
}
/** 三条分轨：人声、音效、垫乐（已经压过） */
export function stems(tr: Track, music: string): { voice: Stereo; sfx: Stereo; bed: Stereo } {
  const n = Math.ceil(tr.total * SR), mk = (): Stereo => [new Float32Array(n), new Float32Array(n)], voice = mk(), sfx = mk(), bed = mk()
  const put = (d: Stereo, s: Stereo, at: number, g: number) => { const o = Math.round(at * SR); for (const c of [0, 1]) for (let i = 0; i < s[c].length && o + i < n; i++) if (o + i >= 0) d[c][o + i] += s[c][i] * g }
  for (const a of tr.audio) if (a.file && existsSync(FILM + a.file)) put(voice, load(FILM + a.file), a.at, 1)
  for (const c of tr.cues) put(sfx, load(`${FILM}music/sfx-${c.sfx}.mp3`), c.at, c.gain)
  const m = load(`${FILM}music/bed-${music}.mp3`), talk = tr.audio.map(a => [a.at, a.at + a.dur] as const), H = 240; let g = 0
  for (let i = 0; i < n; i += H) { const t = i / SR, down = ducked(talk, t), to = t > tr.total - 2.2 ? 0 : down ? BED.duck : BED.open, tau = t > tr.total - 2.2 ? .7 : down ? TAU.down : TAU.up, k = 1 - Math.exp(-1 / SR / tau); for (let j = i; j < Math.min(n, i + H); j++) { g += (to - g) * k; for (const c of [0, 1]) bed[c][j] = m[c][j % m[c].length] * g } }
  return { voice, sfx, bed }
}
export function mixdown(tr: Track, music: string, a = 0, z = tr.total): Buffer {
  const s = stems(tr, music), i0 = Math.round(a * SR), n = Math.round((z - a) * SR), o = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) for (const c of [0, 1]) o[i * 2 + c] = (s.voice[c][i0 + i] ?? 0) + (s.sfx[c][i0 + i] ?? 0) + (s.bed[c][i0 + i] ?? 0)
  return Buffer.from(o.buffer)
}
if (import.meta.url === `file://${process.argv[1]}`) {
  // @ts-ignore 纯 js 工具
  const { loader } = await import('./film-lib.mjs'), L = await loader(), argv = process.argv.slice(2), vi = argv.indexOf('--vars'), ids = argv.filter((x, i) => !x.startsWith('--') && i !== vi + 1 || vi < 0 && !x.startsWith('--'))
  const picks: Vars = vi < 0 ? {} : Object.fromEntries(argv[vi + 1].split(',').map(s => { const [k, v] = s.split(':'); return [k, isNaN(+v) ? v : +v] }))
  for (const id of ids) {
    const p = (readdirSync(ROOT + 'src/film/films', { recursive: true }) as string[]).find(f => f.split('/').pop() === id + '.tsx')!, film = (await L.load('/src/film/films/' + p)).default as Film
    const tr = trackOf(buildPlan(film, picks, JSON.parse(readFileSync(`${FILM}${id}/voice.json`, 'utf8')))), s = stems(tr, film.music ?? 'yuan'), kv = s.voice.map(c => kweight(c, SR)), kb = s.bed.map(c => kweight(c, SR))
    const rows = tr.audio.map(a => { const v = between(kv, SR, a.at, a.at + a.dur), b = between(kb, SR, a.at, a.at + a.dur); return { key: a.key, v, b, d: v - b } }), ds = rows.map(r => r.d).sort((x, y) => x - y)
    console.log(`${id}  ${tr.total.toFixed(1)} 秒  人声 ${loudness(s.voice, SR).toFixed(1)} LUFS  台词比垫乐响：最少 ${ds[0].toFixed(1)}  中位 ${ds[ds.length >> 1].toFixed(1)}  最多 ${ds[ds.length - 1].toFixed(1)} LU${ds[0] < 18 ? '  ✗ 低于 18' : ''}`)
    rows.filter(r => r.d < 18).forEach(r => console.log(`   ${r.key}  人声 ${r.v.toFixed(1)}  垫乐 ${r.b.toFixed(1)}  差 ${r.d.toFixed(1)}`))
    const gaps = tr.audio.map((a, i) => ({ k: a.key, g: (tr.audio[i + 1]?.at ?? tr.total) - a.at - a.dur })), talk = tr.audio.reduce((x, a) => x + a.dur, 0)
    console.log(`   说话 ${talk.toFixed(1)} 秒，占 ${(talk / tr.total * 100).toFixed(0)}%；句间空白中位 ${gaps.map(x => x.g).sort((a, b) => a - b)[gaps.length >> 1].toFixed(2)} 秒；超过 1.5 秒的：${gaps.filter(x => x.g > 1.5).map(x => `${x.k} 后 ${x.g.toFixed(1)}`).join('，') || '没有'}`)
    const near = tr.cues.filter(c => tr.audio.some(a => Math.abs(c.at - a.at) < .12 || Math.abs(c.at - a.at - a.dur) < .12)); console.log(`   音效 ${tr.cues.length} 个，离句首句尾不到 0.12 秒的 ${near.length} 个${near.length ? '：' + near.map(c => `${c.sfx}@${c.at.toFixed(1)}`).join(' ') : ''}`)
  }
  await L.close(); process.exit(0)
}

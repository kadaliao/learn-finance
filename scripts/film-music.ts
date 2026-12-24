// 合成影片的垫乐和音效 → public/film/music/*.mp3。全部是算出来的，没有采样，不调用任何服务。
//   node scripts/film-music.ts <bed-yuan sfx-water … | --all>
// 琴：拨弦物理模型（两个振动面的弦 + 拨点 + 起音的指声 + 走手滑音和吟猱 + 琴体共振）；再加一层很轻的底音和一间算出来的屋子的混响。
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { rng } from '../src/lib/rng.ts'
import { db, loudness, maxLoud } from './film-loud.ts'
// @ts-ignore 纯 js 工具
import { cli, stop } from './film-lib.mjs'
const NAMES = ['bed-yuan', 'bed-xing', 'bed-you', ...['coin', 'coins', 'page', 'stamp', 'drum', 'gong', 'pluck', 'sweep', 'drop', 'wood', 'water', 'whoosh'].map(s => 'sfx-' + s)], { rest: only, has: flag }: { rest: string[]; has(k: string): boolean } = cli({ all: 0 })
if (!only.length && !flag('all')) stop('没写名字。全做写 --all'); for (const n of only) if (!NAMES.includes(n)) stop(`没有「${n}」，有：${NAMES.join(' ')}`)
const SR = 48000, OUT = new URL('../public/film/music/', import.meta.url).pathname, want = (n: string) => !only.length || only.includes(n)
mkdirSync(OUT, { recursive: true })
type Buf = [Float32Array, Float32Array]
const buf = (sec: number): Buf => [new Float32Array(Math.round(sec * SR)), new Float32Array(Math.round(sec * SR))]
const noise = (n: number, seed: number) => { const r = rng(seed); return Float32Array.from({ length: n }, () => r.next() * 2 - 1) }

/* —— 滤波 —— */
function biquad(x: Float32Array, b0: number, b1: number, b2: number, a1: number, a2: number) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v } return y }
const rbj = (f: number, Q: number) => { const w = 2 * Math.PI * f / SR; return [Math.sin(w) / 2 / Q, Math.cos(w)] as const }
function low(x: Float32Array, f: number, Q = .7) { const [al, c] = rbj(f, Q), a = 1 + al; return biquad(x, (1 - c) / 2 / a, (1 - c) / a, (1 - c) / 2 / a, -2 * c / a, (1 - al) / a) }
function high(x: Float32Array, f: number, Q = .7) { const [al, c] = rbj(f, Q), a = 1 + al; return biquad(x, (1 + c) / 2 / a, -(1 + c) / a, (1 + c) / 2 / a, -2 * c / a, (1 - al) / a) }
function band(x: Float32Array, f: number, Q = 1) { const [al, c] = rbj(f, Q), a = 1 + al; return biquad(x, al / a, 0, -al / a, -2 * c / a, (1 - al) / a) }

/* —— 琴 —— */
interface Note { vel?: number; /** 从低（负）或高（正）多少音分滑进来 */ slide?: number; /** 滑多久 */ over?: number; /** 吟猱的深浅，音分 */ vib?: number; /** 泛音：清、远 */ harm?: boolean; seed?: number; decay?: number }
/** 琴体的几个共振：频率、尖锐程度、分量 */
const BODY = [[96, 14, 1], [147, 17, .9], [208, 20, .75], [287, 22, .8], [371, 24, .55], [468, 26, .5], [655, 28, .34], [905, 30, .22], [1290, 32, .13]] as const
function pluck(hz: number, sec: number, { vel = .6, slide = 0, over = .13, vib = 0, harm, seed = 1, decay = 1 }: Note = {}): Float32Array {
  const n = Math.round(sec * SR), r = rng(seed * 7919 + 3), mix = new Float32Array(n), N = 4096
  const T60 = decay * (harm ? 5 : hz < 100 ? 8 : hz < 200 ? 6.5 : hz < 400 ? 4.6 : 3), spot = harm ? .5 : .12 + r.next() * .07, vr = 3.9 + r.next() * .9
  // 起音越重越亮；拨点决定哪些谐音缺席
  const P = SR / hz, burst = Math.round(P), raw = low(noise(burst * 3, seed + 11), harm ? 2200 : 1500 + vel * vel * 9000, .6).slice(burst, burst * 2), lag = Math.round(burst * spot)
  const exc = Float32Array.from(raw, (v, i) => v + (harm ? 1 : -1) * raw[(i - lag + burst) % burst]); let mean = 0, pk = 0; for (const v of exc) mean += v / burst; for (let i = 0; i < burst; i++) { exc[i] -= mean; pk = Math.max(pk, Math.abs(exc[i])) }
  for (const [cent, tl, g0] of [[0, T60, .62], [1.3, T60 * .38, .5]] as const) { // 弦的两个振动面：一快一慢地衰减
    const line = new Float32Array(N); for (let i = 0; i < burst; i++) line[i] = exc[i] / pk
    const d = harm ? .3 : hz < 130 ? .3 : .38, ap = harm ? 0 : -.22 - .1 * r.next(), g = Math.pow(.001, 1 / (hz * tl)); let w = burst, prev = 0, ax = 0, ay = 0
    for (let i = 0; i < n; i++) {
      const t = i / SR, sl = slide * (t < over ? .5 + .5 * Math.cos(Math.PI * t / over) : 0), vb = vib && t > .3 ? vib * Math.min(1, (t - .3) * 2.2) * Math.exp(-(t - .3) / 1.5) * Math.sin(2 * Math.PI * (vr - .35 * t) * (t - .3)) : 0
      const D = SR / (hz * 2 ** ((cent + sl + vb + 7 * vel * Math.exp(-t / .05)) / 1200)) - d - (1 - ap) / (1 + ap), p = w - D + N * 4, a = Math.floor(p), q = p - a
      const y0 = line[(a - 1) % N], y1 = line[a % N], y2 = line[(a + 1) % N], y3 = line[(a + 2) % N], v = y1 + .5 * q * (y2 - y0 + q * (2 * y0 - 5 * y1 + 4 * y2 - y3 + q * (3 * (y1 - y2) + y3 - y0)))
      const lp = (1 - d) * v + d * prev; prev = v; const z = ap * lp + ax - ap * ay; ax = lp; ay = z; const y = g * z; // 全通：弦有硬度，谐音越高越偏高
      line[w % N] = y; w++; mix[i] += y * g0
    }
  }
  const s = high(mix, 55), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = s[i] * .62
  for (const [f, Q, g] of BODY) { const m = band(s, f, Q / 3); for (let i = 0; i < n; i++) out[i] += m[i] * g * .7 }
  if (!harm) { // 指甲擦弦、指头落在琴面上、走手的摩擦
    const nail = band(noise(Math.round(SR * .05), seed + 5), 2300, .8), rub = slide ? band(noise(Math.round(over * SR), seed + 6), 1100, .7) : undefined
    for (let i = 0; i < nail.length; i++) out[i] += nail[i] * .26 * vel * (Math.exp(-i / SR * 230) + .5 * (i > SR * .006 ? Math.exp(-(i / SR - .006) * 300) : 0)) * Math.min(1, i / 90)
    for (let i = 0; i < SR * .09; i++) { const t = i / SR; out[i] += Math.sin(2 * Math.PI * 104 * t) * .2 * vel * Math.exp(-t * 48) * Math.min(1, i / 150) }
    if (rub) for (let i = 0; i < rub.length; i++) out[i] += rub[i] * .035 * Math.sin(Math.PI * i / rub.length)
  }
  const air = low(out, 3000 + vel * 6500, .6), e = Math.min(n, Math.round(SR * .5)); let mx = 0; for (const v of air) mx = Math.max(mx, Math.abs(v))
  for (let i = 0; i < n; i++) air[i] *= vel / (mx || 1) * Math.min(1, i / 70, (n - i) / e); return air
}

/* —— 屋子 —— 冲激响应是一段分频衰减的噪声，用 FFT 卷上去；循环的曲子把尾巴绕回开头 */
function fft(re: Float64Array, im: Float64Array, inv = false) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, cs = new Float64Array(h), sn = new Float64Array(h); for (let k = 0; k < h; k++) { const a = 2 * Math.PI * k / len * (inv ? 1 : -1); cs[k] = Math.cos(a); sn[k] = Math.sin(a) }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const u = i + k, v = u + h, xr = re[v] * cs[k] - im[v] * sn[k], xi = re[v] * sn[k] + im[v] * cs[k]; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n }
}
function room(b: Buf, wet: number, T: number, loop: boolean) {
  const n = b[0].length, L = Math.round(T * 1.15 * SR), M = 2 ** Math.ceil(Math.log2(n + L)), pre = Math.round(.021 * SR)
  for (const c of [0, 1] as const) {
    const h = new Float32Array(L); for (const [f, Q, t60, g] of [[260, .5, T, 1], [900, .5, T * .78, .8], [2600, .6, T * .45, .42], [6000, .7, T * .22, .16]] as const) { const x = band(noise(L, 31 + c * 97 + Math.round(f)), f, Q); for (let i = pre; i < L; i++) h[i] += x[i] * g * Math.pow(.001, (i - pre) / SR / t60) * Math.min(1, (i - pre) / 900) }
    for (const [ms, g] of [[11 + c * 3, .5], [19 - c * 2, .38], [29 + c * 5, .3], [41 - c * 4, .2]] as const) h[Math.round(ms / 1000 * SR)] += g * 3
    let e = 0; for (const v of h) e += v * v; const k = wet / Math.sqrt(e)
    const ar = new Float64Array(M), ai = new Float64Array(M); for (let i = 0; i < n; i++) ar[i] = b[c][i] * .8 + b[1 - c][i] * .2; for (let i = 0; i < L; i++) ai[i] = h[i] * k
    // 两个实信号塞进一次复 FFT，再拆开相乘
    fft(ar, ai); const br = new Float64Array(M), bi = new Float64Array(M); for (let i = 0; i < M; i++) { const j = (M - i) & (M - 1), xr = (ar[i] + ar[j]) / 2, xi = (ai[i] - ai[j]) / 2, hr = (ai[i] + ai[j]) / 2, hi = (ar[j] - ar[i]) / 2; br[i] = xr * hr - xi * hi; bi[i] = xr * hi + xi * hr }
    fft(br, bi, true); const dst = c ? right : left; dst.length = 0; for (let i = 0; i < n + L; i++) dst.push(br[i])
  }
  for (const [c, src] of [[0, left], [1, right]] as const) for (let i = 0; i < src.length; i++) { if (i < n) b[c][i] += src[i]; else if (loop) b[c][i % n] += src[i] }
}
const left: number[] = [], right: number[] = []

/* —— 摆放、写文件 —— */
function put(b: Buf, x: Float32Array, at: number, gain = 1, pan = 0, loop = true) { const s = Math.round(at * SR), n = b[0].length, l = Math.cos((pan + 1) * Math.PI / 4) * gain, r = Math.sin((pan + 1) * Math.PI / 4) * gain; for (let i = 0; i < x.length; i++) { let j = s + i; if (j >= n) { if (!loop) break; j %= n } b[0][j] += x[i] * l; b[1][j] += x[i] * r } }
function save(name: string, b: Buf, gain: number, kbps: number, mono: boolean) {
  const n = b[0].length, o = new Float32Array(n * 2); let pk = 0; for (let i = 0; i < n; i++) { o[i * 2] = b[0][i] * gain; o[i * 2 + 1] = b[1][i] * gain; pk = Math.max(pk, Math.abs(o[i * 2]), Math.abs(o[i * 2 + 1])) }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', ...(mono ? ['-ac', '1'] : []), '-c:a', 'libmp3lame', '-b:a', kbps + 'k', `${OUT}${name}.mp3`], { input: Buffer.from(o.buffer), maxBuffer: 1 << 28 }); if (r.status) throw new Error(String(r.stderr)); console.log(`${name}  ${(n / SR).toFixed(1)} 秒  峰值 ${db(pk).toFixed(1)} dB`)
}
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const hz = (s: string) => 440 * 2 ** ((SEMI[s[0]] + 12 * +s[1] - 57) / 12)

/* —— 垫乐 —— 五声，一句一句地写。[隔几拍再弹下一个, 音, 力度, 手法]；'-' 是空着 */
type Ev = readonly [number, string, number?, Note?]
const up = (c = 180, o = {}): Note => ({ slide: -c, over: .16, ...o }), down = (c = 150, o = {}): Note => ({ slide: c, over: .2, ...o }), yin = (v = 18, o = {}): Note => ({ vib: v, ...o }), fan: Note = { harm: true }
/** 弹一段。每个音的早晚、轻重、左右都有一点点出入，句尾渐慢 */
function perform(b: Buf, ev: readonly Ev[], beat: number, start: number, seed: number, gain = 1): number {
  const r = rng(seed); let t = start; ev.forEach(([gap, s, v = .5, o = {}], i) => {
    if (s !== '-') for (const [k, one] of s.split('+').entries()) { const f = hz(one), vel = Math.max(.15, Math.min(1, v * (.7 + r.next() * .55))); put(b, pluck(f, o.harm ? 5 : f < 130 ? 8 : 6, { ...o, ...(k ? { slide: 0, vib: 0 } : {}), vel, decay: .62 + r.next() * .5, seed: seed * 100 + i * 3 + k }), Math.max(0, t + (r.next() - .5) * .09 + k * (.035 + r.next() * .03)), gain * (o.harm ? .42 : 1), Math.max(-.6, Math.min(.6, Math.log2(f / 200) * .22 + (r.next() - .5) * .12))) }
    const tail = ev[i + 1]?.[1] === '-' || i === ev.length - 1; t += gap * beat * (tail ? 1.08 : 1 + (r.next() - .5) * .09)
  }); return t
}
/** 底音：极轻的长音，慢慢起伏 */
function drone(b: Buf, notes: readonly string[], gain: number, seed: number) {
  const n = b[0].length, r = rng(seed); for (const [k, s] of notes.entries()) for (const c of [0, 1] as const) { const f = hz(s) * (1 + (c ? 1 : -1) * .0007), cyc = Math.round(f * n / SR), ph = r.next() * 6.28, m = 2 + k + c, p2 = r.next() * 6.28
    for (let i = 0; i < n; i++) { const u = i / n * Math.PI * 2, e = .5 + .32 * Math.sin(u * m + ph) + .18 * Math.sin(u * (m * 2 + 1) + p2); const x = cyc * u + ph; b[c][i] += (Math.sin(x) + .28 * Math.sin(2 * x + .4) + .1 * Math.sin(3 * x)) * e * gain / (k + 1) } }
}
const R = (n: number): Ev => [n, '-']
const BEDS: Record<string, { len: number; beat: number; room: [number, number]; drone: [string[], number]; score: Ev[] }> = {
  'bed-yuan': { len: 92, beat: .92, room: [.2, 2], drone: [['F2', 'C3'], .011], score: [
    [2.2, 'F2', .42], [.7, 'C3', .4], [.45, 'D3', .34], [2.7, 'F3', .52, up(200, yin(14))], R(2.4),
    [1.3, 'G3', .45], [.4, 'A3', .38], [.75, 'G3', .34], [1.1, 'F3', .4], [3, 'D3', .5, down(120, yin(20))], [1.4, 'C2', .34], R(1.6),
    [.8, 'C5', .4, fan], [1.25, 'A4', .34, fan], [3.4, 'F4', .4, fan], R(1.8),
    [.55, 'A3', .4], [1.5, 'C4', .56, up(170)], [.35, 'D4', .34], [.9, 'C4', .4], [2.6, 'A3', .46, yin(24)], [.6, 'F2+C3', .36], R(2.3),
    [.9, 'G3', .38], [.5, 'F3', .3], [1.7, 'G3', .46, up(200)], [.65, 'D3', .36], [3.3, 'C3', .48, yin(12)], R(2.1),
    [1.6, 'D3+A3', .42], [.45, 'C4', .36], [.8, 'A3', .4, down(200)], [1.2, 'G3', .36], [3.6, 'F3', .5, yin(18)], [1.2, 'F2', .32], R(1.7),
    [1.1, 'G4', .34, fan], [.7, 'A4', .32, fan], [4, 'C5', .36, fan]] },
  'bed-xing': { len: 78, beat: .56, room: [.13, 1.3], drone: [['G2', 'D3'], .006], score: [
    [1.5, 'G2', .46], [1, 'D3', .34], [.5, 'G3', .4], [1.2, 'A3', .46, up(180)], [.8, 'B3', .4], [2.6, 'A3', .44, yin(12)], R(1.6),
    [1, 'E2', .4], [1.5, 'B2', .32], [.5, 'D4', .5], [.75, 'B3', .36], [.7, 'A3', .4], [3, 'G3', .48, yin(14)], R(2),
    [1.45, 'C3', .44], [.55, 'G3', .32], [.5, 'E3', .34], [1.5, 'G3', .48, up(160)], [.5, 'A3', .36], [2.4, 'E3', .42], [.9, 'D3', .3], R(2.3),
    [1.5, 'D2', .42], [.55, 'A3', .42], [.45, 'B3', .36], [1.9, 'D4', .56, up(200, yin(16))], [.6, 'E4', .38], [.55, 'D4', .34], [1.1, 'B3', .4], [2.8, 'A3', .44], R(1.9),
    [1.5, 'G2', .44], [1, 'D3', .3], [.75, 'B3', .42], [.75, 'A3', .34], [.5, 'G3', .38], [2.2, 'E3', .46, down(150)], R(2.7),
    [1, 'C3', .4], [.5, 'E3', .32], [1.35, 'G3', .44], [.65, 'A3', .36], [.5, 'G3', .32], [1.6, 'D3', .42], [3.2, 'G3+D3', .48, yin(12)], R(2.2),
    [.7, 'D5', .34, fan], [1.1, 'B4', .32, fan], [2.8, 'G4', .36, fan], [1.6, 'E2', .36], [1.3, 'B2', .28], [.6, 'D3', .36], [.5, 'E3', .32], [2.6, 'G3', .46, up(150)], R(2),
    [1.4, 'D2', .4], [.6, 'D3', .3], [.8, 'A3', .4], [.55, 'B3', .32], [2.8, 'A3', .4, yin(18)], R(1.4)] },
  'bed-you': { len: 96, beat: 1.15, room: [.32, 2.8], drone: [['A1', 'E2'], .022], score: [
    [3.4, 'A2', .46, down(90, yin(16))], [.9, 'E3', .34], [3.2, 'G3', .44, up(220, yin(26))], R(2.6),
    [1.4, 'D3', .36], [.7, 'E3', .32], [4, 'C3', .46, down(200, yin(22))], [1.8, 'A1', .34], R(2.2),
    [1.2, 'E4', .3, fan], [4.2, 'A4', .32, fan], R(2),
    [2.1, 'G2', .42], [.6, 'D3', .3], [.55, 'E3', .34], [3.8, 'A3', .5, up(260, yin(30))], R(2.8),
    [1.6, 'G3', .36], [.9, 'E3', .32, down(180)], [4.4, 'D3', .42, yin(20)], R(1.8),
    [2.6, 'E2+C3', .4], [.8, 'A3', .3], [4.6, 'E3', .4, down(140, yin(24))], R(2.4),
    [3, 'A1', .36], [1.5, 'D4', .28, fan], [4, 'E4', .3, fan]] },
}
for (const [name, q] of Object.entries(BEDS)) if (want(name)) {
  const b = buf(q.len), end = perform(b, q.score, q.beat, .5, name.length * 13 + name.charCodeAt(4)); if (end > q.len + 1) console.log(`  ${name} 写了 ${end.toFixed(1)} 秒，超出 ${q.len}`)
  drone(b, q.drone[0], q.drone[1], 7); room(b, q.room[0], q.room[1], true); save(name, b, 10 ** ((-23 - loudness(b, SR)) / 20), 112, false)
}

/* —— 音效 —— 都归一到同样的响度（最响的 0.4 秒），长的都有淡入淡出 */
const ping = (fs: readonly (readonly [number, number, number])[], sec: number, rise = .004) => { const n = Math.round(SR * sec), x = new Float32Array(n); for (const [f, g, d] of fs) for (let i = 0; i < n; i++) x[i] += Math.sin(2 * Math.PI * f * i / SR) * g * Math.exp(-i / SR / d) * Math.min(1, i / SR / rise); return x }
const env = (x: Float32Array, f: (t: number) => number) => x.map((v, i) => v * f(i / SR)), bell = (t: number, a: number, w: number) => Math.exp(-(((t - a) / w) ** 2))
const drip = (f: number, k: number) => { const n = Math.round(SR * .2), x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * f * (1 + t * (4 + 4 * k)) / SR; x[i] = Math.sin(ph) * Math.exp(-t * 26) * Math.min(1, t / .006) } return x }
const wood = (f: number, seed: number) => { const x = env(noise(Math.round(SR * .2), seed), t => Math.exp(-t * 330) * Math.min(1, t / .0015)), a = band(x, f, 11), c = band(x, f * 2.41, 14); return env(a.map((v, i) => v * 6 + c[i] * 2), t => Math.exp(-t * 16)) }
/** 旧铜钱：音高低、闷一点，不刺耳 */
const coin = (s: number) => low(ping([[1720 * s, .5, .1], [2690 * s, .34, .075], [3910 * s, .16, .045], [1130 * s, .2, .12]], .5), 5200)
const one = (name: string, sec: number, to: number, f: (b: Buf) => void, wet = .2, T = 1.3) => { if (!want('sfx-' + name)) return; const b = buf(sec); f(b); room(b, wet, T, false); const n = b[0].length, k = Math.round(SR * Math.min(.5, sec * .3)); for (let i = 0; i < k; i++) for (const c of b) c[n - 1 - i] *= (i / k) ** 1.5; save('sfx-' + name, b, 10 ** ((to - maxLoud(b, SR, .4)) / 20), 80, true) }
const add = (b: Buf, x: Float32Array, at = 0, g = 1, pan = 0) => put(b, x, at, g, pan, false)
one('coin', 1, -24, b => { add(b, coin(1)); add(b, coin(1.06), .085, .4) })
one('coins', 2.2, -23, b => { const r = rng(4); for (let i = 0; i < 20; i++) { const u = r.next() ** 1.3; add(b, coin(.8 + r.next() * .42), .02 + u * 1.2, (.2 + r.next() * .3) * (1 - u * .5), r.next() - .5) } })
one('page', .9, -27, b => { const x = noise(SR * .7, 8), y = band(x, 1700, .6), z = band(x, 3600, .8); add(b, y.map((v, i) => { const t = i / SR; return (v + z[i] * .35) * (bell(t, .16, .075) + .6 * bell(t, .36, .09)) })) }, .12)
one('stamp', .8, -23, b => { const q = low(noise(SR * .4, 5), 700); let ph = 0; add(b, q.map((v, i) => { const t = i / SR; ph += 2 * Math.PI * (66 + 70 * Math.exp(-t * 38)) / SR; return (Math.sin(ph) * Math.exp(-t * 15) + v * 1.5 * Math.exp(-t * 60)) * Math.min(1, t / .004) })) }, .18)
one('drum', 2, -22, b => { const q = low(noise(SR * 1.5, 6), 520); let ph = 0; add(b, q.map((v, i) => { const t = i / SR; ph += 2 * Math.PI * (78 + 40 * Math.exp(-t * 20)) / SR; return (Math.sin(ph) * Math.exp(-t * 4) + v * .9 * Math.exp(-t * 40)) * Math.min(1, t / .006) })) }, .35, 1.8)
one('gong', 4.5, -25, b => add(b, env(ping([[174, .5, 1.6], [261, .34, 1.3], [349, .26, 1], [467, .15, .8], [610, .09, .5], [175.3, .4, 1.6]], 4.4, .05), t => Math.min(1, .35 + t * 2.2))), .35, 2.4)
one('pluck', 3, -25, b => { add(b, pluck(hz('G3'), 2.9, { vel: .5, slide: -120, vib: 14, seed: 2 })); add(b, pluck(hz('D4'), 2.7, { vel: .4, seed: 3 }), .13, .8) }, .4, 1.8)
one('sweep', 3.6, -26, b => ['F2', 'C3', 'D3', 'F3', 'G3', 'A3', 'C4', 'D4', 'F4'].reduce((t, s, i) => { add(b, pluck(hz(s), 2.4, { vel: .28 + i * .035, seed: i + 5 }), t, .7, i * .1 - .4); return t + .13 - i * .006 }, .02), .45, 2.2)
one('drop', 1.2, -28, b => { add(b, drip(430, .3)); add(b, drip(610, .7), .17, .4, .2) }, .55, 1.8)
one('wood', .7, -28, b => { add(b, wood(560, 3)); add(b, wood(690, 4), .16, .45) }, .2)
one('water', 5, -29, b => { const n = SR * 5, r = rng(12), e = (t: number) => Math.min(1, t / 1.6) ** 1.6 * Math.min(1, (5 - t) / 2.2) ** 1.4; for (const c of [0, 1] as const) { const x = noise(n, 12 + c), a = band(x, 520, .5), h = band(x, 1500, .6); for (let i = 0; i < n; i++) { const t = i / SR; b[c][i] += (a[i] * (.7 + .3 * Math.sin(t * 5.1 + c) * Math.sin(t * 2.3)) + h[i] * .25 * (.5 + .5 * Math.sin(t * 3.7 + c))) * e(t) * .5 } } for (let i = 0; i < 26; i++) { const t = .5 + r.next() * 3.4; add(b, drip(380 + r.next() * 620, r.next()), t, .16 * e(t), r.next() * 1.4 - .7) } }, .35, 1.8)
one('whoosh', 1.2, -29, b => { const x = noise(SR, 14), a = band(x, 600, .7), h = band(x, 1700, .8); add(b, a.map((v, i) => { const t = i / SR; return (v * (1 - t) + h[i] * t * .7) * Math.sin(Math.PI * t) ** 2 })) }, .2)

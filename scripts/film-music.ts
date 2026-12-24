// 合成影片的垫乐和音效 → public/film/music/*.mp3。全部是算出来的，没有采样。
//   node scripts/film-music.ts
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { rng } from '../src/lib/rng.ts'
const SR = 44100, OUT = new URL('../public/film/music/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
type Buf = [Float32Array, Float32Array]
const buf = (sec: number): Buf => [new Float32Array(Math.round(sec * SR)), new Float32Array(Math.round(sec * SR))]

/** 拨弦（Karplus–Strong，延迟线长度可变，所以能做绰注和吟猱） */
function pluck(hz: number, sec: number, o: { slide?: number; vib?: number; bright?: number; seed?: number; harm?: boolean; decay?: number } = {}): Float32Array {
  const n = Math.round(sec * SR), out = new Float32Array(n), N = 8192, line = new Float32Array(N), r = rng(o.seed ?? 1), P = Math.round(SR / hz)
  let lp = 0; const k = o.bright ?? .38; for (let i = 0; i < P; i++) { lp += k * (r.next() * 2 - 1 - lp); line[i] = lp }
  let m = 0; for (let i = 0; i < P; i++) m += line[i] / P; for (let i = 0; i < P; i++) line[i] -= m
  if (o.harm) for (let i = 0; i < P; i++) line[i] = (line[i] + line[(i + (P >> 1)) % P]) * .5 // 泛音：去掉奇次
  const T = (o.decay ?? 1) * (hz < 110 ? 7 : hz < 220 ? 5.5 : hz < 440 ? 4 : 2.6), g = Math.pow(.001, 1 / (hz * T)); let w = P, prev = 0, dcx = 0, dcy = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = hz * 2 ** (((o.slide ?? 0) * Math.exp(-t / .07) + (o.vib ?? 0) * Math.sin(2 * Math.PI * 4.6 * t) * Math.min(1, Math.max(0, (t - .35) * 2)) * Math.exp(-t / 1.6)) / 1200), D = SR / f - .5
    const p = w - D + N * 4, a = Math.floor(p), q = p - a, v = line[a % N] * (1 - q) + line[(a + 1) % N] * q, y = g * (.5 * v + .5 * prev); prev = v
    line[w % N] = y; w++; const z = y - dcx + .996 * dcy; dcx = y; dcy = z; out[i] = z
  }
  // 琴箱：两个共鸣峰，再削掉一点指甲声
  const body = peak(peak(out, 118, 1.1, 4), 245, 1.2, 5), air = low(body, 3600); let mx = 0; for (const x of air) mx = Math.max(mx, Math.abs(x)); const fade = Math.min(n, SR * .4)
  for (let i = 0; i < n; i++) air[i] *= .9 / (mx || 1) * Math.min(1, (n - i) / fade); return air
}
function biquad(x: Float32Array, b0: number, b1: number, b2: number, a1: number, a2: number) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v } return y }
function peak(x: Float32Array, f: number, Q: number, db: number) { const A = 10 ** (db / 40), w = 2 * Math.PI * f / SR, al = Math.sin(w) / 2 / Q, a0 = 1 + al / A, c = -2 * Math.cos(w); return biquad(x, (1 + al * A) / a0, c / a0, (1 - al * A) / a0, c / a0, (1 - al / A) / a0) }
function low(x: Float32Array, f: number, Q = .7) { const w = 2 * Math.PI * f / SR, al = Math.sin(w) / 2 / Q, c = Math.cos(w), a0 = 1 + al; return biquad(x, (1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - al) / a0) }
function band(x: Float32Array, f: number, Q = 1) { const w = 2 * Math.PI * f / SR, al = Math.sin(w) / 2 / Q, a0 = 1 + al; return biquad(x, al / a0, 0, -al / a0, -2 * Math.cos(w) / a0, (1 - al) / a0) }
const noise = (n: number, seed: number) => { const r = rng(seed); return Float32Array.from({ length: n }, () => r.next() * 2 - 1) }
/** 放进一段声音；loop 时尾巴绕回开头，接缝处听不出来 */
function put(b: Buf, x: Float32Array, at: number, gain: number, pan = 0, loop = true) { const s = Math.round(at * SR), n = b[0].length, l = Math.cos((pan + 1) * Math.PI / 4) * gain, r = Math.sin((pan + 1) * Math.PI / 4) * gain; for (let i = 0; i < x.length; i++) { let j = s + i; if (j >= n) { if (!loop) break; j %= n } b[0][j] += x[i] * l; b[1][j] += x[i] * r } }
/** 山谷回声：八条反馈延迟线。loop 时先空跑一圈，把上一圈的尾音垫进来 */
function reverb(b: Buf, wet: number, T = 2.6, loop = true) {
  const L = [1499, 1787, 2113, 2411, 2797, 3121, 3499, 3907], d = L.map(l => new Float32Array(l)), g = L.map(l => 10 ** (-3 * l / SR / T)), lp = new Float32Array(8), p = new Int32Array(8), n = b[0].length, dry: Buf = [b[0].slice(), b[1].slice()]
  for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < n; i++) {
    let sum = 0, wl = 0, wr = 0; const v = new Float32Array(8)
    for (let k = 0; k < 8; k++) { lp[k] += .42 * (d[k][p[k]] - lp[k]); v[k] = lp[k] * g[k]; sum += v[k] }
    for (let k = 0; k < 8; k++) { d[k][p[k]] = v[k] - sum / 4 + (k % 2 ? dry[1][i] : dry[0][i]) * .5; p[k] = (p[k] + 1) % L[k]; if (k % 2) wr += v[k]; else wl += v[k] }
    if (pass) { b[0][i] = dry[0][i] + wl * wet; b[1][i] = dry[1][i] + wr * wet }
  }
}
function save(name: string, b: Buf, peakTo: number, kbps: number, mono = false) {
  let m = 0; for (const c of b) for (const x of c) m = Math.max(m, Math.abs(x)); const n = b[0].length, o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = b[0][i] * peakTo / m; o[i * 2 + 1] = b[1][i] * peakTo / m }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', ...(mono ? ['-ac', '1'] : []), '-c:a', 'libmp3lame', '-b:a', kbps + 'k', `${OUT}${name}.mp3`], { input: Buffer.from(o.buffer) }); if (r.status) throw new Error(String(r.stderr)); console.log(name, (n / SR).toFixed(1) + 's')
}
const hz = (semi: number) => 110 * 2 ** (semi / 12) // 0 = A2

/** 水声：几条缓慢起伏的噪声，加零星水滴 */
function water(b: Buf, gain: number, seed: number, drops: number) {
  const n = b[0].length; for (const [c, s] of [[0, seed], [1, seed + 1]] as const) { const x = noise(n, s), a = band(x, 480, .6), h = band(x, 1900, .8); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, m = .6 + .25 * Math.sin(t * 3 + c) + .15 * Math.sin(t * 7 + c * 2); b[c][i] += (a[i] * m + h[i] * .14 * (.5 + .5 * Math.sin(t * 5 + 1 + c))) * gain * Math.min(1, i / 3000, (n - i) / 3000) } }
  const r = rng(seed + 7); for (let i = 0; i < drops; i++) put(b, drip(500 + r.next() * 700, r.next()), r.next() * n / SR, gain * .5, r.next() * 1.4 - .7)
}
function drip(f: number, k: number) { const n = Math.round(SR * .14), x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * f * (1 + t * (7 + 5 * k)) / SR; x[i] = Math.sin(ph) * Math.exp(-t * 34) * Math.min(1, i / 60) } return x }

{ // yuan：舒缓。宫调，散音打底，按音走一句歇一口气，句末一个泛音
  const b = buf(72), r = rng(11); let t = 1.2, d = 5; const scale = [0, 2, 4, 7, 9]; const deg = (k: number) => scale[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)
  for (let ph = 0; t < 68; ph++) { const len = r.int(4, 6); put(b, pluck(hz(ph % 2 ? -5 : -12), 7, { seed: ph + 40, bright: .22 }), t - .06, .34, -.25)
    for (let i = 0; i < len && t < 69; i++) { d = Math.max(3, Math.min(11, d + r.pick([-2, -1, -1, 1, 1, 2, 3]))); put(b, pluck(hz(deg(d)), 4.2, { seed: ph * 9 + i, slide: r.pick([-120, -60, 0, 0, 40]), vib: i === len - 1 ? 26 : r.pick([0, 0, 14]) }), t, .36 + r.next() * .12, r.next() * .5 - .1); if (r.next() < .22) put(b, pluck(hz(deg(d - 5)), 4, { seed: ph + i + 90 }), t + .09, .2, -.2); t += r.pick([.62, .82, .82, 1.24]) }
    put(b, pluck(hz(deg(d) + 12), 4, { seed: ph + 200, harm: true, bright: .6 }), t + .1, .16, .4); t += r.pick([2.6, 3.4]) }
  water(b, .035, 3, 16); reverb(b, .34); save('bed-yuan', b, .72, 96)
}
{ // xing：有脚步。七拍一句的拨弦 + 木鱼，像人在石板路上走
  const b = buf(64), r = rng(23), beat = .5, scale = [0, 3, 5, 7, 10], deg = (k: number) => scale[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5), motif = [[5, 7, 6, 5, 3], [5, 6, 8, 7, 5], [3, 5, 6, 5, 2], [8, 7, 5, 6, 5]]
  for (let bar = 0; bar < 32; bar++) { const t = bar * beat * 4, root = [-9, -9, -2, -4][bar % 4]; put(b, pluck(hz(root), 2.2, { seed: bar, bright: .24, decay: .5 }), t, .34, -.3); put(b, pluck(hz(root + 7), 1.6, { seed: bar + 50, decay: .4 }), t + beat * 1.5, .17, -.1); put(b, pluck(hz(root + 12), 1.6, { seed: bar + 80, decay: .4 }), t + beat * 2.5, .19, -.1)
    put(b, wood(760, 3), t + beat, .09, .5); put(b, wood(620, 5), t + beat * 3, .07, .5); if (bar % 2) put(b, wood(760, 9), t + beat * 3.5, .045, .5)
    if (bar % 8 < 6) { const m = motif[(bar >> 1) % 4], hit = bar % 2 ? [[0, 3], [1.5, 4]] : [[0, 0], [1, 1], [2, 2]]; for (const [q, k] of hit) put(b, pluck(hz(deg(m[k]) - 9 + 12), 2.6, { seed: bar * 7 + k, slide: r.pick([-70, 0, 0]), vib: k === 4 ? 20 : 0, bright: .46 }), t + q * beat + r.next() * .012, .3, .2) } }
  water(b, .018, 5, 6); reverb(b, .2, 1.8); save('bed-xing', b, .7, 96)
}
{ // you：幽暗。低弦长音，偶尔一个半音的不安
  const b = buf(68), r = rng(37); for (let i = 0; i < 9; i++) { const t = i * 7.5 + .4; put(b, pluck(hz([-17, -17, -12, -16][i % 4]), 9, { seed: i, bright: .14, slide: -30 }), t, .5, -.2); put(b, pluck(hz([-5, 0, 3, -4][i % 4]), 6, { seed: i + 20, vib: 34, slide: -160, bright: .28 }), t + 2.3 + r.next() * .5, .27, .25); if (i % 2) put(b, pluck(hz([12, 15, 14][i % 3]), 4, { seed: i + 60, harm: true }), t + 4.6, .12, .5) }
  water(b, .05, 9, 22); reverb(b, .5, 3.6); save('bed-you', b, .7, 96)
}
function wood(f: number, seed: number) { const n = Math.round(SR * .16), x = noise(n, seed); for (let i = 0; i < n; i++) x[i] *= Math.exp(-i / SR * 420); const a = band(x, f, 9), c = band(x, f * 2.4, 12); for (let i = 0; i < n; i++) a[i] = (a[i] * 6 + c[i] * 3) * Math.exp(-i / SR * 20); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return a.map(v => v / m) }
function metal(fs: [number, number, number][], sec: number) { const n = Math.round(SR * sec), x = new Float32Array(n); for (const [f, g, d] of fs) for (let i = 0; i < n; i++) x[i] += Math.sin(2 * Math.PI * f * i / SR) * g * Math.exp(-i / SR / d) * Math.min(1, i / 40); return x }
const one = (name: string, sec: number, f: (b: Buf) => void, wet = .15, pk = .8) => { const b = buf(sec); f(b); reverb(b, wet, 1.4, false); const n = b[0].length, k = SR * .08; for (let i = 0; i < k; i++) for (const c of b) c[n - 1 - i] *= i / k; save('sfx-' + name, b, pk, 80, true) }
const coin = (s: number) => metal([[3150 * s, .5, .11], [5270 * s, .4, .09], [7340 * s, .24, .05], [2210 * s, .2, .16]], .5)
one('coin', .8, b => { put(b, coin(1), 0, .7, 0, false); put(b, coin(1.07), .07, .35, 0, false) })
one('coins', 1.8, b => { const r = rng(4); for (let i = 0; i < 26; i++) put(b, coin(.82 + r.next() * .5), (r.next() ** 1.4) * 1.1, .2 + r.next() * .35, r.next() - .5, false) })
one('page', .7, b => { const x = noise(SR * .5, 8), y = band(x, 2600, .7), z = band(x, 5200, 1); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (y[i] + z[i] * .6) * (Math.exp(-((t - .1) ** 2) / .0022) + .7 * Math.exp(-((t - .27) ** 2) / .005)) } put(b, y, 0, .8, 0, false) }, .08, .55)
one('stamp', .7, b => { const n = SR * .3, x = new Float32Array(n), q = low(noise(n, 5), 900); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (62 + 120 * Math.exp(-t * 40)) / SR; x[i] = Math.sin(ph) * Math.exp(-t * 17) + q[i] * 2.2 * Math.exp(-t * 70) } put(b, x, 0, .9, 0, false) }, .12)
one('drum', 1.6, b => { const n = SR * 1.2, x = new Float32Array(n), q = low(noise(n, 6), 700); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (74 + 60 * Math.exp(-t * 22)) / SR; x[i] = Math.sin(ph) * Math.exp(-t * 4.2) + q[i] * 1.3 * Math.exp(-t * 45) } put(b, x, 0, .9, 0, false) }, .3)
one('gong', 3.6, b => put(b, metal([[196, .5, 1.5], [293, .3, 1.1], [411, .32, .9], [523, .2, .7], [688, .16, .5], [921, .1, .35]], 3.4), 0, .8, 0, false), .3, .7)
one('pluck', 2.6, b => { put(b, pluck(hz(12), 2.4, { slide: -80, vib: 16, seed: 2, bright: .5 }), 0, .7, 0, false); put(b, pluck(hz(19), 2.2, { seed: 3, bright: .5 }), .1, .5, 0, false) }, .3)
one('sweep', 3, b => [0, 2, 4, 7, 9, 12, 14, 16].forEach((s, i) => put(b, pluck(hz(s), 2.3, { seed: i, bright: .5 }), i * .075, .3 + i * .03, 0, false)), .35)
one('drop', .8, b => { put(b, drip(560, .4), 0, .7, 0, false); put(b, drip(820, .8), .13, .4, 0, false) }, .4, .6)
one('wood', .5, b => { put(b, wood(700, 3), 0, .8, 0, false); put(b, wood(860, 4), .13, .5, 0, false) }, .12, .6)
one('water', 2.6, b => { const n = SR * 2.4, x = noise(n, 12), a = band(x, 700, .6), h = band(x, 2300, .7); for (let i = 0; i < n; i++) { const t = i / n; a[i] = (a[i] + h[i] * .3) * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 1.5 } put(b, a, 0, .8, 0, false) }, .3, .6)
one('whoosh', 1, b => { const n = SR * .7, x = noise(n, 14), a = band(x, 900, .8), h = band(x, 2400, .8); for (let i = 0; i < n; i++) { const t = i / n; a[i] = (a[i] * (1 - t) + h[i] * t) * Math.sin(Math.PI * t) ** 2 } put(b, a, 0, .8, 0, false) }, .12, .45)

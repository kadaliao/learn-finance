/**
 * 全部声音都是当场合成的，没有音频文件。
 * 琴：Karplus–Strong 拨弦 + 琴箱共鸣 + 一点左手的「绰」（从略低处滑上来）。
 */
import { RIVERS, NODE_BY_ID, depth, type RiverId } from '../content/graph.ts'
import { useStore } from '../state/store.ts'

let ctx: AudioContext | undefined, master: GainNode, wet: GainNode
const on = () => useStore.getState().sound

function boot(): AudioContext {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return ctx }
  const c = ctx = new AudioContext()
  master = c.createGain(); master.gain.value = .8
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6
  master.connect(lim).connect(c.destination)
  // 山谷的回声：一段衰减的噪声做卷积
  const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += .35 * ((Math.random() * 2 - 1) - lp); d[i] = lp * (1 - i / len) ** 3.2 } }
  const conv = c.createConvolver(); conv.buffer = ir
  wet = c.createGain(); wet.gain.value = .5; wet.connect(conv).connect(master)
  return c
}

/* —— 弦 —— */
const strings = new Map<number, AudioBuffer>()
function string(c: AudioContext, period: number): AudioBuffer {
  let b = strings.get(period); if (b) return b
  const sr = c.sampleRate, n = Math.floor(sr * 3.2); b = c.createBuffer(1, n, sr)
  const out = b.getChannelData(0), line = new Float32Array(period)
  let lp = 0; for (let i = 0; i < period; i++) { lp += .42 * ((Math.random() * 2 - 1) - lp); line[i] = lp } // 指肉拨弦，起音偏暗
  const mean = line.reduce((a, x) => a + x, 0) / period; for (let i = 0; i < period; i++) line[i] -= mean
  // 越低的弦余音越长
  const f = sr / period, loss = Math.pow(.001, 1 / (f * (f < 200 ? 5.5 : f < 400 ? 4 : 2.8)))
  let p = 0, prev = 0
  for (let i = 0; i < n; i++) { const v = line[p]; out[i] = v; line[p] = loss * (.62 * v + .38 * prev); prev = v; p = (p + 1) % period }
  let peak = 0; for (const x of out) peak = Math.max(peak, Math.abs(x))
  const fade = sr * .3; for (let i = 0; i < n; i++) out[i] *= .9 / peak * Math.min(1, (n - i) / fade)
  strings.set(period, b); return b
}
function pluckHz(hz: number, at = 0, gain = .5, slide = -35, damp = false) {
  const c = boot(), t = c.currentTime + at, period = Math.round(c.sampleRate / hz)
  const s = c.createBufferSource(); s.buffer = string(c, period)
  const rate = hz * period / c.sampleRate
  s.playbackRate.setValueAtTime(rate * 2 ** (slide / 1200), t); s.playbackRate.exponentialRampToValueAtTime(rate, t + .09)
  const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 230; body.Q.value = .9; body.gain.value = 6
  const air = c.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 3400
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); if (damp) g.gain.exponentialRampToValueAtTime(.001, t + .28)
  s.connect(body).connect(air).connect(g); g.connect(master); g.connect(wet)
  s.start(t); s.stop(t + (damp ? .32 : 3.2))
}

/* —— 调 —— 每条水系一个主音、一种五声调式（宫商角徵羽轮转） */
const PENTA = [0, 2, 4, 7, 9]
const TONIC: Record<RiverId, [semi: number, mode: number]> = { shi: [0, 0], zhang: [2, 1], heng: [-3, 4], zhai: [-5, 3], gu: [5, 0], si: [-2, 1], yan: [4, 4], hai: [-7, 3] }
const note = (river: RiverId, step: number) => {
  const [semi, mode] = TONIC[river], i = step + mode, oct = Math.floor(i / 5)
  return 110 * 2 ** ((semi + PENTA[((i % 5) + 5) % 5] - PENTA[mode] + 12 * oct) / 12)
}
const TOP = 11
const stepOf = (id: string) => TOP - depth(id) + 1 // 海拔越高，音越高

function noise(c: AudioContext, sec: number) {
  const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); let brown = 0
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; brown = (brown + .04 * w) / 1.02; d[i] = brown * 2.6 + w * .08 }
  return b
}
function sine(hz0: number, hz1: number, dur: number, gain: number, at = 0, type: OscillatorType = 'sine') {
  const c = boot(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(hz0, t); o.frequency.exponentialRampToValueAtTime(hz1, t + dur * .7)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + dur)
  o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + dur + .02)
}
function rush(dur: number, gain: number, f0: number, f1: number) {
  const c = boot(), t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noise(c, dur); f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  s.connect(f).connect(g); g.connect(master); g.connect(wet); s.start(t)
}

export const sfx = {
  /** 碰到一眼泉：拨它自己的那根弦 */
  pluck(id: string, soft = false) { if (on()) pluckHz(note(NODE_BY_ID[id].river, stepOf(id)), 0, soft ? .16 : .45) },
  /** 按水系依次拨响，用于开场 */
  roll() { if (on()) RIVERS.forEach((r, i) => pluckHz(note(r.id, 5 - (i >> 1)), i * .16, .34)) },
  drop() { if (!on()) return; sine(620, 1500, .09, .2); sine(900, 2100, .07, .09, .11) },
  /** 通水：水声涌来，琴声从高处一路落下来 */
  flood(id: string) {
    if (!on()) return
    rush(3.6, .5, 300, 1300); const r = NODE_BY_ID[id].river, s = stepOf(id)
    ;[4, 3, 2, 1, 0].forEach((d, i) => pluckHz(note(r, s + d), .25 + i * .2, .4)); pluckHz(note(r, s - 5), 1.35, .5)
  },
  /** 答对。连对越多，音越高 */
  right(streak = 1) { if (!on()) return; const s = 5 + Math.min(streak, 6); pluckHz(note('shi', s), 0, .4); pluckHz(note('shi', s + 2), .11, .42); sine(760, 1700, .09, .1, .02) },
  /** 答错：一声闷弦，不吓人 */
  wrong() { if (on()) { pluckHz(98, 0, .5, 60, true); pluckHz(92.5, .09, .34, 30, true) } },
  /** 铸钱：铜声落地，再盖一下印 */
  mint() {
    if (!on()) return
    ;[[1870, .16, 1.5], [2930, .12, 1.1], [4210, .08, .8], [5630, .05, .5]].forEach(([f, g, d]) => { sine(f, f * .998, d, g); sine(f * 1.004, f, d * .5, g * .5, .16) })
    sine(150, 60, .16, .5, .95); rush(.12, .3, 500, 200)
  },
  /** 开闸泄洪 */
  sluice() { if (on()) rush(1.3, .55, 1200, 260) },
  surge() { if (on()) { rush(.9, .7, 160, 420); sine(82, 48, .5, .4) } },
  collapse() { if (on()) { rush(3.2, .9, 200, 120); sine(70, 32, 1.8, .6) } },
}

/* —— 流水底噪 —— */
let amb: { src: AudioBufferSourceNode; g: GainNode } | undefined
export function ambient(want: boolean) {
  if (want && !amb) {
    const c = boot(), src = c.createBufferSource(), f = c.createBiquadFilter(), hi = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain()
    src.buffer = noise(c, 9); src.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; hi.type = 'highshelf'; hi.frequency.value = 1800; hi.gain.value = -9
    lfo.frequency.value = .13; lg.gain.value = 170; lfo.connect(lg).connect(f.frequency); lfo.start()
    g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.11, c.currentTime + 2.5)
    src.connect(f).connect(hi).connect(g).connect(master); src.start(); amb = { src, g }
  } else if (!want && amb && ctx) {
    const a = amb; amb = undefined; a.g.gain.cancelScheduledValues(ctx.currentTime); a.g.gain.setTargetAtTime(0, ctx.currentTime, .25); a.src.stop(ctx.currentTime + 1.4)
  }
}
// 浏览器要等用户动一下才许出声：上次开着声音的人，这次第一下点击时接上
addEventListener('pointerdown', () => { if (on()) boot() }, { passive: true })
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()) })

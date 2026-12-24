// 影片的声音：台词用 <audio>（变速不变调），垫乐和音效用 WebAudio（手机上也能调音量）。
import type { Sfx } from './types.ts'

const base = import.meta.env.BASE_URL + 'film/'
const blobs = new Map<string, Promise<string | undefined>>()
/** 预先取回来，切镜时就不用等网 */
export function preload(url: string): Promise<string | undefined> {
  let p = blobs.get(url)
  if (!p) blobs.set(url, p = fetch(base + url).then(r => r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))).then(URL.createObjectURL).catch(() => undefined))
  return p
}
const ready = new Map<string, string | undefined>()
export const warm = (url: string) => void preload(url).then(u => ready.set(url, u))
export const isWarm = (url: string) => ready.has(url)

export class FilmSound {
  private els: HTMLAudioElement[] = []; private cur = 0; private file?: string
  private ac?: AudioContext; private out?: GainNode; private bed?: GainNode; private bedSrc?: AudioBufferSourceNode; private bufs = new Map<string, Promise<AudioBuffer | undefined>>()
  private muted = false; private music = 'yuan'; private playing = false; private duck = false; private dead = false

  /** 第一次由手势调用：给两个 <audio> 解锁，起 AudioContext */
  unlock(music: string) {
    this.music = music
    if (!this.els.length) for (let i = 0; i < 2; i++) { const a = new Audio(); a.preload = 'auto'; a.muted = this.muted; a.src = SILENCE; void a.play().then(() => { if (a.src === SILENCE) a.pause() }, () => {}); this.els.push(a) }
    if (!this.ac) { const c = this.ac = new AudioContext(); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 1; this.out.connect(c.destination); this.bed = c.createGain(); this.bed.gain.value = 0; this.bed.connect(this.out) }
    if (this.ac.state === 'suspended') void this.ac.resume()
    for (const n of ['coin', 'pluck', 'drop']) void this.buf(`music/sfx-${n}.mp3`)
  }
  private buf(f: string) {
    let p = this.bufs.get(f)
    if (!p) this.bufs.set(f, p = fetch(base + f).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(f))).then(b => this.ac!.decodeAudioData(b)).catch(() => undefined))
    return p
  }
  /** 把台词对准：该放哪个文件、放到第几秒、几倍速。返回正在放的那段的真实秒数，没在放就是 undefined */
  sync(file: string | undefined, at: number, rate: number, playing: boolean): number | undefined {
    if (!this.els.length) return
    if (!file) { if (this.file) { this.els[this.cur].pause(); this.file = undefined } return }
    const url = ready.get(file)
    if (!url) { if (!isWarm(file)) warm(file); this.els[this.cur].pause(); this.file = undefined; return }
    let a = this.els[this.cur]
    if (this.file !== file) { a.pause(); this.cur = 1 - this.cur; a = this.els[this.cur]; a.src = url; a.currentTime = at; this.file = file }
    if (a.playbackRate !== rate) a.playbackRate = rate
    if (!playing) { if (!a.paused) a.pause(); if (Math.abs(a.currentTime - at) > .05) a.currentTime = at; return }
    if (Math.abs(a.currentTime - at) > .4 && !a.seeking) a.currentTime = at
    if (a.paused && !a.ended) a.play().catch(() => {})
    return a.paused || a.seeking || a.readyState < 3 || a.ended ? undefined : a.currentTime
  }
  setMuted(m: boolean) { this.muted = m; this.els.forEach(a => { a.muted = m }); if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ac!.currentTime, .05) }
  /** 垫乐：放映时起，说话时压低 */
  setBed(playing: boolean, talking: boolean) {
    if (!this.ac || !this.bed || playing === this.playing && talking === this.duck) return
    if (playing && !this.bedSrc) { const src = this.bedSrc = this.ac.createBufferSource(); src.loop = true; void this.buf(`music/bed-${this.music}.mp3`).then(b => { if (!b || this.dead) return; src.buffer = b; src.connect(this.bed!); src.start() }) }
    this.playing = playing; this.duck = talking
    this.bed.gain.setTargetAtTime(!playing ? 0 : talking ? BED.duck : BED.open, this.ac.currentTime, talking ? .18 : .6)
  }
  sfx(n: Sfx, gain = .6) { if (!this.ac) return; const at = this.ac.currentTime; void this.buf(`music/sfx-${n}.mp3`).then(b => { if (!b || this.dead || this.ac!.currentTime - at > .5) return; const s = this.ac!.createBufferSource(), g = this.ac!.createGain(); g.gain.value = gain; s.buffer = b; s.connect(g).connect(this.out!); s.start() }) }
  destroy() { this.dead = true; this.els.forEach(a => { a.pause(); a.removeAttribute('src') }); void this.ac?.close() }
}
/** 垫乐音量，导出视频的脚本也用这两个数 */
export const BED = { open: .42, duck: .13 }
const SILENCE = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA'

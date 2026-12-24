// 响度（ITU-R BS.1770）：K 加权、分块、门限。film-music、film-mix 共用。
export const db = (x: number) => 20 * Math.log10(Math.max(x, 1e-9))
function iir(x: Float32Array, b: number[], a: number[]) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v } return y }
/** K 加权（系数是 48 kHz 的） */
export function kweight(x: Float32Array, sr: number): Float32Array { if (sr !== 48000) throw new Error('只支持 48k'); return iir(iir(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), [1, -2, 1], [-1.99004745483398, .99007225036621]) }
const lufs = (p: number) => -.691 + 10 * Math.log10(Math.max(p, 1e-12))
/** 每段 win 秒的能量，每 hop 秒一格 */
export function blocks(ch: readonly Float32Array[], sr: number, win = .4, hop = .1): number[] {
  const k = ch.map(c => kweight(c, sr)), W = Math.round(win * sr), H = Math.round(hop * sr), n = ch[0].length, out: number[] = []
  for (let s = 0; s === 0 || s + W <= n; s += H) { let p = 0; for (const c of k) { let q = 0; for (let i = s; i < Math.min(n, s + W); i++) q += c[i] * c[i]; p += q / W } out.push(p) } return out
}
export function loudness(ch: readonly Float32Array[], sr: number): number {
  const a = blocks(ch, sr).filter(p => lufs(p) > -70); if (!a.length) return -99; const m = a.reduce((x, y) => x + y, 0) / a.length, b = a.filter(p => p > m / 10); return lufs(b.reduce((x, y) => x + y, 0) / b.length)
}
export const maxLoud = (ch: readonly Float32Array[], sr: number, win: number) => lufs(Math.max(...blocks(ch, sr, win, .02)))
/** 一段区间里的响度，不设门限 */
export function between(k: readonly Float32Array[], sr: number, a: number, b: number) { const i = Math.max(0, Math.round(a * sr)), j = Math.min(k[0].length, Math.round(b * sr)); let p = 0; for (const c of k) { let q = 0; for (let x = i; x < j; x++) q += c[x] * c[x]; p += q / Math.max(1, j - i) } return lufs(p) }

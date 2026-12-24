// 读配音清单。清单在、却没读到，一定要说出来：不然画面会按估出来的时长走，看着像好的，其实全错了。
import type { VoiceManifest } from './types.ts'
const get = async (u: string): Promise<VoiceManifest | undefined> => { const r = await fetch(u, { cache: 'no-cache' }); return r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : undefined }
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
export async function loadVoice(id: string): Promise<{ voice: VoiceManifest; bad?: string }> {
  const url = `${import.meta.env.BASE_URL}film/${id}/voice.json`; let why = ''
  for (let k = 0; k < 3; k++) { if (k) await sleep(600 * k); try { const v = await get(url); if (v) return { voice: v }; why = ''; break } catch (e) { why = (e as Error).message } }
  if (!import.meta.env.DEV) return { voice: {}, bad: why ? '配音没有取到，可能是网断了。现在没有声音。' : '这部片子的配音没有取到。现在没有声音。' }
  // 开发时：绕过 public 的缓存，直接问硬盘上有没有
  const disk = await get(`/public/film/${id}/voice.json`).catch(() => undefined)
  if (disk && Object.keys(disk).length || why) { const bad = `public/film/${id}/voice.json 在，但是没读到${why ? `（${why}）` : '：dev server 没把它给出来，多半是它不看 public/ 的变化'}。重启 dev server 再来，现在的时长都是估的。`; console.error(bad); return { voice: {}, bad } }
  return { voice: {} }
}

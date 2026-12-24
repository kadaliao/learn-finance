import type { Voice } from './types.ts'

/** 音色定稿。style 是基调，Line.style 在后面追加。改这里会让对应角色的配音全部重做。 */
export const CAST: Record<Voice, { name: string; tts: string; style: string; color: string; /** 后期变速（不变调），改它不用重新录音 */ tempo?: number }> = {
  narrator: { name: '', tts: 'Algieba', style: 'warm, unhurried documentary storyteller, slightly playful', tempo: 1.1, color: '#f4e6c3' },
  aman: { name: '阿满', tts: 'Leda', style: 'bright, quick, spirited young woman, a bit cocky', color: '#a9cdb8' },
  laozhou: { name: '老周', tts: 'Enceladus', style: 'dry, slow, wry old accountant', tempo: 1.28, color: '#a8c6dc' },
  azhou: { name: '阿舟', tts: 'Fenrir', style: 'hearty, booming, adventurous boatman', color: '#eab58a' },
  qianpo: { name: '钱婆婆', tts: 'Gacrux', style: 'shrewd, amused elderly woman, unhurried authority', tempo: 1.26, color: '#e3c26f' },
  husan: { name: '胡三', tts: 'Puck', style: 'excitable, gossipy, over-the-top, fast', color: '#ef9f8f' },
}
export const TTS_MODEL = 'flash'

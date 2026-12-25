import type { Voice } from './types.ts'

/** 音色定稿。style 是基调，Line.style 在后面追加（local 的不追加，保持一个语气）。改这里会让对应角色的配音全部重做。 */
export const CAST: Record<Voice, { name: string; tts: string; style: string; color: string; /** 每秒念几个字。录音慢了就后期变速（不变调）靠过去，改它不用重新录音 */ pace: number; /** 用本机的免费模型录（知性女声），不走付费接口 */ local?: true }> = {
  narrator: { name: '', tts: 'serena', style: '像一位很会讲课的老师，亲切自然，有起伏，讲到关键处稍微加重', pace: 4.5, color: '#f4e6c3', local: true },
  aman: { name: '阿满', tts: 'Leda', style: 'bright, quick, spirited young woman, a bit cocky', pace: 4.8, color: '#a9cdb8' },
  laozhou: { name: '老周', tts: 'Enceladus', style: 'dry, slow, wry old accountant', pace: 4, color: '#a8c6dc' },
  azhou: { name: '阿舟', tts: 'Fenrir', style: 'hearty, booming, adventurous boatman', pace: 4.6, color: '#eab58a' },
  qianpo: { name: '钱婆婆', tts: 'Gacrux', style: 'shrewd, amused elderly woman, unhurried authority', pace: 4.3, color: '#e3c26f' },
  husan: { name: '胡三', tts: 'Puck', style: 'excitable, gossipy, over-the-top, fast', pace: 5.1, color: '#ef9f8f' },
}
export const TTS_MODEL = 'flash', LOCAL_MODEL = 'qwen3-tts-1.7b-customvoice'

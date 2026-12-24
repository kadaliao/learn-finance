import type { ReactNode } from 'react'

/** 观众在互动点做出的选择，按 Ask.id 存。scene 里用它决定画面。 */
export type Vars = Record<string, number | string>

export interface FrameCtx {
  /** 本镜开始后的秒数 */ t: number
  /** 本镜进度 0..1 */ p: number
  /** 本镜总秒数（旁白时长 + pad，或 min） */ dur: number
  /** 至此为止的全部选择；没经过的互动点给默认值 */ vars: Vars
  /** 第 i 句台词（lines 下标）是否已开口 / 已说完，用于让画面卡住旁白的点 */
  said(i: number): boolean; done(i: number): boolean
  /** 第 i 句开口后的秒数，没开口时为负 */ since(i: number): number
  /** 第 i 句念到 f 成（0..1）是本镜的第几秒。关键帧都用它来卡：配音长短变了，画面跟着变 */ at(i: number, f?: number): number
  /** 此刻在说话的人；没人说话时 undefined。Actor 靠它自动强调 */ who?: Voice
  /** 此刻人声的响度 0..1（来自配音包络）。Actor 靠它一颤一颤地「说话」 */ loud: number
  /** 只在互动点里有：观众按下「就这样」之后的秒数，没按时为 -1 */ picked: number
}

export type Voice = 'narrator' | 'aman' | 'laozhou' | 'azhou' | 'qianpo' | 'husan'
export interface Line { who: Voice; text: string /** 念法不同于字幕时写这里，如「r」念成「利率」 */; read?: string; /** 英文短语，语气，追加在角色基调后面 */ style?: string; /** 说完后多停几秒（可为负，让下一句抢话，最多 -0.2） */ rest?: number }
/** 台词可以随选择变化；所有可能的取值必须能由 when 穷举，这样配音才能提前生成 */
export interface VariantLines { by: string /* Ask.id */; cases: Record<string, Line[]>; fallback: Line[] }

/** 上一拍到这一拍怎么换。cut 硬切；fade 叠化（默认）；scroll 手卷横移；ink 墨晕；fan 开扇 */
export type Enter = 'cut' | 'fade' | 'scroll' | 'ink' | 'fan'
export type Sfx = 'coin' | 'coins' | 'page' | 'stamp' | 'drum' | 'pluck' | 'sweep' | 'gong' | 'water' | 'wood' | 'whoosh' | 'drop'
/** 音效：at 是本镜秒数，或 { line, f, dt } 表示第 line 句念到 f 成（默认 0）再过 dt 秒 */
export interface Cue { at: number | { line: number; f?: number; dt?: number }; sfx: Sfx; /** 0..1，默认 .6 */ gain?: number }

interface BeatBase { id: string; enter?: Enter; cues?: Cue[] | ((vars: Vars) => Cue[]) }
export interface Shot extends BeatBase {
  kind: 'shot'
  lines: Line[] | VariantLines
  /** 旁白说完后再停留几秒，默认 .6 */ pad?: number
  /** 没有台词或想更长时的最短时长 */ min?: number
  /** 第一句开口前空几秒，默认 .35（scroll/ink/fan 转场时 .8） */ lead?: number
  /** 画面。舞台是 1600×900 的 SVG 坐标。必须是 ctx 的纯函数：同样的 ctx 画出同样的一帧（拖进度条、导出视频都靠它），不许用计时器、useEffect 动画、Math.random。 */
  scene(ctx: FrameCtx): ReactNode
}
interface AskBase extends BeatBase {
  /** 停下来之前说的话，最后一句是问题 */ lines: Line[]
  lead?: number
  /** 底部显示的一句问题 */ prompt: string
  /** 画面，ctx.vars[id] 是观众正在拨动/选中的实时值（choose 还没选时是 ''，鼠标指着某项时就是那一项）；t 在等待时继续走 */
  scene(ctx: FrameCtx): ReactNode
}
export interface Band { /** 值 ≤ max 归入这一档，按从小到大写 */ max: number; id: string }
/** 停下来等人。导出普通视频时用 auto 的值，停 3 秒。 */
export type Ask =
  | AskBase & { kind: 'choose'; options: { id: string; text: string }[]; auto: string }
  /** 拨一个量，画面实时跟着变，按「就这样」继续 */
  | AskBase & { kind: 'dial'; min: number; max: number; step: number; start: number; auto: number; show: string /* '{} 元' */; /** 把连续值归到若干档，供 VariantLines 用；键会存成 vars[id + '.band'] */ bands?: Band[] }
  /** 先猜一个数，下一镜揭晓。不写 bands 时自动分 low / near / high（离 truth 15% 以内算 near） */
  | AskBase & { kind: 'guess'; min: number; max: number; step: number; start: number; auto: number; show: string; truth: number; bands?: Band[] }
export type Beat = Shot | Ask

export interface Film {
  /** 等于知识点 id，或 'prologue' */ id: string
  title: string
  /** 一句话梗概 */ logline: string
  /** 垫乐：yuan 舒缓（默认），xing 有脚步，you 幽暗 */ music?: 'yuan' | 'xing' | 'you'
  /** 封面定格在哪一拍的第几秒，默认第一拍中段 */ poster?: { beat: string; t: number }
  beats: Beat[]
}

/** scripts/voice.ts 生成，public/film/<id>/voice.json。env 是每秒 12 格的响度包络，每格一个 0–9 的字符 */
export interface VoiceManifest { [key: string /* beatId[.case]#行号 */]: { file: string; dur: number; hash: string; env?: string } }

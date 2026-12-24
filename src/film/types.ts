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
}

export type Voice = 'narrator' | 'aman' | 'laozhou' | 'azhou' | 'qianpo' | 'husan'
export interface Line { who: Voice; text: string /** 念法不同于字幕时写这里，如「r」念成「利率」 */; read?: string; /** 英文短语，语气 */ style?: string }
/** 台词可以随选择变化；所有可能的取值必须能由 when 穷举，这样配音才能提前生成 */
export interface VariantLines { by: string /* Ask.id */; cases: Record<string, Line[]>; fallback: Line[] }

export interface Shot {
  kind: 'shot'; id: string
  lines: Line[] | VariantLines
  /** 旁白说完后再停留几秒 */ pad?: number
  /** 没有台词或想更长时的最短时长 */ min?: number
  /** 画面。舞台是 1600×900 的 SVG 坐标。必须是 ctx 的纯函数：同样的 ctx 画出同样的一帧（拖进度条、导出视频都靠它），不许用计时器、useEffect 动画、Math.random。 */
  scene(ctx: FrameCtx): ReactNode
}
interface AskBase {
  id: string
  /** 停下来之前说的话，最后一句是问题 */ lines: Line[]
  /** 底部显示的一句问题 */ prompt: string
  /** 画面，ctx.vars[id] 是观众正在拨动/选中的实时值；t 在等待时继续走 */
  scene(ctx: FrameCtx): ReactNode
}
/** 停下来等人。导出普通视频时用 auto 的值，停 3 秒。 */
export type Ask =
  | AskBase & { kind: 'choose'; options: { id: string; text: string }[]; auto: string }
  /** 拨一个量，画面实时跟着变，按「就这样」继续 */
  | AskBase & { kind: 'dial'; min: number; max: number; step: number; start: number; auto: number; show: string /* '{} 元' */; /** 把连续值归到若干档，供 VariantLines 用；键会存成 vars[id + '.band'] */ bands?: { max: number; id: string }[] }
  /** 先猜一个数，下一镜揭晓 */
  | AskBase & { kind: 'guess'; min: number; max: number; step: number; start: number; auto: number; show: string; truth: number; bands?: { max: number; id: string }[] }

export interface Film {
  /** 等于知识点 id，或 'prologue' */ id: string
  title: string
  /** 一句话梗概 */ logline: string
  beats: (Shot | Ask)[]
}

/** scripts/voice.ts 生成，public/film/<id>/voice.json */
export interface VoiceManifest { [key: string /* beatId[.case]#行号 */]: { file: string; dur: number; hash: string } }

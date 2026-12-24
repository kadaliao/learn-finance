import type { Rng } from '../lib/rng.ts'

/**
 * 行内文本记号（所有写着「行内」的字段都支持）：
 *   **重点**    $x^2$（KaTeX 行内公式）    [[node-id]] 或 [[node-id|显示文字]]（跳到另一眼泉）
 * 反斜杠用 String.raw`...` 写，免得转义出错。
 */
export type Inline = string

export type Block =
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: Inline }
  | { kind: 'list'; ordered?: boolean; items: Inline[] }
  | { kind: 'formula'; tex: string; caption?: Inline; legend?: { sym: string; mean: Inline }[] } // sym 是 TeX，不带 $
  | { kind: 'table'; head: Inline[]; rows: Inline[][]; caption?: Inline }
  | { kind: 'note'; title: string; text: Inline }

export interface Lesson {
  id: string
  /** 开场：一个具体的场景、数字或疑问，60–140 字。不要「你有没有想过」。 */
  hook: Inline
  /** 一句话说透，不超过 45 字 */
  essence: Inline
  /** 每个上游带来了什么。键必须恰好等于图谱里的 prereqs。每句 20–60 字。 */
  upstream: Record<string, Inline>
  /** 正文，约 700–1200 字，至少 3 个小节（h），公式要配 legend */
  body: Block[]
  /** 算一遍 / 走一遍 */
  example: { title: string; problem: Inline; steps: Inline[]; answer: Inline }
  /** 常见误解 2–3 条 */
  pitfalls: { myth: Inline; truth: Inline }[]
  /** 真实的历史或市场故事，120–260 字。只写有把握的史实。 */
  story: { title: string; when: string; text: Inline }
  /** 三条带得走的话 */
  takeaways: [Inline, Inline, Inline]
  questions: Question[]
}

export type Level = 1 | 2 | 3 // 1 认得 2 会用 3 想透

interface QBase {
  /** `${nodeId}-1`、`${nodeId}-2`…… 不重复 */
  id: string
  level: Level
  /** 完整讲解：先说为什么对，再点出容易错在哪。不少于 40 字。选项会打乱，不要写「A 对 B 错」。 */
  explain: Inline
}
export interface Option { text: Inline; why: Inline } // why：选了它之后看到的针对性讲解
export type Question =
  | QBase & { type: 'single'; stem: Inline; options: Option[]; answer: number }
  | QBase & { type: 'multi'; stem: Inline; options: Option[]; answer: number[] }
  | QBase & { type: 'judge'; stem: Inline; answer: boolean }
  /** items 按正确顺序写，显示时打乱 */
  | QBase & { type: 'order'; stem: Inline; items: Inline[] }
  /** 左右配对，右侧显示时打乱 */
  | QBase & { type: 'match'; stem: Inline; pairs: [Inline, Inline][] }
  /** 每次换数字的计算题。讲解由 make 给出（代入当次数字）；explain 写通用思路。 */
  | QBase & { type: 'numeric'; make: (r: Rng) => NumericInstance }

export interface NumericInstance {
  stem: Inline
  answer: number
  /** 答案单位，如「元」「%」「年」。% 表示学习者输入 5.25 代表 5.25% */
  unit: string
  /** 允许的绝对误差 */
  tol: number
  /** 代入本次数字的分步讲解 */
  steps: Inline[]
}

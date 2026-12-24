/** 千分位 + 固定小数，如 fmt(12345.678) → 12,345.68 */
export const fmt = (x: number, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
/** 小数转百分数文字：pct(0.0525) → 5.25% */
export const pct = (x: number, d = 2) => `${(x * 100).toFixed(d)}%`
/** 标准正态分布函数 */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2)
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return x >= 0 ? 1 - p : p
}

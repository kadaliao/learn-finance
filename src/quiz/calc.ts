/** 计算题的输入框可以直接写算式：1000*(1+5%)^3、ln(2)/0.05、1,234.5 元 */
export function calc(raw: string, unit = ''): number | undefined {
  let s = raw.normalize('NFKC').trim(); if (!s) return
  if (unit && unit !== '%' && s.endsWith(unit)) s = s.slice(0, -unit.length)
  if (/^[万亿]/.test(unit) && s.endsWith(unit[0])) s = s.slice(0, -1) // 单位是「万元」时，「120 万」就是 120
  s = s.replace(/[元年月天股份倍次个张手分]+$/u, '').replace(/[,，\s_]/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-').replace(/[（［]/g, '(').replace(/[）］]/g, ')').replace(/\*\*/g, '^').toLowerCase()
  let i = 0
  const eat = (c: string) => s.startsWith(c, i) && ((i += c.length), true)
  const fail = (): never => { throw 0 }
  const sum = (): number => { let v = mul(); for (;;) { if (eat('+')) v += mul(); else if (eat('-')) v -= mul(); else return v } }
  const mul = (): number => { let v = neg(); for (;;) { if (eat('*')) v *= neg(); else if (eat('/')) v /= neg(); else if (s[i] === '(') v *= pow(); else return v } }
  const neg = (): number => eat('-') ? -neg() : eat('+') ? neg() : pow()
  const pow = (): number => { const b = post(); return eat('^') ? b ** neg() : b }
  const post = (): number => { let v = atom(); while (eat('%')) v /= 100; return v }
  const atom = (): number => {
    if (eat('(')) { const v = sum(); if (!eat(')')) fail(); return v }
    for (const [k, f] of [['sqrt', Math.sqrt], ['exp', Math.exp], ['ln', Math.log], ['log', Math.log10]] as const) if (eat(k)) { if (!eat('(')) fail(); const v = sum(); if (!eat(')')) fail(); return f(v) }
    if (eat('π') || eat('pi')) return Math.PI
    if (eat('e')) return Math.E
    const m = /^(\d+\.?\d*|\.\d+)(万|亿)?/.exec(s.slice(i)); if (!m) return fail()
    i += m[0].length; return +m[1] * (m[2] === '万' ? 1e4 : m[2] === '亿' ? 1e8 : 1)
  }
  // 答案单位是 % 时，「5.25%」和「5.25」都当 5.25
  if (unit === '%' && /^-?[\d.]+%$/.test(s)) s = s.slice(0, -1)
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : undefined } catch { return }
}
export const show = (x: number) => { const a = Math.abs(x); return a !== 0 && a < 1e-3 ? x.toExponential(3) : x.toLocaleString('en-US', { maximumFractionDigits: a >= 1000 ? 2 : a >= 1 ? 4 : 6 }) }
/** 标准答案按允许误差决定留几位：tol 0.5 取整，0.05 一位，0.005 两位 */
export const showBy = (x: number, tol: number) => { const d = Math.min(8, Math.max(0, Math.ceil(-Math.log10(tol * 2) - 1e-9))); return (Object.is(+x.toFixed(d), -0) ? 0 : +x.toFixed(d)).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) }

import { C, Slip } from '../../kit/index.ts'

/** 第 1、2、… n 年各收多少钱，按利率 y 折到今天 */
export const pv = (cs: readonly number[], y: number) => cs.reduce((a, c, i) => a + c / (1 + y) ** (i + 1), 0)
/** 面值 100、一年给 c 块、还剩 n 年 */
export const bond = (c: number, n: number) => Array.from({ length: n }, (_, i) => c + (i === n - 1 ? 100 : 0))
/** 倒推收益率：让现值等于价格的那个 y */
export function solve(cs: readonly number[], p: number) { let a = -.5, b = 1; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (pv(cs, m) > p) a = m; else b = m } return (a + b) / 2 }
/** 重心在第几年（麦考利久期） */
export const centre = (cs: readonly number[], y: number) => cs.reduce((a, c, i) => a + (i + 1) * c / (1 + y) ** (i + 1), 0) / pv(cs, y)

/** 一张小票，只写几个字 */
export const Paper = ({ x, y, h, rot = 0, tag, color = C.zhusha, size = .2, top = .16 }: { x: number; y: number; h: number; rot?: number; tag: string; color?: string; size?: number; top?: number }) => <Slip x={x} y={y} h={h} rot={rot} size={h * size} top={top} cols={[{ text: tag, color }]} />

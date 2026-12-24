import { Component, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { RiverId } from '../content/graph.ts'
import type { Water } from '../state/store.ts'

const src = (p: string) => `${import.meta.env.BASE_URL}art/${p}`
const missing = new Set<string>()

/** 一段画卷。图没到位时，用颜料叠出一片青绿 */
export function Scene({ name, className = '', style, pos }: { name: RiverId | 'cover' | 'sea'; className?: string; style?: CSSProperties; pos?: string }) {
  const url = src(`scenes/${name}.webp`), [bad, setBad] = useState(missing.has(url))
  useEffect(() => setBad(missing.has(url)), [url])
  return <div className={`scene ${className}`} style={style}>{!bad && <img src={url} alt="" decoding="async" style={{ objectPosition: pos }} onError={() => { missing.add(url); setBad(true) }} />}</div>
}

/* 八种钱形，100×100 */
const COIN: Record<RiverId, { body: string; lines: string }> = {
  shi: { body: 'M50 8C72 8 84 30 84 53S70 92 50 92 16 76 16 53 28 8 50 8Z', lines: 'M50 20C45 40 45 62 50 82M50 20C55 40 55 62 50 82M46 32l-6-1M45.500 42l-7-1M45 52h-7M45.500 62l-7 1M46 72l-6 1M54 32l6-1M54.500 42l7-1M55 52h7M54.500 62l7 1M54 72l6 1' },
  zhang: { body: 'M38 6H62L60 32 80 36V94H60L58 74Q50 68 42 74L40 94H20V36L40 32Z', lines: 'M50 10V66M32 42V88M68 42V88M42 12l1 18M58 12l-1 18' },
  heng: { body: 'M36 12Q54 12 66 3 62 34 60 52 57 66 57 74A11 11 0 1 1 45 74Q46 66 46 58L41 56Q46 34 36 12ZM51 78a6 6 0 1 0 .01 0Z', lines: 'M41 15Q54 14 61 9 57 40 54 55M51 58V72' },
  zhai: { body: 'M24 6H76V94H24Z', lines: 'M29 11H71V89H29ZM29 30H71M29 66H71M36 20a4 4 0 1 0 .01 0ZM50 20a4 4 0 1 0 .01 0ZM64 20a4 4 0 1 0 .01 0ZM34 60L46 42 55 54 60 47 67 60M36 73H64M36 80H64' },
  gu: { body: 'M50 6A44 44 0 1 1 49.990 6ZM38 38V62H62V38Z', lines: 'M50 12A38 38 0 1 1 49.990 12ZM33 33H67V67H33Z' },
  si: { body: 'M6 26Q14 18 22 28 34 42 50 42T78 28Q86 18 94 26 92 62 76 76 50 84 24 76 8 62 6 26Z', lines: 'M14 30Q28 54 50 54T86 30M50 42V54M22 66Q50 76 78 66' },
  yan: { body: 'M34 6H66V94H34Z', lines: 'M39 11H61V89H39ZM50 18V44M50 22l-7 6M50 22l7 6M50 30l-7 6M50 30l7 6M42 62L50 54 58 62M44 62V72H56V62M46 82a4 4 0 1 0 .01 0Z' },
  hai: { body: 'M50 6A44 44 0 1 1 49.990 6Z', lines: 'M50 13A37 37 0 1 1 49.990 13ZM50 40a10 10 0 1 0 .01 0ZM30 34Q42 20 58 27T72 48Q74 68 56 73T30 60' },
}
/** 一枚古钱。cast=false 是还没铸的钱形 */
export function Coin({ river, cast = true, className = '' }: { river: RiverId; cast?: boolean; className?: string }) {
  const url = src(`coins/${river}.webp`), [bad, setBad] = useState(missing.has(url))
  useEffect(() => setBad(missing.has(url)), [url])
  const { body, lines } = COIN[river]
  if (cast && !bad) return <span className={`coin ${className}`}><img src={url} alt="" decoding="async" onError={() => { missing.add(url); setBad(true) }} /></span>
  return <span className={`coin ${cast ? 'drawn' : 'blank'} ${className}`}><svg viewBox="0 0 100 100" aria-hidden="true"><path className="body" fillRule="evenodd" d={body} /><path className="lines" d={lines} /></svg></span>
}

/** 朱砂印。字从右往左、从上往下排 */
export function Seal({ text, size = 72, className = '', style }: { text: string; size?: number; className?: string; style?: CSSProperties }) {
  const t = [...text.replace(/[^\p{L}\p{N}]/gu, '')], n = t.length
  const rows = n <= 3 ? n : n <= 4 ? 2 : n <= 9 ? 3 : 4, cols = Math.ceil(n / rows), fs = size * .84 / rows, w = Math.max(size * .5, fs * cols + size * .16)
  return <span className={`seal ${className}`} aria-hidden="true" style={{ width: w, height: size, fontSize: fs, padding: size * .07, ...style }}>{Array.from({ length: cols }, (_, c) => <i key={c}>{t.slice(c * rows, c * rows + rows).map((x, i) => <span key={i} className="ch">{x}</span>)}</i>)}</span>
}
/** 贝壳是捡的，纸是印的，剩下的才是铸的 */
export const MADE: Record<RiverId, string> = { shi: '拾得', zhai: '印得', yan: '印得', zhang: '铸得', heng: '铸得', gu: '铸得', si: '铸得', hai: '铸得' }

/** 一眼小泉，四种水况 */
export function Spring({ water, size = 22 }: { water: Water; size?: number }) {
  return <svg className={`spring ${water}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle className="rim" cx="12" cy="12" r="10" />
    {water === 'dry' && <path className="crack" d="M7 9l4 2 1 5M11 11l5-3" />}
    {water === 'ready' && <circle className="eye" cx="12" cy="12" r="3.200" />}
    {water === 'trickle' && <path className="pool" d="M3.500 14.500Q8 12.500 12 14.500T20.500 14.500A9 9 0 0 1 3.500 14.500Z" />}
    {water === 'flowing' && <><circle className="pool" cx="12" cy="12" r="8.200" /><path className="shine" d="M7 11Q9.500 9 12 11T17 11M8.500 15Q10.500 13.500 12.500 15T16 15" /></>}
  </svg>
}
export const WATER_WORD: Record<Water, string> = { dry: '河床是干的', ready: '可以开挖', trickle: '有一线细流', flowing: '通了' }

const I = ({ children }: { children: ReactNode }) => <svg className="ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{children}</svg>
export const Icon = {
  search: <I><circle cx="10.500" cy="10.500" r="6" /><path d="M15 15l5.500 5.500" /></I>,
  sound: <I><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4ZM15 9q2 3 0 6M17.700 6.500q4 5.500 0 11" /></I>,
  mute: <I><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4ZM15.500 9.500l5 5M20.500 9.500l-5 5" /></I>,
  hills: <I><path d="M2.500 18L9 7l4 6.500L15.500 10l6 8ZM5 21.500q2-1.500 4 0t4 0 4 0" /></I>,
  tune: <I><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></I>,
  close: <I><path d="M5.500 5.500l13 13M18.500 5.500l-13 13" /></I>,
  up: <I><path d="M6 14.500l6-6 6 6" /></I>, down: <I><path d="M6 9.500l6 6 6-6" /></I>,
  left: <I><path d="M14.500 5l-7 7 7 7" /></I>, right: <I><path d="M9.500 5l7 7-7 7" /></I>,
  grip: <I><path d="M7 8.500h10M7 12h10M7 15.500h10" /></I>,
}

export class Boundary extends Component<{ fallback: ReactNode; onFail?(): void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch() { this.props.onFail?.() }
  render() { return this.state.bad ? this.props.fallback : this.props.children }
}

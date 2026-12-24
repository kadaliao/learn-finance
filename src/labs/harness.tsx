import { createRoot } from 'react-dom/client'
import { Suspense } from 'react'
import '@free-fonts/zhuque-fangsong/zhuque-fangsong.css'
import '@fontsource-variable/noto-sans-sc'
import '../styles/tokens.css'
import { labFor } from './registry.ts'
const id = new URLSearchParams(location.search).get('id') ?? 'compound'
const L = labFor(id)
createRoot(document.getElementById('root')!).render(<main style={{ maxWidth: 860, margin: '32px auto', padding: '0 20px' }}>{L ? <Suspense fallback="…"><L /></Suspense> : `没有 ${id}`}</main>)

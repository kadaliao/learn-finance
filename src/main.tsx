import { createRoot } from 'react-dom/client'
import '@free-fonts/zhuque-fangsong/zhuque-fangsong.css'
import '@fontsource-variable/noto-sans-sc'
import 'katex/dist/katex.min.css'
import './styles/tokens.css'
import './app/app.css'
import { App } from './app/App.tsx'

createRoot(document.getElementById('root')!).render(<App />)

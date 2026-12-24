// 地图独立调试用：npx vite --config src/map/tools/vite.config.ts，然后开 /map.html。单独的缓存目录，不和主站的 dev server 抢。
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ root: new URL('../../..', import.meta.url).pathname, base: './', cacheDir: 'node_modules/.vite-map', plugins: [react()], server: { port: 5301, strictPort: true } })

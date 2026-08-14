import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'
import { getHotData } from './server/sources'

/** 热榜聚合 API:dev server 中间件,/api/hot?refresh=1 强制刷新 */
function hotApiPlugin(): Plugin {
  return {
    name: 'hot-signal-api',
    configureServer(server) {
      server.middlewares.use('/api/hot', async (req, res) => {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost')
          const force = url.searchParams.get('refresh') === '1'
          const data = await getHotData(force)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(data))
        } catch (e: any) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: e?.message ?? 'aggregate failed' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: '/',
  // inspectAttr 注入源码路径定位信息,仅开发模式启用,严禁进入生产包
  plugins: [...(command === 'serve' ? [inspectAttr(), hotApiPlugin()] : []), react()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

# 热点哨兵 · 自媒体内容监控平台

聚合 12 个公开热榜与 AI/开发者信息源，生成综合榜、热点词云、AI 雷达、AIMV 追踪和关注词命中计数。

当前版本是公开热榜看板：不监控个人账号、不发送主动通知、不调用任何大模型 API。

## 数据源

- 全民热榜：微博、百度、知乎、头条、小红书、抖音、B站
- AI 媒体：量子位、IT之家、arXiv
- 开发者趋势：Hugging Face、GitHub Trending

## 技术架构

```text
访客 → Vercel 静态前端
     → /api/hot Vercel Function
        → 5 分钟 CDN 缓存命中：直接返回
        → 缓存过期：并发抓取 12 个来源后重新缓存
```

- 前端：React 19、TypeScript、Vite、Tailwind CSS、ECharts
- API：Vercel Node.js Function
- 抓取：JSON API、RSS/Atom、HTML 解析
- 缓存：Vercel CDN，`s-maxage=300, stale-while-revalidate=60`
- DNS：Cloudflare

无访客时不会后台抓取。缓存到期后的首个请求负责刷新数据，因此无需 Cron、数据库或 KV。

## 本地开发

```bash
npm install
npm run dev
```

打开 <http://127.0.0.1:3000>。

开发模式下 `/api/hot` 由 Vite middleware 提供，并使用 5 分钟进程内缓存。

## 验证

```bash
npm run build
npm run lint
npm run preview
```

## Vercel 部署

项目包含：

- `api/hot.ts`：生产热榜 API
- `vercel.json`：Vite、Function 时长、缓存和安全响应头配置

将 GitHub 仓库导入 Vercel 后，推送到生产分支会自动构建并部署。生产域名为：

<https://contentmonitor.buaichiyu.com>

## 刷新行为

- 首次打开：请求同源 `/api/hot`
- 页面保持打开：每 5 分钟重新读取一次
- 点击“刷新信号”：重新读取同一缓存地址
- 5 分钟内的访客共享 CDN 结果，不会重复抓取上游
- 5–6 分钟窗口内可先返回旧结果，同时后台更新

## 说明

- 小红书与抖音通过第三方公开聚合服务获取，其他来源主要使用公开 API、RSS 或公开网页。
- 各平台热度会先在平台内部归一化，综合榜表示平台内相对排名，不等于全网绝对热度。
- 关注词和上次榜单快照仅保存在当前浏览器的 `localStorage`。

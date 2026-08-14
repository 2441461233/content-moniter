/**
 * 热点哨兵 — 服务端热榜聚合层
 * 运行在 Vite dev middleware 中,负责抓取各平台热榜并归一化。
 * 每个数据源独立超时、独立失败,互不影响。
 */
import * as cheerio from 'cheerio'
import { XMLParser } from 'fast-xml-parser'

export interface HotItem {
  id: string
  title: string
  url: string
  rank: number
  heat?: number
  heatText?: string
  /** 平台原生标记: 爆 / 沸 / 热 / 新 等 */
  label?: string
  /** 补充信息: UP 主 / 作者 / stars 等 */
  extra?: string
}

export type SourceCategory = 'hot' | 'aimedia' | 'dev'

export interface SourceResult {
  id: string
  name: string
  category: SourceCategory
  status: 'ok' | 'error'
  error?: string
  ms: number
  fetchedAt: number
  items: HotItem[]
}

export interface AggregateResult {
  updatedAt: number
  cacheAge: number
  sources: SourceResult[]
}

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

const TIMEOUT = 10_000

function signal(timeoutMs = TIMEOUT): AbortSignal {
  return AbortSignal.timeout(timeoutMs)
}

async function fetchText(url: string, headers: Record<string, string> = {}, timeoutMs = TIMEOUT): Promise<string> {
  const res = await fetch(url, {
    signal: signal(timeoutMs),
    headers: { 'User-Agent': UA, Accept: '*/*', ...headers },
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

async function fetchJson<T = any>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    signal: signal(),
    headers: { 'User-Agent': UA, Accept: 'application/json', ...headers },
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

/** 把 "1,234" / "423万" / "123" 这类热度文本解析成数字 */
export function parseHeat(text: string | undefined): number | undefined {
  if (!text) return undefined
  const m = String(text).replace(/,/g, '').match(/([\d.]+)\s*(万|亿)?/)
  if (!m) return undefined
  let n = parseFloat(m[1])
  if (Number.isNaN(n)) return undefined
  if (m[2] === '万') n *= 1e4
  if (m[2] === '亿') n *= 1e8
  return Math.round(n)
}

export function formatHeat(n: number | undefined): string {
  if (n === undefined || n === null) return ''
  if (n >= 1e8) return (n / 1e8).toFixed(1) + '亿'
  if (n >= 1e4) return (n / 1e4).toFixed(1) + '万'
  return String(Math.round(n))
}

/* ---------------------------------- 微博热搜 ---------------------------------- */

async function fetchWeibo(): Promise<HotItem[]> {
  try {
    const j = await fetchJson<any>('https://weibo.com/ajax/side/hotSearch', {
      Referer: 'https://weibo.com/',
    })
    const list = j?.data?.realtime ?? []
    const items: HotItem[] = []
    for (const it of list) {
      const word = it?.word
      if (!word || it?.is_ad) continue
      items.push({
        id: `wb-${word}`,
        title: word,
        url: `https://s.weibo.com/weibo?q=${encodeURIComponent('#' + word + '#')}`,
        rank: items.length + 1,
        heat: typeof it?.raw_hot === 'number' ? it.raw_hot : parseHeat(it?.num ? String(it.num) : undefined),
        label: it?.label_name || it?.icon_desc || undefined,
      })
      if (items.length >= 30) break
    }
    if (items.length) return items
    throw new Error('empty realtime')
  } catch {
    // 备用: 移动端接口
    const j = await fetchJson<any>(
      'https://m.weibo.cn/api/container/getIndex?containerid=106003type%3D25%26t%3D3%26disable_hot%3D1%26filter_type%3Drealtimehot',
      { Referer: 'https://m.weibo.cn/', 'MWeibo-Pwa': '1', 'X-Requested-With': 'XMLHttpRequest' }
    )
    const groups: any[] = j?.data?.cards?.[0]?.card_group ?? []
    const items: HotItem[] = []
    for (const g of groups) {
      const word = g?.desc
      if (!word || word === '置顶') continue
      items.push({
        id: `wb-${word}`,
        title: word,
        url: g?.scheme || `https://s.weibo.com/weibo?q=${encodeURIComponent(word)}`,
        rank: items.length + 1,
        heat: parseHeat(g?.desc_extraw ? String(g.desc_extraw) : undefined),
        label: g?.icon ? undefined : undefined,
      })
      if (items.length >= 30) break
    }
    if (!items.length) throw new Error('weibo empty')
    return items
  }
}

/* ---------------------------------- 百度热搜 ---------------------------------- */

async function fetchBaidu(): Promise<HotItem[]> {
  const html = await fetchText('https://top.baidu.com/board?tab=realtime', {
    Referer: 'https://www.baidu.com/',
  })
  const m = html.match(/<!--s-data:([\s\S]*?)-->/)
  if (!m) throw new Error('s-data not found')
  const data = JSON.parse(m[1])
  const content: any[] = data?.data?.cards?.[0]?.content ?? []
  const items: HotItem[] = []
  for (const it of content) {
    const word = it?.word
    if (!word) continue
    items.push({
      id: `bd-${word}`,
      title: word,
      url: it?.rawUrl || `https://www.baidu.com/s?wd=${encodeURIComponent(word)}`,
      rank: items.length + 1,
      heat: parseHeat(it?.hotScore ? String(it.hotScore) : undefined),
      label: it?.hotTag === '1' ? '热' : undefined,
      extra: it?.desc ? String(it.desc).slice(0, 60) : undefined,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('baidu empty')
  return items
}

/* ---------------------------------- 知乎热榜 ---------------------------------- */

async function fetchZhihu(): Promise<HotItem[]> {
  const j = await fetchJson<any>('https://api.zhihu.com/topstory/hot-list?limit=30&reverse_order=0', {
    Referer: 'https://www.zhihu.com/hot',
  })
  const list: any[] = j?.data ?? []
  const items: HotItem[] = []
  for (const it of list) {
    const t = it?.target
    const title = t?.title
    if (!title) continue
    let url: string | undefined = t?.link?.url
    const qid = t?.id
    if (url && url.includes('api.zhihu.com/questions/')) {
      url = url.replace('https://api.zhihu.com/questions/', 'https://www.zhihu.com/question/')
    } else if (!url && qid) {
      url = `https://www.zhihu.com/question/${qid}`
    }
    const heatText = it?.detail_text ? String(it.detail_text).replace(/热度$/, '').trim() : undefined
    items.push({
      id: `zh-${qid ?? title}`,
      title,
      url: url || 'https://www.zhihu.com/hot',
      rank: items.length + 1,
      heat: parseHeat(heatText),
      heatText,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('zhihu empty')
  return items
}

/* --------------------------------- B站全站热门 --------------------------------- */

async function fetchBilibili(): Promise<HotItem[]> {
  const j = await fetchJson<any>('https://api.bilibili.com/x/web-interface/popular?ps=30&pn=1', {
    Referer: 'https://www.bilibili.com/',
  })
  const list: any[] = j?.data?.list ?? []
  const items: HotItem[] = []
  for (const it of list) {
    if (!it?.title || !it?.bvid) continue
    items.push({
      id: `bl-${it.bvid}`,
      title: it.title,
      url: `https://www.bilibili.com/video/${it.bvid}`,
      rank: items.length + 1,
      heat: it?.stat?.view,
      heatText: formatHeat(it?.stat?.view) + '播放',
      extra: it?.owner?.name ? `UP·${it.owner.name}` : undefined,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('bilibili empty')
  return items
}

/* --------------------------------- 头条热榜 --------------------------------- */

async function fetchToutiao(): Promise<HotItem[]> {
  const j = await fetchJson<any>('https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc', {
    Referer: 'https://www.toutiao.com/',
  })
  const list: any[] = j?.data ?? []
  const items: HotItem[] = []
  for (const it of list) {
    if (!it?.Title) continue
    items.push({
      id: `tt-${it?.ClusterIdStr ?? it?.ClusterId ?? items.length}`,
      title: String(it.Title),
      url: it?.Url ? String(it.Url) : `https://www.toutiao.com/search/?keyword=${encodeURIComponent(String(it.Title))}`,
      rank: items.length + 1,
      heat: typeof it?.HotValue === 'number' ? it.HotValue : parseHeat(String(it?.HotValue ?? '')),
      // 头条 Label 有时是英文枚举(如 recentProgress),只保留中文标记
      label: it?.Label && /[一-龥]/.test(String(it.Label)) ? String(it.Label) : undefined,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('toutiao empty')
  return items
}

/* ------------------------------ 小红书 / 抖音热点 ------------------------------ */
/* 官方接口有签名反爬,走 60s 开源聚合通道(viki.moe) */

async function fetchRednote(): Promise<HotItem[]> {
  const j = await fetchJson<any>('https://60s.viki.moe/v2/rednote')
  const list: any[] = j?.data ?? []
  if (j?.code !== 200 || !Array.isArray(list)) throw new Error('rednote bad payload')
  const items: HotItem[] = []
  for (const it of list) {
    if (!it?.title) continue
    const scoreText = String(it?.score ?? '').replace(/w$/i, '万')
    items.push({
      id: `xhs-${it?.rank ?? items.length}-${String(it.title).slice(0, 10)}`,
      title: String(it.title),
      url: it?.link
        ? String(it.link)
        : `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(String(it.title))}`,
      rank: items.length + 1,
      heat: parseHeat(scoreText),
      heatText: scoreText || undefined,
      label: it?.word_type && /[一-龥]/.test(String(it.word_type)) ? String(it.word_type) : undefined,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('rednote empty')
  return items
}

async function fetchDouyin(): Promise<HotItem[]> {
  const j = await fetchJson<any>('https://60s.viki.moe/v2/douyin')
  const list: any[] = j?.data ?? []
  if (j?.code !== 200 || !Array.isArray(list)) throw new Error('douyin bad payload')
  const items: HotItem[] = []
  for (const it of list) {
    if (!it?.title) continue
    items.push({
      id: `dy-${items.length}-${String(it.title).slice(0, 10)}`,
      title: String(it.title),
      url: it?.link ? String(it.link) : `https://www.douyin.com/search/${encodeURIComponent(String(it.title))}`,
      rank: items.length + 1,
      heat: typeof it?.hot_value === 'number' ? it.hot_value : parseHeat(String(it?.hot_value ?? '')),
      label: it?.word_type && /[一-龥]/.test(String(it.word_type)) ? String(it.word_type) : undefined,
    })
    if (items.length >= 30) break
  }
  if (!items.length) throw new Error('douyin empty')
  return items
}

/* ---------------------------------- RSS 通用 ---------------------------------- */

const xmlParser = new XMLParser({ ignoreAttributes: false, cdataPropName: false })

function attrOf(node: any, name: string): string | undefined {
  return node?.[`@_${name}`]
}

/** 同时兼容 RSS 2.0 (channel/item) 与 Atom (feed/entry) */
function parseFeedItems(xml: string, sourceId: string, limit = 20): HotItem[] {
  const doc = xmlParser.parse(xml)
  const channel = doc?.rss?.channel ?? doc?.feed
  let raw: any[] = channel?.item ?? channel?.entry ?? []
  if (!Array.isArray(raw)) raw = raw ? [raw] : []
  const items: HotItem[] = []
  for (const it of raw) {
    let title = typeof it?.title === 'object' ? it.title?.['#text'] : it?.title
    title = title ? String(title).replace(/\s+/g, ' ').trim() : ''
    if (!title) continue
    let link: string | undefined
    if (typeof it?.link === 'string') link = it.link
    else if (Array.isArray(it?.link)) {
      const alt = it.link.find((l: any) => attrOf(l, 'rel') === 'alternate') ?? it.link[0]
      link = attrOf(alt, 'href')
    } else if (typeof it?.link === 'object') link = attrOf(it.link, 'href')
    if (!link && typeof it?.id === 'string' && /^https?:/.test(it.id)) link = it.id
    const dateStr = it?.pubDate ?? it?.published ?? it?.updated
    items.push({
      id: `${sourceId}-${items.length}-${title.slice(0, 12)}`,
      title,
      url: String(link || ''),
      rank: items.length + 1,
      extra: dateStr ? new Date(dateStr).toLocaleDateString('zh-CN') : undefined,
    })
    if (items.length >= limit) break
  }
  if (!items.length) throw new Error('feed empty')
  return items
}

async function fetchQbitai(): Promise<HotItem[]> {
  const xml = await fetchText('https://www.qbitai.com/feed')
  return parseFeedItems(xml, 'qbit')
}

async function fetchIthome(): Promise<HotItem[]> {
  const xml = await fetchText('https://www.ithome.com/rss/')
  return parseFeedItems(xml, 'ithome')
}

async function fetchArxiv(): Promise<HotItem[]> {
  // arxiv.org 偶尔较慢,单独放宽到 20s
  const xml = await fetchText(
    'https://export.arxiv.org/api/query?search_query=cat:cs.AI%20OR%20cat:cs.CL%20OR%20cat:cs.CV&sortBy=submittedDate&sortOrder=descending&max_results=20',
    {},
    20_000
  )
  return parseFeedItems(xml, 'arxiv')
}

/* ------------------------------- Hugging Face ------------------------------- */

async function fetchHuggingFace(): Promise<HotItem[]> {
  const j = await fetchJson<any[]>(
    'https://huggingface.co/api/models?sort=likes7d&direction=-1&limit=24&full=false'
  )
  const items: HotItem[] = []
  for (const m of j ?? []) {
    if (!m?.id) continue
    items.push({
      id: `hf-${m.id}`,
      title: m.id,
      url: `https://huggingface.co/${m.id}`,
      rank: items.length + 1,
      heat: m?.likes,
      heatText: `${formatHeat(m?.likes)}❤`,
      extra: m?.downloads ? `${formatHeat(m.downloads)}次下载` : undefined,
    })
  }
  if (!items.length) throw new Error('hf empty')
  return items
}

/* ------------------------------- GitHub Trending ------------------------------ */

async function fetchGithub(): Promise<HotItem[]> {
  const html = await fetchText('https://github.com/trending', {
    Accept: 'text/html',
  })
  const $ = cheerio.load(html)
  const items: HotItem[] = []
  $('article.Box-row').each((_, el) => {
    const $el = $(el)
    const href = $el.find('h2 a').attr('href')?.trim()
    if (!href) return
    const repo = href.replace(/^\//, '')
    const desc = $el.find('p').first().text().trim()
    const starsTodayText = $el.find('span.d-inline-block.float-sm-right').first().text().trim()
    items.push({
      id: `gh-${repo}`,
      title: repo,
      url: `https://github.com/${repo}`,
      rank: items.length + 1,
      heat: parseHeat(starsTodayText),
      heatText: starsTodayText || undefined,
      extra: desc ? desc.slice(0, 60) : undefined,
    })
    if (items.length >= 24) return false
  })
  if (!items.length) throw new Error('github empty')
  return items
}

/* ---------------------------------- 聚合调度 ---------------------------------- */

const SOURCES: Array<{
  id: string
  name: string
  category: SourceCategory
  run: () => Promise<HotItem[]>
}> = [
  { id: 'weibo', name: '微博热搜', category: 'hot', run: fetchWeibo },
  { id: 'baidu', name: '百度热搜', category: 'hot', run: fetchBaidu },
  { id: 'zhihu', name: '知乎热榜', category: 'hot', run: fetchZhihu },
  { id: 'toutiao', name: '头条热榜', category: 'hot', run: fetchToutiao },
  { id: 'rednote', name: '小红书热点', category: 'hot', run: fetchRednote },
  { id: 'douyin', name: '抖音热榜', category: 'hot', run: fetchDouyin },
  { id: 'bilibili', name: 'B站热门', category: 'hot', run: fetchBilibili },
  { id: 'qbitai', name: '量子位', category: 'aimedia', run: fetchQbitai },
  { id: 'ithome', name: 'IT之家', category: 'aimedia', run: fetchIthome },
  { id: 'arxiv', name: 'arXiv AI前沿', category: 'aimedia', run: fetchArxiv },
  { id: 'huggingface', name: 'HF 趋势模型', category: 'dev', run: fetchHuggingFace },
  { id: 'github', name: 'GitHub Trending', category: 'dev', run: fetchGithub },
]

const CACHE_TTL = 5 * 60_000
/** Cloudflare Workers 免费版同时外连上限为 6,留一路余量取 5;本地 dev 同样受益 */
const MAX_CONCURRENCY = 5
let cache: { at: number; data: AggregateResult } | null = null
let inflight: Promise<AggregateResult> | null = null

/** 限并发执行,保持输入顺序返回 settled 结果 */
async function pooledSettled<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<PromiseSettledResult<R>[]> {
  const results = new Array<PromiseSettledResult<R>>(items.length)
  let next = 0
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++
      try {
        results[idx] = { status: 'fulfilled', value: await fn(items[idx]) }
      } catch (reason) {
        results[idx] = { status: 'rejected', reason }
      }
    }
  })
  await Promise.all(lanes)
  return results
}

async function aggregate(): Promise<AggregateResult> {
  const results = await pooledSettled(SOURCES, MAX_CONCURRENCY, async (s): Promise<SourceResult> => {
    const t0 = Date.now()
    try {
      const items = await s.run()
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        status: 'ok',
        ms: Date.now() - t0,
        fetchedAt: Date.now(),
        items,
      }
    } catch (e: any) {
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        status: 'error',
        error: e?.message ? String(e.message).slice(0, 80) : 'fetch failed',
        ms: Date.now() - t0,
        fetchedAt: Date.now(),
        items: [],
      }
    }
  })
  return {
    updatedAt: Date.now(),
    cacheAge: 0,
    sources: results.map((r) => (r.status === 'fulfilled' ? r.value : (r as any).reason)),
  }
}

export async function getHotData(force = false): Promise<AggregateResult> {
  if (!force && cache && Date.now() - cache.at < CACHE_TTL) {
    return { ...cache.data, cacheAge: Math.round((Date.now() - cache.at) / 1000) }
  }
  if (!inflight) {
    inflight = aggregate()
      .then((data) => {
        cache = { at: Date.now(), data }
        return data
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

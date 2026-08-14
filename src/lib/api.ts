import type { AggregateResult, CloudWord, ScoredItem, SourceResult } from './types'
import { AI_TERMS, AIMV_TERMS, matchAny, matchedTerms } from './keywords'

export async function fetchHot(): Promise<AggregateResult> {
  const res = await fetch('/api/hot')
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json()
}

export function formatHeat(n: number | undefined): string {
  if (n === undefined || n === null) return ''
  if (n >= 1e8) return (n / 1e8).toFixed(1) + '亿'
  if (n >= 1e4) return (n / 1e4).toFixed(1) + '万'
  return String(Math.round(n))
}

/** 源内归一化:有热度用对数刻度,无热度(RSS)按位次衰减 */
export function scoreAll(data: AggregateResult | null): ScoredItem[] {
  if (!data) return []
  const out: ScoredItem[] = []
  for (const s of data.sources) {
    if (s.status !== 'ok') continue
    const maxHeat = Math.max(0, ...s.items.map((i) => i.heat ?? 0))
    for (const it of s.items) {
      let score: number
      if (it.heat && maxHeat > 0) {
        score = Math.log(it.heat + 1) / Math.log(maxHeat + 1)
      } else {
        score = 1 - (0.6 * (it.rank - 1)) / Math.max(1, s.items.length - 1)
      }
      out.push({ ...it, source: s.id, sourceName: s.name, category: s.category, score })
    }
  }
  return out
}

/** 综合榜:按 score 排序 + 标题去重 */
export function topChart(items: ScoredItem[], limit = 24): ScoredItem[] {
  const seen = new Set<string>()
  return items
    .slice()
    .sort((a, b) => b.score - a.score || a.rank - b.rank)
    .filter((i) => {
      const k = i.title.replace(/[\s#「」【】]/g, '')
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    .slice(0, limit)
}

export const isAI = (it: ScoredItem) => matchAny(it.title, AI_TERMS)
export const isAIMV = (it: ScoredItem) => matchAny(it.title, AIMV_TERMS)

/** 词云:短热搜词条直接用,长标题经由 AI 词库命中贡献 */
export function buildCloudWords(items: ScoredItem[]): CloudWord[] {
  const acc = new Map<string, number>()
  const push = (w: string, v: number) => acc.set(w, (acc.get(w) ?? 0) + v)

  for (const it of items) {
    // 短词条(微博/百度/头条)直接入云,长句经由 AI 词库命中贡献
    if (it.category === 'hot' && it.title.length <= 10 && it.rank <= 12) {
      push(it.title, it.score)
    }
    // AI 词库命中加权
    for (const t of matchedTerms(it.title, AI_TERMS)) {
      if (t === 'AI' || t === '论文' || t === '模型') continue // 太泛,不上云
      push(t, it.score * 0.9)
    }
  }
  return [...acc.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 64)
}

export function okSources(data: AggregateResult | null): SourceResult[] {
  return data?.sources.filter((s) => s.status === 'ok') ?? []
}

export const CLOUD_FONT = '"JetBrains Mono","PingFang SC","Microsoft YaHei",monospace'

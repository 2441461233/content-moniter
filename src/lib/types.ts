export interface HotItem {
  id: string
  title: string
  url: string
  rank: number
  heat?: number
  heatText?: string
  label?: string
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

/** 跨源归一化后的条目,score ∈ [0,1] */
export interface ScoredItem extends HotItem {
  source: string
  sourceName: string
  category: SourceCategory
  score: number
}

export interface CloudWord {
  name: string
  value: number
}

export interface AlertItem {
  type: 'breaking' | 'new'
  title: string
  sourceName: string
  url: string
  label?: string
}

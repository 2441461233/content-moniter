import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AggregateResult, AlertItem, ScoredItem, SourceCategory } from '@/lib/types'
import { buildCloudWords, fetchHot, isAI, isAIMV, scoreAll, topChart } from '@/lib/api'
import BootSequence from '@/components/BootSequence'
import HeaderBar from '@/components/HeaderBar'
import Ticker from '@/components/Ticker'
import SourceRail from '@/components/SourceRail'
import WordCloudPanel from '@/components/WordCloud'
import TopChart from '@/components/TopChart'
import RadarRail from '@/components/RadarRail'
import PlatformGrid from '@/components/PlatformGrid'

const DEFAULT_WATCH = ['Suno', '可灵', 'DeepSeek']

export default function Home() {
  const [booted, setBooted] = useState(() => sessionStorage.getItem('hs-booted') === '1')
  const [data, setData] = useState<AggregateResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const [scope, setScope] = useState<'all' | SourceCategory>('all')
  const [sourceFilter, setSourceFilter] = useState<string | null>(null)
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('hs-watch') ?? JSON.stringify(DEFAULT_WATCH))
    } catch {
      return DEFAULT_WATCH
    }
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await fetchHot()
      setData(d)

      const scored = scoreAll(d)
      const breaking: AlertItem[] = scored
        .filter((i) => i.label === '爆' || i.label === '沸')
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((i) => ({ type: 'breaking', title: i.title, sourceName: i.sourceName, url: i.url, label: i.label }))

      let fresh: AlertItem[] = []
      try {
        const prev: Record<string, string[]> = JSON.parse(localStorage.getItem('hs-prev-top') ?? 'null') ?? {}
        const cur: Record<string, string[]> = {}
        for (const s of d.sources) if (s.status === 'ok') cur[s.id] = s.items.slice(0, 10).map((i) => i.title)
        if (Object.keys(prev).length) {
          for (const s of d.sources) {
            if (s.status !== 'ok') continue
            const old = new Set(prev[s.id] ?? [])
            for (const it of s.items.slice(0, 10)) {
              if (!old.has(it.title)) fresh.push({ type: 'new', title: it.title, sourceName: s.name, url: it.url })
            }
          }
          fresh = fresh.slice(0, 4)
        }
        localStorage.setItem('hs-prev-top', JSON.stringify(cur))
      } catch {
        /* localStorage 不可用时静默 */
      }
      setAlerts([...breaking, ...fresh].slice(0, 6))
    } catch (e) {
      console.error('[hotsignal] load failed', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 5 * 60_000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    try {
      localStorage.setItem('hs-watch', JSON.stringify(watchlist))
    } catch {
      /* ignore */
    }
  }, [watchlist])

  const scored = useMemo(() => scoreAll(data), [data])

  /** 维度 + 单源过滤(词云与各面板共用) */
  const scoped = useMemo(
    () => scored.filter((i) => (scope === 'all' || i.category === scope) && (!sourceFilter || i.source === sourceFilter)),
    [scored, scope, sourceFilter]
  )

  const words = useMemo(() => buildCloudWords(scoped), [scoped])

  const chartItems = useMemo(() => {
    const list = selectedWord ? scoped.filter((i) => i.title.includes(selectedWord)) : scoped
    return topChart(list, 24)
  }, [scoped, selectedWord])

  const tickerItems = useMemo(() => scored.filter((i) => i.rank === 1), [scored])
  const aiItems = useMemo(() => scoped.filter(isAI).sort((a, b) => b.score - a.score).slice(0, 15), [scoped])
  const aimvItems = useMemo(() => scoped.filter(isAIMV).sort((a, b) => b.score - a.score).slice(0, 8), [scoped])

  const okCount = data?.sources.filter((s) => s.status === 'ok').length ?? 0

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <div className="ambient-glow" />
      <div className="scanlines" />
      {!booted && (
        <BootSequence
          onDone={() => {
            sessionStorage.setItem('hs-booted', '1')
            setBooted(true)
          }}
        />
      )}

      <HeaderBar okCount={okCount} totalCount={data?.sources.length ?? 12} updatedAt={data?.updatedAt} loading={loading} onRefresh={load} />
      <Ticker items={tickerItems as ScoredItem[]} />

      <main className="hs-scroll relative z-10 grid min-h-0 flex-1 grid-cols-[264px_minmax(0,1fr)_336px] gap-3 p-3 max-lg:grid-cols-1 max-lg:overflow-y-auto">
        <SourceRail
          data={data}
          scope={scope}
          onScope={setScope}
          sourceFilter={sourceFilter}
          onSourceFilter={setSourceFilter}
          watchlist={watchlist}
          onWatchChange={setWatchlist}
          scored={scoped}
        />

        <div className="flex min-h-0 flex-col gap-3 max-lg:h-[620px] max-lg:flex-none">
          <WordCloudPanel words={words} selected={selectedWord} onSelect={setSelectedWord} loading={loading && !data} />
          <TopChart items={chartItems} loading={loading && !data} selectedWord={selectedWord} />
        </div>

        <RadarRail aiItems={aiItems} aimvItems={aimvItems} alerts={alerts} loading={loading && !data} />
      </main>

      <PlatformGrid data={data} loading={loading && !data} />
    </div>
  )
}

import { useState } from 'react'
import type { AggregateResult, ScoredItem, SourceCategory } from '@/lib/types'
import { matchTerm } from '@/lib/keywords'

interface Props {
  data: AggregateResult | null
  scope: 'all' | SourceCategory
  onScope: (s: 'all' | SourceCategory) => void
  sourceFilter: string | null
  onSourceFilter: (id: string | null) => void
  watchlist: string[]
  onWatchChange: (list: string[]) => void
  scored: ScoredItem[]
}

const SCOPES: Array<{ id: 'all' | SourceCategory; name: string; en: string }> = [
  { id: 'all', name: '全部', en: 'ALL' },
  { id: 'hot', name: '全民热榜', en: 'TRENDING' },
  { id: 'aimedia', name: 'AI 媒体', en: 'AI MEDIA' },
  { id: 'dev', name: '开发者', en: 'DEV' },
]

export default function SourceRail({
  data,
  scope,
  onScope,
  sourceFilter,
  onSourceFilter,
  watchlist,
  onWatchChange,
  scored,
}: Props) {
  const [draft, setDraft] = useState('')

  const addWatch = () => {
    const w = draft.trim()
    if (!w || watchlist.includes(w)) return setDraft('')
    onWatchChange([...watchlist, w])
    setDraft('')
  }

  const watchCount = (w: string) => scored.filter((i) => matchTerm(i.title, w)).length

  return (
    <aside className="flex min-h-0 flex-col gap-3 max-lg:contents">
      {/* 信号源 */}
      <div className="panel flex min-h-0 flex-1 flex-col max-lg:flex-none">
        <div className="panel-head">
          <span className="led" />
          <span className="label-caps">信号源 · SOURCES</span>
        </div>
        <div className="hs-scroll min-h-0 flex-1 overflow-y-auto">
          {(data?.sources ?? []).map((s) => {
            const active = sourceFilter === s.id
            return (
              <button
                key={s.id}
                onClick={() => onSourceFilter(active ? null : s.id)}
                className={`flex w-full items-center gap-2 border-b border-[var(--hs-line)] px-3 py-[7px] text-left transition-colors hover:bg-[rgba(0,244,142,0.05)] ${
                  active ? 'bg-[rgba(0,244,142,0.08)]' : ''
                }`}
                title={s.status === 'error' ? s.error : `${s.items.length} 条`}
              >
                <span className={`led ${s.status === 'ok' ? '' : 'led-red'}`} />
                <span className={`text-[12px] ${active ? 'text-[var(--hs-white)]' : 'text-[var(--hs-text)]'}`}>
                  {s.name}
                </span>
                <span className="ml-auto text-[10px] tabular-nums text-[var(--hs-muted)]">
                  {s.status === 'ok' ? `${s.items.length}条` : 'ERR'} · {s.ms}ms
                </span>
              </button>
            )
          })}
          {!data &&
            Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 border-b border-[var(--hs-line)] px-3 py-[9px]">
                <div className="skeleton-bar h-1.5 w-1.5 rounded-full" />
                <div className="skeleton-bar h-2 w-20" />
              </div>
            ))}
        </div>
      </div>

      {/* 监测维度 */}
      <div className="panel flex-none">
        <div className="panel-head">
          <span className="label-caps">监测维度 · SCOPE</span>
        </div>
        <div className="grid grid-cols-2 gap-px bg-[var(--hs-line)]">
          {SCOPES.map((s) => (
            <button
              key={s.id}
              onClick={() => onScope(s.id)}
              className={`bg-[var(--hs-panel)] px-2 py-2 text-left transition-colors ${
                scope === s.id ? 'bg-[var(--hs-green-deep)] text-[var(--hs-green)]' : 'text-[var(--hs-text)] hover:bg-[var(--hs-panel-2)]'
              }`}
            >
              <div className="text-[12px]">{s.name}</div>
              <div className="label-caps mt-0.5 !text-[9px]">{s.en}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 关键词盯防 */}
      <div className="panel flex-none">
        <div className="panel-head">
          <span className="label-caps">关键词盯防 · WATCH</span>
        </div>
        <div className="p-2.5">
          <div className="flex gap-1.5">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addWatch()}
              placeholder="输入关键词"
              className="h-[28px] min-w-0 flex-1 border border-[var(--hs-line-2)] bg-transparent px-2 text-[12px] text-[var(--hs-strong)] placeholder:text-[var(--hs-muted)] focus:border-[var(--hs-green-dim)] focus:outline-none"
            />
            <button
              onClick={addWatch}
              className="h-[28px] flex-none border border-[var(--hs-green-dim)] px-2.5 text-[12px] text-[var(--hs-green)] hover:bg-[var(--hs-green-deep)]"
            >
              +
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {watchlist.map((w) => {
              const n = watchCount(w)
              return (
                <span
                  key={w}
                  className={`group flex items-center gap-1 border px-1.5 py-0.5 text-[11px] ${
                    n > 0 ? 'border-[var(--hs-green-dim)] text-[var(--hs-green)]' : 'border-[var(--hs-line-2)] text-[var(--hs-muted)]'
                  }`}
                >
                  {n > 0 && <span className="led !h-[4px] !w-[4px]" />}
                  {w}
                  <span className="tabular-nums">{n}</span>
                  <button
                    onClick={() => onWatchChange(watchlist.filter((x) => x !== w))}
                    className="text-[var(--hs-muted)] hover:text-[var(--hs-red)]"
                    title="移除"
                  >
                    ×
                  </button>
                </span>
              )
            })}
            {watchlist.length === 0 && <span className="text-[11px] text-[var(--hs-muted)]">添加关键词,实时盯防热度</span>}
          </div>
        </div>
      </div>
    </aside>
  )
}

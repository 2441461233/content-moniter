import type { ScoredItem } from '@/lib/types'
import { formatHeat } from '@/lib/api'

interface Props {
  items: ScoredItem[]
  loading: boolean
  selectedWord: string | null
}

const RANK_STYLE = ['text-[var(--hs-red)]', 'text-[var(--hs-amber)]', 'text-[var(--hs-green-bright)]']

function rankColor(i: number) {
  return i < 3 ? `${RANK_STYLE[i]} font-bold` : 'text-[var(--hs-muted)]'
}

function barColor(score: number) {
  if (score > 0.9) return 'var(--hs-red)'
  if (score > 0.75) return 'var(--hs-amber)'
  if (score > 0.5) return 'var(--hs-green)'
  return 'var(--hs-green-dim)'
}

function labelBadge(label?: string) {
  if (!label) return null
  const hot = label === '爆' || label === '沸'
  return (
    <span
      className={`flex-none border px-1 text-[9px] leading-[14px] ${
        hot ? 'border-[var(--hs-red)] text-[var(--hs-red)]' : 'border-[var(--hs-amber)] text-[var(--hs-amber)]'
      }`}
    >
      {label}
    </span>
  )
}

export default function TopChart({ items, loading, selectedWord }: Props) {
  const maxScore = Math.max(0.01, ...items.map((i) => i.score))
  return (
    <div className="panel flex min-h-0 flex-1 flex-col">
      <div className="panel-head">
        <span className="led" />
        <span className="label-caps">综合热度榜 · TOP SIGNAL</span>
        <span className="ml-auto text-[10px] text-[var(--hs-muted)]">
          {selectedWord ? `FILTER: ${selectedWord}` : '跨源归一 · 对数热度'}
        </span>
      </div>
      <div className="hs-scroll min-h-0 flex-1 overflow-y-auto">
        {loading &&
          Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="flex h-[32px] items-center gap-3 border-b border-[var(--hs-line)] px-3">
              <div className="skeleton-bar h-2 w-5" />
              <div className="skeleton-bar h-2" style={{ width: `${55 - (i % 5) * 7}%` }} />
              <div className="skeleton-bar ml-auto h-2 w-10" />
            </div>
          ))}
        {!loading && items.length === 0 && (
          <div className="m-3 border border-dashed border-[var(--hs-line-2)] p-6 text-center text-[11px] text-[var(--hs-muted)]">
            无匹配信号{selectedWord ? ` · 「${selectedWord}」未捕获` : ''}
          </div>
        )}
        {!loading &&
          items.map((it, i) => (
            <a
              key={it.id + it.source}
              href={it.url}
              target="_blank"
              rel="noreferrer"
              className="hot-row group flex h-[32px] items-center gap-2.5 border-b border-[var(--hs-line)] px-3"
              title={it.title}
            >
              <span className={`w-6 flex-none text-[11px] tabular-nums ${rankColor(i)}`}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="row-title truncate text-[12.5px]">{it.title}</span>
              {labelBadge(it.label)}
              <span className="hidden flex-none border border-[var(--hs-line-2)] px-1 text-[9px] leading-[14px] text-[var(--hs-muted)] md:inline">
                {it.sourceName}
              </span>
              <span className="ml-auto flex w-[86px] flex-none items-center justify-end gap-2">
                <span className="relative h-[3px] w-9 flex-none overflow-hidden bg-[var(--hs-line)]">
                  <span
                    className="absolute inset-y-0 left-0"
                    style={{ width: `${(it.score / maxScore) * 100}%`, background: barColor(it.score) }}
                  />
                </span>
                <span className="w-14 whitespace-nowrap text-right text-[10px] tabular-nums text-[var(--hs-muted)]">
                  {it.heatText ?? formatHeat(it.heat)}
                </span>
              </span>
            </a>
          ))}
      </div>
    </div>
  )
}

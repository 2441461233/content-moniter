import type { AggregateResult } from '@/lib/types'
import { formatHeat } from '@/lib/api'

interface Props {
  data: AggregateResult | null
  loading: boolean
}

export default function PlatformGrid({ data, loading }: Props) {
  const sources = data?.sources ?? []
  return (
    <section className="relative z-10 flex h-[340px] flex-none flex-col border-t border-[var(--hs-line)] bg-[var(--hs-panel)]">
      <div className="panel-head">
        <span className="led" />
        <span className="label-caps">分平台信号 · PLATFORM FEEDS</span>
        <span className="ml-auto text-[10px] text-[var(--hs-muted)]">横向滚动 →</span>
      </div>
      <div className="hs-scroll flex min-h-0 flex-1 gap-px overflow-x-auto overflow-y-hidden bg-[var(--hs-line)]">
        {loading &&
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="w-[300px] flex-none bg-[var(--hs-panel)] p-3">
              {Array.from({ length: 8 }).map((_, j) => (
                <div key={j} className="skeleton-bar mb-3 h-2" style={{ width: `${80 - (j % 4) * 12}%` }} />
              ))}
            </div>
          ))}
        {!loading &&
          sources.map((s) => (
            <div key={s.id} className="hs-scroll h-full w-[300px] flex-none overflow-y-auto bg-[var(--hs-panel)]">
              <div className="sticky top-0 z-10 flex h-[32px] items-center gap-2 border-b border-[var(--hs-line)] bg-[var(--hs-panel-2)] px-3">
                <span className={`led ${s.status === 'ok' ? '' : 'led-red'}`} />
                <span className="text-[12px] text-[var(--hs-strong)]">{s.name}</span>
                <span className="ml-auto text-[10px] tabular-nums text-[var(--hs-muted)]">
                  {s.status === 'ok' ? `${s.items.length}条` : s.error ?? 'ERR'}
                </span>
              </div>
              {s.status === 'error' ? (
                <div className="m-3 border border-dashed border-[var(--hs-line-2)] p-4 text-center text-[11px] text-[var(--hs-muted)]">
                  信号中断 · 等待下次同步
                </div>
              ) : (
                s.items.slice(0, 15).map((it) => (
                  <a
                    key={it.id}
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hot-row flex items-center gap-2 border-b border-[var(--hs-line)] px-3 py-[6px]"
                    title={it.title}
                  >
                    <span
                      className={`w-5 flex-none text-[10px] tabular-nums ${
                        it.rank <= 3 ? 'font-bold text-[var(--hs-green-bright)]' : 'text-[var(--hs-muted)]'
                      }`}
                    >
                      {it.rank}
                    </span>
                    <span className="row-title min-w-0 flex-1 truncate text-[12px]">{it.title}</span>
                    {it.label && (
                      <span className="flex-none border border-[var(--hs-amber)] px-1 text-[9px] leading-[13px] text-[var(--hs-amber)]">
                        {it.label}
                      </span>
                    )}
                    <span className="w-14 flex-none whitespace-nowrap text-right text-[10px] tabular-nums text-[var(--hs-muted)]">
                      {it.heatText ?? formatHeat(it.heat)}
                    </span>
                  </a>
                ))
              )}
            </div>
          ))}
      </div>
    </section>
  )
}

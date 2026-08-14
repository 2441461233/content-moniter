import type { AlertItem, ScoredItem } from '@/lib/types'

interface Props {
  aiItems: ScoredItem[]
  aimvItems: ScoredItem[]
  alerts: AlertItem[]
  loading: boolean
}

function MiniRow({ it, accent }: { it: ScoredItem; accent?: boolean }) {
  return (
    <a
      href={it.url}
      target="_blank"
      rel="noreferrer"
      className="hot-row flex items-start gap-2 border-b border-[var(--hs-line)] px-3 py-[7px]"
      title={it.title}
    >
      <span className={`mt-[7px] h-[3px] w-[3px] flex-none rounded-full ${accent ? 'bg-[var(--hs-green)]' : 'bg-[var(--hs-green-dim)]'}`} />
      <span className="min-w-0 flex-1">
        <span className="row-title line-clamp-2 text-[12px] leading-[18px]">{it.title}</span>
        <span className="mt-0.5 block text-[10px] text-[var(--hs-muted)]">
          {it.sourceName}
          {it.extra ? ` · ${it.extra}` : ''}
        </span>
      </span>
    </a>
  )
}

export default function RadarRail({ aiItems, aimvItems, alerts, loading }: Props) {
  return (
    <aside className="flex min-h-0 flex-col gap-3 max-lg:contents">
      {/* 异动警报 */}
      <div className="panel flex-none">
        <div className="panel-head">
          <span className="led led-red" />
          <span className="label-caps !text-[var(--hs-amber)]">异动 · ALERTS</span>
          <span className="ml-auto text-[10px] tabular-nums text-[var(--hs-muted)]">{alerts.length}</span>
        </div>
        <div className="hs-scroll max-h-[168px] overflow-y-auto">
          {loading && <div className="p-3 text-[11px] text-[var(--hs-muted)]">扫描中…</div>}
          {!loading && alerts.length === 0 && (
            <div className="m-2.5 border border-dashed border-[var(--hs-line-2)] p-3 text-center text-[11px] text-[var(--hs-muted)]">
              暂无爆点 · 持续监听中
            </div>
          )}
          {!loading &&
            alerts.map((a, i) => (
              <a
                key={i}
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className={`block border-l-[3px] px-3 py-2 transition-colors hover:bg-[rgba(0,244,142,0.04)] ${
                  a.type === 'breaking' ? 'border-[var(--hs-red)]' : 'border-[var(--hs-amber)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9px] tracking-[0.2em] ${
                      a.type === 'breaking' ? 'text-[var(--hs-red)]' : 'text-[var(--hs-amber)]'
                    }`}
                  >
                    {a.type === 'breaking' ? `■ ${a.label ?? '爆'}` : '▲ NEW'}
                  </span>
                  <span className="text-[10px] text-[var(--hs-muted)]">{a.sourceName}</span>
                </div>
                <div className="mt-1 truncate text-[12px] text-[var(--hs-strong)]">{a.title}</div>
              </a>
            ))}
        </div>
      </div>

      {/* AIMV 追踪 */}
      <div className="panel flex flex-none flex-col">
        <div className="panel-head">
          <span className="led" />
          <span className="label-caps">AIMV 追踪 · TRACKER</span>
          <span className="ml-auto text-[10px] tabular-nums text-[var(--hs-muted)]">{aimvItems.length}</span>
        </div>
        <div className="hs-scroll max-h-[200px] overflow-y-auto">
          {!loading && aimvItems.length === 0 && (
            <div className="m-2.5 border border-dashed border-[var(--hs-line-2)] p-3 text-center text-[11px] text-[var(--hs-muted)]">
              暂无 AIMV 信号 · 等待捕获
            </div>
          )}
          {aimvItems.map((it) => (
            <MiniRow key={it.id + it.source} it={it} accent />
          ))}
        </div>
      </div>

      {/* AI 雷达 */}
      <div className="panel flex min-h-0 flex-1 flex-col max-lg:max-h-[320px]">
        <div className="panel-head">
          <span className="led" />
          <span className="label-caps">AI 雷达 · RADAR</span>
          <span className="ml-auto text-[10px] tabular-nums text-[var(--hs-muted)]">{aiItems.length}</span>
        </div>
        <div className="hs-scroll min-h-0 flex-1 overflow-y-auto">
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="border-b border-[var(--hs-line)] px-3 py-2">
                <div className="skeleton-bar h-2 w-4/5" />
                <div className="skeleton-bar mt-2 h-2 w-16" />
              </div>
            ))}
          {!loading && aiItems.length === 0 && (
            <div className="m-2.5 border border-dashed border-[var(--hs-line-2)] p-3 text-center text-[11px] text-[var(--hs-muted)]">
              今日暂无 AI 相关热词
            </div>
          )}
          {!loading && aiItems.map((it) => <MiniRow key={it.id + it.source} it={it} />)}
        </div>
      </div>
    </aside>
  )
}

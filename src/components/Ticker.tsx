import type { ScoredItem } from '@/lib/types'

interface Props {
  items: ScoredItem[] // 每个源的第 1 名
}

export default function Ticker({ items }: Props) {
  if (!items.length) {
    return (
      <div className="relative z-10 flex h-[30px] flex-none items-center overflow-hidden border-b border-[var(--hs-line)] bg-[var(--hs-panel-2)] px-3">
        <span className="label-caps">TICKER</span>
        <span className="ml-3 text-[11px] text-[var(--hs-muted)]">等待信号接入…</span>
      </div>
    )
  }
  const content = [...items, ...items] // 无缝滚动双份
  return (
    <div className="relative z-10 flex h-[30px] flex-none items-center overflow-hidden border-b border-[var(--hs-line)] bg-[var(--hs-panel-2)]">
      <span className="label-caps flex-none px-3">LIVE&nbsp;///</span>
      <div className="flex-1 overflow-hidden">
        <div className="ticker-track flex w-max items-center gap-8 whitespace-nowrap pr-8">
          {content.map((it, i) => (
            <a
              key={`${it.id}-${i}`}
              href={it.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 text-[11px]"
            >
              <span className="text-[var(--hs-green-dim)]">#{it.sourceName}</span>
              <span className="text-[var(--hs-text)] transition-colors group-hover:text-[var(--hs-white)]">
                {it.title.length > 26 ? it.title.slice(0, 26) + '…' : it.title}
              </span>
              <span className="text-[var(--hs-line-2)]">///</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}

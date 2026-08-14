import { useEffect, useState } from 'react'

function RadarMark() {
  return (
    <div className="relative h-[26px] w-[26px] flex-none rounded-full border border-[var(--hs-line-2)]">
      <div
        className="radar-sweep absolute inset-[2px] rounded-full"
        style={{ background: 'conic-gradient(from 0deg, rgba(0,244,142,0.7), rgba(0,244,142,0.08) 90deg, transparent 120deg)' }}
      />
      <div className="absolute inset-0 m-auto h-[3px] w-[3px] rounded-full bg-[var(--hs-green)]" />
      <div className="absolute inset-[6px] rounded-full border border-[var(--hs-line)]" />
    </div>
  )
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

interface Props {
  okCount: number
  totalCount: number
  updatedAt?: number
  loading: boolean
  onRefresh: () => void
}

export default function HeaderBar({ okCount, totalCount, updatedAt, loading, onRefresh }: Props) {
  const now = useClock()
  const pad = (n: number) => String(n).padStart(2, '0')
  const agoMin = updatedAt ? Math.max(0, Math.round((now.getTime() - updatedAt) / 60000)) : null

  return (
    <header className="relative z-10 flex h-[46px] flex-none items-center gap-3 border-b border-[var(--hs-line)] bg-[var(--hs-panel)] px-3">
      <RadarMark />
      <div className="leading-none">
        <div className="text-[14px] font-bold tracking-[0.08em] text-[var(--hs-strong)] glow">热点哨兵</div>
        <div className="label-caps mt-1">HOT SIGNAL MONITOR</div>
      </div>

      <div className="mx-1 h-5 w-px bg-[var(--hs-line)]" />

      <div className="flex items-center gap-2" title="在线信号源">
        <span className={`led ${okCount === 0 ? 'led-dim' : okCount < totalCount ? 'led-red' : ''}`} />
        <span className="text-[12px] text-[var(--hs-text)]">
          {okCount}/{totalCount} 在线
        </span>
      </div>

      <div className="flex-1" />

      {agoMin !== null && (
        <div className="hidden text-[11px] text-[var(--hs-muted)] sm:block">
          更新于 {agoMin === 0 ? '刚刚' : `${agoMin}分钟前`}
        </div>
      )}

      <div className="hidden items-center gap-2 border border-[var(--hs-line)] px-2.5 py-1 md:flex">
        <span className="led" />
        <span className="text-[12px] tabular-nums text-[var(--hs-strong)]">
          {pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}
        </span>
        <span className="text-[10px] text-[var(--hs-muted)]">
          {now.getFullYear()}-{pad(now.getMonth() + 1)}-{pad(now.getDate())}
        </span>
      </div>

      <button
        onClick={onRefresh}
        disabled={loading}
        className="flex h-[30px] items-center gap-2 border border-[var(--hs-line-2)] bg-[var(--hs-panel-2)] px-3 text-[12px] text-[var(--hs-green)] transition-colors hover:border-[var(--hs-green-dim)] hover:bg-[var(--hs-green-deep)] disabled:opacity-50"
      >
        <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 ${loading ? 'spinning' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M13.5 8a5.5 5.5 0 1 1-1.61-3.89M13.5 2.5v3h-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {loading ? '同步中' : '刷新信号'}
      </button>
    </header>
  )
}

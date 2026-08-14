import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import type { ECElementEvent } from 'echarts'
import 'echarts-wordcloud'
import type { CloudWord } from '@/lib/types'
import { CLOUD_FONT } from '@/lib/api'

interface Props {
  words: CloudWord[]
  selected: string | null
  onSelect: (word: string | null) => void
  loading: boolean
}

/** 热度阶梯:磷光绿由暗到炽白 */
function ladder(r: number): string {
  if (r > 0.88) return '#e6fff4'
  if (r > 0.7) return '#7dffcb'
  if (r > 0.5) return '#00f48e'
  if (r > 0.32) return '#0fca78'
  if (r > 0.18) return '#0fa968'
  return '#0d8a56'
}

function buildOption(words: CloudWord[], selected: string | null) {
  const max = Math.max(1, ...words.map((w) => w.value))
  return {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'wordCloud',
        shape: 'circle',
        keepAspect: false,
        gridSize: 4,
        sizeRange: [13, 40],
        rotationRange: [0, 0],
        rotationStep: 90,
        drawOutOfBound: false,
        layoutAnimation: true,
        left: 'center',
        top: 'center',
        width: '96%',
        height: '92%',
        textStyle: { fontFamily: CLOUD_FONT },
        emphasis: {
          textStyle: {
            textShadowBlur: 14,
            textShadowColor: 'rgba(0,244,142,0.85)',
            color: '#e6fff4',
          },
        },
        data: words.map((w) => ({
          name: w.name,
          value: w.value,
          textStyle: {
            color: w.name === selected ? '#e6fff4' : ladder(w.value / max),
            fontWeight: w.value / max > 0.5 ? 700 : 400,
            textShadowBlur: w.name === selected ? 12 : 0,
            textShadowColor: 'rgba(0,244,142,0.9)',
          },
        })),
      },
    ],
  }
}

export default function WordCloudPanel({ words, selected, onSelect, loading }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  // 单效应:幂等重建 + 原子 setOption,规避 StrictMode 双挂载下的实例残留
  useEffect(() => {
    const div = ref.current
    if (!div) return
    echarts.getInstanceByDom(div)?.dispose()
    const chart = echarts.init(div, undefined, { renderer: 'canvas' })
    chart.on('click', (p: ECElementEvent) => {
      if (p?.name) onSelectRef.current(p.name)
    })
    chart.setOption(buildOption(words, selected))

    // echarts-wordcloud 的布局是分时异步进行的,布局中途 resize 会打断导致词被丢弃;
    // 跳过 RO 首次触发的基线通知,仅在尺寸真正变化时 resize,并在布局完成后做一次安全 resize
    let disposed = false
    let lastW = 0
    let lastH = 0
    const ro = new ResizeObserver(() => {
      const w = div.clientWidth
      const h = div.clientHeight
      if (w === lastW && h === lastH) return
      const isBaseline = lastW === 0 && lastH === 0
      lastW = w
      lastH = h
      if (!isBaseline) chart.resize()
    })
    ro.observe(div)
    const timer = setTimeout(() => {
      if (!disposed) chart.resize()
    }, 500)

    return () => {
      disposed = true
      clearTimeout(timer)
      ro.disconnect()
      chart.dispose()
    }
  }, [words, selected])

  return (
    <div className="notch-wrap min-h-0 flex-1">
      <div className="notch-inner flex min-h-0 flex-col">
        <div className="panel-head !bg-transparent">
          <span className="led" />
          <span className="label-caps">热点词云 · WORD CLOUD</span>
          <span className="ml-auto text-[10px] text-[var(--hs-muted)]">
            {loading ? 'CALIBRATING…' : `${words.length} TERMS · 点击词条过滤榜单`}
          </span>
          {selected && (
            <button
              onClick={() => onSelect(null)}
              className="border border-[var(--hs-green-dim)] px-1.5 py-0.5 text-[10px] text-[var(--hs-green)] hover:bg-[var(--hs-green-deep)]"
            >
              {selected} ×
            </button>
          )}
        </div>
        <div className="relative min-h-0 flex-1">
          {loading && (
            <div className="absolute inset-0 z-10 grid place-items-center">
              <div className="text-[11px] text-[var(--hs-green-dim)]">
                正在校准词频信号<span className="cursor-blink">▊</span>
              </div>
            </div>
          )}
          <div ref={ref} className="absolute inset-0" />
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'

const LINES = [
  '> run hotsignal.sys ............... OK',
  '> mount sources.module ............ 12/12',
  '> sync hot_feeds .................. OK',
  '> calibrate word_cloud ............ OK',
  '> signal online',
]

export default function BootSequence({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone()
      return
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    LINES.forEach((_, i) => timers.push(setTimeout(() => setStep(i + 1), 240 * (i + 1))))
    timers.push(setTimeout(() => setFading(true), 240 * LINES.length + 420))
    timers.push(setTimeout(onDone, 240 * LINES.length + 720))
    return () => timers.forEach(clearTimeout)
  }, [onDone])

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center bg-[var(--hs-bg)] transition-opacity duration-300 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="w-[min(480px,86vw)]">
        <div className="label-caps mb-4">HOT SIGNAL · BOOT SEQUENCE</div>
        <div className="space-y-1.5 text-[13px] leading-6">
          {LINES.slice(0, step).map((l, i) => (
            <div key={i} className={i === LINES.length - 1 ? 'text-[var(--hs-green)] glow' : 'text-[var(--hs-text)]'}>
              {l}
              {i === LINES.length - 1 && <span className="cursor-blink ml-1 text-[var(--hs-green)]">▊</span>}
            </div>
          ))}
          {step < LINES.length && <span className="cursor-blink text-[var(--hs-green)]">▊</span>}
        </div>
      </div>
    </div>
  )
}

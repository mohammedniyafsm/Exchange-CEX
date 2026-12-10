import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, MotionConfig } from 'motion/react'
import { HorizonVariant } from './variants/HorizonVariant'
import { LinearVariant } from './variants/LinearVariant'
import { EditorialVariant } from './variants/EditorialVariant'
import './picker.css'

const VARIANTS = [
  { id: 'horizon', label: 'Horizon', bg: '#fbfbfd', Component: HorizonVariant },
  { id: 'linear', label: 'Linear', bg: '#08090b', Component: LinearVariant },
  { id: 'editorial', label: 'Editorial', bg: '#f8fafc', Component: EditorialVariant }
] as const

function getInitialIndex(): number {
  const params = new URLSearchParams(window.location.search)
  const requested = parseInt(params.get('v') ?? '', 10)
  if (requested >= 1 && requested <= VARIANTS.length) {
    return requested - 1
  }
  return 1
}

export default function HomepagePrototype() {
  const [activeIndex, setActiveIndex] = useState<number>(getInitialIndex)
  const [mountKey, setMountKey] = useState<number>(0)
  const [ready, setReady] = useState<boolean>(false)

  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const highlightRef = useRef<HTMLSpanElement | null>(null)

  const updateHighlight = useCallback(() => {
    const activeEl = itemRefs.current[activeIndex]
    const highlightEl = highlightRef.current
    if (!activeEl || !highlightEl) return
    highlightEl.style.width = `${activeEl.offsetWidth}px`
    highlightEl.style.transform = `translateX(${activeEl.offsetLeft}px)`
  }, [activeIndex])

  useLayoutEffect(() => {
    updateHighlight()
  }, [updateHighlight])

  useEffect(() => {
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setReady(true))
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('resize', updateHighlight)
    return () => window.removeEventListener('resize', updateHighlight)
  }, [updateHighlight])

  const selectVariant = useCallback((index: number) => {
    if (index < 0 || index >= VARIANTS.length) return
    setActiveIndex(index)
    setMountKey((k) => k + 1)
    const url = new URL(window.location.href)
    url.searchParams.set('v', String(index + 1))
    window.history.replaceState(null, '', url)
  }, [])

  const replay = useCallback(() => {
    setMountKey((k) => k + 1)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      const num = parseInt(e.key, 10)
      if (num >= 1 && num <= VARIANTS.length) {
        selectVariant(num - 1)
      } else if (e.key === 'ArrowRight') {
        selectVariant((activeIndex + 1) % VARIANTS.length)
      } else if (e.key === 'ArrowLeft') {
        selectVariant((activeIndex - 1 + VARIANTS.length) % VARIANTS.length)
      } else if (e.key === 'r' || e.key === 'R') {
        replay()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, replay, selectVariant])

  const ActiveComponent = VARIANTS[activeIndex].Component
  const activeBg = VARIANTS[activeIndex].bg

  return (
    <MotionConfig reducedMotion="user">
      <div
        key={`${activeIndex}-${mountKey}`}
        style={{ backgroundColor: activeBg }}
        className="relative min-h-screen"
      >
        {/* Subtle Apple-style non-blocking load bar */}
        <motion.div
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{
            scaleX: { duration: 0.45, ease: [0.23, 1, 0.32, 1] },
            opacity: { duration: 0.25, delay: 0.4, ease: 'easeOut' }
          }}
          style={{ transformOrigin: 'left center' }}
          className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-[#0071e3]"
        />
        <ActiveComponent />
      </div>

      <nav
        className="proto-picker"
        aria-label="Prototype variants"
        data-ready={ready ? '' : undefined}
      >
        <span ref={highlightRef} className="proto-picker-highlight" aria-hidden="true" />
        {VARIANTS.map((variant, idx) => {
          const isActive = idx === activeIndex
          return (
            <button
              key={variant.id}
              ref={(el) => {
                itemRefs.current[idx] = el
              }}
              type="button"
              className="proto-picker-item"
              data-active={isActive ? '' : undefined}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => selectVariant(idx)}
            >
              {variant.label}
            </button>
          )
        })}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={replay}
        >
          ↻
        </button>
      </nav>
    </MotionConfig>
  )
}

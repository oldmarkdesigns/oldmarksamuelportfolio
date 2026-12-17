'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { STACK_STEPS } from '@/lib/techStack'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import { scrollToPosition } from '@/lib/smoothScroll'
import './LandingStack.css'

const pad = (n: number) => String(n).padStart(2, '0')
const N = STACK_STEPS.length
const EASE = [0.22, 1, 0.36, 1] as const

/** How far the scroll has got through step `i`, 0 to 1. */
function useStepFill(progress: MotionValue<number>, i: number) {
  return useTransform(progress, (v) => Math.min(1, Math.max(0, v * N - i)))
}

function RailItem({
  i,
  active,
  progress,
  onSelect,
}: {
  i: number
  active: boolean
  progress: MotionValue<number>
  onSelect: (i: number) => void
}) {
  const s = STACK_STEPS[i]
  const fill = useStepFill(progress, i)
  return (
    <li>
      <button type="button" className="ls-rail-btn" data-active={active} aria-current={active} onClick={() => onSelect(i)}>
        <span className="ls-rail-line" aria-hidden="true">
          <motion.i style={{ scaleY: fill }} />
        </span>
        <span className="ls-rail-count">{pad(i + 1)}</span>
        <span className="ls-rail-verb">{s.verb}</span>
        <span className="ls-rail-tool">{s.tool.name}</span>
      </button>
    </li>
  )
}

function Segment({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const fill = useStepFill(progress, i)
  return (
    <span className="ls-seg">
      <motion.i style={{ scaleX: fill }} />
    </span>
  )
}

/** My tech stack. From tablet up the block pins while it scrolls, and the module shows one tool at
    a time, stepping through the five as the page moves down. Phones get the plain stacked list. */
export default function TechStackLedger() {
  const reduce = useReducedMotion()
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.1, triggerOnce: true })
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const next = Math.min(N - 1, Math.max(0, Math.floor(v * N)))
    setActive((prev) => (prev === next ? prev : next))
  })

  // jump to the middle of a step's stretch of scroll
  const select = (i: number) => {
    const el = trackRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    scrollToPosition(top + span * ((i + 0.5) / N))
  }

  const intro = (
    <>
      <h3 className="ls-label ls-rise">My tech stack</h3>
      <p className="ls-lead ls-rise">These are the tools I use most often, though my stack varies by project.</p>
    </>
  )

  return (
    <div id="tech-stack" ref={ref} className="ls-block ls-stack" data-in={isVisible}>
      {/* phones: every step stacked */}
      <div className="ls-col ls-stack-list">
        {intro}
        <ol className="ls-list">
          {STACK_STEPS.map((s, i) => (
            <li key={s.id} className="ls-item ls-rise">
              <p className="ls-label ls-count" aria-hidden="true">
                <b>{pad(i + 1)}</b> / {pad(N)}
              </p>
              <span className="ls-tile" aria-hidden="true">
                <Image src={s.tool.src} alt="" width={32} height={32} />
              </span>
              <h4 className="ls-title ls-title-sm">
                {s.verb}
                <span className="ls-title-soft">{s.title}</span>
              </h4>
              <p className="ls-text">
                <span className="ls-label ls-how-label">How I use it</span>
                {s.how}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* tablet and up: pinned, one tool at a time */}
      <div ref={trackRef} className="ls-stack-track" style={{ '--n': N } as React.CSSProperties}>
        <div className="ls-stack-pin">
          <div className="ls-split">
            <div className="ls-col">
              {intro}
              <ol className="ls-rail ls-rise" aria-label="Steps">
                {STACK_STEPS.map((s, i) => (
                  <RailItem key={s.id} i={i} active={i === active} progress={scrollYProgress} onSelect={select} />
                ))}
              </ol>
            </div>

            <div className="ls-aside ls-stack-card ls-rise">
              <div className="ls-stack-cell" aria-live="polite">
                {STACK_STEPS.map((s, i) => {
                  const on = i === active
                  return (
                    <motion.article
                      key={s.id}
                      className="ls-stack-item"
                      aria-hidden={!on}
                      initial={false}
                      animate={{ opacity: on ? 1 : 0, y: on ? 0 : i < active ? -28 : 28 }}
                      transition={reduce ? { duration: 0 } : { duration: 0.55, ease: EASE }}
                      style={{ pointerEvents: on ? 'auto' : 'none' }}
                    >
                      <div className="ls-stack-top">
                        <span className="ls-tile ls-tile-lg" aria-hidden="true">
                          <Image src={s.tool.src} alt="" width={48} height={48} />
                        </span>
                        <p className="ls-label ls-count" aria-hidden="true">
                          <b>{pad(i + 1)}</b> / {pad(N)}
                        </p>
                      </div>
                      <h4 className="ls-title ls-title-sm">
                        {s.verb}
                        <span className="ls-title-soft">{s.title}</span>
                      </h4>
                      <p className="ls-text">
                        <span className="ls-label ls-how-label">How I use it</span>
                        {s.how}
                      </p>
                    </motion.article>
                  )
                })}
              </div>
              <div className="ls-segs" aria-hidden="true">
                {STACK_STEPS.map((s, i) => (
                  <Segment key={s.id} i={i} progress={scrollYProgress} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

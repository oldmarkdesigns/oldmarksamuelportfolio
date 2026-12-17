'use client'

import Image from 'next/image'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { STACK_STEPS } from '@/lib/techStack'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import './LandingStack.css'

const pad = (n: number) => String(n).padStart(2, '0')
const N = STACK_STEPS.length
const EASE = [0.22, 1, 0.36, 1] as const
/** collapsed card: its width in the row on wide screens, its height in the stack on phones */
const COLLAPSED = '4.75rem'
const COLLAPSED_PX = 76
const GAP_PX = 12
/** a soft spring with a small overshoot, for the cards opening and closing */
const SPRING = { type: 'spring', duration: 0.75, bounce: 0.2 } as const

/** True from 768px up, where the cards sit in a row; below it they stack. */
function useRow() {
  const [row, setRow] = useState(true)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const update = () => setRow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return row
}

type Step = (typeof STACK_STEPS)[number]

/** One card. In the row its width is a motion value sprung between the collapsed strip and the open
    width; the card opening and the one closing run the same spring from mirrored starts, so their
    widths always add up and the row keeps its length while they bounce. */
function StackCard({
  s,
  i,
  on,
  row,
  openW,
  onOpen,
}: {
  s: Step
  i: number
  on: boolean
  row: boolean
  openW: number | null
  onOpen: () => void
}) {
  const reduce = useReducedMotion()
  const target = on ? openW ?? COLLAPSED_PX : COLLAPSED_PX
  const width = useMotionValue(target)
  const wasOn = useRef(on)

  useEffect(() => {
    const switched = wasOn.current !== on
    wasOn.current = on
    // a resize just snaps; only opening and closing spring
    if (!switched || reduce) {
      width.set(target)
      return
    }
    const controls = animate(width, target, SPRING)
    return () => controls.stop()
  }, [on, target, reduce, width])

  const panelId = `stack-panel-${s.id}`
  const measured = row && openW !== null

  return (
    <motion.li
      className="ls-tc"
      data-open={on}
      initial={false}
      animate={row ? { height: '100%' } : { height: on ? 'auto' : COLLAPSED }}
      transition={reduce ? { duration: 0 } : SPRING}
      // before the row is measured, flex shares the width out; after, the sprung width takes over.
      // Every key is always set: a style a motion component once had is not cleared by leaving it out.
      style={
        measured
          ? { width, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }
          : { width: 'auto', flexGrow: row && on ? 1 : 0, flexShrink: 0, flexBasis: row ? COLLAPSED : 'auto' }
      }
    >
      {/* the collapsed face; the whole strip is the button */}
      <button
        type="button"
        className="ls-tc-head"
        aria-expanded={on}
        aria-controls={panelId}
        aria-label={`${s.verb}: ${s.tool.name}`}
        tabIndex={on ? -1 : 0}
        onClick={onOpen}
      >
        <span className="ls-tile ls-tc-logo" aria-hidden="true">
          <Image src={s.tool.src} alt="" width={40} height={40} />
        </span>
        <span className="ls-tc-label" aria-hidden="true">
          {s.verb}
          <span>{s.tool.name}</span>
        </span>
      </button>

      {/* the open face */}
      <motion.div
        id={panelId}
        className="ls-tc-panel"
        aria-hidden={!on}
        initial={false}
        // opening: fades in and slides in from the right once the card has room. Closing: dissolves on
        // the spot, quickly, before the card has narrowed much
        animate={{
          opacity: on ? 1 : 0,
          x: on ? [24, 0] : 0,
          filter: on ? 'blur(0px)' : 'blur(6px)',
        }}
        transition={
          reduce
            ? { duration: 0 }
            : on
              ? {
                  opacity: { duration: 0.5, delay: 0.22, ease: EASE },
                  filter: { duration: 0.5, delay: 0.22, ease: EASE },
                  x: { type: 'spring', duration: 0.8, bounce: 0.25, delay: 0.18 },
                }
              : { opacity: { duration: 0.12, ease: 'easeOut' }, filter: { duration: 0.12, ease: 'easeOut' }, x: { duration: 0 } }
        }
        // laid out at the open width the whole time, so the text never rewraps as the card narrows
        style={{ width: row && openW !== null ? openW : row ? 'max(100%, 30rem)' : 'auto' }}
      >
        <p className="ls-label ls-count ls-tc-count">
          <b>{pad(i + 1)}</b> / {pad(N)}
        </p>
        <div className="ls-tc-copy">
          <h4 className="ls-title ls-title-sm">
            {s.verb}
            <span className="ls-title-soft">{s.title}</span>
          </h4>
          <p className="ls-text">
            <span className="ls-label ls-how-label">How I use it</span>
            {s.how}
          </p>
        </div>
      </motion.div>
    </motion.li>
  )
}

/** My tech stack: a row of cards, one per step. One card is open at a time (Claude to start). The
    others are narrow strips with the tool's logo at the top and the step written vertically;
    clicking one opens it and closes the last. On phones the cards stack and open downward. */
export default function TechStackLedger() {
  const row = useRow()
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.1, triggerOnce: true })
  // Claude opens first
  const [open, setOpen] = useState(() => Math.max(0, STACK_STEPS.findIndex((s) => s.id === 'claude')))
  const listRef = useRef<HTMLUListElement>(null)
  // the open card's width: the row less the collapsed strips and the gaps
  const [openW, setOpenW] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return
    const measure = () => setOpenW(Math.max(COLLAPSED_PX, el.clientWidth - (N - 1) * (COLLAPSED_PX + GAP_PX)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div id="tech-stack" ref={ref} className="ls-block" data-in={isVisible}>
      <div className="ls-col">
        <h3 className="ls-label ls-rise">My tech stack</h3>
        <p className="ls-lead ls-rise">These are the tools I use most often, though my stack varies by project.</p>

        <ul ref={listRef} className="ls-tcards ls-rise">
          {STACK_STEPS.map((s, i) => (
            <StackCard key={s.id} s={s} i={i} on={i === open} row={row} openW={openW} onOpen={() => setOpen(i)} />
          ))}
        </ul>
      </div>
    </div>
  )
}

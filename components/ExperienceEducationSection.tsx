'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Inter } from 'next/font/google'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Eye } from '@phosphor-icons/react'
import { scrollToElement, startSmoothScroll, stopSmoothScroll } from '@/lib/smoothScroll'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import './LandingStack.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })
const LOGOS = '/Portfolio Assets/Experience Logos'
const EASE = [0.22, 1, 0.36, 1] as const

interface Entry {
  id: string
  kind: 'work' | 'edu'
  title: string
  org: string
  place?: string
  logo: string
  /** logos with their own whitespace, shown whole instead of cropped */
  contain?: boolean
  /** the logo's background colour: the tile behind a contained logo, and the entry's timeline bar */
  color: string
  /** start and end as decimal years, for the timeline; no end means ongoing */
  from: number
  to?: number
  /** which row of its lane on the timeline, so overlapping entries don't sit on top of each other */
  row: 0 | 1 | 2
  dates: string
  text: string
  href?: string
  topics?: readonly string[]
  certificate?: string
  /** the Chas Academy certificate can be opened as a PDF */
  viewable?: boolean
}

const ENTRIES: readonly Entry[] = [
  {
    id: 'oldmark-studio',
    kind: 'work',
    title: 'Founder & Product Designer',
    org: 'Oldmark Studio',
    place: 'Stockholm',
    logo: `${LOGOS}/oldmark_studio.png`,
    color: '#f7f7f5',
    from: 2024 + 4 / 12,
    row: 0,
    dates: 'May 2024 - Present',
    href: '/work/oldmarkstudio',
    text: 'I run my own agency, Oldmark Studio, where I work with multiple clients across different sectors. My work spans UX and UI design, design systems, websites, digital products, frontend development, and AI-assisted solutions. Working across varied projects has made me comfortable taking broad ownership, adapting quickly, and turning early ideas into polished, working experiences.',
  },
  {
    id: 'halsa-plus',
    kind: 'work',
    title: 'Product Designer',
    org: 'My Medical Data | Hälsa+',
    logo: `${LOGOS}/halsa-plus-logo.png`,
    color: '#1c1f5c',
    from: 2025,
    to: 2026 + 4 / 12,
    row: 1,
    dates: 'Jan 2025 - Apr 2026',
    href: '/work/mymedicaldata',
    text: `I worked as a product designer at My Medical Data, where I designed and planned a new mobile app called Hälsa+ focused on health. As the only designer on the team, my role was to provide UX and UI solutions while also acting as a bridge between development, design, and stakeholders.

When I joined, there was already a demo app built from scratch, but it had room for both UX and UI improvements. This experience was very insightful, and I expanded my skills by taking on new tasks and challenges that I hadn't faced before.`,
  },
  {
    id: 'framna',
    kind: 'work',
    title: 'UI Design Intern',
    org: 'Framna (earlier Bontouch)',
    place: 'Stockholm',
    logo: `${LOGOS}/framna_logo.png`,
    color: '#1ac866',
    from: 2023 + 10 / 12,
    to: 2024 + 5 / 12,
    row: 2,
    dates: 'Nov 2023 - May 2024',
    href: '/work/bontouch',
    text: 'I completed my five-month internship at Framna (earlier Bontouch) in Stockholm two months ago, which was a part of my education. My main focus was on UI design, though I was also involved in UX work. During my internship at Framna (earlier Bontouch), I had the opportunity to work with a real product and participate in client meetings. I collaborated with experienced designers and developers, gaining a deeper understanding of all aspects related to a digital product, as well as how collaboration between different skill sets can be executed.',
  },
  {
    id: 'chas-academy',
    kind: 'edu',
    title: 'UX/UI Design with Frontend Competence',
    org: 'Chas Academy',
    place: 'Stockholm',
    logo: `${LOGOS}/chas_academy_logo.png`,
    contain: true,
    // the badge is drawn in white on transparent, so it sits on a dark tile
    color: '#1f1f22',
    from: 2022 + 8 / 12,
    to: 2024 + 6 / 12,
    row: 0,
    dates: 'Sep 2022 - June 2024',
    text: "At Chas Academy, I completed a two-year program in UX/UI Design with Frontend Competence, which included a 5-month internship. Through this program, I gained hands-on experience working as a product designer across various areas. The course's frontend development component supported my long-term goal of becoming a well-rounded product designer.",
    topics: [
      'Frontend Development with React',
      'A 5-month internship',
      'Interaction Design',
      'UI/UX Design',
      'IT Tech and Operations',
      'Project Management',
      'Agile work methods',
    ],
    certificate: '2024-06-26',
    viewable: true,
  },
  {
    id: 'icon-collective',
    kind: 'edu',
    title: 'Music Production & Business',
    org: 'Icon Collective',
    place: 'Los Angeles',
    // a square crop with the mark centred and even margins (the original is a wide, off-centre canvas)
    logo: `${LOGOS}/icon_collective_logo_square.png`,
    color: '#ffffff',
    from: 2019 + 8 / 12,
    to: 2020 + 8 / 12,
    row: 0,
    dates: 'Sep 2019 - Aug 2020',
    text: 'Completed a one-year program in Music Production & Business at Icon Collective in Los Angeles, focusing on music production techniques, sound design, and the business aspects of the music industry.',
    certificate: '2020-09-14',
  },
]

const AXIS_FROM = 2019
const AXIS_TO = 2027
const YEARS = Array.from({ length: AXIS_TO - AXIS_FROM }, (_, i) => AXIS_FROM + i)
const at = (year: number) => `${((year - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100}%`
const LANES = [
  { kind: 'work' as const, label: 'Work', rows: 3 },
  { kind: 'edu' as const, label: 'Education', rows: 1 },
]
const GROUPS = [
  { kind: 'work' as const, label: 'Experience' },
  { kind: 'edu' as const, label: 'Education' },
]
const pad = (n: number) => String(n).padStart(2, '0')

function Logo({ entry, size }: { entry: Entry; size: 'xs' | 'sm' | 'lg' }) {
  return (
    <span
      className={`ls-logo ls-logo-${size}${entry.contain ? ' is-contain' : ''}`}
      style={{ backgroundColor: entry.color }}
      aria-hidden="true"
    >
      <Image src={entry.logo} alt="" width={160} height={160} />
    </span>
  )
}

/** Experience and education in one module: a timeline of every role and programme, a list to pick
    one from, and a card with the details of the one picked. */
function Journey({ onViewCertificate }: { onViewCertificate: () => void }) {
  const reduce = useReducedMotion()
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.1, triggerOnce: true })
  const [activeId, setActiveId] = useState(ENTRIES[0].id)
  const cardRef = useRef<HTMLDivElement>(null)
  const cellRef = useRef<HTMLDivElement>(null)
  const [cellH, setCellH] = useState<number | null>(null)
  const activeIndex = ENTRIES.findIndex((e) => e.id === activeId)

  // the card is as tall as the entry on show: follow its height as it changes or reflows.
  // (Found by query: a motion component does not pick up a ref that moves between elements.)
  useEffect(() => {
    const el = cellRef.current?.querySelector<HTMLElement>(':scope > [data-on="true"]')
    if (!el) return
    const measure = () => setCellH(el.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [activeId])

  const select = (id: string, fromList: boolean) => {
    setActiveId(id)
    // on narrow screens the card sits under the list, so bring it into view
    if (fromList && window.innerWidth < 900 && cardRef.current) scrollToElement(cardRef.current)
  }

  return (
    <div id="experience" className="ls-block ls-xp">
      <div ref={ref} className="ls-col" data-in={isVisible}>
        <h2 className="ls-label ls-rise">Experience &amp; Education</h2>
        <p className="ls-lead ls-rise">Where I have worked and studied.</p>

        {/* the timeline: one lane for work, one for education */}
        <div className="ls-tl ls-rise">
          {LANES.map((lane) => (
            <div key={lane.kind} className="ls-tl-lane">
              <span className="ls-tl-lane-label">{lane.label}</span>
              <div className="ls-tl-track" style={{ '--rows': lane.rows } as React.CSSProperties}>
                {YEARS.map((y) => (
                  <i key={y} className="ls-tl-tick" style={{ left: at(y) }} aria-hidden="true" />
                ))}
                {ENTRIES.filter((e) => e.kind === lane.kind).map((e) => {
                  const ongoing = e.to === undefined
                  return (
                    <button
                      key={e.id}
                      type="button"
                      className="ls-tl-bar"
                      data-active={e.id === activeId}
                      data-ongoing={ongoing}
                      aria-pressed={e.id === activeId}
                      aria-label={`${e.title}, ${e.org}, ${e.dates}`}
                      title={`${e.org} · ${e.dates}`}
                      onClick={() => select(e.id, false)}
                      style={{
                        left: `calc(${at(e.from)} - var(--tl-logo-space))`,
                        width: `calc(${at(e.to ?? AXIS_TO)} - ${at(e.from)} + var(--tl-logo-space))`,
                        top: `calc(${e.row} * var(--tl-row))`,
                        '--bar': e.color,
                      } as React.CSSProperties}
                    >
                      <Logo entry={e} size="xs" />
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="ls-tl-axis" aria-hidden="true">
            <span className="ls-tl-lane-label" />
            <div className="ls-tl-years">
              {YEARS.map((y) => (
                <span key={y} style={{ left: at(y) }}>
                  {y}
                </span>
              ))}
              <span className="ls-tl-now" style={{ left: '100%' }}>
                Now
              </span>
            </div>
          </div>
        </div>

        <div className="ls-split is-top ls-full ls-xp-split">
          {/* the list, grouped */}
          <div className="ls-col ls-rise">
            {GROUPS.map((g) => (
              <div key={g.kind} className="ls-xp-group">
                <p className="ls-label">{g.label}</p>
                <ul className="ls-xp-list">
                  {ENTRIES.filter((e) => e.kind === g.kind).map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        className="ls-xp-row"
                        data-active={e.id === activeId}
                        aria-pressed={e.id === activeId}
                        onClick={() => select(e.id, true)}
                      >
                        <Logo entry={e} size="sm" />
                        <span className="ls-xp-row-text">
                          <span className="ls-xp-row-title">{e.title}</span>
                          <span className="ls-xp-row-org">{e.org}</span>
                        </span>
                        <span className="ls-xp-row-dates">{e.dates}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* the card: every entry sits in the same cell, so the card keeps one height as they swap */}
          <div ref={cardRef} className="ls-aside ls-stack-card ls-xp-card ls-rise">
            <motion.div
              ref={cellRef}
              className="ls-xp-cell"
              aria-live="polite"
              initial={false}
              animate={{ height: cellH ?? 'auto' }}
              transition={reduce ? { duration: 0 } : { duration: 0.5, ease: EASE }}
            >
              {ENTRIES.map((e, i) => {
                const on = e.id === activeId
                const kindIndex = ENTRIES.filter((x) => x.kind === e.kind).indexOf(e)
                const kindCount = ENTRIES.filter((x) => x.kind === e.kind).length
                return (
                  <motion.article
                    key={e.id}
                    className="ls-stack-item"
                    data-on={on}
                    aria-hidden={!on}
                    initial={false}
                    animate={{ opacity: on ? 1 : 0, y: on ? 0 : i < activeIndex ? -24 : 24 }}
                    transition={reduce ? { duration: 0 } : { duration: 0.5, ease: EASE }}
                    style={{ pointerEvents: on ? 'auto' : 'none' }}
                  >
                    <div className="ls-stack-top">
                      <Logo entry={e} size="lg" />
                      <p className="ls-label ls-count">
                        {e.kind === 'work' ? 'Experience' : 'Education'} · <b>{pad(kindIndex + 1)}</b> / {pad(kindCount)}
                      </p>
                    </div>
                    <h3 className="ls-title ls-title-sm">
                      {e.title}
                      <span className="ls-title-soft">{e.org}</span>
                    </h3>
                    <p className="ls-dates">
                      {e.dates}
                      {e.place ? ` · ${e.place}` : ''}
                    </p>
                    <p className="ls-text">{e.text}</p>
                    {e.topics && (
                      <>
                        <p className="ls-label">The program covered</p>
                        <ul className="ls-chips">
                          {e.topics.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {e.href && (
                      <Link href={e.href} className="ls-link" tabIndex={on ? undefined : -1}>
                        View case study
                        <ArrowUpRight size={13} weight="bold" aria-hidden />
                      </Link>
                    )}
                    {e.certificate && (
                      <footer className="ls-cert-foot">
                        <dl className="ls-facts">
                          <div>
                            <dt className="ls-label">Certificate</dt>
                            <dd>{e.certificate}</dd>
                          </div>
                        </dl>
                        {e.viewable && (
                          <button type="button" className="ls-btn" onClick={onViewCertificate} tabIndex={on ? undefined : -1}>
                            View certificate
                            <Eye size={15} weight="bold" aria-hidden />
                          </button>
                        )}
                      </footer>
                    )}
                  </motion.article>
                )
              })}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ExperienceEducationSection() {
  const [showCertificate, setShowCertificate] = useState(false)

  useEffect(() => {
    if (!showCertificate) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowCertificate(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    stopSmoothScroll()
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      startSmoothScroll()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showCertificate])

  return (
    <section className={`ls ${inter.className} bg-transparent relative`}>
      <Journey onViewCertificate={() => setShowCertificate(true)} />

      {showCertificate ? (
        <div
          className="project-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Chas Academy certificate preview"
          onClick={() => setShowCertificate(false)}
        >
          <div
            className="project-lightbox-frame relative w-[min(92vw,900px)] h-[90vh] bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowCertificate(false)}
              aria-label="Close certificate preview"
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-gray-900/80 text-white hover:bg-gray-900 transition-colors"
            >
              ✕
            </button>
            <iframe
              src="/Portfolio Assets/Certifications/examensbevis-chas-academy-samuel-oldmark-189997-4507.pdf"
              title="Chas Academy certificate"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}

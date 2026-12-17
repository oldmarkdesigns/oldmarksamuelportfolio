'use client'

import Image from 'next/image'
import { Inter } from 'next/font/google'
import TechStackLedger from '@/components/TechStackLedger'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import './LandingStack.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

/** About me: the intro on the left with the portrait on the right, then the background story on the
    left, then the tech stack. */
export default function AboutSection() {
  const { ref: stageRef, isVisible: stageIn } = useScrollAnimation({ threshold: 0.2, triggerOnce: true })
  const { ref: storyRef, isVisible: storyIn } = useScrollAnimation({ threshold: 0.15, triggerOnce: true })

  return (
    <section id="about" className={`ls ${inter.className} bg-transparent relative`}>
      <div className="ls-block">
        <div ref={stageRef} className="ls-split" data-in={stageIn}>
          <div className="ls-col">
            <h2 className="ls-label ls-rise">About me</h2>
            <h3 className="ls-title ls-rise">
              I design calm, <span className="whitespace-nowrap">high-trust</span> experiences
              <span className="ls-title-soft">for complex products.</span>
            </h3>
            <p className="ls-lead is-soft ls-rise">
              I focus on turning high-stakes product complexity into clear decisions, clear interfaces, and shipped outcomes.
            </p>
          </div>
          <figure className="ls-aside ls-photo ls-rise">
            <div className="ls-photo-crop">
              <Image
                src="/Portfolio Assets/ProfilePicLarge-2026.png"
                alt="Samuel Oldmark"
                fill
                sizes="(min-width: 900px) 416px, 90vw"
              />
            </div>
            <figcaption className="ls-label ls-caption">
              <span>Product Designer</span>
              <i aria-hidden="true" />
              <span>Stockholm, Sweden</span>
            </figcaption>
          </figure>
        </div>
      </div>

      <div className="ls-block">
        <div ref={storyRef} data-in={storyIn}>
          <div className="ls-col">
            <p className="ls-label ls-rise">Background</p>
            <p className="ls-lead ls-rise">
              I&apos;m Samuel Oldmark, a product designer based in Stockholm focused on digital
              products where trust, clarity, and usability directly impact business results. I
              design end-to-end experiences across web and mobile, from problem framing and user
              flows to interface design and shipped implementation.
            </p>
            <p className="ls-text ls-rise">
              I currently run my own agency, Oldmark Studio, where I work with multiple clients
              across different sectors. My work spans UX and UI design, design systems, websites,
              digital products, frontend development, and AI-assisted solutions. Working across
              varied projects has made me comfortable taking broad ownership, adapting quickly,
              and turning early ideas into polished, working experiences.
            </p>
            <p className="ls-text ls-rise">
              I&apos;m currently looking for a role as a product designer or a design engineer,
              where I can lead meaningful product work, raise design quality, and help a strong
              team ship better outcomes, from the first sketch all the way to production code.
            </p>
          </div>
        </div>
      </div>

      <TechStackLedger />
    </section>
  )
}

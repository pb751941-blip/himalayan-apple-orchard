import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, MapPin } from 'lucide-react'
import { store, scenes, TOTAL } from '../lib/store'
import { gsap, ScrollTrigger, scrollTo, prefersReduced } from '../lib/scroll'
import { StaticLandscape } from '../components/StaticLandscape'
import { SplitWords } from '../components/SplitWords'

const Experience = lazy(() => import('../three/Experience'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}
function detectQuality() {
  const forced = new URLSearchParams(location.search).get('q')
  if (forced === 'high' || forced === 'low') return forced
  const small = window.matchMedia('(max-width: 768px)').matches
  const cores = navigator.hardwareConcurrency || 8
  const mem = navigator.deviceMemory || 8
  return small || cores <= 4 || mem <= 4 ? 'low' : 'high'
}

export default function Journey() {
  const wrap = useRef(null)
  const firstPanel = useRef(null)
  const [webgl] = useState(() => hasWebGL())
  const [quality] = useState(() => detectQuality())
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [scene, setScene] = useState(0)

  useEffect(() => {
    store.quality = quality
    store.reduced = prefersReduced()
    if (store.instant) window.__orchard = store
    const onMove = (e) => {
      store.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      store.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [quality])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      let last = -1
      ScrollTrigger.create({
        trigger: wrap.current,
        start: 'top top',
        end: () => '+=' + firstPanel.current.offsetHeight * TOTAL,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          store.p = self.progress * TOTAL
          const idx = Math.min(TOTAL, Math.floor(store.p + 0.35))
          if (idx !== last) { last = idx; setScene(idx) }
        },
      })
      ScrollTrigger.create({
        trigger: wrap.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => setActive(self.isActive),
      })
      const reduced = prefersReduced()
      const chapters = gsap.utils.toArray('[data-chapter]')
      gsap.utils.toArray('[data-scene-card]').forEach((card, i) => {
        const words = card.querySelectorAll('.word > span')
        const rest = card.querySelectorAll('[data-fade]')
        const tl = gsap.timeline({
          scrollTrigger: { trigger: chapters[i], start: 'top top', end: 'bottom top', scrub: reduced ? true : 0.5 },
        })
        if (reduced) {
          tl.fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }).to(card, { autoAlpha: 1, duration: i === 6 ? 0.5 : 0.75 }).to(card, { autoAlpha: 0, duration: 0.1 })
          if (i === 6) tl.to({}, { duration: 0.3 })
          return
        }
        tl.fromTo(card, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out' })
          .fromTo(words, { yPercent: 110 }, { yPercent: 0, stagger: 0.01, duration: 0.1, ease: 'power3.out' }, '<0.01')
          .fromTo(rest, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.08 }, '<0.04')
          .to(card, { autoAlpha: 1, duration: i === 6 ? 0.42 : 0.62 })
          .to(card, { autoAlpha: 0, y: -40, duration: 0.12, ease: 'power2.in' })
        if (i === 6) tl.to({}, { duration: 0.3 })
      })
      if (!reduced) {
        gsap.from('[data-hero] .word > span', { yPercent: 115, duration: 1.3, ease: 'power4.out', stagger: 0.06, delay: 0.25 })
        gsap.from('[data-hero] [data-fade]', { autoAlpha: 0, y: 24, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.8 })
        gsap.to('[data-hero]', {
          autoAlpha: 0, y: -80, ease: 'none',
          scrollTrigger: { trigger: firstPanel.current, start: 'top top', end: '55% top', scrub: true },
        })
        gsap.fromTo('[data-final] > *', { autoAlpha: 0, y: 40 }, {
          autoAlpha: 1, y: 0, stagger: 0.1, ease: 'power3.out',
          scrollTrigger: { trigger: '[data-final-wrap]', start: 'top 18%', end: 'top top', scrub: 0.6 },
        })
      }
    }, wrap)
    return () => ctx.revert()
  }, [])

  const goScene = (i) => {
    const panel = firstPanel.current
    const top = wrap.current.getBoundingClientRect().top + window.scrollY
    scrollTo(top + panel.offsetHeight * (i + 1) + panel.offsetHeight * 0.45)
  }

  return (
    <section id="journey" ref={wrap} className="relative bg-forest-deep" aria-label="The journey of an apple, from planting to your door">
      {/* Sticky 3D stage */}
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <div aria-hidden="true">
        <StaticLandscape className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-0' : 'opacity-100'}`} />
        {webgl && (
          <div className={`absolute inset-0 transition-opacity duration-[1400ms] ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <Suspense fallback={null}>
              <Experience active={active} quality={quality} onReady={() => setReady(true)} />
            </Suspense>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_100%_at_50%_45%,transparent_60%,rgba(10,22,14,.38)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-forest-deep/55 to-transparent" />
        </div>
        {/* Chapter text, layered over the 3D stage */}
        <div className="pointer-events-none absolute inset-0 z-10">
          {scenes.map((sc, i) => {
            const right = i % 2 === 1
            return (
              <article
                key={sc.id}
                data-scene-card
                aria-labelledby={`h-${sc.id}`}
                className={`invisible absolute inset-x-4 bottom-5 max-w-[460px] rounded-[28px] bg-forest-deep/55 p-6 text-cream opacity-0 shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)] ring-1 ring-white/10 backdrop-blur-md sm:inset-x-auto sm:left-[max(5vw,20px)] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:p-8 ${right ? 'md:left-auto md:right-[max(8vw,72px)]' : ''}`}
              >
                <p data-fade className="eyebrow mb-4 flex items-center gap-3 text-[#f3c9a8]">
                  <span className="h-px w-8 bg-[#f3c9a8]/70" aria-hidden="true" />{sc.season}
                </p>
                <h2 id={`h-${sc.id}`} className="text-[clamp(28px,3.6vw,46px)] font-light leading-[1.04] tracking-[-0.015em]">
                  <SplitWords text={sc.title} />
                </h2>
                <p data-fade className="mt-4 text-[16px] leading-relaxed text-cream/85">{sc.body}</p>
                {i === 6 && (
                  <a data-fade href="#order" className="btn btn-primary pointer-events-auto mt-6">Bring Home Fresh Himalayan Apples</a>
                )}
              </article>
            )
          })}
        </div>
        {webgl && !ready && (
          <div className="absolute bottom-6 right-6 flex items-center gap-3 rounded-full bg-forest-deep/60 px-4 py-2 text-sm text-cream backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-apple" /> Preparing the orchard…
          </div>
        )}
      </div>

      {/* Season rail */}
      <nav
        aria-label="Story chapters"
        className={`pointer-events-none fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity duration-500 md:block ${scene >= 1 && scene <= 7 && active ? 'opacity-100' : 'opacity-0'}`}
      >
        <ol className="flex flex-col gap-3">
          {scenes.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => goScene(i)}
                tabIndex={scene >= 1 && scene <= 7 ? 0 : -1}
                className="group pointer-events-auto flex items-center justify-end gap-3 py-1 text-right"
                aria-current={scene === i + 1 ? 'step' : undefined}
              >
                <span className={`text-[12px] font-semibold tracking-wide text-cream transition-all duration-300 ${scene === i + 1 ? 'opacity-100' : 'opacity-0 group-hover:opacity-80'}`}>
                  {s.season}
                </span>
                <span className={`block h-2 rounded-full transition-all duration-500 ${scene === i + 1 ? 'w-7 bg-apple' : 'w-2 bg-cream/60 group-hover:bg-cream'}`} />
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Scrolling content over the stage */}
      <div className="relative z-10 -mt-[100svh]">
        {/* HERO */}
        <div ref={firstPanel} className="relative h-[130svh]">
          <header data-hero className="flex h-svh flex-col justify-end px-[max(5vw,20px)] pb-[max(14svh,96px)] text-cream md:pb-[16svh]">
            <p data-fade className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-forest-deep/40 px-3.5 py-1.5 text-[13px] font-medium backdrop-blur">
              <MapPin size={14} aria-hidden="true" /> Siyal · Manali · Himachal Pradesh
            </p>
            <h1 className="max-w-[15ch] text-[clamp(44px,7.2vw,104px)] font-light leading-[0.98] tracking-[-0.02em] [text-shadow:0_2px_30px_rgba(0,0,0,.25)]">
              <SplitWords text="Nature's Finest Apples," />{' '}
              <em className="font-normal italic text-[#ffd9c8]"><SplitWords text="Grown with Love." /></em>
            </h1>
            <p data-fade className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-cream/90 md:text-lg">
              Straight from our family orchard in the beautiful Himalayas of Manali to your home.
            </p>
            <div data-fade className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn btn-light" onClick={() => goScene(0)}>Explore Our Orchard</button>
              <a href="#order" className="btn btn-primary">Order Fresh Apples</a>
            </div>
          </header>
          <div data-fade className="absolute bottom-[6svh] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-cream/80 md:flex" aria-hidden="true">
            <span className="text-[11px] font-semibold uppercase tracking-[0.25em]">Scroll to begin the journey</span>
            <span className="relative block h-12 w-px overflow-hidden bg-cream/25">
              <span className="scroll-cue absolute inset-x-0 top-0 block h-1/2 bg-cream" />
            </span>
          </div>
        </div>

        {/* SCENES — spacers that give each chapter its scroll length */}
        {scenes.map((sc) => (
          <div key={sc.id} id={`chapter-${sc.id}`} data-chapter className="h-[130svh]" />
        ))}

        {/* FINAL CTA */}
        <div data-final-wrap className="relative flex h-svh items-center justify-center px-6 text-center text-cream">
          <div data-final className="flex max-w-3xl flex-col items-center">
            <p className="eyebrow mb-5 text-[#f3c9a8]">From our orchard to your home</p>
            <h2 className="text-[clamp(40px,6vw,84px)] font-light leading-[1] tracking-[-0.02em] [text-shadow:0_2px_30px_rgba(0,0,0,.3)]">
              Bring Home Fresh <em className="italic text-[#ffd9c8]">Himalayan</em> Apples
            </h2>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <a href="#order" className="btn btn-primary">Order Fresh Apples</a>
              <a href="#apples" className="btn btn-ghost">See our apples <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

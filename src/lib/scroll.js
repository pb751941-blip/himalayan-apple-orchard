import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis = null

export function initSmoothScroll() {
  if (prefersReduced() || lenis) return lenis
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis && lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

/** Smoothly scroll to an element, selector or y position */
export function scrollTo(target, opts = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (lenis) {
    lenis.scrollTo(el ?? target, { duration: 1.6, ...opts })
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: prefersReduced() ? 'auto' : 'smooth' })
  } else if (el) {
    el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' })
  }
}

export { gsap, ScrollTrigger }

import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReduced } from '../lib/scroll'

/** Fades/slides children in when scrolled into view. */
export function Reveal({ as: Tag = 'div', children, className = '', delay = 0, y = 40, ...rest }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (prefersReduced()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { autoAlpha: 0, y },
        { autoAlpha: 1, y: 0, duration: 1.1, delay, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } },
      )
    }, ref)
    return () => ctx.revert()
  }, [delay, y])
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  )
}

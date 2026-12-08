import { useEffect, useLayoutEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { displayName, business } from '../config'
import { ScrollTrigger } from '../lib/scroll'

const links = [
  ['#journey', 'The journey'],
  ['#apples', 'Our apples'],
  ['#why', 'Why us'],
  ['#farmer', 'Our farmer'],
  ['#location', 'Location'],
]

export function Logo({ light }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 20c-6-6-24-4-24 14 0 16 12 26 24 24 12 2 24-8 24-24 0-18-18-20-24-14z" fill="#b3141c" />
        <path d="M32 20c0-6 2-10 6-12" stroke={light ? '#f5efe2' : '#4a3020'} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M37 13c6-6 14-4 16 0-6 4-12 4-16 0z" fill="#3f8a45" />
      </svg>
      <span className={`font-display text-[19px] leading-none tracking-[-0.01em] ${business.name ? '' : 'italic opacity-90'}`}>{displayName()}</span>
    </span>
  )
}

export function Nav() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    const st = ScrollTrigger.create({
      trigger: '#journey',
      start: 'bottom 72px',
      onEnter: () => setSolid(true),
      onLeaveBack: () => setSolid(false),
    })
    return () => st.kill()
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const tone = solid ? 'text-forest' : 'text-cream'
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid ? 'bg-paper/90 shadow-[0_1px_0_rgba(31,58,42,.08)] backdrop-blur-md' : 'bg-gradient-to-b from-forest-deep/50 to-transparent'}`}
    >
      <div className={`mx-auto flex h-[68px] max-w-[1320px] items-center gap-6 px-[max(4vw,20px)] ${tone}`}>
        <a href="#top" className="mr-auto rounded-lg" aria-label={`${displayName()} — back to top`}>
          <Logo light={!solid} />
        </a>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="rounded-full px-3.5 py-2 text-[14.5px] font-medium opacity-90 transition hover:bg-current/10 hover:opacity-100">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#order" className={`btn hidden min-h-11 sm:inline-flex ${solid ? 'btn-primary' : 'btn-light'}`}>Order apples</a>
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(true)}
        >
          <Menu size={24} />
        </button>
      </div>

      <div
        id="mobile-menu"
        className={`fixed inset-0 z-50 flex flex-col bg-forest-deep px-6 pb-10 pt-4 text-cream transition-all duration-500 lg:hidden ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="flex h-[52px] items-center justify-between">
          <Logo light />
          <button type="button" className="grid h-11 w-11 place-items-center rounded-full" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X size={26} />
          </button>
        </div>
        <ul className="mt-10 flex flex-col gap-2">
          {links.map(([href, label]) => (
            <li key={href}>
              <a href={href} onClick={() => setOpen(false)} className="block py-2 font-display text-[34px] font-light">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#order" onClick={() => setOpen(false)} className="btn btn-primary mt-auto">Order fresh apples</a>
      </div>
    </header>
  )
}

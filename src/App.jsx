import { useEffect } from 'react'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import Journey from './sections/Journey'
import Apples from './sections/Apples'
import { Why, About, Location } from './sections/Story'
import Order from './sections/Order'
import { initSmoothScroll, scrollTo, ScrollTrigger } from './lib/scroll'

export default function App() {
  useEffect(() => {
    initSmoothScroll()
    // smooth in-page anchors
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]')
      if (!a || e.defaultPrevented) return
      const id = a.getAttribute('href')
      if (id === '#top') { e.preventDefault(); scrollTo(0); return }
      const el = id.length > 1 && document.querySelector(id)
      if (el) {
        e.preventDefault()
        scrollTo(el)
        history.replaceState(null, '', id)
      }
    }
    document.addEventListener('click', onClick)
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => { document.removeEventListener('click', onClick); window.removeEventListener('load', onLoad) }
  }, [])

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-full bg-cream px-4 py-2 text-forest focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <div id="top" />
      <Nav />
      <main id="main">
        <Journey />
        <Apples />
        <Why />
        <About />
        <Location />
        <Order />
      </main>
      <Footer />
    </>
  )
}

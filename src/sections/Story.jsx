import { TreeDeciduous, Apple, ScanSearch, Truck, MapPin, Navigation, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { Reveal } from '../components/Reveal'
import { business, displayName, fullAddress } from '../config'

const reasons = [
  { icon: TreeDeciduous, title: 'Our Own Orchard', text: 'Apples grown by us, on our own trees in Siyal, Manali.', img: 'img/why-tree.webp', alt: 'A young apple tree growing in the orchard with mountains behind' },
  { icon: Apple, title: 'Fresh Harvest', text: 'Harvested with care, by hand, when each apple is ready.', img: 'img/why-harvest.webp', alt: 'Close-up of ripe red apples among green leaves' },
  { icon: ScanSearch, title: 'Quality Selection', text: 'Carefully selected apples, checked one by one before packing.', img: 'img/why-packing.webp', alt: 'Apples being sorted on a wooden table and packed into cardboard boxes' },
  { icon: Truck, title: 'Direct Delivery', text: 'Sent from our orchard straight to your home.', img: 'img/why-truck.webp', alt: 'A small truck loaded with apple boxes on a mountain road' },
]

export function Why() {
  return (
    <section id="why" className="relative overflow-hidden bg-forest px-[max(5vw,20px)] py-[clamp(80px,11vw,150px)] text-cream" aria-labelledby="why-title">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="max-w-3xl">
          <p className="eyebrow mb-4 text-[#f3c9a8]">Why choose our orchard</p>
          <h2 id="why-title" className="text-[clamp(36px,4.6vw,64px)] font-light leading-[1.02] tracking-[-0.02em]">
            Four promises we keep <em className="italic text-[#ffd9c8]">every season.</em>
          </h2>
        </Reveal>
        <ol className="mt-16 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map((r, i) => {
            const Icon = r.icon
            return (
              <Reveal as="li" key={r.title} delay={i * 0.1} className="group">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[22px] bg-forest-deep">
                  <img src={r.img} alt={r.alt} loading="lazy" decoding="async" width="600" height="800" className="h-full w-full object-cover transition duration-[1400ms] ease-out group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-4 grid h-12 w-12 place-items-center rounded-full bg-cream text-forest transition duration-500 group-hover:-translate-y-1 group-hover:bg-apple group-hover:text-white">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                </div>
                <h3 className="mt-5 text-[24px] font-normal">{r.title}</h3>
                <p className="mt-1.5 max-w-[32ch] text-[16px] leading-relaxed text-cream/75">{r.text}</p>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

export function About() {
  return (
    <section id="farmer" className="relative bg-cream px-[max(5vw,20px)] py-[clamp(80px,11vw,150px)]" aria-labelledby="farmer-title">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 md:grid-cols-[1fr_1.05fr] md:gap-20">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[30px] bg-[#e6dcc6] shadow-[0_40px_80px_-40px_rgba(31,58,42,.55)]">
            <img src="img/farmer.webp" alt="Placeholder illustration of a farmer in a Himachali cap standing in an apple orchard" loading="lazy" decoding="async" width="900" height="1125" className="h-full w-full object-cover" />
          </div>
          <p className="mt-3 text-[13px] text-ink/50">Placeholder image — replace with a photo of your farmer and orchard (public/img/farmer.webp).</p>
          <div className="absolute -right-4 -top-5 hidden rotate-3 rounded-2xl bg-paper px-5 py-4 shadow-xl md:block">
            <p className="font-display text-[15px] italic text-bark">Grown in Siyal, Manali</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="eyebrow mb-4 text-apple">About our farmer</p>
          <h2 id="farmer-title" className="text-[clamp(36px,4.4vw,60px)] font-light leading-[1.03] tracking-[-0.02em] text-forest">
            More Than Just Apples. <em className="italic text-bark">A Farmer&rsquo;s Passion.</em>
          </h2>
          <p className="mt-7 max-w-[52ch] text-[18px] leading-[1.7] text-ink/75">
            Behind every apple is a story of patience, hard work, and care. From nurturing every tree to carefully packing every harvest, we take pride in bringing the goodness of our orchard directly to your family.
          </p>
          <div className="mt-10 grid max-w-[520px] grid-cols-3 gap-px overflow-hidden rounded-2xl bg-bark/15 text-center">
            {['Planted', 'Nurtured', 'Handpicked'].map((w) => (
              <div key={w} className="bg-cream px-3 py-5">
                <p className="font-display text-[22px] italic text-forest">{w}</p>
                <p className="mt-1 text-[13px] text-ink/55">by our family</p>
              </div>
            ))}
          </div>
          <p className="mt-8 font-display text-[20px] italic text-bark">— The family behind {displayName()}</p>
        </Reveal>
      </div>
    </section>
  )
}

export function Location() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullAddress())
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }
  const a = business.address
  return (
    <section id="location" className="relative isolate overflow-hidden bg-forest-deep" aria-labelledby="loc-title">
      <img src="img/valley.webp" alt="Wide view of the orchard valley in Manali with snow-capped Himalayan peaks" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-deep/85 via-forest-deep/45 to-transparent" />
      <div className="mx-auto flex min-h-[86svh] max-w-[1240px] items-center px-[max(5vw,20px)] py-24">
        <Reveal className="max-w-[520px] text-cream">
          <p className="eyebrow mb-4 text-[#f3c9a8]">Our orchard in Manali</p>
          <h2 id="loc-title" className="text-[clamp(36px,4.6vw,64px)] font-light leading-[1.02] tracking-[-0.02em]">
            Where the valley <em className="italic text-[#ffd9c8]">meets the mountains.</em>
          </h2>
          <address className="mt-8 flex gap-3 not-italic text-[17px] leading-relaxed text-cream/90">
            <MapPin className="mt-1 shrink-0 text-[#f3c9a8]" size={20} aria-hidden="true" />
            <span>
              {a.line}<br />{a.locality}, {a.region} {a.postalCode}<br />{a.country}
            </span>
          </address>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light">
              <Navigation size={17} aria-hidden="true" /> Find Our Orchard
            </a>
            <button type="button" onClick={copy} className="btn btn-ghost">
              {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
              {copied ? 'Address copied' : 'Copy address'}
            </button>
          </div>
          <p className="mt-4 text-[13px] text-cream/60">Opens Google Maps in a new tab.</p>
        </Reveal>
      </div>
    </section>
  )
}

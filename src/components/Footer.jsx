import { MapPin, MessageCircle } from 'lucide-react'

const Instagram = ({ size = 17, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
  </svg>
)
import { business, displayName } from '../config'
import { Logo } from './Nav'

export function Footer() {
  const a = business.address
  const wa = business.whatsappNumber.replace(/\D/g, '')
  return (
    <footer className="relative bg-forest-deep px-[max(5vw,20px)] pb-10 pt-20 text-cream/80" aria-labelledby="footer-tagline">
      <div className="mx-auto max-w-[1240px]">
        <p id="footer-tagline" className="max-w-[18ch] font-display text-[clamp(38px,5.4vw,76px)] font-light leading-[1] tracking-[-0.02em] text-cream">
          Naturally Grown. <em className="italic text-[#ffd9c8]">Lovingly Delivered.</em>
        </p>
        <div className="mt-16 grid gap-12 border-t border-cream/15 pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="text-cream">
            <Logo light />
            <p className="mt-4 max-w-[38ch] text-[15px] leading-relaxed text-cream/70">{business.shortDescription}</p>
          </div>
          <div>
            <h3 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-[#f3c9a8]">Visit</h3>
            <p className="flex gap-2.5 text-[15px] leading-relaxed">
              <MapPin size={17} className="mt-1 shrink-0" aria-hidden="true" />
              <span>{a.line}<br />{a.locality}, {a.region}<br />{a.postalCode}</span>
            </p>
          </div>
          <nav aria-label="Footer">
            <h3 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-[#f3c9a8]">Explore</h3>
            <ul className="space-y-2 text-[15px]">
              {[['#journey', 'The journey'], ['#apples', 'Our apples'], ['#why', 'Why us'], ['#farmer', 'Our farmer'], ['#location', 'Location'], ['#order', 'Order']].map(([h, l]) => (
                <li key={h}><a className="rounded hover:text-cream hover:underline" href={h}>{l}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h3 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-[#f3c9a8]">Contact</h3>
            <ul className="space-y-3 text-[15px]">
              <li className="flex items-center gap-2.5">
                <MessageCircle size={17} aria-hidden="true" />
                {wa ? (
                  <a className="hover:text-cream hover:underline" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp +{wa}</a>
                ) : (
                  <span className="italic text-cream/55">WhatsApp number — add yours</span>
                )}
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram size={17} aria-hidden="true" />
                {business.instagramUrl ? (
                  <a className="hover:text-cream hover:underline" href={business.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>
                ) : (
                  <span className="italic text-cream/55">Instagram — add your link</span>
                )}
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-cream/10 pt-6 text-[13px] text-cream/50">
          <p>© {new Date().getFullYear()} {displayName()}. All rights reserved.</p>
          <p>Siyal, Manali · Himachal Pradesh · India</p>
        </div>
      </div>
    </footer>
  )
}

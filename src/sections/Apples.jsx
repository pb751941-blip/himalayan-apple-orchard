import { products } from '../config'
import { Reveal } from '../components/Reveal'
import { ArrowUpRight } from 'lucide-react'

export function selectProduct(id) {
  window.dispatchEvent(new CustomEvent('select-product', { detail: id }))
}

export default function Apples() {
  return (
    <section id="apples" className="relative bg-paper px-[max(5vw,20px)] py-[clamp(80px,11vw,150px)]" aria-labelledby="apples-title">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-end">
          <div>
            <p className="eyebrow mb-4 text-apple">Our apples</p>
            <h2 id="apples-title" className="text-[clamp(36px,4.6vw,64px)] font-light leading-[1.02] tracking-[-0.02em] text-forest">
              Picked from our trees, <em className="italic text-bark">packed for your table.</em>
            </h2>
          </div>
          <p className="max-w-[46ch] text-[17px] leading-relaxed text-ink/70 md:justify-self-end">
            Every box comes from our own orchard in Siyal. Choose what suits your family, then send us your order on WhatsApp.
          </p>
        </Reveal>

        <ul className="mt-16 grid gap-x-8 gap-y-16 md:grid-cols-3">
          {products.map((p, i) => (
            <Reveal as="li" key={p.id} delay={i * 0.12} className="group flex flex-col">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[26px] bg-[#efe6d4]">
                <img
                  src={p.image}
                  alt={p.imageAlt}
                  loading="lazy"
                  decoding="async"
                  width="800"
                  height="1000"
                  className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute left-4 top-4 rounded-full bg-paper/85 px-3 py-1 text-[12px] font-semibold text-forest backdrop-blur">
                  From our orchard
                </span>
              </div>
              <div className="mt-6 flex flex-1 flex-col">
                <h3 className="text-[28px] font-normal leading-tight text-forest">{p.name}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-ink/70">{p.description}</p>
                <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-bark/15 text-[14px]">
                  <div className="bg-paper px-4 py-3">
                    <dt className="text-ink/55">Price</dt>
                    <dd className={`mt-0.5 font-semibold ${p.price ? 'text-forest' : 'italic text-bark'}`}>{p.price || 'Price on request'}</dd>
                  </div>
                  <div className="bg-paper px-4 py-3">
                    <dt className="text-ink/55">Available</dt>
                    <dd className={`mt-0.5 font-semibold ${p.available ? 'text-forest' : 'italic text-bark'}`}>{p.available || 'Ask for availability'}</dd>
                  </div>
                </dl>
                <a href="#order" onClick={() => selectProduct(p.id)} className="btn btn-forest mt-6 w-full sm:w-fit">
                  Order Now <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </div>
            </Reveal>
          ))}
        </ul>
        <p className="mt-12 text-[13px] text-ink/50">Product photos are 3D renders for this site. Prices and availability appear here once the orchard adds them.</p>
      </div>
    </section>
  )
}

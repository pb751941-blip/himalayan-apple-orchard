import { useEffect, useMemo, useState } from 'react'
import { MessageCircle, Copy, Check, Info } from 'lucide-react'
import { business, products, quantityUnit, displayName } from '../config'
import { Reveal } from '../components/Reveal'

const empty = { name: '', phone: '', address: '', product: products[0]?.id ?? '', qty: '1', note: '' }

function buildMessage(f) {
  const p = products.find((x) => x.id === f.product)
  return [
    `Hello! I'd like to order apples from ${displayName()}.`,
    '',
    `Name: ${f.name.trim()}`,
    `Phone: ${f.phone.trim()}`,
    `Delivery address: ${f.address.trim()}`,
    `Product: ${p ? p.name : f.product}`,
    `Quantity: ${f.qty} ${quantityUnit}`,
    f.note.trim() ? `Message: ${f.note.trim()}` : null,
  ].filter((l) => l !== null).join('\n')
}

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Please enter your name.'
  if (f.phone.replace(/\D/g, '').length < 8) e.phone = 'Please enter a phone number we can reach you on.'
  if (f.address.trim().length < 8) e.address = 'Please enter your full delivery address.'
  if (!f.product) e.product = 'Please choose a product.'
  if (!(Number(f.qty) >= 1)) e.qty = 'Quantity must be at least 1.'
  return e
}

function Field({ id, label, children, hint, errors }) {
  return (
    <div>
      <label htmlFor={'f-' + id} className="label">{label}</label>
      {children}
      {hint && !errors[id] && <p className="mt-1.5 text-[13px] text-ink/50">{hint}</p>}
      {errors[id] && <p id={'e-' + id} className="mt-1.5 text-[13px] font-medium text-apple" role="alert">{errors[id]}</p>}
    </div>
  )
}

export default function Order() {
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null) // 'opened' | 'copied' | 'nonumber'
  const number = business.whatsappNumber.replace(/\D/g, '')
  const message = useMemo(() => buildMessage(f), [f])
  const href = number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : undefined

  useEffect(() => {
    const on = (e) => setF((x) => ({ ...x, product: e.detail }))
    window.addEventListener('select-product', on)
    return () => window.removeEventListener('select-product', on)
  }, [])

  const set = (k) => (e) => {
    setF((x) => ({ ...x, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
    setStatus(null)
  }

  const check = () => {
    const e = validate(f)
    setErrors(e)
    const first = Object.keys(e)[0]
    if (first) document.getElementById('f-' + first)?.focus()
    return !first
  }

  const onWhatsApp = (ev) => {
    if (!check()) { ev.preventDefault(); return }
    if (!number) { ev.preventDefault(); setStatus('nonumber'); return }
    setStatus('opened')
  }

  const copy = async () => {
    if (!check()) return
    try {
      await navigator.clipboard.writeText(message)
      setStatus('copied')
    } catch {
      setStatus('nonumber')
    }
  }

  const aria = (id) => ({ id: 'f-' + id, 'aria-invalid': !!errors[id], 'aria-describedby': errors[id] ? 'e-' + id : undefined })

  return (
    <section id="order" className="relative bg-paper px-[max(5vw,20px)] py-[clamp(80px,11vw,150px)]" aria-labelledby="order-title">
      <div className="mx-auto grid max-w-[1240px] gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow mb-4 text-apple">Order</p>
          <h2 id="order-title" className="text-[clamp(36px,4.6vw,64px)] font-light leading-[1.02] tracking-[-0.02em] text-forest">
            Fresh Apples Are Just <em className="italic text-bark">One Message Away.</em>
          </h2>
          <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-ink/70">
            Fill in your details and we&rsquo;ll prepare a WhatsApp message for you. Your order is placed once you send it to us on WhatsApp, and we&rsquo;ll reply to confirm price and delivery.
          </p>
          <ol className="mt-10 space-y-5 text-[15px] text-ink/75">
            {['Tell us what you’d like', 'Send the prepared message on WhatsApp', 'We confirm the details with you'].map((s, i) => (
              <li key={s} className="flex items-center gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest font-display text-[16px] text-cream">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal delay={0.1}>
          <form noValidate onSubmit={(e) => e.preventDefault()} className="rounded-[28px] bg-cream p-6 ring-1 ring-bark/10 sm:p-9" aria-label="Apple order form">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field errors={errors} id="name" label="Your name">
                <input {...aria('name')} className="field" autoComplete="name" value={f.name} onChange={set('name')} />
              </Field>
              <Field errors={errors} id="phone" label="Phone number">
                <input {...aria('phone')} className="field" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} placeholder="+91" />
              </Field>
            </div>
            <div className="mt-5">
              <Field errors={errors} id="address" label="Delivery address">
                <textarea {...aria('address')} className="field min-h-[96px] resize-y" autoComplete="street-address" value={f.address} onChange={set('address')} placeholder="House, street, city, PIN code" />
              </Field>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-[1.6fr_1fr]">
              <Field errors={errors} id="product" label="Product">
                <select {...aria('product')} className="field appearance-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%228%22%3E%3Cpath%20d=%22M1%201l5%205%205-5%22%20stroke=%22%231f3a2a%22%20stroke-width=%221.6%22%20fill=%22none%22/%3E%3C/svg%3E')] bg-[right_16px_center] bg-no-repeat pr-10" value={f.product} onChange={set('product')}>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field errors={errors} id="qty" label={`Quantity (${quantityUnit})`}>
                <input {...aria('qty')} className="field" type="number" min="1" step="1" inputMode="numeric" value={f.qty} onChange={set('qty')} />
              </Field>
            </div>
            <div className="mt-5">
              <Field errors={errors} id="note" label="Additional message (optional)">
                <textarea {...aria('note')} className="field min-h-[84px] resize-y" value={f.note} onChange={set('note')} placeholder="Preferred delivery date, gift note, questions…" />
              </Field>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={href ?? '#order'}
                target={number ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={onWhatsApp}
                className="btn min-h-13 bg-[#1f8a4c] px-7 text-white shadow-[0_12px_30px_-12px_rgba(31,138,76,.8)] hover:bg-[#18733f]"
              >
                <MessageCircle size={19} aria-hidden="true" /> Order on WhatsApp
              </a>
              <button type="button" onClick={copy} className="btn text-forest ring-1 ring-forest/25 hover:bg-forest/5">
                {status === 'copied' ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                {status === 'copied' ? 'Message copied' : 'Copy order message'}
              </button>
            </div>

            <div aria-live="polite" className="mt-5 min-h-[1px]">
              {status === 'opened' && (
                <p className="flex gap-2 rounded-xl bg-[#e4f2e8] px-4 py-3 text-[14px] text-[#1b5e36]">
                  <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  WhatsApp should now be open with your order message. Press send there to place your order.
                </p>
              )}
              {status === 'copied' && (
                <p className="flex gap-2 rounded-xl bg-[#e4f2e8] px-4 py-3 text-[14px] text-[#1b5e36]">
                  <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Your order message is copied. Paste it into a WhatsApp chat with us to place your order.
                </p>
              )}
              {status === 'nonumber' && (
                <p className="flex gap-2 rounded-xl bg-[#fbeee0] px-4 py-3 text-[14px] text-bark">
                  <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  The orchard&rsquo;s WhatsApp number hasn&rsquo;t been added to this site yet, so the message can&rsquo;t be sent from here. Use &ldquo;Copy order message&rdquo; to keep it ready.
                </p>
              )}
            </div>
            {!number && (
              <p className="mt-4 border-t border-bark/10 pt-4 text-[12.5px] text-ink/45">
                Site owner: add your WhatsApp number as <code className="rounded bg-bark/10 px-1">whatsappNumber</code> in <code className="rounded bg-bark/10 px-1">src/config.js</code> to turn on one-tap WhatsApp ordering.
              </p>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  )
}

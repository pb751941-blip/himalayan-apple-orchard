import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { business, fullAddress } from './config'

// LocalBusiness structured data — only verified details from config are included.
if (business.name) {
  const a = business.address
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    description: business.shortDescription,
    address: {
      '@type': 'PostalAddress',
      streetAddress: a.line,
      addressLocality: a.locality,
      addressRegion: a.region,
      postalCode: a.postalCode,
      addressCountry: a.countryCode,
    },
    hasMap: business.mapsUrl,
  }
  if (business.siteUrl) data.url = business.siteUrl
  if (business.whatsappNumber) data.telephone = '+' + business.whatsappNumber.replace(/\D/g, '')
  if (business.instagramUrl) data.sameAs = [business.instagramUrl]
  const s = document.createElement('script')
  s.type = 'application/ld+json'
  s.textContent = JSON.stringify(data)
  document.head.appendChild(s)
  document.title = `${business.name} | Fresh Himalayan Apples from Manali`
}
void fullAddress

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

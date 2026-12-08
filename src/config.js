/**
 * ─────────────────────────────────────────────────────────────
 *  BUSINESS SETTINGS — edit this file to make the site yours.
 * ─────────────────────────────────────────────────────────────
 *  Anything left as an empty string ('') or null is treated as
 *  "not set yet": the site shows a clearly marked placeholder and
 *  never invents a value.
 */
export const business = {
  // Your orchard's name, e.g. 'Sharma Family Orchard'
  name: '',
  // Shown wherever the name is missing
  namePlaceholder: 'Your Orchard Name',

  shortDescription:
    'A family-owned apple orchard in Siyal, Manali. We grow, pick and pack our own apples and send them straight from the orchard to your home.',

  address: {
    line: '65VQ+7MF, Siyal',
    locality: 'Manali',
    region: 'Himachal Pradesh',
    postalCode: '175131',
    country: 'India',
    countryCode: 'IN',
  },

  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=65VQ%2B7MF%2C%20Siyal%2C%20Manali%2C%20Himachal%20Pradesh%20175131',

  // WhatsApp number in international format, digits only, no + or spaces.
  // Example for an Indian number: '919876543210'
  whatsappNumber: '',

  // Full Instagram profile URL, e.g. 'https://instagram.com/yourorchard'
  instagramUrl: '',

  // Public URL of the live site (used for Open Graph / structured data)
  siteUrl: '',
}

/**
 * Products — replace the placeholders with your real details.
 * price / available: leave null until you set them; the site will
 * show "Price on request" / "Ask for availability".
 */
export const products = [
  {
    id: 'fresh-himalayan',
    name: 'Fresh Himalayan Apples',
    description: 'Crisp apples picked from our trees in Siyal, packed within days of harvest.',
    image: 'img/apple-single.webp',
    imageAlt: 'A single ripe red apple with a green leaf on its stem',
    price: null, // e.g. '₹ 1,200 / 10 kg box'
    available: null, // e.g. '40 boxes this week'
  },
  {
    id: 'premium-grade',
    name: 'Premium Grade Apples',
    description: 'Our hand-selected best: large, evenly coloured apples chosen one by one.',
    image: 'img/apple-row.webp',
    imageAlt: 'Rows of glossy red apples laid out on a wooden sorting table',
    price: null,
    available: null,
  },
  {
    id: 'family-harvest',
    name: 'Family Orchard Harvest',
    description: 'A generous mixed box straight from the season’s picking, for the whole family.',
    image: 'img/apple-basket.webp',
    imageAlt: 'A woven basket filled with freshly picked red apples',
    price: null,
    available: null,
  },
]

// Unit shown next to the quantity field in the order form
export const quantityUnit = 'boxes'

export const displayName = () => business.name || business.namePlaceholder
export const fullAddress = () => {
  const a = business.address
  return `${a.line}, ${a.locality}, ${a.region} ${a.postalCode}, ${a.country}`
}

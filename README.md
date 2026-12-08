# Himalayan Apple Orchard — 3D website

An immersive, scroll-driven 3D website for a family apple orchard in Siyal, Manali.
Visitors scroll through one continuous scene: planting → growing → blossom → fruit →
harvest → packing → delivery, followed by the product, about, location and WhatsApp
order sections.

Built with React 19, Vite, Three.js, React Three Fiber, Drei, GSAP + ScrollTrigger,
Lenis smooth scrolling, Tailwind CSS v4 and Lucide icons. Every 3D element (terrain,
Himalayan ridges, apple trees, apples, blossoms, the farmer, tools, baskets, boxes,
truck, road, forests) is generated procedurally in code — there are no external model
files to break.

## Run it

```bash
npm install
npm run dev       # local development
npm run build     # production build in /dist (static files, host anywhere)
npm run preview   # preview the production build
```

`dist/` is a plain static site — deploy it to Netlify, Vercel, Cloudflare Pages,
GitHub Pages, or any web host.

## Make it yours — `src/config.js`

Everything business-specific lives in one file. Empty values show a clearly marked
placeholder; nothing is invented.

| Setting | What it does |
| --- | --- |
| `business.name` | Your orchard's name (nav, footer, WhatsApp message, page title, structured data) |
| `business.whatsappNumber` | Digits only, with country code, e.g. `919876543210`. Turns on one-tap WhatsApp ordering with a pre-filled message |
| `business.instagramUrl` | Full Instagram profile URL |
| `business.siteUrl` | Your live URL (used in structured data) |
| `products[]` | Name, description, image, `price`, `available` — leave `price`/`available` as `null` to show "Price on request" / "Ask for availability" |
| `quantityUnit` | Unit shown in the order form (default `boxes`) |

**Structured data:** `LocalBusiness` JSON-LD is added automatically once
`business.name` is set, using only the details in the config.

**Open Graph:** after going live, set `og:image` in `index.html` to an absolute URL
(e.g. `https://yourdomain.com/img/og-image.jpg`) and add `og:url` + a canonical link.

## Images — `public/img/`

The product, "why us", farmer, valley and social-share images are renders of the
site's own 3D scene. Replace any of them with real photos using the same filenames:

- `farmer.webp` (4:5) — **placeholder**: please replace with a real photo of your farmer/orchard
- `apple-single.webp`, `apple-row.webp`, `apple-basket.webp` (4:5) — product photos
- `why-tree.webp`, `why-harvest.webp`, `why-packing.webp`, `why-truck.webp` (3:4)
- `valley.webp` (16:9) — location section background
- `og-image.jpg` (1200×630) — social share image

## How the 3D story works

- `src/lib/store.js` — scene text and the shared scroll progress `p` (0 = hero, 1–7 = chapters, 8 = final).
- `src/lib/story.js` — turns `p` into the scene state (tree growth, blossom, fruit size/ripeness, farmer route and actions, packing, truck) and the camera path.
- `src/lib/world.js` — terrain/valley height field, road, orchard layout, procedural tree data.
- `src/three/` — the 3D components (`Experience`, `Terrain`, `Orchard`, `StoryTree`, `Farmer`, `Props`, `Truck`, `Forest`, `Particles`).
- `src/sections/` — page sections. `Journey.jsx` wires GSAP ScrollTrigger to `p` and reveals the chapter text.

To change a chapter's headline, edit `scenes` in `src/lib/store.js`. To retime a
scene, adjust the ranges in `computeState()` in `src/lib/story.js`.

## Performance & accessibility

- The 3D bundle is lazy-loaded; a painted landscape shows instantly and is the fallback when WebGL is unavailable.
- Phones and low-power devices get a lighter scene (fewer trees and grass blades, smaller shadow maps, lower pixel ratio).
- Rendering pauses when the 3D section is off-screen; trees near the camera dissolve rather than block the view.
- `prefers-reduced-motion`: no smooth-scroll hijacking, no ambient particles or camera sway, simple fades.
- Semantic landmarks, skip link, labelled form fields with inline errors, keyboard-reachable chapter navigation, alt text on all images.

## Ordering

No order is ever shown as "submitted". With a WhatsApp number configured, the button
opens WhatsApp with the order pre-filled — the order is placed when the customer
presses send. Without one, customers can copy the prepared message.

/** Light-weight shared state — safe to import from the main bundle (no three.js). */
/** Shared, mutable runtime store (read inside useFrame — never triggers React renders) */
export const store = {
  instant: typeof location !== 'undefined' && new URLSearchParams(location.search).has('instant'),
  p: 0, // story progress: 0 = hero, 1..8 = scenes, 8 = final
  quality: 'high',
  reduced: false,
  pointer: { x: 0, y: 0 },
}

export const TOTAL = 8

export const scenes = [
  { id: 'planting', season: 'Early spring', title: 'Every Great Apple Begins with a Little Care.', body: 'A young sapling goes into the soil, and with it, years of patience.' },
  { id: 'growing', season: 'Spring into summer', title: 'Patiently Grown, Naturally Nurtured.', body: 'Water, nourishment and the Himalayan sun, season after season.' },
  { id: 'blossom', season: 'Blossom season', title: 'Every Season Brings New Life.', body: 'White and pink flowers cover the branches as the valley warms.' },
  { id: 'fruit', season: 'Early summer', title: 'From Tiny Blossoms to Beautiful Apples.', body: 'Petals fall, and small green apples begin to grow in their place.' },
  { id: 'harvest', season: 'Harvest', title: 'Handpicked at the Perfect Time.', body: 'Each apple is picked by hand once it has ripened on the tree.' },
  { id: 'packing', season: 'Sorting & packing', title: 'Carefully Selected. Packed with Love.', body: 'Every apple is checked before it goes into the box.' },
  { id: 'delivery', season: 'On the road', title: 'From Our Orchard, Straight to Your Door.', body: 'Packed boxes leave the orchard and wind down the mountain roads towards you.' },
]


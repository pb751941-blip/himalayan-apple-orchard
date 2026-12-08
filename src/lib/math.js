export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOut = (t) => 1 - Math.pow(1 - t, 3)
/** 0→1 progress of v between a and b, clamped */
export const seg = (v, a, b) => clamp((v - a) / (b - a))
/** eased window */
export const eseg = (v, a, b) => ease(seg(v, a, b))
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt))

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── 2D Perlin noise ──────────────────────────────────────────
const perm = new Uint8Array(512)
{
  const r = mulberry32(1337)
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
}
const grad = (h, x, y) => {
  switch (h & 7) {
    case 0: return x + y
    case 1: return -x + y
    case 2: return x - y
    case 3: return -x - y
    case 4: return x
    case 5: return -x
    case 6: return y
    default: return -y
  }
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
/** returns roughly -1..1 */
export function perlin(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255
  x -= Math.floor(x); y -= Math.floor(y)
  const u = fade(x), v = fade(y)
  const a = perm[X] + Y, b = perm[X + 1] + Y
  return lerp(
    lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u),
    lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u),
    v,
  )
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1, n = 0
  for (let i = 0; i < oct; i++) { s += a * perlin(x * f, y * f); n += a; a *= 0.5; f *= 2.03 }
  return s / n
}
/** ridged multifractal 0..~1 */
export function ridged(x, y, oct = 5) {
  let s = 0, a = 0.55, f = 1, w = 1, n = 0
  for (let i = 0; i < oct; i++) {
    let r = 1 - Math.abs(perlin(x * f + i * 17.3, y * f - i * 9.1))
    r *= r
    r *= w
    w = clamp(r * 1.6)
    s += r * a; n += a
    a *= 0.5; f *= 2.1
  }
  return s / n
}

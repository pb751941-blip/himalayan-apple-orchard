import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mulberry32, fbm, smoothstep } from '../lib/math'
import { terrainHeight, roadDistance, mountainMask } from '../lib/world'

/** Deodar-style conifers on the valley edges and lower slopes */
function deodarGeometry() {
  const parts = []
  const trunk = new THREE.CylinderGeometry(0.18, 0.3, 3, 6)
  trunk.translate(0, 1.5, 0)
  parts.push([trunk, [0.28, 0.2, 0.15]])
  const tiers = [[3.2, 2.6, 1.6], [2.6, 2.2, 3.1], [2.0, 2.0, 4.6], [1.35, 1.8, 6.0], [0.7, 1.6, 7.3]]
  tiers.forEach(([r, h, y], i) => {
    const c = new THREE.ConeGeometry(r, h, 9, 1)
    c.translate(0, y + h / 2, 0)
    const k = 0.85 + i * 0.05
    parts.push([c, [0.16 * k, 0.27 * k, 0.17 * k]])
  })
  const geos = parts.map(([g, col]) => {
    const n = g.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) arr.set(col, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    return g.index ? g.toNonIndexed() : g
  })
  const g = mergeGeometries(geos)
  g.computeVertexNormals()
  return g
}

export function Forest({ quality }) {
  const { geo, mats } = useMemo(() => {
    const rng = mulberry32(99)
    const target = quality === 'low' ? 900 : 2600
    const mats = []
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3()
    for (let tries = 0; mats.length < target && tries < target * 30; tries++) {
      const r = 46 + Math.pow(rng(), 0.8) * 520
      const a = rng() * Math.PI * 2
      const x = Math.cos(a) * r, z = Math.sin(a) * r + 40
      const h = terrainHeight(x, z)
      const mm = mountainMask(x, z)
      // forests: patches on the valley floor edges, dense on lower slopes, none on high rock/snow
      const patch = fbm(x * 0.012, z * 0.012, 3)
      const slopeBand = smoothstep(18, 40, h) * (1 - smoothstep(80, 110, h))
      const floor = smoothstep(0.05, 0.3, patch) * (1 - smoothstep(20, 40, h))
      const p = Math.max(slopeBand * 0.95, floor * 0.7) * (1 - mm * 0.5)
      if (rng() > p) continue
      if (Math.hypot(x, z) < 44 && Math.abs(x) < 40) continue
      if (roadDistance(x, z) < 16) continue
      const sc = 0.7 + rng() * 0.9
      v.set(x, h - 0.3, z)
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * 6.28)
      s.set(sc * (0.85 + rng() * 0.3), sc * (0.9 + rng() * 0.5), sc)
      mats.push(m.compose(v, q, s).clone())
    }
    return { geo: deodarGeometry(), mats }
  }, [quality])
  return (
    <instancedMesh
      args={[geo, null, mats.length]}
      castShadow={false}
      receiveShadow
      ref={(im) => {
        if (!im || im.userData.ready) return
        mats.forEach((mm, i) => im.setMatrixAt(i, mm))
        im.instanceMatrix.needsUpdate = true
        im.computeBoundingSphere()
        im.userData.ready = true
      }}
    >
      <meshStandardMaterial vertexColors roughness={0.95} />
    </instancedMesh>
  )
}

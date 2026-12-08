import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STORY_TREE, STORY_FRUITS, clusterPoints, treeFullPositions } from '../lib/world'
import { PICK_REACH } from '../lib/story'
import { clamp, easeOut, lerp, seg } from '../lib/math'
import { leafCardsGeometry, leafTexture, patchMaterial, unitBranch, appleGeometry, blossomGeometry, barkColor } from './assets'
import { appleColor } from './Orchard'

const data = STORY_TREE
const full = treeFullPositions(data)
export const storyBlossoms = clusterPoints(data, 360, 99, { radiusK: 1.0, lowBias: 0.15 }).map((b) => ({
  ...b,
  world: full.centres[b.cluster].clone().add(b.local),
}))
const fruits = STORY_FRUITS
// apples the farmer can reach get picked lowest-first
const reachable = fruits
  .map((f, i) => ({ i, y: f.world.y }))
  .filter((f) => f.y < PICK_REACH)
  .sort((a, b) => a.y - b.y)
  .map((f) => f.i)
const pickOrder = new Map(reachable.map((i, k) => [i, k]))

const UP = new THREE.Vector3(0, 1, 0)

export function StoryTree({ stateRef }) {
  const { branchGeos, clusterGeos, barkMat, leafMat, tuftGeo, appleGeo, appleMat, bloomGeo, bloomMat } = useMemo(() => {
    const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 })
    const branchGeos = data.branches.map((b) => {
      const g = unitBranch(b.r0, b.r1, b.depth === 0 ? 12 : 8)
      const p = g.attributes.position
      const col = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) {
        const c = barkColor(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3)
        col.set(c, i * 3)
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3))
      return g
    })
    const leafMat = patchMaterial(
      new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 }),
      { wind: 0.04, weight: 'leaf', key: 'sleaf' },
    )
    const clusterGeos = data.clusters.map((c, i) => leafCardsGeometry(110, c.radius, 500 + i, 0.36))
    const tuftGeo = leafCardsGeometry(26, 0.3, 77, 0.22)
    const appleMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.35 })
    const bloomMat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide }), { wind: 0.03, weight: 'leaf', key: 'sbloom' })
    return {
      branchGeos, clusterGeos, barkMat, leafMat, tuftGeo,
      appleGeo: appleGeometry(0.058, 22), appleMat,
      bloomGeo: blossomGeometry(0.085, 3, 9), bloomMat,
    }
  }, [])

  const root = useRef()
  const branchRefs = useRef([])
  const clusterRefs = useRef([])
  const tuft = useRef()
  const apples = useRef()
  const blooms = useRef()
  const tmp = useMemo(() => ({
    starts: data.branches.map(() => new THREE.Vector3()),
    tips: data.branches.map(() => new THREE.Vector3()),
    cScale: data.clusters.map(() => 0),
    q: new THREE.Quaternion(), m: new THREE.Matrix4(), v: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(),
    e: new THREE.Euler(),
  }), [])

  useFrame(() => {
    const st = stateRef.current
    if (!st || !root.current) return
    root.current.visible = st.planted
    if (!st.planted) return
    const g = st.growth
    const S = lerp(0.48, 1, easeOut(seg(g, 0, 1)))
    root.current.scale.setScalar(S)
    const rf = lerp(0.3, 1, g)
    const f = [lerp(0.78, 1, seg(g, 0, 0.45)), seg(g, 0.12, 0.58), seg(g, 0.36, 0.82)]
    data.branches.forEach((b, i) => {
      const fb = f[b.depth]
      const start = tmp.starts[i]
      if (b.parent < 0) start.set(0, 0, 0)
      else {
        const pb = data.branches[b.parent]
        start.copy(tmp.starts[b.parent]).addScaledVector(pb.dir, pb.len * f[pb.depth] * b.at)
      }
      tmp.tips[i].copy(start).addScaledVector(b.dir, b.len * fb)
      const mesh = branchRefs.current[i]
      if (!mesh) return
      mesh.visible = fb > 0.01
      mesh.position.copy(start)
      mesh.quaternion.setFromUnitVectors(UP, b.dir)
      mesh.scale.set(rf * (0.6 + 0.4 * fb), Math.max(0.001, b.len * fb), rf * (0.6 + 0.4 * fb))
    })
    data.clusters.forEach((c, i) => {
      const br = data.branches[c.branch]
      const k = br.depth === 0 ? seg(g, 0.42, 0.95) : seg(g, 0.3 + br.depth * 0.08, 0.95)
      const sc = easeOut(k)
      tmp.cScale[i] = sc
      const mesh = clusterRefs.current[i]
      if (!mesh) return
      mesh.visible = sc > 0.01
      mesh.position.copy(tmp.tips[c.branch]).addScaledVector(c.offset, sc)
      mesh.scale.setScalar(Math.max(0.001, sc))
    })
    if (tuft.current) {
      const k = 1 - seg(g, 0.4, 0.7)
      tuft.current.visible = k > 0.01
      tuft.current.position.copy(tmp.tips[0])
      tuft.current.scale.setScalar(k * (1.0 + g * 1.5))
    }
    // apples
    const am = apples.current
    if (am) {
      am.visible = st.fruit > 0.001
      const pickedN = Math.floor(st.picked * reachable.length)
      fruits.forEach((fr, i) => {
        const cs = tmp.cScale[fr.cluster]
        const stag = clamp(st.fruit * 1.25 - fr.rand * 0.25)
        let sc = stag * cs * (0.85 + fr.rand * 0.3)
        const po = pickOrder.get(i)
        if (po !== undefined && po < pickedN) sc = 0
        tmp.v.copy(tmp.tips[data.clusters[fr.cluster].branch]).addScaledVector(data.clusters[fr.cluster].offset, cs).addScaledVector(fr.local, cs)
        tmp.v.y -= 0.02 * sc
        tmp.e.set(0.2 * (fr.rand - 0.5), fr.rand * 6.28, 0.25 * (fr.rand - 0.5))
        tmp.q.setFromEuler(tmp.e)
        tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(Math.max(0.0001, sc)))
        am.setMatrixAt(i, tmp.m)
        am.setColorAt(i, appleColor(tmp.c, st.ripe, fr.rand))
      })
      am.instanceMatrix.needsUpdate = true
      if (am.instanceColor) am.instanceColor.needsUpdate = true
    }
    const bm = blooms.current
    if (bm) {
      bm.visible = st.bloom > 0.001
      if (bm.visible) {
        storyBlossoms.forEach((b, i) => {
          const cs = tmp.cScale[b.cluster]
          const k = clamp(st.bloom * 1.5 - b.rand * 0.5)
          tmp.v.copy(tmp.tips[data.clusters[b.cluster].branch]).addScaledVector(data.clusters[b.cluster].offset, cs).addScaledVector(b.local, cs)
          tmp.e.set(b.rand * 6.28, b.rand * 17, b.rand * 5)
          tmp.q.setFromEuler(tmp.e)
          tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(Math.max(0.0001, k)))
          bm.setMatrixAt(i, tmp.m)
        })
        bm.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <group ref={root}>
      {data.branches.map((b, i) => (
        <mesh key={'b' + i} ref={(m) => (branchRefs.current[i] = m)} geometry={branchGeos[i]} material={barkMat} castShadow receiveShadow />
      ))}
      {data.clusters.map((c, i) => (
        <mesh key={'c' + i} ref={(m) => (clusterRefs.current[i] = m)} geometry={clusterGeos[i]} material={leafMat} castShadow receiveShadow />
      ))}
      <mesh ref={tuft} geometry={tuftGeo} material={leafMat} castShadow />
      <instancedMesh ref={(im) => { apples.current = im; if (im && !im.instanceColor) im.setColorAt(0, new THREE.Color()) }} args={[appleGeo, appleMat, fruits.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={blooms} args={[bloomGeo, bloomMat, storyBlossoms.length]} frustumCulled={false} />
    </group>
  )
}

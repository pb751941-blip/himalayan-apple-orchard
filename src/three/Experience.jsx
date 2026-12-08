import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sky } from '@react-three/drei'
import * as THREE from 'three'
import { store, computeState, cameraAt } from '../lib/story'
import { damp, lerp } from '../lib/math'
import { Terrain, Grass, Road } from './Terrain'
import { Orchard } from './Orchard'
import { StoryTree } from './StoryTree'
import { Farmer } from './Farmer'
import { Soil, HeroBasket, PickBasket, PackingStation } from './Props'
import { Truck } from './Truck'
import { Forest } from './Forest'
import { FallingPetals, DriftingLeaves, WaterAndSeed, Motes } from './Particles'
import { shared } from './assets'

const FOG_DAY = new THREE.Color('#c9dbe4')
const FOG_GOLD = new THREE.Color('#e9cfa8')
const SUN_DAY = new THREE.Color('#fff4e2')
const SUN_GOLD = new THREE.Color('#ffc27a')

function Director({ stateRef, focusRef, quality }) {
  const { camera, scene, size } = useThree()
  const sun = useRef(), hemi = useRef(), sky = useRef()
  const v = useMemo(() => ({
    pos: new THREE.Vector3(), tgt: new THREE.Vector3(), curPos: null, curTgt: new THREE.Vector3(),
    dir: new THREE.Vector3(), focus: new THREE.Vector3(), ptr: { x: 0, y: 0 },
  }), [])

  useEffect(() => {
    scene.fog = new THREE.Fog(FOG_DAY.clone(), 140, 2200)
  }, [scene])

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    const p = store.p
    const s = computeState(p)
    stateRef.current = s
    shared.uTime.value = state.clock.elapsedTime
    shared.uWind.value = store.reduced ? 0.25 : 1

    // camera
    cameraAt(p, v.pos, v.tgt)
    const aspect = size.width / size.height
    const ov = store.override
    const pull = aspect < 0.75 ? 1.55 : aspect < 1.15 ? 1.25 : 1
    if (pull !== 1 && !ov) v.pos.sub(v.tgt).multiplyScalar(pull).add(v.tgt)
    if (ov) { v.pos.fromArray(ov.pos); v.tgt.fromArray(ov.tgt) }
    const targetFov = ov?.fov ?? (aspect < 0.75 ? 50 : aspect < 1.15 ? 46 : 40)
    if (Math.abs(camera.fov - targetFov) > 0.01) { camera.fov = targetFov; camera.updateProjectionMatrix() }
    // keep the subject clear of the chapter card (cards alternate left/right on wide screens)
    if (!ov && aspect > 1.05 && p > 1 && p < 7.5) {
      const side = -Math.cos(Math.PI * (p - 1.5)) * (p > 7 ? 1 - Math.min(1, (p - 7) / 0.5) * 0 : 1)
      const dist0 = v.pos.distanceTo(v.tgt)
      v.dir.subVectors(v.tgt, v.pos).normalize()
      const rgt = new THREE.Vector3().crossVectors(v.dir, camera.up).normalize()
      const amt = side * dist0 * 0.16 * Math.min(1, (p - 1) / 0.3) * Math.min(1, (7.5 - p) / 0.3)
      v.pos.addScaledVector(rgt, amt)
      v.tgt.addScaledVector(rgt, amt)
    }
    if (!store.reduced && !ov) {
      v.ptr.x = damp(v.ptr.x, store.pointer.x, 2.5, dt)
      v.ptr.y = damp(v.ptr.y, store.pointer.y, 2.5, dt)
      const dist = v.pos.distanceTo(v.tgt)
      v.dir.subVectors(v.pos, v.tgt).normalize()
      const right = new THREE.Vector3().crossVectors(v.dir, camera.up).normalize()
      v.pos.addScaledVector(right, -v.ptr.x * dist * 0.025).add(new THREE.Vector3(0, v.ptr.y * dist * 0.015, 0))
    }
    if (!v.curPos) { v.curPos = v.pos.clone(); v.curTgt.copy(v.tgt) }
    const k = store.reduced || store.instant ? 1 : 1 - Math.exp(-dt * 5.5)
    v.curPos.lerp(v.pos, k)
    v.curTgt.lerp(v.tgt, k)
    // keep the camera above ground
    camera.position.copy(v.curPos)
    camera.lookAt(v.curTgt)

    // focus (for shadows & ambient particles)
    v.focus.set(s.focus[0], 0, s.focus[1])
    if (p > 7.45) v.focus.copy(v.curTgt).setY(0)
    focusRef.current.copy(v.focus)

    // sun
    const el = THREE.MathUtils.degToRad(s.sunElev), az = THREE.MathUtils.degToRad(s.sunAzim)
    v.dir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az))
    if (sun.current) {
      sun.current.position.copy(v.focus).addScaledVector(v.dir, 60)
      sun.current.target.position.copy(v.focus)
      sun.current.target.updateMatrixWorld()
      sun.current.color.copy(SUN_DAY).lerp(SUN_GOLD, s.warmth)
      sun.current.intensity = lerp(3.0, 2.4, s.warmth)
    }
    if (hemi.current) hemi.current.intensity = lerp(1.05, 0.8, s.warmth)
    if (sky.current) {
      sky.current.material.uniforms.sunPosition.value.copy(v.dir).multiplyScalar(1000)
      sky.current.material.uniforms.turbidity.value = lerp(5, 9, s.warmth)
      sky.current.material.uniforms.rayleigh.value = lerp(1.1, 2.6, s.warmth)
    }
    if (scene.fog) scene.fog.color.copy(FOG_DAY).lerp(FOG_GOLD, s.warmth * 0.8)
  }, -1)

  const shadowSize = quality === 'low' ? 1024 : 2048
  return (
    <>
      <Sky ref={sky} distance={4500} sunPosition={[100, 40, -100]} turbidity={5} rayleigh={1.1} mieCoefficient={0.004} mieDirectionalG={0.85} />
      <hemisphereLight ref={hemi} args={['#d6e8ff', '#56622f', 1.05]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={3}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  )
}

function World({ quality }) {
  const stateRef = useRef(null)
  const focusRef = useRef(new THREE.Vector3())
  return (
    <>
      <Director stateRef={stateRef} focusRef={focusRef} quality={quality} />
      <Terrain quality={quality} />
      <Road />
      <Forest quality={quality} />
      <Grass quality={quality} />
      <Orchard quality={quality} stateRef={stateRef} />
      <StoryTree stateRef={stateRef} />
      <Soil stateRef={stateRef} />
      <Farmer stateRef={stateRef} />
      <HeroBasket stateRef={stateRef} />
      <PickBasket stateRef={stateRef} />
      <PackingStation stateRef={stateRef} />
      <Truck stateRef={stateRef} />
      <FallingPetals stateRef={stateRef} />
      <DriftingLeaves stateRef={stateRef} quality={quality} focusRef={focusRef} />
      <WaterAndSeed />
      <Motes quality={quality} />
    </>
  )
}

export default function Experience({ active = true, quality = 'high', onReady }) {
  return (
    <Canvas
      shadows="soft"
      frameloop={active ? 'always' : 'never'}
      dpr={quality === 'low' ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      camera={{ fov: 40, near: 0.05, far: 4000, position: [10, 3, 15] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace
        requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))
      }}
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <World quality={quality} />
    </Canvas>
  )
}

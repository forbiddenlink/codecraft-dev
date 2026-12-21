'use client'
import type { SpringValue } from '@react-spring/three'
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react'
import {
  type Color,
  Group,
  type Material,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from 'three'
import { useReducedMotion } from '@/hooks/useResponsive'
import { optimizeGeometry } from '@/utils/threeJsOptimizations'
import { type GlowKind, glowFactor, glowKind, kitPreloadUrls, popScale } from './buildingKit'

interface KitBuildingModelProps {
  url: string
  /** Level-1 model size [x, y, z]; the model is scaled so it fills width x height x depth. */
  size: [number, number, number]
  width: number
  height: number
  depth: number
  color: Color
  opacity: number
  emissiveIntensity: SpringValue<number>
  isActive: boolean
  pulseEnergy: boolean
}

// Kit models use only quantized geometry and no Draco or Meshopt, so skip both decoders.
const USE_DRACO = false
const USE_MESHOPT = false

// Placement pop: the building springs up out of the ground with a small overshoot.
const POP_SECONDS = 0.55

function isStandard(m: Material): m is MeshStandardMaterial {
  return (m as MeshStandardMaterial).isMeshStandardMaterial === true
}

/**
 * One kit building. Geometry is shared through the useGLTF cache; materials are cloned per
 * instance because each placed building has its own CSS colour, opacity and hover glow.
 * Material names are the contract with blender-pipeline: `accent` takes the CSS
 * background-color, `glow_*` are emissive, `glass` stays transparent.
 */
export default function KitBuildingModel({
  url,
  size,
  width,
  height,
  depth,
  color,
  opacity,
  emissiveIntensity,
  isActive,
  pulseEnergy,
}: KitBuildingModelProps) {
  const { scene } = useGLTF(url, USE_DRACO, USE_MESHOPT)
  const reducedMotion = useReducedMotion()
  const popRef = useRef<Group>(null)
  const popStart = useRef<number | null>(null)
  const phase = useMemo(() => Math.random() * 10, [])

  const { root, accents, glows } = useMemo(() => {
    const clone = scene.clone(true)
    const accentMats: MeshStandardMaterial[] = []
    const glowMats: { mat: MeshStandardMaterial; base: number; kind: GlowKind }[] = []
    clone.traverse((obj: Object3D) => {
      if (!(obj instanceof Mesh)) return
      optimizeGeometry(obj.geometry)
      obj.castShadow = true
      obj.receiveShadow = true
      const src = obj.material as Material | Material[]
      const cloneMat = (m: Material): Material => {
        const c = m.clone()
        if (isStandard(c)) {
          if (c.name === 'accent') accentMats.push(c)
          else if (c.name.startsWith('glow_'))
            glowMats.push({ mat: c, base: c.emissiveIntensity, kind: glowKind(c.name) })
        }
        return c
      }
      obj.material = Array.isArray(src) ? src.map(cloneMat) : cloneMat(src)
    })
    return { root: clone, accents: accentMats, glows: glowMats }
  }, [scene])

  // Colour and opacity follow the building's CSS, the same inputs the primitive shapes use.
  useEffect(() => {
    for (const m of accents) {
      m.color.copy(color)
      m.emissive.copy(color)
      m.toneMapped = false
    }
    root.traverse((obj) => {
      if (!(obj instanceof Mesh)) return
      const mats = (Array.isArray(obj.material) ? obj.material : [obj.material]) as Material[]
      for (const m of mats) {
        if (m.name === 'glass') continue
        m.transparent = opacity < 1
        m.opacity = opacity
      }
    })
  }, [root, accents, color, opacity])

  useEffect(
    () => () => {
      root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return
        const mats = (Array.isArray(obj.material) ? obj.material : [obj.material]) as Material[]
        for (const m of mats) m.dispose()
      })
    },
    [root]
  )

  // Hover, select and active glow ride the same spring the primitives use.
  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (popRef.current) {
      if (popStart.current === null) popStart.current = t
      const s = reducedMotion ? 1 : popScale((t - popStart.current) / POP_SECONDS)
      popRef.current.scale.setScalar(s)
    }
    const intensity = emissiveIntensity.get()
    for (const m of accents) m.emissiveIntensity = intensity * 0.35
    const dim = isActive ? 1 : 0.25
    for (const g of glows) {
      const live = reducedMotion ? 1 : glowFactor(g.kind, t, phase, pulseEnergy)
      g.mat.emissiveIntensity = g.base * dim * live
    }
  })

  const scale: [number, number, number] = [width / size[0], height / size[1], depth / size[2]]
  // Kit models have their base at y = 0, so they rest on the ground at the building's position.
  // (The primitive shapes are centred on it, which leaves their lower half below the ground.)
  return (
    <group scale={scale}>
      <group ref={popRef} scale={reducedMotion ? 1 : 0}>
        <primitive object={root} />
      </group>
    </group>
  )
}

/**
 * Compiles the kit's shader programs while the player is still reading, so the first building
 * placed does not stall on program linking. Measured on a cold cache at 6x CPU throttle, the
 * first placement could freeze one frame for about 2 s without this. Clones mirror the
 * per-instance settings that change the program (shadows, accent tone mapping); compileAsync
 * uses the live scene's lights so the cached programs match the ones rendering will ask for.
 */
export function KitWarmup() {
  const gltfs = useGLTF(kitPreloadUrls(), USE_DRACO, USE_MESHOPT)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    let cancelled = false
    const group = new Group()
    const mats: Material[] = []
    for (const { scene: model } of gltfs) {
      const clone = model.clone(true)
      clone.traverse((obj: Object3D) => {
        if (!(obj instanceof Mesh)) return
        obj.castShadow = true
        obj.receiveShadow = true
        const cloneMat = (m: Material): Material => {
          const c = m.clone()
          if (c.name === 'accent') c.toneMapped = false
          mats.push(c)
          return c
        }
        const src = obj.material as Material | Material[]
        obj.material = Array.isArray(src) ? src.map(cloneMat) : cloneMat(src)
      })
      group.add(clone)
    }
    const run = () => {
      if (!cancelled) gl.compileAsync(group, camera, scene).catch(() => {})
    }
    const idle = typeof window.requestIdleCallback === 'function'
    const handle = idle
      ? window.requestIdleCallback(run, { timeout: 2000 })
      : window.setTimeout(run, 0)
    return () => {
      cancelled = true
      if (idle) window.cancelIdleCallback(handle)
      else window.clearTimeout(handle)
      for (const m of mats) m.dispose()
    }
  }, [gltfs, gl, camera, scene])

  return null
}

/** Falls back to the primitive shape when a model fails to load or parse. */
export class KitErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

// Client only: the server render of a 'use client' module must not fetch relative URLs.
if (typeof window !== 'undefined') {
  for (const url of kitPreloadUrls()) useGLTF.preload(url, USE_DRACO, USE_MESHOPT)
}

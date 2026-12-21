import type { BuildingModelType } from './BuildingModel'

/**
 * Colony building kit: glTF models built in blender-pipeline (models/codecraft/colony.py)
 * and copied into public/models/codecraft/. Types not listed here (the plain HTML elements
 * such as div, section, header) keep their primitive shapes in BuildingModel.
 *
 * size is the level-1 model's bounding box in game units [x, y, z]. BuildingModel scales a
 * model by (CSS-derived size / size), so every level of a type shares one scale and the
 * upgrades grow past the level-1 footprint instead of shrinking the base.
 *
 * maxLevel comes from src/data/buildingUpgrades.ts: energy generator 2-4, living quarters
 * (habitat) 2-3, command center 2-3. The other types have no upgrades.
 */
export interface KitEntry {
  slug: string
  size: [number, number, number]
  maxLevel: number
}

export const BUILDING_KIT: Partial<Record<BuildingModelType, KitEntry>> = {
  habitat: { slug: 'habitat', size: [2.5, 2, 2.5], maxLevel: 3 },
  laboratory: { slug: 'laboratory', size: [2, 2, 2], maxLevel: 1 },
  generator: { slug: 'generator', size: [1.5, 2.19, 1.5], maxLevel: 4 },
  storage: { slug: 'storage', size: [2, 1.4, 2], maxLevel: 1 },
  greenhouse: { slug: 'greenhouse', size: [2.06, 1.8, 2.06], maxLevel: 1 },
  nav: { slug: 'nav', size: [2.98, 1.12, 0.94], maxLevel: 1 },
  command: { slug: 'command', size: [3.5, 2.56, 3.5], maxLevel: 3 },
}

const BASE_URL = '/models/codecraft'

/** Model URL for a building type at a level, clamped to the levels the kit has; null if no model. */
export function kitModelUrl(type: BuildingModelType, level = 1): string | null {
  const entry = BUILDING_KIT[type]
  if (!entry) return null
  const lv = Math.min(Math.max(Math.floor(level), 1), entry.maxLevel)
  return lv === 1 ? `${BASE_URL}/${entry.slug}.glb` : `${BASE_URL}/${entry.slug}-${lv}.glb`
}

/** Level-1 URLs: the models a fresh colony can show, so these are the ones worth preloading. */
export function kitPreloadUrls(): string[] {
  return Object.keys(BUILDING_KIT)
    .map((t) => kitModelUrl(t as BuildingModelType))
    .filter((u): u is string => u !== null)
}

/** Every model URL in the kit, all levels. */
export function kitAllUrls(): string[] {
  return Object.entries(BUILDING_KIT).flatMap(([t, e]) =>
    Array.from({ length: e?.maxLevel ?? 0 }, (_, i) =>
      kitModelUrl(t as BuildingModelType, i + 1)
    ).filter((u): u is string => u !== null)
  )
}

/** easeOutBack: rises past 1 then settles, which reads as a bouncy landing. */
export function popScale(t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}

export type GlowKind = 'window' | 'energy' | 'beacon' | 'other'

export function glowKind(name: string): GlowKind {
  if (name === 'glow_window') return 'window'
  if (name === 'glow_energy') return 'energy'
  if (name === 'glow_beacon') return 'beacon'
  return 'other'
}

/**
 * Glow multiplier for one emissive material at time t (seconds). Window lights breathe
 * slowly, energy cores pulse while the generator runs, beacons blink like aircraft
 * warning lights. phase de-syncs neighbouring buildings so the colony does not flash in step.
 */
export function glowFactor(kind: GlowKind, t: number, phase: number, pulseEnergy: boolean): number {
  switch (kind) {
    case 'window':
      return 0.9 + Math.sin(t * 0.8 + phase) * 0.1
    case 'energy':
      return pulseEnergy ? 0.75 + Math.sin(t * 3 + phase) * 0.25 : 1
    case 'beacon':
      return (t + phase) % 1.6 < 0.18 ? 1.6 : 0.15
    default:
      return 1
  }
}

import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { BUILDING_UPGRADES } from '@/data/buildingUpgrades'
import {
  BUILDING_KIT,
  glowFactor,
  glowKind,
  kitAllUrls,
  kitModelUrl,
  kitPreloadUrls,
  popScale,
} from '../buildingKit'

const PUBLIC = join(__dirname, '../../../../../public')
// Per-file budget from blender-pipeline's check_size.sh (1.5 MB).
const MAX_GLB_BYTES = 1_500_000

describe('buildingKit', () => {
  it('maps a type and level to its model, clamping the level to what the kit has', () => {
    expect(kitModelUrl('habitat')).toBe('/models/codecraft/habitat.glb')
    expect(kitModelUrl('habitat', 3)).toBe('/models/codecraft/habitat-3.glb')
    expect(kitModelUrl('habitat', 9)).toBe('/models/codecraft/habitat-3.glb')
    expect(kitModelUrl('generator', 4)).toBe('/models/codecraft/generator-4.glb')
    expect(kitModelUrl('storage', 2)).toBe('/models/codecraft/storage.glb')
    expect(kitModelUrl('command', 0)).toBe('/models/codecraft/command.glb')
  })

  it('leaves plain HTML element types on their primitive shapes', () => {
    for (const t of ['div', 'section', 'article', 'header', 'footer', 'aside', 'main'] as const) {
      expect(kitModelUrl(t)).toBeNull()
    }
  })

  it('preloads level 1 of every kit type only', () => {
    expect(kitPreloadUrls()).toHaveLength(Object.keys(BUILDING_KIT).length)
    expect(kitPreloadUrls().every((u) => !/-\d\.glb$/.test(u))).toBe(true)
  })

  it('has a model for every upgrade level the game defines for a kit type', () => {
    const typeFor: Record<string, keyof typeof BUILDING_KIT> = {
      energyGenerator: 'generator',
      livingQuarters: 'habitat',
      commandCenter: 'command',
    }
    for (const u of BUILDING_UPGRADES) {
      const t = typeFor[u.buildingType]
      if (!t) continue
      expect(BUILDING_KIT[t]?.maxLevel).toBeGreaterThanOrEqual(u.level)
    }
  })

  it.each(kitAllUrls())('%s exists, is a GLB and fits the size budget', (url) => {
    const file = join(PUBLIC, url)
    const head = readFileSync(file).subarray(0, 4).toString('ascii')
    expect(head).toBe('glTF')
    expect(statSync(file).size).toBeLessThanOrEqual(MAX_GLB_BYTES)
  })
})

describe('kit animation helpers', () => {
  it('pops from nothing, overshoots, and settles at full size', () => {
    expect(popScale(0)).toBe(0)
    expect(popScale(1)).toBe(1)
    expect(popScale(2)).toBe(1)
    const peak = Math.max(...Array.from({ length: 20 }, (_, i) => popScale(i / 20)))
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThan(1.15)
  })

  it('maps kit material names to glow kinds', () => {
    expect(glowKind('glow_window')).toBe('window')
    expect(glowKind('glow_energy')).toBe('energy')
    expect(glowKind('glow_beacon')).toBe('beacon')
    expect(glowKind('glow_other')).toBe('other')
  })

  it('blinks beacons briefly and keeps windows near full brightness', () => {
    const beacon = Array.from({ length: 160 }, (_, i) => glowFactor('beacon', i / 100, 0, false))
    const lit = beacon.filter((v) => v > 1).length
    expect(lit).toBeGreaterThan(0)
    expect(lit / beacon.length).toBeLessThan(0.2)
    for (let t = 0; t < 10; t += 0.37) {
      const w = glowFactor('window', t, 1, false)
      expect(w).toBeGreaterThanOrEqual(0.8)
      expect(w).toBeLessThanOrEqual(1)
    }
  })

  it('pulses energy only while the generator runs', () => {
    expect(glowFactor('energy', 1.234, 0, false)).toBe(1)
    const values = Array.from({ length: 50 }, (_, i) => glowFactor('energy', i / 10, 0, true))
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.3)
  })
})

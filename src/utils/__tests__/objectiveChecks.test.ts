import { challenges } from '@/data/challenges'
import { checkObjectives } from '@/utils/objectiveChecks'

const byId = (id: string) => {
  const c = challenges.find((x) => x.id === id)
  if (!c) throw new Error(`missing challenge ${id}`)
  return c
}

describe('checkObjectives', () => {
  it('ticks only the objectives the typed code satisfies, as the player types', () => {
    const { objectives } = byId('intro-1')
    expect(checkObjectives(objectives, '<!-- nothing yet -->')).toEqual([false, false, null])
    expect(checkObjectives(objectives, '<header></header>')).toEqual([true, false, null])
    expect(checkObjectives(objectives, '<header><h1>Colony</h1></header>')).toEqual([
      true,
      true,
      null,
    ])
  })

  it('requires the nesting an objective names, not just the tag', () => {
    const { objectives } = byId('intro-1')
    expect(checkObjectives(objectives, '<header></header><h1>Out here</h1>')[1]).toBe(false)
  })

  it('ignores tags that only appear inside comments', () => {
    const { objectives } = byId('intro-1')
    expect(checkObjectives(objectives, '<!-- <header><h1>x</h1></header> -->')[0]).toBe(false)
  })

  it('checks the span class objective that the whole-challenge regex skips', () => {
    const { objectives } = byId('html-span-1')
    expect(checkObjectives(objectives, '<p>Hello <span>world</span></p>')).toEqual([
      null,
      true,
      false,
    ])
    expect(checkObjectives(objectives, '<p>Hello <span class="hot">world</span></p>')[2]).toBe(true)
  })

  it('checks css properties and ignores them inside comments', () => {
    const { objectives } = byId('css-color-1')
    expect(checkObjectives(objectives, '.a { /* background-color: red; */ }')[0]).toBe(false)
    expect(checkObjectives(objectives, '.a { background-color: #123; color: white; }')).toEqual([
      true,
      true,
      true,
    ])
  })

  it('returns untracked (null) for objectives it cannot check, never a false pass', () => {
    expect(checkObjectives(['Understand margin vs padding'], '')).toEqual([null])
  })
})

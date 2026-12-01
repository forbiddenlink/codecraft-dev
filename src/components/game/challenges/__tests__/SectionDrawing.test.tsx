import { render } from '@testing-library/react'
import { SectionDrawing } from '@/components/game/challenges/SectionDrawing'
import { parseHtmlToStructure } from '@/utils/htmlParser'

describe('SectionDrawing', () => {
  it('draws one room per element from the same parser the 3D view uses', () => {
    const nodes = parseHtmlToStructure('<header><h1>Colony</h1></header>')
    const { container } = render(<SectionDrawing nodes={nodes} ghostTags={[]} lifted={false} />)
    const rooms = [...container.querySelectorAll('[data-room]')].map((el) =>
      el.getAttribute('data-room')
    )
    expect(rooms).toEqual(['header', 'h1'])
  })

  it('nests the child room inside its parent room', () => {
    const nodes = parseHtmlToStructure('<section><p>Quarters</p></section>')
    const { container } = render(<SectionDrawing nodes={nodes} ghostTags={[]} lifted={false} />)
    const parent = container.querySelector('[data-room="section"]')
    const child = container.querySelector('[data-room="p"]')
    expect(Number(child?.getAttribute('data-depth'))).toBe(
      Number(parent?.getAttribute('data-depth')) + 1
    )
  })

  it('shows dashed ghost rooms for the objective tags while nothing is typed', () => {
    const { container } = render(
      <SectionDrawing nodes={[]} ghostTags={['header', 'h1']} lifted={false} />
    )
    expect(container.querySelectorAll('[data-ghost]')).toHaveLength(2)
    expect(container.querySelectorAll('[data-room]')).toHaveLength(0)
  })

  it('is a labelled image and marks a lifted drawing', () => {
    const nodes = parseHtmlToStructure('<header></header>')
    const { container } = render(<SectionDrawing nodes={nodes} ghostTags={[]} lifted />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('role')).toBe('img')
    expect(svg?.getAttribute('aria-label')).toMatch(/header/)
    expect(container.querySelector('[data-lifted="true"]')).not.toBeNull()
  })

  it('never draws more than 12 rooms so a long document cannot overflow the docket', () => {
    const nodes = parseHtmlToStructure(`<div>${'<p>x</p>'.repeat(30)}</div>`)
    const { container } = render(<SectionDrawing nodes={nodes} ghostTags={[]} lifted={false} />)
    expect(container.querySelectorAll('[data-room]').length).toBeLessThanOrEqual(12)
  })
})

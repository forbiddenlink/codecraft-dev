// Per-objective progress for the Build Docket. Read-only: this never feeds the challenge's own
// `validate`, so a tick here is a hint to the learner and cannot pass or fail a challenge.
//
// Returns one entry per objective: true when the typed code satisfies it, false when the
// objective names something checkable that is not there yet, null when the wording gives us
// nothing safe to check (the docket then leaves the row open until Check Solution passes).

const KNOWN_PARENTS = ['header', 'section', 'nav', 'div', 'ul', 'ol', 'main', 'footer', 'article']
const ATTRIBUTES = ['href', 'src', 'alt', 'class']
// Longest first so `background-color` wins over `color`.
const CSS_PROPERTIES = [
  'background-color',
  'flex-direction',
  'justify-content',
  'align-items',
  'font-family',
  'font-size',
  'padding',
  'margin',
  'border',
  'width',
  'height',
  'color',
]

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '')
}

function cssHas(css: string, property: string): boolean {
  return new RegExp(`(?:^|[^\\w-])${property}\\s*:`, 'i').test(css)
}

export function checkObjectives(objectives: string[], code: string): (boolean | null)[] {
  if (typeof DOMParser === 'undefined') return objectives.map(() => null)
  const doc = new DOMParser().parseFromString(code, 'text/html')
  const css = stripComments(code)

  return objectives.map((objective) => {
    const text = objective.toLowerCase()

    const tags = [...text.matchAll(/<([a-z][a-z0-9]*)>/g)].map((m) => m[1])
    if (tags.length > 0) {
      const parent = KNOWN_PARENTS.find((p) =>
        new RegExp(`\\binside (?:the |a |an )?<?${p}>?\\b`).test(text)
      )
      return tags.every((tag) => doc.querySelector(parent ? `${parent} ${tag}` : tag) !== null)
    }

    const attribute = ATTRIBUTES.find((a) => new RegExp(`\\b${a}\\b`).test(text))
    if (attribute && /attribute|add a class/.test(text)) {
      return doc.querySelector(`[${attribute}]`) !== null
    }

    if (/:hover/.test(text)) return /:hover\b/.test(css)
    if (/display:\s*flex/.test(text) && /\b(set|add|use)\b/.test(text)) {
      return /display:\s*flex/i.test(css)
    }

    if (/\b(set|add|use)\b/.test(text)) {
      const property = CSS_PROPERTIES.find((p) => text.includes(p))
      if (property) return cssHas(css, property)
    }

    return null
  })
}

/** Tags an objective list asks for, in order, without repeats. Used for the drawing's ghost rooms. */
export function objectiveTags(objectives: string[]): string[] {
  const tags: string[] = []
  for (const objective of objectives) {
    for (const m of objective.toLowerCase().matchAll(/<([a-z][a-z0-9]*)>/g)) {
      if (!tags.includes(m[1])) tags.push(m[1])
    }
  }
  return tags
}

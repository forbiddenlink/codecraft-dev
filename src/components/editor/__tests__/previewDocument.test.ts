import { buildPreviewDocument, parsePreviewMessage } from '../previewDocument'

describe('buildPreviewDocument', () => {
  it('posts to the exact parent origin, never a wildcard', () => {
    const doc = buildPreviewDocument('<p>hi</p>', '', 'var a = 1', 'https://app.example.com')
    expect(doc).toContain('var __parentOrigin = "https://app.example.com";')
    expect(doc).not.toContain("'*'")
    expect(doc).not.toContain('"*"')
  })

  it('keeps user JS from closing the script element', () => {
    const doc = buildPreviewDocument(
      '',
      '',
      'var s = "</script><img src=x onerror=alert(1)>"',
      'https://a.test'
    )
    const scriptCloses = doc.match(/<\/script>/gi) ?? []
    // Exactly the two script elements the template itself emits.
    expect(scriptCloses).toHaveLength(2)
    expect(doc).toContain('<\\/script>')
  })

  it('escapes HTML comment openers and closing style tags in user input', () => {
    const doc = buildPreviewDocument(
      '',
      'a{} </style><script>x</script>',
      'var c = "<!--"',
      'https://a.test'
    )
    expect(doc).toContain('<\\/style>')
    expect(doc).toContain('<\\!--')
  })

  it('cannot be broken out of through the origin literal', () => {
    const doc = buildPreviewDocument('', '', '', 'https://a.test"</script><script>alert(1)')
    expect((doc.match(/<\/script>/gi) ?? []).length).toBe(2)
  })

  it('runs the escaped user JS with identical string semantics', () => {
    const user = 'var s = "</script>"; window.__out = s'
    const doc = buildPreviewDocument('', '', user, 'https://a.test')
    const inner = doc.split('try {')[1].split('} catch')[0]
    const w: Record<string, unknown> = {}
    new Function('window', inner)(w)
    expect(w.__out).toBe('</script>')
  })
})

describe('parsePreviewMessage', () => {
  it('accepts a well-formed error message', () => {
    expect(parsePreviewMessage({ type: 'error', message: 'boom' })).toEqual({
      type: 'error',
      message: 'boom',
    })
  })

  it.each([
    null,
    undefined,
    'error',
    5,
    {},
    { type: 'x', message: 'm' },
    { type: 'error', message: 7 },
  ])('rejects %p', (bad) => {
    expect(parsePreviewMessage(bad)).toBeNull()
  })

  it('truncates oversized messages', () => {
    const parsed = parsePreviewMessage({ type: 'error', message: 'x'.repeat(10000) })
    expect(parsed?.message).toHaveLength(2000)
  })
})

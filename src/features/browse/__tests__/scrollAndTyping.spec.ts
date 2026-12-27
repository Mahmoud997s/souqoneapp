import { BROWSE } from '../browseTokens'
import { headEnd, headerShare, headShare, settlePoint } from '../hooks/useBrowseScroll'
import { lettersOf, nextStep } from '../hooks/useTypingHint'

describe('the pinned header', () => {
  const COVER = BROWSE.pinned.height + BROWSE.quick.height

  it('is in fully where the circles reach it, and never needs less than a short scroll', () => {
    expect(headEnd(COVER + 104)).toBe(100)
    expect(headEnd(20)).toBe(40)
  })

  it('comes in while the page’s own first lines go, and neither shows with the other in full', () => {
    expect([0, 30, 60, 90, 200].map((y) => headerShare(y, 100))).toEqual([0, 0, 0.5, 1, 1])
    expect(headShare(4, 100)).toBe(1)
    expect(headShare(64, 100)).toBe(0)
  })

  it.each([
    ['at the top', 0, null],
    ['a little under it', 20, 0],
    ['nearer the header’s end', 70, 100],
    ['past it, among the ads', 400, null],
  ])('a scroll that stops %s goes on to the nearer look', (_case, y, point) => {
    expect(settlePoint(y, 100)).toBe(point)
  })
})

describe('the words the search bar writes', () => {
  const lines = [['ا', 'ب'], ['ج']]

  /** The field as it is read at each step, from the start until the first line comes round again. */
  function written(): string[] {
    const seen: string[] = []
    let step = { line: 0, letters: 0, isErasing: false }
    do {
      step = nextStep(step, lines).step
      seen.push(lines[step.line].slice(0, step.letters).join(''))
    } while (step.line !== 0 || step.letters !== 0)
    return seen
  }

  it('writes a line, erases it and goes on to the next, round and round', () => {
    expect(written()).toEqual(['ا', 'اب', 'ا', '', 'ج', ''])
  })

  it('a full line stays long enough to be read', () => {
    expect(nextStep({ line: 0, letters: 1, isErasing: false }, lines).ms).toBeGreaterThanOrEqual(1500)
  })

  it('a letter is never written without its marks', () => {
    expect(lettersOf('تدوّر')).toEqual(['ت', 'د', 'وّ', 'ر'])
  })
})

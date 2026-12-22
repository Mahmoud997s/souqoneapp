import { normalizeAndMerge } from './normalizeAndMerge'

describe('normalizeAndMerge — version propagation', () => {
  it('carries the server version of every section whose owner changes its status', () => {
    const result = normalizeAndMerge({
      cars: [{ id: 'car-1', title: 'Car 1', status: 'ACTIVE', version: 4 }],
      buses: [{ id: 'bus-1', title: 'Bus 1', status: 'ACTIVE', version: 7 }],
      equipment: [{ id: 'eq-1', title: 'Eq 1', status: 'ACTIVE', version: 3 }],
      parts: [{ id: 'part-1', title: 'Part 1', status: 'ACTIVE', version: 5 }],
      services: [{ id: 'srv-1', title: 'Service 1', status: 'ACTIVE', version: 2 }],
    })

    const versionOf = (id: string) => result.find((item) => item.id === id)?.version
    expect(versionOf('car-1')).toBe(4)
    expect(versionOf('bus-1')).toBe(7)
    expect(versionOf('eq-1')).toBe(3)
    expect(versionOf('part-1')).toBe(5)
    expect(versionOf('srv-1')).toBe(2)
  })

  it.each([
    ['missing', undefined],
    ['zero', 0],
    ['a fraction', 1.5],
    ['a string', '3'],
  ])('leaves the version unset when the row has %s, instead of making one up', (_case, version) => {
    const result = normalizeAndMerge({
      cars: [{ id: 'car-x', title: 'Car', status: 'ACTIVE', version }],
      parts: [{ id: 'part-x', title: 'Part', status: 'ACTIVE', version }],
    })

    expect(result.find((item) => item.id === 'car-x')?.version).toBeUndefined()
    expect(result.find((item) => item.id === 'part-x')?.version).toBeUndefined()
  })
})

describe('normalizeAndMerge — one item per server row', () => {
  it('returns the same item for a row the cache kept, and a new item for a changed row', () => {
    const kept = { id: 'op-1', title: 'Op 1', status: 'ACTIVE', isAvailableForWork: true }
    const before = { id: 'op-2', title: 'Op 2', status: 'ACTIVE', isAvailableForWork: true }
    const after = { ...before, isAvailableForWork: false }

    const first = normalizeAndMerge({ operators: [kept, before] })
    const second = normalizeAndMerge({ operators: [kept, after] })

    const byId = (items: typeof first, id: string) => items.find((item) => item.id === id)
    expect(byId(second, 'op-1')).toBe(byId(first, 'op-1'))
    expect(byId(second, 'op-2')).not.toBe(byId(first, 'op-2'))
    expect(byId(second, 'op-2')?.raw).toBe(after)
  })
})

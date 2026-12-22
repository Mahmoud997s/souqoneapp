/** Keeps the first item of each key, in the same order. */
export function uniqueBy<Item>(items: readonly Item[], keyOf: (item: Item) => string): Item[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = keyOf(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The items of a list read page by page, each one once. The server cuts the pages by number, so an
 * ad published while the user scrolls pushes the last ad of a page to the start of the next one.
 */
export function itemsOfPages<Page, Item extends { id: string }>(
  pages: readonly Page[] | undefined,
  itemsOf: (page: Page) => readonly Item[],
): Item[] {
  return uniqueBy(pages?.flatMap(itemsOf) ?? [], ({ id }) => id)
}

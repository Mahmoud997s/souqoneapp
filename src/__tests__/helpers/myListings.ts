import type { MyListingCardHandlers, MyListingItem } from '../../types/my-listings.types'
import type { ActionSheetConfig } from '../../store/toastStore'
import { normalizeAndMerge, type RawEntitiesBundle } from '../../utils/normalizeAndMerge'

/** One of the owner's listings, built from a server row by the app's own merge. */
export function myListing(section: Exclude<keyof RawEntitiesBundle, 'jobs'>, row: Record<string, unknown> = {}): MyListingItem {
  const [item] = normalizeAndMerge({
    [section]: [{ id: 'mine', status: 'ACTIVE', dealType: 'SALE', version: 2, title: 'إعلان', images: [], ...row }],
  })
  return item
}

export function cardHandlers(changes: Partial<MyListingCardHandlers> = {}): MyListingCardHandlers {
  return { onOpen: jest.fn(), onEdit: jest.fn(), onMenu: jest.fn(), isBusy: () => false, ...changes }
}

/** Presses one choice of a menu, by its words. */
export function chooseFrom({ options }: ActionSheetConfig, words: string): void {
  const option = options.find(({ text }) => text === words)
  if (!option?.onPress) throw new Error(`The menu has no "${words}": ${options.map(({ text }) => text).join(', ')}`)
  option.onPress()
}

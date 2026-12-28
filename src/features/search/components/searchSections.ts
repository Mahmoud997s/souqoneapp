import { createContext } from 'react'
import type { BrowseId } from '../../browse/model/section'

/** Opens a section of the search from a row of its list. */
export const OpenSection = createContext<(section: BrowseId) => void>(() => {})

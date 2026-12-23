import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { fieldsOf } from '../../../utils/fields'

/**
 * Where the home ranks "near you" from. Kept on the phone only and for the home only: a wilaya picked here never changes the
 * profile.
 *
 * - `manual`: a wilaya picked in the header's sheet.
 * - `gps`: the phone's place while the app is open. The point itself is never
 *   saved; it is read again on each open, and only a rounded copy is sent.
 * - `none`: nothing chosen; the server falls back to the profile's governorate.
 */
export type HomeLocationChoice = ({ kind: 'manual' } & PickedWilaya) | { kind: 'gps' } | { kind: 'none' }

export interface PickedWilaya {
  wilayaId: number
  wilayaName: string
  governorateId: number
  governorateName: string
}

export const HOME_LOCATION_STORAGE_KEY = 'home-location:v1'

interface Saved {
  choice: HomeLocationChoice
  introSeen: boolean
}

interface HomeLocationState extends Saved {
  /** True once the saved choice was read from the phone (or found missing). */
  hydrated: boolean
  hydrate: () => Promise<void>
  setChoice: (choice: HomeLocationChoice) => void
  /** Forgets the place when the account leaves this phone; the explainer stays seen. */
  forgetChoice: () => Promise<void>
  /** The first-open explainer was answered or put off; it never opens by itself again. */
  markIntroSeen: () => void
}

const DEFAULTS: Saved = { choice: { kind: 'none' }, introSeen: false }

function isChoice(value: unknown): value is HomeLocationChoice {
  const { kind, wilayaId, governorateId, wilayaName, governorateName } = fieldsOf(value)
  if (kind === 'none' || kind === 'gps') return true
  return (
    kind === 'manual' &&
    Number.isInteger(wilayaId) &&
    Number.isInteger(governorateId) &&
    typeof wilayaName === 'string' &&
    typeof governorateName === 'string'
  )
}

/** Reads what was saved; anything unreadable counts as nothing saved. */
export function parseSaved(raw: string | null): Saved {
  if (!raw) return DEFAULTS
  try {
    const { choice, introSeen } = fieldsOf(JSON.parse(raw))
    return { choice: isChoice(choice) ? choice : DEFAULTS.choice, introSeen: introSeen === true }
  } catch {
    return DEFAULTS
  }
}

function save({ choice, introSeen }: Saved): Promise<void> {
  return AsyncStorage.setItem(HOME_LOCATION_STORAGE_KEY, JSON.stringify({ choice, introSeen }))
}

let hydrating: Promise<void> | null = null

export const useHomeLocationStore = create<HomeLocationState>((set, get) => ({
  ...DEFAULTS,
  hydrated: false,
  hydrate: () => {
    if (get().hydrated) return Promise.resolve()
    hydrating ??= AsyncStorage.getItem(HOME_LOCATION_STORAGE_KEY)
      .catch(() => null)
      .then((raw) => {
        // A choice made while the read was running wins over what was saved.
        if (!get().hydrated) set({ ...parseSaved(raw), hydrated: true })
      })
      .finally(() => {
        hydrating = null
      })
    return hydrating
  },
  setChoice: (choice) => {
    set({ choice, introSeen: true, hydrated: true })
    save(get()).catch(() => {})
  },
  forgetChoice: async () => {
    await get().hydrate()
    set({ choice: DEFAULTS.choice })
    await save(get())
  },
  markIntroSeen: () => {
    if (get().introSeen) return
    set({ introSeen: true })
    save(get()).catch(() => {})
  },
}))

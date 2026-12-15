import { POPULAR_PART_MAKES } from '../constants/parts'

/** A brand as the app knows it from the API (`useBrands`). */
export interface MakeCatalogEntry {
  id: string | number
  name?: string | null
  nameAr?: string | null
  slug?: string | null
}

export type MakeCatalog = ReadonlyArray<MakeCatalogEntry>

export const ALL_MAKES_ID = 'all'
export const DEFAULT_ALL_MAKES_LABEL = 'متوافق مع الجميع'

export interface ResolveMakeOptions {
  /** Wording for the "compatible with every make" entry. Defaults to DEFAULT_ALL_MAKES_LABEL. */
  allLabel?: string
}

const clean = (value?: string | null): string => (typeof value === 'string' ? value.trim() : '')

/**
 * Turns a stored make id into the text the user should read.
 *
 * Order: the "all" marker, then the API catalog (by id, then by slug), then the
 * built-in popular list. Returns `null` when the id is unknown: callers must
 * hide that entry. A raw id is never a valid label.
 */
export function resolveMakeLabel(
  id: unknown,
  catalog: MakeCatalog = [],
  options?: ResolveMakeOptions
): string | null {
  const key = String(id ?? '').trim()
  if (!key) return null

  if (key.toLowerCase() === ALL_MAKES_ID) return options?.allLabel ?? DEFAULT_ALL_MAKES_LABEL

  const lower = key.toLowerCase()
  const fromApi =
    catalog.find((b) => String(b.id) === key) ??
    catalog.find((b) => clean(b.name).toLowerCase() === lower) ??
    catalog.find((b) => clean(b.slug).toLowerCase() === lower)
  if (fromApi) {
    const label = clean(fromApi.nameAr) || clean(fromApi.name)
    if (label) return label
  }

  const fromLocal = POPULAR_PART_MAKES.find((m) => m.id.toLowerCase() === lower)
  return fromLocal ? fromLocal.label : null
}

export interface ResolvedMakes {
  /** Ids that could be resolved, in the original order. */
  ids: string[]
  /** Labels, parallel to `ids`. */
  labels: string[]
}

/** Resolves a list of ids and drops the ones that cannot be named. Order and alignment are kept. */
export function resolveMakes(
  ids: ReadonlyArray<unknown>,
  catalog: MakeCatalog = [],
  options?: ResolveMakeOptions
): ResolvedMakes {
  const out: ResolvedMakes = { ids: [], labels: [] }
  for (const raw of ids) {
    const label = resolveMakeLabel(raw, catalog, options)
    if (label === null) continue
    out.ids.push(String(raw))
    out.labels.push(label)
  }
  return out
}

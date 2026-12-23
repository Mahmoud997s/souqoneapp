import { useRef } from 'react'
import { reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'

/** Rows that did not change keep their object, so a new page or a removed listing draws only the rows it touched. */
export function useReusedRows(next: readonly HomeRow[]): readonly HomeRow[] {
  const last = useRef<readonly HomeRow[]>([])
  last.current = reuseHomeRows(last.current, next)
  return last.current
}

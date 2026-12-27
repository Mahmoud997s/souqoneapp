import { useMemo } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Option, OptionList } from '../../model/section'

/** A list that the server gives, with a way to ask again when it did not come. */
export function useServerList<Item>(query: UseQueryResult<Item[]>, toOptions: (items: Item[]) => Option[]): OptionList {
  const { data, isLoading, isError, refetch } = query
  return useMemo(
    () => ({ options: data ? toOptions(data) : [], isLoading, retry: isError ? () => void refetch() : undefined }),
    [data, isLoading, isError, refetch, toOptions],
  )
}

/** What people look for most first, and then the rest as they came. */
export function firstOnes<Item>(items: readonly Item[], first: readonly string[], nameOf: (item: Item) => string): Item[] {
  const leading = first.flatMap((name) => items.filter((item) => nameOf(item) === name))
  return [...leading, ...items.filter((item) => !leading.includes(item))]
}

/** Some of the server's words, in this order, each as the page says it. */
export const optionsOf = (labels: Record<string, string>, values: readonly string[]): Option[] =>
  values.map((value) => ({ value, label: labels[value] ?? value }))

/** Some of the server's words, each with an icon, in the order of the icons. */
export const iconedOptions = (labels: Record<string, string>, icons: Record<string, Option['icon']>): Option[] =>
  optionsOf(labels, Object.keys(icons)).map((option) => ({ ...option, icon: icons[option.value] }))

const PHOTO = { width: 74, height: 49 }

/** The kinds of a section's vehicles, in the order of their pictures. */
export const picturedOptions = (labels: Record<string, string>, images: Record<string, number>): Option[] =>
  optionsOf(labels, Object.keys(images)).map((option) => ({ ...option, picture: { ...PHOTO, image: images[option.value] } }))

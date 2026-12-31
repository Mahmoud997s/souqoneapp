import type { Block, FormValues } from './types'

/** The names a block shows errors under. */
export const namesOf = (block: Block): readonly string[] => {
  if (block.kind === 'card') return block.fields.flatMap(namesOf)
  return block.kind === 'own' ? block.names : [block.name]
}

export const isShown = (block: Block, values: FormValues) => !block.when || block.when(values)

import { useMyOperators } from '../../../../hooks/useEquipment'
import { useAuthStore } from '../../../../store/authStore'

export interface MyOperatorCard {
  id: string
  /** Everyone sees it in the directory. */
  isShown: boolean
}

/** The reader's own card in the directory, null for who has none, or undefined until the server has said. */
export function useMyOperatorCard(): MyOperatorCard | null | undefined {
  const isLoggedIn = useAuthStore((auth) => auth.isLoggedIn)
  const { data, isError } = useMyOperators(isLoggedIn)
  if (!isLoggedIn) return null
  // With no answer the page offers to register, and the form knows by itself who has a card.
  if (!data) return isError ? null : undefined
  const [card] = data
  if (!card) return null
  return { id: card.id, isShown: card.status === 'ACTIVE' && !card.hiddenByModeration && !card.hiddenByOwnerStatus }
}

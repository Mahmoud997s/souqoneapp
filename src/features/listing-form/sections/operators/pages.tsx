import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { ListingStates } from '../../../../components/states/ListingStates'
import { useMyOperators } from '../../../../hooks/useEquipment'
import { useAuthStore } from '../../../../store/authStore'
import { AddPage } from '../../pages/AddPage'
import { leaveTo } from '../../pages/EditGate'
import { EditPage } from '../../pages/EditPage'
import { OPERATOR_SECTION } from './section'

/** An account holds one card: whoever has one is taken to edit it instead of adding another. */
export function OperatorAddPage() {
  const user = useAuthStore((state) => state.user)
  const { data: cards, isLoading } = useMyOperators(Boolean(user))
  const [mayAdd, setMayAdd] = useState(false)
  const existingId = cards?.[0]?.id

  useEffect(() => {
    // Decided once: publishing gives the account its card, which must not take the success page away.
    if (mayAdd || isLoading) return
    if (existingId) router.replace({ pathname: '/equipment/operators/edit/[id]', params: { id: existingId } })
    else setMayAdd(true)
  }, [mayAdd, isLoading, existingId])

  if (mayAdd) return <AddPage section={OPERATOR_SECTION} />
  return (
    <View style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      <ListingStates kind="loading" onBack={leaveTo(OPERATOR_SECTION.routes.browse)} />
    </View>
  )
}

export const OperatorEditPage = () => <EditPage section={OPERATOR_SECTION} />

const s = StyleSheet.create({ fill: { flex: 1 } })

import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { ListingStates } from '../../../../components/states/ListingStates'
import { useMyOperators } from '../../../../hooks/useEquipment'
import { useAuthStore } from '../../../../store/authStore'
import { AddPage } from '../../pages/AddPage'
import { failureKindOf, leaveTo } from '../../pages/EditGate'
import { EditPage } from '../../pages/EditPage'
import { OPERATOR_SECTION } from './section'

/** An account holds one card: whoever has one is taken to edit it instead of adding another. */
export function OperatorAddPage() {
  const user = useAuthStore((state) => state.user)
  const { data: cards, isLoading, error, refetch } = useMyOperators(Boolean(user))
  const [mayAdd, setMayAdd] = useState(false)
  const existingId = cards?.[0]?.id
  // Not knowing whether there is a card is not the same as having none.
  const isUnknown = !cards && Boolean(error)

  useEffect(() => {
    // Decided once: publishing gives the account its card, which must not take the success page away.
    if (mayAdd || isLoading || isUnknown) return
    if (existingId) router.replace({ pathname: '/equipment/operators/edit/[id]', params: { id: existingId } })
    else setMayAdd(true)
  }, [mayAdd, isLoading, isUnknown, existingId])

  if (mayAdd) return <AddPage section={OPERATOR_SECTION} />
  const onBack = leaveTo(OPERATOR_SECTION.routes.browse)
  return (
    <View style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      {isUnknown ? (
        <ListingStates
          kind={failureKindOf(error)}
          title="تعذر التأكد من بطاقتك"
          subtitle="لكل حساب بطاقة واحدة، فنتأكد قبل إضافة جديدة. أعد المحاولة."
          onRetry={() => void refetch()}
          onBack={onBack}
        />
      ) : (
        <ListingStates kind="loading" onBack={onBack} />
      )}
    </View>
  )
}

export const OperatorEditPage = () => <EditPage section={OPERATOR_SECTION} />

const s = StyleSheet.create({ fill: { flex: 1 } })

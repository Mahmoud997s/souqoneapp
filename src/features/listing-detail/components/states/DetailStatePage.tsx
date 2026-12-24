import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { brandHeaderHeight } from '../../../../components/navigation/BrandHeader'
import { StateBlock } from '../../../../components/states/StateBlock'
import { Colors } from '../../../../constants/colors'
import { DETAIL_STATE_TEXTS } from '../../../../constants/listing-detail/stateTexts'
import { useSectionSuggestions, type SimilarSection } from '../../../../hooks/listing-detail/useSimilarCards'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { DetailFailure } from '../../model/detailStatus'
import { BarButton, BottomBar } from '../bars/BottomBar'
import { DetailHeader } from '../hero/DetailHeader'
import { CardRow } from '../parts/CardRow'

export interface DetailStatePageProps {
  failure: DetailFailure
  section: SimilarSection
  browseRoute: string
  /** Names the section's list on the button that opens it. */
  browseLabel: string
  onRetry: () => void
  onBack: () => void
}

/** What a gone ad offers instead: other ads of its section. */
function Suggestions({ section, onBrowse }: { section: SimilarSection; onBrowse: () => void }) {
  const { data } = useSectionSuggestions(section)
  if (!data || data.length === 0) return null
  return <CardRow testID="detail-suggestions" title="قد يهمك أيضاً" items={data} onSeeAll={onBrowse} />
}

function Actions({ failure, browseLabel, onRetry, onBrowse }: Pick<DetailStatePageProps, 'failure' | 'browseLabel' | 'onRetry'> & { onBrowse: () => void }) {
  if (failure === 'notFound') {
    return (
      <BottomBar testID="detail-state-actions">
        <BarButton testID="detail-browse" label={browseLabel} icon="compass-outline" onPress={onBrowse} />
      </BottomBar>
    )
  }
  return (
    <BottomBar testID="detail-state-actions">
      <BarButton testID="detail-retry" label="إعادة المحاولة" icon="refresh" onPress={onRetry} />
      {failure === 'offline' ? null : (
        <BarButton testID="detail-support" look="soft" label="الدعم الفني" icon="headset-outline" onPress={openSupportMail} />
      )}
    </BottomBar>
  )
}

/** Stands in place of an ad that cannot be shown: what happened, and what to do. */
export function DetailStatePage({ failure, section, browseRoute, browseLabel, onRetry, onBack }: DetailStatePageProps) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const browse = () => router.push(toExpoHref(browseRoute))
  const isGone = failure === 'notFound'
  return (
    <View style={s.page}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingTop: brandHeaderHeight(insets.top) + 40 }]}
      >
        {isGone ? (
          <StateBlock
            testID="detail-state-notFound"
            art="empty"
            title="الإعلان غير متاح حالياً"
            text="ربما أُغلق الإعلان أو حذفه صاحبه."
          />
        ) : (
          <StateBlock
            testID={`detail-state-${failure}`}
            art={failure === 'offline' ? 'offline' : 'server'}
            {...DETAIL_STATE_TEXTS[failure]}
            isAlert
          />
        )}
        {isGone ? <Suggestions section={section} onBrowse={browse} /> : null}
      </ScrollView>
      <Actions failure={failure} browseLabel={browseLabel} onRetry={onRetry} onBrowse={browse} />
      <DetailHeader title="تفاصيل الإعلان" onBack={onBack} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  content: { gap: 32, paddingBottom: 24 },
})

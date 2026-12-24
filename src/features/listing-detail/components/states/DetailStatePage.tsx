import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { BrandBar, useBrandBarHeight } from '../../../../components/navigation/BrandBar'
import { BrandHeaderButton } from '../../../../components/navigation/BrandHeader'
import { useGlassSupport } from '../../../../components/navigation/glassSupport'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'
import { Colors } from '../../../../constants/colors'
import { DETAIL_STATE_TEXTS } from '../../../../constants/listing-detail/stateTexts'
import { useSectionSuggestions, type SimilarSection } from '../../../../hooks/listing-detail/useSimilarCards'
import { toExpoHref } from '../../../../navigation/authRedirect'
import type { DetailFailure } from '../../model/detailStatus'
import { openSupportMail } from '../../../../utils/openSupportMail'
import { CardRow } from '../parts/CardRow'

export interface DetailStatePageProps {
  failure: DetailFailure
  section: SimilarSection
  browseRoute: string
  onRetry: () => void
  onBack: () => void
}

function Failed({ failure, onRetry }: { failure: Exclude<DetailFailure, 'notFound'>; onRetry: () => void }) {
  const isOffline = failure === 'offline'
  return (
    <StateBlock testID={`detail-state-${failure}`} art={isOffline ? 'offline' : 'server'} {...DETAIL_STATE_TEXTS[failure]} isAlert>
      <StateButton testID="detail-retry" label="إعادة المحاولة" icon="refresh" onPress={onRetry} />
      {isOffline ? null : (
        <StateButton testID="detail-support" look="soft" label="الدعم الفني" icon="headset-outline" onPress={openSupportMail} />
      )}
    </StateBlock>
  )
}

function Gone({ section, browseRoute, onBack }: Pick<DetailStatePageProps, 'section' | 'browseRoute' | 'onBack'>) {
  const router = useRouter()
  const { data: suggestions } = useSectionSuggestions(section)
  const browse = () => router.push(toExpoHref(browseRoute))
  return (
    <View style={s.gone}>
      <StateBlock
        testID="detail-state-notFound"
        art="empty"
        title="الإعلان غير متاح حالياً"
        text="ربما بيع أو أزاله صاحبه. تصفح إعلانات أخرى."
      >
        <StateButton testID="detail-browse" label="تصفح" icon="search" onPress={browse} />
        <StateButton testID="detail-back" look="soft" label="رجوع" icon="arrow-forward" onPress={onBack} />
      </StateBlock>
      {suggestions && suggestions.length > 0 ? (
        <CardRow testID="detail-suggestions" title="قد يهمك أيضاً" items={suggestions} onSeeAll={browse} />
      ) : null}
    </View>
  )
}

/** Stands in place of an ad that cannot be shown: what happened, and what to do. */
export function DetailStatePage({ failure, section, browseRoute, onRetry, onBack }: DetailStatePageProps) {
  const barHeight = useBrandBarHeight()
  const glassSupport = useGlassSupport()
  return (
    <View style={s.page}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingTop: barHeight + 48 }]}>
        {failure === 'notFound' ? (
          <Gone section={section} browseRoute={browseRoute} onBack={onBack} />
        ) : (
          <Failed failure={failure} onRetry={onRetry} />
        )}
      </ScrollView>
      <BrandBar
        testID="detail-state-bar"
        start={
          <BrandHeaderButton
            testID="nav-back-button"
            label="الرجوع"
            icon="arrow-forward-outline"
            glassSupport={glassSupport}
            onPress={onBack}
          />
        }
      />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  content: { paddingBottom: 24 },
  gone: { gap: 32 },
})

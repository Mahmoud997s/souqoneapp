import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { brandHeaderHeight } from '../../../../components/navigation/BrandHeader'
import type { StateArtKind } from '../../../../components/states/StateArt'
import { StateBlock } from '../../../../components/states/StateBlock'
import { Colors } from '../../../../constants/colors'
import { DETAIL_STATE_TEXTS } from '../../../../constants/listing-detail/stateTexts'
import { useSectionSuggestions } from '../../data/useSimilarCards'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { DetailSection, DetailSubject } from '../../model/detailSection'
import type { DetailFailure } from '../../model/detailStatus'
import { BarButton, BottomBar } from '../bars/BottomBar'
import { DetailHeader } from '../hero/DetailHeader'
import { CardRow } from '../parts/CardRow'

export interface DetailStatePageProps {
  failure: DetailFailure
  kind: DetailSection
  onRetry: () => void
  onBack: () => void
}

interface StateLook {
  art: StateArtKind
  title: string
  text: string
  isAlert: boolean
}

/** What happened, drawn and said in the words of what the page is about. */
function lookOf(failure: DetailFailure, subject: DetailSubject): StateLook {
  if (failure === 'notFound') {
    return { art: 'empty', title: `${subject.noun} غير متاح حالياً`, text: subject.goneText, isAlert: false }
  }
  if (failure === 'offline') return { art: 'offline', ...subject.offline, isAlert: true }
  const words = failure === 'timeout' ? DETAIL_STATE_TEXTS.timeout : subject.loadError
  return { art: 'server', ...words, isAlert: true }
}

interface GoneProps {
  kind: DetailSection
  onBrowse: () => void
}

/** A gone ad: what happened, and others of its section to look at instead, once they are read. */
function Gone({ kind, onBrowse }: GoneProps) {
  const { subject, section } = kind
  const { data } = useSectionSuggestions(section)
  const others = data ?? []
  const look = lookOf('notFound', subject)
  return (
    <>
      <StateBlock testID="detail-state-notFound" {...look} text={others.length > 0 ? `${look.text} ${subject.goneOffer}` : look.text} />
      {others.length > 0 ? (
        <CardRow testID="detail-suggestions" title={subject.suggestionsTitle} items={others} onSeeAll={onBrowse} />
      ) : null}
    </>
  )
}

interface ActionsProps extends Pick<DetailStatePageProps, 'failure' | 'onRetry'> {
  browseLabel: string
  onBrowse: () => void
}

function Actions({ failure, browseLabel, onRetry, onBrowse }: ActionsProps) {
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
export function DetailStatePage({ failure, kind, onRetry, onBack }: DetailStatePageProps) {
  const { subject, browseRoute, browseLabel } = kind
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const browse = () => router.push(toExpoHref(browseRoute))
  return (
    <View style={s.page}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingTop: brandHeaderHeight(insets.top) + 40 }]}
      >
        {failure === 'notFound' ? (
          <Gone kind={kind} onBrowse={browse} />
        ) : (
          <StateBlock testID={`detail-state-${failure}`} {...lookOf(failure, subject)} />
        )}
      </ScrollView>
      <Actions failure={failure} browseLabel={browseLabel} onRetry={onRetry} onBrowse={browse} />
      <DetailHeader title={subject.header} onBack={onBack} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  content: { gap: 32, paddingBottom: 24 },
})

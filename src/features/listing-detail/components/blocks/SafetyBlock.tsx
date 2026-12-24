import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ReportListingRow } from '../../../../components/moderation/ReportListingRow'
import { SupportHelpButton } from '../../../../components/ui/SupportHelpButton'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { ReportableListingModel } from '../../../../types/moderation.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

export interface SafetyBlockProps {
  /** What a report is about, as in «الإبلاغ عن الملف». */
  noun: string
  title: string
  tips: readonly string[]
  /** Null on the owner's own ad: they have nothing to report. */
  reportModel: ReportableListingModel | null
  listingId: string
  redirectPath: string
}

/** How to stay safe, and where to turn: report the ad or write to support. */
export function SafetyBlock({ noun, title, tips, reportModel, listingId, redirectPath }: SafetyBlockProps) {
  return (
    <BlockCard testID="detail-safety" title={title} icon="shield-checkmark-outline">
      <View style={s.tips}>
        {tips.map((tip) => (
          <View key={tip} style={s.tip}>
            <View style={s.dot} />
            <Text style={s.words} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {tip}
            </Text>
          </View>
        ))}
      </View>
      <View style={s.actions}>
        {reportModel ? (
          <ReportListingRow
            listingId={listingId}
            targetModel={reportModel}
            redirectPath={redirectPath}
            isOwner={false}
            label={`الإبلاغ عن ${noun}`}
            style={s.action}
          />
        ) : null}
        <SupportHelpButton variant="subtle" title="الدعم الفني" style={[s.action, s.support]} />
      </View>
    </BlockCard>
  )
}

const s = StyleSheet.create({
  tips: { gap: 6 },
  tip: { flexDirection: 'row', gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: Colors.primary },
  words: { flex: 1, ...detailText.body },
  actions: { flexDirection: 'row', gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  action: { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0 },
  support: { paddingVertical: 8 },
})

import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ReportListingRow } from '../../../../components/moderation/ReportListingRow'
import { SupportHelpButton } from '../../../../components/ui/SupportHelpButton'
import { CardSystem } from '../../../../constants/cardSystem'
import type { ReportableListingModel } from '../../../../types/moderation.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

export interface SafetyBlockProps {
  title: string
  tips: readonly string[]
  /** Null on the owner's own ad: they have nothing to report. */
  reportModel: ReportableListingModel | null
  listingId: string
  redirectPath: string
}

/** How to stay safe, and where to turn: report the ad or write to support. */
export function SafetyBlock({ title, tips, reportModel, listingId, redirectPath }: SafetyBlockProps) {
  return (
    <BlockCard testID="detail-safety" title={title}>
      {tips.map((tip) => (
        <Text key={tip} style={detailText.body} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {`• ${tip}`}
        </Text>
      ))}
      <View style={s.actions}>
        {reportModel ? (
          <ReportListingRow
            listingId={listingId}
            targetModel={reportModel}
            redirectPath={redirectPath}
            isOwner={false}
            label="الإبلاغ عن الإعلان"
            style={s.action}
          />
        ) : null}
        <SupportHelpButton variant="subtle" title="الدعم الفني" style={[s.action, s.support]} />
      </View>
    </BlockCard>
  )
}

const s = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0 },
  support: { paddingVertical: 8 },
})

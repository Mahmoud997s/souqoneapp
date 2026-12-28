import React, { Fragment } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { MoreAdsError, MoreAdsLoading } from '../../../../components/states/MoreAds'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Fonts, Typography } from '../../../../constants/typography'
import { openSupportMail } from '../../../../utils/openSupportMail'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { BrowseListState } from '../../hooks/useBrowseList'
import type { BrowseSection } from '../../model/section'
import { SectionBannerCard } from './SectionBannerCard'

interface BrowseFooterProps {
  list: Pick<BrowseListState, 'hasMore' | 'isMoreFailed' | 'isLoadingMore' | 'isLong' | 'retryMore'>
  section: BrowseSection
  onBackToTop: () => void
}

/**
 * What stands after the last ad: more on its way, or the section's own banner once there is no more. A list with no
 * banner ends with the line, however short it is.
 */
export function BrowseFooter({ list, section, onBackToTop }: BrowseFooterProps) {
  if (list.isMoreFailed && !list.isLoadingMore) {
    return <MoreAdsError testID="browse-more-error" notice={T.moreFailed} retryLabel={T.retry} onRetry={list.retryMore} />
  }
  if (list.hasMore) return <MoreAdsLoading testID="browse-loading-more" label={T.loadingMore} />
  const { End = Fragment } = section
  return (
    <View style={s.end}>
      {(list.isLong || !section.banner) && <EndLine onBackToTop={onBackToTop} />}
      <End>{section.banner && <SectionBannerCard banner={section.banner} onPress={section.addListing} />}</End>
      <Pressable testID="browse-support" style={s.support} onPress={openSupportMail} accessibilityRole="button">
        <Ionicons name="headset-outline" size={16} color={Colors.primaryStrong} />
        <Text style={s.quiet} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {`${T.help} `}
          <Text style={s.link}>{T.support}</Text>
        </Text>
      </Pressable>
    </View>
  )
}

function EndLine({ onBackToTop }: { onBackToTop: () => void }) {
  return (
    <View style={s.endLine} testID="browse-end">
      <Text style={s.quiet} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.end}
      </Text>
      <Pressable testID="browse-back-to-top" style={s.toTop} onPress={onBackToTop} hitSlop={8} accessibilityRole="button">
        <Ionicons name="arrow-up" size={16} color={Colors.primaryStrong} />
        <Text style={[s.quiet, s.link]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.backToTop}
        </Text>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  end: { paddingHorizontal: BROWSE.side },
  endLine: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toTop: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  support: { minHeight: 48, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  quiet: { ...Typography.label.bold, color: Colors.cardSecondary, writingDirection: 'rtl' },
  link: { fontFamily: Fonts.bold, color: Colors.primaryStrong },
})

import React, { memo } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { HOME_FEED_SECTIONS, type HomeFeedSection } from '../api/homeFeedTypes'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'

/** Section tabs inside the list header (plan 6.2). The look comes in phase 5. */
export const HomeSectionTabs = memo(function HomeSectionTabs({
  value,
  onChange,
}: {
  value: HomeFeedSection
  onChange: (section: HomeFeedSection) => void
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row} testID="home-section-tabs">
      {HOME_FEED_SECTIONS.map((section) => {
        const active = section === value
        return (
          <TouchableOpacity
            key={section}
            onPress={() => onChange(section)}
            style={[s.tab, active && s.tabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            testID={`home-tab-${section}`}
          >
            <Text style={[s.label, active && s.labelActive]}>{HOME_FEED_TEXTS.sections[section]}</Text>
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
})

const s = StyleSheet.create({
  row: { paddingHorizontal: Spacing.space4, paddingVertical: Spacing.space3, gap: Spacing.space2 },
  tab: {
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  label: { fontSize: 14, fontFamily: 'Almarai_400Regular', color: Colors.text },
  labelActive: { color: Colors.white },
})

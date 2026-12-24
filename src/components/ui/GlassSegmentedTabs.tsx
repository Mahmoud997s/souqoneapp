import React from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { GlassSurface, type GlassSupport } from '../navigation/glassSupport'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { PublicProfileTokens } from '../../constants/publicProfileTokens'
import { Typography, type TextTypography } from '../../constants/typography'

export interface SegmentedTabItem {
  key: string
  label: string
  count: number
  flexWeight?: number
  accessibilityLabel?: string
}

export interface GlassSegmentedTabsProps {
  tabs: readonly SegmentedTabItem[]
  selectedKey: string
  onSelect: (key: string) => void
  support?: GlassSupport
  testID?: string
  surfaceTestID?: string
  rowTestID?: string
  labelText?: TextTypography
  countText?: TextTypography
  minimumFontScale?: number
  style?: StyleProp<ViewStyle>
}

export function GlassSegmentedTabs({
  tabs,
  selectedKey,
  onSelect,
  support,
  testID = 'glass-segmented-tabs',
  surfaceTestID = 'glass-segmented-tabs-surface',
  rowTestID = 'glass-segmented-tabs-row',
  labelText = Typography.tiny.bold,
  countText = Typography.tiny.bold,
  minimumFontScale = 0.72,
  style,
}: GlassSegmentedTabsProps) {
  return (
    <View testID={testID} style={[s.track, style]}>
      <GlassSurface
        testID={surfaceTestID}
        variant="surface"
        borderRadius={PublicProfileTokens.topBarRadius}
        noBorder
        washColor={Colors.white}
        washOpacity={PublicProfileTokens.tabsWashOpacity}
        support={support}
      />
      <View testID={rowTestID} style={s.row}>
        {tabs.map((tab) => {
          const isSelected = selectedKey === tab.key
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelect(tab.key)}
              style={[s.tab, { flex: tab.flexWeight ?? 1 }, isSelected && s.tabSelected]}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={tab.accessibilityLabel ?? `${tab.label}، ${tab.count}`}
            >
              <Text
                style={[
                  s.label,
                  labelText,
                  isSelected && s.labelSelected,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={minimumFontScale}
              >
                {tab.label}
              </Text>
              <Text
                style={[
                  s.count,
                  countText,
                  isSelected && s.countSelected,
                ]}
                numberOfLines={1}
              >
                {tab.count}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  track: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: PublicProfileTokens.topBarRadius,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 2 },
  tab: {
    minWidth: 0,
    minHeight: PublicProfileTokens.tabsMinHeight,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 2,
    borderRadius: Radius.pill,
  },
  tabSelected: { backgroundColor: Colors.primary },
  label: {
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  labelSelected: { color: Colors.white },
  count: {
    textAlign: 'center',
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  countSelected: { color: Colors.white },
})

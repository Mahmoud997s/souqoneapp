import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { DETAIL, detailText } from './detailTokens'

export interface BlockCardProps {
  testID: string
  title?: string
  /** A count or a place at the far side of the title. */
  aside?: string
  children: React.ReactNode
}

/** The white card every part of the page stands in. */
export function BlockCard({ testID, title, aside, children }: BlockCardProps) {
  return (
    <View style={s.card} testID={testID}>
      {title ? (
        <View style={s.head}>
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {title}
          </Text>
          {aside ? (
            <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {aside}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: DETAIL.pageSide,
    padding: DETAIL.cardPadding,
    borderRadius: DETAIL.cardRadius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    gap: DETAIL.inner,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, ...detailText.title },
})

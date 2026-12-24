import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { DETAIL, detailText } from './detailTokens'

export interface BlockCardProps {
  testID: string
  title?: string
  /** A sign in a soft tile before the title. */
  icon?: React.ComponentProps<typeof Ionicons>['name']
  /** A count, a place or a small mark at the far side of the title. */
  aside?: React.ReactNode
  children?: React.ReactNode
}

/** The white card every part of the page stands in. */
export function BlockCard({ testID, title, icon, aside, children }: BlockCardProps) {
  return (
    <View style={s.card} testID={testID}>
      {title ? (
        <View style={s.head}>
          {icon ? (
            <View style={s.tile}>
              <Ionicons name={icon} size={16} color={Colors.primaryStrong} />
            </View>
          ) : null}
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {title}
          </Text>
          {typeof aside === 'string' ? (
            <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {aside}
            </Text>
          ) : (
            aside
          )}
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tile: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  title: { flex: 1, ...detailText.title },
})

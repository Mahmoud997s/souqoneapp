import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

const TONES = {
  warning: { icon: 'warning-outline', color: Colors.error, title: Colors.error },
  scheduled: { icon: 'time-outline', color: Colors.orangePrimary, title: Colors.warningText },
} as const

interface DeletionNoticeProps {
  testID: string
  tone: keyof typeof TONES
  title: string
  /** The date the account goes, when one is set. */
  date?: string
  text: string
}

/** The warning at the top of the page: an icon, what it is about and what it means. */
export function DeletionNotice({ testID, tone, title, date, text }: DeletionNoticeProps) {
  const look = TONES[tone]
  return (
    <View testID={testID} style={s.row}>
      <Ionicons name={look.icon} size={20} color={look.color} />
      <View style={s.column}>
        <Text style={[s.title, { color: look.title }]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
        {date ? (
          <Text style={[s.date, { color: look.title }]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {date}
          </Text>
        ) : null}
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {text}
        </Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.space3 },
  column: { flex: 1, gap: Spacing.space1 },
  title: { ...Typography.body.bold, textAlign: 'left', writingDirection: 'rtl' },
  date: { ...Typography.label.bold, textAlign: 'left', writingDirection: 'rtl' },
  text: { ...Typography.small.regular, color: Colors.slateBody, textAlign: 'left', writingDirection: 'rtl' },
})

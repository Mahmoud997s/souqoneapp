import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'

interface FormCardProps {
  id: string
  icon: IconName
  title: string
  note?: string
  /** A button at the end of the heading. */
  action?: React.ReactNode
  folded?: boolean
  /** A folded card opens by itself when something inside it is wrong. */
  hasError?: boolean
  children: React.ReactNode
}

export function FormCard({ id, icon, title, note, action, folded, hasError, children }: FormCardProps) {
  const [isOpened, setOpened] = useState(false)
  const isOpen = !folded || isOpened || Boolean(hasError)

  const head = (
    <View style={s.head}>
      <View style={s.icon}>
        <Ionicons name={icon} size={18} color={Colors.primaryStrong} />
      </View>
      <Text style={s.title}>{title}</Text>
      {note ? <Text style={s.note}>{note}</Text> : null}
      {action}
      {folded ? <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} /> : null}
    </View>
  )

  return (
    <View testID={`card-${id}`} style={s.card}>
      {folded ? (
        <Pressable
          testID={`fold-${id}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          onPress={() => setOpened(!isOpen)}
        >
          {head}
        </Pressable>
      ) : (
        head
      )}
      {isOpen ? children : null}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    gap: Spacing.space3,
    padding: Spacing.space4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, minHeight: 30 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
  },
  title: { flex: 1, ...Typography.lead.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  note: { ...Typography.tiny.bold, color: Colors.textMuted },
})

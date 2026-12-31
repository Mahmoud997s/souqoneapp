import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography } from '../../../constants/typography'
import type { IconName } from '../form/types'
import { look } from './look'

interface FormCardProps {
  id: string
  icon?: IconName
  /** Without one the card has no head. */
  title?: string
  note?: string
  /** A button at the end of the heading. */
  action?: React.ReactNode
  folded?: boolean
  /** A folded card opens by itself when something inside it is wrong. */
  hasError?: boolean
  /** Sits its parts closer, as the review's sections do. */
  isTight?: boolean
  children: React.ReactNode
}

export function FormCard({ id, icon, title, note, action, folded, hasError, isTight, children }: FormCardProps) {
  const [isOpened, setOpened] = useState(false)
  const isOpen = !folded || isOpened || Boolean(hasError)

  const head = title && icon ? (
    <View style={s.head}>
      <IconTile icon={icon} />
      <Text style={s.title}>{title}</Text>
      {note ? <Text style={s.note}>{note}</Text> : null}
      {action}
      {folded ? (
        <View style={isOpen ? s.opened : null}>
          <FormIcon name="down" size={18} color={Colors.formIconRest} />
        </View>
      ) : null}
    </View>
  ) : null

  return (
    <View testID={`card-${id}`} style={[s.card, isTight && s.tight]}>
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

/** The small square that names a card or a row. */
export function IconTile({ icon, size = 32 }: { icon: IconName; size?: number }) {
  return (
    <View style={[s.tile, { width: size, height: size, borderRadius: size / 3 }]}>
      <FormIcon name={icon} size={size > 32 ? 21 : 18} color={Colors.primaryStrong} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { ...look.card, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 30 },
  tight: { gap: 10 },
  opened: { transform: [{ rotate: '180deg' }] },
  tile: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.cardMintSurface },
  title: { flex: 1, ...look.cardTitle },
  note: { ...FormTypography.caption.bold, color: Colors.cardSecondary },
})

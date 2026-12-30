import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

interface ListCardProps {
  title?: string
  /** Drawn in a small tile before the title. */
  icon?: React.ComponentProps<typeof Ionicons>['name']
  testID?: string
  /** Form fields: spaced apart, with no lines between them. */
  fields?: boolean
  /** The rows. A line is drawn between them, and a child that renders nothing takes none. */
  children: React.ReactNode
}

/** A white card of rows, with an optional heading. */
export function ListCard({ title, icon, testID, fields, children }: ListCardProps) {
  return (
    <View style={[s.card, fields && s.fields]} testID={testID}>
      {title ? (
        <View style={[s.head, fields && s.fieldsHead]}>
          {icon ? (
            <View style={s.tile}>
              <Ionicons name={icon} size={14} color={Colors.primaryStrong} />
            </View>
          ) : null}
          <Text style={s.title} accessibilityRole="header">
            {title}
          </Text>
        </View>
      ) : null}
      {fields
        ? children
        : React.Children.toArray(children).map((child, index) => (
            <View key={React.isValidElement(child) ? child.key : index} style={index > 0 && s.divided}>
              {child}
            </View>
          ))}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space1,
  },
  fields: { padding: Spacing.space4, paddingVertical: Spacing.space4, gap: Spacing.space3 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, minHeight: Spacing.touch },
  fieldsHead: { minHeight: 28 },
  tile: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, ...Typography.lead.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  divided: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
})

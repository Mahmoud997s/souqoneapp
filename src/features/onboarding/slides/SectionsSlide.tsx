import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SectionPicture } from '../../../components/sections/SectionPicture'
import { HOME_CATEGORIES } from '../../../constants/homeCategories'
import type { SectionId } from '../../../constants/sectionNames'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

/** Each row's sections, and its share of the slide's height. */
const ROWS: readonly { ids: readonly SectionId[]; share: number; isWide: boolean }[] = [
  { ids: ['cars'], share: 190, isWide: true },
  { ids: ['buses', 'equipment'], share: 160, isWide: true },
  { ids: ['parts', 'services', 'operators'], share: 110, isWide: false },
]

/** Every section of the app as the home draws it, the big ones first. */
export function SectionsSlide() {
  return (
    <View style={s.rows}>
      {ROWS.map((row) => (
        <View key={row.ids[0]} style={[s.row, { flex: row.share }]}>
          {/* In the row's order, which is not the home's. */}
          {row.ids
            .flatMap((id) => HOME_CATEGORIES.filter((category) => category.id === id))
            .map((category) => (
              <View key={category.id} style={s.tile}>
                <SectionPicture
                  category={category}
                  pictureStyle={[s.picture, row.isWide ? s.widePicture : s.narrowPicture]}
                  labelStyle={s.label}
                />
              </View>
            ))}
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  rows: { flex: 1, gap: Spacing.space3 },
  row: { flexDirection: 'row', gap: Spacing.space2 },
  tile: { flex: 1 },
  picture: { flex: 1 },
  widePicture: { borderRadius: 20 },
  narrowPicture: { borderRadius: 16 },
  label: {
    marginTop: Spacing.space1,
    ...Typography.small.heavy,
  },
})

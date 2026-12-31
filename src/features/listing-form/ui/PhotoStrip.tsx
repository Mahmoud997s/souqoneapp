import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import type { FormPhoto } from '../../../utils/imageUpload'

interface PhotoStripProps {
  photos: readonly FormPhoto[]
  max: number
  /** The first photo is the ad's cover. */
  onChange: (photos: FormPhoto[]) => void
  onAdd: () => void
}

/** The photo being looked at, large, over the row of all of them. */
export function PhotoStrip({ photos, max, onChange, onAdd }: PhotoStripProps) {
  const [looked, setLooked] = useState(0)
  const index = Math.min(looked, photos.length - 1)
  const remove = () => onChange(photos.filter((_, i) => i !== index))
  const makeCover = () => {
    onChange([photos[index], ...photos.filter((_, i) => i !== index)])
    setLooked(0)
  }

  return (
    <View style={s.strip}>
      <View style={s.hero}>
        <Image source={{ uri: photos[index].uri }} style={s.fill} contentFit="cover" />
        {index === 0 ? <Text style={s.badge}>الرئيسية</Text> : null}
        <View style={s.actions}>
          <Pressable testID="remove-photo" accessibilityRole="button" accessibilityLabel="حذف هذه الصورة" onPress={remove} style={s.round}>
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          </Pressable>
        </View>
        <Text style={s.count}>{`${index + 1} من ${photos.length}`}</Text>
      </View>
      {index > 0 ? (
        <Pressable testID="make-cover" accessibilityRole="button" onPress={makeCover} style={s.cover}>
          <Ionicons name="star" size={18} color={Colors.primaryStrong} />
          <Text style={s.coverWord}>خليها الرئيسية</Text>
        </Pressable>
      ) : null}
      <View style={s.thumbs}>
        {photos.map((photo, i) => (
          <View key={`${photo.uri}-${i}`} style={s.cell}>
            <Pressable
              testID={`thumb-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`عرض الصورة ${i + 1}`}
              accessibilityState={{ selected: i === index }}
              onPress={() => setLooked(i)}
              style={[s.thumb, i === index && s.thumbOn]}
            >
              <Image source={{ uri: photo.uri }} style={s.fill} contentFit="cover" />
            </Pressable>
          </View>
        ))}
        {photos.length < max ? (
          <View style={s.cell}>
            <Pressable testID="add-photos" accessibilityRole="button" onPress={onAdd} style={[s.thumb, s.add]}>
              <Ionicons name="add" size={22} color={Colors.primaryStrong} />
              <Text style={s.addWord}>إضافة</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <Text style={s.total}>{`${photos.length} من ${countAr(max, COUNT_WORDS.photo)}`}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  strip: { gap: Spacing.space2 },
  hero: { aspectRatio: 4 / 3, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.page },
  fill: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: Spacing.space3,
    start: Spacing.space3,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: Colors.primaryStrong,
    ...Typography.small.heavy,
    color: Colors.white,
  },
  actions: { position: 'absolute', top: Spacing.space2, end: Spacing.space2, flexDirection: 'row', gap: Spacing.space2 },
  round: {
    width: Spacing.touch,
    height: Spacing.touch,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  count: {
    position: 'absolute',
    bottom: Spacing.space3,
    start: Spacing.space3,
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: Colors.scrimDark45,
    ...Typography.small.bold,
    color: Colors.white,
  },
  cover: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    borderRadius: Radius.md,
    backgroundColor: Colors.paleMint,
  },
  coverWord: { ...Typography.body.heavy, color: Colors.primaryStrong },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -Spacing.space1, rowGap: Spacing.space2 },
  cell: { width: '25%', paddingHorizontal: Spacing.space1 },
  thumb: { aspectRatio: 1, borderRadius: Radius.md, overflow: 'hidden', borderWidth: 2, borderColor: Colors.transparent },
  thumbOn: { borderColor: Colors.primaryStrong },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    backgroundColor: Colors.paleMint,
  },
  addWord: { ...Typography.tiny.heavy, color: Colors.primaryStrong },
  total: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'center' },
})

import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { roundShadow } from '../../../constants/shadows'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import type { FormPhoto } from '../../../utils/imageUpload'
import type { IconName } from '../form/types'
import { FormButton } from './FormButton'
import { cardShadow, look } from './look'

interface PhotoStripProps {
  photos: readonly FormPhoto[]
  max: number
  /** The first photo is the ad's cover. */
  onChange: (photos: FormPhoto[]) => void
  onAdd: () => void
  /** The photos just chosen are being read; the ones here stay on screen. */
  isAdding?: boolean
  /** Said under the photos, after their count. */
  note?: string
}

/** The photo being looked at, large, over the row of all of them. */
export function PhotoStrip({ photos, max, onChange, onAdd, isAdding, note }: PhotoStripProps) {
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
        {/* The key empties the view, so the photo looked at before never stands in for one still loading. */}
        <Image testID="hero-photo" source={{ uri: photos[index].uri }} recyclingKey={photos[index].uri} style={s.photo} contentFit="cover" />
        {index === 0 ? <Text style={s.badge}>الرئيسية</Text> : null}
        <View style={s.actions}>
          {index > 0 ? <Round testID="star-photo" label="تعيين كرئيسية" icon="star" onPress={makeCover} /> : null}
          {/* Last, so it stays in the corner: a second tap on the star, once gone, must not land on delete. */}
          <Round testID="remove-photo" label="حذف هذه الصورة" icon="trash" onPress={remove} />
        </View>
        <View style={s.count}>
          <FormIcon name="image" size={13} color={Colors.white} />
          <Text style={s.countWord}>{`${index + 1} من ${photos.length}`}</Text>
        </View>
      </View>
      {index > 0 ? <FormButton testID="make-cover" title="خليها الرئيسية" variant="mint" icon="star" onPress={makeCover} /> : null}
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
              <Image source={{ uri: photo.uri }} style={s.photo} contentFit="cover" />
            </Pressable>
          </View>
        ))}
        {photos.length < max ? (
          <View style={s.cell}>
            <Pressable
              testID="add-photos"
              accessibilityRole="button"
              accessibilityState={{ busy: Boolean(isAdding) }}
              disabled={isAdding}
              onPress={onAdd}
              style={[s.thumb, s.add]}
            >
              {isAdding ? <ActivityIndicator color={Colors.primary} /> : <FormIcon name="plus" size={22} stroke={2.4} color={Colors.primaryStrong} />}
              <Text style={s.addWord}>إضافة</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <Text style={s.total}>{[`${photos.length} من ${countAr(max, COUNT_WORDS.photo)}`, note].filter(Boolean).join('. ')}</Text>
    </View>
  )
}

function Round({ testID, label, icon, onPress }: { testID: string; label: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={s.round}>
      <FormIcon name={icon} size={18} color={Colors.cardBody} />
    </Pressable>
  )
}

const s = StyleSheet.create({
  strip: { gap: Spacing.space3 },
  hero: { aspectRatio: 4 / 3, borderRadius: 22, overflow: 'hidden', backgroundColor: Colors.cardSoftSurface, ...cardShadow },
  photo: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: Spacing.space3,
    start: Spacing.space3,
    paddingHorizontal: Spacing.space3,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: Colors.primaryStrong,
    ...Typography.small.heavy,
    color: Colors.white,
  },
  actions: { position: 'absolute', top: 10, end: 10, flexDirection: 'row', gap: Spacing.space2 },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    ...roundShadow,
  },
  count: {
    position: 'absolute',
    bottom: Spacing.space3,
    start: Spacing.space3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: Colors.formPhotoCount,
  },
  countWord: { ...Typography.small.bold, color: Colors.white },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -Spacing.space1, rowGap: Spacing.space2 },
  cell: { width: '25%', paddingHorizontal: Spacing.space1 },
  thumb: { aspectRatio: 1, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: Colors.transparent },
  thumbOn: { borderColor: Colors.primaryStrong },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1.6,
    borderColor: Colors.primary,
    backgroundColor: Colors.cardMintSurface,
  },
  addWord: { ...Typography.tiny.heavy, color: Colors.primaryStrong },
  total: { ...look.meta, textAlign: 'center' },
})

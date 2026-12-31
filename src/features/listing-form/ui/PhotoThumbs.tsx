import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'

interface PhotoThumbsProps {
  uris: readonly string[]
  size: number
}

/** The first few photos, small. */
export function PhotoThumbs({ uris, size }: PhotoThumbsProps) {
  return (
    <View style={s.row}>
      {uris.slice(0, 4).map((uri, index) => (
        <Image key={`${uri}-${index}`} source={{ uri }} style={[s.photo, { width: size, height: size }]} contentFit="cover" />
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.space2 },
  photo: { borderRadius: Radius.sm },
})

import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'

/** The first photos, small: four across a card, or a few little ones under a row of the edit. */
export function PhotoThumbs({ uris, isSmall }: { uris: readonly string[]; isSmall?: boolean }) {
  return (
    <View style={isSmall ? s.smallRow : s.row}>
      {uris.slice(0, isSmall ? 5 : 4).map((uri, index) => (
        <View key={`${uri}-${index}`} style={isSmall ? s.small : s.cell}>
          <Image source={{ uri }} style={isSmall ? s.smallPhoto : s.photo} contentFit="cover" />
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', marginHorizontal: -4 },
  cell: { width: '25%', paddingHorizontal: 4 },
  photo: { aspectRatio: 1, borderRadius: 14 },
  smallRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  small: { width: 34 },
  smallPhoto: { width: 34, height: 26, borderRadius: 7 },
})

import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { cardShadow } from './look'

/** A drawing of a map that opens the real one; a pin stands on it once a point is chosen. */
export function MapPreview({ isSet, onPress }: { isSet: boolean; onPress: () => void }) {
  const word = isSet ? 'تعديل الموقع' : 'حدد على الخريطة'
  return (
    <Pressable testID="open-map" accessibilityRole="button" accessibilityLabel={word} onPress={onPress} style={s.map}>
      <MapArt />
      {isSet ? (
        <View style={s.pin} pointerEvents="none">
          <FormIcon name="pin" size={34} stroke={2.2} color={Colors.primaryStrong} />
        </View>
      ) : null}
      <View style={s.pill}>
        <FormIcon name={isSet ? 'pen' : 'pin'} size={14} stroke={2.2} color={Colors.primaryStrong} />
        <Text style={s.pillWord}>{word}</Text>
      </View>
    </Pressable>
  )
}

function MapArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 140" preserveAspectRatio="xMidYMid slice">
      <Rect width={360} height={140} fill={Colors.formMapLand} />
      <Path d="M0 108 C60 96 120 126 200 112 S310 88 360 96 V140 H0z" fill={Colors.formMapWater} />
      <Path d="M-10 36 L370 70" stroke={Colors.white} strokeWidth={12} fill="none" />
      <Path d="M60 -10 L128 150" stroke={Colors.white} strokeWidth={8} fill="none" />
      <Path d="M250 -10 C230 50 290 80 270 150" stroke={Colors.white} strokeWidth={10} fill="none" />
      <Path d="M-10 84 L370 14" stroke={Colors.white} strokeWidth={5} fill="none" />
      <Rect x={146} y={14} width={66} height={30} rx={6} fill={Colors.formMapPark} />
      <Rect x={22} y={56} width={46} height={24} rx={6} fill={Colors.formMapGarden} />
      <Rect x={296} y={30} width={44} height={28} rx={6} fill={Colors.formMapGarden} />
    </Svg>
  )
}

const s = StyleSheet.create({
  map: { height: 140, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: Colors.homeEdge },
  pin: { position: 'absolute', left: 0, right: 0, top: 39, alignItems: 'center' },
  pill: {
    position: 'absolute',
    bottom: 10,
    start: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.space3,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    ...cardShadow,
  },
  pillWord: { ...Typography.small.heavy, color: Colors.primaryStrong },
})

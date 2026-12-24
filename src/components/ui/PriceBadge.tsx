import { View, Text, StyleSheet, ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { formatNumberWestern } from '../../utils/numberFormat'

interface PriceBadgeProps {
  price: number | string
  currency?: string
  size?: 'sm' | 'md' | 'lg'
  style?: ViewStyle
}

export function PriceBadge({
  price,
  currency = 'ر.ع',
  size = 'md',
  style,
}: PriceBadgeProps) {
  const priceStyle =
    size === 'lg' ? s.priceLg : size === 'sm' ? s.priceSm : s.priceMd
  const currencyStyle =
    size === 'lg' ? s.currLg : size === 'sm' ? s.currSm : s.currMd

  return (
    <View style={[s.row, style]}>
      <Text style={priceStyle}>
        {typeof price === 'number' ? formatNumberWestern(price) : price}
      </Text>
      <Text style={currencyStyle}> {currency}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline' },
  // size=lg → display-lg-mobile
  priceLg: {
    ...Typography.display.heavy,
    color: Colors.primary,
  },
  currLg: {
    ...Typography.title.regular,
    color: Colors.text2,
  },
  // size=md → headline-sm
  priceMd: {
    ...Typography.large.bold,
    color: Colors.primary,
  },
  currMd: {
    ...Typography.body.regular,
    color: Colors.text2,
  },
  // size=sm → title-md
  priceSm: {
    ...Typography.heading.bold,
    color: Colors.primary,
  },
  currSm: {
    ...Typography.body.regular,
    color: Colors.text2,
  },
})

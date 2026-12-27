import React from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { PersonBanner } from '../../../../components/ui/PersonBanner'
import { PERSON_BANNER, personBannerLayout } from '../../../../components/ui/personBannerLayout'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { navigateToOperatorForm } from '../../../../navigation/navigateToOperatorForm'
import type { PersonBannerContent } from '../../../../types/personBanner.types'
import { BROWSE } from '../../browseTokens'
import { OPERATORS_TEXTS } from './operatorsTexts'
import { useMyOperatorCard, type MyOperatorCard } from './useMyOperatorCard'

const { myCard: T } = OPERATORS_TEXTS
const BANNER: PersonBannerContent = {
  title: 'سجّل كمشغّل معدات',
  text: 'اعرض خبرتك وتوصلك عروض الشغل',
  action: 'سجّل في الدليل',
  scene: require('../../../../../assets/images/home/banners/operator-scene.webp'),
  person: { image: require('../../../../../assets/images/home/banners/operator-person.webp'), ratio: 331 / 384 },
}

/** In the pictures' place: the way into the directory, or the reader's own card in it. */
export function OperatorsLead() {
  const width = useWindowDimensions().width - 2 * BROWSE.side
  const card = useMyOperatorCard()
  return (
    <View style={s.place}>
      {card && <MyCard card={card} />}
      {card === null && (
        <PersonBanner testID="operators-join" banner={BANNER} layout={personBannerLayout(width)} onPress={navigateToOperatorForm} />
      )}
      {card === undefined && <View testID="operators-lead-waiting" style={s.waiting} />}
    </View>
  )
}

function MyCard({ card: { id, isShown } }: { card: MyOperatorCard }) {
  const { title, text, action } = isShown ? T.shown : T.hidden
  const open = () => {
    if (isShown) router.push({ pathname: '/equipment/operators/edit/[id]', params: { id } })
    else router.push('/profile/my-listings')
  }
  return (
    <View testID="operators-my-card" style={s.card}>
      <View style={s.icon}>
        <MaterialCommunityIcons name="card-account-details" size={24} color={Colors.primaryStrong} />
      </View>
      <View style={s.words}>
        <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {text}
        </Text>
      </View>
      <Pressable testID="operators-my-card-open" style={s.action} onPress={open} hitSlop={4} accessibilityRole="button">
        <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {action}
        </Text>
      </Pressable>
    </View>
  )
}

const ICON = 44
const s = StyleSheet.create({
  place: { paddingHorizontal: BROWSE.side, paddingBottom: BROWSE.visual.after },
  waiting: { height: PERSON_BANNER.person.height },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: Colors.white,
  },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  words: { flex: 1 },
  title: { ...Typography.body.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  text: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  action: {
    height: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
  },
  actionText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
})

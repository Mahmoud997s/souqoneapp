import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import type { Notice, NoticeTone } from '../../model/detailPage.types'
import { DETAIL, detailText } from '../parts/detailTokens'

interface BandProps {
  testID: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  text: string
  ground: string
  ink: string
}

function Band({ testID, icon, text, ground, ink }: BandProps) {
  return (
    <View testID={testID} style={[s.band, { backgroundColor: ground }]} accessibilityRole="alert">
      <Ionicons name={icon} size={18} color={ink} />
      <Text style={[s.words, { color: ink }]}>{text}</Text>
    </View>
  )
}

const TONES = {
  closed: { icon: 'lock-closed-outline', ground: Colors.dangerBg, ink: Colors.dangerDarkText },
  warning: { icon: 'alert-circle-outline', ground: Colors.cardNoteSurface, ink: Colors.cardNoteText },
} as const satisfies Record<NoticeTone, Pick<BandProps, 'icon' | 'ground' | 'ink'>>

export function NoticeBlock({ notice }: { notice: Notice }) {
  return <Band testID={`detail-notice-${notice.tone}`} text={notice.text} {...TONES[notice.tone]} />
}

/** Tells the owner that this is the page of their own ad. */
export function OwnerStripBlock() {
  return (
    <Band
      testID="detail-owner-strip"
      icon="shield-checkmark-outline"
      text="إعلانك"
      ground={Colors.cardMintSurface}
      ink={Colors.primaryStrong}
    />
  )
}

const s = StyleSheet.create({
  band: {
    marginHorizontal: DETAIL.pageSide,
    padding: DETAIL.inner,
    borderRadius: DETAIL.cardRadius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  words: { flex: 1, ...detailText.strong },
})

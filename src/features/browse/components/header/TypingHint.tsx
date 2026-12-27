import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import type { PartOnScreen } from '../../../../components/ui/motion/useWhile'
import { useAppReducedMotion } from '../../../../hooks/useAppReducedMotion'
import { useTypingHint } from '../../hooks/useTypingHint'

interface TypingHintProps {
  sentences: readonly [string, ...string[]]
  onScreen: PartOnScreen
}

/** What people search for, written in the empty field a letter at a time. With reduced motion the first line simply stands there. */
export function TypingHint(props: TypingHintProps) {
  return useAppReducedMotion() ? <Hint words={props.sentences[0]} /> : <MovingHint {...props} />
}

const MovingHint = ({ sentences, onScreen }: TypingHintProps) => <Hint words={useTypingHint(sentences, onScreen)} hasCaret />

function Hint({ words, hasCaret = false }: { words: string; hasCaret?: boolean }) {
  return (
    <View style={s.hint} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={s.words} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale} testID="browse-typing">
        {words}
      </Text>
      {hasCaret && <View style={s.caret} />}
    </View>
  )
}

const s = StyleSheet.create({
  hint: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', gap: 2 },
  words: {
    flexShrink: 1,
    ...Typography.lead.regular,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  caret: { width: 1.5, height: 18, backgroundColor: Colors.primaryStrong },
})

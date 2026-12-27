import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { OPERATORS_TEXTS } from './operatorsTexts'
import { useMyOperatorCard } from './useMyOperatorCard'

const { questions: T } = OPERATORS_TEXTS

/** What people ask of the directory, and the banner for who has no card in it. */
export function OperatorsEnd({ children }: React.PropsWithChildren) {
  const [open, setOpen] = useState<string | null>(T.all[0].question)
  const hasNoCard = useMyOperatorCard() === null
  return (
    <>
      <View style={s.questions}>
        <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.title}
        </Text>
        {T.all.map(({ question, answer }, index) => (
          <Question
            key={question}
            question={question}
            answer={answer}
            isFirst={index === 0}
            isOpen={question === open}
            onPress={() => setOpen(question === open ? null : question)}
          />
        ))}
      </View>
      {hasNoCard && children}
    </>
  )
}

interface QuestionProps {
  question: string
  answer: string
  isFirst: boolean
  isOpen: boolean
  onPress: () => void
}

function Question({ question, answer, isFirst, isOpen, onPress }: QuestionProps) {
  return (
    <View style={!isFirst && s.line}>
      <Pressable style={s.ask} onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
        <Text style={s.question} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {question}
        </Text>
        <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.primaryStrong} />
      </Pressable>
      {isOpen && (
        <Text style={s.answer} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {answer}
        </Text>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  questions: { marginTop: 14 },
  title: { ...Typography.title.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  line: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  ask: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  question: { flexShrink: 1, ...Typography.label.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  answer: { paddingBottom: 12, ...Typography.label.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
})

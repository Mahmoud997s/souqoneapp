import React, { useState } from 'react'
import { Text } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { stripMarkdown } from '../../data/mappers/stripMarkdown'
import type { LabelValue } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { TextButton } from '../parts/TextButton'
import { ValueRows } from '../parts/ValueRows'
import { detailText } from '../parts/detailTokens'

const COLLAPSED_LINES = 4
/** Longer than this, or with more lines, the words are folded. */
const COLLAPSED_LENGTH = 160

function FoldedText({ words }: { words: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const isLong = words.length > COLLAPSED_LENGTH || words.split('\n').length > COLLAPSED_LINES
  return (
    <>
      <Text
        style={detailText.body}
        numberOfLines={isLong && !isOpen ? COLLAPSED_LINES : undefined}
        maxFontSizeMultiplier={CardSystem.maxFontScale}
      >
        {words}
      </Text>
      {isLong ? (
        <TextButton
          testID="btn-toggle-description"
          label={isOpen ? 'عرض أقل' : 'قراءة المزيد'}
          icon={isOpen ? 'chevron-up' : 'chevron-down'}
          onPress={() => setIsOpen((open) => !open)}
        />
      ) : null}
    </>
  )
}

export interface DescriptionBlockProps {
  title: string
  /** May be empty when there are rows. */
  text: string
  /** Short facts that are never folded with the words. */
  rows?: readonly LabelValue[]
}

export function DescriptionBlock({ title, text, rows = [] }: DescriptionBlockProps) {
  const words = stripMarkdown(text)
  return (
    <BlockCard testID="detail-description" title={title}>
      {words ? <FoldedText words={words} /> : null}
      {rows.length > 0 ? <ValueRows items={rows} /> : null}
    </BlockCard>
  )
}

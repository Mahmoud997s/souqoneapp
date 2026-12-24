import React, { useState } from 'react'
import { Text } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { stripMarkdown } from '../../../../utils/listing-detail/stripMarkdown'
import { BlockCard } from '../parts/BlockCard'
import { TextButton } from '../parts/TextButton'
import { detailText } from '../parts/detailTokens'

const COLLAPSED_LINES = 4
/** Longer than this, or with more lines, the words are folded. */
const COLLAPSED_LENGTH = 160

export function DescriptionBlock({ title, text }: { title: string; text: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const words = stripMarkdown(text)
  const isLong = words.length > COLLAPSED_LENGTH || words.split('\n').length > COLLAPSED_LINES
  return (
    <BlockCard testID="detail-description" title={title}>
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
    </BlockCard>
  )
}

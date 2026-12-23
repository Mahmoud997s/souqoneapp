import React from 'react'
import { View } from 'react-native'
import { HOME } from '../../homeTokens'
import { BlockTitle, type BlockTitleProps } from './BlockTitle'

interface HomeBlockProps extends BlockTitleProps {
  testID: string
  /** The space under the block. */
  after: number
  titleAfter?: number
  children: React.ReactNode
}

/** One titled part of the home. */
export function HomeBlock({ testID, after, titleAfter = HOME.block.titleAfter, children, ...title }: HomeBlockProps) {
  return (
    <View testID={testID} style={{ paddingBottom: after }}>
      <View style={{ marginBottom: titleAfter }}>
        <BlockTitle {...title} />
      </View>
      {children}
    </View>
  )
}

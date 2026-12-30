import React from 'react'
import { getListErrorProps } from '../../utils/getListErrorProps'
import type { DetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'
import { StateBlock } from './StateBlock'
import { StateButton } from './StateButton'
import type { StateArtKind } from './StateArt'

const ART: Partial<Record<DetailErrorKind, StateArtKind>> = { offline: 'offline', timeout: 'busy' }

interface LoadFailureProps {
  testID: string
  error: unknown
  /** What could not be read, when the reason is not the phone or the server. */
  title: string
  onRetry: () => void
}

/** What stands in place of a list or a page that could not be read, with the way to try again. */
export function LoadFailure({ testID, error, title, onRetry }: LoadFailureProps) {
  const words = getListErrorProps(error, title)
  return (
    <StateBlock testID={testID} art={ART[words.kind] ?? 'server'} title={words.title} text={words.subtitle} isAlert>
      <StateButton testID={`${testID}-retry`} label={words.actionLabel} icon="refresh" onPress={onRetry} />
    </StateBlock>
  )
}

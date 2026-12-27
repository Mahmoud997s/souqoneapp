import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'
import type { StateArtKind } from '../../../../components/states/StateArt'
import { whiteBarSpace } from '../../../../constants/whiteBar'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { RequestErrorKind } from '../../../../utils/requestErrorKind'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

const ARTS: Record<RequestErrorKind, StateArtKind> = { offline: 'offline', timeout: 'busy', busy: 'busy', server: 'server' }

/** The ads did not come and there are none to show. It stands under the pinned header, in the middle of what is left of the screen. */
export function BrowseError({ kind, onRetry }: { kind: RequestErrorKind; onRetry: () => void }) {
  const { height } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()
  return (
    <View style={[s.page, { minHeight: height - top - whiteBarSpace(bottom) }]}>
      <StateBlock testID={`browse-error-${kind}`} art={ARTS[kind]} {...T.errors[kind]} isAlert>
        <StateButton testID="browse-retry" label={T.retry} icon="refresh" onPress={onRetry} />
        {kind === 'server' && (
          <StateButton testID="browse-error-support" look="soft" label={T.techSupport} icon="headset-outline" onPress={openSupportMail} />
        )}
      </StateBlock>
    </View>
  )
}

const s = StyleSheet.create({ page: { justifyContent: 'center', paddingTop: BROWSE.pinned.height } })

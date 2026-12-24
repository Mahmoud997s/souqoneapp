import React from 'react'
import { BarButton, BottomBar } from './BottomBar'

/** In place of the contact buttons on an ad that is sold or rented. */
export function ClosedBar({ onBrowse }: { onBrowse: () => void }) {
  return (
    <BottomBar testID="detail-closed-bar">
      <BarButton testID="btn-closed-browse" label="الإعلان مغلق — تصفح إعلانات مشابهة" icon="compass-outline" look="dark" onPress={onBrowse} />
    </BottomBar>
  )
}

import { FloatingGlassTopBar } from '../../navigation/FloatingGlassTopBar'
import { type GlassSupport } from '../../navigation/glassSupport'

export interface PublicProfileTopBarProps {
  topInset: number
  onBack: () => void
  onPressMore?: () => void
  support?: GlassSupport
}

export function PublicProfileTopBar({
  topInset,
  onBack,
  onPressMore,
  support,
}: PublicProfileTopBarProps) {
  return (
    <FloatingGlassTopBar
      title="ملف البائع"
      topInset={topInset}
      onBack={onBack}
      support={support}
      testID="public-profile-top-bar"
      surfaceTestID="public-profile-top-bar-surface"
      backTestID="public-profile-back"
      spacerTestID="public-profile-top-bar-spacer"
      trailingAction={
        onPressMore
          ? {
              icon: 'ellipsis-vertical',
              onPress: onPressMore,
              accessibilityLabel: 'خيارات إضافية',
              testID: 'public-profile-more-btn',
            }
          : undefined
      }
    />
  )
}

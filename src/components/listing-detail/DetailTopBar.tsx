import React from 'react'
import { Colors } from '../../constants/colors'
import { BrandBar } from '../navigation/BrandBar'
import { BrandHeaderButton } from '../navigation/BrandHeader'
import { BrandSearchField } from '../navigation/BrandSearchField'
import { useGlassSupport } from '../navigation/glassSupport'

interface BaseDetailTopBarProps {
  onBack: () => void
  onShare?: () => void
  isFavorite?: boolean
  favoriteBusy?: boolean
  canFavorite?: boolean
  onToggleFavorite?: () => void
  testID?: string
}

interface DetailTopBarWithoutSearchProps extends BaseDetailTopBarProps {
  searchValue?: never
  onSearchChange?: never
  onSearchSubmit?: never
  placeholder?: never
}

interface DetailTopBarWithSearchProps extends BaseDetailTopBarProps {
  searchValue: string
  onSearchChange: (v: string) => void
  onSearchSubmit?: (v: string) => void
  placeholder?: string
}

export type DetailTopBarProps = DetailTopBarWithoutSearchProps | DetailTopBarWithSearchProps

/**
 * The detail pages' header (cars, buses, parts, equipment, services, operators):
 * the home header's folded state (BrandBar) with back, the page's search, share
 * and favourite. Place the page content at headerFoldedHeight(insets.top).
 */
export function DetailTopBar(props: DetailTopBarProps) {
  const { onBack, onShare, isFavorite = false, favoriteBusy = false, canFavorite = false, onToggleFavorite } = props
  const testID = props.testID ?? 'detail-top-bar'
  const glassSupport = useGlassSupport()
  const showFavorite = Boolean(canFavorite && onToggleFavorite)

  return (
    <BrandBar
      testID={testID}
      start={
        <BrandHeaderButton
          testID="nav-back-button"
          label="الرجوع"
          icon="arrow-forward-outline"
          glassSupport={glassSupport}
          onPress={onBack}
        />
      }
      center={
        props.onSearchChange ? (
          <BrandSearchField
            value={props.searchValue}
            onChangeText={props.onSearchChange}
            onSubmit={props.onSearchSubmit}
            placeholder={props.placeholder ?? 'ابحث في التفاصيل...'}
            glassSupport={glassSupport}
            testID="nav-search-container"
            inputTestID="nav-search-input"
            clearTestID="nav-search-clear"
          />
        ) : null
      }
      end={
        onShare || showFavorite ? (
          <>
            {onShare ? (
              <BrandHeaderButton
                testID="btn-detail-share"
                label="مشاركة"
                icon="share-social-outline"
                glassSupport={glassSupport}
                onPress={onShare}
              />
            ) : null}
            {showFavorite && onToggleFavorite ? (
              <BrandHeaderButton
                testID="nav-favorite-button"
                label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                icon={isFavorite ? 'heart' : 'heart-outline'}
                iconColor={isFavorite ? Colors.error : undefined}
                busy={favoriteBusy}
                glassSupport={glassSupport}
                onPress={onToggleFavorite}
              />
            ) : null}
          </>
        ) : null
      }
    />
  )
}

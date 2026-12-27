import React, { useContext } from 'react'
import { PersonBanner } from '../../../../components/ui/PersonBanner'
import type { PersonBannerLayout } from '../../../../components/ui/personBannerLayout'
import type { HomeBanner } from '../../../../constants/homeBanners'
import { TilesGlowContext } from './HomeMotion'

interface BannerProps {
  banner: HomeBanner
  layout: PersonBannerLayout
  onOpen: (banner: HomeBanner) => void
}

/** One of the home's banners, under the light that passes over the sections' pictures. */
export function Banner({ banner, layout, onOpen }: BannerProps) {
  const glow = useContext(TilesGlowContext)
  return <PersonBanner testID={`home-banner-${banner.id}`} banner={banner} layout={layout} glow={glow} onPress={() => onOpen(banner)} />
}

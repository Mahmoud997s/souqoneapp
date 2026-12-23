import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useIsFocused, useNavigation } from 'expo-router'
import { DeletionScheduledBanner } from '../../../components/profile/DeletionScheduledBanner'
import { Colors } from '../../../constants/colors'
import type { HomeCategory } from '../../../constants/homeCategories'
import { useUnreadNotificationsCount } from '../../../hooks/useProfile'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useListingNavigation } from '../../../navigation/useListingNavigation'
import type { HomeFeedLocation, HomeFeedSection } from '../api/homeFeedTypes'
import { HOME } from '../homeTokens'
import { useOpenBanner } from '../hooks/useOpenBanner'
import { HomeLocationSheet } from '../location/HomeLocationSheet'
import { useHomeLocationStore } from '../location/homeLocationStore'
import { useHomeLocation } from '../location/useHomeLocation'
import { BannerCarousel } from './blocks/BannerCarousel'
import { CategoryGrid } from './blocks/CategoryGrid'
import { CategoryRings } from './blocks/CategoryRings'
import { HomeHeader } from './header/HomeHeader'
import { HomeList, type HomeListHandle } from './list/HomeList'

const openCategory = ({ route }: HomeCategory) => router.push(route)
const openSearch = () => router.push('/(tabs)/search')
const openNotifications = () => router.push('/profile/notifications')
const signIn = () => router.push(loginRoute())

/** What the home uses of its own tab. */
interface HomeTab {
  isFocused: () => boolean
  addListener: (event: 'tabPress', listener: () => void) => () => void
}

/** The app's first page: the header, the sections, the banners, then the ads. */
export function HomeScreen() {
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const unread = useUnreadNotificationsCount()
  const listRef = useRef<HomeListHandle>(null)
  const [section, setSection] = useState<HomeFeedSection>('all')

  // The home's one place. The feed waits for it, so it is not asked for twice once the GPS answers.
  const [serverLocation, setServerLocation] = useState<HomeFeedLocation | null>(null)
  const place = useHomeLocation(serverLocation)
  const pickedWilayaId = useHomeLocationStore((s) => (s.choice.kind === 'manual' ? s.choice.wilayaId : null))

  const navigation = useNavigation<HomeTab>()
  useEffect(
    () =>
      navigation.addListener('tabPress', () => {
        if (navigation.isFocused()) listRef.current?.goHome()
      }),
    [navigation],
  )

  const { openPostListing } = useListingNavigation()
  const addListing = useCallback(() => openPostListing({ requireAuth: true }), [openPostListing])
  const openBanner = useOpenBanner(place.area)

  // The same elements while nothing in them changed, so the list does not draw its top again.
  const { label, openChooser } = place
  const header = useMemo(
    () => (
      <HomeHeader
        place={label}
        unread={unread}
        onPlacePress={openChooser}
        onSearchPress={openSearch}
        onBellPress={openNotifications}
      />
    ),
    [label, unread, openChooser],
  )
  const top = useMemo(
    () => (
      <>
        <DeletionScheduledBanner style={s.deletion} />
        <CategoryRings onOpen={openCategory} />
        <BannerCarousel onOpen={openBanner} />
        <CategoryGrid onOpen={openCategory} />
      </>
    ),
    [openBanner],
  )

  return (
    <View style={[s.screen, { paddingTop: insets.top }]} testID="home-screen">
      <HomeList
        ref={listRef}
        section={section}
        onSelectSection={setSection}
        place={place}
        onServerLocation={setServerLocation}
        focused={focused}
        onOpenCategory={openCategory}
        onAddListing={addListing}
        onSignIn={signIn}
        header={header}
        top={top}
      />
      <HomeLocationSheet
        mode={place.sheet}
        permission={place.permission}
        usingGps={place.usingGps}
        selectedWilayaId={pickedWilayaId}
        onClose={place.closeSheet}
        onShowChooser={place.showChooser}
        onLocateMe={place.locateMe}
        onPickWilaya={place.pickWilaya}
      />
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  deletion: { marginHorizontal: HOME.side },
})

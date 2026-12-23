import React, { memo, useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { locationsApi } from '../../../api/locations'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import type { GovernorateRef } from '../../../types/location.types'
import { HOME } from '../homeTokens'
import type { PickedWilaya } from './homeLocationStore'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'

const { tile: TILE, padding } = HOME.placeSheet

interface WilayaPickerProps {
  /** Opens first. */
  governorateId: number | null
  /** The wilaya picked by hand. */
  wilayaId: number | null
  onPick: (wilaya: PickedWilaya) => void
}

/** Every wilaya, under its governorate; one governorate is open at a time, and its wilayas are read when it opens. */
export function WilayaPicker({ governorateId, wilayaId, onPick }: WilayaPickerProps) {
  const [openId, setOpenId] = useState(governorateId)
  const toggle = useCallback((id: number) => setOpenId((open) => (open === id ? null : id)), [])
  const governorates = useQuery({
    queryKey: ['locations', 'governorates'],
    queryFn: locationsApi.getGovernorates,
    staleTime: Infinity,
  })
  return (
    <ScrollView style={s.list} showsVerticalScrollIndicator={false} testID="home-location-governorates">
      <LoadState query={governorates} />
      {governorates.data?.map((governorate) => (
        <Governorate
          key={governorate.id}
          governorate={governorate}
          isOpen={governorate.id === openId}
          wilayaId={wilayaId}
          onToggle={toggle}
          onPick={onPick}
        />
      ))}
    </ScrollView>
  )
}

interface GovernorateProps {
  governorate: GovernorateRef
  isOpen: boolean
  wilayaId: number | null
  onToggle: (id: number) => void
  onPick: (wilaya: PickedWilaya) => void
}

const Governorate = memo(function Governorate({ governorate, isOpen, wilayaId, onToggle, onPick }: GovernorateProps) {
  return (
    <View>
      <Pressable
        style={s.governorate}
        onPress={() => onToggle(governorate.id)}
        accessibilityRole="button"
        accessibilityLabel={governorate.nameAr}
        accessibilityState={{ expanded: isOpen }}
        testID={`home-location-governorate-${governorate.id}`}
      >
        <Text style={s.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {governorate.nameAr}
        </Text>
        <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={TILE.check} color={Colors.cardSecondary} />
      </Pressable>
      {isOpen && <Wilayas governorate={governorate} wilayaId={wilayaId} onPick={onPick} />}
    </View>
  )
})

function Wilayas({ governorate, wilayaId, onPick }: Pick<GovernorateProps, 'governorate' | 'wilayaId' | 'onPick'>) {
  const width = Math.floor((useWindowDimensions().width - 2 * padding - TILE.gap) / 2)
  const wilayas = useQuery({
    queryKey: ['locations', 'wilayas', governorate.id],
    queryFn: () => locationsApi.getWilayas(governorate.id),
    staleTime: Infinity,
  })
  return (
    <View style={s.tiles}>
      <LoadState query={wilayas} />
      {wilayas.data?.map(({ id, nameAr }) => {
        const isPicked = id === wilayaId
        return (
          <Pressable
            key={id}
            style={({ pressed }) => [s.tile, { width }, isPicked && s.tilePicked, pressed && s.pressed]}
            onPress={() =>
              onPick({ wilayaId: id, wilayaName: nameAr, governorateId: governorate.id, governorateName: governorate.nameAr })
            }
            accessibilityRole="button"
            accessibilityLabel={nameAr}
            accessibilityState={{ selected: isPicked }}
            testID={`home-location-wilaya-${id}`}
          >
            <Text
              style={[s.name, isPicked && s.namePicked]}
              numberOfLines={1}
              maxFontSizeMultiplier={CardSystem.maxFontScale}
            >
              {nameAr}
            </Text>
            {isPicked && <Ionicons name="checkmark" size={TILE.check} color={Colors.primaryStrong} />}
          </Pressable>
        )
      })}
    </View>
  )
}

/** While a list comes, and when it did not. */
function LoadState({ query }: { query: { isPending: boolean; isError: boolean; refetch: () => unknown } }) {
  if (query.isPending) return <ActivityIndicator style={s.loading} color={Colors.primaryStrong} />
  if (!query.isError) return null
  return (
    <View style={s.failed}>
      <Text style={s.failedText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.loadError}
      </Text>
      <Pressable onPress={query.refetch} hitSlop={12} accessibilityRole="button" testID="home-location-retry">
        <Text style={[s.name, s.namePicked]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.retry}
        </Text>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  list: { flexGrow: 0, flexShrink: 1 },
  loading: { flexGrow: 1, paddingVertical: 14 },
  governorate: { minHeight: TILE.height, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TILE.gap },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: TILE.gap, paddingBottom: TILE.gap },
  tile: {
    minHeight: TILE.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TILE.gap,
    paddingHorizontal: TILE.paddingX,
    borderRadius: TILE.radius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  tilePicked: { borderColor: Colors.primaryStrong, backgroundColor: Colors.cardMintSurface },
  pressed: { opacity: 0.8 },
  name: {
    flexShrink: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: TILE.text,
    lineHeight: TILE.textLine,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  namePicked: { color: Colors.primaryStrong },
  failed: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TILE.height },
  failedText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: TILE.text,
    lineHeight: TILE.textLine,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})

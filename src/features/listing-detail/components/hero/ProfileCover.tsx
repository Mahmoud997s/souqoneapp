import React from 'react'
import { StyleSheet } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../../../constants/colors'
import { DETAIL } from '../parts/detailTokens'

const GROUND = [Colors.primaryStrong, Colors.primary] as const

/** The plain cover behind an operator, who has no ad photos. */
export function ProfileCover() {
  return <LinearGradient colors={GROUND} style={s.cover} testID="detail-profile-cover" />
}

const s = StyleSheet.create({
  cover: { height: DETAIL.coverHeight },
})

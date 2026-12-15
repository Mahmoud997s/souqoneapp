import React, { useCallback, useEffect } from 'react'
import { BackHandler, Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { AppButton } from './AppButton'
import {
  APP_UPDATE_URLS,
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
} from '../../constants/options/clientContract'

export interface ForceUpdateScreenProps {
  message?: string
}

export function ForceUpdateScreen({ message }: ForceUpdateScreenProps) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])

  const handleUpdatePress = useCallback(() => {
    if (Platform.OS === 'ios') {
      void Linking.openURL(APP_UPDATE_URLS.ios).catch(() => {})
      return
    }
    void Linking.openURL(APP_UPDATE_URLS.android).catch(() => {
      void Linking.openURL(APP_UPDATE_URLS.androidFallback).catch(() => {})
    })
  }, [])

  return (
    <SafeAreaView style={s.safe} testID="force-update-screen">
      <View style={s.container}>
        <View style={s.iconWrap}>
          <Ionicons name="cloud-download-outline" size={44} color={Colors.primary} />
        </View>
        <Text style={s.title}>تحديث مطلوب</Text>
        <Text style={s.body} testID="force-update-message">
          {message || CLIENT_CONTRACT_UPGRADE_MESSAGE}
        </Text>
        <View style={s.buttonWrap}>
          <AppButton
            title="تحديث التطبيق"
            onPress={handleUpdatePress}
            variant="glass"
            testID="force-update-button"
          />
        </View>
      </View>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.homeBg,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space6,
    gap: Spacing.space4,
  },
  iconWrap: {
    width: 84,
    height: 84,
    borderRadius: Radius.pill,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 22,
    lineHeight: 32,
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  body: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 15,
    lineHeight: 24,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  buttonWrap: {
    width: '100%',
    marginTop: Spacing.space2,
  },
})

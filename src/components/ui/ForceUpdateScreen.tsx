import React, { useCallback, useEffect } from 'react'
import { BackHandler, Linking, Platform, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StateBlock } from '../states/StateBlock'
import { Colors } from '../../constants/colors'
import { AppButton } from './AppButton'
import {
  APP_UPDATE_URLS,
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
} from '../../constants/options/clientContract'

interface ForceUpdateScreenProps {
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
      <StateBlock
        testID="force-update-state"
        art="update"
        icon="cloud-download-outline"
        title="تحديث مطلوب"
        text={message || CLIENT_CONTRACT_UPGRADE_MESSAGE}
        textTestID="force-update-message"
        isAlert
      >
        <AppButton testID="force-update-button" title="تحديث التطبيق" onPress={handleUpdatePress} style={s.button} />
      </StateBlock>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: Colors.page,
  },
  button: {
    flex: 1,
  },
})

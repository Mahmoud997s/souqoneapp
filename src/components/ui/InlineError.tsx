import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

import { StyleProp, ViewStyle } from 'react-native'

interface InlineErrorProps {
  message?: string
  style?: StyleProp<ViewStyle>
}

export function InlineError({ message, style }: InlineErrorProps) {
  if (!message) return null
  
  return (
    <View style={[s.capsule, style]}>
      <Ionicons name="alert-circle" size={14} color={Colors.error} />
      <Text style={s.text}>{message}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.errorSoft12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    marginBottom: Spacing.space2,
    marginTop: 2,
    gap: 6,
  },
  text: {
    ...Typography.small.regular,
    
    color: Colors.error,
    writingDirection: 'rtl',
  },
})

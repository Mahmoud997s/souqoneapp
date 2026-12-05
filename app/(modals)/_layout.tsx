import React from 'react'
import { View } from 'react-native'
import { Stack } from 'expo-router'
import { ModalToastHost } from '../../src/components/ui/ModalToastHost'

export default function ModalsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack>
        <Stack.Screen
          name="post-category"
          options={{
            contentStyle: { backgroundColor: 'transparent' },
            headerShown: false,
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="filters"
          options={{
            // The screen renders the shared bottom sheet (its own dimmed overlay), so the route itself is see-through.
            presentation: 'transparentModal',
            animation: 'none',
            contentStyle: { backgroundColor: 'transparent' },
            headerShown: false,
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="image-viewer"
          options={{
            presentation: 'fullScreenModal',
            headerShown: false,
            gestureEnabled: true,
          }}
        />
      </Stack>
      <ModalToastHost />
    </View>
  )
}

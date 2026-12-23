import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Stack, Tabs, ThemeProvider } from 'expo-router'
import { renderRouter, screen } from 'expo-router/testing-library'
import { Colors } from '../../constants/colors'
import { PageTheme } from '../pageTheme'

/** The colour nearest behind a text, up the tree to the phone's own screen. */
function colourBehind(text: string): unknown {
  let node = screen.getByText(text).parent
  while (node) {
    const { backgroundColor } = StyleSheet.flatten([node.props.style, node.props.contentStyle])
    if (backgroundColor) return backgroundColor
    node = node.parent
  }
  return undefined
}

const pages = {
  _layout: () => (
    <ThemeProvider value={PageTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  ),
  '(tabs)/_layout': () => (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
    </Tabs>
  ),
  '(tabs)/index': () => <Text>home</Text>,
  'cars/_layout': () => <Stack screenOptions={{ headerShown: false }} />,
  'cars/[id]': () => <Text>car</Text>,
  settings: () => <Text>settings</Text>,
}

describe('the colour the navigators paint', () => {
  it.each([
    ['a page', '/settings', 'settings'],
    ['a main tab', '/', 'home'],
    ['a page of a section with a stack of its own', '/cars/1', 'car'],
  ])('is behind %s that sets none', async (_what, initialUrl, text) => {
    await renderRouter(pages, { initialUrl })
    expect(colourBehind(text)).toBe(Colors.page)
  })
})

import { DefaultTheme } from 'expo-router'
import { Colors } from '../constants/colors'

/** The navigators paint this behind every page, so a page sets no background of its own and nothing flashes between two pages. */
export const PageTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.page },
}

import React, { createContext, useContext } from 'react'
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { GlassSurface, useGlassSupport, type GlassSupport } from '../navigation/glassSupport'

const GroupGlass = createContext<GlassSupport | null>(null)

/** The glass of the group this sits in, or null outside a SharedGlassGroup. */
export function useGroupGlass(): GlassSupport | null {
  return useContext(GroupGlass)
}

export interface SharedGlassGroupProps {
  /** Glass to use; the app's own reading when left out (tests pass one). */
  support?: GlassSupport
  style?: StyleProp<ViewStyle>
  onLayout?: ViewProps['onLayout']
  testID?: string
  children: React.ReactNode
}

/**
 * One glass effect for a group of glass shapes (ShowableGlass), instead of one per shape.
 *
 * - Liquid glass (iOS 26): the shapes sit in the native glass container, which
 *   draws all of them in one pass (Apple's GlassEffectContainer).
 * - Blur: one blur behind the whole group; each shape draws only its wash over it,
 *   so the blur is worked out once, not per shape.
 */
export function SharedGlassGroup({ support, style, onLayout, testID, children }: SharedGlassGroupProps) {
  const appGlass = useGlassSupport()
  const glass = support ?? appGlass
  const Container = glass.kind === 'liquid' ? glass.GlassContainer : undefined

  return (
    <GroupGlass.Provider value={glass}>
      {Container ? (
        <Container spacing={0} style={style} onLayout={onLayout} testID={testID}>
          {children}
        </Container>
      ) : (
        <View style={style} onLayout={onLayout} testID={testID}>
          {glass.kind === 'blur' ? (
            // The app's own blur surface, with no wash or line: each shape adds its own.
            <GlassSurface
              testID={testID ? `${testID}-shared` : undefined}
              support={glass}
              noBorder
              washColor={Colors.transparent}
            />
          ) : null}
          {children}
        </View>
      )}
    </GroupGlass.Provider>
  )
}

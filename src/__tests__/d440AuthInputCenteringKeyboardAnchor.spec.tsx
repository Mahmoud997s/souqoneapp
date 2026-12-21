import React from 'react'
import { Dimensions, Keyboard, StyleSheet, TouchableOpacity, View } from 'react-native'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { AppInput } from '../components/ui/AppInput'
import { GlassButtonBar } from '../components/auth/GlassButtonBar'
import {
  KEEP_VISIBLE_ANCHOR_GAP,
  WizardKeyboardScrollView,
  computeAnchorRevealScrollDelta,
  computeFocusedInputScrollDelta,
  useWizardKeyboardScroll,
} from '../components/wizard/WizardKeyboardScrollView'
import { NOTCHED_INPUT_LINE_HEIGHT, getNotchedInputLineHeight } from '../constants/notchedField'

jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: { name: string }) => ReactMock.createElement(RNView, { testID: `ionicon-${props.name}` }),
  }
})

type Measure = (cb: (x: number, y: number, w: number, h: number) => void) => void

/** Same 9 iPhone portrait sizes as d422BlockedDeleteUi.spec.tsx; keyboard heights are approximate email keyboards. */
const IPHONE_SIZES = [
  { name: 'SE (375x667)', h: 667, top: 20, bottom: 0, kb: 260 },
  { name: 'mini/X (375x812)', h: 812, top: 47, bottom: 34, kb: 336 },
  { name: '14/15/16 (390x844)', h: 844, top: 47, bottom: 34, kb: 336 },
  { name: '15 Pro (393x852)', h: 852, top: 59, bottom: 34, kb: 336 },
  { name: '16 Pro (402x874)', h: 874, top: 59, bottom: 34, kb: 336 },
  { name: '11/XR (414x896)', h: 896, top: 48, bottom: 34, kb: 346 },
  { name: '14 Plus (428x926)', h: 926, top: 47, bottom: 34, kb: 346 },
  { name: '15 Pro Max (430x932)', h: 932, top: 59, bottom: 34, kb: 346 },
  { name: '16 Pro Max (440x956)', h: 956, top: 59, bottom: 34, kb: 346 },
]

describe('D-440: notched input text centering on iOS', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('getNotchedInputLineHeight omits lineHeight only for single-line iOS and keeps 32 elsewhere', () => {
    expect(getNotchedInputLineHeight(false, 'ios')).toBeUndefined()
    expect(getNotchedInputLineHeight(false, 'android')).toBe(NOTCHED_INPUT_LINE_HEIGHT)
    expect(getNotchedInputLineHeight(true, 'ios')).toBe(NOTCHED_INPUT_LINE_HEIGHT)
    expect(getNotchedInputLineHeight(true, 'android')).toBe(NOTCHED_INPUT_LINE_HEIGHT)
    expect(NOTCHED_INPUT_LINE_HEIGHT).toBe(32)
  })

  it('AppInput notched single-line has no lineHeight on iOS while multiline keeps 32 and default mode keeps 19', async () => {
    const screen = await render(
      <>
        <AppInput testID="single" labelStyle="notched" label="البريد" value="" onChangeText={jest.fn()} />
        <AppInput testID="multi" labelStyle="notched" label="تعليق" multiline value="" onChangeText={jest.fn()} />
        <AppInput testID="classic" label="العنوان" value="" onChangeText={jest.fn()} />
      </>
    )
    const single = StyleSheet.flatten(screen.getByTestId('single').props.style)
    expect(single.lineHeight).toBeUndefined()
    expect(single.fontSize).toBe(14)
    expect(single.minHeight).toBe(46)
    expect(StyleSheet.flatten(screen.getByTestId('multi').props.style).lineHeight).toBe(32)
    expect(StyleSheet.flatten(screen.getByTestId('classic').props.style).lineHeight).toBe(19)
  })
})

describe('D-440: computeAnchorRevealScrollDelta', () => {
  it('returns the focused delta unchanged when the keyboard is closed', () => {
    expect(
      computeAnchorRevealScrollDelta({
        focusedDelta: 0,
        scrollViewY: 0,
        scrollViewHeight: 844,
        windowHeight: 844,
        keyboardHeight: 0,
        inputY: 300,
        anchorBottomY: 900,
      })
    ).toBe(0)
  })

  it('returns the focused delta unchanged when the anchor is already above the keyboard', () => {
    expect(
      computeAnchorRevealScrollDelta({
        focusedDelta: 0,
        scrollViewY: 0,
        scrollViewHeight: 508,
        windowHeight: 844,
        keyboardHeight: 336,
        inputY: 300,
        anchorBottomY: 480,
      })
    ).toBe(0)
  })

  it('scrolls the anchor bottom to keyboard top minus the gap when there is room', () => {
    // keyboard top 508, anchor bottom 560 -> needs 560 - (508 - 12) = 64
    expect(
      computeAnchorRevealScrollDelta({
        focusedDelta: 0,
        scrollViewY: 0,
        scrollViewHeight: 508,
        windowHeight: 844,
        keyboardHeight: 336,
        inputY: 380,
        anchorBottomY: 560,
      })
    ).toBe(64)
    expect(KEEP_VISIBLE_ANCHOR_GAP).toBe(12)
  })

  it('lets the focused input win when input and anchor cannot both fit', () => {
    // input top 120 can move up by at most 120 - (60 + 16) = 44, anchor needs much more
    expect(
      computeAnchorRevealScrollDelta({
        focusedDelta: 0,
        scrollViewY: 60,
        scrollViewHeight: 448,
        windowHeight: 844,
        keyboardHeight: 336,
        inputY: 120,
        anchorBottomY: 800,
      })
    ).toBe(44)
  })

  it('reveals the login submit bar above the keyboard on all 9 iPhone sizes without hiding the focused input', () => {
    // Login column: password field 50, forgot link 40, gap 16, submit bar 54 (46 + 2x4)
    for (const size of IPHONE_SIZES) {
      const windowHeight = size.h
      const scrollViewY = 0
      const scrollViewHeight = windowHeight - size.kb
      const keyboardTopY = windowHeight - size.kb
      const inputY = Math.round(windowHeight * 0.5)
      const inputHeight = 50
      const anchorBottomY = inputY + inputHeight + 40 + 16 + 54
      const focusedDelta = computeFocusedInputScrollDelta({
        scrollViewY,
        scrollViewHeight,
        inputY,
        inputHeight,
        windowHeight,
        keyboardHeight: size.kb,
        footerClearance: 0,
      })
      const delta = computeAnchorRevealScrollDelta({
        focusedDelta,
        scrollViewY,
        scrollViewHeight,
        windowHeight,
        keyboardHeight: size.kb,
        inputY,
        anchorBottomY,
      })
      const inputTopAfter = inputY - delta
      const anchorBottomAfter = anchorBottomY - delta
      expect({ size: size.name, inputVisible: inputTopAfter >= scrollViewY + 16 }).toEqual({
        size: size.name,
        inputVisible: true,
      })
      expect({
        size: size.name,
        anchorVisible: anchorBottomAfter <= keyboardTopY - KEEP_VISIBLE_ANCHOR_GAP,
      }).toEqual({ size: size.name, anchorVisible: true })
    }
  })
})

describe('D-440: GlassButtonBar ref and WizardKeyboardScrollView keepVisibleRef wiring', () => {
  afterEach(async () => {
    jest.restoreAllMocks()
    await cleanup()
  })

  it('GlassButtonBar forwards its ref to the outer view without changing its testID or style', async () => {
    const ref = React.createRef<React.ComponentRef<typeof View>>()
    const screen = await render(
      <GlassButtonBar ref={ref} testID="bar">
        <View />
      </GlassButtonBar>
    )
    expect(ref.current).toBeTruthy()
    const outer = screen.getByTestId('bar')
    expect(outer.props.collapsable).toBe(false)
    const flat = StyleSheet.flatten(outer.props.style)
    expect(flat.overflow).toBe('hidden')
    expect(flat.padding).toBe(4)
  })

  async function runKeyboardScroll(withAnchor: boolean) {
    const scrollToMock = jest.fn()
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 })
    let showCb: ((e: { endCoordinates: { height: number } }) => void) | undefined
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, cb: unknown) => {
      if (event === 'keyboardDidShow') showCb = cb as typeof showCb
      return { remove: jest.fn() }
    }) as never)

    const fakeInput = { measureInWindow: ((cb) => cb(16, 380, 358, 50)) as Measure }
    const anchorRef = { current: { measureInWindow: ((cb) => cb(16, 506, 358, 54)) as Measure } }

    function FocusTrigger() {
      const ctx = useWizardKeyboardScroll()
      return <TouchableOpacity testID="trigger" onPress={() => ctx?.notifyInputFocus(fakeInput)} />
    }

    const scrollRef = React.createRef<never>()
    const screen = await render(
      <WizardKeyboardScrollView
        ref={scrollRef}
        footerClearance={0}
        keepVisibleRef={withAnchor ? anchorRef : undefined}
      >
        <FocusTrigger />
      </WizardKeyboardScrollView>
    )
    if (scrollRef.current) {
      ;(scrollRef.current as unknown as { scrollTo: jest.Mock }).scrollTo = scrollToMock
      ;(scrollRef.current as unknown as { measureInWindow: Measure }).measureInWindow = (cb) => cb(0, 0, 390, 508)
    }
    await act(async () => {
      fireEvent.press(screen.getByTestId('trigger'))
      showCb?.({ endCoordinates: { height: 336 } })
      await new Promise((resolve) => setTimeout(resolve, 80))
    })
    return scrollToMock
  }

  it('scrolls once so the anchor clears the keyboard when keepVisibleRef is passed', async () => {
    // input bottom 430 is visible (no focused delta); anchor bottom 560 -> 560 - (508 - 12) = 64
    const scrollToMock = await runKeyboardScroll(true)
    expect(scrollToMock).toHaveBeenCalledTimes(1)
    expect(scrollToMock).toHaveBeenCalledWith({ y: 64, animated: true })
  })

  it('does not scroll for the anchor when keepVisibleRef is absent (existing behaviour)', async () => {
    const scrollToMock = await runKeyboardScroll(false)
    expect(scrollToMock).not.toHaveBeenCalled()
  })
})

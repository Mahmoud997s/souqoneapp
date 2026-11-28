import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { ChatConnectionBanner } from '../../components/chat/ChatConnectionBanner'
import { useSocketStore } from '../../store/socketStore'
import { Colors } from '../../constants/colors'

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {}
  return (StyleSheet.flatten(style as never) as Record<string, unknown>) ?? {}
}

describe('D-406: ChatConnectionBanner centered layout', () => {
  beforeEach(() => {
    useSocketStore.setState({ isConnected: false })
  })

  it('centers the icon+text row and centers RTL text while keeping testID and alert role', async () => {
    const view = await render(<ChatConnectionBanner isConnected={false} />)
    const banner = view.getByTestId('chat-connection-banner')
    expect(banner.props.accessibilityRole).toBe('alert')

    const bannerStyle = flattenStyle(banner.props.style)
    expect(bannerStyle.minHeight).toBe(36)
    expect(bannerStyle.backgroundColor).toBe(Colors.warningBg)

    const contentRow = banner.children[0] as { props?: { style?: unknown } }
    const rowStyle = flattenStyle(contentRow?.props?.style)
    expect(rowStyle.flexDirection).toBe('row')
    expect(rowStyle.alignItems).toBe('center')
    expect(rowStyle.justifyContent).toBe('center')

    const msgNode = view.getByText('لا يوجد اتصال، يتم عرض آخر نسخة محفوظة')
    const textStyle = flattenStyle(msgNode.props.style)
    expect(textStyle.textAlign).toBe('center')
    expect(textStyle.writingDirection).toBe('rtl')
    expect(textStyle.flexShrink).toBe(1)
    expect(textStyle.flex).toBeUndefined()
    expect(msgNode.props.numberOfLines).toBe(2)

    await view.unmount()
  })

  it('hides banner when connected via prop or socket store', async () => {
    const propConnected = await render(<ChatConnectionBanner isConnected={true} />)
    expect(propConnected.queryByTestId('chat-connection-banner')).toBeNull()
    await propConnected.unmount()

    useSocketStore.setState({ isConnected: true })
    const storeConnected = await render(<ChatConnectionBanner />)
    expect(storeConnected.queryByTestId('chat-connection-banner')).toBeNull()
    await storeConnected.unmount()
  })

  it('respects custom message prop with centered alignment', async () => {
    const customMsg = 'لا يوجد اتصال، قد تفشل الرسائل ويمكنك إعادة المحاولة'
    const view = await render(<ChatConnectionBanner isConnected={false} message={customMsg} />)
    const msgNode = view.getByText(customMsg)
    expect(flattenStyle(msgNode.props.style).textAlign).toBe('center')
    await view.unmount()
  })
})

import fs from 'fs'
import path from 'path'
import { parseMessageText } from '../../components/chat/MessageBubble'

jest.mock('expo-audio', () => ({
  useAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), seekTo: jest.fn() })),
  useAudioPlayerStatus: jest.fn(() => ({ playing: false, currentTime: 0, duration: 0 })),
}))

describe('D-409: chat dead-code cleanup guard & [REPLY|...] preservation', () => {
  const repoRoot = path.resolve(__dirname, '../../..')

  it('removes dead imports, unused destructuring, and dead styles from app/chat/[id].tsx', () => {
    const chatRoomSrc = fs.readFileSync(path.join(repoRoot, 'app', 'chat', '[id].tsx'), 'utf8')
    expect(chatRoomSrc).not.toMatch(/from\s+['"]expo-image['"]/)
    expect(chatRoomSrc).not.toMatch(/from\s+['"][^'"]*constants\/spacing['"]/)
    expect(chatRoomSrc).not.toMatch(/\bAnimated\b/)
    expect(chatRoomSrc).not.toMatch(/\bsetActiveReactMsgId\b/)
    expect(chatRoomSrc).not.toMatch(/\blistingBanner\s*:/)
    expect(chatRoomSrc).not.toMatch(/\blistingThumb\s*:/)
    expect(chatRoomSrc).not.toMatch(/\blistingBannerTxt\s*:/)
    expect(chatRoomSrc).not.toMatch(/\bloader\s*:/)
  })

  it('removes unused get parameter from useChatMessagesStore', () => {
    const storeSrc = fs.readFileSync(
      path.join(repoRoot, 'src', 'store', 'chatMessagesStore.ts'),
      'utf8'
    )
    expect(storeSrc).not.toMatch(/\(\s*set\s*,\s*get\s*\)\s*=>/)
  })

  it('keeps [REPLY|...] parsing helper intact for legacy/backend messages', () => {
    const parsed = parseMessageText('[REPLY|m-1|أحمد|مرحبا]\nردي هنا')
    expect(parsed.isReply).toBe(true)
    expect(parsed.replyId).toBe('m-1')
    expect(parsed.replySender).toBe('أحمد')
    expect(parsed.replyText).toBe('مرحبا')
    expect(parsed.text).toBe('ردي هنا')
  })
})

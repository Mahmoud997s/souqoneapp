import { buildGetChatRoomsParams } from '../../api/chat'

describe('D-397 — Chat Conversations Query Param Whitelist Contract', () => {
  it('allows only search and includeArchived and omits includeArchived when false', () => {
    expect(buildGetChatRoomsParams({ includeArchived: true })).toEqual({ includeArchived: true })
    expect(buildGetChatRoomsParams({ includeArchived: false })).toBeUndefined()
    expect(buildGetChatRoomsParams({ includeArchived: true, search: '  كامري  ' })).toEqual({
      includeArchived: true,
      search: 'كامري',
    })
  })
})

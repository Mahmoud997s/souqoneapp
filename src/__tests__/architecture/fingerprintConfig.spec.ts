import { DEFAULT_SOURCE_SKIPS, SourceSkips } from 'expo/fingerprint'

describe('fingerprint.config.js', () => {
  it('uses DEFAULT_SOURCE_SKIPS | SourceSkips.GitIgnore so .gitignore changes do not move runtimeVersion', () => {
    const config: unknown = jest.requireActual('../../../fingerprint.config')
    expect(config).toEqual({
      sourceSkips: DEFAULT_SOURCE_SKIPS | SourceSkips.GitIgnore,
    })
  })
})

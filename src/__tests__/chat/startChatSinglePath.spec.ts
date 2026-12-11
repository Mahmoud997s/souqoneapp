/**
 * Starting a chat about a listing goes through useStartChat only, so the terms gate,
 * the blocked message and the chat header stay the same everywhere.
 * The files listed here are the only other callers of chatApi.createRoom.
 */
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

const ALLOWED = new Set([
  'src/hooks/useStartChat.ts',
  // Public profile: finds the seller's newest listing first, then starts the chat. Not migrated yet.
  'app/profile/[userId].tsx',
  // useCreateRoom: exported but used nowhere.
  'src/hooks/useChat.ts',
])

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === '_parked' || entry.name === 'node_modules') continue
      out.push(...sourceFiles(full))
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry.name) || /\.spec\.tsx?$/.test(entry.name)) continue
    out.push(full)
  }
  return out
}

describe('start chat has one path', () => {
  it('calls chatApi.createRoom only from useStartChat and the known files', () => {
    const callers = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'app'))]
      .filter((file) => fs.readFileSync(file, 'utf8').includes('chatApi.createRoom('))
      .map((file) => path.relative(ROOT, file).replace(/\\/g, '/'))
      .filter((rel) => !rel.startsWith('src/api/'))
      .sort()
    expect(callers.filter((rel) => !ALLOWED.has(rel))).toEqual([])
    expect(callers).toContain('src/hooks/useStartChat.ts')
  })
})

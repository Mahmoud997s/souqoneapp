import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

/** Every source file under a folder, tests aside, so a file added to it is checked with the rest. */
export function sourceFilesIn(folder: string): string[] {
  return fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(folder, entry.name)
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFilesIn(file)
    return /\.tsx?$/.test(entry.name) && !entry.name.includes('.spec.') ? [file] : []
  })
}

export function cardFiles(): string[] {
  return sourceFilesIn('src/components/cards')
}

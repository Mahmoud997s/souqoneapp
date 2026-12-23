import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')
const CARDS = 'src/components/cards'

/** Every source file of the cards, so a file added to it is checked with the rest. */
export function cardFiles(): string[] {
  return ['.', 'model', 'parts'].flatMap((folder) =>
    fs
      .readdirSync(path.join(ROOT, CARDS, folder))
      .filter((name) => /\.tsx?$/.test(name) && !name.includes('.spec.'))
      .map((name) => path.posix.join(CARDS, folder, name)),
  )
}

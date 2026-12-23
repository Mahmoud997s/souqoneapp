import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')
const CARDS = 'src/components/cards'
/** The card this look replaces; it leaves with its last user. */
const OLD_CARDS = ['EquipCard.tsx']

/** Every source file of the new cards, so a file added to it is checked with the rest. */
export function newCardFiles(): string[] {
  return ['.', 'model', 'parts'].flatMap((folder) =>
    fs
      .readdirSync(path.join(ROOT, CARDS, folder))
      .filter((name) => /\.tsx?$/.test(name) && !name.includes('.spec.') && !OLD_CARDS.includes(name))
      .map((name) => path.posix.join(CARDS, folder, name)),
  )
}

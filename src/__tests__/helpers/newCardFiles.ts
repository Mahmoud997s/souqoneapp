import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')
const CARDS = 'src/components/cards'
/** The cards this look replaces; they leave with their last user. */
const OLD_CARDS = ['EquipCard.tsx', 'OperatorCard.tsx']

/** Every source file of the new listing card, so a file added to it is checked with the rest. */
export function newCardFiles(): string[] {
  return ['.', 'model', 'parts'].flatMap((folder) =>
    fs
      .readdirSync(path.join(ROOT, CARDS, folder))
      .filter((name) => /\.tsx?$/.test(name) && !name.includes('.spec.') && !OLD_CARDS.includes(name))
      .map((name) => path.posix.join(CARDS, folder, name)),
  )
}

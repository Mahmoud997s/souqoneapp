import fs from 'fs'
import path from 'path'
import { mapEquipmentToCard, mapPartToCard, mapServiceToCard } from '../../utils/mappers'
import { formatServicePrice } from '../../screens/services/utils/serviceFormatters'

const ROOT = path.resolve(__dirname, '../../..')
const OMR = 'ر.ع'
const DOTTED = 'ر.ع.'

/** Live app source: `app/` and `src/`, without tests and without the parked (not shipped) code. */
function liveSourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return ['node_modules', '_parked', '__tests__', '__snapshots__'].includes(entry.name) ? [] : liveSourceFiles(full)
    }
    const isSource = /\.(ts|tsx)$/.test(entry.name)
    const isTest = /\.(spec|test)\.(ts|tsx)$/.test(entry.name)
    return isSource && !isTest ? [full] : []
  })
}

describe('Omani rial is written "ر.ع" everywhere in the live app', () => {
  it('no live source file writes "ر.ع."', () => {
    const offenders = [path.join(ROOT, 'app'), path.join(ROOT, 'src')]
      .flatMap(liveSourceFiles)
      .flatMap((file) =>
        fs
          .readFileSync(file, 'utf8')
          .split('\n')
          .map((line, index) => ({ line, at: `${path.relative(ROOT, file)}:${index + 1}` }))
          .filter(({ line }) => line.includes(DOTTED))
          .map(({ at }) => at)
      )
    expect(offenders).toEqual([])
  })

  it('equipment wanted budget text', () => {
    const card = mapEquipmentToCard({ id: 'e1', title: 'مطلوب', listingType: 'EQUIPMENT_WANTED', budgetMin: 5000, budgetMax: 9000 })
    expect(card.priceText).toBe(`5,000 - 9,000 ${OMR}`)
  })

  it('mapper currency default', () => {
    expect(mapServiceToCard({ id: 's1', title: 'خدمة', price: 10 }).currency).toBe(OMR)
    expect(mapPartToCard({ id: 'p1', title: 'قطعة', price: 10 }).currency).toBe(OMR)
  })

  it('service detail price', () => {
    expect(formatServicePrice(undefined, undefined, 20, 'OMR').amountLabel).toBe(`20 ${OMR}`)
  })
})

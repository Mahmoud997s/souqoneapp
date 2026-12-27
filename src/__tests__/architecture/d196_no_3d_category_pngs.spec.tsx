import fs from 'fs'
import path from 'path'

describe('D-196: Architectural Gate — 3D Category PNG Removal & Add Button Vector Restoration (FINAL-2)', () => {
  const rootDir = path.resolve(__dirname, '../../../')

  it('Gate 1: add-button.png and AddListingButton.tsx do NOT exist (old vector add button restored)', () => {
    const addButtonPng = path.resolve(rootDir, 'assets/images/add-button.png')
    const addListingButtonTsx = path.resolve(rootDir, 'src/components/navigation/AddListingButton.tsx')
    expect(fs.existsSync(addButtonPng)).toBe(false)
    expect(fs.existsSync(addListingButtonTsx)).toBe(false)
  })

  it('Gate 2: verified-badge-3d.png is strictly preserved', () => {
    const verifiedBadge = path.resolve(rootDir, 'assets/images/verified-badge-3d.png')
    expect(fs.existsSync(verifiedBadge)).toBe(true)
  })

  it('Gate 3: no 3D category pictures are left', () => {
    expect(fs.existsSync(path.resolve(rootDir, 'assets/images/categories'))).toBe(false)
  })
})

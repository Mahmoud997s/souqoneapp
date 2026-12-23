/** Everything under assets/ ships in the update, and knip does not see images, so an unused one is caught here. */
import { appSourceFiles, filesUnder, readAppFile, type SourceFile } from '../helpers/appSourceFiles'

const ASSET_REFERENCE = /(?:require\(\s*|from\s+|:\s*)['"][^'"]*\b(assets\/[^'"]+)['"]/g

function findUnusedAssets(assets: string[], files: SourceFile[]): string[] {
  const used = new Set(files.flatMap(({ text }) => [...text.matchAll(ASSET_REFERENCE)].map(([, asset]) => asset)))
  return assets.filter((asset) => !used.has(asset))
}

describe('every asset is used', () => {
  it('reports an asset that only a comment mentions', () => {
    const files = [{ path: 'src/colors.ts', text: '// Sampled from assets/old-logo.png' }]

    expect(findUnusedAssets(['assets/old-logo.png'], files)).toEqual(['assets/old-logo.png'])
  })

  it('takes an asset required by code or named in app.json as used', () => {
    const files = [
      { path: 'src/Logo.tsx', text: "const LOGO = require('../../assets/images/logo.png')" },
      { path: 'app.json', text: '{ "icon": "./assets/icon.png" }' },
    ]

    expect(findUnusedAssets(['assets/images/logo.png', 'assets/icon.png'], files)).toEqual([])
  })

  it('finds none in the app', () => {
    const assets = filesUnder('assets')

    expect(assets.length).toBeGreaterThan(50)
    expect(findUnusedAssets(assets, [...appSourceFiles(), readAppFile('app.json')])).toEqual([])
  })
})

import fs from 'fs'
import path from 'path'
import { cardFiles } from '../helpers/cardFiles'

/** Glass and blur are native views of their own; one on each card of a list makes a fling stutter. */
it.each(cardFiles())('%s draws no glass and no blur', (file) => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../..', file), 'utf8')
  expect(source).not.toMatch(/GlassSurface|GlassView|BlurView/)
})

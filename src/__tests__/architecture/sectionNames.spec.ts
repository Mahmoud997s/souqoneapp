import ts from 'typescript'
import { SECTION_NAMES } from '../../constants/sectionNames'
import { appSourceFiles, type SourceFile } from '../helpers/appSourceFiles'
import { syntaxNodes } from '../helpers/syntaxNodes'

const SOURCE = 'src/constants/sectionNames.ts'
const OTHER_WORDS = ['باصات', 'معدات ثقيلة', 'خدمات السيارات', 'خدمات المركبات']

/** Without the article and the marks: «المشغّلين» and «مشغلين» are one name. */
const plain = (text: string) =>
  text
    .replace(/[\u064B-\u0652]/g, '')
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^ال/, ''))
    .join(' ')
const NAMES = new Set([...Object.values(SECTION_NAMES), ...OTHER_WORDS].map(plain))

const isText = (node: ts.Node): node is ts.StringLiteralLike | ts.JsxText => ts.isStringLiteralLike(node) || ts.isJsxText(node)
const namesWritten = (file: SourceFile) =>
  syntaxNodes(file)
    .filter(isText)
    .filter(({ text }) => NAMES.has(plain(text)))
    .map(({ text }) => `${file.path}: ${text.trim()}`)

describe('the names of the sections', () => {
  it('are written once, and read from there', () => {
    const files = appSourceFiles().filter(({ path }) => path !== SOURCE && !path.startsWith('src/_parked/'))
    expect(files.flatMap(namesWritten)).toEqual([])
  })

  it.each([
    ["const tab = { label: 'معدات ثقيلة' }", 1],
    ["const tab = { label: 'المشغّلين' }", 1],
    ['const heading = <Text>قطع الغيار</Text>', 1],
    ["const title = 'خدمات قريبة منك'", 0],
  ])('are seen in %s', (text, times) => {
    expect(namesWritten({ path: 'x.tsx', text })).toHaveLength(times)
  })
})

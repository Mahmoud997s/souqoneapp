/** knip sees files and exports, not the keys of a StyleSheet, so a style nobody reads is caught here. */
import ts from 'typescript'
import { appSourceFiles, type SourceFile } from '../helpers/appSourceFiles'

interface StyleSheetDeclaration {
  name: string
  isExported: boolean
  keys: string[]
}

/** Stands for every key: the sheet is passed on whole, or read by a key known only at run time. */
const ANY_KEY = '*'

function parse({ path, text }: SourceFile): ts.SourceFile {
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
}

function nodesOf(node: ts.Node): ts.Node[] {
  const children: ts.Node[] = []
  ts.forEachChild(node, (child) => {
    children.push(child)
  })
  return [node, ...children.flatMap(nodesOf)]
}

function styleSheetsIn(nodes: ts.Node[]): StyleSheetDeclaration[] {
  const constants = nodes.filter(ts.isVariableDeclaration)
  const objectOf = (value: ts.Expression | undefined): ts.ObjectLiteralExpression | undefined => {
    if (value && ts.isIdentifier(value)) return objectOf(constants.find(({ name }) => name.getText() === value.text)?.initializer)
    return value && ts.isObjectLiteralExpression(value) ? value : undefined
  }
  return constants.flatMap((constant) => {
    const { initializer } = constant
    if (!initializer || !ts.isCallExpression(initializer) || initializer.expression.getText() !== 'StyleSheet.create') return []
    const name = constant.name.getText()
    const styles = objectOf(initializer.arguments[0])
    if (!styles) throw new Error(`The styles of ${name} in ${constant.getSourceFile().fileName} cannot be read`)
    return [
      {
        name,
        isExported: (ts.getCombinedModifierFlags(constant) & ts.ModifierFlags.Export) !== 0,
        keys: styles.properties.flatMap((property) => (property.name ? [property.name.getText()] : [])),
      },
    ]
  })
}

function keyReadFrom(sheet: ts.Identifier): string | undefined {
  const { parent } = sheet
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === sheet ? parent.name.text : undefined
  if (ts.isImportSpecifier(parent) || ts.isExportSpecifier(parent)) return undefined
  const isDeclaredName = 'name' in parent && parent.name === sheet
  return isDeclaredName ? undefined : ANY_KEY
}

/** Every `sheet.key` a file reads, with an imported sheet under the name its own file gave it. */
function readsIn(nodes: ts.Node[]): Set<string> {
  const originalNames = new Map(nodes.filter(ts.isImportSpecifier).map(({ name, propertyName }) => [name.text, (propertyName ?? name).text]))
  return new Set(
    nodes.filter(ts.isIdentifier).flatMap((identifier) => {
      const key = keyReadFrom(identifier)
      return key ? [`${originalNames.get(identifier.text) ?? identifier.text}.${key}`] : []
    }),
  )
}

function findUnusedStyles(files: SourceFile[]): string[] {
  const parsed = files.map((file) => {
    const nodes = nodesOf(parse(file))
    return { path: file.path, sheets: styleSheetsIn(nodes), reads: readsIn(nodes) }
  })
  return parsed.flatMap(({ path, sheets, reads }) =>
    sheets.flatMap(({ name, isExported, keys }) => {
      const readers = isExported ? parsed.map((file) => file.reads) : [reads]
      const isRead = (key: string) => readers.some((read) => read.has(`${name}.${key}`))
      return isRead(ANY_KEY) ? [] : keys.filter((key) => !isRead(key)).map((key) => `${path}: ${name}.${key}`)
    }),
  )
}

const sheetFile = (declaration: string, use = ''): SourceFile => ({ path: 'src/Card.tsx', text: `${declaration};\n${use}` })
const SHEET = 'const s = StyleSheet.create({ title: { flex: 1 }, price: { flex: 1 } })'
const SHARED_SHEET = `export ${SHEET.replace('const s', 'const cardStyles')}`

describe('every style is used', () => {
  it('reports a style nobody reads', () => {
    expect(findUnusedStyles([sheetFile(SHEET, '<Text style={s.title} />')])).toEqual(['src/Card.tsx: s.price'])
  })

  it('reports a style of a sheet made from a constant', () => {
    const fromConstant = 'const BASE = { title: {}, price: {} }\nconst s = StyleSheet.create(BASE)'

    expect(findUnusedStyles([sheetFile(fromConstant, '<Text style={s.title} />')])).toEqual(['src/Card.tsx: s.price'])
  })

  it('does not take the same key of another file for a use', () => {
    const other = { path: 'src/Other.tsx', text: '<Text style={s.price} />' }

    expect(findUnusedStyles([sheetFile(SHEET, '<Text style={s.title} />'), other])).toEqual(['src/Card.tsx: s.price'])
  })

  it('counts a use of an exported sheet in another file, under any name', () => {
    const other = {
      path: 'src/Other.tsx',
      text: "import { cardStyles as styles } from './Card'\n<Text style={styles.title} />",
    }

    expect(findUnusedStyles([sheetFile(SHARED_SHEET), other])).toEqual(['src/Card.tsx: cardStyles.price'])
  })

  it.each(['<Text style={s[kind]} />', '<Card styles={s} />'])('takes every style as used in %s', (use) => {
    expect(findUnusedStyles([sheetFile(SHEET, use)])).toEqual([])
  })

  it('finds none in the app', () => {
    const files = appSourceFiles().filter(({ path }) => !path.startsWith('src/_parked/'))

    expect(files.filter(({ text }) => text.includes('StyleSheet.create')).length).toBeGreaterThan(200)
    expect(findUnusedStyles(files)).toEqual([])
  })
})

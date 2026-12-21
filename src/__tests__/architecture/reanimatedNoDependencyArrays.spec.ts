/**
 * Guard: no Reanimated hook in the app gets a dependency array. On native, Reanimated 4.7 ignores
 * it (the hooks rebuild from the worklets' own captured values) and logs "Dependencies should only
 * be used on the web and are always ignored on native" in development. The app ships to iOS and
 * Android only, so a dependency array is dead code that only makes noise.
 */
import fs from 'fs'
import path from 'path'
import ts from 'typescript'

const ROOT = path.resolve(__dirname, '../../..')
/** Hook name -> index of its dependency-array argument in Reanimated 4.7. */
const DEPS_ARG_INDEX: Record<string, number> = {
  useAnimatedStyle: 1,
  useAnimatedProps: 1,
  useDerivedValue: 1,
  useAnimatedReaction: 2,
  useAnimatedScrollHandler: 1,
  useHandler: 1,
  useComposedEventHandler: 1,
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (!['__tests__', '_parked', 'node_modules'].includes(e.name)) sourceFiles(p, out)
    } else if (/\.(ts|tsx)$/.test(e.name) && !/\.(spec|test)\./.test(e.name)) {
      out.push(p)
    }
  }
  return out
}

function callsWithDependencies(file: string): string[] {
  const text = fs.readFileSync(file, 'utf8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const hook = node.expression.getText(source).split('.').pop() ?? ''
      const index = DEPS_ARG_INDEX[hook]
      if (index !== undefined && node.arguments.length > index) {
        found.push(`${path.relative(ROOT, file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${hook}`)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

describe('Reanimated hooks without dependency arrays', () => {
  const files = [...sourceFiles(path.join(ROOT, 'app')), ...sourceFiles(path.join(ROOT, 'src'))]

  it('finds the hooks it checks', () => {
    const withHooks = files.filter((f) => /use(AnimatedStyle|AnimatedScrollHandler|AnimatedReaction)\(/.test(fs.readFileSync(f, 'utf8')))
    expect(withHooks.length).toBeGreaterThan(20)
  })

  it('no hook call passes a dependency array', () => {
    expect(files.flatMap(callsWithDependencies)).toEqual([])
  })
})

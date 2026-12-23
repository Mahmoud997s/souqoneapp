import ts from 'typescript'
import type { SourceFile } from './appSourceFiles'

function nodesOf(node: ts.Node): ts.Node[] {
  const children: ts.Node[] = []
  ts.forEachChild(node, (child) => {
    children.push(child)
  })
  return [node, ...children.flatMap(nodesOf)]
}

/** Every node of a file's code, the file itself first. */
export function syntaxNodes({ path, text }: SourceFile): ts.Node[] {
  return nodesOf(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS))
}

/**
 * Test helper: reads a worklet the way the UI thread gets it.
 *
 * Jest runs worklets as plain functions on the JS thread, where every module
 * value is in scope. On the phone, a worklet is the code string the worklets
 * Babel plugin writes, run on another runtime with only the values it captured
 * (this.__closure). This compiles a file with the app's own Babel config, takes
 * that code string and runs it with only its captured values, so an error that
 * would happen on the UI thread happens here too.
 */
import { transformFileSync } from '@babel/core'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

export interface CompiledWorklet {
  /** The worklet's name as the plugin wrote it, e.g. headerProgress_homeHeaderMotionTs1. */
  name: string
  /** The code the UI thread runs. */
  code: string
  /** Its parameter list, as written in that code. */
  params: string
  /** The module values the worklet captured, by name. */
  captured: string[]
}

const CODE_RE = /code:"((?:[^"\\]|\\.)*)"/g

/** Every worklet of one file, as the shipped bundle has them. */
export function compileWorklets(file: string): CompiledWorklet[] {
  const abs = path.isAbsolute(file) ? file : path.join(ROOT, file)
  const out = transformFileSync(abs, { filename: abs, cwd: ROOT, envName: 'production', babelrc: false, configFile: path.join(ROOT, 'babel.config.js') })
  const code = out?.code ?? ''
  const result: CompiledWorklet[] = []
  for (const m of code.matchAll(CODE_RE)) {
    const body = JSON.parse(`"${m[1]}"`) as string
    const head = body.match(/^\(?function\s*(\w*)\(([^)]*)\)/)
    if (!head) continue
    const closure = body.match(/(?:const\{([^}]*)\}|let\[([^\]]*)\])=this\.__closure/)
    const rawClosure = closure ? (closure[1] ?? closure[2] ?? '') : ''
    const captured = rawClosure.split(',').map((s) => s.split(':')[0].trim()).filter(Boolean)
    result.push({ name: head[1], code: body, params: head[2], captured })
  }
  return result
}

/** Captured names that a worklet's parameter list reads (they are not set yet when it does). */
export function capturedNamesInParams(w: CompiledWorklet): string[] {
  return w.captured.filter((n) => new RegExp(`\\b${n}\\b`).test(w.params))
}

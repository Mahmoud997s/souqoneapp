import fs from 'node:fs'
import path from 'node:path'

const APP_ROOT = path.resolve(__dirname, '../../..')
const SOURCE_DIRS = ['app', 'src']

export interface SourceFile {
  path: string
  text: string
}

/** Every file under a folder of the app, as a path from the app's root. */
export function filesUnder(dir: string): string[] {
  return fs
    .readdirSync(path.join(APP_ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(APP_ROOT, path.join(entry.parentPath, entry.name)).replace(/\\/g, '/'))
}

export function readAppFile(file: string): SourceFile {
  return { path: file, text: fs.readFileSync(path.join(APP_ROOT, file), 'utf8') }
}

/** The app's own code without its tests. Hidden sections (src/_parked) are included: they still use what they import. */
export function appSourceFiles(): SourceFile[] {
  return SOURCE_DIRS.flatMap(filesUnder)
    .filter((file) => /\.tsx?$/.test(file) && !/(^|\/)__tests__\/|\.(spec|test)\./.test(file))
    .map(readAppFile)
}

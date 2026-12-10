import path from 'node:path'
import { spawnSync } from 'node:child_process'

const configPath = path.resolve(__dirname, '../../../eslint.config.js')
const fixturePath = path.resolve(__dirname, '__rules_of_hooks_fixture__.tsx')
const eslintRunner = `
  const { ESLint } = require('eslint')
  const payload = JSON.parse(require('node:fs').readFileSync(0, 'utf8'))
  ;(async () => {
    const eslint = new ESLint({ overrideConfigFile: payload.configPath })
    if (payload.readConfig) {
      const config = await eslint.calculateConfigForFile(payload.filePath)
      process.stdout.write(JSON.stringify({ severity: config?.rules['react-hooks/rules-of-hooks']?.[0] }))
      return
    }
    const [result] = await eslint.lintText(payload.source, { filePath: payload.filePath })
    process.stdout.write(JSON.stringify({ ruleIds: result.messages.map((message) => message.ruleId) }))
  })().catch((error) => {
    process.stderr.write(String(error))
    process.exitCode = 1
  })
`

async function lintComponent(source: string) {
  const execution = spawnSync(process.execPath, ['--experimental-vm-modules', '-e', eslintRunner], {
    encoding: 'utf8',
    input: JSON.stringify({ configPath, filePath: fixturePath, source }),
  })
  if (execution.status !== 0) {
    throw new Error(execution.stderr || `ESLint runner exited with ${execution.status}`)
  }
  return JSON.parse(execution.stdout) as { ruleIds: Array<string | null> }
}

describe('ESLint rules of hooks enforcement', () => {
  it('reports a hook after an early return', async () => {
    const result = await lintComponent(`
      function Example({ ready }: { ready: boolean }) {
        if (!ready) return null
        useExample()
        return null
      }
    `)

    expect(result.ruleIds).toContain('react-hooks/rules-of-hooks')
  })

  it('reports a hook called from a conditional expression', async () => {
    const result = await lintComponent(`
      function Example({ condition }: { condition: boolean }) {
        condition ? useExample() : null
        return null
      }
    `)

    expect(result.ruleIds).toContain('react-hooks/rules-of-hooks')
  })

  it('reports a hook called inside try/catch', async () => {
    const result = await lintComponent(`
      function Example() {
        try {
          use(promise)
        } catch {}
        return null
      }
    `)

    expect(result.ruleIds).toContain('react-hooks/rules-of-hooks')
  })

  it('accepts a hook called unconditionally before rendering', async () => {
    const result = await lintComponent(`
      function Example() {
        useExample()
        return null
      }
    `)

    expect(result.ruleIds).toHaveLength(0)
  })

  it('resolves the repository hook rule at error severity', async () => {
    const execution = spawnSync(process.execPath, ['--experimental-vm-modules', '-e', eslintRunner], {
      encoding: 'utf8',
      input: JSON.stringify({ configPath, filePath: fixturePath, readConfig: true }),
    })
    if (execution.status !== 0) {
      throw new Error(execution.stderr || `ESLint runner exited with ${execution.status}`)
    }
    const config = JSON.parse(execution.stdout) as { severity: number | string }

    expect(config.severity).toBe(2)
  })
})

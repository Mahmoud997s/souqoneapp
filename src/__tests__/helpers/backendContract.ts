import backendContracts from '../contract/backend-query-contracts.json'

interface QueryRule {
  kind: string
  values?: string[]
  list?: boolean
  min?: number
  max?: number
  maxLength?: number
}

export type ContractSection = keyof typeof backendContracts

export const rulesOf = (section: ContractSection): Record<string, QueryRule> => backendContracts[section]

/** The backend's own reading of a query value, as query-params.ts there writes it down. */
function accepts(rule: QueryRule, value: unknown): boolean {
  const text = String(value)
  switch (rule.kind) {
    case 'choice': {
      const asked = Array.isArray(value) ? value.map(String) : rule.list ? text.split(',') : [text]
      return asked.every((choice) => rule.values?.includes(choice))
    }
    case 'boolean':
      return text === 'true' || text === 'false'
    case 'integer':
    case 'number': {
      const amount = Number(text)
      return Number.isFinite(amount) && (rule.kind === 'number' || Number.isInteger(amount)) &&
        amount >= (rule.min ?? -Infinity) && amount <= (rule.max ?? Infinity)
    }
    case 'text':
      return text.length <= (rule.maxLength ?? Infinity)
    default:
      throw new Error(`The backend has a new kind of rule: ${rule.kind}`)
  }
}

/** What the server would answer 400 to, as `field=value`. */
export function refusedBy(section: ContractSection, params: object): string[] {
  const rules = rulesOf(section)
  return Object.entries(params)
    .filter(([field, value]) => value !== undefined && !(rules[field] && accepts(rules[field], value)))
    .map(([field, value]) => `${field}=${String(value)}`)
}

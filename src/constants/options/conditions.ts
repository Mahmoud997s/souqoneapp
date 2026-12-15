import contract from './options-contract.json';

/** Every itemCondition value from the shared contract except NEW (D5). */
export const USED_CONDITIONS: readonly string[] = contract.itemCondition.filter(
  (c) => c !== 'NEW'
);

const USED_CONDITIONS_CSV = USED_CONDITIONS.join(',');

export interface ConditionQueryParams {
  condition?: string;
  conditions?: string;
}

/**
 * Maps a single UI condition filter to server query parameters:
 * - USED -> { conditions: "USED,LIKE_NEW,GOOD,FAIR,POOR" } (derived from contract)
 * - any other non-empty value -> { condition: value }
 * - empty / undefined -> {}
 */
export function buildConditionParams(condition?: string | null): ConditionQueryParams {
  if (typeof condition !== 'string') return {};
  const trimmed = condition.trim();
  if (!trimmed) return {};
  if (trimmed.toUpperCase() === 'USED') {
    return { conditions: USED_CONDITIONS_CSV };
  }
  return { condition: trimmed };
}

import contract from './options/options-contract.json';

export type EquipmentMakeKey = (typeof contract.equipmentMake)[number];

const LABELS: Record<EquipmentMakeKey, string> = contract.labels.equipmentMake;

export const EQUIPMENT_MAKES: ReadonlyArray<{ key: EquipmentMakeKey; labelAr: string }> = contract.equipmentMake.map(
  (key) => ({ key, labelAr: LABELS[key] })
);

export const EQUIPMENT_MAKE_OTHER = 'أخرى' as const;

export const KNOWN_EQUIPMENT_MAKE_KEYS: ReadonlySet<string> = new Set<string>(
  EQUIPMENT_MAKES.map((m) => m.key)
);

export const EQUIPMENT_MAKE_LABELS: Record<string, string> = Object.fromEntries(
  EQUIPMENT_MAKES.map((m) => [m.key, m.labelAr])
);

/** Returns the Arabic label for a known contract make key, or the trimmed text for any other make. */
export function getEquipmentMakeLabel(make?: string | null): string | undefined {
  if (typeof make !== 'string') return undefined;
  const trimmed = make.trim();
  if (!trimmed) return undefined;
  return EQUIPMENT_MAKE_LABELS[trimmed] ?? trimmed;
}

export const EQUIPMENT_MAKE_SELECT_OPTIONS: Array<{
  value: string;
  label: string;
  testID: string;
}> = [
  ...EQUIPMENT_MAKES.map((m) => ({
    value: m.key,
    label: m.labelAr,
    testID: `equipment-make-${m.key}`,
  })),
  {
    value: EQUIPMENT_MAKE_OTHER,
    label: EQUIPMENT_MAKE_OTHER,
    testID: 'equipment-make-other',
  },
];

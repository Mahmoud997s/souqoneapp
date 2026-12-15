import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getBrandLogo } from './brandLogos';
import contract from './options/options-contract.json';

export type EquipmentMakeKey = (typeof contract.equipmentMake)[number];

export interface EquipmentMakeItem {
  key: EquipmentMakeKey;
  id: EquipmentMakeKey;
  name: string;
  labelAr: string;
  en: string;
  logo: ReturnType<typeof getBrandLogo>;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

const EQUIPMENT_MAKE_META: Record<
  EquipmentMakeKey,
  { labelAr: string; en: string; logoSlug?: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }
> = {
  Caterpillar: { labelAr: 'كاتربيلر', en: 'CAT', icon: 'excavator' },
  Komatsu: { labelAr: 'كوماتسو', en: 'Komatsu', icon: 'bulldozer' },
  JCB: { labelAr: 'جي سي بي', en: 'JCB', icon: 'tractor' },
  Bobcat: { labelAr: 'بوبكات', en: 'Bobcat', icon: 'forklift' },
  Volvo: { labelAr: 'فولفو', en: 'Volvo', logoSlug: 'volvo', icon: 'truck' },
  Hitachi: { labelAr: 'هيتاشي', en: 'Hitachi', icon: 'crane' },
  Doosan: { labelAr: 'دوسان', en: 'Doosan', icon: 'dump-truck' },
  SANY: { labelAr: 'ساني', en: 'SANY', icon: 'crane' },
};

const CONTRACT_EQUIPMENT_MAKE_LABELS: Record<string, string> = contract.labels.equipmentMake;

export const EQUIPMENT_MAKES: readonly EquipmentMakeItem[] = (
  contract.equipmentMake as readonly EquipmentMakeKey[]
).map((key) => {
  const meta = EQUIPMENT_MAKE_META[key];
  const labelAr = CONTRACT_EQUIPMENT_MAKE_LABELS[key] ?? meta.labelAr;
  return {
    key,
    id: key,
    name: labelAr,
    labelAr,
    en: meta.en,
    logo: meta.logoSlug ? getBrandLogo(meta.logoSlug) : null,
    icon: meta.icon,
  };
});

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

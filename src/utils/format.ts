import { currencySymbol } from './numberFormat'

const SALARY_PERIOD_AR: Record<string, string> = {
  DAILY: 'يومي',
  MONTHLY: 'شهري',
  YEARLY: 'سنوي',
  NEGOTIABLE: 'قابل للتفاوض',
}

export function formatSalary(
  salary?: number | null,
  period?: string | null,
  currency?: string | null,
): string {
  if (!salary) return 'قابل للتفاوض'
  const cur = currencySymbol(currency)
  const per = period ? SALARY_PERIOD_AR[period] ?? period : ''
  return per ? `${salary.toLocaleString('en-US')} ${cur} / ${per}` : `${salary.toLocaleString('en-US')} ${cur}`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()
}

const AVATAR_HEX_COLORS = [
  '#2563eb', // blue
  '#4f46e5', // indigo
  '#7c3aed', // violet
  '#9333ea', // purple
  '#db2777', // pink
  '#e11d48', // rose
  '#ea580c', // orange
  '#d97706', // amber
  '#059669', // emerald
  '#0d9488', // teal
  '#0891b2', // cyan
  '#0284c7', // sky
]

export function getAvatarColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash + userId.charCodeAt(i)) | 0
  }
  return AVATAR_HEX_COLORS[Math.abs(hash) % AVATAR_HEX_COLORS.length]
}


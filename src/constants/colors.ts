/** Behind every page and every sheet: a twentieth of the brand's turquoise on white. This value is all there is to change. */
const PAGE = '#F2FAFB'

export const Colors = {
  // Official SouqOne Turquoise (#009CB5)
  primary:       '#009CB5', // الفيروزي الرئيسي: لأيقونات الأقسام والعناصر والخلفيات بدون نص أبيض
  primaryStrong: '#007F95', // الفيروزي الغامق: للأزرار والخلفيات الحاملة لنص أو أيقونة بيضاء (WCAG AA 4.70:1)
  primaryDark:  '#192435', // الكحلي: لخلفية البانر الداكن والبطاقات العميقة
  primaryLight: '#009CB5', // الفيروزي الرئيسي
  primaryDeep:  '#11232E', // الفحمي: للعناوين، أسماء الأقسام، أسماء السيارات، والأسعار

  // Accent & Brand
  accent:       '#009CB5',
  brandLogoOrange: '#E8741A', // Sampled from the brand logo

  // Older names for the same palette
  forestGreen:  '#009CB5',
  paleMint:     '#ECF8FA', // الفيروزي الفاتح: لخلفية القسم المحدد وخلفية أيقونة الرئيسية النشطة

  // Equipment Theme

  // Surfaces & Backgrounds
  page:         PAGE,
  pageClear:    `${PAGE}00`, // where the page's colour under the bottom bar lets the page through
  pageLight:    `${PAGE}A6`, // a light that shows on what stands on the page, and not on the page itself
  surface:      '#FFFFFF', // الأبيض: لبطاقات الإعلانات والشريط السفلي
  surfaceAlt:   '#F7F8FA', // الرمادي الفاتح جدًا: لخلفيات بطاقات الأقسام
  white:        '#FFFFFF', // الأبيض
  inputBg:      '#EEF2F5', // الرمادي الفاتح: لمربعات الأيقونات وحقول الإدخال والبحث

  // Text & Typography (100% Opacity)
  text:         '#11232E', // الفحمي: للعناوين، أسماء الأقسام، أسماء السيارات، والأسعار
  text2:        '#11232E',
  textMuted:    '#6B7280', // الرمادي للنصوص: للموقع، الوصف، والنصوص والأيقونات غير النشطة
  placeholder:  '#6B7280',

  // Borders & Dividers
  border:       '#E5E7EB', // الحدود والفواصل: للإطارات والخطوط الفاصلة الخفيفة
  borderStrong: '#009CB5', // حدود العناصر النشطة والمركّزة

  // Semantic
  success:      '#009CB5',
  error:        '#dc2626',
  errorSoftBg:  'rgba(220, 38, 38, 0.08)', // خلفية خفيفة لأزرار الحذف والتحذير (Danger tint)
  warning:      '#f59e0b',
  warningBg:     '#FFFBEB',
  warningBorder: '#FDE68A',
  warningText:   '#92400E',
  transparent:  'transparent',

  // Named soft tokens (pre-computed alpha variants so render paths never call withAlpha per item)
  primaryClear:  'rgba(0, 156, 181, 0)',
  primarySoft12: 'rgba(0, 156, 181, 0.12)',
  primarySoft14: 'rgba(0, 156, 181, 0.14)',
  primarySoft30: 'rgba(0, 156, 181, 0.30)',
  primarySoft32: 'rgba(0, 156, 181, 0.32)', // the edge of a mint pill
  separatorDot:  '#CBD2D9', // the "·" between facts on a card line
  errorSoft06:   'rgba(220, 38, 38, 0.06)',
  errorSoft10:   'rgba(220, 38, 38, 0.10)',
  errorSoft12:   'rgba(220, 38, 38, 0.12)',
  errorBorder40: 'rgba(220, 38, 38, 0.40)',
  scrimDark45:   'rgba(0, 0, 0, 0.45)',
  scrimDark60:   'rgba(0, 0, 0, 0.60)',
  scrimDark65:   'rgba(0, 0, 0, 0.65)',
  scrimSlate85:  'rgba(15, 23, 42, 0.85)',
  whiteAlpha20:  'rgba(255, 255, 255, 0.20)',
  whiteAlpha45:  'rgba(255, 255, 255, 0.45)',
  whiteAlpha85:  'rgba(255, 255, 255, 0.85)',
  whiteAlpha05:  'rgba(255, 255, 255, 0.05)',
  whiteAlpha06:  'rgba(255, 255, 255, 0.06)',
  whiteAlpha08:  'rgba(255, 255, 255, 0.08)',
  whiteAlpha10:  'rgba(255, 255, 255, 0.10)',
  whiteAlpha12:  'rgba(255, 255, 255, 0.12)',
  whiteAlpha15:  'rgba(255, 255, 255, 0.15)',
  whiteAlpha30:  'rgba(255, 255, 255, 0.30)',
  whiteAlpha35:  'rgba(255, 255, 255, 0.35)',
  whiteAlpha50:  'rgba(255,255,255,0.5)',
  whiteAlpha60:  'rgba(255, 255, 255, 0.60)',
  whiteAlpha70:  'rgba(255,255,255,0.7)',
  whiteAlpha72:  'rgba(255, 255, 255, 0.72)',
  whiteAlpha75:  'rgba(255, 255, 255, 0.75)',
  whiteAlpha80:  'rgba(255,255,255,0.8)',
  whiteAlpha90:  'rgba(255, 255, 255, 0.90)',
  whiteAlpha95:  'rgba(255, 255, 255, 0.95)',
  scrimDark05:   'rgba(0, 0, 0, 0.05)',
  scrimDark06:   'rgba(0, 0, 0, 0.06)',
  scrimDark10:   'rgba(0, 0, 0, 0.10)',
  scrimDark15:   'rgba(0, 0, 0, 0.15)',
  scrimDark20:   'rgba(0, 0, 0, 0.20)',
  scrimDark35:   'rgba(0, 0, 0, 0.35)',
  scrimDark40:   'rgba(0, 0, 0, 0.40)',
  navyDarkSoft85:'rgba(25, 36, 53, 0.85)',
  emeraldBrightSoft10: 'rgba(22, 163, 74, 0.10)',
  emeraldBrightSoft25: 'rgba(22, 163, 74, 0.25)',
  scrimSlate06:  'rgba(15, 23, 42, 0.06)',
  scrimSlate08:  'rgba(15, 23, 42, 0.08)',
  scrimSlate60:  'rgba(15, 23, 42, 0.60)',
  scrimSlate75:  'rgba(15, 23, 42, 0.75)',
  navySoft08:    'rgba(13, 48, 96, 0.08)',
  blueSoft10:    'rgba(0, 74, 198, 0.10)',
  errorSoft35:   'rgba(220, 38, 38, 0.35)',
  mutedSoft12:   'rgba(107, 114, 128, 0.12)',
  warningSoft15: 'rgba(245, 158, 11, 0.15)',
  warningSoft16: 'rgba(245, 158, 11, 0.16)',
  warningSoft18: 'rgba(245, 158, 11, 0.18)',
  warningBorder38: 'rgba(245, 158, 11, 0.38)',
  warningBorder45: 'rgba(245, 158, 11, 0.45)',

  // Colours of single screens, not part of the brand's palette
  slateBorder:       '#E2E8F0',
  slateSurface:      '#F8FAFC',
  slateHeading:      '#0F172A',
  slateMuted:        '#94A3B8',
  slateSubtleBg:     '#F1F5F9',
  slateText:         '#64748B',
  infoSoftBg:        '#EFF6FF',
  emerald:           '#059669',
  slateBorderStrong: '#CBD5E1',
  slateBody:         '#334155',
  slateSecondary:    '#475569',
  slateDark:         '#1E293B',
  shadowBlack:       '#000000',
  dangerBg:          '#FEF2F2',
  emeraldBright:     '#16A34A',
  dangerBorder:      '#FECACA',
  emeraldBg:         '#ECFDF5',
  infoBorder:        '#BFDBFE',
  infoText:          '#1E40AF',
  amberText:         '#D97706',
  infoPrimary:       '#2563EB',
  dangerBright:      '#EF4444',
  orangeBorder:      '#FED7AA',
  orangeDarkText:    '#9A3412',
  slateTintBg:       '#F7F9FC',
  amberGold:         '#FBBF24',
  orangePrimary:     '#EA580C',
  orangeBg:          '#FFF7ED',
  orangeDeep:        '#C2410C',
  dangerDarkText:    '#991B1B',
  dangerDeep:        '#B91C1C',
  amberSoftBg:       '#FEF3C7',
  blueSoftBg:        '#DBEAFE',
  blueDeepText:      '#1E3A8A',
  blueBright:        '#3B82F6',
  skySoftBg:         '#F0F9FF',
  neutralBorder:     '#E2E4E8',
  emeraldSoft:       '#10B981',
  greenMintBg:       '#DCFCE7',
  chatDivider:       '#EDF2F7',
  iosRedSoftBg:      '#FFE5E5',
  readReceiptBlue:   '#34B7F1',
  coralDanger:       '#FF4D4D',
  mintSoftBg:        '#E5F6E5',
  forestBadgeText:   '#2E7D32',
  slateSoftBorder:   '#EBF0F6',
  gray50Surface:     '#F9FAFB',
  chatInputBorder:   '#E6ECF3',
  slateCoolBg:       '#EEF2F6',
  skyLightBg:        '#E0F2FE',
  dangerLightBorder: '#FCA5A5',
  slateMutedCool:    '#8791A3',
  blueLightBorder:   '#93C5FD',
  dangerSoftBg:      '#FEE2E2',
  emeraldDeepText:   '#065F46',
  emeraldBorder:     '#A7F3D0',
  emeraldDark:       '#047857',
  primaryTintBg:     '#E6F7F9',
  primaryBorderLight:'#B3E7EE',
  // Small turquoise text (< 18px) on white or primaryTintBg: 5.45:1 on #FFFFFF, 4.94:1 on #E6F7F9 (WCAG AA)
  primaryText:       '#007488',
  chatOwnBubbleBg:   '#D2F1F6',
  chatOwnBubbleMutedBg: '#E6F7FA',
  gray100Surface:    '#F3F4F6',

  // The listing card
  cardTitle:         '#111827',
  cardSecondary:     '#55686F', // place, time, "negotiable"
  cardBody:          '#374151', // the specs, an empty heart and share
  cardIconStrong:    '#4B5563', // the owner's menu and an operator's chips
  cardSoftSurface:   '#F3F8FA', // behind the owner's menu, a photo while it loads, and a browse page with nothing to show
  cardDivider:       '#EAF2F5', // over a card's last row
  cardStatusDot:     '#8A9698', // the owner's status, when it is neither live nor a warning
  cardNoteSurface:   '#FFF7E8', // why the admins hid the listing
  cardNoteText:      '#7A4A06',
  cardMintSurface:   '#E9F7FA', // the chat button and a card with no photo
  cardTeal32:        'rgba(0, 127, 149, 0.32)', // the edge of the line about the user's new ad
  unreadSurface:     '#EEFAFC', // a notification not read yet
  unreadEdge:        '#C6EDF6',
  cardFeaturedEdgeEnd: '#C6EDF6', // the light that goes round a quick pick's edge
  cardMutedEdge:     '#D1D5DB', // the handle of the place's sheet

  // The bottom bar
  barIcon:           '#5F6B6D', // a tab at rest
  barEdge:           '#E4EFF2',
  barShadow:         '#0F2326',
  barFadeEnd:        'rgba(255, 255, 255, 0)', // white that lets everything through, at the sides of a light

  // The home
  homeTile:          '#D9EDEA', // behind a category's picture while it loads: the picture's own backdrop
  homeDot:           '#D0DFE4', // a banner that is not the one shown
  homeSky:           '#54CCE4', // where the ring's edge starts
  homeBanner:        '#006679', // a banner's picture where the words stand, and the banner while the picture loads
  homeBannerText:    '#CFEAF0',
  homeBannerAction:  '#F09237', // the orange of «ون» in the app's name
  homeBannerActionText: '#10303A',
  homeEdge:          '#DFEAEE', // around a brand, the loading cards and a white button
  homeLoading:       '#DEEAEE', // the loading shapes
  homeLoadingIcon:   '#B3CDD5',
  homeOfflineText:   '#0B4957',
  // The drawings of the page's states
  stateArtLine:      '#CEE3E9',
  stateArtBack:      '#CEE5EB',
  stateArtEdge:      '#C4DCE3',
  stateArtSignal:    '#7CCBDA',
  stateArtWait:      '#B45309',
  stateArtNone:      '#5B7F89',

  // The browse pages
  browseSwitchOff:   '#CBDADF', // the track of a filter that is off
  browseTabRest:     '#6B7C82', // the row of pictures that is not the one shown
  browseBanner:      '#06374A', // a section's banner while its picture loads
  browseBannerText:  '#BFE6EF',
  browseStaleText:   '#7C2D12',
  browseFloor:       '#0F2A33', // the shadow under a car

  // The add and edit forms
  formTint:          '#F0FAFB', // behind a chosen card, and at the top of a price box
  formIconRest:      '#8AA0A7', // a step not reached, and the arrow of a row
  formPlaceholder:   '#8A9AA0',
  formChangedBg:     '#FFF1E2', // «معدّل» on a section of the edit
  formChangedText:   '#9A4D08',
  formLiveBg:        '#E7F6EF', // the pill of a published ad
  formLiveText:      '#0B6B4F',
  formLiveDot:       '#0F9D6E',
  formRing:          'rgba(84, 204, 228, 0.55)', // the ring round a choice's icon
  formDash:          'rgba(0, 156, 181, 0.55)', // the dashed edge of the photo boxes
  formDock:          'rgba(255, 255, 255, 0.96)', // the floating buttons' bed
  formGlow:          'rgba(0, 127, 149, 0.35)', // under the current step and the success mark
  formScrim:         'rgba(9, 20, 28, 0.45)', // behind a form's sheet and over the upload
  formPhotoCount:    'rgba(17, 35, 46, 0.62)', // under «2 من 6» on a photo
  formPhotoVeil:     'rgba(17, 35, 46, 0.5)', // over a photo not sent yet
  formSwatchEdge:    '#D5DEE1',
  formShadow:        '#000000',
  formMapLand:       '#E6F0EC', // the drawing that stands for the map
  formMapWater:      '#CDE8F1',
  formMapGarden:     '#DCE9E2',
  formMapPark:       '#D5E6DC',
} as const

export const BrandColors = {
  googleBorder: '#DADCE0',
  googleText:   '#3C4043',
  googleBlue:   '#4285F4',
  googleGreen:  '#34A853',
  googleYellow: '#FBBC05',
  googleRed:    '#EA4335',
} as const

/**
 * Converts a CSS/RN color (#RGB, #RRGGBB, #RRGGBBAA, rgb(), rgba()) to rgba(r, g, b, alpha).
 * Clamps alpha to [0, 1], never throws, never double-wraps rgba, and returns invalid input unchanged.
 */
export function withAlpha(color: string, alpha: number): string {
  if (typeof color !== 'string' || typeof alpha !== 'number' || !Number.isFinite(alpha)) {
    return color
  }
  const trimmed = color.trim()
  if (!trimmed) return color

  const clamped = Math.min(1, Math.max(0, alpha))
  const alphaOut = Number(clamped.toFixed(4))

  const hex3 = trimmed.match(/^#([0-9a-fA-F]{3})$/)
  if (hex3) {
    const [r, g, b] = hex3[1].split('').map((ch) => parseInt(ch + ch, 16))
    return `rgba(${r}, ${g}, ${b}, ${alphaOut})`
  }

  const hex6or8 = trimmed.match(/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/)
  if (hex6or8) {
    const hex = hex6or8[1]
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alphaOut})`
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(?:\d*\.?\d+))?\s*\)$/i
  )
  if (rgbMatch) {
    const r = Math.min(255, parseInt(rgbMatch[1], 10))
    const g = Math.min(255, parseInt(rgbMatch[2], 10))
    const b = Math.min(255, parseInt(rgbMatch[3], 10))
    return `rgba(${r}, ${g}, ${b}, ${alphaOut})`
  }

  return color
}

import type { SimilarSection } from '../data/useSimilarCards'

/** What a page is about, something offered or asked for, or a person: its words follow from that. */
export interface DetailSubject {
  /** What stands behind the header: the ad's photos, or a plain cover under the person's picture. */
  cover: 'photos' | 'profile'
  /** Heads a page that cannot show it. */
  header: string
  noun: string
  /** As its owner reads it. */
  ownNoun: string
  /** Whether an old one is warned about: a price goes out of date, a person does not. */
  agesOut: boolean
  goneText: string
  /** Said after goneText when others are shown under it. */
  goneOffer: string
  suggestionsTitle: string
  loadError: StateWords
  offline: StateWords
}

export interface StateWords {
  title: string
  text: string
}

/** The words of the approved drawing for a page that could not be read. */
function failureWords(noun: string): Pick<DetailSubject, 'loadError' | 'offline'> {
  return {
    loadError: { title: `تعذّر تحميل ${noun}`, text: 'المشكلة من عندنا وليست من جهازك. حاول مرة أخرى بعد لحظات.' },
    offline: { title: 'لا يوجد اتصال بالإنترنت', text: `تأكد من تشغيل الواي فاي أو بيانات الهاتف، ثم أعد المحاولة لعرض ${noun}.` },
  }
}

export const AD_SUBJECT: DetailSubject = {
  cover: 'photos',
  header: 'تفاصيل الإعلان',
  noun: 'الإعلان',
  ownNoun: 'إعلانك',
  agesOut: true,
  goneText: 'ربما أُغلق الإعلان أو حذفه صاحبه.',
  goneOffer: 'شاهد إعلانات قريبة منه بالأسفل.',
  suggestionsTitle: 'قد يهمك أيضاً',
  ...failureWords('الإعلان'),
}

export const PROFILE_SUBJECT: DetailSubject = {
  cover: 'profile',
  header: 'ملف المشغّل',
  noun: 'الملف',
  ownNoun: 'ملفك',
  agesOut: false,
  goneText: 'ربما حذف المشغّل ملفه أو أوقف ظهوره.',
  goneOffer: 'شاهد مشغّلين آخرين بالأسفل.',
  suggestionsTitle: 'مشغّلون قد يناسبونك',
  ...failureWords('الملف'),
}

/** A card held in place while the page is read. */
export type LoadingCard = 'summary' | 'facts' | 'description' | 'specs' | 'profile' | 'availability' | 'certificates'

/** What is known about a section's page before its ad is read. */
export interface DetailSection {
  section: SimilarSection
  subject: DetailSubject
  /** The section's list of ads. */
  browseRoute: string
  /** Names that list on the button that opens it. */
  browseLabel: string
  /** The page's first cards, in their order. */
  loading: readonly LoadingCard[]
}

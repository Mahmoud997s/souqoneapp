import { DETAIL_STATE_TEXTS } from '../../../constants/listing-detail/stateTexts'
import type { SimilarSection } from '../../../hooks/listing-detail/useSimilarCards'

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
  suggestionsTitle: string
  loadError: { title: string; text: string }
}

export const AD_SUBJECT: DetailSubject = {
  cover: 'photos',
  header: 'تفاصيل الإعلان',
  noun: 'الإعلان',
  ownNoun: 'إعلانك',
  agesOut: true,
  goneText: 'ربما أُغلق الإعلان أو حذفه صاحبه.',
  suggestionsTitle: 'قد يهمك أيضاً',
  loadError: DETAIL_STATE_TEXTS.error,
}

export const PROFILE_SUBJECT: DetailSubject = {
  cover: 'profile',
  header: 'ملف المشغّل',
  noun: 'الملف',
  ownNoun: 'ملفك',
  agesOut: false,
  goneText: 'ربما حذف المشغّل ملفه أو أوقف ظهوره.',
  suggestionsTitle: 'مشغّلون قد يناسبونك',
  loadError: { title: 'تعذر تحميل الملف', text: 'حدث خطأ غير متوقع أثناء جلب بيانات الملف. يرجى المحاولة مرة أخرى.' },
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

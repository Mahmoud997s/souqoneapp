import { MAX_IMAGES_BY_SECTION } from '../../../constants/options/imageLimits'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import { getMaxListingYear, MIN_LISTING_YEAR_BY_SECTION } from '../../../utils/listingYear'
import { FORM_CONTRACT, type FieldErrorCode, type FormSection } from '../contract/validateValues'

export type Message = string | (Partial<Record<FieldErrorCode, string>> & { other: string })

export interface SectionMessages {
  /** What the form says about a missing or wrong value. */
  form: Record<string, Message>
  /** Said when nothing more exact is known about what is wrong with a field. */
  fallbacks: Readonly<Record<string, string>>
}

/** A section whose ads carry a list of photos and a year of make. */
type PhotoSection = keyof typeof MAX_IMAGES_BY_SECTION & keyof typeof MIN_LISTING_YEAR_BY_SECTION

const photoMessages = (section: FormSection): Record<string, Message> => {
  const max = (MAX_IMAGES_BY_SECTION as Partial<Record<FormSection, number>>)[section]
  if (!max) return {}
  return {
    images: {
      TOO_LONG: `لا يمكن تجاوز ${countAr(max, COUNT_WORDS.photo)}`,
      other: 'يجب إضافة صورة واحدة على الأقل للإعلان',
    },
  }
}

/** A text or a list entry over its limit: a saved ad or an old draft can hold one. */
function tooLong(section: FormSection, field: string, code: FieldErrorCode): string | undefined {
  const limits = FORM_CONTRACT[section].fields[field]
  const longest = limits?.maxLength ?? limits?.typedMaxLength
  if (code !== 'TOO_LONG' || longest === undefined) return undefined
  return `${limits.list ? 'كل عنصر' : 'النص'} يجب ألا يتجاوز ${longest} حرفاً`
}

/** The words for one section's errors, with those every section shares. */
export function sectionMessages(section: FormSection, messages: SectionMessages) {
  const { title, description } = FORM_CONTRACT[section].fields
  const shared: Record<string, Message> = {
    title: {
      TOO_LONG: `يجب ألا يتجاوز العنوان ${title.maxLength} حرف`,
      other: `يجب أن يكون العنوان ${title.minLength} أحرف على الأقل`,
    },
    description: {
      TOO_LONG: `يجب ألا يتجاوز الوصف ${description.maxLength} حرف`,
      other: `يجب أن يكون الوصف ${description.minLength} أحرف على الأقل`,
    },
    ...photoMessages(section),
    governorateId: 'يرجى اختيار المحافظة',
    wilayaId: 'يرجى اختيار الولاية',
  }
  const form = { ...shared, ...messages.form }

  return (field: string, code: FieldErrorCode): string => {
    // Built when asked, because the newest year changes while the app is installed.
    if (field === 'year') {
      return `يرجى اختيار سنة صنع صحيحة (${MIN_LISTING_YEAR_BY_SECTION[section as PhotoSection]}-${getMaxListingYear()})`
    }
    const message = form[field] ?? messages.fallbacks[field] ?? 'قيمة غير صالحة'
    const own = typeof message === 'string' ? undefined : message[code]
    return own ?? tooLong(section, field, code) ?? (typeof message === 'string' ? message : message.other)
  }
}

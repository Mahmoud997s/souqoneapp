import type { FormIconName } from '../../../components/ui/FormIcon'
import type { ImageSourcePropType } from 'react-native'

export type IconName = FormIconName

export type FormValues = object

export interface Choice {
  value: string
  label: string
  hint?: string
  icon?: IconName
  image?: ImageSourcePropType
  /** The colour a swatch shows. */
  hex?: string
}

/** The line where the user writes an entry of their own into a list. */
export interface OwnEntry {
  placeholder: string
  maxLength: number
}

/** How the review says a field where that differs from the form. Fields under one label share a row. */
export interface ReviewWords {
  label?: string
  prefix?: string
  suffix?: string
  /** For a switch; empty words leave it out. */
  on?: string
  off?: string
  /** For a number or a price; the word after it, where the review's differs. */
  unit?: string
  /** For a price; what it says when none was typed. */
  empty?: string
  /** How its words follow the earlier words under the same label. */
  joiner?: string
  isWide?: boolean
}

interface Named {
  name: string
  label: string
  /** Shown beside the label when the field is not required. */
  note?: string
  when?: (values: FormValues) => boolean
  /** Stands beside the next field that is also half. */
  half?: boolean
  /** A line is drawn over it. */
  ruled?: boolean
  /** The card it stands in already names it; the label is only for the review. */
  unlabeled?: boolean
  review?: ReviewWords
  /** Another field's review row already says it. */
  isLeftOutOfReview?: boolean
}

/** A field that holds one value under its name. */
export type ValueField = Named &
  (
    | { kind: 'cards'; options: readonly Choice[] }
    /** A few choices one under another, where each says more. */
    | { kind: 'rows'; options: readonly Choice[] }
    /** `isCode` is written left to right; neither it nor `hideCount` shows a count of its letters. */
    | { kind: 'text'; placeholder: string; maxLength: number; multiline?: boolean; isCode?: boolean; hideCount?: boolean }
    | { kind: 'number'; placeholder: string; unit: string; maxLength: number; decimal?: boolean; isGrouped?: boolean }
    | { kind: 'segmented'; options: readonly Choice[] }
    /** One of a few words, as pills. */
    | { kind: 'pills'; options: readonly Choice[] }
    /** `isCategory` draws the tall tiles of a section's categories. */
    | { kind: 'tiles'; options: readonly Choice[]; columns: number; isMany?: boolean; isCategory?: boolean }
    | { kind: 'swatches'; options: readonly Choice[]; more: readonly Choice[] }
    | { kind: 'years'; minYear: number }
    | { kind: 'counter'; min: number; start: number }
    | { kind: 'chips'; options: readonly Choice[]; own: OwnEntry }
    | { kind: 'switch'; hint: string; icon: IconName }
    | { kind: 'price'; caption?: string }
  )

/** A field drawn by its own component, which reads the values it needs. */
export interface OwnField {
  kind: 'own'
  /** The names whose errors it shows; the first is where the form scrolls to. */
  names: readonly string[]
  render: () => React.ReactNode
  when?: (values: FormValues) => boolean
  /** What the review says about it; photos are drawn by the review itself. */
  rows?: (values: FormValues) => readonly SpecRow[]
}

/** One fact in the review. */
export interface SpecRow {
  label: string
  value: string
  isWide?: boolean
  joiner?: string
}

export type Field = ValueField | OwnField

export interface Card {
  kind: 'card'
  id: string
  /** A card without a title has no head; one with a title has its icon. */
  icon?: IconName
  title?: string | ((values: FormValues) => string)
  note?: string | ((values: FormValues) => string)
  /** Closed until opened, for what few ads fill in. */
  folded?: boolean
  fields: readonly Field[]
  when?: (values: FormValues) => boolean
}

export type Block = Card | Field

export interface FormStep {
  /** The short name under the step's circle, and on the button that leads to it. */
  name: string
  /** The section's name in the review and on the edit page. */
  title: string
  icon: IconName
  /** The icon on the section's card and row, where it differs from the step's circle. */
  sectionIcon?: IconName
  /** The line under the section on the edit page. */
  summary: (values: FormValues) => string
  /** The section is the ad's photos, which the review and the edit page show as pictures. */
  isPhotos?: boolean
  headline: (values: FormValues) => { title: string; sub: string }
  blocks: readonly Block[]
}

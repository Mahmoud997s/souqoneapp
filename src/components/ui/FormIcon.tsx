import Svg, { Path } from 'react-native-svg'

/** The icons of the add and edit forms, as their prototype draws them: one stroked path each. */
const PATHS = {
  back: 'M9 5l7 7-7 7',
  next: 'M15 5l-7 7 7 7',
  x: 'M6 6l12 12M18 6L6 18',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  badge: 'M12 3a6 6 0 100 12 6 6 0 000-12z M9 14l-2 7 5-3 5 3-2-7',
  wrench: 'M14.5 6.5a4.5 4.5 0 015.9-4.1l-3 3 1.2 2 2 1.2 3-3a4.5 4.5 0 01-6 5.7L9 20a2.1 2.1 0 01-3-3l8.6-8.6a4.5 4.5 0 01-.1-1.9z',
  cog: 'M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z M19 12a7 7 0 00-.1-1.2l2-1.5-2-3.5-2.3 1a7 7 0 00-2-1.2L14.2 3h-4.4l-.4 2.6a7 7 0 00-2 1.2l-2.3-1-2 3.5 2 1.5a7 7 0 000 2.4l-2 1.5 2 3.5 2.3-1a7 7 0 002 1.2l.4 2.6h4.4l.4-2.6a7 7 0 002-1.2l2.3 1 2-3.5-2-1.5c.1-.4.1-.8.1-1.2z',
  cam: 'M4 8h3l2-3h6l2 3h3v11H4z M12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M9 9h.01',
  tag: 'M3 12V4h8l10 10-8 8z M7.5 8.5h.01',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14z M20 20l-4-4',
  gauge: 'M4 19a9 9 0 1116 0 M12 14l4-4',
  coin: 'M12 3a9 9 0 100 18 9 9 0 000-18z M15 9c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.1-1.6 M12 6v1.5M12 16.5V18',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z',
  car: 'M3 17v-5l2.2-5.4A2 2 0 017 5.3h10a2 2 0 011.8 1.3L21 12v5z M6 17v2.5 M18 17v2.5 M3 12h18 M7 14.5h.01 M17 14.5h.01',
  bus: 'M5 4h14a1 1 0 011 1v12H4V5a1 1 0 011-1z M4 11h16 M7 17v3 M17 17v3 M8 14h.01 M16 14h.01 M12 4v7',
  cal: 'M4 6h16v15H4z M4 10h16 M8 3v4 M16 3v4',
  crane: 'M4 21h16 M7 21V4l13 5H7 M17 9v5 M15 14h4v3h-4z',
  person: 'M12 4a4 4 0 100 8 4 4 0 000-8z M4 21c0-4 4-6 8-6s8 2 8 6',
  tow: 'M2 16h13V9H9L6 13H2z M15 12l6-6 M21 6v5 M6 16a2 2 0 100 4 2 2 0 000-4z M16 16a2 2 0 100 4 2 2 0 000-4z',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18z M12 7v5l3 2',
  pin: 'M12 21.5s7-6.2 7-11.5a7 7 0 10-14 0c0 5.3 7 11.5 7 11.5z M12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  alert: 'M12 3.5l10 17H2z M12 10v4.5 M12 17.5h.01',
  pen: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',
  doc: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  fuel: 'M5 21V4h9v17 M3 21h13 M5 10h9 M14 8h3l2 3v7a1.5 1.5 0 01-3 0v-4h-2',
  drop: 'M12 3s6 7 6 11.5a6 6 0 11-12 0C6 10 12 3 12 3z',
  leaf: 'M5 19C5 9 11 5 20 4c0 10-5 15-13 14 M5 19l7-8',
  bolt: 'M13 3L5 13.5h6L10 21l9-11h-6z',
  gear: 'M6 4v16 M12 4v16 M18 4v8 M6 12h12 M6 4h.01 M12 4h.01 M18 4h.01',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  wheel: 'M12 3a9 9 0 100 18 9 9 0 000-18z M12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z M12 3v6.5 M4.5 16.5L10 13 M19.5 16.5L14 13',
  seat: 'M7 4v9a2 2 0 002 2h8 M9 15l-1 5 M17 15l1 5 M7 4h3v8h5',
  engine: 'M7 7h6 M10 7v3 M5 10h11l3 3h2v4h-2v2H9l-3-3H5z M2 12v5',
  carside: 'M2 16v-3l3-1 3-4h7l4 4 3 1v3z M7 16a2 2 0 104 0 M15 16a2 2 0 104 0',
  zap: 'M13 2L4 14h6l-1 8 9-12h-6z',
  spring: 'M8 3h8 M7 7l10 2-10 3 10 3-10 3h10 M8 21h8',
  disc: 'M12 3a9 9 0 100 18 9 9 0 000-18z M12 9a3 3 0 100 6 3 3 0 000-6z M12 5.5h.01 M18.5 12h.01 M12 18.5h.01 M5.5 12h.01',
  tire: 'M12 2.5a9.5 9.5 0 100 19 9.5 9.5 0 000-19z M12 7a5 5 0 100 10 5 5 0 000-10z',
  battery: 'M3 8h18v11H3z M6 8V5h3v3 M15 8V5h3v3 M7 13h3 M14 13h3 M15.5 11.5v3',
  oil: 'M5 9h10l5-3v4l-5 4v6H5z M8 9V6h4 M21 14s1.5 2 1.5 3a1.5 1.5 0 01-3 0c0-1 1.5-3 1.5-3z',
  dots: 'M6 12h.01 M12 12h.01 M18 12h.01',
  trash: 'M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13',
  undo: 'M9 7L4 12l5 5 M4 12h10a6 6 0 016 6v1',
  star: 'M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z',
  whats: 'M4 20l1.3-4A8 8 0 118 18.7z M9 8.5c0 4 2.5 6.5 6.5 6.5l1-1.5-2.3-1-1 1c-1.2-.5-2.2-1.5-2.7-2.7l1-1-1-2.3z',
  lock: 'M5.5 11h13v10h-13z M8 11V7.5a4 4 0 018 0V11',
  key: 'M14 4a6 6 0 00-5.6 8.1L3 17.5V21h3.5v-2.5H9V16h2.5l.9-.9A6 6 0 1014 4z M16.5 8h.01',
  chat: 'M4 5h16v11H11l-5 4v-4H4z M8.5 10.5h.01 M12 10.5h.01 M15.5 10.5h.01',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1 M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  wash: 'M4 17v-4l2-4h12l2 4v4z M6 17v2 M18 17v2 M8 3v2 M12 2v3 M16 3v2',
  scan: 'M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M8 12h8',
  spray: 'M9 9h6v12H9z M10 9V5h4v4 M14 6h3 M19 4h.01 M19 8h.01 M21 6h.01',
  chip: 'M7 7h10v10H7z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
} as const

export type FormIconName = keyof typeof PATHS

interface FormIconProps {
  name: FormIconName
  color: string
  size?: number
  /** The line's thickness on the icon's 24 point grid. */
  stroke?: number
}

export function FormIcon({ name, color, size = 20, stroke = 1.9 }: FormIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d={PATHS[name]} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

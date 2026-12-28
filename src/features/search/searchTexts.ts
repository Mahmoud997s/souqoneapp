/** The words of the search tab, as Omanis say them. */
export const SEARCH_TEXTS = {
  title: 'البحث',
  headline: ['كل اللي تدوّر عليه', 'في مكان واحد'],
  everywhere: 'دوّر في كل الأقسام',
  searchIn: (section: string) => `دوّر في ${section}`,
  /** What the field of «all» writes by itself while nobody writes in it. */
  typing: ['تدوّر على كامري نظيفة؟', 'قطع غيار لباترول', 'حفار للإيجار في صحار', 'مشغّل رافعة بخبرة'],
  noMatches: 'ما حصّلنا شي يطابق بحثك',
  empty: 'ما شي إعلانات الحين',
  section: 'القسم',
  recent: 'بحثت عنها',
  clearRecent: 'مسح الكل',
  removeRecent: (term: string) => `شيل ${term}`,
  searchFor: (text: string) => `دوّر على «${text}»`,
  suggesting: 'نجيب لك اقتراحات...',
  suggestFailed: 'ما قدرنا نجيب الاقتراحات',
  retry: 'جرّب مرة ثانية',
  viewAll: 'عرض الكل',
  viewAllIn: (section: string, count: string) => `عرض الكل في ${section} (${count})`,
} as const

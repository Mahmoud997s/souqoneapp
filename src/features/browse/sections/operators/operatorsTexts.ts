/** What only the operators' page says. */
export const OPERATORS_TEXTS = {
  myCard: {
    shown: { title: 'بطاقتك باينة في الدليل', text: 'يشوفها المقاولين في نتائج البحث.', action: 'تعديل' },
    hidden: { title: 'بطاقتك ما باينة في الدليل', text: 'بتحصّل السبب في إعلاناتك.', action: 'شوفها' },
  },
  questions: {
    title: 'أسئلة تتكرر',
    all: [
      {
        question: 'كيف يشتغل دليل المشغّلين؟',
        answer: 'دوّر على مشغّل ولا سايق حسب المعدة والمحافظة، وبعدين كلّمه على طول اتصال ولا رسالة.',
      },
      { question: 'التسجيل ببلاش؟', answer: 'هيه، تسوّي بطاقتك وتدخل الدليل ببلاش.' },
    ],
  },
} as const

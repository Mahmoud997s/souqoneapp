import { countAr, countedWordAr } from './countAr'
import { COUNT_WORDS } from './countWords'

it.each([
  [1, 'سيارة واحدة'],
  [2, 'سيارتين'],
  [3, '3 سيارات'],
  [10, '10 سيارات'],
  [11, '11 سيارة'],
  [100, '100 سيارة'],
  [102, '102 سيارة'],
  [103, '103 سيارات'],
  [1240, '1,240 سيارة'],
])('counts %i as «%s»', (count, said) => {
  expect(countAr(count, ['سيارة واحدة', 'سيارتين', 'سيارات', 'سيارة'])).toBe(said)
})

it.each([
  [0, 'سنة'],
  [1, 'سنة'],
  [2, 'سنوات'],
  [8, 'سنوات'],
  [10, 'سنوات'],
  [11, 'سنة'],
  [103, 'سنوات'],
])('writes «%i» over «%s»', (count, word) => {
  expect(countedWordAr(count, COUNT_WORDS.year)).toBe(word)
})

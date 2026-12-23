import { cardFavoriteLabel, listingCardAccessibilityLabel } from '../cardAccessibility'

describe('listingCardAccessibilityLabel (plan G6)', () => {
  it('reads title, price and place, in that order', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', place: 'مسقط، السيب' })).toBe(
      'كامري، 5,000 ر.ع، مسقط، السيب',
    )
  })

  it('reads "قابل للتفاوض" after the price when the card shows it', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', negotiable: true, place: 'مسقط' })).toBe(
      'كامري، 5,000 ر.ع، قابل للتفاوض، مسقط',
    )
  })

  it('leaves out an empty place and adds the status that ended it at the end', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', place: '  ', status: 'مباع' })).toBe(
      'كامري، 5,000 ر.ع، مباع',
    )
  })

  it('names the favorite button by what it will do', () => {
    expect(cardFavoriteLabel(false)).toBe('إضافة إلى المفضلة')
    expect(cardFavoriteLabel(true)).toBe('إزالة من المفضلة')
  })
})


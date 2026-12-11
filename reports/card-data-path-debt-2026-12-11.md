# Card data path: what is left (2026-12-11)

Goal of the card plan: the API row goes through one mapper (`src/utils/mappers.ts`) into a flat
`UnifiedCardItem`, and a card only shows what that item holds. It never reads `item.raw`.

Line numbers are from master at `8399f5b`.

## Done

- CarCard, BusCard, EquipCard, PartCard, ServiceCard and ListingCardBase never mention `raw`
  (guard: `src/__tests__/architecture/cardsReadNoRaw.spec.ts`).
- Those files, the operator actions and header, and `src/utils/cardItemHelpers.ts` declare no
  `any` (guard: `src/__tests__/architecture/cardsHaveNoAny.spec.ts`).
- `cardItemHelpers.ts` has no code that reads the server row: images, seller badge, negotiable
  flag, vehicle price line (with the daily and monthly rental prices) and service price line all
  come from mapper fields (#340, #342).
- The chat banner shows a service price with the service card's rule (#344).
- The mappers put the owner id and the backend's `isOwn` on the card item (#345).

## Still reading the server row

The cards themselves no longer need these fallbacks: the mappers put the fields on the flat item,
and `src/__tests__/cards/cardOwnerFromMapper.spec.ts` shows the owner check and the favorite type
give the same answer with and without `raw` for every card mapper. The helpers keep the fallback
because screens outside the cards still pass server rows or wrapped items.

1. `src/utils/isOwnListing.ts:29-43` and `:64-65`: owner id and `isOwn` fall back to `raw`. Cards
   now get `ownerId` and `isOwn` from the mapper (#345). Remove the fallback once the detail and
   my-listings callers pass flat items.
2. `src/utils/contactEntityType.ts:41` and `:55`: `raw.listingType` and `raw.licenseTypes`
   fallback. For mapped card items it changes nothing. `favoriteTypeForCard`
   (`src/features/favorites/favoriteEntityTypes.ts:33`) still casts with `(item as any)`.
3. `src/utils/listingLocation.ts:12`: the presence of `raw` is used as the sign that the item is
   mapped. It reads no field from `raw`, but the check should become a field the mapper sets.
4. `src/components/cards/OperatorCard.tsx:29` takes `item: any`, and 27 of its lines mention `raw` (from
   `:57`). It needs the same wrapper change the five listing cards had.

## Still loosely typed

5. `src/screens/search/searchTypes.ts:23`: `export type SearchHit = any`. Search lists hold both
   server hits and mapped card items, so this needs its own split into two types.
6. `src/utils/cardItemHelpers.ts:13`: `CardItemLike` still allows `raw?: CardRawPayload`, so old
   test fixtures that put fields only in `raw` still compile. Remove once items 1 to 3 are done.

## Not tested on a device

None of the card plan PRs were checked on a phone or simulator by Claude. They are
covered by unit, contract and snapshot tests only.

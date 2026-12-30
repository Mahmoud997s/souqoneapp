# Favorites Feature Module

Single source of truth and one unified pipeline for all favorite interactions (cards, detail screens, favorites page, home tab).

## Architecture & Data Flow
1. **IDs Cache (`useIsFavoriteId`)**:
   - Fetches `GET /favorites/ids` on login.
   - Parses into an in-memory `Set<string>` formatted as `<ENTITY_TYPE>:<entityId>`.
   - Each heart reads only its own answer from the Set, so a tap draws one card again, not the list.
   - The account page asks only for the total (`favoriteCountQuery`).
2. **Unified Mutation (`useFavoriteToggle`)**:
   - A tap changes its own key in `['favorite-ids']` at once. A failure takes back that key only, even if the card shows another listing by then.
   - Until the server answers, every heart of the same listing shows the tap and ignores another one.
   - The result, or an Arabic error, shows as a toast.
   - On settle, invalidates `['favorite-ids']` and `['favorites']`.
3. **Keys (`favoriteKey.ts`)**:
   - Builds the key of a favourite. The type is the backend's own name, which each mapper puts on the card (`contactEntityType`).

## Strict Architectural Guard
- **NEVER** import or call `favoritesApi` outside `src/features/favorites/` or `src/api/favorites.ts`.
- **NEVER** build ad-hoc entity type maps in screens or components.
- Enforced by `src/__tests__/architecture/favoritesSingleSource.spec.ts`.

## Adding a New Vertical
1. Set `contactEntityType` to the backend's name in the vertical's mapper. The card saves the listing under it.
2. Add the type to `LISTING_OF` in `src/utils/favoriteCard.ts`, with its tab on the favorites page.

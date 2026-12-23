# Favorites Feature Module

Single source of truth and one unified pipeline for all favorite interactions (cards, detail screens, favorites page, home tab).

## Architecture & Data Flow
1. **IDs Cache (`useFavoriteIds`)**:
   - Fetches `GET /favorites/ids` on login.
   - Parses into an in-memory `Set<string>` formatted as `<ENTITY_TYPE>:<entityId>`.
   - Each heart reads only its own answer from the Set (`useIsFavoriteId`), so a tap draws one card again, not the list.
2. **Unified Mutation (`useFavoriteToggle`)**:
   - A tap changes its own key in `['favorite-ids']` at once. A failure takes back that key only, even if the card shows another listing by then.
   - Until the server answers, every heart of the same listing shows the tap and ignores another one.
   - The result, or an Arabic error, shows as a toast.
   - On settle, invalidates `['favorite-ids']` and `['favorites']`.
3. **Entity Resolution (`favoriteEntityTypes.ts`)**:
   - Single authority mapping cards/categories to backend supported entity types.
   - Profiles (driver, employer, carrier) have no favorites (`favoriteTypeForCard` returns `null`).

## Strict Architectural Guard
- **NEVER** import or call `favoritesApi` outside `src/features/favorites/` or `src/api/favorites.ts`.
- **NEVER** build ad-hoc entity type maps in screens or components.
- Enforced by `src/__tests__/architecture/favoritesSingleSource.spec.ts`.

## Adding a New Vertical
1. Add the backend model enum to `SUPPORTED_FAVORITE_ENTITY_TYPES` in `favoriteEntityTypes.ts`.
2. Map its category in `favoriteTypeForCard`.
3. Pass `favoriteType` to the card or let `favoriteTypeForCard` resolve it automatically.

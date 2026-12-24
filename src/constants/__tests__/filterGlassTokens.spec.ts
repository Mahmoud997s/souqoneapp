import { FilterGlassTokens, QuickChipTokens, MODAL_BACKDROP_OVERLAY, BOTTOM_SHEET_BACKDROP_OVERLAY } from '../filterGlassTokens';
import { TopBarTokens } from '../topBarTokens';
import { Colors } from '../colors';
import { Typography } from '../typography';

describe('FilterGlassTokens', () => {
  it('correctly maps all shared tokens to TopBarTokens and Colors', () => {
    expect(FilterGlassTokens.iceGlassBg).toBe(TopBarTokens.iceGlass);
    expect(FilterGlassTokens.borderColor).toBe(TopBarTokens.buttonBorderColor);
  });

  it('keeps the shapes of master 7353e69 and the shared text styles', () => {
    // QuickFilters chip radius strictly equal to master 7353e69
    expect(FilterGlassTokens.chip.borderRadius).toBe(20);
    expect(QuickChipTokens.borderWidth).toBeLessThanOrEqual(1);
    expect(FilterGlassTokens.chip.text).toBe(Typography.tiny.bold);

    // ListingTabs segmented track equal to master 7353e69
    expect(FilterGlassTokens.tab.trackRadius).toBe(8);
    expect(FilterGlassTokens.tab.trackBorderWidth).toBe(1);
    expect(FilterGlassTokens.tab.inactiveText).toBe(Typography.small.bold);
    expect(FilterGlassTokens.tab.activeText).toBe(Typography.small.heavy);
    expect(FilterGlassTokens.tab.activeBg).toBe(Colors.primaryStrong);
    expect(FilterGlassTokens.tab.activeTextColor).toBe(Colors.white);

    // VisualFiltersBase item cards equal to master 7353e69
    expect(FilterGlassTokens.card.borderRadius).toBe(8);
    expect(QuickChipTokens.borderWidth).toBeLessThanOrEqual(1);
    expect(FilterGlassTokens.card.text).toBe(Typography.tiny.bold);

    // BrowseResultsBar count & clear pills
    expect(FilterGlassTokens.resultsBar.countRadius).toBe(6);
    expect(FilterGlassTokens.resultsBar.clearRadius).toBe(6);
    expect(FilterGlassTokens.resultsBar.text).toBe(Typography.tiny.bold);

    // QuickFilterModal sheet strictly matching master 7353e69 QuickFilterModal.tsx
    expect(FilterGlassTokens.sheet.cardRadius).toBe(16);
    expect(FilterGlassTokens.sheet.dividerWidth).toBe(1); // master borderBottomWidth: 1 per M-036
    expect(FilterGlassTokens.sheet.titleText).toBe(Typography.title.heavy);
    expect(FilterGlassTokens.sheet.optionText).toBe(Typography.lead.bold);
    expect(FilterGlassTokens.sheet.overlayBg).toBe('rgba(0,0,0,0.5)');
    expect(FilterGlassTokens.sheet.bottomSheetOverlayBg).toBe('rgba(0,0,0,0.4)');
    expect(MODAL_BACKDROP_OVERLAY).toBe('rgba(0,0,0,0.5)');
    expect(BOTTOM_SHEET_BACKDROP_OVERLAY).toBe('rgba(0,0,0,0.4)');
  });

  it('preserves semantic state colors across active and selected items', () => {
    expect(QuickChipTokens.selected.bg).toBe(Colors.primaryStrong);
    expect(QuickChipTokens.selected.textColor).toBe(Colors.white);
    expect(QuickChipTokens.pressed.bg).toBe(Colors.paleMint);
    expect(FilterGlassTokens.resultsBar.clearTextColor).toBe(Colors.error);
  });
});

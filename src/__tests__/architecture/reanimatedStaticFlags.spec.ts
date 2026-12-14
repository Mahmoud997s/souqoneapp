/**
 * Reanimated static feature flags are compiled into the native app from
 * package.json ("reanimated.staticFeatureFlags", Reanimated docs: Guides >
 * Feature flags). IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS applies non-layout
 * animated styles (opacity, transform, colors) straight to the native view
 * instead of committing the whole shadow tree each frame.
 */
import pkg from "../../../package.json";
import defaults from "react-native-reanimated/src/featureFlags/staticFlags.json";

const flags =
  (pkg as { reanimated?: { staticFeatureFlags?: Record<string, boolean> } })
    .reanimated?.staticFeatureFlags ?? {};

describe("Reanimated static feature flags", () => {
  it("turns on the direct iOS update for non-layout animated styles", () => {
    expect(flags.IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS).toBe(true);
  });

  it("names only flags this Reanimated version knows", () => {
    for (const name of Object.keys(flags))
      expect(Object.keys(defaults)).toContain(name);
  });

  it("leaves shared element transitions off (Reanimated refuses both together)", () => {
    expect(
      flags.ENABLE_SHARED_ELEMENT_TRANSITIONS ??
        defaults.ENABLE_SHARED_ELEMENT_TRANSITIONS,
    ).toBe(false);
  });
});

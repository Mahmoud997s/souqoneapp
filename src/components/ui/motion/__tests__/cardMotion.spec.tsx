import React from "react";
import { StyleSheet } from "react-native";
import { render, renderHook, act } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { CardMotionListProvider, useCardMotionList } from "../CardMotionList";
import { useHeartPulse } from "../useHeartPulse";
import { CardImageSwiper } from "../../CardImageSwiper";
import { ListingCardCompact } from "../../ListingCardCompact";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn() },
}));
jest.mock("../../../../features/favorites/useFavoriteToggle", () => ({
  useFavoriteToggle: () => ({
    isFavorite: false,
    isBusy: false,
    toggle: jest.fn(),
  }),
}));
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: "light" },
}));

const inList = ({ children }: { children: React.ReactNode }) => (
  <CardMotionListProvider value={{ reduceMotion: false }}>
    {children}
  </CardMotionListProvider>
);

beforeEach(() => jest.mocked(Haptics.impactAsync).mockClear());

type Node = {
  props?: { style?: unknown; source?: unknown };
  children?: unknown[] | null;
};

/** Every node from the root down to (and including) the photo, i.e. the nodes that would move it. */
function pathToPhoto(
  node: Node | null,
  uri: string,
  path: Node[] = [],
): Node[] | null {
  if (!node || typeof node !== "object") return null;
  const here = [...path, node];
  const raw = node.props?.source;
  const sources = (Array.isArray(raw) ? raw : [raw]) as (
    | { uri?: string }
    | undefined
  )[];
  if (sources.some((s) => s?.uri === uri)) return here;
  for (const child of (node.children ?? []) as Node[]) {
    const found = pathToPhoto(child, uri, here);
    if (found) return found;
  }
  return null;
}

function expectStillPhoto(tree: unknown, uri: string) {
  const path = pathToPhoto(tree as Node, uri);
  expect(path).not.toBeNull();
  for (const node of path!) {
    const style = StyleSheet.flatten(node.props?.style as never) as
      | { transform?: unknown }
      | undefined;
    expect(style?.transform).toBeUndefined();
  }
}

const PHOTO = "https://res.cloudinary.com/demo/image/upload/w_400/a.jpg";

describe("card photos in the home feed", () => {
  it("large card photo sits still in its frame: nothing above it moves with the scroll", async () => {
    const screen = await render(
      <CardImageSwiper images={[PHOTO]} cardWidth={360} disableImageSwipe />,
      {
        wrapper: inList,
      },
    );
    expectStillPhoto(screen.toJSON(), PHOTO);
    expect(screen.queryByTestId("card-image-parallax")).toBeNull();
  });

  it.each(["small", "micro"] as const)(
    "%s card photo sits still in its frame",
    async (variant) => {
      const screen = await render(
        <ListingCardCompact
          item={{ id: "l-1" } as never}
          variant={variant}
          title="t"
          priceLabel="1 ر.ع"
          displayImages={[PHOTO]}
          onPress={() => {}}
        />,
        { wrapper: inList },
      );
      expectStillPhoto(screen.toJSON(), PHOTO);
    },
  );

  it("tells cards whether they are in the home feed", async () => {
    expect(
      (await renderHook(() => useCardMotionList())).result.current.inList,
    ).toBe(false);
    expect(
      (await renderHook(() => useCardMotionList(), { wrapper: inList })).result
        .current.inList,
    ).toBe(true);
  });
});

describe("heart pop", () => {
  it("taps the phone when a home card is saved", async () => {
    const { result } = await renderHook(() => useHeartPulse(), {
      wrapper: inList,
    });
    await act(async () => result.current.pulse(true));
    expect(Haptics.impactAsync).toHaveBeenCalledWith("light");
  });

  it("does nothing on unsave or outside the home feed", async () => {
    const home = await renderHook(() => useHeartPulse(), { wrapper: inList });
    await act(async () => home.result.current.pulse(false));
    const elsewhere = await renderHook(() => useHeartPulse());
    await act(async () => elsewhere.result.current.pulse(true));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });
});

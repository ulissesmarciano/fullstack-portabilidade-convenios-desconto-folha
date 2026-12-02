import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIsMobile } from "./use-mobile";

describe("useIsMobile", () => {
  let changeListener: EventListenerOrEventListenerObject | undefined;
  let mediaQueryList: MediaQueryList;

  beforeEach(() => {
    changeListener = undefined;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });

    mediaQueryList = {
      matches: false,
      media: "(max-width: 767px)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event: string, listener: EventListenerOrEventListenerObject) => {
        changeListener = listener;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    };
    vi.spyOn(window, "matchMedia").mockReturnValue(mediaQueryList);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the current viewport width and responds to breakpoint changes", () => {
    const { result } = renderHook(() => useIsMobile());

    expect(window.matchMedia).toHaveBeenCalledWith("(max-width: 767px)");
    expect(result.current).toBe(false);

    act(() => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 767 });
      if (typeof changeListener === "function") changeListener(new Event("change"));
      else changeListener?.handleEvent(new Event("change"));
    });

    expect(result.current).toBe(true);

    act(() => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 768 });
      if (typeof changeListener === "function") changeListener(new Event("change"));
      else changeListener?.handleEvent(new Event("change"));
    });

    expect(result.current).toBe(false);
  });

  it("removes the change listener when unmounted", () => {
    const { unmount } = renderHook(() => useIsMobile());

    unmount();

    expect(mediaQueryList.removeEventListener).toHaveBeenCalledWith("change", changeListener);
  });
});

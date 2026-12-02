import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { getRouter } from "./router";

describe("getRouter", () => {
  it("creates an isolated query client and applies router defaults", () => {
    const firstRouter = getRouter();
    const secondRouter = getRouter();

    expect(firstRouter.options.context.queryClient).toBeInstanceOf(QueryClient);
    expect(firstRouter.options.context.queryClient).not.toBe(
      secondRouter.options.context.queryClient,
    );
    expect(firstRouter.options.scrollRestoration).toBe(true);
    expect(firstRouter.options.defaultPreloadStaleTime).toBe(0);
  });
});

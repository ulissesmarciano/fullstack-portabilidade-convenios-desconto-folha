import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({
  invalidate: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => routerMock,
}));

import { ErrorComponent } from "./error-component";

describe("ErrorComponent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs the error and retries by invalidating the router and resetting the route", () => {
    const error = new Error("Route failed");
    const reset = vi.fn();

    render(<ErrorComponent error={error} reset={reset} />);

    expect(console.error).toHaveBeenCalledWith(error);
    expect(screen.getByRole("heading", { name: "This page didn't load" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(routerMock.invalidate).toHaveBeenCalledOnce();
    expect(reset).toHaveBeenCalledOnce();
  });
});

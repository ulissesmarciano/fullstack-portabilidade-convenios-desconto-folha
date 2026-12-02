import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const loggedConsoleError = vi.spyOn(console, "error").mockImplementation(() => {});

let errorCapture!: typeof import("./error-capture");

beforeAll(async () => {
  errorCapture = await import("./error-capture");
});

afterAll(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

beforeEach(() => {
  loggedConsoleError.mockClear();
  errorCapture.consumeLastCapturedError();
});

describe("describeError", () => {
  it("includes messages, status codes, and nested causes", () => {
    const cause = Object.assign(new Error("Underlying failure"), { statusCode: 503 });
    const error = Object.assign(new Error("Request failed", { cause }), { status: 500 });

    const description = errorCapture.describeError(error);

    expect(description).toContain("Request failed");
    expect(description).toContain("(status 500)");
    expect(description).toContain("caused by: Error: Underlying failure");
    expect(description).toContain("(status 503)");
  });

  it("safely describes non-error values and limits output length", () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;

    expect(errorCapture.describeError("plain failure")).toBe("plain failure");
    expect(errorCapture.describeError({ code: "E_TEST" })).toBe('{"code":"E_TEST"}');
    expect(errorCapture.describeError(circular)).toBe("[object Object]");
    expect(errorCapture.describeError(null)).toBe("");
    expect(errorCapture.describeError(new Error("x".repeat(9_000))).length).toBe(8_000);
  });
});

describe("consumeLastCapturedError", () => {
  it("captures console errors and consumes each error only once", () => {
    const error = new Error("Logged failure");

    console.error(error);

    expect(loggedConsoleError).toHaveBeenCalledWith(expect.stringContaining("Logged failure"));
    expect(errorCapture.consumeLastCapturedError()).toBe(error);
    expect(errorCapture.consumeLastCapturedError()).toBeUndefined();
  });

  it("captures global errors and unhandled rejection reasons", () => {
    const error = new Error("Window failure");
    globalThis.dispatchEvent(new ErrorEvent("error", { error }));
    expect(errorCapture.consumeLastCapturedError()).toBe(error);

    const reason = "Unhandled rejection";
    const rejection = new Event("unhandledrejection");
    Object.defineProperty(rejection, "reason", { value: reason });
    globalThis.dispatchEvent(rejection);
    expect(errorCapture.consumeLastCapturedError()).toBe(reason);
  });

  it("discards captured errors after the time-to-live expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
    console.error(new Error("Expired failure"));

    vi.advanceTimersByTime(5_001);

    expect(errorCapture.consumeLastCapturedError()).toBeUndefined();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const serverEntryMock = vi.hoisted(() => ({
  fetch: vi.fn(),
}));

vi.mock("@tanstack/react-start/server-entry", () => ({
  default: { fetch: serverEntryMock.fetch },
}));

import server from "./server";

const request = new Request("https://app.example.test/");
const environment = { stage: "test" };
const context = { requestId: "request-001" };

describe("server fetch handler", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    serverEntryMock.fetch.mockResolvedValue(new Response("ok", { status: 200 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes successful responses through with the request context", async () => {
    const response = new Response("page", { status: 200 });
    serverEntryMock.fetch.mockResolvedValueOnce(response);

    await expect(server.fetch(request, environment, context)).resolves.toBe(response);
    expect(serverEntryMock.fetch).toHaveBeenCalledWith(request, environment, context);
  });

  it("preserves ordinary server errors and client errors", async () => {
    const ordinaryServerError = new Response('{"message":"failure"}', {
      status: 500,
      headers: { "content-type": "application/json" },
    });
    serverEntryMock.fetch.mockResolvedValueOnce(ordinaryServerError);
    await expect(server.fetch(request, environment, context)).resolves.toBe(ordinaryServerError);

    const clientError = new Response('{"unhandled":true,"message":"HTTPError"}', {
      status: 404,
      headers: { "content-type": "application/json" },
    });
    serverEntryMock.fetch.mockResolvedValueOnce(clientError);
    await expect(server.fetch(request, environment, context)).resolves.toBe(clientError);
  });

  it("replaces h3 swallowed SSR failures with the HTML error page", async () => {
    serverEntryMock.fetch.mockResolvedValueOnce(
      new Response('{"unhandled":true,"message":"HTTPError"}', {
        status: 500,
        headers: { "content-type": "application/json" },
      }),
    );

    const response = await server.fetch(request, environment, context);

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await response.text()).toContain("<title>This page didn't load</title>");
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("returns an HTML error page when loading or rendering the server entry throws", async () => {
    serverEntryMock.fetch.mockRejectedValueOnce(new Error("SSR failed"));

    const response = await server.fetch(request, environment, context);

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await response.text()).toContain("Something went wrong on our end.");
    expect(console.error).toHaveBeenCalledOnce();
  });
});

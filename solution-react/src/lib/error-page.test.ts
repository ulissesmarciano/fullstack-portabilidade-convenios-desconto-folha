import { describe, expect, it } from "vitest";

import { renderErrorPage } from "./error-page";

describe("renderErrorPage", () => {
  it("returns a standalone error page with retry and home actions", () => {
    const html = renderErrorPage();

    expect(html).toContain("<!doctype html>");
    expect(html).toContain('<html lang="en">');
    expect(html).toContain("<title>This page didn't load</title>");
    expect(html).toContain(
      '<button class="primary" onclick="location.reload()">Try again</button>',
    );
    expect(html).toContain('<a class="secondary" href="/">Go home</a>');
  });
});

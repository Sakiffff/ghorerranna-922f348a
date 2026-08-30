import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

describe("manual order call banner", () => {
  const src = read("src/routes/old-home.tsx");

  it("shows a manual-order call strip under the collapsed search bar", () => {
    expect(src).toMatch(/To Order Manually Call: 01533163970/);
    expect(src).toMatch(/aria-label="To order manually call 01533163970"/);
  });

  it("opens a confirmation dialog before dialing", () => {
    expect(src).toMatch(/Want to order manually\?/);
    expect(src).toMatch(/setShowCallDialog/);
    expect(src).toMatch(/window\.location\.href = "tel:01533163970"/);
  });

  it("only renders the strip once the user has scrolled down", () => {
    expect(src).toMatch(/\{scrolled && \(/);
  });
});

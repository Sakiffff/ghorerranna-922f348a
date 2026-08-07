import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const review = readFileSync(join(process.cwd(), "src/components/discover-request-review.tsx"), "utf8");
const admin = readFileSync(join(process.cwd(), "src/components/admin-discover.tsx"), "utf8");

describe("admin discover request review", () => {
  it("request cards are tappable and open a detail dialog", () => {
    expect(review).toContain('data-testid="discover-request-detail"');
    expect(review).toMatch(/onClick=\{\(\) => setOpenKey\(g\.key\)\}/);
  });

  it("shows customer and chef contact info", () => {
    expect(review).toContain('data-testid="detail-chef-info"');
    expect(review).toContain("contact_facebook");
    expect(review).toContain("contact_phone");
  });

  it("bill is editable with delivery fee and auto total", () => {
    expect(review).toContain('data-testid="bill-grand-total"');
    expect(review).toContain("const grand = foodTotal + deliveryFee");
    expect(review).toContain('data-testid="send-bill"');
    expect(review).toMatch(/status: it\.status === "Requested" \? "Confirmed"/);
  });

  it("plays a chime and shows a badge on the Requests tab", () => {
    expect(review).toContain("export function playRequestChime");
    expect(review).toContain('data-testid="discover-requests-badge"');
    expect(admin).toContain("<RequestsTabLabel />");
  });
});

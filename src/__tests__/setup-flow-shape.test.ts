import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const setup = readFileSync(resolve(process.cwd(), "src/routes/setup.tsx"), "utf8");
const root = readFileSync(resolve(process.cwd(), "src/routes/__root.tsx"), "utf8");

describe("meal setup questionnaire", () => {
  it("has 5 steps and no plates-per-day question", () => {
    expect(setup).toMatch(/TOTAL_STEPS = 5/);
    expect(setup).not.toContain("How many plates do you want each day?");
  });

  it("keeps the logo visible on every step", () => {
    const header = setup.split("</header>")[0];
    expect(header).toContain('src={logo}');
    expect(header).not.toMatch(/step > 0 \? \([\s\S]{0,200}ArrowLeft/);
  });

  it("shows the diet details in an info popover instead of long text", () => {
    expect(setup).toContain("<DietInfo />");
    expect(setup).toContain("PopoverContent");
    expect(setup).not.toContain("a chef sending biscuits instead of");
  });

  it("asks for notification permission at the last step", () => {
    expect(setup).toContain("Allow notifications");
    expect(setup).toContain("Know when you're connected with a local home chef.");
    expect(setup).toMatch(/Notification\.requestPermission\(\)/);
    expect(setup).toMatch(/await ensurePushSubscriptionSaved\(\)/);
  });

  it("no longer mounts the global Allow Me! prompt", () => {
    expect(root).not.toContain("NotificationPrompt");
  });
});

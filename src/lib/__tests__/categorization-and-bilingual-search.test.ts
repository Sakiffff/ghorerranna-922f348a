import { describe, it, expect } from "vitest";
import { guessMealCollection } from "@/lib/meal-collection";
import { foodTextMatches } from "@/lib/food-search";

describe("stronger categorization", () => {
  it("always puts breads and their sides in Breakfast", () => {
    for (const name of ["Roti", "রুটি", "Ruti with bhaji", "Porota", "পরোটা", "Paratha & Dim Bhaji", "Luchi", "Alu Bhaji", "আলু ভাজি"]) {
      expect(guessMealCollection({ name })).toBe("Breakfast");
    }
  });

  it("does not treat savoury 'mishti' vegetables as desserts", () => {
    expect(guessMealCollection({ name: "Mishti Kumra Bhuna" })).not.toBe("Desserts");
    expect(guessMealCollection({ name: "মিষ্টি কুমড়া তরকারি" })).not.toBe("Desserts");
    expect(guessMealCollection({ name: "Mishti Alu Bhorta" })).not.toBe("Desserts");
    expect(guessMealCollection({ name: "Doi Begun" })).not.toBe("Desserts");
  });

  it("still recognises real sweets and full meals", () => {
    expect(guessMealCollection({ name: "রসগোল্লা" })).toBe("Desserts");
    expect(guessMealCollection({ name: "Misti Doi" })).toBe("Desserts");
    expect(guessMealCollection({ name: "Kacchi Biriyani" })).toBe("Lunch & Dinner");
    expect(guessMealCollection({ name: "Fuchka" })).toBe("Snacks");
  });
});

describe("bilingual search", () => {
  it("finds Bangla listings from English queries", () => {
    expect(foodTextMatches("গরুর মাংস ভুনা", "beef")).toBe(true);
    expect(foodTextMatches("Gorur Mangsho Bhuna", "beef")).toBe(true);
    expect(foodTextMatches("মুরগির ঝোল", "chicken")).toBe(true);
    expect(foodTextMatches("ইলিশ মাছ", "fish")).toBe(true);
  });

  it("finds English listings from Bangla/Banglish queries", () => {
    expect(foodTextMatches("Beef Tehari", "গরুর মাংস")).toBe(true);
    expect(foodTextMatches("Chicken Curry", "মুরগি")).toBe(true);
    expect(foodTextMatches("Paratha", "রুটি জাতীয়")).toBe(false);
  });

  it("keeps plain text matching working", () => {
    expect(foodTextMatches("Kacchi Biriyani", "biriya")).toBe(true);
    expect(foodTextMatches("Kacchi Biriyani", "pizza")).toBe(false);
  });
});

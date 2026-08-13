// Meal collections power the homepage browsing experience.
// Every dish belongs to exactly one collection. The stored value
// (`dishes.meal_collection`) is written by the AI categorizer; until that
// lands we fall back to a fast multilingual keyword guess so the UI is
// never empty.

export const MEAL_COLLECTIONS = ["Dala Deals", "Breakfast", "Lunch & Dinner", "Snacks", "Desserts"] as const;
export type MealCollection = (typeof MEAL_COLLECTIONS)[number];

export const COLLECTION_META: Record<MealCollection, { emoji: string; tagline: string }> = {
  "Dala Deals": { emoji: "🍽️", tagline: "Most-ordered feast trays — best value on GhorerRanna" },
  Breakfast: { emoji: "🍳", tagline: "Morning plates, parathas & cha" },
  "Lunch & Dinner": { emoji: "🍛", tagline: "Full meals cooked at home" },
  Snacks: { emoji: "🍟", tagline: "Bikaler nasta & street bites" },
  Desserts: { emoji: "🍰", tagline: "Mishti, payesh & sweet endings" },
};

/** A "dala" is a big shared feast tray — our best-selling, best-value listing. */
const DALA_RE = /dala|ডালা/i;

export function isDalaDish(input: { name?: string | null; description?: string | null }): boolean {
  return DALA_RE.test(input.name ?? "") || DALA_RE.test(input.description ?? "");
}


const DESSERT_KW = [
  "dessert", "sweet", "mishti", "misti", "মিষ্টি", "doi", "দই", "yogurt", "curd",
  "payesh", "পায়েস", "firni", "ফিরনি", "kheer", "halua", "halwa", "হালুয়া",
  "roshogolla", "rasgulla", "rosogolla", "রসগোল্লা", "rasmalai", "ras malai",
  "sondesh", "shondesh", "সন্দেশ", "chomchom", "cham cham", "jilapi", "jalebi",
  "pitha", "পিঠা", "cake", "কেক", "pastry", "cupcake", "brownie", "pudding",
  "custard", "falooda", "faluda", "ice cream", "icecream", "kulfi", "laddu",
  "ladoo", "malpua", "shemai", "semai", "সেমাই", "cheesecake", "chocolate",
  "dessert box", "mousse", "tiramisu", "donut", "doughnut",
];

const SNACK_KW = [
  "snack", "nasta", "nashta", "নাস্তা", "singara", "shingara", "সিঙ্গাড়া",
  "samosa", "সমুচা", "somucha", "piyaju", "পিঁয়াজু", "peyaju", "beguni",
  "বেগুনি", "chop", "চপ", "pakora", "pakoda", "fuchka", "puchka", "ফুচকা",
  "chatpati", "chotpoti", "চটপটি", "jhalmuri", "muri", "মুড়ি", "chanachur",
  "fries", "french fry", "chicken fry", "nuggets", "wings", "burger", "বার্গার",
  "sandwich", "স্যান্ডউইচ", "roll", "রোল", "shawarma", "shawrma", "momo",
  "spring roll", "pizza", "toast", "puri", "পুরি", "cutlet", "kabab roll",
  "pitha chop", "chowmein", "chow mein", "noodles", "pasta salad", "popcorn",
  "sausage", "tea time", "coffee", "juice", "borhani", "lassi", "sharbat",
];

const BREAKFAST_KW = [
  "breakfast", "shokaler", "sokaler", "সকালের", "নাশতা", "paratha", "porota",
  "parota", "পরোটা", "roti", "ruti", "রুটি", "luchi", "লুচি", "naan", "নান",
  "bhaji", "ভাজি", "dim", "ডিম", "egg", "omelette", "omelet", "poached",
  "boiled egg", "dim bhuna", "suji", "সুজি", "semolina", "chira", "চিড়া",
  "panta", "পান্তা", "cha", "চা", "tea", "khichuri bhuna", "halim soup",
  "porridge", "oats", "pancake", "sandwich bread", "bread butter", "jam",
  "shada bhat", "misti doi breakfast", "cornflakes", "milk shake",
];

const LUNCH_DINNER_KW = [
  "biriyani", "biryani", "বিরিয়ানি", "kacchi", "কাচ্চি", "tehari", "তেহারি",
  "polao", "pulao", "পোলাও", "morog", "bhat", "ভাত", "rice", "khichuri",
  "খিচুড়ি", "maach", "মাছ", "fish", "ilish", "ইলিশ", "chingri", "চিংড়ি",
  "shutki", "gosht", "গোশত", "beef", "mutton", "murgi", "মুরগি", "chicken",
  "curry", "kari", "daal", "ডাল", "dal", "bhorta", "ভর্তা", "shobji", "সবজি",
  "rezala", "korma", "kalo bhuna", "haleem", "nehari", "paya", "kebab",
  "kabab", "roast", "thali", "meal", "platter", "lunch", "dinner", "dupurer",
  "raater", "দুপুরের", "রাতের", "shorshe", "vuna", "bhuna",
];

// Words that only LOOK sweet. "Mishti kumra" is pumpkin, "mishti alu" is sweet
// potato — both are savoury vegetables, never desserts. We blank these out
// before any dessert scoring happens.
const SWEET_FALSE_FRIENDS = [
  "mishti kumra", "misti kumra", "mishti kumro", "misti kumro", "mishti komra",
  "মিষ্টি কুমড়া", "মিষ্টি কুমড়ো", "মিস্টি কুমড়া",
  "mishti alu", "misti alu", "mishti aloo", "misti aloo", "মিষ্টি আলু",
  "mishti morich", "মিষ্টি মরিচ", "sweet pumpkin", "sweet potato", "sweet corn",
  "sweet and sour", "sweet & sour", "sweet chilli", "sweet chili", "sweet lassi",
  "doi begun", "দই বেগুন", "doi bhorta", "doi ilish", "দই ইলিশ",
];

// Breads + their sides are breakfast in Bangladesh, always. These win outright.
const BREAKFAST_LOCKS = [
  "roti", "ruti", "রুটি", "chapati", "chapoti", "চাপাতি",
  "paratha", "porota", "parota", "poratha", "পরোটা", "পড়োটা",
  "luchi", "লুচি", "naan", "নান", "bakorkhani", "বাকরখানি",
  "bhaji", "vaji", "ভাজি", "bhorta", "ভর্তা", "dim", "ডিম", "egg",
  "omelette", "omelet", "ওমলেট", "suji", "সুজি", "halua", "হালুয়া",
  "chira", "চিড়া", "panta", "পান্তা", "shokaler", "সকালের",
];

// Breads only lose to something that is unmistakably a sweet or a full meal.
const BREAKFAST_LOCK_OVERRIDES = [
  "cake", "কেক", "pastry", "ice cream", "pudding", "rosogolla", "রসগোল্লা",
  "biriyani", "biryani", "বিরিয়ানি", "kacchi", "কাচ্চি", "tehari", "তেহারি",
  "polao", "pulao", "পোলাও",
];

function normalize(...parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ").toLowerCase();
}

/** Strip misleading "sweet" phrases so pumpkin never lands in Desserts. */
function scrub(hay: string): string {
  let out = hay;
  for (const f of SWEET_FALSE_FRIENDS) out = out.split(f).join(" ");
  return out;
}

const ASCII = /^[\x20-\x7e]+$/;

/** Whole-word match for latin keywords, substring for Bangla script. */
function hasWord(hay: string, kw: string): boolean {
  if (!ASCII.test(kw)) return hay.includes(kw);
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, "i").test(hay);
}

function hits(hay: string, kws: string[]): number {
  let n = 0;
  for (const k of kws) if (hasWord(hay, k)) n++;
  return n;
}

/**
 * Fast, offline, multilingual (English / Bangla / Banglish) guess.
 * Used as the instant fallback while the AI categorizer catches up.
 */
export function guessMealCollection(input: {
  name?: string | null;
  description?: string | null;
  cuisine?: string | null;
  meal_type?: string | null;
}): MealCollection {
  // Feast trays ("dala" / "ডালা") always belong to Dala Deals.
  if (isDalaDish(input)) return "Dala Deals";

  const nameHay = scrub(normalize(input.name));
  const hay = scrub(normalize(input.name, input.description, input.cuisine));



  // Bread / egg / bhaji style food is breakfast unless it's clearly a sweet
  // or a rice-based full meal.
  if (
    hits(nameHay, BREAKFAST_LOCKS) > 0 &&
    hits(nameHay, BREAKFAST_LOCK_OVERRIDES) === 0 &&
    (input.meal_type ?? "").toLowerCase() !== "snack"
  ) {
    return "Breakfast";
  }

  const scores: Array<[MealCollection, number]> = [
    ["Desserts", hits(hay, DESSERT_KW) * 3 + hits(nameHay, DESSERT_KW) * 2],
    ["Snacks", hits(hay, SNACK_KW) * 2.5 + hits(nameHay, SNACK_KW) * 2],
    ["Breakfast", hits(hay, BREAKFAST_KW) * 2 + hits(nameHay, BREAKFAST_KW) * 2],
    ["Lunch & Dinner", hits(hay, LUNCH_DINNER_KW) * 2 + hits(nameHay, LUNCH_DINNER_KW) * 2],
  ];

  // Chef-declared meal type is a strong hint when present.
  const mt = (input.meal_type ?? "").toLowerCase();
  if (mt === "breakfast") scores[2][1] += 4;
  if (mt === "snack") scores[1][1] += 4;
  if (mt === "lunch" || mt === "dinner") scores[3][1] += 4;

  scores.sort((a, b) => b[1] - a[1]);
  if (scores[0][1] <= 0) return "Lunch & Dinner";
  return scores[0][0];
}


/** Stored AI category when available, otherwise the keyword guess. */
export function collectionOf(dish: {
  name?: string | null;
  description?: string | null;
  cuisine?: string | null;
  meal_type?: string | null;
  meal_collection?: string | null;
}): MealCollection {
  // Dala listings always win over whatever was stored previously.
  if (isDalaDish(dish)) return "Dala Deals";
  const stored = dish.meal_collection;
  if (stored && (MEAL_COLLECTIONS as readonly string[]).includes(stored)) {
    return stored as MealCollection;
  }

  return guessMealCollection(dish);
}

// Multilingual food search: a user typing "beef" should also find
// "গরুর মাংস" / "gorur mangsho", and vice-versa. We keep a small concept
// dictionary of English ↔ Banglish ↔ Bangla variants and expand the query
// into every equivalent spelling before matching.

const SYNONYM_GROUPS: string[][] = [
  ["beef", "gorur mangsho", "gorur mangso", "goru", "গরু", "গরুর", "গরুর মাংস", "beef bhuna", "মাংস"],
  ["mutton", "goat", "khashi", "khasi", "খাসি", "খাসির", "খাসির মাংস", "chagol", "ছাগল"],
  ["chicken", "murgi", "murghi", "morog", "মুরগি", "মুরগির", "মোরগ", "deshi murgi", "দেশি মুরগি", "broiler"],
  ["egg", "dim", "ডিম", "omelette", "omelet", "ওমলেট"],
  ["fish", "maach", "mach", "machh", "মাছ", "মাছের"],
  ["hilsa", "ilish", "ইলিশ"],
  ["prawn", "shrimp", "chingri", "চিংড়ি"],
  ["dried fish", "shutki", "shukti", "শুটকি", "শুঁটকি"],
  ["rice", "bhat", "vat", "ভাত", "shada bhat", "সাদা ভাত"],
  ["biriyani", "biryani", "বিরিয়ানি", "kacchi", "কাচ্চি", "tehari", "তেহারি"],
  ["pulao", "polao", "pilaf", "পোলাও"],
  ["khichuri", "khichdi", "khichri", "খিচুড়ি"],
  ["lentil", "daal", "dal", "ডাল"],
  ["vegetable", "shobji", "sobji", "sabji", "সবজি", "veg"],
  ["mashed", "bhorta", "vorta", "ভর্তা"],
  ["curry", "torkari", "tarkari", "তরকারি", "jhol", "ঝোল", "kari"],
  ["fry", "bhaji", "vaji", "bhaja", "ভাজি", "ভাজা"],
  ["roti", "ruti", "রুটি", "chapati", "chapoti", "চাপাতি"],
  ["paratha", "porota", "parota", "poratha", "পরোটা", "পড়োটা"],
  ["luchi", "লুচি", "puri", "puree", "পুরি"],
  ["naan", "nan", "নান"],
  ["pumpkin", "mishti kumra", "misti kumra", "mishti kumro", "kumra", "kumro", "মিষ্টি কুমড়া", "কুমড়া", "কুমড়ো"],
  ["potato", "alu", "aloo", "আলু"],
  ["eggplant", "brinjal", "begun", "বেগুন"],
  ["cauliflower", "fulkopi", "phulkopi", "ফুলকপি"],
  ["cabbage", "badhakopi", "বাঁধাকপি"],
  ["spinach", "palong", "শাক", "shak", "shaak"],
  ["sweet", "mishti", "misti", "mishty", "মিষ্টি"],
  ["yogurt", "curd", "doi", "দই", "misti doi", "মিষ্টি দই"],
  ["rice pudding", "payesh", "পায়েস", "kheer", "ক্ষীর", "firni", "ফিরনি"],
  ["cake", "কেক"],
  ["samosa", "singara", "shingara", "সিঙ্গাড়া", "somucha", "সমুচা"],
  ["fuchka", "puchka", "panipuri", "ফুচকা"],
  ["chotpoti", "chatpati", "চটপটি"],
  ["onion fritter", "piyaju", "peyaju", "পিঁয়াজু"],
  ["tea", "cha", "চা"],
  ["snack", "nasta", "nashta", "নাস্তা", "নাশতা"],
  ["breakfast", "shokaler nasta", "সকালের নাস্তা"],
  ["kebab", "kabab", "কাবাব"],
  ["haleem", "halim", "হালিম"],
  ["dessert", "sweets", "মিষ্টান্ন"],
];

const VARIANTS = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const key = term.toLowerCase();
    VARIANTS.set(key, [...new Set([...(VARIANTS.get(key) ?? []), ...group.map((g) => g.toLowerCase())])]);
  }
}

/** Every equivalent spelling (English / Banglish / Bangla) for a query. */
export function expandQuery(query: string): string[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return [];
  const out = new Set<string>([q]);
  const direct = VARIANTS.get(q);
  if (direct) for (const v of direct) out.add(v);
  // also expand each word so "beef curry" finds "গরুর মাংসের ঝোল"
  const words = q.split(" ").filter((w) => w.length >= 2);
  if (words.length > 1) {
    for (const w of words) {
      const vs = VARIANTS.get(w);
      if (vs) for (const v of vs) out.add(v);
    }
  }
  return [...out];
}

/** Does this text match the query in any language / spelling? */
export function foodTextMatches(text: string, query: string): boolean {
  const hay = text.toLowerCase();
  return expandQuery(query).some((t) => t.length >= 2 && hay.includes(t));
}

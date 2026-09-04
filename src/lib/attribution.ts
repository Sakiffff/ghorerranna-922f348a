// First-touch attribution: where a person came from before signing up.
const KEY = "gr_attr_v1";

export type Attribution = {
  referrer: string | null;
  utm: string | null;
  platform: string | null;
  userAgent: string | null;
};

function prettyReferrer(ref: string): string {
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    const map: Record<string, string> = {
      "facebook.com": "Facebook",
      "m.facebook.com": "Facebook",
      "l.facebook.com": "Facebook",
      "instagram.com": "Instagram",
      "l.instagram.com": "Instagram",
      "whatsapp.com": "WhatsApp",
      "chat.whatsapp.com": "WhatsApp",
      "t.co": "X (Twitter)",
      "x.com": "X (Twitter)",
      "twitter.com": "X (Twitter)",
      "google.com": "Google search",
      "google.com.bd": "Google search",
      "bing.com": "Bing search",
      "youtube.com": "YouTube",
      "m.youtube.com": "YouTube",
      "linkedin.com": "LinkedIn",
      "tiktok.com": "TikTok",
      "reddit.com": "Reddit",
    };
    return map[host] ?? host;
  } catch {
    return ref;
  }
}

function detectPlatform(): string {
  if (typeof window === "undefined") return "Unknown";
  const ua = navigator.userAgent || "";
  const standalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    (navigator as any).standalone === true;
  let app = "Web browser";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) app = "Facebook app";
  else if (/Instagram/i.test(ua)) app = "Instagram app";
  else if (/WhatsApp/i.test(ua)) app = "WhatsApp";
  else if (/Messenger/i.test(ua)) app = "Messenger";
  else if (/TikTok/i.test(ua)) app = "TikTok app";
  else if (/Line\//i.test(ua)) app = "LINE";
  else if (/Twitter/i.test(ua)) app = "X app";
  if (standalone) app = "Installed app";
  const device = /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Android/i.test(ua) ? "Android" : "Desktop";
  return `${app} · ${device}`;
}

/** Capture the first landing context once per browser. */
export function captureAttribution() {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(KEY)) return;
    const params = new URLSearchParams(window.location.search);
    const utmParts = ["utm_source", "utm_medium", "utm_campaign", "ref"]
      .map((k) => {
        const v = params.get(k);
        return v ? `${k.replace("utm_", "")}=${v}` : null;
      })
      .filter(Boolean);
    const ref = document.referrer && !document.referrer.includes(window.location.host)
      ? prettyReferrer(document.referrer)
      : null;
    const data: Attribution = {
      referrer: ref,
      utm: utmParts.length ? utmParts.join(", ") : null,
      platform: detectPlatform(),
      userAgent: (navigator.userAgent || "").slice(0, 400) || null,
    };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function getAttribution(): Attribution {
  const fallback: Attribution = {
    referrer: null,
    utm: null,
    platform: typeof window === "undefined" ? null : detectPlatform(),
    userAgent: typeof navigator === "undefined" ? null : (navigator.userAgent || "").slice(0, 400) || null,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Attribution>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

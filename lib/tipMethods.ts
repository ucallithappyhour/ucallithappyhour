type Setup = { tip_type: string | null; tip_link: string | null };

type Payment = {
  payment_type: string;
  payment_link: string;
  button_text: string | null;
  is_active: boolean;
};

export type TipMethod = { provider: string; label: string; url: string };

// Setup accepts handles, while the dashboard also accepts full profile URLs.
export function tipUrl(type: string | null, value: string | null): string {
  const raw = value?.trim();
  if (!raw || /[\s\\\u0000-\u001f\u007f]/.test(raw)) return "";
  const provider = type?.trim().toLowerCase();
  if (provider === "venmo" && /^@?[\w-]+$/.test(raw)) {
    return "https://venmo.com/u/" + raw.replace(/^@/, "");
  }
  if (provider === "cash app" && /^\$?[a-z0-9_]+$/i.test(raw)) {
    return "https://cash.app/$" + raw.replace(/^\$/, "");
  }
  if (provider === "paypal" && /^@?[a-z0-9_-]+$/i.test(raw)) {
    return "https://paypal.me/" + raw.replace(/^@/, "");
  }

  try {
    // Never interpret non-web schemes, relative paths or email addresses as links.
    const link = raw.replace(/^https?:\/\//i, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)/i.test(link)) return "";
    const url = new URL("https://" + link);
    const domains: Record<string, string[]> = {
      venmo: ["venmo.com"],
      "cash app": ["cash.app"],
      paypal: ["paypal.com", "paypal.me"],
      zelle: ["zellepay.com"]
    };
    const allowed = domains[provider || ""];
    if (allowed && !allowed.some(domain =>
      url.hostname === domain || url.hostname.endsWith("." + domain)
    )) return "";
    return url.href;
  } catch {
    return "";
  }
}

// A dashboard entry replaces the older setup link for the same service.
// Keep a different setup service visible when an artist adds a second option.
export function setupPayment(artist: Setup, rows: Payment[]) {
  const type = artist.tip_type?.trim() || "Other";
  const link = tipUrl(type, artist.tip_link);
  if (!link || rows.some(row =>
    (type !== "Other" && row.payment_type?.trim().toLowerCase() === type.toLowerCase()) ||
    tipUrl(row.payment_type, row.payment_link) === link
  )) return null;
  return { payment_type: type, payment_link: link, button_text: type, is_active: true };
}

export function publicTips(artist: Setup, rows: Payment[]): TipMethod[] {
  const setup = setupPayment(artist, rows);
  const choices: TipMethod[] = [];
  for (const row of setup ? [setup, ...rows] : rows) {
    if (!row.is_active) continue;
    const provider = row.payment_type?.trim() || "Other";
    const url = tipUrl(provider, row.payment_link);
    if (!url || choices.some(choice => choice.url === url)) continue;
    const label = row.button_text?.trim() || provider;
    choices.push({ provider, label, url });
  }
  return choices;
}

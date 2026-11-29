export const REGULAR_SETUP_FEE = 99;

export const CYBER_WEEK_OFFER = {
  setupFee: 50,
  startsAt: Date.parse("2026-11-29T00:00:00-05:00"),
  // Saturday night at midnight Eastern; the end of the offer is exclusive.
  endsAt: Date.parse("2026-12-06T00:00:00-05:00"),
  deadlineLabel: "Ends Saturday, December 5 at midnight Eastern."
} as const;

export function getRegistrationPricing(
  referredBy: unknown = "",
  referringAgent: unknown = "",
  now = Date.now()
) {
  const hasArtistReferral = typeof referredBy === "string" && referredBy.trim() !== "";
  const hasAgentReferral = typeof referringAgent === "string" && referringAgent.trim() !== "";
  const isCyberWeek = now >= CYBER_WEEK_OFFER.startsAt && now < CYBER_WEEK_OFFER.endsAt;
  const setupFee = isCyberWeek
    ? CYBER_WEEK_OFFER.setupFee
    : hasAgentReferral ? 74 : hasArtistReferral ? 79 : REGULAR_SETUP_FEE;

  return {
    setupFee,
    setupAmount: setupFee * 100,
    savings: REGULAR_SETUP_FEE - setupFee,
    isCyberWeek,
    discountType: isCyberWeek ? "cyber_week" : hasAgentReferral ? "agent" : hasArtistReferral ? "artist" : "none"
  };
}

export function getPaidRegistrationFee(session: {
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
}) {
  if (session.payment_status !== "paid" || session.currency !== "usd" ||
      !Number.isSafeInteger(session.amount_total) || session.amount_total! <= 0) {
    throw new Error("Artist setup requires a completed USD payment.");
  }

  // Use the verified Stripe payment, even when the sale ends before the webhook arrives.
  return session.amount_total! / 100;
}

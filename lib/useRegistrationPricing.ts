"use client";

import { useEffect, useState } from "react";
import { CHRISTMAS_OFFER, CYBER_WEEK_OFFER, getRegistrationPricing } from "./registrationPricing";

export function useRegistrationPricing(referredBy = "", referringAgent = "") {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    const boundaries = [CYBER_WEEK_OFFER.startsAt, CYBER_WEEK_OFFER.endsAt, CHRISTMAS_OFFER.startsAt, CHRISTMAS_OFFER.endsAt]
      .map(boundary => boundary - Date.now())
      .filter(delay => delay > 0 && delay < 2_147_483_647)
      .map(delay => window.setTimeout(refresh, delay + 1));
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      boundaries.forEach(timer => window.clearTimeout(timer));
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return { ...getRegistrationPricing(referredBy, referringAgent, now ?? 0), ready: now !== null };
}

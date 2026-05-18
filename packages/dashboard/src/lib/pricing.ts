// Source of truth: Technical/PRICING.md. Derived — update there first.
// Code-level mirror of the plan tier limits. Used by future plan-limit
// enforcement code (per OI-23 licensing/entitlement service).
// See Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.4).

export interface PlanTier {
  /** Human-readable display name (e.g. "Home (Free)", "Starter") */
  name: string;
  /** Maximum number of controllers allowed on this plan */
  controllerLimit: number;
  /** Monthly price in AUD, GST-exclusive */
  monthlyPriceAud: number;
}

export const PLAN_TIERS: Record<"home" | "starter" | "growth" | "pro" | "scale", PlanTier> = {
  home: { name: "Home (Free)", controllerLimit: 1, monthlyPriceAud: 0 },
  starter: { name: "Starter", controllerLimit: 5, monthlyPriceAud: 49 },
  growth: { name: "Growth", controllerLimit: 20, monthlyPriceAud: 149 },
  pro: { name: "Pro", controllerLimit: 50, monthlyPriceAud: 349 },
  scale: { name: "Scale", controllerLimit: 100, monthlyPriceAud: 599 },
};

/** Overage charge in AUD per controller per month above the tier ceiling. */
export const OVERAGE_AUD_PER_CONTROLLER_PER_MONTH = 0.5;

/** Annual price = monthlyPriceAud * 10 (≈ 2 months free). */
export function annualPriceAud(tier: PlanTier): number {
  return tier.monthlyPriceAud * 10;
}

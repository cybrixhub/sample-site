export const fmtAed = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;
export const fmtAedShort = (n: number) =>
  n >= 1_000_000 ? `AED ${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M` : fmtAed(n);

export interface PlanPart { label: string; pct: number; when: string }
export interface Plan { id: string; name: string; summary: string; parts: PlanPart[] }

export const PLANS: Plan[] = [
  { id: "6040", name: "60 / 40", summary: "60% during construction, 40% on handover",
    parts: [{ label: "On booking", pct: 20, when: "Today" }, { label: "During construction", pct: 40, when: "Quarterly until handover" }, { label: "On handover", pct: 40, when: "Handover" }] },
  { id: "post", name: "50 / 50 post-handover", summary: "Half before handover, half over 3 years after",
    parts: [{ label: "On booking", pct: 10, when: "Today" }, { label: "During construction", pct: 40, when: "Quarterly until handover" }, { label: "After handover", pct: 50, when: "36 monthly instalments" }] },
];

/** Dubai Land Department transfer fee: 4% of the price plus an admin fee. */
export const DLD_PCT = 0.04;
export const DLD_ADMIN_AED = 4_200;

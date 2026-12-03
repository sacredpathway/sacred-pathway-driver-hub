"use client";

// "Pay as" switch — Company Driver / Lease Operator / Owner Operator.
// Values are the stored settlement_type (same enum the iPhone uses).

import { SETTLEMENT_TYPE_LABEL, type SettlementType } from "@/lib/settlements/model";

export const PAY_AS_TYPES = ["company_driver", "lease_operator", "owner_operator"] as const satisfies readonly SettlementType[];

export const PAY_AS_HINT: Record<SettlementType, string> = {
  company_driver: "Company truck. Company pays fuel, insurance, truck and fees; driver only covers advances, fines and damage.",
  lease_operator: "Leased truck. Driver covers truck lease, insurance, fuel, maintenance, escrow, tolls and permits.",
  owner_operator: "Driver’s own truck under your authority. Driver covers fuel, maintenance, repairs, tolls, scales and permits.",
  custom: "Custom split. Set who pays on each fee and deduction.",
};

export default function PayAsSwitch({
  value, onChange, disabled, showHint = true,
}: { value: SettlementType; onChange: (t: SettlementType) => void; disabled?: boolean; showHint?: boolean }) {
  const options: SettlementType[] = value === "custom" ? [...PAY_AS_TYPES, "custom"] : [...PAY_AS_TYPES];
  return (
    <div>
      <div role="radiogroup" aria-label="Pay as" className="inline-flex w-full flex-wrap gap-1 rounded-xl bg-sp-cardLight p-1 ring-1 ring-white/5 sm:w-auto">
        {options.map((t) => {
          const on = t === value;
          return (
            <button key={t} type="button" role="radio" aria-checked={on} disabled={disabled}
              onClick={() => { if (!on) onChange(t); }}
              className={"flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:flex-none " +
                (on ? "bg-sp-gold text-sp-black shadow" : "text-sp-textSecondary hover:bg-white/5 hover:text-sp-textPrimary") +
                (disabled ? " cursor-not-allowed opacity-60" : "")}>
              {SETTLEMENT_TYPE_LABEL[t]}
            </button>
          );
        })}
      </div>
      {showHint && <p className="mt-1.5 text-[11px] text-sp-textSecondary">{PAY_AS_HINT[value]}</p>}
    </div>
  );
}

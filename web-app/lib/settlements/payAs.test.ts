import { describe, expect, it } from "vitest";
import { applySettlementType, recalculate } from "./workflow";
import { NO_FEES, type Deduction, type SettlementBundle } from "./model";

const ded = (id: string, category: Deduction["category"], amount: string, extra: Partial<Deduction> = {}): Deduction => ({
  id, category, customCategoryId: null, description: category, amount, date: null, relatedLoadId: null,
  relatedExpenseId: null, documentId: null, notes: null, responsibility: "company", driverSharePercent: "0",
  recurringDeductionId: null, advanceId: null, sortOrder: 0, createdAt: null, ...extra,
});

function bundle(): SettlementBundle {
  return {
    header: {
      id: "s1", profileId: "p1", driverId: "d1", periodStart: "2026-11-23", periodEnd: "2026-11-29",
      status: "draft", settlementNumber: "SP-2026-0100", settlementType: "company_driver", truckNumber: null,
      payRule: {
        components: [{ id: "c1", kind: "percent_of_gross", label: "Percentage of Gross", percent: "88", rate: null, mileBasis: "loaded", fixedAmount: null, hours: null }],
        feeTerms: { ...NO_FEES, dispatcherFeePercent: "10", factoringFeePercent: "2.5" },
      },
      payOnGrossRevenue: true, hoursWorked: null, notes: null, paymentMethod: null, paymentReference: null,
      driverPayPercentage: null, netPay: null, isEstimate: false, engineVersion: null, createdAt: null,
      updatedAt: null, approvedAt: null, approvedBy: null, paidAt: null, voidedAt: null, createdBy: "p1",
    },
    loadLines: [{
      id: "l1", loadId: null, loadNumber: "1", brokerName: null, brokerMcNumber: null, pickupDate: "2026-11-24",
      deliveryDate: "2026-11-25", origin: "A", destination: "B", loadedMiles: "1000", deadheadMiles: "0",
      linehaul: "3000", fuelSurcharge: "0", accessorials: "0", detention: "0", layover: "0", tonu: "0",
      lumperReimbursement: "0", grossRateOverride: null, payRuleOverride: null, hoursWorked: null, sortOrder: 0, driverEarnings: "0", payBasisDescription: "", notes: null,
    } as SettlementBundle["loadLines"][number]],
    additions: [],
    deductions: [
      ded("f", "fuel", "900.00"),
      ded("i", "insurance", "250.00"),
      ded("t", "truck_lease", "600.00"),
      ded("x", "other", "40.00", { responsibility: "driver", driverSharePercent: "100" }),
      ded("cc", "repair", "75.00", { customCategoryId: "cat1" }),
    ],
  };
}

const who = (b: SettlementBundle, id: string) => b.deductions.find((d) => d.id === id)!.responsibility;

describe("Pay as switch (applySettlementType)", () => {
  it("lease operator: driver pays fuel, insurance, truck lease; company fees stay company", () => {
    const r = applySettlementType(bundle(), "lease_operator");
    expect(r.bundle.header.settlementType).toBe("lease_operator");
    expect([who(r.bundle, "f"), who(r.bundle, "i"), who(r.bundle, "t")]).toEqual(["driver", "driver", "driver"]);
    expect(r.bundle.header.payRule!.feeTerms!.dispatcherFeeResponsibility).toBe("company");
    expect(r.changedDeductions).toBe(3);
  });

  it("owner operator: driver pays fuel, company pays insurance and truck lease", () => {
    const r = applySettlementType(bundle(), "owner_operator");
    expect([who(r.bundle, "f"), who(r.bundle, "i"), who(r.bundle, "t")]).toEqual(["driver", "company", "company"]);
  });

  it("never touches custom-category / other lines, amounts, pay rule or loads", () => {
    const b0 = bundle();
    const r = applySettlementType(b0, "lease_operator");
    expect(r.bundle.deductions.find((d) => d.id === "x")).toEqual(b0.deductions.find((d) => d.id === "x"));
    expect(r.bundle.deductions.find((d) => d.id === "cc")).toEqual(b0.deductions.find((d) => d.id === "cc"));
    expect(r.bundle.deductions.map((d) => d.amount)).toEqual(b0.deductions.map((d) => d.amount));
    expect(r.bundle.header.payRule!.components).toEqual(b0.header.payRule!.components);
    expect(r.bundle.loadLines).toEqual(b0.loadLines);
  });

  it("flipping back to company driver restores company-paid costs; net pay moves accordingly", () => {
    const lease = applySettlementType(bundle(), "lease_operator").bundle;
    const back = applySettlementType(lease, "company_driver").bundle;
    expect([who(back, "f"), who(back, "i"), who(back, "t")]).toEqual(["company", "company", "company"]);
    const netCompany = recalculate(back).result.netDriverPay;
    const netLease = recalculate(lease).result.netDriverPay;
    // Lease operator carries fuel + insurance + truck lease = $1,750.00 more in deductions.
    expect(netCompany.minus(netLease).toFixed2()).toBe("1750.00");
  });
});

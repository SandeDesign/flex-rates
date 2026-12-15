import { describe, expect, it } from "vitest";
import { invoiceRate, rateFactor, shiftRate, weekCost } from "../src/index.js";

describe("shiftRate and invoiceRate", () => {
  it("adds a surcharge in cents", () => {
    expect(shiftRate(1500)).toBe(1500);
    expect(shiftRate(1500, 50)).toBe(2250);
    expect(shiftRate(1333, 25)).toBe(1666); // 1666.25
    expect(invoiceRate(1500, 1.8)).toBe(2700);
  });
  it("refuses negative or fractional inputs", () => {
    expect(() => shiftRate(15.5)).toThrow(/whole/);
    expect(() => shiftRate(1500, -10)).toThrow(/non-negative/);
  });
});

describe("rateFactor", () => {
  it("multiplies allowance, employer costs and margin", () => {
    expect(rateFactor()).toBe(1.08);
    expect(rateFactor({ holidayAllowancePct: 8, employerCostPct: 25, marginPct: 15 })).toBe(1.5525);
  });
});

describe("weekCost", () => {
  it("a normal 40 hour week: wage, 8% allowance, employer costs and markup", () => {
    const r = weekCost(1500, [{ hours: 8 }, { hours: 8 }, { hours: 8 }, { hours: 8 }, { hours: 8 }], { employerCostPct: 20, markup: 1.15 });
    expect(r.lines).toEqual([{ hours: 40, surchargePct: 0, amount: 60000 }]);
    expect(r).toMatchObject({ hours: 40, wage: 60000, holidayAllowance: 4800, employerCosts: 12960, totalCost: 77760, invoice: 89424 });
  });
  it("hours past the threshold get the overtime surcharge, a higher shift surcharge wins", () => {
    const r = weekCost(2000, [{ hours: 36 }, { hours: 6 }, { hours: 4, surchargePct: 50 }], { overtimeAfter: 40, overtimePct: 25 });
    expect(r.lines).toEqual([
      { hours: 40, surchargePct: 0, amount: 80000 },
      { hours: 2, surchargePct: 25, amount: 5000 },
      { hours: 4, surchargePct: 50, amount: 12000 },
    ]);
    expect(r.wage).toBe(97000);
  });
  it("weekend or night surcharges within normal hours", () => {
    const r = weekCost(1800, [{ hours: 8, surchargePct: 100 }, { hours: 7.5 }], { holidayAllowancePct: 0 });
    expect(r.wage).toBe(28800 + 13500);
    expect(r.invoice).toBe(r.totalCost);
  });
  it("an empty week costs nothing", () => {
    expect(weekCost(1500, [])).toMatchObject({ hours: 0, wage: 0, totalCost: 0, invoice: 0, lines: [] });
  });
});

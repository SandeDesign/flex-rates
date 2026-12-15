/**
 * Hourly rates for flexible workers, in whole cents. Generic building blocks: shift surcharges, overtime above a weekly
 * threshold, holiday allowance, employer costs and a markup factor. Percentages and thresholds differ per collective
 * agreement; the defaults below are examples, so pass your own.
 */

export interface Shift { hours: number; surchargePct?: number }
export interface WeekOptions {
  /** Hours per week after which overtime starts. Default 40. */
  overtimeAfter?: number;
  /** Surcharge for overtime hours, in percent. Applies when higher than the shift's own surcharge. Default 25. */
  overtimePct?: number;
  /** Holiday allowance on top of the wage, in percent. Default 8. */
  holidayAllowancePct?: number;
  /** Employer costs (premiums, pension, insurance) on wage plus allowance, in percent. Default 0. */
  employerCostPct?: number;
  /** Factor from total cost to invoice amount, e.g. 1.15 for a 15% margin. Default 1. */
  markup?: number;
}
export interface WeekLine { hours: number; surchargePct: number; amount: number }
export interface WeekResult {
  lines: WeekLine[]; hours: number; wage: number; holidayAllowance: number; employerCosts: number; totalCost: number; invoice: number;
}

const round = (x: number): number => Math.sign(x) * Math.round(Math.abs(x));
const pct = (amount: number, p: number): number => round((amount * p) / 100);

function check(n: number, what: string, opts: { integer?: boolean } = {}): void {
  if (!Number.isFinite(n) || n < 0 || (opts.integer && !Number.isInteger(n))) throw new Error(`${what} must be a ${opts.integer ? "whole, " : ""}non-negative number, got ${n}`);
}

/** Hourly rate including a surcharge: shiftRate(1500, 50) = 2250 cents. */
export function shiftRate(baseCents: number, surchargePct = 0): number {
  check(baseCents, "base rate", { integer: true });
  check(surchargePct, "surcharge");
  return pct(baseCents, 100 + surchargePct);
}

/** One factor from wage to invoice rate: (1 + allowance) x (1 + employer costs) x (1 + margin). */
export function rateFactor(o: { holidayAllowancePct?: number; employerCostPct?: number; marginPct?: number } = {}): number {
  const f = (1 + (o.holidayAllowancePct ?? 8) / 100) * (1 + (o.employerCostPct ?? 0) / 100) * (1 + (o.marginPct ?? 0) / 100);
  return Math.round(f * 10000) / 10000;
}

/** Invoice rate per hour from a base wage and a factor: invoiceRate(1500, 1.8) = 2700 cents. */
export function invoiceRate(baseCents: number, factor: number): number {
  check(baseCents, "base rate", { integer: true });
  check(factor, "factor");
  return round(baseCents * factor);
}

/**
 * A week of shifts, in the order they were worked. Hours past `overtimeAfter` get the overtime surcharge when that is
 * higher than their own. Each line is rounded to cents; allowance and costs are calculated on the rounded totals.
 */
export function weekCost(baseCents: number, shifts: Shift[], o: WeekOptions = {}): WeekResult {
  check(baseCents, "base rate", { integer: true });
  const after = o.overtimeAfter ?? 40, otPct = o.overtimePct ?? 25, markup = o.markup ?? 1;
  check(after, "overtimeAfter"); check(otPct, "overtimePct"); check(markup, "markup");
  const lines: WeekLine[] = [];
  let worked = 0;
  const add = (hours: number, surchargePct: number) => {
    if (hours <= 0) return;
    const last = lines[lines.length - 1];
    const amount = round(hours * shiftRate(baseCents, surchargePct));
    if (last && last.surchargePct === surchargePct) { last.hours += hours; last.amount += amount; }
    else lines.push({ hours, surchargePct, amount });
  };
  for (const s of shifts) {
    check(s.hours, "hours");
    const own = s.surchargePct ?? 0;
    const normal = Math.max(0, Math.min(s.hours, after - worked));
    add(normal, own);
    add(s.hours - normal, Math.max(own, otPct));
    worked += s.hours;
  }
  const wage = lines.reduce((t, l) => t + l.amount, 0);
  const holidayAllowance = pct(wage, o.holidayAllowancePct ?? 8);
  const employerCosts = pct(wage + holidayAllowance, o.employerCostPct ?? 0);
  const totalCost = wage + holidayAllowance + employerCosts;
  return { lines, hours: worked, wage, holidayAllowance, employerCosts, totalCost, invoice: round(totalCost * markup) };
}

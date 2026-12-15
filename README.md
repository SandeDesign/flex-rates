# flex-rates

Hourly rate calculation for flexible workers, in TypeScript, without dependencies.

Shift surcharges, overtime above a weekly threshold, holiday allowance, employer costs and a markup, all in whole cents.
Percentages and thresholds differ per collective agreement, so every number is an option you pass in.

```ts
import { shiftRate, rateFactor, invoiceRate, weekCost } from "flex-rates";

shiftRate(1500, 50);                                   // 2250: € 15,00 base with a 50% surcharge
rateFactor({ holidayAllowancePct: 8, employerCostPct: 25, marginPct: 15 }); // 1.5525
invoiceRate(1500, 1.5525);                             // 2329

const week = weekCost(2000, [
  { hours: 36 },
  { hours: 6 },                       // 4 normal hours, 2 overtime hours at 25%
  { hours: 4, surchargePct: 50 },     // Sunday: 50% beats the overtime surcharge
], { overtimeAfter: 40, overtimePct: 25, employerCostPct: 20, markup: 1.15 });
// week.lines   -> [{ hours: 40, surchargePct: 0, ... }, { hours: 2, surchargePct: 25, ... }, { hours: 4, surchargePct: 50, ... }]
// week.wage, week.holidayAllowance, week.employerCosts, week.totalCost, week.invoice
```

| Function | |
|---|---|
| `shiftRate(base, surchargePct)` | Hourly rate including a surcharge |
| `rateFactor({ holidayAllowancePct, employerCostPct, marginPct })` | One factor from wage to invoice rate |
| `invoiceRate(base, factor)` | Invoice rate per hour |
| `weekCost(base, shifts, options)` | A worked week: lines per surcharge, wage, allowance, employer costs, total cost and invoice amount |

## Install

```sh
npm install github:SandeDesign/flex-rates
```

## Develop

```sh
npm install
npm test
```

The defaults (40 hours, 25% overtime, 8% holiday allowance) are examples, not advice for any specific agreement.

MIT licensed. Made by [SandeDesign](https://github.com/SandeDesign), builders of bookkeeping software for accounting firms.

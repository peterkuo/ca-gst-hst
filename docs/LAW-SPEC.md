# LAW-SPEC: Canada 2026 GST / HST / PST / QST Sales Tax (`ca-gst-hst`)

## 1. Metadata & Effective Window
- **App Slug**: `ca-gst-hst`
- **Jurisdiction**: Canada (CA — CRA & Provincial Revenue Agencies)
- **Statute / Scheme**: Excise Tax Act & Provincial Sales Tax Acts — 2026 Combined Rates (AB 5% GST, BC 12%, ON 13% HST, NS 14% HST effective 2025-04-01, QC 14.975% GST+QST, NB/NL/PE 15% HST)
- **Active Law Window**: `2025-04-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: CAD (C$); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Canada Revenue Agency (CRA) | Charge and Collect the Tax — Which Rate to Charge (Including Nova Scotia 14% HST Effective April 1, 2025) | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate.html |
| S2 | Revenu Québec | GST (5%) and QST (9.975%) Calculation Rules | https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `province` | enum | `ON` \| `NS` \| `QC` \| `BC` \| `AB` \| `NB` \| `NL` \| `PE` \| `SK` \| `MB` | `ON` | Province/territory determining federal GST/HST and provincial PST/QST rates. |
| `preTaxAmountCad` | number | `>= 0` | `100` | Pre-tax taxable supply price in CAD. |

### 3.2 Core Statutory Constants (2026, S1, S2)
- **AB / Territories**: `5%` GST (`0%` PST).
- **BC**: `5%` GST + `7%` PST = **`12%`** total.
- **ON**: **`13%`** HST (`5%` fed + `8%` prov).
- **NS**: **`14%`** HST (`5%` fed + `9%` prov — reduced from 15% effective `2025-04-01`!).
- **QC**: `5%` GST + `9.975%` QST = **`14.975%`** total (both applied on pre-tax base).
- **NB / NL / PE**: **`15%`** HST.

### 3.3 Exact Calculation Algorithm
```text
gstOrHst = round2(preTaxAmountCad * fedOrHstRate[province])
pstOrQst = round2(preTaxAmountCad * provRate[province])
totalCad = round2(preTaxAmountCad + gstOrHst + pstOrQst)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Ontario 13% HST on C$100 -> Tax C$13.00, Total C$113.00)**: `province=ON, preTaxAmountCad=100, totalTax=13, totalCad=113` (S1).
2. **Case 2 (Nova Scotia 2026 14% HST on C$100 -> Tax C$14.00, Total C$114.00)**: `province=NS, preTaxAmountCad=100, totalTax=14, totalCad=114` (S1).
3. **Case 3 (Quebec 5% GST + 9.975% QST on C$100 -> GST C$5.00 + QST C$9.98 = Total C$114.98)**: `province=QC, preTaxAmountCad=100, gst=5, qst=9.98, totalCad=114.98` (S2).
4. **Case 4 (BC 5% GST + 7% PST on C$100 -> Tax C$12.00, Total C$112.00)**: `province=BC, preTaxAmountCad=100, totalTax=12, totalCad=112` (S1).
5. **Case 5 (Alberta 5% GST on C$100 -> Tax C$5.00, Total C$105.00)**: `province=AB, preTaxAmountCad=100, totalTax=5, totalCad=105` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Canada 2026 GST/HST/PST/QST rates (including Nova Scotia 14% HST cut from 2025-04-01) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (tax.js implements 2026 NS 14% HST, ON 13%, BC 12%, QC 14.975%, AB 5%); upgraded to R0-VERIFIED. | S1, S2 |

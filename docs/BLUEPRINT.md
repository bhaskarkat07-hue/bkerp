# Work2Hire ERP | First release blueprint

**For owner review.** Support configurable commercial and incentive plans. No live rates, payroll rules, currency or jurisdiction have been selected. The examples use hypothetical amounts in one currency, excluding tax.

## First working release

Start with one client agreement, one job and one placement. Connect that placement to an invoice, receipts and a reviewed incentive. Include recurring staffing charges through a monthly assignment register. Defer full attendance, payroll, general ledger and outbound messaging until the core workflow is verified.

| Screen | Main action | What needs attention |
| --- | --- | --- |
| Owner dashboard | Open the records behind each total | Unconfirmed starts, unbilled fees, overdue balances and pending approvals |
| Client agreement | Select service, rate, effective dates, billing trigger, due terms and guarantee | Missing terms or overlapping versions |
| Recruitment board | Move an application from sourcing through joining | Duplicate submissions, stale feedback and missed follow-ups |
| Billing queue | Review the calculation and approve a draft | Missing evidence, disputed charges and replacements |
| Collections | Allocate a receipt across invoice lines | Unallocated cash, unpaid balances and next contact date |
| Incentives | Inspect the applicable plan, credited share and calculation | Missing attribution, reversals and pending decisions |

## Commercial rules

Each agreement can contain several service lines. A placement or assignment references the applicable line and version. Require explicit approval for combined charges. Missing or conflicting terms put the item on hold.

| Method | Required inputs | Example calculation |
| --- | --- | --- |
| Annual compensation percentage | Agreed compensation components, annual amount and rate | 600,000 × 8% = 48,000 |
| Fixed placement fee | Agreed amount and qualifying event | One eligible joining earns a fee of 15,000 |
| Monthly staffing | Assignment, service month, rate and approved units | 20 approved days out of 25 × 30,000 = 24,000 if proportional billing applies |

Choose the trigger per agreement, such as verified joining, completion of a waiting period or approved monthly service. Store the evidence and calculation inputs. Use an event identifier unique to the service line, placement or assignment, and charge period to prevent duplicate invoices on retries. Changes to terms create a new version and preserve approved amounts.

Track guarantee claims against the original placement. A reviewer records the agreed outcome, such as a free replacement, credit or dismissal. Link any successor placement to the claim and hold repeat billing until the reviewer confirms entitlement.

## Incentive rules

Configure the calculation and release condition independently. A fixed bonus, a percentage of eligible fees or a target slab can each depend on joining, invoicing or collection. For slabs, specify the measurement period, thresholds and whether higher rates apply to the entire amount or only the excess. Combine rules only when explicitly enabled.

Record recruiter shares totaling 100% before approval. Define how discounts, taxes, partial receipts, refunds and guarantee claims affect eligibility. Show estimated, eligible, approved and paid amounts separately. Preserve paid records and send any later correction for review.

### Worked example for review

Assume a 48,000 placement invoice, a 10% incentive on collected fees, proportional release and a 60/40 recruiter split.

| Event | Invoice balance | Newly eligible incentive | Recruiter A | Recruiter B |
| --- | ---: | ---: | ---: | ---: |
| Invoice posted | 48,000 | 0 | 0 | 0 |
| First receipt of 20,000 | 28,000 | 2,000 | 1,200 | 800 |
| Final receipt of 28,000 | 0 | 2,800 | 1,680 | 1,120 |
| Total earned | 0 | 4,800 | 2,880 | 1,920 |

Under a full-collection condition the entire 4,800 becomes eligible only after the second receipt. Neither option automatically pays the recruiters.

## Access and records

| Role | Proposed access |
| --- | --- |
| Recruiter | Assigned jobs, candidate activity and own incentive statement |
| Team lead | Team pipeline, joining verification and proposed attribution |
| Account manager | Client contacts and draft agreement terms |
| Finance | Approved terms, invoices, receipts, credits and reconciliation |
| Director | Company dashboard, policy approval, exceptions and payout approval |

Restrict each operation by company and scope on the server, including reports and exports. Record who changed terms, approved charges or adjusted payments. Separate preparation and approval where staffing permits.

Use a single application with PostgreSQL. Keep recruitment, billing and incentives in separate modules. A candidate has many applications. Each application links to a job and any resulting placement. Agreement versions determine charges. Invoice lines reference charges. Receipt allocations connect receipts to lines. Incentive entries reference the source event, plan version and recruiter. Store exact decimal amounts and currency, with explicit rounding rules.

## Delivery and verification

1. Build sign-in, permissions and agreement configuration. Verify that one company cannot access another company's records.
2. Add the recruitment board and joining evidence. Test duplicate submissions, no-shows and multiple jobs per candidate.
3. Add billing and receipts. Verify all three fee examples, repeated processing, month boundaries, partial receipts and credits.
4. Add incentive review and dashboard totals. Reproduce the worked example, check slab boundaries and reconcile totals to source records.
5. Pilot with anonymized records and obtain owner sign-off before importing live data.

Begin with a local pilot. Production costs depend on users, document volume, hosting region, backups and messaging usage. Estimate them after discovery and before purchasing services.

# Work2Hire ERP business requirements

Discovery draft 01 · Pending owner review

## First release

The owner has agreed to prioritize recruitment through collection. This draft assumes permanent placements for the initial example. If contract staffing is the primary service, the billing workflow will need approved time or deployment records.

## Proposed workflow

| Step | Responsible role | Record and outcome |
| --- | --- | --- |
| Agree terms | Account manager | Record the client, billing contact and applicable agreement version. |
| Open requirement | Recruitment lead | Record positions, target date, assigned recruiters and client terms. |
| Submit candidate | Recruiter | Reuse the candidate profile and create a separate application for this opening. |
| Record interviews and offer | Recruiter | Record dated outcomes, next action and expected joining date. |
| Confirm joining | Recruitment lead | Verify actual joining date, compensation basis and recruiter attribution. Create a placement. |
| Check eligibility | Finance | Apply the agreed billing trigger and show the reason for any hold. |
| Invoice | Finance | Review fee calculation, link invoice lines to placements and record payment due date. |
| Collect | Finance | Allocate receipts, retain the remaining balance and assign overdue follow-ups. |
| Review incentives | Manager | Show calculation and eligibility evidence for approval under the confirmed incentive policy. |

Role names and approval responsibilities are proposals. Keep application, placement, invoice and payment statuses separate so a recruiter can see a successful hire while finance tracks a partial payment.

## Owner dashboard

Show open positions, interviews due, expected starts, verified joinings, eligible unbilled fees, invoiced amounts, collections and overdue balances. Each figure should open its supporting records. Keep forecast fees separate from invoiced amounts and cash received.

## Acceptance scenarios

- A candidate applies for two openings. Closing one application leaves the other active.
- A planned start becomes a no-show. The system keeps the history and excludes the candidate from verified joinings.
- Finance retries invoice creation. The same billable event cannot be charged twice.
- A receipt of 40 against an invoice of 100 leaves 60 outstanding. The balance becomes overdue only after its due date.
- A hire leaves during the guarantee period. Flag the case for review under the original agreement and preserve the invoice history.
- A recruiter cannot access restricted financial information through a report, export or direct request.

## Decisions needed

1. Confirm services, operating jurisdiction, currency and which service to pilot.
2. Identify users, branches, handoffs, approvals and current tools.
3. Walk through a recent deal including the fee basis, invoice trigger, payment terms and exceptions.
4. Confirm replacement, credit and recruiter incentive policies before automating calculations.
5. Establish migration scope, reporting priorities, hosting constraints and access boundaries.

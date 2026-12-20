# Work2Hire ERP

Local pilot built with React, TypeScript, Bootstrap 5, Express and SQLite. Use Node 22.14 or compatible newer Node with node:sqlite. Run `npm ci`, `npm run build`, then `npm start`. Open http://127.0.0.1:4173 and select Create workspace. The first account becomes administrator. Run `npm test` after building with Chrome installed.

- [Business requirements and proposed workflow](docs/BUSINESS_REQUIREMENTS.md)
- [First release blueprint and worked calculations](docs/BLUEPRINT.md)
- [Project progress](PROGRESS.md)

Company, branches, accounts and audit events persist in workspace.sqlite. Sessions expire after eight hours or on restart. Sign in and open Recruitment to add a client, assign a job, create a candidate and link an application. Select the application to update its stage. Admins confirm joining with a note. Members see jobs assigned to them and candidates they created or linked to their jobs. Refresh to see changes made by other users. The app supports one local company and two roles. Keep it on a trusted computer. Before hosting, add managed sessions, account recovery, secure onboarding, backups, transport security and production database infrastructure.


## React project structure

```text
index.html                 Vite entry document
tsconfig.json              Strict TypeScript settings for src
src/
  main.tsx                 Global CSS and React mount
  app/
    App.tsx                Workspace shell, navigation and session state
    types.ts               Workspace response and account types
  api/workspace.ts         Shared JSON requests to the Express API
  components/Toolbar.tsx   Search, sidebar and theme controls
  features/
    admin/                 Account security, access, company, audit and forms
    auth/                  Landing, setup, sign-in and recovery
    recruitment/           Hiring lists, board, dashboard and activity chart
    operations/            Interviews, documents and placement billing
    people/                Employee profiles, leave and payroll
    finance/               Vendors, expenses, journal and financial reports
    work/                  Projects, tasks, assets and alerts
    insights/              Analytics, skill matching and workbook export
  styles/                  Base, workspace and gold theme styles
```

Keep feature-specific components and helpers beside their screen. Put reusable UI in `src/components`. Import shared workspace types from `src/app/types.ts` and feature types directly from their owning feature. The application entry imports Bootstrap first, followed by base, workspace and gold styles in that order.

Run `npm run typecheck` for TypeScript checks. Run `npm run build` before `npm test` or `npm start`. The root-level Express server serves `dist` and handles `/api` requests. Server modules, the backup command and the browser test remain at the repository root.

## Operations
Schedule local-time interviews and attach PDFs up to 3 MB to applications. Interview events are internal only. File access follows application access. PDFs are stored in SQLite without malware scanning, so use trusted test files only.

Admins can create one internal invoice per confirmed joining with an agreement reference, three-letter currency and two-decimal amounts. Use a fixed fee or percentage of annual compensation. Record partial or full receipts with unique references. Estimates use the assigned recruiter and either proportional collections or full payment. There is no payout, tax computation, credit or reversal flow. Use pilot records only. Invoice dates use UTC.

## People & payroll
Create an account in Team & access, then select it under People & payroll > Employees. Admins assign employee IDs, titles, departments and joining dates. Members see their own records. All admins have company-wide salary visibility.

Attendance allows one check-in per server-local day. Leave covers full calendar days, requires another admin to review and cannot overlap recorded attendance. Payroll uses the saved monthly basic pay plus allowances, less deductions, plus any signed manual adjustment. This pilot does not automate taxes, leave deductions, partial months, leave balances or payments. Verify the currency, month and adjustment before publishing. One immutable statement per employee per month is visible to that employee. Use test data only.

## Finance
Admins can add vendors, create or cancel internal purchase orders, post one full bill per order or a direct expense, and record partial vendor payments under Balances. Each bill needs a distinct reference per vendor. Payment references must be unique. Record client receipts in Operations > Billing. No funds or orders are sent.

The journal derives one debit and credit per recorded invoice, receipt, vendor bill or vendor payment. Open orders have no accounting effect. Reports filter by currency and UTC posting month. Balances are current across all months. The pilot recognizes placement revenue on invoice creation and expense on bill posting. It excludes payroll, taxes, opening balances, adjustments, reversals and bank reconciliation. Use test records only.

## Work hub
Admins create projects, assign tasks and review submissions. Only the owner can start or submit a task. Another administrator must review tasks assigned to an administrator. Return for changes requires a reason. Project progress counts approved tasks. Members see only their own tasks and related projects.

Admins allocate assets by tag, record returns and reassign available assets. Employee PDFs (up to 3 MB) are available to admins and the chosen account. Use trusted pilot files only. The dashboard links to overdue tasks, reviews and unread updates. Notifications shows the latest 100 events and follow-ups for tasks due today or earlier and PDFs expired or expiring within seven days. Use Refresh for changes from other accounts. Alerts are in-app only.

## Insights
Admin-only reports filter hiring by client and initial application month (UTC). Recruiter counts follow job ownership. Workload covers all tasks. The company-wide revenue estimate averages the previous three complete calendar months of invoiced placements in the selected currency, including zero months. It requires an invoice by the first month of that window.

Enter comma-separated job and candidate skills under Skill matching. Coverage uses normalized terms and a small alias list. Missing skills require verification. Ask Work2Hire matches local wording to six preset report questions. It has no external AI provider and cannot change records. Excel exports include hiring, workload, revenue and selected-job coverage with candidate names. Store exported files privately.

## Account security and deployment
Generate a recovery code while signed in. See [deployment and recovery](docs/DEPLOYMENT.md) for credential resets, read-only Finance access, SQLite backups, container rehearsal and remaining production work. Admin and Member remain the base roles. Local sessions are in memory and end when the process restarts.

## Workspace navigation
Use Ctrl+K or the search icon to find authorized pages, clients, jobs and candidates. Enter opens the first result. Escape closes search. The sidebar toggle and theme controls save preferences in this browser. In Recruitment, filter and sort the list or choose Board view and scroll horizontally across stages. Select a card to review its history and change its stage. The overview chart uses UTC application creation dates for 7, 14 or 30 days. Select a column to inspect a day and Show total to reset it.


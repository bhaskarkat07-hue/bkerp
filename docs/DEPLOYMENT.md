# Work2Hire deployment and recovery

## Local operation

Use Node 22.14 or a compatible newer Node 22 build. Run npm ci, npm run build, then npm start from the workspace. The default server listens on 127.0.0.1:4173. Run npm test after building with Chrome installed. The test suite uses an in-memory database on port 4179.

## Account recovery

While signed in, open Account security and generate a code with your current password. Save it privately in a password manager. Only the latest code works. On the sign-in dialog choose Use recovery code, enter the email, code and new password. Password changes and resets invalidate the code and other sessions. Role or activation changes also revoke codes. Without a saved code there is no email fallback. Admins can grant a member read-only access to company-wide Finance reports and journal references from Team & access. Changes require a new sign-in.

## Snapshot and recovery drill

Run from the repository root in PowerShell. Substitute real paths and always use a new destination.

```powershell
npm.cmd run backup
npm.cmd run verify -- backups/example.sqlite
npm.cmd run restore -- backups/example.sqlite backups/restored-copy.sqlite
$env:DB_FILE = 'backups/restored-copy.sqlite'
$env:PORT = '4193'
npm.cmd start
```

Check the restored application at http://127.0.0.1:4193 and compare records, attachments and ledger totals before a cutover. Stop the test with Ctrl+C and use a fresh terminal for normal startup. A restore preserves account data as of the snapshot, including previously valid credentials and recovery codes. Keep restored environments isolated. Retain the original database until acceptance. Snapshots include private PDFs, salaries and account hashes. These local copies are unencrypted. Keep access restricted, protect the disk, and arrange encrypted off-device storage and retention before real use.

## Container rehearsal

With Docker Desktop Linux containers running, use docker compose up --build. This starts a separate local pilot on 127.0.0.1:4180 with an independent volume. No existing workspace files are imported. Run docker compose down to stop it while retaining the volume. The container listens on all interfaces internally. Keep the supplied loopback-only host binding. A fresh database permits first-user setup.

## Before internet deployment

Keep the app private pending a reviewed TLS configuration, secure cookies, persistent session and rate-limit storage, MFA, managed secrets, protected enrollment, upload scanning, encrypted backups and restore scheduling. Validate the container, migrations, monitoring, alerting, load capacity, retention and recovery objectives. Complete tenant isolation and authorization review before multi-company hosting. Reconcile reports and payroll against approved business rules and complete user acceptance testing. No public hosting is configured.


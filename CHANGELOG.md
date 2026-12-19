# Changelog

## v1.0.0 · 2026-12-19

Nautilus's first stable release brings personal ledgers, shared household spending and optional self-hosted sync into one Vietnamese-language app.

### Highlights

- **Everyday spending.** Record income and expenses in VND, use quick entry, review a voice or receipt draft, split expenses and correct categories. Track wallet balances, transfers, refunds and debts.
- **Planning and reports.** Set category limits, track savings goals, schedule bills and subscriptions, and compare weekly or monthly spending with charts and exact values.
- **Privacy and recovery.** Keep an encrypted personal ledger on your device, download backups and optionally sync encrypted snapshots across devices. Review both versions when edits conflict.
- **Households.** Invite viewers and editors to a separate shared ledger. Change roles, revoke access and rotate the household phrase.
- **Interoperability.** Map CSV and XLSX statements, export calendars and spreadsheets, and optionally send a reviewed monthly summary to a configured webhook.

### Changes since the last beta

- Aligned the browser, installation panel, package metadata, Windows launcher and deployment examples with v1.0.0. Added checks to detect future version drift.
- Reorganized English documentation around common tasks, deployment, recovery and contribution. The app interface remains in Vietnamese.
- Added regression coverage for preset amounts, split transactions and settings navigation on short screens. The final beta fixes keep Save accessible and reset scroll position when switching settings sections.

### Install and upgrade

Download **Nautilus-v1.0.0.zip** and verify it against **Nautilus-v1.0.0.zip.sha256**. Extract the archive, install Node.js 24.12 or later and run `Start-Nautilus.cmd` on Windows or `node apps/server/index.mjs` on macOS or Linux. Open http://127.0.0.1:4173. The automatic GitHub source archives require a build.

Back up personal ledgers and the server database first. Keep the same browser profile, origin and data volume. Close old tabs and replace the server and web files together. There is no ledger format change from v0.12.4.

**Tag correction.** The initial v1.0.0 tag pointed to `6c46ad4` before the first GitHub Release was published. If you fetched that tag early, verify its old target and refresh just that tag with `git fetch origin +refs/tags/v1.0.0:refs/tags/v1.0.0`. All beta tags remain unchanged.

### Known limits

On-device Vietnamese speech support varies by browser. Household access requires a server. Merchant queries require partner credentials and check individual orders only. Automated tests use simulated partner responses. Nautilus does not move money or import a private wallet history through partner APIs.

[User guide](https://github.com/ssdarealest/Nautilus/blob/v1.0.0/docs/guide.md) · [Deployment](https://github.com/ssdarealest/Nautilus/blob/v1.0.0/deploy/README.md) · [Changes since v0.12.4](https://github.com/ssdarealest/Nautilus/compare/v0.12.4...v1.0.0)

## Beta history

Each row groups the milestone and its tagged patches. [Browse all tags](https://github.com/ssdarealest/Nautilus/tags) for exact commits.

| Tags | Changes |
| --- | --- |
| v0.12.0 – v0.12.4 | Account and family settings, statement mapping, calendar and webhook connections, stable transaction controls and independent dialog scrolling. |
| v0.11.0 – v0.11.1 | Aligned dashboard sections and tablet legends. Accepted wider statement files. |
| v0.10.0 | Updated the visual identity and improved ledger feedback. |
| v0.9.0 – v0.9.4 | Mobile filters, touch coverage, large amounts, keyboard navigation and retained report state. |
| v0.8.0 – v0.8.6 | Shared shadcn/ui controls, additional chart types, safe-area navigation, wider tables and category wrapping. |
| v0.7.0 | Improved responsive layouts and small-screen metadata. |
| v0.6.0 – v0.6.3 | Encrypted account sync, wallet statements, self-hosted deployment and compact screens. |
| v0.5.0 – v0.5.4 | Customizable dashboard, recurring services, local assistant, installation and sync recovery. |
| v0.4.0 – v0.4.5 | Expense splits, refunds, debts, reconciliation, bulk edits and readable monetary columns. |
| v0.3.0 – v0.3.1 | Multiple wallets, planning, forecasts, spreadsheet exchange and allocation validation. |
| v0.2.0 – v0.2.1 | Optional budget prompts, precise thresholds and historical spending baselines. |
| v0.1.0 – v0.1.1 | Encrypted local ledger, receipt and voice drafts, goals, reporting and clearer amount errors. |
| v0.0.1 – v0.0.3 | Reproducible dependency setup, initial CI and improved sidebar contrast. |

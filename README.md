# Nautilus v1.0.0

[![Checks](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml)
[Download the release](https://github.com/ssdarealest/Nautilus/releases/tag/v1.0.0) · [What's changed](CHANGELOG.md) · [User guide](docs/guide.md) · [Self-hosting](deploy/README.md)

Nautilus is a Vietnamese-language personal finance app for individuals and households. Record spending in Vietnamese đồng, see how much is available after setting money aside, and compare cash flow across weeks and months. You can keep a personal ledger entirely in your browser. An optional server adds account sync and separate household ledgers.

## Run the packaged app

1. Download [Nautilus-v1.0.0.zip](https://github.com/ssdarealest/Nautilus/releases/download/v1.0.0/Nautilus-v1.0.0.zip) and extract it. The source archives on GitHub require a build.
2. Install Node.js 24.12 or later. On Windows, run `Start-Nautilus.cmd`. On macOS or Linux, run `node apps/server/index.mjs` from the extracted directory.
3. Open [127.0.0.1:4173](http://127.0.0.1:4173). Explore the sample ledger or choose **Tạo sổ riêng** to create a private one. Sample edits disappear on reload.

For a local household trial on Windows, stop the first server and run `Start-Nautilus-Family.cmd`. Use two browser profiles for two people. The launcher enables local registration and stores the server database at `%LOCALAPPDATA%\Nautilus\family.sqlite`.

## Try a budget in two minutes

Create a personal ledger with 100,000 ₫ in cash and a 60,000 ₫ dining limit. Record a 50,000 ₫ expense with the note `cà phê`. Check that the available balance is 50,000 ₫ and the dining budget has 10,000 ₫ left. Tap the category to correct it or open the transaction to split it.

| Task | Where to start |
| --- | --- |
| Record spending, search, reconcile or read charts | [Everyday use](docs/guide.md) |
| Check a balance, a warning or a suggestion | [Product rules](PRODUCT.md) |
| Connect two devices, invite family or import a statement | [Settings and integrations](docs/settings.md) |
| Back up, restore or upgrade a deployment | [Operations guide](deploy/README.md) |
| Build, test and contribute | [Development](CONTRIBUTING.md) · [Architecture](docs/architecture.md) · [Design](DESIGN.md) |

## Data and safety

Save an encrypted backup before clearing browser storage, changing origins or upgrading. Store your unlock phrase separately. The server cannot recover it. A spreadsheet, a printout or a calendar export can expose information outside the encrypted ledger.

Nautilus records transactions you make elsewhere. It never needs bank passwords or one-time codes, initiates no payments and gives no investment advice. Merchant checks require partner credentials. The project has not undergone an independent security audit.

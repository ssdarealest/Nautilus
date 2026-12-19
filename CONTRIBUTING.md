# Developing Nautilus

Use Node.js 24.12 or later and pnpm 11.25.0. For offline receipt recognition, install `tesseract-ocr-vie` and `tesseract-ocr-eng` on Debian or Ubuntu. Elsewhere, point `TESSDATA_PREFIX` to the directory containing `vie.traineddata` and `eng.traineddata`.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:browser
pnpm test:mobile
pnpm start
```

Open [the local server](http://127.0.0.1:4173). Use `pnpm dev` to rebuild and serve. Set `REQUIRE_OCR=1` for release builds. Close stale tabs before testing a new service worker.

## Repository map

| Path | Responsibility |
| --- | --- |
| `apps/web` | Vietnamese UI, settings, capture, charts and offline shell |
| `apps/server` | Static files, accounts, session checks, encrypted sync, households and connectors |
| `packages/shared` and `packages/protocol` | VND, dates, validation and ledger types |
| `packages/finance` | Classification, planning, reporting and local assistant rules |
| `packages/crypto` and `packages/client-schema` | Vault operations and IndexedDB persistence |
| `deploy` | Caddy, Kubernetes and SQLite recovery |
| `tests` | Domain, API, storage and browser regression suites |

## Change checklist

- Write commit subjects in English using a scoped Conventional Commit, such as `fix(ledger): preserve the wallet when splitting an expense`. Separate unrelated changes.
- Keep documentation and release notes in English. Use the actual Vietnamese control labels in user instructions. Keep product copy in Vietnamese.
- Add a failing example for each bug. Run the Node suite for logic and APIs. Run both browser suites for user-facing changes. Use synthetic data and mock external service responses.
- Check [product rules](PRODUCT.md), [design](DESIGN.md) and [storage boundaries](docs/architecture.md) before changing their contracts. Never commit ledgers, diagnostic screenshots with personal data or service credentials.

## Release checklist

Update the root version, browser title and metadata, manifest name, launcher, image example, release archive name and changelog together. Keep protocol versions independent. Validate the packaged files after the desktop, mobile and Compose checks pass. Tag the tested commit, publish an English changelog, and attach the runnable ZIP with its SHA-256 checksum. Reserve patch increments for fixes and minor increments for compatible features.

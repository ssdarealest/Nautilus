# Architecture and trust boundaries

## Personal ledger

A browser profile stores one personal ledger per origin. The client validates edits before encrypting and writing a snapshot to IndexedDB. A stale tab cannot silently overwrite a newer revision. Preferences such as layout and theme stay on the device.

The vault uses a non-exportable AES-GCM key derived from the unlock phrase with PBKDF2-SHA256, 600,000 iterations and a random salt. Each encrypted write uses a new IV. Keep the unlock phrase separate from the account password. An account password change cannot decrypt a lost ledger.

The service worker caches the application shell and local recognition assets. Its cache key is derived from built file contents. API replies and ledger records stay outside that cache. The browser needs the first download to finish before offline use.

## Sync and conflict recovery

1. The client commits a local edit before attempting the optional upload. A link associates the ledger with one account on one server.
2. The client checks remote state on unlock, after edits, when connectivity returns, on focus and periodically while active. Each upload contains a complete encrypted packet. The limit is 32 MiB. Larger ledgers can remain local if storage permits.
3. The service compares revisions before accepting a write. If both sides have changed, the client exposes both encrypted copies. The user selects which version to keep. A displaced copy goes into the device recovery archive.
4. Signing out revokes the server session and locks the browser ledger. Unlinking stops sync. A new device still needs the ledger phrase.

## Server responsibilities

The same-origin Node service stores SQLite account records, scrypt password hashes, session digests, revisions, timestamps and encrypted packets. Operate a single writer against a persistent volume. The server supplies browser code, so users must trust the host and its updates.

Households have separate encrypted records. The server checks membership, role and revision before accepting access or changes. It can see identifiers, membership, invitation state, payload sizes and revisions. A household name and its entries are inside the encrypted payload. Revocation cannot erase previously downloaded data.

Voice and receipt recognition run locally. A merchant order lookup and a monthly webhook are explicit disclosures. The application server sees the selected identifier or totals, and so does the approved destination. See [settings](settings.md) for the exact choices.

## Maintenance boundaries

Keep the ledger schema version, webhook payload version and application version independent. A release label alone never requires rewriting user records. Verify older backups, concurrent tab edits, offline conflicts, user switching, household roles and restore behavior before changing storage formats.

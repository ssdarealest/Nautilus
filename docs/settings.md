# Settings, households and integrations

Open the gear icon (**Cài đặt**). On small screens, expand **Các mục cài đặt** to switch sections. Device preferences apply to this browser. Account sessions and membership changes apply on the connected server.

| Capability | Static website or local-only launcher | Server with `SYNC_DB` |
| --- | --- | --- |
| Private ledger, budgets, file imports, calendar and spreadsheet exports | Yes | Yes |
| Account, sessions and encrypted personal sync | No | Yes |
| Shared household ledgers | No | Yes |
| Merchant order queries and outgoing webhook | No | With administrator configuration |

## Use a second device

1. On the first device create a private ledger. Open **Đồng bộ**, register a Nautilus account and use a different password from the ledger phrase. Link the ledger and wait for **Đã đồng bộ**.
2. Open the same HTTPS origin on the second device in a profile without a ledger. Sign in, then enter the ledger phrase on the device. Check the latest entry before adding another.
3. If each device made offline changes, download both encrypted copies before choosing one. Nautilus keeps a local copy of the replaced version under **Đồng bộ → Bản giữ lại trên thiết bị**. It does not merge transactions automatically.

Unlink to stop syncing a ledger. Signing out revokes the session and locks local access. In **Tài khoản**, inspect sessions, sign out other devices or change the account password. Changing it ends other sessions and leaves ledger phrases unchanged. Use separate browser profiles on shared computers. In **Bảo mật**, choose an idle lock interval of 1, 5, 10, 15 or 30 minutes. The default is 10 minutes.

## Share a separate household ledger

Create two different accounts on the same server. Linking either personal ledger is optional.

1. The owner chooses **Gia đình → Tạo sổ gia đình** and sets a new household name and phrase.
2. In **Thành viên và phân quyền**, invite the other username. The invitation appears inside Nautilus. Send the phrase separately through a trusted channel.
3. The recipient selects **Tham gia** and unlocks the household with that phrase. Viewers can refresh with **Tải lại**.
4. Test the boundary with a 90,000 ₫ expense. Promote the viewer to editor, refresh, and add another 10,000 ₫ expense. A previously empty household should show a net change of −100,000 ₫. Personal balances stay unchanged.

| Role | Read | Edit all shared entries | Manage invitations, roles and phrase |
| --- | --- | --- | --- |
| Owner | Yes | Yes | Yes |
| Editor | Yes | Yes | No |
| Viewer | Yes | No | No |
| Pending invite | No | No | No |

Shared changes require a connection. If someone saves first, refresh and reapply your change. Revocation denies subsequent requests. It cannot remove copies a member already saved. Rotate the phrase for remaining members when appropriate.

Each owner can create up to five households. Each supports 20 additional members and 5,000 entries, subject to a 4 MiB request limit. Personal backups omit households. Follow the [database backup procedure](../deploy/README.md#backup-and-recovery).

## Map a wallet statement

Under **Ví điện tử**, choose a source, destination wallet and file. Source selection does not sign you into a wallet.

- Use a UTF-8 CSV with comma or semicolon separators, or a values-only XLSX first sheet. Limits are 5 MB, 60 columns and 1,000 transactions.
- Remove totals and pending items. Convert Excel serial dates to text in `dd/mm/yyyy` or `yyyy-mm-dd` format. Use `HH:mm` for time. A missing time defaults to midnight.
- Map date, amount, note, type and time as applicable. For separate debit and credit columns, supply one positive value per row. A signed amount uses negative for spending and positive for income.
- Check the preview. Matching date, amount, wallet, type and note flag a potential duplicate. Those rows start unchecked. Confirm only the rows to post.

## Export to another app

In **Ứng dụng**, export dated transactions for Excel or Google Sheets as CSV or XLSX. Files contain readable data. Inspect the destination's sharing settings first.

An ICS export includes upcoming bills within a twelve-month window starting this month and unfinished future goals. Names are hidden by default and amounts are omitted. Import the file into Apple Calendar or Google Calendar. Repeated imports can produce duplicates. These are one-time exports.

## Optional server connections

Get the account ID from **Tài khoản → Mã tài khoản để cấu hình kết nối**. The operator configures one permitted account per server. Store credentials in the deployment's secret store and restart the service after changes. Keep credentials out of URLs, source code and logs.

| Variable | Purpose |
| --- | --- |
| `CONNECTOR_ACCOUNT_ID` | Account permitted to use server connections. Leave empty to disable access. |
| `WALLET_MODE` | Defaults to sandbox. Use `production` only with partner approval. |
| `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | MoMo merchant lookup by `orderId`. |
| `ZALOPAY_APP_ID`, `ZALOPAY_KEY1` | ZaloPay merchant lookup by `app_trans_id`. |
| `WEBHOOK_URL`, `WEBHOOK_TOKEN` | Trusted HTTPS endpoint and a secret of at least 16 characters. Configure both together. |

**Merchant checks.** Confirm the single order identifier before a query. The server sees the identifier and response in memory. Sandbox results are for testing. After a successful production query, verify fees, receipt time and net proceeds before confirming the draft. No personal wallet history, transfers or payments are available. Automated tests simulate partner responses.

**Webhooks.** Configure n8n or Make to require the `X-Nautilus-Token` header on POST. Use a direct destination without redirects. Send a `nautilus.test` event first. For a monthly report, inspect the destination and totals before confirming. The server and recipient see the following fields. Limit logs and deduplicate events at the receiver.

```json
{"event":"nautilus.monthly","version":1,"currency":"VND","month":"2026-12","income":100000,"expense":50000}
```

[MoMo queries](https://developers.momo.vn/v3/docs/payment/api/payment-api/query/) · [ZaloPay queries](https://docs.zalopay.vn/vi/docs/specs/order-query/) · [n8n webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/) · [Google Calendar import](https://support.google.com/calendar/answer/37118) · [Apple Calendar import](https://support.apple.com/guide/calendar/icl1023/mac)

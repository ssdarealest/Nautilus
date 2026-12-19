# Product brief

A student records lunch while waiting for the bus. A couple checks whether rent and groceries still fit this month's plan. Both should be able to explain the balance they see, even if their last edit happened offline.

Nautilus uses Vietnamese for the interface and whole Vietnamese đồng for money. It records events that take place outside the app. A transfer changes the ledger only. Suggestions never initiate payments or recommend investments.

## How the numbers work

| Question | Rule |
| --- | --- |
| What can I spend? | Start with wallet balances, account for cash movements and subtract funds reserved for goals. A salary estimate does not add money until income is posted. |
| What counts as spending? | Report net expenses by purchase date. A refund credits the wallet on its actual date. Moving money between wallets does not earn income. |
| Which period am I seeing? | Weeks start on Monday. Months follow the calendar. Compare the current period to the full preceding period. |
| What inputs are valid? | Use positive whole amounts for transactions and limits. Opening cash and expected income may be zero. Leave an optional limit blank to skip it. |

A 100,000 ₫ purchase in November followed by a 30,000 ₫ refund in December creates two statement entries. November spending becomes 70,000 ₫. The December cash balance reflects the returned money.

## Decisions the assistant can explain

- **Budget pace.** Warn when a category exceeds 80% of its limit and the day number is below two thirds of the month's length. Divide the nonnegative remainder by the days after today and round down. Exactly 80% does not trigger this warning.
- **Limit review.** After two or three consecutive completed months above their respective limits, use average actual spending to suggest an adjustment.
- **Month-end savings.** With positive net income and remaining budget, cap a suggestion at the smallest of the surplus, unspent budget and available funds. Respect the remaining gap on the first unfinished goal.
- **Outliers.** For a recent expense, compare against three times the median of at least five earlier expenses in that category over the preceding 90 days. The review window is seven days.
- **Reminders.** Surface bills up to three days ahead and unfinished goals up to fourteen days ahead. A due day beyond the end of a month moves to its final day. Reminders depend on the app being open.
- **Classification.** Match notes to categories and retain user corrections by transaction direction. Unknown items remain reviewable. Require confirmation for voice and receipt drafts.

## Writing and interaction

Keep warnings factual. Name the affected amount, the relevant time period and an action the user controls. State whether a failed edit is stored locally. Show exact amounts alongside charts and keep recovery controls reachable by keyboard. Never use color alone to distinguish income and spending.

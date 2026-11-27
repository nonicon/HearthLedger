[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/nonicon/HearthLedger/rank.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/nonicon/HearthLedger/reward.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)

# HearthLedger — Household Budget

HearthLedger is a household budget site for the Alvarez family of Austin, Texas: two incomes, two kids, one dog, and a plan for every dollar. It runs entirely offline from static files — no build step, no network requests, no account. Your data lives in your browser's local storage and nowhere else.

[View the bounty](https://make.fun/c/best-household-budget-site-20261126-1457) · Repository: [github.com/nonicon/HearthLedger](https://github.com/nonicon/HearthLedger)

## What it does

Seven pages, all working, all computed live from the household data:

- **Dashboard** — income, spending, money left over and savings rate for the month; a spending-by-category donut; budget alerts; upcoming bills you can mark paid; recent transactions.
- **Income & Expenses** — income sources with paydays, spending by category against budget, and a six-month income-vs-spending bar chart.
- **Budgets** — a monthly limit per category with progress bars and over/close/on-track tags. Change a limit and it saves immediately.
- **Transactions** — the full list with add, edit and delete, filter by category, live search, and a running total.
- **Savings Goals** — four goals with progress bars: emergency fund, family road trip, car down payment, kids' college fund. Add funds, create or delete goals.
- **Monthly Reports** — income vs. spending charts, a spending trend line, a category breakdown, and plain-English insights (biggest category, savings rate vs. last month, largest single expense, daily average).
- **Settings** — household name, people count, currency (USD, EUR, GBP), month start day, export/import as JSON, and reset to the sample household.

## The sample household

The Alvarez household — Marco (salary, $4,150/month), Sofia (freelance design, about $1,450/month), Leo (10) and Mia (7). Six months of history, June to November 2026, with over 130 transactions: rent, utilities, groceries, school costs, and the one-offs real life throws in (a summer camp deposit, an AC repair, Halloween costumes, a birthday dinner). November's budget alerts are real: utilities and clothing both ran over.

## Run it locally

```sh
node serve.ts        # serves app/ at http://localhost:8080
```

Or serve `app/` with any static file server. Open `app/index.html` in desktop Chrome or on a phone; it works with no network connection.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-frontend.ts`. Run it twice: the output is byte-identical.

## License

MIT — see [LICENSE](LICENSE).

// HearthLedger views — one render function per page, each returning
// an HTML string for #view. All figures come from state.js selectors,
// so every number on screen is computed live from the household data.

function monthNav(state) {
  const ym = state.ui.month;
  const prev = prevMonth(ym);
  const next = nextMonth(ym);
  const prevDisabled = prev < FIRST_MONTH ? ' disabled' : '';
  const nextDisabled = next > LATEST_MONTH ? ' disabled' : '';
  return '<div class="btn-row" role="group" aria-label="Choose month">'
    + '<button class="btn secondary small" data-action="prev-month"' + prevDisabled + '>← ' + esc(monthNameShort(prev)) + '</button>'
    + '<strong>' + esc(monthLabel(ym)) + '</strong>'
    + '<button class="btn secondary small" data-action="next-month"' + nextDisabled + '>' + esc(monthNameShort(next)) + ' →</button>'
    + '</div>';
}

function statCard(label, value, sub, extraClass) {
  return '<div class="card stat' + (extraClass ? ' ' + extraClass : '') + '">'
    + '<div class="label">' + esc(label) + '</div>'
    + '<div class="value num">' + value + '</div>'
    + '<div class="sub">' + sub + '</div></div>';
}

function categoryOptions(state, selectedId, kind) {
  return state.categories
    .filter((c) => !kind || c.kind === kind)
    .map((c) => '<option value="' + c.id + '"' + (c.id === selectedId ? ' selected' : '') + '>' + esc(c.name) + '</option>')
    .join('');
}

function budgetAlerts(state, ym) {
  const spend = categorySpend(state, ym);
  const alerts = [];
  for (const cat of state.categories) {
    if (cat.kind !== 'expense') continue;
    const limit = state.budgets[cat.id] || 0;
    const used = spend[cat.id] || 0;
    if (limit > 0 && used > limit) {
      alerts.push({ kind: 'over', text: '<strong>' + esc(cat.name) + '</strong> is over budget: ' + money(used, state.settings) + ' spent of ' + money(limit, state.settings) + '.' });
    } else if (limit > 0 && used >= limit * 0.85) {
      alerts.push({ kind: 'near', text: '<strong>' + esc(cat.name) + '</strong> is close to its limit: ' + money(used, state.settings) + ' of ' + money(limit, state.settings) + '.' });
    }
  }
  return alerts;
}

// ---- Dashboard ------------------------------------------------------------

function viewDashboard(state) {
  const ym = state.ui.month;
  const totals = monthTotals(state, ym);
  const spend = categorySpend(state, ym);
  const alerts = budgetAlerts(state, ym);
  const bills = upcomingBills(state, ym);
  const recent = monthTransactions(state, ym).slice(-8).reverse();
  const parts = state.categories
    .filter((c) => c.kind === 'expense')
    .map((c) => ({ label: c.name, value: spend[c.id] || 0, color: c.color }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value);
  const legend = parts.map((p) =>
    '<li><span class="swatch" style="background:' + p.color + '"></span>' + esc(p.label)
    + '<span class="amt num">' + money(p.value, state.settings) + '</span></li>').join('');
  const alertHtml = alerts.length === 0
    ? '<div class="alert ok"><span class="dot"></span><span>All budgets are on track this month. Nice work.</span></div>'
    : alerts.map((a) => '<div class="alert"><span class="dot"></span><span>' + a.text + '</span></div>').join('');
  const billRows = bills.map((entry) => {
    const b = entry.bill;
    return '<div class="bill-row"><div><div class="bill-name">' + esc(b.payee) + '</div>'
      + '<div class="bill-meta">Due day ' + b.day + ' · ' + esc(b.note) + '</div></div>'
      + '<div style="text-align:right"><div class="num"><strong>' + money(entry.amount, state.settings) + '</strong></div>'
      + '<button class="btn small ' + (entry.paid ? 'secondary' : '') + '" data-action="toggle-bill" data-id="' + b.id + '">'
      + (entry.paid ? 'Paid ✓' : 'Mark paid') + '</button></div></div>';
  }).join('');
  const recentRows = recent.map((t) =>
    '<tr><td>' + esc(dateLabel(t.date)) + '</td><td>' + esc(t.payee) + '</td>'
    + '<td>' + esc(categoryOf(state, t.category).name) + '</td>'
    + '<td class="amount num ' + (t.type === 'income' ? 'pos' : '') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount, state.settings) + '</td></tr>').join('');
  const merchantTotals = {};
  for (const t of monthTransactions(state, ym)) {
    if (t.type !== 'expense') continue;
    merchantTotals[t.payee] = Math.round(((merchantTotals[t.payee] || 0) + t.amount) * 100) / 100;
  }
  const topMerchants = Object.keys(merchantTotals)
    .map((name) => ({ name, value: merchantTotals[name] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const merchantRows = topMerchants.map((m, i) =>
    '<li><span class="swatch" style="background:' + colorFor(i) + '"></span>' + esc(m.name)
    + '<span class="amt num">' + money(m.value, state.settings) + '</span></li>').join('');

  return '<div class="page-head"><div><h1>' + esc(monthLabel(ym)) + ' at a glance</h1>'
    + '<p>' + esc(state.household.name) + ' · ' + state.settings.people + ' people · ' + esc(state.household.city) + '</p></div>'
    + monthNav(state) + '</div>'
    + '<div class="grid grid-4" style="margin-bottom:16px">'
    + statCard('Income', money(totals.income, state.settings), 'Money in this month')
    + statCard('Spending', money(totals.spending, state.settings), 'Money out this month')
    + statCard('Remaining', money(totals.remaining, state.settings), 'Left to save or spend', totals.remaining < 0 ? 'warn' : '')
    + statCard('Savings rate', pct(totals.savingsRate), totals.remaining >= 0 ? 'Of income kept this month' : 'Spending passed income', 'accent')
    + '</div>'
    + '<div class="grid grid-main">'
    + '<div class="card"><h2>Spending by category <a class="link-more" href="#/budgets">See budgets →</a></h2>'
    + '<div class="chart-flex"><div class="donut-wrap">' + donutSVG(parts, 180, state.settings) + '</div>'
    + '<ul class="legend">' + legend + '</ul></div></div>'
    + '<div class="card"><h2>Budget alerts</h2>' + alertHtml + '</div>'
    + '</div>'
    + '<div class="grid grid-2" style="margin-top:16px">'
    + '<div class="card"><h2>Upcoming bills <a class="link-more" href="#/transactions">All transactions →</a></h2>' + billRows + '</div>'
    + '<div class="card"><h2>Recent transactions</h2><div class="table-scroll"><table>'
    + '<thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="amount">Amount</th></tr></thead>'
    + '<tbody>' + recentRows + '</tbody></table></div></div>'
    + '</div>'
    + '<div class="grid grid-2" style="margin-top:16px">'
    + '<div class="card"><h2>Top merchants this month</h2>'
    + '<p class="muted">Where the spending actually went, by payee.</p>'
    + '<ul class="legend">' + merchantRows + '</ul></div>'
    + '<div class="card"><h2>About this household</h2>'
    + '<p>' + esc(state.household.note) + '</p>'
    + '<p class="muted">Members: ' + state.household.members.map(esc).join(', ') + '. '
    + state.transactions.length + ' transactions on file, June to November 2026.</p>'
    + '<p><a class="btn secondary" href="#/reports">Read the monthly report →</a></p></div>'
    + '</div>';
}

// ---- Income & Expenses -----------------------------------------------------

function viewIncome(state) {
  const ym = state.ui.month;
  const totals = monthTotals(state, ym);
  const income = incomeByCategory(state, ym);
  const spend = categorySpend(state, ym);
  const series = monthRange().map((m) => {
    const t = monthTotals(state, m);
    return { label: monthShort(m), income: t.income, spending: t.spending };
  });
  const incomeRows = state.categories.filter((c) => c.kind === 'income').map((c) => {
    const payday = c.id === 'salary' ? '1st and 15th of the month' : c.id === 'freelance' ? 'Around the 7th and 21st' : 'End of the month';
    return '<tr><td><strong>' + esc(c.name) + '</strong><br><small>' + esc(payday) + '</small></td>'
      + '<td class="amount num">' + money(income[c.id] || 0, state.settings) + '</td>'
      + '<td class="amount num">' + pct(totals.income > 0 ? (income[c.id] || 0) / totals.income : 0) + '</td></tr>';
  }).join('');
  const spendRows = state.categories.filter((c) => c.kind === 'expense').map((c) => {
    const limit = state.budgets[c.id] || 0;
    const used = spend[c.id] || 0;
    const ratio = limit > 0 ? used / limit : 0;
    const barClass = ratio > 1 ? 'bar over' : ratio >= 0.85 ? 'bar warn' : 'bar';
    return '<tr><td><strong>' + esc(c.name) + '</strong></td>'
      + '<td><div class="' + barClass + '" style="min-width:90px"><span style="width:' + Math.min(100, Math.round(ratio * 100)) + '%"></span></div></td>'
      + '<td class="amount num">' + money(used, state.settings) + '</td>'
      + '<td class="amount num">' + money(limit, state.settings) + '</td></tr>';
  }).join('');

  return '<div class="page-head"><div><h1>Income &amp; expenses</h1>'
    + '<p>Where the money comes from, where it goes, and how the last six months compare.</p></div>'
    + monthNav(state) + '</div>'
    + '<div class="grid grid-3" style="margin-bottom:16px">'
    + statCard('Income', money(totals.income, state.settings), monthLabel(ym))
    + statCard('Spending', money(totals.spending, state.settings), monthLabel(ym))
    + statCard('Remaining', money(totals.remaining, state.settings), pct(totals.savingsRate) + ' savings rate', totals.remaining < 0 ? 'warn' : '')
    + '</div>'
    + '<div class="card" style="margin-bottom:16px"><h2>Income vs. spending — June to November 2026</h2>'
    + barsSVG(series, state.settings)
    + '<p class="muted"><span style="color:#1f4d3a">■</span> Income &nbsp; <span style="color:#c96f4a">■</span> Spending</p></div>'
    + '<div class="grid grid-2">'
    + '<div class="card"><h2>Income sources</h2><div class="table-scroll"><table>'
    + '<thead><tr><th>Source</th><th class="amount">Amount</th><th class="amount">Share</th></tr></thead>'
    + '<tbody>' + incomeRows + '</tbody></table></div></div>'
    + '<div class="card"><h2>Spending vs. budget</h2><div class="table-scroll"><table>'
    + '<thead><tr><th>Category</th><th>Progress</th><th class="amount">Spent</th><th class="amount">Budget</th></tr></thead>'
    + '<tbody>' + spendRows + '</tbody></table></div></div>'
    + '</div>';
}

// ---- Budgets ---------------------------------------------------------------

function viewBudgets(state) {
  const ym = state.ui.month;
  const spend = categorySpend(state, ym);
  const totals = monthTotals(state, ym);
  const totalBudget = state.categories
    .filter((c) => c.kind === 'expense')
    .reduce((sum, c) => sum + (state.budgets[c.id] || 0), 0);
  const rows = state.categories.filter((c) => c.kind === 'expense').map((c) => {
    const limit = state.budgets[c.id] || 0;
    const used = spend[c.id] || 0;
    const ratio = limit > 0 ? used / limit : 0;
    const barClass = ratio > 1 ? 'bar over' : ratio >= 0.85 ? 'bar warn' : 'bar';
    const tag = ratio > 1 ? '<span class="tag over">Over</span>' : ratio >= 0.85 ? '<span class="tag near">Close</span>' : '<span class="tag">On track</span>';
    return '<div class="budget-row"><div><div class="cat-name">' + esc(c.name) + '</div>'
      + '<div class="cat-amounts">' + money(used, state.settings) + ' of ' + money(limit, state.settings) + ' · ' + pct(ratio) + '</div></div>'
      + '<div class="' + barClass + '"><span style="width:' + Math.min(100, Math.round(ratio * 100)) + '%"></span></div>'
      + '<div style="display:flex;gap:6px;align-items:center">' + tag
      + '<form data-form="save-budget" data-category="' + c.id + '" style="display:flex;gap:6px">'
      + '<input type="number" min="0" step="10" value="' + limit + '" aria-label="Monthly limit for ' + esc(c.name) + '" style="width:92px">'
      + '<button class="btn small secondary" type="submit">Save</button></form></div></div>';
  }).join('');

  return '<div class="page-head"><div><h1>Monthly budgets</h1>'
    + '<p>One limit per category. Change a limit and it saves right away — next month starts from the same plan.</p></div>'
    + monthNav(state) + '</div>'
    + '<div class="grid grid-3" style="margin-bottom:16px">'
    + statCard('Total budget', money(totalBudget, state.settings), 'All categories, ' + monthLabel(ym))
    + statCard('Spent so far', money(totals.spending, state.settings), pct(totalBudget > 0 ? totals.spending / totalBudget : 0) + ' of the plan used')
    + statCard('Budget left', money(totalBudget - totals.spending, state.settings), 'Across all categories', totalBudget - totals.spending < 0 ? 'warn' : '')
    + '</div>'
    + '<div class="card"><h2>Category limits</h2>' + rows + '</div>';
}

// ---- Transactions ------------------------------------------------------------

function txForm(state, editing) {
  const t = editing || { date: state.ui.month + '-26', type: 'expense', category: 'groceries', payee: '', amount: '' };
  return '<form data-form="' + (editing ? 'edit-transaction' : 'add-transaction') + '">'
    + (editing ? '<input type="hidden" name="id" value="' + editing.id + '">' : '')
    + '<div class="form-row cols-4">'
    + '<div><label for="tx-date">Date</label><input id="tx-date" name="date" type="date" value="' + esc(t.date) + '" required></div>'
    + '<div><label for="tx-type">Type</label><select id="tx-type" name="type">'
    + '<option value="expense"' + (t.type === 'expense' ? ' selected' : '') + '>Expense</option>'
    + '<option value="income"' + (t.type === 'income' ? ' selected' : '') + '>Income</option></select></div>'
    + '<div><label for="tx-category">Category</label><select id="tx-category" name="category">' + categoryOptions(state, t.category) + '</select></div>'
    + '<div><label for="tx-amount">Amount</label><input id="tx-amount" name="amount" type="number" min="0.01" step="0.01" value="' + esc(t.amount) + '" required></div>'
    + '</div>'
    + '<div class="form-row"><div><label for="tx-payee">Payee / description</label>'
    + '<input id="tx-payee" name="payee" type="text" placeholder="e.g. H-E-B weekly shop" value="' + esc(t.payee) + '" required></div></div>'
    + '<button class="btn" type="submit">' + (editing ? 'Save changes' : 'Add transaction') + '</button> '
    + (editing ? '<button class="btn secondary" type="button" data-action="cancel-edit">Cancel</button>' : '')
    + '</form>';
}

function viewTransactions(state) {
  const ym = state.ui.month;
  const editingId = state.ui.editingId || null;
  const editing = editingId ? state.transactions.find((t) => t.id === editingId) : null;
  const all = monthTransactions(state, ym).slice().reverse();
  const filtered = all.filter((t) => {
    if (state.ui.txCategory !== 'all' && t.category !== state.ui.txCategory) return false;
    if (state.ui.txSearch && t.payee.toLowerCase().indexOf(state.ui.txSearch.toLowerCase()) < 0) return false;
    return true;
  });
  let running = 0;
  const rows = filtered.map((t) => {
    running += t.type === 'income' ? t.amount : -t.amount;
    return '<tr><td>' + esc(dateLabel(t.date)) + '</td><td>' + esc(t.payee) + '</td>'
      + '<td>' + esc(categoryOf(state, t.category).name) + '</td>'
      + '<td class="amount num ' + (t.type === 'income' ? 'pos' : '') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount, state.settings) + '</td>'
      + '<td class="amount num">' + money(running, state.settings) + '</td>'
      + '<td style="white-space:nowrap"><button class="btn small secondary" data-action="edit-tx" data-id="' + t.id + '">Edit</button> '
      + '<button class="btn small danger" data-action="delete-tx" data-id="' + t.id + '">Delete</button></td></tr>';
  }).join('');

  return '<div class="page-head"><div><h1>Transactions</h1>'
    + '<p>Every dollar in and out. Add, edit or delete anything; the running total updates as you go.</p></div>'
    + monthNav(state) + '</div>'
    + '<div class="card" style="margin-bottom:16px"><h2>' + (editing ? 'Edit transaction' : 'Add a transaction') + '</h2>'
    + txForm(state, editing) + '</div>'
    + '<div class="card"><h2>' + monthLabel(ym) + ' — ' + filtered.length + ' of ' + all.length + ' transactions</h2>'
    + '<form data-form="filter-transactions"><div class="form-row cols-3">'
    + '<div><label for="flt-category">Category</label><select id="flt-category" name="category">'
    + '<option value="all">All categories</option>' + categoryOptions(state, state.ui.txCategory) + '</select></div>'
    + '<div><label for="flt-search">Search payee</label><input id="flt-search" name="search" type="search" placeholder="Type to search…" value="' + esc(state.ui.txSearch) + '"></div>'
    + '<div><label>&nbsp;</label><button class="btn secondary" type="submit">Apply filters</button></div>'
    + '</div></form>'
    + '<div class="table-scroll"><table>'
    + '<thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="amount">Amount</th><th class="amount">Running total</th><th></th></tr></thead>'
    + '<tbody>' + (rows || '<tr><td colspan="6">No transactions match these filters.</td></tr>') + '</tbody></table></div></div>';
}

// ---- Savings goals -----------------------------------------------------------

function viewGoals(state) {
  const totalSaved = state.goals.reduce((sum, g) => sum + g.saved, 0);
  const totalTarget = state.goals.reduce((sum, g) => sum + g.target, 0);
  const cards = state.goals.map((g) => {
    const ratio = g.target > 0 ? g.saved / g.target : 0;
    const left = Math.max(0, g.target - g.saved);
    return '<div class="card goal-card"><div class="goal-top"><h2>' + esc(g.name) + '</h2>'
      + '<button class="btn small danger" data-action="delete-goal" data-id="' + g.id + '">Delete</button></div>'
      + '<p class="muted">' + esc(g.note) + '</p>'
      + '<div class="goal-amounts num"><strong>' + money(g.saved, state.settings) + '</strong> saved of ' + money(g.target, state.settings)
      + ' · ' + money(left, state.settings) + ' to go · ' + pct(ratio) + '</div>'
      + '<div class="bar"><span style="width:' + Math.min(100, Math.round(ratio * 100)) + '%"></span></div>'
      + '<form data-form="add-funds" data-id="' + g.id + '"><div class="form-row cols-2">'
      + '<div><label>Add funds</label><input name="amount" type="number" min="1" step="1" placeholder="Amount" required></div>'
      + '<div><label>&nbsp;</label><button class="btn" type="submit">Add to goal</button></div>'
      + '</div></form></div>';
  }).join('');

  return '<div class="page-head"><div><h1>Savings goals</h1>'
    + '<p>Four things the household is saving for. Add funds whenever there is money left over at month end.</p></div></div>'
    + '<div class="grid grid-3" style="margin-bottom:16px">'
    + statCard('Saved so far', money(totalSaved, state.settings), 'Across all goals')
    + statCard('Total target', money(totalTarget, state.settings), state.goals.length + ' goals')
    + statCard('Overall progress', pct(totalTarget > 0 ? totalSaved / totalTarget : 0), money(totalTarget - totalSaved, state.settings) + ' still to save', 'accent')
    + '</div>'
    + '<div class="grid grid-2">' + cards + '</div>'
    + '<div class="card" style="margin-top:16px"><h2>Start a new goal</h2>'
    + '<form data-form="create-goal"><div class="form-row cols-3">'
    + '<div><label for="goal-name">Goal name</label><input id="goal-name" name="name" type="text" placeholder="e.g. New roof" required></div>'
    + '<div><label for="goal-target">Target amount</label><input id="goal-target" name="target" type="number" min="1" step="1" placeholder="1000" required></div>'
    + '<div><label>&nbsp;</label><button class="btn" type="submit">Create goal</button></div>'
    + '</div></form></div>';
}

// ---- Monthly reports -----------------------------------------------------------

// Days counted in each month (November is partial: data runs to the 26th).
const LAST_DAY_FALLBACK = { '2026-06': 30, '2026-07': 31, '2026-08': 31, '2026-09': 30, '2026-10': 31, '2026-11': 26 };

function buildInsights(state, ym) {
  const totals = monthTotals(state, ym);
  const prev = monthTotals(state, prevMonth(ym));
  const spend = categorySpend(state, ym);
  const top = state.categories
    .filter((c) => c.kind === 'expense')
    .map((c) => ({ name: c.name, value: spend[c.id] || 0 }))
    .sort((a, b) => b.value - a.value)[0];
  const biggest = monthTransactions(state, ym)
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount)[0];
  const alerts = budgetAlerts(state, ym).filter((a) => a.kind === 'over').length;
  const days = ym === LATEST_MONTH ? 26 : Number(LAST_DAY_FALLBACK[ym] || 30);
  const insights = [];
  if (top && top.value > 0) {
    insights.push('<strong>' + esc(top.name) + '</strong> was the biggest spending category at ' + money(top.value, state.settings)
      + ' — ' + pct(totals.spending > 0 ? top.value / totals.spending : 0) + ' of everything spent.');
  }
  insights.push('The household kept <strong>' + pct(totals.savingsRate) + '</strong> of its income this month ('
    + money(totals.remaining, state.settings) + ' left over). Last month it kept ' + pct(prev.savingsRate) + '.');
  if (biggest) {
    insights.push('The single largest expense was <strong>' + esc(biggest.payee) + '</strong> at '
      + money(biggest.amount, state.settings) + ' on ' + esc(dateLabel(biggest.date)) + '.');
  }
  insights.push('Average daily spending was <strong>' + money(totals.spending / days, state.settings) + '</strong> over ' + days + ' days.');
  if (alerts > 0) {
    insights.push('<strong>' + alerts + ' categor' + (alerts === 1 ? 'y went' : 'ies went') + ' over budget</strong> this month — see the Budgets page to adjust the limits or trim spending.');
  } else {
    insights.push('No category went over budget this month.');
  }
  return insights;
}

function viewReports(state) {
  const ym = state.ui.month;
  const totals = monthTotals(state, ym);
  const series = monthRange().map((m) => {
    const t = monthTotals(state, m);
    return { label: monthShort(m), income: t.income, spending: t.spending };
  });
  const trend = monthRange().map((m) => ({ label: monthShort(m), value: monthTotals(state, m).spending }));
  const spend = categorySpend(state, ym);
  const breakdown = state.categories.filter((c) => c.kind === 'expense').map((c) => {
    const used = spend[c.id] || 0;
    return '<tr><td><span class="swatch" style="display:inline-block;width:12px;height:12px;border-radius:3px;background:' + c.color + '"></span> <strong>' + esc(c.name) + '</strong></td>'
      + '<td class="amount num">' + money(used, state.settings) + '</td>'
      + '<td class="amount num">' + pct(totals.spending > 0 ? used / totals.spending : 0) + '</td></tr>';
  }).join('');
  const insights = buildInsights(state, ym).map((i) => '<li>' + i + '</li>').join('');
  const monthOptions = monthRange().map((m) =>
    '<option value="' + m + '"' + (m === ym ? ' selected' : '') + '>' + esc(monthLabel(m)) + '</option>').join('');

  return '<div class="page-head"><div><h1>Monthly report — ' + esc(monthLabel(ym)) + '</h1>'
    + '<p>Six months of income and spending, the trend, and what the numbers actually mean.</p></div>'
    + '<div><form data-form="pick-report-month"><label for="report-month">Report month</label>'
    + '<select id="report-month" name="month">' + monthOptions + '</select></form></div></div>'
    + '<div class="grid grid-4" style="margin-bottom:16px">'
    + statCard('Income', money(totals.income, state.settings), monthLabel(ym))
    + statCard('Spending', money(totals.spending, state.settings), monthLabel(ym))
    + statCard('Remaining', money(totals.remaining, state.settings), 'Left over')
    + statCard('Savings rate', pct(totals.savingsRate), 'Of income kept', 'accent')
    + '</div>'
    + '<div class="grid grid-2">'
    + '<div class="card"><h2>Income vs. spending</h2>' + barsSVG(series, state.settings)
    + '<p class="muted"><span style="color:#1f4d3a">■</span> Income &nbsp; <span style="color:#c96f4a">■</span> Spending</p></div>'
    + '<div class="card"><h2>Spending trend</h2>' + lineSVG(trend, state.settings)
    + '<p class="muted">Total spending each month, June to November 2026.</p></div>'
    + '</div>'
    + '<div class="grid grid-2" style="margin-top:16px">'
    + '<div class="card"><h2>Where the money went</h2><div class="table-scroll"><table>'
    + '<thead><tr><th>Category</th><th class="amount">Spent</th><th class="amount">Share</th></tr></thead>'
    + '<tbody>' + breakdown + '</tbody></table></div></div>'
    + '<div class="card"><h2>What this month means</h2><ul class="insight-list">' + insights + '</ul></div>'
    + '</div>';
}

// ---- Settings ------------------------------------------------------------------

function viewSettings(state) {
  const s = state.settings;
  const h = state.household;
  return '<div class="page-head"><div><h1>Settings</h1>'
    + '<p>Household details, currency, and your data. Everything is stored in this browser only.</p></div></div>'
    + '<div class="grid grid-2">'
    + '<div class="card"><h2>Household</h2>'
    + '<form data-form="save-settings">'
    + '<div class="form-row"><div><label for="set-name">Household name</label>'
    + '<input id="set-name" name="name" type="text" value="' + esc(h.name) + '" required></div></div>'
    + '<div class="form-row cols-2">'
    + '<div><label for="set-currency">Currency</label><select id="set-currency" name="currency">'
    + ['USD', 'EUR', 'GBP'].map((c) => '<option value="' + c + '"' + (s.currency === c ? ' selected' : '') + '>' + c + '</option>').join('')
    + '</select></div>'
    + '<div><label for="set-people">People in the household</label>'
    + '<input id="set-people" name="people" type="number" min="1" max="12" step="1" value="' + s.people + '"></div>'
    + '</div>'
    + '<div class="form-row"><div><label for="set-startday">Month starts on day</label>'
    + '<input id="set-startday" name="monthStartDay" type="number" min="1" max="28" step="1" value="' + s.monthStartDay + '"></div></div>'
    + '<p class="muted">Members: ' + h.members.map(esc).join(', ') + '.</p>'
    + '<button class="btn" type="submit">Save settings</button></form></div>'
    + '<div class="card"><h2>Your data</h2>'
    + '<p><strong>' + state.transactions.length + ' transactions</strong> from June to November 2026, '
    + state.goals.length + ' savings goals, ' + state.bills.length + ' recurring bills.</p>'
    + '<p>Export downloads everything as one JSON file. Import replaces the current household with the file you choose.</p>'
    + '<div class="btn-row" style="margin-bottom:14px">'
    + '<button class="btn" data-action="export-data">Export JSON</button>'
    + '<label class="btn secondary" for="import-file" style="cursor:pointer">Import JSON</label>'
    + '<input id="import-file" type="file" accept="application/json,.json" style="position:absolute;left:-9999px" data-action-input="import-data">'
    + '</div>'
    + '<h3>Start over</h3>'
    + '<p>Reset restores the original Alvarez sample household and clears every edit.</p>'
    + '<button class="btn danger" data-action="reset-data">Reset to sample household</button></div>'
    + '</div>';
}

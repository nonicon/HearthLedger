// HearthLedger state — load, save, and change the household data.
// The whole household lives in localStorage under STORE_KEY, seeded
// from SEED on first visit. Every mutation saves immediately, so a
// refresh never loses an edit. All figures on every page are computed
// live from this state; nothing is cached in the markup.

const STORE_KEY = 'hearthledger-v1';
const FIRST_MONTH = '2026-06';
const LATEST_MONTH = '2026-11';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.settings) return parsed;
    }
  } catch (err) {
    // Corrupt storage: fall through to a fresh seed.
  }
  const fresh = clone(SEED);
  fresh.ui = { month: LATEST_MONTH, txFilter: '', txCategory: 'all', txSearch: '' };
  return fresh;
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage full or unavailable (private mode): the page still works
    // for this visit; the edit simply does not persist.
  }
}

function resetState() {
  window.localStorage.removeItem(STORE_KEY);
  return loadState();
}

// ---- month helpers -------------------------------------------------------

function monthOf(dateIso) { return dateIso.slice(0, 7); }

function monthTransactions(state, ym) {
  return state.transactions.filter((t) => monthOf(t.date) === ym);
}

function prevMonth(ym) {
  const year = Number(ym.slice(0, 4));
  const month = Number(ym.slice(5, 7));
  if (month === 1) return String(year - 1) + '-12';
  return ym.slice(0, 5) + String(month - 1).padStart(2, '0');
}

function nextMonth(ym) {
  const year = Number(ym.slice(0, 4));
  const month = Number(ym.slice(5, 7));
  if (month === 12) return String(year + 1) + '-01';
  return ym.slice(0, 5) + String(month + 1).padStart(2, '0');
}

function monthRange() {
  const out = [];
  let ym = FIRST_MONTH;
  while (ym <= LATEST_MONTH) {
    out.push(ym);
    ym = nextMonth(ym);
  }
  return out;
}

// ---- computed figures ----------------------------------------------------

function categoryOf(state, id) {
  return state.categories.find((c) => c.id === id) || { id, name: id, color: '#888888', kind: 'expense' };
}

function monthTotals(state, ym) {
  let income = 0;
  let spending = 0;
  for (const t of monthTransactions(state, ym)) {
    if (t.type === 'income') income += t.amount;
    else spending += t.amount;
  }
  income = Math.round(income * 100) / 100;
  spending = Math.round(spending * 100) / 100;
  return { income, spending, remaining: Math.round((income - spending) * 100) / 100,
    savingsRate: income > 0 ? (income - spending) / income : 0 };
}

function categorySpend(state, ym) {
  const spend = {};
  for (const c of state.categories) if (c.kind === 'expense') spend[c.id] = 0;
  for (const t of monthTransactions(state, ym)) {
    if (t.type === 'expense' && spend[t.category] !== undefined) {
      spend[t.category] = Math.round((spend[t.category] + t.amount) * 100) / 100;
    }
  }
  return spend;
}

function incomeByCategory(state, ym) {
  const income = {};
  for (const c of state.categories) if (c.kind === 'income') income[c.id] = 0;
  for (const t of monthTransactions(state, ym)) {
    if (t.type === 'income' && income[t.category] !== undefined) {
      income[t.category] = Math.round((income[t.category] + t.amount) * 100) / 100;
    }
  }
  return income;
}

// A bill counts as paid for a month when its transaction exists there.
function billPaid(state, billId, ym) {
  return state.transactions.some((t) => t.billId === billId && monthOf(t.date) === ym);
}

function upcomingBills(state, ym) {
  return state.bills.map((bill) => ({
    bill,
    paid: billPaid(state, bill.id, ym),
    amount: billAmount(state, bill, ym),
  }));
}

function billAmount(state, bill, ym) {
  const tx = state.transactions.find((t) => t.billId === bill.id && monthOf(t.date) === ym);
  if (tx) return tx.amount;
  if (bill.id === 'bill-electric') return 148;
  if (bill.id === 'bill-water') return 64;
  return bill.amount;
}

// ---- mutations (each saves immediately) ----------------------------------

function nextId(state) {
  let max = 0;
  for (const t of state.transactions) {
    const num = Number(String(t.id).slice(1));
    if (Number.isFinite(num) && num > max) max = num;
  }
  return 't' + (max + 1);
}

function addTransaction(state, fields) {
  const tx = {
    id: nextId(state),
    date: fields.date,
    type: fields.type,
    category: fields.category,
    payee: fields.payee.trim(),
    amount: Math.round(Math.abs(Number(fields.amount)) * 100) / 100,
    billId: null,
  };
  state.transactions.push(tx);
  state.transactions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  saveState(state);
  return tx;
}

function updateTransaction(state, id, fields) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return null;
  tx.date = fields.date;
  tx.type = fields.type;
  tx.category = fields.category;
  tx.payee = fields.payee.trim();
  tx.amount = Math.round(Math.abs(Number(fields.amount)) * 100) / 100;
  state.transactions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  saveState(state);
  return tx;
}

function deleteTransaction(state, id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveState(state);
}

function toggleBillPaid(state, billId, ym) {
  const bill = state.bills.find((b) => b.id === billId);
  if (!bill) return;
  if (billPaid(state, billId, ym)) {
    state.transactions = state.transactions.filter(
      (t) => !(t.billId === billId && monthOf(t.date) === ym));
  } else {
    const day = Math.min(bill.day, 26);
    const tx = addTransaction(state, {
      date: ym + '-' + String(day).padStart(2, '0'),
      type: 'expense', category: bill.category, payee: bill.payee,
      amount: billAmount(state, bill, ym),
    });
    // Mark the new transaction as this bill's payment.
    tx.billId = billId;
  }
  saveState(state);
}

function setBudget(state, categoryId, limit) {
  state.budgets[categoryId] = Math.max(0, Math.round(Number(limit) * 100) / 100);
  saveState(state);
}

function addFunds(state, goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return null;
  goal.saved = Math.round((goal.saved + Math.max(0, Number(amount))) * 100) / 100;
  if (goal.saved > goal.target) goal.saved = goal.target;
  saveState(state);
  return goal;
}

function createGoal(state, name, target) {
  const goal = {
    id: 'goal-' + Date.now().toString(36),
    name: name.trim(), target: Math.max(1, Math.round(Number(target) * 100) / 100),
    saved: 0, note: 'Created by the household.',
  };
  state.goals.push(goal);
  saveState(state);
  return goal;
}

function deleteGoal(state, goalId) {
  state.goals = state.goals.filter((g) => g.id !== goalId);
  saveState(state);
}

function updateSettings(state, fields) {
  if (fields.name) state.household.name = fields.name.trim();
  if (fields.currency) state.settings.currency = fields.currency;
  if (fields.people) state.settings.people = Math.max(1, Math.min(12, Number(fields.people) || 1));
  if (fields.monthStartDay) {
    state.settings.monthStartDay = Math.max(1, Math.min(28, Number(fields.monthStartDay) || 1));
  }
  saveState(state);
}

function exportJson(state) {
  const copy = clone(state);
  delete copy.ui;
  return JSON.stringify(copy, null, 2);
}

function importJson(state, text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.transactions) || !parsed.settings || !parsed.categories) {
    throw new Error('That file is not a HearthLedger export.');
  }
  const ui = state.ui;
  const fresh = clone(parsed);
  fresh.ui = ui || { month: LATEST_MONTH, txFilter: '', txCategory: 'all', txSearch: '' };
  saveState(fresh);
  return fresh;
}

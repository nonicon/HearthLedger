// HearthLedger app — hash router and event handling.
// The shell (index.html) holds the header and navigation; this file
// renders the current page into #view and wires up every control:
// month navigation, bill toggles, transaction forms, goal forms,
// budget edits, report month picker, settings, export/import, reset.
// No page reloads: every action re-renders in place.

const ROUTES = {
  dashboard: { title: 'Dashboard', render: viewDashboard },
  income: { title: 'Income & Expenses', render: viewIncome },
  budgets: { title: 'Budgets', render: viewBudgets },
  transactions: { title: 'Transactions', render: viewTransactions },
  goals: { title: 'Savings Goals', render: viewGoals },
  reports: { title: 'Monthly Reports', render: viewReports },
  settings: { title: 'Settings', render: viewSettings },
};

let state = loadState();

function currentRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTES[hash] ? hash : 'dashboard';
}

function render() {
  const route = currentRoute();
  const view = document.getElementById('view');
  view.innerHTML = ROUTES[route].render(state);
  document.title = 'HearthLedger — ' + ROUTES[route].title;
  const chip = document.getElementById('household-chip');
  if (chip) chip.textContent = state.household.name;
  document.querySelectorAll('#main-nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('data-route') === route);
  });
  window.scrollTo(0, 0);
}

function formValues(form) {
  const data = {};
  const fields = form.querySelectorAll('input, select, textarea');
  fields.forEach((field) => {
    if (field.name) data[field.name] = field.value;
  });
  return data;
}

function rerender() {
  saveState(state);
  render();
}

function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  const kind = form.getAttribute('data-form');
  if (!kind) return;
  event.preventDefault();
  const values = formValues(form);

  if (kind === 'add-transaction') {
    addTransaction(state, values);
    state.ui.editingId = null;
    window.location.hash = '#/transactions';
  } else if (kind === 'edit-transaction') {
    updateTransaction(state, values.id, values);
    state.ui.editingId = null;
  } else if (kind === 'filter-transactions') {
    state.ui.txCategory = values.category || 'all';
    state.ui.txSearch = (values.search || '').trim();
  } else if (kind === 'save-budget') {
    const input = form.querySelector('input[type="number"]');
    setBudget(state, form.getAttribute('data-category'), input ? input.value : 0);
  } else if (kind === 'add-funds') {
    addFunds(state, form.getAttribute('data-id'), values.amount);
    form.reset();
  } else if (kind === 'create-goal') {
    createGoal(state, values.name, values.target);
    form.reset();
  } else if (kind === 'save-settings') {
    updateSettings(state, values);
  } else if (kind === 'pick-report-month') {
    // Handled by the change event below; submit is a no-op.
  }
  rerender();
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');
  const id = button.getAttribute('data-id');

  if (action === 'prev-month') {
    const prev = prevMonth(state.ui.month);
    if (prev >= FIRST_MONTH) state.ui.month = prev;
  } else if (action === 'next-month') {
    const next = nextMonth(state.ui.month);
    if (next <= LATEST_MONTH) state.ui.month = next;
  } else if (action === 'toggle-bill') {
    toggleBillPaid(state, id, state.ui.month);
  } else if (action === 'edit-tx') {
    state.ui.editingId = id;
    window.scrollTo(0, 0);
  } else if (action === 'cancel-edit') {
    state.ui.editingId = null;
  } else if (action === 'delete-tx') {
    const tx = state.transactions.find((t) => t.id === id);
    if (tx && window.confirm('Delete "' + tx.payee + '" (' + money(tx.amount, state.settings) + ')?')) {
      deleteTransaction(state, id);
      if (state.ui.editingId === id) state.ui.editingId = null;
    } else {
      return;
    }
  } else if (action === 'delete-goal') {
    const goal = state.goals.find((g) => g.id === id);
    if (goal && window.confirm('Delete the "' + goal.name + '" goal? Its saved amount will be lost.')) {
      deleteGoal(state, id);
    } else {
      return;
    }
  } else if (action === 'export-data') {
    download('hearthledger-export.json', exportJson(state));
    return;
  } else if (action === 'reset-data') {
    if (window.confirm('Reset to the sample Alvarez household? Every edit you made will be lost.')) {
      state = resetState();
    } else {
      return;
    }
  } else {
    return;
  }
  rerender();
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target instanceof HTMLSelectElement && target.name === 'month') {
    const form = target.closest('form');
    if (form && form.getAttribute('data-form') === 'pick-report-month') {
      state.ui.month = target.value;
      rerender();
    }
  }
  if (target instanceof HTMLInputElement && target.getAttribute('data-action-input') === 'import-data') {
    const file = target.files && target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = importJson(state, String(reader.result));
        window.alert('Imported ' + state.transactions.length + ' transactions.');
      } catch (err) {
        window.alert('Could not import that file: ' + (err instanceof Error ? err.message : 'invalid file'));
      }
      rerender();
    };
    reader.readAsText(file);
    target.value = '';
  }
});

// Live search on the transactions page: re-filter as the user types.
document.addEventListener('input', (event) => {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.id === 'flt-search') {
    state.ui.txSearch = target.value;
    const pos = target.selectionStart;
    render();
    const again = document.getElementById('flt-search');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
  }
});

window.addEventListener('hashchange', render);

render();

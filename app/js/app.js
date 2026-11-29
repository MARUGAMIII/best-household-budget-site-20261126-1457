// Hearth & Ledger — app shell.
// Hash router, event wiring and persistence. Views render; this file listens.

import {
  loadState, saveState, resetState, monthKey, filterTransactions, transactionsToCsv,
} from './data.js';
import {
  dashboardView, transactionsView, budgetsView, billsView, goalsView,
  reportsView, guideView,
} from './views.js';

let state = loadState();
let txFilter = {};
const app = document.getElementById('app');

function currentMonth() {
  return state.household.month;
}

function render() {
  const hash = location.hash || '#/dashboard';
  const [, page = 'dashboard', arg = ''] = hash.split('/');
  const key = /^\d{4}-\d{2}$/.test(arg) ? arg : currentMonth();
  let html = '';
  if (page === 'transactions') html = transactionsView(state, key, txFilter);
  else if (page === 'budgets') html = budgetsView(state, key);
  else if (page === 'bills') html = billsView(state, key);
  else if (page === 'goals') html = goalsView(state);
  else if (page === 'reports') html = reportsView(state, key);
  else if (page === 'guide') html = guideView();
  else html = dashboardView(state, key);
  app.innerHTML = html;
  document.querySelectorAll('.nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.page === page);
  });
  window.scrollTo(0, 0);
}

function rerender() {
  saveState(state);
  render();
}

function nextId(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

app.addEventListener('submit', (e) => {
  const form = e.target;
  e.preventDefault();
  const data = new FormData(form);

  if (form.id === 'quick-add') {
    state.transactions.push({
      id: nextId('t'),
      date: data.get('date'),
      desc: String(data.get('desc')).trim(),
      category: data.get('category'),
      amount: Math.round(Number(data.get('amount')) * 100) / 100,
      kind: data.get('kind'),
    });
    rerender();
  } else if (form.id === 'tx-filter') {
    txFilter = {
      q: String(data.get('q') || '').trim(),
      cat: data.get('cat') || '',
      kind: data.get('kind') || '',
    };
    render();
  } else if (form.id === 'add-bill') {
    state.bills.push({
      id: nextId('b'),
      name: String(data.get('name')).trim(),
      amount: Math.round(Number(data.get('amount')) * 100) / 100,
      dueDay: Number(data.get('dueDay')),
      category: data.get('category'),
      autopay: data.get('autopay') === 'on',
      paidMonths: [],
    });
    rerender();
  } else if (form.id === 'add-goal') {
    state.goals.push({
      id: nextId('g'),
      name: String(data.get('name')).trim(),
      target: Number(data.get('target')),
      saved: Number(data.get('saved') || 0),
      note: 'Added by the household.',
    });
    rerender();
  } else if (form.classList.contains('contribute')) {
    const goal = state.goals.find((g) => g.id === form.dataset.goal);
    if (goal) {
      const amount = Math.round(Number(data.get('amount')) * 100) / 100;
      goal.saved += amount;
      state.transactions.push({
        id: nextId('t'),
        date: monthKey() === currentMonth() ? new Date().toISOString().slice(0, 10) : `${currentMonth()}-28`,
        desc: `Transfer to ${goal.name}`,
        category: 'savings',
        amount,
        kind: 'transfer',
      });
      rerender();
    }
  }
});

app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'download-csv') {
    const key = /^\d{4}-\d{2}$/.test((location.hash.split('/')[2] || '')) ? location.hash.split('/')[2] : currentMonth();
    const list = filterTransactions(state, key, txFilter);
    const blob = new Blob([transactionsToCsv(list)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hearth-ledger-transactions-${key}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else if (action === 'delete-tx') {
    state.transactions = state.transactions.filter((t) => t.id !== id);
    rerender();
  } else if (action === 'pay-bill' || action === 'unpay-bill') {
    const bill = state.bills.find((b) => b.id === id);
    if (!bill) return;
    const key = /^\d{4}-\d{2}$/.test((location.hash.split('/')[2] || '')) ? location.hash.split('/')[2] : currentMonth();
    if (action === 'pay-bill') {
      if (!bill.paidMonths.includes(key)) bill.paidMonths.push(key);
      // A paid bill is real money out: record it once, unless it is already in the ledger.
      const already = state.transactions.some((t) => t.desc === bill.name && monthKey(t.date) === key);
      if (!already) {
        state.transactions.push({
          id: nextId('t'),
          date: `${key}-${String(Math.min(28, bill.dueDay)).padStart(2, '0')}`,
          desc: bill.name,
          category: bill.category,
          amount: bill.amount,
          kind: 'expense',
        });
      }
    } else {
      bill.paidMonths = bill.paidMonths.filter((m) => m !== key);
    }
    rerender();
  }
});

app.addEventListener('change', (e) => {
  const input = e.target.closest('[data-action="set-budget"]');
  if (!input) return;
  const value = Math.max(0, Number(input.value) || 0);
  state.budgets[input.dataset.cat] = value;
  rerender();
});

document.getElementById('reset-demo').addEventListener('click', () => {
  if (window.confirm('Reset Hearth & Ledger to the sample Alvarez household data? Your changes will be lost.')) {
    state = resetState();
    txFilter = {};
    rerender();
  }
});

window.addEventListener('hashchange', render);
render();

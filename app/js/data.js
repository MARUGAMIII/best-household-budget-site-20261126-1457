// Hearth & Ledger — household data layer.
// Owns the seed data for the Alvarez household, the localStorage store, and
// every derived number the views need (month totals, category totals, bills
// due, goal progress). No DOM work lives here.

export const STORE_KEY = 'hearth-ledger-v1';

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#1e4d3b', icon: '⌂' },
  { id: 'groceries', label: 'Groceries', color: '#4c8a5f', icon: '◍' },
  { id: 'utilities', label: 'Utilities', color: '#8a6d3b', icon: '⚡' },
  { id: 'transport', label: 'Transport', color: '#3e6b8e', icon: '➜' },
  { id: 'dining', label: 'Dining out', color: '#c96f4a', icon: '🍽' },
  { id: 'kids', label: 'Kids & school', color: '#7a5c9e', icon: '✎' },
  { id: 'health', label: 'Health', color: '#b0485c', icon: '✚' },
  { id: 'entertainment', label: 'Entertainment', color: '#d9a441', icon: '♪' },
  { id: 'shopping', label: 'Shopping', color: '#5b7a6f', icon: '▣' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#6b8e7b', icon: '↻' },
  { id: 'income', label: 'Income', color: '#1e4d3b', icon: '$' },
  { id: 'savings', label: 'Savings', color: '#2f7d5b', icon: '⬆' },
  { id: 'other', label: 'Other', color: '#8a8a7a', icon: '•' },
];

export const categoryById = (id) =>
  CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** 'YYYY-MM' for a date string, or for today when omitted. */
export function monthKey(dateStr) {
  const d = dateStr ? new Date(dateStr + 'T12:00:00') : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function money(n) {
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function money0(n) {
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function fmtDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

export function dayOf(dateStr) {
  return new Date(dateStr + 'T12:00:00').getDate();
}

// ---------------------------------------------------------------------------
// Seed data: the Alvarez household — Maya (teacher), Daniel (electrician),
// and their daughter Sofia, 9. Figures are a realistic November 2026.
// ---------------------------------------------------------------------------

function seedTransactions() {
  const t = [];
  let id = 1;
  const add = (date, desc, category, amount, kind = 'expense') => {
    t.push({ id: `t${id++}`, date, desc, category, amount, kind });
  };
  // June–September — itemised like October and November (weekly shops,
  // water, bus passes, pharmacy, gym, cinema, kids' costs), so the trend
  // charts and the running balance are built from real lines, not a few
  // big ones. August also carries the quarterly home-insurance bill.
  const past = [
    ['2026-06', 182.10, 171.50, 118.90, 54.20, 48.60, 300],
    ['2026-07', 176.40, 188.20, 124.60, 61.30, 52.10, 300],
    ['2026-08', 191.30, 169.80, 129.40, 57.90, 44.20, 350],
    ['2026-09', 174.60, 180.10, 121.80, 49.60, 58.90, 350],
  ];
  for (const [m, g1, g2, util, fuel, dine, save] of past) {
    add(`${m}-01`, 'Daniel — paycheque (City Electrical)', 'income', 4600, 'income');
    add(`${m}-01`, 'Mortgage — First Community Bank', 'housing', 1450);
    add(`${m}-03`, 'Maya — paycheque (Riverside School)', 'income', 3850, 'income');
    add(`${m}-05`, 'GreenMart weekly shop', 'groceries', g1);
    add(`${m}-06`, 'City power & light', 'utilities', util);
    add(`${m}-09`, 'Internet — NorthLink', 'utilities', 79.99);
    add(`${m}-11`, 'Shell — fuel', 'transport', fuel);
    add(`${m}-14`, 'Dinner — Trattoria Bruno', 'dining', dine);
    add(`${m}-16`, 'GreenMart weekly shop', 'groceries', g2);
    add(`${m}-20`, 'Sofia — piano lessons', 'kids', 120);
    add(`${m}-24`, 'Streaming — RiverView', 'subscriptions', 15.99);
    add(`${m}-25`, 'Transfer to emergency fund', 'savings', save, 'transfer');
  }
  // The everyday spending above the standing orders: the same kinds of
  // lines October and November already have, so no month looks thin.
  add('2026-06-07', 'Water — City Utilities', 'utilities', 62.80);
  add('2026-06-08', 'GreenMart weekly shop', 'groceries', 178.40);
  add('2026-06-10', 'Pharmacy — allergy medicine', 'health', 26.40);
  add('2026-06-13', 'Bus pass — Daniel', 'transport', 45);
  add('2026-06-15', 'Daniel — work boots', 'other', 74.50);
  add('2026-06-17', 'Sofia — school lunch account', 'kids', 60);
  add('2026-06-19', 'Cinema — family movie night', 'entertainment', 41);
  add('2026-06-21', 'GreenMart weekly shop', 'groceries', 184.20);
  add('2026-06-22', 'Gym — Riverside Fitness', 'health', 39);
  add('2026-06-23', 'Target — Sofia summer clothes', 'shopping', 86.40);
  add('2026-06-27', 'Shell — fuel', 'transport', 48.70);
  add('2026-06-28', 'Brunch — Café Marisol', 'dining', 44.80);
  add('2026-06-29', 'Music — StreamTune', 'subscriptions', 9.99);
  add('2026-06-30', 'Takeaway — Thai Orchid', 'dining', 38.50);
  add('2026-07-07', 'Water — City Utilities', 'utilities', 66.10);
  add('2026-07-08', 'GreenMart weekly shop', 'groceries', 181.60);
  add('2026-07-10', 'Pharmacy — vitamins', 'health', 31.20);
  add('2026-07-13', 'Bus pass — Daniel', 'transport', 45);
  add('2026-07-15', 'Sofia — summer camp deposit', 'kids', 85);
  add('2026-07-17', 'GreenMart weekly shop', 'groceries', 176.90);
  add('2026-07-19', 'Takeaway — Thai Orchid', 'dining', 36.90);
  add('2026-07-21', 'Gym — Riverside Fitness', 'health', 39);
  add('2026-07-23', 'Target — home & garden', 'shopping', 92.30);
  add('2026-07-25', 'Cinema — family movie night', 'entertainment', 43.50);
  add('2026-07-27', 'Shell — fuel', 'transport', 51.20);
  add('2026-07-28', 'Brunch — Café Marisol', 'dining', 42.60);
  add('2026-07-29', 'Music — StreamTune', 'subscriptions', 9.99);
  add('2026-07-31', 'Sofia — school lunch account', 'kids', 60);
  add('2026-08-07', 'Water — City Utilities', 'utilities', 63.50);
  add('2026-08-08', 'GreenMart weekly shop', 'groceries', 188.30);
  add('2026-08-10', 'Pharmacy — Sofia inhaler refill', 'health', 24.50);
  add('2026-08-12', 'Bus pass — Daniel', 'transport', 45);
  add('2026-08-15', 'Sofia — school lunch account', 'kids', 60);
  add('2026-08-16', 'GreenMart weekly shop', 'groceries', 172.40);
  add('2026-08-18', 'Takeaway — Thai Orchid', 'dining', 39.80);
  add('2026-08-20', 'Gym — Riverside Fitness', 'health', 39);
  add('2026-08-22', 'Cinema — family movie night', 'entertainment', 44);
  add('2026-08-24', 'Home insurance — quarterly', 'housing', 212.40);
  add('2026-08-25', 'Target — back-to-school supplies', 'shopping', 78.90);
  add('2026-08-27', 'Shell — fuel', 'transport', 47.60);
  add('2026-08-28', 'Brunch — Café Marisol', 'dining', 46.20);
  add('2026-08-29', 'Music — StreamTune', 'subscriptions', 9.99);
  add('2026-08-30', 'Daniel — tools (work)', 'other', 68.40);
  add('2026-09-07', 'Water — City Utilities', 'utilities', 65.20);
  add('2026-09-08', 'GreenMart weekly shop', 'groceries', 179.50);
  add('2026-09-10', 'Pharmacy — vitamins & cold remedy', 'health', 33.80);
  add('2026-09-12', 'Bus pass — Daniel', 'transport', 45);
  add('2026-09-14', 'Sofia — school lunch account', 'kids', 60);
  add('2026-09-16', 'GreenMart weekly shop', 'groceries', 183.70);
  add('2026-09-18', 'Takeaway — Thai Orchid', 'dining', 38.20);
  add('2026-09-20', 'Gym — Riverside Fitness', 'health', 39);
  add('2026-09-22', 'Cinema — family movie night', 'entertainment', 42);
  add('2026-09-24', 'Target — Sofia new trainers', 'shopping', 54);
  add('2026-09-26', 'Shell — fuel', 'transport', 49.80);
  add('2026-09-27', 'Brunch — Café Marisol', 'dining', 45.60);
  add('2026-09-28', 'Music — StreamTune', 'subscriptions', 9.99);
  add('2026-09-30', 'Sofia — school trip deposit', 'kids', 55);

  // October — a lighter month, so the trend chart has something to compare.
  add('2026-10-01', 'Daniel — paycheque (City Electrical)', 'income', 4600, 'income');
  add('2026-10-03', 'Maya — paycheque (Riverside School)', 'income', 3850, 'income');
  add('2026-10-02', 'Mortgage — First Community Bank', 'housing', 1450);
  add('2026-10-04', 'GreenMart weekly shop', 'groceries', 182.40);
  add('2026-10-06', 'City power & light', 'utilities', 118.20);
  add('2026-10-08', 'Shell — fuel', 'transport', 54.10);
  add('2026-10-11', 'GreenMart weekly shop', 'groceries', 164.75);
  add('2026-10-12', 'Sofia — school lunch account', 'kids', 60);
  add('2026-10-14', 'Pasta night — Trattoria Bruno', 'dining', 58.40);
  add('2026-10-16', 'Pharmacy — Sofia inhaler refill', 'health', 24.50);
  add('2026-10-18', 'GreenMart weekly shop', 'groceries', 197.30);
  add('2026-10-19', 'Cinema — family movie night', 'entertainment', 41);
  add('2026-10-21', 'Internet — NorthLink', 'utilities', 79.99);
  add('2026-10-23', 'Target — winter coats', 'shopping', 132.60);
  add('2026-10-25', 'GreenMart weekly shop', 'groceries', 171.20);
  add('2026-10-27', 'Bus pass — Daniel', 'transport', 45);
  add('2026-10-28', 'Transfer to emergency fund', 'savings', 400, 'transfer');
  add('2026-10-30', 'Takeaway — Thai Orchid', 'dining', 36.80);

  // November — the current month, fully itemised.
  add('2026-11-01', 'Daniel — paycheque (City Electrical)', 'income', 4600, 'income');
  add('2026-11-01', 'Mortgage — First Community Bank', 'housing', 1450);
  add('2026-11-02', 'GreenMart weekly shop', 'groceries', 178.65);
  add('2026-11-02', 'Water — City Utilities', 'utilities', 64.30);
  add('2026-11-03', 'Maya — paycheque (Riverside School)', 'income', 3850, 'income');
  add('2026-11-03', 'Maya — weekend tutoring', 'income', 240, 'income');
  add('2026-11-04', 'Shell — fuel', 'transport', 52.40);
  add('2026-11-05', 'Sofia — piano lessons', 'kids', 120);
  add('2026-11-06', 'City power & light', 'utilities', 132.75);
  add('2026-11-07', 'GreenMart weekly shop', 'groceries', 193.20);
  add('2026-11-08', 'Brunch — Café Marisol', 'dining', 46.90);
  add('2026-11-09', 'Internet — NorthLink', 'utilities', 79.99);
  add('2026-11-10', 'Pharmacy — vitamins & cold remedy', 'health', 38.20);
  add('2026-11-11', 'Sofia — school trip deposit', 'kids', 85);
  add('2026-11-12', 'GreenMart weekly shop', 'groceries', 168.40);
  add('2026-11-13', 'Daniel — tools (work)', 'other', 74.99);
  add('2026-11-14', 'Dinner — Trattoria Bruno', 'dining', 62.30);
  add('2026-11-15', 'Transfer to emergency fund', 'savings', 500, 'transfer');
  add('2026-11-15', 'Transfer to vacation fund', 'savings', 200, 'transfer');
  add('2026-11-16', 'Streaming — RiverView', 'subscriptions', 15.99);
  add('2026-11-17', 'GreenMart weekly shop', 'groceries', 186.55);
  add('2026-11-18', 'Bus pass — Daniel', 'transport', 45);
  add('2026-11-19', 'Sofia — new trainers', 'shopping', 58.00);
  add('2026-11-20', 'Cinema — family movie night', 'entertainment', 44.50);
  add('2026-11-21', 'GreenMart weekly shop', 'groceries', 174.90);
  add('2026-11-22', 'Takeaway — Thai Orchid', 'dining', 41.20);
  add('2026-11-23', 'Dentist — Sofia check-up', 'health', 65);
  add('2026-11-24', 'Home insurance — quarterly', 'housing', 212.40);
  add('2026-11-25', 'GreenMart weekly shop', 'groceries', 181.30);
  add('2026-11-26', 'Thanksgiving groceries — GreenMart', 'groceries', 96.75);
  add('2026-11-27', 'Black Friday — board game for Sofia', 'shopping', 34.99);
  return t;
}

function seedState() {
  return {
    household: {
      name: 'The Alvarez household',
      members: 'Maya, Daniel & Sofia (9)',
      month: '2026-11',
      startingBalance: 2840.00,
    },
    budgets: {
      housing: 1700, groceries: 950, utilities: 320, transport: 180,
      dining: 220, kids: 300, health: 150, entertainment: 120,
      shopping: 150, subscriptions: 60, other: 100,
    },
    bills: [
      { id: 'b1', name: 'Mortgage — First Community Bank', amount: 1450, dueDay: 1, category: 'housing', autopay: true, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
      { id: 'b2', name: 'City power & light', amount: 132.75, dueDay: 6, category: 'utilities', autopay: true, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
      { id: 'b3', name: 'Internet — NorthLink', amount: 79.99, dueDay: 9, category: 'utilities', autopay: true, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
      { id: 'b4', name: 'Water — City Utilities', amount: 64.30, dueDay: 2, category: 'utilities', autopay: false, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
      { id: 'b5', name: 'Phone — Daniel (Metro Mobile)', amount: 55, dueDay: 15, category: 'utilities', autopay: true, paidMonths: ['2026-10'] },
      { id: 'b6', name: 'Phone — Maya (Metro Mobile)', amount: 55, dueDay: 15, category: 'utilities', autopay: true, paidMonths: ['2026-10'] },
      { id: 'b7', name: 'Home insurance — quarterly', amount: 212.40, dueDay: 24, category: 'housing', autopay: false, paidMonths: ['2026-08', '2026-11'] },
      { id: 'b8', name: 'Streaming — RiverView', amount: 15.99, dueDay: 16, category: 'subscriptions', autopay: true, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
      { id: 'b9', name: 'Gym — Riverside Fitness', amount: 39, dueDay: 20, category: 'health', autopay: true, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
      { id: 'b10', name: 'Sofia — piano lessons', amount: 120, dueDay: 5, category: 'kids', autopay: false, paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 6000, saved: 4340, note: 'Six months of essentials, for peace of mind.' },
      { id: 'g2', name: 'Family vacation — coast trip', target: 2400, saved: 1390, note: 'A week by the sea next summer.' },
      { id: 'g3', name: 'New washing machine', target: 900, saved: 730, note: 'The old one leaks — replace before winter.' },
      { id: 'g4', name: "Sofia's college fund", target: 20000, saved: 3120, note: 'A little each month, since she was five.' },
    ],
    transactions: seedTransactions(),
  };
}

// ---------------------------------------------------------------------------
// Store: load / save / reset, plus the derived numbers.
// ---------------------------------------------------------------------------

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch { /* corrupted storage: fall through to seed */ }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

/** Transactions of one month, newest first. */
export function monthTransactions(state, key) {
  return state.transactions
    .filter((t) => monthKey(t.date) === key)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
}

/** The month's transactions after the Transactions-page filters (search text, category, type). */
export function filterTransactions(state, key, query = {}) {
  const q = (query.q || '').toLowerCase();
  const cat = query.cat || '';
  const kind = query.kind || '';
  return monthTransactions(state, key).filter((t) =>
    (!q || t.desc.toLowerCase().includes(q)) &&
    (!cat || t.category === cat) &&
    (!kind || t.kind === kind));
}

const csvCell = (v) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** A filtered transaction list as CSV: one row per transaction, newest first. */
export function transactionsToCsv(list) {
  const rows = [['Date', 'Description', 'Category', 'Type', 'Amount (USD)']];
  for (const t of list) {
    const signed = t.kind === 'income' ? t.amount : -t.amount;
    rows.push([
      t.date,
      t.desc,
      categoryById(t.category).label,
      t.kind === 'income' ? 'Received' : t.kind === 'transfer' ? 'Set aside' : 'Spent',
      signed.toFixed(2),
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function monthSummary(state, key) {
  let income = 0, spent = 0, saved = 0;
  for (const t of state.transactions) {
    if (monthKey(t.date) !== key) continue;
    if (t.kind === 'income') income += t.amount;
    else if (t.kind === 'transfer') saved += t.amount;
    else spent += t.amount;
  }
  return { income, spent, saved, left: income - spent - saved };
}

/** Spending per category for a month (expenses only). */
export function categoryTotals(state, key) {
  const totals = {};
  for (const t of state.transactions) {
    if (monthKey(t.date) !== key || t.kind !== 'expense') continue;
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  }
  return totals;
}

/** Running balance from the starting balance, through a month's end. */
export function balanceAt(state, key) {
  let bal = state.household.startingBalance;
  const end = shiftMonth(key, 1) + '-01';
  for (const t of state.transactions) {
    if (t.date >= end) continue;
    if (t.kind === 'income') bal += t.amount;
    else bal -= t.amount; // expenses and transfers both leave the account
  }
  return bal;
}

export function billsDue(state, key) {
  return state.bills
    .map((b) => ({ ...b, paid: b.paidMonths.includes(key) }))
    .sort((a, b) => a.dueDay - b.dueDay);
}

export function unpaidBillsTotal(state, key) {
  return billsDue(state, key).filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);
}

export function budgetStatus(state, key) {
  const spent = categoryTotals(state, key);
  return Object.entries(state.budgets).map(([cat, limit]) => {
    const used = spent[cat] || 0;
    return { cat, limit, used, left: limit - used, pct: limit > 0 ? used / limit : 0 };
  });
}

export function totalBudgeted(state) {
  return Object.values(state.budgets).reduce((a, b) => a + b, 0);
}

/** Last N months (oldest first) with their summaries, ending at `key`. */
export function recentMonths(state, key, n = 6) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = shiftMonth(key, -i);
    out.push({ key: k, label: monthLabel(k), ...monthSummary(state, k) });
  }
  return out;
}

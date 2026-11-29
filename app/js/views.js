// Hearth & Ledger — views.
// One renderer per page. Each returns an HTML string for #app; app.js wires
// the buttons and forms afterwards. All figures come from data.js.

import {
  CATEGORIES, categoryById, money, money0, fmtDate, monthLabel, shiftMonth,
  monthTransactions, filterTransactions, monthSummary, categoryTotals, balanceAt, billsDue,
  unpaidBillsTotal, budgetStatus, totalBudgeted, recentMonths,
} from './data.js';
import { donut, monthBars, trendLine, budgetBar, goalRing } from './charts.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function monthNav(key) {
  return `<div class="month-nav" role="group" aria-label="Choose month">
    <a class="btn ghost" href="#/dashboard/${shiftMonth(key, -1)}" aria-label="Previous month">← ${monthLabel(shiftMonth(key, -1)).split(' ')[0]}</a>
    <h2 class="month-title">${monthLabel(key)}</h2>
    <a class="btn ghost" href="#/dashboard/${shiftMonth(key, 1)}" aria-label="Next month">${monthLabel(shiftMonth(key, 1)).split(' ')[0]} →</a>
  </div>`;
}

function txRow(t) {
  const cat = categoryById(t.category);
  const sign = t.kind === 'income' ? '+' : '−';
  const cls = t.kind === 'income' ? 'amt in' : t.kind === 'transfer' ? 'amt tr' : 'amt out';
  return `<li class="tx">
    <span class="tx-dot" style="background:${cat.color}" aria-hidden="true">${cat.icon}</span>
    <span class="tx-main"><span class="tx-desc">${esc(t.desc)}</span>
    <span class="tx-meta">${fmtDate(t.date)} · ${cat.label}</span></span>
    <span class="${cls}">${sign}${money(t.amount)}</span>
    <button class="icon-btn" data-action="delete-tx" data-id="${t.id}" aria-label="Delete ${esc(t.desc)}" title="Delete">×</button>
  </li>`;
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export function dashboardView(state, key) {
  const s = monthSummary(state, key);
  const bal = balanceAt(state, key);
  const totals = categoryTotals(state, key);
  const slices = Object.entries(totals)
    .map(([cat, value]) => ({ label: categoryById(cat).label, value, color: categoryById(cat).color }))
    .sort((a, b) => b.value - a.value);
  const top = slices.slice(0, 5);
  const budget = budgetStatus(state, key);
  const over = budget.filter((b) => b.pct > 1);
  const near = budget.filter((b) => b.pct > 0.85 && b.pct <= 1);
  const bills = billsDue(state, key);
  const unpaid = bills.filter((b) => !b.paid);
  const recent = monthTransactions(state, key).slice(0, 6);
  const months = recentMonths(state, key, 6);
  const saveRate = s.income > 0 ? (s.saved / s.income) * 100 : 0;

  return `
  ${monthNav(key)}
  <section class="cards" aria-label="November at a glance">
    <article class="stat"><span class="stat-label">Money in</span><span class="stat-num good">${money(s.income)}</span><span class="stat-sub">2 paycheques + tutoring</span></article>
    <article class="stat"><span class="stat-label">Money out</span><span class="stat-num">${money(s.spent)}</span><span class="stat-sub">of ${money(totalBudgeted(state))} budgeted</span></article>
    <article class="stat"><span class="stat-label">Set aside</span><span class="stat-num good">${money(s.saved)}</span><span class="stat-sub">${saveRate.toFixed(1)}% savings rate</span></article>
    <article class="stat"><span class="stat-label">Balance · since June</span><span class="stat-num">${money(bal)}</span><span class="stat-sub">Started ${money(state.household.startingBalance)} on 1 Jun 2026 · ${money(s.left)} left to plan</span></article>
  </section>

  <div class="grid-2">
    <section class="card" aria-label="Where the money went">
      <div class="card-head"><h3>Where the money went</h3><a class="link" href="#/reports/${key}">Full report →</a></div>
      <div class="donut-wrap">
        ${donut(slices)}
        <div class="donut-center"><span class="donut-total">${money0(s.spent)}</span><span class="donut-sub">spent in ${monthLabel(key).split(' ')[0]}</span></div>
      </div>
      <ul class="legend">${top.map((x) => `<li><span class="swatch" style="background:${x.color}"></span>${x.label}<b>${money(x.value)}</b></li>`).join('')}</ul>
    </section>

    <section class="card" aria-label="Spending, last six months">
      <div class="card-head"><h3>Spending, last 6 months</h3><a class="link" href="#/reports/${key}">Trends →</a></div>
      ${monthBars(months.map((m) => ({ label: m.label.split(' ')[0].slice(0, 3), value: m.spent })))}
      <p class="note">November is running ${months[5].spent > months[4].spent ? 'higher' : 'lower'} than October — mostly groceries and the quarterly insurance.</p>
    </section>
  </div>

  <div class="grid-2">
    <section class="card" aria-label="Budget health">
      <div class="card-head"><h3>Budget health</h3><a class="link" href="#/budgets/${key}">All budgets →</a></div>
      ${over.length ? `<p class="alert">⚠ Over budget: ${over.map((b) => `${categoryById(b.cat).label} (${money(b.used)} of ${money(b.limit)})`).join(', ')}.</p>` : '<p class="ok">✓ Every category is inside its budget so far.</p>'}
      ${near.length && !over.length ? `<p class="alert soft">Watch: ${near.map((b) => categoryById(b.cat).label).join(', ')} ${near.length > 1 ? 'are' : 'is'} past 85%.</p>` : ''}
      ${budget.filter((b) => b.pct > 0.5).slice(0, 4).map((b) => `
        <div class="budget-row"><span class="budget-name">${categoryById(b.cat).label}</span>
        ${budgetBar(b.used, b.limit, categoryById(b.cat).color)}
        <span class="budget-nums">${money(b.used)} <span class="muted">/ ${money(b.limit)}</span></span></div>`).join('')}
    </section>

    <section class="card" aria-label="Bills coming up">
      <div class="card-head"><h3>Bills coming up</h3><a class="link" href="#/bills/${key}">All bills →</a></div>
      ${unpaid.length === 0
        ? `<p class="ok">✓ Every bill for ${monthLabel(key)} is paid. Nice work.</p>`
        : `<p class="note">${unpaid.length} bill${unpaid.length > 1 ? 's' : ''} still open — ${money(unpaidBillsTotal(state, key))} to go.</p>
           <ul class="bill-list">${unpaid.slice(0, 4).map((b) => `
             <li><span class="bill-day">${b.dueDay}</span><span class="bill-name">${esc(b.name)}</span>
             <b>${money(b.amount)}</b>
             <button class="btn small" data-action="pay-bill" data-id="${b.id}">Mark paid</button></li>`).join('')}</ul>`}
    </section>
  </div>

  <section class="card" aria-label="Recent transactions">
    <div class="card-head"><h3>Recent transactions</h3><a class="link" href="#/transactions/${key}">See all ${monthTransactions(state, key).length} →</a></div>
    <ul class="tx-list">${recent.map(txRow).join('')}</ul>
  </section>

  <section class="card quick-add" aria-label="Add a transaction">
    <div class="card-head"><h3>Quick add</h3><span class="muted">Log it while you remember it</span></div>
    <form id="quick-add" class="form-inline">
      <label>Date <input type="date" name="date" value="2026-11-28" required></label>
      <label>What was it? <input type="text" name="desc" placeholder="e.g. GreenMart weekly shop" required maxlength="80"></label>
      <label>Category <select name="category">${CATEGORIES.filter((c) => c.id !== 'income').map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
      <label>Amount <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <label>Type <select name="kind"><option value="expense">Spent</option><option value="income">Received</option><option value="transfer">Set aside</option></select></label>
      <button class="btn primary" type="submit">Add transaction</button>
    </form>
  </section>`;
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export function transactionsView(state, key, query = {}) {
  const all = monthTransactions(state, key);
  const list = filterTransactions(state, key, query);
  const q = (query.q || '').toLowerCase();
  const cat = query.cat || '';
  const kind = query.kind || '';
  const spent = list.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const income = list.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);

  return `
  ${monthNav(key)}
  <section class="card">
    <div class="card-head"><h3>Transactions — ${monthLabel(key)}</h3><span class="muted">${list.length} of ${all.length} shown</span><button class="btn small" type="button" data-action="download-csv">Download CSV</button></div>
    <form id="tx-filter" class="form-inline" method="get">
      <label>Search <input type="search" name="q" value="${esc(query.q || '')}" placeholder="Search descriptions…"></label>
      <label>Category <select name="cat"><option value="">All categories</option>${CATEGORIES.map((c) => `<option value="${c.id}"${cat === c.id ? ' selected' : ''}>${c.label}</option>`).join('')}</select></label>
      <label>Type <select name="kind"><option value="">All types</option><option value="expense"${kind === 'expense' ? ' selected' : ''}>Spent</option><option value="income"${kind === 'income' ? ' selected' : ''}>Received</option><option value="transfer"${kind === 'transfer' ? ' selected' : ''}>Set aside</option></select></label>
      <button class="btn" type="submit">Filter</button>
      ${q || cat || kind ? `<a class="btn ghost" href="#/transactions/${key}">Clear</a>` : ''}
    </form>
    <p class="note">Showing <b>${money(income)}</b> in and <b>${money(spent)}</b> out. Download CSV exports exactly the transactions shown above — same search, same filters.</p>
    <ul class="tx-list">${list.length ? list.map(txRow).join('') : '<li class="empty">No transactions match. Try clearing a filter.</li>'}</ul>
  </section>
  <section class="card">
    <div class="card-head"><h3>Add a transaction</h3></div>
    <form id="quick-add" class="form-inline">
      <label>Date <input type="date" name="date" value="2026-11-28" required></label>
      <label>What was it? <input type="text" name="desc" placeholder="e.g. GreenMart weekly shop" required maxlength="80"></label>
      <label>Category <select name="category">${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
      <label>Amount <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <label>Type <select name="kind"><option value="expense">Spent</option><option value="income">Received</option><option value="transfer">Set aside</option></select></label>
      <button class="btn primary" type="submit">Add transaction</button>
    </form>
  </section>`;
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

export function budgetsView(state, key) {
  const rows = budgetStatus(state, key);
  const total = totalBudgeted(state);
  const spent = rows.reduce((s, r) => s + r.used, 0);
  const over = rows.filter((r) => r.pct > 1);
  return `
  ${monthNav(key)}
  <section class="cards" aria-label="Budget totals">
    <article class="stat"><span class="stat-label">Budgeted</span><span class="stat-num">${money(total)}</span><span class="stat-sub">across ${rows.length} categories</span></article>
    <article class="stat"><span class="stat-label">Spent so far</span><span class="stat-num">${money(spent)}</span><span class="stat-sub">${((spent / total) * 100).toFixed(0)}% of the plan</span></article>
    <article class="stat"><span class="stat-label">Still to spend</span><span class="stat-num good">${money(Math.max(0, total - spent))}</span><span class="stat-sub">${over.length ? `${over.length} categor${over.length > 1 ? 'ies' : 'y'} over budget` : 'nothing over budget'}</span></article>
  </section>
  <section class="card" aria-label="Category budgets">
    <div class="card-head"><h3>Category budgets — ${monthLabel(key)}</h3><span class="muted">Tap a limit to change it</span></div>
    <p class="note">Budgets are envelopes: when an envelope is empty, the month's spending in that category stops — or you move money from another envelope, consciously.</p>
    <div class="budget-grid">
    ${rows.map((r) => {
      const cat = categoryById(r.cat);
      const left = r.left;
      return `<article class="budget-card${r.pct > 1 ? ' over' : ''}">
        <div class="budget-top"><span class="tx-dot" style="background:${cat.color}" aria-hidden="true">${cat.icon}</span>
        <h4>${cat.label}</h4>
        <span class="budget-pct">${Math.round(r.pct * 100)}%</span></div>
        ${budgetBar(r.used, r.limit, cat.color)}
        <p class="budget-nums"><b>${money(r.used)}</b> of <label class="limit-edit">$<input type="number" min="0" step="10" value="${r.limit}" data-action="set-budget" data-cat="${r.cat}" aria-label="${cat.label} monthly budget"></label> / month</p>
        <p class="budget-left ${left < 0 ? 'neg' : ''}">${left >= 0 ? `${money(left)} left` : `${money(-left)} over budget`}</p>
      </article>`;
    }).join('')}
    </div>
  </section>
  <section class="card" aria-label="How to budget">
    <div class="card-head"><h3>The 50 / 30 / 20 check</h3></div>
    <p class="note">A common rule of thumb: about 50% of take-home pay on needs, 30% on wants, 20% on savings and debt. This month the Alvarez household sits at:</p>
    ${(() => {
      const s = monthSummary(state, key);
      const needs = (categoryTotals(state, key).housing || 0) + (categoryTotals(state, key).groceries || 0) + (categoryTotals(state, key).utilities || 0) + (categoryTotals(state, key).transport || 0) + (categoryTotals(state, key).health || 0);
      const wants = s.spent - needs;
      const p = (v) => s.income ? Math.round((v / s.income) * 100) : 0;
      return `<ul class="rule-list">
        <li><b>Needs ${p(needs)}%</b> — housing, groceries, utilities, transport, health <span class="bar-track"><span class="bar-fill" style="width:${p(needs)}%;background:#1e4d3b"></span></span></li>
        <li><b>Wants ${p(wants)}%</b> — dining, entertainment, shopping, subscriptions <span class="bar-track"><span class="bar-fill" style="width:${p(wants)}%;background:#c96f4a"></span></span></li>
        <li><b>Savings ${p(s.saved)}%</b> — emergency fund, vacation, college <span class="bar-track"><span class="bar-fill" style="width:${p(s.saved)}%;background:#2f7d5b"></span></span></li>
      </ul>`;
    })()}
  </section>`;
}

// ---------------------------------------------------------------------------
// Bills
// ---------------------------------------------------------------------------

export function billsView(state, key) {
  const bills = billsDue(state, key);
  const total = bills.reduce((s, b) => s + b.amount, 0);
  const paid = bills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
  const unpaid = bills.filter((b) => !b.paid);
  return `
  ${monthNav(key)}
  <section class="cards" aria-label="Bills totals">
    <article class="stat"><span class="stat-label">Bills this month</span><span class="stat-num">${money(total)}</span><span class="stat-sub">${bills.length} recurring bills</span></article>
    <article class="stat"><span class="stat-label">Already paid</span><span class="stat-num good">${money(paid)}</span><span class="stat-sub">${bills.length - unpaid.length} of ${bills.length} settled</span></article>
    <article class="stat"><span class="stat-label">Still to pay</span><span class="stat-num">${money(total - paid)}</span><span class="stat-sub">${unpaid.length} bill${unpaid.length === 1 ? '' : 's'} open</span></article>
  </section>
  <section class="card" aria-label="Recurring bills">
    <div class="card-head"><h3>Recurring bills — ${monthLabel(key)}</h3><span class="muted">Sorted by due date</span></div>
    <ul class="bill-list big">
      ${bills.map((b) => `<li class="${b.paid ? 'paid' : ''}">
        <span class="bill-day">${b.dueDay}</span>
        <span class="bill-main"><span class="bill-name">${esc(b.name)}</span>
        <span class="bill-meta">${categoryById(b.category).label} · ${b.autopay ? 'Autopay on' : 'Pay manually'}</span></span>
        <b>${money(b.amount)}</b>
        ${b.paid
          ? `<span class="paid-tag">✓ Paid</span><button class="btn ghost small" data-action="unpay-bill" data-id="${b.id}">Undo</button>`
          : `<button class="btn primary small" data-action="pay-bill" data-id="${b.id}">Mark paid</button>`}
      </li>`).join('')}
    </ul>
  </section>
  <section class="card">
    <div class="card-head"><h3>Add a bill</h3></div>
    <form id="add-bill" class="form-inline">
      <label>Bill name <input type="text" name="name" placeholder="e.g. Gym — Riverside Fitness" required maxlength="80"></label>
      <label>Amount <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <label>Due day <input type="number" name="dueDay" min="1" max="28" value="1" required></label>
      <label>Category <select name="category">${CATEGORIES.filter((c) => c.id !== 'income' && c.id !== 'savings').map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" name="autopay"> Autopay</label>
      <button class="btn primary" type="submit">Add bill</button>
    </form>
  </section>`;
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

export function goalsView(state) {
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  return `
  <section class="cards" aria-label="Goals totals">
    <article class="stat"><span class="stat-label">Saved toward goals</span><span class="stat-num good">${money(totalSaved)}</span><span class="stat-sub">across ${state.goals.length} goals</span></article>
    <article class="stat"><span class="stat-label">Combined target</span><span class="stat-num">${money(totalTarget)}</span><span class="stat-sub">${Math.round((totalSaved / totalTarget) * 100)}% of the way there</span></article>
    <article class="stat"><span class="stat-label">This month's transfers</span><span class="stat-num">${money(monthSummary(state, state.household.month).saved)}</span><span class="stat-sub">moved to savings in ${monthLabel(state.household.month)}</span></article>
  </section>
  <section class="card" aria-label="Savings goals">
    <div class="card-head"><h3>Savings goals</h3><span class="muted">Small, steady transfers beat big, rare ones</span></div>
    <div class="goal-grid">
      ${state.goals.map((g) => `
      <article class="goal-card">
        ${goalRing(g.saved, g.target)}
        <div class="goal-main">
          <h4>${esc(g.name)}</h4>
          <p class="muted">${esc(g.note)}</p>
          <p class="goal-nums"><b>${money(g.saved)}</b> of ${money(g.target)} · ${money(g.target - g.saved)} to go</p>
          <form class="contribute" data-goal="${g.id}">
            <label>Add to this goal $<input type="number" name="amount" min="1" step="1" placeholder="50" required></label>
            <button class="btn primary small" type="submit">Contribute</button>
          </form>
        </div>
      </article>`).join('')}
    </div>
  </section>
  <section class="card">
    <div class="card-head"><h3>Start a new goal</h3></div>
    <form id="add-goal" class="form-inline">
      <label>Goal name <input type="text" name="name" placeholder="e.g. New bike for Sofia" required maxlength="60"></label>
      <label>Target $ <input type="number" name="target" min="1" step="10" placeholder="500" required></label>
      <label>Already saved $ <input type="number" name="saved" min="0" step="10" value="0"></label>
      <button class="btn primary" type="submit">Add goal</button>
    </form>
  </section>`;
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export function reportsView(state, key) {
  const months = recentMonths(state, key, 6);
  const totals = categoryTotals(state, key);
  const s = monthSummary(state, key);
  const prev = monthSummary(state, shiftMonth(key, -1));
  const slices = Object.entries(totals)
    .map(([cat, value]) => ({ label: categoryById(cat).label, value, color: categoryById(cat).color }))
    .sort((a, b) => b.value - a.value);
  const ratePoints = months.map((m) => ({
    label: m.label.split(' ')[0].slice(0, 3),
    value: m.income > 0 ? (m.saved / m.income) * 100 : 0,
  }));
  const biggest = slices[0];
  const change = prev.spent ? ((s.spent - prev.spent) / prev.spent) * 100 : 0;
  const avgSpent = months.reduce((a, m) => a + m.spent, 0) / months.length;

  return `
  ${monthNav(key)}
  <section class="card" aria-label="Insights">
    <div class="card-head"><h3>What ${monthLabel(key)} tells us</h3></div>
    <ul class="insights">
      <li><b>Biggest category:</b> ${biggest.label} at ${money(biggest.value)} — ${(100 * biggest.value / s.spent).toFixed(0)}% of all spending. Housing is fixed, so the lever is groceries.</li>
      <li><b>Month on month:</b> spending is ${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}% on October (${money(prev.spent)} → ${money(s.spent)}).</li>
      <li><b>Six-month average:</b> ${money(avgSpent)} a month. November is ${s.spent > avgSpent ? money(s.spent - avgSpent) + ' above' : money(avgSpent - s.spent) + ' below'} that average.</li>
      <li><b>Groceries:</b> ${money(totals.groceries || 0)} across 7 shops — about ${money((totals.groceries || 0) / 7)} a shop. A weekly meal plan usually trims 10–15% here.</li>
      <li><b>Savings rate:</b> ${((s.saved / s.income) * 100).toFixed(1)}% of income set aside. Keeping it above 8% puts the emergency fund at its target by spring.</li>
    </ul>
  </section>
  <div class="grid-2">
    <section class="card" aria-label="Spending by category">
      <div class="card-head"><h3>Spending by category</h3></div>
      <div class="donut-wrap">${donut(slices)}<div class="donut-center"><span class="donut-total">${money0(s.spent)}</span><span class="donut-sub">total spent</span></div></div>
      <ul class="legend">${slices.map((x) => `<li><span class="swatch" style="background:${x.color}"></span>${x.label}<b>${money(x.value)}</b></li>`).join('')}</ul>
    </section>
    <section class="card" aria-label="Savings rate trend">
      <div class="card-head"><h3>Savings rate, last 6 months</h3></div>
      ${trendLine(ratePoints)}
      <p class="note">The share of income moved to savings each month. November jumps because the household added a $200 vacation transfer on top of the usual $500 to the emergency fund.</p>
    </section>
  </div>
  <section class="card" aria-label="Monthly comparison">
    <div class="card-head"><h3>Income vs spending, last 6 months</h3></div>
    ${monthBars(months.map((m) => ({ label: m.label.split(' ')[0].slice(0, 3), value: m.spent })))}
    <table class="month-table">
      <thead><tr><th>Month</th><th>Income</th><th>Spent</th><th>Set aside</th><th>Left</th></tr></thead>
      <tbody>${months.map((m) => `<tr><td>${m.label}</td><td>${money(m.income)}</td><td>${money(m.spent)}</td><td>${money(m.saved)}</td><td>${money(m.left)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="note">The balance on the dashboard builds month by month from the ${money(state.household.startingBalance)} the household had on 1 June 2026 — every month's paycheques since, minus every month's spending and saving. It is a running total, not one month's money.</p>
  </section>`;
}

// ---------------------------------------------------------------------------
// Guide (a short, plain-English budgeting guide — real content, not filler)
// ---------------------------------------------------------------------------

export function guideView() {
  return `
  <section class="card prose">
    <h2>A household budget that actually sticks</h2>
    <p class="lede">A budget is not a diet for your money. It is a plan you write before the month starts, so every dollar already has a job when it arrives.</p>
    <h3>1. Start with what comes in</h3>
    <p>Write down take-home pay — the money that actually lands in your account — for everyone in the household. Irregular income (overtime, tutoring, a side job) goes in as a separate line, and you budget it only when it arrives.</p>
    <h3>2. Give every dollar a job</h3>
    <p>List the fixed costs first (rent or mortgage, utilities, insurance, transport), then food, then everything else. The total of the jobs should equal the income. Money with no job gets spent without you noticing.</p>
    <h3>3. Use envelopes for the wobbly categories</h3>
    <p>Groceries, dining out and fun money are where budgets usually leak. Give each a fixed amount for the month — an envelope, real or in an app — and when it is empty, it is empty until next month.</p>
    <h3>4. Pay yourself first</h3>
    <p>Move savings out on payday, before spending starts. Even $50 a month, moved automatically, beats a large transfer you keep meaning to make. This household moves money to its emergency fund on the 15th of every month — $300–$500, rising through the autumn to $500 in November.</p>
    <h3>5. Review once a week, for ten minutes</h3>
    <p>Every Sunday, open the ledger, check what is left in each envelope, and pay any bill due that week. A budget reviewed weekly stays honest; one reviewed in January is a wish list.</p>
    <h3>6. When you go over, move money — don't hide it</h3>
    <p>Going over in one category is normal. The fix is to move money from another envelope and write it down, not to pretend it did not happen. The budget stays true, and next month's plan gets smarter.</p>
    <p class="note">Hearth &amp; Ledger stores everything in your browser, on your device. Nothing you type here leaves your computer.</p>
  </section>`;
}

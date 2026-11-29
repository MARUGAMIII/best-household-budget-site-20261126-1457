// Hearth & Ledger — charts.
// Small hand-rolled SVG charts (donut, bars, trend) so the site needs no
// library at all. Every function returns an SVG string.

/** Donut of spending by category. `slices` = [{label, value, color}]. */
export function donut(slices, size = 220, thickness = 34) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const cx = size / 2, cy = size / 2;
  let a0 = -Math.PI / 2;
  const parts = slices.map((s) => {
    const frac = s.value / total;
    const a1 = a0 + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const d = frac >= 0.999
      ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`
      : `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    a0 = a1;
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${thickness}" stroke-linecap="butt"><title>${s.label}: $${s.value.toFixed(2)}</title></path>`;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category" class="chart-svg">${parts}</svg>`;
}

/** Vertical bar chart of monthly spending. `bars` = [{label, value}]. */
export function monthBars(bars, width = 560, height = 200) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  const padL = 8, padB = 26, padT = 26;
  const slot = (width - padL * 2) / bars.length;
  const bw = Math.min(44, slot * 0.58);
  const rects = bars.map((b, i) => {
    const h = Math.max(3, (b.value / max) * (height - padT - padB));
    const x = padL + slot * i + (slot - bw) / 2;
    const y = height - padB - h;
    const hot = i === bars.length - 1;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="5" fill="${hot ? '#c96f4a' : '#1e4d3b'}" opacity="${hot ? 1 : 0.82}"><title>${b.label}: $${b.value.toFixed(0)}</title></rect>` +
      `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" class="chart-val">$${Math.round(b.value).toLocaleString('en-US')}</text>` +
      `<text x="${(x + bw / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-lab">${b.label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly spending" class="chart-svg">${rects}</svg>`;
}

/** Simple line chart for savings-rate trend. `points` = [{label, value}]. */
export function trendLine(points, width = 560, height = 180) {
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals, 0), max = Math.max(...vals, 1);
  const padL = 34, padR = 12, padT = 22, padB = 26;
  const xs = (i) => padL + (i * (width - padL - padR)) / Math.max(points.length - 1, 1);
  const ys = (v) => padT + (1 - (v - min) / (max - min || 1)) * (height - padT - padB);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xs(i).toFixed(1)},${ys(p.value).toFixed(1)}`).join(' ');
  const dots = points.map((p, i) =>
    `<circle cx="${xs(i).toFixed(1)}" cy="${ys(p.value).toFixed(1)}" r="4.5" fill="#fff" stroke="#1e4d3b" stroke-width="2.5"><title>${p.label}: ${p.value.toFixed(1)}%</title></circle>` +
    `<text x="${xs(i).toFixed(1)}" y="${(ys(p.value) - 11).toFixed(1)}" text-anchor="middle" class="chart-val">${p.value.toFixed(0)}%</text>` +
    `<text x="${xs(i).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-lab">${p.label}</text>`
  ).join('');
  const grid = [0, 0.5, 1].map((f) => {
    const y = padT + f * (height - padT - padB);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" class="chart-grid"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Savings rate trend" class="chart-svg">${grid}<path d="${line}" fill="none" stroke="#1e4d3b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

/** Horizontal budget bar: used amount against its limit. */
export function budgetBar(used, limit, color) {
  const pct = Math.min(100, limit > 0 ? (used / limit) * 100 : 0);
  const over = used > limit;
  return `<div class="bar-track" role="img" aria-label="${pct.toFixed(0)} percent of budget used"><div class="bar-fill${over ? ' over' : ''}" style="width:${pct.toFixed(1)}%;background:${over ? '#b0485c' : color}"></div></div>`;
}

/** Goal progress ring (small). */
export function goalRing(saved, target, size = 76) {
  const pct = Math.min(1, saved / target);
  const r = (size - 10) / 2, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}" class="ring" role="img" aria-label="${Math.round(pct * 100)} percent saved">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e8e0d2" stroke-width="9"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#2f7d5b" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${(pct * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="ring-pct">${Math.round(pct * 100)}%</text>
  </svg>`;
}

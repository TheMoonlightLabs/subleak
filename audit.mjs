export function parseCSV(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cols[i] ?? ''; });
    return obj;
  });
}

export function auditCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return { mode: 'empty', leaks: [], monthlyTotal: 0, leakMonthly: 0, annualizedImpact: 0 };

  const isInvoice = 'invoice_id' in rows[0] || 'days_overdue' in rows[0];
  if (isInvoice) {
    const overdue = rows.filter((r) => (r.status || '').toLowerCase() !== 'paid' && Number(r.days_overdue || 0) > 0);
    const total = rows.reduce((s, r) => s + Number(r.amount_usd || 0), 0);
    const stuck = overdue.reduce((s, r) => s + Number(r.amount_usd || 0), 0);
    return { mode: 'invoices', total, stuck, overdueCount: overdue.length, leaks: overdue };
  }

  const byMerchant = {};
  for (const r of rows) {
    const m = r.merchant || 'Unknown';
    if (!byMerchant[m]) {
      byMerchant[m] = {
        merchant: m,
        category: r.category || 'other',
        amount: Number(r.amount_usd || 0),
        idle: Number(r.last_used_days_ago || 0),
        count: 0,
      };
    }
    byMerchant[m].count += 1;
  }
  const subs = Object.values(byMerchant);
  const byCat = {};
  for (const s of subs) byCat[s.category] = (byCat[s.category] || 0) + 1;

  const monthlyTotal = subs.reduce((a, s) => a + s.amount, 0);
  const leaks = subs.filter((s) => s.idle >= 30 || (byCat[s.category] > 1 && s.idle >= 14));
  const leakMonthly = leaks.reduce((a, s) => a + s.amount, 0);
  return { mode: 'subscriptions', monthlyTotal, leakMonthly, annualizedImpact: leakMonthly * 12, leaks };
}

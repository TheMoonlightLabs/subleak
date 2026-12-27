import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { auditCSV } from '../audit.mjs';

test('detects overlapping AI subscriptions & zombie renewals from sample-statements.csv', () => {
  const csv = fs.readFileSync(new URL('../sample-statements.csv', import.meta.url), 'utf8');
  const res = auditCSV(csv);
  assert.equal(res.mode, 'subscriptions');
  assert.equal(res.monthlyTotal, 112);
  assert.equal(res.leakMonthly, 72);
  assert.equal(res.annualizedImpact, 864);
  assert.equal(res.leaks.length, 4);
});

test('detects overdue unpaid invoices and ignores paid invoices', () => {
  const csv = [
    'invoice_id,client,amount_usd,days_overdue,status',
    'INV-1,Acme,1850,19,overdue',
    'INV-2,Northstar,2400,33,overdue',
    'INV-3,Vector,1200,0,paid',
  ].join('\n');
  const res = auditCSV(csv);
  assert.equal(res.mode, 'invoices');
  assert.equal(res.overdueCount, 2);
  assert.equal(res.stuck, 4250);
});

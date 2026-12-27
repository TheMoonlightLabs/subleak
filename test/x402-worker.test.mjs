import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../x402-worker.mjs';

const sampleCsv = fs.readFileSync(new URL('../sample-statements.csv', import.meta.url), 'utf8');

test('GET /health returns 200 OK', async () => {
  const res = await worker.fetch(new Request('https://subleak.example/health'), {});
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status || body.ok, body.status ? 'ok' : true);
});

test('GET /.well-known/x402 returns valid x402 payment discovery manifest', async () => {
  const res = await worker.fetch(new Request('https://subleak.example/.well-known/x402'), {});
  assert.equal(res.status, 200);
  const manifest = await res.json();
  assert.equal(manifest.x402Version, 1);
  assert.equal(manifest.scheme, 'exact');
  assert.equal(manifest.asset, 'USDC');
  assert.equal(manifest.priceUsd, '0.01');
  assert.equal(manifest.endpoint, '/v1/batch-audit');
  assert.ok(Array.isArray(manifest.accepts) && manifest.accepts.length >= 1);
});

test('POST /v1/batch-audit without payment returns HTTP 402 Payment Required', async () => {
  const req = new Request('https://subleak.example/v1/batch-audit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csvs: [{ name: 'entity-a.csv', content: sampleCsv }] }),
  });
  const res = await worker.fetch(req, {});
  assert.equal(res.status, 402);
  const body = await res.json();
  assert.ok(body.accepts || body.paymentRequirements || body.x402Version);
  assert.ok(res.headers.get('X-Payment-Required'));
});

test('POST /v1/batch-audit with valid X-PAYMENT executes multi-entity batch audit', async () => {
  const paymentPayload = Buffer.from(
    JSON.stringify({
      scheme: 'exact',
      network: 'base',
      asset: 'USDC',
      amount: '10000',
      signature: '0x1234567890abcdef1234567890abcdef',
    })
  ).toString('base64');

  const req = new Request('https://subleak.example/v1/batch-audit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-PAYMENT': paymentPayload,
    },
    body: JSON.stringify({
      csvs: [
        { name: 'entity-a.csv', content: sampleCsv },
        { name: 'entity-b.csv', content: sampleCsv },
      ],
    }),
  });
  const res = await worker.fetch(req, {});
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.entities?.length === 2 || body.results?.length === 2);
});

test('POST /v1/batch-audit with valid X-SubLeak-Pro-Key executes multi-entity batch audit', async () => {
  const req = new Request('https://subleak.example/v1/batch-audit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-SubLeak-Pro-Key': 'pro_test_key_12345',
    },
    body: JSON.stringify({
      csvs: [{ name: 'entity-a.csv', content: sampleCsv }],
    }),
  });
  const res = await worker.fetch(req, { SUBLEAK_PRO_KEYS: 'pro_test_key_12345' });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
});

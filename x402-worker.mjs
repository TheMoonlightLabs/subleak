import { auditCSV } from './audit.mjs';

export const DEFAULT_X402_CONFIG = Object.freeze({
  x402Version: 1,
  scheme: 'exact',
  network: 'base',
  asset: 'USDC',
  assetAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  decimals: 6,
  priceUsd: '0.01',
  maxAmountRequired: '10000',
  endpoint: '/v1/batch-audit',
  method: 'POST',
  payTo: '0x0000000000000000000000000000000000000000',
  maxTimeoutSeconds: 60,
});

export const MAX_CSVS_PER_BATCH = 25;
export const MAX_CSV_BYTES = 256 * 1024;
export const MAX_BODY_BYTES = 2 * 1024 * 1024;

const CORS_HEADERS = Object.freeze({
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-PAYMENT, Authorization, X-SubLeak-Pro-Key',
  'Access-Control-Expose-Headers': 'X-Payment-Required, X-Payment-Response',
});

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function getPaymentRequirement(env) {
  const network = env?.X402_NETWORK || DEFAULT_X402_CONFIG.network;
  const assetAddress = env?.X402_ASSET_ADDRESS || DEFAULT_X402_CONFIG.assetAddress;
  const payTo = env?.X402_PAY_TO || DEFAULT_X402_CONFIG.payTo;

  return {
    scheme: DEFAULT_X402_CONFIG.scheme,
    network,
    asset: DEFAULT_X402_CONFIG.asset,
    assetAddress,
    decimals: DEFAULT_X402_CONFIG.decimals,
    priceUsd: DEFAULT_X402_CONFIG.priceUsd,
    maxAmountRequired: DEFAULT_X402_CONFIG.maxAmountRequired,
    resource: DEFAULT_X402_CONFIG.endpoint,
    method: DEFAULT_X402_CONFIG.method,
    mimeType: 'application/json',
    payTo,
    maxTimeoutSeconds: DEFAULT_X402_CONFIG.maxTimeoutSeconds,
    description: 'SubLeak multi-entity batch CSV audit ($0.01 USDC per call, up to 25 CSVs)',
  };
}

export function buildX402Manifest(env) {
  const requirement = getPaymentRequirement(env);
  return {
    x402Version: DEFAULT_X402_CONFIG.x402Version,
    name: 'SubLeak x402 Batch Audit API',
    description: 'Zero-signup HTTP 402 pay-per-call multi-entity AI subscription & overdue-invoice CSV leak auditor.',
    scheme: requirement.scheme,
    network: requirement.network,
    asset: requirement.asset,
    assetAddress: requirement.assetAddress,
    decimals: requirement.decimals,
    priceUsd: requirement.priceUsd,
    maxAmountRequired: requirement.maxAmountRequired,
    endpoint: requirement.resource,
    method: requirement.method,
    payTo: requirement.payTo,
    pricingUrl: '/pricing.json',
    limits: {
      maxCsvsPerBatch: MAX_CSVS_PER_BATCH,
      maxCsvBytes: MAX_CSV_BYTES,
    },
    headers: {
      payment: ['X-PAYMENT', 'Authorization: x402 <payload>'],
      proSubscription: 'X-SubLeak-Pro-Key',
    },
    accepts: [requirement],
    proPlan: {
      name: 'SubLeak Pro',
      priceUsd: '9.00',
      interval: 'monthly',
      authHeader: 'X-SubLeak-Pro-Key',
      features: [
        'Multi-entity batch CSV leak audits',
        'Automated Slack & email renewal alerts',
        'Included Batch API access',
      ],
    },
  };
}

function constantTimeEqual(a, b) {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(String(a));
  const bBytes = encoder.encode(String(b));
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

function verifyProKey(proKey, env) {
  const rawKeys = env?.SUBLEAK_PRO_KEYS;
  if (!rawKeys || typeof rawKeys !== 'string') return false;
  const candidate = proKey.trim();
  if (!candidate) return false;

  const allowedKeys = rawKeys
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  let matched = false;
  for (const key of allowedKeys) {
    if (constantTimeEqual(candidate, key)) {
      matched = true;
    }
  }
  return matched;
}

function decodeBase64Utf8(input) {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function parsePaymentHeader(rawHeader) {
  const trimmed = String(rawHeader || '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  try {
    const decoded = decodeBase64Utf8(trimmed);
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function extractPaymentHeader(request) {
  const xPayment = request.headers.get('X-PAYMENT');
  if (xPayment && xPayment.trim()) {
    return xPayment.trim();
  }

  const auth = request.headers.get('Authorization');
  if (auth) {
    const match = auth.trim().match(/^x402\s+(.+)$/i);
    if (match && match[1].trim()) {
      return match[1].trim();
    }
  }

  return null;
}

async function verifyX402Payment(rawHeader, requirement, env) {
  const parsed = parsePaymentHeader(rawHeader);
  if (!parsed) {
    return { valid: false, reason: 'Payment header must be valid JSON or base64-encoded JSON.' };
  }

  if (parsed.scheme !== requirement.scheme) {
    return { valid: false, reason: `Unsupported payment scheme; expected "${requirement.scheme}".` };
  }

  if (parsed.network !== requirement.network) {
    return { valid: false, reason: `Unsupported network; expected "${requirement.network}".` };
  }

  const asset = parsed.asset ?? parsed.payload?.asset;
  if (asset !== undefined) {
    const assetStr = String(asset).toLowerCase();
    const validAsset =
      assetStr === requirement.asset.toLowerCase() ||
      assetStr === requirement.assetAddress.toLowerCase();
    if (!validAsset) {
      return { valid: false, reason: `Unsupported asset; expected ${requirement.asset}.` };
    }
  }

  const rawAmount =
    parsed.payload?.authorization?.value ??
    parsed.payload?.amount ??
    parsed.amount;

  if (rawAmount === undefined || rawAmount === null || !/^\d+$/.test(String(rawAmount))) {
    return {
      valid: false,
      reason: `Missing or non-integer atomic amount; required >= ${requirement.maxAmountRequired}.`,
    };
  }

  const amountBigInt = BigInt(String(rawAmount));
  const requiredBigInt = BigInt(requirement.maxAmountRequired);
  if (amountBigInt < requiredBigInt) {
    return {
      valid: false,
      reason: `Insufficient payment amount; required at least ${requirement.maxAmountRequired} atomic USDC ($${requirement.priceUsd}).`,
    };
  }

  const payTo = parsed.payload?.authorization?.to ?? parsed.payTo;
  if (payTo !== undefined && env?.X402_PAY_TO) {
    if (String(payTo).toLowerCase() !== String(requirement.payTo).toLowerCase()) {
      return { valid: false, reason: 'Payment recipient does not match configured payTo address.' };
    }
  }

  const proof =
    parsed.payload?.signature ??
    parsed.payload?.txHash ??
    parsed.signature ??
    parsed.txHash;

  if (typeof proof !== 'string' || proof.trim().length < 16) {
    return { valid: false, reason: 'Missing cryptographic payment signature or transaction hash.' };
  }

  const cleanProof = proof.trim();
  const validProofFormat = cleanProof.startsWith('0x')
    ? /^0x[0-9a-fA-F]{16,}$/.test(cleanProof)
    : /^[A-Za-z0-9+/=_-]{16,}$/.test(cleanProof);

  if (!validProofFormat) {
    return { valid: false, reason: 'Invalid payment signature or transaction hash format.' };
  }

  if (env?.X402_FACILITATOR_URL) {
    const facilitatorUrl = `${String(env.X402_FACILITATOR_URL).replace(/\/+$/, '')}/verify`;
    try {
      const resp = await fetch(facilitatorUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x402Version: DEFAULT_X402_CONFIG.x402Version,
          paymentHeader: rawHeader,
          paymentRequirements: requirement,
        }),
      });
      if (!resp.ok) {
        return { valid: false, reason: `Facilitator verification failed with HTTP ${resp.status}.` };
      }
      const data = await resp.json();
      if (!data?.isValid) {
        return { valid: false, reason: data?.invalidReason || 'Facilitator rejected payment proof.' };
      }
    } catch {
      return { valid: false, reason: 'Unable to reach configured x402 facilitator.' };
    }
  }

  return {
    valid: true,
    amountAtomic: amountBigInt.toString(),
    proof: cleanProof,
  };
}

function paymentRequiredResponse(requirement, error = 'payment_required', reason = null) {
  const message =
    reason ||
    `Payment required: $${requirement.priceUsd} ${requirement.asset} on ${requirement.network} via X-PAYMENT or Authorization: x402 header, or supply X-SubLeak-Pro-Key.`;

  return jsonResponse(
    {
      error,
      message,
      x402Version: DEFAULT_X402_CONFIG.x402Version,
      accepts: [requirement],
      proPlan: {
        name: 'SubLeak Pro',
        priceUsd: '9.00',
        interval: 'monthly',
        authHeader: 'X-SubLeak-Pro-Key',
      },
    },
    402,
    {
      'X-Payment-Required': JSON.stringify(requirement),
    }
  );
}

export function runBatchAudit(csvs) {
  const entities = [];

  let subscriptionEntities = 0;
  let invoiceEntities = 0;
  let emptyEntities = 0;

  let subscriptionMonthlyTotal = 0;
  let subscriptionLeakMonthly = 0;
  let subscriptionAnnualizedImpact = 0;
  let subscriptionLeakCount = 0;

  let invoiceTotal = 0;
  let invoiceStuckTotal = 0;
  let invoiceOverdueCount = 0;

  for (let i = 0; i < csvs.length; i += 1) {
    const item = csvs[i];
    const name = typeof item.name === 'string' && item.name.trim()
      ? item.name.trim()
      : `entity-${i + 1}`;
    const result = auditCSV(item.content);

    if (result.mode === 'subscriptions') {
      subscriptionEntities += 1;
      subscriptionMonthlyTotal += result.monthlyTotal;
      subscriptionLeakMonthly += result.leakMonthly;
      subscriptionAnnualizedImpact += result.annualizedImpact;
      subscriptionLeakCount += result.leaks.length;
    } else if (result.mode === 'invoices') {
      invoiceEntities += 1;
      invoiceTotal += result.total;
      invoiceStuckTotal += result.stuck;
      invoiceOverdueCount += result.overdueCount;
    } else {
      emptyEntities += 1;
    }

    entities.push({
      name,
      ...result,
    });
  }

  const summary = {
    entityCount: entities.length,
    subscriptionEntities,
    invoiceEntities,
    emptyEntities,
    subscriptionMonthlyTotal: round2(subscriptionMonthlyTotal),
    subscriptionLeakMonthly: round2(subscriptionLeakMonthly),
    subscriptionAnnualizedImpact: round2(subscriptionAnnualizedImpact),
    subscriptionLeakCount,
    invoiceTotal: round2(invoiceTotal),
    invoiceStuckTotal: round2(invoiceStuckTotal),
    invoiceOverdueCount,
    totalLeakCount: subscriptionLeakCount + invoiceOverdueCount,
    totalRecoverableUsd: round2(subscriptionAnnualizedImpact + invoiceStuckTotal),
  };

  return { summary, entities };
}

async function handleBatchAudit(request, env) {
  const requirement = getPaymentRequirement(env);
  const proKey = request.headers.get('X-SubLeak-Pro-Key');

  let billing;
  if (proKey !== null && proKey.trim() !== '') {
    if (!verifyProKey(proKey, env)) {
      return jsonResponse(
        {
          error: 'invalid_pro_key',
          message: 'Invalid or unrecognized X-SubLeak-Pro-Key.',
        },
        401
      );
    }
    billing = {
      method: 'pro',
      tier: 'SubLeak Pro',
      settled: true,
      priceUsd: '0.00',
    };
  } else {
    const paymentHeader = extractPaymentHeader(request);
    if (!paymentHeader) {
      return paymentRequiredResponse(requirement);
    }

    const verification = await verifyX402Payment(paymentHeader, requirement, env);
    if (!verification.valid) {
      return paymentRequiredResponse(requirement, 'invalid_payment', verification.reason);
    }

    billing = {
      method: 'x402',
      settled: true,
      scheme: requirement.scheme,
      network: requirement.network,
      asset: requirement.asset,
      priceUsd: requirement.priceUsd,
      amountAtomic: verification.amountAtomic,
    };
  }

  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse(
      { error: 'payload_too_large', message: `Request body exceeds ${MAX_BODY_BYTES} bytes.` },
      413
    );
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ error: 'invalid_body', message: 'Unable to read request body.' }, 400);
  }

  const encoder = new TextEncoder();
  if (encoder.encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse(
      { error: 'payload_too_large', message: `Request body exceeds ${MAX_BODY_BYTES} bytes.` },
      413
    );
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'invalid_json', message: 'Request body must be valid JSON.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.csvs) || payload.csvs.length === 0) {
    return jsonResponse(
      {
        error: 'invalid_payload',
        message: 'Expected JSON payload with non-empty array: { "csvs": [{ "name": "...", "content": "..." }] }.',
      },
      400
    );
  }

  if (payload.csvs.length > MAX_CSVS_PER_BATCH) {
    return jsonResponse(
      {
        error: 'batch_limit_exceeded',
        message: `Maximum ${MAX_CSVS_PER_BATCH} CSV files allowed per batch audit call.`,
      },
      400
    );
  }

  for (let i = 0; i < payload.csvs.length; i += 1) {
    const entry = payload.csvs[i];
    if (!entry || typeof entry !== 'object' || typeof entry.content !== 'string') {
      return jsonResponse(
        {
          error: 'invalid_csv_entry',
          message: `csvs[${i}] must be an object with a string "content" field.`,
        },
        400
      );
    }
    if (entry.name !== undefined && typeof entry.name !== 'string') {
      return jsonResponse(
        {
          error: 'invalid_csv_entry',
          message: `csvs[${i}].name must be a string when provided.`,
        },
        400
      );
    }
    if (encoder.encode(entry.content).length > MAX_CSV_BYTES) {
      return jsonResponse(
        {
          error: 'csv_too_large',
          message: `csvs[${i}] exceeds maximum allowed size of ${MAX_CSV_BYTES} bytes.`,
        },
        413
      );
    }
  }

  const { summary, entities } = runBatchAudit(payload.csvs);

  const responsePayload = {
    ok: true,
    billing,
    summary,
    entities,
  };

  let payloadSha256 = '';
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(JSON.stringify({ summary, entities }));
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    payloadSha256 = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  const deliveryReceipt = {
    ok: true,
    deliveredAt: new Date().toISOString(),
    entityCount: entities.length,
    payloadSha256,
  };
  responsePayload.deliveryReceipt = deliveryReceipt;

  const extraHeaders = {};
  if (billing.method === 'x402') {
    extraHeaders['X-Payment-Response'] = JSON.stringify({
      settled: true,
      scheme: billing.scheme,
      network: billing.network,
      asset: billing.asset,
      amountAtomic: billing.amountAtomic,
      deliveryReceipt,
    });
  }

  return jsonResponse(responsePayload, 200, extraHeaders);
}

export default {
  async fetch(request, env = {}) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/health') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET, OPTIONS' });
      }
      return jsonResponse({
        ok: true,
        service: 'subleak-x402-worker',
        endpoints: ['/health', '/.well-known/x402', '/v1/batch-audit'],
      });
    }

    if (pathname === '/.well-known/x402') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET, OPTIONS' });
      }
      return jsonResponse(buildX402Manifest(env));
    }

    if (pathname === '/v1/batch-audit') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'POST, OPTIONS' });
      }
      return handleBatchAudit(request, env);
    }

    return jsonResponse({ error: 'not_found', message: `No route for ${pathname}` }, 404);
  },
};

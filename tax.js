'use strict';

// Single-source-of-truth adapter delegating Canada 2026 GST/HST/PST/QST rates,
// tail-cent conservation splits, CRA $30,000 small-supplier threshold rules,
// and review-due metadata to calculator-kit + descriptor.
const CK = typeof CalculatorKit !== 'undefined'
  ? CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const DESCRIPTOR = typeof CalculatorDescriptor !== 'undefined'
  ? CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before tax.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const CA_PARAMS = DESCRIPTOR.params.ca2026;
const MAX_AMOUNT_CENTS_BIG = BigInt(CA_PARAMS.maxAmountCents);
const MAX_AMOUNT_CAD = Number(MAX_AMOUNT_CENTS_BIG) / 100;
const SMALL_SUPPLIER_THRESHOLD_CENTS = Number(CA_PARAMS.smallSupplierThresholdCents);
const SMALL_SUPPLIER_THRESHOLD = SMALL_SUPPLIER_THRESHOLD_CENTS / 100;
const NEAR_THRESHOLD_RATIO = Number(CA_PARAMS.nearThresholdCents) / SMALL_SUPPLIER_THRESHOLD_CENTS;

// Annual review is a maintenance checkpoint, not a statutory sunset (R130/R196).
const LAW_META = Object.freeze({
  region: DESCRIPTOR.LAW_META.region,
  taxYear: DESCRIPTOR.LAW_META.taxYear,
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function needsLawReview(now = new Date()) {
  if (!LAW_META.reviewDue) return false;
  return CK.checkLawReviewDue(DESCRIPTOR.LAW_META, now).due;
}

const PROVINCE_ORDER = Object.freeze([
  'AB', 'BC', 'MB', 'NB', 'NL', 'NT', 'NS', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT'
]);

const PROVINCES = Object.freeze(
  PROVINCE_ORDER.filter(code => Object.hasOwn(CA_PARAMS.provinces, code)).map(code => {
    const p = CA_PARAMS.provinces[code];
    return Object.freeze({
      code,
      en: p.en,
      fr: p.fr,
      regime: p.regime,
      gstBps: Number(p.gstBps),
      provBps: Number(p.provBps),
      hstBps: Number(p.hstBps),
      hstFedBps: Number(p.hstFedBps),
      hstProvBps: Number(p.hstProvBps),
      totalBps: Number(p.totalBps),
      provLabel: p.provLabel || '',
      ...(p.noteKey ? { noteKey: p.noteKey } : {})
    });
  })
);

const PROVINCE_MAP = Object.freeze(Object.fromEntries(PROVINCES.map(p => [p.code, p])));

function getProvince(code) {
  return PROVINCE_MAP[String(code || '').toUpperCase()] || PROVINCE_MAP.ON;
}

function formatRatePercent(bps) {
  const pct = bps / 1000;
  if (Number.isInteger(pct)) return pct + '%';
  return pct.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
}

function normalizeRawMoneyString(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    if (Object.is(raw, -0)) return '0';
    return String(raw);
  }
  if (typeof raw === 'bigint') return raw.toString();
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  return raw;
}

function parseAmountMinorStrict(raw, { allowEmptyAsZero = false } = {}) {
  const str = normalizeRawMoneyString(raw);
  if (str === null) {
    return { ok: false, status: 'invalid', reason: 'invalid-type', minor: null, value: null };
  }
  if (allowEmptyAsZero && str.trim() === '') {
    return { ok: true, status: 'ok', reason: null, minor: 0n, value: 0 };
  }
  const parsed = CK.parseStrictInputNumber(str, {
    digits: DESCRIPTOR.format.moneyDigits,
    decimal: DESCRIPTOR.format.decimal,
    group: DESCRIPTOR.format.group,
    allowGrouping: true,
    signed: false,
    min: 0n,
    max: MAX_AMOUNT_CENTS_BIG
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, minor: null, value: null };
  }
  const safeCents = CK.toSafeIntegerOrThrow(parsed.value);
  return {
    ok: true,
    status: 'ok',
    reason: null,
    minor: parsed.value,
    value: safeCents
  };
}

function formatCentsToDecimal(centsBigInt) {
  return CK.formatMinorToDecimalString(centsBigInt, DESCRIPTOR.format.moneyDigits, '.');
}

function calculateTaxStrict(provinceCode, rawAmount, direction = 'fwd', options = {}) {
  const prov = getProvince(provinceCode);
  const dir = direction === 'rev' ? 'rev' : 'fwd';
  const now = options.now instanceof Date ? options.now : new Date();
  const explicitDate = options.evaluationDate ?? DESCRIPTOR.LAW_META.effectiveFrom;
  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, explicitDate, now);

  if (dateCtx.status === 'notApplicable') {
    return {
      status: 'notApplicable',
      errorField: 'evaluationDate',
      reason: dateCtx.reason,
      actionsAllowed: false,
      dateCtx,
      snapshot: null,
      province: prov,
      direction: dir,
      inputCents: null,
      subtotalCents: null,
      gstCents: null,
      provTaxCents: null,
      hstCents: null,
      hstFedCents: null,
      hstProvCents: null,
      totalTaxCents: null,
      totalCents: null
    };
  }

  const parsedAmt = parseAmountMinorStrict(rawAmount);
  const evalRes = kitEngine.evaluate({
    province: prov.code,
    direction: dir,
    amount: parsedAmt.ok ? formatCentsToDecimal(parsedAmt.minor) : String(rawAmount ?? ''),
    q0Rev: '0.00',
    q1Rev: '0.00',
    q2Rev: '0.00',
    q3Rev: '0.00',
    isRideshare: false
  }, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });

  if (!parsedAmt.ok || !evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      status: !parsedAmt.ok ? parsedAmt.status : evalRes.status,
      errorField: !parsedAmt.ok ? 'amount' : evalRes.errorField,
      reason: !parsedAmt.ok ? parsedAmt.reason : evalRes.reason,
      actionsAllowed: false,
      dateCtx,
      snapshot: null,
      province: prov,
      direction: dir,
      inputCents: null,
      subtotalCents: null,
      gstCents: null,
      provTaxCents: null,
      hstCents: null,
      hstFedCents: null,
      hstProvCents: null,
      totalTaxCents: null,
      totalCents: null
    };
  }

  const out = evalRes.snapshot.outputs;
  return {
    status: 'ok',
    errorField: null,
    reason: null,
    actionsAllowed: true,
    dateCtx,
    snapshot: evalRes.snapshot,
    province: prov,
    direction: dir,
    inputCents: CK.toSafeIntegerOrThrow(out.inputCents),
    subtotalCents: CK.toSafeIntegerOrThrow(out.subtotalCents),
    gstCents: CK.toSafeIntegerOrThrow(out.gstCents),
    provTaxCents: CK.toSafeIntegerOrThrow(out.provTaxCents),
    hstCents: CK.toSafeIntegerOrThrow(out.hstCents),
    hstFedCents: CK.toSafeIntegerOrThrow(out.hstFedCents),
    hstProvCents: CK.toSafeIntegerOrThrow(out.hstProvCents),
    totalTaxCents: CK.toSafeIntegerOrThrow(out.totalTaxCents),
    totalCents: CK.toSafeIntegerOrThrow(out.totalCents)
  };
}

function calculateTax(provinceCode, amount, direction = 'fwd', options = {}) {
  return calculateTaxStrict(provinceCode, amount, direction, options);
}

function calculateAllProvinces(amount, direction = 'fwd', options = {}) {
  return PROVINCES.map(p => calculateTax(p.code, amount, direction, options));
}

function parseQuarterId(quarterId) {
  const m = /^(\d{4})-Q([1-4])$/.exec(String(quarterId || ''));
  if (!m) return { year: 2026, q: 4 };
  const year = Number(m[1]);
  if (year < 1900 || year > 9999) return { year: 2026, q: 4 };
  return { year, q: Number(m[2]) };
}

function shiftQuarter(year, q, delta) {
  const totalIndex = year * 4 + (q - 1) + delta;
  const nextYear = Math.floor(totalIndex / 4);
  const nextQ = ((totalIndex % 4) + 4) % 4 + 1;
  return { year: nextYear, q: nextQ, id: `${nextYear}-Q${nextQ}` };
}

function quarterSequence(latestQuarterId) {
  const { year, q } = parseQuarterId(latestQuarterId);
  return [-3, -2, -1, 0].map(offset => shiftQuarter(year, q, offset));
}

function currentCalendarQuarterId(date = new Date()) {
  const year = date.getFullYear();
  const q = Math.floor(date.getMonth() / 3) + 1;
  return `${year}-Q${q}`;
}

function quarterDateDeadlines(year, q) {
  const y = Number(year);
  const qNum = Number(q);
  if (!Number.isInteger(y) || y < 1900 || y > 9998 || !Number.isInteger(qNum) || qNum < 1 || qNum > 4) {
    throw new RangeError(`Invalid quarter for deadline calculation: ${year}-Q${q}`);
  }
  // End of trigger quarter -> last day of following month -> effective next day -> +29 days (strict Date.UTC)
  const endMonthIndex = qNum * 3 - 1; // 2=Mar, 5=Jun, 8=Sep, 11=Dec
  const followingMonthLastDay = new Date(Date.UTC(y, endMonthIndex + 2, 0));
  const effectiveDate = new Date(Date.UTC(
    followingMonthLastDay.getUTCFullYear(),
    followingMonthLastDay.getUTCMonth() + 1,
    1
  ));
  const registerByDate = new Date(effectiveDate.getTime() + 29 * 86400000);
  const fmtVerified = d => {
    const iso = d.toISOString().slice(0, 10);
    const check = CK.parseStrictIsoDate(iso);
    if (check.status !== 'ok') {
      throw new Error(`Invalid UTC deadline date derived: ${iso}`);
    }
    return check.value.iso;
  };
  return {
    ceaseSmallSupplierDate: fmtVerified(followingMonthLastDay),
    effectiveChargeDate: fmtVerified(effectiveDate),
    registerDeadlineDate: fmtVerified(registerByDate)
  };
}

function evaluateSmallSupplierStrict(quarters, options = {}) {
  const isRideshare = Boolean(options.isRideshare);
  const now = options.now instanceof Date ? options.now : new Date();
  const explicitDate = options.evaluationDate ?? DESCRIPTOR.LAW_META.effectiveFrom;
  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, explicitDate, now);

  if (dateCtx.status === 'notApplicable') {
    return {
      status: 'notApplicable',
      errorField: 'evaluationDate',
      reason: dateCtx.reason,
      actionsAllowed: false,
      dateCtx,
      snapshot: null,
      total: null,
      totalCents: null,
      remaining: null,
      remainingCents: null,
      overBy: null,
      overByCents: null,
      pctOfThreshold: null,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: null,
      deadlines: null
    };
  }

  const rawList = Array.isArray(quarters) ? quarters.slice(0, 4) : [];
  const normalized = [];
  const parsedRevs = [];

  for (let idx = 0; idx < 4; idx++) {
    const item = rawList[idx];
    const year = Number(item?.year) || 2026;
    const q = Number(item?.q) || (idx + 1);
    const rawRev = item && Object.hasOwn(item, 'revenue') ? item.revenue : '';
    const parsed = parseAmountMinorStrict(rawRev, { allowEmptyAsZero: true });
    parsedRevs.push(parsed);
    normalized.push({
      index: idx,
      id: item?.id || `${year}-Q${q}`,
      year,
      q,
      revenue: parsed.ok ? parsed.value / 100 : null,
      raw: rawRev
    });
  }

  const firstBadIdx = parsedRevs.findIndex(p => !p.ok);
  const evalInput = {
    province: 'ON',
    direction: 'fwd',
    amount: '0.00',
    q0Rev: parsedRevs[0].ok ? formatCentsToDecimal(parsedRevs[0].minor) : String(normalized[0].raw ?? ''),
    q1Rev: parsedRevs[1].ok ? formatCentsToDecimal(parsedRevs[1].minor) : String(normalized[1].raw ?? ''),
    q2Rev: parsedRevs[2].ok ? formatCentsToDecimal(parsedRevs[2].minor) : String(normalized[2].raw ?? ''),
    q3Rev: parsedRevs[3].ok ? formatCentsToDecimal(parsedRevs[3].minor) : String(normalized[3].raw ?? ''),
    isRideshare
  };

  const evalRes = kitEngine.evaluate(evalInput, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });

  if (firstBadIdx !== -1 || !evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      status: firstBadIdx !== -1 ? parsedRevs[firstBadIdx].status : evalRes.status,
      errorField: firstBadIdx !== -1 ? `q${firstBadIdx}` : evalRes.errorField,
      reason: firstBadIdx !== -1 ? parsedRevs[firstBadIdx].reason : evalRes.reason,
      actionsAllowed: false,
      dateCtx,
      snapshot: null,
      total: null,
      totalCents: null,
      remaining: null,
      remainingCents: null,
      overBy: null,
      overByCents: null,
      pctOfThreshold: null,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: null,
      deadlines: null
    };
  }

  const out = evalRes.snapshot.outputs;
  const totalCents = CK.toSafeIntegerOrThrow(out.trackerTotalCents);
  const remainingCents = CK.toSafeIntegerOrThrow(out.trackerRemainingCents);
  const overByCents = CK.toSafeIntegerOrThrow(out.trackerOverByCents);
  const pctTenths = CK.toSafeIntegerOrThrow(out.trackerPctTenths);
  const status = String(out.trackerStatus);
  const triggerIdx = CK.toSafeIntegerOrThrow(out.trackerTriggerIdx);
  const triggerQuarter = triggerIdx >= 0 && triggerIdx < 4 ? normalized[triggerIdx] : null;
  const deadlines = status === 'four-quarter-exceeded' && triggerQuarter
    ? quarterDateDeadlines(triggerQuarter.year, triggerQuarter.q)
    : null;

  return {
    status,
    errorField: null,
    reason: null,
    actionsAllowed: true,
    dateCtx,
    snapshot: evalRes.snapshot,
    total: totalCents / 100,
    totalCents,
    remaining: remainingCents / 100,
    remainingCents,
    overBy: overByCents / 100,
    overByCents,
    pctOfThreshold: pctTenths / 10,
    threshold: SMALL_SUPPLIER_THRESHOLD,
    triggerQuarter,
    deadlines
  };
}

function evaluateSmallSupplier(quarters, options = {}) {
  return evaluateSmallSupplierStrict(quarters, options);
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    needsLawReview,
    MAX_AMOUNT_CAD,
    PROVINCES,
    PROVINCE_MAP,
    SMALL_SUPPLIER_THRESHOLD,
    NEAR_THRESHOLD_RATIO,
    getProvince,
    formatRatePercent,
    parseAmountMinorStrict,
    calculateTax,
    calculateTaxStrict,
    calculateAllProvinces,
    parseQuarterId,
    quarterSequence,
    currentCalendarQuarterId,
    quarterDateDeadlines,
    evaluateSmallSupplier,
    evaluateSmallSupplierStrict
  };
}

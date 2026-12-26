'use strict';

// 2026 Canadian federal & provincial/territorial sales tax rates (in basis points where 1000 = 1%).
// Nova Scotia reduced its HST from 15% to 14% effective April 1, 2025.
// Quebec QST (9.975%) is calculated on the pre-tax price independently of federal GST (5%).
const PROVINCES = Object.freeze([
  { code: 'AB', en: 'Alberta', fr: 'Alberta', regime: 'GST', gstBps: 5000, provBps: 0, hstBps: 0, totalBps: 5000, provLabel: '' },
  { code: 'BC', en: 'British Columbia', fr: 'Colombie-Britannique', regime: 'GST+PST', gstBps: 5000, provBps: 7000, hstBps: 0, totalBps: 12000, provLabel: 'PST' },
  { code: 'MB', en: 'Manitoba', fr: 'Manitoba', regime: 'GST+RST', gstBps: 5000, provBps: 7000, hstBps: 0, totalBps: 12000, provLabel: 'PST/RST' },
  { code: 'NB', en: 'New Brunswick', fr: 'Nouveau-Brunswick', regime: 'HST', gstBps: 0, provBps: 0, hstBps: 15000, hstFedBps: 5000, hstProvBps: 10000, totalBps: 15000, provLabel: 'HST' },
  { code: 'NL', en: 'Newfoundland & Labrador', fr: 'Terre-Neuve-et-Labrador', regime: 'HST', gstBps: 0, provBps: 0, hstBps: 15000, hstFedBps: 5000, hstProvBps: 10000, totalBps: 15000, provLabel: 'HST' },
  { code: 'NT', en: 'Northwest Territories', fr: 'Territoires du Nord-Ouest', regime: 'GST', gstBps: 5000, provBps: 0, hstBps: 0, totalBps: 5000, provLabel: '' },
  { code: 'NS', en: 'Nova Scotia', fr: 'Nouvelle-Écosse', regime: 'HST', gstBps: 0, provBps: 0, hstBps: 14000, hstFedBps: 5000, hstProvBps: 9000, totalBps: 14000, provLabel: 'HST', noteKey: 'nsNote' },
  { code: 'NU', en: 'Nunavut', fr: 'Nunavut', regime: 'GST', gstBps: 5000, provBps: 0, hstBps: 0, totalBps: 5000, provLabel: '' },
  { code: 'ON', en: 'Ontario', fr: 'Ontario', regime: 'HST', gstBps: 0, provBps: 0, hstBps: 13000, hstFedBps: 5000, hstProvBps: 8000, totalBps: 13000, provLabel: 'HST' },
  { code: 'PE', en: 'Prince Edward Island', fr: 'Île-du-Prince-Édouard', regime: 'HST', gstBps: 0, provBps: 0, hstBps: 15000, hstFedBps: 5000, hstProvBps: 10000, totalBps: 15000, provLabel: 'HST' },
  { code: 'QC', en: 'Quebec', fr: 'Québec', regime: 'GST+QST', gstBps: 5000, provBps: 9975, hstBps: 0, totalBps: 14975, provLabel: 'QST' },
  { code: 'SK', en: 'Saskatchewan', fr: 'Saskatchewan', regime: 'GST+PST', gstBps: 5000, provBps: 6000, hstBps: 0, totalBps: 11000, provLabel: 'PST' },
  { code: 'YT', en: 'Yukon', fr: 'Yukon', regime: 'GST', gstBps: 5000, provBps: 0, hstBps: 0, totalBps: 5000, provLabel: '' }
]);

const PROVINCE_MAP = Object.freeze(Object.fromEntries(PROVINCES.map(p => [p.code, p])));
const SMALL_SUPPLIER_THRESHOLD = 30000;
const NEAR_THRESHOLD_RATIO = 0.8;

function getProvince(code) {
  return PROVINCE_MAP[String(code || '').toUpperCase()] || PROVINCE_MAP.ON;
}

function formatRatePercent(bps) {
  const pct = bps / 1000;
  if (Number.isInteger(pct)) return pct + '%';
  return pct.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
}

function toCents(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(n, 999999999.99) * 100);
}

function calculateTax(provinceCode, amount, direction = 'fwd') {
  const prov = getProvince(provinceCode);
  const inputCents = toCents(amount);
  const dir = direction === 'rev' ? 'rev' : 'fwd';

  let subtotalCents = 0;
  let gstCents = 0;
  let provTaxCents = 0;
  let hstCents = 0;
  let hstFedCents = 0;
  let hstProvCents = 0;
  let totalTaxCents = 0;
  let totalCents = 0;

  if (dir === 'fwd') {
    subtotalCents = inputCents;
    if (prov.regime === 'HST') {
      hstCents = Math.round((subtotalCents * prov.hstBps) / 100000);
      hstFedCents = Math.round((subtotalCents * prov.hstFedBps) / 100000);
      hstProvCents = hstCents - hstFedCents;
      totalTaxCents = hstCents;
    } else if (prov.provBps > 0) {
      gstCents = Math.round((subtotalCents * prov.gstBps) / 100000);
      provTaxCents = Math.round((subtotalCents * prov.provBps) / 100000);
      totalTaxCents = gstCents + provTaxCents;
    } else {
      gstCents = Math.round((subtotalCents * prov.gstBps) / 100000);
      totalTaxCents = gstCents;
    }
    totalCents = subtotalCents + totalTaxCents;
  } else {
    totalCents = inputCents;
    subtotalCents = Math.round((totalCents * 100000) / (100000 + prov.totalBps));
    totalTaxCents = totalCents - subtotalCents;
    if (prov.regime === 'HST') {
      hstCents = totalTaxCents;
      hstFedCents = Math.round((hstCents * prov.hstFedBps) / prov.totalBps);
      hstProvCents = hstCents - hstFedCents;
    } else if (prov.provBps > 0) {
      gstCents = Math.round((totalTaxCents * prov.gstBps) / prov.totalBps);
      provTaxCents = totalTaxCents - gstCents;
    } else {
      gstCents = totalTaxCents;
    }
  }

  return {
    province: prov,
    direction: dir,
    inputCents,
    subtotalCents,
    gstCents,
    provTaxCents,
    hstCents,
    hstFedCents,
    hstProvCents,
    totalTaxCents,
    totalCents
  };
}

function calculateAllProvinces(amount, direction = 'fwd') {
  return PROVINCES.map(p => calculateTax(p.code, amount, direction));
}

function parseQuarterId(quarterId) {
  const m = /^(\d{4})-Q([1-4])$/.exec(String(quarterId || ''));
  if (!m) return { year: 2026, q: 4 };
  return { year: Number(m[1]), q: Number(m[2]) };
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
  // End of trigger quarter -> end of following month -> effective next day -> +29 days
  const endMonthIndex = q * 3 - 1; // 2=Mar, 5=Jun, 8=Sep, 11=Dec
  const followingMonthLastDay = new Date(Date.UTC(year, endMonthIndex + 2, 0));
  const effectiveDate = new Date(Date.UTC(
    followingMonthLastDay.getUTCFullYear(),
    followingMonthLastDay.getUTCMonth() + 1,
    1
  ));
  const registerByDate = new Date(effectiveDate.getTime() + 29 * 86400000);
  const fmt = d => d.toISOString().slice(0, 10);
  return {
    ceaseSmallSupplierDate: fmt(followingMonthLastDay),
    effectiveChargeDate: fmt(effectiveDate),
    registerDeadlineDate: fmt(registerByDate)
  };
}

function evaluateSmallSupplier(quarters, options = {}) {
  const isRideshare = Boolean(options.isRideshare);
  const normalized = (Array.isArray(quarters) ? quarters : []).slice(0, 4).map((item, idx) => {
    const rev = Number(item?.revenue);
    const safeRev = Number.isFinite(rev) && rev >= 0 ? Math.round(Math.min(rev, 999999999.99) * 100) / 100 : 0;
    const year = Number(item?.year) || 2026;
    const q = Number(item?.q) || (idx + 1);
    return {
      index: idx,
      id: item?.id || `${year}-Q${q}`,
      year,
      q,
      revenue: safeRev
    };
  });
  while (normalized.length < 4) {
    const idx = normalized.length;
    normalized.push({ index: idx, id: `Q${idx + 1}`, year: 2026, q: idx + 1, revenue: 0 });
  }

  const total = Math.round(normalized.reduce((acc, q) => acc + q.revenue, 0) * 100) / 100;
  const remaining = Math.max(0, Math.round((SMALL_SUPPLIER_THRESHOLD - total) * 100) / 100);
  const overBy = Math.max(0, Math.round((total - SMALL_SUPPLIER_THRESHOLD) * 100) / 100);
  const pctOfThreshold = Math.round((total / SMALL_SUPPLIER_THRESHOLD) * 1000) / 10;

  if (isRideshare) {
    return {
      status: 'rideshare-required',
      total,
      remaining,
      overBy,
      pctOfThreshold,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: null,
      deadlines: null
    };
  }

  const singleExceedQuarter = normalized.find(item => item.revenue > SMALL_SUPPLIER_THRESHOLD) || null;
  if (singleExceedQuarter) {
    return {
      status: 'single-quarter-exceeded',
      total,
      remaining: 0,
      overBy,
      pctOfThreshold,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: singleExceedQuarter,
      deadlines: null
    };
  }

  if (total > SMALL_SUPPLIER_THRESHOLD) {
    let cumulative = 0;
    let trigger = normalized[3];
    for (const item of normalized) {
      cumulative += item.revenue;
      if (cumulative > SMALL_SUPPLIER_THRESHOLD) {
        trigger = item;
        break;
      }
    }
    return {
      status: 'four-quarter-exceeded',
      total,
      remaining: 0,
      overBy,
      pctOfThreshold,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: trigger,
      deadlines: quarterDateDeadlines(trigger.year, trigger.q)
    };
  }

  if (total >= SMALL_SUPPLIER_THRESHOLD * NEAR_THRESHOLD_RATIO) {
    return {
      status: 'near-threshold',
      total,
      remaining,
      overBy: 0,
      pctOfThreshold,
      threshold: SMALL_SUPPLIER_THRESHOLD,
      triggerQuarter: null,
      deadlines: null
    };
  }

  return {
    status: 'small-supplier',
    total,
    remaining,
    overBy: 0,
    pctOfThreshold,
    threshold: SMALL_SUPPLIER_THRESHOLD,
    triggerQuarter: null,
    deadlines: null
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    PROVINCES,
    PROVINCE_MAP,
    SMALL_SUPPLIER_THRESHOLD,
    getProvince,
    formatRatePercent,
    calculateTax,
    calculateAllProvinces,
    parseQuarterId,
    quarterSequence,
    currentCalendarQuarterId,
    quarterDateDeadlines,
    evaluateSmallSupplier
  };
}

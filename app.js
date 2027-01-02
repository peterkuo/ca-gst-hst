'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'ca-gst-hst.language';
const legacyStateKey = 'ca-gst-hst.state.v1';
const STATE_SCHEMA_VERSION = 2;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastUndo = el('toastUndo');
const storageBanner = el('storageBanner');
const storageBannerMsg = el('storageBannerMsg');
const recoverStorageBtn = el('recoverStorageBtn');
const copyFallbackBox = el('copyFallbackBox');
const copyFallbackArea = el('copyFallbackArea');
const closeCopyFallbackBtn = el('closeCopyFallbackBtn');
const resultCard = el('resultCard');
const amountError = el('amountError');
const trackerError = el('trackerError');

let toastTimer = 0;
let pendingUndo = null;
let currentLang = 'en';
let lastTaxEval = null;
let lastTrackerEval = null;
let storageBannerMode = null;
let inspectedOrphanLockRaw = null;
let persistSeq = 0;

function defaultState() {
  const qNow = currentCalendarQuarterId();
  return {
    schemaVersion: STATE_SCHEMA_VERSION,
    tab: 'calc',
    province: 'ON',
    direction: 'fwd',
    amount: '100',
    latestQuarter: qNow,
    quarters: { [qNow]: '' },
    isRideshare: false
  };
}

function isValidQuarterMap(qMap) {
  if (!qMap || typeof qMap !== 'object' || Array.isArray(qMap)) return false;
  for (const [k, v] of Object.entries(qMap)) {
    if (!/^\d{4}-Q[1-4]$/.test(k)) return false;
    if (typeof v !== 'string') return false;
    if (v !== '' && !parseAmountMinorStrict(v, { allowEmptyAsZero: true }).ok) return false;
  }
  return true;
}

function isValidV2State(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  if (s.schemaVersion !== STATE_SCHEMA_VERSION) return false;
  if (s.tab !== 'calc' && s.tab !== 'tracker') return false;
  if (typeof s.province !== 'string' || !PROVINCE_MAP[s.province]) return false;
  if (s.direction !== 'fwd' && s.direction !== 'rev') return false;
  if (typeof s.amount !== 'string') return false;
  if (s.amount !== '' && !parseAmountMinorStrict(s.amount).ok) return false;
  if (typeof s.latestQuarter !== 'string' || !/^\d{4}-Q[1-4]$/.test(s.latestQuarter)) return false;
  if (!isValidQuarterMap(s.quarters)) return false;
  if (typeof s.isRideshare !== 'boolean') return false;
  return true;
}

function normalizeLegacyOrV2(rawObj) {
  const base = defaultState();
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return null;
  if (rawObj.tab === 'tracker') base.tab = 'tracker';
  if (typeof rawObj.province === 'string' && PROVINCE_MAP[rawObj.province.toUpperCase()]) {
    base.province = rawObj.province.toUpperCase();
  }
  if (rawObj.direction === 'rev') base.direction = 'rev';
  if (typeof rawObj.amount === 'string') {
    if (rawObj.amount === '' || parseAmountMinorStrict(rawObj.amount).ok) {
      base.amount = rawObj.amount;
    } else {
      return null;
    }
  }
  if (typeof rawObj.latestQuarter === 'string' && /^\d{4}-Q[1-4]$/.test(rawObj.latestQuarter)) {
    base.latestQuarter = rawObj.latestQuarter;
  }
  if (rawObj.quarters && typeof rawObj.quarters === 'object' && !Array.isArray(rawObj.quarters)) {
    const cleaned = {};
    for (const [k, v] of Object.entries(rawObj.quarters)) {
      if (!/^\d{4}-Q[1-4]$/.test(k)) continue;
      const str = typeof v === 'number' && Number.isFinite(v) ? String(v) : (typeof v === 'string' ? v : null);
      if (str === null) return null;
      if (str !== '' && !parseAmountMinorStrict(str, { allowEmptyAsZero: true }).ok) return null;
      cleaned[k] = str;
    }
    base.quarters = cleaned;
  }
  base.isRideshare = Boolean(rawObj.isRideshare);
  return base;
}

const storageCtrl = CalculatorKit.createRevisionSafeStorage({
  appId: 'ca-gst-hst',
  legacyKey: legacyStateKey,
  v2Key: 'ca-gst-hst.state.v2',
  targetSchemaVersion: STATE_SCHEMA_VERSION,
  defaultState: defaultState(),
  validateV2: isValidV2State,
  transformV1ToV2: normalizeLegacyOrV2,
  projectV2ToV1(v2) {
    if (!isValidV2State(v2)) return { lossless: false, v1State: null };
    return {
      lossless: true,
      v1State: {
        schemaVersion: 1,
        tab: v2.tab,
        province: v2.province,
        direction: v2.direction,
        amount: v2.amount,
        latestQuarter: v2.latestQuarter,
        quarters: { ...v2.quarters },
        isRideshare: Boolean(v2.isRideshare)
      }
    };
  }
});

function applyHashOverrides(baseState) {
  const next = { ...baseState, quarters: { ...baseState.quarters } };
  if (location.hash && location.hash.length > 1) {
    const hashParams = new URLSearchParams(location.hash.slice(1));
    const prov = (hashParams.get('prov') || '').toUpperCase();
    if (PROVINCE_MAP[prov]) next.province = prov;
    const dir = hashParams.get('dir');
    if (dir === 'fwd' || dir === 'rev') next.direction = dir;
    const amt = hashParams.get('amt');
    if (amt !== null && parseAmountMinorStrict(amt).ok) next.amount = amt;
    const tab = hashParams.get('tab');
    if (tab === 'calc' || tab === 'tracker') next.tab = tab;
  }
  return next;
}

const initialLoad = storageCtrl.load();
storageBannerMode = initialLoad.needsRecovery ? initialLoad.status : null;
let state = applyHashOverrides(initialLoad.state);
// Keep raw drafts separate from persisted valid state so toggling province/dir/tab never resurrects stale results.
let rawAmount = state.amount;
let rawQuarters = { ...state.quarters };

function hideToast() {
  clearTimeout(toastTimer);
  pendingUndo = null;
  if (toastUndo) toastUndo.hidden = true;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, durationMs = 1800, undoFn = null) {
  if (!toast || !toastMsg) return;
  clearTimeout(toastTimer);
  pendingUndo = typeof undoFn === 'function' ? undoFn : null;
  toastMsg.textContent = String(message ?? '');
  if (toastUndo) toastUndo.hidden = !pendingUndo;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

if (toastUndo) {
  toastUndo.onclick = () => {
    const fn = pendingUndo;
    hideToast();
    if (fn) fn();
  };
}

function showErrorFallback() {
  const banner = el('errorFallback');
  if (banner) banner.hidden = false;
}

window.addEventListener('error', showErrorFallback);
window.addEventListener('unhandledrejection', showErrorFallback);

function syncStorageBannerUi() {
  if (!storageBanner) return;
  const t = messages[currentLang];
  if (!storageBannerMode) {
    storageBanner.hidden = true;
    return;
  }
  storageBanner.hidden = false;
  if (storageBannerMode === 'orphan-lock-confirm') {
    if (storageBannerMsg) storageBannerMsg.textContent = t.orphanLockConfirmMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.orphanLockConfirmBtn;
    }
    return;
  }
  const isConflict =
    storageBannerMode === 'external-tab-conflict' ||
    storageBannerMode === 'external-tab-cleared' ||
    storageBannerMode === 'concurrent-write-locked';
  if (isConflict) {
    if (storageBannerMsg) storageBannerMsg.textContent = t.storageConflictMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.storageReloadBtn;
    }
  } else if (storageBannerMode === 'unsupported-future-schema-preserved') {
    if (storageBannerMsg) storageBannerMsg.textContent = t.storageRecoveryMsg;
    if (recoverStorageBtn) recoverStorageBtn.hidden = true;
  } else {
    if (storageBannerMsg) storageBannerMsg.textContent = t.storageRecoveryMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.storageRecoverBtn;
    }
  }
}

function syncLoadedState(loadedState) {
  state = { ...loadedState, quarters: { ...loadedState.quarters } };
  rawAmount = state.amount;
  rawQuarters = { ...state.quarters };
  el('amount').value = rawAmount;
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
}

if (recoverStorageBtn) {
  recoverStorageBtn.onclick = async () => {
    if (storageBannerMode === 'concurrent-write-locked') {
      if (storageCtrl.hasWebLocks()) {
        const unlocked = await storageCtrl.unlockOrphanLockAsync();
        storageBannerMode = unlocked.needsRecovery ? unlocked.status : null;
        syncLoadedState(unlocked.state);
      } else {
        const reloaded = storageCtrl.reloadFromExternal();
        syncLoadedState(reloaded.state);
        const remainingLock = storageCtrl.inspectLockRaw();
        if (remainingLock !== null) {
          inspectedOrphanLockRaw = remainingLock;
          storageBannerMode = 'orphan-lock-confirm';
        } else {
          inspectedOrphanLockRaw = null;
          storageBannerMode = reloaded.needsRecovery ? reloaded.status : null;
        }
      }
      syncStorageBannerUi();
      translate();
      return;
    }
    if (storageBannerMode === 'orphan-lock-confirm') {
      const unlocked = await storageCtrl.unlockOrphanLockAsync({
        inspectedLockRaw: inspectedOrphanLockRaw,
        confirmedOtherTabsClosed: true
      });
      inspectedOrphanLockRaw = null;
      if (!unlocked.unlocked) {
        storageBannerMode = 'concurrent-write-locked';
        syncStorageBannerUi();
        return;
      }
      storageBannerMode = unlocked.needsRecovery ? unlocked.status : null;
      syncLoadedState(unlocked.state);
      syncStorageBannerUi();
      translate();
      return;
    }
    if (storageBannerMode === 'external-tab-conflict' || storageBannerMode === 'external-tab-cleared') {
      const reloaded = storageCtrl.reloadFromExternal();
      storageBannerMode = reloaded.needsRecovery ? reloaded.status : null;
      syncLoadedState(reloaded.state);
      syncStorageBannerUi();
      translate();
      return;
    }
    const rec = await storageCtrl.recoverToDefaultsAsync({ allowOverwriteFutureSchema: false });
    if (rec.reason === 'external-tab-recovered' && rec.externalState) {
      storageBannerMode = null;
      syncLoadedState(rec.externalState);
      syncStorageBannerUi();
      translate();
      return;
    }
    if (!rec.recovered) {
      storageBannerMode = rec.reason;
      syncStorageBannerUi();
      return;
    }
    storageBannerMode = null;
    syncLoadedState(rec.state);
    syncStorageBannerUi();
    if (rec.mirrorSaved === false) {
      showToast(messages[currentLang].mirrorSyncWarn, 3200);
    }
    translate();
  };
}

el('errorReset').onclick = async () => {
  await storageCtrl.recoverToDefaultsAsync({ allowOverwriteFutureSchema: false });
  try { localStorage.removeItem(legacyStateKey); } catch {}
  syncLoadedState(defaultState());
  const banner = el('errorFallback');
  if (banner) banner.hidden = true;
  translate();
};

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function persistState() {
  const seq = ++persistSeq;
  return storageCtrl.saveAsync({
    ...state,
    schemaVersion: STATE_SCHEMA_VERSION,
    quarters: { ...state.quarters }
  }).then(res => {
    if (seq !== persistSeq) return res;
    if (!res.saved && res.conflict) {
      storageBannerMode = res.reason;
      syncStorageBannerUi();
    } else if (res.saved) {
      if (
        storageBannerMode === 'external-tab-conflict' ||
        storageBannerMode === 'external-tab-cleared' ||
        storageBannerMode === 'concurrent-write-locked'
      ) {
        storageBannerMode = null;
        syncStorageBannerUi();
      }
      if (res.mirrorSaved === false) {
        showToast(messages[currentLang].mirrorSyncWarn, 3200);
      }
    }
    return res;
  });
}

function hasActiveWork() {
  const amtChanged = rawAmount !== '' && rawAmount !== '100';
  const trackerChanged = Object.values(rawQuarters).some(v => {
    const p = parseAmountMinorStrict(v, { allowEmptyAsZero: true });
    return p.ok && p.value > 0;
  }) || state.isRideshare;
  return amtChanged || trackerChanged;
}

function formatMoneyFromCents(cents) {
  const val = cents / 100;
  const locale = currentLang === 'fr' ? 'fr-CA' : 'en-CA';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'CAD',
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  } catch {
    return '$' + val.toFixed(2);
  }
}

function formatMoney(amount) {
  return formatMoneyFromCents(Math.round(amount * 100));
}

function tpl(str, vars) {
  let out = String(str || '');
  for (const [k, v] of Object.entries(vars || {})) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

function formatQuarterDisplay(qItem, t) {
  const monthsKey = 'q' + qItem.q + 'Months';
  return `${qItem.year} Q${qItem.q} (${t[monthsKey] || ''})`;
}

function formatIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const locale = currentLang === 'fr' ? 'fr-CA' : 'en-CA';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    }).format(dt);
  } catch {
    return iso;
  }
}

function updateLawNotice() {
  const banner = el('lawWarning');
  const due = needsLawReview();
  if (banner) {
    banner.hidden = !due;
    banner.textContent = messages[currentLang].lawReviewDue;
  }
  const sourceLabel = `${LAW_META.taxYear} · CRA / Revenu Québec (≤ ${LAW_META.reviewDue})`;
  for (const node of document.querySelectorAll('.law-source')) {
    node.textContent = sourceLabel;
    node.title = LAW_META.officialUrl;
  }
}

document.addEventListener('visibilitychange', updateLawNotice);
window.addEventListener('pageshow', updateLawNotice);

function populateSelectors() {
  const t = messages[currentLang];
  const prevProv = state.province;
  const provSel = el('province');
  provSel.replaceChildren();
  for (const p of PROVINCES) {
    const label = `${p[currentLang] || p.en} (${p.code}) — ${formatRatePercent(p.totalBps)} ${p.regime}`;
    provSel.add(new Option(label, p.code));
  }
  provSel.value = prevProv;

  const qSel = el('latestQuarter');
  const currentQ = currentCalendarQuarterId();
  const base = parseQuarterId(currentQ);
  const quarterOptions = [];
  for (let offset = 2; offset >= -12; offset--) {
    const totalIdx = base.year * 4 + (base.q - 1) + offset;
    const yr = Math.floor(totalIdx / 4);
    const q = ((totalIdx % 4) + 4) % 4 + 1;
    quarterOptions.push({ year: yr, q, id: `${yr}-Q${q}` });
  }
  qSel.replaceChildren();
  for (const item of quarterOptions) {
    qSel.add(new Option(formatQuarterDisplay(item, t), item.id));
  }
  if (!quarterOptions.some(o => o.id === state.latestQuarter)) {
    state.latestQuarter = currentQ;
  }
  qSel.value = state.latestQuarter;
}

function makeBreakdownRow(label, valueText, subText = '') {
  const row = document.createElement('div');
  row.className = 'bk-row';
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.dir = 'ltr';
  dd.textContent = valueText;
  row.append(dt, dd);
  if (!subText) return [row];
  const sub = document.createElement('div');
  sub.className = 'bk-sub';
  sub.textContent = subText;
  return [row, sub];
}

function setCalcRetractedUi(retracted, errorText = '') {
  const amtInput = el('amount');
  if (amtInput) amtInput.setAttribute('aria-invalid', String(retracted));
  if (amountError) {
    amountError.hidden = !retracted;
    if (retracted && errorText) amountError.textContent = errorText;
  }
  if (resultCard) {
    resultCard.hidden = retracted;
    resultCard.classList.toggle('pending-input', retracted);
  }
  const compareCard = el('compareDetails');
  if (compareCard) {
    compareCard.hidden = retracted;
    compareCard.classList.toggle('pending-input', retracted);
  }
  for (const id of ['copySummary', 'exportCsvBtn', 'shareLink']) {
    const btn = el(id);
    if (btn) btn.disabled = retracted;
  }
  if (retracted) {
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  }
}

function renderCalculator() {
  const t = messages[currentLang];
  el('dirFwd').setAttribute('aria-pressed', String(state.direction === 'fwd'));
  el('dirRev').setAttribute('aria-pressed', String(state.direction === 'rev'));
  for (const chip of document.querySelectorAll('.prov-chip')) {
    chip.classList.toggle('active', chip.dataset.prov === state.province);
  }
  el('colResultHeader').textContent = state.direction === 'fwd' ? t.colResult : t.colResultRev;

  const dateCtx = CalculatorKit.resolveUiEvaluationDate(CalculatorDescriptor, undefined, new Date());
  const res = calculateTaxStrict(state.province, rawAmount, state.direction, {
    evaluationDate: dateCtx.evaluationDate
  });

  if (!res.actionsAllowed || !res.snapshot) {
    lastTaxEval = null;
    const msg = res.status === 'notApplicable' ? t.dateNotApplicableHint : t.amountInvalidHint;
    setCalcRetractedUi(true, msg);
    return;
  }

  lastTaxEval = res;
  setCalcRetractedUi(false);

  const p = res.province;
  el('primaryResultLabel').textContent = state.direction === 'fwd' ? t.primaryResultFwd : t.primaryResultRev;
  el('primaryResultValue').textContent = formatMoneyFromCents(
    state.direction === 'fwd' ? res.totalCents : res.subtotalCents
  );

  el('valSubtotal').textContent = formatMoneyFromCents(res.subtotalCents);
  const taxRows = el('taxRows');
  taxRows.replaceChildren();

  if (p.regime === 'HST') {
    const split = tpl(t.hstSplit, {
      fedRate: formatRatePercent(p.hstFedBps),
      fedAmt: formatMoneyFromCents(res.hstFedCents),
      provRate: formatRatePercent(p.hstProvBps),
      provAmt: formatMoneyFromCents(res.hstProvCents)
    });
    taxRows.append(...makeBreakdownRow(
      tpl(t.hstLabel, { rate: formatRatePercent(p.hstBps) }),
      formatMoneyFromCents(res.hstCents),
      split
    ));
  } else if (p.provBps > 0) {
    taxRows.append(...makeBreakdownRow(
      tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) }),
      formatMoneyFromCents(res.gstCents)
    ));
    taxRows.append(...makeBreakdownRow(
      tpl(t.provTaxLabel, { label: p.provLabel, rate: formatRatePercent(p.provBps) }),
      formatMoneyFromCents(res.provTaxCents)
    ));
  } else {
    taxRows.append(...makeBreakdownRow(
      tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) }),
      formatMoneyFromCents(res.gstCents)
    ));
  }

  el('labelTotalTax').textContent = tpl(t.totalTaxLabel, { rate: formatRatePercent(p.totalBps) });
  el('valTotalTax').textContent = formatMoneyFromCents(res.totalTaxCents);
  el('valGrandTotal').textContent = formatMoneyFromCents(res.totalCents);

  const note = el('provinceNote');
  if (p.code === 'NS') {
    note.textContent = t.nsNote;
    note.hidden = false;
  } else if (p.code === 'QC') {
    note.textContent = t.qcNote;
    note.hidden = false;
  } else {
    note.hidden = true;
  }

  el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · ${res.snapshot.evaluationDate}`;
  const rateText = formatRatePercent(p.totalBps);
  el('traceFormulaVal').textContent = state.direction === 'fwd'
    ? (p.regime === 'HST'
      ? `HST = round(sub × ${rateText}); prov = HST − fed`
      : p.provBps > 0
        ? `GST = round(sub × ${formatRatePercent(p.gstBps)}); ${p.provLabel} = round(sub × ${formatRatePercent(p.provBps)})`
        : `GST = round(sub × ${rateText})`)
    : `sub = round(total × 100 / ${100 + p.totalBps / 1000}); tax = total − sub`;

  renderCompareTable(rawAmount, dateCtx.evaluationDate);
}

function renderCompareTable(rawAmt, evaluationDate) {
  const rows = calculateAllProvinces(rawAmt, state.direction, { evaluationDate });
  const tbody = el('compareBody');
  tbody.replaceChildren();
  for (const r of rows) {
    if (!r.actionsAllowed) continue;
    const tr = document.createElement('tr');
    if (r.province.code === state.province) tr.className = 'selected-row';
    const c1 = document.createElement('td');
    c1.textContent = `${r.province[currentLang] || r.province.en} (${r.province.code})`;
    const c2 = document.createElement('td');
    c2.textContent = r.province.regime;
    const c3 = document.createElement('td');
    c3.className = 'num';
    c3.textContent = formatRatePercent(r.province.totalBps);
    const c4 = document.createElement('td');
    c4.className = 'num';
    c4.textContent = formatMoneyFromCents(r.totalTaxCents);
    const c5 = document.createElement('td');
    c5.className = 'num';
    c5.textContent = formatMoneyFromCents(state.direction === 'fwd' ? r.totalCents : r.subtotalCents);
    tr.append(c1, c2, c3, c4, c5);
    tbody.append(tr);
  }
}

function setTrackerRetractedUi(retracted, badFieldId = null, msg = '') {
  if (trackerError) {
    trackerError.hidden = !retracted;
    if (retracted && msg) trackerError.textContent = msg;
  }
  const gaugeBox = el('trackerGaugeBox');
  const verdict = el('trackerVerdict');
  if (gaugeBox) gaugeBox.hidden = retracted;
  if (verdict) verdict.hidden = retracted;
  for (const id of ['q0', 'q1', 'q2', 'q3']) {
    const input = el(id);
    if (!input) continue;
    if (retracted && id === badFieldId) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function renderTracker() {
  const t = messages[currentLang];
  const seq = quarterSequence(state.latestQuarter);
  const inputs = [el('q0'), el('q1'), el('q2'), el('q3')];
  const labels = [el('labelQ0'), el('labelQ1'), el('labelQ2'), el('labelQ3')];

  const quarterModels = seq.map((qItem, idx) => {
    labels[idx].textContent = formatQuarterDisplay(qItem, t);
    const rawVal = rawQuarters[qItem.id] ?? '';
    if (inputs[idx].value !== rawVal) inputs[idx].value = rawVal;
    return { ...qItem, revenue: rawVal };
  });

  el('isRideshare').checked = state.isRideshare;
  const dateCtx = CalculatorKit.resolveUiEvaluationDate(CalculatorDescriptor, undefined, new Date());
  const evalRes = evaluateSmallSupplierStrict(quarterModels, {
    isRideshare: state.isRideshare,
    evaluationDate: dateCtx.evaluationDate
  });

  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    lastTrackerEval = null;
    const msg = evalRes.status === 'notApplicable' ? t.dateNotApplicableHint : t.quarterInvalidHint;
    setTrackerRetractedUi(true, evalRes.errorField, msg);
    return;
  }

  lastTrackerEval = evalRes;
  setTrackerRetractedUi(false);

  el('trackerSummary').textContent = tpl(t.thresholdSummary, {
    total: formatMoneyFromCents(evalRes.totalCents)
  });
  el('trackerPct').textContent = currentLang === 'fr'
    ? evalRes.pctOfThreshold.toFixed(1).replace('.', ',') + '\u00a0%'
    : evalRes.pctOfThreshold.toFixed(1) + '%';

  const fill = el('trackerFill');
  fill.style.width = Math.min(100, evalRes.pctOfThreshold) + '%';
  fill.classList.remove('warn', 'danger');

  const verdict = el('trackerVerdict');
  verdict.classList.remove('warn', 'danger');

  const deltaEl = el('trackerDelta');
  if (evalRes.overByCents > 0) {
    deltaEl.textContent = tpl(t.exceededText, { amount: formatMoneyFromCents(evalRes.overByCents) });
  } else {
    deltaEl.textContent = tpl(t.remainingText, { amount: formatMoneyFromCents(evalRes.remainingCents) });
  }

  const titleEl = el('verdictTitle');
  const detailEl = el('verdictDetail');

  if (evalRes.status === 'rideshare-required') {
    fill.classList.add('danger');
    verdict.classList.add('danger');
    titleEl.textContent = t.statusRideshare;
    detailEl.textContent = t.statusRideshareDetail;
  } else if (evalRes.status === 'single-quarter-exceeded') {
    fill.classList.add('danger');
    verdict.classList.add('danger');
    const qLabel = formatQuarterDisplay(evalRes.triggerQuarter, t);
    titleEl.textContent = tpl(t.statusSingleQ, { quarter: qLabel });
    detailEl.textContent = tpl(t.statusSingleQDetail, { quarter: qLabel });
  } else if (evalRes.status === 'four-quarter-exceeded') {
    fill.classList.add('danger');
    verdict.classList.add('danger');
    titleEl.textContent = t.statusFourQ;
    detailEl.textContent = tpl(t.statusFourQDetail, {
      quarter: formatQuarterDisplay(evalRes.triggerQuarter, t),
      ceaseDate: formatIsoDate(evalRes.deadlines.ceaseSmallSupplierDate),
      effectiveDate: formatIsoDate(evalRes.deadlines.effectiveChargeDate),
      deadlineDate: formatIsoDate(evalRes.deadlines.registerDeadlineDate)
    });
  } else if (evalRes.status === 'near-threshold') {
    fill.classList.add('warn');
    verdict.classList.add('warn');
    titleEl.textContent = tpl(t.statusNear, { pct: evalRes.pctOfThreshold.toFixed(0) });
    detailEl.textContent = tpl(t.statusNearDetail, { remaining: formatMoneyFromCents(evalRes.remainingCents) });
  } else {
    titleEl.textContent = t.statusSmall;
    detailEl.textContent = t.statusSmallDetail;
  }
}

function renderTabs() {
  const isCalc = state.tab !== 'tracker';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabTracker').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').hidden = !isCalc;
  el('panelTracker').hidden = isCalc;
}

function translate() {
  currentLang = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (Object.hasOwn(t, node.dataset.text)) {
      node.textContent = t[node.dataset.text];
    }
  }
  el('amount').setAttribute('placeholder', t.amountPlaceholder);

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ca-gst-hst', v: ver, lang: currentLang });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  updateLawNotice();
  syncStorageBannerUi();
  populateSelectors();
  renderTabs();
  renderCalculator();
  renderTracker();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => {
  hideToast();
  dialog.showModal();
};

el('tabCalc').onclick = () => {
  state.tab = 'calc';
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderTabs();
};

el('tabTracker').onclick = () => {
  state.tab = 'tracker';
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderTabs();
  renderTracker();
};

el('province').onchange = () => {
  state.province = el('province').value;
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderCalculator();
};

for (const chip of document.querySelectorAll('.prov-chip')) {
  chip.onclick = () => {
    state.province = chip.dataset.prov;
    el('province').value = state.province;
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
    persistState();
    renderCalculator();
  };
}

el('dirFwd').onclick = () => {
  state.direction = 'fwd';
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderCalculator();
};

el('dirRev').onclick = () => {
  state.direction = 'rev';
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderCalculator();
};

el('amount').value = rawAmount;
el('amount').addEventListener('input', () => {
  rawAmount = el('amount').value;
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  if (rawAmount === '' || parseAmountMinorStrict(rawAmount).ok) {
    state.amount = rawAmount;
    persistState();
  }
  renderCalculator();
});

el('clearAmount').onclick = () => {
  const previousRaw = rawAmount;
  const previousValid = state.amount;
  if (!previousRaw) return;
  rawAmount = '';
  state.amount = '';
  el('amount').value = '';
  CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  persistState();
  renderCalculator();
  showToast(messages[currentLang].clearedToast, 3600, () => {
    rawAmount = previousRaw;
    state.amount = previousValid;
    el('amount').value = previousRaw;
    if (previousRaw === '' || parseAmountMinorStrict(previousRaw).ok) persistState();
    renderCalculator();
  });
};

for (const chip of document.querySelectorAll('.amt-chip')) {
  chip.onclick = () => {
    rawAmount = chip.dataset.amt;
    state.amount = rawAmount;
    el('amount').value = rawAmount;
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
    persistState();
    renderCalculator();
  };
}

el('compareDetails').addEventListener('toggle', () => {
  if (el('compareDetails').open && lastTaxEval) {
    renderCompareTable(rawAmount, lastTaxEval.snapshot.evaluationDate);
  }
});

function buildCopySummaryText(res) {
  const t = messages[currentLang];
  const p = res.province;
  const provName = p[currentLang] || p.en;
  const lines = [
    `${provName} (${p.code}) · ${formatRatePercent(p.totalBps)} ${p.regime}`,
    `${t.subtotalLabel}: ${formatMoneyFromCents(res.subtotalCents)}`
  ];
  if (p.regime === 'HST') {
    lines.push(`${tpl(t.hstLabel, { rate: formatRatePercent(p.hstBps) })}: ${formatMoneyFromCents(res.hstCents)}`);
  } else if (p.provBps > 0) {
    lines.push(`${tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) })}: ${formatMoneyFromCents(res.gstCents)}`);
    lines.push(`${tpl(t.provTaxLabel, { label: p.provLabel, rate: formatRatePercent(p.provBps) })}: ${formatMoneyFromCents(res.provTaxCents)}`);
  } else {
    lines.push(`${tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) })}: ${formatMoneyFromCents(res.gstCents)}`);
  }
  lines.push(`${t.grandTotalLabel}: ${formatMoneyFromCents(res.totalCents)} CAD`);
  return lines.join('\n');
}

function buildLocalizedCsvRows(res) {
  const t = messages[currentLang];
  const p = res.province;
  const rows = [
    [{ kind: 'text', value: 'Item' }, { kind: 'text', value: 'Amount' }, { kind: 'text', value: 'Currency' }],
    [{ kind: 'text', value: t.subtotalLabel }, { kind: 'validated-number', minor: BigInt(res.subtotalCents), digits: 2 }, { kind: 'text', value: 'CAD' }]
  ];
  if (p.regime === 'HST') {
    rows.push([{ kind: 'text', value: tpl(t.hstLabel, { rate: formatRatePercent(p.hstBps) }) }, { kind: 'validated-number', minor: BigInt(res.hstCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
    rows.push([{ kind: 'text', value: `${p.code} HST Federal (${formatRatePercent(p.hstFedBps)})` }, { kind: 'validated-number', minor: BigInt(res.hstFedCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
    rows.push([{ kind: 'text', value: `${p.code} HST Provincial (${formatRatePercent(p.hstProvBps)})` }, { kind: 'validated-number', minor: BigInt(res.hstProvCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
  } else if (p.provBps > 0) {
    rows.push([{ kind: 'text', value: tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) }) }, { kind: 'validated-number', minor: BigInt(res.gstCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
    rows.push([{ kind: 'text', value: tpl(t.provTaxLabel, { label: p.provLabel, rate: formatRatePercent(p.provBps) }) }, { kind: 'validated-number', minor: BigInt(res.provTaxCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
  } else {
    rows.push([{ kind: 'text', value: tpl(t.gstLabel, { rate: formatRatePercent(p.gstBps) }) }, { kind: 'validated-number', minor: BigInt(res.gstCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
  }
  rows.push([{ kind: 'text', value: t.grandTotalLabel }, { kind: 'validated-number', minor: BigInt(res.totalCents), digits: 2 }, { kind: 'text', value: 'CAD' }]);
  return rows;
}

el('copySummary').onclick = async () => {
  if (!lastTaxEval || !lastTaxEval.snapshot) return;
  const expectedRevision = lastTaxEval.snapshot.revision;
  const copyRes = await CalculatorKit.copyTextWithFallback(buildCopySummaryText(lastTaxEval), {
    fallbackContainer: copyFallbackBox,
    fallbackTextarea: copyFallbackArea,
    isCurrentRevision: () => Boolean(lastTaxEval?.snapshot && lastTaxEval.snapshot.revision === expectedRevision)
  });
  if (copyRes.method === 'stale-revision-aborted') return;
  showToast(copyRes.ok ? messages[currentLang].copiedToast : messages[currentLang].copyManualHint);
};

if (closeCopyFallbackBtn) {
  closeCopyFallbackBtn.onclick = () => {
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  };
}

const exportCsvBtn = el('exportCsvBtn');
if (exportCsvBtn) {
  exportCsvBtn.onclick = () => {
    if (!lastTaxEval || !lastTaxEval.snapshot) return;
    const out = CalculatorKit.downloadCsvSnapshot(
      buildLocalizedCsvRows(lastTaxEval),
      `ca-gst-hst-${lastTaxEval.province.code}-${lastTaxEval.snapshot.evaluationDate}.csv`
    );
    if (out.ok) showToast(messages[currentLang].csvExportedToast);
  };
}

async function shareCalculatorLink() {
  if (!lastTaxEval || !lastTaxEval.snapshot) return;
  const expectedRevision = lastTaxEval.snapshot.revision;
  const params = new URLSearchParams({
    prov: state.province,
    dir: state.direction,
    amt: state.amount || '0'
  });
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/ca-gst-hst/'
    : location.origin + location.pathname;
  const shareUrl = base + '#' + params.toString();

  if (navigator.share) {
    try {
      await navigator.share({
        title: messages[currentLang].appName,
        url: shareUrl
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const copyRes = await CalculatorKit.copyTextWithFallback(shareUrl, {
    fallbackContainer: copyFallbackBox,
    fallbackTextarea: copyFallbackArea,
    isCurrentRevision: () => Boolean(lastTaxEval?.snapshot && lastTaxEval.snapshot.revision === expectedRevision)
  });
  if (copyRes.method === 'stale-revision-aborted') return;
  showToast(copyRes.ok ? messages[currentLang].linkCopiedToast : messages[currentLang].copyManualHint);
}

el('shareLink').onclick = shareCalculatorLink;
el('dialogShare').onclick = shareCalculatorLink;

el('latestQuarter').onchange = () => {
  state.latestQuarter = el('latestQuarter').value;
  persistState();
  renderTracker();
};

[el('q0'), el('q1'), el('q2'), el('q3')].forEach((inputEl, idx) => {
  inputEl.addEventListener('input', () => {
    const seq = quarterSequence(state.latestQuarter);
    const qId = seq[idx].id;
    const rawVal = inputEl.value;
    rawQuarters[qId] = rawVal;
    if (rawVal === '' || parseAmountMinorStrict(rawVal, { allowEmptyAsZero: true }).ok) {
      state.quarters[qId] = rawVal;
      persistState();
    }
    renderTracker();
  });
});

el('isRideshare').onchange = () => {
  state.isRideshare = el('isRideshare').checked;
  persistState();
  renderTracker();
};

el('loadSample').onclick = () => {
  const seq = quarterSequence(state.latestQuarter);
  const samples = ['6800', '7400', '8900', '8200'];
  seq.forEach((qItem, idx) => {
    rawQuarters[qItem.id] = samples[idx];
    state.quarters[qItem.id] = samples[idx];
  });
  state.isRideshare = false;
  persistState();
  renderTracker();
  showToast(messages[currentLang].sampleLoadedToast);
};

el('resetTracker').onclick = () => {
  const seq = quarterSequence(state.latestQuarter);
  const prevRaw = { ...rawQuarters };
  const prevQuarters = { ...state.quarters };
  const prevRideshare = state.isRideshare;
  for (const qItem of seq) {
    delete rawQuarters[qItem.id];
    delete state.quarters[qItem.id];
  }
  state.isRideshare = false;
  persistState();
  renderTracker();
  showToast(messages[currentLang].resetToast, 4000, () => {
    rawQuarters = prevRaw;
    state.quarters = prevQuarters;
    state.isRideshare = prevRideshare;
    persistState();
    renderTracker();
  });
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !dialog.open &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    dialog.showModal();
  }
});

translate();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();

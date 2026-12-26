'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'ca-gst-hst.language';
const stateStorageKey = 'ca-gst-hst.state.v1';
const STATE_SCHEMA_VERSION = 1;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let pendingUndo = null;
let currentLang = 'en';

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

el('errorReset').onclick = () => {
  try { localStorage.removeItem(stateStorageKey); } catch {}
  state = defaultState();
  el('amount').value = state.amount;
  const banner = el('errorFallback');
  if (banner) banner.hidden = true;
  translate();
};

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function defaultState() {
  return {
    schemaVersion: STATE_SCHEMA_VERSION,
    tab: 'calc',
    province: 'ON',
    direction: 'fwd',
    amount: '100',
    latestQuarter: currentCalendarQuarterId(),
    quarters: { [currentCalendarQuarterId()]: '' },
    isRideshare: false
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.tab === 'tracker') base.tab = 'tracker';
        if (typeof parsed.province === 'string' && PROVINCE_MAP[parsed.province]) base.province = parsed.province;
        if (parsed.direction === 'rev') base.direction = 'rev';
        if (typeof parsed.amount === 'string') base.amount = parsed.amount;
        if (typeof parsed.latestQuarter === 'string' && /^\d{4}-Q[1-4]$/.test(parsed.latestQuarter)) {
          base.latestQuarter = parsed.latestQuarter;
        }
        if (parsed.quarters && typeof parsed.quarters === 'object' && !Array.isArray(parsed.quarters)) {
          base.quarters = {};
          for (const [k, v] of Object.entries(parsed.quarters)) {
            if (/^\d{4}-Q[1-4]$/.test(k) && (typeof v === 'string' || typeof v === 'number')) {
              base.quarters[k] = String(v);
            }
          }
        }
        base.isRideshare = Boolean(parsed.isRideshare);
      }
    }
  } catch {}

  if (location.hash && location.hash.length > 1) {
    const hashParams = new URLSearchParams(location.hash.slice(1));
    const prov = (hashParams.get('prov') || '').toUpperCase();
    if (PROVINCE_MAP[prov]) base.province = prov;
    const dir = hashParams.get('dir');
    if (dir === 'fwd' || dir === 'rev') base.direction = dir;
    const amt = hashParams.get('amt');
    if (amt !== null && /^\d{0,9}(?:\.\d{0,2})?$/.test(amt)) base.amount = amt;
    const tab = hashParams.get('tab');
    if (tab === 'calc' || tab === 'tracker') base.tab = tab;
  }
  return base;
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function hasActiveWork() {
  const amtChanged = state.amount !== '' && state.amount !== '100';
  const trackerChanged = Object.values(state.quarters).some(v => Number(parseMoney(v)) > 0) || state.isRideshare;
  return amtChanged || trackerChanged;
}

function parseMoney(raw) {
  const cleaned = String(raw || '').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split('.');
  const normalized = parts.length > 1 ? parts[0] + '.' + parts.slice(1).join('') : parts[0];
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 999999999.99);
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

function renderCalculator() {
  const t = messages[currentLang];
  const amount = parseMoney(state.amount);
  const res = calculateTax(state.province, amount, state.direction);
  const p = res.province;

  el('dirFwd').setAttribute('aria-pressed', String(state.direction === 'fwd'));
  el('dirRev').setAttribute('aria-pressed', String(state.direction === 'rev'));
  for (const chip of document.querySelectorAll('.prov-chip')) {
    chip.classList.toggle('active', chip.dataset.prov === state.province);
  }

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

  el('colResultHeader').textContent = state.direction === 'fwd' ? t.colResult : t.colResultRev;
  renderCompareTable(amount);
}

function renderCompareTable(amount) {
  const rows = calculateAllProvinces(amount, state.direction);
  const tbody = el('compareBody');
  tbody.replaceChildren();
  for (const r of rows) {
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

function renderTracker() {
  const t = messages[currentLang];
  const seq = quarterSequence(state.latestQuarter);
  const inputs = [el('q0'), el('q1'), el('q2'), el('q3')];
  const labels = [el('labelQ0'), el('labelQ1'), el('labelQ2'), el('labelQ3')];

  const quarterModels = seq.map((qItem, idx) => {
    labels[idx].textContent = formatQuarterDisplay(qItem, t);
    const rawVal = state.quarters[qItem.id] ?? '';
    if (inputs[idx].value !== rawVal) inputs[idx].value = rawVal;
    return { ...qItem, revenue: parseMoney(rawVal) };
  });

  el('isRideshare').checked = state.isRideshare;
  const evalRes = evaluateSmallSupplier(quarterModels, { isRideshare: state.isRideshare });

  el('trackerSummary').textContent = tpl(t.thresholdSummary, {
    total: formatMoney(evalRes.total)
  });
  el('trackerPct').textContent = evalRes.pctOfThreshold.toFixed(1) + '%';

  const fill = el('trackerFill');
  fill.style.width = Math.min(100, evalRes.pctOfThreshold) + '%';
  fill.classList.remove('warn', 'danger');

  const verdict = el('trackerVerdict');
  verdict.classList.remove('warn', 'danger');

  const deltaEl = el('trackerDelta');
  if (evalRes.overBy > 0) {
    deltaEl.textContent = tpl(t.exceededText, { amount: formatMoney(evalRes.overBy) });
  } else {
    deltaEl.textContent = tpl(t.remainingText, { amount: formatMoney(evalRes.remaining) });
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
    detailEl.textContent = tpl(t.statusNearDetail, { remaining: formatMoney(evalRes.remaining) });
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

el('help').onclick = () => dialog.showModal();

el('tabCalc').onclick = () => {
  state.tab = 'calc';
  saveState();
  renderTabs();
};

el('tabTracker').onclick = () => {
  state.tab = 'tracker';
  saveState();
  renderTabs();
  renderTracker();
};

el('province').onchange = () => {
  state.province = el('province').value;
  saveState();
  renderCalculator();
};

for (const chip of document.querySelectorAll('.prov-chip')) {
  chip.onclick = () => {
    state.province = chip.dataset.prov;
    el('province').value = state.province;
    saveState();
    renderCalculator();
  };
}

el('dirFwd').onclick = () => {
  state.direction = 'fwd';
  saveState();
  renderCalculator();
};

el('dirRev').onclick = () => {
  state.direction = 'rev';
  saveState();
  renderCalculator();
};

el('amount').value = state.amount;
el('amount').addEventListener('input', () => {
  state.amount = el('amount').value;
  saveState();
  renderCalculator();
});

el('clearAmount').onclick = () => {
  const previous = state.amount;
  if (!previous) return;
  state.amount = '';
  el('amount').value = '';
  saveState();
  renderCalculator();
  showToast(messages[currentLang].clearedToast, 3600, () => {
    state.amount = previous;
    el('amount').value = previous;
    saveState();
    renderCalculator();
  });
};

for (const chip of document.querySelectorAll('.amt-chip')) {
  chip.onclick = () => {
    state.amount = chip.dataset.amt;
    el('amount').value = state.amount;
    saveState();
    renderCalculator();
  };
}

el('compareDetails').addEventListener('toggle', () => {
  if (el('compareDetails').open) {
    renderCompareTable(parseMoney(state.amount));
  }
});

function buildCopySummaryText() {
  const t = messages[currentLang];
  const amount = parseMoney(state.amount);
  const res = calculateTax(state.province, amount, state.direction);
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

async function copyTextWithFeedback(text, toastMessage) {
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {}
  }
  if (!copied) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    try { copied = document.execCommand('copy'); } catch {}
    area.remove();
  }
  if (copied) showToast(toastMessage);
}

el('copySummary').onclick = () => {
  copyTextWithFeedback(buildCopySummaryText(), messages[currentLang].copiedToast);
};

async function shareCalculatorLink() {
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
  await copyTextWithFeedback(shareUrl, messages[currentLang].linkCopiedToast);
}

el('shareLink').onclick = shareCalculatorLink;
el('dialogShare').onclick = shareCalculatorLink;

el('latestQuarter').onchange = () => {
  state.latestQuarter = el('latestQuarter').value;
  saveState();
  renderTracker();
};

[el('q0'), el('q1'), el('q2'), el('q3')].forEach((inputEl, idx) => {
  inputEl.addEventListener('input', () => {
    const seq = quarterSequence(state.latestQuarter);
    const qId = seq[idx].id;
    state.quarters[qId] = inputEl.value;
    saveState();
    renderTracker();
  });
});

el('isRideshare').onchange = () => {
  state.isRideshare = el('isRideshare').checked;
  saveState();
  renderTracker();
};

el('loadSample').onclick = () => {
  const seq = quarterSequence(state.latestQuarter);
  const samples = ['6800', '7400', '8900', '8200'];
  seq.forEach((qItem, idx) => {
    state.quarters[qItem.id] = samples[idx];
  });
  state.isRideshare = false;
  saveState();
  renderTracker();
  showToast(messages[currentLang].sampleLoadedToast);
};

el('resetTracker').onclick = () => {
  const seq = quarterSequence(state.latestQuarter);
  const prevQuarters = { ...state.quarters };
  const prevRideshare = state.isRideshare;
  for (const qItem of seq) {
    delete state.quarters[qItem.id];
  }
  state.isRideshare = false;
  saveState();
  renderTracker();
  showToast(messages[currentLang].resetToast, 4000, () => {
    state.quarters = prevQuarters;
    state.isRideshare = prevRideshare;
    saveState();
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

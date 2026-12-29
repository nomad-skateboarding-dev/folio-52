const STORAGE_KEY = 'folio52_generic_v1';
const PROF_LABELS = ['', 'Learning', 'Clunky', 'Smooth', 'Natural', 'Invisible'];
const SUIT_SYMBOLS = { S: '♠', D: '♦', C: '♣', H: '♥' };
const SUIT_RED = { S: false, D: true, C: false, H: true };
const RANKS_ASC = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const RANKS_DESC = [...RANKS_ASC].reverse();

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// True Top-Down Bicycle US New Deck Order (Face-Down Deck: #1 Top -> #52 Face)
// Top-to-bottom: AH..KH (1-13), AC..KC (14-26), KD..AD (27-39), KS..AS (40-52)
function buildUSNDO() {
  return [...RANKS_ASC.map(r => r + 'H'), ...RANKS_ASC.map(r => r + 'C'), ...RANKS_DESC.map(r => r + 'D'), ...RANKS_DESC.map(r => r + 'S')];
}
// True Top-Down Swapped NDO (Spades & Diamonds swapped: AH..KH, AC..KC, KS..AS, KD..AD)
function buildSwappedNDO() {
  return [...RANKS_ASC.map(r => r + 'H'), ...RANKS_ASC.map(r => r + 'C'), ...RANKS_DESC.map(r => r + 'S'), ...RANKS_DESC.map(r => r + 'D')];
}
const MAJOR_SYSTEM_PEGS = [
  'Tie','Noah','Ma','Rye','Law','Shoe','Cow','Ivy','Bee','Toes',
  'Tot','Tin','Tomb','Tire','Towel','Dish','Tack','Dove','Tub','Nose',
  'Net','Nun','Gnome','Nero','Nail','Notch','Neck','Knife','Knob','Mouse',
  'Mat','Moon','Mummy','Mower','Mule','Match','Mug','Movie','Mop','Rose',
  'Rod','Rain','Ram','Roar','Roll','Roach','Rock','Roof','Rope','Lace',
  'Lid','Lion'
];
function applyOutFaro(d) { const o = []; for (let i = 0; i < 26; i++) o.push(d[i], d[i + 26]); return o; }
function applyInFaro(d) { const o = []; for (let i = 0; i < 26; i++) o.push(d[i + 26], d[i]); return o; }
function applyReverseOutFaro(d) { const t = [], b = []; for (let i = 0; i < 52; i++) (i % 2 === 0 ? t : b).push(d[i]); return t.concat(b); }
function applyReverseInFaro(d) { const t = [], b = []; for (let i = 0; i < 52; i++) (i % 2 === 0 ? b : t).push(d[i]); return t.concat(b); }

const US_NDO = buildUSNDO();
const SWAPPED_NDO = buildSwappedNDO();
let ACTIVE_STACK = [
  'JS','KC','5C','2H','9S','AS','3H','6C','8D','AC','10S','5H','2D',
  'KD','7D','8C','3S','AD','7S','5S','QD','AH','8S','3D','7H','QH',
  '5D','7C','4H','KH','4D','10D','JC','JH','10C','JD','4S','10H','6H',
  '3C','2S','9H','KS','6S','4C','8H','9C','QS','6D','QC','2C','9D'
];

let _idSeq = 0;
function makeId(prefix = 'id') {
  _idSeq = (_idSeq + 1) % 100000;
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  return `${prefix}-${Date.now()}-${_idSeq}`;
}
function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function parseCard(code) {
  const suit = code.slice(-1);
  const rank = code.slice(0, -1);
  return { code, rank, suit, symbol: SUIT_SYMBOLS[suit], isRed: SUIT_RED[suit] };
}
function renderBikeChip(code, cls = '') {
  const c = parseCard(code);
  const sp = code === 'AS' ? 'bike-chip-ace-spades' : ['J','Q','K'].includes(c.rank) ? 'bike-chip-court' : '';
  return `<span class="bike-chip ${sp} ${c.isRed ? 'bike-red' : 'bike-black'} ${cls}">${c.rank}<span>${c.symbol}</span></span>`;
}
function renderLargeBikeCard(code) {
  const c = parseCard(code);
  const col = c.isRed ? 'bike-red' : 'bike-black';
  return `<div class="corner-tl ${col}"><span>${c.rank}</span><span>${c.symbol}</span></div>
    <div class="${col}" style="font-size:64px;font-weight:700;">${c.symbol}</div>
    <div class="corner-br ${col}"><span>${c.rank}</span><span>${c.symbol}</span></div>`;
}

const DEFAULT_PRESENTATIONS = [
  {
    id: 'pres-1',
    effectTitle: 'The Prearranged Deck',
    premise: 'Cards as Invisible Art — Uniformity of Action.',
    hook: 'Most art wants you to see the brushstrokes. Card handling is the opposite.',
    fullPatter: '"When craft reaches its peak, the technique disappears completely. All you are left watching is the result."',
    closing: 'Leave the deck clean on the table.',
    theoryRef: 'Uniformity of Action'
  }
];

function deriveMissingSleightDifficulties(sleights, effects) {
  const rankMap = { Beginner: 1, Intermediate: 2, Advanced: 3 };
  const byRank = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
  (sleights || []).forEach(sl => {
    if (sl.difficulty && rankMap[sl.difficulty]) return;
    let best = 0;
    (effects || []).forEach(ef => {
      if ((ef.sleightIds || []).includes(sl.id) && rankMap[ef.difficulty]) {
        best = Math.max(best, rankMap[ef.difficulty]);
      }
    });
    sl.difficulty = byRank[best] || 'Intermediate';
  });
}

function hydrateEffectsFromSeed(savedEffects, seedEffects) {
  const seedMap = new Map((seedEffects || []).map(e => [e.id, e]));
  return savedEffects.map(ef => {
    const seed = seedMap.get(ef.id);
    if (!seed) return ef;
    const next = { ...ef };
    if (!Array.isArray(next.steps) || !next.steps.length) {
      if (Array.isArray(seed.steps) && seed.steps.length) next.steps = [...seed.steps];
    }
    if (seed.venue === 'Standing or Table' && (next.venue === 'Table' || !next.venue)) {
      next.venue = seed.venue;
    }
    return next;
  });
}

function loadState() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch (e) {}
  const effects = (parsed && Array.isArray(parsed.effects) && parsed.effects.length)
    ? hydrateEffectsFromSeed(parsed.effects, SEED_CATALOG.effects)
    : SEED_CATALOG.effects.map(e => ({ ...e, steps: Array.isArray(e.steps) ? [...e.steps] : [] }));
  const sleights = (parsed && Array.isArray(parsed.sleights) && parsed.sleights.length)
    ? parsed.sleights.map(s => ({ ...s }))
    : SEED_CATALOG.sleights.map(s => ({ ...s, proficiency: 0, lastPracticed: '', myNote: '' }));
  deriveMissingSleightDifficulties(sleights, effects);
  return {
    lockedCards: (parsed && parsed.lockedCards) || {},
    stackNotes: (parsed && parsed.stackNotes) || {},
    effects,
    sleights,
    theory: (parsed && Array.isArray(parsed.theory) && parsed.theory.length) ? parsed.theory : SEED_CATALOG.theory.map(t => ({ ...t })),
    workingEffects: (parsed && Array.isArray(parsed.workingEffects)) ? parsed.workingEffects : [],
    routines: (parsed && Array.isArray(parsed.routines)) ? parsed.routines : [],
    presentations: (parsed && Array.isArray(parsed.presentations)) ? parsed.presentations : DEFAULT_PRESENTATIONS.map(p => ({ ...p })),
    practiceLog: (parsed && Array.isArray(parsed.practiceLog)) ? parsed.practiceLog : [],
    effectRuntimes: (parsed && parsed.effectRuntimes && typeof parsed.effectRuntimes === 'object') ? parsed.effectRuntimes : {},
    practiceLaps: (parsed && Array.isArray(parsed.practiceLaps)) ? parsed.practiceLaps : [],
    activeStackId: (parsed && parsed.activeStackId) || 'aronson',
    customStacks: (parsed && Array.isArray(parsed.customStacks)) ? parsed.customStacks : []
  };
}

let SEED_CATALOG = {
  catalogName: 'Folio 52 — Public Domain Catalog',
  schemaVersion: 'v4-generic-steps',
  storageNamespace: STORAGE_KEY,
  bookCount: 0,
  books: [],
  effects: [],
  sleights: [],
  theory: []
};

async function loadSeedCatalog() {
  try {
    let data = null;
    if (typeof window !== 'undefined' && window.__EMBEDDED_CATALOG__ && typeof window.__EMBEDDED_CATALOG__ === 'object') {
      data = window.__EMBEDDED_CATALOG__;
    } else {
      const res = await fetch('./catalog.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    }
    if (data && typeof data === 'object') {
      SEED_CATALOG = {
        ...SEED_CATALOG,
        ...data,
        books: Array.isArray(data.books) ? data.books : [],
        effects: Array.isArray(data.effects) ? data.effects : [],
        sleights: Array.isArray(data.sleights) ? data.sleights : [],
        theory: Array.isArray(data.theory) ? data.theory : []
      };
    }
  } catch (err) {
    console.warn('Could not load ./catalog.json:', err);
    showToast('Could not load catalog.json — open via web host or use the standalone HTML file.');
  }
}
let state = null;
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  updateProgressUI();
}
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

// Pass 5: Overview Hub Dashboards (Deck, Repertoire, Craft) & Full Calendar Export
function exportCalendarICS() {
  const sessions = state.practiceLog || [];
  if (!sessions.length) { showToast('No sessions to export.'); return; }
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Folio 52//Practice Calendar//EN'
  ];
  sessions.forEach((s, i) => {
    const d = String(s.date || todayISO()).replace(/-/g, '');
    const uid = `f52-${i}-${d}@folio52.app`;
    const summary = String(s.label || s.title || 'Practice Session').replace(/[,;\n]/g, ' ');
    lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${d}T090000Z`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${summary}`, 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'folio-52-practice.ics';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported .ics calendar.');
}

const KNOWN_BOOK_META = {
  'The Expert at the Card Table': { author: 'S. W. Erdnase', year: 1902 },
  'Memories Are Made of This': { author: 'Simon Aronson', year: 2009 }
};
let repBarScope = 'active';
let craftDailyOffset = 0;

function jumpToDrill(rangeVal) {
  const sel = document.getElementById('drill-range');
  if (sel && rangeVal) sel.value = rangeVal;
  navigate('deck', 'drill');
  loadNextDrill();
}
function jumpToCatalogBook(bookName) {
  const sel = document.getElementById('cat-book');
  const q = document.getElementById('cat-search');
  if (q) q.value = '';
  if (sel) sel.value = bookName || 'ALL';
  navigate('repertoire', 'catalog');
  renderCatalog();
}
function jumpToTheoryBook(bookName) {
  const sel = document.getElementById('theory-book-select');
  const q = document.getElementById('theory-search');
  if (q) q.value = '';
  theoryBook = bookName || 'ALL';
  if (sel) sel.value = theoryBook;
  navigate('craft', 'theory');
  renderTheory();
}
function jumpToSleightsFiltered(sortVal, queryStr = '', scopeVal = null) {
  const sSel = document.getElementById('sleight-sort');
  const qInp = document.getElementById('sleight-search');
  if (sSel && sortVal) sSel.value = sortVal;
  if (qInp) qInp.value = queryStr;
  if (scopeVal) { sleightScope = scopeVal; sleightScopeUserSet = true; }
  navigate('repertoire', 'sleights');
  renderSleights();
}
function openCardQuickModal(pos) {
  const code = ACTIVE_STACK[pos - 1];
  if (!code) return;
  const st = state.lockedCards[code] || '';
  const note = state.stackNotes[code] || '';
  openModal(`#${pos} ${code}`, `
    <div class="col">
      <div class="row-between">
        <div class="row">${renderBikeChip(code, 'lg')}<span class="mono muted" style="font-size:12px;">Position #${pos}</span></div>
        ${getActiveStackObj().hasMirrorPairs ? `<span class="pill">Mirror #${53 - pos} (${ACTIVE_STACK[52 - pos]})</span>` : ''}
      </div>
      <div class="row" style="gap:6px;">
        <button type="button" data-qst="locked" class="btn sm grow ${st === 'locked' ? 'green-outline' : ''}">✓ Locked</button>
        <button type="button" data-qst="needs" class="btn sm grow ${st === 'needs' ? 'danger' : ''}">! Needs Work</button>
        <button type="button" data-qst="" class="btn sm grow ${!st ? 'primary' : ''}">○ Unseen</button>
      </div>
      <form id="qcard-form" class="col">
        <label class="muted" style="font-size:11px;">Peg / Mnemonic Note</label>
        <textarea name="note" rows="3" class="textarea" placeholder="Add peg or association...">${esc(note)}</textarea>
        <button type="submit" class="btn primary full">Save</button>
      </form>
    </div>
  `);
  document.querySelectorAll('[data-qst]').forEach(btn => btn.addEventListener('click', () => {
    const v = btn.dataset.qst;
    if (v) state.lockedCards[code] = v; else delete state.lockedCards[code];
    saveState(); renderStackChart(); renderDeckOverview(); openCardQuickModal(pos);
  }));
  document.getElementById('qcard-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const v = new FormData(ev.target).get('note').trim();
    if (v) state.stackNotes[code] = v; else delete state.stackNotes[code];
    saveState(); renderStackChart(); renderDeckOverview(); closeModal(); showToast(`Saved #${pos} ${code}.`);
  });
}
function getRoutineSleightIds() {
  const used = new Set();
  state.routines.forEach(r => (r.effects || []).forEach(ef => (ef.beats || []).forEach(b => {
    const s = findSleightForBeat(b);
    if (s) used.add(s.id);
  })));
  return used;
}
function getDaysSince(iso) {
  if (!iso) return 999;
  const t = new Date(iso + 'T00:00:00');
  if (isNaN(t.getTime())) return 999;
  return Math.floor((new Date(todayISO() + 'T00:00:00') - t) / 86400000);
}

function renderDeckOverview() {
  const el = document.getElementById('tab-deck-home');
  if (!el) return;
  const stObj = getActiveStackObj();
  const locked = ACTIVE_STACK.filter(c => state.lockedCards[c] === 'locked').length;
  const needs = ACTIVE_STACK.filter(c => state.lockedCards[c] === 'needs').length;
  const pegs = ACTIVE_STACK.filter(c => state.stackNotes[c]).length;
  const pct = Math.round((locked / 52) * 100);

  const quarters = [
    { id: 'q1', lbl: 'Q1 (1–13)', s: 0, e: 13 },
    { id: 'q2', lbl: 'Q2 (14–26)', s: 13, e: 26 },
    { id: 'q3', lbl: 'Q3 (27–39)', s: 26, e: 39 },
    { id: 'q4', lbl: 'Q4 (40–52)', s: 39, e: 52 }
  ].map(q => {
    const slice = ACTIVE_STACK.slice(q.s, q.e);
    const lck = slice.filter(c => state.lockedCards[c] === 'locked').length;
    const nd = slice.filter(c => state.lockedCards[c] === 'needs').length;
    return { ...q, lck, nd, left: 13 - lck, pct: Math.round((lck / 13) * 100) };
  });

  const nextQ = quarters.find(q => q.lck < 13) || null;
  let focusLabel = 'Next Up', focusTitle = '', focusSub = '', focusBtnTxt = '', focusAction = '';
  if (needs > 0) {
    focusTitle = `Review ${needs} flagged card${needs === 1 ? '' : 's'}`;
    focusSub = 'Clear your Needs Work pile before adding new positions.';
    focusBtnTxt = 'Drill Needs Work →';
    focusAction = 'drill:needs';
  } else if (nextQ) {
    focusTitle = `Finish ${nextQ.lbl} — ${nextQ.left} left`;
    focusSub = `${nextQ.lck}/13 locked in this quarter (${locked}/52 total).`;
    focusBtnTxt = `Drill ${nextQ.lbl.split(' ')[0]} →`;
    focusAction = `drill:${nextQ.id}`;
  } else {
    focusTitle = 'Full 52/52 locked in!';
    focusSub = 'Keep recall under 1.8s with Speed Sorter and Open Index.';
    focusBtnTxt = 'Speed Sorter →';
    focusAction = 'go:deck:lab';
  }

  const paceVal = sorterTimes.length
    ? (sorterTimes.reduce((a, b) => a + b, 0) / sorterTimes.length).toFixed(1) + 's'
    : (drillTotal > 0 ? Math.round((drillCorrect / drillTotal) * 100) + '%' : 'Ready');
  const paceSub = sorterTimes.length ? 'Sorter avg speed' : (drillTotal > 0 ? `${drillCorrect}/${drillTotal} drill acc` : 'Aronson Lab');

  const hmHtml = ACTIVE_STACK.map((c, i) => {
    const st = state.lockedCards[c] || '';
    return `<button type="button" data-hm-pos="${i + 1}" class="hm-cell ${st}" title="#${i + 1} ${c}${state.stackNotes[c] ? ' • ' + esc(state.stackNotes[c]) : ''}">${i + 1}</button>`;
  }).join('');

  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>${esc(stObj.name)}</h2>
        <p>${stObj.hasMirrorPairs ? 'Stay Stack Mirror Symmetry (p ↔ 53−p)' : 'Memorized Deck Overview'}</p>
      </div>
    </div>

    <div class="focus-card">
      <div class="row-between wrap">
        <div>
          <div class="section-label">${focusLabel}</div>
          <h3 style="margin:3px 0 0;font-size:16px;color:var(--text);">${esc(focusTitle)}</h3>
          <p class="muted" style="margin:2px 0 0;font-size:12px;">${esc(focusSub)}</p>
        </div>
        <div class="row wrap">
          <button type="button" data-focus="${focusAction}" class="btn primary">${focusBtnTxt}</button>
          <button type="button" data-go="deck:lab" class="btn">Aronson Lab</button>
        </div>
      </div>
    </div>

    <div class="hub-grid-4">
      <button type="button" data-go="deck:chart" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Memorized</span><span class="kpi-val green">${locked}/52</span><span class="kpi-sub">${pct}% locked in</span></button>
      <button type="button" data-drill="needs" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Needs Work</span><span class="kpi-val ${needs ? 'red' : ''}">${needs}</span><span class="kpi-sub">Flagged for drill</span></button>
      <button type="button" data-go="deck:chart" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Card Pegs</span><span class="kpi-val">${pegs}/52</span><span class="kpi-sub">${Math.round((pegs / 52) * 100)}% annotated</span></button>
      <button type="button" data-go="deck:lab" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Recall Pace</span><span class="kpi-val mono">${paceVal}</span><span class="kpi-sub">${paceSub}</span></button>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="row-between"><h3 class="section-label">Quarter Progress</h3><span class="muted" style="font-size:10px;">Tap a quarter to drill</span></div>
        <div class="col" style="gap:6px;">
          ${quarters.map(q => `
            <button type="button" data-drill="${q.id}" class="bar-row clickable">
              <div class="row-between" style="font-size:12px;"><strong>${q.lbl}</strong><span class="muted mono">${q.lck}/13 (${q.pct}%) ›</span></div>
              <div class="bar-track"><div class="bar-fill ${q.pct === 100 ? 'ok' : q.pct >= 50 ? 'lime' : q.pct > 0 ? 'warn' : 'dim'}" style="width:${q.pct}%"></div></div>
            </button>
          `).join('')}
        </div>
        <div class="row wrap divider-top">
          <button type="button" data-go="deck:acaan" class="btn sm grow">ACAAN</button>
          <button type="button" data-go="deck:faro" class="btn sm grow">Faro Lab</button>
          <button type="button" id="hub-manage-stacks" class="btn sm gold-outline grow">Stacks (${getAllStacks().length})</button>
        </div>
      </div>

      <div class="card">
        <div class="row-between"><h3 class="section-label">1–52 Heatmap</h3><span class="muted" style="font-size:10px;">Tap any position to edit</span></div>
        <div class="heatmap-52">${hmHtml}</div>
        <div class="legend-row">
          <span><span class="legend-dot" style="background:#22c55e;"></span>Locked (${locked})</span>
          <span><span class="legend-dot" style="background:#ef4444;"></span>Needs (${needs})</span>
          <span><span class="legend-dot" style="background:var(--dim);"></span>Unseen (${52 - locked - needs})</span>
        </div>
      </div>
    </div>
  `;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  el.querySelectorAll('[data-drill]').forEach(b => b.addEventListener('click', () => jumpToDrill(b.dataset.drill)));
  el.querySelectorAll('[data-focus]').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.focus;
    if (act.startsWith('drill:')) jumpToDrill(act.slice(6));
    else if (act.startsWith('go:')) { const [, g, s] = act.split(':'); navigate(g, s); }
  }));
  el.querySelectorAll('[data-hm-pos]').forEach(b => b.addEventListener('click', () => openCardQuickModal(Number(b.dataset.hmPos))));
  const hmBtn = document.getElementById('hub-manage-stacks');
  if (hmBtn) hmBtn.addEventListener('click', () => openManageStacksModal());
}

function renderRepOverview() {
  const el = document.getElementById('tab-rep-home');
  if (!el) return;
  const rCount = state.routines.length;
  const rReady = state.routines.filter(r => { const w = routineWeakestLevel(r); return w !== null && w >= 4; }).length;
  const totalSec = state.routines.reduce((sum, r) => sum + routineRuntimeSec(r), 0);
  const activeFxCount = state.routines.reduce((sum, r) => sum + (r.effects || []).length, 0);

  const usedIds = getRoutineSleightIds();
  const activeSleights = state.sleights.filter(s => usedIds.has(s.id));
  const activeReady = activeSleights.filter(s => (Number(s.proficiency) || 0) >= 4).length;
  const staleActive = activeSleights.filter(s => getDaysSince(s.lastPracticed) >= 7).length;

  const bottlenecks = [...activeSleights]
    .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0) || (a.lastPracticed || '').localeCompare(b.lastPracticed || ''))
    .slice(0, 5);

  const hasActive = activeSleights.length > 0;
  const scope = (repBarScope === 'active' && hasActive) ? 'active' : 'all';
  const barPool = scope === 'active' ? activeSleights : state.sleights;
  const slTotal = barPool.length;
  const lvCounts = [0, 0, 0, 0, 0, 0];
  barPool.forEach(s => { const v = Math.min(5, Math.max(0, Number(s.proficiency) || 0)); lvCounts[v]++; });
  const rated = slTotal - lvCounts[0];

  const legacyOnes = state.sleights.filter(s => Number(s.proficiency) === 1 && !s.lastPracticed && !s.coldHits && !s.coldMisses && !(s.myNote || '').trim());

  const bookMap = {};
  (SEED_CATALOG.books || []).forEach(b => {
    bookMap[b.book] = { author: b.author || (KNOWN_BOOK_META[b.book]?.author) || '', year: b.year || (KNOWN_BOOK_META[b.book]?.year) || '', effects: 0, theory: 0 };
  });
  state.effects.forEach(ef => {
    const bn = ef.book || 'Custom / Other';
    if (!bookMap[bn]) bookMap[bn] = { author: KNOWN_BOOK_META[bn]?.author || 'Custom', year: KNOWN_BOOK_META[bn]?.year || '', effects: 0, theory: 0 };
    bookMap[bn].effects++;
  });
  state.theory.forEach(th => {
    const bn = th.book || 'Personal Notes';
    if (!bookMap[bn]) bookMap[bn] = { author: KNOWN_BOOK_META[bn]?.author || 'Notes', year: KNOWN_BOOK_META[bn]?.year || '', effects: 0, theory: 0 };
    bookMap[bn].theory++;
  });
  const bookRows = Object.entries(bookMap).sort((a, b) => (b[1].effects - a[1].effects) || (b[1].theory - a[1].theory));
  const colors = ['#32323c', '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e'];

  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Repertoire Hub</h2>
        <p>Working sets, active bottlenecks, and your card library.</p>
      </div>
    </div>

    <div class="focus-card">
      <div class="row-between wrap">
        <span class="section-label">Routine Bottlenecks</span>
        ${hasActive ? `<button type="button" data-sl-sort="needs" data-sl-scope-jump="all" class="text-btn">All Sleights ›</button>` : ''}
      </div>
      ${bottlenecks.length ? `<div class="col">${bottlenecks.map(s => {
        const p = Number(s.proficiency) || 0;
        const hits = Number(s.coldHits) || 0, misses = Number(s.coldMisses) || 0;
        const coldTxt = (hits + misses) > 0 ? ` • ${hits}/${hits + misses} cold` : '';
        return `<div class="hub-list-row">
          <div class="grow">
            <strong>${esc(s.name)}</strong>
            <div class="dim" style="font-size:10px;">Last: ${esc(s.lastPracticed || 'Never')}${coldTxt}</div>
          </div>
          <div class="row shrink0" style="gap:4px;">
            <button type="button" data-hub-drill="${esc(s.id)}" class="btn sm primary" title="Open Sleight Drill">Drill</button>
            <button type="button" data-hub-hit="${esc(s.id)}" class="pill cold-ok" title="Log Cold Hit">✓</button>
            <button type="button" data-hub-miss="${esc(s.id)}" class="pill cold-miss" title="Log Flash">✕</button>
            <button type="button" data-hub-sl="${esc(s.id)}" class="pill ${p > 0 ? 'lv' + p : ''}">${p > 0 ? p + '/5' : 'Rate'}</button>
          </div>
        </div>`;
      }).join('')}</div>` : `<div class="row-between wrap" style="gap:10px;">
        <p class="muted" style="font-size:12px;margin:0;">Add sleights to your routine beats to track live bottlenecks here.</p>
        <div class="row"><button type="button" data-go="repertoire:routines" class="btn sm primary">Routines</button><button type="button" data-go="repertoire:catalog" class="btn sm">Catalog</button></div>
      </div>`}
    </div>

    <div class="hub-grid-4">
      <button type="button" data-go="repertoire:routines" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Routines Ready</span><span class="kpi-val">${rReady}/${rCount}</span><span class="kpi-sub">${activeFxCount} effects in sets</span></button>
      <button type="button" data-sl-sort="needs" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">${hasActive ? 'Active Sleights' : 'Sleight Mastery'}</span><span class="kpi-val green">${hasActive ? `${activeReady}/${activeSleights.length}` : `${Math.round(((lvCounts[4] + lvCounts[5]) / Math.max(1, slTotal)) * 100)}%`}</span><span class="kpi-sub">${hasActive ? '4–5/5 in your sets' : `${lvCounts[4] + lvCounts[5]}/${slTotal} at 4–5/5`}</span></button>
      <button type="button" data-sl-sort="stale" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Stale (7d+)</span><span class="kpi-val ${staleActive ? 'red' : 'green'}">${hasActive ? staleActive : state.sleights.filter(s => getDaysSince(s.lastPracticed) >= 7).length}</span><span class="kpi-sub">${hasActive ? 'In active routines' : 'Catalog moves'}</span></button>
      <button type="button" data-go="repertoire:routines" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Set Runtime</span><span class="kpi-val mono">${formatRuntime(totalSec)}</span><span class="kpi-sub">${state.workingEffects.length} in pool</span></button>
    </div>

    <div class="card">
      <div class="row-between wrap">
        <div class="row wrap" style="gap:8px;">
          <h3 class="section-label">Proficiency (${rated}/${slTotal} Rated)</h3>
          ${legacyOnes.length > 40 ? `<button type="button" id="hub-clean-ones" class="text-btn muted" title="Reset untouched 1/5 defaults to Unrated">Reset ${legacyOnes.length} untouched 1/5s</button>` : ''}
        </div>
        ${hasActive ? `<div class="scope-toggle">
          <button type="button" data-rep-scope="active" class="scope-btn ${scope === 'active' ? 'active' : ''}">Active (${activeSleights.length})</button>
          <button type="button" data-rep-scope="all" class="scope-btn ${scope === 'all' ? 'active' : ''}">All (${state.sleights.length})</button>
        </div>` : `<span class="muted mono" style="font-size:11px;">${lvCounts[5]} Invisible</span>`}
      </div>
      <div class="seg-bar">
        ${[1,2,3,4,5,0].map(lv => {
          const w = slTotal ? (lvCounts[lv] / slTotal) * 100 : 0;
          return w > 0 ? `<div class="seg-slice" style="width:${w}%;background:${colors[lv]};" title="Level ${lv}: ${lvCounts[lv]}"></div>` : '';
        }).join('')}
      </div>
      <div class="legend-row">
        <span><span class="legend-dot" style="background:${colors[1]};"></span>1/5 (${lvCounts[1]})</span>
        <span><span class="legend-dot" style="background:${colors[2]};"></span>2/5 (${lvCounts[2]})</span>
        <span><span class="legend-dot" style="background:${colors[3]};"></span>3/5 (${lvCounts[3]})</span>
        <span><span class="legend-dot" style="background:${colors[4]};"></span>4/5 (${lvCounts[4]})</span>
        <span><span class="legend-dot" style="background:${colors[5]};"></span>5/5 (${lvCounts[5]})</span>
        <span><span class="legend-dot" style="background:${colors[0]};"></span>Unrated (${lvCounts[0]})</span>
      </div>
    </div>

    <div class="card">
      <div class="row-between">
        <h3 class="section-label">Browse by Book (${bookRows.length})</h3>
        <span class="muted" style="font-size:10px;">Tap to filter Catalog / Theory</span>
      </div>
      <div class="book-chips">
        ${bookRows.map(([title, meta]) => {
          const isTheoryOnly = meta.effects === 0 && meta.theory > 0;
          const cntText = isTheoryOnly ? `${meta.theory} th` : `${meta.effects} fx`;
          const attr = isTheoryOnly ? `data-theory-book="${esc(title)}"` : `data-cat-book="${esc(title)}"`;
          return `<button type="button" ${attr} class="book-chip" title="${esc(title)}${meta.author ? ' — ' + esc(meta.author) : ''}">
            <span class="bc-title">${esc(title)}</span>
            <span class="bc-cnt">${cntText}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  el.querySelectorAll('[data-sl-sort]').forEach(b => b.addEventListener('click', () => {
    const sc = b.dataset.slScopeJump || (hasActive ? 'active' : 'all');
    jumpToSleightsFiltered(b.dataset.slSort, '', sc);
  }));
  el.querySelectorAll('[data-hub-drill]').forEach(b => b.addEventListener('click', () => {
    openSleightDrill(b.dataset.hubDrill, bottlenecks.map(x => x.id));
  }));
  el.querySelectorAll('[data-cat-book]').forEach(b => b.addEventListener('click', () => jumpToCatalogBook(b.dataset.catBook)));
  el.querySelectorAll('[data-theory-book]').forEach(b => b.addEventListener('click', () => jumpToTheoryBook(b.dataset.theoryBook)));
  el.querySelectorAll('[data-rep-scope]').forEach(b => b.addEventListener('click', () => { repBarScope = b.dataset.repScope; renderRepOverview(); }));
  el.querySelectorAll('[data-hub-sl]').forEach(b => b.addEventListener('click', () => {
    const sl = state.sleights.find(x => x.id === b.dataset.hubSl);
    if (sl) openEditSleightModal(sl);
  }));
  el.querySelectorAll('[data-hub-hit]').forEach(b => b.addEventListener('click', () => { logColdAttempt(b.dataset.hubHit, true); renderRepOverview(); }));
  el.querySelectorAll('[data-hub-miss]').forEach(b => b.addEventListener('click', () => { logColdAttempt(b.dataset.hubMiss, false); renderRepOverview(); }));
  const clBtn = document.getElementById('hub-clean-ones');
  if (clBtn) {
    clBtn.addEventListener('click', () => {
      if (!confirm(`Reset ${legacyOnes.length} untouched 1/5 sleights (with no practice date, hits, or notes) to Unrated? Your real ratings and practiced sleights will stay intact.`)) return;
      legacyOnes.forEach(s => { s.proficiency = 0; });
      saveState(); renderSleights(); renderRepOverview(); showToast(`Reset ${legacyOnes.length} untouched sleights to Unrated.`);
    });
  }
}

function renderCraftOverview() {
  const el = document.getElementById('tab-craft-home');
  if (!el) return;

  const workingEffectsAll = [];
  state.routines.forEach(r => (r.effects || []).forEach(ef => workingEffectsAll.push(ef)));
  const uniqueWorkingTitles = [...new Set(workingEffectsAll.map(ef => ef.title))];
  const scriptedSet = new Set(state.presentations.map(p => (p.effectTitle || '').toLowerCase()));
  const unscripted = uniqueWorkingTitles.filter(t => !scriptedSet.has(t.toLowerCase()));
  const scriptedActiveCount = uniqueWorkingTitles.length - unscripted.length;

  let beatsTotal = 0, beatsPatter = 0, auditedCount = 0;
  workingEffectsAll.forEach(ef => {
    const a = ef.audit || {};
    if (a.threeSentence || a.mustBelieve || a.criticalInterval || a.angles || a.out) auditedCount++;
    (ef.beats || []).forEach(b => {
      beatsTotal++;
      if ((b.patter || '').trim()) beatsPatter++;
    });
  });

  const thByBook = {};
  state.theory.forEach(t => {
    const bk = t.book || 'Personal Notes';
    thByBook[bk] = (thByBook[bk] || 0) + 1;
  });
  const thRows = Object.entries(thByBook).sort((a, b) => b[1] - a[1]);


  const thPool = state.theory.length ? state.theory : [{ title: 'Uniformity of Action', book: 'The Expert at the Card Table', page: 'p. 22', summary: 'Keep grip, speed, and rhythm identical whether an action is true or blind.' }];
  const dayIdx = (Math.floor(Date.now() / 86400000) + craftDailyOffset) % thPool.length;
  const thPick = thPool[(dayIdx + thPool.length) % thPool.length];
  const dailyCardHtml = `
    <div class="focus-card">
      <div class="row-between">
        <span class="section-label">Principle of the Day</span>
        <div class="row" style="gap:6px;">
          <button type="button" id="craft-cycle-daily" class="btn sm" title="Show another principle">↻ Another</button>
          <button type="button" data-theory-book="${esc(thPick.book || 'ALL')}" class="btn sm">Theory ›</button>
        </div>
      </div>
      <div>
        <h3 style="margin:0;font-size:16px;color:var(--text);">${esc(thPick.title)}</h3>
        <div class="dim" style="font-size:11px;margin-top:2px;">${esc(thPick.book || '')}${thPick.page ? ' • ' + esc(thPick.page) : ''}</div>
      </div>
      <p style="margin:0;font-size:12px;color:var(--muted);">${esc(thPick.summary || '')}</p>
    </div>
  `;
  const fourthKpiHtml = `
    <button type="button" data-go="craft:theory" class="kpi-card clickable">
      <span class="kpi-chev">›</span>
      <span class="kpi-lbl">Theory Notes</span>
      <span class="kpi-val">${state.theory.length}</span>
      <span class="kpi-sub">${thRows.length} books indexed</span>
    </button>
  `;
  const craftSubtitle = "Scripts, patter coverage, and public-domain theory principles.";


  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Craft &amp; Theory Hub</h2>
        <p>${craftSubtitle}</p>
      </div>
    </div>

    ${dailyCardHtml}

    <div class="card">
      <div class="row-between">
        <h3 class="section-label">Working Effects Needing Scripts</h3>
        <span class="muted mono" style="font-size:11px;">${unscripted.length} left</span>
      </div>
      ${unscripted.length ? `<div class="col">${unscripted.map(t => `
        <div class="hub-list-row">
          <strong>${esc(t)}</strong>
          <button type="button" data-write-script="${esc(t)}" class="btn sm primary">Write Script</button>
        </div>
      `).join('')}</div>` : `<div class="row-between wrap"><span class="green" style="font-size:12px;">${uniqueWorkingTitles.length ? 'Every active routine effect has a script.' : 'No unscripted routine effects yet.'}</span><button type="button" data-go="craft:presentation" class="btn sm">Open Scripts ›</button></div>`}
    </div>

    <div class="hub-grid-4">
      <button type="button" data-go="craft:presentation" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Script Coverage</span><span class="kpi-val">${uniqueWorkingTitles.length ? `${scriptedActiveCount}/${uniqueWorkingTitles.length}` : state.presentations.length}</span><span class="kpi-sub">${state.presentations.length} total script${state.presentations.length === 1 ? '' : 's'}</span></button>
      <button type="button" data-go="repertoire:routines" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Beats w/ Patter</span><span class="kpi-val">${beatsPatter}/${beatsTotal}</span><span class="kpi-sub">In active routines</span></button>
      <button type="button" data-go="repertoire:routines" class="kpi-card clickable"><span class="kpi-chev">›</span><span class="kpi-lbl">Effects Audited</span><span class="kpi-val">${auditedCount}/${workingEffectsAll.length}</span><span class="kpi-sub">Design clarity</span></button>
      ${fourthKpiHtml}
    </div>

    <div class="card">
      <div class="row-between">
        <h3 class="section-label">Theory by Book</h3>
        <span class="muted" style="font-size:10px;">Tap a book to filter Theory</span>
      </div>
      <div class="book-chips">
        ${thRows.map(([bk, cnt]) => `<button type="button" data-theory-book="${esc(bk)}" class="book-chip"><span class="bc-title">${esc(bk)}</span><span class="bc-cnt">${cnt}</span></button>`).join('')}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  el.querySelectorAll('[data-theory-book]').forEach(b => b.addEventListener('click', () => jumpToTheoryBook(b.dataset.theoryBook)));
  el.querySelectorAll('[data-write-script]').forEach(b => b.addEventListener('click', () => {
    openPresentationModal({ id:'', effectTitle: b.dataset.writeScript, premise:'', hook:'', fullPatter:'', closing:'', theoryRef:'' });
  }));
  const cyc = document.getElementById('craft-cycle-daily');
  if (cyc) cyc.addEventListener('click', () => { craftDailyOffset++; renderCraftOverview(); });
}

function updateProgressUI() {
  const locked = Object.values(state.lockedCards).filter(v => v === 'locked').length;
  const pct = Math.round((locked / 52) * 100);
  const lc = document.getElementById('sidebar-locked-count');
  const lb = document.getElementById('sidebar-locked-bar');
  const mp = document.getElementById('mobile-locked-pill');
  const dl = document.getElementById('drill-locked');
  const cc = document.getElementById('sidebar-catalog-count');
  if (lc) lc.textContent = `${locked}/52`;
  if (lb) lb.style.width = `${pct}%`;
  if (mp) mp.textContent = `${locked}/52`;
  if (dl) dl.textContent = `${locked}/52`;
  if (cc) cc.textContent = `${state.effects.length} Effects • ${SEED_CATALOG.bookCount || (SEED_CATALOG.books || []).length || 2} Books`;
  const todayCnt = (state.practiceLog || []).filter(p => p.date === todayISO() && !p.done).length;
  ['sidebar-today-pill', 'bottom-today-pill'].forEach(id => {
    const b = document.getElementById(id);
    if (!b) return;
    b.textContent = String(todayCnt);
    b.classList.toggle('hidden', todayCnt === 0);
  });
}

// Backup / Restore

// Pass 4: Dynamic Stack Manager (Built-in + Custom) & Clean Catalog Export
function buildSiStebbins() {
  const suits = ['C', 'H', 'S', 'D'];
  const vals = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const out = [];
  let v = 0, s = 0;
  for (let i = 0; i < 52; i++) {
    out.push(vals[v] + suits[s]);
    v = (v + 3) % 13;
    s = (s + 1) % 4;
  }
  return out;
}

const BUILTIN_STACKS = [
  { id: 'aronson', name: "Simon Aronson Stack", hasMirrorPairs: false, builtin: true, cards: [...ACTIVE_STACK] },
  { id: 'ndo', name: 'US Bicycle NDO (Top-Down)', hasMirrorPairs: false, builtin: true, cards: [...US_NDO] },
  { id: 'stebbins', name: 'Si Stebbins (+3 CHaSeD)', hasMirrorPairs: false, builtin: true, cards: buildSiStebbins() }
];

function getAllStacks() {
  const custom = (state && Array.isArray(state.customStacks)) ? state.customStacks : [];
  return [...BUILTIN_STACKS, ...custom];
}

function getActiveStackObj() {
  const all = getAllStacks();
  const id = (state && state.activeStackId) || 'aronson';
  return all.find(s => s.id === id) || BUILTIN_STACKS[0];
}

function applyActiveStack() {
  const st = getActiveStackObj();
  if (!st || !Array.isArray(st.cards) || st.cards.length !== 52) return;
  ACTIVE_STACK = [...st.cards];
  const heading = document.getElementById('active-stack-heading');
  if (heading) heading.textContent = st.name;
  const sel = document.getElementById('active-stack-select');
  if (sel) {
    sel.innerHTML = getAllStacks().map(s => `<option value="${esc(s.id)}" ${s.id === st.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  }
  const mirBtn = document.querySelector('[data-quiz-type="mirror"]');
  if (mirBtn) mirBtn.classList.toggle('hidden', !st.hasMirrorPairs);
  if (!st.hasMirrorPairs) selectedMirrorPos = null;
  const helpEl = document.getElementById('stack-chart-help');
  if (helpEl) {
    helpEl.innerHTML = st.hasMirrorPairs
      ? 'Tap card body for mirror pair (<span class="mono">p ↔ 53−p</span>). Tap <strong>✓</strong> to lock in or <strong>✎</strong> for peg notes.'
      : 'Tap <strong>✓</strong> to lock in or <strong>✎</strong> for peg notes.';
  }
}

function openManageStacksModal(prefillCards = null) {
  const csvDefault = prefillCards ? prefillCards.join(',') : ACTIVE_STACK.join(',');
  const customList = (state.customStacks || []);
  openModal('Manage Stacks', `
    <div class="col">
      <div class="section-label">Create Custom Stack</div>
      <form id="custom-stack-form" class="col">
        <input name="name" required class="input" placeholder="Stack name (e.g. My Working Stack)" />
        <label class="row" style="font-size:12px;gap:6px;">
          <input type="checkbox" name="hasMirrorPairs" />
          <span>Enable Mirror Pair (p ↔ 53−p) drills & highlights</span>
        </label>
        <textarea name="csv" rows="4" required class="textarea mono" placeholder="52 comma-separated cards (e.g. AS,2S,...)">${esc(csvDefault)}</textarea>
        <button type="submit" class="btn primary full">Save & Activate Stack</button>
      </form>
      ${customList.length ? `
        <div class="divider-top col">
          <div class="section-label">Saved Custom Stacks</div>
          ${customList.map(s => `
            <div class="row-between subcard" style="flex-direction:row;padding:8px 10px;">
              <div><strong>${esc(s.name)}</strong><div class="dim" style="font-size:10px;">${s.hasMirrorPairs ? 'Mirror pairs on' : 'No mirror pairs'}</div></div>
              <button type="button" data-del-stack="${esc(s.id)}" class="btn sm danger">Del</button>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `);

  document.getElementById('custom-stack-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get('name').trim();
    const cards = String(fd.get('csv') || '').split(',').map(normCard).filter(c => US_NDO.includes(c));
    if (new Set(cards).size !== 52) { showToast('Need 52 unique valid cards.'); return; }
    const newStack = { id: makeId('stack'), name, hasMirrorPairs: Boolean(fd.get('hasMirrorPairs')), builtin: false, cards };
    state.customStacks = state.customStacks || [];
    state.customStacks.push(newStack);
    state.activeStackId = newStack.id;
    applyActiveStack();
    saveState();
    renderStackChart();
    initACAAN();
    loadNextDrill();
    renderFaro();
    closeModal();
    showToast(`Activated "${name}".`);
  });

  document.querySelectorAll('[data-del-stack]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delStack;
      state.customStacks = (state.customStacks || []).filter(s => s.id !== id);
      if (state.activeStackId === id) state.activeStackId = 'aronson';
      applyActiveStack();
      saveState();
      renderStackChart();
      initACAAN();
      loadNextDrill();
      renderFaro();
      openManageStacksModal();
    });
  });
}

function exportCleanCatalog() {
  const clean = {
    catalogName: SEED_CATALOG.catalogName || 'Folio 52 Catalog',
    schemaVersion: 'v4-exported',
    storageNamespace: STORAGE_KEY,
    bookCount: SEED_CATALOG.bookCount || 2,
    books: SEED_CATALOG.books || [],
    effects: state.effects || [],
    sleights: state.sleights || [],
    theory: state.theory || []
  };
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'catalog.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Clean catalog.json exported.');
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'folio-52-backup.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup JSON downloaded.');
}
function triggerRestore() {
  const fi = document.getElementById('hidden-file-input');
  fi.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const inc = JSON.parse(r.result);
        if (!confirm('Restore will overwrite current routines, scripts, theory, and practice log. Continue?')) return;
        if (inc.lockedCards) state.lockedCards = { ...state.lockedCards, ...inc.lockedCards };
        if (inc.stackNotes) state.stackNotes = { ...state.stackNotes, ...inc.stackNotes };
        ['routines','workingEffects','effects','sleights','theory','presentations','practiceLog','customStacks'].forEach(k => {
          if (Array.isArray(inc[k])) state[k] = inc[k];
        });
        if (inc.effectRuntimes && typeof inc.effectRuntimes === 'object') state.effectRuntimes = { ...state.effectRuntimes, ...inc.effectRuntimes };
        if (inc.activeStackId) state.activeStackId = inc.activeStackId;
        applyActiveStack();
        saveState();
        renderStackChart(); renderCatalog(); renderRoutines(); renderSleights(); renderPresentation(); renderTheory(); renderCalendar();
        showToast('Backup restored.');
      } catch (err) {
        showToast('Invalid JSON file.');
      }
    };
    r.readAsText(file);
    fi.value = '';
  };
  fi.click();
}
document.getElementById('export-backup-btn')?.addEventListener('click', exportBackup);
document.getElementById('import-backup-btn')?.addEventListener('click', triggerRestore);
document.getElementById('cal-export-ics-btn')?.addEventListener('click', exportCalendarICS);

// Settings Modal & Generic Modal
const settingsOverlay = document.getElementById('settings-overlay');
function openSettings() { settingsOverlay?.classList.remove('hidden'); }
function closeSettings() { settingsOverlay?.classList.add('hidden'); }
document.getElementById('open-settings-btn')?.addEventListener('click', openSettings);
document.getElementById('settings-close')?.addEventListener('click', closeSettings);
settingsOverlay?.addEventListener('click', e => { if (e.target === settingsOverlay) closeSettings(); });

const modalOverlay = document.getElementById('modal-overlay');
function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  modalOverlay.classList.remove('hidden');
}
function closeModal() {
  modalOverlay.classList.add('hidden');
  document.getElementById('modal-body').innerHTML = '';
}
document.getElementById('modal-close').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

// Option 1 Navigation with Per-Pillar Tab Memory
const CAL_ICO = '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
let activeGroup = 'deck';
let activeSub = 'overview';
const lastSubByGroup = { deck: 'overview', repertoire: 'overview', craft: 'overview', calendar: 'calendar' };
const GROUPS = {
  deck: { label: 'Deck', subs: [{ id: 'overview', label: 'Overview' }, { id: 'chart', label: 'Chart' }, { id: 'drill', label: 'Drill' }, { id: 'lab', label: 'Aronson' }, { id: 'acaan', label: 'ACAAN' }, { id: 'faro', label: 'Faro' }] },
  repertoire: { label: 'Repertoire', subs: [{ id: 'overview', label: 'Overview' }, { id: 'routines', label: 'Routines' }, { id: 'catalog', label: 'Catalog' }, { id: 'sleights', label: 'Sleights' }] },
  craft: { label: 'Craft', subs: [{ id: 'overview', label: 'Overview' }, { id: 'presentation', label: 'Scripts' }, { id: 'theory', label: 'Theory' }] },
  calendar: { label: 'Calendar', subs: [] }
};

function navigate(group, sub = null) {
  const prevGroup = activeGroup;
  const g = GROUPS[group];
  if (!g) return;
  let targetSub = sub;
  if (!targetSub) {
    if (prevGroup === group && g.subs.length && activeSub !== g.subs[0].id) {
      targetSub = g.subs[0].id;
    } else {
      targetSub = lastSubByGroup[group] || (g.subs[0] ? g.subs[0].id : group);
    }
  }
  activeGroup = group;
  activeSub = targetSub;
  lastSubByGroup[group] = targetSub;
  document.body.setAttribute('data-pillar', group);
  closeSettings();

  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.group === group));

  const bar = document.getElementById('subtab-bar');
  if (g.subs.length) {
    bar.classList.remove('hidden');
    bar.innerHTML = g.subs.map(s => `<button type="button" data-sub="${s.id}" class="subtab-btn ${activeSub === s.id ? 'active' : ''}">${s.label}</button>`).join('');
    bar.querySelectorAll('[data-sub]').forEach(btn => btn.addEventListener('click', () => navigate(group, btn.dataset.sub)));
  } else {
    bar.classList.add('hidden');
    bar.innerHTML = '';
  }

  const subObj = g.subs.find(s => s.id === activeSub);
  const subTitleEl = document.getElementById('mobile-header-subtitle');
  if (subTitleEl) subTitleEl.textContent = subObj ? `${g.label} • ${subObj.label}` : g.label;

  document.querySelectorAll('.view-panel').forEach(p => p.classList.add('hidden'));
  if (group === 'deck') {
    if (activeSub === 'overview') {
      document.getElementById('tab-deck-home').classList.remove('hidden');
      renderDeckOverview();
    } else if (activeSub === 'faro') {
      document.getElementById('tab-faro').classList.remove('hidden');
    } else {
      document.getElementById('tab-stack').classList.remove('hidden');
      ['chart','drill','lab','acaan'].forEach(m => { const el = document.getElementById('stack-mode-' + m); if (el) el.classList.toggle('hidden', m !== activeSub); });
      if (activeSub === 'lab') initAronsonLab();
    }
  } else if (group === 'repertoire') {
    if (activeSub === 'overview') {
      document.getElementById('tab-rep-home').classList.remove('hidden');
      renderRepOverview();
    } else {
      document.getElementById('tab-' + activeSub).classList.remove('hidden');
      if (activeSub === 'routines') renderRoutines();
      if (activeSub === 'sleights') renderSleights();
    }
  } else if (group === 'craft') {
    if (activeSub === 'overview') {
      document.getElementById('tab-craft-home').classList.remove('hidden');
      renderCraftOverview();
    } else if (activeSub === 'presentation') {
      document.getElementById('tab-presentation').classList.remove('hidden');
      renderPresentation();
    } else {
      document.getElementById('tab-theory').classList.remove('hidden');
      theoryMode = 'principles';
      document.getElementById('theory-book-select').classList.remove('hidden');
      renderTheory();
    }
  } else if (group === 'calendar') {
    document.getElementById('tab-calendar').classList.remove('hidden');
    renderCalendar();
  }
}

document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => navigate(b.dataset.group)));
document.getElementById('mobile-locked-pill')?.addEventListener('click', () => navigate('deck', 'drill'));

// Stack Trainer
let stackSuitFilter = 'ALL';
let stackSplitView = 'full';
let selectedMirrorPos = null;
let showPegs = true;

function setStackSplit(sp) {
  stackSplitView = sp;
  document.querySelectorAll('.stack-split-btn').forEach(b => b.classList.toggle('primary', b.dataset.stackSplit === sp));
  renderStackChart();
}
document.querySelectorAll('.stack-split-btn').forEach(b => b.addEventListener('click', () => setStackSplit(b.dataset.stackSplit)));

function renderStackChart() {
  const q = document.getElementById('stack-search').value.trim().toLowerCase();
  const container = document.getElementById('stack-chart-container');
  container.innerHTML = '';

  const mb = document.getElementById('mirror-banner');
  const cm = document.getElementById('clear-mirror-btn');
  if (selectedMirrorPos) {
    const mp = 53 - selectedMirrorPos;
    mb.classList.remove('hidden');
    cm.classList.remove('hidden');
    mb.innerHTML = `<div class="row wrap"><strong>Mirror Pair:</strong> #${selectedMirrorPos} ${renderBikeChip(ACTIVE_STACK[selectedMirrorPos - 1])} ↔ #${mp} ${renderBikeChip(ACTIVE_STACK[mp - 1])}</div>`;
  } else {
    mb.classList.add('hidden');
    cm.classList.add('hidden');
  }

  const secs = stackSplitView === 'full'
    ? [{ label: 'Full Stack (1–52)', s: 0, e: 52 }]
    : stackSplitView === 'halves'
    ? [{ label: 'Top Half (1–26)', s: 0, e: 26 }, { label: 'Bottom Half (27–52)', s: 26, e: 52 }]
    : [{ label: 'Q1 (1–13)', s: 0, e: 13 }, { label: 'Q2 (14–26)', s: 13, e: 26 }, { label: 'Q3 (27–39)', s: 26, e: 39 }, { label: 'Q4 (40–52)', s: 39, e: 52 }];

  secs.forEach(sec => {
    const items = [];
    for (let i = sec.s; i < sec.e; i++) {
      const code = ACTIVE_STACK[i];
      const pos = i + 1;
      const c = parseCard(code);
      const note = state.stackNotes[code] || '';
      if (stackSuitFilter !== 'ALL' && c.suit !== stackSuitFilter) continue;
      if (q && !(code.toLowerCase().includes(q) || String(pos) === q || note.toLowerCase().includes(q))) continue;
      items.push({ code, pos, note });
    }
    if (!items.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'col';
    wrap.innerHTML = `<div class="row-between"><h3 class="section-label">${sec.label}</h3><span class="muted" style="font-size:11px;">${items.filter(x => state.lockedCards[x.code] === 'locked').length}/${items.length} locked</span></div><div class="grid-stack"></div>`;
    const grid = wrap.querySelector('.grid-stack');
    items.forEach(({ code, pos, note }) => {
      const st = state.lockedCards[code] || '';
      const isMir = selectedMirrorPos && (pos === selectedMirrorPos || pos === 53 - selectedMirrorPos);
      const el = document.createElement('div');
      el.className = `stack-tile ${isMir ? 'mirror' : st}`;
      el.innerHTML = `<div class="stack-tile-wrap grow" data-mir="${pos}">
          <div class="row" style="gap:6px;"><span class="mono muted" style="font-size:11px;font-weight:700;width:24px;">#${pos}</span>${renderBikeChip(code)}</div>
          ${showPegs && note ? `<div class="stack-peg-line" title="${esc(note)}">${esc(note)}</div>` : ''}
        </div>
        <div class="row shrink0" style="gap:4px;">
          <button data-note-card="${code}" class="icon-btn sm muted" title="Peg note">✎</button>
          <button data-lock-card="${code}" class="icon-btn sm ${st === 'locked' ? 'green' : st === 'needs' ? 'gold' : 'dim'}" style="font-weight:700;">${st === 'locked' ? '✓' : st === 'needs' ? '!' : '○'}</button>
        </div>`;
      el.querySelector('[data-mir]').addEventListener('click', () => { selectedMirrorPos = selectedMirrorPos === pos ? null : pos; renderStackChart(); });
      el.querySelector('[data-lock-card]').addEventListener('click', e => {
        e.stopPropagation();
        if (!st) state.lockedCards[code] = 'locked';
        else if (st === 'locked') state.lockedCards[code] = 'needs';
        else delete state.lockedCards[code];
        saveState(); renderStackChart();
      });
      el.querySelector('[data-note-card]').addEventListener('click', e => {
        e.stopPropagation();
        openModal(`Peg / Mnemonic: #${pos} (${code})`, `<form id="sn-form" class="col"><textarea name="note" rows="3" class="textarea" placeholder="Peg or mnemonic...">${esc(state.stackNotes[code] || '')}</textarea><button type="submit" class="btn primary full">Save</button></form>`);
        document.getElementById('sn-form').addEventListener('submit', ev => {
          ev.preventDefault();
          const v = new FormData(ev.target).get('note').trim();
          if (v) state.stackNotes[code] = v; else delete state.stackNotes[code];
          saveState(); renderStackChart(); closeModal();
        });
      });
      grid.appendChild(el);
    });
    container.appendChild(wrap);
  });
}
document.getElementById('stack-search').addEventListener('input', renderStackChart);
document.getElementById('toggle-pegs-btn').addEventListener('click', e => {
  showPegs = !showPegs;
  e.target.textContent = showPegs ? 'Hide Pegs' : 'Show Pegs';
  renderStackChart();
});
document.getElementById('peg-key-btn')?.addEventListener('click', () => {
  const digits = [
    ['0', 'S, Z', 'Zero'],
    ['1', 'T, D', '1 downstroke (t)'],
    ['2', 'N', '2 downstrokes (n)'],
    ['3', 'M', '3 downstrokes (m)'],
    ['4', 'R', 'fouR'],
    ['5', 'L', 'L = 50 in Roman'],
    ['6', 'J, Ch, Sh', 'J mirrors 6'],
    ['7', 'K, hard G/C', 'Two 7s form K'],
    ['8', 'F, V', 'Cursive f has 2 loops'],
    ['9', 'P, B', 'P mirrors 9']
  ];
  openModal('Phonetic Peg Key (Major System)', `
    <div class="col" style="gap:12px;">
      <div class="grid-2-fixed" style="gap:6px;">
        ${digits.map(([d, s, h]) => `<div class="subcard" style="padding:7px 10px;gap:2px;"><div class="row-between"><strong class="mono gold">${d}</strong><strong style="font-size:12px;">${s}</strong></div><div class="dim" style="font-size:10px;">${h}</div></div>`).join('')}
      </div>
      <div class="subcard" style="font-size:12px;gap:4px;">
        <div class="section-label">Card Word Rule (Lorayne / Aronson)</div>
        <div><strong>Spot Cards:</strong> Suit letter (C, H, S, D) + value sound (A=1, 10=0).</div>
        <div><strong>Jacks:</strong> Club, Heart, Spade, Diamond.</div>
        <div><strong>Queens:</strong> Cream, Queen, Steam, Dream.</div>
        <div><strong>Kings:</strong> King, Hinge, Sing, Drink.</div>
      </div>
      <div class="col" style="gap:6px;">
        <div class="row-between">
          <div class="section-label">1–52 Major System Pegs</div>
          <button type="button" id="fill-major-pegs-btn" class="btn sm primary">Fill Empty Pegs</button>
        </div>
        <div class="peg-ref-grid">
          ${MAJOR_SYSTEM_PEGS.map((w, i) => `<div><span class="mono muted">#${i + 1}</span> <strong>${w}</strong></div>`).join('')}
        </div>
      </div>
      <p class="muted" style="margin:0;font-size:11px;">Filling empty pegs preserves any custom notes you already saved. Tap <strong>✎</strong> on any tile to customize.</p>
    </div>
  `);
  document.getElementById('fill-major-pegs-btn')?.addEventListener('click', () => {
    let added = 0;
    ACTIVE_STACK.forEach((code, idx) => {
      if (!(state.stackNotes[code] || '').trim()) {
        state.stackNotes[code] = MAJOR_SYSTEM_PEGS[idx] || '';
        added++;
      }
    });
    saveState();
    renderStackChart();
    if (activeGroup === 'deck' && activeSub === 'overview') renderDeckOverview();
    closeModal();
    showToast(added ? `Filled ${added} empty Major System peg${added === 1 ? '' : 's'}.` : 'All 52 cards already have peg notes.');
  });
});
document.getElementById('clear-mirror-btn').addEventListener('click', () => { selectedMirrorPos = null; renderStackChart(); });
function syncSuitButtons() {
  document.querySelectorAll('.suit-filter-btn').forEach(btn => {
    const active = btn.dataset.suitFilter === stackSuitFilter;
    btn.classList.remove('all');
    btn.classList.toggle('active-suit', active);
  });
}
document.querySelectorAll('.suit-filter-btn').forEach(b => b.addEventListener('click', () => {
  stackSuitFilter = b.dataset.suitFilter;
  syncSuitButtons();
  renderStackChart();
}));

// Flashcard Drill
let quizType = 'card-to-pos';
let currentDrill = { mode: 'card-to-pos', pos: 1, code: ACTIVE_STACK[0] };
let drillStreak = 0, drillCorrect = 0, drillTotal = 0;

function getDrillRange() {
  return { all:[0,51], h1:[0,25], h2:[26,51], q1:[0,12], q2:[13,25], q3:[26,38], q4:[39,51] }[document.getElementById('drill-range').value] || [0,51];
}
function loadNextDrill() {
  const rv = document.getElementById('drill-range').value;
  let pool = [];
  if (rv === 'needs') {
    for (let i = 0; i < 52; i++) {
      if (state.lockedCards[ACTIVE_STACK[i]] !== 'locked') pool.push(i);
    }
    if (!pool.length) pool = Array.from({ length: 52 }, (_, i) => i);
  } else if (rv === 'aces') {
    for (let i = 0; i < 52; i++) { if (ACTIVE_STACK[i].startsWith('A')) pool.push(i); }
  } else if (rv === 'courts') {
    for (let i = 0; i < 52; i++) { if (['J','Q','K'].includes(ACTIVE_STACK[i].slice(0, -1))) pool.push(i); }
  } else {
    const [a, b] = getDrillRange();
    for (let i = a; i <= b; i++) pool.push(i);
  }
  const idx = pool[Math.floor(Math.random() * pool.length)];
  const mode = quizType === 'mixed'
    ? (Math.random() < 0.5 ? 'card-to-pos' : 'pos-to-card')
    : quizType;
  const dir = Math.random() < 0.5 ? 1 : -1;
  currentDrill = { mode, pos: idx + 1, code: ACTIVE_STACK[idx], dir, startMs: performance.now() };
  const _sb = document.getElementById('drill-speed-badge'); if (_sb) _sb.classList.add('hidden');
  const frame = document.getElementById('drill-card-frame');
  const inp = document.getElementById('drill-input');
  document.getElementById('drill-hint-text').textContent = '';
  document.getElementById('drill-feedback').classList.add('hidden');
  document.getElementById('drill-answer-area').classList.remove('hidden');
  inp.value = '';
  if (mode === 'card-to-pos') {
    frame.className = 'drill-frame face';
    frame.innerHTML = renderLargeBikeCard(currentDrill.code);
    inp.placeholder = 'Position (1–52)';
    inp.inputMode = 'numeric';
  } else if (mode === 'pos-to-card') {
    frame.className = 'drill-frame pos';
    frame.innerHTML = `<span class="section-label">Position</span><div style="font-size:56px;font-weight:800;color:var(--text);">#${currentDrill.pos}</div>`;
    inp.placeholder = 'e.g. AS, 10H';
    inp.inputMode = 'text';
  } else if (mode === 'mirror') {
    frame.className = 'drill-frame pos';
    frame.innerHTML = `<span class="section-label">Mirror Pair</span><div style="font-size:52px;font-weight:800;color:var(--text);">#${currentDrill.pos}</div><div class="muted" style="font-size:11px;margin-top:6px;">53 − ${currentDrill.pos} = ?</div>`;
    inp.placeholder = 'Mirror pos (1–52)';
    inp.inputMode = 'numeric';
  } else {
    frame.className = 'drill-frame face';
    frame.innerHTML = renderLargeBikeCard(currentDrill.code);
    inp.placeholder = dir === 1 ? 'Next card (e.g. 7H)' : 'Prev card (e.g. 7H)';
    inp.inputMode = 'text';
    document.getElementById('drill-hint-text').textContent = dir === 1 ? 'What card comes AFTER this?' : 'What card comes BEFORE this?';
  }
}
function normCard(s) {
  return s.trim().toUpperCase().replace('♠','S').replace('♦','D').replace('♣','C').replace('♥','H').replace(/\s+/g,'');
}
function checkDrill() {
  const raw = document.getElementById('drill-input').value;
  if (!raw.trim()) return;
  let ok = false;
  let ansHtml = `#${currentDrill.pos} = ${renderBikeChip(currentDrill.code)}`;
  if (currentDrill.mode === 'card-to-pos') {
    ok = parseInt(raw, 10) === currentDrill.pos;
  } else if (currentDrill.mode === 'pos-to-card') {
    ok = normCard(raw) === currentDrill.code;
  } else if (currentDrill.mode === 'mirror') {
    const mp = 53 - currentDrill.pos;
    ok = parseInt(raw, 10) === mp;
    ansHtml = `#${currentDrill.pos} ↔ #${mp} (${renderBikeChip(ACTIVE_STACK[mp - 1])})`;
  } else {
    const targetIdx = (currentDrill.pos - 1 + currentDrill.dir + 52) % 52;
    const targetCode = ACTIVE_STACK[targetIdx];
    ok = normCard(raw) === targetCode;
    ansHtml = `${currentDrill.dir === 1 ? 'After' : 'Before'} ${renderBikeChip(currentDrill.code)} → ${renderBikeChip(targetCode)}`;
  }
  drillTotal++;
  if (ok) { drillCorrect++; drillStreak++; } else drillStreak = 0;
  document.getElementById('drill-streak').textContent = drillStreak;
  document.getElementById('drill-accuracy').textContent = Math.round((drillCorrect / drillTotal) * 100) + '%';
  const fb = document.getElementById('drill-feedback');
  fb.className = `feedback-box ${ok ? 'ok' : 'bad'}`;
  const _elapsed = currentDrill.startMs ? ((performance.now() - currentDrill.startMs) / 1000) : 0;
  const _sb = document.getElementById('drill-speed-badge');
  if (_sb && _elapsed > 0) {
    const _cls = _elapsed <= 2.0 ? 'instant' : _elapsed <= 4.0 ? 'warn' : 'slow';
    const _lbl = _elapsed <= 2.0 ? 'Instant!' : _elapsed <= 4.0 ? 'Good' : 'Hesitated';
    _sb.className = 'speed-badge ' + _cls;
    _sb.textContent = `${_elapsed.toFixed(1)}s • ${_lbl}`;
  }
  document.getElementById('drill-feedback-msg').innerHTML = `<span class="${ok ? 'green' : 'red'}">${ok ? '✓ Correct!' : '✕ Actually:'}</span> ${ansHtml}`;
  document.getElementById('drill-answer-area').classList.add('hidden');
}
const speakBtn = document.getElementById('drill-speak-btn');
if (speakBtn) {
  speakBtn.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) { showToast('Speech not supported on this browser.'); return; }
    const c = parseCard(currentDrill.code);
    const suitName = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' }[c.suit];
    const rankName = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }[c.rank] || c.rank;
    const phrase = currentDrill.mode === 'pos-to-card' || currentDrill.mode === 'mirror'
      ? `Position ${currentDrill.pos}`
      : `${rankName} of ${suitName}`;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(phrase));
  });
}
document.getElementById('drill-submit').addEventListener('click', checkDrill);
document.getElementById('drill-input').addEventListener('keydown', e => { if (e.key === 'Enter') checkDrill(); });
document.getElementById('drill-next').addEventListener('click', loadNextDrill);
document.getElementById('drill-skip-btn').addEventListener('click', loadNextDrill);
document.getElementById('drill-range').addEventListener('change', loadNextDrill);
document.getElementById('drill-hint-btn').addEventListener('click', () => {
  const n = state.stackNotes[currentDrill.code];
  document.getElementById('drill-hint-text').textContent = n ? `Peg: ${n}` : `Mirror: #${53 - currentDrill.pos} (${ACTIVE_STACK[52 - currentDrill.pos]})`;
});
document.getElementById('drill-mark-locked').addEventListener('click', () => { state.lockedCards[currentDrill.code] = 'locked'; saveState(); renderStackChart(); showToast('Locked In!'); });
document.getElementById('drill-mark-needs').addEventListener('click', () => { state.lockedCards[currentDrill.code] = 'needs'; saveState(); renderStackChart(); showToast('Marked Needs Work'); });
document.querySelectorAll('.quiz-type-btn').forEach(b => b.addEventListener('click', () => {
  quizType = b.dataset.quizType;
  document.querySelectorAll('.quiz-type-btn').forEach(x => x.classList.toggle('primary', x === b));
  loadNextDrill();
}));

function initACAAN() {
  const sel = document.getElementById('acaan-card');
  sel.innerHTML = ACTIVE_STACK.map((c, i) => `<option value="${c}">${c} (#${i + 1})</option>`).join('');
  const upd = () => {
    const c = sel.value;
    const t = Math.max(1, Math.min(52, parseInt(document.getElementById('acaan-pos').value, 10) || 1));
    const cur = ACTIVE_STACK.indexOf(c) + 1;
    const off = (cur - t + 52) % 52;
    const cut = ACTIVE_STACK[(off - 1 + 52) % 52];
    document.getElementById('acaan-res-current').textContent = `#${cur}`;
    document.getElementById('acaan-res-offset').textContent = off === 0 ? 'None' : `${off} cards`;
    document.getElementById('acaan-res-cutcard').innerHTML = renderBikeChip(cut, 'lg');
  };
  sel.addEventListener('change', upd);
  document.getElementById('acaan-pos').addEventListener('input', upd);
  upd();
}

// Faro Lab
let faroBase = [...ACTIVE_STACK], faroDeck = [...ACTIVE_STACK], faroHist = [], dragCode = null, faroTapMode = false, faroTapPick = null;
function setFaroSeed(s) {
  faroBase = s === 'aronson' ? [...ACTIVE_STACK] : s === 'ndo' ? [...US_NDO] : [...SWAPPED_NDO];
  faroDeck = [...faroBase];
  faroHist = [];
  document.querySelectorAll('.faro-seed-btn').forEach(b => b.classList.toggle('primary', b.dataset.faroSeed === s));
  renderFaro();
}
function pushFaro(lbl, next) { faroHist.push({ lbl, prev: [...faroDeck] }); faroDeck = next; renderFaro(); }
function renderFaro() {
  document.getElementById('faro-step-count').textContent = faroHist.length;
  document.getElementById('faro-history').textContent = faroHist.length ? faroHist.map(h => h.lbl).join(' → ') : 'Start';
  let t = [...faroDeck], cyc = -1;
  for (let i = 1; i <= 8; i++) { t = applyOutFaro(t); if (t.join(',') === faroBase.join(',')) { cyc = i; break; } }
  document.getElementById('faro-target-ndo').textContent = cyc > 0 ? `${cyc} Out-Faro${cyc > 1 ? 's' : ''} to Base` : 'Custom order';
  const stackMatches = faroDeck.reduce((cnt, c, i) => cnt + (c === ACTIVE_STACK[i] ? 1 : 0), 0);
  const om = document.getElementById('faro-stack-match');
  if (om) om.textContent = `${stackMatches}/52 Aronson`;
  const grid = document.getElementById('faro-deck-grid');
  grid.innerHTML = '';
  faroDeck.forEach((code, idx) => {
    const sp = faroBase.indexOf(code) + 1;
    const cell = document.createElement('div');
    cell.draggable = true;
    cell.className = `faro-cell ${faroTapMode && faroTapPick === code ? 'tap-selected' : ''}`;
    cell.addEventListener('click', () => {
      if (!faroTapMode) return;
      if (!faroTapPick) {
        faroTapPick = code;
        renderFaro();
      } else if (faroTapPick === code) {
        faroTapPick = null;
        renderFaro();
      } else {
        const rest = faroDeck.filter(c => c !== faroTapPick);
        rest.splice(idx, 0, faroTapPick);
        const moved = faroTapPick;
        faroTapPick = null;
        pushFaro(`Move(${moved})`, rest);
      }
    });
    cell.innerHTML = `<div class="row" style="gap:6px;"><span class="mono muted" style="font-size:11px;width:20px;">${idx + 1}.</span>${renderBikeChip(code)}</div><span class="mono dim" style="font-size:10px;">←#${sp}</span>`;
    cell.addEventListener('dragstart', e => { dragCode = code; cell.classList.add('dragging'); e.dataTransfer.setData('text/plain', code); });
    cell.addEventListener('dragend', () => { dragCode = null; cell.classList.remove('dragging'); grid.querySelectorAll('.drop-target').forEach(x => x.classList.remove('drop-target')); });
    cell.addEventListener('dragover', e => { e.preventDefault(); cell.classList.add('drop-target'); });
    cell.addEventListener('dragleave', () => cell.classList.remove('drop-target'));
    cell.addEventListener('drop', e => {
      e.preventDefault(); cell.classList.remove('drop-target');
      const d = dragCode || e.dataTransfer.getData('text/plain');
      if (!d || d === code) return;
      const rest = faroDeck.filter(c => c !== d);
      rest.splice(idx, 0, d);
      pushFaro(`Move(${d})`, rest);
    });
    grid.appendChild(cell);
  });
}
document.querySelectorAll('.faro-seed-btn').forEach(b => b.addEventListener('click', () => setFaroSeed(b.dataset.faroSeed)));
document.getElementById('faro-out').addEventListener('click', () => pushFaro('O', applyOutFaro(faroDeck)));
document.getElementById('faro-in').addEventListener('click', () => pushFaro('I', applyInFaro(faroDeck)));
document.getElementById('faro-rev-out').addEventListener('click', () => pushFaro('O⁻¹', applyReverseOutFaro(faroDeck)));
document.getElementById('faro-rev-in').addEventListener('click', () => pushFaro('I⁻¹', applyReverseInFaro(faroDeck)));
document.getElementById('faro-undo').addEventListener('click', () => { if (faroHist.length) { faroDeck = faroHist.pop().prev; renderFaro(); } });
document.getElementById('faro-reset').addEventListener('click', () => { faroDeck = [...faroBase]; faroHist = []; renderFaro(); });
document.getElementById('faro-cut-btn').addEventListener('click', () => { const n = Math.max(1, Math.min(51, parseInt(document.getElementById('faro-cut-n').value, 10) || 26)); pushFaro(`Cut(${n})`, faroDeck.slice(n).concat(faroDeck.slice(0, n))); });
document.getElementById('faro-reverse-btn').addEventListener('click', () => pushFaro('Rev', [...faroDeck].reverse()));
document.getElementById('faro-set-base-btn').addEventListener('click', () => { faroBase = [...faroDeck]; faroHist = []; renderFaro(); showToast('Base locked.'); });
document.getElementById('faro-tap-mode-btn').addEventListener('click', e => {
  faroTapMode = !faroTapMode;
  faroTapPick = null;
  e.target.textContent = `Tap-to-Move: ${faroTapMode ? 'On' : 'Off'}`;
  e.target.classList.toggle('primary', faroTapMode);
  renderFaro();
});
document.getElementById('faro-copy-csv').addEventListener('click', () => { navigator.clipboard?.writeText(faroDeck.join(',')); showToast('CSV copied.'); });
document.getElementById('faro-import-btn').addEventListener('click', () => {
  openModal('Import CSV', `<form id="fi-form" class="col"><textarea name="csv" rows="4" class="textarea mono">${faroDeck.join(',')}</textarea><button type="submit" class="btn primary full">Load</button></form>`);
  document.getElementById('fi-form').addEventListener('submit', e => {
    e.preventDefault();
    const list = new FormData(e.target).get('csv').split(',').map(normCard).filter(c => US_NDO.includes(c));
    if (new Set(list).size !== 52) { showToast('Need 52 unique cards.'); return; }
    faroBase = [...list]; faroDeck = [...list]; faroHist = []; renderFaro(); closeModal(); showToast('Deck loaded.');
  });
});

// Catalog
function populateBookFilter() {
  const sel = document.getElementById('cat-book');
  const books = [...new Set(state.effects.map(e => e.book))].sort();
  sel.innerHTML = '<option value="ALL">All Books</option>' + books.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
}
document.getElementById('cat-filter-toggle').addEventListener('click', () => document.getElementById('cat-filters-drawer').classList.toggle('hidden'));
function getSleightNameById(id) { const s = state.sleights.find(x => x.id === id); return s ? s.name : id; }

function findCatalogEffectForWorking(we) {
  if (!we) return null;
  if (we.catalogEffectId) {
    const byId = state.effects.find(x => x.id === we.catalogEffectId);
    if (byId) return byId;
  }
  const t = (we.title || '').trim().toLowerCase();
  if (!t) return null;
  return state.effects.find(x => (x.name || '').trim().toLowerCase() === t) || null;
}

function buildBeatsFromCatalogEffect(catEf, existingBeats = []) {
  const steps = Array.isArray(catEf.steps) ? catEf.steps.filter(s => String(s || '').trim()) : [];
  const slIds = Array.isArray(catEf.sleightIds) ? catEf.sleightIds : [];
  const slObjs = slIds.map(id => ({ id, name: getSleightNameById(id) }));

  if (!steps.length) {
    return slObjs.map((sl, i) => {
      const prev = existingBeats[i] || {};
      return {
        sleightId: sl.id,
        move: sl.name,
        patter: prev.patter || '',
        cue: prev.cue || '',
        principle: prev.principle || '',
        landed: Boolean(prev.landed),
        fails: Number(prev.fails) || 0
      };
    });
  }

  const usedSl = new Set();
  const beats = steps.map((stepText, idx) => {
    const lower = stepText.toLowerCase();
    let matched = null;
    for (const sl of slObjs) {
      const keyWords = sl.name.toLowerCase().replace(/\(.*?\)/g, '').split(/[:—–-]/)[0].trim();
      const idWords = sl.id.replace(/-/g, ' ');
      if ((keyWords.length >= 4 && lower.includes(keyWords)) || (idWords.length >= 4 && lower.includes(idWords))) {
        matched = sl;
        usedSl.add(sl.id);
        break;
      }
    }
    const prev = existingBeats[idx] || {};
    const keepMove = !matched && prev.move && prev.move !== `Step ${idx + 1}`;
    return {
      sleightId: matched ? matched.id : (keepMove ? (prev.sleightId || '') : ''),
      move: matched ? matched.name : (keepMove ? prev.move : `Step ${idx + 1}`),
      patter: prev.patter || '',
      cue: stepText,
      principle: prev.principle || '',
      landed: Boolean(prev.landed),
      fails: Number(prev.fails) || 0
    };
  });

  // Ensure every catalog sleight is attached to at least one beat
  const leftover = slObjs.filter(sl => !usedSl.has(sl.id));
  leftover.forEach(sl => {
    const openBeat = beats.find(b => !b.sleightId);
    if (openBeat) {
      openBeat.sleightId = sl.id;
      openBeat.move = sl.name;
    } else {
      beats.push({ sleightId: sl.id, move: sl.name, patter: '', cue: '', principle: '', landed: false, fails: 0 });
    }
  });
  return beats;
}

function createWorkingEffectFromCatalog(ef) {
  return {
    id: makeId('we'),
    catalogEffectId: ef.id,
    title: ef.name,
    book: `${ef.book}${ef.page ? ' • ' + ef.page : ''}`,
    setup: ef.setup || 'Impromptu',
    gaff: ef.gaffed || 'Ungaffed',
    venue: ef.venue || 'Standing',
    stackImpact: ef.stackImpact || 'N/A',
    audit: { threeSentence: '', mustBelieve: '', criticalInterval: '', angles: '', out: '' },
    beats: buildBeatsFromCatalogEffect(ef)
  };
}

function renderCatalog() {
  const q = document.getElementById('cat-search').value.trim().toLowerCase();
  const book = document.getElementById('cat-book').value;
  const venue = document.getElementById('cat-venue').value;
  const gaff = document.getElementById('cat-gaff').value;
  const setup = document.getElementById('cat-stack-req').value;
  const impact = document.getElementById('cat-stack-impact').value;
  const diff = document.getElementById('cat-diff').value;
  const ac = [book,venue,gaff,setup,impact,diff].filter(v => v !== 'ALL').length;
  const badge = document.getElementById('cat-filter-badge');
  badge.textContent = ac;
  badge.classList.toggle('hidden', ac === 0);

  const list = state.effects.filter(e => {
    if (book !== 'ALL' && e.book !== book) return false;
    if (venue !== 'ALL') {
      const ev = (e.venue || '').toLowerCase();
      if (venue === 'Standing-Friendly') {
        if (!ev.includes('standing')) return false;
      } else if (ev !== venue.toLowerCase()) {
        return false;
      }
    }
    if (gaff !== 'ALL' && !(e.gaffed || '').toLowerCase().startsWith(gaff.toLowerCase())) return false;
    if (setup !== 'ALL' && !(e.setup || '').toLowerCase().includes(setup.toLowerCase())) return false;
    if (impact !== 'ALL' && !(e.stackImpact || '').toLowerCase().includes(impact.toLowerCase())) return false;
    if (diff !== 'ALL' && (e.difficulty || '') !== diff) return false;
    const stepsTxt = (e.steps || []).join(' ');
    if (q && !`${e.name} ${e.book} ${e.page} ${e.summary} ${stepsTxt} ${(e.sleightIds || []).map(getSleightNameById).join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });
  document.getElementById('catalog-match-pill').textContent = String(list.length);
  const el = document.getElementById('catalog-list');
  el.innerHTML = '';
  const diffCls = d => d === 'Beginner' ? 'diff-beg' : d === 'Intermediate' ? 'diff-int' : d === 'Advanced' ? 'diff-adv' : '';
  list.forEach(e => {
    const card = document.createElement('div');
    card.className = 'card';
    const imp = e.stackImpact || '';
    const impCls = imp.toLowerCase().includes('preserves') ? 'green' : imp.toLowerCase().includes('destroys') ? 'warn' : '';
    const steps = Array.isArray(e.steps) ? e.steps.filter(Boolean) : [];
    card.innerHTML = `<div class="col grow">
      <div class="row-start">
        <div>
          <h3 style="margin:0;font-size:14px;color:var(--text);">${esc(e.name)}</h3>
          <p style="margin:2px 0 0;font-size:11px;color:var(--pillar-repertoire);font-weight:600;">${esc(e.book)}${e.page ? ' • ' + esc(e.page) : ''}</p>
        </div>
        <span class="pill ${diffCls(e.difficulty)}">${esc(e.difficulty || '—')}</span>
      </div>
      <div class="row wrap" style="gap:5px;">
        ${e.venue ? `<span class="pill">${esc(e.venue)}</span>` : ''}
        ${imp && imp !== 'N/A' ? `<span class="pill ${impCls}">${esc(imp)}</span>` : ''}
        ${steps.length ? `<span class="pill">${steps.length} Steps</span>` : ''}
      </div>
      <p style="margin:0;font-size:12px;color:var(--muted);">${esc(e.summary)}</p>
      ${steps.length ? `
        <details class="cat-steps-box">
          <summary>Steps (${steps.length})</summary>
          <ol class="cat-steps-list">${steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol>
        </details>
      ` : ''}
      ${(e.sleightIds || []).length ? `<div class="row wrap" style="gap:4px;margin-top:4px;">${(e.sleightIds || []).map(sid => {
        const sObj = state.sleights.find(x => x.id === sid);
        const sName = sObj ? sObj.name : sid;
        const lv = sObj ? (Number(sObj.proficiency) || 0) : 0;
        return `<button type="button" data-cat-sl="${esc(sid)}" class="sl-pill-btn ${lv > 0 ? 'lv' + lv : ''}" title="Click to drill or rate sleight">${esc(sName)}${lv > 0 ? ` (${lv}/5)` : ''}</button>`;
      }).join('')}</div>` : ''}
    </div>
    <div class="row-between divider-top">
      <div class="row">
        <button data-send-r="${esc(e.id)}" class="btn sm primary">→ Pool</button>
        ${state.routines.length ? `<button data-send-rt="${esc(e.id)}" class="btn sm gold-outline">+ Routine</button>` : ''}
        <button data-sched-ef="${esc(e.id)}" class="btn sm" title="Schedule">${CAL_ICO}</button>
      </div>
      <div class="row"><button data-edit-e="${esc(e.id)}" class="text-btn">Edit</button><button data-del-e="${esc(e.id)}" class="text-btn danger">Del</button></div>
    </div>`;
    el.appendChild(card);
  });
  el.querySelectorAll('[data-cat-sl]').forEach(b => b.addEventListener('click', () => {
    const sObj = state.sleights.find(x => x.id === b.dataset.catSl);
    if (sObj) openEditSleightModal(sObj);
  }));
  el.querySelectorAll('[data-edit-e]').forEach(b => b.addEventListener('click', () => { const ef = state.effects.find(x => x.id === b.dataset.editE); if (ef) openEffectModal(ef); }));
  el.querySelectorAll('[data-del-e]').forEach(b => b.addEventListener('click', () => { state.effects = state.effects.filter(x => x.id !== b.dataset.delE); saveState(); renderCatalog(); }));
  el.querySelectorAll('[data-sched-ef]').forEach(b => b.addEventListener('click', () => { const ef = state.effects.find(x => x.id === b.dataset.schedEf); if (ef) openScheduleModal('effect', ef.id, ef.name); }));
  el.querySelectorAll('[data-send-r]').forEach(b => b.addEventListener('click', () => {
    const ef = state.effects.find(x => x.id === b.dataset.sendR);
    if (!ef) return;
    const we = createWorkingEffectFromCatalog(ef);
    state.workingEffects.unshift(we);
    effectCollapsedMap.set(we.id, false);
    saveState(); navigate('repertoire', 'routines'); showToast(`Added "${ef.name}" with ${we.beats.length} beat${we.beats.length === 1 ? '' : 's'} to Pool.`);
  }));
  el.querySelectorAll('[data-send-rt]').forEach(b => b.addEventListener('click', () => {
    const ef = state.effects.find(x => x.id === b.dataset.sendRt);
    if (!ef) return;
    if (state.routines.length === 1) {
      const r = state.routines[0];
      const we = createWorkingEffectFromCatalog(ef);
      r.effects = r.effects || [];
      r.effects.push(we);
      effectCollapsedMap.set(we.id, false);
      saveState(); navigate('repertoire', 'routines'); showToast(`Added "${ef.name}" to "${r.title}".`);
      return;
    }
    openModal(`Add "${ef.name}" to Routine`, `<div class="col">${state.routines.map(r => `<button type="button" data-pick-rt="${esc(r.id)}" class="hub-list-row" style="width:100%;text-align:left;"><strong>${esc(r.title)}</strong><span class="muted">${(r.effects || []).length} effects →</span></button>`).join('')}</div>`);
    document.querySelectorAll('[data-pick-rt]').forEach(btn => btn.addEventListener('click', () => {
      const r = state.routines.find(x => x.id === btn.dataset.pickRt);
      if (!r) return;
      const we = createWorkingEffectFromCatalog(ef);
      r.effects = r.effects || [];
      r.effects.push(we);
      effectCollapsedMap.set(we.id, false);
      saveState(); closeModal(); navigate('repertoire', 'routines'); showToast(`Added "${ef.name}" to "${r.title}".`);
    }));
  }));
}
['cat-search','cat-book','cat-venue','cat-gaff','cat-stack-req','cat-stack-impact','cat-diff'].forEach(id => document.getElementById(id).addEventListener(id === 'cat-search' ? 'input' : 'change', renderCatalog));
function openEffectModal(existing = null) {
  const e = existing || { id:'', name:'', book:'', page:'', venue:'Standing', gaffed:'Ungaffed', setup:'Impromptu', stackImpact:'Preserves Stack', difficulty:'Intermediate', summary:'', steps:[], sleightIds:[] };
  const slText = (e.sleightIds || []).map(getSleightNameById).join(', ');
  const stepsText = (e.steps || []).join('\n');
  openModal(existing ? 'Edit Effect' : 'New Effect', `
    <form id="ef-form" class="col">
      <input name="name" required class="input" value="${esc(e.name)}" placeholder="Effect name" />
      <div class="grid-2-fixed">
        <input name="book" class="input" value="${esc(e.book)}" placeholder="Book" />
        <input name="page" class="input" value="${esc(e.page)}" placeholder="Page" />
      </div>
      <div class="grid-2-fixed">
        <select name="venue" class="select">
          <option value="Standing" ${e.venue === 'Standing' ? 'selected' : ''}>Standing</option>
          <option value="Table" ${e.venue === 'Table' ? 'selected' : ''}>Table</option>
          <option value="Standing or Table" ${e.venue === 'Standing or Table' ? 'selected' : ''}>Standing or Table</option>
        </select>
        <select name="difficulty" class="select">
          <option value="Beginner" ${e.difficulty === 'Beginner' ? 'selected' : ''}>Beginner</option>
          <option value="Intermediate" ${e.difficulty === 'Intermediate' ? 'selected' : ''}>Intermediate</option>
          <option value="Advanced" ${e.difficulty === 'Advanced' ? 'selected' : ''}>Advanced</option>
        </select>
      </div>
      <div class="grid-2-fixed">
        <input name="gaffed" class="input" value="${esc(e.gaffed || 'Ungaffed')}" placeholder="Gaffs (e.g. Ungaffed)" />
        <input name="setup" class="input" value="${esc(e.setup || 'Impromptu')}" placeholder="Setup" />
      </div>
      <select name="stackImpact" class="select">
        <option value="Preserves Stack" ${e.stackImpact === 'Preserves Stack' ? 'selected' : ''}>Preserves Stack</option>
        <option value="Destroys Stack" ${e.stackImpact === 'Destroys Stack' ? 'selected' : ''}>Destroys Stack</option>
        <option value="Preserves NDO" ${e.stackImpact === 'Preserves NDO' ? 'selected' : ''}>Preserves NDO</option>
        <option value="N/A" ${e.stackImpact === 'N/A' ? 'selected' : ''}>N/A</option>
      </select>
      <input name="sleights" list="sleights-datalist" class="input" value="${esc(slText)}" placeholder="Sleights (comma-separated)" />
      <textarea name="summary" rows="2" class="textarea" placeholder="Summary">${esc(e.summary)}</textarea>
      <textarea name="steps" rows="4" class="textarea" placeholder="Step-by-step breakdown (one step per line)">${esc(stepsText)}</textarea>
      <button type="submit" class="btn primary full">Save Effect</button>
    </form>
  `);
  document.getElementById('ef-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const rawSl = String(fd.get('sleights') || '').split(',').map(s => s.trim()).filter(Boolean);
    const sleightIds = rawSl.map(name => {
      const found = state.sleights.find(s => s.name.toLowerCase() === name.toLowerCase() || s.id === name);
      if (found) return found.id;
      const newId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || makeId('sl');
      state.sleights.push({ id: newId, name, category: 'Custom', difficulty: fd.get('difficulty'), sources: [], proficiency: 0, myNote: '' });
      return newId;
    });
    const steps = String(fd.get('steps') || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const obj = {
      ...e,
      id: existing ? existing.id : `custom::${Date.now()}`,
      name: fd.get('name').trim(),
      book: fd.get('book').trim(),
      page: fd.get('page').trim(),
      venue: fd.get('venue'),
      difficulty: fd.get('difficulty'),
      gaffed: fd.get('gaffed').trim() || 'Ungaffed',
      setup: fd.get('setup').trim() || 'Impromptu',
      stackImpact: fd.get('stackImpact'),
      sleightIds,
      steps,
      summary: fd.get('summary').trim()
    };
    if (existing) { const i = state.effects.findIndex(x => x.id === existing.id); if (i >= 0) state.effects[i] = obj; }
    else state.effects.unshift(obj);
    deriveMissingSleightDifficulties(state.sleights, state.effects);
    saveState(); populateBookFilter(); renderCatalog(); renderSleights({ keepOrder: true }); closeModal(); showToast('Effect saved.');
  });
}
document.getElementById('cat-new-effect-btn').addEventListener('click', () => openEffectModal());
document.getElementById('cat-import-json-btn').addEventListener('click', () => {
  const fi = document.getElementById('hidden-file-input');
  fi.onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const doc = JSON.parse(r.result);
        const list = Array.isArray(doc) ? doc : (doc.effects || []);
        let added = 0;
        list.forEach(item => {
          if (!item.name) return;
          const id = item.id || `imp::${Date.now()}-${Math.random().toString(36).slice(2,5)}`;
          if (!state.effects.some(x => x.id === id || (x.name === item.name && x.book === item.book))) {
            state.effects.unshift({ ...item, id, book: item.book || doc.book || 'Imported', sleightIds: item.sleightIds || [] });
            added++;
          }
        });
        saveState(); populateBookFilter(); renderCatalog(); showToast(`Imported ${added} effect(s).`);
      } catch (err) { showToast('Could not parse JSON.'); }
    };
    r.readAsText(file); fi.value = '';
  };
  fi.click();
});


// Pass 3 Helpers: Readiness, Stack Flow, Effect Audit & Pre-Show Setup Sheet
function findSleightForBeat(b) {
  if (!b) return null;
  if (b.sleightId) {
    const byId = state.sleights.find(x => x.id === b.sleightId);
    if (byId) return byId;
  }
  const m = (b.move || '').trim().toLowerCase();
  if (!m) return null;
  return state.sleights.find(x => x.name.toLowerCase() === m) || null;
}

function effectWeakestLevel(ef) {
  const levels = (ef.beats || [])
    .map(b => findSleightForBeat(b))
    .filter(Boolean)
    .map(s => Number(s.proficiency) || 0);
  if (!levels.length) return null;
  return Math.min(...levels);
}

function routineWeakestLevel(r) {
  const levels = (r.effects || [])
    .map(ef => effectWeakestLevel(ef))
    .filter(v => v !== null);
  if (!levels.length) return null;
  return Math.min(...levels);
}

function routineStackWarnings(r) {
  const warnings = [];
  let stackBrokenBy = null;
  let firstVenue = null;
  (r.effects || []).forEach((ef, idx) => {
    const setup = String(ef.setup || '').toLowerCase();
    const impact = String(ef.stackImpact || '').toLowerCase();
    const venue = String(ef.venue || '').toLowerCase();
    if (stackBrokenBy && (setup.includes('full stack') || setup.includes('ndo'))) {
      warnings.push(`⚠ Effect ${idx + 1} (${ef.title}) needs a stack, broken by ${stackBrokenBy}`);
    }
    if (impact.includes('destroys') || impact.includes('breaks')) {
      stackBrokenBy = `Effect ${idx + 1} (${ef.title})`;
    }
    if (venue && venue !== 'standing or table') {
      if (!firstVenue) firstVenue = venue;
      else if (firstVenue !== venue) {
        warnings.push(`⚠ Venue switch at Effect ${idx + 1} (${ef.title})`);
      }
    }
  });
  return warnings;
}


// Pass 6: Designing Miracles Scorecard, Theory Tag Picker & Performance Telemetry
const DM_CHECKS = [
  { key: 'criticalInterval', label: 'Critical Interval minimized', tip: 'No suspicious handling between initial state and climax.' },
  { key: 'displacement', label: 'Time or Spatial Displacement', tip: 'Dirty work happens before/after the expected moment or away from the reveal.' },
  { key: 'noContact', label: 'No-Contact / Physical Barrier', tip: 'Origin and destination stay cleanly separated.' },
  { key: 'conservation', label: 'Conservation Principle', tip: 'Not revealing extra knowledge that tips the method.' },
  { key: 'falseFrame', label: 'False Frame / No Backtracking', tip: 'Cancels the first logical theory without a kicker that exposes it.' }
];

function dmScoreCount(ef) {
  const dm = (ef && ef.audit && ef.audit.dmChecks) || {};
  return DM_CHECKS.reduce((sum, c) => sum + (dm[c.key] ? 1 : 0), 0);
}

function openTheoryQuickView(title) {
  const t = state.theory.find(x => (x.title || '').toLowerCase() === String(title || '').toLowerCase());
  if (!t) { showToast(`No theory note found for "${title}".`); return; }
  openModal(t.title, `
    <div class="col">
      <div class="row wrap"><span class="pill gold">${esc(t.category || 'Theory')}</span><span class="muted" style="font-size:11px;">${esc(t.book || '')}${t.page ? ' • ' + esc(t.page) : ''}</span></div>
      <p style="margin:0;font-size:13px;line-height:1.5;color:var(--text);">${esc(t.summary)}</p>
      <button type="button" id="tqv-close" class="btn primary full">Close</button>
    </div>
  `);
  document.getElementById('tqv-close').addEventListener('click', closeModal);
}

function openReactionModal(ef) {
  const rx = ef.reaction || { hook: 0, climax: 0, memory: 0, heat: 0, bailout: false, runType: 'Cold Hands', note: '' };
  openModal(`Performance Rating: ${ef.title}`, `
    <form id="rx-form" class="col">
      <div class="grid-2-fixed">
        <div><label class="muted" style="font-size:11px;">Hook (0–5)</label><input name="hook" type="number" min="0" max="5" class="input" value="${rx.hook || 0}" /></div>
        <div><label class="muted" style="font-size:11px;">Climax (0–5)</label><input name="climax" type="number" min="0" max="5" class="input" value="${rx.climax || 0}" /></div>
      </div>
      <div class="grid-2-fixed">
        <div><label class="muted" style="font-size:11px;">Memory (0–5)</label><input name="memory" type="number" min="0" max="5" class="input" value="${rx.memory || 0}" /></div>
        <div><label class="muted" style="font-size:11px;">Heat / Suspicion (0–3)</label><input name="heat" type="number" min="0" max="3" class="input" value="${rx.heat || 0}" /></div>
      </div>
      <select name="runType" class="select">
        <option value="Mirror/Solo" ${rx.runType === 'Mirror/Solo' ? 'selected' : ''}>Mirror / Solo</option>
        <option value="Cold Hands" ${rx.runType === 'Cold Hands' ? 'selected' : ''}>Cold Hands</option>
        <option value="Table" ${rx.runType === 'Table' ? 'selected' : ''}>Live Table</option>
        <option value="Standing/Walkaround" ${rx.runType === 'Standing/Walkaround' ? 'selected' : ''}>Standing / Walkaround</option>
      </select>
      <label class="row" style="font-size:12px;gap:6px;"><input type="checkbox" name="bailout" ${rx.bailout ? 'checked' : ''} /><span>Bailout / Out used during this run</span></label>
      <textarea name="note" rows="2" class="textarea" placeholder="What landed or drifted?">${esc(rx.note || '')}</textarea>
      <button type="submit" class="btn primary full">Save Reaction</button>
    </form>
  `);
  document.getElementById('rx-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    ef.reaction = {
      hook: Math.min(5, Math.max(0, Number(fd.get('hook')) || 0)),
      climax: Math.min(5, Math.max(0, Number(fd.get('climax')) || 0)),
      memory: Math.min(5, Math.max(0, Number(fd.get('memory')) || 0)),
      heat: Math.min(3, Math.max(0, Number(fd.get('heat')) || 0)),
      runType: fd.get('runType'),
      bailout: Boolean(fd.get('bailout')),
      note: fd.get('note').trim()
    };
    saveState(); renderRoutines(); closeModal(); showToast('Reaction saved.');
  });
}

function openAuditModal(ef) {
  const a = ef.audit || { threeSentence: '', mustBelieve: '', criticalInterval: '', angles: '', out: '' };
  openModal(`Effect Audit: ${ef.title}`, `
    <form id="audit-form" class="col">
      <label class="muted" style="font-size:11px;">3-Sentence Test (Clarity)</label>
      <textarea name="threeSentence" rows="2" class="textarea" placeholder="Describe the effect clearly in 3 sentences or less...">${esc(a.threeSentence || '')}</textarea>
      <label class="muted" style="font-size:11px;">Must-Believe Premise</label>
      <input name="mustBelieve" class="input" value="${esc(a.mustBelieve || '')}" placeholder="The one false premise the audience must accept..." />
      <label class="muted" style="font-size:11px;">Critical Interval</label>
      <textarea name="criticalInterval" rows="2" class="textarea" placeholder="What happens between last clean display and climax?">${esc(a.criticalInterval || '')}</textarea>
      <div class="grid-2-fixed">
        <div>
          <label class="muted" style="font-size:11px;">Angles</label>
          <input name="angles" class="input" value="${esc(a.angles || '')}" placeholder="360° / Front-only" />
        </div>
        <div>
          <label class="muted" style="font-size:11px;">Out / Safety Net</label>
          <input name="out" class="input" value="${esc(a.out || '')}" placeholder="If spectator forgets card..." />
        </div>
      </div>
      <div class="section-label" style="margin-top:4px;">Effect Design Checklist</div>
      <div class="col" style="gap:6px;">
        ${DM_CHECKS.map(c => `
          <div class="dm-check-row">
            <label><input type="checkbox" name="dm_${c.key}" ${(a.dmChecks && a.dmChecks[c.key]) ? 'checked' : ''} style="margin-top:2px;" /><span><strong>${esc(c.label)}</strong><div class="dim" style="font-size:10px;">${esc(c.tip)}</div></span></label>
          </div>
        `).join('')}
      </div>
      <button type="submit" class="btn primary full">Save Audit</button>
    </form>
  `);
  document.getElementById('audit-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const dmChecks = {};
    DM_CHECKS.forEach(c => { dmChecks[c.key] = Boolean(fd.get('dm_' + c.key)); });
    ef.audit = {
      threeSentence: fd.get('threeSentence').trim(),
      mustBelieve: fd.get('mustBelieve').trim(),
      criticalInterval: fd.get('criticalInterval').trim(),
      angles: fd.get('angles').trim(),
      out: fd.get('out').trim(),
      dmChecks
    };
    saveState(); renderRoutines(); closeModal(); showToast('Audit & DM Scorecard saved.');
  });
}

function openSetupSheetModal(r) {
  const effects = r.effects || [];
  const items = [];
  if (effects.some(e => String(e.setup || '').toLowerCase().includes('full stack'))) {
    items.push('Deck in full stack order (verify top card and bottom card).');
  }
  effects.forEach((ef, i) => {
    const g = ef.gaff && ef.gaff !== 'Ungaffed' ? ` • Gaff: ${ef.gaff}` : '';
    const s = ef.setup && ef.setup !== 'Impromptu' ? ` • Setup: ${ef.setup}` : '';
    if (g || s) items.push(`Effect ${i + 1} (${ef.title})${s}${g}`);
  });
  if (!items.length) items.push('Impromptu / ungaffed set — standard deck ready.');
  const warnings = routineStackWarnings(r);
  openModal(`Pre-Show Setup: ${r.title}`, `
    <div class="col">
      ${items.map((txt, i) => `<label class="setup-check-item"><input type="checkbox" style="margin-top:2px;" /><span>${esc(txt)}</span></label>`).join('')}
      ${warnings.length ? `<div class="col" style="margin-top:4px;">${warnings.map(w => `<div class="pill warn">${esc(w)}</div>`).join('')}</div>` : ''}
      <button type="button" id="setup-done-btn" class="btn primary full">Close Checklist</button>
    </div>
  `);
  document.getElementById('setup-done-btn').addEventListener('click', closeModal);
}

function syncAllSleightViews(opts = {}) {
  const keepOrder = opts.keepOrder !== false;
  saveState();
  renderSleights({ keepOrder });
  renderRoutines();
  renderCatalog();
  if (activeGroup === 'repertoire' && activeSub === 'overview') renderRepOverview();
  const pracOv = document.getElementById('practice-overlay');
  if (pracOv && !pracOv.classList.contains('hidden')) renderPracticeOverlayBody();
  if (sleightDrillState && sleightDrillState.activeId) renderSleightDrill();
}

function getEffectSleightIds(ef) {
  const seen = new Set();
  const out = [];
  (ef && ef.beats || []).forEach(b => {
    const sl = findSleightForBeat(b);
    if (sl && !seen.has(sl.id)) { seen.add(sl.id); out.push(sl); }
  });
  return out
    .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0) || a.name.localeCompare(b.name))
    .map(s => s.id);
}

function getRoutineSleightIdsList(r) {
  const seen = new Set();
  const out = [];
  (r && r.effects || []).forEach(ef => {
    (ef.beats || []).forEach(b => {
      const sl = findSleightForBeat(b);
      if (sl && !seen.has(sl.id)) { seen.add(sl.id); out.push(sl); }
    });
  });
  return out
    .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0) || a.name.localeCompare(b.name))
    .map(s => s.id);
}

function logColdAttempt(sleightId, hit) {
  const sl = state.sleights.find(x => x.id === sleightId);
  if (!sl) return;
  sl.coldHits = (Number(sl.coldHits) || 0) + (hit ? 1 : 0);
  sl.coldMisses = (Number(sl.coldMisses) || 0) + (hit ? 0 : 1);
  sl.lastPracticed = todayISO();
  syncAllSleightViews({ keepOrder: true });
  showToast(`${sl.name}: ${hit ? 'Cold Hit ✓' : 'Flash ✕'} (${sl.coldHits}/${sl.coldHits + sl.coldMisses})`);
}

// Routines -> Effects -> Beats (Patter -> Sleight -> Note)
function findSleightProf(name) {
  const s = state.sleights.find(x => x.name.toLowerCase() === (name || '').trim().toLowerCase());
  if (!s) return null;
  const p = typeof s.proficiency === 'number' ? s.proficiency : 0;
  return p > 0 ? `${p}/5 ${PROF_LABELS[p]}` : 'Unrated';
}
function formatRuntime(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}
function routineRuntimeSec(r) {
  return (r.effects || []).reduce((sum, ef) => sum + (Number(state.effectRuntimes[ef.id || ef.title]) || 0), 0);
}

let practiceState = { routines: [], title: '', elapsedSec: 0, intervalId: null, laps: [], viewMode: 'full' };

function getPracticeSleightQueue() {
  const seen = new Set();
  const out = [];
  (practiceState.routines || []).forEach(r => {
    getRoutineSleightIdsList(r).forEach(id => {
      if (!seen.has(id)) {
        seen.add(id);
        const sl = state.sleights.find(x => x.id === id);
        if (sl) out.push(sl);
      }
    });
  });
  return out
    .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0) || a.name.localeCompare(b.name))
    .map(s => s.id);
}

function updatePracticeClockUI() {
  const clock = document.getElementById('practice-clock');
  const toggle = document.getElementById('practice-toggle-timer');
  if (!clock || !toggle) return;
  clock.textContent = formatRuntime(practiceState.elapsedSec);
  clock.classList.toggle('running', Boolean(practiceState.intervalId));
  toggle.textContent = practiceState.intervalId ? 'Pause' : 'Start Timer';
}

function renderPracticeOverlayBody() {
  const totalSaved = practiceState.routines.reduce((acc, r) => acc + routineRuntimeSec(r), 0);
  const mode = practiceState.viewMode || 'full';
  document.getElementById('practice-total-runtime').textContent =
    `Saved Total: ${formatRuntime(totalSaved)} • Live Run: ${formatRuntime(practiceState.elapsedSec)} • View: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`;

  document.querySelectorAll('[data-pmode]').forEach(b => b.classList.toggle('active', b.dataset.pmode === mode));

  const setQueue = getPracticeSleightQueue();
  const drillSetBtn = document.getElementById('practice-drill-set-btn');
  if (drillSetBtn) {
    drillSetBtn.classList.toggle('hidden', !setQueue.length);
    drillSetBtn.textContent = `Drill Sleights (${setQueue.length})`;
  }

  const lapsHtml = practiceState.laps.length
    ? `<div class="card compact"><div class="section-label">Beat Laps</div><div class="row wrap">${practiceState.laps.map((l, i) => `<span class="pill mono">Lap ${i + 1}: ${formatRuntime(l)}</span>`).join('')}</div></div>`
    : '';

  const bodyHtml = practiceState.routines.map((r, ri) => `
    <div class="card">
      <div class="row-between wrap">
        <h3 style="margin:0;font-size:17px;color:var(--text);">${ri + 1}. ${esc(r.title)}</h3>
        <span class="pill mono">Set Total: ${formatRuntime(routineRuntimeSec(r))}</span>
      </div>
      ${(r.effects || []).map((ef, ei) => {
        const key = ef.id || ef.title;
        const savedSec = Number(state.effectRuntimes[key]) || 0;
        const pres = state.presentations.find(p => (p.effectTitle || '').toLowerCase() === (ef.title || '').toLowerCase());
        const efQueue = getEffectSleightIds(ef);

        if (mode === 'script') {
          const patterBeats = (ef.beats || []).filter(b => (b.patter || '').trim());
          return `
            <div class="practice-script-card">
              <div class="row-between wrap">
                <h4 style="margin:0;font-size:15px;color:var(--text);">Effect ${ei + 1}: ${esc(ef.title)}</h4>
                <div class="row wrap no-print">
                  <span class="pill mono">${formatRuntime(savedSec)}</span>
                  <button type="button" data-save-ef-time="${esc(key)}" class="btn sm gold-outline">Save Live Time</button>
                </div>
              </div>
              ${pres && (pres.premise || pres.hook) ? `
                <div class="practice-script-hook">
                  ${pres.premise ? `<div><strong>Premise:</strong> ${esc(pres.premise)}</div>` : ''}
                  ${pres.hook ? `<div style="margin-top:3px;"><strong>Hook:</strong> ${esc(pres.hook)}</div>` : ''}
                </div>
              ` : ''}
              ${patterBeats.length ? patterBeats.map((b, bi) => `
                <div>
                  <div class="mono dim" style="font-size:10px;">BEAT ${bi + 1}${b.principle ? ' • ' + esc(b.principle) : ''}</div>
                  <p class="practice-script-line">${esc(b.patter)}</p>
                </div>
              `).join('') : (pres && pres.fullPatter ? `<p class="practice-script-line" style="white-space:pre-line;">${esc(pres.fullPatter)}</p>` : '<p class="dim" style="margin:0;font-size:12px;font-style:italic;">No patter lines written yet — add patter on beats or in Scripts.</p>')}
              ${pres && pres.closing ? `<div class="muted" style="font-size:12px;"><strong>Closing:</strong> ${esc(pres.closing)}</div>` : ''}
            </div>
          `;
        }

        if (mode === 'handling') {
          return `
            <div class="subcard">
              <div class="row-between wrap divider-soft">
                <h4 style="margin:0;font-size:14px;color:var(--text);">Effect ${ei + 1}: ${esc(ef.title)}</h4>
                <div class="row wrap no-print">
                  ${efQueue.length ? `<button type="button" data-p-drill-ef="${esc(efQueue.join(','))}" class="btn sm primary">Drill (${efQueue.length})</button>` : ''}
                  <span class="pill mono">${formatRuntime(savedSec)}</span>
                  <button type="button" data-save-ef-time="${esc(key)}" class="btn sm gold-outline">Save Time</button>
                </div>
              </div>
              ${(ef.beats || []).map((b, bi) => {
                const slObj = findSleightForBeat(b);
                const p = slObj ? (Number(slObj.proficiency) || 0) : 0;
                return `
                  <div class="practice-handling-row">
                    <div class="row-between wrap" style="gap:6px;">
                      <div class="row wrap" style="gap:6px;">
                        <span class="pill mono">Step ${bi + 1}</span>
                        ${slObj ? `<button type="button" data-p-drill="${esc(slObj.id)}" class="beat-sleight-link" title="Drill sleight">${esc(slObj.name)}</button>` : `<strong>${esc(b.move || 'Action')}</strong>`}
                      </div>
                      ${slObj ? `
                        <div class="row no-print" style="gap:4px;">
                          <button type="button" data-p-drill="${esc(slObj.id)}" class="btn sm primary">Drill</button>
                          <button type="button" data-p-hit="${esc(slObj.id)}" class="pill cold-ok" title="Cold Hit">✓</button>
                          <button type="button" data-p-miss="${esc(slObj.id)}" class="pill cold-miss" title="Flash">✕</button>
                          <div class="beat-prof-row">${[1,2,3,4,5].map(l => `<button type="button" data-p-rate="${slObj.id}:${l}" class="beat-prof-btn ${p >= l ? 'lv' + p : ''}">${l}</button>`).join('')}</div>
                        </div>
                      ` : ''}
                    </div>
                    ${b.cue ? `<div class="muted" style="font-size:12px;">${esc(b.cue)}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `;
        }

        return `
          <div class="subcard">
            <div class="row-between wrap divider-soft">
              <h4 style="margin:0;font-size:14px;color:var(--text);">Effect ${ei + 1}: ${esc(ef.title)}</h4>
              <div class="row wrap no-print">
                ${efQueue.length ? `<button type="button" data-p-drill-ef="${esc(efQueue.join(','))}" class="btn sm">Drill (${efQueue.length})</button>` : ''}
                <span class="pill mono">${formatRuntime(savedSec)}</span>
                <button type="button" data-save-ef-time="${esc(key)}" class="btn sm gold-outline">Save Live Time</button>
              </div>
            </div>
            ${(ef.beats || []).map((b, bi) => {
              const slObj = findSleightForBeat(b);
              const p = slObj ? (Number(slObj.proficiency) || 0) : 0;
              return `
                <div class="beat-card">
                  <div class="mono dim" style="font-size:10px;">BEAT ${bi + 1}</div>
                  ${b.patter ? `<p style="margin:0;font-style:italic;font-size:14px;color:var(--text);">${esc(b.patter)}</p>` : ''}
                  <div class="row wrap" style="justify-content:space-between;">
                    <div class="row wrap" style="gap:6px;">
                      <span class="muted" style="font-size:11px;font-weight:700;">Sleight:</span>
                      ${slObj ? `<button type="button" data-p-drill="${esc(slObj.id)}" class="beat-sleight-link" title="Open Sleight Drill">${esc(slObj.name)}</button>` : `<span style="font-weight:700;color:var(--text);">${esc(b.move || '—')}</span>`}
                    </div>
                    ${slObj ? `
                      <div class="row no-print" style="gap:4px;">
                        <button type="button" data-p-drill="${esc(slObj.id)}" class="btn sm">Drill</button>
                        <div class="beat-prof-row">${[1,2,3,4,5].map(l => `<button type="button" data-p-rate="${slObj.id}:${l}" class="beat-prof-btn ${p >= l ? 'lv' + p : ''}">${l}</button>`).join('')}</div>
                      </div>
                    ` : ''}
                  </div>
                  ${b.cue ? `<div class="muted" style="font-size:12px;">Handling: ${esc(b.cue)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `;
      }).join('')}
    </div>
  `).join('');

  const container = document.getElementById('practice-body');
  container.innerHTML = lapsHtml + bodyHtml;

  container.querySelectorAll('[data-save-ef-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.saveEfTime;
      state.effectRuntimes[key] = Math.max(1, Math.round(practiceState.elapsedSec));
      saveState();
      renderPracticeOverlayBody();
      renderRoutines();
      showToast(`Saved runtime ${formatRuntime(state.effectRuntimes[key])}`);
    });
  });

  container.querySelectorAll('[data-p-rate]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sid, lvl] = btn.dataset.pRate.split(':');
      const sl = state.sleights.find(x => x.id === sid);
      const v = Number(lvl);
      if (!sl) return;
      sl.proficiency = sl.proficiency === v ? 0 : v;
      syncAllSleightViews({ keepOrder: true });
    });
  });

  container.querySelectorAll('[data-p-hit]').forEach(btn => btn.addEventListener('click', () => logColdAttempt(btn.dataset.pHit, true)));
  container.querySelectorAll('[data-p-miss]').forEach(btn => btn.addEventListener('click', () => logColdAttempt(btn.dataset.pMiss, false)));
  container.querySelectorAll('[data-p-drill]').forEach(btn => btn.addEventListener('click', () => {
    const q = setQueue.length ? setQueue : [btn.dataset.pDrill];
    openSleightDrill(btn.dataset.pDrill, q);
  }));
  container.querySelectorAll('[data-p-drill-ef]').forEach(btn => btn.addEventListener('click', () => {
    const q = btn.dataset.pDrillEf.split(',').filter(Boolean);
    if (q.length) openSleightDrill(q[0], q);
  }));
}

function openPracticeWindow(routinesList, title) {
  practiceState.routines = routinesList;
  practiceState.title = title;
  practiceState.laps = [];
  document.getElementById('practice-title').textContent = title;
  document.getElementById('practice-overlay').classList.remove('hidden');
  updatePracticeClockUI();
  renderPracticeOverlayBody();
}

document.querySelectorAll('[data-pmode]').forEach(btn => {
  btn.addEventListener('click', () => {
    practiceState.viewMode = btn.dataset.pmode;
    renderPracticeOverlayBody();
  });
});
document.getElementById('practice-drill-set-btn')?.addEventListener('click', () => {
  const q = getPracticeSleightQueue();
  if (q.length) openSleightDrill(q[0], q);
});

function stopPracticeTimer() {
  if (practiceState.intervalId) {
    clearInterval(practiceState.intervalId);
    practiceState.intervalId = null;
  }
  updatePracticeClockUI();
}

document.getElementById('practice-close-btn').addEventListener('click', () => {
  stopPracticeTimer();
  document.getElementById('practice-overlay').classList.add('hidden');
});
document.getElementById('practice-toggle-timer').addEventListener('click', () => {
  if (practiceState.intervalId) {
    stopPracticeTimer();
  } else {
    practiceState.intervalId = setInterval(() => {
      practiceState.elapsedSec += 1;
      updatePracticeClockUI();
      const totalSaved = practiceState.routines.reduce((acc, r) => acc + routineRuntimeSec(r), 0);
      const el = document.getElementById('practice-total-runtime');
      if (el) el.textContent = `Saved Effects Total: ${formatRuntime(totalSaved)} • Live Run: ${formatRuntime(practiceState.elapsedSec)}`;
    }, 1000);
    updatePracticeClockUI();
  }
});
document.getElementById('practice-lap-btn').addEventListener('click', () => {
  practiceState.laps.push(practiceState.elapsedSec);
  renderPracticeOverlayBody();
  showToast(`Lap ${practiceState.laps.length}: ${formatRuntime(practiceState.elapsedSec)}`);
});
document.getElementById('practice-reset-timer').addEventListener('click', () => {
  stopPracticeTimer();
  practiceState.elapsedSec = 0;
  practiceState.laps = [];
  updatePracticeClockUI();
  renderPracticeOverlayBody();
});
document.getElementById('practice-print-btn').addEventListener('click', () => window.print());
function openBeatForm(effectObj, idx = null) {
  const cur = idx !== null ? effectObj.beats[idx] : { patter: '', move: '', cue: '', principle: '', landed: false, fails: 0 };
  const theoryOpts = [''].concat([...new Set(state.theory.map(t => t.title))].sort());
  openModal(idx !== null ? `Edit Beat ${idx + 1}` : `Add Beat: ${effectObj.title}`, `
    <form id="beat-form" class="col">
      <textarea name="patter" rows="3" class="textarea" placeholder="Patter line for this beat">${esc(cur.patter || '')}</textarea>
      <input name="move" list="sleights-datalist" required class="input" value="${esc(cur.move || '')}" placeholder="Sleight / Move" />
      <select name="principle" class="select">
        <option value="">Principle / Theory Tag (Optional)</option>
        ${theoryOpts.slice(1).map(t => `<option value="${esc(t)}" ${(cur.principle || '') === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
      </select>
      <input name="cue" class="input" value="${esc(cur.cue || '')}" placeholder="Cue / timing note" />
      <button type="submit" class="btn primary full">Save Beat</button>
    </form>
  `);
  document.getElementById('beat-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    if (!Array.isArray(effectObj.beats)) effectObj.beats = [];
    const moveName = fd.get('move').trim();
    let matched = state.sleights.find(s => s.name.toLowerCase() === moveName.toLowerCase()) || null;
    if (!matched && moveName) {
      matched = { id: moveName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || makeId('sl'), name: moveName, category: 'Custom', sources: [], proficiency: 0, myNote: '' };
      state.sleights.push(matched);
    }
    const beat = {
      sleightId: matched ? matched.id : '',
      patter: fd.get('patter').trim(),
      move: moveName,
      principle: fd.get('principle') || '',
      cue: fd.get('cue').trim(),
      landed: Boolean(cur.landed),
      fails: Number(cur.fails) || 0
    };
    if (idx !== null) effectObj.beats[idx] = beat; else effectObj.beats.push(beat);
    effectCollapsedMap.set(effectObj.id, false);
    deriveMissingSleightDifficulties(state.sleights, state.effects);
    syncAllSleightViews({ keepOrder: true }); closeModal(); showToast('Beat saved & linked.');
  });
}
function openWorkingEffectModal(targetRoutine = null, existing = null) {
  const ef = existing || { id: '', title: '', book: '', beats: [] };
  openModal(existing ? 'Edit Effect' : 'New Effect', `<form id="we-form" class="col"><input name="title" required class="input" value="${esc(ef.title)}" placeholder="Effect title" /><input name="book" class="input" value="${esc(ef.book || '')}" placeholder="Book / source" /><button type="submit" class="btn primary full">Save Effect</button></form>`);
  document.getElementById('we-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (existing) { existing.title = fd.get('title').trim(); existing.book = fd.get('book').trim(); }
    else {
      const obj = { id: makeId('we'), title: fd.get('title').trim(), book: fd.get('book').trim(), beats: [] };
      if (targetRoutine) { targetRoutine.effects = targetRoutine.effects || []; targetRoutine.effects.push(obj); }
      else state.workingEffects.unshift(obj);
    }
    saveState(); renderRoutines(); closeModal();
  });
}
const effectCollapsedMap = new Map();
function isEffectCollapsed(ef, effectCount) {
  if (!ef) return false;
  if (effectCollapsedMap.has(ef.id)) return effectCollapsedMap.get(ef.id);
  const beatsLen = (ef.beats || []).length;
  return effectCount >= 2 && beatsLen > 0;
}

function openAddEffectToRoutineModal(r) {
  const pool = state.workingEffects || [];
  openModal(`Add Effect to "${r.title}"`, `
    <div class="col" style="gap:12px;">
      ${pool.length ? `
        <div class="col">
          <div class="section-label">From Effects Pool (${pool.length})</div>
          ${pool.map(pe => `<div class="catalog-picker-row"><div><strong>${esc(pe.title)}</strong><div class="dim" style="font-size:10px;">${(pe.beats || []).length} beats</div></div><button type="button" data-pp="${esc(pe.id)}" class="btn sm primary">+ Add</button></div>`).join('')}
        </div>
      ` : ''}
      <div class="col">
        <div class="section-label">From Catalog (Auto-Builds Beats from Steps)</div>
        <input id="rt-cat-picker-q" type="text" class="input" placeholder="Search catalog by title, book, or step..." />
        <div id="rt-cat-picker-list" class="catalog-picker-list"></div>
      </div>
      <button id="ci-ef" type="button" class="btn gold-outline full">+ Create Brand-New Effect Here</button>
    </div>
  `);

  document.querySelectorAll('[data-pp]').forEach(btn => btn.addEventListener('click', () => {
    const idx = state.workingEffects.findIndex(x => x.id === btn.dataset.pp);
    if (idx >= 0) {
      const ef = state.workingEffects.splice(idx, 1)[0];
      r.effects = r.effects || [];
      r.effects.push(ef);
      effectCollapsedMap.set(ef.id, false);
      saveState(); renderRoutines(); closeModal(); showToast(`Added "${ef.title}".`);
    }
  }));

  const renderPickerList = () => {
    const q = (document.getElementById('rt-cat-picker-q')?.value || '').trim().toLowerCase();
    const matches = state.effects.filter(ef => !q || `${ef.name} ${ef.book} ${(ef.steps || []).join(' ')}`.toLowerCase().includes(q));
    const box = document.getElementById('rt-cat-picker-list');
    if (!box) return;
    box.innerHTML = matches.length ? matches.map(ef => {
      const sc = (ef.steps || []).length;
      return `<div class="catalog-picker-row">
        <div class="grow" style="min-width:0;">
          <strong class="truncate" style="display:block;">${esc(ef.name)}</strong>
          <div class="dim truncate" style="font-size:10px;">${esc(ef.book)}${ef.venue ? ' • ' + esc(ef.venue) : ''}${sc ? ` • ${sc} steps` : ''}</div>
        </div>
        <button type="button" data-pick-cat="${esc(ef.id)}" class="btn sm primary shrink0">+ Add</button>
      </div>`;
    }).join('') : '<div class="dim" style="font-size:12px;">No matching catalog effects.</div>';
    box.querySelectorAll('[data-pick-cat]').forEach(btn => btn.addEventListener('click', () => {
      const catEf = state.effects.find(x => x.id === btn.dataset.pickCat);
      if (!catEf) return;
      const we = createWorkingEffectFromCatalog(catEf);
      r.effects = r.effects || [];
      r.effects.push(we);
      effectCollapsedMap.set(we.id, false);
      saveState(); renderRoutines(); closeModal();
      showToast(`Added "${catEf.name}" with ${we.beats.length} beat${we.beats.length === 1 ? '' : 's'}.`);
    }));
  };
  document.getElementById('rt-cat-picker-q')?.addEventListener('input', renderPickerList);
  renderPickerList();

  document.getElementById('ci-ef').addEventListener('click', () => openWorkingEffectModal(r, null));
}
// Floating Action Popover Menu (•••)
let activeMenuAnchor = null;
function closeActionMenu() {
  const pop = document.getElementById('action-menu-pop');
  if (pop) { pop.classList.add('hidden'); pop.innerHTML = ''; }
  activeMenuAnchor = null;
}
function openActionMenu(anchorEl, items) {
  const pop = document.getElementById('action-menu-pop');
  if (!pop || !anchorEl) return;
  if (activeMenuAnchor === anchorEl && !pop.classList.contains('hidden')) {
    closeActionMenu();
    return;
  }
  activeMenuAnchor = anchorEl;
  pop.innerHTML = '';
  items.forEach(item => {
    if (item.sep) {
      const sep = document.createElement('div');
      sep.className = 'action-menu-sep';
      pop.appendChild(sep);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `action-menu-item ${item.danger ? 'danger' : ''}`;
    btn.innerHTML = `<span>${esc(item.label)}</span>${item.meta ? `<span class="dim" style="font-size:10px;">${esc(item.meta)}</span>` : ''}`;
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      closeActionMenu();
      if (item.onClick) item.onClick();
    });
    pop.appendChild(btn);
  });
  pop.classList.remove('hidden');
  const rect = anchorEl.getBoundingClientRect();
  const pw = pop.offsetWidth || 184;
  const ph = pop.offsetHeight || 160;
  let left = rect.right - pw;
  if (left < 10) left = 10;
  if (left + pw > window.innerWidth - 10) left = window.innerWidth - pw - 10;
  let top = rect.bottom + 6;
  if (top + ph > window.innerHeight - 16) top = Math.max(10, rect.top - ph - 6);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}
document.addEventListener('click', e => {
  const pop = document.getElementById('action-menu-pop');
  if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && (!activeMenuAnchor || !activeMenuAnchor.contains(e.target))) {
    closeActionMenu();
  }
});
window.addEventListener('scroll', closeActionMenu, true);

function renderEffectCardHtml(ef, scopeKey, effectCount = 1) {
  const beats = ef.beats || [];
  const weakest = effectWeakestLevel(ef);
  const pres = state.presentations.find(p => (p.effectTitle || '').toLowerCase() === (ef.title || '').toLowerCase());
  const a = ef.audit || {};
  const hasAudit = Boolean(a.threeSentence || a.mustBelieve || a.criticalInterval || a.angles || a.out);
  const dm = dmScoreCount(ef);
  const isRoutine = scopeKey !== 'pool';
  const collapsed = isEffectCollapsed(ef, effectCount);
  const efSleightIds = getEffectSleightIds(ef);
  const patterCnt = beats.filter(b => (b.patter || '').trim()).length;

  return `<div class="subcard">
    <div class="row-start">
      <div class="grow">
        <div class="row wrap" style="gap:6px;">
          <h4 style="margin:0;font-size:14px;color:var(--text);">${esc(ef.title)}</h4>
          ${weakest !== null ? `<span class="pill ${weakest > 0 ? 'lv' + weakest : ''}" title="Weakest sleight in this effect">${weakest > 0 ? weakest + '/5 Ready' : 'Unrated'}</span>` : ''}
          ${dm > 0 ? `<span class="pill dm-score">DM ${dm}/5</span>` : (hasAudit ? '<span class="pill green" title="Effect Audit complete">Audited</span>' : '')}
          ${ef.reaction && (ef.reaction.climax || ef.reaction.hook) ? `<span class="pill react-pill">Rx ${ef.reaction.climax || 0}/5</span>` : ''}
          ${ef.reaction && ef.reaction.heat >= 2 ? `<span class="pill heat-warn">Heat ${ef.reaction.heat}/3</span>` : ''}
        </div>
        <div class="row wrap" style="margin-top:3px;gap:6px;">
          ${ef.book ? `<span class="gold" style="font-size:10px;">${esc(ef.book)}</span>` : ''}
          ${ef.venue ? `<span class="pill">${esc(ef.venue)}</span>` : ''}
          ${ef.stackImpact && ef.stackImpact !== 'N/A' ? `<span class="pill">${esc(ef.stackImpact)}</span>` : ''}
        </div>
      </div>
      <div class="row shrink0" style="gap:4px;">
        ${isRoutine && effectCount > 1 ? `<button data-mv-ef data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-dir="-1" class="icon-btn sm" title="Move effect up">↑</button><button data-mv-ef data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-dir="1" class="icon-btn sm" title="Move effect down">↓</button>` : ''}
        ${pres ? `<button data-open-pres="${pres.id}" class="btn sm gold-outline" title="Open Script">Script</button>` : ''}
        <button type="button" data-ef-menu data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="more-btn" aria-label="Effect actions" title="More actions">⋯</button>
      </div>
    </div>
    ${hasAudit ? `<div class="audit-box"><div class="audit-grid">${a.mustBelieve ? `<div><strong>Must-Believe:</strong> ${esc(a.mustBelieve)}</div>` : ''}${a.angles ? `<div><strong>Angles:</strong> ${esc(a.angles)}</div>` : ''}${a.out ? `<div><strong>Out:</strong> ${esc(a.out)}</div>` : ''}</div></div>` : ''}
    ${ef.slotHint && !beats.length ? `<div class="slot-hint">${esc(ef.slotHint)}</div>` : ''}

    <div class="beat-collapse-bar ${collapsed ? '' : 'expanded'}" data-toggle-ef="${esc(ef.id)}" role="button" tabindex="0" aria-expanded="${collapsed ? 'false' : 'true'}">
      <div class="beat-collapse-left">
        <span class="beat-collapse-chev">▸</span>
        <span class="truncate">Beats &amp; Handling (${beats.length})</span>
        ${beats.length ? `<span class="dim" style="font-size:10px;">${patterCnt}/${beats.length} patter</span>` : ''}
      </div>
      ${efSleightIds.length ? `<button type="button" data-ef-drill="${esc(efSleightIds.join(','))}" class="btn sm primary shrink0">Drill (${efSleightIds.length})</button>` : ''}
    </div>

    ${collapsed ? '' : `
      <div class="col">
        ${beats.map((b, bi) => {
          const profMatch = findSleightForBeat(b);
          const prof = profMatch ? (profMatch.proficiency > 0 ? `${profMatch.proficiency}/5 ${PROF_LABELS[profMatch.proficiency]}` : 'Unrated') : null;
          return `<div class="beat-card">
            <div class="row-start">
              <div class="grow"><div class="mono dim" style="font-size:9px;">BEAT ${bi + 1}</div>${b.patter ? `<p style="margin:2px 0 0;font-style:italic;color:var(--text);">${esc(b.patter)}</p>` : '<p class="dim" style="margin:2px 0 0;font-style:italic;">No patter yet</p>'}</div>
              <div class="row shrink0" style="gap:4px;">
                ${beats.length > 1 ? `<button data-mv-b data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" data-dir="-1" class="text-btn muted" title="Move beat up">↑</button><button data-mv-b data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" data-dir="1" class="text-btn muted" title="Move beat down">↓</button>` : ''}
                <button data-eb data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="text-btn">Edit</button>
                <button data-db data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="text-btn muted" title="Delete beat">×</button>
              </div>
            </div>
            <div class="row wrap divider-soft" style="justify-content:space-between;">
              <div class="row wrap" style="gap:5px;">
                <span class="muted" style="font-size:10px;font-weight:700;text-transform:uppercase;">Sleight:</span>
                ${profMatch ? `<button type="button" data-beat-drill="${esc(profMatch.id)}" data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="beat-sleight-link" title="Open Sleight Drill">${esc(b.move || '—')}</button>` : `<strong class="gold">${esc(b.move || '—')}</strong>`}
                ${prof ? `<span class="pill ${profMatch && profMatch.proficiency > 0 ? 'lv' + profMatch.proficiency : ''}">${esc(prof)}</span>` : ''}
              </div>
              ${profMatch ? `<div class="beat-prof-row" title="Update sleight proficiency">${[1,2,3,4,5].map(l => `<button type="button" data-beat-rate data-sid="${esc(profMatch.id)}" data-lvl="${l}" class="beat-prof-btn ${(profMatch.proficiency || 0) >= l ? 'lv' + (profMatch.proficiency || l) : ''}">${l}</button>`).join('')}</div>` : ''}
            </div>
            ${b.cue ? `<p class="muted" style="margin:0;font-size:11px;">Handling: ${esc(b.cue)}</p>` : ''}
            <div class="beat-tel-row">
              ${b.principle ? `<button type="button" data-theory-q="${esc(b.principle)}" class="pill theory-tag">${esc(b.principle)}</button>` : ''}
              <button type="button" data-beat-landed data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="pill ${b.landed ? 'landed-on' : ''}">${b.landed ? '★ Landed' : '☆ Landed'}</button>
              <button type="button" data-beat-fail data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="pill ${b.fails > 0 ? 'cold-miss' : ''}">Miss: ${b.fails || 0}</button>
              ${b.fails > 0 ? `<button type="button" data-beat-fail-reset data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="pill" title="Reset miss count to 0">Reset 0</button>` : ''}
            </div>
          </div>`;
        }).join('')}
        <button data-ab data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="btn sm dashed">+ Add Beat (Patter + Sleight)</button>
      </div>
    `}
  </div>`;
}
function locateEffect(sk, eid) {
  if (sk === 'pool') return { ef: state.workingEffects.find(x => x.id === eid) };
  const r = state.routines.find(x => x.id === sk);
  return { r, ef: (r && r.effects || []).find(x => x.id === eid) };
}
function renderRoutines() {
  document.getElementById('routines-count-pill').textContent = String(state.routines.length);
  document.getElementById('pool-count-pill').textContent = String(state.workingEffects.length);
  const list = document.getElementById('routines-list');
  list.innerHTML = '';
  state.routines.forEach(r => {
    const card = document.createElement('div');
    card.className = 'card';
    const effs = r.effects || [];
    const rSleights = getRoutineSleightIdsList(r);
    const anyCollapsed = effs.some(ef => isEffectCollapsed(ef, effs.length));
    card.innerHTML = `<div class="row-start">
      <div class="grow">
        <div class="row wrap" style="gap:6px;"><h3 style="margin:0;font-size:16px;color:var(--text);">${esc(r.title)}</h3><span class="pill mono">${formatRuntime(routineRuntimeSec(r))}</span>${(() => { const w = routineWeakestLevel(r); return w !== null ? `<span class="pill ${w > 0 ? 'lv' + w : ''}" title="Weakest sleight in routine">${w > 0 ? w + '/5 Set Ready' : 'Unrated'}</span>` : ''; })()}</div>
        ${routineStackWarnings(r).map(msg => `<div class="pill warn" style="margin-top:4px;white-space:normal;">${esc(msg)}</div>`).join('')}
        ${r.notes ? `<p class="muted" style="margin:3px 0 0;font-size:11px;">${esc(r.notes)}</p>` : ''}
      </div>
      <div class="row shrink0 wrap" style="gap:5px;justify-content:flex-end;">
        <button data-prac="${r.id}" class="btn sm primary">⛶ Practice</button>
        ${rSleights.length ? `<button type="button" data-r-drill="${r.id}" class="btn sm gold-outline" title="Drill all routine sleights">Drill (${rSleights.length})</button>` : ''}
        ${effs.length ? `<button type="button" data-r-toggle-all="${r.id}" class="btn sm" title="Expand or collapse all beats">${anyCollapsed ? 'Expand' : 'Collapse'}</button>` : ''}
        <button type="button" data-r-menu="${r.id}" class="more-btn" aria-label="Routine actions" title="More actions">⋯</button>
      </div>
    </div>
    <div class="col">${effs.map(ef => renderEffectCardHtml(ef, r.id, effs.length)).join('')}<button data-add-ef-to="${r.id}" class="btn dashed">+ Add Effect to Routine</button></div>`;
    list.appendChild(card);
  });
  document.getElementById('working-effects-pool').innerHTML = state.workingEffects.length
    ? state.workingEffects.map(ef => renderEffectCardHtml(ef, 'pool', state.workingEffects.length)).join('')
    : '<div class="dim" style="font-size:12px;font-style:italic;">Pool is empty.</div>';

  list.querySelectorAll('[data-prac]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.prac); if (r) openPracticeWindow([r], r.title); }));
  list.querySelectorAll('[data-r-drill]').forEach(b => b.addEventListener('click', () => {
    const r = state.routines.find(x => x.id === b.dataset.rDrill);
    const q = getRoutineSleightIdsList(r);
    if (q.length) openSleightDrill(q[0], q);
  }));
  list.querySelectorAll('[data-r-toggle-all]').forEach(b => b.addEventListener('click', () => {
    const r = state.routines.find(x => x.id === b.dataset.rToggleAll);
    if (!r) return;
    const effs = r.effects || [];
    const anyCol = effs.some(ef => isEffectCollapsed(ef, effs.length));
    effs.forEach(ef => effectCollapsedMap.set(ef.id, !anyCol));
    renderRoutines();
  }));
  list.querySelectorAll('[data-add-ef-to]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.addEfTo); if (r) openAddEffectToRoutineModal(r); }));
  list.querySelectorAll('[data-r-menu]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation();
    const r = state.routines.find(x => x.id === b.dataset.rMenu);
    if (!r) return;
    const rSleights = getRoutineSleightIdsList(r);
    const items = [
      { label: 'Pre-Show Setup', meta: 'Checklist', onClick: () => openSetupSheetModal(r) }
    ];
    if (rSleights.length) {
      items.push({ label: 'Drill Routine Sleights', meta: `${rSleights.length} moves`, onClick: () => openSleightDrill(rSleights[0], rSleights) });
    }
    items.push(
      { label: 'Schedule Practice', meta: 'Calendar', onClick: () => openScheduleModal('routine', r.id, r.title) },
      { label: 'Edit Routine', onClick: () => openRoutineModal(r) },
      { sep: true },
      { label: 'Delete Routine', danger: true, onClick: () => {
        if (!confirm(`Delete routine "${r.title}"?`)) return;
        state.routines = state.routines.filter(x => x.id !== r.id);
        saveState(); renderRoutines();
      }}
    );
    openActionMenu(b, items);
  }));

  const root = document.getElementById('tab-routines');
  root.querySelectorAll('[data-toggle-ef]').forEach(bar => {
    const toggle = () => {
      const id = bar.dataset.toggleEf;
      const curExpanded = bar.classList.contains('expanded');
      effectCollapsedMap.set(id, curExpanded);
      renderRoutines();
    };
    bar.addEventListener('click', ev => {
      if (ev.target.closest('[data-ef-drill]')) return;
      toggle();
    });
    bar.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); }
    });
  });
  root.querySelectorAll('[data-ef-drill]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = b.dataset.efDrill.split(',').filter(Boolean);
    if (q.length) openSleightDrill(q[0], q);
  }));
  root.querySelectorAll('[data-ef-menu]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation();
    const sk = b.dataset.scope, eid = b.dataset.ef;
    const { r, ef } = locateEffect(sk, eid);
    if (!ef) return;
    const pres = state.presentations.find(p => (p.effectTitle || '').toLowerCase() === (ef.title || '').toLowerCase());
    const a = ef.audit || {};
    const hasAudit = Boolean(a.threeSentence || a.mustBelieve || a.criticalInterval || a.angles || a.out);
    const dm = dmScoreCount(ef);
    const rx = ef.reaction;
    const efSl = getEffectSleightIds(ef);
    const catMatch = findCatalogEffectForWorking(ef);
    const items = [];
    if (efSl.length) {
      items.push({ label: 'Drill Effect Sleights', meta: `${efSl.length} moves`, onClick: () => openSleightDrill(efSl[0], efSl) });
    }
    if (catMatch && Array.isArray(catMatch.steps) && catMatch.steps.length) {
      items.push({ label: 'Sync Steps → Beats', meta: `${catMatch.steps.length} steps`, onClick: () => {
        ef.catalogEffectId = catMatch.id;
        ef.beats = buildBeatsFromCatalogEffect(catMatch, ef.beats || []);
        effectCollapsedMap.set(ef.id, false);
        syncAllSleightViews({ keepOrder: true });
        showToast(`Synced ${catMatch.steps.length} steps (patter preserved).`);
      }});
    }
    items.push(
      { label: 'Performance Rating', meta: rx && (rx.climax || rx.hook) ? `Rx ${rx.climax || 0}/5` : 'React', onClick: () => openReactionModal(ef) },
      { label: 'Effect Audit', meta: dm > 0 ? `DM ${dm}/5` : (hasAudit ? '✓ Done' : '3-Sentence'), onClick: () => openAuditModal(ef) },
      pres
        ? { label: 'Open Script', onClick: () => openPresentationModal(pres) }
        : { label: 'Write Script', onClick: () => openPresentationModal({ id:'', effectTitle: ef.title, premise:'', hook:'', fullPatter:'', closing:'', theoryRef:'' }) },
      { label: 'Edit Effect', onClick: () => openWorkingEffectModal(r || null, ef) }
    );
    if (sk !== 'pool') {
      items.push({ label: 'Move to Pool', meta: '↩', onClick: () => {
        const idx = (r.effects || []).findIndex(x => x.id === eid);
        if (idx >= 0) {
          const [moved] = r.effects.splice(idx, 1);
          state.workingEffects.unshift(moved);
          saveState(); renderRoutines(); showToast(`Moved "${moved.title}" to Pool.`);
        }
      }});
    }
    items.push({ sep: true });
    items.push({ label: 'Remove Effect', danger: true, onClick: () => {
      if (!confirm(`Remove "${ef.title}"?`)) return;
      if (sk === 'pool') state.workingEffects = state.workingEffects.filter(x => x.id !== eid);
      else if (r) r.effects = (r.effects || []).filter(x => x.id !== eid);
      saveState(); renderRoutines();
    }});
    openActionMenu(b, items);
  }));
  root.querySelectorAll('[data-ab]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openBeatForm(ef, null); }));
  root.querySelectorAll('[data-eb]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openBeatForm(ef, Number(b.dataset.bi)); }));
  root.querySelectorAll('[data-db]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    if (ef && confirm('Delete this beat?')) { ef.beats.splice(Number(b.dataset.bi), 1); syncAllSleightViews({ keepOrder: true }); }
  }));
  root.querySelectorAll('[data-theory-q]').forEach(b => b.addEventListener('click', () => openTheoryQuickView(b.dataset.theoryQ)));
  root.querySelectorAll('[data-beat-landed]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    const bi = Number(b.dataset.bi);
    if (!ef || !ef.beats[bi]) return;
    ef.beats[bi].landed = !ef.beats[bi].landed;
    saveState(); renderRoutines();
  }));
  root.querySelectorAll('[data-beat-fail]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    const bi = Number(b.dataset.bi);
    if (!ef || !ef.beats[bi]) return;
    const bt = ef.beats[bi];
    bt.fails = (Number(bt.fails) || 0) + 1;
    const sl = findSleightForBeat(bt);
    if (sl) { sl.coldMisses = (Number(sl.coldMisses) || 0) + 1; sl.lastPracticed = todayISO(); }
    syncAllSleightViews({ keepOrder: true }); showToast('Miss logged on beat & sleight.');
  }));
  root.querySelectorAll('[data-beat-fail-reset]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    const bi = Number(b.dataset.bi);
    if (!ef || !ef.beats[bi]) return;
    ef.beats[bi].fails = 0;
    saveState(); renderRoutines(); showToast('Beat miss count reset to 0.');
  }));
  root.querySelectorAll('[data-open-pres]').forEach(b => b.addEventListener('click', () => { const p = state.presentations.find(x => x.id === b.dataset.openPres); if (p) openPresentationModal(p); }));
  root.querySelectorAll('[data-beat-drill]').forEach(b => b.addEventListener('click', () => {
    const { r, ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    const rQueue = r ? getRoutineSleightIdsList(r) : getEffectSleightIds(ef);
    openSleightDrill(b.dataset.beatDrill, rQueue.length ? rQueue : [b.dataset.beatDrill]);
  }));
  root.querySelectorAll('[data-mv-ef]').forEach(b => b.addEventListener('click', () => {
    const dir = Number(b.dataset.dir);
    const r = state.routines.find(x => x.id === b.dataset.scope);
    if (!r || !Array.isArray(r.effects)) return;
    const i = r.effects.findIndex(x => x.id === b.dataset.ef);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= r.effects.length) return;
    [r.effects[i], r.effects[j]] = [r.effects[j], r.effects[i]];
    saveState(); renderRoutines();
  }));
  root.querySelectorAll('[data-mv-b]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.bi), j = i + Number(b.dataset.dir);
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    if (!ef || !Array.isArray(ef.beats) || j < 0 || j >= ef.beats.length) return;
    [ef.beats[i], ef.beats[j]] = [ef.beats[j], ef.beats[i]];
    saveState(); renderRoutines();
  }));
  root.querySelectorAll('[data-beat-rate]').forEach(b => b.addEventListener('click', () => {
    const sl = state.sleights.find(x => x.id === b.dataset.sid);
    const v = Number(b.dataset.lvl);
    if (!sl) return;
    sl.proficiency = sl.proficiency === v ? 0 : v;
    syncAllSleightViews({ keepOrder: true });
    showToast(`${sl.name}: ${sl.proficiency ? sl.proficiency + '/5' : 'Unrated'}`);
  }));
}
document.getElementById('open-set-practice-btn').addEventListener('click', () => { if (state.routines.length) openPracticeWindow(state.routines, 'Working Routines'); });
function openRoutineModal(existing = null) {
  const r = existing || { id: '', title: '', notes: '', effects: [] };
  openModal(existing ? 'Edit Routine' : 'New Routine', `
    <form id="r-form" class="col">
      <input name="title" required class="input" value="${esc(r.title)}" placeholder="Routine title" />
      ${existing ? '' : `
      <div>
        <label class="muted" style="font-size:11px;">Blueprint Template (Optional)</label>
        <select name="template" class="select" style="margin-top:4px;">
          <option value="blank">Blank Routine</option>
          <option value="arc3">3-Effect Arc (Opener → Escalation → Closer)</option>
          <option value="stackflow">Stack-Flow Arc (Full Stack → Preserve → Shuffle-Out)</option>
        </select>
      </div>`}
      <input name="notes" class="input" value="${esc(r.notes || '')}" placeholder="Notes" />
      <button type="submit" class="btn primary full">Save</button>
    </form>
  `);
  document.getElementById('r-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (existing) {
      existing.title = fd.get('title').trim();
      existing.notes = fd.get('notes').trim();
    } else {
      const tpl = fd.get('template') || 'blank';
      let effects = [];
      if (tpl === 'arc3') {
        effects = [
          { id: `we-${Date.now()}-1`, title: 'Slot 1: Opener', book: '', slotHint: 'Fast hit — establish fair conditions and hook immediately.', beats: [] },
          { id: `we-${Date.now()}-2`, title: 'Slot 2: Escalation', book: '', slotHint: 'Raise scope & use a different method (Cancellation Principle).', beats: [] },
          { id: `we-${Date.now()}-3`, title: 'Slot 3: Closer', book: '', slotHint: 'Peak impossibility & clean finish — no backtracking.', beats: [] }
        ];
      } else if (tpl === 'stackflow') {
        effects = [
          { id: `we-${Date.now()}-1`, title: 'Slot 1: Stack Opener', book: '', setup: 'Full Stack', stackImpact: 'Preserves Stack', slotHint: 'Use the stack cleanly while keeping full order intact.', beats: [] },
          { id: `we-${Date.now()}-2`, title: 'Slot 2: Transition', book: '', setup: 'Full Stack', stackImpact: 'Preserves Stack', slotHint: 'One or two stack effects max before moving on.', beats: [] },
          { id: `we-${Date.now()}-3`, title: 'Slot 3: Shuffle-Out Closer', book: '', setup: 'Impromptu', stackImpact: 'Destroys Stack', slotHint: 'Shuffle out or switch decks to leave spectators clean.', beats: [] }
        ];
      }
      state.routines.unshift({ id: makeId('r'), title: fd.get('title').trim(), notes: fd.get('notes').trim(), effects });
    }
    saveState(); renderRoutines(); closeModal();
  });
}
document.getElementById('add-routine-btn').addEventListener('click', () => openRoutineModal());
document.getElementById('add-working-effect-btn').addEventListener('click', () => openWorkingEffectModal(null, null));

// Sleights & Sleight Craft Drill Overlay
function categoryTagClass(cat = '') {
  const k = String(cat).toLowerCase();
  if (k.includes('stub')) return 'tag-stub';
  if (k.includes('shuffle')) return 'tag-shuffles';
  if (k.includes('control')) return 'tag-controls';
  if (k.includes('palm')) return 'tag-palming';
  if (k.includes('deal')) return 'tag-deals';
  if (k.includes('count')) return 'tag-counts';
  if (k.includes('crimp') || k.includes('glimpse')) return 'tag-crimps';
  if (k.includes('switch') || k.includes('lift')) return 'tag-switches';
  if (k.includes('cut')) return 'tag-cuts';
  if (k.includes('revelation')) return 'tag-revelations';
  return 'tag-custom';
}

function sleightBook(s) {
  if (s.book) return s.book;
  return (s.sources && s.sources[0] && s.sources[0].book) ? s.sources[0].book : 'Unassigned';
}

function getSleightBookNote(s) {
  if (!s || !Array.isArray(s.sources)) return '';
  const notes = s.sources.map(src => (src && src.note ? src.note.trim() : '')).filter(Boolean);
  return notes[0] || '';
}

function getSleightInvisCount(s) {
  const ic = (s && s.invisCheck) || {};
  return ['pace', 'grip', 'angles', 'eyes'].filter(k => Boolean(ic[k])).length;
}

function sleightDiffRank(d) {
  return { Beginner: 1, Intermediate: 2, Advanced: 3 }[d] || 9;
}

function populateSleightFilters() {
  const bSel = document.getElementById('sleight-book-filter');
  if (bSel) {
    const cur = bSel.value || 'ALL';
    const books = [...new Set(state.sleights.map(sleightBook))].sort();
    bSel.innerHTML = '<option value="ALL">All Books</option>' + books.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
    if ([...bSel.options].some(o => o.value === cur)) bSel.value = cur;
  }
  const cSel = document.getElementById('sleight-cat-filter');
  if (cSel) {
    const curC = cSel.value || 'ALL';
    const cats = [...new Set(state.sleights.map(s => s.category || 'Custom'))].sort();
    cSel.innerHTML = '<option value="ALL">Category: Any</option>' + cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    if ([...cSel.options].some(o => o.value === curC)) cSel.value = curC;
  }
}

function openQuickSleightNoteModal(s) {
  if (!s) return;
  openModal(`Personal Note: ${s.name}`, `
    <form id="qsn-form" class="col">
      ${getSleightBookNote(s) ? `<div class="sleight-book-note">${esc(getSleightBookNote(s))}</div>` : ''}
      <textarea name="myNote" rows="4" class="textarea" placeholder="Handling cue, mirror tell, grip tweak...">${esc(s.myNote || '')}</textarea>
      <button type="submit" class="btn primary full">Save Note</button>
    </form>
  `);
  document.getElementById('qsn-form').addEventListener('submit', ev => {
    ev.preventDefault();
    s.myNote = new FormData(ev.target).get('myNote').trim();
    saveState();
    renderSleights({ keepOrder: true });
    if (sleightDrillState.activeId === s.id) renderSleightDrill();
    closeModal();
    showToast('Note saved.');
  });
}

function openEditSleightModal(existing = null) {
  const s = existing || { id: '', name: '', category: 'Controls', difficulty: 'Intermediate', book: '', page: '', sources: [], proficiency: 0, myNote: '' };
  const src0 = (s.sources && s.sources[0]) || {};
  const bookVal = s.book || src0.book || '';
  const pageVal = s.page || src0.page || '';
  const diffVal = s.difficulty || 'Intermediate';
  const allSources = (s.sources || []).filter(x => x && (x.book || x.note));

  openModal(existing ? `Edit Sleight: ${s.name}` : 'Add Sleight', `
    <form id="es-form" class="col">
      <input name="name" required class="input" value="${esc(s.name)}" placeholder="Sleight name" />
      <div class="grid-2-fixed">
        <input name="category" class="input" value="${esc(s.category || '')}" placeholder="Category (e.g. Controls)" />
        <select name="difficulty" class="select">
          <option value="Beginner" ${diffVal === 'Beginner' ? 'selected' : ''}>Beginner</option>
          <option value="Intermediate" ${diffVal === 'Intermediate' ? 'selected' : ''}>Intermediate</option>
          <option value="Advanced" ${diffVal === 'Advanced' ? 'selected' : ''}>Advanced</option>
        </select>
      </div>
      <div class="grid-2-fixed">
        <input name="book" class="input" value="${esc(bookVal)}" placeholder="Book" />
        <input name="page" class="input" value="${esc(pageVal)}" placeholder="Page (e.g. p. 42)" />
      </div>
      ${allSources.length ? `
        <div class="subcard" style="gap:6px;padding:10px;">
          <div class="section-label">Book Reference${allSources.length > 1 ? 's' : ''}</div>
          ${allSources.map(src => `<div style="font-size:11.5px;"><strong style="color:var(--text);">${esc(src.book || '')}${src.page ? ' • ' + esc(src.page) : ''}</strong>${src.note ? `<div class="muted" style="margin-top:2px;">${esc(src.note)}</div>` : ''}</div>`).join('')}
        </div>
      ` : ''}
      <textarea name="bookNote" rows="2" class="textarea" placeholder="Book technical cue (optional)">${esc(src0.note || '')}</textarea>
      <textarea name="myNote" rows="3" class="textarea" placeholder="My personal notes / tells / handling">${esc(s.myNote || '')}</textarea>
      <div class="row">
        ${existing ? '<button type="button" id="es-delete-btn" class="btn danger">Delete</button>' : ''}
        <button type="submit" class="btn primary grow">Save Sleight</button>
      </div>
    </form>
  `);

  const delBtn = document.getElementById('es-delete-btn');
  if (delBtn && existing) {
    delBtn.addEventListener('click', () => {
      if (!confirm(`Delete sleight "${existing.name}"?`)) return;
      state.sleights = state.sleights.filter(x => x.id !== existing.id);
      saveState(); populateSleightFilters(); renderSleights(); closeModal(); showToast('Sleight deleted.');
    });
  }
  document.getElementById('es-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get('name').trim();
    const category = fd.get('category').trim() || 'Custom';
    const difficulty = fd.get('difficulty');
    const book = fd.get('book').trim();
    const page = fd.get('page').trim();
    const bookNote = fd.get('bookNote').trim();
    const myNote = fd.get('myNote').trim();

    if (existing) {
      existing.name = name;
      existing.category = category;
      existing.difficulty = difficulty;
      existing.book = book;
      existing.page = page;
      existing.myNote = myNote;
      if (book || page || bookNote) {
        existing.sources = existing.sources && existing.sources.length ? existing.sources : [{}];
        if (book) existing.sources[0].book = book;
        if (page) existing.sources[0].page = page;
        existing.sources[0].note = bookNote;
      }
    } else {
      state.sleights.unshift({
        id: makeId('sl'),
        name,
        category,
        difficulty,
        book,
        page,
        sources: (book || page || bookNote) ? [{ book, page, note: bookNote }] : [],
        proficiency: 0,
        myNote
      });
    }
    populateSleightFilters();
    syncAllSleightViews({ keepOrder: false });
    closeModal();
    showToast('Sleight saved.');
  });
}

// Thumb-Friendly Fullscreen Sleight Drill Overlay
const INVIS_ITEMS = [
  { key: 'pace', label: 'Uniform Pace', sub: 'No speed-up before or during the move' },
  { key: 'grip', label: 'Natural Grip', sub: 'Same relaxed hold as fair handling' },
  { key: 'angles', label: 'Angles / Mirror', sub: 'Clean from front, left, and right' },
  { key: 'eyes', label: 'Eyes Up', sub: 'Executed cleanly without looking down' }
];
let sleightDrillState = {
  activeId: null,
  queue: [],
  streak: 0,
  target: 10,
  editingNote: false,
  pulse: ''
};

function openSleightDrill(sleightId, queueIds = null) {
  const sl = state.sleights.find(x => x.id === sleightId);
  if (!sl) return;
  closeActionMenu();
  const q = (Array.isArray(queueIds) && queueIds.length && queueIds.includes(sleightId))
    ? [...queueIds]
    : [sleightId];
  sleightDrillState.activeId = sleightId;
  sleightDrillState.queue = q;
  sleightDrillState.streak = 0;
  sleightDrillState.editingNote = false;
  sleightDrillState.pulse = '';
  document.getElementById('sleight-drill-overlay').classList.remove('hidden');
  renderSleightDrill();
}

function closeSleightDrill() {
  sleightDrillState.activeId = null;
  document.getElementById('sleight-drill-overlay').classList.add('hidden');
  syncAllSleightViews({ keepOrder: true });
}

function recordSleightDrillAttempt(isHit) {
  const s = state.sleights.find(x => x.id === sleightDrillState.activeId);
  if (!s) return;
  s.coldHits = (Number(s.coldHits) || 0) + (isHit ? 1 : 0);
  s.coldMisses = (Number(s.coldMisses) || 0) + (isHit ? 0 : 1);
  s.lastPracticed = todayISO();
  if (isHit) {
    sleightDrillState.streak += 1;
    if (sleightDrillState.streak > (Number(s.bestStreak) || 0)) {
      s.bestStreak = sleightDrillState.streak;
    }
    sleightDrillState.pulse = 'ok';
    if (sleightDrillState.streak === sleightDrillState.target) {
      showToast(`${s.name}: ${sleightDrillState.target}/${sleightDrillState.target} clean in a row!`);
    }
  } else {
    sleightDrillState.streak = 0;
    sleightDrillState.pulse = 'bad';
  }
  saveState();
  renderSleightDrill();
  clearTimeout(window._sdrillPulseTimer);
  window._sdrillPulseTimer = setTimeout(() => {
    const c = document.getElementById('sdrill-streak-card');
    if (c) c.classList.remove('pulse-ok', 'pulse-bad');
  }, 260);
}

function renderSleightDrill() {
  const ov = document.getElementById('sleight-drill-overlay');
  const s = state.sleights.find(x => x.id === sleightDrillState.activeId);
  if (!ov || !s) return;

  const q = sleightDrillState.queue;
  const qi = q.indexOf(s.id);
  const hasQueue = q.length > 1;
  const p = Number(s.proficiency) || 0;
  const hits = Number(s.coldHits) || 0;
  const misses = Number(s.coldMisses) || 0;
  const total = hits + misses;
  const pct = total > 0 ? Math.round((hits / total) * 100) : 0;
  const best = Math.max(Number(s.bestStreak) || 0, sleightDrillState.streak);
  const goalPct = Math.min(100, Math.round((sleightDrillState.streak / sleightDrillState.target) * 100));
  const goalMet = sleightDrillState.streak >= sleightDrillState.target;
  const ic = s.invisCheck || {};
  const invisCnt = getSleightInvisCount(s);
  const srcList = (s.sources || []).filter(x => x && (x.book || x.note));
  const catName = s.category || 'Controls';
  const bookLine = sleightBook(s) + ((s.page || (srcList[0] && srcList[0].page)) ? ` • ${s.page || srcList[0].page}` : '');

  ov.innerHTML = `
    <div class="sdrill-head">
      <div class="row grow" style="min-width:0;">
        <button type="button" id="sdrill-back" class="btn sm shrink0">← Back</button>
        <div class="grow" style="min-width:0;">
          <div class="truncate" style="font-size:15px;font-weight:700;">${esc(s.name)}</div>
          <div class="dim truncate" style="font-size:11px;">${esc(catName)} • ${esc(bookLine)}</div>
        </div>
      </div>
      ${hasQueue ? `
        <div class="row shrink0" style="gap:4px;">
          <button type="button" id="sdrill-prev" class="icon-btn sm" aria-label="Previous sleight">‹</button>
          <span class="mono muted" style="font-size:11px;">${qi + 1}/${q.length}</span>
          <button type="button" id="sdrill-next" class="icon-btn sm" aria-label="Next sleight">›</button>
        </div>
      ` : ''}
    </div>

    <div class="sdrill-body">
      <div id="sdrill-streak-card" class="sdrill-streak-card ${sleightDrillState.pulse === 'ok' ? 'pulse-ok' : sleightDrillState.pulse === 'bad' ? 'pulse-bad' : ''}">
        <div class="row-between wrap">
          <div>
            <div class="section-label">Cold Streak</div>
            <div class="row" style="align-items:baseline;gap:6px;margin-top:4px;">
              <span class="sdrill-streak-num mono ${goalMet ? 'green' : ''}">${sleightDrillState.streak}</span>
              <span class="muted mono" style="font-size:18px;font-weight:700;">/ ${sleightDrillState.target}</span>
              ${goalMet ? '<span class="pill green">Goal Hit ✓</span>' : ''}
            </div>
          </div>
          <div class="row" style="gap:4px;">
            ${[5, 10, 20].map(t => `<button type="button" data-sd-target="${t}" class="btn sm ${sleightDrillState.target === t ? 'primary' : ''}">${t}</button>`).join('')}
          </div>
        </div>
        <div class="sdrill-bar"><div class="sdrill-bar-fill ${goalMet ? 'goal-met' : ''}" style="width:${goalPct}%"></div></div>
        <div class="row-between muted" style="font-size:11px;">
          <span>Best Streak: <strong class="mono" style="color:var(--text);">${best}</strong></span>
          <span>Lifetime Cold: <strong class="mono" style="color:var(--text);">${total ? `${hits}/${total} (${pct}%)` : '—'}</strong></span>
        </div>
      </div>

      ${srcList.length ? `
        <div class="card compact" style="gap:6px;">
          <div class="section-label">Book Cue</div>
          ${srcList.map(src => `<div class="sleight-book-note"><strong style="color:var(--text);">${esc(src.book || '')}${src.page ? ' (' + esc(src.page) + ')' : ''}:</strong> ${esc(src.note || 'Referenced technique.')}</div>`).join('')}
        </div>
      ` : ''}

      <div class="card compact" style="gap:8px;">
        <div class="row-between">
          <div class="section-label">Invisibility Check</div>
          <span class="pill ${invisCnt === 4 ? 'green' : ''}">${invisCnt}/4</span>
        </div>
        <div class="invis-grid">
          ${INVIS_ITEMS.map(it => {
            const on = Boolean(ic[it.key]);
            return `<button type="button" data-sd-invis="${it.key}" class="invis-chip ${on ? 'on' : ''}">
              <div class="invis-chip-top"><span>${it.label}</span><span>${on ? '✓' : '○'}</span></div>
              <div class="invis-chip-sub">${it.sub}</div>
            </button>`;
          }).join('')}
        </div>
      </div>

      <div class="card compact" style="gap:8px;">
        <div class="row-between">
          <div class="section-label">Proficiency</div>
          <span class="pill ${p > 0 ? 'lv' + p : ''}">${p > 0 ? `${p}/5 ${PROF_LABELS[p]}` : 'Unrated'}</span>
        </div>
        <div class="prof-row">${[1,2,3,4,5].map(l => `<button type="button" data-sd-rate="${l}" class="prof-seg ${p > 0 && l <= p ? 'lv' + p : ''}" aria-label="Level ${l}: ${PROF_LABELS[l]}"></button>`).join('')}</div>
      </div>

      <div class="card compact" style="gap:8px;">
        <div class="row-between">
          <div class="section-label">My Tell / Handling Note</div>
          <button type="button" id="sdrill-toggle-note" class="text-btn">${sleightDrillState.editingNote ? 'Cancel' : (s.myNote ? 'Edit' : '+ Add')}</button>
        </div>
        ${sleightDrillState.editingNote ? `
          <form id="sdrill-note-form" class="col">
            <textarea name="myNote" rows="2" class="textarea" placeholder="What flashed in the mirror? Grip adjustment?">${esc(s.myNote || '')}</textarea>
            <button type="submit" class="btn sm primary">Save Note</button>
          </form>
        ` : (s.myNote ? `<div style="font-size:12px;color:var(--text);">${esc(s.myNote)}</div>` : `<div class="dim" style="font-size:11px;font-style:italic;">No personal handling note yet.</div>`)}
      </div>
    </div>

    <div class="sdrill-dock">
      <div class="sdrill-dock-inner">
        <button type="button" id="sdrill-flash-btn" class="sdrill-thumb-btn sdrill-thumb-flash">
          <span>Flash ✕</span>
          <span class="sub">Reset streak</span>
        </button>
        <button type="button" id="sdrill-hit-btn" class="sdrill-thumb-btn sdrill-thumb-hit">
          <span>Clean Hit ✓</span>
          <span class="sub">Streak +1</span>
        </button>
      </div>
    </div>
  `;

  document.getElementById('sdrill-back')?.addEventListener('click', closeSleightDrill);
  document.getElementById('sdrill-prev')?.addEventListener('click', () => {
    const prevIdx = (qi - 1 + q.length) % q.length;
    sleightDrillState.activeId = q[prevIdx];
    sleightDrillState.streak = 0;
    sleightDrillState.editingNote = false;
    sleightDrillState.pulse = '';
    renderSleightDrill();
  });
  document.getElementById('sdrill-next')?.addEventListener('click', () => {
    const nextIdx = (qi + 1) % q.length;
    sleightDrillState.activeId = q[nextIdx];
    sleightDrillState.streak = 0;
    sleightDrillState.editingNote = false;
    sleightDrillState.pulse = '';
    renderSleightDrill();
  });
  ov.querySelectorAll('[data-sd-target]').forEach(b => b.addEventListener('click', () => {
    sleightDrillState.target = Number(b.dataset.sdTarget);
    renderSleightDrill();
  }));
  ov.querySelectorAll('[data-sd-invis]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.sdInvis;
    s.invisCheck = s.invisCheck || {};
    s.invisCheck[k] = !s.invisCheck[k];
    saveState();
    renderSleightDrill();
  }));
  ov.querySelectorAll('[data-sd-rate]').forEach(b => b.addEventListener('click', () => {
    const v = Number(b.dataset.sdRate);
    s.proficiency = s.proficiency === v ? 0 : v;
    syncAllSleightViews({ keepOrder: true });
  }));
  document.getElementById('sdrill-toggle-note')?.addEventListener('click', () => {
    sleightDrillState.editingNote = !sleightDrillState.editingNote;
    renderSleightDrill();
  });
  document.getElementById('sdrill-note-form')?.addEventListener('submit', ev => {
    ev.preventDefault();
    s.myNote = new FormData(ev.target).get('myNote').trim();
    sleightDrillState.editingNote = false;
    saveState();
    renderSleightDrill();
    showToast('Note saved.');
  });
  document.getElementById('sdrill-hit-btn')?.addEventListener('click', () => recordSleightDrillAttempt(true));
  document.getElementById('sdrill-flash-btn')?.addEventListener('click', () => recordSleightDrillAttempt(false));
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeActionMenu();
    if (sleightDrillState.activeId) { closeSleightDrill(); return; }
  }
  if (!sleightDrillState.activeId) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement && document.activeElement.tagName) || '')) return;
  if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); recordSleightDrillAttempt(true); }
  else if (e.key.toLowerCase() === 'f' || e.key === 'Backspace') { e.preventDefault(); recordSleightDrillAttempt(false); }
});

document.getElementById('sleight-filter-toggle').addEventListener('click', () => {
  document.getElementById('sleight-filters-drawer').classList.toggle('hidden');
});

let sleightOrderCache = null;
let sleightScope = null;
let sleightScopeUserSet = false;

function renderSleights(opts) {
  const keepOrder = Boolean(opts && opts.keepOrder === true);
  populateSleightFilters();
  document.getElementById('sleights-datalist').innerHTML = state.sleights.map(s => `<option value="${esc(s.name)}"></option>`).join('');

  const activeSet = getRoutineSleightIds();
  const activeCount = state.sleights.filter(s => activeSet.has(s.id)).length;
  if (!sleightScopeUserSet) {
    sleightScope = activeCount > 0 ? 'active' : 'all';
  } else if (sleightScope === 'active' && activeCount === 0) {
    sleightScope = 'all';
  }

  const scopeToggle = document.getElementById('sleight-scope-toggle');
  if (scopeToggle) {
    const actBtn = scopeToggle.querySelector('[data-sl-scope="active"]');
    const allBtn = scopeToggle.querySelector('[data-sl-scope="all"]');
    if (actBtn) {
      actBtn.textContent = `Active (${activeCount})`;
      actBtn.classList.toggle('active', sleightScope === 'active');
      actBtn.disabled = activeCount === 0;
    }
    if (allBtn) {
      allBtn.textContent = `All (${state.sleights.length})`;
      allBtn.classList.toggle('active', sleightScope === 'all');
    }
  }

  const q = document.getElementById('sleight-search').value.trim().toLowerCase();
  const cf = (document.getElementById('sleight-cat-filter') && document.getElementById('sleight-cat-filter').value) || 'ALL';
  const bf = document.getElementById('sleight-book-filter').value;
  const df = document.getElementById('sleight-diff-filter').value;
  const sort = document.getElementById('sleight-sort').value;

  const activeFilters = [cf, bf, df].filter(v => v !== 'ALL').length;
  const badge = document.getElementById('sleight-filter-badge');
  badge.textContent = String(activeFilters);
  badge.classList.toggle('hidden', activeFilters === 0);

  const items = state.sleights.filter(s => {
    if (sleightScope === 'active' && !activeSet.has(s.id)) return false;
    const book = sleightBook(s);
    const cat = s.category || 'Custom';
    if (cf !== 'ALL' && cat !== cf) return false;
    if (bf !== 'ALL' && book !== bf) return false;
    if (df !== 'ALL' && (s.difficulty || '') !== df) return false;
    const bookNotes = (s.sources || []).map(x => x && x.note || '').join(' ');
    if (q && !`${s.name} ${cat} ${book} ${s.difficulty || ''} ${bookNotes} ${s.myNote || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (keepOrder && Array.isArray(sleightOrderCache)) {
    const posMap = new Map(sleightOrderCache.map((id, idx) => [id, idx]));
    items.sort((a, b) => (posMap.has(a.id) ? posMap.get(a.id) : -1) - (posMap.has(b.id) ? posMap.get(b.id) : -1));
  } else {
    if (sort === 'needs') items.sort((a, b) => (a.proficiency || 0) - (b.proficiency || 0) || a.name.localeCompare(b.name));
    else if (sort === 'prof-desc') items.sort((a, b) => (b.proficiency || 0) - (a.proficiency || 0) || a.name.localeCompare(b.name));
    else if (sort === 'diff') items.sort((a, b) => sleightDiffRank(a.difficulty) - sleightDiffRank(b.difficulty) || a.name.localeCompare(b.name));
    else if (sort === 'book') items.sort((a, b) => sleightBook(a).localeCompare(sleightBook(b)) || a.name.localeCompare(b.name));
    else if (sort === 'stale') items.sort((a, b) => (a.lastPracticed || '0000-00-00').localeCompare(b.lastPracticed || '0000-00-00') || a.name.localeCompare(b.name));
    else items.sort((a, b) => a.name.localeCompare(b.name));
    sleightOrderCache = items.map(s => s.id);
  }

  document.getElementById('sleight-match-pill').textContent = String(items.length);

  const el = document.getElementById('sleights-list');
  el.innerHTML = '';
  if (!items.length) {
    el.innerHTML = `<div class="card"><p class="muted" style="margin:0;font-size:12px;">No sleights match your current filter.${sleightScope === 'active' ? ' Try switching to <strong>All</strong>.' : ''}</p></div>`;
    return;
  }

  const queueIds = items.map(x => x.id);
  items.forEach(s => {
    const p = typeof s.proficiency === 'number' ? s.proficiency : 0;
    const pLabel = p > 0 ? `${p}/5 ${PROF_LABELS[p]}` : 'Unrated';
    const usedIn = state.routines.filter(r => (r.effects || []).some(ef => (ef.beats || []).some(b => (b.sleightId === s.id) || ((b.move || '').toLowerCase() === s.name.toLowerCase())))).map(r => r.title);
    const card = document.createElement('div');
    card.className = 'card compact';
    const src0 = (s.sources && s.sources[0]) || null;
    const bookName = s.book || (src0 && src0.book) || 'Unassigned';
    const pageStr = s.page || (src0 && src0.page) || '';
    const showBook = bookName !== 'Unassigned' || Boolean(pageStr);
    const bookLabel = `${bookName}${pageStr ? ' • ' + pageStr : ''}`;
    const catName = (s.category && s.category !== 'Referenced (Stub)') ? s.category : 'Custom';
    const catCls = categoryTagClass(catName);
    const bookNote = getSleightBookNote(s);
    const invisCnt = getSleightInvisCount(s);
    const coldTotal = (Number(s.coldHits) || 0) + (Number(s.coldMisses) || 0);
    const diffName = s.difficulty || 'Intermediate';
    const diffCls = diffName === 'Beginner' ? 'diff-beg' : diffName === 'Advanced' ? 'diff-adv' : 'diff-int';
    const linkedCatalogEffects = state.effects.filter(ef => (ef.sleightIds || []).includes(s.id));

    card.innerHTML = `<div class="row-start">
      <div class="grow">
        <h3 style="margin:0;font-size:14px;color:var(--text);">${esc(s.name)}</h3>
        <div class="row wrap" style="margin-top:4px;gap:5px;">
          <span class="pill ${catCls}">${esc(catName)}</span>
          <span class="pill ${diffCls}">${esc(diffName)}</span>
          ${invisCnt > 0 ? `<span class="pill ${invisCnt === 4 ? 'green' : ''}" title="Invisibility Check">${invisCnt}/4 Invis</span>` : ''}
          ${showBook ? `<span class="muted" style="font-size:11px;">${esc(bookLabel)}</span>` : ''}
        </div>
      </div>
      <span class="pill shrink0 ${p > 0 ? 'lv' + p : ''}">${pLabel}</span>
    </div>
    ${bookNote ? `<p class="sleight-book-note">${esc(bookNote)}</p>` : ''}
    ${linkedCatalogEffects.length ? `<div class="sl-effect-links">${linkedCatalogEffects.map(ef => `<button type="button" data-sl-jump-ef="${esc(ef.name)}" class="sl-effect-chip" title="View in Catalog">↗ ${esc(ef.name)}</button>`).join('')}</div>` : ''}
    ${s.myNote ? `<button type="button" data-qnote="${s.id}" class="sleight-user-note" title="Tap to edit personal note"><span>✎ ${esc(s.myNote)}</span></button>` : ''}
    <div class="prof-row">${[1,2,3,4,5].map(l => `<button data-sr="${s.id}:${l}" class="prof-seg ${p > 0 && l <= p ? 'lv' + p : ''}" aria-label="Level ${l}: ${PROF_LABELS[l]}"></button>`).join('')}</div>
    <div class="row-between wrap" style="font-size:11px;gap:6px;">
      <div class="col" style="gap:2px;">
        <span class="muted">Last: <strong>${esc(s.lastPracticed || 'Never')}</strong>${coldTotal ? ` • Cold: ${s.coldHits || 0}/${coldTotal}` : ''}${s.bestStreak ? ` • Best: ${s.bestStreak}` : ''}</span>
        ${usedIn.length ? `<span class="green" style="font-size:10.5px;">In: ${usedIn.map(esc).join(', ')}</span>` : ''}
      </div>
      <div class="row shrink0" style="gap:4px;">
        <button type="button" data-drill-sl="${s.id}" class="btn sm primary">Drill</button>
        <button type="button" data-cold-hit="${s.id}" class="pill cold-ok" title="Log Cold Hit">✓</button>
        <button type="button" data-cold-miss="${s.id}" class="pill cold-miss" title="Log Flash">✕</button>
        <button type="button" data-sl-menu="${s.id}" class="more-btn" aria-label="Sleight actions" title="More actions">⋯</button>
      </div>
    </div>`;
    el.appendChild(card);
  });

  el.querySelectorAll('[data-drill-sl]').forEach(b => b.addEventListener('click', () => openSleightDrill(b.dataset.drillSl, queueIds)));
  el.querySelectorAll('[data-sl-jump-ef]').forEach(b => b.addEventListener('click', () => {
    const qInp = document.getElementById('cat-search');
    const bkSel = document.getElementById('cat-book');
    if (bkSel) bkSel.value = 'ALL';
    if (qInp) qInp.value = b.dataset.slJumpEf;
    navigate('repertoire', 'catalog');
    renderCatalog();
  }));
  el.querySelectorAll('[data-qnote]').forEach(b => b.addEventListener('click', () => {
    const s = state.sleights.find(x => x.id === b.dataset.qnote);
    if (s) openQuickSleightNoteModal(s);
  }));
  el.querySelectorAll('[data-sr]').forEach(b => b.addEventListener('click', () => {
    const [id, l] = b.dataset.sr.split(':');
    const s = state.sleights.find(x => x.id === id);
    const v = Number(l);
    if (s) { s.proficiency = s.proficiency === v ? 0 : v; syncAllSleightViews({ keepOrder: true }); }
  }));
  el.querySelectorAll('[data-cold-hit]').forEach(b => b.addEventListener('click', () => logColdAttempt(b.dataset.coldHit, true)));
  el.querySelectorAll('[data-cold-miss]').forEach(b => b.addEventListener('click', () => logColdAttempt(b.dataset.coldMiss, false)));
  el.querySelectorAll('[data-sl-menu]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation();
    const s = state.sleights.find(x => x.id === b.dataset.slMenu);
    if (!s) return;
    openActionMenu(b, [
      { label: s.myNote ? 'Edit Personal Note' : '+ Add Personal Note', onClick: () => openQuickSleightNoteModal(s) },
      { label: 'Schedule Practice', meta: 'Calendar', onClick: () => openScheduleModal('sleight', s.id, s.name) },
      { label: 'Edit Sleight Details', onClick: () => openEditSleightModal(s) }
    ]);
  }));
}

document.querySelectorAll('[data-sl-scope]').forEach(b => b.addEventListener('click', () => {
  sleightScope = b.dataset.slScope;
  sleightScopeUserSet = true;
  renderSleights();
}));
['sleight-search','sleight-cat-filter','sleight-book-filter','sleight-diff-filter','sleight-sort'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener(id === 'sleight-search' ? 'input' : 'change', renderSleights);
});
document.getElementById('add-sleight-btn').addEventListener('click', () => openEditSleightModal(null));

// Presentation Studio
function renderPresentation() {
  const el = document.getElementById('presentation-list');
  el.innerHTML = '';
  state.presentations.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="row-start">
      <div><h3 style="margin:0;font-size:16px;color:var(--text);">${esc(p.effectTitle)}</h3>${p.theoryRef ? `<span class="pill gold" style="margin-top:4px;">${esc(p.theoryRef)}</span>` : ''}</div>
      <div class="row"><button data-ep="${p.id}" class="text-btn">Edit</button><button data-dp="${p.id}" class="text-btn danger">Del</button></div>
    </div>
    ${p.premise ? `<p style="margin:0;font-size:12px;color:var(--muted);"><strong>Premise:</strong> ${esc(p.premise)}</p>` : ''}
    ${p.hook ? `<p style="margin:0;font-size:12px;color:var(--muted);"><strong>Hook:</strong> ${esc(p.hook)}</p>` : ''}
    ${p.fullPatter ? `<div class="subcard" style="font-size:12px;font-style:italic;white-space:pre-line;">${esc(p.fullPatter)}</div>` : ''}
    ${p.closing ? `<p class="muted" style="margin:0;font-size:11px;"><strong>Closing:</strong> ${esc(p.closing)}</p>` : ''}`;
    el.appendChild(card);
  });
  el.querySelectorAll('[data-ep]').forEach(b => b.addEventListener('click', () => { const p = state.presentations.find(x => x.id === b.dataset.ep); if (p) openPresentationModal(p); }));
  el.querySelectorAll('[data-dp]').forEach(b => b.addEventListener('click', () => { if (!confirm('Delete this script?')) return; state.presentations = state.presentations.filter(x => x.id !== b.dataset.dp); saveState(); renderPresentation(); }));
}
function openPresentationModal(existing = null) {
  const p = existing || { id:'', effectTitle:'', premise:'', hook:'', fullPatter:'', closing:'', theoryRef:'' };
  openModal(existing ? 'Edit Script' : 'New Presentation Script', `<form id="pr-form" class="col"><input name="effectTitle" required class="input" value="${esc(p.effectTitle)}" placeholder="Effect title" /><input name="premise" class="input" value="${esc(p.premise)}" placeholder="Core premise / theme" /><input name="hook" class="input" value="${esc(p.hook)}" placeholder="Opening hook" /><textarea name="fullPatter" rows="5" class="textarea" placeholder="Complete patter / script...">${esc(p.fullPatter)}</textarea><input name="closing" class="input" value="${esc(p.closing)}" placeholder="Closing beat" /><input name="theoryRef" class="input" value="${esc(p.theoryRef)}" placeholder="Linked theory or Law (optional)" /><button type="submit" class="btn primary full">Save Script</button></form>`);
  document.getElementById('pr-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const obj = { id: existing ? existing.id : makeId('pres'), effectTitle: fd.get('effectTitle').trim(), premise: fd.get('premise').trim(), hook: fd.get('hook').trim(), fullPatter: fd.get('fullPatter').trim(), closing: fd.get('closing').trim(), theoryRef: fd.get('theoryRef').trim() };
    if (existing) { const i = state.presentations.findIndex(x => x.id === existing.id); if (i >= 0) state.presentations[i] = obj; }
    else state.presentations.unshift(obj);
    saveState(); renderPresentation(); closeModal();
  });
}
document.getElementById('add-pres-btn').addEventListener('click', () => openPresentationModal());

// Theory
let theoryMode = 'principles', theoryBook = 'ALL';
function populateTheoryBooks() {
  const sel = document.getElementById('theory-book-select');
  const books = [...new Set(state.theory.map(t => t.book))].sort();
  sel.innerHTML = '<option value="ALL">All Books</option>' + books.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
}
document.getElementById('theory-book-select').addEventListener('change', e => { theoryBook = e.target.value; renderTheory(); });
document.getElementById('theory-search').addEventListener('input', renderTheory);
function renderTheory() {
  const q = document.getElementById('theory-search').value.trim().toLowerCase();
  const el = document.getElementById('theory-content');
  const list = state.theory.filter(t => (theoryBook === 'ALL' || t.book === theoryBook) && (!q || `${t.title} ${t.summary} ${t.category} ${t.book}`.toLowerCase().includes(q)));
  el.innerHTML = list.map(t => `<div class="card">
    <div class="row-start"><h3 style="margin:0;font-size:14px;color:var(--text);">${esc(t.title)}</h3><span class="pill gold">${esc(t.category || 'Note')}</span></div>
    <p class="muted" style="margin:0;font-size:11px;">${esc(t.book || 'Personal')}${t.page ? ' • ' + esc(t.page) : ''}</p>
    <p style="margin:0;font-size:12px;color:var(--muted);">${esc(t.summary)}</p>
    <div class="row divider-soft" style="justify-content:flex-end;"><button data-edit-th="${esc(t.id)}" class="text-btn">Edit</button><button data-del-th="${esc(t.id)}" class="text-btn danger">Del</button></div>
  </div>`).join('');
  el.querySelectorAll('[data-edit-th]').forEach(b => b.addEventListener('click', () => { const t = state.theory.find(x => x.id === b.dataset.editTh); if (t) openTheoryModal(t); }));
  el.querySelectorAll('[data-del-th]').forEach(b => b.addEventListener('click', () => { if (!confirm('Delete this theory note?')) return; state.theory = state.theory.filter(x => x.id !== b.dataset.delTh); saveState(); populateTheoryBooks(); renderTheory(); }));
}
function openTheoryModal(existing = null) {
  const t = existing || { id:'', title:'', category:'Personal', book:'Personal Notes', page:'', summary:'' };
  openModal(existing ? 'Edit Theory' : 'New Theory', `<form id="th-form" class="col"><input name="title" required class="input" value="${esc(t.title)}" placeholder="Title" /><div class="grid-2-fixed"><input name="category" class="input" value="${esc(t.category)}" placeholder="Category" /><input name="book" class="input" value="${esc(t.book)}" placeholder="Book" /></div><textarea name="summary" rows="4" required class="textarea" placeholder="Summary">${esc(t.summary)}</textarea><button type="submit" class="btn primary full">Save</button></form>`);
  document.getElementById('th-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const obj = { id: existing ? existing.id : makeId('th'), title: fd.get('title').trim(), category: fd.get('category').trim() || 'Personal', book: fd.get('book').trim() || 'Personal Notes', page: existing ? existing.page : '', summary: fd.get('summary').trim() };
    if (existing) { const i = state.theory.findIndex(x => x.id === existing.id); if (i >= 0) state.theory[i] = obj; }
    else state.theory.unshift(obj);
    saveState(); populateTheoryBooks(); renderTheory(); closeModal();
  });
}
document.getElementById('add-theory-btn').addEventListener('click', () => openTheoryModal());

// Practice Calendar & .ics Export
let calYear = new Date().getFullYear(), calMonth = new Date().getMonth(), calSelected = todayISO();
function formatCalDateHuman(iso) {
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  const label = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return iso === todayISO() ? `${label} · Today` : label;
}
function calcPracticeStreak() {
  const doneDates = new Set((state.practiceLog || []).filter(p => p.done && p.date).map(p => p.date));
  if (!doneDates.size) return 0;
  let streak = 0;
  const cur = new Date(todayISO() + 'T00:00:00');
  const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (!doneDates.has(toIso(cur))) cur.setDate(cur.getDate() - 1);
  while (doneDates.has(toIso(cur))) {
    streak++;
    cur.setDate(cur.getDate() - 1);
  }
  return streak;
}
function quickAddSession(itemType, itemId, label, durationMin = 15) {
  state.practiceLog.push({
    id: `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: calSelected,
    itemType,
    itemId: itemId || label,
    label,
    durationMin,
    done: false,
    note: ''
  });
  saveState();
  renderCalendar();
  showToast(`Added "${label}" to ${formatCalDateHuman(calSelected)}.`);
}
function jumpToSessionTarget(p) {
  if (!p) return;
  if (p.itemType === 'stack') { navigate('deck', 'drill'); return; }
  if (p.itemType === 'routine') { navigate('repertoire', 'routines'); return; }
  if (p.itemType === 'sleight') { jumpToSleightsFiltered('name', p.label || ''); return; }
  if (p.itemType === 'effect') {
    const q = document.getElementById('cat-search');
    const bk = document.getElementById('cat-book');
    if (bk) bk.value = 'ALL';
    if (q) q.value = p.label || '';
    navigate('repertoire', 'catalog');
    renderCatalog();
  }
}
function openScheduleModal(itemType = 'sleight', itemId = '', itemLabel = '') {
  openModal('Schedule Practice Session', `<form id="sc-form" class="col">
    <input name="label" required class="input" value="${esc(itemLabel)}" placeholder="Sleight, effect, routine, or stack drill" />
    <div class="grid-2-fixed">
      <div><label class="muted" style="font-size:10px;">Date</label><input name="date" type="date" required class="input" value="${calSelected}" /></div>
      <div><label class="muted" style="font-size:10px;">Minutes</label><input name="durationMin" type="number" min="5" max="180" class="input" value="15" /></div>
    </div>
    <select name="itemType" class="select">
      <option value="sleight" ${itemType === 'sleight' ? 'selected' : ''}>Sleight</option>
      <option value="effect" ${itemType === 'effect' ? 'selected' : ''}>Effect</option>
      <option value="routine" ${itemType === 'routine' ? 'selected' : ''}>Routine</option>
      <option value="stack" ${itemType === 'stack' ? 'selected' : ''}>Stack Drill</option>
    </select>
    <input name="note" class="input" placeholder="Focus note (optional)" />
    <button type="submit" class="btn primary full">Add to Practice Calendar</button>
  </form>`);
  document.getElementById('sc-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.practiceLog.push({ id: `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`, date: fd.get('date'), itemType: fd.get('itemType'), itemId: itemId || fd.get('label').trim(), label: fd.get('label').trim(), durationMin: Number(fd.get('durationMin')) || 15, done: false, note: fd.get('note').trim() });
    calSelected = fd.get('date');
    saveState(); renderCalendar(); closeModal(); showToast('Scheduled!');
  });
}
function exportICS(p) {
  const d = p.date.replace(/-/g, '');
  const cleanLabel = String(p.label || '').replace(/[\r\n]+/g, ' ');
  const cleanNote = String(p.note || '').replace(/[\r\n]+/g, ' ');
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Folio52//v1//EN','BEGIN:VEVENT',`UID:${p.id}@folio52`,`DTSTART;VALUE=DATE:${d}`,`SUMMARY:Practice: ${cleanLabel} (${p.durationMin} min)`,`DESCRIPTION:${cleanNote}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `practice-${d}.ics`; a.click();
  URL.revokeObjectURL(url); showToast('.ics file downloaded.');
}
function renderCalendar() {
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('cal-month-label').textContent = `${monthNames[calMonth]} ${calYear}`;
  const todayBtn = document.getElementById('cal-today-btn');
  const nowD = new Date();
  if (todayBtn) {
    todayBtn.classList.toggle('hidden', calYear === nowD.getFullYear() && calMonth === nowD.getMonth() && calSelected === todayISO());
  }

  const calSum = document.getElementById('cal-summary-bar');
  if (calSum) {
    const todayP = state.practiceLog.filter(p => p.date === todayISO() && !p.done).length;
    const doneAll = state.practiceLog.filter(p => p.done).length;
    const streak = calcPracticeStreak();
    const weekAgo = new Date(todayISO() + 'T00:00:00');
    weekAgo.setDate(weekAgo.getDate() - 6);
    const weekMin = state.practiceLog
      .filter(p => p.done && p.date && new Date(p.date + 'T00:00:00') >= weekAgo)
      .reduce((s, p) => s + (Number(p.durationMin) || 0), 0);
    calSum.innerHTML = `
      <div class="cal-stat"><span class="kpi-lbl">Due Today</span><span class="kpi-val ${todayP ? 'gold' : ''}">${todayP}</span></div>
      <div class="cal-stat"><span class="kpi-lbl">Streak</span><span class="kpi-val ${streak ? 'green' : ''}">${streak}d</span></div>
      <div class="cal-stat"><span class="kpi-lbl">7-Day Min</span><span class="kpi-val mono">${weekMin}m</span></div>
      <div class="cal-stat"><span class="kpi-lbl">Completed</span><span class="kpi-val">${doneAll}</span></div>
    `;
  }

  const first = new Date(calYear, calMonth, 1).getDay();
  const days = new Date(calYear, calMonth + 1, 0).getDate();
  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';
  for (let i = 0; i < first; i++) grid.innerHTML += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const items = state.practiceLog.filter(p => p.date === iso);
    const hasPlan = items.some(x => !x.done), hasDone = items.some(x => x.done);
    const btn = document.createElement('button');
    btn.className = `cal-day ${iso === calSelected ? 'selected' : iso === todayISO() ? 'today' : ''}`;
    btn.innerHTML = `<span>${d}</span><span class="cal-dots">${hasPlan ? '<span class="cal-dot plan"></span>' : ''}${hasDone ? '<span class="cal-dot done"></span>' : ''}</span>`;
    btn.addEventListener('click', () => { calSelected = iso; renderCalendar(); });
    grid.appendChild(btn);
  }

  const dayItems = state.practiceLog.filter(p => p.date === calSelected);
  document.getElementById('cal-selected-date-label').textContent = formatCalDateHuman(calSelected);
  document.getElementById('cal-selected-count').textContent = `${dayItems.length} session${dayItems.length === 1 ? '' : 's'}`;

  // 1-Tap Quick-Schedule Chips (dynamic bottleneck & routine)
  const qa = document.getElementById('cal-quick-add');
  if (qa) {
    const usedIds = getRoutineSleightIds();
    const topBottleneck = state.sleights
      .filter(s => usedIds.has(s.id))
      .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0))[0];
    const firstRoutine = state.routines[0];
    const chips = [
      { type: 'stack', id: 'stack-drill', label: 'Stack Drill', mins: 10, txt: '+ 10m Stack Drill' },
      topBottleneck
        ? { type: 'sleight', id: topBottleneck.id, label: topBottleneck.name, mins: 15, txt: `+ 15m ${topBottleneck.name.slice(0, 22)}${topBottleneck.name.length > 22 ? '…' : ''}` }
        : { type: 'sleight', id: 'sleight-drill', label: 'Sleight Practice', mins: 15, txt: '+ 15m Sleight Practice' },
      firstRoutine
        ? { type: 'routine', id: firstRoutine.id, label: firstRoutine.title, mins: 20, txt: `+ 20m ${firstRoutine.title.slice(0, 20)}${firstRoutine.title.length > 20 ? '…' : ''}` }
        : { type: 'routine', id: 'routine-run', label: 'Routine Run-Through', mins: 20, txt: '+ 20m Routine Run' }
    ];
    qa.innerHTML = chips.map((c, idx) => `<button type="button" data-qadd="${idx}" class="quick-chip">${esc(c.txt)}</button>`).join('');
    qa.querySelectorAll('[data-qadd]').forEach(b => b.addEventListener('click', () => {
      const c = chips[Number(b.dataset.qadd)];
      if (c) quickAddSession(c.type, c.id, c.label, c.mins);
    }));
  }

  const list = document.getElementById('cal-day-sessions');
  list.innerHTML = dayItems.length ? dayItems.map(p => `<div class="card compact ${p.done ? 'green-edge' : ''}" style="flex-direction:row;align-items:center;justify-content:space-between;gap:8px;">
    <div class="grow">
      <div class="row wrap"><strong style="font-size:14px;${p.done ? 'text-decoration:line-through;color:var(--ok);' : 'color:var(--text);'}">${esc(p.label)}</strong><span class="pill">${esc(p.itemType)} • ${p.durationMin}m</span></div>
      ${p.note ? `<p class="muted" style="margin:4px 0 0;font-size:12px;">${esc(p.note)}</p>` : ''}
    </div>
    <div class="row shrink0" style="gap:4px;">
      <button data-pgo="${p.id}" class="btn sm" title="Open in app">Go ›</button>
      <button data-ics="${p.id}" class="btn sm accent">.ics</button>
      <button data-pdone="${p.id}" class="btn sm ${p.done ? 'green-outline' : 'primary'}">${p.done ? 'Done ✓' : 'Done'}</button>
      <button data-pdel="${p.id}" class="text-btn danger">×</button>
    </div>
  </div>`).join('') : '<div class="dim" style="font-size:12px;font-style:italic;">No sessions scheduled — tap a quick chip above or + Schedule.</div>';

  list.querySelectorAll('[data-pgo]').forEach(b => b.addEventListener('click', () => { const p = state.practiceLog.find(x => x.id === b.dataset.pgo); if (p) jumpToSessionTarget(p); }));
  list.querySelectorAll('[data-ics]').forEach(b => b.addEventListener('click', () => { const p = state.practiceLog.find(x => x.id === b.dataset.ics); if (p) exportICS(p); }));
  list.querySelectorAll('[data-pdel]').forEach(b => b.addEventListener('click', () => { state.practiceLog = state.practiceLog.filter(x => x.id !== b.dataset.pdel); saveState(); renderCalendar(); }));
  list.querySelectorAll('[data-pdone]').forEach(b => b.addEventListener('click', () => {
    const p = state.practiceLog.find(x => x.id === b.dataset.pdone); if (!p) return;
    p.done = !p.done;
    if (p.done && p.itemType === 'sleight') {
      const sl = state.sleights.find(s => s.id === p.itemId || s.name.toLowerCase() === p.label.toLowerCase());
      if (sl) sl.lastPracticed = todayISO();
    }
    saveState(); renderCalendar(); showToast(p.done ? 'Logged!' : 'Marked incomplete.');
  }));

  // Upcoming preview when selected day is empty
  const upWrap = document.getElementById('cal-upcoming-wrap');
  if (upWrap) {
    const upcoming = state.practiceLog
      .filter(p => !p.done && p.date > todayISO() && p.date !== calSelected)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3);
    if (!dayItems.length && upcoming.length) {
      upWrap.classList.remove('hidden');
      upWrap.innerHTML = `<div class="section-label muted-lbl">Upcoming Planned</div>` + upcoming.map(p => `
        <button type="button" data-jump-date="${esc(p.date)}" class="hub-list-row" style="width:100%;text-align:left;">
          <div><strong>${esc(p.label)}</strong><div class="dim" style="font-size:10px;">${formatCalDateHuman(p.date)} • ${p.durationMin}m</div></div>
          <span class="muted">›</span>
        </button>
      `).join('');
      upWrap.querySelectorAll('[data-jump-date]').forEach(b => b.addEventListener('click', () => {
        calSelected = b.dataset.jumpDate;
        const dt = new Date(calSelected + 'T00:00:00');
        calYear = dt.getFullYear(); calMonth = dt.getMonth();
        renderCalendar();
      }));
    } else {
      upWrap.classList.add('hidden');
      upWrap.innerHTML = '';
    }
  }
}
document.getElementById('cal-prev-month').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
document.getElementById('cal-next-month').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
document.getElementById('cal-today-btn')?.addEventListener('click', () => { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); calSelected = todayISO(); renderCalendar(); });
document.getElementById('cal-add-btn').addEventListener('click', () => openScheduleModal());


// Theme Manager (light / dark / system)
const THEME_KEY = 'folio52_theme_pref';
const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(pref) {
  const resolved = pref === 'system' ? (mediaDark.matches ? 'dark' : 'light') : pref;
  document.documentElement.setAttribute('data-theme', resolved);
  document.querySelectorAll('[data-theme-set]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeSet === pref);
  });
}
function setTheme(pref) {
  try { localStorage.setItem(THEME_KEY, pref); } catch (e) {}
  applyTheme(pref);
}
function initTheme() {
  let pref = 'system';
  try { pref = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
  applyTheme(pref);
  mediaDark.addEventListener('change', () => {
    let cur = 'system';
    try { cur = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
    if (cur === 'system') applyTheme('system');
  });
  document.querySelectorAll('[data-theme-set]').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.themeSet));
  });
}


const ecBtn = document.getElementById('export-catalog-btn');
if (ecBtn) ecBtn.addEventListener('click', exportCleanCatalog);
const stSel = document.getElementById('active-stack-select');
if (stSel) {
  stSel.addEventListener('change', e => {
    state.activeStackId = e.target.value;
    applyActiveStack();
    saveState();
    renderStackChart();
    initACAAN();
    loadNextDrill();
    renderFaro();
    showToast(`Switched to ${getActiveStackObj().name}.`);
  });
}
const msBtn = document.getElementById('manage-stacks-btn');
if (msBtn) msBtn.addEventListener('click', () => openManageStacksModal());
const fssBtn = document.getElementById('faro-save-stack-btn');
if (fssBtn) fssBtn.addEventListener('click', () => openManageStacksModal(faroDeck));


// =========================================================
// Aronson Lab — Interactive Memorized Deck Trainer
// (Additive module; preserves all existing stack/faro tools)
// =========================================================
let _labInited = false;
let sorterCard = null, sorterStartMs = 0, sorterScore = 0, sorterTotal = 0, sorterStreak = 0, sorterTimes = [];
let epPacket = [], epTargetType = 'max';
let cntTargetCard = null, cntPacketLen = 0;
let reciteRev = false, reciteRevealed = new Set();

function initAronsonLab() {
  if (!_labInited) {
    _labInited = true;
    document.querySelectorAll('.lab-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.labTab;
        document.querySelectorAll('.lab-tab-btn').forEach(b => b.classList.toggle('primary', b === btn));
        ['sorter','groups','endpoints','counting','openindex','recite'].forEach(p => {
          const el = document.getElementById('lab-panel-' + p);
          if (el) el.classList.toggle('hidden', p !== target);
        });
        if (target === 'sorter') nextSorterCard();
        if (target === 'groups') renderNonSeqGroups('val');
        if (target === 'endpoints') newEndpointRound();
        if (target === 'counting') newCountingRound();
        if (target === 'openindex') renderOpenIndex();
        if (target === 'recite') renderReciteGrid();
      });
    });

    // Sorter controls
    document.getElementById('sorter-mode').addEventListener('change', () => {
      const m = document.getElementById('sorter-mode').value;
      document.getElementById('sorter-split-wrap').classList.toggle('hidden', m !== 'halfsplit');
      resetSorter();
    });
    document.getElementById('sorter-split-n').addEventListener('change', resetSorter);
    document.getElementById('sorter-restart').addEventListener('click', resetSorter);
    document.getElementById('sorter-bin-a').addEventListener('click', () => answerSorter('A'));
    document.getElementById('sorter-bin-b').addEventListener('click', () => answerSorter('B'));
    document.addEventListener('keydown', e => {
      const labEl = document.getElementById('stack-mode-lab');
      const spEl = document.getElementById('lab-panel-sorter');
      if (!labEl || labEl.classList.contains('hidden') || !spEl || spEl.classList.contains('hidden')) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') answerSorter('A');
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') answerSorter('B');
    });

    // Groups controls
    document.getElementById('groups-by-val').addEventListener('click', () => {
      document.getElementById('groups-by-val').classList.add('primary');
      document.getElementById('groups-by-suit').classList.remove('primary');
      renderNonSeqGroups('val');
    });
    document.getElementById('groups-by-suit').addEventListener('click', () => {
      document.getElementById('groups-by-suit').classList.add('primary');
      document.getElementById('groups-by-val').classList.remove('primary');
      renderNonSeqGroups('suit');
    });

    // Endpoints controls
    document.getElementById('ep-new-btn').addEventListener('click', newEndpointRound);
    document.getElementById('ep-target-type').addEventListener('change', newEndpointRound);
    document.getElementById('ep-size').addEventListener('change', newEndpointRound);

    // Counting controls
    document.getElementById('cnt-new-btn').addEventListener('click', newCountingRound);
    document.getElementById('cnt-check-btn').addEventListener('click', checkCountingGuess);
    document.getElementById('cnt-reveal-btn').addEventListener('click', () => {
      document.getElementById('cnt-feedback').innerHTML = `Packet has <strong>${cntPacketLen} cards</strong> → #${cntPacketLen} = ${renderBikeChip(cntTargetCard)}`;
    });
    document.getElementById('cnt-guess').addEventListener('keydown', e => { if (e.key === 'Enter') checkCountingGuess(); });

    // Open Index controls
    document.getElementById('oi-target').addEventListener('change', updateOpenIndexOutput);
    document.getElementById('oi-glimpse').addEventListener('change', updateOpenIndexOutput);
    document.getElementById('oi-random-btn').addEventListener('click', () => {
      const sel = document.getElementById('oi-target');
      sel.value = ACTIVE_STACK[Math.floor(Math.random() * 52)];
      simulateOpenIndexCut();
    });
    document.getElementById('oi-cut-btn').addEventListener('click', simulateOpenIndexCut);

    // Recite controls
    document.getElementById('recite-fwd-btn').addEventListener('click', () => {
      reciteRev = false; reciteRevealed.clear();
      document.getElementById('recite-fwd-btn').classList.add('primary');
      document.getElementById('recite-rev-btn').classList.remove('primary');
      renderReciteGrid();
    });
    document.getElementById('recite-rev-btn').addEventListener('click', () => {
      reciteRev = true; reciteRevealed.clear();
      document.getElementById('recite-rev-btn').classList.add('primary');
      document.getElementById('recite-fwd-btn').classList.remove('primary');
      renderReciteGrid();
    });
    document.getElementById('recite-hide-btn').addEventListener('click', () => { reciteRevealed.clear(); renderReciteGrid(); });
    document.getElementById('recite-show-btn').addEventListener('click', () => {
      for (let i = 1; i <= 52; i++) reciteRevealed.add(i);
      renderReciteGrid();
    });
  }
  nextSorterCard();
  renderOpenIndex();
}

// --- 1. Speed Sorter ---
function resetSorter() {
  sorterScore = 0; sorterTotal = 0; sorterStreak = 0; sorterTimes = [];
  document.getElementById('sorter-score').textContent = '0/0';
  document.getElementById('sorter-streak').textContent = '0';
  document.getElementById('sorter-avg').textContent = '—';
  document.getElementById('sorter-feedback').textContent = '';
  const m = document.getElementById('sorter-mode').value;
  const splitN = Math.max(5, Math.min(47, parseInt(document.getElementById('sorter-split-n').value, 10) || 23));
  if (m === 'lowhigh') {
    document.getElementById('sorter-bin-a-lbl').textContent = 'Low (1–26)';
    document.getElementById('sorter-bin-b-lbl').textContent = 'High (27–52)';
  } else if (m === 'oddeven') {
    document.getElementById('sorter-bin-a-lbl').textContent = 'Odd Stack #';
    document.getElementById('sorter-bin-b-lbl').textContent = 'Even Stack #';
  } else {
    document.getElementById('sorter-bin-a-lbl').textContent = `≤ ${splitN}`;
    document.getElementById('sorter-bin-b-lbl').textContent = `≥ ${splitN + 1}`;
  }
  nextSorterCard();
}
function nextSorterCard() {
  const idx = Math.floor(Math.random() * 52);
  sorterCard = { code: ACTIVE_STACK[idx], pos: idx + 1 };
  sorterStartMs = performance.now();
  const frame = document.getElementById('sorter-card-frame');
  if (frame) { frame.className = 'drill-frame face'; frame.innerHTML = renderLargeBikeCard(sorterCard.code); }
}
function answerSorter(bin) {
  if (!sorterCard) return;
  const elapsed = (performance.now() - sorterStartMs) / 1000;
  const m = document.getElementById('sorter-mode').value;
  const splitN = Math.max(5, Math.min(47, parseInt(document.getElementById('sorter-split-n').value, 10) || 23));
  let expected = 'A';
  if (m === 'lowhigh') expected = sorterCard.pos <= 26 ? 'A' : 'B';
  else if (m === 'oddeven') expected = sorterCard.pos % 2 === 1 ? 'A' : 'B';
  else expected = sorterCard.pos <= splitN ? 'A' : 'B';
  const ok = bin === expected;
  sorterTotal++;
  if (ok) { sorterScore++; sorterStreak++; sorterTimes.push(elapsed); } else { sorterStreak = 0; }
  document.getElementById('sorter-score').textContent = `${sorterScore}/${sorterTotal}`;
  document.getElementById('sorter-streak').textContent = String(sorterStreak);
  if (sorterTimes.length) {
    const avg = sorterTimes.reduce((a, b) => a + b, 0) / sorterTimes.length;
    document.getElementById('sorter-avg').textContent = avg.toFixed(2) + 's';
  }
  const sp = document.getElementById('sorter-speed-pill');
  const cls = !ok ? 'slow' : elapsed <= 1.8 ? 'instant' : elapsed <= 3.5 ? 'warn' : 'slow';
  sp.className = 'speed-badge ' + cls;
  sp.textContent = ok ? `${elapsed.toFixed(2)}s • ${elapsed <= 1.8 ? 'Instant!' : 'Good'}` : `Missed (${elapsed.toFixed(2)}s)`;
  document.getElementById('sorter-feedback').innerHTML = `${ok ? '✓' : '✕'} ${renderBikeChip(sorterCard.code)} is <strong>#${sorterCard.pos}</strong>`;
  nextSorterCard();
}

// --- 2. Non-Sequential Study ---
function renderNonSeqGroups(mode) {
  const el = document.getElementById('groups-grid');
  if (!el) return;
  if (mode === 'val') {
    el.innerHTML = RANKS_ASC.map(r => {
      const items = ACTIVE_STACK.map((c, i) => ({ c, pos: i + 1 })).filter(x => x.c.slice(0, -1) === r);
      const locked = items.filter(x => state.lockedCards[x.c] === 'locked').length;
      return `<div class="subcard">
        <div class="row-between"><strong>All ${r}s</strong><span class="pill ${locked === 4 ? 'green' : ''}">${locked}/4 locked</span></div>
        <div class="row wrap" style="gap:6px;">
          ${items.map(x => `<span class="seq-step">${renderBikeChip(x.c)} <strong class="mono">#${x.pos}</strong></span>`).join('')}
        </div>
      </div>`;
    }).join('');
  } else {
    const names = { S: '♠ Spades', D: '♦ Diamonds', C: '♣ Clubs', H: '♥ Hearts' };
    el.innerHTML = ['S','D','C','H'].map(suit => {
      const items = ACTIVE_STACK.map((c, i) => ({ c, pos: i + 1 })).filter(x => x.c.endsWith(suit));
      const locked = items.filter(x => state.lockedCards[x.c] === 'locked').length;
      return `<div class="subcard">
        <div class="row-between"><strong>${names[suit]}</strong><span class="pill ${locked === 13 ? 'green' : ''}">${locked}/13 locked</span></div>
        <div class="row wrap" style="gap:6px;">
          ${items.map(x => `<span class="seq-step">${renderBikeChip(x.c)} <strong class="mono">#${x.pos}</strong></span>`).join('')}
        </div>
      </div>`;
    }).join('');
  }
}

// --- 3. Endpoints Principle Trainer ---
function newEndpointRound() {
  const size = parseInt(document.getElementById('ep-size').value, 10) || 5;
  epTargetType = document.getElementById('ep-target-type').value;
  const idxs = new Set();
  while (idxs.size < size) idxs.add(Math.floor(Math.random() * 52));
  epPacket = [...idxs].map(i => ({ code: ACTIVE_STACK[i], pos: i + 1 }));
  const row = document.getElementById('ep-cards-row');
  row.innerHTML = epPacket.map((x, idx) => `<button type="button" data-ep-idx="${idx}" class="endpoint-card-btn">${renderBikeChip(x.code, 'lg')}</button>`).join('');
  document.getElementById('ep-result').classList.add('hidden');
  row.querySelectorAll('[data-ep-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const picked = epPacket[Number(btn.dataset.epIdx)];
      const winner = epPacket.reduce((best, cur) => epTargetType === 'max' ? (cur.pos > best.pos ? cur : best) : (cur.pos < best.pos ? cur : best));
      const ok = picked.pos === winner.pos;
      row.querySelectorAll('[data-ep-idx]').forEach(b => {
        const it = epPacket[Number(b.dataset.epIdx)];
        if (it.pos === winner.pos) b.classList.add('selected');
        else if (it.pos === picked.pos && !ok) b.classList.add('wrong');
      });
      const res = document.getElementById('ep-result');
      res.classList.remove('hidden');
      const sorted = [...epPacket].sort((a, b) => a.pos - b.pos).map(x => `${renderBikeChip(x.code)} <span class="mono">#${x.pos}</span>`).join(' → ');
      res.innerHTML = `<div class="${ok ? 'green' : 'red'}" style="font-weight:700;margin-bottom:6px;">${ok ? '✓ Exact Endpoint!' : `✕ That was #${picked.pos}. ${epTargetType === 'max' ? 'Highest' : 'Lowest'} is #${winner.pos}`}</div><div class="muted" style="font-size:11px;">Order: ${sorted}</div>`;
    });
  });
}

// --- 4. Counting Principle Simulator ---
function newCountingRound() {
  cntPacketLen = 7 + Math.floor(Math.random() * 12);
  cntTargetCard = ACTIVE_STACK[cntPacketLen - 1];
  const pkt = ACTIVE_STACK.slice(0, cntPacketLen);
  for (let i = pkt.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pkt[i], pkt[j]] = [pkt[j], pkt[i]]; }
  document.getElementById('cnt-spread').innerHTML = pkt.map(c => renderBikeChip(c)).join('');
  document.getElementById('cnt-guess').value = '';
  document.getElementById('cnt-feedback').textContent = 'Count the cards above silently, then name the cut-to card.';
}
function checkCountingGuess() {
  const g = normCard(document.getElementById('cnt-guess').value);
  if (!g) return;
  const ok = g === cntTargetCard;
  document.getElementById('cnt-feedback').innerHTML = ok
    ? `<span class="green" style="font-weight:700;">✓ Nailed it!</span> (${cntPacketLen} cards → ${renderBikeChip(cntTargetCard)})`
    : `<span class="red" style="font-weight:700;">✕ Not quite.</span> Packet has <strong>${cntPacketLen} cards</strong> → #${cntPacketLen} = ${renderBikeChip(cntTargetCard)}`;
}

// --- 5. Open Index Simulator ---
function renderOpenIndex() {
  const tSel = document.getElementById('oi-target');
  const gSel = document.getElementById('oi-glimpse');
  if (!tSel || !gSel) return;
  const curT = tSel.value || ACTIVE_STACK[17];
  const curG = gSel.value || ACTIVE_STACK[14];
  const opts = ACTIVE_STACK.map((c, i) => `<option value="${c}">${c} (#${i + 1})</option>`).join('');
  tSel.innerHTML = opts;
  gSel.innerHTML = opts;
  tSel.value = ACTIVE_STACK.includes(curT) ? curT : ACTIVE_STACK[0];
  gSel.value = ACTIVE_STACK.includes(curG) ? curG : ACTIVE_STACK[0];
  updateOpenIndexOutput();
}
function simulateOpenIndexCut() {
  const t = document.getElementById('oi-target').value;
  const tPos = ACTIVE_STACK.indexOf(t) + 1;
  const err = Math.floor(Math.random() * 13) - 6;
  const gIdx = (tPos - 1 + err + 52) % 52;
  document.getElementById('oi-glimpse').value = ACTIVE_STACK[gIdx];
  updateOpenIndexOutput();
}
function updateOpenIndexOutput() {
  const t = document.getElementById('oi-target').value;
  const g = document.getElementById('oi-glimpse').value;
  const tPos = ACTIVE_STACK.indexOf(t) + 1;
  const gPos = ACTIVE_STACK.indexOf(g) + 1;
  const diff = (tPos - gPos + 52) % 52;
  const fromTop = diff === 0 ? 52 : diff;
  const out = document.getElementById('oi-output');
  let action = '';
  if (diff === 0) action = 'Exact hit! Target is the glimpsed bottom card.';
  else if (fromTop === 1) action = 'Already on top (position #1)! Ready to palm or force.';
  else if (fromTop <= 26) action = `Target is <strong>${fromTop} from the TOP</strong>. Transfer ${fromTop - 1} card${fromTop - 1 === 1 ? '' : 's'} from top to bottom (or pinky count).`;
  else action = `Target is <strong>${52 - fromTop + 1} from the BOTTOM</strong>. Bring ${52 - fromTop + 1} cards from bottom to top (double undercut) to put it on top.`;
  out.innerHTML = `<div class="row wrap" style="margin-bottom:6px;">
    <span class="seq-step">Target: ${renderBikeChip(t)} <strong>#${tPos}</strong></span>
    <span class="seq-step">Glimpsed Bottom: ${renderBikeChip(g)} <strong>#${gPos}</strong></span>
  </div><div>${action}</div>`;
}

// --- 6. Moments to Remember (Recitation Grid) ---
function renderReciteGrid() {
  const el = document.getElementById('recite-grid');
  if (!el) return;
  const order = Array.from({ length: 52 }, (_, i) => reciteRev ? 52 - i : i + 1);
  el.innerHTML = order.map(pos => {
    const code = ACTIVE_STACK[pos - 1];
    const shown = reciteRevealed.has(pos);
    return `<div data-recite-pos="${pos}" class="recite-card ${shown ? 'revealed' : ''}">
      <span class="mono muted" style="font-size:10px;">#${pos}</span>
      <span style="font-size:13px;font-weight:700;">${shown ? renderBikeChip(code) : '•••'}</span>
    </div>`;
  }).join('');
  el.querySelectorAll('[data-recite-pos]').forEach(card => {
    card.addEventListener('click', () => {
      const p = Number(card.dataset.recitePos);
      if (reciteRevealed.has(p)) reciteRevealed.delete(p); else reciteRevealed.add(p);
      renderReciteGrid();
    });
  });
}

async function initApp() {
  initTheme();
  await loadSeedCatalog();
  state = loadState();
  applyActiveStack();
  updateProgressUI();
  setStackSplit('full');
  syncSuitButtons();
  loadNextDrill();
  initACAAN();
  setFaroSeed('aronson');
  populateBookFilter();
  populateTheoryBooks();
  renderCatalog();
  renderRoutines();
  renderSleights();
  renderPresentation();
  renderTheory();
  navigate('deck', 'overview');
}
initApp();

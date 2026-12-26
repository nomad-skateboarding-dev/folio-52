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
function buildUSNDO() {
  return [...RANKS_ASC.map(r => r + 'S'), ...RANKS_ASC.map(r => r + 'D'), ...RANKS_DESC.map(r => r + 'C'), ...RANKS_DESC.map(r => r + 'H')];
}
function buildSwappedNDO() {
  return [...RANKS_ASC.map(r => r + 'D'), ...RANKS_ASC.map(r => r + 'S'), ...RANKS_DESC.map(r => r + 'C'), ...RANKS_DESC.map(r => r + 'H')];
}
function applyOutFaro(d) { const o = []; for (let i = 0; i < 26; i++) o.push(d[i], d[i + 26]); return o; }
function applyInFaro(d) { const o = []; for (let i = 0; i < 26; i++) o.push(d[i + 26], d[i]); return o; }
function applyReverseOutFaro(d) { const t = [], b = []; for (let i = 0; i < 52; i++) (i % 2 === 0 ? t : b).push(d[i]); return t.concat(b); }
function applyReverseInFaro(d) { const t = [], b = []; for (let i = 0; i < 52; i++) (i % 2 === 0 ? b : t).push(d[i]); return t.concat(b); }

const US_NDO = buildUSNDO();
const SWAPPED_NDO = buildSwappedNDO();
let DARWIN_STACK = [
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

function loadState() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('darwin_stack_studio_v4') || localStorage.getItem('nomad_ortiz_studio_v3');
    if (raw) parsed = JSON.parse(raw);
  } catch (e) {}
  return {
    lockedCards: (parsed && parsed.lockedCards) || {},
    stackNotes: (parsed && parsed.stackNotes) || {},
    effects: (parsed && Array.isArray(parsed.effects) && parsed.effects.length) ? parsed.effects : SEED_CATALOG.effects.map(e => ({ ...e })),
    sleights: (parsed && Array.isArray(parsed.sleights) && parsed.sleights.length) ? parsed.sleights : SEED_CATALOG.sleights.map(s => ({ ...s, proficiency: 0, lastPracticed: '', myNote: '' })),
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
  "catalogName": "Folio 52 \u2014 Public Domain Catalog",
  "schemaVersion": "v4-generic",
  "storageNamespace": "folio52_generic_v1",
  "bookCount": 2,
  "books": [
    {
      "id": "expert-at-the-card-table",
      "book": "The Expert at the Card Table",
      "author": "S. W. Erdnase",
      "year": 1902,
      "publisher": "Frederick J. Drake & Co. (1905 printing)",
      "schemaVersion": "v4",
      "partial": true,
      "scopeNote": "Public domain 1902 text (1905 Drake printing). Includes Theory, Technical Terms/Glossary, and Sleights extracted from the readable text (pp. 9\u201396), plus Table of Contents index for Legerdemain Sleights (pp. 128\u2013170) and Card Tricks (pp. 171\u2013204)."
    },
    {
      "id": "memories-are-made-of-this",
      "book": "Memories Are Made of This",
      "author": "Simon Aronson",
      "year": 2009,
      "publisher": "Simon Aronson (3rd ed., designed by Andi Gladwin)",
      "schemaVersion": "v4",
      "partial": false,
      "scopeNote": "Simon Aronson's Introduction to Memorized Deck Magic (1999/2002/2009), including the Aronson Stack, 5 core principles, 3 location/switch effects, memorization tips, and 2009 Shuffle Tracking bonus."
    }
  ],
  "effects": [
    {
      "id": "teatct::the-exclusive-coterie",
      "name": "The Exclusive Coterie",
      "book": "The Expert at the Card Table",
      "page": "p. 172",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Partial Setup",
      "stackImpact": "Destroys Stack",
      "difficulty": "Advanced",
      "summary": "Classic Erdnase card-table trick listed in Table of Contents (p. 172).",
      "partial": true,
      "sleightIds": [
        "diagonal-palm-shift",
        "blind-shuffle-top-1"
      ]
    },
    {
      "id": "teatct::the-divining-rod",
      "name": "The Divining Rod",
      "book": "The Expert at the Card Table",
      "page": "p. 174",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 174).",
      "partial": true,
      "sleightIds": [
        "blind-shuffle-top-1"
      ]
    },
    {
      "id": "teatct::the-invisible-flight",
      "name": "The Invisible Flight",
      "book": "The Expert at the Card Table",
      "page": "p. 177",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Advanced",
      "summary": "Erdnase's two-card transposition utilizing the Palm Change (TOC p. 177).",
      "partial": true,
      "sleightIds": [
        "palm-change"
      ]
    },
    {
      "id": "teatct::the-prearranged-deck",
      "name": "The Prearranged Deck",
      "book": "The Expert at the Card Table",
      "page": "p. 179",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Full-deck prearrangement showcase (TOC p. 179). Pairs cleanly with the Simon Aronson Stack.",
      "partial": true,
      "sleightIds": [
        "blind-shuffles-full-deck",
        "fancy-blind-cut-1"
      ]
    },
    {
      "id": "teatct::the-traveling-cards",
      "name": "The Traveling Cards",
      "book": "The Expert at the Card Table",
      "page": "p. 185",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 185).",
      "partial": true,
      "sleightIds": [
        "top-palm-1"
      ]
    },
    {
      "id": "teatct::the-row-of-ten-cards",
      "name": "The Row of Ten Cards",
      "book": "The Expert at the Card Table",
      "page": "p. 188",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 188).",
      "partial": true,
      "sleightIds": []
    },
    {
      "id": "teatct::the-acrobatic-jacks",
      "name": "The Acrobatic Jacks",
      "book": "The Expert at the Card Table",
      "page": "p. 191",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase transposition of the four Jacks (TOC p. 191).",
      "partial": true,
      "sleightIds": [
        "two-handed-shift",
        "top-change"
      ]
    },
    {
      "id": "teatct::a-mind-reading-trick",
      "name": "A Mind Reading Trick",
      "book": "The Expert at the Card Table",
      "page": "p. 194",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 194).",
      "partial": true,
      "sleightIds": [
        "card-thought-of-riffle"
      ]
    },
    {
      "id": "teatct::power-of-concentrated-thought",
      "name": "Power of Concentrated Thought",
      "book": "The Expert at the Card Table",
      "page": "p. 196",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 196).",
      "partial": true,
      "sleightIds": []
    },
    {
      "id": "teatct::the-acme-of-control",
      "name": "The Acme of Control",
      "book": "The Expert at the Card Table",
      "page": "p. 197",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Advanced",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 197).",
      "partial": true,
      "sleightIds": [
        "blind-shuffle-selected-card"
      ]
    },
    {
      "id": "teatct::the-card-and-handkerchief",
      "name": "The Card and Handkerchief",
      "book": "The Expert at the Card Table",
      "page": "p. 198",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 198).",
      "partial": true,
      "sleightIds": [
        "top-palm-1"
      ]
    },
    {
      "id": "teatct::the-top-and-bottom-production",
      "name": "The Top and Bottom Production",
      "book": "The Expert at the Card Table",
      "page": "p. 200",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase production of four Aces from top and bottom of the deck (TOC p. 200).",
      "partial": true,
      "sleightIds": [
        "blind-shuffle-top-1"
      ]
    },
    {
      "id": "teatct::the-three-aces",
      "name": "The Three Aces",
      "book": "The Expert at the Card Table",
      "page": "p. 202",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Partial Setup",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase Ace production and location effect (TOC p. 202).",
      "partial": true,
      "sleightIds": [
        "bottom-deal"
      ]
    },
    {
      "id": "teatct::the-card-and-hat",
      "name": "The Card and Hat",
      "book": "The Expert at the Card Table",
      "page": "p. 204",
      "venue": "Standing",
      "gaffed": "Ungaffed",
      "setup": "Impromptu",
      "stackImpact": "Destroys Stack",
      "difficulty": "Intermediate",
      "summary": "Classic Erdnase card trick listed in Table of Contents (p. 204).",
      "partial": true,
      "sleightIds": []
    },
    {
      "id": "aronson::pulse-reading",
      "name": "Pulse Reading",
      "book": "Memories Are Made of This",
      "page": "pp. 22\u201323",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Beginner",
      "summary": "Spectator cuts off a packet from the top of the Aronson stack, looks at the face card, shuffles, and spreads; secret counting of the spread reveals the exact original cut-to card.",
      "partial": false,
      "sleightIds": []
    },
    {
      "id": "aronson::center-cut-location",
      "name": "Center Cut Location",
      "book": "Memories Are Made of This",
      "page": "p. 24",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Uses the Endpoint principle: the card with the highest stack number in a withdrawn center block is the original cut-to selection.",
      "partial": false,
      "sleightIds": []
    },
    {
      "id": "aronson::five-card-location",
      "name": "Five Card Location",
      "book": "Memories Are Made of This",
      "page": "p. 25",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Note the relative position (1st\u20135th from the face) of a pointed-to protruding card, then match it against the sorted stack numbers of the five returned cards.",
      "partial": false,
      "sleightIds": []
    },
    {
      "id": "aronson::named-triumph",
      "name": "Named Triumph",
      "book": "Memories Are Made of This",
      "page": "p. 29",
      "venue": "Table",
      "gaffed": "Ungaffed",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Advanced",
      "summary": "Open Index application: bring a freely named card to the top via estimation cut and glimpse adjustment, then execute a Triumph shuffle leaving it face up.",
      "partial": false,
      "sleightIds": []
    },
    {
      "id": "aronson::shuffle-tracking-2009",
      "name": "Shuffle Tracking (2009 Bonus)",
      "book": "Memories Are Made of This",
      "page": "pp. 46\u201352",
      "venue": "Standing",
      "gaffed": "Ungaffed (Pocket Divider Switch)",
      "setup": "Full Stack",
      "stackImpact": "Preserves Stack",
      "difficulty": "Intermediate",
      "summary": "Glimpse a freely peeked card, switch in a pocketed Aronson stack using a divider, and deal bunches face up until the target card's exact position arrives face down.",
      "partial": false,
      "sleightIds": []
    }
  ],
  "sleights": [
    {
      "id": "blind-shuffle-top-1",
      "name": "Blind Shuffle I: Retain Top Stock",
      "category": "Shuffles",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 30",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 30",
          "note": "Under cut about half deck, in-jog first card and shuffle off. Under cut to in-jog and throw on top."
        }
      ]
    },
    {
      "id": "blind-shuffle-top-2",
      "name": "Blind Shuffle II: Retain Top Stock & Shuffle Whole Deck",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 31",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 31",
          "note": "Under cut about 3/4, in-jog first card and shuffle off. Under cut 3/4 forming break at in-jog, shuffle off to break and throw balance on top."
        }
      ]
    },
    {
      "id": "blind-shuffle-bottom-3",
      "name": "Blind Shuffle III: Retain Bottom Stock & Shuffle Whole Deck",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 32",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 32",
          "note": "Under cut 3/4, shuffle off 2/3, in-jog one card and throw balance on top. Under cut to include in-jog card and shuffle off."
        }
      ]
    },
    {
      "id": "blind-riffle-top-1",
      "name": "Blind Riffle I: Retain Top Stock",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 34",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 34",
          "note": "Upper cut half, in-jog top card of left packet, riffle left faster so top stock remains intact with one extra card on top."
        }
      ]
    },
    {
      "id": "blind-riffle-bottom-2",
      "name": "Blind Riffle II: Retain Bottom Stock",
      "category": "Shuffles",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 36",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 36",
          "note": "Release bottom stock first with left thumb, then continue riffling remaining cards normally and square up."
        }
      ]
    },
    {
      "id": "blind-cut-1",
      "name": "Blind Cut I: Retain Bottom Stock (Top Losing One)",
      "category": "Cuts",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 39",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 39",
          "note": "Pull out upper portion with right hand while retaining top card on left packet with index finger tip; drop left, swing right on top."
        }
      ]
    },
    {
      "id": "blind-cut-2",
      "name": "Blind Cut II: Retain Complete Stock",
      "category": "Cuts",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 40",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 40",
          "note": "Draw out under portion rapidly with left hand toward dealer; right follows slowly dropping top portion back on top."
        }
      ]
    },
    {
      "id": "blind-cut-3",
      "name": "Blind Cut III: Retain Top Stock",
      "category": "Cuts",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 41",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 41",
          "note": "Draw off top stock, drop, replace bottom on top holding a break, run-cut small packets to break, throw balance on top."
        }
      ]
    },
    {
      "id": "blind-cut-4",
      "name": "Blind Cut IV: Retain Bottom Stock",
      "category": "Cuts",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 42",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 42",
          "note": "Draw out bottom stock, drop top, replace bottom on top holding a break, run-cut to break, throw balance on top."
        }
      ]
    },
    {
      "id": "fancy-blind-cut-1",
      "name": "Fancy Blind Cut I (3-Throw)",
      "category": "Cuts",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 44",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 44",
          "note": "Three-packet false cut retaining the entire order of the deck."
        }
      ]
    },
    {
      "id": "fancy-blind-cut-2",
      "name": "Fancy Blind Cut II (4-Throw)",
      "category": "Cuts",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 45",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 45",
          "note": "Four-packet false cut retaining the entire order of the deck."
        }
      ]
    },
    {
      "id": "one-handed-fancy-true-cut",
      "name": "One-Handed Fancy True Cut",
      "category": "Cuts",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 46",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 46",
          "note": "Hook up top portion with right second fingertip and drop packets cleanly."
        }
      ]
    },
    {
      "id": "crimp-locate-cut",
      "name": "Locate Cut by Crimp",
      "category": "Crimps",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 48",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 48",
          "note": "Concave or convex crimp in the under packet so the cut naturally finds the break."
        }
      ]
    },
    {
      "id": "jog-locate-cut",
      "name": "Locate Cut by Jog",
      "category": "Controls",
      "difficulty": "Beginner",
      "book": "The Expert at the Card Table",
      "page": "p. 50",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 50",
          "note": "Leave a card slightly protruding at the side or end to locate the cut by touch."
        }
      ]
    },
    {
      "id": "bottom-deal",
      "name": "Bottom Dealing (Two-Handed)",
      "category": "Deals",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 52",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 52",
          "note": "Push top card slightly over as cover; third finger pushes bottom card out as left thumb draws top back."
        }
      ]
    },
    {
      "id": "top-bottom-deal-one-hand",
      "name": "Top & Bottom Dealing (One Hand)",
      "category": "Deals",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 56",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 56",
          "note": "Single-handed top and bottom deals concealed by the natural swing of the hand toward each player."
        }
      ]
    },
    {
      "id": "second-deal",
      "name": "Second Dealing",
      "category": "Deals",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 58",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 58",
          "note": "Push top and second cards slightly together; right hand takes second as left thumb retracts top."
        }
      ]
    },
    {
      "id": "stock-shuffling",
      "name": "Erdnase System of Stock Shuffling",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 68",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 68",
          "note": "Two-, three-, four-, five-, and twelve-card stocks using jogs, breaks, runs, and throws."
        }
      ]
    },
    {
      "id": "cull-shuffling",
      "name": "Erdnase System of Cull Shuffling",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 78",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 78",
          "note": "Gather desired cards from scattered positions to the bottom during an ordinary-looking hand shuffle."
        }
      ]
    },
    {
      "id": "top-palm-1",
      "name": "Top Palm (First & Second Methods)",
      "category": "Palming",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 83",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 83",
          "note": "Left little finger lifts top cards into right palm while squaring up the deck."
        }
      ]
    },
    {
      "id": "bottom-palm-1",
      "name": "Bottom Palm (First & Second Methods)",
      "category": "Palming",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 86",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 86",
          "note": "Grip corner of bottom cards and pivot them into left palm while dropping deck to be cut."
        }
      ]
    },
    {
      "id": "bottom-palm-riffle",
      "name": "Bottom Palm When Cards Are Riffled",
      "category": "Palming",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 90",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 90",
          "note": "Tilt deck on end to square up on the table, then pivot bottom cards into left palm."
        }
      ]
    },
    {
      "id": "two-handed-shift",
      "name": "Two-Handed Shift (TOC)",
      "category": "Controls",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 97",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 97",
          "note": "Listed in Table of Contents."
        }
      ]
    },
    {
      "id": "erdnase-shift-one-hand",
      "name": "Erdnase Shift (One Hand, TOC)",
      "category": "Controls",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 99",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 99",
          "note": "Listed in Table of Contents."
        }
      ]
    },
    {
      "id": "diagonal-palm-shift",
      "name": "The Diagonal Palm Shift (TOC)",
      "category": "Controls",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 137",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 137",
          "note": "Legerdemain section (TOC p. 137)."
        }
      ]
    },
    {
      "id": "blind-shuffle-selected-card",
      "name": "Blind Shuffle for Securing Selected Card (TOC)",
      "category": "Shuffles",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 141",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 141",
          "note": "Legerdemain section (TOC p. 141)."
        }
      ]
    },
    {
      "id": "top-change",
      "name": "The Top Change (TOC)",
      "category": "Switches",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 147",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 147",
          "note": "Legerdemain section (TOC p. 147)."
        }
      ]
    },
    {
      "id": "palm-change",
      "name": "The Palm Change (TOC)",
      "category": "Switches",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 149",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 149",
          "note": "Legerdemain section (TOC p. 149)."
        }
      ]
    },
    {
      "id": "blind-shuffles-full-deck",
      "name": "Blind Shuffles Retaining Entire Order (Methods 1\u20135, TOC)",
      "category": "Shuffles",
      "difficulty": "Advanced",
      "book": "The Expert at the Card Table",
      "page": "p. 159",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 159",
          "note": "Legerdemain section (TOC pp. 159\u2013165)."
        }
      ]
    },
    {
      "id": "card-thought-of-riffle",
      "name": "Determining a Card Thought Of (By the Riffle, TOC)",
      "category": "Revelations",
      "difficulty": "Intermediate",
      "book": "The Expert at the Card Table",
      "page": "p. 166",
      "sources": [
        {
          "book": "The Expert at the Card Table",
          "page": "p. 166",
          "note": "Legerdemain section (TOC p. 166)."
        }
      ]
    },
    {
      "id": "pocket-divider-deck-switch",
      "name": "Pocket Divider Deck Switch",
      "category": "Switches",
      "difficulty": "Beginner",
      "book": "Memories Are Made of This",
      "page": "pp. 47\u201348",
      "sources": [
        {
          "book": "Memories Are Made of This",
          "page": "pp. 47\u201348",
          "note": "Keep a memorized deck loose in pocket with a cardboard/comb divider separating it from the working deck."
        }
      ]
    }
  ],
  "theory": [
    {
      "id": "teatct::primary-accomplishments",
      "title": "Primary Accomplishments",
      "category": "Core Principle",
      "book": "The Expert at the Card Table",
      "page": "p. 21",
      "summary": "The first acquirement is proficiency at blind shuffling and cutting. No single sleight is effective if you cannot protect the deck before or after it."
    },
    {
      "id": "teatct::uniformity-of-action",
      "title": "Uniformity of Action",
      "category": "Core Principle",
      "book": "The Expert at the Card Table",
      "page": "p. 22",
      "summary": "Keep grip, speed, and rhythm identical whether an action is true or blind. Any departure from your customary manner invites suspicion."
    },
    {
      "id": "teatct::deportment",
      "title": "Deportment & Restraint",
      "category": "Core Principle",
      "book": "The Expert at the Card Table",
      "page": "p. 22",
      "summary": "Maintain a quiet, unostentatious demeanor and gentlemanly reserve. Suppress emotion over outcomes and avoid unnecessary displays of dexterity."
    },
    {
      "id": "teatct::effect-of-suspicion",
      "title": "Effect of Suspicion",
      "category": "Psychology",
      "book": "The Expert at the Card Table",
      "page": "p. 24",
      "summary": "Even mere suspicion of skill destroys the illusion of even chances. Alertness is normal; suspicion of manipulation ends the advantage."
    },
    {
      "id": "teatct::acquiring-the-art",
      "title": "Practice Setup & Hands",
      "category": "Practice Discipline",
      "book": "The Expert at the Card Table",
      "page": "p. 24",
      "summary": "Practice seated naturally at a card table with a mirror opposite. Use new, thin, flexible cards; hand size matters far less than keeping hands moderately soft and dry."
    },
    {
      "id": "teatct::importance-of-details",
      "title": "Importance of Details",
      "category": "Core Principle",
      "book": "The Expert at the Card Table",
      "page": "p. 25",
      "summary": "Nothing is too trivial if it avoids suspicion or refines execution. Plan and practice lead-ins and transitions until they become mechanical."
    },
    {
      "id": "teatct::term-stock",
      "title": "Term: Stock",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 25",
      "summary": "That portion of the deck containing certain cards placed in a particular order for dealing, or desired cards placed at top or bottom."
    },
    {
      "id": "teatct::term-run",
      "title": "Term: Run",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 26",
      "summary": "To draw off one card at a time during the process of the hand shuffle."
    },
    {
      "id": "teatct::term-jog",
      "title": "Term: Jog (In-Jog / Out-Jog)",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 26",
      "summary": "A card protruding about a quarter of an inch to fix a location: over the little finger (in-jog) or over the first finger (out-jog)."
    },
    {
      "id": "teatct::term-break",
      "title": "Term: Break",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 26",
      "summary": "A space or division of 1/8 to 1/4 inch held in the deck by thumb or finger to throw packets intact."
    },
    {
      "id": "teatct::term-throw",
      "title": "Term: Throw",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 27",
      "summary": "To pass a packet of cards from right hand to left in one group during a shuffle, retaining their order."
    },
    {
      "id": "teatct::term-cull",
      "title": "Term: Cull",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 27",
      "summary": "To gather desired cards from various positions in the deck to the bottom during an ordinary-looking shuffle."
    },
    {
      "id": "teatct::term-shift",
      "title": "Term: Shift",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 28",
      "summary": "To return the two portions of the deck to the positions occupied before the cut was made."
    },
    {
      "id": "teatct::term-crimp",
      "title": "Term: Crimp",
      "category": "Glossary",
      "book": "The Expert at the Card Table",
      "page": "p. 28",
      "summary": "To bend one or a number of cards so that they may be distinguished or located by touch."
    },
    {
      "id": "aronson::secret-identity",
      "title": "Stack Number as Secret Identity",
      "category": "Core Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 9\u201311",
      "summary": "Each card's stack number acts as a hidden second identity, allowing invisible divisions (high/low, odd/even, modular endings) that survive face-up spreads."
    },
    {
      "id": "aronson::no-formula-substitute",
      "title": "No Substitute for Memorization",
      "category": "Practice Discipline",
      "book": "Memories Are Made of This",
      "page": "pp. 17\u201318",
      "summary": "Mathematical formula stacks slow you down under fire. Instant, unassisted recall frees attention for patter, pacing, and layered calculations."
    },
    {
      "id": "aronson::secret-groups",
      "title": "1. Secret Groups & Floating Breakpoints",
      "category": "Memorized Deck Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 20\u201321",
      "summary": "Divide the deck by stack numbers into uneven or floating groups (using a glimpsed key card) so shuffling inside groups preserves order."
    },
    {
      "id": "aronson::counting-principle",
      "title": "2. Counting Principle",
      "category": "Memorized Deck Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 22\u201323",
      "summary": "Secretly counting the cards in a cut-off packet immediately identifies its original face card via the stack."
    },
    {
      "id": "aronson::endpoints-principle",
      "title": "3. Endpoints Principle",
      "category": "Memorized Deck Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 24\u201325",
      "summary": "In a contiguous block, the highest stack number is the face card and the lowest is the top card; relative rank also works across shuffled subsets."
    },
    {
      "id": "aronson::mathematical-principles",
      "title": "4. Mathematical Principles",
      "category": "Memorized Deck Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 26\u201327",
      "summary": "Known positions simplify clock cuts, faro tracking, binary counts, and stay-stack relationships while keeping math invisible to spectators."
    },
    {
      "id": "aronson::open-index",
      "title": "5. The Open Index",
      "category": "Memorized Deck Principle",
      "book": "Memories Are Made of This",
      "page": "pp. 28\u201330",
      "summary": "Use an estimated cut plus a bottom-card glimpse to bring any freely named card to a working position without spreading faces."
    },
    {
      "id": "aronson::memorization-methods",
      "title": "Memorizing by Value, Suit & Down-Time",
      "category": "Practice Discipline",
      "book": "Memories Are Made of This",
      "page": "pp. 33\u201336",
      "summary": "Pair phonetic peg systems with non-sequential drills (all Aces, all 2s, etc.) and silent recitations during waiting moments."
    }
  ]
}
;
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

// Pass 5: Overview Hub Dashboards (Deck, Repertoire, Craft) + Live Drawer Stats
function updateDrawerStats() {
  const locked = DARWIN_STACK.filter(c => state.lockedCards[c] === 'locked').length;
  const stObj = getActiveStackObj();
  const dkPill = document.getElementById('dr-stat-deck-pill');
  const dkTxt = document.getElementById('dr-stat-deck');
  if (dkPill) dkPill.textContent = `${locked}/52`;
  if (dkTxt) dkTxt.textContent = `${stObj.name} • ${Object.keys(state.stackNotes || {}).length} pegs`;

  const slTotal = state.sleights.length;
  const slMastered = state.sleights.filter(s => (Number(s.proficiency) || 0) >= 4).length;
  const rpPill = document.getElementById('dr-stat-rep-pill');
  const rpTxt = document.getElementById('dr-stat-rep');
  if (rpPill) rpPill.textContent = `${state.routines.length} sets`;
  if (rpTxt) rpTxt.textContent = `${state.effects.length} effects • ${slMastered}/${slTotal} mastered`;

  const crPill = document.getElementById('dr-stat-craft-pill');
  const crTxt = document.getElementById('dr-stat-craft');
  if (crPill) crPill.textContent = `${state.presentations.length} scripts`;
  if (crTxt) crTxt.textContent = `${state.theory.length} principles`;

  const dueToday = (state.practiceLog || []).filter(p => p.date === todayISO() && !p.done).length;
  const clPill = document.getElementById('dr-stat-cal-pill');
  const clTxt = document.getElementById('dr-stat-cal');
  if (clPill) clPill.textContent = `${dueToday} today`;
  if (clTxt) clTxt.textContent = `${(state.practiceLog || []).filter(p => p.done).length} completed • .ics ready`;
}

function renderDeckOverview() {
  const el = document.getElementById('tab-deck-home');
  if (!el) return;
  const stObj = getActiveStackObj();
  const locked = DARWIN_STACK.filter(c => state.lockedCards[c] === 'locked').length;
  const needs = DARWIN_STACK.filter(c => state.lockedCards[c] === 'needs').length;
  const pegs = DARWIN_STACK.filter(c => state.stackNotes[c]).length;
  const pct = Math.round((locked / 52) * 100);
  const needsPct = Math.round((needs / 52) * 100);

  const quarters = [
    { lbl: 'Q1 (1–13)', s: 0, e: 13 },
    { lbl: 'Q2 (14–26)', s: 13, e: 26 },
    { lbl: 'Q3 (27–39)', s: 26, e: 39 },
    { lbl: 'Q4 (40–52)', s: 39, e: 52 }
  ].map(q => {
    const slice = DARWIN_STACK.slice(q.s, q.e);
    const lck = slice.filter(c => state.lockedCards[c] === 'locked').length;
    const nd = slice.filter(c => state.lockedCards[c] === 'needs').length;
    return { ...q, lck, nd, pct: Math.round((lck / 13) * 100) };
  });

  const hmHtml = DARWIN_STACK.map((c, i) => {
    const st = state.lockedCards[c] || '';
    return `<div class="hm-cell ${st}" title="#${i + 1} ${c}${state.stackNotes[c] ? ' • ' + esc(state.stackNotes[c]) : ''}">${i + 1}</div>`;
  }).join('');

  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>${esc(stObj.name)}</h2>
        <p>${stObj.hasMirrorPairs ? 'Stay Stack Mirror Symmetry Active (p ↔ 53−p)' : 'Custom Stack Order Active'}</p>
      </div>
      <div class="row wrap">
        <button type="button" data-go="deck:drill" class="btn primary">Start Drill</button>
        <button type="button" data-go="deck:chart" class="btn">Open Chart</button>
        <button type="button" data-go="deck:faro" class="btn">Faro Lab</button>
      </div>
    </div>

    <div class="hub-grid-4">
      <div class="kpi-card"><span class="kpi-lbl">Memorized</span><span class="kpi-val green">${locked}/52</span><span class="kpi-sub">${pct}% locked in</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Needs Work</span><span class="kpi-val red">${needs}</span><span class="kpi-sub">Flagged for drill</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Card Pegs</span><span class="kpi-val">${pegs}/52</span><span class="kpi-sub">${Math.round((pegs / 52) * 100)}% annotated</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Active Stacks</span><span class="kpi-val">${getAllStacks().length}</span><span class="kpi-sub">${(state.customStacks || []).length} custom</span></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="row-between"><h3 class="section-label">1–52 Memorization Heatmap</h3><span class="muted mono" style="font-size:10px;">Tap Chart to edit</span></div>
        <div class="heatmap-52">${hmHtml}</div>
        <div class="legend-row">
          <span><span class="legend-dot" style="background:#22c55e;"></span>Locked (${locked})</span>
          <span><span class="legend-dot" style="background:#ef4444;"></span>Needs Work (${needs})</span>
          <span><span class="legend-dot" style="background:var(--dim);"></span>Unseen (${52 - locked - needs})</span>
        </div>
      </div>

      <div class="card">
        <h3 class="section-label">Quarter Progress (13 Cards Each)</h3>
        <div class="col" style="gap:10px;">
          ${quarters.map(q => `
            <div class="bar-row">
              <div class="row-between" style="font-size:12px;"><strong>${q.lbl}</strong><span class="muted mono">${q.lck}/13 (${q.pct}%)</span></div>
              <div class="bar-track"><div class="bar-fill ${q.pct === 100 ? 'ok' : q.pct >= 50 ? 'lime' : q.pct > 0 ? 'warn' : 'dim'}" style="width:${q.pct}%"></div></div>
            </div>
          `).join('')}
        </div>
        <div class="row wrap divider-top">
          <button type="button" data-go="deck:acaan" class="btn sm grow">ACAAN Calculator</button>
          <button type="button" id="hub-manage-stacks" class="btn sm gold-outline grow">Manage Stacks</button>
        </div>
      </div>
    </div>
  `;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  const hmBtn = document.getElementById('hub-manage-stacks');
  if (hmBtn) hmBtn.addEventListener('click', () => openManageStacksModal());
}

function renderRepOverview() {
  const el = document.getElementById('tab-rep-home');
  if (!el) return;
  const rCount = state.routines.length;
  const rReady = state.routines.filter(r => { const w = routineWeakestLevel(r); return w !== null && w >= 4; }).length;
  const totalSec = state.routines.reduce((sum, r) => sum + routineRuntimeSec(r), 0);

  const slTotal = state.sleights.length;
  const lvCounts = [0, 0, 0, 0, 0, 0];
  state.sleights.forEach(s => { const v = Math.min(5, Math.max(0, Number(s.proficiency) || 0)); lvCounts[v]++; });
  const rated = slTotal - lvCounts[0];
  const mastered = lvCounts[4] + lvCounts[5];
  const mastPct = slTotal ? Math.round((mastered / slTotal) * 100) : 0;

  // Book & Author counts from catalog.json + state.effects
  const bookMap = {};
  (SEED_CATALOG.books || []).forEach(b => {
    bookMap[b.book] = { author: b.author || 'Darwin Ortiz', year: b.year || '', effects: 0, theory: 0 };
  });
  state.effects.forEach(ef => {
    const bn = ef.book || 'Custom / Other';
    if (!bookMap[bn]) bookMap[bn] = { author: 'Custom', year: '', effects: 0, theory: 0 };
    bookMap[bn].effects++;
  });
  state.theory.forEach(th => {
    const bn = th.book || 'Personal Notes';
    if (!bookMap[bn]) bookMap[bn] = { author: 'Personal', year: '', effects: 0, theory: 0 };
    bookMap[bn].theory++;
  });
  const bookRows = Object.entries(bookMap).sort((a, b) => b[1].effects - a[1].effects);
  const maxEf = Math.max(1, ...bookRows.map(r => r[1].effects));

  // Weakest sleights actually used in routines
  const usedIds = new Set();
  state.routines.forEach(r => (r.effects || []).forEach(ef => (ef.beats || []).forEach(b => {
    const s = findSleightForBeat(b);
    if (s) usedIds.add(s.id);
  })));
  const bottlenecks = state.sleights
    .filter(s => usedIds.has(s.id))
    .sort((a, b) => (Number(a.proficiency) || 0) - (Number(b.proficiency) || 0))
    .slice(0, 5);

  const colors = ['#32323c', '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e'];

  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Repertoire Hub</h2>
        <p>Live mastery across your routines, catalog effects, sleights, and library books.</p>
      </div>
      <div class="row wrap">
        <button type="button" data-go="repertoire:routines" class="btn primary">Working Routines</button>
        <button type="button" data-go="repertoire:sleights" class="btn">Sleights</button>
        <button type="button" data-go="repertoire:catalog" class="btn">Catalog</button>
      </div>
    </div>

    <div class="hub-grid-4">
      <div class="kpi-card"><span class="kpi-lbl">Routines Ready</span><span class="kpi-val">${rReady}/${rCount}</span><span class="kpi-sub">${rCount - rReady} in progress</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Total Set Time</span><span class="kpi-val mono">${formatRuntime(totalSec)}</span><span class="kpi-sub">${state.workingEffects.length} in pool</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Sleight Mastery</span><span class="kpi-val green">${mastPct}%</span><span class="kpi-sub">${mastered}/${slTotal} at 4–5/5</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Library Size</span><span class="kpi-val">${state.effects.length}</span><span class="kpi-sub">${bookRows.length} books indexed</span></div>
    </div>

    <div class="card">
      <div class="row-between wrap">
        <h3 class="section-label">Sleight Proficiency Breakdown (${rated}/${slTotal} Rated)</h3>
        <span class="muted mono" style="font-size:11px;">${lvCounts[5]} Invisible (5/5)</span>
      </div>
      <div class="seg-bar">
        ${[1,2,3,4,5,0].map(lv => {
          const w = slTotal ? (lvCounts[lv] / slTotal) * 100 : 0;
          return w > 0 ? `<div class="seg-slice" style="width:${w}%;background:${colors[lv]};" title="Level ${lv}: ${lvCounts[lv]}"></div>` : '';
        }).join('')}
      </div>
      <div class="legend-row">
        <span><span class="legend-dot" style="background:${colors[1]};"></span>1/5 Learning (${lvCounts[1]})</span>
        <span><span class="legend-dot" style="background:${colors[2]};"></span>2/5 Clunky (${lvCounts[2]})</span>
        <span><span class="legend-dot" style="background:${colors[3]};"></span>3/5 Smooth (${lvCounts[3]})</span>
        <span><span class="legend-dot" style="background:${colors[4]};"></span>4/5 Natural (${lvCounts[4]})</span>
        <span><span class="legend-dot" style="background:${colors[5]};"></span>5/5 Invisible (${lvCounts[5]})</span>
        <span><span class="legend-dot" style="background:${colors[0]};"></span>Unrated (${lvCounts[0]})</span>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="section-label">Library by Book & Author</h3>
        <div class="col" style="gap:10px;">
          ${bookRows.map(([title, meta]) => `
            <div class="bar-row">
              <div class="row-between" style="font-size:12px;">
                <div class="hub-book-meta">
                  <strong class="truncate">${esc(title)}</strong>
                  <span class="dim" style="font-size:10px;">${esc(meta.author)}${meta.year ? ' • ' + meta.year : ''}</span>
                </div>
                <span class="mono muted shrink0" style="font-size:10px;">${meta.effects} fx • ${meta.theory} th</span>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.round((meta.effects / maxEf) * 100)}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h3 class="section-label">Routine Bottleneck Sleights</h3>
        ${bottlenecks.length ? `<div class="col">${bottlenecks.map(s => {
          const p = Number(s.proficiency) || 0;
          return `<div class="hub-list-row">
            <div class="grow"><strong>${esc(s.name)}</strong><div class="dim" style="font-size:10px;">Last: ${esc(s.lastPracticed || 'Never')}</div></div>
            <button type="button" data-hub-sl="${esc(s.id)}" class="pill ${p > 0 ? 'lv' + p : ''}">${p > 0 ? p + '/5 ' + PROF_LABELS[p] : 'Unrated'}</button>
          </div>`;
        }).join('')}</div>` : '<p class="dim" style="font-size:12px;margin:0;">Add sleights to your routine beats to see bottlenecks here.</p>'}
      </div>
    </div>
  `;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  el.querySelectorAll('[data-hub-sl]').forEach(b => b.addEventListener('click', () => {
    const sl = state.sleights.find(x => x.id === b.dataset.hubSl);
    if (sl) openEditSleightModal(sl);
  }));
}

function renderCraftOverview() {
  const el = document.getElementById('tab-craft-home');
  if (!el) return;
  // 27 Laws removed in generic public-domain edition

  const workingTitles = [];
  state.routines.forEach(r => (r.effects || []).forEach(ef => workingTitles.push(ef.title)));
  const scriptedSet = new Set(state.presentations.map(p => (p.effectTitle || '').toLowerCase()));
  const unscripted = [...new Set(workingTitles)].filter(t => !scriptedSet.has(t.toLowerCase()));

  const thByBook = {};
  state.theory.forEach(t => {
    const bk = t.book || 'Personal Notes';
    thByBook[bk] = (thByBook[bk] || 0) + 1;
  });
  const thRows = Object.entries(thByBook).sort((a, b) => b[1] - a[1]);
  const maxTh = Math.max(1, ...thRows.map(r => r[1]));

  el.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Craft & Theory Hub</h2>
        <p>Presentation scripts, theory library across your card magic library, and daily focus.</p>
      </div>
      <div class="row wrap">
        <button type="button" data-go="craft:presentation" class="btn primary">Presentation Studio</button>
        <button type="button" data-go="craft:theory" class="btn">Theory</button>
        
      </div>
    </div>



    <div class="hub-grid-4">
      <div class="kpi-card"><span class="kpi-lbl">Scripts Written</span><span class="kpi-val">${state.presentations.length}</span><span class="kpi-sub">Presentation Studio</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Unscripted FX</span><span class="kpi-val ${unscripted.length ? 'red' : 'green'}">${unscripted.length}</span><span class="kpi-sub">In active routines</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Theory Notes</span><span class="kpi-val">${state.theory.length}</span><span class="kpi-sub">${thRows.length} books/sources</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Source</span><span class="kpi-val" style="font-size:16px;">1902</span><span class="kpi-sub">Public Domain</span></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="section-label">Theory Entries by Book</h3>
        <div class="col" style="gap:10px;">
          ${thRows.map(([bk, cnt]) => `
            <div class="bar-row">
              <div class="row-between" style="font-size:12px;"><strong class="truncate">${esc(bk)}</strong><span class="mono muted">${cnt}</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.round((cnt / maxTh) * 100)}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h3 class="section-label">Working Effects Needing Scripts</h3>
        ${unscripted.length ? `<div class="col">${unscripted.map(t => `
          <div class="hub-list-row">
            <strong>${esc(t)}</strong>
            <button type="button" data-write-script="${esc(t)}" class="btn sm primary">Write Script</button>
          </div>
        `).join('')}</div>` : '<p class="green" style="font-size:12px;margin:0;">Every active routine effect has a script.</p>'}
      </div>
    </div>
  `;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.go.split(':');
    navigate(g, s);
  }));
  el.querySelectorAll('[data-write-script]').forEach(b => b.addEventListener('click', () => {
    openPresentationModal({ id:'', effectTitle: b.dataset.writeScript, premise:'', hook:'', fullPatter:'', closing:'', theoryRef:'' });
  }));
}

function updateProgressUI() {
  const locked = Object.values(state.lockedCards).filter(v => v === 'locked').length;
  const pct = Math.round((locked / 52) * 100);
  document.getElementById('sidebar-locked-count').textContent = `${locked}/52`;
  document.getElementById('sidebar-locked-bar').style.width = `${pct}%`;
  document.getElementById('mobile-locked-pill').textContent = `${locked}/52`;
  document.getElementById('drill-locked').textContent = `${locked}/52`;
  document.getElementById('sidebar-catalog-count').textContent = `${state.effects.length} Effects • ${SEED_CATALOG.bookCount} Books`;
  const todayCnt = (state.practiceLog || []).filter(p => p.date === todayISO() && !p.done).length;
  document.getElementById('sidebar-today-pill').textContent = String(todayCnt);
  updateDrawerStats();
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
  { id: 'aronson', name: "Simon Aronson Stack", hasMirrorPairs: false, builtin: true, cards: [...DARWIN_STACK] },
  { id: 'ndo', name: 'US New Deck Order', hasMirrorPairs: false, builtin: true, cards: [...US_NDO] },
  { id: 'stebbins', name: 'Si Stebbins (+3 CHaSeD)', hasMirrorPairs: false, builtin: true, cards: buildSiStebbins() }
];

function getAllStacks() {
  const custom = (state && Array.isArray(state.customStacks)) ? state.customStacks : [];
  return [...BUILTIN_STACKS, ...custom];
}

function getActiveStackObj() {
  const all = getAllStacks();
  const id = (state && state.activeStackId) || 'ortiz';
  return all.find(s => s.id === id) || BUILTIN_STACKS[0];
}

function applyActiveStack() {
  const st = getActiveStackObj();
  if (!st || !Array.isArray(st.cards) || st.cards.length !== 52) return;
  DARWIN_STACK = [...st.cards];
  const heading = document.getElementById('active-stack-heading');
  if (heading) heading.textContent = st.name;
  const sel = document.getElementById('active-stack-select');
  if (sel) {
    sel.innerHTML = getAllStacks().map(s => `<option value="${esc(s.id)}" ${s.id === st.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  }
  const mirBtn = document.querySelector('[data-quiz-type="mirror"]');
  if (mirBtn) mirBtn.classList.toggle('hidden', !st.hasMirrorPairs);
  if (!st.hasMirrorPairs) selectedMirrorPos = null;
}

function openManageStacksModal(prefillCards = null) {
  const csvDefault = prefillCards ? prefillCards.join(',') : DARWIN_STACK.join(',');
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
    bookCount: SEED_CATALOG.bookCount || 7,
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
        ['routines','workingEffects','effects','sleights','theory','presentations','practiceLog'].forEach(k => {
          if (Array.isArray(inc[k])) state[k] = inc[k];
        });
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
['export-backup-btn','mob-backup-btn','mob-drawer-backup'].forEach(id => document.getElementById(id).addEventListener('click', exportBackup));
['import-backup-btn','mob-drawer-restore'].forEach(id => document.getElementById(id).addEventListener('click', triggerRestore));

// Drawer & Modal
const drawer = document.getElementById('mobile-drawer');
const drawerBg = document.getElementById('mobile-drawer-backdrop');
function openDrawer() { drawer.classList.add('open'); drawerBg.classList.remove('hidden'); }
function closeDrawer() { drawer.classList.remove('open'); drawerBg.classList.add('hidden'); }
document.getElementById('mobile-menu-open').addEventListener('click', openDrawer);
document.getElementById('mobile-menu-close').addEventListener('click', closeDrawer);
drawerBg.addEventListener('click', closeDrawer);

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

// Navigation
let activeGroup = 'deck';
let activeSub = 'chart';
const GROUPS = {
  deck: { label: 'Deck', subs: [{ id: 'overview', label: 'Overview' }, { id: 'chart', label: 'Stack Chart' }, { id: 'drill', label: 'Drill' }, { id: 'acaan', label: 'ACAAN' }, { id: 'faro', label: 'Faro Lab' }] },
  repertoire: { label: 'Repertoire', subs: [{ id: 'overview', label: 'Overview' }, { id: 'routines', label: 'Routines' }, { id: 'catalog', label: 'Catalog' }, { id: 'sleights', label: 'Sleights' }] },
  craft: { label: 'Craft', subs: [{ id: 'overview', label: 'Overview' }, { id: 'presentation', label: 'Presentation' }, { id: 'theory', label: 'Theory' }] },
  calendar: { label: 'Practice Calendar', subs: [] }
};

function navigate(group, sub = null) {
  activeGroup = group;
  const g = GROUPS[group];
  activeSub = sub || (g.subs[0] ? g.subs[0].id : group);
  document.body.setAttribute('data-pillar', group);
  closeDrawer();
  const qj = document.getElementById('quick-jump-menu');
  if (qj) qj.classList.add('hidden');
  document.querySelectorAll('[data-jump]').forEach(el => {
    el.classList.toggle('active', el.dataset.jump === `${group}:${activeSub}`);
  });

  document.querySelectorAll('.group-btn').forEach(b => b.classList.toggle('active', b.dataset.group === group));

  const bar = document.getElementById('subtab-bar');
  if (g.subs.length) {
    bar.classList.remove('hidden');
    bar.innerHTML = g.subs.map(s => `<button data-sub="${s.id}" class="subtab-btn ${activeSub === s.id ? 'active' : ''}">${s.label}</button>`).join('');
    bar.querySelectorAll('[data-sub]').forEach(btn => btn.addEventListener('click', () => navigate(group, btn.dataset.sub)));
  } else {
    bar.classList.add('hidden');
    bar.innerHTML = '';
  }

  const subObj = g.subs.find(s => s.id === activeSub);
  document.getElementById('mobile-header-subtitle').textContent = subObj ? `${g.label} • ${subObj.label}` : g.label;

  document.querySelectorAll('.view-panel').forEach(p => p.classList.add('hidden'));
  if (group === 'deck') {
    if (activeSub === 'overview') {
      document.getElementById('tab-deck-home').classList.remove('hidden');
      renderDeckOverview();
    } else if (activeSub === 'faro') {
      document.getElementById('tab-faro').classList.remove('hidden');
    } else {
      document.getElementById('tab-stack').classList.remove('hidden');
      ['chart','drill','acaan'].forEach(m => document.getElementById('stack-mode-' + m).classList.toggle('hidden', m !== activeSub));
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

function buildQuickJumpMenu() {
  const menu = document.getElementById('quick-jump-menu');
  if (!menu) return;
  const html = Object.entries(GROUPS).map(([gk, gv]) => {
    const items = gv.subs.length
      ? gv.subs.map(s => `<button type="button" data-qj="${gk}:${s.id}" class="qj-item ${activeGroup === gk && activeSub === s.id ? 'active' : ''}">${s.label}</button>`).join('')
      : `<button type="button" data-qj="${gk}:${gk}" class="qj-item ${activeGroup === gk ? 'active' : ''}">${gv.label}</button>`;
    return `<div><div class="qj-group-title" style="color:var(--pillar-${gk});">${gv.label}</div>${items}</div>`;
  }).join('');
  menu.innerHTML = html;
  menu.querySelectorAll('[data-qj]').forEach(b => b.addEventListener('click', () => {
    const [g, s] = b.dataset.qj.split(':');
    navigate(g, s);
  }));
}
const hdrJumpBtn = document.getElementById('mobile-header-jump');
if (hdrJumpBtn) {
  hdrJumpBtn.addEventListener('click', e => {
    e.stopPropagation();
    const menu = document.getElementById('quick-jump-menu');
    buildQuickJumpMenu();
    menu.classList.toggle('hidden');
  });
}
document.addEventListener('click', e => {
  const menu = document.getElementById('quick-jump-menu');
  if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target) && (!hdrJumpBtn || !hdrJumpBtn.contains(e.target))) {
    menu.classList.add('hidden');
  }
});
document.querySelectorAll('[data-jump]').forEach(btn => btn.addEventListener('click', () => {
  const [g, s] = btn.dataset.jump.split(':');
  navigate(g, s);
}));

document.querySelectorAll('.group-btn').forEach(b => b.addEventListener('click', () => navigate(b.dataset.group)));
document.getElementById('mob-calendar-btn').addEventListener('click', () => navigate('calendar'));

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
    mb.innerHTML = `<div class="row wrap"><strong>Mirror Pair:</strong> #${selectedMirrorPos} ${renderBikeChip(DARWIN_STACK[selectedMirrorPos - 1])} ↔ #${mp} ${renderBikeChip(DARWIN_STACK[mp - 1])}</div>`;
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
      const code = DARWIN_STACK[i];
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
document.getElementById('clear-mirror-btn').addEventListener('click', () => { selectedMirrorPos = null; renderStackChart(); });
function syncSuitButtons() {
  document.querySelectorAll('.suit-filter-btn').forEach(btn => {
    const isAll = btn.dataset.suitFilter === 'ALL';
    const active = btn.dataset.suitFilter === stackSuitFilter;
    btn.classList.toggle('all', isAll && active);
    btn.style.outline = active ? '2px solid var(--accent)' : 'none';
    btn.style.outlineOffset = active ? '1px' : '0';
  });
}
document.querySelectorAll('.suit-filter-btn').forEach(b => b.addEventListener('click', () => {
  stackSuitFilter = b.dataset.suitFilter;
  syncSuitButtons();
  renderStackChart();
}));

// Flashcard Drill
let quizType = 'card-to-pos';
let currentDrill = { mode: 'card-to-pos', pos: 1, code: DARWIN_STACK[0] };
let drillStreak = 0, drillCorrect = 0, drillTotal = 0;

function getDrillRange() {
  return { all:[0,51], h1:[0,25], h2:[26,51], q1:[0,12], q2:[13,25], q3:[26,38], q4:[39,51] }[document.getElementById('drill-range').value] || [0,51];
}
function loadNextDrill() {
  const rv = document.getElementById('drill-range').value;
  let pool = [];
  if (rv === 'needs') {
    for (let i = 0; i < 52; i++) {
      if (state.lockedCards[DARWIN_STACK[i]] !== 'locked') pool.push(i);
    }
    if (!pool.length) pool = Array.from({ length: 52 }, (_, i) => i);
  } else {
    const [a, b] = getDrillRange();
    for (let i = a; i <= b; i++) pool.push(i);
  }
  const idx = pool[Math.floor(Math.random() * pool.length)];
  const mode = quizType === 'mixed'
    ? (Math.random() < 0.5 ? 'card-to-pos' : 'pos-to-card')
    : quizType;
  const dir = Math.random() < 0.5 ? 1 : -1;
  currentDrill = { mode, pos: idx + 1, code: DARWIN_STACK[idx], dir };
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
    ansHtml = `#${currentDrill.pos} ↔ #${mp} (${renderBikeChip(DARWIN_STACK[mp - 1])})`;
  } else {
    const targetIdx = (currentDrill.pos - 1 + currentDrill.dir + 52) % 52;
    const targetCode = DARWIN_STACK[targetIdx];
    ok = normCard(raw) === targetCode;
    ansHtml = `${currentDrill.dir === 1 ? 'After' : 'Before'} ${renderBikeChip(currentDrill.code)} → ${renderBikeChip(targetCode)}`;
  }
  drillTotal++;
  if (ok) { drillCorrect++; drillStreak++; } else drillStreak = 0;
  document.getElementById('drill-streak').textContent = drillStreak;
  document.getElementById('drill-accuracy').textContent = Math.round((drillCorrect / drillTotal) * 100) + '%';
  const fb = document.getElementById('drill-feedback');
  fb.className = `feedback-box ${ok ? 'ok' : 'bad'}`;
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
  document.getElementById('drill-hint-text').textContent = n ? `Peg: ${n}` : `Mirror: #${53 - currentDrill.pos} (${DARWIN_STACK[52 - currentDrill.pos]})`;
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
  sel.innerHTML = DARWIN_STACK.map((c, i) => `<option value="${c}">${c} (#${i + 1})</option>`).join('');
  const upd = () => {
    const c = sel.value;
    const t = Math.max(1, Math.min(52, parseInt(document.getElementById('acaan-pos').value, 10) || 1));
    const cur = DARWIN_STACK.indexOf(c) + 1;
    const off = (cur - t + 52) % 52;
    const cut = DARWIN_STACK[(off - 1 + 52) % 52];
    document.getElementById('acaan-res-current').textContent = `#${cur}`;
    document.getElementById('acaan-res-offset').textContent = off === 0 ? 'None' : `${off} cards`;
    document.getElementById('acaan-res-cutcard').innerHTML = renderBikeChip(cut, 'lg');
  };
  sel.addEventListener('change', upd);
  document.getElementById('acaan-pos').addEventListener('input', upd);
  upd();
}

// Faro Lab
let faroBase = [...DARWIN_STACK], faroDeck = [...DARWIN_STACK], faroHist = [], dragCode = null, faroTapMode = false, faroTapPick = null;
function setFaroSeed(s) {
  faroBase = s === 'aronson' ? [...DARWIN_STACK] : s === 'ndo' ? [...US_NDO] : [...SWAPPED_NDO];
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
  const ortizMatches = faroDeck.reduce((cnt, c, i) => cnt + (c === DARWIN_STACK[i] ? 1 : 0), 0);
  const om = document.getElementById('faro-ortiz-match');
  if (om) om.textContent = `${ortizMatches}/52 Aronson`;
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
    if (venue !== 'ALL' && !(e.venue || '').toLowerCase().includes(venue.toLowerCase())) return false;
    if (gaff !== 'ALL' && !(e.gaffed || '').toLowerCase().startsWith(gaff.toLowerCase())) return false;
    if (setup !== 'ALL' && !(e.setup || '').toLowerCase().includes(setup.toLowerCase())) return false;
    if (impact !== 'ALL' && !(e.stackImpact || '').toLowerCase().includes(impact.toLowerCase())) return false;
    if (diff !== 'ALL' && (e.difficulty || '') !== diff) return false;
    if (q && !`${e.name} ${e.book} ${e.page} ${e.summary} ${(e.sleightIds || []).map(getSleightNameById).join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });
  document.getElementById('catalog-match-pill').textContent = String(list.length);
  const el = document.getElementById('catalog-list');
  el.innerHTML = '';
  list.forEach(e => {
    const slNames = (e.sleightIds || []).map(getSleightNameById);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="col grow">
      <div class="row-start"><div><h3 style="margin:0;font-size:14px;color:var(--text);">${esc(e.name)}</h3><p class="gold" style="margin:2px 0 0;font-size:11px;">${esc(e.book)}${e.page ? ' • ' + esc(e.page) : ''}</p></div><span class="pill ${categoryTagClass(e.stackImpact || e.venue || '')}">${esc(e.difficulty || '—')}</span></div>
      <p style="margin:0;font-size:12px;color:var(--muted);">${esc(e.summary)}</p>
      ${(e.sleightIds || []).length ? `<div class="row wrap" style="gap:4px;margin-top:4px;">${(e.sleightIds || []).map(sid => {
        const sObj = state.sleights.find(x => x.id === sid);
        const sName = sObj ? sObj.name : sid;
        const lv = sObj ? (Number(sObj.proficiency) || 0) : 0;
        return `<button type="button" data-cat-sl="${esc(sid)}" class="sl-pill-btn ${lv > 0 ? 'lv' + lv : ''}" title="Click to edit/rate sleight">${esc(sName)}${lv > 0 ? ` (${lv}/5)` : ''}</button>`;
      }).join('')}</div>` : ''}
    </div>
    <div class="row-between divider-top">
      <div class="row"><button data-send-r="${esc(e.id)}" class="btn sm primary">→ Pool</button><button data-sched-ef="${esc(e.id)}" class="btn sm" title="Schedule">📅</button></div>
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
    state.workingEffects.unshift({ id: makeId('we'), title: ef.name, book: `${ef.book}${ef.page ? ' • ' + ef.page : ''}`, setup: ef.setup || 'Impromptu', gaff: ef.gaffed || 'Ungaffed', venue: ef.venue || 'Standing', stackImpact: ef.stackImpact || 'N/A', audit: { threeSentence: '', mustBelieve: '', criticalInterval: '', angles: '', out: '' }, beats: (ef.sleightIds || []).map(id => ({ sleightId: id, move: getSleightNameById(id), patter: '', cue: '' })) });
    saveState(); navigate('repertoire', 'routines'); showToast(`Added "${ef.name}" to Effects Pool.`);
  }));
}
['cat-search','cat-book','cat-venue','cat-gaff','cat-stack-req','cat-stack-impact','cat-diff'].forEach(id => document.getElementById(id).addEventListener(id === 'cat-search' ? 'input' : 'change', renderCatalog));
function openEffectModal(existing = null) {
  const e = existing || { id:'', name:'', book:'', page:'', venue:'Standing', gaffed:'Ungaffed', setup:'Impromptu', stackImpact:'Preserves Stack', difficulty:'Intermediate', summary:'', sleightIds:[] };
  const slText = (e.sleightIds || []).map(getSleightNameById).join(', ');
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
      <textarea name="summary" rows="3" class="textarea" placeholder="Summary">${esc(e.summary)}</textarea>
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
      summary: fd.get('summary').trim()
    };
    if (existing) { const i = state.effects.findIndex(x => x.id === existing.id); if (i >= 0) state.effects[i] = obj; }
    else state.effects.unshift(obj);
    saveState(); populateBookFilter(); renderCatalog(); closeModal(); showToast('Effect saved.');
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

function logColdAttempt(sleightId, hit) {
  const sl = state.sleights.find(x => x.id === sleightId);
  if (!sl) return;
  sl.coldHits = (Number(sl.coldHits) || 0) + (hit ? 1 : 0);
  sl.coldMisses = (Number(sl.coldMisses) || 0) + (hit ? 0 : 1);
  sl.lastPracticed = todayISO();
  saveState();
  renderSleights();
  renderRoutines();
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

let practiceState = { routines: [], title: '', elapsedSec: 0, intervalId: null, laps: [] };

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
  document.getElementById('practice-total-runtime').textContent =
    `Saved Effects Total: ${formatRuntime(totalSaved)} • Live Run: ${formatRuntime(practiceState.elapsedSec)}`;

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
        return `
          <div class="subcard">
            <div class="row-between wrap divider-soft">
              <h4 style="margin:0;font-size:14px;color:var(--text);">Effect ${ei + 1}: ${esc(ef.title)}</h4>
              <div class="row wrap no-print">
                <span class="pill mono">${formatRuntime(savedSec)}</span>
                <button type="button" data-save-ef-time="${esc(key)}" class="btn sm gold-outline">Save Live Time</button>
              </div>
            </div>
            ${(ef.beats || []).map((b, bi) => {
              const slObj = state.sleights.find(x => x.name.toLowerCase() === (b.move || '').trim().toLowerCase()) || null;
              const p = slObj ? (Number(slObj.proficiency) || 0) : 0;
              return `
                <div class="beat-card">
                  <div class="mono dim" style="font-size:10px;">BEAT ${bi + 1}</div>
                  ${b.patter ? `<p style="margin:0;font-style:italic;font-size:14px;color:var(--text);">${esc(b.patter)}</p>` : ''}
                  <div class="row wrap" style="justify-content:space-between;">
                    <span style="font-weight:700;color:var(--text);">Sleight: ${esc(b.move || '—')}</span>
                    ${slObj ? `<div class="beat-prof-row no-print">${[1,2,3,4,5].map(l => `<button type="button" data-p-rate="${slObj.id}:${l}" class="beat-prof-btn ${p >= l ? 'lv' + p : ''}">${l}</button>`).join('')}</div>` : ''}
                  </div>
                  ${b.cue ? `<div class="muted" style="font-size:12px;">Note: ${esc(b.cue)}</div>` : ''}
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
      saveState();
      renderPracticeOverlayBody();
      renderSleights();
      renderRoutines();
    });
  });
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
    saveState(); renderRoutines(); renderSleights(); closeModal(); showToast('Beat saved & linked.');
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
function openAddEffectToRoutineModal(r) {
  const pool = state.workingEffects || [];
  openModal(`Add Effect to "${r.title}"`, `<div class="col">${pool.length ? pool.map(pe => `<div class="subcard row-between" style="flex-direction:row;"><strong>${esc(pe.title)}</strong><button data-pp="${pe.id}" class="btn sm primary">+ Add</button></div>`).join('') : '<p class="muted" style="font-size:12px;">Pool is empty.</p>'}<button id="ci-ef" class="btn gold-outline full">+ Create Brand-New Effect Here</button></div>`);
  document.querySelectorAll('[data-pp]').forEach(btn => btn.addEventListener('click', () => {
    const idx = state.workingEffects.findIndex(x => x.id === btn.dataset.pp);
    if (idx >= 0) { const ef = state.workingEffects.splice(idx, 1)[0]; r.effects = r.effects || []; r.effects.push(ef); saveState(); renderRoutines(); closeModal(); }
  }));
  document.getElementById('ci-ef').addEventListener('click', () => openWorkingEffectModal(r, null));
}
function renderEffectCardHtml(ef, scopeKey) {
  const beats = ef.beats || [];
  const weakest = effectWeakestLevel(ef);
  const pres = state.presentations.find(p => (p.effectTitle || '').toLowerCase() === (ef.title || '').toLowerCase());
  const a = ef.audit || {};
  const hasAudit = Boolean(a.threeSentence || a.mustBelieve || a.criticalInterval || a.angles || a.out);
  const isRoutine = scopeKey !== 'pool';
  return `<div class="subcard">
    <div class="row-start wrap">
      <div>
        <div class="row wrap" style="gap:6px;">
          <h4 style="margin:0;font-size:14px;color:var(--text);">${esc(ef.title)}</h4>
          ${weakest !== null ? `<span class="pill ${weakest > 0 ? 'lv' + weakest : ''}" title="Weakest sleight in this effect">${weakest > 0 ? weakest + '/5 Ready' : 'Unrated'}</span>` : ''}
          ${(() => { const dm = dmScoreCount(ef); return dm > 0 ? `<span class="pill dm-score">DM ${dm}/5</span>` : ''; })()}
          ${ef.reaction && (ef.reaction.climax || ef.reaction.hook) ? `<span class="pill react-pill">Rx ${ef.reaction.climax || 0}/5</span>` : ''}
          ${ef.reaction && ef.reaction.heat >= 2 ? `<span class="pill heat-warn">Heat ${ef.reaction.heat}/3</span>` : ''}
        </div>
        <div class="row wrap" style="margin-top:2px;gap:6px;">
          ${ef.book ? `<span class="gold" style="font-size:10px;">${esc(ef.book)}</span>` : ''}
          ${ef.stackImpact ? `<span class="pill">${esc(ef.stackImpact)}</span>` : ''}
        </div>
      </div>
      <div class="row wrap">
        ${isRoutine ? `<span class="order-btns"><button data-mv-ef data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-dir="-1" class="btn sm" title="Move effect up">↑</button><button data-mv-ef data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-dir="1" class="btn sm" title="Move effect down">↓</button><button data-to-pool data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="btn sm" title="Send back to Pool">↙</button></span>` : ''}
        <button data-rx-we data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="btn sm" title="Rate audience reaction">React</button>
        <button data-audit-we data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="btn sm ${hasAudit ? 'green-outline' : ''}" title="Effect Design Audit">Audit</button>
        ${pres ? `<button data-open-pres="${pres.id}" class="btn sm gold-outline" title="Open Script">Script</button>` : ''}
        <button data-edit-we data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="text-btn muted">Edit</button>
        <button data-del-we data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" class="text-btn danger">Remove</button>
      </div>
    </div>
    ${hasAudit ? `<div class="audit-box"><div class="audit-grid">${a.mustBelieve ? `<div><strong>Must-Believe:</strong> ${esc(a.mustBelieve)}</div>` : ''}${a.angles ? `<div><strong>Angles:</strong> ${esc(a.angles)}</div>` : ''}${a.out ? `<div><strong>Out:</strong> ${esc(a.out)}</div>` : ''}</div></div>` : ''}
    ${ef.slotHint && !beats.length ? `<div class="slot-hint">${esc(ef.slotHint)}</div>` : ''}
    <div class="col">
      ${beats.map((b, bi) => {
        const profMatch = findSleightForBeat(b);
        const prof = profMatch ? (profMatch.proficiency > 0 ? `${profMatch.proficiency}/5 ${PROF_LABELS[profMatch.proficiency]}` : 'Unrated') : null;
        return `<div class="beat-card">
          <div class="row-start">
            <div class="grow"><div class="mono dim" style="font-size:9px;">BEAT ${bi + 1}</div>${b.patter ? `<p style="margin:2px 0 0;font-style:italic;color:var(--text);">${esc(b.patter)}</p>` : '<p class="dim" style="margin:2px 0 0;font-style:italic;">No patter yet</p>'}</div>
            <div class="row shrink0">
              <button data-mv-b data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" data-dir="-1" class="text-btn muted" title="Move beat up">↑</button>
              <button data-mv-b data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" data-dir="1" class="text-btn muted" title="Move beat down">↓</button>
              <button data-eb data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="text-btn">Edit</button>
              <button data-db data-scope="${esc(scopeKey)}" data-ef="${esc(ef.id)}" data-bi="${bi}" class="text-btn muted">×</button>
            </div>
          </div>
          <div class="row wrap divider-soft" style="justify-content:space-between;">
            <div class="row wrap"><span class="muted" style="font-size:10px;font-weight:700;text-transform:uppercase;">Sleight:</span><strong class="gold">${esc(b.move || '—')}</strong>${prof ? `<span class="pill ${profMatch && profMatch.proficiency > 0 ? 'lv' + profMatch.proficiency : ''}">${esc(prof)}</span>` : ''}</div>
            ${profMatch ? `<div class="beat-prof-row" title="Update sleight proficiency">${[1,2,3,4,5].map(l => `<button type="button" data-beat-rate data-sid="${esc(profMatch.id)}" data-lvl="${l}" class="beat-prof-btn ${(profMatch.proficiency || 0) >= l ? 'lv' + (profMatch.proficiency || l) : ''}">${l}</button>`).join('')}</div>` : ''}
          </div>
          ${b.cue ? `<p class="muted" style="margin:0;font-size:11px;">Note: ${esc(b.cue)}</p>` : ''}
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
    card.innerHTML = `<div class="row-start wrap">
      <div>
        <div class="row wrap"><h3 style="margin:0;font-size:16px;color:var(--text);">${esc(r.title)}</h3><span class="pill mono">${formatRuntime(routineRuntimeSec(r))}</span>${(() => { const w = routineWeakestLevel(r); return w !== null ? `<span class="pill ${w > 0 ? 'lv' + w : ''}" title="Weakest sleight in routine">${w > 0 ? w + '/5 Set Ready' : 'Unrated'}</span>` : ''; })()}</div>
        ${routineStackWarnings(r).map(msg => `<div class="pill warn" style="margin-top:4px;white-space:normal;">${esc(msg)}</div>`).join('')}
        ${r.notes ? `<p class="muted" style="margin:2px 0 0;font-size:11px;">${esc(r.notes)}</p>` : ''}
      </div>
      <div class="row wrap">
        <button data-sched-r="${r.id}" class="btn sm" title="Schedule">📅</button>
        <button data-setup="${r.id}" class="btn sm" title="Pre-Show Setup Checklist">Setup</button>
        <button data-prac="${r.id}" class="btn sm gold-outline">⛶ Practice</button>
        <button data-er="${r.id}" class="btn sm">Edit</button>
        <button data-dr="${r.id}" class="btn sm danger">Del</button>
      </div>
    </div>
    <div class="col">${(r.effects || []).map(ef => renderEffectCardHtml(ef, r.id)).join('')}<button data-add-ef-to="${r.id}" class="btn dashed">+ Add Effect to Routine</button></div>`;
    list.appendChild(card);
  });
  document.getElementById('working-effects-pool').innerHTML = state.workingEffects.length
    ? state.workingEffects.map(ef => renderEffectCardHtml(ef, 'pool')).join('')
    : '<div class="dim" style="font-size:12px;font-style:italic;">Pool is empty.</div>';

  list.querySelectorAll('[data-setup]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.setup); if (r) openSetupSheetModal(r); }));
  list.querySelectorAll('[data-prac]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.prac); if (r) openPracticeWindow([r], r.title); }));
  list.querySelectorAll('[data-sched-r]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.schedR); if (r) openScheduleModal('routine', r.id, r.title); }));
  list.querySelectorAll('[data-er]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.er); if (r) openRoutineModal(r); }));
  list.querySelectorAll('[data-dr]').forEach(b => b.addEventListener('click', () => { if (!confirm('Delete this routine?')) return; state.routines = state.routines.filter(x => x.id !== b.dataset.dr); saveState(); renderRoutines(); }));
  list.querySelectorAll('[data-add-ef-to]').forEach(b => b.addEventListener('click', () => { const r = state.routines.find(x => x.id === b.dataset.addEfTo); if (r) openAddEffectToRoutineModal(r); }));

  const root = document.getElementById('tab-routines');
  root.querySelectorAll('[data-edit-we]').forEach(b => b.addEventListener('click', () => { const { r, ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openWorkingEffectModal(r || null, ef); }));
  root.querySelectorAll('[data-del-we]').forEach(b => b.addEventListener('click', () => {
    const sk = b.dataset.scope, eid = b.dataset.ef;
    if (!confirm('Remove this effect?')) return;
    if (sk === 'pool') state.workingEffects = state.workingEffects.filter(x => x.id !== eid);
    else { const r = state.routines.find(x => x.id === sk); if (r) r.effects = (r.effects || []).filter(x => x.id !== eid); }
    saveState(); renderRoutines();
  }));
  root.querySelectorAll('[data-ab]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openBeatForm(ef, null); }));
  root.querySelectorAll('[data-eb]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openBeatForm(ef, Number(b.dataset.bi)); }));
  root.querySelectorAll('[data-db]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    if (ef && confirm('Delete this beat?')) { ef.beats.splice(Number(b.dataset.bi), 1); saveState(); renderRoutines(); }
  }));
  root.querySelectorAll('[data-rx-we]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openReactionModal(ef); }));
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
    saveState(); renderRoutines(); renderSleights(); showToast('Miss logged on beat & sleight.');
  }));
  root.querySelectorAll('[data-beat-fail-reset]').forEach(b => b.addEventListener('click', () => {
    const { ef } = locateEffect(b.dataset.scope, b.dataset.ef);
    const bi = Number(b.dataset.bi);
    if (!ef || !ef.beats[bi]) return;
    ef.beats[bi].fails = 0;
    saveState(); renderRoutines(); showToast('Beat miss count reset to 0.');
  }));
  root.querySelectorAll('[data-audit-we]').forEach(b => b.addEventListener('click', () => { const { ef } = locateEffect(b.dataset.scope, b.dataset.ef); if (ef) openAuditModal(ef); }));
  root.querySelectorAll('[data-open-pres]').forEach(b => b.addEventListener('click', () => { const p = state.presentations.find(x => x.id === b.dataset.openPres); if (p) openPresentationModal(p); }));
  root.querySelectorAll('[data-to-pool]').forEach(b => b.addEventListener('click', () => {
    const r = state.routines.find(x => x.id === b.dataset.scope);
    if (!r) return;
    const idx = (r.effects || []).findIndex(x => x.id === b.dataset.ef);
    if (idx >= 0) {
      const [ef] = r.effects.splice(idx, 1);
      state.workingEffects.unshift(ef);
      saveState(); renderRoutines(); showToast(`Moved "${ef.title}" to Pool.`);
    }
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
    saveState();
    renderRoutines();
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

// Sleights
function categoryTagClass(cat = '') {
  const k = String(cat).toLowerCase();
  if (k.includes('stub')) return 'tag-stub';
  if (k.includes('shuffle')) return 'tag-shuffles';
  if (k.includes('control')) return 'tag-controls';
  if (k.includes('palm')) return 'tag-palming';
  if (k.includes('deal')) return 'tag-deals';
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

function sleightDiffRank(d) {
  return { Beginner: 1, Intermediate: 2, Advanced: 3 }[d] || 9;
}

function populateSleightFilters() {
  const sel = document.getElementById('sleight-book-filter');
  if (!sel) return;
  const cur = sel.value || 'ALL';
  const books = [...new Set(state.sleights.map(sleightBook))].sort();
  sel.innerHTML = '<option value="ALL">All Books</option>' + books.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
}

function openEditSleightModal(existing = null) {
  const s = existing || { id: '', name: '', category: 'Controls', difficulty: 'Intermediate', book: '', page: '', darwinStance: 'Endorsed', sources: [], proficiency: 0, myNote: '' };
  const src0 = (s.sources && s.sources[0]) || {};
  const bookVal = s.book || src0.book || '';
  const pageVal = s.page || src0.page || '';
  const diffVal = s.difficulty || 'Intermediate';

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
      <textarea name="myNote" rows="3" class="textarea" placeholder="Personal notes / handling">${esc(s.myNote || '')}</textarea>
      <div class="row">
        ${existing ? '<button type="button" id="es-delete-btn" class="btn danger">Delete</button>' : ''}
        <button type="submit" class="btn primary grow">Save Sleight</button>
      </div>
    </form>
  `);

  const delBtn = document.getElementById('es-delete-btn');
  if (delBtn && existing) {
    delBtn.addEventListener('click', () => {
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
    const myNote = fd.get('myNote').trim();

    if (existing) {
      existing.name = name;
      existing.category = category;
      existing.difficulty = difficulty;
      existing.book = book;
      existing.page = page;
      existing.myNote = myNote;
      if (book || page) {
        existing.sources = existing.sources && existing.sources.length ? existing.sources : [{}];
        if (book) existing.sources[0].book = book;
        if (page) existing.sources[0].page = page;
      }
    } else {
      state.sleights.unshift({
        id: makeId('sl'),
        name,
        category,
        difficulty,
        book,
        page,
        darwinStance: 'Custom',
        sources: (book || page) ? [{ book, page, note: '' }] : [],
        proficiency: 0,
        myNote
      });
    }
    saveState();
    populateSleightFilters();
    renderSleights();
    closeModal();
    showToast('Sleight saved.');
  });
}

document.getElementById('sleight-filter-toggle').addEventListener('click', () => {
  document.getElementById('sleight-filters-drawer').classList.toggle('hidden');
});

function renderSleights() {
  populateSleightFilters();
  document.getElementById('sleights-datalist').innerHTML = state.sleights.map(s => `<option value="${esc(s.name)}"></option>`).join('');
  const q = document.getElementById('sleight-search').value.trim().toLowerCase();
  const bf = document.getElementById('sleight-book-filter').value;
  const df = document.getElementById('sleight-diff-filter').value;
  const sort = document.getElementById('sleight-sort').value;

  const activeFilters = [bf, df].filter(v => v !== 'ALL').length;
  const badge = document.getElementById('sleight-filter-badge');
  badge.textContent = String(activeFilters);
  badge.classList.toggle('hidden', activeFilters === 0);

  const items = state.sleights.filter(s => {
    const book = sleightBook(s);
    if (bf !== 'ALL' && book !== bf) return false;
    if (df !== 'ALL' && (s.difficulty || '') !== df) return false;
    if (q && !`${s.name} ${s.category || ''} ${book} ${s.difficulty || ''} ${s.myNote || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (sort === 'needs') items.sort((a, b) => (a.proficiency || 0) - (b.proficiency || 0) || a.name.localeCompare(b.name));
  else if (sort === 'prof-desc') items.sort((a, b) => (b.proficiency || 0) - (a.proficiency || 0) || a.name.localeCompare(b.name));
  else if (sort === 'diff') items.sort((a, b) => sleightDiffRank(a.difficulty) - sleightDiffRank(b.difficulty) || a.name.localeCompare(b.name));
  else if (sort === 'book') items.sort((a, b) => sleightBook(a).localeCompare(sleightBook(b)) || a.name.localeCompare(b.name));
  else if (sort === 'stale') items.sort((a, b) => (a.lastPracticed || '0000-00-00').localeCompare(b.lastPracticed || '0000-00-00') || a.name.localeCompare(b.name));
  else items.sort((a, b) => a.name.localeCompare(b.name));

  document.getElementById('sleight-match-pill').textContent = String(items.length);

  const el = document.getElementById('sleights-list');
  el.innerHTML = '';
  items.forEach(s => {
    const p = typeof s.proficiency === 'number' ? s.proficiency : 0;
    const pLabel = p > 0 ? `${p}/5 ${PROF_LABELS[p]}` : 'Unrated';
    const usedIn = state.routines.filter(r => (r.effects || []).some(ef => (ef.beats || []).some(b => (b.move || '').toLowerCase() === s.name.toLowerCase()))).map(r => r.title);
    const card = document.createElement('div');
    card.className = 'card';
    const src0 = (s.sources && s.sources[0]) || null;
    const bookName = s.book || (src0 && src0.book) || 'Unassigned';
    const pageStr = s.page || (src0 && src0.page) || '';
    const bookLabel = `${bookName}${pageStr ? ' • ' + pageStr : ''}`;
    const catName = (s.category && s.category !== 'Referenced (Stub)') ? s.category : 'Unassigned';
    const catCls = categoryTagClass(catName);
    card.innerHTML = `<div class="row-start">
      <div>
        <h3 style="margin:0;font-size:14px;color:var(--text);">${esc(s.name)}</h3>
        <div class="row wrap" style="margin-top:4px;gap:6px;">
          <span class="pill ${catCls}">${esc(catName)}</span>
          ${s.difficulty ? `<span class="pill">${esc(s.difficulty)}</span>` : ''}
          <span class="muted" style="font-size:11px;">${esc(bookLabel)}</span>
        </div>
      </div>
      <div class="row shrink0">
        <button data-edit-sl="${s.id}" class="text-btn">Edit</button>
        <button data-sched-sl="${s.id}" class="icon-btn sm" title="Schedule">📅</button>
        <span class="pill ${p > 0 ? 'lv' + p : ''}">${pLabel}</span>
      </div>
    </div>
    <div class="prof-row">${[1,2,3,4,5].map(l => `<button data-sr="${s.id}:${l}" class="prof-seg ${p > 0 && l <= p ? 'lv' + p : ''}" aria-label="Level ${l}: ${PROF_LABELS[l]}"></button>`).join('')}</div>
    <div class="row wrap" style="justify-content:space-between;font-size:11px;">
      <span class="muted">Last: <strong>${esc(s.lastPracticed || 'Never')}</strong>${(s.coldHits || s.coldMisses) ? ` • Cold: ${s.coldHits || 0}/${(s.coldHits || 0) + (s.coldMisses || 0)}` : ''}</span>
      <div class="row" style="gap:4px;">
        <button type="button" data-cold-hit="${s.id}" class="pill cold-ok" title="Log Cold Hit (first-try clean)">Hit ✓</button>
        <button type="button" data-cold-miss="${s.id}" class="pill cold-miss" title="Log Flash / Miss">Flash ✕</button>
      </div>
    </div>
    ${usedIn.length ? `<div class="green" style="font-size:11px;">Linked to: ${usedIn.map(esc).join(', ')}</div>` : ''}
    <div class="row divider-soft"><input id="snote-${s.id}" type="text" class="input grow" value="${esc(s.myNote || '')}" placeholder="My note..." /><button data-savenote="${s.id}" class="btn sm gold-outline">Save</button></div>`;
    el.appendChild(card);
  });
  el.querySelectorAll('[data-edit-sl]').forEach(b => b.addEventListener('click', () => { const s = state.sleights.find(x => x.id === b.dataset.editSl); if (s) openEditSleightModal(s); }));
  el.querySelectorAll('[data-sr]').forEach(b => b.addEventListener('click', () => {
    const [id, l] = b.dataset.sr.split(':');
    const s = state.sleights.find(x => x.id === id);
    const v = Number(l);
    if (s) { s.proficiency = s.proficiency === v ? 0 : v; saveState(); renderSleights(); }
  }));
  el.querySelectorAll('[data-savenote]').forEach(b => b.addEventListener('click', () => {
    const s = state.sleights.find(x => x.id === b.dataset.savenote);
    const inp = document.getElementById('snote-' + b.dataset.savenote);
    if (s && inp) { s.myNote = inp.value.trim(); saveState(); showToast('Saved.'); }
  }));
  el.querySelectorAll('[data-cold-hit]').forEach(b => b.addEventListener('click', () => logColdAttempt(b.dataset.coldHit, true)));
  el.querySelectorAll('[data-cold-miss]').forEach(b => b.addEventListener('click', () => logColdAttempt(b.dataset.coldMiss, false)));
  el.querySelectorAll('[data-sched-sl]').forEach(b => b.addEventListener('click', () => { const s = state.sleights.find(x => x.id === b.dataset.schedSl); if (s) openScheduleModal('sleight', s.id, s.name); }));
}
['sleight-search','sleight-book-filter','sleight-diff-filter','sleight-sort'].forEach(id => document.getElementById(id).addEventListener(id === 'sleight-search' ? 'input' : 'change', renderSleights));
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

// Theory & 27 Laws
// 27 Laws removed in generic public-domain edition
const DARWINS_27_LAWS = [];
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
function openScheduleModal(itemType = 'sleight', itemId = '', itemLabel = '') {
  openModal('Schedule Practice Session', `<form id="sc-form" class="col">
    <input name="label" required class="input" value="${esc(itemLabel)}" placeholder="Sleight, effect, or routine name" />
    <div class="grid-2-fixed">
      <div><label class="muted" style="font-size:10px;">Date</label><input name="date" type="date" required class="input" value="${calSelected}" /></div>
      <div><label class="muted" style="font-size:10px;">Minutes</label><input name="durationMin" type="number" min="5" max="180" class="input" value="15" /></div>
    </div>
    <select name="itemType" class="select">
      <option value="sleight" ${itemType === 'sleight' ? 'selected' : ''}>Sleight</option>
      <option value="effect" ${itemType === 'effect' ? 'selected' : ''}>Effect</option>
      <option value="routine" ${itemType === 'routine' ? 'selected' : ''}>Routine</option>
    </select>
    <input name="note" class="input" placeholder="Focus note (optional)" />
    <button type="submit" class="btn primary full">Add to Practice Calendar</button>
  </form>`);
  document.getElementById('sc-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.practiceLog.push({ id: makeId('p'), date: fd.get('date'), itemType: fd.get('itemType'), itemId: itemId || fd.get('label').trim(), label: fd.get('label').trim(), durationMin: Number(fd.get('durationMin')) || 15, done: false, note: fd.get('note').trim() });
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
  const calSum = document.getElementById('cal-summary-bar');
  if (calSum) {
    const todayP = state.practiceLog.filter(p => p.date === todayISO() && !p.done).length;
    const doneAll = state.practiceLog.filter(p => p.done).length;
    const totalMin = state.practiceLog.filter(p => p.done).reduce((s, p) => s + (Number(p.durationMin) || 0), 0);
    calSum.innerHTML = `
      <div class="kpi-card"><span class="kpi-lbl">Due Today</span><span class="kpi-val">${todayP}</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Planned</span><span class="kpi-val">${state.practiceLog.filter(p => !p.done).length}</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Completed</span><span class="kpi-val green">${doneAll}</span></div>
      <div class="kpi-card"><span class="kpi-lbl">Logged Time</span><span class="kpi-val mono">${totalMin}m</span></div>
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
  document.getElementById('cal-selected-date-label').textContent = `Sessions for ${calSelected}`;
  document.getElementById('cal-selected-count').textContent = String(dayItems.length);
  const list = document.getElementById('cal-day-sessions');
  list.innerHTML = dayItems.length ? dayItems.map(p => `<div class="card compact ${p.done ? 'green-edge' : ''}" style="flex-direction:row;align-items:center;justify-content:space-between;">
    <div class="grow">
      <div class="row wrap"><strong style="font-size:14px;${p.done ? 'text-decoration:line-through;color:var(--ok);' : 'color:var(--text);'}">${esc(p.label)}</strong><span class="pill">${esc(p.itemType)} • ${p.durationMin}m</span></div>
      ${p.note ? `<p class="muted" style="margin:4px 0 0;font-size:12px;">${esc(p.note)}</p>` : ''}
    </div>
    <div class="row shrink0">
      <button data-ics="${p.id}" class="btn sm accent">.ics</button>
      <button data-pdone="${p.id}" class="btn sm ${p.done ? 'green-outline' : 'primary'}">${p.done ? 'Done ✓' : 'Mark Done'}</button>
      <button data-pdel="${p.id}" class="text-btn danger">×</button>
    </div>
  </div>`).join('') : '<div class="dim" style="font-size:12px;font-style:italic;">No sessions scheduled for this day.</div>';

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
}
document.getElementById('cal-prev-month').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
document.getElementById('cal-next-month').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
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

async function initApp() {
  initTheme();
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

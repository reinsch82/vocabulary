/* global document, window, localStorage, location, speechSynthesis, SpeechSynthesisUtterance, URLSearchParams, confirm, matchMedia, setTimeout */
// Runs in the browser (inlined into index.html and trainer.html by trainerPage.js).
// Progress is kept in localStorage; there is no account and no server.

const UNITS = JSON.parse(document.getElementById('data').textContent);
const STORE_KEY = 'more1-trainer-v1';
const SESSION_SIZE = 20;
const MASTERED = 4; // box from which a card counts as learned
const INTERVALS = [0, 1, 2, 4, 8, 16]; // days until a card in box n is due again
const DAY = 24 * 60 * 60 * 1000;
const XP_CARD = 10; // right at the first try
const XP_ROUND = 20; // finishing a round
const LEVELS = [
  [0, 'Starter'], [200, 'Explorer'], [600, 'Word Collector'], [1200, 'Word Builder'],
  [2000, 'Word Expert'], [3000, 'Word Master'], [4500, 'Word Champion'], [6500, 'Word Legend'],
];
const WORD_STEPS = [10, 25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000];

const MODES = {
  'de-en': { label: 'Words: Deutsch → English', short: 'DE → EN', dir: 'Deutsch → English', ask: 'de', answer: 'en', hint: 'example_de', answerHint: 'example', answerLang: 'en' },
  'en-de': { label: 'Words: English → Deutsch', short: 'EN → DE', dir: 'English → Deutsch', ask: 'en', answer: 'de', hint: 'example', answerHint: 'example_de', answerLang: 'de', askLang: 'en' },
  // entries without an example sentence are phrases themselves ("Good idea."), so ask those directly
  'sent': { label: 'Sentences & phrases: Deutsch → English', short: 'Sentences', dir: 'Sentences · Deutsch → English', ask: 'example_de', answer: 'example', fallbackAsk: 'de', fallbackAnswer: 'en', answerLang: 'en' },
};

// --- storage ---------------------------------------------------------------
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (e) {
    return {};
  }
};
// xp, days and badges were added later; older saved progress simply lacks them
const state = Object.assign({ progress: {}, settings: {}, xp: 0, days: [], badges: {}, modes: [] }, load());
if (!Array.isArray(state.days)) state.days = [];
if (!Array.isArray(state.modes)) state.modes = [];
if (!state.badges || typeof state.badges !== 'object') state.badges = {};
state.xp = Number(state.xp) || 0;
const save = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    // private mode or storage full: training still works, it just isn't remembered
  }
};

// --- cards -----------------------------------------------------------------
const cardsFor = (unitIds, mode) => {
  const m = MODES[mode];
  const cards = [];
  UNITS.filter((u) => unitIds.includes(u.id)).forEach((u) => {
    u.words.forEach((w) => {
      const fallback = m.fallbackAsk && (!w[m.ask] || !w[m.answer]);
      const ask = w[fallback ? m.fallbackAsk : m.ask];
      const answer = w[fallback ? m.fallbackAnswer : m.answer];
      if (!ask || !answer) return;
      cards.push({
        key: mode + '|' + u.id + '|' + w.en + '|' + w.de,
        unit: u.id,
        ask,
        answer,
        hint: m.hint ? w[m.hint] : '',
        // translation of the example sentence, shown with the answer
        answerHint: m.answerHint ? w[m.answerHint] : '',
      });
    });
  });
  return cards;
};

const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// due = can be practised now (new cards included); ready = seen before and due again
const stats = (cards) => {
  const s = { total: cards.length, mastered: 0, learning: 0, fresh: 0, due: 0, ready: 0 };
  const now = Date.now();
  cards.forEach((c) => {
    const p = state.progress[c.key];
    if (!p) { s.fresh++; s.due++; return; }
    if (p.box >= MASTERED) s.mastered++; else s.learning++;
    if (p.due <= now) { s.due++; s.ready++; }
  });
  return s;
};

// a word counts as learned once it is mastered in any of the three modes
const MODE_KEYS = Object.keys(MODES);
const isLearned = (u, w) =>
  MODE_KEYS.some((m) => {
    const p = state.progress[m + '|' + u.id + '|' + w.en + '|' + w.de];
    return p && p.box >= MASTERED;
  });
const learnedIn = (u) => u.words.filter((w) => isLearned(u, w)).length;
const countWords = (units) => units.reduce((n, u) => n + u.words.length, 0);
const countLearned = (units) => units.reduce((n, u) => n + learnedIn(u), 0);
const TOTAL_WORDS = countWords(UNITS); // all books
const totalLearned = () => countLearned(UNITS);
const hasProgress = () => Object.keys(state.progress).length > 0;

// --- answer checking (typing mode) -----------------------------------------
const norm = (str) =>
  str.toLowerCase()
    .replace(/[’‘´`]/g, "'")
    .replace(/[„“”"]/g, '')
    .replace(/[.!?,:;…–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const variants = (expected) => {
  const out = new Set([norm(expected)]);
  expected.split(/[;,]/).forEach((part) => {
    const p = part.trim();
    if (!p) return;
    out.add(norm(p));
    out.add(norm(p.replace(/\([^)]*\)/g, ''))); // without (…)
    out.add(norm(p.replace(/[()]/g, ''))); // with the (…) part
    out.add(norm(p.replace(/^to /i, ''))); // "to give" -> "give"
    out.add(norm(p.replace(/\s*\/\s*/g, ' '))); // "boy / girl"
  });
  out.delete('');
  return out;
};

const isCorrect = (given, expected) => variants(expected).has(norm(given));

// --- speech ----------------------------------------------------------------
const canSpeak = 'speechSynthesis' in window;
const speak = (text, lang) => {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'de' ? 'de-AT' : 'en-GB';
  speechSynthesis.speak(u);
};

// --- ui helpers ------------------------------------------------------------
const $ = (sel) => document.querySelector(sel);
const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  children.flat().forEach((c) => node.append(c));
  return node;
};
// icons and Pip are kept as <template>s in the page
const tpl = (id) => document.getElementById(id).content.firstElementChild.cloneNode(true);
const speakBtn = (text, lang) =>
  canSpeak
    ? el('button', { class: 'speak', type: 'button', title: 'Listen', 'aria-label': 'Listen', onclick: () => speak(text, lang) }, tpl('icon-speak'))
    : '';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const bar = (s) => {
  const pct = (n) => (s.total ? (100 * n) / s.total : 0) + '%';
  return [
    el('span', { class: 'bar-mastered', style: 'width:' + pct(s.mastered) }),
    el('span', { class: 'bar-learning', style: 'width:' + pct(s.learning) }),
  ];
};
// restart a one-shot CSS animation
const replay = (node, cls) => {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
};

// --- settings --------------------------------------------------------------
const settings = Object.assign({ units: [], mode: 'de-en', typing: false, motion: true }, state.settings);
if (!MODES[settings.mode]) settings.mode = 'de-en';
// one book at a time: units, progress ring and suggestions follow the chosen book
const BOOKS = [...new Set(UNITS.map((u) => u.book))];
const bookUnits = () => UNITS.filter((u) => u.book === settings.book);
const urlUnit = UNITS.find((u) => u.id === new URLSearchParams(location.search).get('unit'));
if (urlUnit) {
  settings.book = urlUnit.book;
  settings.units = [urlUnit.id];
}
// the class is shared with the word list page
const BOOK_KEY = 'more-class';
try {
  const chosen = localStorage.getItem(BOOK_KEY);
  if (!urlUnit && BOOKS.includes(chosen)) settings.book = chosen;
} catch (e) {
  // ignore
}
if (!BOOKS.includes(settings.book)) {
  const first = UNITS.find((u) => settings.units.includes(u.id));
  settings.book = first ? first.book : BOOKS[0];
}
const keepBookUnits = () => {
  settings.units = settings.units.filter((id) => bookUnits().some((u) => u.id === id));
  if (!settings.units.length) settings.units = [bookUnits()[0].id];
};
keepBookUnits();

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionOn = () => settings.motion !== false && !reducedMotion.matches;
const applyMotion = () => document.body.classList.toggle('no-motion', settings.motion === false);
const saveSettings = () => {
  state.settings = settings;
  save();
  try {
    localStorage.setItem(BOOK_KEY, settings.book);
  } catch (e) {
    // ignore
  }
};

// --- xp, levels, learning week, badges -------------------------------------
const level = (xp) => {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { name: LEVELS[i][1], from: LEVELS[i][0], next: next ? next[0] : null };
};
const renderLevel = (box) => {
  const l = level(state.xp);
  box.replaceChildren(
    el('div', { class: 'level-head' },
      el('strong', {}, l.name),
      el('span', { class: 'muted' }, l.next ? state.xp + ' / ' + l.next + ' XP' : state.xp + ' XP'),
    ),
    el('div', { class: 'bar xp', 'aria-hidden': 'true' },
      el('span', { style: 'width:' + (l.next ? (100 * (state.xp - l.from)) / (l.next - l.from) : 100) + '%' }),
    ),
  );
};

const dayKey = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

let newBadges = []; // earned since the last summary
const giveBadge = (id) => {
  if (state.badges[id]) return;
  state.badges[id] = Date.now();
  newBadges.push(id);
};
const badgeLabel = (id) => {
  if (id === 'first-round') return 'First round';
  if (id === 'three-ways') return 'Three ways to practise';
  if (id === 'welcome-back') return 'Welcome back';
  if (id === 'words-all') return 'All ' + TOTAL_WORDS + ' words';
  if (id.startsWith('words-')) return id.slice(6) + ' words';
  if (id.startsWith('unit-')) {
    const u = UNITS.find((x) => x.id === id.slice(5));
    return (u ? u.book + ' ' + u.short : 'Unit') + ' complete';
  }
  return id;
};
const badgeNote = (id) => {
  if (id === 'first-round') return 'Your first round is done.';
  if (id === 'three-ways') return 'You tried all three ways.';
  if (id === 'welcome-back') return 'Good to see you again.';
  if (id.startsWith('unit-')) return 'Every word of this unit is learned.';
  return totalLearned() + ' of ' + TOTAL_WORDS + ' words learned';
};
// only the highest word milestone is shown
const visibleBadges = (ids) => {
  const words = ids.filter((id) => id.startsWith('words-'));
  const top = words.includes('words-all')
    ? 'words-all'
    : words.sort((a, b) => Number(b.slice(6)) - Number(a.slice(6)))[0];
  return ids.filter((id) => !id.startsWith('words-') || id === top);
};
const badgeNode = (id) => el('span', { class: 'badge' }, tpl('icon-badge'), el('span', {}, badgeLabel(id)));

// a practice day is counted with the first answer of the day; a pause is never punished
const markToday = () => {
  const today = dayKey(new Date());
  if (state.days.includes(today)) return;
  const last = state.days[state.days.length - 1];
  if (last && Date.now() - new Date(last + 'T00:00:00').getTime() >= 7 * DAY) giveBadge('welcome-back');
  state.days.push(today);
  state.days = state.days.slice(-90);
};

const checkBadges = () => {
  giveBadge('first-round');
  if (MODE_KEYS.every((m) => state.modes.includes(m))) giveBadge('three-ways');
  const learned = totalLearned();
  WORD_STEPS.forEach((n) => { if (learned >= n && n < TOTAL_WORDS) giveBadge('words-' + n); });
  if (learned >= TOTAL_WORDS) giveBadge('words-all');
  UNITS.forEach((u) => { if (u.words.length && learnedIn(u) >= u.words.length) giveBadge('unit-' + u.id); });
};

// --- screens ---------------------------------------------------------------
let origin = 'home'; // where "End round" goes back to
const show = (id) => {
  if (id === 'home') renderHome();
  if (id === 'setup') renderSetup();
  if (id === 'home' || id === 'setup') origin = id;
  document.querySelectorAll('[data-screen]').forEach((s) => (s.hidden = s.id !== id));
  document.body.classList.toggle('in-round', id === 'session' || id === 'done');
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.nav === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
};

const unitsLabel = (ids) => {
  const units = UNITS.filter((u) => ids.includes(u.id));
  if (units.length === 1) return units[0].short;
  if (units.length <= 3 && units.every((u) => /^Unit \d+$/.test(u.short))) {
    return 'Units ' + units.map((u) => u.short.slice(5)).join(', ');
  }
  return units.length + ' units';
};

// --- home ------------------------------------------------------------------
const renderWeek = () => {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Monday = 0
  const done = [];
  const dots = DAY_NAMES.map((name, i) => {
    const key = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + i));
    const practised = state.days.includes(key);
    if (practised) done.push(name);
    return el('span', { class: 'day' + (practised ? ' done' : i === dow ? ' today' : '') }, name[0]);
  });
  const week = $('#week');
  week.replaceChildren(...dots);
  week.setAttribute(
    'aria-label',
    (done.length ? 'Practised on ' + done.join(', ') + '.' : 'No practice yet this week.') + ' Today is ' + DAY_NAMES[dow] + '.',
  );
};

// one optional suggestion a day, built from cards that are due again
const renderIdea = () => {
  const idea = $('#idea');
  let best = null;
  bookUnits().forEach((u) => {
    const s = stats(cardsFor([u.id], settings.mode));
    if (s.ready && (!best || s.ready > best.ready)) best = { unit: u, ready: s.ready };
  });
  // nothing to suggest, or it is exactly what the big button already does
  if (!best || (settings.units.length === 1 && settings.units[0] === best.unit.id)) {
    idea.hidden = true;
    return;
  }
  idea.hidden = false;
  $('#idea-text').textContent =
    plural(best.ready, 'word') + ' from ' + best.unit.short + (best.ready === 1 ? ' wants' : ' want') + ' to see you again.';
  idea.onclick = () => startSession(false, [best.unit.id]);
};

const renderHome = () => {
  const s = stats(cardsFor(settings.units, settings.mode));
  const started = hasProgress();
  const today = dayKey(new Date());
  const last = state.days[state.days.length - 1];
  const away = last && Date.now() - new Date(last + 'T00:00:00').getTime() >= 7 * DAY;

  document.querySelectorAll('input[data-book]').forEach((i) => (i.checked = i.value === settings.book));
  $('#hello-title').textContent = !started ? 'Hello!' : away ? 'Welcome back!' : last === today ? 'Nice to see you!' : 'Hello again!';
  $('#hello-text').textContent = !started
    ? 'Let’s learn your first words.'
    : s.ready
      ? plural(s.ready, 'word') + (s.ready === 1 ? ' is' : ' are') + ' ready for you.'
      : s.fresh
        ? 'Ready for some new words?'
        : 'All caught up. Come back later, or pick more units.';

  $('#home-xp').hidden = !state.xp;
  $('#home-xp-value').textContent = state.xp + ' XP';

  // with several books the card names the book, which is too long next to 'Continue'
  $('#continue-eyebrow').textContent = BOOKS.length > 1 ? settings.book : started ? 'Continue' : 'Start here';
  $('#continue-units').textContent = unitsLabel(settings.units);
  $('#continue-mode').textContent = MODES[settings.mode].dir;
  $('#continue-bar').replaceChildren(...bar(s));
  $('#continue-info').textContent = s.mastered + s.learning
    ? s.mastered + ' / ' + s.total + ' learned' + (s.ready ? ' · ' + s.ready + ' ready' : '')
    : plural(s.total, 'new word');

  const learned = countLearned(bookUnits());
  const bookTotal = countWords(bookUnits());
  const ring = $('#ring-value');
  const circumference = 2 * Math.PI * 29;
  ring.style.display = learned ? '' : 'none';
  ring.setAttribute('stroke-dasharray', (circumference * learned) / bookTotal + ' ' + circumference);
  $('#total-learned').textContent = plural(learned, 'word') + ' learned';
  $('#total-words').textContent = 'of ' + bookTotal + ' in ' + settings.book;

  renderWeek();
  $('#home-level').hidden = !state.xp;
  if (state.xp) renderLevel($('#home-level'));
  renderIdea();

  const badges = visibleBadges(Object.keys(state.badges));
  $('#badges').hidden = !badges.length;
  $('#badge-list').replaceChildren(...badges.map(badgeNode));
};

// --- setup screen ----------------------------------------------------------
const renderSetup = () => {
  document.querySelectorAll('input[data-book]').forEach((i) => (i.checked = i.value === settings.book));
  document.querySelectorAll('input[name=mode]').forEach((i) => (i.checked = i.value === settings.mode));
  $('#typing').checked = settings.typing;
  $('#motion').checked = settings.motion !== false;
  const list = $('#units');
  list.replaceChildren();
  bookUnits().forEach((u) => {
    const s = stats(cardsFor([u.id], settings.mode));
    if (!s.total) return;
    list.append(
      el('label', { class: 'unit' },
        el('input', {
          type: 'checkbox',
          value: u.id,
          ...(settings.units.includes(u.id) ? { checked: '' } : {}),
          onchange: (e) => {
            settings.units = e.target.checked
              ? [...settings.units, u.id]
              : settings.units.filter((id) => id !== u.id);
            updateStart();
          },
        }),
        el('span', { class: 'unit-check', 'aria-hidden': 'true' }),
        el('span', { class: 'unit-body' },
          el('span', { class: 'unit-head' },
            el('strong', {}, u.short),
            el('span', { class: 'muted' },
              s.mastered + s.learning
                ? s.mastered + ' / ' + s.total + ' learned' + (s.ready ? ' · ' + s.ready + ' ready' : '')
                : plural(s.total, 'new word')),
          ),
          el('span', { class: 'bar', 'aria-hidden': 'true' }, bar(s)),
        ),
      ),
    );
  });
  updateStart();
};

const updateStart = () => {
  const s = stats(cardsFor(settings.units, settings.mode));
  $('#start').disabled = !settings.units.length;
  $('#start-info').textContent = settings.units.length
    ? s.due + ' of ' + s.total + ' cards ready'
    : 'Select at least one unit';
  $('#start-units').textContent = settings.units.length ? plural(settings.units.length, 'unit') + ' selected' : '';
  saveSettings();
};

document.querySelectorAll('input[data-book]').forEach((i) =>
  i.addEventListener('change', () => { settings.book = i.value; keepBookUnits(); renderSetup(); renderHome(); }),
);
document.querySelectorAll('input[name=mode]').forEach((i) =>
  i.addEventListener('change', () => { settings.mode = i.value; renderSetup(); }),
);
$('#typing').addEventListener('change', (e) => { settings.typing = e.target.checked; updateStart(); });
$('#motion').addEventListener('change', (e) => { settings.motion = e.target.checked; applyMotion(); saveSettings(); });
$('#all').addEventListener('click', () => { settings.units = bookUnits().map((u) => u.id); renderSetup(); });
$('#none').addEventListener('click', () => { settings.units = []; renderSetup(); });
$('#reset').addEventListener('click', () => {
  if (!confirm('Delete all saved progress on this device?')) return;
  state.progress = {};
  state.xp = 0;
  state.days = [];
  state.badges = {};
  state.modes = [];
  save();
  renderSetup();
});

// --- session ---------------------------------------------------------------
let session = null;

const startSession = (anyway = false, unitIds = settings.units) => {
  const cards = cardsFor(unitIds, settings.mode);
  const now = Date.now();
  let queue;
  if (anyway) {
    queue = shuffle(cards).slice(0, SESSION_SIZE);
  } else {
    const due = cards.filter((c) => state.progress[c.key] && state.progress[c.key].due <= now);
    const fresh = cards.filter((c) => !state.progress[c.key]);
    queue = [...shuffle(due), ...shuffle(fresh)].slice(0, SESSION_SIZE);
  }
  if (!queue.length) {
    session = { units: unitIds };
    renderDone(false);
    show('done');
    return;
  }
  session = { queue, size: queue.length, right: 0, wrong: 0, xp: 0, seen: new Set(), units: unitIds };
  show('session');
  nextCard();
};

// returns the XP earned with this answer
const grade = (card, ok) => {
  const p = state.progress[card.key] || { box: 0 };
  let gained = 0;
  // only the first answer in a session moves the card up
  if (ok && !session.seen.has(card.key)) {
    p.box = Math.min(p.box + 1, INTERVALS.length - 1);
    p.due = Date.now() + INTERVALS[p.box] * DAY;
    session.right++;
    gained = XP_CARD;
  } else if (!ok) {
    p.box = 1;
    p.due = Date.now();
    if (!session.seen.has(card.key)) session.wrong++;
    // ask again a few cards later
    session.queue.splice(Math.min(3, session.queue.length), 0, card);
  }
  session.seen.add(card.key);
  state.progress[card.key] = p;
  state.xp += gained;
  session.xp += gained;
  markToday();
  save();
  return gained;
};

// the expected answer with the letters the child missed marked;
// only for near misses, otherwise the marks would just be noise
const answerNodes = (given, answer) => {
  const a = (given || '').trim().toLowerCase();
  const b = answer.toLowerCase();
  if (!a || a.length > 60 || b.length > 40) return [answer];
  const n = a.length;
  const m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)); // longest common subsequence
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  if (t[0][0] < 0.6 * m || t[0][0] === m) return [answer];
  const keep = new Array(m).fill(false);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { keep[j] = true; i++; j++; }
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  const nodes = [];
  for (let j = 0; j < m;) {
    let k = j;
    while (k < m && keep[k] === keep[j]) k++;
    const text = answer.slice(j, k);
    nodes.push(keep[j] || !text.trim() ? text : el('mark', {}, text));
    j = k;
  }
  return nodes;
};

const nextCard = () => {
  const card = session.queue.shift();
  if (!card) return finish();
  const m = MODES[settings.mode];
  const done = session.seen.size;
  $('#count').textContent = Math.min(done + 1, session.size) + ' / ' + session.size;
  $('#progress').style.width = (100 * done) / session.size + '%';

  const box = $('#card');
  box.replaceChildren(
    el('span', { class: 'card-mode' }, m.dir),
    el('p', { class: 'ask' + (card.ask.length > 22 ? ' long' : '') }, card.ask, m.askLang ? speakBtn(card.ask, m.askLang) : ''),
    card.hint ? el('p', { class: 'hint' }, card.hint) : '',
  );
  replay(box, 'enter');
  const entry = $('#entry');
  const sheet = $('#sheet');
  const feedback = $('#feedback');
  const actions = $('#actions');
  entry.replaceChildren();
  feedback.replaceChildren();
  actions.replaceChildren();
  sheet.className = 'sheet bare';
  sheet.hidden = settings.typing;

  const reveal = (given) => {
    const ok = given === undefined ? null : isCorrect(given, card.answer);
    const gained = ok ? grade(card, true) : 0;
    feedback.replaceChildren(
      ok === null
        ? ''
        : el('div', { class: 'verdict-row' },
            tpl(ok ? 'pip-cheer' : 'pip-wink'),
            el('div', { class: 'verdict-text' },
              el('p', { class: 'verdict' }, ok ? 'Correct!' : 'Not quite.'),
              ok ? '' : el('p', { class: 'verdict-sub' }, 'The answer is:'),
            ),
            gained ? el('span', { class: 'xp-chip pop' }, tpl('icon-star'), '+' + gained + ' XP') : '',
          ),
      el('div', { class: 'answer' },
        el('div', { class: 'answer-main' },
          el('p', { class: 'answer-text' }, ok === false ? answerNodes(given, card.answer) : card.answer),
          speakBtn(card.answer, m.answerLang),
        ),
        card.answerHint
          ? el('p', { class: 'answer-hint' }, card.answerHint, speakBtn(card.answerHint, m.answerLang))
          : '',
      ),
      ok === false ? el('p', { class: 'comfort' }, 'This one comes back in a moment.') : '',
    );
    sheet.hidden = false;
    sheet.className = 'sheet ' + (ok === null ? 'plain' : ok ? 'good' : 'warn');
    replay(sheet, 'enter');
    if (m.answerLang === 'en') speak(card.answer, 'en');
    actions.replaceChildren();
    if (ok === null) {
      actions.append(
        el('button', { class: 'btn secondary', 'data-key': '1', onclick: () => { grade(card, false); nextCard(); } }, "Didn't know"),
        el('button', { class: 'btn', 'data-key': '2', onclick: () => { grade(card, true); nextCard(); } }, 'Knew it'),
      );
    } else if (ok) {
      actions.append(el('button', { class: 'btn good', 'data-key': 'Enter', onclick: nextCard }, 'Next'));
    } else {
      actions.append(
        el('button', { class: 'btn secondary', onclick: () => { grade(card, true); nextCard(); } }, 'I was right'),
        el('button', { class: 'btn', 'data-key': 'Enter', onclick: () => { grade(card, false); nextCard(); } }, 'Next'),
      );
    }
    // focus only in typing mode: there Enter moves on. In card mode a focused
    // button would also be "clicked" by the browser when Space is released.
    if (settings.typing) actions.querySelector('.btn:last-child').focus();
    return ok;
  };

  if (settings.typing) {
    const input = el('input', {
      type: 'text', class: 'type', id: 'answer', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      placeholder: 'Type the answer…',
    });
    const mark = el('span', { class: 'type-mark' });
    const check = el('button', { class: 'btn', type: 'submit' }, 'Check');
    const form = el('form', { class: 'type-form', onsubmit: (e) => {
      e.preventDefault();
      if (input.disabled) return;
      input.disabled = true;
      check.hidden = true;
      const ok = reveal(input.value);
      input.classList.add(ok ? 'good' : 'warn');
      mark.append(tpl(ok ? 'icon-check' : 'icon-again'));
    } },
      el('label', { for: 'answer' }, 'Your answer'),
      el('span', { class: 'type-wrap' }, input, mark),
      check,
    );
    entry.append(form);
    input.focus();
  } else {
    actions.append(el('button', { class: 'btn', 'data-key': ' ', onclick: () => reveal() }, 'Show answer'));
    if (document.activeElement) document.activeElement.blur();
  }
};

// --- round summary ---------------------------------------------------------
const CONFETTI = ['#3b4ce0', '#ffc83d', '#1fb6c9', '#ff9f43', '#0b7a53'];
const confetti = () => {
  if (!motionOn()) return;
  const layer = el('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < 24; i++) {
    layer.append(el('span', {
      class: i % 3 ? '' : 'dot',
      style:
        'left:' + (4 + Math.random() * 92) + '%;background:' + CONFETTI[i % CONFETTI.length] +
        ';animation-delay:' + Math.random() * 0.3 + 's;--turn:' + (Math.random() * 720 - 360) + 'deg;--fall:' + (30 + Math.random() * 45) + 'vh',
    }));
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1800);
};

// finished = a round was played; otherwise nothing was due
const renderDone = (finished) => {
  $('#done-cheer').hidden = !finished;
  $('#done-calm').hidden = finished;
  $('#done-title').textContent = finished ? 'Round finished!' : 'All caught up!';
  $('#done-text').textContent = finished
    ? session.right + ' right at the first try, ' + session.wrong + ' to practise again.'
    : 'Nothing is due in the selected units right now. Come back later, or practise anyway.';
  $('#done-tiles').hidden = !finished;
  if (finished) {
    $('#tile-right').textContent = session.right;
    $('#tile-again').textContent = session.wrong;
    $('#tile-xp').textContent = '+' + session.xp;
  }
  const earned = finished ? visibleBadges(newBadges) : [];
  $('#done-badges').hidden = !earned.length;
  $('#done-badges').replaceChildren(
    ...earned.map((id) => el('div', { class: 'panel new-badge' },
      tpl('icon-badge'),
      el('div', {}, el('strong', {}, 'New badge: ' + badgeLabel(id)), el('span', { class: 'muted' }, badgeNote(id))),
    )),
  );
  if (finished) newBadges = [];
  $('#done-level').hidden = !finished;
  if (finished) renderLevel($('#done-level'));
  // after a round "Next round" is the way on; "Practise anyway" is only for when nothing is due
  $('#again').hidden = !finished;
  $('#anyway').hidden = finished;
};

const finish = () => {
  state.xp += XP_ROUND;
  session.xp += XP_ROUND;
  if (!state.modes.includes(settings.mode)) state.modes.push(settings.mode);
  checkBadges();
  save();
  renderDone(true);
  show('done');
  replay($('#done-cheer'), 'hop');
  confetti();
};

// keyboard: space = show answer, 1 / 2 = didn't know / knew it, Enter = next
document.addEventListener('keydown', (e) => {
  if ($('#session').hidden || e.target.tagName === 'INPUT') return;
  const btn = [...document.querySelectorAll('#actions [data-key]')].find((b) => b.dataset.key === e.key);
  if (btn) { e.preventDefault(); btn.click(); }
});

$('#home-start').addEventListener('click', () => startSession());
$('#start').addEventListener('click', () => startSession());
$('#again').addEventListener('click', () => startSession(false, session.units));
$('#anyway').addEventListener('click', () => startSession(true, session.units));
$('#quit').addEventListener('click', () => show(origin));
$('#back').addEventListener('click', () => show('setup'));
$('#done-home').addEventListener('click', () => show('home'));
// Home and Units are screens of this page; the other two entries are real links
document.querySelectorAll('.nav a').forEach((a) => {
  if (a.dataset.nav !== 'home' && a.dataset.nav !== 'setup') return;
  a.addEventListener('click', (e) => { e.preventDefault(); show(a.dataset.nav); });
});

applyMotion();
show(urlUnit ? 'setup' : document.body.dataset.start);

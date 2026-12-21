/* global module */

// design tokens, fonts and building blocks shared by all pages

// self-hosted fonts (SIL Open Font License), copied to dist/fonts by webpack
const fontFiles = [
  ['Fredoka', 600, 'normal', '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2'],
  ['Atkinson Hyperlegible', 400, 'normal', '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2'],
  ['Atkinson Hyperlegible', 700, 'normal', '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2'],
  ['Atkinson Hyperlegible', 400, 'italic', '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-italic.woff2'],
];
const fontName = (file) => file.split('/').pop();
const fontPatterns = fontFiles.map(([, , , file]) => ({
  from: `./node_modules/${file}`,
  to: `./fonts/${fontName(file)}`,
}));

const fontFaces = fontFiles
  .map(
    ([family, weight, style, file]) => `
  @font-face {
    font-family: "${family}"; font-weight: ${weight}; font-style: ${style}; font-display: swap;
    src: url(fonts/${fontName(file)}) format("woff2");
  }`,
  )
  .join('');

const baseStyle = `${fontFaces}
  :root {
    --bg: #f3f5fc; --surface: #ffffff; --text: #1a1f3d; --muted: #4a5278;
    --border: #dce1f2; --check: #aeb6d6;
    --accent: #3b4ce0; --accent-dark: #2a37b0; --accent-text: #ffffff;
    --accent-soft: #e4e8ff; --accent-mid: #8e9bf5; --link: #2a37b0;
    --good: #0b7a53; --good-dark: #075c3e; --good-soft: #ddf5ea; --good-text: #075c3e;
    --warn: #ff9f43; --warn-soft: #fff0dc; --warn-text: #8a3a06;
    --sun: #ffc83d; --ink: #1a1f3d; --pip: #1fb6c9;
    --display: "Fredoka", "Atkinson Hyperlegible", system-ui, sans-serif;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #12162b; --surface: #1c2140; --text: #eceefa; --muted: #a9b1d6;
      --border: #2e3560; --check: #5a6399;
      --accent-soft: #262d5c; --link: #a5b0ff;
      --good-soft: #12382c; --good-text: #7fe0b8;
      --warn-soft: #3d2a12; --warn-text: #ffc48a;
    }
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body {
    margin: 0; background: var(--bg); color: var(--text);
    font: 17px/1.5 "Atkinson Hyperlegible", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }
  h1, h2, h3 { font-family: var(--display); font-weight: 600; line-height: 1.2; }
  a { color: var(--link); }
  .muted { color: var(--muted); font-size: 0.9375rem; }
  :focus-visible { outline: 3px solid var(--accent-mid); outline-offset: 2px; }

  /* buttons: a 4px edge that sinks in when pressed */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; text-align: center;
    min-height: 56px; padding: 6px 22px; margin: 0 0 4px; border: 0; border-radius: 16px;
    background: var(--accent); color: var(--accent-text); box-shadow: 0 4px 0 var(--accent-dark);
    font: 600 1.25rem/1.2 var(--display); text-decoration: none; cursor: pointer;
    transition: transform 0.08s, box-shadow 0.08s;
  }
  .btn:active { transform: translateY(4px); box-shadow: none; }
  .btn.secondary {
    background: var(--surface); color: var(--link);
    border: 2px solid var(--border); box-shadow: 0 4px 0 var(--border);
  }
  .btn.good { background: var(--good); box-shadow: 0 4px 0 var(--good-dark); }
  .btn.small { min-height: 44px; padding: 4px 14px; border-radius: 12px; font-size: 1.0625rem; }
  .btn:disabled { background: var(--border); color: var(--muted); box-shadow: none; cursor: default; transform: none; }
  .link {
    background: none; border: 0; min-height: 44px; padding: 0 8px; font: inherit; font-weight: 700;
    color: var(--link); cursor: pointer;
  }
  /* class picker: one school year (= one book) at a time */
  .classes { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 8px; margin: 8px 0 16px; }
  .classes label {
    position: relative; min-height: 64px; padding: 8px 4px; cursor: pointer; text-align: center;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    border: 2px solid var(--border); border-radius: 16px; background: var(--surface);
    box-shadow: 0 3px 0 var(--border);
  }
  .classes strong { font: 600 1.125rem var(--display); }
  .classes span { font-size: 0.8125rem; color: var(--muted); }
  .classes input { position: absolute; opacity: 0; pointer-events: none; }
  .classes label:has(input:checked) { border-color: var(--accent); background: var(--accent-soft); box-shadow: 0 3px 0 var(--accent); }
  .classes label:has(input:checked) strong { color: var(--link); }
  .classes label:has(input:focus-visible) { outline: 3px solid var(--accent-mid); outline-offset: 2px; }
  .classes-label { margin: 12px 0 0; font-size: 0.8125rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  .panel {
    background: var(--surface); border: 2px solid var(--border);
    border-radius: 24px; padding: 18px;
  }

  /* navigation: bar at the bottom on phones, rail on the left on wide screens */
  body.has-nav { padding-bottom: calc(74px + env(safe-area-inset-bottom)); }
  .nav {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 5;
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
    background: var(--surface); border-top: 2px solid var(--border);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .nav a {
    min-height: 72px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    color: var(--muted); text-decoration: none; font-size: 0.875rem; font-weight: 700;
  }
  .nav a[aria-current] { color: var(--link); }
  .nav svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .nav a[aria-current] svg { fill: var(--accent-soft); }
  @media (min-width: 900px) {
    body.has-nav { padding-bottom: 0; padding-left: 96px; }
    .nav {
      right: auto; top: 0; width: 96px; grid-template-columns: none; align-content: start; gap: 8px;
      padding: 16px 0; border-top: 0; border-right: 2px solid var(--border);
    }
  }
  footer { margin-top: 48px; font-size: 0.875rem; color: var(--muted); }
  @media print { .nav { display: none; } body.has-nav { padding: 0; } }
`;

const navItems = [
  ['home', './', 'Home', '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'],
  ['setup', 'trainer.html', 'Units', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5" fill="none"/>'],
  ['words', 'vocabulary.html', 'Word list', '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'],
  ['parents', 'parents.html', 'Parents', '<path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none"/>'],
];

// active: 'home' | 'setup' | 'words' | 'parents'
const nav = (active) => `
  <nav class="nav" aria-label="Main">
    ${navItems
      .map(
        ([id, href, label, icon]) =>
          `<a href="${href}" data-nav="${id}"${id === active ? ' aria-current="page"' : ''}>` +
          `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}</a>`,
      )
      .join('\n    ')}
  </nav>`;

// Pip, the learning companion: a speech bubble with a face
const pipBody =
  '<path d="M60 10C86.5 10 108 28.8 108 52C108 75.2 86.5 94 60 94C54 94 48.3 93 43 91.3L24 104L29.5 83.5C18.7 75.8 12 64.6 12 52C12 28.8 33.5 10 60 10Z" fill="#1fb6c9" stroke="#1fb6c9" stroke-width="4" stroke-linejoin="round"/>';
const pipCheeks = '<circle cx="31" cy="63" r="5.5" fill="#ff9f8a"/><circle cx="89" cy="63" r="5.5" fill="#ff9f8a"/>';
const pipArm = '<path class="pip-arm" d="M104 62q16-4 15-22" fill="none" stroke="#1fb6c9" stroke-width="7" stroke-linecap="round"/>';
const pipMoods = {
  wave:
    pipArm +
    pipBody +
    '<ellipse cx="45" cy="47" rx="7.5" ry="9.5" fill="#fff"/><ellipse cx="75" cy="47" rx="7.5" ry="9.5" fill="#fff"/>' +
    '<circle cx="47" cy="49" r="4.2" fill="#1a1f3d"/><circle cx="77" cy="49" r="4.2" fill="#1a1f3d"/>' +
    '<path d="M46 66Q60 79 74 66Z" fill="#1a1f3d" stroke="#1a1f3d" stroke-width="3" stroke-linejoin="round"/>' +
    pipCheeks,
  cheer:
    '<path d="M104 56q14-8 12-24M16 56q-14-8-12-24" fill="none" stroke="#1fb6c9" stroke-width="7" stroke-linecap="round"/>' +
    pipBody +
    '<path d="M37 50q8-11 16 0M67 50q8-11 16 0" fill="none" stroke="#1a1f3d" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M44 62Q60 84 76 62Z" fill="#1a1f3d" stroke="#1a1f3d" stroke-width="3" stroke-linejoin="round"/>' +
    pipCheeks,
  wink:
    pipArm +
    pipBody +
    '<ellipse cx="45" cy="47" rx="7.5" ry="9.5" fill="#fff"/><circle cx="47" cy="49" r="4.2" fill="#1a1f3d"/>' +
    '<path d="M67 49q8-9 16 0" fill="none" stroke="#1a1f3d" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M47 66Q60 76 73 66" fill="none" stroke="#1a1f3d" stroke-width="4" stroke-linecap="round"/>' +
    pipCheeks,
  calm:
    pipBody +
    '<ellipse cx="45" cy="47" rx="7.5" ry="9.5" fill="#fff"/><ellipse cx="75" cy="47" rx="7.5" ry="9.5" fill="#fff"/>' +
    '<circle cx="47" cy="49" r="4.2" fill="#1a1f3d"/><circle cx="77" cy="49" r="4.2" fill="#1a1f3d"/>' +
    '<path d="M47 66Q60 76 73 66" fill="none" stroke="#1a1f3d" stroke-width="4" stroke-linecap="round"/>' +
    pipCheeks,
};
// purely decorative: the text next to Pip always says the same thing
const pip = (mood, width = 96) =>
  `<svg class="pip pip-${mood}" viewBox="-14 0 148 112" width="${width}" height="${Math.round((width * 112) / 148)}" aria-hidden="true">${pipMoods[mood]}</svg>`;

const icons = {
  speak:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0b7a53"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  again:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ff9f43"/><path d="M7.5 10.5a5 5 0 0 1 9-1.5M16.5 13.5a5 5 0 0 1-9 1.5M16.800 6v3.200h-3.200M7.200 18v-3.200h3.200" fill="none" stroke="#1a1f3d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor"/></svg>',
  badge:
    '<svg class="icon badge-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l18 7v12c0 11-7.500 19-18 23C13.500 41 6 33 6 22V10z" fill="#ffc83d"/><path d="M24 13l3.200 6.500 7.200 1-5.200 5 1.200 7.100L24 29.200l-6.400 3.400 1.200-7.100-5.200-5 7.200-1z" fill="#fff"/></svg>',
  close:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  next:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// Visit counter: the site code of a GoatCounter account (https://www.goatcounter.com), e.g. 'vocabulary'
// for vocabulary.goatcounter.com. Empty = no counting and no request to another server.
// GoatCounter sets no cookies. The visible number needs "Allow adding visitor counts on your website"
// to be switched on in the GoatCounter site settings.
const GOATCOUNTER = 'vocabulary';

// the trainer page has the footer on more than one screen: count and load only once
const visits = GOATCOUNTER
  ? `<br>
    <span class="visits" hidden></span>
    <script>
      if (!window.visitsLoaded) {
        window.visitsLoaded = true;
        const counter = document.createElement('script');
        counter.async = true;
        counter.dataset.goatcounter = 'https://${GOATCOUNTER}.goatcounter.com/count';
        counter.src = 'https://gc.zgo.at/count.js';
        document.head.appendChild(counter);
        fetch('https://${GOATCOUNTER}.goatcounter.com/counter/TOTAL.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (!d || !d.count) return;
            document.querySelectorAll('.visits').forEach((el) => {
              el.textContent = d.count + ' visits';
              el.hidden = false;
            });
          })
          .catch(() => {}); // counter unreachable or blocked: the line just stays hidden
      }
    </script>`
  : '';

const footer = `
  <footer>
    Vocabulary lists by Wolfgang Jungmayer (<a href="https://github.com/lemon3/vocabulary">lemon3/vocabulary</a>), MIT License.<br>
    German example sentences, worksheets and online trainer by Reinhold Degenfellner (<a href="https://github.com/reinsch82/vocabulary">reinsch82/vocabulary</a>).${visits}
  </footer>`;

// "more2-unit03" -> "MORE! 2"
const bookName = (file) => {
  const m = /^more(\d+)/.exec(file);
  return m ? `MORE! ${m[1]}` : 'MORE!';
};
// "MORE! 2" -> "Class 2": the books follow the school years
const className = (book) => book.replace(/^MORE! (\d+)$/, 'Class $1');
// radio cards for choosing the class; nothing to choose with a single book
const classSwitch = (books, name, label = true) =>
  books.length > 1
    ? `${label ? '<p class="classes-label" id="' + name + '-label">My class</p>' : ''}
    <div class="classes" role="radiogroup" aria-label="My class">
      ${books
        .map((b) => `<label><input type="radio" name="${name}" value="${b}" data-book><strong>${className(b)}</strong><span>${b}</span></label>`)
        .join('\n      ')}
    </div>`
    : '';

module.exports = { baseStyle, footer, nav, pip, icons, fontPatterns, bookName, className, classSwitch };

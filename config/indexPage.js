/* global module, require */
const fs = require('fs');
const path = require('path');
const { baseStyle, footer, nav, className } = require('./pageStyle');
const { trainerPage } = require('./trainerPage');
const { vocabPage } = require('./vocabPage');

const escape = (str) =>
  String(str).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const apps = [
  ['Amazing Flash Cards', 'https://apps.apple.com/at/app/amazing-flash-cards/id1511674871', 'iOS'],
  ['Wordim', 'https://apps.apple.com/us/app/wordim-personal-vocabulary/id1662281843', 'iOS'],
  ['Plain Flashcards', 'https://apps.apple.com/at/app/plain-flashcards/id971833934', 'iOS'],
  ['Smart Repetition', 'https://apps.apple.com/us/app/smart-repetition/id1556865655', 'iOS'],
  ['Simple Anki', 'https://apps.apple.com/us/app/simple-anki/id1625870857', 'iOS'],
  ['Smart Repetition / memorycard', 'https://play.google.com/store/apps/details?id=com.kuraeva.memorycard', 'Android'],
];

// worksheets and flashcard files, for parents and teachers
const parentsPage = (units, versions) => {
  const pdfs = versions.filter((v) => v.extension === 'pdf');
  const others = versions.filter((v) => v.extension !== 'pdf');
  const href = (version, file) => `${version.name}/${file}.${version.extension}`;

  const card = (file) => {
      const data = JSON.parse(fs.readFileSync(path.resolve('src', `${file}.json`), 'utf8'));
      // phrases ("Good idea.") are whole sentences; words from the word files have no example either
      const phrases = data.words.filter((w) => /[.!?]$/.test(w.en) && !/\b(sth|sb)\.$/.test(w.en)).length;
      return `
      <article class="card">
        <h2>${escape(data.name)}</h2>
        <p class="meta">${data.words.length - phrases} words · ${phrases} phrase${phrases === 1 ? '' : 's'}</p>
        <div class="pdfs">
          ${pdfs
            .map((v, i) => `<a class="btn small${i ? ' secondary' : ''}" href="${href(v, file)}" target="_blank" rel="noopener">${escape(v.label)}</a>`)
            .join('\n          ')}
        </div>
        <a class="btn small secondary practice" href="trainer.html?unit=${file}">Practice online</a>
        <a class="btn small secondary practice" href="vocabulary.html#${file}">Word list</a>
        <p class="apps-label">Flashcard apps</p>
        <ul class="apps">
          ${others
            .map((v) => `<li><a href="${href(v, file)}" download>${escape(v.label)}</a></li>`)
            .join('\n          ')}
        </ul>
      </article>`;
  };
  // one group of cards per book: "more2-unit03" -> "MORE! 2"
  const bookOf = (file) => `MORE! ${(/^more(\d+)/.exec(file) || [])[1] || ''}`.trim();
  const books = [...new Set(units.map(bookOf))];
  const cards = books
    .map(
      (book) => `
  <h2 class="book-title" id="${book.replace(/\W+/g, '-').toLowerCase()}">${escape(className(book))} · ${escape(book)}</h2>
  <div class="grid">
${units.filter((file) => bookOf(file) === book).map(card).join('\n')}
  </div>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MORE! Vocabulary – for parents</title>
<meta name="description" content="English - German vocabulary from the books MORE! 1, 2 and 3: printable worksheets and flashcard files for every unit.">
<style>
${baseStyle}
  main { max-width: 1080px; margin: 0 auto; padding: 32px 16px 64px; }
  header h1 { margin: 0 0 4px; font-size: 2rem; letter-spacing: -0.01em; }
  header p { margin: 0; color: var(--muted); }
  .book { margin-top: 12px; font-size: 0.875rem; color: var(--muted); }
  .grid {
    display: grid; gap: 16px; margin: 12px 0 40px;
    grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  }
  .card {
    background: var(--surface); border: 2px solid var(--border);
    border-radius: 20px; padding: 20px;
  }
  .book-title { margin: 32px 0 0; font-size: 1.5rem; scroll-margin-top: 16px; }
  .jump { display: flex; gap: 8px; flex-wrap: wrap; margin: 24px 0 0; }
  .card h2 { margin: 0; font-size: 1.25rem; }
  .meta { margin: 2px 0 16px; color: var(--muted); font-size: 0.875rem; }
  .pdfs { display: flex; gap: 8px; flex-wrap: wrap; }
  .pdfs .btn { flex: 1 1 auto; }
  .practice { margin-top: 8px; display: flex; }
  .hero-cta { margin-top: 20px; display: flex; gap: 8px; flex-wrap: wrap; }
  .apps-label {
    margin: 20px 0 6px; font-size: 0.75rem; text-transform: uppercase;
    letter-spacing: 0.06em; color: var(--muted);
  }
  .apps { list-style: none; margin: 0; padding: 0; font-size: 0.875rem; }
  .apps li + li { margin-top: 2px; }
  section h2 { font-size: 1.25rem; margin: 0 0 8px; }
  section ul { padding-left: 20px; }
  @media print { .apps, .apps-label, .practice, .hero-cta, .jump, section { display: none; } }
</style>
</head>
<body class="has-nav">
<main>
  <header>
    <h1>For parents and teachers</h1>
    <p>MORE! 1, 2 and 3 vocabulary, English – German, by unit: printable worksheets and files for flashcard apps.</p>
    <p class="book">Books: MORE! Workbook 1 (ISBN 978-3-7114-0001-7), MORE! Workbook 2 and MORE! Workbook 3 · Helbling Verlagsgesellschaft mbH</p>
    <div class="hero-cta">
      <a class="btn" href="trainer.html">Open the vocabulary trainer</a>
      <a class="btn secondary" href="vocabulary.html">Word list (all units)</a>
    </div>
  </header>

  <p class="jump">${books.map((b) => `<a class="btn small secondary" href="#${b.replace(/\W+/g, '-').toLowerCase()}">${escape(className(b))} · ${escape(b)}</a>`).join('\n    ')}</p>
${cards}

  <section>
    <h2>Worksheets</h2>
    <p>Each worksheet lists the German example sentences and phrases of a unit with space to write the English translation. The solutions sheet has the same layout, so answers are easy to check.</p>
  </section>

  <section>
    <h2>Flashcard apps</h2>
    <p>Download the file for your app and import it there:</p>
    <ul>
      ${apps.map(([name, url, os]) => `<li><a href="${url}">${escape(name)}</a> (${os})</li>`).join('\n      ')}
    </ul>
  </section>

${footer}
</main>
${nav('parents')}
</body>
</html>
`;
};

class IndexPagePlugin {
  constructor({ units, versions }) {
    this.units = units;
    this.versions = versions;
  }

  apply(compiler) {
    const { RawSource } = compiler.webpack.sources;
    compiler.hooks.thisCompilation.tap('IndexPagePlugin', (compilation) => {
      compilation.hooks.processAssets.tap(
        { name: 'IndexPagePlugin', stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL },
        () => {
          // index.html and trainer.html are the same app, opened on a different screen
          compilation.emitAsset('index.html', new RawSource(trainerPage(this.units, 'home')));
          compilation.emitAsset('trainer.html', new RawSource(trainerPage(this.units, 'setup')));
          compilation.emitAsset('parents.html', new RawSource(parentsPage(this.units, this.versions)));
          compilation.emitAsset('vocabulary.html', new RawSource(vocabPage(this.units)));
        },
      );
    });
  }
}

module.exports = { IndexPagePlugin };

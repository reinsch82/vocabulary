/* global module, require, __dirname */
const fs = require('fs');
const path = require('path');
const { baseStyle, footer, nav, pip, icons } = require('./pageStyle');

// the browser part (home, unit selection, practice round, summary)
const script = fs.readFileSync(path.resolve(__dirname, 'trainerApp.js'), 'utf8');

// "more2-unit03" -> "MORE! 2"
const bookName = (file) => {
  const m = /^more(\d+)/.exec(file);
  return m ? `MORE! ${m[1]}` : 'MORE!';
};

// "More! 1 - UNIT 1" -> "Unit 1"
const shortName = (name) => {
  const m = /(\d+)\s*$/.exec(name);
  return m ? `Unit ${m[1]}` : name;
};

const style = `
  main { max-width: 640px; margin: 0 auto; padding: 20px 16px 40px; }
  h1 { margin: 0; font-size: 1.75rem; }
  .top { min-height: 44px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .brand { font: 600 1.25rem var(--display); }
  .icon { width: 24px; height: 24px; flex: none; }
  .xp-chip {
    display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 16px;
    background: var(--sun); color: var(--ink); font: 600 1rem var(--display); white-space: nowrap;
  }
  .xp-chip .icon { width: 16px; height: 16px; }

  /* progress bars */
  .bar { display: flex; height: 14px; border-radius: 7px; background: var(--border); overflow: hidden; }
  .bar-mastered { background: var(--good); }
  .bar-learning { background: var(--accent-mid); }
  .bar.xp span { background: var(--sun); border-radius: 7px; }

  /* home */
  .hello { display: flex; align-items: center; gap: 12px; margin: 12px 0 16px; }
  .hello p { margin: 2px 0 0; }
  .pip { flex: none; }
  .pip-arm { transform-origin: 104px 62px; }
  .pip-wave .pip-arm { animation: wave 0.5s ease-in-out 2 alternate; }
  .continue {
    background: var(--accent); color: #fff; border-radius: 24px; padding: 20px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .continue-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .eyebrow { display: block; font-size: 0.9375rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #dde2ff; }
  #continue-units { font: 600 1.75rem/1.2 var(--display); }
  #continue-mode { padding: 5px 12px; border-radius: 16px; background: var(--accent-dark); font-size: 0.9375rem; font-weight: 700; text-align: center; }
  .continue .bar { background: var(--accent-dark); }
  .continue .bar-mastered { background: #fff; }
  #continue-info { font-size: 0.9375rem; margin-top: -6px; }
  .continue .btn { background: #fff; color: var(--accent-dark); box-shadow: 0 4px 0 #c9cff7; }
  .home-stack { display: flex; flex-direction: column; gap: 16px; }
  .ring-row { display: flex; align-items: center; gap: 16px; }
  .ring-row strong { display: block; font: 600 1.5rem/1.25 var(--display); }
  .week-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; font-weight: 700; font-size: 0.9375rem; }
  .divided { border-top: 2px solid var(--border); margin-top: 14px; padding-top: 12px; }
  #week { display: flex; gap: 6px; }
  .day {
    width: 28px; height: 28px; border-radius: 50%; border: 2px solid var(--border); color: var(--muted);
    display: flex; align-items: center; justify-content: center; font-size: 0.875rem; font-weight: 700;
  }
  .day.done { background: var(--accent); border-color: var(--accent); color: #fff; }
  .day.today { border-style: dashed; border-color: var(--accent-mid); color: var(--link); }
  .level-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px; }
  .idea {
    display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; cursor: pointer;
    font: inherit; color: inherit; padding: 14px 18px;
  }
  .idea-icon { width: 44px; height: 44px; border-radius: 14px; background: var(--warn-soft); color: var(--warn-text); display: flex; align-items: center; justify-content: center; flex: none; }
  .idea-icon svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .idea-body { flex: 1; display: flex; flex-direction: column; }
  .idea > .icon { color: var(--link); }
  .panel h2 { margin: 0 0 10px; font-size: 1.25rem; }
  #badge-list { display: flex; flex-wrap: wrap; gap: 8px 16px; }
  .badge { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 0.9375rem; }
  .badge-icon { width: 32px; height: 32px; }

  /* unit selection */
  .seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; margin: 12px 0 4px; border-radius: 16px; background: var(--accent-soft); }
  .seg.books { grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); margin-bottom: 8px; }
  .seg.books label { font: 600 1.0625rem var(--display); }
  .seg label { position: relative; min-height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 12px; font-size: 0.9375rem; font-weight: 700; cursor: pointer; text-align: center; }
  .seg input, .unit input, .switch input { position: absolute; opacity: 0; pointer-events: none; }
  .seg label:has(input:checked) { background: var(--surface); color: var(--link); box-shadow: 0 2px 0 var(--border); }
  .seg label:has(input:focus-visible), .unit:has(input:focus-visible), .switch:has(input:focus-visible) { outline: 3px solid var(--accent-mid); outline-offset: 2px; }
  .switch { position: relative; display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 48px; padding: 0 4px; cursor: pointer; }
  .switch-track { width: 52px; height: 32px; border-radius: 16px; background: var(--check); padding: 4px; flex: none; transition: background 0.15s; }
  .switch-track::after { content: ""; display: block; width: 24px; height: 24px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
  .switch input:checked + .switch-track { background: var(--accent); }
  .switch input:checked + .switch-track::after { transform: translateX(20px); }
  #units { display: grid; gap: 10px; margin-top: 8px; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); }
  .unit {
    position: relative; display: flex; gap: 12px; align-items: center; padding: 10px 14px; cursor: pointer;
    background: var(--surface); border: 2px solid var(--border); border-radius: 20px;
  }
  .unit:has(input:checked) { background: var(--accent-soft); border-color: var(--accent); }
  .unit-check { width: 28px; height: 28px; border-radius: 50%; border: 2px solid var(--check); flex: none; }
  .unit input:checked + .unit-check {
    border-color: var(--accent);
    background: var(--accent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.500' fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 18px no-repeat;
  }
  .unit-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .unit-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .unit-head strong { font: 600 1.25rem/1.2 var(--display); }
  .unit:has(input:checked) .bar { background: var(--surface); }
  .start {
    position: sticky; bottom: calc(74px + env(safe-area-inset-bottom)); z-index: 2;
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    margin: 16px -16px 0; padding: 12px 16px; background: var(--surface); border-top: 2px solid var(--border);
  }
  .start-text { display: flex; flex-direction: column; min-width: 0; }
  .start .btn { white-space: nowrap; }
  .settings { margin-top: 20px; }
  .note { margin: 16px 4px 0; }
  @media (min-width: 900px) {
    #setup { max-width: none; }
    .start { bottom: 0; margin: 16px 0 0; padding: 12px 18px; border: 2px solid var(--border); border-bottom: 0; border-radius: 20px 20px 0 0; }
  }

  /* practice round: no navigation, one thing per screen */
  body.in-round { padding: 0; }
  body.in-round .nav, body.in-round footer { display: none; }
  body.in-round main { padding: 12px 16px 0; }
  #session, #done { min-height: calc(100vh - 12px); min-height: calc(100dvh - 12px); display: flex; flex-direction: column; }
  .session-top { min-height: 44px; display: flex; align-items: center; gap: 12px; }
  .icon-btn { width: 44px; height: 44px; margin-left: -10px; border: 0; border-radius: 50%; background: none; color: var(--muted); cursor: pointer; display: flex; align-items: center; justify-content: center; flex: none; }
  .track { flex: 1; height: 14px; border-radius: 7px; background: var(--border); overflow: hidden; }
  #progress { height: 100%; border-radius: 7px; background: var(--accent); transition: width 0.3s ease-out; }
  #count { font: 600 1.0625rem var(--display); color: var(--muted); }
  .card {
    margin-top: 20px; padding: 28px 20px; text-align: center;
    background: var(--surface); border: 2px solid var(--border); border-radius: 24px; box-shadow: 0 6px 0 var(--border);
    display: flex; flex-direction: column; align-items: center; gap: 10px;
  }
  .card.enter { animation: card-in 0.25s ease-out; }
  .card-mode { font-size: 0.9375rem; font-weight: 700; color: var(--link); }
  .ask { margin: 0; font: 600 2.5rem/1.15 var(--display); white-space: pre-line; overflow-wrap: anywhere; }
  .ask.long { font-size: 1.625rem; line-height: 1.3; }
  .hint { margin: 0; color: var(--muted); font-style: italic; white-space: pre-line; }
  .speak {
    width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--accent-soft); color: var(--link);
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex: none; vertical-align: middle; margin-left: 8px;
  }
  .type-form { display: flex; flex-direction: column; margin-top: 24px; }
  .type-form label { font-size: 0.9375rem; font-weight: 700; color: var(--muted); }
  .type-wrap { position: relative; display: block; margin: 6px 0 16px; }
  .type {
    width: 100%; height: 60px; padding: 0 52px 0 18px; border-radius: 16px;
    border: 2px solid var(--accent); background: var(--surface); color: var(--text);
    font: inherit; font-size: 1.375rem; font-weight: 700; opacity: 1;
  }
  .type:focus { outline: 4px solid var(--accent-soft); }
  .type::placeholder { font-weight: 400; color: var(--muted); }
  .type.good { border-color: var(--good); }
  .type.warn { border-color: var(--warn); }
  .type-mark { position: absolute; right: 14px; top: 15px; }
  .type-mark .icon { width: 30px; height: 30px; display: block; }

  /* feedback: slides in from below, same shape for "correct" and "not quite" */
  .sheet {
    margin: auto -16px 0; padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
    border-radius: 28px 28px 0 0; display: flex; flex-direction: column; gap: 14px;
  }
  .sheet.bare { padding-top: 24px; }
  .sheet.plain { background: var(--accent-soft); }
  .sheet.good { background: var(--good-soft); }
  .sheet.warn { background: var(--warn-soft); }
  .sheet.enter { animation: sheet-in 0.4s cubic-bezier(0.2, 0.9, 0.3, 1); }
  #feedback { display: flex; flex-direction: column; gap: 14px; }
  #feedback:empty { display: none; }
  .verdict-row { display: flex; align-items: center; gap: 12px; }
  .sheet .pip { width: 84px; height: auto; }
  .sheet.good.enter .pip { animation: hop 0.45s ease-out 0.35s; }
  .verdict-text { flex: 1; }
  .verdict { margin: 0; font: 600 1.875rem/1.2 var(--display); }
  .verdict-sub { margin: 0; }
  .good .verdict { color: var(--good-text); }
  .warn .verdict, .warn .verdict-sub, .comfort { color: var(--warn-text); }
  .xp-chip.pop { animation: pop 0.35s ease-out 0.5s backwards; }
  .answer { background: var(--surface); border-radius: 16px; padding: 12px 10px 12px 16px; }
  .answer-main { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .answer-text { margin: 0; font-size: 1.375rem; font-weight: 700; white-space: pre-line; overflow-wrap: anywhere; }
  .answer-text mark { background: var(--sun); color: var(--ink); border-radius: 4px; padding: 0 2px; }
  .answer-hint { margin: 4px 0 0; color: var(--muted); font-style: italic; white-space: pre-line; }
  .answer-hint .speak { width: 36px; height: 36px; background: none; margin-left: 2px; }
  .comfort { margin: 0; }
  #actions { display: flex; gap: 12px; }
  #actions .btn { flex: 1; }
  #actions .btn.secondary { flex: 0 1 auto; }
  .keys { text-align: center; margin: 12px 0; }
  @media (hover: none) { .keys { display: none; } }
  @media (min-width: 672px) { .sheet { margin: auto 0 0; border-radius: 28px; } .sheet.bare { padding-left: 0; padding-right: 0; } }

  /* round summary */
  #done { align-items: stretch; text-align: center; padding-bottom: 24px; }
  .done-pip { margin-top: 32px; }
  .done-pip .pip { width: 150px; height: auto; }
  #done-cheer.hop .pip { animation: hop 0.5s ease-out 0.2s 2; }
  #done h1 { margin-top: 8px; font-size: 2rem; }
  #done-text { margin: 6px auto 0; max-width: 300px; }
  #done-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
  .tile { border-radius: 18px; padding: 12px 6px; display: flex; flex-direction: column; font-size: 0.9375rem; font-weight: 700; }
  .tile strong { font: 600 1.875rem/1.2 var(--display); }
  .tile.right { background: var(--good-soft); color: var(--good-text); }
  .tile.again { background: var(--warn-soft); color: var(--warn-text); }
  .tile.xp { background: var(--sun); color: var(--ink); }
  #done-badges { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
  .new-badge { display: flex; align-items: center; gap: 14px; text-align: left; padding: 14px 16px; border-radius: 20px; }
  .new-badge .badge-icon { width: 48px; height: 48px; animation: badge-in 0.8s cubic-bezier(0.3, 1.5, 0.5, 1) 0.6s backwards; }
  .new-badge div { display: flex; flex-direction: column; }
  #done-level { margin-top: 12px; padding: 14px 16px; border-radius: 20px; text-align: left; }
  .done-actions { margin-top: auto; padding-top: 24px; display: flex; flex-direction: column; gap: 12px; }
  .confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
  .confetti span { position: absolute; top: -12px; width: 12px; height: 6px; border-radius: 2px; opacity: 0; animation: fall 1.2s cubic-bezier(0.2, 0.7, 0.4, 1) forwards; }
  .confetti span.dot { width: 9px; height: 9px; border-radius: 50%; }

  @keyframes wave { from { transform: rotate(-14deg); } to { transform: rotate(0deg); } }
  @keyframes hop { 50% { transform: translateY(-14px); } }
  @keyframes pop { from { transform: translateY(12px) scale(0.6); opacity: 0; } }
  @keyframes card-in { from { transform: translateX(32px); opacity: 0; } }
  @keyframes sheet-in { from { transform: translateY(40px); opacity: 0; } }
  @keyframes badge-in { from { transform: scale(0.3) rotate(-30deg); } }
  @keyframes fall {
    0% { transform: translateY(0) rotate(0deg); opacity: 1; }
    80% { opacity: 1; }
    100% { transform: translateY(var(--fall)) rotate(var(--turn)); opacity: 0; }
  }
  /* animations are optional: system setting or the switch under "Settings" */
  .no-motion *, .no-motion *::after { animation: none !important; transition: none !important; }
  @media (prefers-reduced-motion: reduce) { *, *::after { animation: none !important; transition: none !important; } }
`;

// start: 'home' (index.html) or 'setup' (trainer.html, the unit selection)
const trainerPage = (units, start = 'setup') => {
  const data = units.map((file) => {
    const json = JSON.parse(fs.readFileSync(path.resolve('src', `${file}.json`), 'utf8'));
    return { id: file, name: json.name, short: shortName(json.name), book: bookName(file), words: json.words };
  });

  const books = [...new Set(data.map((u) => u.book))];
  // only shown when there is more than one book
  const bookSwitch =
    books.length > 1
      ? `<div class="seg books" role="radiogroup" aria-label="Book">
      ${books.map((b) => `<label><input type="radio" name="book" value="${b}">${b}</label>`).join('\n      ')}
    </div>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>MORE! Trainer</title>
<meta name="description" content="Practise the MORE! 1 and MORE! 2 vocabulary online with flashcards and spaced repetition.">
<style>
${baseStyle}${style}
</style>
</head>
<body class="has-nav" data-start="${start}">
<main>
  <section id="home" data-screen hidden>
    <div class="top">
      <span class="brand">MORE! Trainer</span>
      <span class="xp-chip" id="home-xp" hidden>${icons.star}<span id="home-xp-value"></span></span>
    </div>
    <div class="hello">
      ${pip('wave', 100)}
      <div>
        <h1 id="hello-title">Hello!</h1>
        <p id="hello-text"></p>
      </div>
    </div>
    <div class="home-stack">
      <div class="continue">
        <div class="continue-head">
          <div><span class="eyebrow" id="continue-eyebrow">Continue</span><span id="continue-units"></span></div>
          <span id="continue-mode"></span>
        </div>
        <div class="bar" id="continue-bar" aria-hidden="true"></div>
        <span id="continue-info"></span>
        <button class="btn" id="home-start" type="button">Start practising</button>
      </div>
      <div class="panel">
        <div class="ring-row">
          <svg viewBox="0 0 72 72" width="64" height="64" aria-hidden="true">
            <circle cx="36" cy="36" r="29" fill="none" style="stroke: var(--border)" stroke-width="9"/>
            <circle id="ring-value" cx="36" cy="36" r="29" fill="none" style="stroke: var(--good)" stroke-width="9" stroke-linecap="round" transform="rotate(-90 36 36)"/>
          </svg>
          <div><strong id="total-learned"></strong><span class="muted" id="total-words"></span></div>
        </div>
        <div class="week-row divided"><span>This week</span><div id="week" role="img"></div></div>
        <div class="divided" id="home-level" hidden></div>
      </div>
      <button class="panel idea" id="idea" type="button" hidden>
        <span class="idea-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a7 7 0 0 1 12.5-2.5M19 14a7 7 0 0 1-12.5 2.500M18 4v4h-4M6 20v-4h4"/></svg></span>
        <span class="idea-body"><strong>Today’s idea</strong><span class="muted" id="idea-text"></span></span>
        ${icons.next}
      </button>
      <div class="panel" id="badges" hidden>
        <h2>Your badges</h2>
        <div id="badge-list"></div>
      </div>
    </div>
${footer}
  </section>

  <section id="setup" data-screen hidden>
    <div class="top">
      <h1>Choose your units</h1>
      <span><button class="link" id="all" type="button">All</button><button class="link" id="none" type="button">None</button></span>
    </div>
    ${bookSwitch}
    <div class="seg" role="radiogroup" aria-label="What to practise">
      <label title="Words: Deutsch → English"><input type="radio" name="mode" value="de-en">DE → EN</label>
      <label title="Words: English → Deutsch"><input type="radio" name="mode" value="en-de">EN → DE</label>
      <label title="Sentences &amp; phrases: Deutsch → English"><input type="radio" name="mode" value="sent">Sentences</label>
    </div>
    <label class="switch"><span>Type the answer instead of flipping cards</span><input type="checkbox" id="typing"><span class="switch-track"></span></label>
    <div id="units"></div>
    <div class="start">
      <span class="start-text"><strong id="start-info"></strong><span class="muted" id="start-units"></span></span>
      <button class="btn" id="start" type="button">Start practising</button>
    </div>
    <div class="panel settings">
      <h2>Settings</h2>
      <label class="switch"><span>Animations</span><input type="checkbox" id="motion"><span class="switch-track"></span></label>
    </div>
    <p class="muted note">Cards you know come back after 1, 2, 4, 8 and 16 days; cards you don't know come back right away. Your progress is saved in this browser only.
      <button class="link" id="reset" type="button">Reset progress</button></p>
${footer}
  </section>

  <section id="session" data-screen hidden>
    <div class="session-top">
      <button class="icon-btn" id="quit" type="button" aria-label="End round" title="End round">${icons.close}</button>
      <div class="track" aria-hidden="true"><div id="progress"></div></div>
      <span id="count"></span>
    </div>
    <div id="card" class="card"></div>
    <div id="entry"></div>
    <div id="sheet" class="sheet bare">
      <div id="feedback" aria-live="polite"></div>
      <div id="actions"></div>
    </div>
    <p class="muted keys">Keyboard: Space shows the answer · 1 didn't know · 2 knew it · Enter next</p>
  </section>

  <section id="done" data-screen hidden>
    <div class="done-pip">
      <div id="done-cheer">${pip('cheer', 150)}</div>
      <div id="done-calm" hidden>${pip('calm', 150)}</div>
    </div>
    <h1 id="done-title"></h1>
    <p id="done-text"></p>
    <div id="done-tiles">
      <div class="tile right"><strong id="tile-right"></strong>first try</div>
      <div class="tile again"><strong id="tile-again"></strong>come back</div>
      <div class="tile xp"><strong id="tile-xp"></strong>XP</div>
    </div>
    <div id="done-badges" hidden></div>
    <div class="panel" id="done-level" hidden></div>
    <div class="done-actions">
      <button class="btn" id="again" type="button">Next round</button>
      <button class="btn" id="anyway" type="button">Practise anyway</button>
      <button class="btn secondary" id="back" type="button">Choose units</button>
      <button class="link" id="done-home" type="button">Home</button>
    </div>
  </section>
</main>
${nav(start)}
<template id="icon-speak">${icons.speak}</template>
<template id="icon-check">${icons.check}</template>
<template id="icon-again">${icons.again}</template>
<template id="icon-star">${icons.star}</template>
<template id="icon-badge">${icons.badge}</template>
<template id="pip-cheer">${pip('cheer', 84)}</template>
<template id="pip-wink">${pip('wink', 84)}</template>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>${script}</script>
</body>
</html>
`;
};

module.exports = { trainerPage };

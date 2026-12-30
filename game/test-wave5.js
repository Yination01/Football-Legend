// Wave 5 (December 2026): the owner's fix round, 20 points found on the phone and in a first look.
// Unlike the older suites this one RUNS the screens: engine.js, cloud.js, app.js and ml.js are loaded whole
// into a stand-in page (no browser, no dependency), a screen is drawn, its buttons are pressed and the result
// is read. A check here states what the player is promised, never one spelling of a label.
const fs = require('fs'), vm = require('vm');

let fails = [], pass = 0;
function check(name, cond, extra) { cond ? pass++ : fails.push(name + (extra ? ' :: ' + extra : '')); }

/* ============================== the stand-in page ==============================
   The page is the text that render() puts into #app. An element exists when that text holds its id,
   its class or its data attribute, so "is this screen still showing" answers as it does on a phone.
   Timers are queued, never run by the clock: tick() runs what is due, like the page settling. */
function makePage(opts) {
  opts = opts || {};
  const store = Object.assign({ flSettings: JSON.stringify({ seenIntro: true }) }, opts.storage);
  let html = '', timers = [], made = {}, toasts = [], onBody = [];
  const el = (extra) => { const e = Object.assign({ style: {}, dataset: {}, children: [], innerHTML: '', textContent: '', value: '', className: '', id: '',
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild: c => c, prepend() {}, append() {}, insertBefore: c => c, insertAdjacentHTML() {},
    removeChild() {}, remove() { onBody = onBody.filter(x => x !== e); made = {}; }, setAttribute() {}, getAttribute: () => null, addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [], focus() {}, click() {}, scrollIntoView() {}, play: () => Promise.resolve(), pause() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
    getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } }) }, extra); return e; };
  const app = el({}); Object.defineProperty(app, 'innerHTML', { get: () => html, set: v => { html = String(v); made = {}; } });
  // what a screen hangs on the body itself (a notice, the welcome sheet) is part of the page too
  const body = el({ appendChild(c) { if (c && c.className === 'toast') toasts.push(c.textContent); else if (c) { onBody.push(c); made = {}; } return c; } });
  const whole = () => html + onBody.map(c => '<div id="' + c.id + '" class="' + c.className + '" style="' + (c.style.cssText || '') + '">' + c.innerHTML + '</div>').join('');
  const attrs = tag => { const d = {}; tag.replace(/\sdata-([a-z0-9-]+)="([^"]*)"/g, (m, k, v) => { d[k.replace(/-(.)/g, (x, c) => c.toUpperCase())] = v; }); return d; };
  // where the inside of the element with this id starts and ends in the text of #app
  const inside = id => {
    const m = new RegExp('<([a-z0-9]+)\\b[^>]*\\sid="' + id + '"[^>]*>').exec(html); if (!m) return null;
    const re = new RegExp('<(/?)' + m[1] + '\\b[^>]*>', 'g'); re.lastIndex = m.index; let depth = 0, t;
    while ((t = re.exec(html))) { depth += t[1] ? -1 : 1; if (!depth) return [m.index + m[0].length, t.index]; }
    return null;
  };
  const find = sel => {
    if (sel === '#app') return [app];
    if (made[sel]) return made[sel];
    let re;
    if (/^#[\w-]+$/.test(sel)) re = new RegExp('<[a-z0-9]+\\b[^>]*\\sid="' + sel.slice(1) + '"[^>]*>', 'g');
    else if (/^\.[\w-]+$/.test(sel)) re = new RegExp('<[a-z0-9]+\\b[^>]*\\sclass="(?:[^"]*\\s)?' + sel.slice(1) + '(?:\\s[^"]*)?"[^>]*>', 'g');
    else if (/^\[data-[\w-]+\]$/.test(sel)) re = new RegExp('<[a-z0-9]+\\b[^>]*\\s' + sel.slice(1, -1) + '="[^"]*"[^>]*>', 'g');
    else return (made[sel] = []);
    return (made[sel] = (whole().match(re) || []).map(tag => {
      const own = onBody.find(c => c.id && tag.includes(' id="' + c.id + '"') && tag.startsWith('<div id="' + c.id + '"'));
      if (own) return own;
      const e = el({ dataset: attrs(tag), disabled: /\sdisabled(\s|>|=)/.test(tag), tag });
      // A screen that draws a window into a box (el.innerHTML = ...) changes the page's text at that box.
      // Elements found by id are kept (they carry the handlers a screen wired); lists by class or data are read anew.
      if (sel[0] === '#') Object.defineProperty(e, 'innerHTML', { get: () => { const r = inside(sel.slice(1)); return r ? html.slice(r[0], r[1]) : ''; },
        set: v => { const r = inside(sel.slice(1)); if (r) { html = html.slice(0, r[0]) + String(v) + html.slice(r[1]); for (const k of Object.keys(made)) if (k !== sel) delete made[k]; } } });
      return e;
    }));
  };
  const ctx = { console, Promise, Date, Math, JSON, AbortController, URLSearchParams, btoa, atob, escape, unescape,
    setTimeout: (fn, ms) => { timers.push({ fn, ms: ms || 0 }); return timers.length; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; },
      key: i => Object.keys(store)[i], get length() { return Object.keys(store).length; } },
    navigator: { userAgent: 'node', onLine: true, vibrate() {} }, history: { pushState() {}, replaceState() {} },
    location: { href: 'http://test/', search: '', hash: '', protocol: 'http:', host: 'test', pathname: '/', reload() {} },
    fetch: () => Promise.reject(new Error('no network in a test')), performance: { now: () => 0 }, alert() {}, confirm: () => true, prompt: () => null,
    Image: function () { return el(); }, Audio: function () { return el(); }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    addEventListener() {}, removeEventListener() {}, scrollTo() {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, scrollY: 0 };
  ctx.document = { hidden: false, title: '', visibilityState: 'visible', body, documentElement: el(), head: el(), fonts: { ready: Promise.resolve() },
    createElement: () => el(), createTextNode: () => el(), getElementById: id => find('#' + id)[0] || null,
    querySelector: s => find(s)[0] || null, querySelectorAll: s => find(s), addEventListener() {}, removeEventListener() {} };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; if (opts.supabase) ctx.supabase=opts.supabase; vm.createContext(ctx);
  for (const f of ['engine.js', 'cloud.js', 'app.js', 'ml.js']) {
    const src = fs.readFileSync(f, 'utf8').replace('"use strict";', '');
    vm.runInContext(opts.preserveLexical ? src : src.replace(/^(const|let) /gm, 'var '), ctx, { filename: f });
  }
  timers = []; // what the scripts queue while loading is the boot of the real page (index.html), not a screen
  const page = {
    ctx, run: code => vm.runInContext(code, ctx), html: whole, toasts, store,
    // run the timers that are due now (the wiring a screen does "next tick"); later ones wait for advance()
    tick() { page.advance(50); },
    advance(ms) { const due = timers.filter(t => t.ms <= ms); timers = timers.filter(t => t.ms > ms); due.forEach(t => t.fn()); },
    // let promises settle, then the timers they queued
    async settle(turns) { for (let i = 0; i < (turns || 3); i++) { await new Promise(r => setImmediate(r)); page.tick(); } },
    show(screen) { page.run('render(' + screen + ')'); page.tick(); return whole(); },
    has: sel => find(sel).length > 0,
    all: sel => find(sel),
    press(sel, i) { const e = find(sel)[i || 0]; if (!e || typeof e.onclick !== 'function' || e.disabled) return false; e.onclick({ target: e, currentTarget: e, preventDefault() {}, stopPropagation() {} }); page.tick(); return true; },
    // every id of a pressable control on the screen that is showing
    buttons: () => (whole().match(/<button\b[^>]*>/g) || []).map(t => ({ id: (t.match(/\sid="([^"]+)"/) || [])[1], disabled: /\sdisabled(\s|>|=)/.test(t), tag: t })),
    text: () => whole().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  };
  return page;
}

/* ============================== what style.css gives an element ==============================
   A small reading of the cascade, enough for class selectors, descendants and the width media rules.
   No browser: it answers "which value wins", which is what a layout rule that got overridden looks like. */
const CSS = fs.readFileSync('./style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
function cssRules(width) {
  const rules = []; let order = 0;
  const block = (text, on) => {
    const re = /([^{}]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g; let m;
    while ((m = re.exec(text))) {
      const head = m[1].trim();
      if (head.startsWith('@media')) {
        const max = /max-width:\s*(\d+)px/.exec(head), min = /min-width:\s*(\d+)px/.exec(head);
        block(m[2], on && (!max || width <= +max[1]) && (!min || width >= +min[1]) && !/prefers-|orientation|hover/.test(head));
      } else if (!head.startsWith('@') && on) {
        const decl = {}; m[2].split(';').forEach(d => { const i = d.indexOf(':'); if (i > 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).trim(); });
        head.split(',').forEach(sel => rules.push({ sel: sel.trim(), decl, order: order++ }));
      }
    }
  };
  block(CSS, true); return rules;
}
// chain: the element and its ancestors, outermost first, each { tag, cls: [..] }. Returns the winning declarations.
function styleOf(chain, width) {
  const hit = (part, el) => { if (/[:\[#*]/.test(part)) return false; const tag = (part.match(/^[a-z][a-z0-9]*/) || [''])[0]; const cls = (part.match(/\.[\w-]+/g) || []).map(c => c.slice(1)); return (!tag || tag === el.tag) && cls.every(c => el.cls.includes(c)); };
  const out = {}, from = {};
  for (const r of cssRules(width || 390)) {
    const parts = r.sel.replace(/\s*>\s*/g, ' ').split(/\s+/); let i = chain.length - 1;
    if (!hit(parts[parts.length - 1], chain[i])) continue;
    let ok = true; for (let k = parts.length - 2; k >= 0 && ok; k--) { i--; while (i >= 0 && !hit(parts[k], chain[i])) i--; if (i < 0) ok = false; }
    if (!ok) continue;
    const spec = parts.reduce((n, p2) => n + (p2.match(/\.[\w-]+/g) || []).length * 100 + (/^[a-z]/.test(p2) ? 1 : 0), 0);
    for (const k of Object.keys(r.decl)) { const imp = /!important/.test(r.decl[k]) ? 1e6 : 0, w = imp + spec * 1e4 + r.order; if (!(k in from) || w >= from[k]) { from[k] = w; out[k] = r.decl[k].replace(/\s*!important/, ''); } }
  }
  return out;
}
const el = (tag, ...cls) => ({ tag, cls });

// the whole element that starts at html[i] (a <div ...>), by counting the divs that open and close inside it
function divAt(html, i) { let depth = 0; const re = /<(\/?)div\b[^>]*>/g; re.lastIndex = i; let m; while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (!depth) return html.slice(i, re.lastIndex); } return html.slice(i); }
function divsOf(html, cls) { const out = []; const re = new RegExp('<div class="(?:[^"]*\\s)?' + cls + '(?:\\s[^"]*)?"[^>]*>', 'g'); let m; while ((m = re.exec(html))) out.push(divAt(html, m.index)); return out; }
const words = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// the tables of a screen: each one a list of rows, each row a list of cell texts (rows[0] is the header)
function tablesOf(html) { return (html.match(/<table\b[\s\S]*?<\/table>/g) || []).map(t => (t.match(/<tr\b[\s\S]*?<\/tr>/g) || []).map(r => Object.assign((r.match(/<t[hd]\b[\s\S]*?<\/t[hd]>/g) || []).map(words), { html: r }))); }

// A stand-in for one read of the server. It counts, and it stops answering after 25 asks: a screen that asks in a
// loop would otherwise spin for ever inside this process (in a browser it is the phone that spins).
function reader(answer) {
  const r = (...a) => { r.asks++; return r.asks > 25 ? new Promise(() => {}) : r.answer(...a); };
  r.asks = 0; r.answer = answer; return r;
}

/* ============================== the web game and the phone app run the same bytes ==============================
   index.html loads stamped copies (app.<stamp>.js) so a browser never serves an old file; the Android build takes
   the plain files. A fix that is in one and not in the other is a fix half shipped. scripts/sync-assets.js makes the
   copies; nothing checked that it had been run. */
{
  const stamped = fs.readdirSync('.').filter(f => /^(app|engine|ml|cloud|style)\.\d+\.(js|css)$/.test(f));
  const stamps = [...new Set(stamped.map(f => f.split('.')[1]))];
  check('twins: exactly one stamped set of the five sources is in game/', stamps.length === 1 && stamped.length === 5, stamps.join(', ') + ' (' + stamped.length + ' files)');
  for (const page of ['index.html', 'play.html'].filter(f => fs.existsSync(f))) {
    const used = [...new Set((fs.readFileSync(page, 'utf8').match(/\b(?:app|engine|ml|cloud|style)\.(\d+)\.(?:js|css)/g) || []).map(f => f.split('.')[1]))];
    check('twins: ' + page + ' loads that one set and no other', used.length === 1 && used[0] === stamps[0], 'loads ' + used.join(', '));
  }
  for (const f of stamped) {
    const plain = f.replace(/\.\d+\./, '.');
    check('twins: ' + f + ' is byte for byte ' + plain, fs.readFileSync(f).equals(fs.readFileSync(plain)));
  }
}

(async () => {
  /* ============================== 2. Ghost PvP must not spin ==============================
     Found 9 Dec 2026: when the list of clubs could not be read (server asleep, phone offline, any error)
     the screen asked again the moment the answer came, for ever: 432 requests in 5 seconds, the screen
     redrawn 88 times a second, invisible, and Main Menu could not be pressed. */
  for (const [why, answer] of [['the server gives an error', () => Promise.resolve(null)], ['the answer is not a list', () => Promise.resolve({ message: 'nope' })]]) {
    const p = makePage(), ask = reader(answer);
    p.run('Cloud.enabled = () => true'); p.ctx.Cloud.fetchGhosts = ask;
    p.show('ghostScreen'); const loading = p.text();
    await p.settle(6);
    check('#2 Ghost PvP asks once, not for ever, when ' + why, ask.asks === 1, ask.asks + ' requests');
    check('#2 after a failed read the screen stops saying it is still loading (' + why + ')', p.text() !== loading);
    check('#2 the way out is still on the screen and wired (' + why + ')', p.has('#ghback') && p.has('#ghref') && typeof p.all('#ghback')[0].onclick === 'function');
    const before = ask.asks; p.press('#ghref'); await p.settle(4);
    check('#2 Refresh asks again, once (' + why + ')', ask.asks === before + 1, (ask.asks - before) + ' requests');
    // leaving and coming back is a new visit: it may ask once more, never in a loop
    p.show('menuScreen'); const b2 = ask.asks; p.show('ghostScreen'); await p.settle(6);
    check('#2 coming back to the screen tries again by itself, once (' + why + ')', ask.asks === b2 + 1, (ask.asks - b2) + ' requests');
  }
  {
    const club = { player_id: 'x1', club: 'Test Town', name: 'A Manager', str: 70, mentality: 'balanced', style: 'possession', season: 2, trophies: 1 };
    const p = makePage(), ask = reader(() => Promise.resolve([club]));
    p.run('Cloud.enabled = () => true'); p.ctx.Cloud.fetchGhosts = ask;
    p.show('ghostScreen'); await p.settle(4);
    check('#2 a list that arrives is shown with a control for each club', ask.asks === 1 && p.all('[data-gh]').length === 1);
    p.show('menuScreen'); p.show('ghostScreen'); await p.settle(4);
    check('#2 a fresh list is not asked for again on every visit', ask.asks === 1, ask.asks + ' requests');
    // the list is old and the next read fails: the clubs already shown stay, they are still playable
    p.run('FL_GHOST_AT = 1'); ask.answer = () => Promise.resolve(null);
    p.show('menuScreen'); p.show('ghostScreen'); await p.settle(4);
    check('#2 a failed refresh keeps the clubs that were already shown', ask.asks === 2 && p.all('[data-gh]').length === 1, ask.asks + ' requests, ' + p.all('[data-gh]').length + ' clubs');
  }
  {
    let release; const p = makePage(), ask = reader(() => new Promise(r => { release = r; }));
    p.run('Cloud.enabled = () => true'); p.ctx.Cloud.fetchGhosts = ask;
    p.show('ghostScreen'); p.show('ghostScreen'); p.press('#ghref'); p.press('#ghref');
    check('#2 a slow answer is waited for, not asked for again on a redraw or on Refresh', ask.asks === 1, ask.asks + ' requests');
    release([]); await p.settle(4);
    const emptyText = p.text();
    p.show('menuScreen'); p.show('ghostScreen'); await p.settle(4);
    check('#2 an empty list is an answer, not a failure: it is not asked for again on the next visit', ask.asks === 1, ask.asks + ' requests');
    const f = makePage(); f.run('Cloud.enabled = () => true'); f.ctx.Cloud.fetchGhosts = reader(() => Promise.resolve(null)); f.show('ghostScreen'); await f.settle(4);
    check('#2 "no clubs yet" does not look the same as "could not reach the clubs"', emptyText !== f.text());
  }

  {
    const swallowed = () => {}; process.on('unhandledRejection', swallowed);
    const p=makePage(); p.run('Cloud.enabled = () => true');
    p.ctx.Cloud.fetchGhosts=reader(()=>Promise.reject(new Error('scout failed')));
    try {
      p.show('ghostScreen'); await p.settle(5);
      check('an unexpected Ghost read rejection releases the loading state', p.run('FL_GHOST_BUSY === false') && /could not reach/i.test(p.text()));
      check('an unexpected Ghost read rejection leaves navigation usable', p.has('#ghback') && typeof p.all('#ghback')[0].onclick === 'function');
    } finally { process.removeListener('unhandledRejection', swallowed); }
  }

  /* ---- a read that never answers (a stalled mobile connection) must end as a failure, or "loading" stays for ever ---- */
  {
    const p = makePage(); p.ctx.supabase = {}; // the cloud counts as configured once the vendor library is there
    p.ctx.fetch = (url, o) => new Promise((res, rej) => { if (o && o.signal) o.signal.addEventListener('abort', () => rej(new Error('given up'))); });
    const reads = { events: () => p.ctx.Cloud.fetchEvents(), broadcasts: () => p.ctx.Cloud.fetchBroadcasts(), 'current notice': () => p.ctx.Cloud.fetchBroadcast(), ghosts: () => p.ctx.Cloud.fetchGhosts(), 'the legends board': () => p.ctx.Cloud.fetchLeaderboard('bal'),
      'a closed season': () => p.ctx.Cloud.fetchSeasonBoard('bal', '2026-09'), 'the list of seasons': () => p.ctx.Cloud.fetchSeasons() };
    for (const name of Object.keys(reads)) {
      let state = 'waiting'; reads[name]().then(v => { state = v == null || (Array.isArray(v) && !v.length) ? 'failed' : 'answered'; });
      p.advance(5000); await new Promise(r => setImmediate(r));
      const early = state;
      p.advance(15000); await new Promise(r => setImmediate(r));
      check('#3 a read of ' + name + ' that never answers is given up within 15 seconds, and not within 5', early === 'waiting' && state === 'failed', 'after 5 s: ' + early + ', after 15 s: ' + state);
    }
  }

  /* ============================== 3. Rankings must not load for ever ==============================
     Found 9 Dec 2026: a read that failed left "Loading global rankings" on the screen with no way to try again. */
  {
    const p = makePage(), ask = reader(() => Promise.resolve(null));
    p.run('Cloud.enabled = () => true'); p.ctx.Cloud.fetchLeaderboard = ask; p.ctx.Cloud.fetchSeasons = () => Promise.resolve([]);
    p.show('leaderboardScreen'); const loading = p.text();
    await p.settle(6);
    check('#3 Rankings stops saying it is loading when the read failed', p.text() !== loading);
    check('#3 Rankings does not hammer the server after a failure', ask.asks === 2, ask.asks + ' requests (one for each board)');
    const again = (p.buttons().filter(b => b.id && !['lbbal', 'lbml', 'lbback'].includes(b.id))[0] || {}).id;
    check('#3 a failed Rankings offers a control to try again', !!again && typeof (p.all('#' + again)[0] || {}).onclick === 'function');
    ask.answer = () => Promise.resolve([{ player_id: 'x', name: 'A', pname: 'Someone', pos: 'ST', rep: 5, level: 2, goals: 1, apps: 1, season: 1, rank: 1 }]);
    const before = ask.asks; if (again) p.press('#' + again); await p.settle(6);
    check('#3 trying again reads the boards again and shows them', ask.asks === before + 2 && /Someone/.test(p.text()), (ask.asks - before) + ' requests');
    check('#3 with the boards on the screen the try-again control is gone', !!again && !p.has('#' + again));
    // one board read, the other not: the one that came is shown, the other says so
    const p2 = makePage(); p2.run('Cloud.enabled = () => true'); p2.ctx.Cloud.fetchSeasons = () => Promise.resolve([]);
    p2.ctx.Cloud.fetchLeaderboard = reader(mode => Promise.resolve(mode === 'bal' ? [{ player_id: 'x', name: 'A', pname: 'Someone', pos: 'ST', rank: 1 }] : null));
    p2.show('leaderboardScreen'); await p2.settle(6);
    const balText = p2.text(); p2.press('#lbml'); await p2.settle(4);
    check('#3 one failed board does not make the screen ask again and again', p2.ctx.Cloud.fetchLeaderboard.asks === 2, p2.ctx.Cloud.fetchLeaderboard.asks + ' requests');
    check('#3 one board can fail while the other shows', /Someone/.test(balText) && !/Someone/.test(p2.text()) && p2.text() !== loading && p2.buttons().some(b => b.id && !['lbbal', 'lbml', 'lbback'].includes(b.id)));
  }
  {
    const p = makePage(), board = reader(() => Promise.resolve(null));
    p.run('Cloud.enabled = () => true');
    p.ctx.Cloud.fetchLeaderboard = reader(() => Promise.resolve([])); p.ctx.Cloud.fetchSeasons = () => Promise.resolve([{ id: '2026-09', label: 'Sep', closed: true }]);
    p.ctx.Cloud.fetchSeasonBoard = board;
    p.show('leaderboardScreen'); await p.settle(4);
    p.press('[data-lbs]', 1); await p.settle(6);
    check('#3 a closed season that cannot be read is asked for once', board.asks === 1, board.asks + ' requests');
    const failedText = p.text();
    board.answer = () => Promise.resolve({ rows: [] });
    p.press('[data-lbs]', 0); await p.settle(4); p.press('[data-lbs]', 1); await p.settle(6);
    check('#3 "this season could not be read" does not look the same as "nobody is ranked in it"', failedText !== p.text());
  }

  /* ============================== 4. nothing in the shop hands out coins ==============================
     Found 9 Dec 2026: the three priced packs ($0.99, $4.99, $12.99) paid out at once and without limit, with no
     payment behind them: five presses took a new career from 10 to 3,260 Legend Coins. The owner (9 Dec): take
     the price buttons out until real payment exists, and mark what is shown but not open as coming soon. */
  {
    const career = () => { const p = makePage(); p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()'); return p; };
    const p = career(); p.show('shopScreen');
    const ids = p.buttons().filter(b => b.id && !b.disabled).map(b => b.id);
    check('#4 the shop is on the screen with things to buy', ids.length >= 8, ids.length + ' buttons');
    const gains = [];
    for (const id of ids) {
      for (const purse of [{ gp: 0, nl: 0 }, { gp: 5000, nl: 500 }]) { // broke, and rich enough to buy anything
        const q = career(); q.run('S.gp = ' + purse.gp + '; S.nl = ' + purse.nl); q.show('shopScreen');
        for (let i = 0; i < 3; i++) q.press('#' + id);
        const after = q.run('({ gp: S.gp, nl: S.nl })');
        if (after.gp > purse.gp || after.nl > purse.nl) gains.push(id + ' (' + purse.nl + ' to ' + after.nl + ' LC, ' + purse.gp + ' to ' + after.gp + ' GP)');
      }
    }
    check('#4 no button in the shop raises Legend Coins or GP', gains.length === 0, gains.join('; '));
    // the packs stay on the page as a plan: named, sized, marked as not open, and with nothing to press
    const html = p.html(), at = html.search(/<h2>[^<]*Get Legend Coins/), panel = at < 0 ? '' : html.slice(at, html.indexOf('</div>\n    <div class="panel">', at));
    const rows = panel.split('<div class="trainrow">').slice(1);
    check('#4 the coin packs are still listed', rows.length === 3, rows.length + ' rows');
    check('#4 no coin pack has anything to press', rows.length === 3 && rows.every(r => !/<button|onclick|cursor:\s*pointer/.test(r)));
    check('#4 every coin pack carries the not-open-yet mark', rows.length === 3 && rows.every(r => /class="badge soon"/.test(r)));
    check('#4 the shop shows no price in money while nothing can be paid', !/[$\u20a6\u20ac\u00a3]\s?\d/.test(panel), (panel.match(/[$\u20a6\u20ac\u00a3]\s?\d+(\.\d+)?/g) || []).join(' '));
    check('#4 the mark is styled (it must not look like a gold OWNED badge)', /\.badge\.soon\s*\{[^}]*(background|border)[^}]*\}/.test(fs.readFileSync('./style.css', 'utf8')));
    const hudCss = fs.readFileSync('./style.css', 'utf8');
    check('stability: the match score uses tabular numerals', /\.scorehud \.score\s*\{[^}]*font-variant-numeric:\s*tabular-nums/.test(hudCss));
    check('stability: the match clock uses tabular numerals and a fixed ch width', /\.scorehud \.clock\s*\{[^}]*font-variant-numeric:\s*tabular-nums[^}]*min-width:\s*\d+ch/.test(hudCss));
    // a save that already took free coins keeps them: nothing is taken away from a player (CLAUDE.md, losses never deduct)
    const rich = career(); rich.run('S.nl = 3260; save()'); rich.show('shopScreen');
    check('#4 coins a save already holds are left alone', rich.run('S.nl') === 3260 && rich.run('JSON.parse(localStorage.getItem(SAVE_KEY)).nl') === 3260);
  }

  /* ============================== 5. the speed buttons share one line ==============================
     Found 9 Dec 2026: under a career match and a club match the five buttons stood one under the other, each as
     wide as the screen, 294 px of buttons. The row may wrap (.hudbar) and a .btn is 100% wide unless told otherwise. */
  {
    const rowsIn = (src, re) => (src.match(re) || []);
    const appSrc = fs.readFileSync('./app.js', 'utf8'), mlSrc = fs.readFileSync('./ml.js', 'utf8');
    const rowClasses = [...new Set(rowsIn(appSrc + mlSrc, /<div class="speedrow[^"]*">/g).map(t => t.slice(12, -2)))];
    check('#5 the match screens have their speed rows', rowClasses.length >= 1 && rowClasses.includes('speedrow hudbar'), rowClasses.join(' | '));
    for (const cls of rowClasses) for (const w of [320, 360, 390, 430]) {
      const row = el('div', ...cls.split(' ')), btn = el('button', 'btn', 'secondary');
      const r = styleOf([row], w), b = styleOf([row, btn], w);
      const basis = (b['flex-basis'] || (b.flex ? (b.flex.split(/\s+/)[2] || '0') : 'auto'));
      const full = (basis === 'auto' && (b.width || 'auto') === '100%') || basis === '100%';
      check('#5 "' + cls + '" at ' + w + ' px: the buttons are not each a full line', r.display === 'flex' && !(r['flex-wrap'] === 'wrap' && full),
        'row: ' + r.display + ' ' + (r['flex-wrap'] || 'nowrap') + '; button: width ' + (b.width || 'auto') + ', flex ' + (b.flex || 'none'));
    }
  }

  /* ============================== 6. the club scoreboard reads as a scoreboard ==============================
     Found 9 Dec 2026: "CLA0 - 0LEG". The line had a class that style.css never mentioned, so the two short names
     and the score ran together, and the minute sat under it in the smallest badge of the game. */
  {
    const src = fs.readFileSync('./ml.js', 'utf8') + fs.readFileSync('./app.js', 'utf8');
    const lines = src.match(/<div class="scoreline">[^\n]*/g) || [];
    // the club match, the division match, the event match and Friend Match all draw it the same way
    check('#6 every watched match has a score line of name, score, name', lines.length === 4 && lines.every(l => /<span>[^<]+<\/span><b id="\w+">[^<]+<\/b><span>[^<]+<\/span>/.test(l)), lines.length + ' lines');
    for (const w of [360, 390]) {
      const line = styleOf([el('div', 'panel'), el('div', 'scoreline')], w), score = styleOf([el('div', 'scoreline'), el('b')], w), name = styleOf([el('div', 'scoreline'), el('span')], w);
      const room = line.display === 'flex' ? parseFloat(line.gap || line['column-gap'] || 0) : Math.max(parseFloat(score['margin-left'] || score['margin-inline'] || 0), parseFloat(score.padding || 0));
      check('#6 at ' + w + ' px the names stand clear of the score', room >= 8, 'room between a name and the score: ' + room + ' px (display ' + (line.display || 'inline') + ')');
      check('#6 at ' + w + ' px the score is the largest thing on its line', parseFloat(score['font-size'] || 1) > parseFloat(name['font-size'] || 1), 'score ' + (score['font-size'] || 'inherit') + ', name ' + (name['font-size'] || 'inherit'));
      check('#6 at ' + w + ' px a goal does not shift the line (digits of one width)', /tabular-nums/.test(score['font-variant-numeric'] || ''));
    }
    // the minute: readable, and steady as it counts
    const clocks = (src.match(/<span class="badge" id="(\w+clock)">/g) || []).map(t => /id="(\w+)"/.exec(t)[1]);
    check('#6 each of those matches has its minute under the score', clocks.length === 4, clocks.join(', '));
    for (const id of clocks) {
      const rule = new RegExp('#' + id + '\\b[^{]*\\{([^}]*)\\}').exec(CSS);
      const size = rule && /font-size:\s*([\d.]+)rem/.exec(rule[1]);
      check('#6 the minute (#' + id + ') is at least as large as body text and keeps its width', !!size && +size[1] >= 0.85 && /tabular-nums/.test(rule[1]), rule ? rule[1].trim() : 'no rule');
    }
  }

  /* ============================== 7. the rewards after a match keep to their columns ==============================
     Found 9 Dec 2026: on a level up the last label grew to "XP (LEVEL UP! +2 SP)" and ran into its neighbour:
     "LEGEND COINSXP (LEVEL UP! +2 SP)". A label under a number is a word or two; news gets a line of its own. */
  {
    const after = levelUp => {
      const p = makePage(); p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.xp = ' + (levelUp ? 95 : 0) + '; save()');
      p.run('render(() => finishMatch(myNextFixture(), { gH: 1, gA: 1, rating: 5.0, pGoals: 0, pAssists: 0, pShots: 1, pSaves: 0, pTackles: 2, motm: false, motmScore: 0.2, staminaEnd: 61, minute: 90 }, { home: 40, draw: 30, away: 30 }) || document.querySelector("#app").innerHTML)');
      return { html: p.html(), level: p.run('S.level'), sp: p.run('S.sp') };
    };
    const plain = after(false), up = after(true);
    check('#7 the stand-in match gives a level up when the XP is there, and none when it is not', up.level === plain.level + 1 && up.sp === plain.sp + 2, 'levels ' + plain.level + ' and ' + up.level);
    const labels = h => divsOf(h, 'rewardrow').map(r => (r.match(/<span>[^<]*<\/span>/g) || []).map(words));
    const lp = labels(plain.html), lu = labels(up.html);
    check('#7 the result screen shows its two rows of numbers', lp.length === 2 && lp[1].length === 4, JSON.stringify(lp));
    const long = [].concat(...lu, ...lp).filter(t => t.length > 13);
    check('#7 every label under a number is short enough for its column', long.length === 0, long.join(' | '));
    check('#7 a level up does not rewrite a label', JSON.stringify(lu) === JSON.stringify(lp), JSON.stringify(lu[1]));
    const outside = h => words(divsOf(h, 'rewardrow').reduce((t, r) => t.replace(r, ''), h));
    const plus2 = t => (t.match(/\+\s?2\b/g) || []).length; // the 2 skill points of the level
    check('#7 a level up is told on the result screen, outside the row of numbers, with what it brought', plus2(outside(up.html)) === plus2(outside(plain.html)) + 1, plus2(outside(plain.html)) + ' and ' + plus2(outside(up.html)) + ' mentions of +2');
    check('#7 without a level up the screen does not claim one', divsOf(up.html, 'cardevent').length === divsOf(plain.html, 'cardevent').length + 1, divsOf(plain.html, 'cardevent').length + ' and ' + divsOf(up.html, 'cardevent').length + ' highlighted lines');
    for (const w of [360, 390]) {
      const col = styleOf([el('div', 'rewardrow'), el('div')], w);
      const basis = col['flex-basis'] || (col.flex ? (col.flex.split(/\s+/)[2] || '0') : 'auto');
      check('#7 at ' + w + ' px the columns are equal shares and a label may wrap inside its own', parseFloat(basis) === 0 && col['min-width'] === '0', 'flex ' + (col.flex || 'none') + ', min-width ' + (col['min-width'] || 'auto'));
    }
  }

  /* ============================== 8. the coins never sit on the name of the game ==============================
     Found 9 Dec 2026: at the top of every career and club screen the two coin chips slid over "FOOTBALL LEGEND":
     by 16 px on a new career at 390 px, by 47 px at 12,530 GP, and on 360, 412 and 430 px screens once the
     numbers grew. The name could not shrink and the chips could not wrap, so the chips went over the name. */
  {
    const p = makePage(); p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.gp = 1253000; S.nl = 3260; save()');
    const bars = [];
    for (const scr of ['homeScreen', 'shopScreen', 'skillsScreen']) { p.show(scr); bars.push(...divsOf(p.html(), 'topbar').map(b => [scr, b])); }
    p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    bars.push(...divsOf(p.html(), 'topbar').map(b => ['the club home', b]));
    const withCoins = bars.filter(([, b]) => /class="wallet"/.test(b));
    check('#8 the career, the skills and the club screens carry the coins in their top bar', withCoins.length === 4, withCoins.map(([n]) => n).join(', '));
    for (const [name, bar] of withCoins) {
      const logo = (/<div class="(logo[^"]*)">/.exec(bar) || [])[1] || '';
      for (const w of [360, 390]) {
        const chain = [el('div', 'topbar'), el('div', ...logo.split(' '))];
        const word = styleOf(chain.concat(el('span', 'brand1')), w), lg = styleOf(chain, w), wallet = styleOf([el('div', 'topbar'), el('div', 'wallet')], w);
        check('#8 ' + name + ' at ' + w + ' px: next to the coins the name stands on two lines, one word wide', word.display === 'block', 'a word of the name is ' + (word.display || 'inline'));
        check('#8 ' + name + ' at ' + w + ' px: the coins keep their room; if anything gives way it is the name, and it is cut, not covered',
          /^0\b/.test(wallet['flex-shrink'] || (wallet.flex || '').split(/\s+/)[1] || '1') && (lg['flex-shrink'] || '1') !== '0' && lg['min-width'] === '0' && lg.overflow === 'hidden',
          'coins shrink ' + (wallet['flex-shrink'] || '1') + '; name shrink ' + (lg['flex-shrink'] || '1') + ', min-width ' + (lg['min-width'] || 'auto') + ', overflow ' + (lg.overflow || 'visible'));
      }
    }
    // a top bar without coins keeps its name on one line (Rankings, Ghost PvP, Settings and the rest)
    p.show('leaderboardScreen'); const plain = divsOf(p.html(), 'topbar')[0] || '';
    check('#8 a top bar without coins keeps its one-line name', !/class="wallet"/.test(plain) && styleOf([el('div', 'topbar'), el('div', ...((/<div class="(logo[^"]*)">/.exec(plain) || [])[1] || 'logo').split(' ')), el('span', 'brand1')], 390).display !== 'block');
  }

  /* ============================== 9. the club's league table is a table ==============================
     Found 9 Dec 2026: each club was one line of name, an INFO button and "0 pts · 0-0", which wrapped; played, won,
     drawn and lost were not shown at all. The career table next door had them. */
  {
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    // a made-up run for my club with six numbers that all differ: played 6, won 3, drawn 2, lost 1, +4, 11 points
    p.run('M.results = []; const me = M.clubIdx, o = [0,1,2,3,4,5,6].filter(i => i !== me); [[2,0],[1,0],[3,1],[1,1],[2,2],[0,1]].forEach((sc, k) => M.results.push({ home: me, away: o[k], gH: sc[0], gA: sc[1] }))');
    const me = p.run('(() => { const t = E.computeTable(M.world.clubs, M.results).find(r => r.i === M.clubIdx); return { name: M.world.clubs[M.clubIdx].name, nums: [t.P, t.W, t.D, t.L, t.GF - t.GA, t.Pts], n: M.world.clubs.length }; })()');
    check('#9 the stand-in season gives my club six different numbers', new Set(me.nums).size === 6, me.nums.join(' '));
    p.show('mlTableScreen');
    const tb = tablesOf(p.html())[0] || [];
    check('#9 the league is drawn as a table: one header and one row for each club', tb.length === me.n + 1, tb.length + ' rows for ' + me.n + ' clubs');
    const mine = tb.find(r => r.some(c => c.includes(me.name))) || [];
    const nameAt = mine.findIndex(c => c.includes(me.name)); // the numbers of a row stand after the name (the rank stands before it)
    const cellOf = n => mine.findIndex((c, i) => i > nameAt && +c.replace(/^\+/, '') === n && /^[+-]?\d+$/.test(c));
    const at = me.nums.map(cellOf);
    check('#9 played, won, drawn, lost, goal difference and points each have a cell of their own', at.every(i => i >= 0) && new Set(at).size === 6, 'my row: ' + mine.join(' | '));
    check('#9 they stand in the order of a league table and the points come last', at.every((i, k) => k === 0 || i > at[k - 1]), at.join(','));
    check('#9 every column has a heading', tb.length > 0 && tb[0].length === mine.length && at.every(i => i >= 0 && tb[0][i].length > 0), (tb[0] || []).join(' | '));
    check('#9 the numbers are the engine\'s for every club', p.run('E.computeTable(M.world.clubs, M.results).map(r => [M.world.clubs[r.i].name, r.P, r.W, r.D, r.L, r.GF - r.GA, r.Pts])').every((r, k) => { const row = tb[k + 1] || []; const nums = row.filter(c => /^[+-]?\d+$/.test(c)).map(c => +c.replace(/^\+/, '')); return row.some(c => c.includes(r[0])) && JSON.stringify(nums.slice(-6)) === JSON.stringify(r.slice(1)); }));
    check('#9 my club\'s row is marked', /class="[^"]*\byou\b/.test(mine.html || '') && tb.filter(r => /class="[^"]*\byou\b/.test(r.html)).length === 1);
    check('#9 no cell packs two facts together', !tb.some(r => r.some(c => /\d\s*(pts|\u00b7)|\d-\d/.test(c))), (tb.find(r => r.some(c => /\d\s*(pts|\u00b7)|\d-\d/.test(c))) || []).join(' | '));
    const openers = p.all('[data-dossier]').length;
    check('#9 every club still opens its information from the table', openers === me.n, openers + ' of ' + me.n);
    // the third and the sixth row: each opens the sheet of the club named on it, and closing it comes back to the table
    for (const k of [2, 5]) {
      const want = (tb[k + 1] || []).find((c, i) => i === 1) || '';
      p.show('mlTableScreen'); p.press('[data-dossier]', k); p.tick();
      const sheet = divsOf(p.html(), 'pausemodal')[0] || '';
      check('#9 row ' + (k + 1) + ' opens the information of the club named on it', p.has('#mldossier') && want.length > 3 && words(divsOf(sheet, 'decision-head')[0] || '').includes(want.replace(/\s*\ud83c\udfae.*$/, '').trim()), 'row: ' + want + '; sheet: ' + words(divsOf(sheet, 'decision-head')[0] || '(none)'));
      p.press('#mldossierx'); p.tick();
      check('#9 closing it from row ' + (k + 1) + ' comes back to the table', !p.has('#mldossier') && tablesOf(p.html()).length >= 1 && p.all('[data-dossier]').length === me.n);
    }
    // the other leagues of the world, same screen
    p.run('M._dossier = null; M._worldLg = (M.leagueIdx + 1) % M.galaxy.leagues.length'); p.show('mlTableScreen');
    const wt = tablesOf(p.html())[0] || [];
    check('#9 another league is drawn the same way', wt.length === p.run('M.galaxy.leagues[M._worldLg].clubs.length') + 1 && wt.length > 1 && wt[1].filter(c => /^[+-]?\d+$/.test(c)).length >= 6, wt.length + ' rows; first: ' + (wt[1] || []).join(' | '));
    // the Champions Trophy group of the club
    p.run('M._worldLg = null; const meE = { league: M.leagueIdx, club: M.clubIdx }, cl = []; outer: for (let L = 0; L < 6; L++) for (let c = 0; c < 3; c++) { cl.push({ league: L, club: c }); if (cl.length >= 16) break outer; } cl[0] = meE; M.ct = E.ctMake(cl, meE, M.seed + ":ct:w5")');
    p.show('mlTableScreen');
    const all = tablesOf(p.html()), ct = all[1] || [];
    check('#9 the Champions Trophy group is a table too: a header and four clubs, points last', all.length === 2 && ct.length === 5 && ct.slice(1).every(r => /^\d+$/.test(r[r.length - 1])) && !ct.some(r => r.some(c => /pts|GD\s/.test(c))), ct.map(r => r.join(' | ')).join(' // '));
    const tbl = styleOf([el('table', 'league')], 390);
    check('#9 the digits of a table are of one width', /tabular-nums/.test(tbl['font-variant-numeric'] || ''));
  }

  /* ============================== 10. the club's match preview has a way back ==============================
     Found 9 Dec 2026: "Matchday" in the club menu opened the preview, and the preview had no menu and no back
     button: the only ways out were the phone's back key, or going through Tactics first. */
  {
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    const menu = () => p.all('[data-mlnav]').length;
    check('#10 the club home has its menu of five', p.has('#mlplay') && menu() === 5, menu() + ' entries');
    p.press('[data-mlnav]', 2); // Matchday
    check('#10 Matchday opens the match preview', p.has('#mlkick'));
    check('#10 the match preview keeps the club menu', menu() === 5, menu() + ' entries');
    p.press('[data-mlnav]', 0);
    check('#10 from the preview the menu leads back to the club home', p.has('#mlplay') && !p.has('#mlkick'));
    p.press('[data-mlnav]', 2); p.press('[data-mlnav]', 1);
    check('#10 and to the squad', !p.has('#mlkick') && p.has('[data-sqrow]') && menu() === 5);
    p.press('[data-mlnav]', 2); p.press('[data-mlnav]', 3);
    check('#10 and to the tactics', !p.has('#mlkick') && p.has('[data-form]') && menu() === 5);
    p.press('[data-mlnav]', 2); p.press('[data-mlnav]', 4);
    check('#10 and to the market', !p.has('#mlkick') && p.has('[data-buy]') && menu() === 5);
    // nothing was started or spent by looking and leaving
    const before = p.run('JSON.stringify([M.matchday, M.budget, M.lc, M.results.length])');
    p.press('[data-mlnav]', 2); p.press('[data-mlnav]', 0); p.press('[data-mlnav]', 2);
    check('#10 looking at the preview and leaving plays nothing and costs nothing', p.run('JSON.stringify([M.matchday, M.budget, M.lc, M.results.length])') === before);
    check('#10 kick off is still there and starts the match', p.press('#mlkick') && p.has('#mlscore') && !p.has('#mlkick'));
    check('#10 a match that is running has no menu to walk out through', menu() === 0, menu() + ' entries');
  }

  /* ============================== 12. the welcome sheet covers the menu ==============================
     Found 9 Dec 2026: on the first start the welcome sheet lay on the menu at 94 percent, so the menu's words
     showed through the sheet's own. It was centred in a box that could not scroll: on a screen shorter than the
     sheet, its top and LET'S GO would both be cut off and out of reach. */
  {
    const p = makePage({ storage: { flSettings: '{}' } }); p.show('menuScreen');
    const tag = (p.html().match(/<div id="introov"[^>]*>/) || [''])[0];
    const cls = ((/class="([^"]*)"/.exec(tag) || [])[1] || '').split(/\s+/).filter(Boolean), inline = (/style="([^"]*)"/.exec(tag) || [])[1] || '';
    check('#12 a first start shows the welcome sheet with its button', p.has('#introov') && p.has('#introgo'));
    const st = styleOf([el('div', ...cls)], 390);
    const bg = (/background(?:-color)?:\s*([^;]+)/.exec(inline) || [])[1] || st.background || st['background-color'] || '';
    const alpha = /rgba\([^)]*,\s*([\d.]+)\s*\)/.exec(bg);
    check('#12 the sheet covers what is behind it: its background lets nothing through', bg !== '' && !/transparent/.test(bg) && !(alpha && +alpha[1] < 1), 'background: ' + (bg || 'none'));
    const flow = (/overflow(?:-y)?:\s*([^;]+)/.exec(inline) || [])[1] || st['overflow-y'] || st.overflow || 'visible';
    const centre = (/align-items:\s*([^;]+)/.exec(inline) || [])[1] || st['align-items'] || '';
    check('#12 on a screen shorter than the sheet it scrolls, top and button within reach', /auto|scroll/.test(flow) && centre.trim() !== 'center', 'overflow ' + flow + ', align-items ' + (centre || 'normal'));
    check('#12 it lies over the whole screen, above the menu', /fixed/.test(inline + ';position:' + (st.position || '')) && +(st['z-index'] || (/z-index:\s*(\d+)/.exec(inline) || [])[1] || 0) >= 50);
    p.press('#introgo');
    check('#12 LET\'S GO takes the sheet away', !p.has('#introov') && p.has('#gobal'));
    p.show('menuScreen');
    check('#12 and it does not come back', !p.has('#introov') && JSON.parse(p.store.flSettings || '{}').seenIntro === true);
  }

  /* ============================== 13. Settings: styled fields, no empty panel, a centred back button ==============
     Found 9 Dec 2026: the two boxes for the backup code were the browser's own white boxes in a dark game; without
     a save the "Danger zone" was a heading over nothing; MAIN MENU on Settings and on How it works stood 14 px to
     the right and ran to the edge of the screen (a full-width button with a side margin). */
  {
    const fresh = makePage(); fresh.show('settingsScreen');
    const boxes = fresh.html().match(/<textarea\b[^>]*>/g) || [];
    check('#13 Settings has its two boxes for the backup code', boxes.length === 2);
    const ta = styleOf([el('div', 'panel'), el('textarea')], 390);
    const dark = v => /var\(--(bg|bg2|panel|panel2)\)/.test(v || '') || /^#[0-3][0-9a-f]{2,5}$/i.test((v || '').trim());
    check('#13 a code box is drawn in the game\'s colours, not the browser\'s white box', dark(ta.background || ta['background-color']) && /var\(--text\)/.test(ta.color || '') && /var\(--line\)/.test(ta.border || '') && parseFloat(ta['border-radius'] || 0) >= 6,
      'background ' + (ta.background || 'none') + ', colour ' + (ta.color || 'none') + ', border ' + (ta.border || 'none') + ', radius ' + (ta['border-radius'] || 'none'));
    check('#13 and nothing written on the box itself undoes that', !boxes.some(t => /background|color|border/.test((/style="([^"]*)"/.exec(t) || [])[1] || '')));
    const emptyPanels = h => divsOf(h, 'panel').filter(pn => words(pn.replace(/<h2[\s\S]*?<\/h2>/, '')) === '').map(pn => words(pn));
    check('#13 without a save no panel of Settings is a heading over nothing', emptyPanels(fresh.html()).length === 0, emptyPanels(fresh.html()).join(' | '));
    const saved = makePage(); saved.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()'); saved.show('settingsScreen');
    check('#13 with a career saved, deleting it is still offered', saved.has('#rstbal') && emptyPanels(saved.html()).length === 0);
    check('#13 and the delete control appears only when there is something to delete', !fresh.has('#rstbal') && !fresh.has('#rstml') && !saved.has('#rstml'));
    const clubOnly = makePage(); clubOnly.run('ML.enter()'); clubOnly.tick(); if (clubOnly.has('#mlgo')) { clubOnly.press('#mlgo'); clubOnly.press('[data-wleg]', 3); } clubOnly.show('settingsScreen');
    check('#13 with only a club saved, only the club can be deleted', clubOnly.has('#rstml') && !clubOnly.has('#rstbal') && emptyPanels(clubOnly.html()).length === 0);
    for (const [scr, id] of [['settingsScreen', 'setback'], ['howScreen', 'howback']]) {
      fresh.show(scr);
      const tag = (fresh.html().match(new RegExp('<button\\b[^>]*\\sid="' + id + '"[^>]*>')) || [''])[0];
      check('#13 ' + scr + ': the way back lines up with the panels (no side margin on a full-width button)', tag !== '' && !/margin/.test((/style="([^"]*)"/.exec(tag) || [])[1] || ''), tag);
      check('#13 ' + scr + ': and it still leads to the main menu', fresh.press('#' + id) && fresh.has('#gobal'));
    }
  }

  /* ============================== 14. the club's half-time window: words in the middle, readable ==============
     Found 9 Dec 2026: in the window that opens at half time, at 65 minutes and on PAUSE, the mentality choices and
     the "OFF: ..." rows were 11 px words sitting at the top of 44 px boxes (11 px above them, 20 px below). */
  {
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    p.press('[data-mlnav]', 2); p.press('#mlkick');
    check('#14 a running club match can be paused', p.has('#mlpaus') && !p.has('[data-wment]'));
    p.press('#mlpaus');
    const optsOf = () => (p.html().match(/<div class="opt[^>]*>/g) || []).filter(t => /data-(wment|tired|fresh)=/.test(t));
    let opts = optsOf();
    check('#14 PAUSE opens the window: three mentalities and the tired players to take off', opts.filter(t => /data-wment/.test(t)).length === 3 && opts.filter(t => /data-tired/.test(t)).length >= 3 && p.has('#mlresume'), opts.length + ' options');
    const readable = list => list.every(t => { const cls = (/class="([^"]*)"/.exec(t) || [])[1].split(/\s+/).filter(c => c !== 'sel'); const st = styleOf([el('div', 'decisionbox'), el('div', ...cls)], 390);
      const size = (/font-size:\s*([\d.]+)rem/.exec((/style="([^"]*)"/.exec(t) || [])[1] || '') || [])[1] || parseFloat(st['font-size'] || 1);
      return st.display === 'flex' && st['align-items'] === 'center' && st['justify-content'] === 'center' && +size >= 0.8; });
    check('#14 every choice in the window has its words in the middle of its box, at 12.8 px or more', opts.length > 0 && readable(opts), opts[0] || '');
    // take off an outfield player (a goalkeeper may only be replaced by a goalkeeper)
    const outfield = (p.html().match(/<div class="opt[^>]*data-tired[^>]*>[^<]*/g) || []).findIndex(t => !/>OFF: GK /.test(t));
    p.press('[data-tired]', outfield);
    opts = optsOf().filter(t => /data-fresh/.test(t));
    check('#14 choosing a tired player lists the bench the same way', opts.length >= 1 && readable(opts), opts.length + ' on the bench; ' + (opts[0] || ''));
    const xiBefore = p.run('JSON.stringify(M.xi)');
    p.press('[data-fresh]', (p.html().match(/<div class="opt[^>]*data-fresh[^>]*>[^<]*/g) || []).findIndex(t => !/>ON: GK /.test(t)));
    check('#14 a substitution made in the window is made', p.run('JSON.stringify(M.xi)') !== xiBefore && p.has('[data-wment]'));
    p.press('#mlresume');
    check('#14 RESUME closes the window and the match goes on', p.has('#mlscore'));
  }

  /* ============================== 15 and 16. sizes an eye and a thumb can use ==============================
     Found 9 Dec 2026: the odds under a decision in a match were 9.9 px; the names of the positions on the create
     screen 9.3 px; the news filters 28 px high; the buttons in the top bar (Notices, Refresh) 31 px; the cross that
     closes the tactics drawer 30 by 25 px. The game's own buttons are 44 px; small text elsewhere is 11.5 px. */
  {
    const MIN_TEXT = 11 / 16, rem = v => parseFloat(v || '1'); // 11 px, in rem
    const odds = styleOf([el('button', 'btn', 'decbtn'), el('span', 'decodds')], 390);
    check('#15 the odds under a decision are 11 px or more', rem(odds['font-size']) >= MIN_TEXT, 'font-size ' + (odds['font-size'] || 'inherit'));
    check('#15 also on a small phone', rem(styleOf([el('button', 'btn', 'decbtn'), el('span', 'decodds')], 360)['font-size']) >= MIN_TEXT);
    const p = makePage(); p.show('createScreen');
    const posOpts = (p.html().match(/<div class="opt[^>]*data-pos=[^>]*>[\s\S]*?<\/div>/g) || []);
    const sizes = posOpts.map(o => { const sp = (/<span class="([^"]*)"(?: style="([^"]*)")?>/.exec(o) || []); const inl = (/font-size:\s*([\d.]+)rem/.exec(sp[2] || '') || [])[1]; return inl ? +inl : rem(styleOf([el('div', 'opt'), el('span', ...(sp[1] || 'x').split(' '))], 390)['font-size']); });
    check('#16 the create screen names its eleven positions', posOpts.length === 11 && sizes.length === 11, posOpts.length + ' positions');
    check('#16 the name of every position is 11 px or more', sizes.length > 0 && sizes.every(v => v >= MIN_TEXT), 'smallest ' + Math.min(...sizes) + 'rem');
    const tiny = (p.html().match(/font-size:\s*\.[0-5]\d*rem|font-size:\s*\.6[0-7]\d*rem/g) || []);
    check('#16 nothing on the create screen is written smaller than that by hand', tiny.length === 0, tiny.join(' '));
    const pill = styleOf([el('div', 'filter-bar'), el('button', 'filter-pill')], 390);
    check('#16 a filter above a list of news is 36 px high or more', parseFloat(pill['min-height'] || 0) >= 36, 'min-height ' + (pill['min-height'] || 'none'));
    for (const [scr, id] of [['menuScreen', 'topnotices'], ['newsInboxScreen', 'topnewsrefresh'], ['settingsScreen', 'topsetrefresh']]) {
      p.show(scr);
      const tag = (p.html().match(new RegExp('<button\\b[^>]*\\sid="' + id + '"[^>]*>')) || [''])[0];
      const cls = ((/class="([^"]*)"/.exec(tag) || [])[1] || '').split(/\s+/).filter(Boolean);
      const st = styleOf([el('div', 'topbar'), el('button', ...cls)], 390), inl = (/min-height:\s*(\d+)px/.exec(tag) || [])[1];
      check('#16 ' + scr + ': the button in the top bar is 36 px high or more', tag !== '' && Math.max(+inl || 0, parseFloat(st['min-height'] || 0)) >= 36 && !/[^-]height:\s*\d/.test(tag), tag ? 'min-height ' + (st['min-height'] || 'none') : 'no such button');
    }
    const cross = styleOf([el('div', 'drawerhead'), el('button', 'drawerx')], 390);
    check('#16 the cross that closes the tactics drawer is a 44 px target', parseFloat(cross['min-width'] || 0) >= 44 && parseFloat(cross['min-height'] || 0) >= 44, 'min ' + (cross['min-width'] || 'none') + ' by ' + (cross['min-height'] || 'none'));
  }

  /* ============================== 17. no programmer's words on a player's screen ==============================
     Found 9 Dec 2026: Card Draws said its rates "come straight from Engine.ECON.PACKS"; Skills printed
     "Formula (published, unit-tested): XP/week = 60 x ageCurve(24) x coach(0) x minutes(100%)"; the man of the
     match line said "contribution score 2.28 (threshold 1.6)". The honesty stays: the same numbers, in plain words. */
  {
    // names from the code, the words of a programmer's trade, a function written as a call, a code tag
    const JARGON = /\b(Engine|ECON|TRAIN)\.[A-Za-z_]|unit-tested|\bthreshold\b|\b[a-z]+[A-Z][A-Za-z]*\(|\b[a-z]{3,}\(\d|<code\b/;
    const found = [];
    const scan = (name, h) => { const m = JARGON.exec(h.replace(/<(?!code\b)[^>]+>/g, ' ')); if (m) found.push(name + ': "' + h.replace(/<(?!code\b)[^>]+>/g, ' ').slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ').trim() + '"'); };
    const p = makePage(); p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()');
    for (const scr of ['menuScreen', 'homeScreen', 'skillsScreen', 'shopScreen', 'trainScreen', 'tableScreen', 'calendarScreen', 'statsScreen', 'settingsScreen', 'howScreen', 'previewScreen']) { if (p.run('typeof ' + scr) === 'function') scan(scr, p.show(scr)); }
    // the game works the award out itself from what the player did: two goals win it, a quiet match does not
    const result = strong => { const q = makePage(); q.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()');
      q.run('var R = { gH: 2, gA: 0, rating: ' + (strong ? 8.4 : 5.6) + ', pGoals: ' + (strong ? 2 : 0) + ', pAssists: 0, pShots: 4, pSaves: 0, pTackles: 0, staminaEnd: 61, minute: 90 }; render(() => finishMatch(myNextFixture(), R, { home: 40, draw: 30, away: 30 }) || document.querySelector("#app").innerHTML)');
      return { html: q.html(), motm: q.run('!!R.motm'), score: q.run('R.motmScore.toFixed(2)') }; };
    const wonR = result(true), lostR = result(false), won = wonR.html, lost = lostR.html;
    check('#17 the stand-in matches: one wins the award, one does not', wonR.motm === true && lostR.motm === false && wonR.score !== lostR.score, wonR.score + ' and ' + lostR.score);
    scan('result with the award', won); scan('result without the award', lost);
    p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    for (const scr of ['mlHome', 'mlPacksScreen', 'mlSquadScreen', 'mlTacticsScreen', 'mlMarketScreen', 'mlTableScreen', 'mlInfraScreen', 'mlLedgerScreen', 'mlNewsScreen', 'mlTrainScreen', 'mlPreview']) { if (p.run('typeof ' + scr) === 'function') scan(scr, p.show(scr)); }
    check('#17 none of 24 screens shows a name from the code or a programmer\'s word', found.length === 0, found.join(' || '));
    // the honesty stays: the numbers behind the three places are still shown, and they are the engine's
    const bar = String(p.run('E.motmThreshold()'));
    const near = (h, a, b) => { const t = words(h), i = t.indexOf(a); return i >= 0 && t.slice(i, i + 40).includes(b); }; // the two numbers side by side
    check('#17 the man of the match line still shows the score and what was needed', near(won, wonR.score, bar) && near(lost, lostR.score, bar), wonR.score + ' and ' + lostR.score + ' against ' + bar);
    const packs = p.show('mlPacksScreen'), table = p.run('Object.keys(E.ECON.PACKS).map(k => E.ECON.PACKS[k].table.map(r => r.pct))');
    check('#17 Card Draws still prints the chance of every kind of card in every pack, as the engine holds them', table.length >= 2 && table.every(row => row.every(pct => words(packs).includes(' ' + pct + '%'))), JSON.stringify(table));
    const q = makePage(); q.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.age = 31; S.level = 10; save()'); const skills = words(q.show('skillsScreen'));
    check('Skills explains training time without an unexplained abbreviation', !/\bETA\b/.test(skills) && /week/i.test(skills), skills.slice(0, 300));
    q.run('S.career.totalApps = 20'); q.show('skillsScreen');
    const pressed = q.press('[data-learn]');
    check('Starting skill training gives a plain time estimate', pressed && q.toasts.length > 0 && !/\bETA\b/.test(q.toasts[q.toasts.length - 1]) && /week/i.test(q.toasts[q.toasts.length - 1]), q.toasts.join(' | '));
    const f = q.run('(() => { const c = balTrainCtx(90), T = E.TRAIN; return [Math.round(T.weeklyXP(c)), Math.round(T.ageCurve(c.age) * 100), Math.round(T.coachMul(c.coachLvl) * 100), Math.round(T.minutesFactor(c.minutes) * 100)]; })()');
    check('#17 Skills still shows the weekly XP and the three things it is made of, as the engine works them out', new Set(f.slice(1)).size === 3 && skills.includes(f[0] + ' XP') && f.slice(1).every(pct => skills.includes(pct + '%')), 'engine: ' + f.join(', '));
  }

  /* ============================== 18. a bar of progress is not the red and green momentum bar ==============
     Found 9 Dec 2026: under "Phase progress 0/10 played" the AI Divisions drew the match momentum bar, whose
     track is red: at nothing played the whole bar was red. Its fill was the larger of wins/7 and losses/7, so it
     also grew green as matches were lost. The two training bars (career plan, club player) were red at zero too. */
  {
    const barsOf = h => (h.match(/<div class="mombar[^"]*"[^>]*><div class="momfill"[^>]*>/g) || []).map(t => ({ cls: (/class="(mombar[^"]*)"/.exec(t) || [])[1].split(/\s+/), width: +((/width:\s*([\d.]+)%/.exec(t) || [])[1]) }));
    const track = b => styleOf([el('div', 'panel'), el('div', ...b.cls)], 390).background || '';
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    let bars = barsOf(p.show('mlDivHome'));
    check('#18 the AI Divisions show one bar under their phase progress', bars.length === 1 && p.run('M.div.ph.p') === 0, bars.length + ' bars');
    check('#18 with nothing played that bar is empty and its track is not red', bars.length === 1 && bars[0].width === 0 && track(bars[0]) !== '' && !/--red/.test(track(bars[0])), bars[0] ? 'width ' + bars[0].width + '%, track ' + track(bars[0]) : '');
    // four played of ten, all lost: the bar says four tenths, not "four sevenths of the way down"
    p.run('M.div.ph.p = 4; M.div.ph.w = 0; M.div.ph.d = 0; M.div.ph.l = 4'); bars = barsOf(p.show('mlDivHome'));
    check('#18 the bar fills with the matches played of the phase', bars.length === 1 && bars[0].width === Math.round(100 * 4 / p.run('E.ECON.DIV.MATCHES')), bars[0] ? bars[0].width + '%' : '');
    p.run('M.div.ph.p = 10; M.div.ph.w = 3; M.div.ph.d = 4; M.div.ph.l = 3'); bars = barsOf(p.show('mlDivHome'));
    check('#18 and is full when the phase is played out', bars.length === 1 && bars[0].width === 100, bars[0] ? bars[0].width + '%' : '');
    // the two training bars
    p.run('render(() => mlTrainScreen(M.squad.find(x => x.ovr < x.pot).id))'); p.tick(); bars = barsOf(p.html());
    check('#18 a club player\'s training bar has a track that is not red', bars.length === 1 && !/--red/.test(track(bars[0])) && track(bars[0]) !== '', bars[0] ? track(bars[0]) : 'no bar');
    const q = makePage(); q.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.skillPlan = { skill: Object.keys(E.SKILLS || { Finesse: 1 })[0], xp: 0 }; save()'); bars = barsOf(q.show('skillsScreen'));
    check('#18 the career\'s training plan bar has a track that is not red', bars.length === 1 && bars[0].width === 0 && !/--red/.test(track(bars[0])) && track(bars[0]) !== '', bars[0] ? track(bars[0]) : 'no bar');
    // the momentum bar of a match keeps its meaning: them in red, us in green
    q.run('S.skillPlan = null; save()'); q.show('previewScreen'); q.run('render(() => matchScreen(myNextFixture(), { home: 40, draw: 30, away: 30 }))'); q.tick();
    const mom = barsOf(q.html());
    check('#18 the momentum bar of a match is still red and green', mom.length === 1 && /--red/.test(track(mom[0])) && /--green/.test(styleOf([el('div', 'mombar'), el('div', 'momfill')], 390).background || ''), mom[0] ? track(mom[0]) : 'no momentum bar');
  }

  /* ============================== 19. the three odds of a match add up to 100 ==============================
     Found 9 Dec 2026: a preview showed 71 / 15 / 13. Each of the three shares was rounded on its own, so about
     one fixture in four showed odds that added up to 99 or 101. The shares must stay what the engine counted:
     whole numbers, never more than a point from the count, in the same order, and 100 together. */
  {
    const E = require('./engine.js');
    const world = E.makeWorld(0, 'wave5-odds', 'southeuro'), pairs = [];
    for (let i = 0; i < world.clubs.length; i++) for (let j = 0; j < world.clubs.length; j++) if (i !== j) pairs.push([world.clubs[i], world.clubs[j]]);
    const bad = { sum: [], far: [], order: [], whole: [] };
    // 600 matches is what a preview counts. 200 makes every odd count an exact half, the case where two shares
    // rounded the same way would push the third a whole point off.
    for (const N of [600, 200]) for (const [h, a] of pairs) {
      const shown = E.winProbs(h, a, N); let w = 0, d = 0, l = 0;
      for (let i = 0; i < N; i++) { const r = E.simulateMatch(h, a, { seed: 777000 + i * 13, fast: true }); if (r.gH > r.gA) w++; else if (r.gH === r.gA) d++; else l++; } // the engine's own count
      const exact = [w, d, l].map(c => c * 100 / N), got = [shown.home, shown.draw, shown.away], tag = h.short + ' v ' + a.short + ' (' + N + ') ' + got.join('/');
      if (got[0] + got[1] + got[2] !== 100) bad.sum.push(tag);
      if (got.some(v => !Number.isInteger(v) || v < 0)) bad.whole.push(tag);
      if (got.some((v, k) => Math.abs(v - exact[k]) >= 1)) bad.far.push(tag + ' counted ' + exact.map(x => x.toFixed(1)).join('/'));
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (exact[x] > exact[y] && got[x] < got[y]) bad.order.push(tag);
    }
    check('#19 the three odds add up to 100 for every one of ' + pairs.length + ' fixtures, counted two ways', pairs.length >= 90 && bad.sum.length === 0, bad.sum.length + ' do not: ' + bad.sum.slice(0, 4).join(', '));
    check('#19 each is a whole number', bad.whole.length === 0, bad.whole.slice(0, 3).join(', '));
    check('#19 none is a point or more away from what the engine counted', bad.far.length === 0, bad.far.length + ': ' + bad.far.slice(0, 3).join(', '));
    check('#19 the likelier result never shows the smaller number', bad.order.length === 0, bad.order.slice(0, 3).join(', '));
    const again = pairs.slice(0, 12).every(([h, a]) => JSON.stringify(E.winProbs(h, a, 600)) === JSON.stringify(E.winProbs(h, a, 600)));
    check('#19 the same fixture always shows the same odds', again);
    check('#19 also with the 500, 2000 and 3000 matches other screens count', [500, 2000, 3000].every(n => pairs.slice(0, 10).every(([h, a]) => { const q = E.winProbs(h, a, n); return q.home + q.draw + q.away === 100; })));
  }

  /* ============================== 20. the cup rows of the calendar keep to their box ==============================
     Found 9 Dec 2026: in the season calendar the word at the end of a cup row ("upcoming") ran 11 to 20 px past
     the tinted box of the row, to the border of the panel: a long "National Cup - Quarter-Final vs <club>" took
     the room and the status, free to shrink to nothing, was pushed out. The text also touched the tint's edge. */
  {
    const p = makePage(); p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()'); p.show('calendarScreen');
    const rows = divsOf(p.html(), 'kv'), cup = rows.filter(r => /National Cup/.test(r)), league = rows.filter(r => !/National Cup/.test(r));
    check('#20 the calendar lists the league matchdays and three cup rounds', cup.length === 3 && league.length >= 18, cup.length + ' cup rows, ' + league.length + ' league rows');
    // the last thing in a row is its status (a score, NEXT, HOME, AWAY, upcoming): it must keep its width
    const endOf = r => { const tags = r.replace(/^<div[^>]*>/, '').match(/<(span|b)\b[^>]*>(?:(?!<\/?(?:span|b)\b)[\s\S])*<\/\1>\s*<\/div>$/); return tags ? tags[0] : ''; };
    const keeps = r => { const e = endOf(r), tag = (/^<(span|b)/.exec(e) || [])[1], cls = ((/^<\w+ class="([^"]*)"/.exec(e) || [])[1] || '').split(/\s+/).filter(Boolean);
      const rowCls = ((/^<div class="([^"]*)"/.exec(r) || [])[1] || 'kv').split(/\s+/), st = styleOf([el('div', ...rowCls), el(tag || 'span', ...cls)], 390);
      const shrink = st['flex-shrink'] || (st.flex || '').split(/\s+/)[1] || '1'; return e !== '' && (shrink === '0' || (st['min-width'] || 'auto') !== '0'); };
    check('#20 the status at the end of every cup row cannot be squeezed out of the row', cup.length > 0 && cup.every(keeps), endOf(cup.find(r => !keeps(r)) || ''));
    check('#20 nor at the end of a league row', league.length > 0 && league.every(keeps), endOf(league.find(r => !keeps(r)) || ''));
    const pad = r => { const rowCls = ((/^<div class="([^"]*)"/.exec(r) || [])[1] || 'kv').split(/\s+/), st = styleOf([el('div', 'panel'), el('div', ...rowCls)], 390), inl = (/^<div[^>]*style="([^"]*)"/.exec(r) || [])[1] || '';
      const side = v => { const q = (v || '').trim().split(/\s+/).map(parseFloat); return q.length === 1 ? q[0] : q[1]; };
      const tinted = /background/.test(inl) || !!(st.background && !/none|transparent/.test(st.background));
      return { tinted, room: Math.max(side(st.padding) || 0, parseFloat(st['padding-left'] || 0), side((/padding:\s*([^;]+)/.exec(inl) || [])[1]) || 0) }; };
    check('#20 a cup row is tinted and its words stand clear of the edge of the tint', cup.every(r => pad(r).tinted && pad(r).room >= 6), JSON.stringify(cup.map(pad)[0]));
  }

  /* ============================== 11. no two players of one club with the same full name ==============================
     Found 9 Dec 2026: a region has 16 first names and 16 surnames and every player was drawn freely, so 48 percent
     of new 19-player squads held two players with the same full name. The owner (9 Dec): no twin names in a club;
     siblings, a shared surname, stay allowed. A twin gets the next free name of his region WITHOUT another draw,
     so everything generated after him (ids, ratings, the players that follow) is what it was. */
  {
    const E = require('./engine.js');
    const regions = Object.keys(E.REGIONS), twinsIn = names => names.length - new Set(names).size;
    // the engine: a name that is taken is never handed out while the region has a free one
    const r0 = E.REGIONS[regions[0]], all = []; for (const f of r0.first) for (const l of r0.last) all.push(f + ' ' + l);
    const natural = E.genPlayerName(E.mulberry32(42), regions[0]);
    check('#11 with no name taken the draw is the plain one', E.genPlayerName(E.mulberry32(42), regions[0], []) === natural && all.includes(natural));
    const alt = E.genPlayerName(E.mulberry32(42), regions[0], [natural]);
    check('#11 a taken name is not handed out again', alt !== natural && all.includes(alt), natural + ' then ' + alt);
    const oneFree = all.filter(n => n !== all[77]);
    check('#11 the last free name of a region is found', [1, 2, 3, 4, 5, 6, 7, 8].every(seed => E.genPlayerName(E.mulberry32(seed), regions[0], oneFree) === all[77]));
    check('#11 when every name of a region is taken the draw still answers', all.includes(E.genPlayerName(E.mulberry32(42), regions[0], all)));
    const after = taken => { const rng = E.mulberry32(42); E.genPlayerName(rng, regions[0], taken); return rng(); };
    check('#11 finding another name draws nothing more from the dice', after([natural]) === after([]) && after(oneFree) === after([]));
    // the club mode
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    const squads = p.run('(() => { const out = []; for (const region of Object.keys(E.REGIONS)) for (let i = 0; i < 150; i++) out.push(mlGenSquad(E.mulberry32(E.hashSeed(region + ":w5:" + i)), region, 62).map(q => q.name)); return out; })()');
    const withTwins = squads.filter(n => twinsIn(n) > 0).length, withSiblings = squads.filter(n => { const sur = n.map(x => x.split(' ').slice(1).join(' ')); return sur.length > new Set(sur).size; }).length;
    check('#11 none of 1,200 new squads (150 for each of 8 regions) holds two players with the same full name', squads.length === 1200 && squads.every(n => n.length === 18) && withTwins === 0, withTwins + ' squads with twins');
    check('#11 two players of a squad may still share a surname', withSiblings > 600, withSiblings + ' squads with a shared surname');
    // nothing else about a squad changes: same players in the same order, only a twin's name differs
    const cmp = p.run('(() => { let same = 0, renamed = 0, other = 0; for (let i = 0; i < 150; i++) { const region = Object.keys(E.REGIONS)[i % 8], seed = E.hashSeed(region + ":w5:" + i); const now = mlGenSquad(E.mulberry32(seed), region, 62); const rng = E.mulberry32(seed), old = []; const mk = (b, n, lo, hi) => { for (let k = 0; k < n; k++) old.push(mlGenPlayer(rng, region, b, Math.round(62 + lo + rng() * (hi - lo)), [])); }; mk("GK", 2, -4, 3); mk("DF", 6, -5, 5); mk("MF", 6, -5, 5); mk("FW", 4, -5, 6); now.forEach((q, k) => { const o = old[k]; if (q.id !== o.id || q.ovr !== o.ovr || q.age !== o.age || q.rpos !== o.rpos || q.pot !== o.pot) other++; else if (q.name !== o.name) renamed++; else same++; }); } return [same, renamed, other]; })()');
    check('#11 a squad is the same squad as before, but for the names of twins', cmp[2] === 0 && cmp[1] > 5 && cmp[0] > 2400, cmp[0] + ' unchanged, ' + cmp[1] + ' renamed, ' + cmp[2] + ' otherwise different');
    // a newcomer (pack, youth, gift) does not take the name of a player of the squad
    const fresh = p.run('(() => { const nat = mlGenPlayer(E.mulberry32(5), M.region, "MF", 70, []); const keep = M.squad[0].name; M.squad[0].name = nat.name; const got = mlGenPlayer(E.mulberry32(5), M.region, "MF", 70); M.squad[0].name = keep; return [nat.name, got.name, nat.id === got.id && nat.ovr === got.ovr && nat.age === got.age]; })()');
    check('#11 a newcomer does not take the name of a player of the squad, and is otherwise the same player', fresh[0] !== fresh[1] && fresh[2] === true, fresh.join(' / '));
    // a market player who has signed is drawn again whenever the market is shown: he must not clash with himself
    // (the club of this page is a new one on every run: take a draw whose plain name no one in the squad carries)
    const self = p.run('(() => { let seed = 5, nat; do { nat = mlGenPlayer(E.mulberry32(++seed), M.region, "MF", 70, []); } while (M.squad.some(q => q.name === nat.name)); M.squad.push({ id: nat.id, name: nat.name }); const again = mlGenPlayer(E.mulberry32(seed), M.region, "MF", 70); M.squad.pop(); return [nat.name, again.name]; })()');
    check('#11 a player who is in the squad already keeps his name when he is drawn again', self[0] === self[1], self.join(' / '));
    // the order of the dice is the one of the game before this change (read from main, 11 Dec 2026): a seed gives
    // the same players, so an update does not reshuffle this week's market or a welcome's four legends
    const seq = p.run('(() => { const rng = E.mulberry32(5); return [mlGenPlayer(rng, "britain", "MF", 70, []), mlGenPlayer(rng, "asia", "FW", 81, []), mlGenPlayer(rng, "africa", "GK", 64, [])].map(q => [q.id, q.rpos, q.age, q.pot]); })()');
    check('#11 a seed gives the players it gave before (ids, positions, ages)', JSON.stringify(seq) === JSON.stringify([[219763010, 'AMF', 29, 73], [458104212, 'LWF', 28, 84], [660560053, 'GK', 31, 67]]), JSON.stringify(seq));
    // the market: this week's six do not carry a name of the squad, nor the same name twice
    const mkt = p.run('(() => { const before = mlMarketPool().map(q => [q.id, q.name, q.ovr]); const keep = M.squad.map(q => q.name); before.forEach((b, k) => { M.squad[k].name = b[1]; }); const after = mlMarketPool().map(q => [q.id, q.name, q.ovr]); const squad = M.squad.map(q => q.name); M.squad.forEach((q, k) => { q.name = keep[k]; }); return { before, after, squad }; })()');
    check('#11 no player on the market carries the name of a player of the squad', mkt.before.length >= 5 && mkt.after.length === mkt.before.length && mkt.after.every(a => !mkt.squad.includes(a[1])), mkt.after.map(a => a[1]).join(', '));
    check('#11 and the market is the same six players (ids and ratings) whatever their names', JSON.stringify(mkt.after.map(a => [a[0], a[2]])) === JSON.stringify(mkt.before.map(a => [a[0], a[2]])) && new Set(mkt.after.map(a => a[1])).size === mkt.after.length);
    const bought = p.run('(() => { const pool = mlMarketPool(), b = pool[0]; M.squad.push(Object.assign({}, b)); const rest = mlMarketPool().map(q => [q.id, q.name]); M.squad.pop(); return [pool.slice(1).map(q => [q.id, q.name]), rest]; })()');
    check('#11 buying one player leaves the others on the market as they were', JSON.stringify(bought[0]) === JSON.stringify(bought[1]));
    const markets = p.run('(() => { const keep = M.seed; let twins = 0; for (let i = 0; i < 300; i++) { M.seed = "w5m" + i; const n = mlMarketPool().map(q => q.name); if (n.length > new Set(n).size) twins++; } M.seed = keep; return twins; })()');
    check('#11 none of 300 markets offers the same name twice', markets === 0, markets + ' markets');
    // the four legends of the welcome, the loaned eleven of the AI Divisions
    const groups = p.run('(() => { const keepSeed = M.seed, keepLoan = M.div && M.div.loan; let legends = 0, loans = 0, clash = 0; for (let i = 0; i < 300; i++) { M.seed = "w5g" + i; const l = mlWelcomeLegends().map(q => q.name); if (l.length > new Set(l).size) legends++; if (l.some(n => M.squad.some(q => q.name === n))) clash++; mlDivEnsure(); M.div.loan = null; const x = mlDivLoanXI().map(q => q.name); if (x.length !== 11 || x.length > new Set(x).size) loans++; } M.seed = keepSeed; M.div.loan = keepLoan || null; return [legends, clash, loans]; })()');
    check('#11 none of 300 welcomes offers the same legend name twice or a name of the squad', groups[0] === 0 && groups[1] === 0, groups[0] + ' with twins, ' + groups[1] + ' with a name of the squad');
    check('#11 none of 300 loaned elevens holds a twin', groups[2] === 0, groups[2] + ' elevens');
    // the career: the three named rivals of a club
    const q = makePage(); q.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); save()');
    const riv = q.run('(() => { let found = 0, bad = 0; for (let i = 0; i < 40000 && found < 3; i++) { S.seed = "w5r" + i; const nat = [0, 1, 2].map(s => E.genPlayerName(E.mulberry32(E.hashSeed(S.seed + ":t" + S.tier + ":c7:f" + s)))); if (new Set(nat).size < 3) { found++; const got = [0, 1, 2].map(s => rivalName(7, s)); if (new Set(got).size < 3) bad++; } } return [found, bad]; })()');
    check('#11 the three named rivals of a club never share a full name', riv[0] >= 1 && riv[1] === 0, riv[0] + ' clubs where the plain draw gives a twin, ' + riv[1] + ' still with one');
  }

  /* ============================== 11, second half. more names, and no name of a real person ==============================
     The owner (9 Dec 2026): more names for each region. Shown and agreed 14 Dec: 40 first names and 40 surnames
     where there were 16 and 16. The same day: a first name and a surname mixed by chance can be the name of a real
     person of some note. Such a name is never given to a new player (E.REAL_NAMES: a list that can grow and cannot
     be complete), and a player of a save that exists keeps his name. That holds for the rival scorers of a career
     too: their goals are stored under their names, so a season that began before keeps the names it had. */
  {
    const E = require('./engine.js');
    const regions = Object.keys(E.REGIONS), R = r => E.REGIONS[r], real = E.REAL_NAMES || [];
    const before = l => l.slice(0, 16), longest = (f, l) => Math.max(...f.map(n => n.length)) + 1 + Math.max(...l.map(n => n.length));
    const inLists = (n, r, cut) => { const [f, l] = n.split(' '); return (cut ? before(R(r).first) : R(r).first).includes(f) && (cut ? before(R(r).last) : R(r).last).includes(l); };
    // the lists
    const short = regions.filter(r => R(r).first.length < 40 || R(r).last.length < 40);
    check('#11 every region offers at least 40 first names and 40 surnames', regions.length === 8 && short.length === 0, short.join(', '));
    const twice = regions.filter(r => [R(r).first, R(r).last].some(l => new Set(l).size < l.length));
    check('#11 no name stands twice in a list', twice.length === 0, twice.join(', '));
    const odd = [].concat(...regions.map(r => R(r).first.concat(R(r).last))).filter(n => !/^[A-Z][A-Za-z-]*$/.test(n));
    check('#11 every name is one plain word (a full name is cut at its space, and it goes into the page as it is)', odd.length === 0, odd.join(', '));
    const cap = Math.max(...regions.map(r => longest(before(R(r).first), before(R(r).last))));
    const longer = regions.filter(r => longest(R(r).first, R(r).last) > cap);
    check('#11 no full name is longer than the longest name of before', longer.length === 0, longer.join(', ') + ' (the longest before had ' + cap + ' letters)');
    // a season that began before the lists grew reads the 16 names of before by their place in the list
    const sixteen = E.hashSeed(regions.map(r => before(R(r).first).join('|') + '/' + before(R(r).last).join('|')).join(';'));
    check('#11 the first 16 names of every list are the 16 of before, each in its place', sixteen === 808603409, 'the lists of before read 808603409, these read ' + sixteen);

    // dice that land exactly on one name: the two draws of a name are the first name, then the surname
    const dice = (r, i, j, n) => { const seq = [(i + 0.5) / (n || R(r).first.length), (j + 0.5) / (n || R(r).last.length)]; let k = 0; const rng = () => seq[k++]; rng.used = () => k; return rng; };
    const place = n => { const [f, l] = n.split(' '); for (const r of regions) { const i = R(r).first.indexOf(f), j = R(r).last.indexOf(l); if (i >= 0 && j >= 0) return [r, i, j]; } return null; };
    const plain = regions.map(r => { const top = R(r).last.length - 1; for (let i = 0; i <= top && i < R(r).first.length; i++) { const n = R(r).first[i] + ' ' + R(r).last[top - i]; if (!real.includes(n)) return [n, E.genPlayerName(dice(r, i, top - i), r)]; } return ['none', '']; });
    check('#11 the dice of this check land on the name they aim at', plain.every(x => x[0] === x[1]), plain.filter(x => x[0] !== x[1]).map(x => x.join(' gave ')).join(', '));
    // a name of a real person
    const shown = ['Yaya Toure', 'Idrissa Gueye', 'Abdou Diallo', 'Moussa Konate', 'Piotr Zielinski', 'Milan Jovanovic', 'Filip Novak', 'Marko Babic', 'Filip Stankovic', 'Tomas Dvorak', 'Milan Babic', 'Leo Dubois', 'Emil Holm', 'Rasmus Falk', 'Matteo Ricci', 'Rafael Benitez'];
    check('#11 the 16 names shown to the owner on 14 Dec are on the list of names that are never given', shown.every(n => real.includes(n)), shown.filter(n => !real.includes(n)).join(', '));
    const dead = real.filter(n => !place(n));
    check('#11 every name on that list is one the lists can form (a misspelt one would hold nothing back)', real.length >= 16 && dead.length === 0 && new Set(real).size === real.length, dead.join(', '));
    const given = real.filter(place).map(n => { const [r, i, j] = place(n), rng = dice(r, i, j); return [n, E.genPlayerName(rng, r), rng.used(), r]; });
    const stillReal = given.filter(g => g[1] === g[0] || real.includes(g[1]) || !inLists(g[1], g[3]));
    check('#11 dice that land on such a name give another name of the same region instead', given.length >= 16 && stillReal.length === 0, stillReal.map(g => g[0] + ' gave ' + g[1]).join(', '));
    check('#11 and that costs no further draw, so the players that follow stay who they were', given.length >= 16 && given.every(g => g[2] === 2));
    const twinToo = shown.map(n => { const [r, i, j] = place(n) || [regions[0], 0, 0], other = E.genPlayerName(dice(r, i, j), r); return [n, other, E.genPlayerName(dice(r, i, j), r, [other])]; });
    check('#11 when the other name is taken as well, the next one is neither taken nor such a name', twinToo.every(t => t[2] !== t[0] && t[2] !== t[1] && !real.includes(t[2])), twinToo.map(t => t.join(' / ')).join(', '));
    // the walk to the next free name: every name of a region is taken but the held ones and one more
    const stepOver = regions.map(r => {
      const all = []; for (const f of R(r).first) for (const l of R(r).last) all.push(f + ' ' + l);
      const free = all.filter(n => !real.includes(n)), last = free[Math.floor(free.length / 2)];
      return [last, E.genPlayerName(dice(r, 0, 0), r, free.filter(n => n !== last)), all.length - free.length];
    });
    check('#11 the walk to the next free name steps over such names too', stepOver.every(s => s[0] === s[1]) && stepOver.some(s => s[2] > 0), stepOver.map(s => s[0] + ' / ' + s[1] + ' / ' + s[2] + ' held').join(', '));

    // a player of a save keeps his name: the club mode opens a save without renaming anyone
    const p = makePage(); p.run('ML.enter()'); p.tick(); if (p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]', 3); }
    const kept = p.run('(() => { M.squad[0].name = ' + JSON.stringify(shown[0]) + '; mlSave(); const id = M.squad[0].id; M = null; mlLoad(); return [M.squad.length, (M.squad.find(q => q.id === id) || {}).name]; })()');
    check('#11 a player of a save that carries such a name keeps it when the save is opened', kept[0] >= 18 && kept[1] === shown[0], JSON.stringify(kept));
    const pool = p.run('(() => { const keep = M.seed, out = []; for (let i = 0; i < 400; i++) { M.seed = "w5n" + i; out.push(...mlMarketPool().map(q => q.name), ...mlWelcomeLegends().map(q => q.name)); } M.seed = keep; return out; })()');
    const wide = pool.filter(n => !inLists(n, p.run('M.region'), true)).length;
    check('#11 no player of 400 markets and 400 welcomes carries such a name, and they come from the whole lists', pool.length > 3000 && !pool.some(n => real.includes(n)) && wide > pool.length / 2, pool.filter(n => real.includes(n)).slice(0, 5).join(', ') + ' :: ' + wide + ' of ' + pool.length + ' outside the 16 of before');

    // the career
    const q = makePage(); q.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.seed = "w5old"; save()');
    const rivals = () => q.run('(() => { const out = []; for (let c = 1; c < 10; c++) for (let s = 0; s < 3; s++) out.push(rivalName(c, s)); return out; })()');
    const anyRegion = (n, cut) => regions.some(r => inLists(n, r, cut));
    const fresh = rivals();
    check('#11 a new career draws the names of its rival scorers from the whole lists', fresh.length === 27 && fresh.every(n => anyRegion(n)) && fresh.some(n => !anyRegion(n, true)) && !fresh.some(n => real.includes(n)), fresh.join(', '));
    // a career saved before the lists grew carries no mark of the new names
    q.run('delete S.fullNames; save()');
    const old = rivals(), oldHash = E.hashSeed(old.join('|'));
    check('#11 a season that began before the lists grew keeps the names its scorers had', old.length === 27 && old.every(n => anyRegion(n, true)) && oldHash === 2321392774, 'before: 2321392774, now: ' + oldHash + ' :: ' + old.filter(n => !anyRegion(n, true)).join(', '));
    const heldBefore = shown.map(n => { const [r, i, j] = place(n) || [regions[0], 0, 0]; return [n, i < 16 && j < 16 ? E.genPlayerName(dice(r, i, j, 16), r, [], true) : n]; });
    check('#11 in such a season even a scorer with the name of a real person keeps it (he is in the save under it)', heldBefore.every(h => h[0] === h[1]), heldBefore.filter(h => h[0] !== h[1]).map(h => h.join(' gave ')).join(', '));
    const twinBefore = regions.map(r => { const n = R(r).first[3] + ' ' + R(r).last[5]; return [n, E.genPlayerName(dice(r, 3, 5, 16), r, [n], true), r]; });
    check('#11 and a twin among them still gets the next free name of the 16 by 16 of before', twinBefore.every(t => t[1] !== t[0] && inLists(t[1], t[2], true)), twinBefore.map(t => t[0] + ' / ' + t[1]).join(', '));
    // A rival can have exactly the same name as the player. Their goals must not become the player's.
    const twin = makePage();
    const race = twin.run(`(() => {
      S = newSave('Alex Example', 'CF', 'poacher', 'southeuro');
      rivalName = () => S.name; Math.random = () => 0;
      E.simulateMatch = () => ({ gH: 2, gA: 0 });
      const r = {gH:1,gA:0,rating:7,pGoals:1,pAssists:0,pShots:1,pSaves:0,pTackles:0,staminaEnd:70,minute:90};
      finishMatch(myNextFixture(), r, {home:40,draw:30,away:30});
      return { playerGoals:S.myStats.goals, playerCount:S.scorers[S.name], entries:Object.entries(S.scorers) };
    })()`);
    check('a same-name rival cannot add goals to the player', race.playerGoals === 1 && race.playerCount === 1 && race.entries.some(([name, goals]) => name !== 'Alex Example' && goals > 0), JSON.stringify(race));
    const next = q.run('(() => { const was = S.season; startNewSeason(); return [was, S.season, S.fullNames === true, Object.keys(S.scorers).length]; })()');
    check('#11 the season after it starts with the whole lists', next[1] === next[0] + 1 && next[2] === true && next[3] === 0 && rivals().some(n => !anyRegion(n, true)), JSON.stringify(next));
  }

  /* ============================== 1. the server is kept awake ==============================
     Found 9 Dec 2026: the game's server had no address any more. A free Supabase project is paused after about a
     week without database activity. The owner restored it; a workflow now makes a few small reads twice a day, the
     ones the game itself makes signed out. The script of the workflow is run here against a stand-in for curl. */
  {
    const path = require('path'), os = require('os'), cp = require('child_process');
    const wfPath = path.join(__dirname, '..', '.github', 'workflows', 'keep-awake.yml');
    const wf = fs.existsSync(wfPath) ? fs.readFileSync(wfPath, 'utf8') : '';
    check('#1 there is a workflow that keeps the server awake', wf !== '');
    const body = wf.split('\n').filter(l => !/^\s*#/.test(l)).join('\n'); // without its comments
    const cron = (/cron:\s*'([^']+)'/.exec(body) || [])[1] || '';
    const when = cron.split(' '), hours = (when[1] || '').split(',').map(Number);
    check('#1 it runs every day, and can be started by hand', when.length === 5 && /^\d+$/.test(when[0]) && /^\d+(,\d+)*$/.test(when[1]) && when.slice(2).join(' ') === '* * *' && /workflow_dispatch:/.test(body), 'cron: ' + cron);
    // Supabase asks for a few requests each day, and GitHub can start a scheduled run late or drop it
    check('#1 more than once a day, hours apart, so one run that does not come leaves no day empty', hours.length >= 2 && hours.every((h, i) => i === 0 || h - hours[i - 1] >= 6), 'cron: ' + cron);
    check('#1 nothing else starts it (no push, no pull request, no other workflow)', !/^\s*(push|pull_request|workflow_run|release):/m.test(body));
    check('#1 it may only read the repository', /permissions:\s*\n\s+contents: read\s*\n(?!\s+\w+: write)/.test(body) && !/: write/.test(body));
    const uses = (body.match(/uses:\s*(\S+)/g) || []).map(u => u.replace(/uses:\s*/, ''));
    check('#1 it builds nothing: its only action is the checkout', uses.length === 1 && /^actions\/checkout@/.test(uses[0]) && !/gradle|apk|pages|npm |node /i.test(body), uses.join(', '));
    check('#1 it holds no address and no key of its own', !/supabase\.co/.test(body) && !/eyJ[A-Za-z0-9_-]{10,}/.test(wf) && !/secrets\./.test(body));
    check('#1 it only reads: no request that writes', !/-X\s*(POST|PUT|PATCH|DELETE)|--data|--request|-d\s/.test(body));
    // the script itself: the lines of its run block, run by bash in a folder with a made-up game/cloud.js and a stand-in curl
    const lines = wf.split('\n'), at = lines.findIndex(l => /^\s*run: \|/.test(l)); let script = '';
    if (at >= 0) { const ind = lines[at + 1].length - lines[at + 1].trimStart().length; for (let i = at + 1; i < lines.length && (lines[i].trim() === '' || lines[i].length - lines[i].trimStart().length >= ind); i++) script += lines[i].slice(ind) + '\n'; }
    const tryIt = (cloudJs, answer) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fl-awake-')); fs.mkdirSync(path.join(dir, 'game')); fs.mkdirSync(path.join(dir, 'bin'));
      fs.writeFileSync(path.join(dir, 'game', 'cloud.js'), cloudJs);
      fs.writeFileSync(path.join(dir, 'bin', 'curl'), '#!/usr/bin/env bash\nprintf "%s\\n" "$@" >> "' + path.join(dir, 'calls.txt') + '"\necho "---" >> "' + path.join(dir, 'calls.txt') + '"\n' + (answer === 'down' ? 'exit 6\n' : 'printf "' + answer + '"\n'), { mode: 0o755 });
      let code = 0, out = '';
      try { out = cp.execFileSync('bash', ['-c', script], { cwd: dir, env: Object.assign({}, process.env, { PATH: path.join(dir, 'bin') + ':' + process.env.PATH }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 }); } catch (e) { code = e.status == null ? -1 : e.status; out = (e.stdout || '') + (e.stderr || ''); }
      const calls = fs.existsSync(path.join(dir, 'calls.txt')) ? fs.readFileSync(path.join(dir, 'calls.txt'), 'utf8') : '';
      fs.rmSync(dir, { recursive: true, force: true }); return { code, out, calls, n: (calls.match(/^---$/gm) || []).length };
    };
    const made = 'var FL_CLOUD_URL = "https://made-up-project.example";\nvar FL_CLOUD_ANON = "public-key-of-the-test";\n';
    const ok = script ? tryIt(made, '200') : { code: -1, out: '', calls: '', n: 0 };
    check('#1 with the server awake the run is green', script !== '' && ok.code === 0 && ok.n >= 1, 'exit ' + ok.code + ', ' + ok.n + ' requests; ' + ok.out.trim().slice(0, 120));
    check('#1 it asks the address written in game/cloud.js, with the public key written there', /https:\/\/made-up-project\.example\/rest\/v1\//.test(ok.calls) && /apikey: public-key-of-the-test/.test(ok.calls));
    check('#1 it asks a few times at most', ok.n >= 1 && ok.n <= 4, ok.n + ' requests');
    check('#1 the key is not printed into the log', !/public-key-of-the-test/.test(ok.out));
    for (const [answer, what] of [['401', 'refuses the key'], ['500', 'fails'], ['000', 'cannot be reached'], ['down', 'has no address']]) {
      const r = script ? tryIt(made, answer) : { code: 0, out: '' };
      check('#1 when the server ' + what + ' the run is red, so GitHub writes to the owner', r.code !== 0 && r.code !== -1, 'exit ' + r.code + '; ' + r.out.trim().slice(0, 100));
    }
    const off = script ? tryIt('var FL_CLOUD_URL = "";\nvar FL_CLOUD_ANON = "";\n', '200') : { code: -1, n: 1 };
    check('#1 with the cloud switched off in game/cloud.js it asks nothing and stays green', off.code === 0 && off.n === 0, 'exit ' + off.code + ', ' + off.n + ' requests');
    // and against the real file: the same lines find the address and the key the game uses
    const real = script ? tryIt(fs.readFileSync('./cloud.js', 'utf8'), '200') : { calls: '' };
    const liveUrl = (/^var FL_CLOUD_URL = "([^"]*)"/m.exec(fs.readFileSync('./cloud.js', 'utf8')) || [])[1] || '';
    check('#1 from the real game/cloud.js it takes the address the game uses', liveUrl.length > 10 && real.calls.includes(liveUrl + '/rest/v1/'));
  }

  {
    const p = makePage();
    const sample = p.run(`(() => {
      const used = new Set(); let repeated = 0, selected = 0, unstable = 0;
      for (let season=1; season<=80; season++) {
        const clubs=Array.from({length:18},(_,i)=>({name:'Test club '+i}));
        M={seed:'manager-test',season,world:{clubs}};
        const names=clubs.map(mlManagerOf).filter(Boolean); selected+=names.length;
        repeated+=names.length-new Set(names).size;
        for (const n of names) used.add(n);
        if (clubs.some(c=>mlManagerOf(c)!==mlManagerOf(c))) unstable++;
      }
      return {repeated,selected,unstable,used:used.size};
    })()`);
    check('AI managers in one table do not share a tag', sample.selected > 0 && sample.repeated === 0 && sample.unstable === 0, JSON.stringify(sample));
    check('AI manager tag choice can use the whole tag list', sample.used === 24, JSON.stringify(sample));
  }

  {
    const p = makePage(); p.show('menuScreen');
    const tabs = p.all('[data-hub]');
    check('main menu groups its destinations into selectable tabs', tabs.length >= 4 && tabs.every(x => typeof x.onclick === 'function'), tabs.map(x => x.dataset.hub).join(','));
    check('the friends and matches tabs are distinct', tabs.some(x => x.dataset.hub === 'friends') && tabs.some(x => x.dataset.hub === 'matches'));
    check('unselected menu groups are hidden by the stylesheet', /\.hubgroup\[hidden\]\s*\{[^}]*display\s*:\s*none/.test(CSS));
    const i = tabs.findIndex(x => x.dataset.hub === 'friends');
    if (i >= 0) p.press('[data-hub]', i);
    check('choosing friends keeps the friend hub active', i >= 0 && p.run('FL_MENU_GROUP === "friends"') && /aria-selected="true"[^>]*data-hub="friends"|data-hub="friends"[^>]*aria-selected="true"/.test(p.html()));
    const markup=p.html(), groups=[...markup.matchAll(/<div class="hubgroup"([^>]*)>([\s\S]*?)<\/div>\s*(?=<div class="hubgroup"|<div class="optrow"|<div class="panel" style="cursor:pointer;border-color:var\(--gold\)")/g)];
    check('only the chosen menu group is visible', groups.length === 4 && groups.filter(g => !/\bhidden\b/.test(g[1])).length === 1);
    check('the friends section contains the friend match', groups.some(g => !/\bhidden\b/.test(g[1]) && /id="gofr"/.test(g[2])));
    const m=p.all('[data-hub]').findIndex(x=>x.dataset.hub==='matches'); if(m>=0)p.press('[data-hub]',m);
    check('matches can be selected without losing friend-match access', m>=0 && p.run('FL_MENU_GROUP === "matches"') && p.has('#gofr') && p.has('#goghost'));

  }

  {
    const p=makePage();
    p.run('S = newSave("Test Player", "CF", "poacher", "southeuro"); S.matchday = 18; S.cup.alive = false; S.myStats.ratings = [8]; S.transferRequest = true; save()');
    p.show('homeScreen'); p.press('#newseason');
    const first=p.run('({entries:S.career.seasons.length, gp:S.gp, pending:!!S.seasonOffer})');
    check('season-end transfer choice is saved before leaving the screen', first.pending && JSON.parse(p.store.footballLegendSave_v1).seasonOffer != null);
    const restarted=makePage({storage:{footballLegendSave_v1:p.store.footballLegendSave_v1}});
    restarted.run('load()'); restarted.show('homeScreen'); restarted.press('#newseason');
    const stay=restarted.all('[data-offer]').findIndex(x=>x.dataset.offer==='stay'); if(stay>=0) restarted.press('[data-offer]',stay);
    check('a transfer decision survives restart and can finish the season', stay>=0 && restarted.run('S.season === 2 && S.career.seasons.length === 1 && !S.seasonOffer'));

    p.run('flBack()'); p.tick();
    if (p.has('#newseason')) p.press('#newseason');
    const second=p.run('({entries:S.career.seasons.length, gp:S.gp})');
    check('reopening a season-end choice does not award the season twice', first.entries === 1 && second.entries === first.entries && second.gp === first.gp);
    const idx=p.all('[data-offer]').findIndex(x=>x.dataset.offer==='stay'); if(idx>=0)p.press('[data-offer]',idx);
    check('a reopened transfer choice can finish season two once', idx>=0 && p.run('S.season === 2 && !S.seasonOffer && S.career.seasons.length === 1'));
  }

  {
    const p=makePage(); p.run('ML.enter()'); p.tick();
    if(p.has('#mlgo')) { p.press('#mlgo'); p.press('[data-wleg]',3); }
    p.run('render(() => mlTrainScreen(M.squad[0].id))'); p.tick();
    const opened=p.press('#trshop');
    check('the training screen links directly to trainer purchases', opened && p.all('[data-buytr]').length === 3);
  }

  {
    const p = makePage();
    const available = p.run('typeof flDailyRecord === "function" && typeof flDailyClaim === "function"');
    check('daily inbox rewards are available to both careers', available);
    if (available) {
      p.run('localStorage.removeItem("flDailyRewards_v1"); S = newSave("Test", "CF", "poacher", "africa"); save(); mlNewSave("africa", "Test FC", "daily-test")');
      p.run('flDailyRecord("2030-04-01"); flDailyRecord("2030-04-01")');
      check('a date creates exactly one pending daily reward', p.run('flDailyRead().entries.length === 1'));
      let before=p.run('({gp:S.gp,budget:M.budget})');
      p.run('flDailyClaim("2030-04-01", "bal"); flDailyClaim("2030-04-01", "ml")');
      const first=p.run('({gp:S.gp,budget:M.budget})');
      check('day one pays both modes the approved amounts', first.gp === before.gp+125 && Math.abs(first.budget-before.budget-0.1)<0.00001);
      p.run('flDailyClaim("2030-04-01", "bal"); flDailyClaim("2030-04-01", "ml")');
      check('claiming twice does not pay either mode twice', p.run('S.gp') === first.gp && p.run('M.budget') === first.budget);
      p.run('flDailyRecord("2030-04-02"); flDailyRecord("2030-04-04")');
      check('a missed day restarts the seven day cycle', p.run('flDailyRead().entries.at(-1).day === 1'));
      p.run('flDailyRecord("2030-04-03")');
      check('moving the clock backwards does not create another reward', p.run('flDailyRead().entries.length === 3'));
      const second=p.run('flDailyRead()'); second.entries[0].bal=false; second.entries[0].ml=false;
      p.store.flDailyRewards_v1=JSON.stringify(second);
      p.run('flDailyClaim("2030-04-01", "bal"); flDailyClaim("2030-04-01", "ml")');
      check('retry after an interrupted inbox update does not repay either saved career', p.run('S.gp') === first.gp && p.run('M.budget') === first.budget);
      p.run('localStorage.removeItem("footballLegendML_v1")');
      check('a missing ML career does not consume its reward', p.run('flDailyClaim("2030-04-02", "ml") === false && !flDailyRead().entries[1].ml'));
      p.show('newsInboxScreen'); check('the inbox exposes unclaimed daily rewards', p.has('[data-daily]'));

      const re=makePage({storage:p.store});
      check('a restart keeps pending rewards and does not repeat completed claims', re.run('typeof flDailyRead === "function" && flDailyRead().entries.length === 3 && flDailyRead().entries[0].bal && flDailyRead().entries[0].ml'));
    }
  }

  {
    const p=makePage();
    if (p.run('typeof flDailyRecord === "function"')) {
      p.run('localStorage.removeItem("flDailyRewards_v1"); S = newSave("Test", "CF", "poacher", "africa"); S.lastLogin = new Date(2030,3,1).toDateString(); S.loginStreak = 3; save(); flDailyRecord("2030-04-01")');
      check('migration does not award BaL twice when it was already paid today', p.run('flDailyRead().entries[0].bal && flDailyClaim("2030-04-01", "bal") === false'));
      p.run('localStorage.removeItem("flDailyRewards_v1"); S.lastLogin=null; flDailyRecord("2030-04-01"); flDailyRecord("2030-04-02"); flDailyRecord("2030-04-03"); flDailyRecord("2030-04-04"); flDailyRecord("2030-04-05"); flDailyRecord("2030-04-06"); flDailyRecord("2030-04-07")');
      const b=p.run('({gp:S.gp,lc:S.nl})'); p.run('flDailyClaim("2030-04-07", "bal")');
      check('day seven pays the approved BaL coin bonus', p.run('S.gp') === b.gp+250 && p.run('S.nl') === b.lc+5);
      p.run('flDailyRecord("2030-04-08")');
      check('the calendar cycles back to day one after seven days', p.run('flDailyRead().day === 1'));
      p.run('S = null; mlNewSave("africa", "Test FC", "daily-test"); flDailyClaim("2030-04-07", "ml")');
      check('day seven pays the approved ML coin bonus', p.run('M.lc === 22 && Math.abs(M.budget - 8.3)<0.00001'));
      p.run('S = newSave("Test", "CF", "poacher", "africa"); save(); globalThis.savedSetter = localStorage.setItem; localStorage.setItem = (key, value) => { if (key === "footballLegendSave_v1") throw new Error("storage failed"); savedSetter(key,value); }');
      const before=p.run('S.gp'); let threw=false; try { p.run('flDailyClaim("2030-04-08", "bal")'); } catch (_) { threw=true; }
      p.run('localStorage.setItem = savedSetter');
      check('a failed save cannot consume a reward or leave an unsaved credit', !threw && p.run('S.gp') === before && p.run('!flDailyRead().entries.at(-1).bal'));
    }
  }

  {
    const p=makePage();
    if (p.run('typeof flDailyRead === "function"')) {
      p.store.flDailyRewards_v1=JSON.stringify({last:'2030-04-01',day:1,entries:[{date:'<img src=x onerror=alert(1)>',day:1,bal:false,ml:false}]});
      p.show('newsInboxScreen');
      check('damaged daily reward data cannot inject HTML in the inbox', !p.html().includes('<img src=x'));
    }
  }

  {
    const p=makePage();
    if (p.run('typeof flDailyRecord === "function"')) {
      p.run('localStorage.removeItem("flDailyRewards_v1"); S=newSave("Test", "CF", "poacher", "africa"); save(); mlNewSave("africa", "Test FC", "daily-ui"); flDailyRecord("2031-01-01")');
      p.show('newsInboxScreen'); const i=p.all('[data-daily]').findIndex(e => e.dataset.daily === '2031-01-01:bal');
      const gp=p.run('S.gp'); if(i>=0)p.press('[data-daily]',i);
      check('the inbox claim button actually credits the selected career', i>=0 && p.run('S.gp')===gp+125 && p.run('flDailyRead().entries[0].bal'));
      p.run('localStorage.removeItem("flDailyRewards_v1"); S=null; flDailyRecord("2031-03-01")');
      p.run('S=newSave("Test", "CF", "poacher", "africa"); S.lastLogin=new Date(2031,2,1).toDateString(); S.loginStreak=1; save()');
      const prior=p.run('S.gp'); p.run('flDailyClaim("2031-03-01", "bal")');
      check('a legacy career restored after boot is not paid twice on migration', p.run('S.gp')===prior && p.run('flDailyRead().entries[0].bal'));
    }
  }

  {
    const p=makePage(); p.ctx.Cloud.enabled=()=>true; p.ctx.Cloud.signedIn=()=>true;
    p.ctx.Cloud.shortCode=(action,kind,value)=>Promise.resolve(action==='create' ? {ok:true,code:'123456'} : {ok:true,payload:p.run('frEnc({v:3,hn:"Host FC",hshort:"HFC",hs:70,hm:"balanced",hstl:"possession",hf:0,hh:true,sb:5,x:12})')});
    p.show('friendlyScreen'); p.press('[data-frc]',0); p.press('#frgen');
    check('a friend challenge offers an optional short online code', p.has('#frshort'));
    if (p.has('#frshort')) { p.press('#frshort'); await p.settle(4); check('the generated online friend code is shown', /123456/.test(p.all('#frshortout')[0].textContent)); }
    p.press('[data-frtab]',1); if(p.has('#frin'))p.all('#frin')[0].value='123456'; p.press('#frdecode'); await p.settle(4);
    check('a short friend code opens the same challenge screen', /Host FC/.test(p.text()) && p.has('#frplay'));
    p.show('settingsScreen');
    check('backup settings offer a short code without removing the offline backup', p.has('#shortbackup') && p.has('#mkbak') && p.has('#rsbak'));
    let restores=0; p.ctx.Cloud.restoreCloudSave=()=>{restores++;}; p.ctx.Cloud.accountId=()=> 'acct-a';
    p.all('#shortbakin')[0].value='123456'; p.ctx.Cloud.shortCode=()=>Promise.resolve({ok:false,error:'not_found'});
    p.press('#shortrestore'); await p.settle(4); check('an invalid backup code never starts restore', restores===0);
    p.ctx.Cloud.shortCode=()=>Promise.resolve({ok:true}); p.press('#shortrestore'); await p.settle(4);
    check('a valid backup code reaches the existing confirmation-based cloud restore', restores===1);
    let finish; p.ctx.Cloud.shortCode=()=>new Promise(r=>{finish=r}); p.press('#shortrestore'); p.ctx.Cloud.accountId=()=> 'acct-b'; finish({ok:true}); await p.settle(4);
    check('changing accounts during code verification never starts a restore', restores===1);
    p.ctx.Cloud.accountId=()=> 'acct-a'; let finishLater; p.ctx.Cloud.shortCode=()=>new Promise(r=>{finishLater=r});
    p.press('#shortrestore'); p.show('menuScreen'); finishLater({ok:true}); await p.settle(4);
    check('leaving backup settings cancels the pending restore action', restores===1);


    p.run('globalThis.frBad = frEnc({v:3,hn:"<img src=x>",hshort:"HFC",hs:70,hm:"balanced"})');
    check('friend code data cannot inject markup into the match screen', p.run('frDec(frBad) === null'));
    const longCode=p.run('frEnc({v:2,hn:"Old FC",hshort:"OLD",hs:70,hm:"balanced",hstl:"possession",x:10})');
    p.ctx.Cloud.signedIn=()=>false;
    const old=await p.ctx.flResolveFriend(longCode);
    check('existing offline friend codes work without sign-in or a server', old && old.hn==='Old FC');
    const blocked=await p.ctx.flResolveFriend('123456');
    check('a short friend code requires account sign-in', blocked === null);

  }

  {
    const user={id:'test-account',email:'test@example.com'}; let cloudCareer={name:'Cloud player',season:4,matchday:2}, authChange;
    const fake={createClient:()=>({auth:{onAuthStateChange(cb){authChange=cb},getSession:async()=>({data:{session:{user,access_token:'token'}}}),getUser:async()=>({data:{user}})},
      from: table=>({select:()=>({eq:()=>({maybeSingle:async()=> table==='saves' ? {data:{bal_save:cloudCareer},error:null} : {data:null,error:null}})})})})};
    let p=null; try { p=makePage({preserveLexical:true,supabase:fake}); } catch (_) {}
    check('the app boots with real lexical declarations and a usable default menu', !!p && p.has('[data-hub]') && p.run('FL_MENU_GROUP === "careers"'));
    if (p) {
      await p.settle(6); cloudCareer=p.run('newSave("Cloud player", "CF", "poacher", "africa")'); cloudCareer.season=4;
      p.run('S=newSave("Local player", "CF", "poacher", "africa"); save()');
      const sent=[]; p.ctx.fetch=async (_url,request)=>{const body=JSON.parse(request.body); sent.push(body); return {status:200,text:async()=>JSON.stringify(body.mode==='pull'?{save:null,gifts:[]}:{ok:true})};};
      await p.ctx.Cloud.syncNow();
      check('manual cloud sync sees a real lexical BaL career', sent.some(x=>x.mode==='bal' && x.save.name==='Local player'));
      sent.length=0; p.run('Date = class extends Date { static now() { return 9999999999999; } }; Cloud.autoSync("bal")'); p.advance(50000); await p.settle(8);
      check('automatic cloud sync sees a real lexical BaL career', sent.some(x=>x.mode==='bal' && x.save.name==='Local player'));
      p.run('S.mdLock={key:"live"}'); let confirmations=0; p.ctx.confirm=()=>{confirmations++;return true};
      check('a live BaL match is detected with lexical save state', p.run('flInMatch() === true'));
      await p.ctx.Cloud.restoreCloudSave();
      check('cloud restore never overwrites an active match', confirmations===0 && p.run('S.name === "Local player" && !!S.mdLock') && JSON.parse(p.store.footballLegendSave_v1).name === 'Local player');
      p.run('S.mdLock=null'); await p.ctx.Cloud.restoreCloudSave();
      check('cloud restore writes the selected career when S is a global lexical binding', JSON.parse(p.store.footballLegendSave_v1).name === 'Cloud player' && p.run('S.name') === 'Cloud player');
      p.run('S=newSave("Local player", "CF", "poacher", "africa"); save()'); confirmations=0;
      p.ctx.fetch=async (_url,request)=>{const body=JSON.parse(request.body);return {status:200,text:async()=>JSON.stringify(body.mode==='pull'?{save:{bal_save:cloudCareer},gifts:[]}:{ok:true})};};
      authChange('SIGNED_IN',{user,access_token:'token'}); p.tick(); await p.settle(12);
      check('sign-in restore applies the chosen cloud career with lexical state', confirmations===1 && p.run('S.name')==='Cloud player' && JSON.parse(p.store.footballLegendSave_v1).name==='Cloud player');
      p.run('S=newSave("Local player", "CF", "poacher", "africa"); S.mdLock={key:"live"}; save()'); confirmations=0;
      authChange('SIGNED_IN',{user,access_token:'token'}); p.tick(); await p.settle(12);
      check('sign-in never restores a cloud save during a live match', confirmations===0 && p.run('S.name === "Local player" && !!S.mdLock'));

    }
  }

  /* round 1 (docs/DESIGN-ROUND-1.md): motion, legibility. Static checks on the shipped text. */
  {
    const css = fs.readFileSync('./style.css', 'utf8'), app = fs.readFileSync('./app.js', 'utf8');
    // 1A: the OS setting and the in-game switch both stop every CSS animation
    check('1A: the OS reduced-motion setting stops every animation', /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*[^{]*\{[^}]*animation:\s*none/.test(css));
    check('1A: the in-game Reduce motion switch stops every animation', /html\.rm\s+\*[^{]*\{[^}]*animation:\s*none/.test(css));
    check('1A: the switch is on the settings screen', /id="tgmotion"/.test(app));
    check('1A: the saved switch is applied at start-up', /documentElement\.classList\.toggle\("rm",\s*!!getSet\(\)\.reduceMotion\)/.test(app));
    // 1B: no text is set below 0.75rem
    const small = [...css.matchAll(/font-size:\s*(\.\d+|\d+\.\d+)rem/g)].map(m => +m[1]).filter(v => v < 0.75);
    check('1B: no font-size below 0.75rem in style.css', small.length === 0, small.length + ' declarations below 0.75rem');
    // 1C: enough commentary variety for saves, misses and goals, and no dash in the pools (house style)
    const pool = app.match(/const COMMENT = (\{[\s\S]*?\n\});/), C = pool ? vm.runInNewContext('(' + pool[1] + ')') : {};
    check('1C: saves, misses and goals each have at least five lines', ['save', 'miss', 'goalUs', 'goalOpp'].every(k => (C[k] || []).length >= 5), ['save', 'miss', 'goalUs', 'goalOpp'].map(k => k + ' ' + (C[k] || []).length).join(', '));
    check('1C: the commentary pools use no em or en dash', !!pool && !/[\u2013\u2014]/.test(pool[1]));
    // 2: canvas motion. Reduce motion shows the still outcome card and the still replay frame (docs/DESIGN-ROUND-1.md)
    check('2: one reduced-motion check reads the in-game switch and the OS setting', /function flReduceMotion\(\)[\s\S]{0,220}classList\.contains\("rm"\)[\s\S]{0,220}prefers-reduced-motion/.test(app));
    check('2: the 3D cutscene jumps to its last frame, the outcome card, when motion is reduced', /f = flReduceMotion\(\) \? TOTAL : /.test(app));
    check('2: the goal replay holds its still last frame when motion is reduced', /const t = flReduceMotion\(\) \? 1 : Math\.min\(1, R\.t \/ R\.dur\)/.test(app) && /t >= 1 && flReduceMotion\(\)/.test(app));
  }

  console.log('\n' + '-'.repeat(58));
  console.log(pass + ' passed, ' + fails.length + ' failed');
  if (fails.length) { fails.forEach(f => console.log('FAIL  ' + f)); process.exit(1); }
  process.exit(0);
})().catch(e => { console.log('0 passed, 1 failed\nFAIL  the suite itself threw: ' + (e && e.stack || e)); process.exit(1); });

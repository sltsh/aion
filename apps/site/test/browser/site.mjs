// Production-browser checks. Each case keeps its result and a screenshot, including failures.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const engines = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = (process.env.SITE_URL || 'http://127.0.0.1:4192').replace(/\/$/, '');
const output = process.env.EVIDENCE_DIR || '/tmp/aion-site-evidence';
const filter = process.env.CASE_FILTER ? new RegExp(process.env.CASE_FILTER) : null;
const widths = [1920, 1440, 1100, 900, 768, 600, 390, 320];
const opposite = (theme) => theme === 'dark' ? 'light' : 'dark';
await mkdir(output, { recursive: true });

const settled = async (page) => {
  await page.waitForFunction(() => !document.querySelector('.splash-intro') && !document.documentElement.hasAttribute('data-intro') && !document.documentElement.hasAttribute('data-theme-transition'));
  // After a change of scheme the seam comes back a moment later than the page.
  await page.evaluate(async () => { await document.fonts.ready; const share = () => document.querySelector('[data-hero]')?.dataset.heroShare; for (let last, same = 0; same < 4; last = share()) { await new Promise((next) => { setTimeout(next, 20); }); same = share() === last ? same + 1 : 0; } });
};
/** Skips the first-visit intro, for cases about something else. */
const seen = (page) => page.addInitScript(() => { try { sessionStorage.setItem('aion-site-intro', 'seen'); } catch { /* Storage can be unavailable. */ } });
const themeState = (page) => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, near: document.querySelector('[data-hero-base]').dataset.theme, far: document.querySelector('[data-hero-far]').dataset.theme, share: Number(document.querySelector('[data-hero]').dataset.heroShare), toggles: [...document.querySelectorAll('[data-scheme-toggle], [data-scheme-picture]')].map((face) => face.getAttribute('aria-checked')) }));
const consistent = async (page, theme) => {
  const state = await themeState(page);
  assert.deepEqual({ theme: state.theme, near: state.near, far: state.far, toggles: state.toggles }, { theme, near: theme, far: opposite(theme), toggles: Array(3).fill(String(theme === 'light')) });
};
/** What the intro paints, beside the dark scheme's own values. */
const introColours = (page) => page.evaluate(() => {
  const paint = (element) => element && getComputedStyle(element).backgroundColor;
  const dark = (name) => { const probe = document.createElement('i'); probe.dataset.theme = 'dark'; probe.style.background = `var(${name})`; document.body.append(probe); const colour = paint(probe); probe.remove(); return colour; };
  return { pending: document.documentElement.dataset.intro, html: paint(document.documentElement), body: paint(document.body), slat: paint(document.querySelector('.splash-intro__slat')), ground: dark('--n-editor'), keyword: dark('--s-keyword') };
});
const overflow = async (page) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'horizontal overflow');
const screenshotName = (id) => id.replace(/[^a-z0-9-]/gi, '-');
/** Chooses an app the way a visitor does. */
const pick = async (page, id) => { await page.locator('[data-pick]').click(); await page.locator(`a[data-app="${id}"]`).click(); };
const inView = (page, id) => page.evaluate((id) => { const box = document.getElementById(id).getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0; }, id);

// The headline caret's endless blink is ambient; every other running animation counts as motion.
const motionProbe = () => {
  const raf = window.requestAnimationFrame.bind(window);
  const running = () => document.getAnimations().filter((a) => a.playState === 'running' && a.animationName !== 'blink').map((a) => `${a.constructor.name}:${a.transitionProperty || a.animationName || a.id || 'animation'}:${a.effect?.target?.getAttribute?.('class') ?? a.effect?.pseudoElement ?? ''}`);
  const share = () => Number(document.querySelector('[data-hero]')?.dataset.heroShare ?? 0);
  const boxes = () => Object.fromEntries(['[data-hero]', '[data-hero-handle]', '.code-input', '#palette', '#install', '#why'].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return [s, r ? [r.x, r.y, r.width, r.height] : null]; }));
  window.__transitions = [];
  const stamp = () => performance.now() - (window.__t0 ?? 0), start = Document.prototype.startViewTransition;
  if (start) Document.prototype.startViewTransition = function (update) { window.__transitions.push({ start: stamp() }); return start.call(this, update); };
  const each = (ms, visit) => new Promise((resolve) => { const from = performance.now(); const step = () => { visit(); if (performance.now() - from < ms) raf(step); else resolve(); }; raf(step); });
  window.__resizeProbe = {
    running, share,
    /** Every animation seen running on any frame for `ms`. */
    async started(ms) { const names = new Set(); await each(ms, () => running().forEach((name) => names.add(name))); return [...names]; },
    /** How far anything moves, and how often the page is written, over `ms`. */
    async still(ms) {
      let mutations = 0, move = { delta: 0 }; const names = new Set(), first = boxes();
      const observer = new MutationObserver((records) => { mutations += records.length; });
      observer.observe(document.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
      await each(ms, () => { for (const [key, now] of Object.entries(boxes())) { const from = first[key], delta = from && now ? Math.max(...now.map((value, i) => Math.abs(value - from[i]))) : from === now ? 0 : Infinity; if (delta > move.delta) move = { key, delta }; } running().forEach((name) => names.add(name)); });
      observer.disconnect(); return { move, mutations, running: [...names] };
    },
    /** Follows the seam from `t0` until it rests, and says when it reached the far edge. */
    async end(t0) {
      let value = share(), arrived, quiet = 0, previous; const intervals = [], clock = window.requestAnimationFrame;
      let paintTime; window.requestAnimationFrame = (callback) => clock((t) => { paintTime = t; callback(t); });
      // The seam can leave the far edge in the frame it arrives there.
      const observer = new MutationObserver((records) => { const next = share(); if (next !== value) { value = next; quiet = 0; if (next >= 1 || records.some((record) => Number(record.oldValue) >= 1)) arrived ??= (paintTime ?? performance.now()) - t0; } });
      observer.observe(document.querySelector('[data-hero]'), { attributes: true, attributeOldValue: true, attributeFilter: ['data-hero-share'] });
      return new Promise((resolve) => { const step = (t) => { if (previous !== undefined) intervals.push(t - previous); previous = t; quiet = running().length || document.documentElement.hasAttribute('data-theme-transition') ? 0 : quiet + 1; if (quiet >= 5 || performance.now() - t0 > 6000) { observer.disconnect(); intervals.sort((a, b) => a - b); resolve({ arrived, end: t - t0, share: value, frame: intervals[Math.floor(intervals.length / 2)] ?? 1000 / 60 }); } else raf(step); }; raf(step); });
    },
  };
};
const assertStill = (still, label) => {
  assert.ok(still.move.delta <= .5, `${label}: a box moved ${JSON.stringify(still.move)}`);
  assert.deepEqual(still.running, [], `${label}: animation running`);
  assert.equal(still.mutations, 0, `${label}: the page is still being written`);
};
// Installed before the bootstrap: mutation clocks and rAF samples survive actual bfcache restoration.
const introProbe = () => {
  const probe = window.__introProbe = { documentId: `${performance.timeOrigin}`, frames: [], events: [], pageshows: [], pendingAt: null, insertedAt: null, gateReleasedAt: null, removedAt: null };
  const type = () => performance.getEntriesByType('navigation')[0]?.type;
  const opacity = el => el ? Number(getComputedStyle(el).opacity) : 0;
  const visible = el => { if (!el) return false; const style = getComputedStyle(el), r = el.getBoundingClientRect(); return style.visibility === 'visible' && style.display !== 'none' && opacity(el) > 0 && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  probe.sample = t => {
    const app = document.querySelector('#app'), hero = document.querySelector('[data-hero]'), overlay = document.querySelector('.splash-intro');
    const backdropOpacity = opacity(overlay?.querySelector('.splash-intro__backdrop'));
    const appVisible = visible(app), heroVisible = appVisible && visible(hero);
    return { t, navigationType: type(), pending: document.documentElement?.dataset.intro === 'pending', appVisible, heroVisible, heroPaint: heroVisible && (!overlay || backdropOpacity < .999), overlay: !!overlay, overlayOpacity: opacity(overlay), introPaint: visible(overlay), backdropOpacity, plateOpacity: opacity(overlay?.querySelector('.splash-intro__plate')), slats: [...document.querySelectorAll('[data-intro-slat]')].map(e => opacity(e)), share: Number(hero?.dataset.heroShare ?? 0) };
  };
  const observer = new MutationObserver(() => {
    const t = performance.now(), pending = document.documentElement?.dataset.intro === 'pending', overlay = !!document.querySelector('.splash-intro');
    if (pending && probe.pendingAt === null) { probe.pendingAt = t; probe.events.push({ event: 'pending', t }); }
    if (overlay && probe.insertedAt === null) { probe.insertedAt = t; probe.events.push({ event: 'overlay-inserted', t }); }
    if (!pending && probe.pendingAt !== null && probe.gateReleasedAt === null) { probe.gateReleasedAt = t; probe.events.push({ event: 'gate-released', t }); }
    if (!overlay && probe.insertedAt !== null && probe.removedAt === null) { probe.removedAt = t; probe.events.push({ event: 'overlay-removed', t }); }
  });
  observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-intro'] });
  addEventListener('pageshow', e => probe.pageshows.push({ t: performance.now(), persisted: e.persisted, navigationType: type() }));
  const frame = t => { probe.frames.push(probe.sample(t)); if (probe.frames.length < 900) requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
};
const exitFrameProbe = () => {
  const probe = window.__exitFrames = { insertedAt: null, gateReleasedAt: null, removedAt: null, frames: [] };
  const check = t => {
    if (probe.insertedAt === null && document.querySelector('.splash-intro')) probe.insertedAt = t;
    if (probe.insertedAt !== null && probe.gateReleasedAt === null && !document.documentElement.hasAttribute('data-intro')) probe.gateReleasedAt = t;
    if (probe.insertedAt !== null && probe.removedAt === null && !document.querySelector('.splash-intro')) probe.removedAt = t;
  };
  new MutationObserver(() => check(performance.now())).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-intro'] });
  const frame = t => { check(t); probe.frames.push(t); if (probe.removedAt === null || t < probe.removedAt + 100) requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
};
const introEvidence = page => page.evaluate(() => { const { sample, ...probe } = window.__introProbe; return probe; });
const assertIntroFirstPaint = probe => {
  assert.notEqual(probe.pendingAt, null, 'bootstrap did not set pending');
  assert.notEqual(probe.insertedAt, null, 'client did not play the intro');
  const before = probe.frames.filter(f => f.t < probe.insertedAt);
  assert.ok(before.every(f => !f.appVisible), 'content flashed before the overlay');
  const first = probe.frames.find(f => f.overlay);
  assert.ok(first?.pending && !first.appVisible, 'the first overlay frame did not hide the page');
};
/** What the live editor shows, and whether the picture in the other scheme agrees. */
const editorState = (page) => page.evaluate(() => {
  const panes = [...document.querySelectorAll('[data-code] .code-lines')], text = (pane) => [...pane.children].map((row) => row.textContent === ' ' ? '' : row.textContent).join('\n');
  return { language: document.querySelector('[data-language]').value, names: [...document.querySelectorAll('[data-language-name]')].map((e) => e.textContent), tabs: [...document.querySelectorAll('[data-tab]')].map((e) => e.textContent), same: panes[0].innerHTML === panes[1].innerHTML, drawn: text(panes[0]), typed: document.querySelector('.code-input').value, coloured: panes[0].querySelectorAll('[class^="t-"]').length, percent: [...document.querySelectorAll('[data-percent]')].reduce((sum, e) => sum + parseInt(e.textContent, 10), 0) };
});
const agrees = (state, language) => {
  assert.equal(state.language, language); assert.equal(state.drawn, state.typed, 'the drawn code differs from the text field'); assert.ok(state.same, 'the two layers differ');
  assert.equal(new Set(state.tabs).size, 1); assert.ok(state.coloured > 3, 'the code has no colours'); assert.ok(Math.abs(state.percent - 100) <= 4, `shares add up to ${state.percent}%`);
};
const coloured = (page, language) => page.waitForFunction((language) => document.querySelector('[data-language]').value === language && document.querySelectorAll('[data-hero-base] .code-lines [class^="t-"]').length > 3, language);
/** How far the unseen text sits from the drawn text: a mirror of the field's own metrics against the drawn rows. */
const alignment = (page) => page.evaluate(() => {
  const field = document.querySelector('.code-input'), box = field.getBoundingClientRect(), style = getComputedStyle(field), view = document.querySelector('[data-hero-base] [data-code]');
  const mirror = document.createElement('div'); mirror.textContent = field.value;
  Object.assign(mirror.style, { position: 'fixed', visibility: 'hidden', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, boxSizing: 'border-box', padding: style.padding, font: style.font, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, tabSize: style.tabSize, whiteSpace: style.whiteSpace, overflowWrap: style.overflowWrap });
  document.body.append(mirror);
  const corner = (node, offset) => { const range = document.createRange(); range.setStart(node, offset); range.setEnd(node, offset + 1); const r = range.getBoundingClientRect(); return [r.left, r.top]; };
  const locate = (row, column) => { const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT); for (let node; (node = walker.nextNode());) { if (column < node.length) return corner(node, column); column -= node.length; } return null; };
  let worst = 0, checked = 0, at = 0; const lines = field.value.split('\n'), rows = view.querySelector('.code-lines').children;
  lines.forEach((line, index) => {
    for (const column of [0, line.length - 1]) if (line.length && index < 40) {
      const a = corner(mirror.firstChild, at + column), b = locate(rows[index].firstElementChild, column);
      worst = Math.max(worst, Math.abs(a[0] - field.scrollLeft - b[0]), Math.abs(a[1] - field.scrollTop - b[1])); checked += 1;
    }
    at += line.length + 1;
  });
  mirror.remove(); return { worst, checked };
});
/** Replaces the whole field the way a paste does. Only Chromium lets a test read the clipboard. */
const paste = async (page, name, code) => {
  await page.locator('button[data-own]').click();
  assert.ok(await page.evaluate(() => { const field = document.querySelector('.code-input'); return document.activeElement === field && field.selectionEnd - field.selectionStart === field.value.length; }), 'the button did not select the code');
  if (name === 'chromium') { await page.evaluate((code) => navigator.clipboard.writeText(code), code); await page.keyboard.press('Control+v'); }
  else await page.evaluate((code) => { const field = document.querySelector('.code-input'); field.dispatchEvent(new Event('paste')); field.setRangeText(code, 0, field.value.length, 'end'); field.dispatchEvent(new Event('input', { bubbles: true })); }, code);
};
const PASTED = {
  python: 'import os\nfrom pathlib import Path\n\ndef size(path: Path) -> int:\n    total = 0\n    for f in path.rglob("*"):\n        total += f.stat().st_size\n    return total\n',
  css: '.a {\n  color: red;\n  padding: 4px;\n}\n',
  html: '<!doctype html>\n<html><body><img src=x onerror="window.injected=1"><script>window.injected=1</script></body></html>\n',
};

async function engineRun(name) {
  const dir = `${output}/${name}`; await mkdir(dir, { recursive: true }); const rows = []; let browser;
  try { browser = await engines[name].launch(); } catch (error) { const result = { browser: name, unavailable: String(error), rows }; await writeFile(`${dir}/results.json`, JSON.stringify(result, null, 2)); return result; }
  const version = browser.version(), started = Date.now();
  async function run(id, options, action) {
    if (filter && !filter.test(id)) return;
    const row = { id, browser: name, version, passed: false, artifacts: [], measurements: {} };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark', reducedMotion: 'reduce', ...options, ...(name === 'chromium' && options.javaScriptEnabled !== false ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) });
    const page = await context.newPage(), errors = []; context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message))); page.on('pageerror', (e) => errors.push(e.message)); page.setDefaultTimeout(7000);
    const capture = async (label = id, fullPage = false) => { const path = `${dir}/${screenshotName(label)}.png`; await page.screenshot({ path, fullPage }); row.artifacts.push(path); };
    let deadline;
    try {
      await Promise.race([action(page, context, row, capture), new Promise((_, reject) => { deadline = setTimeout(() => reject(new Error('Case exceeded 30 s')), 30000); })]);
      assert.deepEqual(errors, [], 'page errors'); if (!row.artifacts.length) await capture(); row.passed = true;
    } catch (error) {
      row.error = String(error.stack || error); row.pageErrors = errors; try { await capture(`${id}-failure`); } catch (captureError) { row.captureError = String(captureError); }
      console.error(`${name}/${id}: FAIL ${error.message}`);
    } finally { clearTimeout(deadline); rows.push(row); await context.close(); await writeFile(`${dir}/results.json`, JSON.stringify({ browser: name, version, rows }, null, 2)); }
  }
  try {
    // The page at rest, at every width and in both schemes.
    for (const scheme of ['dark', 'light']) for (const width of widths) await run(`page-${scheme}-${width}`, { viewport: { width, height: 1000 }, colorScheme: scheme }, async (p, _c, row, capture) => {
      await p.goto(base); await settled(p); await overflow(p); await consistent(p, scheme);
      await p.evaluate(async () => { document.querySelectorAll('img[loading="lazy"]').forEach((image) => { image.loading = 'eager'; }); await Promise.all([...document.images].map((image) => image.decode().catch(() => {}))); });
      await capture(row.id, true);
      const hero = row.measurements.hero = await p.locator('[data-hero]').evaluate((hero) => {
        const near = hero.querySelector('[data-hero-base]'), far = hero.querySelector('[data-hero-far]'), box = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
        const pairs = ['.site-nav', '.slt-switch', '.source-link', '.hero-headline', '.hero-sub', '.hero-primary', '.hero-secondary.on-wide', '.hero-secondary.on-phone', '.code-window', '.code-tab', '.code-own', '.code-line:nth-child(9) > span', '.code-status > span:nth-child(2)', ...[1, 2, 3, 4, 5, 6].map((n) => `.code-file:nth-of-type(${n})`)];
        const headline = getComputedStyle(near.querySelector('.hero-headline')), handle = box(hero.querySelector('[data-hero-handle]')), controls = [...near.querySelectorAll('a, button, select')].filter((e) => e.getClientRects().length).map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent.slice(0, 20), box: box(e) }));
        return { apart: pairs.map((s) => { const a = box(near.querySelector(s)), b = box(far.querySelector(s)); return { s, delta: Math.max(...a.map((value, i) => Math.abs(value - b[i]))) }; }).filter((pair) => pair.delta >= 1), weight: headline.fontWeight, family: headline.fontFamily, size: box(hero), clip: getComputedStyle(far).clipPath, handle, controls, farIds: far.querySelectorAll('[id], a, button').length };
      });
      assert.deepEqual(hero.apart, [], 'the two layers do not line up'); assert.equal(hero.weight, '900'); assert.match(hero.family, /^"?Big Shoulders Display/); assert.equal(hero.farIds, 0);
      if (width > 600) assert.ok(Math.abs(Number([...hero.clip.matchAll(/(-?[\d.]+)px/g)].at(-1)[1]) - hero.size[3]) < .02, 'clip height differs from the hero');
      assert.equal(hero.handle[2] > 0, width > 600, 'the seam handle belongs to screens wider than a phone');
      assert.ok(hero.handle[0] >= 0 && hero.handle[0] + hero.handle[2] <= width + 1, `seam handle leaves the page ${hero.handle}`);
      const covered = hero.controls.filter(({ box: [x, y, w, h] }) => { const [hx, hy, hw, hh] = hero.handle; return hx < x + w - 1 && hx + hw > x + 1 && hy < y + h - 1 && hy + hh > y + 1; });
      assert.deepEqual(covered.map((control) => control.name), [], 'the seam handle covers a control');
      const layout = row.measurements.layout = await p.evaluate(() => {
        const columns = (selector) => getComputedStyle(document.querySelector(selector)).gridTemplateColumns.split(' ').length, box = (e) => e.getBoundingClientRect();
        const clipped = [...document.querySelectorAll('h1, h2, h3, p, .slt-action, .slt-second, .tone, .percent, .site-foot a, .roles b')].filter((e) => { const r = box(e); return r.width && !e.closest('[data-hero-far], .every-colour, .page-status, .app-picture') && (r.left < -1 || r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'); }).map((e) => e.className || e.textContent.slice(0, 30));
        const squashed = [...document.querySelectorAll('header img, .site-bar img, h2 img, footer img')].filter((e) => e.getClientRects().length && getComputedStyle(e).objectFit !== 'cover' && Math.abs(box(e).width / box(e).height / (e.naturalWidth / e.naturalHeight) - 1) > .03).map((e) => e.src);
        return { squashed, roles: columns('.roles'), beside: box(document.querySelector('.stage-view')).left > box(document.querySelector('.stage-steps')).right, clipped, strip: [...document.querySelectorAll('.strip i')].reduce((sum, e) => sum + Number(getComputedStyle(e).flexGrow), 0), shots: [...document.querySelectorAll('.shot')].filter((e) => e.getClientRects().length).map((e) => e.naturalWidth > 0 && getComputedStyle(e).objectFit === 'cover'),
          windows: [...document.querySelectorAll('.windows li')].map((e) => { const view = box(e.querySelector('.window')), name = box(e.querySelector('b')); return { middle: view.left + view.width / 2 - innerWidth / 2, name: [name.left, name.right], ends: [view.left, view.right] }; }),
          // The ground has to show around a window, or the app runs into the page again.
          joined: [...document.querySelectorAll('.app-picture .window, .kit-card')].filter((e) => e.getClientRects().length).filter((e) => { const r = box(e), ground = box(e.closest('.stage')); return r.left - ground.left < 18 || r.top - ground.top < 18 || ground.bottom - r.bottom < 18 || innerWidth > 900 && ground.right - r.right < 18; }).map((e) => e.className) };
      });
      assert.equal(layout.roles, width > 1100 ? 8 : width > 760 ? 4 : 2); assert.equal(layout.beside, width > 1100, 'the picture stands beside the steps on a wide page only'); assert.deepEqual(layout.clipped, [], 'text is cut off'); assert.deepEqual(layout.squashed, [], 'the wordmark is squashed');
      assert.deepEqual(layout.shots, Array(4).fill(true), 'a screenshot is missing or stretched');
      if (width > 900) { assert.ok(Math.abs(layout.windows[1].middle) <= 1, 'the middle window is off centre'); for (const { name } of layout.windows) assert.ok(name[0] >= 0 && name[1] <= width, 'the name of a window is cut off'); }
      else assert.ok(layout.windows.some(({ ends }) => ends[0] < width - 8 && ends[1] > width), 'no window looks in from the edge to swipe to'); assert.deepEqual(layout.joined, [], 'a window touches the edge of its ground'); assert.ok(Math.abs(layout.strip - 1) < .01);
      const text = row.measurements.text = await alignment(p); assert.ok(text.checked > 20 && text.worst <= 1, `the text field is ${text.worst}px off the drawn code`);
      assert.equal(await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), 0, 'motion despite the preference');
    });
    for (const scheme of ['dark', 'light']) await run(`no-js-${scheme}`, { javaScriptEnabled: false, colorScheme: scheme, viewport: { width: 390, height: 1000 } }, async (p, _c, row, capture) => {
      await p.goto(base); await p.waitForTimeout(300); await overflow(p); await capture(row.id, true);
      for (const selector of ['[data-hero-far]', '[data-hero-handle]', '.hero-seam-svg', '[data-own] >> nth=0', '[data-scheme-toggle] >> nth=0', '[data-scheme-toggle] >> nth=1', '[data-bar]', '[data-pick]', '[data-picker]', '.copy >> nth=0']) assert.equal(await p.locator(selector).isVisible(), false, `${selector} promises something without JavaScript`);
      assert.equal(await p.locator('button:enabled:visible, select:enabled:visible').count(), 0); assert.ok(await p.locator('[data-hero-base] .code-line').first().isVisible());
      assert.ok(await p.locator('#vscode').getByText('code --install-extension').isVisible()); assert.equal(await p.locator('.how:visible h3:visible').count(), await p.locator('a[data-app]').count(), 'an app has no steps without JavaScript'); await p.locator('.every-colour summary').click(); assert.ok(await p.locator('.colour-groups').isVisible());
      const ground = await p.evaluate(() => getComputedStyle(document.body).backgroundColor); row.measurements = { ground }; const [red] = ground.match(/\d+/g).map(Number); assert.equal(red > 128, scheme === 'light', `the ${scheme} preference is ignored`);
    });
    await run('forced-colours', { ...(name === 'webkit' ? {} : { forcedColors: 'active' }) }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); await capture(row.id);
      if (!await p.evaluate(() => matchMedia('(forced-colors: active)').matches)) { row.measurements.method = 'the engine cannot emulate forced colours'; return; }
      const state = row.measurements = await p.evaluate(() => { const field = getComputedStyle(document.querySelector('.code-input')); return { text: field.color, drawn: getComputedStyle(document.querySelector('.code-lines')).visibility, slats: ['.strip i', '.share-bar'].map((slat) => [...document.querySelectorAll(slat)].map((e) => getComputedStyle(e).backgroundColor)) }; });
      assert.notEqual(state.text, 'rgba(0, 0, 0, 0)'); assert.equal(state.drawn, 'hidden'); for (const slats of state.slats) assert.equal(new Set(slats).size, 8, 'the strip lost its colours');
    });
    await run('old-palette-address', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await p.goto(`${base}/palette.html`); await p.waitForURL(`${base}/#palette`); await p.waitForTimeout(400); assert.equal(await p.locator('html').getAttribute('data-intro'), null);
      assert.ok(await inView(p, 'palette')); row.measurements = { top: await p.locator('#palette').evaluate((e) => e.getBoundingClientRect().top) };
    });
    await run('links-and-downloads', {}, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p);
      for (const id of ['install', 'palette']) { await p.locator(`header .site-nav a[href="#${id}"]`).click(); await p.waitForTimeout(100); assert.ok(await inView(p, id), id); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(100); }
      const links = await p.locator('.how a[download]').evaluateAll((all) => [...new Map(all.map((link) => [link.getAttribute('href'), link.closest('.how').id]))]); assert.ok(links.length > 15);
      for (const [href, id] of links) { await pick(p, id); const [file] = await Promise.all([p.waitForEvent('download'), p.locator(`.how[data-on] a[href="${href}"]`).click()]); assert.equal(file.suggestedFilename(), href.split('/').at(-1)); const body = await (await p.request.get(base + href)).text(); assert.ok(body.length > 400 && !body.startsWith('<!doctype html'), href); if (href.endsWith('.json')) JSON.parse(body); /* Chromium drops the eleventh download in one burst. */ await p.waitForTimeout(150); }
      row.measurements = { links };
    });
    for (const width of [1440, 390]) await run(`keyboard-${width}`, { viewport: { width, height: 1000 } }, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p); await p.locator('.every-colour').evaluate((e) => { e.querySelectorAll('li:nth-child(n + 3)').forEach((row) => row.remove()); e.open = true; });
      const expected = await p.evaluate(() => [...document.querySelectorAll('a[href], button, select, textarea, summary, [tabindex="0"]')].filter((e) => e.getClientRects().length && !e.disabled && !e.closest('[inert], [data-bar]:not([data-on])')).map((e, i) => { e.dataset.focusCase = String(i); return String(i); }));
      await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); const reached = [], order = [];
      for (let i = 0; i < expected.length + 20 && reached.length < expected.length; i += 1) {
        await p.keyboard.press('Tab');
        // WebKit scrolls to the focus a few frames later.
        await p.waitForFunction(() => { const box = document.activeElement.getBoundingClientRect(); return box.bottom > 0 && box.top < innerHeight; }, null, { timeout: 1000 }).catch(() => {});
        await p.waitForTimeout(50); // The other layer follows a sideways scroll one frame behind.
        const active = await p.evaluate(() => { const e = document.activeElement, field = e.matches('textarea'), style = getComputedStyle(e), box = e.getBoundingClientRect(); const marked = [...document.querySelectorAll('.hero-far [data-focus]')], covered = Boolean(e.closest('[data-hero-base]')) && !e.matches('.skip-link'); return { mirrored: marked.length === Number(covered) && marked.every((twin) => { const a = twin.getBoundingClientRect(), ring = getComputedStyle(twin); return ring.outlineStyle !== 'none' && Math.abs(a.right - box.right) < 24 && Math.abs(a.top - box.top) < 12; }), id: e.dataset?.focusCase, name: e.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 24), shown: field ? getComputedStyle(document.querySelector('.code-tab')).boxShadow.includes('4px') : style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0, visible: box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth }; });
        if (active.id === undefined) continue;
        assert.ok(active.mirrored, `the other layer hides the focus on ${active.name}`); assert.ok(active.shown, `no visible focus on ${active.name}`); assert.ok(active.visible, `focus outside the viewport on ${active.name}`); assert.ok(!reached.includes(active.id), `${active.name} reached twice`); reached.push(active.id); order.push(active.name);
      }
      row.measurements = { order }; assert.deepEqual([...reached].sort(), [...expected].sort());
    });
    await run('pointer-feedback', {}, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p);
      const look = (selector) => p.locator(selector).first().evaluate((e) => { const style = getComputedStyle(e); return { paint: [style.backgroundColor, style.borderColor, style.color, style.textDecorationLine, style.outlineStyle, getComputedStyle(e, '::after').transform, getComputedStyle(e, '::before').backgroundColor, style.getPropertyValue('--slt-cut-corner')].join(' '), box: JSON.stringify([e.offsetWidth, e.offsetHeight]) }; });
      const answers = async (selector, seen = [selector]) => {
        await p.locator(selector).first().scrollIntoViewIfNeeded(); await p.mouse.move(0, 0); const rest = await Promise.all(seen.map(look)); await p.locator(selector).first().hover(); const over = await Promise.all(seen.map(look));
        for (const [index, one] of seen.entries()) { assert.notEqual(over[index].paint, rest[index].paint, `${one} does not answer the pointer`); assert.equal(over[index].box, rest[index].box, `${one} changes size under the pointer`); }
        row.measurements[selector] = { rest, over };
      };
      // The other layer lies over the live one, so it has to answer as well.
      for (const part of ['.hero-primary', '.hero-secondary.on-wide', '.source-link', '.code-own', '.code-file:nth-of-type(3)']) await answers(`.hero-base ${part}`, [`.hero-base ${part}`, `.hero-far ${part}`]);
      for (const n of [1, 2]) await answers(`.hero-base .site-nav > :nth-child(${n})`, [`.hero-base .site-nav > :nth-child(${n})`, `.hero-far .site-nav > :nth-child(${n})`]);
      await answers('.hero-base .code-language select', ['.hero-base .code-language', '.hero-far .code-language']); await p.mouse.move(0, 0); assert.equal(await p.locator('.hero-far [data-hover]').count(), 0);
      const corner = () => p.locator('.hero-far .hero-primary').evaluate((e) => getComputedStyle(e).getPropertyValue('--slt-cut-corner')), held = []; await p.locator('.hero-base .hero-primary').hover(); held.push(await corner()); await p.mouse.down(); held.push(await corner()); await p.mouse.move(0, 0); held.push(await corner()); await p.mouse.up(); assert.deepEqual(held, ['18px', '0px', '10px'], 'the other layer does not show the press');
      for (const selector of ['.hero-handle', '.roles .hex', '.tone >> nth=4', '.hero-base .slt-switch', '.every-colour summary', '[data-pick]', '#vscode .slt-action', '#vscode .copy', '.missing a', '.site-foot .slt-links a']) await answers(selector);
      await p.goto(`${base}#iterm2`); await p.reload(); await settled(p); await answers('#iterm2 .slt-transfer');
      await capture();
    });

    // The stripes cross the headline once: with the seam on a wide page, by themselves on a phone, and never for a visitor who comes back.
    for (const width of [1440, 390]) await run(`opening-${width}`, { reducedMotion: 'no-preference', viewport: { width, height: 844 } }, async (p, _c, row) => {
      // A page kept in memory comes back as it was, so this one is not to be kept.
      await p.addInitScript(() => { addEventListener('unload', () => {}); window.runs = []; addEventListener('animationstart', (event) => { if (event.animationName === 'slt-light') window.runs.push([Boolean(document.querySelector('.splash-intro')), event.target.tagName]); }, true); window.shares = new Set(); const step = () => { const hero = document.querySelector('[data-hero]'); if (hero) window.shares.add(hero.dataset.heroShare); requestAnimationFrame(step); }; requestAnimationFrame(step); });
      const opening = () => p.evaluate(() => ({ runs: window.runs, moved: window.shares.size > 4, still: 'sltStill' in document.documentElement.dataset }));
      await p.goto(base); await p.waitForTimeout(4600); const first = await opening();
      await p.goto('about:blank'); await p.goBack(); await p.waitForTimeout(1400); const back = await opening(); row.measurements = { first, back };
      if (width > 600) assert.deepEqual([first.runs, first.moved], [[], true], 'the headline moves by itself as well as with the seam');
      else { assert.ok(first.runs.length > 0, 'the stripes do not run in'); assert.ok(first.runs.every(([covered]) => !covered), 'the stripes run behind the intro'); }
      assert.deepEqual([back.runs, back.moved, back.still], [[], false, true], 'the opening plays again on the way back');
    });
    await run('percentages-turn', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await seen(p); await p.goto(`${base}/#palette`); await settled(p); await p.waitForTimeout(900); const figures = () => p.locator('.percent').allTextContents(), before = await figures();
      await p.evaluate(() => { window.covers = 0; new MutationObserver((records) => { for (const { addedNodes } of records) for (const node of addedNodes) if (node.dataset && 'sltCover' in node.dataset) window.covers += 1; }).observe(document.querySelector('.roles'), { childList: true, subtree: true }); document.querySelector('.hero-base .code-file:nth-of-type(3)').click(); });
      await p.waitForFunction(() => window.covers > 0); const during = await figures(); await p.waitForTimeout(1000); const after = await figures(), turned = await p.evaluate(() => window.covers);
      assert.notDeepEqual(before, after); assert.deepEqual(during, after, 'the new value waits for its movement'); assert.equal(await p.locator('[data-slt-cover], [data-slt-covered]').count(), 0, 'a movement left something behind');
      // Typing changes them at once.
      await p.locator('.code-input').fill('const tide = 1'); await p.waitForTimeout(600); assert.equal(await p.evaluate(() => window.covers), turned, 'the percentages turn while someone types'); row.measurements = { before, after, turned, typed: await figures() };
    });

    // The list of apps.
    for (const [width, touch] of [[1440, false], [390, true], [320, false]]) await run(`picker-${width}`, { viewport: { width, height: 800 }, ...(touch ? { hasTouch: true } : {}) }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(`${base}/#install`); await settled(p); const button = p.locator('[data-pick]'), field = p.locator('[data-picker-field]'), names = () => p.locator('a[data-app]:visible').allInnerTexts();
      const state = () => p.evaluate(() => ({ name: document.querySelector('[data-pick-name]').textContent, steps: [...document.querySelectorAll('.how')].filter((e) => e.getClientRects().length).map((e) => e.id), pictures: [...document.querySelectorAll('[data-shows]')].filter((e) => e.getClientRects().length).map((e) => e.dataset.shows), current: [...document.querySelectorAll('a[data-app][aria-current]')].map((e) => e.dataset.app), open: document.querySelector('[data-pick]').getAttribute('aria-expanded'), list: !document.querySelector('[data-picker]').hidden, hash: location.hash }));
      const shows = async (name, id, picture) => assert.deepEqual(await state(), { name, steps: [id], pictures: [picture], current: [id], open: 'false', list: false, hash: `#${id}` });
      await button.click(); await overflow(p); assert.equal((await names()).length, await p.locator('a[data-app]').count()); assert.equal((await state()).open, 'true'); await capture(row.id);
      const small = await p.locator('a[data-app]').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent)); assert.deepEqual(small, [], 'a name is too small to press or cut off');
      await field.fill('gho'); assert.deepEqual(await names(), ['Ghostty']); await field.press('Enter'); await shows('Ghostty', 'ghostty', 'terminal'); assert.ok(await button.evaluate((e) => e === document.activeElement), 'the focus is lost with the list');
      await button.click(); assert.equal(await field.inputValue(), ''); await field.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await shows('Cursor', 'cursor', 'openvsx');
      await button.click(); await field.fill('zed'); assert.deepEqual(await names(), []); assert.match(await p.locator('.picker-none').innerText(), /“zed”/); assert.equal(await p.locator('.missing').isVisible(), false); await overflow(p); await capture(`${row.id}-none`);
      assert.equal(new URL(await p.locator('.picker-none a').getAttribute('href')).searchParams.get('title'), 'Port request: zed', 'the request does not name the app');
      await field.press('Escape'); await shows('Cursor', 'cursor', 'openvsx'); assert.ok(await p.locator('.missing a').isVisible());
      const q = await p.context().newPage(); await q.goto(`${base}/#wezterm`); await settled(q); await q.waitForTimeout(200); row.measurements = { landed: await q.locator('#install-title').evaluate((e) => e.getBoundingClientRect().top) };
      assert.equal(await q.locator('[data-pick-name]').textContent(), 'WezTerm'); assert.ok(row.measurements.landed >= 47 && row.measurements.landed < 200, `a link to one app landed at ${row.measurements.landed}`);
    });
    // The list is several screens tall on a phone, and the steps that take its place are not.
    for (const width of [1440, 390]) await run(`picker-motion-${width}`, { viewport: { width, height: 900 }, reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await seen(p); await p.goto(`${base}/#ghostty`); await settled(p); await p.waitForTimeout(1000);
      // Each press is held still at a tenth of its time, where the list is partly across.
      const press = (selector) => p.evaluate(async (selector) => {
        const list = document.querySelector('[data-picker]'), stage = document.querySelector('[data-stage]'), edge = () => parseFloat(getComputedStyle(list).clipPath.split(',')[1]), from = edge();
        document.querySelector(selector).click(); const moving = list.getAnimations(); for (const one of moving) { one.pause(); one.currentTime = 36; }
        const held = { moving: moving.length, from, at: edge(), both: list.getClientRects().length > 0 && stage.getClientRects().length > 0, arriving: document.querySelectorAll('[data-arriving]').length };
        for (const one of moving) one.play(); await Promise.allSettled(moving.map((one) => one.finished)); await new Promise((done) => setTimeout(done, 50));
        return { ...held, list: !list.hidden, stage: !stage.hidden, inert: list.inert || stage.inert };
      }, selector);
      const opening = await press('[data-pick]'), closing = await press('[data-pick]'), again = await press('[data-pick]'), choosing = await press('a[data-app="css"]'); row.measurements = { opening, closing, again, choosing };
      for (const one of [opening, closing, choosing]) { assert.equal(one.moving, 1, 'the list does not move'); assert.ok(one.both && !one.inert && !one.arriving); assert.ok(one.at > 5 && one.at < 140, `the edge is at ${one.at}`); }
      assert.ok(opening.at > opening.from && closing.at < closing.from, 'the list does not go back the way it came'); assert.deepEqual([opening.list, opening.stage, closing.list, closing.stage, choosing.list, choosing.stage], [true, false, false, true, false, true]);
      // Closed from its own field, the list hands the focus to the button. Safari gives a pressed button none.
      await p.locator('[data-pick]').click(); await p.locator('[data-picker-field]').focus(); await p.evaluate(() => document.querySelector('[data-pick]').click()); assert.ok(await p.evaluate(() => document.activeElement.matches('[data-pick]')), 'closing the list lost the focus'); await p.waitForTimeout(600);
      // A picture still arriving when the list opens is not left half way.
      await p.evaluate(() => document.querySelector('.windows a[href="#obsidian"]').click()); await p.waitForTimeout(60); await p.evaluate(() => document.querySelector('[data-pick]').click()); await p.waitForTimeout(700); assert.equal(await p.locator('[data-arriving], [data-leaving]').count(), 0); await p.evaluate(() => document.querySelector('[data-pick]').click()); await p.waitForTimeout(600);
      // A second press on the way turns it round without a jump.
      await p.evaluate(() => document.querySelector('[data-pick]').click()); await p.waitForTimeout(60); await p.evaluate(() => document.querySelector('[data-pick]').click()); await p.waitForTimeout(600);
      assert.deepEqual(await p.evaluate(() => [document.querySelector('[data-picker]').hidden, document.querySelector('[data-stage]').hidden, document.querySelector('[data-pick]').getAttribute('aria-expanded')]), [true, false, 'false']);
    });
    for (const [width, height, touch] of [[1440, 700, false], [390, 700, true], [320, 568, true]]) await run(`picker-low-${width}`, { viewport: { width, height }, ...(touch ? { hasTouch: true } : {}) }, async (p, _c, row) => {
      await seen(p); await p.goto(`${base}/#install`); await settled(p); const top = () => p.locator('#install-title').evaluate((e) => e.getBoundingClientRect().top), last = p.locator('a[data-app]').last(), landed = row.measurements = {};
      await p.locator('[data-pick]').click(); await last.scrollIntoViewIfNeeded(); if (touch) await last.tap(); else await last.click(); await p.waitForTimeout(100); landed.chosen = await top();
      await p.locator('[data-pick]').click(); await last.focus(); await last.scrollIntoViewIfNeeded(); await p.keyboard.press('Escape'); await p.waitForTimeout(100); landed.escaped = await top();
      for (const [how, at] of Object.entries(landed)) assert.ok(at >= 47 && at < 200, `the heading is at ${at} (${how})`);
    });
    for (const [width, touch] of [[1440, false], [390, true]]) await run(`windows-${width}`, { viewport: { width, height: 900 }, ...(touch ? { hasTouch: true } : {}) }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); const button = p.locator('[data-pick]'), view = (n) => p.locator('.windows a').nth(n), press = async (n) => { await view(n).scrollIntoViewIfNeeded(); if (touch) await view(n).tap(); else await view(n).click(); await p.waitForTimeout(100); };
      const lands = async (name, hash) => { const state = await p.evaluate(() => ({ name: document.querySelector('[data-pick-name]').textContent, hash: location.hash, list: !document.querySelector('[data-picker]').hidden, focused: document.activeElement === document.querySelector('[data-pick]') })); assert.deepEqual(state, { name, hash, list: false, focused: true }); const top = await p.locator('#install-title').evaluate((e) => e.getBoundingClientRect().top); assert.ok(top >= 47 && top < 200, `the press landed at ${top}`); };
      await view(1).scrollIntoViewIfNeeded(); await p.waitForFunction(() => [...document.querySelectorAll('.windows img')].every((image) => image.naturalWidth)); await capture(); await overflow(p);
      await press(1); await lands('T3 Code', '#t3code'); await button.click(); await press(1); await lands('T3 Code', '#t3code');
      await view(2).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(100); await lands('Ovis', '#ovis'); await p.keyboard.press('Tab'); assert.equal(await p.evaluate(() => document.activeElement.closest('.how')?.id), 'ovis', 'the next stop is not in the steps');
      await p.goBack(); await p.waitForFunction(() => document.querySelector('[data-pick-name]').textContent === 'T3 Code'); row.measurements = { entries: await p.evaluate(() => history.length) };
    });
    for (const width of [1440, 1024, 768, 610, 600, 430, 390, 360, 320]) await run(`picker-heading-${width}`, { viewport: { width, height: 800 } }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(`${base}/#windows-terminal`); await settled(p); await capture();
      const names = await p.locator('[data-picker] a[data-app]').evaluateAll((all) => all.map((link) => link.textContent)), heads = await p.evaluate((all) => { const title = document.querySelector('#install-title'), name = title.querySelector('[data-pick-name]'), pick = title.querySelector('.pick'), text = document.createRange(); return all.map((app) => { name.textContent = app; text.selectNodeContents(name); const box = pick.getBoundingClientRect(), side = parseFloat(getComputedStyle(pick).paddingRight) + parseFloat(getComputedStyle(pick, '::after').width) * 1.25, icon = { left: box.right - side, right: box.right }; return { app, height: Math.round(title.getBoundingClientRect().height), lines: text.getClientRects().length, tall: box.height, over: Math.round(Math.max(box.right, icon.right) - title.getBoundingClientRect().right), clash: text.getBoundingClientRect().right > icon.left }; }); }, names);
      row.measurements = { heads }; assert.ok(names.length > 20); assert.equal(new Set(heads.map(({ height }) => height)).size, 1, 'the heading changes height with the app');
      for (const { app, lines, over, clash, tall } of heads) { assert.equal(lines, 1, `${app} wraps`); assert.ok(over <= 0, `${app} is ${over}px too wide`); assert.ok(!clash, `${app} runs into the arrow`); if (width <= 600) assert.ok(tall >= 44, `${app} is ${tall}px high`); }
    });
    // A phone keeps the other scheme in one corner, and the switch takes the page there in one movement.
    for (const width of [600, 430, 390, 360, 320]) await run(`corner-${width}`, { reducedMotion: 'no-preference', viewport: { width, height: 760 }, hasTouch: true }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); await p.waitForTimeout(900);
      const look = () => p.evaluate(() => {
        const far = document.querySelector('[data-hero-far]'), hero = document.querySelector('[data-hero]').getBoundingClientRect(), from = Number(document.querySelector('[data-hero-seam]').getAttribute('x1'));
        const inside = (selector) => { const e = document.querySelector(`[data-hero-base] ${selector}`), text = document.createRange(); text.selectNodeContents(e); const r = (e.matches('p') ? text : e).getBoundingClientRect(); return { all: r.left - hero.left - (r.bottom - hero.top) >= from, none: r.right - hero.left - (r.top - hero.top) <= from }; };
        return { from, clip: getComputedStyle(far).clipPath, near: document.querySelector('[data-hero-base]').dataset.theme, far: far.dataset.theme, page: document.documentElement.dataset.theme, switch: inside('.slt-switch').all, clear: ['.site-nav a:first-child', '.hero-sub', '.hero-primary', '.hero-editor'].filter((s) => !inside(s).none) };
      });
      const before = await look(); await capture(`${row.id}-dark`); assert.equal(before.switch, true, 'the switch is not in the corner'); assert.deepEqual(before.clear, [], 'the corner cuts into the content'); assert.deepEqual([before.near, before.far, before.page], ['dark', 'light', 'dark']);
      await p.evaluate(() => { window.corners = []; const step = () => { window.corners.push(document.querySelector('[data-hero-far]').style.clipPath); if (window.corners.length < 90) requestAnimationFrame(step); }; requestAnimationFrame(step); });
      await p.locator('header [data-scheme-toggle]').tap(); await p.waitForFunction(() => window.corners.length === 90 && !document.documentElement.hasAttribute('data-theme-transition'));
      const after = await look(); await capture(`${row.id}-light`); assert.equal(await p.evaluate(() => new Set(window.corners).size), 1, 'the corner moved'); assert.equal(after.clip, before.clip); assert.deepEqual([after.near, after.far, after.page], ['light', 'dark', 'light']); await consistent(p, 'light');
      await p.reload(); await settled(p); for (let i = 0; i < 8 && !await p.evaluate(() => document.activeElement.matches('header [data-scheme-toggle]')); i += 1) await p.keyboard.press('Tab');
      assert.notEqual(await p.evaluate(() => getComputedStyle(document.querySelector('[data-hero-far] .slt-switch')).outlineStyle), 'none', 'the corner hides the focus ring'); row.measurements = { before, after };
    });
    await run('picker-wipe', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await seen(p); await p.goto(`${base}/#install`); await settled(p); const layers = () => p.locator('[data-shows]').evaluateAll((all) => all.filter((e) => e.getClientRects().length).map((e) => e.dataset.shows));
      const window = (id) => p.evaluate((id) => document.querySelector(`.windows a[href="#${id}"]`).click(), id);
      await window('obsidian'); const during = await layers(); await window('t3code'); await p.waitForTimeout(1200); row.measurements = { during, after: await layers() };
      assert.deepEqual([...during].sort(), ['obsidian', 'vscode'], 'the new picture has nothing under it'); assert.deepEqual(row.measurements.after, ['t3code']);
      // Behind the list the new picture is already in place, so only one edge moves.
      await pick(p, 'ghostty'); assert.deepEqual(await layers(), ['terminal']);
    });

    // The thin bar, and the way down the page.
    for (const width of [1440, 390, 320]) await run(`bar-${width}`, { reducedMotion: 'no-preference', viewport: { width, height: 900 } }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); await p.waitForTimeout(900);
      const bar = () => p.evaluate(() => { const bar = document.querySelector('[data-bar]'), box = bar.getBoundingClientRect(); return { logos: [...bar.querySelectorAll('.theme-image')].filter((e) => e.getClientRects().length).length, on: getComputedStyle(bar).visibility === 'visible', top: box.top, height: box.height, headerInert: document.querySelector('header.site-head').inert, current: bar.querySelector('[aria-current]')?.hash ?? null, wide: [...bar.querySelectorAll('a, button')].filter((e) => e.getClientRects().length).every((e, i, all) => { const r = e.getBoundingClientRect(), next = all[i + 1]?.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && (!next || r.right <= next.left + 1); }) }; });
      const top = await bar(); assert.equal(top.on, false, 'two headers at the top'); assert.equal(top.headerInert, false);
      await p.evaluate(() => scrollTo({ top: 600, behavior: 'instant' })); await p.waitForTimeout(400); const away = await bar(); assert.deepEqual([away.on, away.top, away.headerInert], [true, 0, true]); assert.ok(away.height <= 48, `the bar is ${away.height}px high`); assert.ok(away.wide, 'the bar is crowded'); assert.equal(away.logos, 2, 'the lockup or the name in the link is missing');
      for (const id of ['install', 'palette']) {
        await p.evaluate(() => { window.path = []; const from = performance.now(), step = () => { window.path.push(scrollY); if (performance.now() - from < 2500) requestAnimationFrame(step); }; step(); });
        await p.locator(`[data-bar] .site-nav a[href="#${id}"]`).click(); await p.waitForTimeout(1900);
        const path = await p.evaluate(() => window.path), start = path[0], end = path.at(-1), between = new Set(path.filter((y) => Math.abs(y - start) > 5 && Math.abs(y - end) > 5)).size, now = await bar(), landed = await p.locator(id === 'install' ? '#install-title' : '#palette').evaluate((e) => e.getBoundingClientRect().top);
        row.measurements[id] = { start, end, between, landed, now }; /* A jump has none. WebKit glides for only 165 ms and paints on the processor here, so it gets few. */ assert.ok(between >= 3, `${id} was reached in a jump`); assert.ok(landed >= 47 && landed < 200, `${id} landed at ${landed}`); assert.equal(now.current, `#${id}`); assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto', 'smooth scrolling was left on'); await capture(`${row.id}-${id}`);
      }
      const toggle = p.locator('[data-bar] [data-scheme-toggle]'); await toggle.click(); await p.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await settled(p); await consistent(p, 'light');
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForFunction(() => scrollY === 0); await p.waitForTimeout(400); const back = await bar(); assert.deepEqual([back.on, back.headerInert], [false, false]);
    });

    // The live editor.
    await run('editor-files', {}, async (p, _c, row, capture) => {
      await seen(p); const requests = []; p.on('request', (request) => requests.push(request)); await p.goto(base); await settled(p); await p.waitForLoadState('networkidle');
      assert.ok(!requests.some((request) => /highlight|langs|typescript/.test(request.url())), 'the highlighter loaded before anyone used the editor');
      for (const language of ['python', 'rust', 'go', 'css', 'sql', 'typescript']) {
        await p.locator(`button[data-file="${language}"]`).click(); await coloured(p, language); await p.waitForTimeout(150);
        const state = await editorState(p); agrees(state, language); assert.match(state.tabs[0], /^tide\./); assert.equal(await p.locator('button[data-file][aria-pressed="true"]').getAttribute('data-file'), language);
        const text = await alignment(p); assert.ok(text.worst <= 1, `${language} is ${text.worst}px off`); row.measurements[language] = text.worst;
      }
      await capture();
    });
    await run('editor-paste', {}, async (p, _c, row, capture) => {
      await seen(p); const requests = []; await p.goto(base); await settled(p); p.on('request', (request) => requests.push({ url: request.url(), method: request.method(), body: request.postData() }));
      for (const [language, code] of Object.entries(PASTED)) {
        await paste(p, name, code); await coloured(p, language); await p.waitForTimeout(200);
        const state = await editorState(p); agrees(state, language); assert.equal(state.typed, code); assert.match(state.tabs[0], /^yours\./); assert.equal(await p.locator('button[data-file][aria-pressed="true"]').count(), 0);
        await capture(`editor-paste-${language}`);
      }
      assert.equal(await p.evaluate(() => window.injected), undefined, 'pasted markup ran');
      await p.locator('select[data-language]').selectOption('yaml'); await p.waitForTimeout(300); assert.deepEqual((await editorState(p)).names, ['YAML']);
      assert.ok(requests.every((request) => request.url.startsWith(base) && request.method === 'GET' && !request.body), `pasted code caused a request ${JSON.stringify(requests)}`); row.measurements = { requests: requests.map((request) => request.url.slice(base.length)) };
    });
    for (const width of [1440, 390]) await run(`editor-typing-${width}`, { viewport: { width, height: 1000 } }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); const field = p.locator('.code-input');
      await field.click({ position: { x: 60, y: 60 } }); await coloured(p, 'typescript'); await p.keyboard.press('End'); await p.keyboard.type(' // típed <b>'); await p.waitForTimeout(250);
      const state = await editorState(p); agrees(state, 'typescript'); assert.ok(state.typed.includes('// típed <b>')); assert.match(state.tabs[0], /^yours\./);
      assert.equal(await p.locator('.code-line.is-current').count(), 2); assert.ok((await p.locator('[data-hero-base] .code-line.is-current').textContent()).includes('típed'));
      const long = await p.evaluate(() => {
        const field = document.querySelector('.code-input'); field.value = Array.from({ length: 3000 }, (_, i) => `const value${i} = compute(${i}, 'abc'); // ${'note '.repeat(i % 40 === 5 ? 40 : 1)}`).join('\n'); field.dispatchEvent(new Event('input', { bubbles: true }));
        const times = []; for (let i = 0; i < 8; i += 1) { field.setRangeText('x', 40, 40, 'end'); const start = performance.now(); field.dispatchEvent(new Event('input', { bubbles: true })); times.push(performance.now() - start); }
        field.scrollTo(180, 900); return times.sort((a, b) => a - b)[4];
      });
      await p.waitForTimeout(250); const text = await alignment(p), after = await editorState(p); await capture();
      row.measurements = { keystroke: long, text }; agrees(after, 'typescript'); assert.ok(text.worst <= 1, `scrolled text is ${text.worst}px off`); assert.ok(long < 200, `a keystroke in 3000 lines takes ${long} ms`);
    });
    await run('editor-and-seam', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p); await p.waitForTimeout(900); const box = await p.locator('.code-input').boundingBox(), rest = (await themeState(p)).share;
      const seam = await p.locator('[data-hero-seam]').evaluate((line) => Number(line.getAttribute('x1'))), y = box.y + 120, x = seam - y;
      await p.mouse.move(x - 40, y); await p.mouse.down(); await p.mouse.move(x - 140, y + 60, { steps: 4 }); await p.mouse.up();
      assert.equal((await themeState(p)).share, rest, 'selecting text moved the seam'); assert.ok(await p.locator('.code-input').evaluate((e) => e.selectionEnd > e.selectionStart), 'text beside the seam cannot be selected');
      await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 120, y, { steps: 6 }); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(700);
      const dragged = (await themeState(p)).share; assert.ok(dragged > rest + .03, `the seam did not follow the pointer: ${rest} to ${dragged}`); row.measurements = { rest, dragged };
    });
    for (const theme of ['dark', 'light']) await run(`editor-selection-${theme}`, { colorScheme: theme }, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); await p.locator('button[data-own]').click(); await coloured(p, 'typescript'); await p.waitForTimeout(200); await capture();
      // Every line is selected, so the most common colour beside its text is the selection as painted.
      const shot = (await p.screenshot()).toString('base64');
      const grounds = await p.evaluate(async (shot) => {
        const image = new Image(); image.src = `data:image/png;base64,${shot}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; const ink = canvas.getContext('2d', { willReadFrequently: true }); ink.drawImage(image, 0, 0);
        const seam = document.querySelector('[data-hero-seam]'), at = (y) => Number(seam.getAttribute('x1')) - y, wide = [...document.querySelectorAll('.hero-base .code-line > span')].map((line) => { const range = document.createRange(); range.selectNodeContents(line); return range.getBoundingClientRect(); });
        const read = (layer) => {
          const seen = new Map();
          for (const box of wide) { const y = Math.round(box.top + box.height / 2), cut = at(y) - 24; if (y > innerHeight) continue; const [from, to] = layer === '.hero-base' ? [box.left, Math.min(box.right, cut)] : [Math.max(box.left, cut + 48), box.right]; for (let x = Math.ceil(from) + 1; x < to - 1; x += 1) { const key = [...ink.getImageData(x, y - 8, 1, 1).data.slice(0, 3)].join(); seen.set(key, (seen.get(key) ?? 0) + 1); } }
          const window = document.querySelector(`${layer} .code-view`), probe = document.createElement('i'); window.append(probe);
          const solid = (value) => { probe.style.color = value; const fill = document.createElement('canvas').getContext('2d'); fill.fillStyle = getComputedStyle(document.querySelector(`${layer} .code-window`)).backgroundColor; fill.fillRect(0, 0, 1, 1); fill.fillStyle = getComputedStyle(probe).color; fill.fillRect(0, 0, 1, 1); return [...fill.getImageData(0, 0, 1, 1).data.slice(0, 3)]; };
          const want = solid('var(--o-selection)'); probe.remove(); const [painted] = [...seen].sort((a, b) => b[1] - a[1])[0] ?? []; return { painted: painted?.split(',').map(Number), want };
        };
        return { drawn: document.querySelector('.code-input').hasAttribute('data-drawn'), base: read('.hero-base'), far: read('.hero-far') };
      }, shot);
      row.measurements = grounds; assert.ok(grounds.drawn, 'this browser cannot draw the selection in both layers');
      for (const layer of ['base', 'far']) assert.ok(grounds[layer].painted.every((value, i) => Math.abs(value - grounds[layer].want[i]) <= 3), `${layer} paints its selection ${JSON.stringify(grounds[layer])}`);
      // The marked text is the selected text, from any line to any other.
      await p.locator('.code-input').evaluate((field) => { field.value = '\n  const tide = 1;\n\n\tconst "level" = <b>2</b>;\n'; field.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(200);
      const parts = await p.evaluate(async () => { const field = document.querySelector('.code-input'), out = []; for (const [from, to] of [[0, field.value.length], [0, 1], [1, 5], [4, 26], [18, 19], [20, 43]]) { field.setSelectionRange(from, to); await new Promise((done) => setTimeout(done, 60)); out.push({ want: field.value.slice(from, to).replaceAll('\n', ''), marked: [...CSS.highlights.get('code-selection')].map((range) => range.toString()) }); } return out; });
      for (const { want, marked } of parts) { assert.equal(marked.length, 2); for (const text of marked) assert.equal(text.replace(/\s/g, ''), want.replace(/\s/g, '')); }
      assert.equal(await p.evaluate(() => { document.querySelector('.code-input').blur(); return new Promise((done) => setTimeout(() => done([...CSS.highlights.get('code-selection')].length), 100)); }), 0, 'the selection outlives the focus');
    });
    await run('editor-undo', {}, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p); await p.locator('button[data-own]').click(); await p.evaluate(() => navigator.clipboard?.writeText?.('').catch(() => {}));
      await p.locator('.code-input').evaluate((field, code) => { field.dispatchEvent(new ClipboardEvent('paste', { bubbles: true })); document.execCommand('insertText', false, code); }, PASTED.python); await coloured(p, 'python'); assert.match((await editorState(p)).tabs[0], /^yours\.py$/);
      await p.keyboard.press('ControlOrMeta+z'); await p.waitForTimeout(300); const state = await editorState(p); row.measurements = { names: state.names, tabs: state.tabs }; assert.deepEqual(state.names, ['TypeScript']); assert.match(state.tabs[0], /^tide\.ts$/); agrees(state, 'typescript'); assert.equal(await p.locator('button[data-file="typescript"]').getAttribute('aria-pressed'), 'true');
    });
    await run('editor-first-key', {}, async (p, _c, row) => {
      let release; const gate = new Promise((resolve) => { release = resolve; }); await p.route(/\/assets\/highlight-/, async (route) => { await gate; await route.continue(); });
      await seen(p); await p.goto(base); await settled(p); const before = (await editorState(p)).coloured; await p.locator('.code-input').click({ position: { x: 60, y: 60 } }); await p.keyboard.type('x'); await p.waitForTimeout(100);
      const during = await editorState(p); row.measurements = { before, during: during.coloured }; assert.equal(during.drawn, during.typed); assert.ok(during.coloured > before * .8, 'the first key took the colours away'); release(); await coloured(p, 'typescript');
    });
    // Chromium remembers a failed module for the life of the page, so there only a reload helps.
    if (name !== 'chromium') await run('editor-dropped-connection', {}, async (p, _c, row) => {
      let dropped = 0; await seen(p); await p.route(/\/assets\/python-/, (route) => dropped ? route.continue() : (dropped += 1, route.abort())); await p.goto(base); await settled(p);
      await p.locator('button[data-file="python"]').click(); await coloured(p, 'python'); row.measurements = { dropped, status: await p.locator('.page-status').textContent() }; assert.equal(dropped, 1); assert.equal(row.measurements.status, '');
    });
    await run('editor-without-highlighter', {}, async (p, _c, row, capture) => {
      await seen(p); await p.route(/\/assets\/highlight-/, (route) => route.abort()); await p.goto(base); await settled(p);
      await p.locator('button[data-file="python"]').click(); await p.waitForFunction(() => document.querySelector('.page-status').textContent.includes('Python')); assert.ok(await p.locator('.page-status[data-visible]').isVisible(), 'nothing on the page says why the code is grey'); await capture();
      const state = await editorState(p); assert.equal(state.drawn, state.typed); assert.ok(state.same); assert.equal(state.coloured, 0); row.measurements = { status: await p.locator('.page-status').textContent() };
    });

    // Copying.
    await run('copy', {}, async (p, _c, row) => {
      await seen(p); await p.addInitScript(() => { window.copies = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { if (window.refuse) throw new Error('refused'); window.copies.push(text); } } }); });
      await p.goto(base); await settled(p); const first = p.locator('.roles .hex').first(), width = (e) => e.evaluate((e) => e.getBoundingClientRect().width), command = p.locator('#vscode .copy'), before = await width(command);
      await first.click(); await command.click(); assert.deepEqual(await p.evaluate(() => window.copies), [await first.getAttribute('data-text'), 'code --install-extension sltsh.aion-theme']);
      assert.equal((await command.innerText()).trim(), 'Copied'); assert.equal(await width(command), before); assert.equal(await p.locator('[data-done]').count(), 1);
      const answer = await command.evaluate((e) => { const probe = document.createElement('i'); probe.style.color = 'var(--aion-status-success-text)'; e.parentElement.append(probe); const green = getComputedStyle(probe).color; probe.remove(); return { colour: getComputedStyle(e).color, green, tick: e.querySelector('span:last-child svg').getBoundingClientRect().width }; }); assert.equal(answer.colour, answer.green); assert.ok(answer.tick >= 12, 'no tick beside Copied');
      // In the ramp the colour stays and the answer takes the place of the value.
      const tone = p.locator('.tone').nth(4); await tone.click(); assert.deepEqual(await tone.evaluate((e) => [...e.querySelectorAll('span')].map((one) => getComputedStyle(one).visibility)), ['hidden', 'visible']); await command.click();
      // Without the API the page falls back to a selection, and only then asks the visitor to do it.
      await p.evaluate(() => { window.refuse = true; window.fallback = 0; document.execCommand = () => { window.fallback += 1; return window.fallback === 1; }; });
      await command.click(); await p.waitForTimeout(50); assert.equal((await command.innerText()).trim(), 'Copied'); await command.click(); await p.waitForFunction(() => document.querySelector('.page-status').hasAttribute('data-visible'));
      assert.match(await p.locator('.page-status').textContent(), /select/i); assert.ok(await p.evaluate(() => document.activeElement.matches('#vscode .copy')), 'copying lost the focus'); row.measurements = { fallback: await p.evaluate(() => window.fallback) };
    });

    // The scheme switch.
    await run('switch-throw-storage-keyboard', { reducedMotion: 'no-preference' }, async (p, c, row) => {
      await seen(c); await p.goto(base); await settled(p); await p.waitForTimeout(900); const rest = (await themeState(p)).share; assert.ok(rest > .2 && rest < .6, `arrival rested at ${rest}`);
      const q = await c.newPage(); await q.goto(`${base}/#install`); await settled(q); const toggle = p.locator('header [data-scheme-toggle]');
      await toggle.click(); await p.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await settled(p); await consistent(p, 'light'); await q.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await consistent(q, 'light');
      assert.ok(Math.abs((await themeState(p)).share - rest) <= .005, 'the switch moved the resting seam');
      await toggle.click(); await p.waitForTimeout(200); assert.ok((await themeState(p)).share > rest); await toggle.click(); await p.waitForTimeout(600); await consistent(p, 'light'); assert.ok(Math.abs((await themeState(p)).share - rest) <= .005, 'a second press did not turn the seam back');
      await toggle.evaluate((e) => { e.click(); e.click(); e.click(); }); await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); await settled(p); await consistent(p, 'dark');
      const handle = p.locator('[data-hero-handle]'); await handle.focus(); await p.keyboard.press('End'); await p.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await settled(p); await consistent(p, 'light');
      const box = await handle.boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(20, box.y + box.height / 2); await p.mouse.up(); await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); await settled(p); await consistent(p, 'dark');
      row.measurements = { rest, state: await themeState(p) };
    });
    // Taller than the hero: only a page in view below it is still to follow when the seam arrives.
    await run('switch-at-arrival', { reducedMotion: 'no-preference', viewport: { width: 1440, height: 1300 } }, async (p, _c, row) => {
      await seen(p); await p.addInitScript(() => {
        // Presses again in the frame where the seam has arrived and the page has not.
        addEventListener('DOMContentLoaded', () => new MutationObserver((_records, watch) => { const hero = document.querySelector('[data-hero]'); if (window.armed && hero.dataset.heroShare === '1') { window.armed = false; window.gap = document.documentElement.dataset.theme; watch.disconnect(); document.querySelector('header [data-scheme-toggle]').click(); } }).observe(document.querySelector('[data-hero]'), { attributes: true, attributeFilter: ['data-hero-share'] }));
      });
      await p.goto(base); await settled(p); await p.waitForTimeout(900); const rest = (await themeState(p)).share; await p.evaluate(() => { window.armed = true; }); await p.locator('header [data-scheme-toggle]').click(); await p.waitForFunction(() => window.gap); await p.waitForTimeout(1500); await settled(p);
      const state = await themeState(p); row.measurements = { rest, state, gap: await p.evaluate(() => window.gap) }; await consistent(p, state.theme); assert.ok(Math.abs(state.share - rest) <= .005, `the hero stayed in the other scheme at ${state.share}`);
      if (row.measurements.gap === 'dark') assert.equal(state.theme, 'dark', 'the second press did not turn back');
    });
    await run('pictures-both-schemes', {}, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p); await p.waitForTimeout(500); const missing = (scheme) => p.locator(`img[data-only="${scheme}"]`).evaluateAll((all) => all.filter((image) => !image.naturalWidth).length), all = await p.locator('img[data-only="light"]').count();
      assert.equal(await missing('light'), all, 'the hidden scheme loads before anyone reaches the apps');
      for (const id of ['vscode', 'obsidian', 't3code', 'ovis']) { await pick(p, id); await p.waitForTimeout(120); } await p.waitForFunction(() => [...document.querySelectorAll('img[data-only]')].every((image) => image.naturalWidth)); row.measurements = { all, missing: await missing('light') };
    });
    await run('switch-under-seam', {}, async (p, _c, row, capture) => {
      await seen(p); await p.goto(base); await settled(p); const handle = await p.locator('[data-hero-handle]').boundingBox(), x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
      const faces = () => p.evaluate(() => ['.hero-base', '.hero-far'].map((layer) => { const face = document.querySelector(`${layer} .slt-switch`), box = face.getBoundingClientRect(), track = getComputedStyle(face, '::before'), thumb = getComputedStyle(face, '::after'); return { track: track.backgroundColor, thumb: thumb.backgroundColor, at: thumb.transform, state: face.ariaChecked, box: [box.x, box.y, box.width, box.height].map(Math.round).join() }; }));
      // The seam leans at 45 degrees, so the hand stands left of the switch by the height between them.
      const target = await p.locator('.hero-base .slt-switch').boundingBox(); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(target.x + target.width / 2 - (y - target.y - target.height / 2), y, { steps: 6 }); await capture();
      const [near, far] = await faces(); row.measurements = { near, far }; assert.notEqual(near.track, far.track, 'the switch keeps its ground across the seam'); assert.notEqual(near.thumb, far.thumb); assert.deepEqual([far.at, far.state, far.box], [near.at, near.state, near.box], 'the two pictures of the switch do not line up');
      // Held still for a moment, or the way back counts as a throw.
      await p.mouse.move(x, y); await p.waitForTimeout(150); await p.mouse.up(); await consistent(p, 'dark');
      // The other scheme is the same two colours the other way round, so the change of scheme is the seam arriving.
      await p.locator('header [data-scheme-toggle]').click(); await p.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await settled(p); await p.mouse.move(0, 0); const [now] = await faces(); assert.deepEqual([now.track, now.thumb, now.state], [far.track, far.thumb, 'true']);
    });
    await run('switch-wipe-below-hero', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      await seen(p); await p.goto(base); await settled(p); await p.waitForTimeout(900); const rest = (await themeState(p)).share, toggle = p.locator('[data-bar] [data-scheme-toggle]');
      await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.locator('[data-bar][data-on]').waitFor(); await p.waitForTimeout(250); await toggle.click(); await p.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await settled(p); await consistent(p, 'light'); assert.equal((await themeState(p)).share, rest);
      // A press during the wipe reaches the button although the page is a snapshot.
      const box = await toggle.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2; await p.mouse.click(x, y); await p.waitForTimeout(250); await p.mouse.click(x, y); await p.waitForTimeout(1400); await settled(p); await consistent(p, 'light'); row.measurements = await themeState(p);
    });

    // Resizing, scrolling and touch.
    for (const [from, width] of [[390, 1440], [1440, 900], [900, 390]]) await run(`resize-${from}-${width}`, { reducedMotion: 'no-preference', viewport: { width: from, height: 1000 } }, async (p, _c, row) => {
      await seen(p); await p.addInitScript(motionProbe); await p.goto(`${base}/#palette`); await settled(p); await p.waitForTimeout(900);
      await p.setViewportSize({ width, height: 1000 }); const started = await p.evaluate(() => window.__resizeProbe.started(600)), still = await p.evaluate(() => window.__resizeProbe.still(900)); await overflow(p); const text = await alignment(p);
      row.measurements = { started, still, text }; assert.deepEqual(started, [], 'the resize started motion'); assertStill(still, `${from} to ${width}`); assert.ok(text.worst <= 1, `the text field is ${text.worst}px off after the resize`);
    });
    await run('resize-late-fonts', { reducedMotion: 'no-preference' }, async (p, _c, row) => {
      let release; const gate = new Promise((resolve) => { release = resolve; }); await p.route('**/*.woff2', async (route) => { await gate; await route.continue(); });
      await seen(p); await p.addInitScript(motionProbe); await p.goto(base, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => !document.documentElement.hasAttribute('data-intro')); await p.waitForTimeout(900); release(); await settled(p); await p.waitForTimeout(200);
      const still = await p.evaluate(() => window.__resizeProbe.still(600)), text = await alignment(p); row.measurements = { still, text }; assertStill(still, 'late fonts'); assert.ok(text.worst <= 1, `the text field is ${text.worst}px off once the fonts arrive`);
    });
    await run('resize-mid-glide', { reducedMotion: 'no-preference', viewport: { width: 1100, height: 1000 } }, async (p, _c, row) => {
      await seen(p); await p.addInitScript(() => { const native = requestAnimationFrame; window.heldFrames = []; window.requestAnimationFrame = (callback) => native((time) => { if (window.freezeFrames) window.heldFrames.push(callback); else callback(time); }); });
      await p.goto(base); await settled(p); await p.waitForTimeout(900); const box = await p.locator('[data-hero-handle]').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 25, y); await p.mouse.up();
      await p.evaluate(() => { window.freezeFrames = true; }); const before = (await themeState(p)).share; await p.setViewportSize({ width: 768, height: 1000 }); const after = (await themeState(p)).share; row.measurements = { before, after }; assert.ok(Math.abs(after - before) < .001, JSON.stringify(row.measurements));
    });
    await run('touch-scroll', { hasTouch: true, viewport: { width: 390, height: 1000 } }, async (p, c, row) => {
      await seen(p); await p.goto(base); await settled(p); const before = (await themeState(p)).share;
      const prevented = await p.locator('[data-hero]').evaluate((e) => { const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, button: 0, clientX: 30, clientY: 350 }); e.dispatchEvent(event); return event.defaultPrevented; }); assert.equal(prevented, false);
      if (name === 'chromium') { const session = await c.newCDPSession(p); await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 30, y: 360 }] }); for (const y of [310, 260, 210, 160]) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 30, y }] }); await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); row.measurements.method = 'native CDP touch swipe'; }
      else { await p.mouse.move(30, 300); await p.mouse.wheel(0, 350); row.measurements.method = 'emulated touch admission plus native scroll (Playwright exposes touch tap only)'; }
      await p.waitForTimeout(300); assert.ok(await p.evaluate(() => scrollY) > 0); assert.equal((await themeState(p)).share, before);
    });

    if (name === 'chromium') await run('touch-scroll-from-code', { hasTouch: true, viewport: { width: 390, height: 780 } }, async (p, c, row) => {
      await seen(p); await p.goto(base); await settled(p); const session = await c.newCDPSession(p), field = p.locator('.code-input');
      const swipe = async () => { const box = await field.boundingBox(), from = Math.min(700, box.y + 300); await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: from }] }); for (let y = from - 30; y > from - 200; y -= 30) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y }] }); await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300); return p.evaluate(() => ({ page: Math.round(scrollY), code: document.querySelector('.code-input').scrollTop })); };
      const top = await p.evaluate(() => Math.round(scrollY)), sample = await swipe(); assert.ok(sample.page > top + 80, 'a swipe on the sample did not move the page'); assert.equal(sample.code, 0);
      await paste(p, name, Array.from({ length: 80 }, (_, i) => `const tide${i} = ${i};`).join('\n')); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(200); const own = await swipe(); row.measurements = { top, sample, own }; assert.ok(own.code > 80, 'the visitor cannot scroll their own code');
    });

    // The seam's physics, the intro and its handoff.
    if(name==='chromium')for(const input of ['pointer','touch'])await run(`throw-flick-${input}`,{hasTouch:input==='touch',viewport:{width:input==='touch'?768:1440,height:1000},reducedMotion:'no-preference'},async(p,c,row)=>{
      await seen(p);await p.addInitScript(motionProbe);
      await p.goto(base);await settled(p);await p.waitForTimeout(900);
      const geometry=await p.locator('[data-hero]').evaluate(h=>{const r=h.getBoundingClientRect();return {width:r.width,height:r.height,bottom:r.bottom,share:Number(h.dataset.heroShare)};});
      assert.ok(geometry.share>.3&&geometry.share<.7,`the flick did not start from rest but from ${geometry.share}`);
      await p.evaluate(()=>{
        window.__inputs=[];window.__commits=[];
        for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])window.addEventListener(type,e=>window.__inputs.push({type:e.type,pointerType:e.pointerType,trusted:e.isTrusted,x:e.clientX,y:e.clientY,t:performance.now(),share:window.__resizeProbe.share(),dragging:document.querySelector('[data-hero]').classList.contains('hero-dragging'),onHandle:!!e.target.closest('[data-hero-handle]')}));
        window.addEventListener('pointerup',()=>{window.__t0=performance.now();window.__motionFrom=window.__resizeProbe.share();window.__ended=window.__resizeProbe.end(window.__t0);},{capture:true,once:true});
        new MutationObserver(records=>{for(const r of records)if(r.attributeName==='data-theme')window.__commits.push({t:performance.now()-window.__t0,theme:document.documentElement.dataset.theme,share:window.__resizeProbe.share()});}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
      });
      const box=await p.locator('[data-hero-handle]').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
      // The pointer projection misses the magnet, so only speed admits its commit. The touch hold
      // lets the initial press leave the velocity window before two native move samples.
      const distance=input==='touch'?64:44;
      if(input==='pointer'){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-distance,y);await p.mouse.up();}
      else{const session=await c.newCDPSession(p);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.waitForTimeout(110);await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+1,y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-distance,y}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
      row.measurements=await p.evaluate(()=>({inputs:window.__inputs,commits:window.__commits,t0:window.__t0,share:window.__resizeProbe.share(),theme:document.documentElement.dataset.theme}));Object.assign(row.measurements,{geometry,distance});
      await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');await settled(p);
      const motion=await p.evaluate(()=>window.__ended),recorded=await p.evaluate(()=>({inputs:window.__inputs,commits:window.__commits,t0:window.__t0,scroll:scrollY,transitions:window.__transitions}));
      row.measurements={method:input==='touch'?'native Chromium CDP touch':'native Playwright mouse',geometry,distance,...recorded,motion};
      const down=recorded.inputs.find(e=>e.type==='pointerdown'),up=recorded.inputs.find(e=>e.type==='pointerup');
      assert.ok(down&&up&&down.onHandle&&down.dragging,'the real handle did not admit the drag');
      assert.ok(recorded.inputs.every(e=>e.trusted&&e.pointerType===(input==='touch'?'touch':'mouse')),'the flick used synthetic input or the wrong pointer type');
      assert.equal(recorded.inputs.filter(e=>e.type==='pointerdown').length,1);assert.equal(recorded.inputs.filter(e=>e.type==='pointerup').length,1);assert.equal(recorded.inputs.filter(e=>e.type==='pointercancel').length,0);
      const samples=recorded.inputs.filter(e=>['pointerdown','pointermove'].includes(e.type)&&e.t>=down.t&&up.t-e.t<=90),first=samples[0],last=samples.at(-1);
      assert.ok(samples.length>=2,'release has fewer than two recent real input samples');
      const velocity=(last.share-first.share)/Math.max(16,last.t-first.t),normalSpeed=velocity*(geometry.width+geometry.height)/Math.SQRT2,projection=up.share+velocity*320;
      Object.assign(row.measurements,{velocity,normalSpeed,projection,releaseElapsed:up.t-down.t});
      assert.ok(normalSpeed>=1,`flick below speed threshold: ${normalSpeed}`);if(input==='pointer')assert.ok(projection<.94,`the pointer projection reached the far magnet without needing speed: ${projection}`);
      assert.ok(motion.arrived!==undefined&&motion.arrived<=720+motion.frame,'the committing flick missed its arrival deadline');
      assert.equal(recorded.commits.length,1,'one throw must commit exactly once');assert.equal(recorded.commits[0].theme,'light');
      // The page scene may defer its root mutation while Chromium prepares a snapshot. Its request must start at arrival.
      // A hero that fills the window has nothing below it to wipe.
      assert.equal(recorded.transitions.length,geometry.bottom<1000?1:0,'one flick must request one page scene, and only for a page in view');assert.ok(recorded.transitions.every(({start})=>Math.abs(start-motion.arrived)<=motion.frame),'commit request did not coincide with edge arrival');assert.ok(recorded.commits[0].t>=motion.arrived-motion.frame,'theme committed before edge arrival');
      assert.equal(recorded.scroll,0,'a handle flick scrolled the page');await consistent(p,'light');
    });
    for(const direction of ['left','right'])await run(`throw-returns-${direction}`,{reducedMotion:'no-preference'},async(p,_c,row)=>{
      await seen(p);await p.goto(base);await settled(p);await p.waitForTimeout(900);const rest=(await themeState(p)).share;
      // The seam starts away from its place on page load, so a return to where the drag began would show.
      await p.locator('[data-hero-handle]').press('ArrowLeft');await p.waitForTimeout(300);const moved=(await themeState(p)).share;assert.ok(moved>rest+.03,'the key did not move the seam');
      const box=await p.locator('[data-hero-handle]').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,step=direction==='left'?-60:60;
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+step,y);await p.mouse.move(x+step*3,y);
      await p.evaluate(()=>{const hero=document.querySelector('[data-hero]'),path=window.__path=[];new MutationObserver(()=>{if(document.documentElement.dataset.theme==='light')path.push(Number(hero.dataset.heroShare));}).observe(hero,{attributes:true,attributeFilter:['data-hero-share']});});await p.mouse.up();
      await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');await settled(p);await consistent(p,'light');
      const returned=(await themeState(p)).share;row.measurements={rest,moved,returned};assert.ok(Math.abs(returned-rest)<1e-6,`the seam returned to ${returned}, not ${rest}`);
      const path=await p.evaluate(()=>window.__path),edge=direction==='left'?0:1;row.measurements.path=path;assert.equal(path[0],edge,'the seam did not start from the opposite edge');assert.ok(path.length>5&&path.every((share,i)=>!i||(share-path[i-1])*(edge?-1:1)>=0),`the seam did not travel back: ${path}`);
    });
    for(const width of [1440,390,320])for(const scheme of ['dark','light'])await run(`splash-labels-${scheme}-${width}`,{viewport:{width,height:1000},colorScheme:scheme,reducedMotion:'no-preference'},async(p,_c,row)=>{
      await p.goto(base,{waitUntil:'domcontentloaded'});const dark=await introColours(p);assert.deepEqual([dark.pending,dark.html,dark.body],['pending',dark.ground,dark.ground],'the page behind the intro is not dark');await p.waitForTimeout(1200);const drawn=await introColours(p);assert.equal(drawn.slat,drawn.keyword,'the intro is not in the dark colours');const boxes=await p.locator('.splash-intro__label').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));assert.equal(boxes.length,8);assert.ok(boxes.every(r=>r.x>=0&&r.y>=0&&r.right<=width&&r.bottom<=1000),JSON.stringify(boxes));assert.ok((await p.locator('.splash-intro__wordmark').getAttribute('src')).includes('aion-wordmark-light.webp'));row.measurements={boxes};
    });
    await run('splash-first-skip-reload',{reducedMotion:'no-preference'},async(p,_c,row)=>{
      await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForTimeout(200);assert.equal(await p.locator('html').getAttribute('data-intro'),'pending');await p.keyboard.press('Escape');await settled(p);await p.reload({waitUntil:'domcontentloaded'});assert.equal(await p.locator('html').getAttribute('data-intro'),'pending');assert.equal(await p.locator('.splash-intro').count(),1);row.measurements={session:await p.evaluate(()=>sessionStorage.getItem('aion-site-intro'))};
    });
    await run('splash-tap-skip',{hasTouch:true,...(name==='firefox'?{}:{isMobile:true}),reducedMotion:'no-preference',viewport:{width:390,height:780}},async(p,_c,row)=>{
      await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('.splash-intro').waitFor();await p.waitForTimeout(300);const hint=await p.locator('.splash-intro__skip').innerText();await p.touchscreen.tap(200,600);await settled(p);
      row.measurements=await p.evaluate(()=>({under:document.elementFromPoint(200,600).className,active:document.activeElement.tagName}));
      assert.equal(row.measurements.under,'code-input','the tap was not over the editor');assert.equal(row.measurements.active,'BODY','the tap that skipped the intro went on into the page');
      // Playwright's Firefox cannot emulate a phone.
      if(name!=='firefox')assert.equal(hint,'Tap to skip');
    });
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932], [844, 390], [768, 1024], [1200, 600], [1440, 900]]) await run(`intro-labels-${width}`, { reducedMotion: 'no-preference', viewport: { width, height } }, async (p, _c, row, capture) => {
      // The bands stand still where they land, so the check has all the time it needs.
      await p.addInitScript(() => { const animate = Element.prototype.animate, timeout = window.setTimeout; Element.prototype.animate = function (...all) { const one = animate.apply(this, all); if (this.matches('[data-intro-slat]')) one.finish(); return one; }; window.setTimeout = (run, delay, ...all) => timeout(run, delay > 1000 && delay < 4000 ? 60000 : delay, ...all); });
      await p.goto(base, { waitUntil: 'domcontentloaded' }); await p.locator('.splash-intro__label').first().waitFor(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100);
      const labels = row.measurements = await p.evaluate(() => {
        const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }, over = ['.splash-intro__plate', '.splash-intro__skip'].map((name) => box(document.querySelector(name)));
        return [...document.querySelectorAll('[data-intro-slat]')].map((slat, index, all) => {
          const band = (innerWidth + innerHeight) / all.length, parts = [...slat.querySelector('.splash-intro__label').childNodes].map((node) => { const range = document.createRange(); range.selectNodeContents(node); return box(range); });
          // The letters are lower than their line, so each corner may lie that much outside the band.
          const first = parts[0], last = parts.at(-1), slack = (last.bottom - last.top) * .2;
          return { role: slat.dataset.index, inside: parts.every((r) => r.left >= 2 && r.top >= 2 && r.right <= innerWidth - 2 && r.bottom <= innerHeight - 2), band: first.left + first.top + slack >= index * band && Math.max(...parts.map((r) => r.right)) + last.bottom - slack <= (index + 1) * band + 2, clear: parts.every((r) => over.every((o) => r.right <= o.left || r.left >= o.right || r.bottom <= o.top || r.top >= o.bottom)) };
        });
      });
      assert.equal(labels.length, 8); for (const label of labels) assert.ok(label.inside && label.band && label.clear, `label ${label.role} is cut off or covered: ${JSON.stringify(label)}`);
      await capture();
    });
    await run('intro-reload',{reducedMotion:'no-preference'},async(p,_c,row,capture)=>{
      await p.addInitScript(introProbe);await p.goto(base,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.__introProbe.removedAt!==null);await p.waitForTimeout(750);
      const first=await introEvidence(p);row.measurements.first=first;assertIntroFirstPaint(first);
      assert.equal(await p.evaluate(()=>sessionStorage.getItem('aion-site-intro')),'played');
      await p.reload({waitUntil:'domcontentloaded'});assert.equal(await p.locator('html').getAttribute('data-intro'),'pending');
      await capture('intro-reload-pending');await p.waitForFunction(()=>window.__introProbe.removedAt!==null);await p.waitForTimeout(750);
      const reload=await introEvidence(p);row.measurements.reload=reload;assertIntroFirstPaint(reload);
      assert.notEqual(reload.documentId,first.documentId);assert.ok(reload.frames.every(f=>f.navigationType==='reload'),'reload navigation type missing');
      // Leave and return through the browser history; persisted pageshow distinguishes a restored document from a new one.
      await p.goto(base+'/robots.txt');await p.goBack({waitUntil:'domcontentloaded'});await p.waitForTimeout(200);
      const back=await introEvidence(p),show=back.pageshows.at(-1);row.measurements.back={...back,method:show?.persisted?'actual goBack with bfcache restoration':'actual goBack with back_forward document navigation'};
      assert.ok(show?.persisted||show?.navigationType==='back_forward','goBack was not a history navigation');
      assert.equal(await p.locator('html').getAttribute('data-intro'),null);assert.equal(await p.locator('.splash-intro').count(),0);
      const restored=back.frames.filter(f=>f.t>=show.t);assert.ok(restored.length,'no history-return frames');assert.ok(restored.every(f=>!f.pending&&!f.overlay),'history return replayed the intro');
      await capture('intro-back-forward');
      await p.route('**/assets/*.js',route=>route.abort());await p.reload({waitUntil:'domcontentloaded'});
      assert.equal(await p.locator('html').getAttribute('data-intro'),'pending');await p.waitForFunction(()=>window.__introProbe.gateReleasedAt!==null,{},{timeout:5000});
      await p.waitForTimeout(50);const blocked=await introEvidence(p);row.measurements.blockedReload=blocked;
      assert.ok(blocked.frames.every(f=>f.navigationType==='reload'));assert.equal(blocked.insertedAt,null,'blocked client unexpectedly played');
      const intervals=blocked.frames.slice(1).map((f,i)=>f.t-blocked.frames[i].t).sort((a,b)=>a-b),frame=intervals[Math.floor(intervals.length/2)];
      row.measurements.fallback={releaseMs:blocked.gateReleasedAt-blocked.pendingAt,frame};
      assert.ok(row.measurements.fallback.releaseMs<=4100,'bootstrap fallback missed its 4 s deadline');
      assert.ok(blocked.frames.some(f=>f.appVisible&&!f.pending),'fallback did not paint content');await capture('intro-reload-blocked-released');
    });
    await run('intro-reload-hash',{reducedMotion:'no-preference'},async(p,_c,row,capture)=>{
      await p.addInitScript(()=>{window.__hashProbe={sceneAtGate:null};new MutationObserver(()=>{if(window.__hashProbe.sceneAtGate===null&&!document.documentElement.hasAttribute('data-intro')){queueMicrotask(()=>{const e=document.getElementById('install');if(e){const r=e.getBoundingClientRect();window.__hashProbe.sceneAtGate=r.top<innerHeight&&r.bottom>0;}});}}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-intro']});});
      await p.goto(base+'/#install',{waitUntil:'domcontentloaded'});await settled(p);
      assert.equal(await p.locator('html').getAttribute('data-intro'),null,'a deep link played the intro');
      await p.reload({waitUntil:'domcontentloaded'});
      assert.equal(await p.locator('html').getAttribute('data-intro'),'pending','a reload with a hash did not play the intro');
      await capture('intro-reload-hash-pending');assert.equal(await p.locator('.splash-intro').count(),1);
      await settled(p);await p.waitForTimeout(400);
      assert.equal(await inView(p,'install'),true,'#install is not in the viewport after the intro');
      row.measurements.atGate=await p.evaluate(()=>window.__hashProbe.sceneAtGate);
      assert.equal(row.measurements.atGate,true,'the target was not in view when the page was revealed');
    });
    await run('intro-hard-reload',{reducedMotion:'no-preference'},async(p,c,row,capture)=>{
      await p.goto(base,{waitUntil:'domcontentloaded'});await settled(p);
      if(name==='chromium'){const session=await c.newCDPSession(p);await session.send('Page.reload',{ignoreCache:true});row.measurements.method='CDP Page.reload ignoreCache';}
      else{await p.reload({waitUntil:'domcontentloaded'});row.measurements.method='page.reload';}
      await p.waitForFunction(()=>document.documentElement.dataset.intro==='pending'||!!document.querySelector('.splash-intro'),{},{timeout:3000});
      await capture('intro-hard-reload');await settled(p);
    });
    await run('intro-exit-frames',{reducedMotion:'no-preference'},async(p,_c,row,capture)=>{
      await p.addInitScript(exitFrameProbe);await p.goto(base,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.__exitFrames.removedAt!==null);await p.waitForTimeout(250);
      const probe=await p.evaluate(()=>window.__exitFrames);
      const dropped=(from,to)=>{const times=probe.frames.filter(t=>t>=from&&t<=to);return times.slice(1).filter((t,i)=>t-times[i]>25).length;};
      const entrance=dropped(probe.insertedAt,probe.insertedAt+80+7*70+560),exit=dropped(probe.gateReleasedAt,probe.removedAt);
      row.measurements.exitFrames={entrance,exit,entranceMs:80+7*70+560,exitMs:probe.removedAt-probe.gateReleasedAt};
      await capture('intro-exit-frames');
      // Software compositing of viewport-wide slats drops 4 to 6 exit frames in headless Firefox and more in Chromium, so only Firefox asserts, and only against a visible stall.
      if(name==='firefox')assert.ok(exit<=entrance+8,`exit dropped ${exit} frames against ${entrance} in the entrance`);
    });
    await run('intro-handoff',{reducedMotion:'no-preference'},async(p,_c,row,capture)=>{
      await p.addInitScript(introProbe);await p.goto(base,{waitUntil:'domcontentloaded'});
      row.measurements.exitScreenshots=[];
      for(const target of [1760,1950,2300,2800,2960]){
        await p.waitForFunction(at=>window.__introProbe.insertedAt!==null&&performance.now()-window.__introProbe.insertedAt>=at,target);
        const before=await p.evaluate(()=>window.__introProbe.sample(performance.now()));await capture(`intro-handoff-${target}`);
        const after=await p.evaluate(()=>window.__introProbe.sample(performance.now()));row.measurements.exitScreenshots.push({target,before,after,path:row.artifacts.at(-1)});
      }
      await p.waitForFunction(()=>window.__introProbe.removedAt!==null);await p.waitForTimeout(750);
      const probe=await introEvidence(p);row.measurements.timeline=probe;assertIntroFirstPaint(probe);
      const frames=probe.frames.filter(f=>f.t>=probe.insertedAt),last=frames.findLastIndex(f=>f.introPaint),firstHero=frames.findIndex(f=>f.heroPaint);
      assert.ok(last>=0&&firstHero>=0,'missing intro or hero paint samples');
      assert.ok(firstHero<=last+1,'hero content missed the frame after the last intro frame');
      assert.ok(frames.every(f=>f.introPaint||f.heroPaint),'blank frame during the handoff');
      assert.ok(probe.gateReleasedAt<probe.removedAt,'content was held hidden until overlay removal');
      const exit=frames.filter(f=>f.t>=probe.gateReleasedAt&&f.t<=probe.removedAt);
      const intermediate=Array.from({length:8},(_,i)=>exit.filter(f=>f.slats[i]>.01&&f.slats[i]<.99).map(f=>f.slats[i]));row.measurements.opacityIntermediateFrames=intermediate.map(v=>v.length);
      for(const [i,values] of intermediate.entries()){assert.ok(new Set(values).size>=2,`slat ${i} switched opacity without two intermediate frames`);assert.ok(values.every((v,j)=>j===0||v<=values[j-1]),`slat ${i} opacity reversed`);}
      row.measurements.handoff={firstHeroFrame:firstHero,lastIntroFrame:last,firstHeroMs:frames[firstHero].t-probe.insertedAt,lastIntroMs:frames[last].t-probe.insertedAt,blankFrames:frames.filter(f=>!f.introPaint&&!f.heroPaint).length};
    });
    await run('splash-blocked-client-timeout',{reducedMotion:'no-preference'},async(p,_c,row)=>{
      await p.route('**/assets/*.js',route=>route.abort());await p.goto(base,{waitUntil:'domcontentloaded'});assert.equal(await p.locator('html').getAttribute('data-intro'),'pending');const start=Date.now();await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-intro'),{},{timeout:5000});row.measurements.releaseMs=Date.now()-start;assert.ok(row.measurements.releaseMs<=4100);await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-client'),{},{timeout:1000});assert.equal(await p.locator('.how h3:visible').count(),await p.locator('a[data-app]').count(),'the steps stay hidden when the client does not arrive');assert.equal(await p.locator('[data-pick]').isVisible(),false);assert.equal(await p.locator('#app').evaluate(e=>getComputedStyle(e).visibility),'visible');
    });    await run('intro-skipped', { reducedMotion: 'no-preference' }, async (p) => { await p.goto(`${base}/#install`, { waitUntil: 'domcontentloaded' }); assert.equal(await p.locator('html').getAttribute('data-intro'), null); await settled(p); assert.ok(await inView(p, 'install')); });
  } finally { await browser.close(); }
  const result = { browser: name, version, passed: rows.length > 0 && rows.every((row) => row.passed), cases: rows.length, seconds: Math.round((Date.now() - started) / 1000), failed: rows.filter((row) => !row.passed).map((row) => row.id), rows }; await writeFile(`${dir}/results.json`, JSON.stringify(result, null, 2)); return result;
}
const names = process.env.BROWSER ? [process.env.BROWSER] : ['chromium', 'firefox', 'webkit'];
for (const name of names) assert.ok(['chromium', 'firefox', 'webkit'].includes(name), `Unknown BROWSER ${name}`);
const results = (await Promise.all(names.map(engineRun))).map(({ rows, ...summary }) => summary);
await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2)); console.log(JSON.stringify(results, null, 2));
if (results.some((result) => !result.passed)) process.exitCode = 1;

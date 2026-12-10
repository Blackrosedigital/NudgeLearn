// End-to-end checks for the Nudge Learn site. Run with: npm test
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { start } = require('./server');

const ROOT = path.resolve(__dirname, '..');
const PAGES = ['index.html', 'privacy.html', 'terms.html', '404.html'];
const SIGNUP = 'https://formsubmit.co/ajax/christopher@blackrosedigital.com';
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

let base, browser;

async function openPage(file, opts) {
  const ctx = await browser.newContext(opts || {});
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.goto(base + '/' + file);
  return { page, ctx, problems };
}

// ---------- Static checks ----------
test('every page has a strict CSP and no inline scripts, styles or handlers', async () => {
  for (const f of PAGES) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.match(html, /Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self';/, f + ' CSP');
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, f + ' has an inline script');
    assert.doesNotMatch(html, /\sstyle="/i, f + ' has an inline style attribute');
    assert.doesNotMatch(html, /<style[\s>]/i, f + ' has a style block');
    assert.doesNotMatch(html, /\son[a-z]+="/i, f + ' has an inline event handler');
  }
});

test('no third-party resources are loaded (fonts and scripts are self-hosted)', async () => {
  for (const f of PAGES) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const srcs = [...html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const s of srcs) assert.ok(!/^https?:\/\//.test(s), f + ' loads external ' + s);
  }
});

test('no secrets or keys are committed', async () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    ['node_modules', '.git', 'fonts'].includes(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const pattern = /(api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}['"]|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}/i;
  for (const f of walk(ROOT)) {
    if (/\.(woff2|png|jpg)$/.test(f) || f.endsWith('run.js')) continue;
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), pattern, 'possible secret in ' + path.relative(ROOT, f));
  }
});

// ---------- Page loads ----------
test('every page loads with no console errors, CSP violations or broken assets', async () => {
  for (const f of PAGES) {
    const { page, ctx, problems } = await openPage(f);
    const failed = [];
    page.on('requestfailed', (r) => failed.push(r.url()));
    await page.waitForLoadState('networkidle');
    assert.deepStrictEqual(problems, [], f + ': ' + problems.join(' | '));
    assert.deepStrictEqual(failed, [], f + ' failed requests');
    const fontsOk = await page.evaluate(() => document.fonts.check('800 40px "Bricolage Grotesque"') && document.fonts.check('400 18px "Atkinson Hyperlegible"'));
    assert.ok(fontsOk, f + ' fonts did not load');
    await ctx.close();
  }
});

test('every internal link and anchor resolves', async () => {
  for (const f of PAGES.filter((p) => p !== '404.html')) {
    const { page, ctx } = await openPage(f);
    const links = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
    for (const href of links) {
      if (/^(mailto:|https?:)/.test(href)) continue;
      const [file, hash] = href.split('#');
      const target = file || f;
      assert.ok(fs.existsSync(path.join(ROOT, target)), f + ' links to missing ' + href);
      if (hash) {
        const html = fs.readFileSync(path.join(ROOT, target), 'utf8');
        assert.ok(html.includes('id="' + hash + '"'), f + ' links to missing anchor ' + href);
      }
    }
    await ctx.close();
  }
});

test('external links are safe and email address is consistent', async () => {
  for (const f of PAGES) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of html.matchAll(/<a [^>]*href="https?:[^"]+"[^>]*>/g)) assert.match(m[0], /rel="noopener noreferrer"/, f + ': ' + m[0]);
    for (const m of html.matchAll(/mailto:([^"?]+)/g)) assert.strictEqual(m[1], 'christopher@blackrosedigital.com', f);
  }
});

// ---------- Accessibility ----------
test('pages pass axe accessibility checks (WCAG 2.2 AA)', async () => {
  const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const f of PAGES) {
    for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      const { page, ctx } = await openPage(f, { viewport: vp });
      await page.addScriptTag({ content: axeSource }).catch(async () => {
        // CSP blocks injected scripts, so evaluate the source directly instead.
        await page.evaluate(axeSource);
      });
      const res = await page.evaluate(async () => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      const bad = res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
      assert.deepStrictEqual(bad, [], f + ' @' + vp.width + ': ' + bad.join(' | '));
      await ctx.close();
    }
  }
});

test('no horizontal scrolling on a phone', async () => {
  for (const f of PAGES) {
    const { page, ctx } = await openPage(f, { viewport: { width: 360, height: 780 } });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, f + ' overflows by ' + overflow + 'px');
    await ctx.close();
  }
});

// ---------- Hero tutor demo ----------
test('demo: hint ladder gives three hints then stops', async () => {
  const { page, ctx } = await openPage('index.html');
  for (let i = 0; i < 3; i++) await page.click('#demo-hint');
  assert.strictEqual(await page.locator('#demo-log .bubble.hint').count(), 3);
  assert.ok(await page.isDisabled('#demo-hint'));
  assert.match(await page.textContent('#demo-hint'), /No more hints/);
  await ctx.close();
});

test('demo: wrong answers get targeted feedback, right answer is marked', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.fill('#demo-answer', '18'); await page.press('#demo-answer', 'Enter');
  assert.match(await page.locator('#demo-log .bubble.bad').last().textContent(), /not 2x/);
  await page.fill('#demo-answer', '2'); await page.press('#demo-answer', 'Enter');
  assert.match(await page.locator('#demo-log .bubble.bad').last().textContent(), /\+ 7/);
  await page.fill('#demo-answer', 'banana'); await page.press('#demo-answer', 'Enter');
  assert.match(await page.locator('#demo-log .bubble.bad').last().textContent(), /need a number/);
  await page.fill('#demo-answer', 'x = 9'); await page.press('#demo-answer', 'Enter');
  assert.match(await page.locator('#demo-log .bubble.good').textContent(), /x = 9/);
  assert.ok(await page.isDisabled('#demo-answer'));
  await ctx.close();
});

test('demo: typed text is shown as text, never run as HTML', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.fill('#demo-answer', '<img src=x>');
  await page.press('#demo-answer', 'Enter');
  assert.strictEqual(await page.locator('#demo-log img').count(), 0);
  assert.strictEqual(await page.locator('#demo-log .bubble.student').last().textContent(), '<img src=x>');
  await ctx.close();
});

// ---------- Study modes ----------
test('mode tabs switch panels by click and by arrow keys', async () => {
  const { page, ctx } = await openPage('index.html');
  assert.ok(await page.isVisible('#panel-learn'));
  await page.click('#tab-exam');
  assert.ok(await page.isVisible('#panel-exam'));
  assert.ok(await page.isHidden('#panel-learn'));
  await page.focus('#tab-exam');
  await page.keyboard.press('ArrowDown');
  assert.ok(await page.isVisible('#panel-snap'));
  assert.strictEqual(await page.getAttribute('#tab-snap', 'aria-selected'), 'true');
  await page.keyboard.press('Home');
  assert.ok(await page.isVisible('#panel-learn'));
  await ctx.close();
});

test('learn mode marks the choice', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.click('#learn-choice button:nth-child(2)');
  assert.match(await page.textContent('#learn-feedback'), /Not quite/);
  await page.click('#learn-choice button[data-right]');
  assert.match(await page.textContent('#learn-feedback'), /3x = 15/);
  await ctx.close();
});

test('exam mode timer starts, pauses and resets', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.click('#tab-exam');
  await page.click('#exam-start');
  await page.waitForTimeout(2200);
  const t = await page.textContent('#exam-timer');
  assert.notStrictEqual(t, '01:30:00');
  await page.click('#exam-start');
  assert.match(await page.textContent('#exam-start'), /Resume/);
  await page.click('#exam-reset');
  assert.strictEqual(await page.textContent('#exam-timer'), '01:30:00');
  await ctx.close();
});

test('snap a question previews a photo locally and rejects non-images', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.click('#tab-snap');
  const sent = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  await page.setInputFiles('#snap-file', { name: 'q.png', mimeType: 'image/png', buffer: png });
  assert.strictEqual(await page.locator('#snap-out img').count(), 1);
  assert.match(await page.textContent('#snap-out'), /what do you already know/);
  await page.setInputFiles('#snap-file', { name: 'q.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
  assert.match(await page.textContent('#snap-out'), /isn’t a photo/);
  assert.deepStrictEqual(sent, [], 'snap must not upload anything');
  await ctx.close();
});

test('nudge map draws every unit and shows details on tap', async () => {
  const { page, ctx } = await openPage('index.html');
  assert.strictEqual(await page.locator('.stone').count(), 21);
  await page.click('.stone:has-text("Expanding brackets")');
  assert.match(await page.textContent('#map-detail'), /Revisit/);
  assert.strictEqual(await page.getAttribute('.stone:has-text("Expanding brackets")', 'aria-pressed'), 'true');
  await ctx.close();
});

// ---------- Pilot sign-up ----------
test('sign-up: empty form shows errors and sends nothing', async () => {
  const { page, ctx } = await openPage('index.html');
  let hits = 0;
  await page.route(SIGNUP, (r) => { hits++; r.fulfill({ status: 200, body: '{"success":"true"}' }); });
  await page.click('#pf-submit');
  assert.match(await page.textContent('#pf-name-err'), /Enter your name/);
  assert.match(await page.textContent('#pf-email-err'), /email address/);
  assert.match(await page.textContent('#pf-consent-err'), /parent or carer/);
  assert.strictEqual(await page.getAttribute('#pf-name', 'aria-invalid'), 'true');
  assert.strictEqual(hits, 0);
  await page.fill('#pf-email', 'not-an-email');
  await page.click('#pf-submit');
  assert.match(await page.textContent('#pf-email-err'), /email address/);
  assert.strictEqual(hits, 0);
  await ctx.close();
});

test('sign-up: valid application is sent as JSON with only the expected fields', async () => {
  const { page, ctx } = await openPage('index.html');
  let body = null, headers = null;
  await page.route(SIGNUP, (r) => { body = JSON.parse(r.request().postData()); headers = r.request().headers(); r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' }); });
  await page.fill('#pf-name', 'Sam Parent');
  await page.fill('#pf-email', 'sam@example.com');
  await page.selectOption('#pf-year', 'Year 10');
  await page.check('#pf-consent');
  await page.click('#pf-submit');
  await page.waitForSelector('#pf-status .status.ok');
  assert.match(await page.textContent('#pf-status'), /application is in/);
  assert.deepStrictEqual(Object.keys(body).sort(), ['_honey', '_subject', '_template', 'consent', 'email', 'name', 'subject', 'year_group']);
  assert.strictEqual(body.year_group, 'Year 10');
  assert.strictEqual(headers['content-type'], 'application/json');
  assert.strictEqual(await page.inputValue('#pf-name'), '', 'form resets');
  // Rapid resubmission is throttled.
  await page.fill('#pf-name', 'Sam Parent'); await page.fill('#pf-email', 'sam@example.com'); await page.check('#pf-consent');
  await page.click('#pf-submit');
  assert.match(await page.textContent('#pf-status'), /just applied/);
  await ctx.close();
});

test('sign-up: a server error tells the parent and offers email instead', async () => {
  const { page, ctx } = await openPage('index.html');
  await page.route(SIGNUP, (r) => r.fulfill({ status: 500, body: 'oops' }));
  await page.fill('#pf-name', 'Sam Parent');
  await page.fill('#pf-email', 'sam@example.com');
  await page.check('#pf-consent');
  await page.click('#pf-submit');
  await page.waitForSelector('#pf-status .status.fail');
  assert.match(await page.textContent('#pf-status'), /didn’t send/);
  assert.strictEqual(await page.getAttribute('#pf-status a', 'href'), 'mailto:christopher@blackrosedigital.com?subject=Nudge%20Learn%20pilot');
  assert.ok(!(await page.isDisabled('#pf-submit')), 'button re-enabled');
  await ctx.close();
});

test('sign-up: bots that fill the hidden field are dropped silently', async () => {
  const { page, ctx } = await openPage('index.html');
  let hits = 0;
  await page.route(SIGNUP, (r) => { hits++; r.fulfill({ status: 200, body: '{}' }); });
  await page.fill('#pf-name', 'Bot');
  await page.fill('#pf-email', 'bot@example.com');
  await page.check('#pf-consent');
  await page.evaluate(() => { document.getElementById('pf-website').value = 'spam'; });
  await page.click('#pf-submit');
  assert.strictEqual(hits, 0);
  await ctx.close();
});

(async () => {
  const server = await start(0);
  base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch();
  let failed = 0;
  for (const t of tests) {
    try { await t.fn(); console.log('  ok   ' + t.name); }
    catch (e) { failed++; console.log('  FAIL ' + t.name + '\n       ' + String(e.message).split('\n').join('\n       ')); }
  }
  await browser.close();
  server.close();
  console.log('\n' + (tests.length - failed) + ' of ' + tests.length + ' checks passed');
  process.exit(failed ? 1 : 0);
})();

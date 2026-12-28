/* End-to-end tests: the Anna workbench, driven like a user, against a REAL
 * backend (Flask + Postgres via deploy/entrypoint-free.sh, or docker-compose).
 *
 *   ANNA_E2E_API=http://localhost:8000 npm run test:e2e
 *
 * The backend must have the offline corpus loaded (`flask engine demo`,
 * which the free-tier entrypoint runs on boot). Outages are simulated in the
 * browser (request interception), so the backend itself is never stopped.
 * See docs/TESTING.md.
 */
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { after, before, describe, test } = require("node:test");

const { chromium } = require("playwright");
const { startStaticServer } = require("./static-server");

// axe-core, the accessibility rule engine the accessibility test injects.
const AXE = (() => {
  try { return require.resolve("axe-core/axe.min.js"); } catch (error) { return null; }
})();

const API = (process.env.ANNA_E2E_API || "http://localhost:8000").replace(/\/+$/, "");
// The served directory: frontend/ by default; set ANNA_E2E_FRONTEND_DIR to test
// a build (dist/) exactly as a static host would serve it.
const FRONTEND_DIR = path.resolve(
  process.env.ANNA_E2E_FRONTEND_DIR || path.join(__dirname, "..", "..", "frontend")
);
// How long a state change may take. Local backends answer in milliseconds; a
// deployed free-tier backend may first need a minute to wake.
const WAIT_MS = Number(process.env.ANNA_E2E_WAIT_MS) || 20000;
// Timings a user never sees: shorter waits so outage paths finish quickly.
const FAST = { wakeBudgetMs: 4000, wakeRetryMs: 500, slowAfterMs: 300, retryDelays: [1000] };

let server;
let browser;

before(async () => {
  let health;
  try {
    health = await (await fetch(API + "/api/v1/health")).json();
  } catch (error) {
    throw new Error(
      "No Anna backend at " + API + " (" + error.message + "). Start one — " +
      "see docs/TESTING.md — or set ANNA_E2E_API."
    );
  }
  assert.equal(health.ready, true, "backend index is not ready: " + JSON.stringify(health));
  // Served with the static host's own headers — its Content-Security-Policy
  // included — so every test below runs the workbench under them.
  const host = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "frontend", "vercel.json"), "utf8"));
  const hostHeaders = {};
  host.headers.filter((rule) => rule.source === "/(.*)").forEach((rule) => {
    rule.headers.forEach((header) => { hostHeaders[header.key] = header.value; });
  });
  assert.ok(hostHeaders["Content-Security-Policy"], "frontend/vercel.json sets no Content-Security-Policy");
  server = await startStaticServer(FRONTEND_DIR, 0, hostHeaders);
  // Behind an egress proxy (e.g. testing a deployed backend from a sandbox),
  // set ANNA_E2E_BROWSER_PROXY; the local static server is always direct.
  const proxy = process.env.ANNA_E2E_BROWSER_PROXY;
  browser = await chromium.launch(
    // Chromium proxies loopback unless "<-loopback>" says otherwise.
    proxy ? { proxy: { server: proxy, bypass: "<-loopback>,127.0.0.1,localhost" } } : {}
  );
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

/* One page in a fresh browser profile, with page errors and API traffic
   recorded so a test can assert on what actually went over the wire. */
async function openPage(options) {
  options = options || {};
  const context = options.context || (await browser.newContext());
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT_MS); // a missing control fails in seconds, by name
  const errors = [];
  const api = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // A Content-Security-Policy violation (the static host's, or a backend
  // page's) is reported on the console, and is as much a failure.
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) {
      api.push(request.method() + " " + request.url().replace(/^https?:\/\/[^/]+/, ""));
    }
  });
  if (options.tuning) {
    await page.addInitScript((tuning) => { window.ANNA_RUNTIME_TUNING = tuning; }, options.tuning);
  }
  if (options.beforeLoad) await options.beforeLoad(page);
  const params = new URLSearchParams();
  if (options.api !== false) params.set("api", API);
  if (options.q) params.set("q", options.q);
  Object.keys(options.extra || {}).forEach((key) => params.set(key, options.extra[key]));
  await page.goto(server.url + "?" + params.toString(), { waitUntil: "load" });
  return { page, context, errors, api };
}

const text = (page, selector) => page.$eval(selector, (node) => node.textContent.trim());
const badge = (page) => text(page, "#runtime-badge");

function waitForBadge(page, expected, timeout) {
  return page.waitForFunction(
    (value) => document.querySelector("#runtime-badge").textContent === value,
    expected,
    { timeout: timeout || WAIT_MS }
  );
}

function waitForSearchSettled(page) {
  return page.waitForFunction(
    () => !document.querySelector("#results").hasAttribute("aria-busy"),
    null,
    { timeout: Math.max(30000, WAIT_MS) }
  );
}

async function search(page, query) {
  await page.fill("#q", query);
  await page.press("#q", "Enter");
  await waitForSearchSettled(page);
}

function resultSources(page) {
  return page.$$eval("#results .result-window .rw-title > span:first-child", (nodes) =>
    nodes.map((node) => node.textContent.trim())
  );
}

describe("Anna workbench, end to end", () => {
  test("landing: the workbench connects to the real backend and says so", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    assert.match(await text(page, "#conn-text"), /^Anna is online · \d+ documents$/);
    assert.equal(await page.$eval("#runtime-notice", (n) => n.hidden), true);
    assert.ok(api.some((call) => call === "GET /api/v1/health"), api.join("\n"));
    // Modes are labelled for what this backend actually runs.
    const modes = await page.$$eval("#mode option", (o) => o.map((x) => x.textContent));
    assert.ok(modes.every((label) => !/demo/i.test(label)), modes.join(", "));
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("landing with no ?api= uses the local backend default (port 8000)", { skip: API !== "http://localhost:8000" }, async () => {
    const { page, context } = await openPage({ api: false });
    await waitForBadge(page, "LIVE");
    await context.close();
  });

  test("search: a real query returns documents only Anna's index holds", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    await search(page, "library genesis");
    // The Shadow Libraries directory is not in the bundled Demo corpus, so
    // these hits can only have come from the backend.
    const sources = await resultSources(page);
    assert.ok(sources.includes("shadowlibraries"), "sources: " + sources.join(", "));
    assert.doesNotMatch(await text(page, "#status-metrics"), /demo-lexical/);
    assert.ok(api.some((call) => call.startsWith("GET /api/v1/search?q=library+genesis")), api.join("\n"));
    // Nonsense finds nothing — no padding the page with unrelated documents.
    await search(page, "zzqx plorfnog");
    assert.match(await text(page, "#results"), /Nothing found for “zzqx plorfnog”/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("a shared deep-page link lands on real results, not an empty page", async () => {
    // The API clamps page to 50; a link past the last page must not show
    // "Nothing found" (or "Page 1000000 of 1") for a query that has results.
    const { page, context, errors } = await openPage({ q: "library genesis", extra: { page: "1000000" } });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    assert.ok((await resultSources(page)).length > 0, await text(page, "#results"));
    assert.doesNotMatch(await text(page, "#pager"), /1000000/);
    assert.equal(new URL(page.url()).searchParams.get("page"), null, page.url());
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("evidence: a result's source passage, ranking and record can be inspected", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    await search(page, "circular buffer dma");
    await page.waitForSelector("#summary [data-cite]", { timeout: WAIT_MS });
    await page.click("#summary [data-cite]");
    const quote = await text(page, "#summary details.evidence-source[open] .evidence-quote");
    assert.match(quote, /circular/i);
    assert.ok(api.some((call) => call === "POST /api/v1/summarize"), api.join("\n"));

    await page.click("#results details.retrieval-detail summary");
    assert.match(await text(page, "#results details.retrieval-detail[open]"), /Ranking:/);

    // Open the record behind the first result.
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    const dialog = await text(page, "#dialog-body");
    assert.match(dialog, /From Anna's research index/);
    assert.match(dialog, /Related documents/);
    assert.ok(api.some((call) => /^GET \/api\/v1\/document\/[^/]+$/.test(call)), api.join("\n"));
    assert.ok(api.some((call) => /^GET \/api\/v1\/document\/.+\/related/.test(call)), api.join("\n"));
    // Every document can be cited: the same BibTeX the backend serves.
    const bibtex = await text(page, "#dialog-body #cite-bibtex");
    assert.match(bibtex, /^@(article|techreport|manual|misc)\{[a-z0-9-]+,\n/);
    const docId = bibtex.match(/annaid = \{([^}]+)\}/)[1];
    const served = await fetch(API + "/api/v1/document/" + encodeURIComponent(docId) + "/citation");
    assert.equal(served.status, 200, "the backend at " + API + " predates GET /api/v1/document/<id>/citation");
    assert.equal(bibtex, (await served.json()).bibtex);
    await page.keyboard.press("Escape");

    // The research record can be saved once the source report settles.
    await page.waitForFunction(() => !document.querySelector("#export-json").disabled);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#export-json")]);
    assert.equal(download.suggestedFilename(), "anna-research.json");
    const [references] = await Promise.all([page.waitForEvent("download"), page.click("#export-bibtex")]);
    assert.equal(references.suggestedFilename(), "anna-references.bib");
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("compare: two selected results are compared by the backend", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    await search(page, "anna's archive library");
    const buttons = await page.$$('#results [data-hit-action="compare"]');
    assert.ok(buttons.length >= 2, "need two results to compare");
    await buttons[0].click();
    await page.click('#results [data-hit-action="compare"] >> nth=1');
    await page.click("#compare-run");
    await page.waitForSelector("#dialog-body .compare-table", { timeout: WAIT_MS });
    const dialog = await text(page, "#dialog-body");
    assert.match(dialog, /From Anna's research index/);
    assert.match(dialog, /Text similarity: \d\.\d\d/);
    assert.ok(api.some((call) => call === "POST /api/v1/compare"), api.join("\n"));
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("collections: a saved document persists across a reload", async () => {
    const context = await browser.newContext();
    const name = "E2E " + Date.now();
    const first = await openPage({ context });
    await waitForBadge(first.page, "LIVE");
    await first.page.waitForSelector("#tree >> text=New collection…");
    await search(first.page, "circular buffer dma");
    const title = await text(first.page, "#results .rw-heading");
    await first.page.click('#results [data-hit-action="save"]');
    await first.page.fill("#save-new-name", name);
    await first.page.click("#save-new-form button[type=submit]");
    await first.page.waitForFunction(() => /Saved\./.test(document.querySelector("#save-status").textContent), null, { timeout: WAIT_MS });
    await first.page.keyboard.press("Escape");
    assert.equal(await text(first.page, '#results [data-hit-action="save"]'), "★ Saved");
    await first.page.close();

    // A new page in the same browser profile: same workspace, same data.
    const second = await openPage({ context });
    await waitForBadge(second.page, "LIVE");
    const node = second.page.locator(".tree-node", { hasText: name });
    await node.waitFor({ timeout: WAIT_MS });
    assert.match(await node.textContent(), /1/);
    await node.click();
    assert.match(await text(second.page, "#dialog-body .bookmark-list"), new RegExp(title.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

    // Clean up through the UI: remove the bookmark, then delete the collection.
    await second.page.click("#dialog-body [data-remove]");
    await second.page.waitForFunction(() => /Removed\./.test(document.querySelector("#collection-status").textContent));
    await second.page.click("#collection-delete");
    await second.page.click("#collection-delete");
    await second.page.waitForFunction((n) => !Array.from(document.querySelectorAll(".tree-node")).some((x) => x.textContent.includes(n)), name);
    assert.deepEqual(first.errors.concat(second.errors), []);
    await context.close();
  });

  test("backend failure mid-session: reported plainly, never answered from Demo, recovers", async () => {
    const { page, context, errors } = await openPage({ tuning: FAST });
    await waitForBadge(page, "LIVE");
    await page.route("**/api/v1/**", (route) => route.abort("connectionrefused"));
    await search(page, "circular buffer dma");
    assert.match(await text(page, "#results"), /Anna's research backend isn't reachable\./);
    assert.match(await text(page, "#results"), /Demo Mode remains available while the connection is restored\./);
    assert.notEqual(await badge(page), "LIVE");
    assert.notEqual(await badge(page), "DEMO");
    assert.doesNotMatch(await text(page, "#status-metrics"), /demo-lexical/);
    await waitForBadge(page, "OFFLINE");
    assert.match(await text(page, "#runtime-notice"), /Retry.*Diagnostics.*Switch to Demo/s);

    // The backend comes back: Retry restores Live and the search runs.
    await page.unroute("**/api/v1/**");
    await page.click('#runtime-notice [data-runtime-action="retry"]');
    await waitForBadge(page, "LIVE");
    await page.waitForSelector('#results [data-hit-action="details"]', { timeout: WAIT_MS });
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("cold backend: a search waits for Anna instead of answering from Demo", async () => {
    let release;
    const healthy = new Promise((resolve) => { release = resolve; });
    const { page, context, errors } = await openPage({
      tuning: Object.assign({}, FAST, { wakeBudgetMs: 60000 }),
      beforeLoad: (p) => p.route("**/api/v1/health", async (route) => { await healthy; await route.continue(); }),
    });
    await waitForBadge(page, "WAKING");
    assert.match(await text(page, "#runtime-notice"), /Anna's research backend is starting up\./);
    await page.fill("#q", "circular buffer dma");
    await page.press("#q", "Enter");
    await page.waitForSelector("#results >> text=will run as soon as Anna is online");
    assert.equal(await page.$('#results [data-hit-action="details"]'), null);

    release();
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    assert.ok((await resultSources(page)).length > 0);
    assert.doesNotMatch(await text(page, "#status-metrics"), /demo-lexical/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("backend down: unavailable state offers Retry, Diagnostics and Demo", async () => {
    const { page, context, errors } = await openPage({
      tuning: FAST,
      beforeLoad: (p) => p.route("**/api/v1/**", (route) => route.abort("connectionrefused")),
    });
    await waitForBadge(page, "OFFLINE");
    assert.equal(await text(page, "#conn-text"), "Anna's research backend is unavailable");
    assert.match(await text(page, "#runtime-notice"),
      /Anna's research backend isn't reachable\. Demo Mode remains available while the connection is restored\./);

    await page.click('#runtime-notice [data-runtime-action="diagnostics"]');
    const diagnostics = await text(page, "#dialog-body");
    assert.ok(diagnostics.includes(API), diagnostics);
    assert.match(diagnostics, /\?api= in the address/);
    assert.match(diagnostics, /Last health check.*unavailable/s);
    await page.keyboard.press("Escape");

    // Demo is a choice, and it is labelled as one.
    await page.click('#runtime-notice [data-runtime-action="demo"]');
    await waitForBadge(page, "DEMO");
    assert.match(await text(page, "#runtime-notice"), /Demo Mode — searching 3 bundled sample documents/);
    await search(page, "quadrotor");
    assert.match(await text(page, "#results"), /Model Predictive Control of Quadrotor UAVs/);
    assert.match(await text(page, "#status-metrics"), /demo-lexical/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("demo mode: works on its own, says what it is, and hands back to Live", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    await page.click('.menu[data-menu="edit"]');
    await page.click('#menu-popup .menu-item:has-text("Switch to Demo Mode")');
    await waitForBadge(page, "DEMO");
    assert.match(await text(page, "#conn-text"), /^Demo Mode · 3 bundled documents/);
    const before = api.length;
    await search(page, "esp32 dma");
    assert.match(await text(page, "#results"), /ESP32 DMA and Circular Buffers/);
    assert.ok(!api.slice(before).some((call) => call.startsWith("GET /api/v1/search")), "Demo search must not call the backend");
    // Demo details come from the bundled corpus, and say so.
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table");
    assert.match(await text(page, "#dialog-body"), /From the bundled Demo corpus/);
    // Demo documents are citable too, offline, by the same rules.
    assert.match(await text(page, "#dialog-body #cite-bibtex"), /^@manual\{espressifndesp32,/);
    await page.keyboard.press("Escape");
    // Collections need the real backend; Demo says so instead of faking it.
    assert.match(await text(page, "#tree"), /available in Live Mode/);

    await page.click("#toolbar-live-btn");
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    assert.doesNotMatch(await text(page, "#status-metrics"), /demo-lexical/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("workbench chrome: title bar, ingestion status and diagnostics are real", async () => {
    const { page, context, errors } = await openPage();
    await waitForBadge(page, "LIVE");
    await page.click('.tb-btn[data-tb="explorer"]');
    assert.equal(await page.$eval(".sidebar", (n) => getComputedStyle(n).display), "none");
    await page.click('.tb-btn[data-tb="explorer"]');
    assert.notEqual(await page.$eval(".sidebar", (n) => getComputedStyle(n).display), "none");

    await page.click('.menu[data-menu="ingestion"]');
    await page.click('#menu-popup .menu-item:has-text("Ingestion Status")');
    await page.waitForSelector("#ingest-sources .detail-table", { timeout: WAIT_MS });
    assert.match(await text(page, "#ingest-sources"), /shadowlibraries\s*\d+/);
    await page.keyboard.press("Escape");

    await page.click('.menu[data-menu="help"]');
    await page.click('#menu-popup .menu-item:has-text("Diagnostics")');
    assert.match(await text(page, "#dialog-body"), /Statuslive/);
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("spelling: a misspelled word is corrected, says so, and what was typed is one click away", async () => {
    const { page, context, errors, api } = await openPage({ q: "circluar buffer" });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    assert.match(await text(page, ".spelling-notice"),
      /^Showing results for circular buffer\. Search instead for circluar buffer$/);
    assert.equal(await text(page, ".spelling-notice b i"), "circular");
    assert.match(await text(page, "#results"), /ESP32 DMA and Circular Buffers/);

    await page.click('.spelling-notice [data-spell="0"]');
    await waitForSearchSettled(page);
    assert.equal(await page.$(".spelling-notice"), null);
    assert.match(page.url(), /[?&]spell=0(&|$)/);
    assert.ok(api.some((call) => /\/search\?.*q=circluar\+buffer.*&spell=0/.test(call)), api.join("\n"));

    // A new query from the Find box corrects again.
    await search(page, "librray genesis");
    assert.match(await text(page, ".spelling-notice"), /^Showing results for library genesis\./);
    assert.doesNotMatch(page.url(), /spell=0/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("accessibility: no WCAG 2.1 A/AA violation on the workbench or the backend's pages", {
    // CI installs axe-core next to Playwright; a local run without it says how.
    skip: !AXE && !process.env.CI ? "axe-core not installed: npm install --no-save axe-core@4.10.2" : false,
  }, async () => {
    const violations = [];
    async function audit(page, where) {
      await page.addScriptTag({ path: AXE });
      const result = await page.evaluate(() => window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      }));
      result.violations.forEach((v) => v.nodes.forEach((node) => {
        violations.push(where + ": " + v.id + " " + node.target.join(" ") + " — " +
          String(node.failureSummary || "").split("\n").slice(1).join(" ").slice(0, 160));
      }));
    }
    // axe is injected as an inline script, which the pages' CSP rightly
    // refuses; this one context sets the policy aside to audit them.
    const { page, context, errors } = await openPage({
      q: "circluar buffer", context: await browser.newContext({ bypassCSP: true }),
    });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    await audit(page, "workbench results with a spelling correction");
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    await audit(page, "workbench details dialog");
    await page.keyboard.press("Escape");

    const hit = (await (await fetch(API + "/api/v1/search?q=dma&per_page=1")).json()).hits[0];
    for (const path of ["/", "/search?q=dma", "/search?q=circluar+buffer", "/search?q=zzqxvb",
      "/document/" + encodeURIComponent(hit.document.id), "/collections", "/about", "/compare"]) {
      await page.goto(API + path, { waitUntil: "load" });
      await audit(page, path);
    }
    assert.deepEqual(violations, [], violations.join("\n"));
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("phones: the workbench and the backend's own pages fit the screen", async () => {
    // A page wider than a phone's screen makes the phone zoom out to fit it
    // (the layout viewport grows past the device width) or scroll sideways.
    // 320 px is the narrowest phone in common use; 390 px a typical one.
    const hit = (await (await fetch(API + "/api/v1/search?q=dma&per_page=1")).json()).hits[0];
    const backendPages = [
      "/", "/search?q=dma", "/document/" + encodeURIComponent(hit.document.id),
      "/collections", "/about", "/compare",
    ];
    const width = (page) => page.evaluate(() => ({
      layout: window.innerWidth,
      content: document.documentElement.scrollWidth,
    }));
    for (const device of [320, 390]) {
      const context = await browser.newContext({
        viewport: { width: device, height: 740 }, isMobile: true, hasTouch: true,
      });
      const { page, errors } = await openPage({ context });
      await waitForBadge(page, "LIVE");
      await search(page, "dma");
      assert.deepEqual(await width(page), { layout: device, content: device }, "workbench @" + device);
      for (const path of backendPages) {
        const response = await page.goto(API + path, { waitUntil: "load" });
        assert.equal(response.status(), 200, path);
        assert.deepEqual(await width(page), { layout: device, content: device }, path + " @" + device);
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  });

  /* ------------------------------------------------------------ usability */
  const query = (page) => new URL(page.url()).searchParams;
  const firstTop = (page) =>
    page.$eval("#results .result-window", (node) => Math.round(node.getBoundingClientRect().top));
  const reportSettled = (page) =>
    page.waitForFunction(() => !/Selecting source evidence/.test(document.querySelector("#summary").textContent), null, { timeout: WAIT_MS });

  test("history: Back and Forward step through searches, pages and the tab title", async () => {
    const { page, context, errors } = await openPage();
    await waitForBadge(page, "LIVE");
    await search(page, "circular buffer dma");
    assert.equal(await page.title(), "circular buffer dma · Anna");
    await search(page, "library genesis");
    await page.click('.tree-node:has-text("Shadow Libraries")');
    await waitForSearchSettled(page);
    assert.equal(query(page).get("kind"), "library");

    const settledOn = (q, kind) => page.waitForFunction(([value, k]) => {
      const p = new URL(location.href).searchParams;
      return p.get("q") === value && p.get("kind") === k && document.querySelector("#q").value === (value || "") &&
        !document.querySelector("#results").hasAttribute("aria-busy");
    }, [q, kind], { timeout: WAIT_MS });
    await page.goBack();
    await settledOn("library genesis", null);
    assert.equal(await page.$eval("#active-filters", (n) => n.hidden), true);
    await page.goBack();
    await settledOn("circular buffer dma", null);
    assert.match(await text(page, "#results"), /ESP32 DMA and Circular Buffers/);
    assert.equal(await page.title(), "circular buffer dma · Anna");

    // Back with a dialog open closes the dialog and keeps the search.
    await page.goForward();
    await settledOn("library genesis", null);
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#dialog-overlay").hidden);
    await settledOn("library genesis", null);
    await page.goBack();
    await settledOn("circular buffer dma", null);
    // And the way in: the welcome page, not another site.
    await page.goBack();
    await page.waitForSelector("#results .welcome-body");
    assert.match(await page.title(), /^Anna · R\.A\.I\.N\./);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("history: Back closes an open dialog and leaves the search underneath", async () => {
    const { page, context, errors } = await openPage({ q: "library genesis" });
    await waitForSearchSettled(page);
    await search(page, "circular buffer dma");
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#doc-title");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#dialog-overlay").hidden);
    await page.waitForFunction(() => /dma/.test(location.search));
    assert.equal(await page.inputValue("#q"), "circular buffer dma");
    assert.match(await page.title(), /^circular buffer dma/);
    await page.goBack();
    await page.waitForFunction(() => /^library genesis/.test(document.title));
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("browse: a category works without a query, and from a shared link", async () => {
    const { page, context, errors, api } = await openPage();
    await waitForBadge(page, "LIVE");
    // What there is to browse is on screen before anything is searched.
    await page.waitForSelector('#tree .tree-node:has-text("shadowlibraries") .tn-count', { timeout: WAIT_MS });
    await page.click('.tree-node:has-text("Shadow Libraries")');
    await waitForSearchSettled(page);
    const sources = await resultSources(page);
    assert.ok(sources.length > 1 && sources.every((s) => s === "shadowlibraries"), sources.join(", "));
    assert.doesNotMatch(await text(page, "#results"), /relevance|Why this result/);
    assert.equal(await page.$eval("#summary", (n) => n.hidden), true);
    assert.ok(!api.some((call) => call === "POST /api/v1/summarize"), "a browse has no question to answer");
    assert.equal(await page.$eval("#export-bibtex", (n) => n.disabled), false);
    assert.equal(await page.$eval("#export-json", (n) => n.disabled), true);

    // Paging a browse, then reaching the same page from its address.
    await page.click('#pager button:has-text("Next")');
    await waitForSearchSettled(page);
    assert.equal(query(page).get("page"), "2");
    const second = await text(page, "#results .rw-heading");
    const shared = await openPage({ context, extra: { kind: "library", page: "2" } });
    await waitForBadge(shared.page, "LIVE");
    await waitForSearchSettled(shared.page);
    assert.equal(await text(shared.page, "#results .rw-heading"), second);
    await shared.page.close();

    // Filters that match nothing say so in those words.
    await page.fill("#year-from", "1900");
    await page.fill("#year-to", "1901");
    await page.click(".year-form button");
    await waitForSearchSettled(page);
    assert.match(await text(page, "#results"), /No documents match these filters\./);
    await page.click("#active-filters .chip-clear");
    await page.waitForSelector("#results .welcome-body");
    assert.deepEqual(errors.concat(shared.errors), []);
    await context.close();
  });

  test("topics: arXiv codes read as names, and filter by code", async () => {
    const { page, context, errors } = await openPage({ q: "model predictive control quadrotor" });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    // Two arXiv archives have a "Systems and Control", so the code is shown.
    const node = page.locator("#tree .tree-node", { hasText: "Systems and Control (eess.SY)" });
    assert.equal(await node.getAttribute("title"), "eess.SY");
    await node.click();
    await waitForSearchSettled(page);
    assert.equal(query(page).get("category"), "eess.SY");
    assert.match(await text(page, "#active-filters"), /Topic: Systems and Control \(eess\.SY\)/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("source report: results never move when it arrives, or fails to", async () => {
    let answer;
    const hold = async (route) => { await new Promise((resolve) => { answer = resolve; }); await route.continue(); };
    const { page, context, errors } = await openPage({
      q: "circular buffer dma", beforeLoad: (p) => p.route("**/api/v1/summarize", hold),
    });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    const before = await firstTop(page);
    answer();
    await reportSettled(page);
    assert.equal(await firstTop(page), before, "the report moved the results");

    // Collapsed: what is cut off is not a tab stop. Expanded: everything is there.
    const toggle = "#summary [data-report-toggle]";
    assert.equal(await page.getAttribute(toggle, "aria-expanded"), "false");
    assert.equal(await page.$eval("#summary .ans-cites", (n) => getComputedStyle(n).display), "none");
    const strays = await page.$$eval("#summary [data-cite]", (links) => links.filter((a) =>
      a.tabIndex >= 0 && a.getBoundingClientRect().top >= a.closest(".ans-text").getBoundingClientRect().bottom - 2).length);
    assert.equal(strays, 0);
    await page.click(toggle);
    assert.equal(await page.getAttribute(toggle, "aria-expanded"), "true");
    assert.ok(await page.isVisible("#summary .evidence-source"));
    assert.equal(await page.$$eval("#summary [data-cite]", (links) => links.filter((a) => a.tabIndex < 0).length), 0);
    await page.click(toggle);
    assert.equal(await firstTop(page), before);

    await page.unroute("**/api/v1/summarize");
    await page.route("**/api/v1/summarize", async (route) => {
      await new Promise((resolve) => { answer = resolve; });
      await route.fulfill({ status: 500, contentType: "application/json", body: '{"error":"no"}' });
    });
    await search(page, "esp32 dma");
    const waiting = await firstTop(page);
    answer();
    await page.waitForFunction(() => /could not be built/.test(document.querySelector("#summary").textContent), null, { timeout: WAIT_MS });
    assert.equal(await firstTop(page), waiting, "a failed report moved the results");
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("phones: results come first, filters open on request, Details opens at its title", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    const { page, errors } = await openPage({ context, q: "circular buffer dma" });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    await reportSettled(page);
    const heading = await page.$eval("#results .rw-heading", (n) => n.getBoundingClientRect().bottom);
    assert.ok(heading < 600, "the first result's title ends at " + heading + " of 664");
    assert.equal(await page.isVisible("#tree"), false);
    assert.equal(await page.$eval("#q", (n) => getComputedStyle(n).fontSize), "16px"); // smaller, and iPhones zoom in

    await page.tap("#filters-btn");
    assert.equal(await page.getAttribute("#filters-btn", "aria-expanded"), "true");
    await page.tap('.tree-node:has-text("Silicon Datasheets")');
    await waitForSearchSettled(page);
    assert.equal(await text(page, "#filters-btn"), "Filters (1)");
    assert.equal(await page.isVisible("#tree"), true); // still open, to choose another
    await page.tap("#filters-btn");
    assert.equal(await page.isVisible("#tree"), false);

    await page.tap('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    assert.equal(await page.$eval("#dialog-body", (n) => n.scrollTop), 0);
    const title = await page.$eval("#dialog-body .rw-heading", (n) => n.getBoundingClientRect());
    assert.ok(title.top >= 0 && title.bottom <= 664, JSON.stringify(title));
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("tablets and small windows: no control is cut off, and an unavailable one looks it", async () => {
    for (const options of [
      { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true },
      { viewport: { width: 640, height: 700 } },
      { viewport: { width: 1024, height: 700 } },
    ]) {
      const context = await browser.newContext(options);
      const { page, errors } = await openPage({ context, q: "dma" });
      await page.waitForSelector('[data-hit-action="details"]');
      const cut = await page.evaluate(() => Array.from(document.querySelectorAll(
        ".toolbar button, .toolbar input, .toolbar select, .research-tools button"
      )).filter((node) => node.offsetWidth).filter((node) => {
        const box = node.getBoundingClientRect();
        const frame = node.closest(".toolbar, .research-tools").getBoundingClientRect();
        return box.left < frame.left || box.right > frame.right + 1 || box.right > innerWidth || box.bottom > frame.bottom + 1;
      }).map((node) => node.textContent || node.id));
      assert.deepEqual(cut, [], options.viewport.width + "px");
      assert.deepEqual(errors, []);
      await context.close();
    }
    const { context, page } = await openPage({ extra: { kind: "library" } });
    await page.waitForSelector('[data-hit-action="details"]');
    const ink = (id) => page.locator(id).evaluate((node) => getComputedStyle(node).color);
    assert.equal(await page.locator("#export-markdown").isDisabled(), true);
    assert.notEqual(await ink("#export-markdown"), await ink("#export-bibtex"));
    await context.close();
  });

  test("readability: no text under 12px, no control under 24px high, or 40px under a finger", async () => {
    const small = (page, least) => page.evaluate((least) => {
      const shown = (node) => { const r = node.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
      const text = [...document.querySelectorAll("body *")].filter((node) => shown(node) &&
        [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim()) &&
        parseFloat(getComputedStyle(node).fontSize) < 12);
      // Links inside a sentence are exempt (WCAG 2.5.8); everything else is not.
      const controls = [...document.querySelectorAll("button, select, input, summary, a.link, .menu")].filter((node) =>
        shown(node) && !node.closest(".spelling-notice, .runtime-notice, .ans-text") &&
        // A title is as tall as its own words, and the main window's title
        // bar is decoration: under a finger, neither has to reach 40px.
        !(least > 24 && node.closest(".rw-heading, .app-window > .titlebar")) && node.getBoundingClientRect().height < least);
      return text.concat(controls).map((node) => node.tagName + "." + node.className + " " + node.textContent.trim().slice(0, 30));
    }, least || 24);
    const { page, context, errors } = await openPage({ q: "circular buffer dma" });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    await reportSettled(page);
    await page.click("#summary [data-report-toggle]");
    assert.deepEqual(await small(page), []);
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    assert.deepEqual(await small(page), []);
    assert.deepEqual(errors, []);
    await context.close();

    const touch = await browser.newContext({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true });
    const phone = (await openPage({ context: touch, q: "circular buffer dma" })).page;
    await phone.tap('#results [data-hit-action="details"]');
    await phone.waitForSelector("#dialog-body .detail-table");
    assert.deepEqual(await small(phone, 40), []);
    await touch.close();
  });

  test("print: every result on the page, or the open dialog, without the window around it", async () => {
    const { page, context, errors } = await openPage({ extra: { kind: "library" } });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    const pages = async () => ((await page.pdf({ format: "A4" })).toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    const printed = await pages();
    assert.ok(printed > 1, "20 results printed on " + printed + " page");
    await page.emulateMedia({ media: "print" });
    const clipped = await page.evaluate(() => {
      const last = [...document.querySelectorAll("#results .result-window")].pop().getBoundingClientRect();
      return last.bottom + window.scrollY > document.documentElement.scrollHeight + 1;
    });
    assert.equal(clipped, false);
    for (const chrome of [".menubar", ".toolbar", ".sidebar", ".statusbar", "#pager", "#results .rw-actions"]) {
      assert.equal(await page.isVisible(chrome), false, chrome + " is printed");
    }
    assert.match(await text(page, "#print-header"), /Category: Shadow Libraries · 22 results, page 1 of 2/);
    assert.equal(await page.isVisible("#print-header"), true);

    await page.emulateMedia({ media: "screen" });
    assert.equal(await page.isVisible("#print-header"), false);
    await page.click('#results [data-hit-action="details"]');
    await page.waitForSelector("#dialog-body .detail-table", { timeout: WAIT_MS });
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.isVisible("#results"), false);
    assert.equal(await page.isVisible("#dialog-body .detail-table"), true);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("divider: drags, answers the arrow keys, and is remembered", async () => {
    const { page, context, errors } = await openPage();
    await waitForBadge(page, "LIVE");
    const width = () => page.$eval(".sidebar", (n) => Math.round(n.getBoundingClientRect().width));
    const start = await width();
    const box = await page.locator(".splitter").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 90, box.y + 200, { steps: 4 });
    await page.mouse.up();
    assert.equal(await width(), start + 90);
    await page.focus(".splitter");
    await page.keyboard.press("ArrowLeft");
    const nudged = await width();
    assert.ok(nudged < start + 90);
    assert.equal(await page.getAttribute(".splitter", "aria-valuenow"), String(nudged));
    await page.reload();
    assert.equal(await width(), nudged);
    await page.dblclick(".splitter");
    assert.equal(await width(), start);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("keyboard: using a control never loses your place", async () => {
    const { page, context, errors } = await openPage({ q: "library" });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    const focused = () => page.evaluate(() => {
      const node = document.activeElement;
      return node === document.body ? "nothing" : node.id || node.textContent.trim();
    });
    // A filter stays under the finger that pressed it.
    await page.locator('.tree-node:has-text("Shadow Libraries")').focus();
    await page.keyboard.press("Enter");
    await waitForSearchSettled(page);
    assert.match(await focused(), /Shadow Libraries/);
    // So do Compare, and Save once its dialog closes.
    await page.locator('#results [data-hit-action="compare"]').first().focus();
    await page.keyboard.press("Enter");
    assert.equal(await focused(), "✓ Comparing");
    const name = "Keys " + Date.now();
    await page.locator('#results [data-hit-action="save"]').first().focus();
    await page.keyboard.press("Enter");
    await page.fill("#save-new-name", name);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /Saved\./.test(document.querySelector("#save-status").textContent), null, { timeout: WAIT_MS });
    await page.keyboard.press("Escape");
    assert.equal(await focused(), "★ Saved");
    // Removing a filter leaves you among the filters; removing the last, at the results.
    await page.click('[data-key="language:en"]');
    await waitForSearchSettled(page);
    await page.locator("#active-filters .chip").first().focus();
    await page.keyboard.press("Enter");
    await waitForSearchSettled(page);
    assert.match(await focused(), /^Language: en/);
    await page.keyboard.press("Enter");
    await waitForSearchSettled(page);
    assert.equal(await focused(), "results");
    // Paging starts at the top of the next page.
    await page.click('.tree-node:has-text("Shadow Libraries")');
    await page.fill("#q", "");
    await page.press("#q", "Enter");
    await waitForSearchSettled(page);
    await page.locator('#pager button:has-text("Next")').focus();
    await page.keyboard.press("Enter");
    await waitForSearchSettled(page);
    assert.equal(await focused(), "results");
    assert.equal(await page.$eval("#content-scroll", (n) => n.scrollTop), 0);

    // A year being typed survives the sidebar redrawing around it.
    await page.click(".tree-node:has-text('" + name + "')");
    await page.click("#collection-delete");
    let release;
    await page.route("**/api/v1/collections?**", async (route) => { await new Promise((r) => { release = r; }); await route.continue(); });
    await page.click("#collection-delete");
    await page.waitForFunction(() => true);
    while (!release) await page.waitForTimeout(20);
    await page.keyboard.press("Escape");
    await page.fill("#year-from", "20");
    release();
    await page.waitForFunction((n) => ![...document.querySelectorAll(".tree-node")].some((x) => x.textContent.includes(n)), name, { timeout: WAIT_MS });
    assert.equal(await page.inputValue("#year-from"), "20");
    assert.equal(await focused(), "year-from");
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("collections: a saved collection exports as one bibliography, and says what it left out", async () => {
    const { page, context, errors } = await openPage({ extra: { kind: "library" } });
    await waitForBadge(page, "LIVE");
    await waitForSearchSettled(page);
    const name = "Thesis: états & <refs> " + Date.now();
    for (const index of [0, 1]) {
      await page.locator('#results [data-hit-action="save"]').nth(index).click();
      if (index === 0) {
        await page.fill("#save-new-name", name);
        await page.click("#save-new-form button[type=submit]");
      } else {
        await page.click('.collection-choice:has-text("Thesis")');
      }
      await page.waitForFunction(() => /Saved\./.test(document.querySelector("#save-status").textContent), null, { timeout: WAIT_MS });
      await page.keyboard.press("Escape");
    }
    await page.click('.tree-node:has-text("Thesis")');
    const read = async (download) => fs.readFileSync(await download.path(), "utf8");
    const [whole] = await Promise.all([page.waitForEvent("download"), page.click("#collection-bibtex")]);
    assert.match(whole.suggestedFilename(), /^thesis-etats-refs-\d+\.bib$/);
    assert.equal((await read(whole)).match(/^@\w+\{/gm).length, 2);

    // One of them has since left the index: the other is still exported.
    const gone = await page.getAttribute("#dialog-body [data-details]", "data-details");
    await page.route("**/api/v1/document/" + encodeURIComponent(gone), (route) =>
      route.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not found"}' }));
    const [partial] = await Promise.all([page.waitForEvent("download"), page.click("#collection-bibtex")]);
    assert.equal((await read(partial)).match(/^@\w+\{/gm).length, 1);
    const missing = await text(page, "#dialog-body [data-details]");
    const status = await text(page, "#collection-status");
    assert.ok(status.includes("no longer in the index") && status.includes(missing), status);

    await page.click("#collection-delete");
    await page.click("#collection-delete");
    await page.waitForFunction(() => document.querySelector("#dialog-overlay").hidden, null, { timeout: WAIT_MS });
    assert.deepEqual(errors, []);
    await context.close();
  });
});

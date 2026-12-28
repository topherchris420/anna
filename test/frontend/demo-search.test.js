const assert = require("node:assert/strict");
const test = require("node:test");

const corpus = require("../../frontend/demo-corpus.js");
const demo = require("../../frontend/demo-search.js");

function request(q, overrides) {
  return Object.assign(
    { q, mode: "bm25", page: 1, per_page: 20, filters: {} },
    overrides || {}
  );
}

test("DMA query deterministically ranks the ESP32 documentation first", () => {
  const first = demo.search(corpus, request("DMA circular buffer"));
  const second = demo.search(corpus, request("DMA circular buffer"));
  assert.deepEqual(first, second);
  assert.equal(first.mode, "demo-lexical");
  assert.equal(first.hits[0].document.id, "espressif:1020b2afe9f87462");
});

test("kind filters and facets describe only the filtered demo result set", () => {
  const result = demo.search(
    corpus,
    request("real time", { filters: { kind: ["repository"] } })
  );
  assert.equal(result.total, 1);
  assert.equal(result.hits[0].document.id, "github:dd47b427bee571ef");
  assert.deepEqual(result.facets.kind, [{ value: "repository", count: 1 }]);
});

test("pagination uses score then stable id for deterministic ordering", () => {
  const all = demo.search(corpus, request("real time", { per_page: 1 }));
  const page2 = demo.search(
    corpus,
    request("real time", { page: 2, per_page: 1 })
  );
  assert.equal(all.total, 2);
  assert.notEqual(all.hits[0].document.id, page2.hits[0].document.id);
});

test("every demo summary marker resolves to exactly one returned citation", () => {
  const result = demo.search(corpus, request("DMA circular buffers"));
  const summary = demo.summarize(
    corpus,
    "DMA circular buffers",
    result.hits.map((hit) => hit.document.id)
  );
  const markers = Array.from(summary.answer.matchAll(/\[(\d+)\]/g)).map(
    (match) => Number(match[1])
  );
  assert.ok(markers.length > 0);
  assert.deepEqual(
    Array.from(new Set(markers)).sort(),
    summary.citations.map((citation) => citation.n)
  );
  assert.equal(summary.generator, "demo-extractive");
});

test("unsupported questions refuse instead of manufacturing an answer", () => {
  const summary = demo.summarize(corpus, "photosynthesis chlorophyll", []);
  assert.equal(summary.citations.length, 0);
  assert.match(summary.answer, /bundled demo sources do not answer/i);
});

test("hits carry a query-focused snippet, not the whole abstract", () => {
  const result = demo.search(corpus, request("DMA circular buffer"));
  const [fragment] = result.hits[0].highlights;
  // The contract the live highlighters use: raw text plus <em> markers.
  assert.match(fragment, /<em>DMA<\/em>/);
  assert.match(fragment, /<em>circular<\/em>/);
  assert.ok(fragment.length <= 260, `fragment too long: ${fragment.length}`);
});

test("a snippet marks plural and singular forms of the same term", () => {
  const [doc] = corpus.filter((d) => d.id === "espressif:1020b2afe9f87462");
  const [fragment] = demo.snippet(doc, demo.tokens("buffer"));
  assert.match(fragment, /<em>buffers<\/em>/);
});

test("short terms do not match unrelated words by prefix", () => {
  // "dma" is below the prefix threshold, so it must match only "dma" itself.
  const doc = { abstract: "The dmac peripheral differs from plain dma." };
  const [fragment] = demo.snippet(doc, demo.tokens("dma"));
  assert.match(fragment, /<em>dma<\/em>\.$/);
  assert.doesNotMatch(fragment, /<em>dmac<\/em>/);
});

test("a document covering every query term outranks one repeating a term", () => {
  const repeats = {
    id: "demo:repeats", source: "demo", kind: "paper",
    title: "Buffer buffer buffer", abstract: "buffer buffer buffer buffer",
    categories: [], tags: [],
  };
  const covers = {
    id: "demo:covers", source: "demo", kind: "paper",
    title: "Circular buffer DMA transfers", abstract: "One mention each.",
    categories: [], tags: [],
  };
  const result = demo.search([repeats, covers], request("circular buffer dma"));
  assert.equal(result.hits[0].document.id, "demo:covers");
});

test("a document matching no query term is not a hit", () => {
  const result = demo.search(corpus, request("photosynthesis chlorophyll"));
  assert.equal(result.total, 0);
  assert.deepEqual(result.hits, []);
});

test("scores stay finite and deterministic across repeated searches", () => {
  const once = demo.search(corpus, request("DMA circular buffer"));
  const twice = demo.search(corpus, request("DMA circular buffer"));
  assert.deepEqual(once, twice);
  once.hits.forEach((hit) => {
    assert.ok(Number.isFinite(hit.score) && hit.score > 0);
  });
});

test("the public demo corpus deeply freezes nested document values", () => {
  assert.ok(Object.isFrozen(corpus));
  assert.ok(Object.isFrozen(corpus[0]));
  assert.ok(Object.isFrozen(corpus[0].identifiers));
  assert.equal(Reflect.set(corpus[0].identifiers, "external", "mutable"), false);
  assert.equal(corpus[0].identifiers.external, undefined);
});

test("CommonJS demo API exposes an honest asynchronous provider", async () => {
  assert.equal(typeof demo.createProvider, "function");
  assert.equal(globalThis.EngineDemoCorpus, corpus);
  assert.equal(globalThis.EngineDemoSearch, demo);

  const provider = demo.createProvider(corpus);
  const health = await provider.health();
  assert.deepEqual(health, {
    ready: true,
    provider: "demo",
    backend: "bundled",
    retrieval: "demo-lexical",
    vector_search: false,
    document_count: 3,
    label: "Demo · 3 bundled documents",
  });
  const sources = await provider.sources();
  assert.deepEqual(sources.sources, [
    { name: "arxiv", display_name: "arxiv (demo)" },
    { name: "espressif", display_name: "espressif (demo)" },
    { name: "github", display_name: "github (demo)" },
  ]);
  assert.deepEqual(
    await provider.search(request("DMA circular buffer")),
    demo.search(corpus, request("DMA circular buffer"))
  );
  assert.deepEqual(
    await provider.summarize({
      query: "DMA circular buffer",
      documentIds: ["espressif:1020b2afe9f87462"],
    }),
    demo.summarize(corpus, "DMA circular buffer", [
      "espressif:1020b2afe9f87462",
    ])
  );
});

test("the demo provider verifies records against the bundled corpus and names it", async () => {
  const { webcrypto } = require("node:crypto");
  const evidence = require("../../frontend/evidence.js");
  const req = request("DMA circular buffer");
  const results = demo.search(corpus, req);
  const summary = demo.summarize(corpus, req.q, results.hits.map((h) => h.document.id));
  const packet = await evidence.packet(evidence.createRecord(req, results, summary, "demo"), webcrypto);
  const report = await demo.createProvider(corpus).verify(packet);
  assert.equal(report.ok, true);
  assert.equal(report.fingerprint.matches, true);
  assert.deepEqual(report.checked_against, { backend: "bundled", index: "demo-corpus" });
  // A Live record cites documents the bundled corpus does not have: say so,
  // rather than pretend the passage vanished.
  const foreignCitation = packet.record.summary.citations[0];
  foreignCitation.id = "arxiv:not-bundled";
  for (const excerpt of foreignCitation.excerpts) excerpt.document_id = foreignCitation.id;
  packet.content_sha256 = await evidence.fingerprint(packet.record, webcrypto);
  const foreign = await demo.verify(corpus, packet);
  assert.equal(foreign.excerpts[0].status, "missing-document");
  assert.equal(foreign.ok, false);
});

test("the demo provider serves document details with the Live contract", async () => {
  const provider = demo.createProvider(corpus);
  const doc = await provider.document(corpus[0].id);
  assert.equal(doc.id, corpus[0].id);
  await assert.rejects(provider.document("arxiv:not-bundled"), { code: "http-client", status: 404 });
});

test("demo related work shares title terms, and is empty rather than invented", () => {
  const extra = corpus.concat([
    Object.assign({}, corpus[0], { id: "demo:extra", title: "Predictive control for quadrotor swarms", abstract: "" }),
  ]);
  const related = demo.related(extra, corpus[0].id, 6).related.map((hit) => hit.document.id);
  assert.deepEqual(related, ["demo:extra"]);
  // The three bundled documents share no title terms: nothing is related.
  assert.deepEqual(demo.related(corpus, corpus[0].id, 6).related, []);
});

test("demo comparison mirrors the backend: content terms, Jaccard, categories", () => {
  const twin = Object.assign({}, corpus[0], { id: "demo:twin", categories: ["eess.SY", "cs.RO"] });
  const result = demo.compare(corpus.concat([twin]), corpus[0].id, "demo:twin");
  assert.equal(result.text_similarity, 1);
  assert.deepEqual(result.shared_categories, ["eess.SY"]);
  assert.deepEqual(result.only_b_categories, ["cs.RO"]);
  assert.ok(result.shared_terms.indexOf("quadrotor") >= 0);
  assert.ok(result.shared_terms.indexOf("the") < 0, "stop words are not shared terms");
  assert.throws(() => demo.compare(corpus, corpus[0].id, "nope"), { status: 404 });
});

test("demo year bounds exclude undated documents, as the backends do", () => {
  assert.equal(demo.search(corpus, request("", { filters: { year_from: "2023" } })).total, 1);
  assert.equal(demo.search(corpus, request("", { filters: { year_to: "2020" } })).total, 0);
  assert.equal(demo.search(corpus, request("")).total, 3);
});

test("a browse without a query lists the newest documents first", () => {
  const dates = demo.search(corpus, request("")).hits.map((hit) => String(hit.document.published || ""));
  assert.equal(dates.length, corpus.length);
  assert.deepEqual(dates, dates.slice().sort().reverse());
});

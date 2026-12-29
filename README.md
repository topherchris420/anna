<div align="center">

# Anna · R.A.I.N. DataMatrix Engine

**Ask an engineering question and follow the answer back to its sources.**

Anna searches papers, standards, source code, and vendor documentation in plain English. It combines BM25 and vector retrieval, then shows the passages behind its citations. The engine is open source and self-hostable.

Anna is part of [Vers3Dynamics](https://vers3dynamics.com)'s R.A.I.N. (Recursive Architecture of Intelligent Nexus). It builds on the Elasticsearch and Flask search architecture of [Anna's Archive](https://annas-archive.cc/). The original book and paper search remains available under `/legacy`.

[Architecture and backend options](docs/ARCHITECTURE.md) · [CC0-1.0](LICENSE) · Python 3.10+

[**Start with the workbench**](#the-static-workbench) · [See how it works](#how-it-works-in-1-min) · [Watch the film](#watch-the-wandering-footnote) · [Local setup](#quickstart)

![The Anna workbench answering "safe control with control barrier functions" from 312 real arXiv records: topic facets in the Workspace Explorer, a source report quoting the exact matching sentences with numbered citations, and ranked papers with their matched terms highlighted](docs/screenshot.png)

<sub>Workbench capture with 312 arXiv records and traceable citations.</sub>

</div>

<a id="watch-the-wandering-footnote"></a>

## Watch *Follow the Footnote*

[![Play Follow the Footnote, a 15-second animated chase from a printed page to Anna’s verification result](docs/film/poster.jpg)](https://raw.githubusercontent.com/topherchris420/anna/main/docs/film/Anna-The-Wandering-Footnote.mp4?cut=chase)

[Watch the 15-second film](https://raw.githubusercontent.com/topherchris420/anna/main/docs/film/Anna-The-Wandering-Footnote.mp4?cut=chase) · A footnote slips into the wrong manual. Watch Anna flag the misplaced citation.

## How it works, in 1 min

[![The R.A.I.N. DataMatrix Engine blueprint animation — nine scenes tracing a query from twelve knowledge sources through modular ingestion, dual index construction, a hybrid BM25 and kNN query split, Reciprocal Rank Fusion, and a citation-first answer](docs/blueprint/preview.gif)](docs/blueprint)

<sub>The full sequence at 3× speed · [watch at real speed (MP4)](docs/blueprint/preview.mp4) ·
**run it interactively** by opening `docs/blueprint/index.html` in a browser, or
visit [`/blueprint`](http://localhost:8000/blueprint) on any running instance</sub>

A cinematic blueprint of the whole pipeline — twelve knowledge sources, modular
ingestion, dual index construction, the hybrid query split, Reciprocal Rank
Fusion, and the citation-first answer — that then becomes an **interactive
system map**: pause it, scrub it, then hit `EXPLORE SYSTEM` to isolate the BM25
or semantic route, light up any module's data path, or click a source terminal
to trace its journey from ingestion to citation. Self-contained and air-gapped,
like everything else here. See [`docs/blueprint`](docs/blueprint).

| | | |
|---|---|---|
| [![Scene 2 — Knowledge sources](docs/blueprint/frames/02.png)](docs/blueprint/frames/02.png) | [![Scene 4 — Dual index construction](docs/blueprint/frames/04.png)](docs/blueprint/frames/04.png) | [![Scene 5 — Query split](docs/blueprint/frames/05.png)](docs/blueprint/frames/05.png) |
| [![Scene 6 — Reciprocal Rank Fusion](docs/blueprint/frames/06.png)](docs/blueprint/frames/06.png) | [![Scene 7 — Citation-first answer](docs/blueprint/frames/07.png)](docs/blueprint/frames/07.png) | [![Scene 8 — Graceful degradation](docs/blueprint/frames/08.png)](docs/blueprint/frames/08.png) |

### The blueprint sheets

The same system as a five-sheet technical drawing set — an exploded isometric
general assembly with a parts list, two sections and two details, every value on
them taken verbatim from `engine/`. Open
[`docs/blueprint/sheets/01-general-assembly.html`](docs/blueprint/sheets/01-general-assembly.html)
in a browser (the sheets link to one another and to the animation), or visit
[`/blueprint/sheets/01-general-assembly.html`](http://localhost:8000/blueprint/sheets/01-general-assembly.html)
on any running instance. Like the animation, they vendor their fonts and make no
outbound requests. See [`docs/blueprint/README.md`](docs/blueprint/README.md#the-sheets).

[![SHT 01 — General assembly, exploded isometric view of the workbench, Flask layer, engine core and the two interchangeable stores, with a parts list](docs/blueprint/sheets/01-general-assembly.png)](docs/blueprint/sheets/01-general-assembly.png)

| | |
|---|---|
| [![SHT 02 — Section A-A, the hybrid query path: BM25 and kNN lanes fused with Reciprocal Rank Fusion](docs/blueprint/sheets/02-section-aa-query-path.png)](docs/blueprint/sheets/02-section-aa-query-path.png) | [![SHT 03 — Section B-B, the ingestion pipeline and the Document part detail](docs/blueprint/sheets/03-section-bb-ingestion.png)](docs/blueprint/sheets/03-section-bb-ingestion.png) |
| [![SHT 04 — Detail C, cross-sections of the Elasticsearch index and the Postgres table with their query DSL and SQL](docs/blueprint/sheets/04-detail-c-stores.png)](docs/blueprint/sheets/04-detail-c-stores.png) | [![SHT 05 — Detail D, answer assembly from excerpts and the verifiable research record](docs/blueprint/sheets/05-detail-d-answer.png)](docs/blueprint/sheets/05-detail-d-answer.png) |

## Why Anna

Commercial search locks institutions in: per-seat SaaS pricing, sensitive documents
leaving your infrastructure, and closed ranking you can't audit. Anna is the opposite —
open infrastructure for knowledge systems:

- **Self-host** — run the whole stack on your own servers or cloud account; nothing
  routes through a vendor.
- **Own your data** — every document, embedding, and query stays inside infrastructure
  you control end to end.
- **Open source** — the full engine (retrieval, ranking, summarization) is public and
  auditable, not a black box.

## The deck

The full pitch lives in this repository as a self-contained HTML presentation —
[`docs/deck`](docs/deck) — and every running instance serves it at
[`/deck`](http://localhost:8000/deck).

[![Slide 1 — Open infrastructure for knowledge](docs/deck/slides/01.png)](docs/deck/slides/01.png)

| | | |
|---|---|---|
| [![Slide 2 — Commercial search locks you in](docs/deck/slides/02.png)](docs/deck/slides/02.png) | [![Slide 3 — What institutions are stuck with](docs/deck/slides/03.png)](docs/deck/slides/03.png) | [![Slide 4 — What "open infrastructure" means here](docs/deck/slides/04.png)](docs/deck/slides/04.png) |
| [![Slide 5 — One engine, any deployment](docs/deck/slides/05.png)](docs/deck/slides/05.png) | [![Slide 6 — Built for technical corpora](docs/deck/slides/06.png)](docs/deck/slides/06.png) | [![Slide 7 — Deploy it your way](docs/deck/slides/07.png)](docs/deck/slides/07.png) |
| | [![Slide 8 — Build your own knowledge system](docs/deck/slides/08.png)](docs/deck/slides/08.png) | |

To present it, open [`docs/deck/index.html`](docs/deck/index.html) in a browser —
arrow keys navigate, and Print → Save as PDF exports one page per slide. The deck is
fully self-contained (fonts vendored, no outbound calls), so it works air-gapped —
the same promise the platform makes. See [`docs/deck/README.md`](docs/deck/README.md).

## Features

| Capability | Description |
|---|---|
| Natural-language search | Ask questions in plain English: both backends match the question's content terms — enough of them, the rare ones weighted most, stemmed — and a local sentence-embedding model adds semantic retrieval where one is installed. Quotes and `-exclusions` work too. |
| Hybrid retrieval | BM25 lexical matching fused with dense-vector kNN via Reciprocal Rank Fusion. |
| Inspectable source reports | Query-matching excerpts with exact source offsets; explicit refusal when evidence is absent; model citation checks with extractive fallback. |
| Retrieval explanations | See which retrievers ran, the coverage rule the query was matched under, each result’s ranks, score contributions and which query terms it carries or lacks, and when vector search uses hashing or degrades to lexical search. |
| Measured ranking | 47 judged queries over a frozen corpus; `flask engine evaluate` scores any backend (nDCG@10, MRR, P@5), and CI holds both real backends to quality floors. |
| Verifiable research records | Export the current query, results, and cited excerpts as Markdown or versioned JSON with a deterministic SHA-256 content fingerprint — then re-verify any saved record later: the engine recomputes the fingerprint and re-reads every cited passage from the current index, from the workbench, the CLI, or the API. |
| Citations for every document | BibTeX entries and plain-text references, deterministic and byte-identical from the workbench (Live or Demo), the server pages, `GET /api/v1/document/<id>/citation` and `flask engine cite`. The Markdown report ends with a keyed References section, and the page's bibliography, or a whole collection's, saves as `.bib`. |
| Document comparison | Side-by-side comparison of two documents by shared terms, categories, and similarity. |
| Code and equation search | Detects source code and LaTeX, so results can be filtered to reference code, datasheets, and standards. |
| PDF indexing | Extracts and indexes text from PDFs (arXiv, NASA, DOE, NIST). |
| Version-aware documentation | Captures documentation versions (for example ESP-IDF `v5.1`, Linux kernel `v6.6`) for precise filtering. |
| Faceted filtering | Filter by source, type, category, language, version, code/equations, and year. |
| Related recommendations | "More like this" for any document: vector neighbours with a semantic model, otherwise the documents sharing its most distinctive terms — on topic 0.43 of the time on the judged set, up from 0.28. |
| REST API | Everything the UI does is available as JSON under `/api/v1`. |
| Collections and bookmarks | Save documents into named collections (PostgreSQL). |
| Plugin architecture | Add a new knowledge source in a single file. |

### Inspect the evidence

Search → open **Why this result?** → click a citation to inspect the original
passage → save the research record as Markdown or JSON → later, **File ▸ Verify
research record…** (or `flask engine verify-record`) recomputes its fingerprint
and re-reads every cited passage from the current index, reporting each one as
verified, relocated, drifted or missing. Source excerpts and model-written
answers are labeled separately; a valid citation number does not establish
factual support. See [the evidence contract](docs/EVIDENCE.md).

### Search quality, measured

Ranking is held to 47 judged queries over a frozen corpus of 312 documents —
plain-English questions, keyword queries, acronyms, and questions the corpus
cannot answer — scored by `flask engine evaluate` and enforced in CI on both
real backends ([`test/relevance`](test/relevance/README.md)). On the free tier's
configuration (no sentence-embedding model):

| Hybrid search | nDCG@10 | MRR | P@5 | junk results for unanswerable queries |
|---|---|---|---|---|
| Postgres, before → now | 0.667 → **0.741** | 0.928 → **0.966** | 0.500 → **0.618** | 3.33 → **0.67** |
| Elasticsearch, before → now | 0.685 → **0.757** | 0.915 → **0.977** | 0.514 → **0.623** | 3.33 → **0.67** |

"How do I estimate state with a Kalman filter?" used to match nothing
lexically and fill the page with documents that shared a single word with
it; it now puts the one Kalman-filter paper first, and **Why this result?**
names the terms each hit carries and the ones it lacks.

**Typos are corrected, and say so.** One slip in a query's key word used to
cost a third of its quality without emptying the page ("reinforcment
learning" returned papers about *learning*). A word no document contains
that is not English is now read as the indexed word it slipped from —
"Showing results for **reinforcement** learning · Search instead for
reinforcment learning" — while English words, names and quoted phrases are
left alone:

| Judged queries, misspelled | uncorrected → corrected nDCG@10 (as intended) | judged queries wrongly corrected |
|---|---|---|
| one slip, 40 queries | Postgres 0.545 → **0.739** (0.739) · Elasticsearch 0.552 → **0.749** (0.749) | **0 of 47** |
| two slips, 35 queries | Postgres 0.535 → **0.708** (0.742) · Elasticsearch 0.546 → **0.719** (0.754) | |

### Cite what you found

**Details** on any result ends with its citation — a BibTeX entry
(`@article{devlin2024zero, …}`) and a one-line reference, each one Copy away —
and **Save references .bib** writes the whole result page as a bibliography.
The entries are deterministic: the same document gives the same key and the
same bytes from the workbench, the server pages, the API and the CLI
(`engine/citations.py` and `frontend/citations.js` are byte-exact twins, kept
in step by a test that runs the JavaScript under Node). Each entry carries an
`annaid` field, the engine's document id, so a reference traces back to the
index it came from.

## Supported sources

arXiv, GitHub, NASA Technical Reports (NTRS), DOE OSTI, NIST, IEEE Open Access,
Linux kernel documentation, STM32, Espressif (ESP-IDF), ARM developer docs,
RISC-V specifications, and the [Shadow Libraries](https://shadowlibraries.github.io/)
directory (Anna's Archive, Library Genesis, Sci-Hub, the Internet Archive and more,
indexed as browsable access points).

### The Shadow Libraries directory

The [ShadowLibraries](https://github.com/ShadowLibraries/shadowlibraries.github.io)
project — a curated catalog of shadow libraries organized by access method (direct
download, torrent, IRC, Telegram, read-online) — is integrated as a first-class,
searchable source of kind `library`. It ships as a **bundled, offline catalog**
(`engine/ingest/sources/data/shadowlibraries.json`), so it works air-gapped and is loaded
automatically by `flask engine demo`; an optional live crawl refreshes it from upstream.
Anna indexes only the directory metadata (name, access method, description, link) — it hosts
none of the underlying content.

```bash
./run flask engine ingest shadowlibraries          # offline; no network required
./run flask engine ingest shadowlibraries -q spanish
```

## Quickstart

### The static workbench

The static workbench ([`frontend/`](frontend/)) talks to the configured `/api/v1`
backend and always says which state it is in: *Anna is online*, *Waking Anna's
research backend…* (a free host that slept while idle takes about a minute to boot;
searches made meanwhile are queued and run when it answers), or *Anna's research
backend is unavailable* — with Retry, Diagnostics and a switch to Demo Mode. Demo
Mode (the three offline sample records used by `flask engine demo`, keyword
matching only) runs only when chosen, and is labelled as not Anna's research
index. See [`frontend/README.md`](frontend/README.md#runtime-behavior).

```bash
npm run test:frontend
npm run build
```

Both commands are dependency-free and supported on Windows and Linux. The
end-to-end tests drive the workbench in Chromium against a real backend — see
[`docs/TESTING.md`](docs/TESTING.md).

```bash
cp .env.dev .env
docker-compose up --build
```

In another terminal, initialize the search index and load a few offline sample
documents:

```bash
./run flask engine index-init        # create the hybrid Elasticsearch index
./run flask engine collections-init  # create the collections tables
./run flask engine demo              # index sample docs (no network required)
```

Open [http://localhost:8000](http://localhost:8000) and search for
`circular buffer dma`.

To load a real corpus of a few hundred papers in a single command (no API key
required):

```bash
./run flask engine seed-corpus       # ~300 real arXiv papers over 12 engineering categories, idempotent
```

The free Render blueprint runs this automatically in the background on boot.

### Ingesting additional data

```bash
# arXiv control-systems papers
./run flask engine ingest arxiv -q "cat:eess.SY" -n 500

# Popular embedded repositories on GitHub (set GITHUB_TOKEN to lift rate limits)
./run flask engine ingest github -q "topic:rtos stars:>1000" -n 200

# NASA technical reports about propulsion
./run flask engine ingest nasa -q "propulsion" -n 300

# Espressif ESP-IDF documentation (crawler)
./run flask engine ingest espressif -n 200
```

See [`docs/PLUGINS.md`](docs/PLUGINS.md) for every source and its options.

## Architecture

```
                 ┌──────────────────────────────────────────────┐
   Browser  ───▶ │  Flask app (allthethings)                    │
   REST API ───▶ │   ├─ engine_web    modern UI  (/)            │
                 │   ├─ engine_api    REST API   (/api/v1)      │
                 │   ├─ engine_cli    flask engine …            │
                 │   └─ page (legacy) book search (/legacy)     │
                 └───────────────┬──────────────────────────────┘
                                 │
                 ┌───────────────▼──────────────────────────────┐
                 │  engine/  (search core, framework-agnostic)  │
                 │   ├─ search      hybrid BM25 + kNN + RRF      │
                 │   ├─ embeddings  local sentence-transformers  │
                 │   ├─ index       ES hybrid index management   │
                 │   ├─ summarize   citation-first answers       │
                 │   ├─ collections PostgreSQL bookmarks         │
                 │   └─ ingest/     modular source plugins       │
                 └──┬─────────────┬─────────────┬────────────────┘
                    │             │             │
              Elasticsearch   PostgreSQL   sources (arXiv, GitHub, …)
              (BM25+vectors)  (collections)
```

The `engine/` package is framework-agnostic and imports every heavy dependency
lazily, so the application boots even without the machine-learning stack —
falling back to a deterministic embedder and metadata-only indexing. Full design
notes are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

The server-rendered pages at `/` and the static workbench are two faces of one
contract: an unreachable index is reported as an outage, never as an empty
result; relevance is one 0–1 scale everywhere; retrieval modes are named for
what the connected backend actually runs (Postgres full-text search is not
BM25, and term-hashing vectors are not semantic — so without a model, hybrid
search runs lexically and says so); every hit explains its rank and names the
query terms it matched; and every document can be cited.

## REST API

```bash
curl "http://localhost:8000/api/v1/search?q=kalman+filter&mode=hybrid&source=arxiv"

curl -X POST http://localhost:8000/api/v1/summarize \
     -H 'Content-Type: application/json' \
     -d '{"q":"how does ESP32 DMA work?"}'

# LLM-agent tool endpoint: flat, citation-ready results with 0-1 relevance
curl -X POST http://localhost:8000/api/v1/agent/search \
     -H 'Content-Type: application/json' \
     -d '{"query":"kalman filter divergence","domain_filter":"arxiv","limit":3}'

# A citation for any document: JSON, or the BibTeX entry itself
curl "http://localhost:8000/api/v1/document/arxiv%3A8bbe0f7de8c6440b/citation?format=bibtex"
```

Full reference: [`docs/API.md`](docs/API.md). Building an agent tool against
the engine (e.g. from [james_library](https://github.com/topherchris420/james_library))?
See [`docs/AGENT_API.md`](docs/AGENT_API.md) and the OpenAPI spec at
[`docs/openapi-agent-search.json`](docs/openapi-agent-search.json).

## Deployment

This is a full-stack application (Flask, Elasticsearch, PostgreSQL, Redis, and a
worker), so it requires a host that runs long-lived, stateful services — not
Vercel or Dappling Network, which are static/frontend hosts and cannot run the
search backend.

| Path | Runs on | Best for |
|---|---|---|
| **Zero-cost** — [`render-free.yaml`](render-free.yaml) with a free Render web service and Neon Free PostgreSQL (`pgvector` + full-text search, no Elasticsearch). The server starts immediately and self-initializes the database in the background. | Free-tier cloud | Pilots and small labs |
| **Elasticsearch** — [`render.yaml`](render.yaml); Fly.io, Railway, and a VPS running `docker-compose` all work as well. Initialize with `flask engine index-init && flask engine demo`. | Docker Compose, a VPS, or your cloud | Production-scale corpora |
| **Air-gapped** — self-hosted models, vendored fonts, no outbound calls required at query time. | Fully on-premises | Classified or restricted data |

A static host **can** serve the included frontend ([`frontend/`](frontend/)) that
calls the API: deploy the backend first, then deploy `frontend/` and point it at
the API. Full guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Configuration

Everything is environment-driven (see `.env.dev` and `engine/config.py`). Key
variables:

| Variable | Default | Purpose |
|---|---|---|
| `ENGINE_BACKEND` | `elasticsearch` | Retrieval backend: `elasticsearch` or `postgres` (FTS + pgvector). |
| `ENGINE_INDEX` | `engineering_docs` | Index / table name. |
| `ENGINE_EMBEDDING_MODEL` | `all-MiniLM-L6-v2` | Local sentence-embedding model. |
| `ENGINE_EMBEDDING_FALLBACK` | `false` | Skip the ML model and use the hashing fallback. |
| `ENGINE_LEXICAL_MIN_SHOULD_MATCH` | `70%` | How many of a query's terms a document must carry to match lexically, in Elasticsearch `minimum_should_match` notation, on both backends (`70%`: either term of a two-term query, two of three or four). Check a change with `flask engine evaluate`. |
| `ENGINE_LEXICAL_PHRASE_BOOST` | `2.0` | Ranking bonus when the query appears as a phrase, on both backends (`1.0` disables it). |
| `ENGINE_DATABASE_URL` | postgres service | Collections/bookmarks database (PostgreSQL or SQLite). |
| `ENGINE_LLM_ENABLED` | `false` | Use a local Ollama LLM for generated answers. |
| `ENGINE_CORS_ORIGINS` | `*` | Allowed browser origins for the REST API. `*` suits a public, credential-free API used by static frontends and agents; set a comma-separated list to restrict browsers to your frontends. |
| `GITHUB_TOKEN` / `IEEE_API_KEY` | – | Optional, for those sources. |

## Development

```bash
# Run the engine unit tests (pure Python, no infrastructure required)
pytest test/engine -c /dev/null --noconftest

# Drive the workbench in a browser against a running backend
ANNA_E2E_API=http://localhost:8000 npm run test:e2e   # see docs/TESTING.md

# List and inspect ingestion sources
./run flask engine sources
./run flask engine status

# Re-check a saved research record against the index (exit 0 only if intact)
./run flask engine verify-record anna-research.json

# Score ranking quality on the judged queries (loads them into a scratch index)
./run flask engine evaluate --load-corpus --index anna_eval

# Cite an indexed document (BibTeX by default; --format text | json)
./run flask engine cite arxiv:8bbe0f7de8c6440b
```

Continuous integration ([`.github/workflows/ci.yml`](.github/workflows/ci.yml))
runs a lint pass, the product smoke lane — the isolated engine tests, the
frontend runtime, the free-tier entrypoint and both static builds — on Ubuntu
and Windows, a relevance lane that holds real Postgres and Elasticsearch
services to the judged queries, and an end-to-end lane that boots the backend with the free-tier
entrypoint against a pgvector Postgres service and drives the workbench in
Chromium, for every push to `main` and every pull request. The legacy
Anna's Archive Docker stack is a manual, opt-in job (**Actions → CI → Run
workflow → legacy_stack**).

## Documentation

| Document | Contents |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Layers, hybrid retrieval, the document model, graceful degradation. |
| [`docs/EVIDENCE.md`](docs/EVIDENCE.md) | Source excerpts, retrieval provenance, research exports, and verification limits. |
| [`docs/API.md`](docs/API.md) | The `/api/v1` REST reference. |
| [`docs/AGENT_API.md`](docs/AGENT_API.md) | The LLM-agent search endpoint and the james_library Rust client contract. |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Every deployment path, step by step. |
| [`docs/TESTING.md`](docs/TESTING.md) | Unit, frontend, relevance and end-to-end tests; running a local backend for them. |
| [`test/relevance/README.md`](test/relevance/README.md) | The judged queries: how they were made, how to run them, and the measurements behind every ranking default. |
| [`docs/PLUGINS.md`](docs/PLUGINS.md) | The source-plugin contract and all built-in sources. |
| [`docs/deck`](docs/deck) | The project deck — presentable HTML, PDF-exportable. |
| [`docs/blueprint`](docs/blueprint) | The blueprint animation — the pipeline in 62 seconds, and an interactive system map. |
| [`docs/blueprint/sheets`](docs/blueprint/sheets) | The blueprint sheets — a five-sheet technical drawing set of the engine internals. |

## License

Released into the public domain under [CC0](./LICENSE). By contributing you agree
to license your work under the same terms. Built on the search architecture of
Anna's Archive.

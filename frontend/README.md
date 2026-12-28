# Anna — static frontend

A framework-free, single-page static frontend (the Anna research workbench) for
the R.A.I.N. DataMatrix Engine REST API. It runs on any static host (Vercel, Dappling Network,
Netlify, GitHub Pages, S3/CloudFront) and talks to a **separately deployed
backend** over `/api/v1`.

> The backend (Flask + Elasticsearch + PostgreSQL + Redis) must be deployed
> first — see [`../docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md). This folder is
> only the browser UI.

## Runtime behavior

Every backend call goes through `search-runtime.js`, which is always in one of
these states — shown in the status bar and, when it matters, in a notice above
the results:

| State | Status bar | What happens |
|---|---|---|
| connecting | *Connecting to Anna's research backend…* | First health check. |
| waking | *Waking Anna's research backend… 12s* | The backend is slow or failing to answer — a free host that slept while idle takes about a minute to boot. The check repeats every 3 s for up to 150 s. **A search made now is queued and runs when Anna answers.** |
| live | *Anna is online · N documents* | Searches, details, comparisons and collections use the backend. |
| unavailable | *Anna's research backend is unavailable* | The notice says why and offers **Retry**, **Diagnostics** and **Switch to Demo**; background checks (15 s, 30 s, then every 60 s) restore Live automatically, and re-run a search that failed. |
| demo | *Demo Mode · 3 bundled documents* | Only after the user chooses it. Searches the three bundled sample records with keyword matching; labelled as not Anna's research index. Live is offered again as soon as it answers. |

Nothing is ever answered from the Demo corpus unless Demo Mode was chosen: a
Live outage is reported as an outage, not disguised as an empty result.

**Help ▸ Diagnostics…** shows the endpoint and where it came from, the last
health check (time, latency, error), mixed-content problems, and what the
backend reports about its index and vectors, with a copyable report.

## Finding your way

- **Search or browse** — type a question, or pick a category, source, topic,
  language or year in the Workspace Explorer without typing anything: that
  lists every matching document, newest first. A browse asks no question, so
  it has no relevance score and no source report; its references still save.
- **Back and Forward** step through searches, filters and pages, and each has
  its own address and tab title. Back closes an open dialog first.
- **Topics read as names** — *Robotics*, not `cs.RO`. The code is in the
  tooltip, and shown beside a name that two arXiv archives share. Filters,
  addresses, exports and citations keep the code.
- **The source report** opens at a fixed, short height, so results never move
  when it arrives; **Show full report** opens the rest.
- **Print** (or save as PDF) gives every result on the page with its address,
  and the whole source report; with a dialog open, it prints the dialog.
- **The divider** beside the explorer drags, answers the arrow keys, and is
  remembered in this browser. Double-click resets it.

## What you can do with a result

- **Details** — the full indexed record (abstract, indexed text, identifiers) and
  related documents (`GET /api/v1/document/<id>` and `…/related`).
- **Compare** — pick two results, then **Compare side by side**
  (`POST /api/v1/compare`): metadata, shared categories and terms, text similarity.
- **☆ Save** — keep it in a collection (`/api/v1/collections`). Collections live on
  the backend under this browser's workspace key — a random id, as there are no
  accounts. **Edit ▸ Workspace Key…** shows it so it can be opened in another
  browser; anyone with the key can change that workspace's collections. Open a
  collection and **Save references .bib** for one bibliography of everything in
  it; a document that has left the index cannot be cited, and is named.
- **Cite** — the Details dialog ends with the document's BibTeX entry and a
  one-line reference, each with a Copy button, in Live and Demo Mode alike
  (`citations.js` is the byte-exact twin of `engine/citations.py`, so the
  entry matches `GET /api/v1/document/<id>/citation`).
- **Spelling** — in Live Mode a word no indexed document contains (and that is
  not English) is corrected by the backend, and the results say so: *Showing
  results for* the corrected query, with **Search instead for** what was typed
  (`spell=0` in the URL). The research record and report name both. Demo Mode
  searches exactly what was typed.
- **Why this result?**, citations in the source report, and **Save report /
  evidence / references** — see
  [Evidence and research exports](#evidence-and-research-exports).

Run `npm test` for frontend tests and `npm run build` for the static build. The
end-to-end tests drive this UI in a browser against a real backend; see
[`../docs/TESTING.md`](../docs/TESTING.md).

## Keyboard and assistive technology

The whole workbench is operable without a mouse.

| Key | Does |
|---|---|
| <kbd>/</kbd> | Focus the search box. |
| <kbd>Tab</kbd> | Moves between the menu bar, search, explorer, and results. The menu bar is a single tab stop. |
| <kbd>←</kbd> <kbd>→</kbd> | Move along the menu bar. |
| <kbd>↓</kbd> / <kbd>Enter</kbd> | Open the focused menu and enter it; <kbd>↑</kbd> <kbd>↓</kbd> move within it. |
| <kbd>Esc</kbd> | Close the open menu or dialog, returning focus where it came from. |
| <kbd>←</kbd> <kbd>→</kbd> on the divider | Resize the Workspace Explorer; <kbd>Home</kbd> and <kbd>End</kbd> go to its narrowest and widest. |

Facet toggles in the Workspace Explorer are buttons carrying `aria-pressed`,
so their state is announced rather than implied by colour. Applied filters also
appear as removable chips above the results. A modal dialog traps <kbd>Tab</kbd>
and restores focus to whatever opened it. Result counts and runtime state
changes are announced through separate polite live regions, so neither
overwrites the other, and the results region reports `aria-busy` while a search
is in flight. Redrawing the page never drops focus: a pressed filter or button
keeps it, and a new page of results takes it.

No text is smaller than 12px and no control lower than 24px, or 40px on touch
screens (the main title bar's buttons aside). Below 620px the layout is a single column with the results first; the
Workspace Explorer opens from the **Filters** button, which counts what is
applied.

## Files

| File | Purpose |
|---|---|
| `index.html` | Markup |
| `styles.css` | Styles (same design system as the server UI) |
| `app.js` | Search, facets, details, comparison, collections, evidence inspection, exports, record verification, diagnostics |
| `search-runtime.js` | The API client and runtime state: health probing, waking/unavailable/demo states, queuing, cancellation, recovery |
| `topics.js` | arXiv's own names for its 155 subject codes |
| `demo-search.js` | Demo Mode provider: lexical search, details, related and comparison over the bundled corpus |
| `demo-corpus.js` | The three frozen offline sample records (same as `flask engine demo`) |
| `citations.js` | BibTeX entries and plain-text references for any document (twin of `engine/citations.py`) |
| `evidence.js` | Source excerpts, safe links, portable records, SHA-256 fingerprints, record verification, and the Markdown report (which cites through `citations.js`) |
| `config.js` | **Backend endpoint**: the per-host default (edit `PROD_API_BASE`), `?api=` and saved overrides, http(s) validation |
| `build.mjs` | Dependency-free static build (`npm run build`) |
| `vercel.json` | Vercel static config + security headers, Content-Security-Policy included (the end-to-end tests serve the workbench with them) |

## Point it at your backend

Three ways, in priority order:

1. **Query string** — `https://your-frontend/?api=https://your-backend.onrender.com`
2. **In-app setting** — open **Edit ▸ API Endpoint…**, paste the URL, choose
   **Save and Retry Live** (stored in `localStorage`).
3. **`config.js`** — set the default that ships with the deploy:
   ```js
   var PROD_API_BASE = "https://your-backend.onrender.com";
   ```
   Use the scheme + host only — no trailing slash, no `/api/v1` suffix. Pages
   served from `localhost` default to `http://localhost:8000` (the port
   docker-compose and the free-tier entrypoint use), and `<name>.onrender.com`
   to `https://<name>-api.onrender.com`.

Only `http(s)` endpoints are accepted; anything else in `?api=` or the saved
setting is ignored (and listed in **Help ▸ Diagnostics…**). An `https` page cannot
call an `http` backend (mixed content) — Diagnostics flags that too.

## Deploy to Vercel

**Recommended — Git integration (no per-project setup).** The repo root ships a
[`vercel.json`](../vercel.json) with `outputDirectory: "frontend"`, so a Vercel
project connected to this repo via **dashboard Git integration** automatically
serves this static frontend (instead of trying to build the Python backend at
the root). If you already connected the repo in Vercel, it just works on the
next push — nothing to configure. Then set the backend URL (`config.js`, `?api=`,
or the in-app endpoint dialog) and add the frontend origin to the backend's CORS allow-list.

**Alternative — deploy this folder as its own project.** If you prefer, import
the repo and set **Root Directory = `frontend`** (framework *Other*, no build
command, output `.`); it then uses this folder's `vercel.json`.

## Manual deploy via GitHub Actions (fallback)

[`.github/workflows/deploy-frontend.yml`](../.github/workflows/deploy-frontend.yml)
is a **manual** fallback (run it from the **Actions** tab) for deploying via the
Vercel CLI — useful if you disconnect the dashboard Git integration. It does
**not** run on push, so it never double-deploys alongside the Git integration.

One-time setup (only needed if you use this workflow):

1. Create the Vercel project locally (from this folder), which writes the IDs:
   ```bash
   cd frontend
   npx vercel link        # choose/create the project; framework: Other
   cat .vercel/project.json   # note "orgId" and "projectId"
   ```
2. Create a Vercel token: Vercel → **Account Settings → Tokens**.
3. In GitHub → **Settings → Secrets and variables → Actions**, add:
   | Secret | Value |
   |---|---|
   | `VERCEL_TOKEN` | the token from step 2 |
   | `VERCEL_ORG_ID` | `orgId` from `project.json` |
   | `VERCEL_PROJECT_ID` | `projectId` from `project.json` |
4. Run it: **Actions → Deploy frontend to Vercel (manual) → Run workflow**
   (choose production or preview). The deploy URL is printed in the job summary.

> The workflow **skips gracefully** (green, with a warning) if the secrets are
> absent, and is manual-only, so it never double-deploys with the dashboard Git
> integration. Use whichever single path you prefer.

## Deploy to Render (Static Site)

Render Static Sites publish a *subdirectory*, so `npm run build` here assembles
the static assets into `build/` for exactly that.

- **Root Directory:** `frontend`
- **Build Command:** `npm run build` (or `yarn build`)
- **Publish Directory:** `build`

That's it — no framework, no server. (Alternatively, skip the build entirely by
setting **Publish Directory = `.`** with an empty build command.) Remember this
serves only the UI; point it at a running backend via `config.js` / `?api=` and
add its origin to the backend's CORS allow-list.

## Deploy to Dappling Network (IPFS)

[dAppling](https://dappling.network) hosts static frontends on decentralized
(IPFS) infrastructure. There is **no repo config file** — it's configured in the
dashboard. This frontend is IPFS-ready: every asset path is relative and the SPA
keeps its state in the query string (no client-side path routing), so it works
under an IPFS gateway/CID path or a custom/ENS domain.

1. dAppling dashboard → **New Project** → connect this repo.
2. Set (**Framework Preset: No Framework**), using **any** config below — each
   one puts an `index.html` in the served Output Directory:

   | | Root Directory | Build Command | Output Directory |
   |---|---|---|---|
   | **A — zero-config root** (default) | *(leave empty)* | *(leave empty)* | `.` |
   | **B — built into `dist`** | *(leave empty)* | `npm run build` | `dist` |
   | **C — from the subfolder** | `frontend` | *(leave empty)* | `.` |

   Config **A** works with dAppling's default (serve the repo root) because the
   repo root now ships an [`index.html`](../index.html) that hands off to
   `frontend/` — no build step required. Config **B** uses the repo-root
   [`package.json`](../package.json) build, which assembles the site into
   `./dist`. Config **C** serves `frontend/` directly.
3. **Deploy.** dAppling builds (if a Build Command is set), pins the output to
   IPFS, and gives you a URL/domain.
4. The backend URL is already baked into `config.js`
   (`https://bethesdasearch-api.onrender.com`), so search works immediately. To use a
   different backend without rebuilding, append `?api=https://…` or use the
   endpoint dialog. Then add your dAppling domain to the backend's CORS allow-list (below).

> **Getting `index.html not found in ., … exiting`?** Your build was using an
> **Output Directory** of `.` with nothing built there. The repo root now ships
> a redirect `index.html` (config **A** above), so a fresh deploy with an empty
> Build Command and Output Directory `.` works out of the box — just redeploy.
> For a self-contained output that doesn't serve the whole repo, use config
> **B** (`npm run build` → `dist`) or **C** (Root Directory `frontend`).

> dAppling env vars apply at **build time** only. This frontend resolves its API
> URL at **runtime**, so you don't need any — just edit `config.js` (baked in) or
> use `?api=` / the endpoint dialog. Prefer the domain dAppling assigns over a raw
> `/ipfs/<CID>/…` gateway path so relative asset links always resolve.

## Enable CORS on the backend

The API emits CORS headers. By default it allows any origin (`*`), which is fine
to get started. To restrict it to your deployed frontends, set on the backend:

```
ENGINE_CORS_ORIGINS=https://your-app.vercel.app,https://your-app.dappling.network
```

(For Render, add this as an environment variable on the `bethesdasearch-api`
backend web service — or leave the default `*`.) After the backend is reachable, **Test** in the
endpoint dialog shows a green "✓ Connected · N docs" when the endpoint is correct.

## Local preview

```bash
cd frontend
python3 -m http.server 5173
# open http://localhost:5173/  (talks to http://localhost:8000 by default;
#                               add ?api=… for another backend)
```

## Evidence and research exports

Click a citation to inspect exact source passages, or **Why this result?** to
inspect its retrieval explanation (including `relevance`, the hit's share of the
best score the executed retrievers could assign, and which of the query's terms
the document carries and lacks — a match needs enough of them, not all). Save the current page as
Markdown, JSON or BibTeX after the summary settles: the Markdown report lists
every retrieved document with its BibTeX key, ends with the same entries in a
References section and carries the SHA-256 fingerprint of its JSON twin;
**Save references .bib** writes the page's bibliography on its own. Later, **File ▸ Verify research record…**
re-reads a saved `.json`: the fingerprint is recomputed in the browser and every
cited excerpt is re-read from the Live backend index, or from the bundled corpus
in Demo Mode, and reported as verified, relocated, drifted or missing. See [the evidence contract](../docs/EVIDENCE.md) for
offset conventions, model citation checks, export verification, and limits.

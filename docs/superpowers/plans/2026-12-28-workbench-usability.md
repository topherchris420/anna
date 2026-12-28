# Workbench Usability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Fix how the Anna workbench navigates, browses, prints, reads and fits a phone, keeping its Windows 95 look.

**Architecture:** All changes are in the framework-free `frontend/`. `app.js` keeps rendering; the topic names go in a new `topics.js`; fetching several documents goes in `search-runtime.js`, which owns every backend call.

**Tech Stack:** Browser JavaScript (ES5 style, no dependencies), CSS, `node --test`, Playwright.

**Spec:** [`docs/superpowers/specs/2026-12-28-workbench-usability-design.md`](../specs/2026-12-28-workbench-usability-design.md)

## Global Constraints

- No change under `engine/`, `allthethings/`, or to ranking or `/api/v1`.
- No dependency, animation or transition; the static host's CSP must hold.
- Every backend call goes through `runtime`; `app.js` never calls `fetch`.
- Text is at least 12 px; controls at least 24 px high, 40 px for touch.
- Exported records and citations keep their current bytes.

## Review Focus

- Back while Details is open: closes the dialog, keeps the search. (Task 1)
- A year typed while collections finish loading: not wiped. (Task 5)
- A collection holding a document no longer indexed: exports the rest, names the missing one. (Task 6)
- A filter-only link opened directly: shows its results. (Task 2)
- A report whose request fails: results do not move. (Task 3)

Each task: write its tests in `test/e2e/workbench.e2e.test.js` (unit tests where
named), see them fail, implement, see them pass, commit.

### Task 1: History and tab title

**Files:** `frontend/app.js`
**Produces:** `doSearch(options?: {replace?: boolean})`, `syncUrl(replace: boolean)`, `browsing(): boolean`

- [x] Test `history`: two searches and page 2, then Back ×2 and Forward restore query, page, results and `document.title`; a Back with Details open closes it and leaves the URL alone.
- [x] User actions push an entry when the address changes; load, Back, page clamping and automatic re-runs replace. Entries carry `{i: n}` so Back with a dialog open can be undone with `history.go`.

### Task 2: Browse and topic names

**Files:** create `frontend/topics.js`; modify `app.js`, `index.html`, `build.mjs`; test `test/frontend/topics.test.js`
**Produces:** `EngineTopics.name(code): string`, `EngineTopics.label(code): string` (adds the code when the name is shared), both returning unknown values unchanged

- [x] Unit: `cs.RO` → `Robotics`; `cs.LG` → `Machine Learning (cs.LG)`; `Torrents` → `Torrents`; 155 codes.
- [x] Test `browse`: "Academic Papers" with no query lists papers, no source report, no relevance; the same link opened directly does too; removing the filter returns to the welcome page. Source counts are present before any search.

### Task 3: Source report that does not move the page

**Files:** `app.js`, `styles.css`
- [x] Test `source report`: with the summary held, then released, and again failing, the first result's top is unchanged; **Show sources** expands it, a citation opens its source, clipped citations are not tab stops.

### Task 4: Readability, phones, print, divider

**Files:** `index.html`, `styles.css`, `app.js`
- [x] Test `phones`: at 390×664 the first result starts on screen; **Filters** opens the explorer and counts filters; Details shows its title; inputs are 16 px.
- [x] Test `readability`: no text under 12 px; no control under 24 px high.
- [x] Test `print`: more than one page, nothing clipped, chrome hidden; an open dialog prints alone.
- [x] Test `divider`: drag, arrow keys, reload keeps the width, double-click resets.

### Task 5: Keyboard position

**Files:** `app.js`
- [x] Test `keyboard`: focus stays on the filter, Compare and Save buttons used; removing a filter chip moves to the next; paging moves to the results; a year being typed survives a sidebar rebuild.

### Task 6: Collection bibliography

**Files:** `search-runtime.js`, `app.js`; test `test/frontend/search-runtime.test.js`
**Produces:** `runtime.documents(ids: string[]): Promise<{documents: Document[], missing: string[]}>`, in order, at most four requests at once
- [x] Unit: order kept, a 404 is `missing`, any other failure rejects.
- [x] Test `collections`: **Save references .bib** downloads one entry per document; a missing one is named.

### Task 7: Documentation

- [x] `frontend/README.md`, `docs/TESTING.md`, README screenshot. Full frontend, engine and end-to-end suites, and `npm run build`.

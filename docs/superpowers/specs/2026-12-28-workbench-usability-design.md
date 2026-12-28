# Workbench Usability

**Date:** 2026-12-28
**Status:** Approved design
**Repository:** `topherchris420/anna`

## Summary

Search works; the page around it gets in people's way. This round fixes how
the static workbench (`frontend/`) navigates, fits a phone, browses, prints
and reads, and keeps the Windows 95 look, which is Anna's identity.

## Evidence behind the change

Measured in Chromium against the free-tier backend holding 312 documents:

| What a visitor meets | Measured |
|---|---|
| Back leaves the site instead of returning to the previous search | `history.replaceState` on every search |
| Choosing "Academic Papers" without a query does nothing, though the welcome text offers it | the API returns 288 papers for the same request |
| On an iPhone 13 the first result is below the fold | result at 851 px of a 664 px screen; the results pane gets 255 px |
| Details opens part-way down on a phone | focus goes to the first link, past the title and abstract |
| The page jumps when the source report arrives | the first result moves from 231 to 543 px |
| **Print Results…** prints one page | 3,905 px of results in a clipped pane |
| Text and controls are small | text is 10–12 px; 193 of 198 controls are under 24 px high |
| Filtering or choosing Compare drops keyboard focus to `<body>` | the pressed button is rebuilt |
| The divider shows a resize cursor and does nothing | no handler |

## Goals

1. **Back and Forward** step through searches, filters and pages; the tab title
   names the search. Back with a dialog open closes the dialog first.
2. **Browse:** any category, source, topic, attribute or year works without a
   query. Results are newest first. Counts are there before the first search.
3. **Phones (620 px and narrower):** results come first; filters open from a
   **Filters** button that counts what is applied. Details opens at its title.
4. **Source report:** loading, loaded and collapsed states share one height,
   and expand on request. Nothing below it moves when it arrives.
5. **Print:** every result on the page and the whole source report, with
   source addresses, and none of the window chrome. An open dialog prints alone.
6. **Readability:** 13 px base text, nothing under 12 px, controls at least
   24 px high (40 px for touch), text inputs 16 px on phones.
7. **Keyboard position** survives every action that rebuilds the control used.
8. **Divider** drags, moves with the arrow keys, resets on double-click, and
   is remembered in this browser.
9. **Topic names:** arXiv codes read as their official names, with the code
   shown too where two topics share a name.
10. **Collections** export as one `.bib`. Anything left out is named.

A browser test proves each one.

## Non-goals

Search ranking, the REST API, and the pages the backend serves itself do not
change. Exported records, reports and citations keep the original category
codes and exactly the bytes they have today.

## Anti-goals

A redesign. Animation. New dependencies. Anything Demo Mode presents as Live.

## Approaches

- **Fix the existing workbench in place** — chosen. Every problem is in how the
  page uses an API that already does the work, so each fix is small and testable.
- **Rebuild the front end on a framework** — would replace a tested,
  dependency-free, air-gapped page to fix ten behaviours.
- **Send visitors to the backend's own pages**, which already print and
  navigate — but they lack Demo Mode, record verification and the waking state,
  and are not the look being kept.

## Calls made while designing

- The report collapses to three lines (four on phones) plus **Show sources**.
- A browse has no question to answer, so it shows no source report or
  relevance, and offers **Save references .bib** only.
- On phones **Switch to Demo** lives in **Edit**, where it already was.
- A filter panel opened on a phone stays open, so several can be chosen.

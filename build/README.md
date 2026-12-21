# Build sources for the first-year and foundations pages

The pages `FY1_…`, `FY2_…` and `QF1_…` to `QF6_…` in `docs/` are generated from the files here. The older pages (HS1–HS3, How Many Bits, Bits Qubits and Phase, Why a Qubit Forgets) are hand-written and are not built from this folder.

## Files

| File | What it holds |
|---|---|
| `build.py` | Assembles each page: the shared head and branding strip, the page body, the SVG figures, the glossary, the footer and the page script. |
| `figs.py`, `figs_qf.py` | The static SVG figures, drawn in Python. Colours come from CSS classes, so they follow light and dark mode. |
| `fy1_body.html`, `fy2_body.html`, `qf1_body.html` to `qf6_body.html` | The text of each page, with `{{FIG_…}}` and `{{GLOSSARY}}` placeholders. |
| `fy1.js`, `fy2.js`, `qf1.js` to `qf6.js` | The interactive benches and the check-up questions of each page. They use the shared helpers in `docs/assets/quantum-core.js`. |

The glossary entries and the list of pages live in `build.py` (`GLOSS` and `PAGES`).

## Rebuilding

```bash
cd build
python3 build.py repo        # writes the pages into ../docs
```

`python3 build.py artifact '{"fy1": "<url>", ...}'` writes copies into `build/art/` for publishing as Claude artifacts. Their menus link to the live site, or to the artifact URLs given.

## The reading path

All fourteen pages form one numbered path in four parts. The order lives in three places that must agree: `MODULES` in `docs/assets/quantum-nav.js` (menu and previous/next links), `NUM` in `build.py` (the "page N of 14" lines of the built pages), and the `<div class="series">` line at the top of each hand-written page. Cross-references in the text use the same page numbers.

## Adding a page

1. Write `<id>_body.html` and `<id>.js`, and any figures in `figs_qf.py`.
2. Add the page to `PAGES` and its terms to `GLOSS` in `build.py`.
3. Add it to `MODULES` in `docs/assets/quantum-nav.js`, renumber the pages after it (see above), and add a card to `docs/index.html`.

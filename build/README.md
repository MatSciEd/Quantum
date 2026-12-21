# Build sources for the first-year and foundations chapters

Each of the fourteen chapters is one web page in `docs/`. Chapters 4, 5 and 7 to 12 (`FY1_…`, `FY2_…` and `QF1_…` to `QF6_…`) are generated from the files here. The other chapters (HS1–HS3, How Many Bits, Bits Qubits and Phase, Why a Qubit Forgets) are hand-written and are not built from this folder.

## Files

| File | What it holds |
|---|---|
| `build.py` | Assembles each chapter: the shared head and branding strip, the chapter body, the SVG figures, the glossary, the footer and the chapter script. |
| `figs.py`, `figs_qf.py` | The static SVG figures, drawn in Python. Colours come from CSS classes, so they follow light and dark mode. |
| `fy1_body.html`, `fy2_body.html`, `qf1_body.html` to `qf6_body.html` | The text of each chapter, with `{{FIG_…}}` and `{{GLOSSARY}}` placeholders. |
| `fy1.js`, `fy2.js`, `qf1.js` to `qf6.js` | The interactive benches and the check-up questions of each chapter. They use the shared helpers in `docs/assets/quantum-core.js`. |

The glossary entries and the list of chapters live in `build.py` (`GLOSS` and `PAGES`).

## Rebuilding

```bash
cd build
python3 build.py repo        # writes the chapters into ../docs
```

`python3 build.py artifact '{"fy1": "<url>", ...}'` writes copies into `build/art/` for publishing as Claude artifacts. Their menus link to the live site, or to the artifact URLs given.

## The reading path

All fourteen chapters form one numbered path in four parts. The order lives in three places that must agree: `MODULES` in `docs/assets/quantum-nav.js` (menu and previous/next links), `NUM` in `build.py` (the "chapter N of 14" lines of the built chapters), and the `<div class="series">` line at the top of each hand-written chapter. Cross-references in the text use the same chapter numbers.

## Voice

The chapters are written like a textbook. Each one opens by saying what we did in the previous chapter and what we do in this one, and ends by saying what the next chapter does. "We" is used when we reason or build something together, and "you" when the reader acts, for example when dragging a slider or answering a check-up. A cross-reference reads "chapter 4, section 03". The unit of the path is always a chapter, and the four groups are parts.

Besides the worked examples and check-ups, each chapter carries four kinds of box. An "In the real world" card ties the physics to something the reader has met. An analogy card ends with a "Where it breaks" line, so the analogy is never mistaken for the physics. A note from the history of physics tells how the idea was found, and a "Coming up" card at the end asks the question the next chapter answers. Their styles are in `docs/assets/quantum-firstyear.css`. The drawings in the real-world cards were made with `story_svg.py` and are inline in the chapter sources. The four photos in `docs/assets/img/` are public domain, with a credit line under each one.

## Adding a chapter

1. Write `<id>_body.html` and `<id>.js`, and any figures in `figs_qf.py`.
2. Add the chapter to `PAGES` and its terms to `GLOSS` in `build.py`.
3. Add it to `MODULES` in `docs/assets/quantum-nav.js`, renumber the chapters after it (see above), and add a card to `docs/index.html`.

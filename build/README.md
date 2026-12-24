# Build sources for the fourteen chapters

Each of the fourteen chapters is one web page in `docs/`, and so are the preface, the glossary, the index, the appendices and the instructor guide. Every one of them is generated from the files here. Edit the sources, not the pages in `docs/`.

## Files

| File | What it holds |
|---|---|
| `build.py` | Assembles each chapter: the shared head and branding strip, the chapter body, the SVG figures, the glossary, the problems, the footer and the chapter script. It also writes the instructor guide, `docs/Instructor_Guide.html`. |
| `figs.py`, `figs_qf.py` | The static SVG figures, drawn in Python. Colours come from CSS classes, so they follow light and dark mode. |
| `figs_phone.py` | A second, narrow drawing of each static figure for phones, in a function of the same name. The page holds both drawings. The class `fw` marks what shows in wide windows and `fn` what shows up to 560 px, also for words in a caption such as Left and Top. |
| `<id>_body.html` | The text of each chapter, with `{{FIG_…}}` and `{{GLOSSARY}}` placeholders where it has them. The ids are hs1, hs2, hs3, fy1, fy2, howmany, qf1 to qf6, bits and forgets, in reading order. |
| `<id>.js` | The interactive benches and the check-up questions of each chapter. Chapters 4, 5 and 7 to 12 use the shared helpers in `docs/assets/quantum-core.js`, and the other six carry their own. |
| `forgets_head.html` | Extra styles for chapter 14. |
| `story_svg.py`, `gator_grid.py` | The drawings in the real-world cards. |
| `story_pics.py` | The picture beside each opening story, with its caption, and the plate of the electron apparatus in section 7.6. |
| `compute_pics.py` | Calculates six of the story pictures and saves them in `docs/assets/img`. Run it only to change one (`python3 compute_pics.py`, needs numpy, scipy and Pillow). |
| `problems.py` | The end-of-chapter problems with their worked solutions. Each chapter shows the questions, and the instructor guide shows the solutions. |
| `backmatter.py` | The preface, the symbols and constants, the math toolkit, the further reading, and the rules that merge glossary terms naming one idea. `build.py` turns them into `Preface.html`, `Glossary_and_Index.html` and `Appendices.html`. The glossary is built from the chapters' own `<dfn>` tags. |
| `indexdata.py` | The entries of `Book_Index.html` that are not defined terms, such as people, experiments and applications, with the pattern that finds each one in the chapters. Defined terms enter the index on their own. |
| `mathit.py` | The typography of the finished pages: variables in italic, powers and subscripts, curly quotation marks. `CAPS` lists the capital letters that are quantities in each chapter. |
| `guide_notes.py` | The chapter summaries and section notes of the instructor guide. The notes for chapters 1 to 3 were once "For teachers" boxes on those chapters. |

The glossary entries and the list of chapters live in `build.py` (`GLOSS` and `PAGES`).

## Rebuilding

```bash
cd build
python3 build.py repo        # writes the chapters into ../docs
```

`python3 build.py artifact '{"fy1": "<url>", ...}'` writes copies into `build/art/` for publishing as Claude artifacts. Their menus link to the live site, or to the artifact URLs given.

Each page links its style sheets and scripts with a version tag, such as `quantum.css?v=1a2b3c4d`, that `build.py` makes from the content of the file. After an update a browser then loads the new file and not its saved copy. `docs/index.html` is written by hand, and `build.py` only refreshes its tags. Run `build.py` after any change in `docs/assets/`.

## The reading path

All fourteen chapters form one numbered path in four parts. The order lives in three places that must agree: `MODULES` in `docs/assets/quantum-nav.js` (menu and previous/next links), `NUM` in `build.py` (the "chapter N of 14" lines and all numbers inside a chapter), and the cards in `docs/index.html`.

## Numbering

Numbers run through each chapter, as in most physics textbooks. Sections of chapter 8 are 8.1, 8.2 and so on, and so are its examples (Example 8.5), figures (Figure 8.3) and the display equations of the main text, (8.9). Problems are numbered the same way, Problem 8.2, in the order they are listed in `problems.py`. Equations inside examples, refresher boxes and notes are not numbered. A cross-reference names the label, "section 4.3" or "Example 10.3". Before writing any page, `build.py` checks that every "section", "Example", "Figure", "Eq." and "Problem" reference names a real label and that each chapter's examples, figures and equations are numbered 1, 2, 3 and so on in reading order. It stops if either check fails. The numbers are typed into the sources, so a new example, figure or equation takes the next number, and any later labels in that chapter, with the references to them, are renumbered by hand.

## Type, color and boxes

The sources are plain text. `build.py` sets the variables in italic, as in printed physics books, so write `E = hf` and not `<i>E</i> = <i>hf</i>`. Numbers, units, functions, the constants e, i and π, gate names and descriptive subscripts stay upright. If a chapter uses a capital letter as a quantity for the first time, add it to `CAPS` in `mathit.py`. Products written without a space, such as hf or kx, are listed in `RUNS`.

Text is Source Serif 4, headings and labels are Archivo, and mathematics is STIX Two Text. Labels in the live figures go through `docs/assets/quantum-figure.js`, which follows the same rules.

The same script sizes the live figures. A figure starts with `figureSetup(canvas)` and reads its size from `canvas._w` and `canvas._h` each time it draws, never from the `width` attribute. A plot then fits a phone by itself and is drawn again when the phone is turned. A drawing with parts at fixed places needs a second, narrow layout. Give its canvas `data-tall`, the height of that layout, and draw it when `canvas._narrow` is true. It has to fit in 286 pixels. Check a new figure in a window 360 pixels wide.

Teal, amber and violet mean 0, 1 and phase in the figures and are used for nothing else. Navy (`--book`) marks the parts every reader needs, which are definitions, worked examples and takeaways. Asides that a reader can skip share one gray panel. Text and boxes keep to one column of 40rem (`--col`), at most about 90 characters per line. In windows wider than 1060 pixels, live figures, real-world cards and home experiments use the full width of the page. In narrower windows they take the width of the column too, so everything on the page has one width. The preface explains the colors and boxes to readers.

## Voice

The chapters are written like a textbook. Each one opens with a short story, about 80 to 120 words, in a `div` of class `opener` with the id `story`. It has a line with place and year, a title and one paragraph. The story is true, or is named as a puzzle or a thought experiment, it leads to the question of the chapter, and its source is listed in appendix C. A picture goes with each story. It is a drawing, a picture computed from the physics, or a historical image in the public domain, and `story_pics.py` holds it. build.py puts the question below the story. The next paragraph says what we did in the previous chapter and what we do in this one. The chapter ends by saying what the next chapter does. "We" is used when we reason or build something together, and "you" when the reader acts, for example when dragging a slider or answering a check-up. The unit of the path is always a chapter, and the four groups are parts.

Besides the worked examples and check-ups, each chapter carries four kinds of box. An "In the real world" card ties the physics to something the reader has met. An analogy card ends with a "Where it breaks" line, so the analogy is never mistaken for the physics. A note from the history of physics tells how the idea was found, and a "Coming up" card at the end asks the question the next chapter answers. Their styles are in `docs/assets/quantum-firstyear.css`. The drawings in the real-world cards were made with `story_svg.py` and are inline in the chapter sources. The photos and historical pictures in `docs/assets/img/` are public domain, with a credit under each one. The files named `story-…` are computed for the book.

When a chapter names people, look for the women and the scientists from minority groups who did part of the work, and name them for what they did. Check each fact in a source and list it in appendix C.

## Adding a chapter

1. Write `<id>_body.html` and `<id>.js`, and any figures in `figs_qf.py`. Draw each figure again for phones in `figs_phone.py`, 350 units wide.
2. Add the chapter to `PAGES` and `NUM`, and its terms to `GLOSS`, in `build.py`.
3. Add it to `MODULES` in `docs/assets/quantum-nav.js` and add a card to `docs/index.html`.
4. Add its problems to `problems.py` and its summary and section notes to `guide_notes.py`. The instructor guide picks them up.
5. A new chapter shifts the numbers of the chapters after it, and with them every section, example, figure and equation label and every reference to them. Change them together, then run `build.py`, whose reference check finds any that were missed.

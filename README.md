# Quantum

An interactive textbook on qubits and quantum physics in fourteen chapters. It starts from
high-school math and physics, and it is free to read in the browser.

**Live site:** https://matscied.github.io/Quantum/

## The chapters

| Chapter | Part | Title | What it covers |
|---|---|---|---|
| 1 | 1 · A first look | [From a Bit to a Qubit](https://matscied.github.io/Quantum/HS1_From_a_Bit_to_a_Qubit.html) | Switches, coins, the qubit as an arrow, why looking changes it, turning it, the hidden direction |
| 2 | 1 · A first look | [Finding an Answer with Waves](https://matscied.github.io/Quantum/HS2_Finding_an_Answer_with_Waves.html) | Waves add and cancel, two roads to one detector, scores for every pattern, the four-box search |
| 3 | 1 · A first look | [A Qubit as a Sensor](https://matscied.github.io/Quantum/HS3_A_Qubit_as_a_Sensor.html) | A field turns the arrow like a clock hand, the stopwatch experiment, counting beats randomness |
| 4 | 2 · The qubit in detail | [The Qubit and Measurement](https://matscied.github.io/Quantum/FY1_The_Qubit_and_Measurement.html) | Probability, polarized light and single photons, the state and the measurement rule, phase, the Bloch sphere |
| 5 | 2 · The qubit in detail | [Gates and Interference](https://matscied.github.io/Quantum/FY2_Gates_and_Interference.html) | Wave plates as gates, X, Z, H and S, amplitudes that cancel, a single-photon interferometer |
| 6 | 2 · The qubit in detail | [How Many Bits Fit in a Qubit?](https://matscied.github.io/Quantum/How_Many_Bits_Fit_in_a_Qubit.html) | From binary to a dial to a sphere, the guessing game, Holevo, Helstrom, superdense coding |
| 7 | 3 · Quantum foundations | [Particles That Act Like Waves](https://matscied.github.io/Quantum/QF1_Particles_That_Act_Like_Waves.html) | Photoelectric effect, de Broglie waves, electron diffraction, the double slit one particle at a time |
| 8 | 3 · Quantum foundations | [The Wave Function](https://matscied.github.io/Quantum/QF2_The_Wave_Function.html) | The Born rule, normalization, average position and spread, plane waves and momentum, superposition |
| 9 | 3 · Quantum foundations | [Wave Packets and Uncertainty](https://matscied.github.io/Quantum/QF3_Wave_Packets_and_Uncertainty.html) | Packets from plane waves, the Fourier transform, the uncertainty principle, free spreading |
| 10 | 3 · Quantum foundations | [The Schrödinger Equation](https://matscied.github.io/Quantum/QF4_The_Schrodinger_Equation.html) | Energy for a wave, the particle in a box, quantum dots, two levels that slosh |
| 11 | 3 · Quantum foundations | [Tunneling and Zero-Point Motion](https://matscied.github.io/Quantum/QF5_Tunneling_and_Zero_Point_Motion.html) | Leaking into walls, tunneling, the scanning tunneling microscope, the oscillator, HCl and DCl |
| 12 | 3 · Quantum foundations | [The Hydrogen Atom](https://matscied.github.io/Quantum/QF6_The_Hydrogen_Atom.html) | Atomic size from uncertainty, levels and spectral lines, the ground state, orbitals |
| 13 | 4 · Quantum technology | [Bits, Qubits, and Phase](https://matscied.github.io/Quantum/Bits_Qubits_and_Phase.html) | Reversible logic, gates as rotations, the interferometer as a circuit, entanglement, Grover, Ramsey sensing |
| 14 | 4 · Quantum technology | [Why a Qubit Forgets](https://matscied.github.io/Quantum/Why_a_Qubit_Forgets.html) | Decoherence from nearby charges and magnets, fast and slow noise, T1 and T2, the echo, sweet spots |

Part 1 needs only high-school math. Part 2 introduces trigonometry, vectors and complex numbers
where they are needed. Part 3 uses calculus from chapter 8 on, with refresher boxes. Part 4 builds
on parts 2 and 3.

Every chapter has live figures, check-up questions with solutions, worked examples, a takeaway for
each section, a glossary and end-of-chapter problems. Each chapter also has an experiment to try at home or with friends.
The [instructor guide](https://matscied.github.io/Quantum/Instructor_Guide.html) has a summary and
section notes for every chapter, and worked solutions to all the problems. The [preface](https://matscied.github.io/Quantum/Preface.html) suggests routes through the
book. The back of the book has a [glossary](https://matscied.github.io/Quantum/Glossary_and_Index.html), an
[index](https://matscied.github.io/Quantum/Book_Index.html) of terms, people, experiments and applications, and
[appendices](https://matscied.github.io/Quantum/Appendices.html) with symbols, constants, a math toolkit and further reading. Every chapter also has real-world examples, analogies that say where they break, a note from the history
of physics, and an end card that points to what comes next. Every numerical claim was checked against a direct calculation.
The photos and historical pictures in `docs/assets/img/` are public domain (NASA, ESA, NIST, Erwin Rossen, Library of Congress, Science Museum Group), with a credit under each one. The files there named `story-…` were computed for the book.

## Notebook

`notebooks/Qubits_Gates_and_Sensing.ipynb` is the companion to chapter 13, *Bits, Qubits, and Phase*,
in the MatSciEd house style. It runs on numpy and matplotlib and falls back gracefully if
`matscied-tools` or `ipywidgets` are not installed.

## Layout

```
docs/          the 14 chapters, one web page each, and index.html, served by GitHub Pages
build/         sources for all 14 chapters (python3 build.py repo writes them into docs/)
notebooks/     Jupyter notebooks
```

## Citing and reporting errors

If you use or adapt the book, please cite it. GitHub's "Cite this repository" button reads `CITATION.cff`.
Found a mistake? [Report it](https://github.com/MatSciEd/Quantum/issues/new?template=erratum.md). Every
page links to the same form at the bottom.

## License

The text and figures are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), so anyone may
reuse and adapt them with credit. See `LICENSE-CONTENT.md` for the details and a credit line. The code is
under the MIT License in `LICENSE`. The photos are public domain, and the university logos are not licensed
for reuse.

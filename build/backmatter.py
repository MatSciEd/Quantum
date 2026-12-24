"""Front and back matter: the preface, the merged glossary entries, the symbols and constants,
the math toolkit and the further reading. build.py turns these into Preface.html,
Glossary_and_Index.html (the glossary) and Appendices.html. The index is built from indexdata.py. Constants are CODATA 2018 values, rounded."""

# ------------------------------------------------------------------ preface
PREFACE = [
 ("who", "Who this book is for", """
<p>This book teaches the quantum physics behind qubits, sensors and the materials they are made from. It starts from high-school math and physics and ends with the questions that engineers and materials scientists work on today. You can read it from the first chapter to the last, or follow one of the routes below.</p>
<p>The book has fourteen chapters in four parts. Part 1 draws a qubit as an arrow and needs only high-school math. Part 2 adds numbers, with trigonometry, vectors and complex numbers introduced where they are needed. Part 3 goes underneath the qubit to photons, matter waves, the wave function and the hydrogen atom, and uses calculus from chapter 8 on. Part 4 puts the earlier parts to work in quantum computing and quantum sensing, in the language of engineering.</p>
"""),
 ("routes", "Routes through the book", """
<p>Each route lists the chapters to read in order. Later chapters point back to earlier sections by number, so a reader who skips ahead can always find what is assumed.</p>
<div class="tblscroll"><table class="tbl routes">
<thead><tr><th>Route</th><th>Chapters</th><th>Math you need</th></tr></thead>
<tbody>
<tr><td>A first look, for high school or a general audience</td><td>1, 2, 3</td><td>Counting, percentages, and cosine if you know it</td></tr>
<tr><td>Qubits in a first-year college course</td><td>4, 5, 6, then 13</td><td>Trigonometry and vectors. Complex numbers are introduced in chapter 4</td></tr>
<tr><td>Quantum foundations for chemistry, physics and materials</td><td>4, 5, then 7 to 12</td><td>Calculus through integrals, from chapter 8 on</td></tr>
<tr><td>Quantum technology for engineers</td><td>4, 5, 13, 14, with 6 if time allows</td><td>Trigonometry, complex numbers and exponentials</td></tr>
<tr><td>The whole book</td><td>1 to 14</td><td>Grows from high-school math to calculus</td></tr>
</tbody>
</table></div>
<p>Chapters 1 to 3 and chapters 4 to 6 cover many of the same ideas at two levels. Chapter 4 starts afresh, so readers who begin there can follow the rest of the book.</p>
"""),
 ("anatomy", "How a chapter works", """
<p>Every chapter opens with a short story and the question that the chapter answers. Then it says what you will be able to do by the end and what you need to know first. Each section opens with its main message and then explains it. Most sections have a live figure marked <b>Try it</b>, computed in your browser, where you can change the numbers and watch what happens. Worked examples show each step of a calculation. Check-up questions give hints when an answer is wrong and keep your answers in your own browser. A one-sentence takeaway closes each section.</p>
<p>Along the way you will find real-world examples, analogies that say where they break, and notes from the history of physics. Every chapter also has an experiment to do at home or with friends, with everyday things such as a coin, a laser pointer, polarized sunglasses or a glass of water. Each chapter ends with problems and a glossary of the terms it defines.</p>
"""),
 ("key", "Colors and boxes", """
<p>Colors carry meaning in the figures. Wherever a figure shows the states 0 and 1, the same color marks the same state in every chapter. Where no qubit is shown, the colors only tell curves apart.</p>
<div class="key">
<div><span class="sw c0"></span><p><b>Teal</b> marks the state 0 and its probability.</p></div>
<div><span class="sw c1"></span><p><b>Amber</b> marks the state 1 and its probability.</p></div>
<div><span class="sw c2"></span><p><b>Violet</b> marks a phase or the direction of an axis.</p></div>
</div>
<p>The boxes in the text come in a few kinds, and each kind looks the same throughout the book.</p>
<div class="key">
<div><span class="sw core"></span><p><b>Blue panel.</b> A definition, or the takeaway of a section. These are the lines to remember.</p></div>
<div><span class="sw ex"></span><p><b>Blue rule.</b> A worked example with numbered steps and an answer.</p></div>
<div><span class="sw check"></span><p><b>Gray line.</b> A quick check to answer before you read on.</p></div>
<div><span class="sw try"></span><p><b>Framed panel.</b> A live figure, marked Try it.</p></div>
<div><span class="sw side"></span><p><b>Gray panel.</b> A refresher on math you may already know, an analogy, a real-world example, a note from history or an experiment for home. You can skip these at first and come back.</p></div>
</div>
"""),
 ("notation", "Numbers and notation", """
<p>Sections, worked examples, figures, display equations and problems are numbered by chapter. Section 8.3 is the third section of chapter 8, Example 8.5 its fifth worked example, Eq. (8.2) its second numbered equation and Problem 8.2 its second end-of-chapter problem. A ★ marks a problem that takes more steps.</p>
<p>Letters that stand for quantities are in italic, as in E = hf. Units, numbers, functions such as cos and the names of gates are upright. Angles are in degrees unless they are marked as radians. From chapter 4 on a qubit's state is written with a ket, |ψ⟩ = a|0⟩ + b|1⟩. Appendix A lists the symbols and constants, and notes the letters that stand for more than one thing.</p>
"""),
 ("back", "At the back of the book", """
<p>The <a href="Glossary_and_Index.html">glossary</a> collects every defined term in one alphabetical list, with its definition and a link to the section that introduces it. The <a href="Book_Index.html">index</a> also covers people, experiments and applications, and links each entry to the sections that treat it. The <a href="Appendices.html">appendices</a> hold the symbols and constants, a math toolkit with every rule the book uses, and suggestions for further reading. Instructors will find chapter summaries, teaching notes and worked solutions to all the problems in the <a href="Instructor_Guide.html">instructor guide</a>.</p>
"""),
]

# ------------------------------------------------------------------ glossary merges
# Terms that name one idea under several names. The merged entry replaces its members in the
# combined glossary, and each other name gets a "see" line.
MERGE = [
 dict(term="phase (of a qubit)", ids=["d-phase-arrow", "d-hidden", "d-azimuth", "d-relphase"],
      d="The angle φ of a qubit's arrow around the vertical axis of the Bloch sphere. It equals the angle between the arrows of the two amplitudes. A measurement of 0 or 1 cannot see it, but a turn followed by a measurement can. Chapter 1 calls it the hidden direction, and chapter 4 also calls it the azimuthal angle and the relative phase.",
      see=["hidden direction", "azimuthal angle φ", "relative phase"]),
 dict(term="amplitude (of a state)", ids=["d-amplitude", "d-score"],
      d="One of the numbers a and b in a|0⟩ + b|1⟩, or more generally the number attached to one possible outcome. Its squared magnitude is a probability, and amplitudes from different paths add, so they can cancel. Chapter 2 calls it the score.",
      see=["score"]),
 dict(term="Z gate", ids=["d-zgate", "d-phaseflip"],
      d="The gate that flips the sign of b, a|0⟩ + b|1⟩ → a|0⟩ − b|1⟩. It is a half turn about the z axis, also called the phase flip.",
      see=["phase flip"]),
]
# Terms whose chapter name is ambiguous once all chapters share one list.
RENAME = {"d-phase": "phase (of a complex number)"}
# Names that appear in the chapters without a glossary entry of their own.
SEE = {"stopwatch experiment": "Ramsey sequence", "shot noise": "standard quantum limit",
       "Bloch vector": "Bloch sphere", "dephasing": "pure dephasing time T<sub>φ</sub>"}
SEE_ALSO = {"coherence time": ["T<sub>2</sub>", "T<sub>2</sub>*"], "T<sub>2</sub>*": ["coherence time"],
            "superposition": ["superposition principle"], "superposition principle": ["superposition"],
            "wave number k": ["spectroscopic wavenumber 1/λ"], "spectroscopic wavenumber 1/λ": ["wave number k"]}

# ------------------------------------------------------------------ appendix A
SYMBOLS = [
 ("|0⟩, |1⟩", "the basis states, read 0 and read 1 for certain", "4"),
 ("|ψ⟩", "the state of a qubit", "4"),
 ("a, b", "the amplitudes of |0⟩ and |1⟩. In chapter 11, a is also a barrier's width", "4, 11"),
 ("P(0), P(1)", "the probabilities of reading 0 and 1", "4, 6, 13"),
 ("θ", "the polar angle on the Bloch sphere, called the tilt in chapter 1. In chapters 7 and 9 it is a diffraction angle", "4, 6, 7, 9, 13"),
 ("φ", "the phase of a qubit, its angle around the vertical axis, called the hidden direction in chapter 1. Also a phase difference between two waves", "4, 5, 13"),
 ("α", "the angle between a polarizer's axis and the field. In chapter 13 it is the angle of one Grover step", "4, 13"),
 ("I, I<sub>0</sub>", "the intensity of light after and before a polarizer. In chapter 11, I is the tunneling current", "4, 11"),
 ("E", "the size of the electric field in chapter 4. From chapter 7 on, an energy", "4, 7"),
 ("X, Z, H, S, T", "the bit flip, the phase flip, the Hadamard gate, and quarter and eighth turns about the z axis", "5, 13"),
 ("n", "a number of bits or qubits. In chapters 10 to 12 a quantum number", "1, 6, 10, 12"),
 ("k", "the number of positions on a dial in chapter 6. From chapter 8 on, the wave number. In ke<sup>2</sup>, Coulomb's constant", "6, 8, 12"),
 ("d", "the spacing of slits or of rows of atoms in chapter 7, and the gap under an STM tip in chapter 11", "7, 11"),
 ("N", "a number of trials, copies or probes", "4, 6, 13"),
 ("δ", "the smallest angle a reader can tell apart on a dial", "6"),
 ("λ, f, c", "wavelength, frequency, and the speed of light", "5, 7"),
 ("h, ħ", "Planck's constant and h/2π", "7, 8"),
 ("p", "momentum", "7"),
 ("W", "the work function of a metal", "7"),
 ("KE", "kinetic energy", "7"),
 ("ψ(x)", "the wave function", "8"),
 ("⟨x⟩", "the average of many position measurements", "8"),
 ("Δx, Δp", "the spreads of position and momentum", "8, 9"),
 ("A(k)", "the amount of each wave number in a packet", "9"),
 ("V(x), V<sub>0</sub>", "potential energy, and the height of a wall or barrier. In chapter 7, V is an accelerating voltage", "7, 10, 11"),
 ("E<sub>n</sub>", "the energy of level n", "10, 12"),
 ("L", "the length of a box. In chapter 7, the distance to a screen", "7, 10"),
 ("κ", "the decay constant of ψ inside a wall or barrier", "11"),
 ("T", "the probability of tunneling through a barrier", "11"),
 ("k<sub>s</sub>, μ", "a spring constant and a reduced mass", "11"),
 ("a<sub>0</sub>", "the Bohr radius", "12"),
 ("n, l, m<sub>l</sub>", "the quantum numbers of hydrogen", "12"),
 ("γ", "the rate at which a field turns a qubit's phase, per unit field", "13"),
 ("B, τ", "a magnetic field and a waiting time", "13, 14"),
 ("T<sub>1</sub>, T<sub>2</sub>, T<sub>2</sub>*, T<sub>φ</sub>", "the relaxation time, the phase-loss times with and without an echo, and the pure dephasing time", "13, 14"),
 ("σ, τ<sub>c</sub>", "the width of a qubit's rate wobble and the memory time of the noise", "14"),
]
CONSTANTS = [
 ("speed of light", "c", "2.998 × 10<sup>8</sup> m/s", "exact, 299,792,458 m/s"),
 ("Planck's constant", "h", "6.626 × 10<sup>−34</sup> J·s = 4.136 × 10<sup>−15</sup> eV·s", "exact in SI"),
 ("reduced Planck's constant", "ħ = h/2π", "1.055 × 10<sup>−34</sup> J·s = 6.582 × 10<sup>−16</sup> eV·s", ""),
 ("elementary charge", "e", "1.602 × 10<sup>−19</sup> C", "exact in SI"),
 ("electron volt", "eV", "1.602 × 10<sup>−19</sup> J", ""),
 ("Boltzmann's constant", "k<sub>B</sub>", "1.381 × 10<sup>−23</sup> J/K", "exact in SI"),
 ("electron mass", "m<sub>e</sub>", "9.109 × 10<sup>−31</sup> kg", ""),
 ("proton mass", "m<sub>p</sub>", "1.673 × 10<sup>−27</sup> kg", ""),
 ("neutron mass", "m<sub>n</sub>", "1.675 × 10<sup>−27</sup> kg", ""),
 ("atomic mass unit", "u", "1.661 × 10<sup>−27</sup> kg", ""),
]
SHORTCUTS = [
 ("hc", "1240 eV·nm", "photon energy in eV is 1240 divided by the wavelength in nm", "7, 10, 12"),
 ("k<sub>B</sub>T at 300 K", "0.0259 eV", "thermal energy at room temperature", "13"),
 ("ke<sup>2</sup>", "1.440 eV·nm", "Coulomb energy of two elementary charges 1 nm apart", "12"),
 ("ħ<sup>2</sup>/m<sub>e</sub>", "0.0762 eV·nm<sup>2</sup>", "sets the kinetic energy of a confined electron", "12"),
 ("electron wavelength", "1.226 nm/√V", "after acceleration from rest through V volts", "7"),
 ("electron in a 1 nm box", "E<sub>1</sub> = 0.376 eV", "scales as n<sup>2</sup>/L<sup>2</sup>", "10"),
 ("electron decay constant", "κ = 5.12 nm<sup>−1</sup> × √(V<sub>0</sub> − E in eV)", "inside a wall or barrier", "11"),
 ("Bohr radius", "a<sub>0</sub> = 0.0529 nm", "size of hydrogen's ground state", "12"),
 ("hydrogen energies", "E<sub>n</sub> = −13.6 eV/n<sup>2</sup>", "Rydberg constant R = 1.097 × 10<sup>7</sup> m<sup>−1</sup>", "12"),
 ("electron spin", "γ/2π = 28.0 GHz/T", "turns per second per tesla", "3, 13, 14"),
 ("proton spin", "γ/2π = 42.58 MHz/T", "turns per second per tesla, used in MRI", "3"),
]

# ------------------------------------------------------------------ appendix B
MATH = [
 ("b1", "Powers, scientific notation and logarithms", "1, 4, 6, 13", """
<p>Each bit you add doubles the number of patterns, so n bits give 2<sup>n</sup>. It helps to remember that 2<sup>10</sup> = 1024, about a thousand, so 2<sup>20</sup> is about a million and 2<sup>30</sup> about a billion.</p>
<p>Very large and very small numbers are written in scientific notation, 6.626 × 10<sup>−34</sup>. Multiplying adds the powers of ten, and dividing subtracts them.</p>
<p>The logarithm undoes a power. log<sub>2</sub>x asks how many times 2 must be multiplied to give x, so log<sub>2</sub>1024 = 10. A calculator gives it as log<sub>2</sub>x = ln x / ln 2.</p>
<div class="eq">2<sup>a</sup> × 2<sup>b</sup> = 2<sup>a+b</sup><br>log<sub>2</sub>(2<sup>n</sup>) = n<br>log<sub>2</sub>(xy) = log<sub>2</sub>x + log<sub>2</sub>y</div>
"""),
 ("b2", "Trigonometry", "1, 3, 4, 5, 6, 7, 9, 13", """
<p>In a right triangle with an angle θ, cos θ is the adjacent side divided by the hypotenuse and sin θ the opposite side divided by the hypotenuse. On a circle of radius 1, the point at angle θ has coordinates (cos θ, sin θ).</p>
<table class="tbl"><thead><tr><th>θ</th><th>0°</th><th>30°</th><th>45°</th><th>60°</th><th>90°</th><th>180°</th></tr></thead>
<tbody><tr><td>cos θ</td><td>1</td><td>0.866</td><td>0.707</td><td>0.5</td><td>0</td><td>−1</td></tr>
<tr><td>sin θ</td><td>0</td><td>0.5</td><td>0.707</td><td>0.866</td><td>1</td><td>0</td></tr></tbody></table>
<div class="eq">cos<sup>2</sup>θ + sin<sup>2</sup>θ = 1<br>cos<sup>2</sup>(θ/2) = (1 + cos θ)/2<br>sin<sup>2</sup>(θ/2) = (1 − cos θ)/2</div>
<p>The two half-angle rules are why chapter 1's height rule, (1 + cos θ)/2, and the cos<sup>2</sup>(θ/2) of Eq. (6.1) give the same probability. Angles can also be measured in radians, with 180° = π rad, so 1 rad = 57.3°. For small angles in radians, sin θ ≈ θ.</p>
"""),
 ("b3", "Vectors and components", "4, 5, 13", """
<p>A vector has a size and a direction and is drawn as an arrow. Its component along a direction is its length times the cosine of the angle between the arrow and that direction. A vector of length E at an angle α from the x axis has components E cos α along x and E sin α along y, and their squares add to E<sup>2</sup>.</p>
<p>The dot product combines two vectors into a number, where β is the angle between them. It is zero for perpendicular vectors, which is why the part of the field across a polarizer's axis contributes nothing along it.</p>
<div class="eq">u · v = |u| |v| cos β<br>u · v = u<sub>x</sub>v<sub>x</sub> + u<sub>y</sub>v<sub>y</sub> + u<sub>z</sub>v<sub>z</sub></div>
"""),
 ("b4", "Complex numbers", "4, 5, 8, 10, 13", """
<p>A complex number z = x + iy has a real part x and an imaginary part y, with i<sup>2</sup> = −1. It is drawn as an arrow in a plane. Its length is the magnitude |z| = √(x<sup>2</sup> + y<sup>2</sup>), and its angle from the positive real axis is the phase φ.</p>
<div class="eq">e<sup>iφ</sup> = cos φ + i sin φ<br>z = |z| e<sup>iφ</sup><br>z* = x − iy<br>z*z = |z|<sup>2</sup></div>
<p>Euler's formula, the first rule above, is derived in section 8.4. Multiplying two complex numbers multiplies their magnitudes and adds their phases, so multiplying by e<sup>iφ</sup> turns an arrow by φ without changing its length. That is what a phase gate does to an amplitude.</p>
"""),
 ("b5", "Probability and statistics", "1, 3, 4, 6, 8, 13, 14", """
<p>The probability of an outcome is the fraction of trials that give it when the number of trials is very large. In N trials an outcome of probability p is expected about Np times, with a spread of √(Np(1 − p)). The measured fraction therefore has an error of about √(p(1 − p)/N), which is never more than 1/(2√N).</p>
<div class="eq">expected count = Np<br>spread = √(Np(1 − p))<br>⟨x⟩ = Σ x P(x)<br>Δx = √(⟨x<sup>2</sup>⟩ − ⟨x⟩<sup>2</sup>)</div>
<p>Four times the trials halve the error. This square-root rule appears in chapters 3, 4, 6 and 13.</p>
"""),
 ("b6", "Exponentials and the bell curve", "9, 11, 13, 14", """
<p>The number e = 2.718 is the base of natural growth and decay. A quantity that decays as e<sup>−t/T</sup> falls to 1/e = 0.37 of its start after a time T, and to half after 0.69T, since ln 2 = 0.693. The natural logarithm ln undoes e, so ln(e<sup>x</sup>) = x.</p>
<div class="eq">e<sup>a</sup> e<sup>b</sup> = e<sup>a+b</sup><br>bell curve ∝ e<sup>−u<sup>2</sup>/(2σ<sup>2</sup>)</sup></div>
<p>The bell curve has standard deviation σ, and about 68 percent of it lies within one σ of its center. Tunneling probabilities, phase decay and wave packets in chapters 9, 11 and 14 all use these two shapes.</p>
"""),
 ("b7", "Derivatives", "8, 10, 11", """
<p>The derivative ψ′(x) is the slope of ψ, and the second derivative ψ″(x) is how fast the slope changes, its curvature. The Schrödinger equation reads kinetic energy from the curvature of ψ.</p>
<div class="eq">d/dx e<sup>ikx</sup> = ik e<sup>ikx</sup><br>d<sup>2</sup>/dx<sup>2</sup> sin(kx) = −k<sup>2</sup> sin(kx)<br>d<sup>2</sup>/dx<sup>2</sup> e<sup>−κx</sup> = κ<sup>2</sup> e<sup>−κx</sup></div>
<p>The sign of the second derivative compared with ψ itself tells you whether ψ wiggles, where the energy is above the potential, or grows and decays, where it is below.</p>
"""),
 ("b8", "Integrals", "8, 9, 12", """
<p>An integral adds up a quantity over a range and is the area under its curve. A probability over a region is the integral of |ψ|<sup>2</sup> over that region, and normalization asks for a total of 1.</p>
<div class="eq">∫ x<sup>n</sup> dx = x<sup>n+1</sup>/(n + 1)<br>∫<sub>0</sub><sup>∞</sup> e<sup>−ax</sup> dx = 1/a<br>∫<sub>0</sub><sup>∞</sup> x<sup>n</sup> e<sup>−x</sup> dx = n!<br>∫<sub>−∞</sub><sup>∞</sup> e<sup>−x<sup>2</sup>/(2σ<sup>2</sup>)</sup> dx = σ√(2π)</div>
<p>Chapter 8 uses the second result for an electron held by a single point, and chapter 12 uses the third for the ground state of hydrogen. Integrals of sin<sup>2</sup> follow from sin<sup>2</sup>x = (1 − cos 2x)/2.</p>
"""),
]

# ------------------------------------------------------------------ appendix C
READING = [
 ("First reading", [
  ("Chris Bernhardt, <i>Quantum Computing for Everyone</i> (MIT Press, 2019).", "Qubits, gates and algorithms with no more than high-school math. Goes with part 1."),
  ("Daniel F. Styer, <i>The Strange World of Quantum Mechanics</i> (Cambridge University Press, 2000).", "A short book on what quantum mechanics says, written for readers who are not physicists."),
 ]),
 ("Qubits and quantum information", [
  ("N. David Mermin, <i>Quantum Computer Science: An Introduction</i> (Cambridge University Press, 2007).", "A compact course that assumes only linear algebra. Goes with chapters 5 and 13."),
  ("Benjamin Schumacher and Michael D. Westmoreland, <i>Quantum Processes, Systems, and Information</i> (Cambridge University Press, 2010).", "A first course in quantum mechanics that starts from qubits."),
  ("Michael A. Nielsen and Isaac L. Chuang, <i>Quantum Computation and Quantum Information</i>, 10th anniversary edition (Cambridge University Press, 2010).", "The standard graduate reference."),
 ]),
 ("Quantum mechanics", [
  ("David H. McIntyre, <i>Quantum Mechanics: A Paradigms Approach</i> (Pearson, 2012).", "An undergraduate text that starts with spin, as this book starts with qubits."),
  ("David J. Griffiths and Darrell F. Schroeter, <i>Introduction to Quantum Mechanics</i>, 3rd edition (Cambridge University Press, 2018).", "The usual next step after part 3, starting from the wave function."),
  ("Richard P. Feynman, Robert B. Leighton and Matthew Sands, <i>The Feynman Lectures on Physics</i>, Volume III (Addison-Wesley, 1965). Free online at <a href=\"https://www.feynmanlectures.caltech.edu/\">feynmanlectures.caltech.edu</a>.", "Feynman's own route into quantum mechanics, through amplitudes and two-state systems."),
 ]),
 ("Quantum technology", [
  ("Christian L. Degen, Friedemann Reinhard and Paola Cappellaro, \"Quantum sensing\", <i>Reviews of Modern Physics</i> 89, 035002 (2017).", "A review of everything in chapter 13's sensing sections, at research level."),
  ("Philip Krantz and coauthors, \"A quantum engineer's guide to superconducting qubits\", <i>Applied Physics Reviews</i> 6, 021318 (2019).", "How superconducting qubits are built, controlled and protected from noise. Goes with chapter 14."),
  ("Charles P. Slichter, <i>Principles of Magnetic Resonance</i>, 3rd edition (Springer, 1990).", "The classic treatment of spins, relaxation and echoes behind chapters 3 and 14."),
 ]),
 ("Where the opening stories come from", [
  ("Robert P. Crease, \"Return to Helgoland\", <i>Physics World</i> (December 2024), and Ryan Dahn, \"What happened on Helgoland?\", American Institute of Physics (2025).", "The contents page. The second article explains why historians doubt parts of the story. The color print is in the Library of Congress, digital ID ppmsca.00578."),
  ("\"The French connection\", <i>Distillations</i>, <a href=\"https://www.sciencehistory.org/stories/magazine/the-french-connection/\">Science History Institute</a>.", "Chapter 1, the woven portrait. The pictures are from the Library of Congress (LCCN 2002737214) and the Science Museum Group (1995-0796)."),
  ("A. A. Lovelace, Notes to her translation of L. F. Menabrea, \"Sketch of the Analytical Engine\", <i>Scientific Memoirs</i> 3, 666 (1843).", "Chapter 1, Ada Lovelace on the loom."),
  ("\"This month in physics history\", <a href=\"https://www.aps.org/apsnews/2016/07/fresnel-wave-theory-light\">APS News</a> (July 2016).", "Chapter 2, Fresnel and the bright spot."),
  ("\"English attack on the longitude problem\", <a href=\"https://mathshistory.st-andrews.ac.uk/HistTopics/Longitude2/\">MacTutor History of Mathematics Archive</a>, University of St Andrews.", "Chapter 3."),
  ("Greg Gbur, \"Quinine, dog pee, and… optics? (1852)\", <a href=\"https://skullsinthestars.com/2025/02/26/quinine-dog-pee-and-optics-1852/\">Skulls in the Stars</a> (2025).", "Chapter 4. Herapath's own paper does not mention the dog, which comes from Edwin Land's account."),
  ("A. C. Elitzur and L. Vaidman, \"Quantum mechanical interaction-free measurements\", <i>Foundations of Physics</i> 23, 987 (1993), and P. Kwiat and coauthors, \"Interaction-free measurement\", <i>Physical Review Letters</i> 74, 4763 (1995).", "Chapter 5, the bomb test and the first experiment."),
  ("Martin Gardner, \"The amazing code\", in <i>aha! Gotcha</i> (W. H. Freeman, 1982).", "Chapter 6."),
  ("\"The discovery of the electron\", <a href=\"https://history.aip.org/exhibits/electron/jjgpta.htm\">American Institute of Physics</a>.", "Chapter 7, the two Thomsons."),
  ("M. F. Crommie, C. P. Lutz and D. M. Eigler, \"Confinement of electrons to quantum corrals on a metal surface\", <i>Science</i> 262, 218 (1993).", "Chapter 8."),
  ("David C. Cassidy, \"The sad story of Heisenberg's doctoral oral exam\", <a href=\"https://history.aip.org/exhibits/heisenberg/sad-story.html\">American Institute of Physics</a>.", "Chapter 9."),
  ("Felix Bloch, \"Heisenberg and the early days of quantum mechanics\", <i>Physics Today</i> 29(12), 23 (1976).", "Chapter 10, as Bloch remembered it."),
  ("\"Chip hall of fame: Toshiba NAND flash memory\", <a href=\"https://spectrum.ieee.org/chip-hall-of-fame-toshiba-nand-flash-memory\">IEEE Spectrum</a>, and David Laws, \"Pioneers of semiconductor non-volatile memory\", <a href=\"https://computerhistory.org/blog/pioneers-of-semiconductor-non-volatile-memory-nvm-the-first-four-decades/\">Computer History Museum</a> (2020).", "Chapter 11. The second one has the cheesecake."),
  ("\"Cecilia Payne-Gaposchkin: the woman who found hydrogen in the stars\", <a href=\"https://physicsworld.com/a/cecilia-payne-gaposchkin-the-woman-who-found-hydrogen-in-the-stars/\"><i>Physics World</i></a>.", "Chapter 12."),
  ("J. M. Martinis, M. H. Devoret and J. Clarke, \"Energy-level quantization in the zero-voltage state of a current-biased Josephson junction\", <i>Physical Review Letters</i> 55, 1543 (1985).", "Chapter 13."),
  ("Steve Myers, \"The greatest lepton collider\", <a href=\"https://cerncourier.com/a/the-greatest-lepton-collider/\"><i>CERN Courier</i></a> (2019).", "Chapter 14."),
 ]),
 ("More about scientists whose work is often left out", [
  ("Emily Conover, \"In her short life, mathematician Emmy Noether changed the face of physics\", <a href=\"https://www.sciencenews.org/article/emmy-noether-theorem-legacy-physics-math\"><i>Science News</i></a> (2018).", "Chapter 10."),
  ("Ronald E. Mickens, \"The life and work of Elmer Samuel Imes\", <a href=\"https://physicstoday.aip.org/features/the-life-and-work-of-elmer-samuel-imes\"><i>Physics Today</i></a> (2018).", "Chapter 11."),
  ("\"George Carruthers' ultraviolet telescope lands on the Moon\", <a href=\"https://www.aps.org/apsnews/2024/03/1972-carruthers-ultraviolet-telescope-moon\">APS News</a> (2024).", "Chapter 12."),
  ("Yu Shi, \"Chien-Shiung Wu as the experimental pioneer in quantum entanglement\", <a href=\"https://arxiv.org/abs/2502.06458\">arXiv:2502.06458</a> (2025).", "Chapter 13."),
  ("Robert P. Crease and Gino Elia, \"When Bose wrote to Einstein\", <a href=\"https://physicsworld.com/a/when-bose-wrote-to-einstein-the-power-of-diverse-thinking/\"><i>Physics World</i></a> (2024).", "Chapter 7."),
  ("\"Katharine Burr Blodgett and nonreflecting glass\", <a href=\"https://www.aps.org/apsnews/2007/03/this-month-in-physics-history\">APS News</a> (March 2007).", "Chapter 5."),
  ("\"Dorothy Hodgkin\", <a href=\"https://nobelprize.org/womenwhochangedscience/stories/dorothy-hodgkin\">Women who changed science</a>, Nobel Prize.", "Chapter 8."),
  ("\"Gladys West, the hidden figure of GPS\", <a href=\"https://spectrum.ieee.org/gladys-west-hidden-figure-gps\">IEEE Spectrum</a> (2024).", "Chapter 3."),
 ]),
 ("Original papers met in the book", [
  ("C. Davisson and L. H. Germer, \"Diffraction of electrons by a crystal of nickel\", <i>Physical Review</i> 30, 705 (1927).", "Chapter 7."),
  ("E. L. Hahn, \"Spin echoes\", <i>Physical Review</i> 80, 580 (1950).", "Chapter 14."),
  ("N. F. Ramsey, \"A molecular beam resonance method with separated oscillating fields\", <i>Physical Review</i> 78, 695 (1950).", "Chapters 3 and 13."),
  ("E. S. Imes, \"Measurements on the near infra-red absorption of some diatomic gases\", <i>Astrophysical Journal</i> 50, 251 (1919).", "Chapter 11."),
  ("C. S. Wu and I. Shaknov, \"The angular correlation of scattered annihilation radiation\", <i>Physical Review</i> 77, 136 (1950).", "Chapter 13."),
  ("R. Landauer, \"Irreversibility and heat generation in the computing process\", <i>IBM Journal of Research and Development</i> 5, 183 (1961).", "Chapter 13."),
  ("A. S. Holevo, \"Bounds for the quantity of information transmitted by a quantum communication channel\", <i>Problems of Information Transmission</i> 9, 177 (1973).", "Chapter 6."),
  ("G. Binnig, H. Rohrer, Ch. Gerber and E. Weibel, \"Surface studies by scanning tunneling microscopy\", <i>Physical Review Letters</i> 49, 57 (1982).", "Chapter 11."),
  ("P. Grangier, G. Roger and A. Aspect, \"Experimental evidence for a photon anticorrelation effect on a beam splitter\", <i>Europhysics Letters</i> 1, 173 (1986).", "Chapter 5."),
  ("A. Tonomura, J. Endo, T. Matsuda, T. Kawasaki and H. Ezawa, \"Demonstration of single-electron buildup of an interference pattern\", <i>American Journal of Physics</i> 57, 117 (1989).", "Chapter 7."),
  ("C. H. Bennett and S. J. Wiesner, \"Communication via one- and two-particle operators on Einstein-Podolsky-Rosen states\", <i>Physical Review Letters</i> 69, 2881 (1992).", "Chapter 6."),
  ("L. K. Grover, \"Quantum mechanics helps in searching for a needle in a haystack\", <i>Physical Review Letters</i> 79, 325 (1997).", "Chapters 2 and 13."),
  ("R. Bach, D. Pope, S.-H. Liou and H. Batelaan, \"Controlled double-slit electron diffraction\", <i>New Journal of Physics</i> 15, 033018 (2013).", "Chapter 7."),
 ]),
]

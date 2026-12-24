"""Assemble all fourteen chapters from a body file, the SVG figures, a chapter script and a glossary.
Usage: python3 build.py [repo|artifact] [map-json]
  repo      writes the chapters with plain relative links (into ../docs in the repo, site/ in a scratch folder)
  artifact  writes art/*.html whose menu links point at the live site, or at the URLs in map-json
"""
import hashlib, json, re, sys, html
import figs, figs_qf, figs_phone, story_pics
from problems import PROBLEMS
import guide_notes
import backmatter
import mathit
import indexdata

import os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
MODE = sys.argv[1] if len(sys.argv) > 1 else "repo"
MAP = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
# in the repo (Quantum/build/) the pages go straight into ../docs; in a scratch folder, into site/
_docs = os.path.join(HERE, "..", "docs")
OUT = (_docs if os.path.isdir(_docs) else os.path.join(HERE, "site")) if MODE == "repo" else os.path.join(HERE, "art")

GLOSS = {
 # page 1
 "d-state": (None, "The condition a system is in at a given moment."),
 "d-bit": (None, "A system with exactly two states that can be told apart reliably, labeled 0 and 1."),
 "d-register": (None, "A row of bits, or of qubits, used together."),
 "d-trial": (None, "One run of an experiment."),
 "d-outcome": (None, "The result of one trial."),
 "d-random": (None, "Unpredictable in a single trial, but with a regular pattern over many trials."),
 "d-probability": (None, "The fraction of trials that give an outcome when the number of trials is very large. A number from 0 to 1."),
 "d-expected": (None, "The number of times an outcome is expected in N trials, N × p."),
 "d-spread": ("spread (standard deviation)", "The typical distance between a real count and the expected count. For counts it is √(N p (1 − p))."),
 "d-wave": (None, "A pattern that repeats in space and time while it travels."),
 "d-field": (None, "An arrow at each point in space that says how a charge there would be pushed. In light it swings back and forth across the beam."),
 "d-polarization": (None, "The direction along which the electric field of light swings."),
 "d-polarizer": (None, "A filter that passes only the part of the electric field along its transmission axis."),
 "d-axis": (None, "The direction a polarizer lets through."),
 "d-vector": (None, "A quantity with a size and a direction, drawn as an arrow."),
 "d-component": (None, "The part of a vector along a chosen direction. Its length times the cosine of the angle to that direction."),
 "d-intensity": (None, "The energy light delivers per second per unit area. It is proportional to the square of the field's amplitude."),
 "d-amplitude-wave": ("amplitude (of a wave)", "The largest swing of a wave."),
 "d-photon": (None, "An indivisible lump of light energy."),
 "d-detector": (None, "A device that clicks when a photon reaches it."),
 "d-measurement": (None, "Asking a system a question that has a fixed set of possible outcomes. For a qubit there are two."),
 "d-qubit": (None, "A quantum system that gives one of exactly two outcomes, 0 or 1, when measured."),
 "d-ket": (None, "The symbol | ⟩ used to write a state, as in |0⟩ or |ψ⟩."),
 "d-basis": ("basis states", "The two states |0⟩ and |1⟩ from which every other qubit state is built."),
 "d-statevector": ("state vector", "The arrow that describes a qubit, a|0⟩ + b|1⟩."),
 "d-amplitude": ("amplitude (of a state)", "One of the numbers a and b in a|0⟩ + b|1⟩. Its squared magnitude is a probability."),
 "d-superposition": (None, "A state with both amplitudes different from zero. It is one definite state, between |0⟩ and |1⟩."),
 "d-normalized": (None, "Having total probability 1, so |a|² + |b|² = 1."),
 "d-collapse": (None, "The change of a state into the outcome just measured."),
 "d-mbasis": (None, "The pair of perpendicular directions a measurement asks about, such as |0⟩ and |1⟩, or |+⟩ and |−⟩."),
 "d-complex": ("complex number", "A number x + iy, where i² = −1. It is drawn as an arrow in a plane."),
 "d-magnitude": (None, "The length of a complex number's arrow, |z| = √(x² + y²)."),
 "d-phase": ("phase", "The angle of a complex number's arrow, measured from the positive real axis."),
 "d-globalphase": ("global phase", "A phase factor that multiplies the whole state. It changes no probability and has no physical meaning."),
 "d-relphase": (None, "The angle between the arrows of the two amplitudes. It changes the results of some measurements."),
 "d-polarangle": ("polar angle θ", "The angle on the Bloch sphere measured down from the north pole."),
 "d-azimuth": ("azimuthal angle φ", "The angle on the Bloch sphere measured around the vertical axis."),
 "d-bloch": ("Bloch sphere", "A sphere on which every qubit state is one point, set by the angles θ and φ."),
 # page 2
 "d-gate": ("gate", "A deliberate change to the state of a qubit. It turns the qubit's arrow on the sphere and keeps the total probability at 1."),
 "d-waveplate": (None, "A thin crystal plate that delays the part of the field across its axis relative to the part along it. It absorbs nothing."),
 "d-plateaxis": (None, "The direction in a wave plate along which the field passes unchanged."),
 "d-hwp": (None, "A wave plate that delays the part across its axis by half a cycle. It mirrors the polarization across its axis."),
 "d-qwp": (None, "A wave plate that delays the part across its axis by a quarter of a cycle, a phase of 90°."),
 "d-zgate": ("Z gate", "The gate that flips the sign of b, a|0⟩ + b|1⟩ → a|0⟩ − b|1⟩. A half turn about the z axis."),
 "d-sgate": ("S gate", "The gate that multiplies b by i. A quarter turn about the z axis."),
 "d-recipe": (None, "The rule that gives a gate's new amplitudes a′ and b′ from the old ones."),
 "d-halfturn": (None, "A rotation by 180° about an axis through the center of the Bloch sphere."),
 "d-xgate": ("bit flip (X gate)", "The gate that swaps the amplitudes of |0⟩ and |1⟩. A half turn about the x axis."),
 "d-phaseflip": (None, "Another name for the Z gate."),
 "d-hadamard": ("Hadamard gate (H)", "The gate a′ = (a + b)/√2, b′ = (a − b)/√2. It takes |0⟩ to |+⟩ and |1⟩ to |−⟩."),
 "d-matrix": (None, "A square table of numbers used as shorthand for a gate's recipe."),
 "d-interference": (None, "Adding amplitudes, or waves, that can have different signs or phases, so that they can reinforce or cancel."),
 "d-constructive": (None, "Interference in which the contributions add up to something bigger."),
 "d-destructive": (None, "Interference in which the contributions cancel."),
 "d-phasediff": (None, "How far one wave lags behind another, measured as an angle. One full cycle is 360°."),
 "d-wavelength": ("wavelength λ", "The distance over which a wave repeats, one full cycle."),
 "d-bs": (None, "A coated glass plate that reflects half of the light and lets half through."),
 "d-interferometer": (None, "A device that splits light into two paths and brings them back together."),
 "d-mz": (None, "An interferometer with two beam splitters and two mirrors, so the two paths form a rectangle."),
 # foundations, page 1
 "d-frequency": (None, "How many cycles of a wave pass a fixed point each second, measured in hertz (Hz)."),
 "d-photoelectric": ("photoelectric effect", "Light knocking electrons out of a metal surface."),
 "d-stopping": (None, "The voltage that just stops the fastest electrons freed by light. In volts it equals their energy in eV."),
 "d-ev": (None, "The energy an electron gains or loses crossing 1 volt, 1 eV = 1.602 × 10<sup>−19</sup> J."),
 "d-threshold": (None, "The lowest light frequency that frees electrons from a metal, f₀ = W/h."),
 "d-planck": (None, "The constant h = 6.626 × 10<sup>−34</sup> J·s that links a photon's energy to its frequency, E = hf."),
 "d-workfunction": (None, "The least energy needed to free an electron from a metal surface, written W."),
 "d-momentum": (None, "Mass times velocity, p = mv. For light, p = E/c = h/λ."),
 "d-debroglie": ("de Broglie wavelength", "The wavelength of a moving particle, λ = h/p."),
 "d-matterwave": (None, "The wave that goes with a moving particle, with wavelength h/p."),
 "d-kinetic": (None, "The energy of motion, ½mv², which also equals p²/(2m)."),
 "d-diffraction": (None, "The spreading of a wave when it meets an obstacle or opening about as large as its wavelength."),
 "d-crystal": (None, "A solid whose atoms sit in a regular, repeating pattern."),
 "d-fringe": ("fringe", "One of the bright or dark bands in an interference pattern."),
 "d-whichpath": (None, "Knowledge of which path a particle took. Having it destroys the interference between the paths."),
 "d-duality": (None, "The fact that light and matter are detected as particles but distributed as waves."),
 # foundations, page 2
 "d-wavefunction": (None, "The function ψ(x) that gives a particle's amplitude at each position x."),
 "d-density": (None, "Probability per unit length. |ψ(x)|² dx is the probability of finding the particle between x and x + dx."),
 "d-born": (None, "The rule that |ψ(x)|² is the probability density for finding the particle at x."),
 "d-normalization": (None, "Choosing the constant in ψ so that the total probability, ∫ |ψ|² dx, is 1."),
 "d-expectation": (None, "The average of many measurements of a quantity on the same state, such as ⟨x⟩ = ∫ x |ψ|² dx."),
 "d-uncertainty": ("uncertainty Δx", "The spread of many position measurements, Δx = √(⟨x²⟩ − ⟨x⟩²)."),
 "d-conjugate": (None, "The complex number with i replaced by −i, written z*. Then z*z = |z|²."),
 "d-planewave": (None, "The wave function A e<sup>ikx</sup>, with definite momentum ħk and the same density everywhere."),
 "d-wavenumber": ("wave number k", "How fast a wave's phase turns along x, in radians per length. k = 2π/λ."),
 "d-hbar": ("h-bar ħ", "Planck's constant divided by 2π, ħ = 1.055 × 10<sup>−34</sup> J·s."),
 "d-superposition-wf": ("superposition principle", "The sum of two possible wave functions is also a possible wave function."),
 # foundations, page 3
 "d-packet": (None, "A wave function that is large in one region and small elsewhere, built from plane waves with nearby wave numbers."),
 "d-spectrum": (None, "The amplitude A(k) of each wave number in a packet. |A(k)|² is the probability density for the momentum ħk."),
 "d-fourier": (None, "The rule that builds ψ(x) from A(k) by adding plane waves, ψ(x) = (1/√(2π)) ∫ A(k) e<sup>ikx</sup> dk."),
 "d-gaussian": (None, "The bell-shaped curve e<sup>−u²/(2σ²)</sup> with standard deviation σ."),
 "d-heisenberg": ("Heisenberg uncertainty principle", "No wave function has both a small position spread and a small momentum spread, Δx Δp ≥ ħ/2."),
 "d-groupvelocity": (None, "The speed at which a wave packet as a whole moves, ħk₀/m for a free particle."),
 # foundations, page 4
 "d-pbs": (None, "A glass cube that sends horizontally polarized light straight through and vertically polarized light out to the side."),
 "d-probamp": (None, "A contribution to the amplitude for an outcome. Contributions are added, and the square of the total gives the probability."),
 "d-partial": ("partial derivative ∂/∂t", "The rate of change with one variable, such as t, while the others, such as x, are held fixed."),
 "d-curvature": (None, "How sharply a curve bends, measured by its second derivative."),
 "d-potential": (None, "The energy a particle has from where it is, written V(x)."),
 "d-schrodinger": ("Schrödinger equation", "−(ħ²/2m) ψ″ + V ψ = E ψ, kinetic plus potential energy equals total energy, written for a wave function."),
 "d-eigenstate": ("energy eigenstate", "A wave function with one definite energy. Its density does not change in time, so it is also called a stationary state."),
 "d-forbidden": (None, "A region where the potential energy is larger than the total energy, so a classical particle could not be there."),
 "d-box": (None, "A particle free to move between two walls it cannot pass, the simplest model of confinement."),
 "d-boundary": (None, "Conditions a wave function must meet at the edges of a region, such as ψ = 0 at a hard wall."),
 "d-quantumnumber": (None, "A whole number, such as n, that labels the allowed states."),
 "d-quantized": (None, "Coming only in separate, allowed values instead of any value."),
 "d-ground": ("ground state", "The lowest-energy state of a system."),
 "d-semiconductor": (None, "A solid with an energy gap that electrons must jump to conduct, such as silicon or CdSe."),
 "d-bandgap": (None, "The least energy an electron in a semiconductor needs to jump into a state where it can move freely."),
 "d-hole": (None, "The vacancy an electron leaves behind, which moves through a crystal like a positive particle."),
 "d-quantumdot": (None, "A semiconductor crystal a few nanometers across, whose light color is set by its size."),
 "d-effmass": (None, "The mass an electron or hole appears to have when it moves inside a crystal."),
 "d-phasegate": (None, "A gate that turns the state around the vertical axis of the Bloch sphere by an angle φ, multiplying b by e<sup>iφ</sup>."),
 # foundations, page 5
 "d-finitewell": (None, "A well whose walls have a finite height V₀, so the wave function leaks into them."),
 "d-bound": (None, "A state of a particle trapped in a well, with an energy below the top of the walls."),
 "d-decay": ("decay constant κ", "How fast ψ dies off where E &lt; V, κ = √(2m(V − E))/ħ."),
 "d-penetration": (None, "The distance 1/κ over which ψ falls to 1/e of its value at the edge of a forbidden region."),
 "d-barrier": (None, "A region of high potential energy with a finite width."),
 "d-tunneling": (None, "A particle passing through a barrier that is higher than its energy."),
 "d-transmission": ("transmission probability T", "The fraction of particles that get through a barrier, T ≈ e<sup>−2κa</sup> for a wide one."),
 "d-stm": ("scanning tunneling microscope (STM)", "A microscope that maps a surface atom by atom using the tunneling current between the surface and a sharp metal tip."),
 "d-springconst": ("spring constant k<sub>s</sub>", "The stiffness of a spring, the restoring force per unit stretch, F = −k<sub>s</sub>x."),
 "d-oscillator": ("harmonic oscillator", "A particle in the potential ½k<sub>s</sub>x² of a spring. It swings with f = (1/2π)√(k<sub>s</sub>/m) whatever the size of the swing."),
 "d-zpe": ("zero-point energy", "The energy ½hf that an oscillator keeps in its ground state, above the bottom of the well."),
 "d-turning": ("turning points", "The positions where V = E, at which a classical particle stops and turns back."),
 "d-reducedmass": ("reduced mass μ", "μ = m₁m₂/(m₁ + m₂). Two atoms joined by a spring vibrate like one particle of this mass."),
 "d-infrared": (None, "Light with wavelengths longer than red light. Molecular vibrations absorb infrared light of a few micrometers."),
 "d-specwavenumber": ("spectroscopic wavenumber 1/λ", "The number of wavelengths per centimeter, in cm<sup>−1</sup>. It equals k/2π."),
 "d-isotope": (None, "A form of an element with the same number of protons and electrons but a different number of neutrons, and so a different mass."),
 "d-kie": ("kinetic isotope effect", "The change in a reaction's rate when an atom is replaced by a heavier isotope, such as H by D."),
 # foundations, page 6
 "d-bohr": ("Bohr radius a₀", "The size of hydrogen's ground state, a₀ = ħ²/(mke²) = 0.0529 nm. It is the most likely distance of the electron from the proton."),
 "d-principal": ("principal quantum number n", "The whole number that labels hydrogen's energy levels, E<sub>n</sub> = −13.6 eV/n²."),
 "d-ionization": ("ionization energy", "The least energy needed to free an electron from an atom, 13.6 eV for hydrogen in its ground state."),
 "d-spectrum-atom": ("line spectrum", "The set of sharp wavelengths an atom emits or absorbs."),
 "d-series": ("series", "The lines of a spectrum that end on the same lower level, such as the Balmer series, which ends on n = 2."),
 "d-rydberg": ("Rydberg constant R", "R = 13.6 eV/(hc) = 1.097 × 10<sup>7</sup> m<sup>−1</sup>, in 1/λ = R(1/n<sub>f</sub>² − 1/n<sub>i</sub>²)."),
 "d-radialprob": ("radial probability P(r)", "The probability per unit distance of finding the electron at a distance r from the proton, P(r) = 4πr²|ψ|²."),
 "d-orbital": (None, "A wave function of an electron in an atom."),
 "d-lnumber": ("orbital quantum number l", "The number from 0 to n − 1 that sets an orbital's angular momentum and shape, called s, p and d for l = 0, 1 and 2."),
 "d-mnumber": ("magnetic quantum number m<sub>l</sub>", "The number from −l to l that sets how an orbital is oriented."),
 "d-node": (None, "A place where the wave function is zero."),
 "d-spin": (None, "A built-in property of the electron with exactly two states."),
 "d-pauli": ("Pauli exclusion principle", "No two electrons can be in the same state, so an orbital holds at most two electrons, with opposite spins."),
 # chapters 1 to 3, 6, 13 and 14
 "d-binary": ("binary number", "A row of 0s and 1s read as a number in which each place is worth twice the one to its right. 101 means 4 + 0 + 1 = 5."),
 "d-hidden": ("hidden direction", "The direction a qubit's arrow points around the vertical axis. A look cannot see it, and physicists call it the phase."),
 "d-phase-arrow": ("phase (of a qubit's arrow)", "The direction a qubit's arrow points around the vertical axis, an angle from 0° to 360°. A 0-or-1 measurement cannot see it, and it says where in its cycle the qubit's wave is."),
 "d-score": ("score", "The number a quantum computer gives each possible pattern. Score × score is the probability, and a score can be negative. Physicists call it the amplitude."),
 "d-precession": ("precession", "The steady circling of a tilted spinning axis around a fixed direction. A qubit's arrow precesses around the direction of the field."),
 "d-ramsey": ("Ramsey sequence", "A way to measure a phase. Put the qubit on the equator, let it turn for a time, turn it back and measure."),
 "d-coherence": ("coherence time", "How long a qubit keeps its phase before noise from its surroundings scrambles it."),
 "d-qam": ("QAM", "Quadrature amplitude modulation. Each radio symbol takes one of k combinations of amplitude and phase, so it carries log<sub>2</sub>k bits. 16-QAM carries 4."),
 "d-holevo": ("Holevo bound", "No measurement can get more than one bit of information out of one qubit, or more than n bits out of n qubits."),
 "d-helstrom": ("Helstrom limit", "The best probability of telling two known qubit states apart with one measurement. For two states Δ apart on the dial it is ½(1 + sin(Δ/2))."),
 "d-entanglement": ("entanglement", "A link between qubits that no description of each qubit on its own can capture. Measured separately, entangled qubits give correlated results."),
 "d-cnot": ("CNOT (controlled NOT)", "A two-qubit gate that flips the second bit when the first is 1 and leaves it alone otherwise."),
 "d-reversible": ("reversible", "Able to be run backwards, so that the input can be recovered exactly from the output."),
 "d-landauer": ("Landauer's principle", "Erasing one bit of information releases at least k<sub>B</sub>T ln 2 of heat."),
 "d-toffoli": ("Toffoli gate", "A three-qubit gate that flips the third bit when the first two are both 1. With the third bit set to 1 it computes NAND."),
 "d-oracle": ("oracle", "The step of a search that marks the right answer without revealing it, here by flipping the sign of its amplitude."),
 "d-diffusion": ("diffusion step", "The step of Grover's search that reflects every amplitude about the mean of all of them."),
 "d-sql": ("standard quantum limit", "The 1/√N precision of N independent probes, set by the randomness of each measurement. Engineers call it shot noise."),
 "d-heislimit": ("Heisenberg limit", "The 1/N precision that N entangled probes can reach in the absence of noise."),
 "d-ghz": ("GHZ state", "The entangled state (|00…0⟩ + |11…1⟩)/√2 of N qubits, named after Greenberger, Horne and Zeilinger."),
 "d-dipole": ("magnetic dipole", "A tiny magnet, such as a nuclear spin or an unpaired electron seen from a distance. Its field falls off as 1/r³."),
 "d-phaseerror": ("phase error", "How far a qubit's pointer has drifted from where a perfect reference clock would put it."),
 "d-narrowing": ("motional narrowing", "The weakening of noise that changes much faster than the qubit's pointer can respond, so that the qubit feels only its average."),
 "d-sigma": ("noise width σ", "The size of the random wobble in a qubit's rate, the width of its bell curve."),
 "d-tauc": ("memory time τ<sub>c</sub>", "How long the noise keeps its value before it changes, also called the correlation time."),
 "d-tphi": ("pure dephasing time T<sub>φ</sub>", "The time over which noise along the axis scrambles the phase, without flipping the qubit."),
 "d-t1": ("T<sub>1</sub>", "The time for a qubit to relax to its ground state by flips, also called the energy relaxation time."),
 "d-t2": ("T<sub>2</sub>", "The time over which a qubit loses its phase from all causes, with 1/T<sub>2</sub> = 1/(2T<sub>1</sub>) + 1/T<sub>φ</sub>. It is measured with an echo."),
 "d-t2star": ("T<sub>2</sub>*", "The time over which a qubit loses its phase without an echo, so slow noise is included. It is shorter than T<sub>2</sub>."),
 "d-echo": ("echo", "A flip at the middle of a wait that mirrors every pointer across the dial, so that a steady field error undoes itself in the second half."),
 "d-sweetspot": ("sweet spot", "An operating point where the qubit's rate does not change, to first order, when the field wobbles. Also called a clock transition."),
}

PAGES = {
 "hs1": dict(
   file="HS1_From_a_Bit_to_a_Qubit.html", title="From a Bit to a Qubit",
   desc="Chapter 1 of 14, part 1: switches, coins, the qubit as an arrow with a height rule, why looking changes it, turning it, and the hidden direction.",
   body="hs1_body.html", js="hs1.js", core=False, extra="<link rel=\"stylesheet\" href=\"assets/quantum-highschool.css\">\n",
   note="All figures are computed live in the browser.",
   search="An interactive chapter of MatSciEd Quantum, From a Bit to a Qubit.",
   figs={},),
 "hs2": dict(
   file="HS2_Finding_an_Answer_with_Waves.html", title="Finding an Answer with Waves",
   desc="Chapter 2 of 14, part 1: waves add and cancel, the hidden direction is a phase, two roads to one detector, scores for every pattern, and the four-box search in one try.",
   body="hs2_body.html", js="hs2.js", core=False, extra="<link rel=\"stylesheet\" href=\"assets/quantum-highschool.css\">\n",
   note="All figures are computed live in the browser. The four-box search reaches 100% for every choice of prize box, checked against a direct calculation.",
   search="An interactive chapter of MatSciEd Quantum, Finding an Answer with Waves.",
   figs={},),
 "hs3": dict(
   file="HS3_A_Qubit_as_a_Sensor.html", title="A Qubit as a Sensor",
   desc="Chapter 3 of 14, part 1: a field turns the arrow like a clock hand, the stopwatch experiment, beating randomness by counting, why the hand forgets, and where quantum sensors are already in use.",
   body="hs3_body.html", js="hs3.js", core=False, extra="<link rel=\"stylesheet\" href=\"assets/quantum-highschool.css\">\n",
   note="All figures are computed live in the browser.",
   search="An interactive chapter of MatSciEd Quantum, A Qubit as a Sensor.",
   figs={},),
 "howmany": dict(
   file="How_Many_Bits_Fit_in_a_Qubit.html", title="How Many Bits Fit in a Qubit?",
   desc="Chapter 6 of 14, part 2: starts from binary, walks a dial from two positions to a continuum, and answers how much information one qubit really holds.",
   body="howmany_body.html", js="howmany.js", core=False, extra="",
   note="All figures are computed live in the browser. The 2/k guessing limit, the one-bit ceiling, the Helstrom formula, and the superdense coding table were each verified against a direct calculation.",
   search="An interactive chapter of MatSciEd Quantum, How Many Bits Fit in a Qubit?.",
   figs={},),
 "bits": dict(
   file="Bits_Qubits_and_Phase.html", title="Bits, Qubits, and Phase",
   desc="Chapter 13 of 14, part 4: builds quantum computing and quantum sensing from phasors, polarization, and truth tables, in the language of engineering.",
   body="bits_body.html", js="bits.js", core=False, extra="",
   note="All figures are computed live in the browser. Every numerical claim here was verified against a direct linear algebra calculation.",
   search="An interactive chapter of MatSciEd Quantum, Bits, Qubits, and Phase.",
   figs={},),
 "forgets": dict(
   file="Why_a_Qubit_Forgets.html", title="Why a Qubit Forgets",
   desc="Chapter 14 of 14, part 4, decoherence. How fluctuating fields from nearby charges and magnetic dipoles blur a qubit's phase, why fast noise is gentler than slow noise, and what echoes and sweet spots can do about it.",
   body="forgets_body.html", js="forgets.js", core=False, extra="@forgets_head.html",
   note="All figures are computed live in the browser. The telegraph, Gaussian, and echo decay formulas were each checked against direct Monte Carlo simulation before use.",
   search="An interactive chapter of MatSciEd Quantum, Why a Qubit Forgets.",
   figs={},),
 "fy1": dict(
   file="FY1_The_Qubit_and_Measurement.html", title="The Qubit and Measurement",
   desc="Chapter 4 of 14, part 2: bits, probability, polarized light, single photons, the qubit as a state vector, measurement and collapse, complex amplitudes and phase, and the Bloch sphere. Worked examples and check-up questions throughout.",
   body="fy1_body.html", js="fy1.js",
   search="An interactive chapter on the qubit for first-year college students. Readers move sliders, flip coins, send single photons through polarizers and place states on a Bloch sphere, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_BIT_TREE": figs.fig_bit_tree, "FIG_AXIS": figs.fig_axis, "FIG_MALUS": figs.fig_malus, "FIG_UNIT_CIRCLE": figs.fig_unit_circle,
         "FIG_THREE": figs.fig_three_polarizers, "FIG_PLUS_MINUS": figs.fig_plus_minus,
         "FIG_COMPLEX": figs.fig_complex_plane, "FIG_DOUBLING": figs.fig_doubling},),
 "fy2": dict(
   file="FY2_Gates_and_Interference.html", title="Gates and Interference",
   desc="Chapter 5 of 14, part 2: wave plates as gates, the X, Z, H and S gates as recipes and as turns of the Bloch sphere, cancelling amplitudes, wave interference, a single-photon Mach-Zehnder interferometer, and reading a phase. Worked examples and check-up questions throughout.",
   body="fy2_body.html", js="fy2.js",
   search="An interactive chapter on quantum gates and interference for first-year college students. Readers apply X, Z, H and S gates on a Bloch sphere, turn wave plates, add waves and send single photons through a Mach-Zehnder interferometer, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_WAVEPLATE": figs.fig_waveplate, "FIG_MIRROR": figs.fig_mirror, "FIG_HRECIPE": figs.fig_rotation_vs_gate,
         "FIG_PATHS": figs.fig_paths, "FIG_INTERFERENCE": figs.fig_interference, "FIG_MZ": figs.fig_mach_zehnder},),
 "qf1": dict(
   file="QF1_Particles_That_Act_Like_Waves.html", title="Particles That Act Like Waves",
   desc="Chapter 7 of 14, part 3, quantum foundations: the photoelectric effect and photons, de Broglie matter waves, electron diffraction from crystals, and the double slit one particle at a time. Worked examples and check-up questions throughout.",
   body="qf1_body.html", js="qf1.js",
   search="An interactive chapter on wave-particle duality for first-year college students. Readers shine light on metals, compare de Broglie wavelengths, diffract electrons from a crystal and build up a double-slit pattern one particle at a time, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_WAVE_TERMS": figs_qf.fig_wave_terms, "FIG_PHOTOELECTRIC": figs_qf.fig_photoelectric, "FIG_KE_VS_F": figs_qf.fig_ke_vs_f,
         "FIG_ROWS": figs_qf.fig_rows, "FIG_DOUBLE_SLIT": figs_qf.fig_double_slit,
         "FIG_APPARATUS": figs_qf.fig_apparatus, "FIG_ONE_OR_TWO": figs_qf.fig_one_or_two},),
 "qf2": dict(
   file="QF2_The_Wave_Function.html", title="The Wave Function",
   desc="Chapter 8 of 14, part 3, quantum foundations: the wave function and the Born rule, probabilities as areas, normalization, average position and spread, plane waves and momentum p = ħk, and superposition. Worked examples and check-up questions throughout.",
   body="qf2_body.html", js="qf2.js",
   search="An interactive chapter on the quantum wave function for first-year college students. Readers shade areas under probability densities, sample positions into histograms, watch plane waves as turning arrows and add two waves into stripes, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_DENSITY": figs_qf.fig_density, "FIG_TWO_BUMPS": figs_qf.fig_two_bumps, "FIG_PHASOR": figs_qf.fig_phasor_wave},),
 "qf3": dict(
   file="QF3_Wave_Packets_and_Uncertainty.html", title="Wave Packets and Uncertainty",
   desc="Chapter 9 of 14, part 3, quantum foundations: building wave packets from plane waves, the Fourier transform, the Heisenberg uncertainty principle, single-slit diffraction, and the spreading of a free packet. Worked examples and check-up questions throughout.",
   body="qf3_body.html", js="qf3.js",
   search="An interactive chapter on wave packets and the Heisenberg uncertainty principle for first-year college students. Readers add plane waves until a packet forms, squeeze a packet and watch its momentum spectrum widen, and let an electron packet spread over femtoseconds, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_GAUSS_PAIR": figs_qf.fig_gauss_pair, "FIG_SINGLE_SLIT": figs_qf.fig_single_slit},),
 "qf4": dict(
   file="QF4_The_Schrodinger_Equation.html", title="The Schrödinger Equation",
   desc="Chapter 10 of 14, part 3, quantum foundations: the Schrödinger equation as energy conservation, how wave functions bend, the particle in a box, quantum dots, and time dependence. Worked examples and check-up questions throughout.",
   body="qf4_body.html", js="qf4.js",
   search="An interactive chapter on the Schrödinger equation for first-year college students. Readers hunt for the allowed energies of a particle in a box, tune the size of a quantum dot to change its color, and watch a two-level mixture slosh, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_CURVATURE": figs_qf.fig_curvature, "FIG_BOX_LEVELS": figs_qf.fig_box_levels},),
 "qf5": dict(
   file="QF5_Tunneling_and_Zero_Point_Motion.html", title="Tunneling and Zero-Point Motion",
   desc="Chapter 11 of 14, part 3, quantum foundations: wave functions leaking into walls, tunneling through barriers, the scanning tunneling microscope, the harmonic oscillator and zero-point energy, and molecular vibrations of HCl and DCl. Worked examples and check-up questions throughout.",
   body="qf5_body.html", js="qf5.js",
   search="An interactive chapter on quantum tunneling and the harmonic oscillator for first-year college students. Readers lower the walls of a well, send electrons at a barrier, scan a tunneling microscope tip across atoms, step through the levels of a spring and swap isotopes in HCl, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_FINITE_WELL": figs_qf.fig_finite_well, "FIG_BARRIER": figs_qf.fig_barrier, "FIG_STM": figs_qf.fig_stm, "FIG_HCL": figs_qf.fig_hcl},),
 "qf6": dict(
   file="QF6_The_Hydrogen_Atom.html", title="The Hydrogen Atom",
   desc="Chapter 12 of 14, part 3, quantum foundations: why the atom does not collapse, the Bohr radius from the uncertainty principle, the energy levels −13.6 eV/n², the Balmer lines, the ground state wave function and radial probability, and the s, p and d orbitals. Worked examples and check-up questions throughout.",
   body="qf6_body.html", js="qf6.js",
   search="An interactive chapter on the hydrogen atom for first-year college students. Readers drop an electron between levels and see the line it emits, measure the electron's distance from the proton until a histogram forms, and look inside s, p and d orbitals, with worked examples and check-up questions. It reads like an illustrated textbook chapter with a glossary.",
   figs={"FIG_COULOMB": figs_qf.fig_coulomb, "FIG_H_LEVELS": figs_qf.fig_h_levels, "FIG_SHELL": figs_qf.fig_shell},)
}

NUM = {"hs1": 1, "hs2": 2, "hs3": 3, "fy1": 4, "fy2": 5, "howmany": 6, "qf1": 7, "qf2": 8, "qf3": 9, "qf4": 10,
       "qf5": 11, "qf6": 12, "bits": 13, "forgets": 14}
PAGES = {k: PAGES[k] for k in sorted(PAGES, key=NUM.get)}   # chapter order, for the guide and the opening questions
PARTNAME = {1: "A first look", 2: "The qubit in detail", 3: "Quantum foundations", 4: "Quantum technology"}
PARTOF = {n: (1 if n <= 3 else 2 if n <= 6 else 3 if n <= 12 else 4) for n in range(1, 15)}
PART = {n: f"part {PARTOF[n]}, {PARTNAME[PARTOF[n]]}" for n in range(1, 15)}
SERIES = {n: f"Part {PARTOF[n]} · {PARTNAME[PARTOF[n]]}" for n in range(1, 15)}

def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def glossary(body, cnum):
    # each dfn: id, text, the section it sits in
    out = []
    for sec in re.finditer(r'<section id="(s\d+)"[^>]*>(.*?)</section>', body, re.S):
        sid, inner = sec.group(1), sec.group(2)
        num = f"{cnum}.{int(sid[1:])}"
        for m in re.finditer(r'<dfn id="([^"]+)">(.*?)</dfn>', inner, re.S):
            did, word = m.group(1), strip_tags(m.group(2))
            if did not in GLOSS:
                raise SystemExit("no glossary entry for " + did)
            term, d = GLOSS[did]
            term = term or word
            # singular for plural first uses
            term = {"photons": "photon", "amplitudes": "amplitude", "components": "component",
                    "basis states": "basis states", "detector": "detector", "gates": "gate", "fringes": "fringe"}.get(term, term)
            out.append((term.lower(), term, d, did, num))
    out.sort(key=lambda r: r[0].replace("|", ""))
    return "\n      ".join(f'<dt>{t}</dt><dd>{d} <a href="#{i}">section {n}</a></dd>' for _, t, d, i, n in out)

GUIDE_FILE = "Instructor_Guide.html"
FIRST_QUESTION = "Every photo on your phone is stored as bits. What changes when a bit follows the rules of quantum physics?"

def problems_block(pid):
    """The problems at the end of a chapter. Solutions are in the instructor guide."""
    n = NUM[pid]
    items = []
    for m, p in enumerate(PROBLEMS[pid], 1):
        k = p["s"].split(".")[1]
        star = ' <span class="star" title="takes more steps">★</span>' if p["star"] else ""
        items.append(f'      <li id="p{n}-{m}"><div class="ph"><b>Problem {n}.{m}</b>{star}<a href="#s{k}">section {p["s"]}</a></div><p>{p["q"]}</p></li>')
    return (f'    <h3 style="margin-top:34px" id="problems">Problems</h3>\n'
            f'    <p class="prose" style="color:var(--muted);font-size:1rem">Worked solutions are in the <a href="{GUIDE_FILE}#ch{n}">instructor guide</a>. A ★ marks a problem that takes more steps.</p>\n'
            f'    <ol class="problems">\n' + "\n".join(items) + '\n    </ol>\n')

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{desc}">
<style>:root{{color-scheme:light dark}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
</head>
<body>
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=STIX+Two+Text:ital,wght@0,400;0,600;1,400;1,600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400;1,8..60,600&display=swap">
<link rel="stylesheet" href="assets/quantum.css">
<link rel="stylesheet" href="assets/quantum-student.css">
<link rel="stylesheet" href="assets/quantum-firstyear.css">
{extra}<div class="ufbar">
  <div class="ufbar-in">
    <a class="college" href="https://www.eng.ufl.edu/">
      <img class="logo-light" src="assets/hwcoe-logo.png" width="298" height="72" alt="UF Herbert Wertheim College of Engineering, University of Florida">
      <img class="logo-dark" src="assets/hwcoe-logo-white.png" width="298" height="72" alt="UF Herbert Wertheim College of Engineering, University of Florida">
    </a>
    <a class="qtp" href="https://qtp.ufl.edu/">
      <img src="assets/qtp-logo.svg" width="47" height="72" alt="">
      <span>Quantum Theory<br>Project</span>
    </a>
  </div>
</div>

<div class="top">
  <div class="topin">
    <button class="qnav-btn" type="button" aria-expanded="false" aria-controls="qnav-panel" aria-label="All chapters"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg><span>Chapters</span></button>
    <div class="qnav-panel" id="qnav-panel" hidden></div>
    <div class="brand"><b>{title}</b> &nbsp;/&nbsp; chapter {num} of 14</div>
    <nav class="tocbar" id="toc" aria-label="Sections"></nav>
  </div>
</div>

<div class="wrap">

"""

FOOT = """
<nav class="pager" aria-label="Previous and next module"></nav>

<footer>
  {foot}<br>
  {note}
  <div class="credit">
    <p>Richard G. Hennig, <a href="https://mse.ufl.edu/">Department of Materials Science and Engineering</a>. &copy; 2026. Text and figures under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, code under the <a href="https://github.com/MatSciEd/Quantum/blob/main/LICENSE">MIT License</a>. <a href="https://github.com/MatSciEd/Quantum/issues/new?template=erratum.md">Report an error</a>.</p>
    <nav aria-label="Affiliations and source">
      <a href="https://www.ufl.edu/">University of Florida</a>
      <a href="https://www.eng.ufl.edu/">Herbert Wertheim College of Engineering</a>
      <a href="https://qtp.ufl.edu/">Quantum Theory Project</a>
      <a href="https://github.com/MatSciEd/Quantum">Source on GitHub</a>
    </nav>
  </div>
</footer>
</div>
{navtag}
<script src="assets/quantum-figure.js"{symbols}></script>
{core}<script>
{js}
</script>

</body>
</html>
"""

def versioned(page):
    """Tag each style sheet and script link with a code made from the file's content. A browser that saved
    an older copy then loads the new file as soon as it changes, and keeps its copy when it does not."""
    if MODE != "repo":
        return page
    def tag(m):
        with open(os.path.join(OUT, m.group(2)), "rb") as f:
            return f'{m.group(1)}="{m.group(2)}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    return re.sub(r'\b(href|src)="(assets/[\w.-]+\.(?:css|js))(?:\?v=\w*)?"', tag, page)

def build(pid):
    P = PAGES[pid]
    body = open(os.path.join(HERE, P["body"])).read()
    for k, f in P["figs"].items():
        if "{{" + k + "}}" not in body:
            raise SystemExit("missing placeholder " + k)
        body = body.replace("{{" + k + "}}", figs_phone.pair(f, f.__name__))      # the wide drawing and the one for phones
    if "{{GLOSSARY}}" in body:
        body = body.replace("{{GLOSSARY}}", glossary(body, NUM[pid]))
    if pid in PROBLEMS:
        gl = '    <h3 style="margin-top:34px">Glossary</h3>'
        if body.count(gl) != 1:
            raise SystemExit("no single glossary heading in " + pid)
        body = body.replace(gl, problems_block(pid) + gl)
    # open each chapter on the question the previous chapter left, as a hook for the reader
    order = list(PAGES)
    i = order.index(pid)
    if i == 0:
        q = FIRST_QUESTION
    else:
        prev = open(os.path.join(HERE, PAGES[order[i - 1]]["body"])).read()
        q = re.search(r'<aside class="nextup">.*?<p class="q">(.*?)</p>', prev, re.S).group(1)
    # a chapter opens with a short story, then the question it answers
    story = re.findall(r'<div class="opener" id="story">.*?</div>', body, re.S)
    if len(story) != 1:
        raise SystemExit("no single opening story in " + pid)
    body = body.replace(story[0], story[0] + f'\n    <p class="bigq">{q}</p>')
    if body.count('  <div class="herofig">') != 1:
        raise SystemExit("no single opening figure in " + pid)
    body = body.replace('  <div class="herofig">', story_pics.picture(pid) + '  <div class="herofig">')
    left = re.findall(r"\{\{[A-Z_]+\}\}", body)
    if left:
        raise SystemExit("unfilled " + str(left))
    if MODE != "repo":
        # links to other modules point at the artifact copies when known, otherwise at the live site
        ids = {PAGES[k]["file"]: k for k in PAGES}
        def relink(m):
            f, frag = m.group(1), m.group(2) or ""
            url = MAP.get(ids.get(f, ""), "https://matscied.github.io/Quantum/" + f)
            return f'href="{url}{frag}" target="_blank"'
        body = re.sub(r'href="([A-Za-z0-9_]+\.html)(#[^"]*)?"', relink, body)
    if MODE == "repo":
        navtag = f'<script src="assets/quantum-nav.js" data-page="{pid}"></script>'
    else:
        m = html.escape(json.dumps(MAP), quote=True)
        navtag = (f'<script src="assets/quantum-nav.js" data-page="{pid}" data-base="https://matscied.github.io/Quantum/" '
                  f'data-target="_blank" data-map="{m}"></script>')
    num = NUM[pid]
    extra = P.get("extra", "")
    if extra.startswith("@"):
        extra = open(os.path.join(HERE, extra[1:])).read()
    head = HEAD.format(desc=P["desc"], title=P["title"], num=num, extra=extra)
    if MODE != "repo":
        head = head.replace(f'<title>{P["title"]}</title>', f'<title>{P["title"]}</title>\n<meta name="claude:search" content="{P["search"]}">')
    foot = f"MatSciEd Quantum · chapter {num} of 14 · {PART[num]}."
    body = re.sub(r'<div class="series">.*?</div>', f'<div class="series"><b>{SERIES[num]}</b> · chapter {num} of 14</div>', body, count=1)
    core = '<script src="assets/quantum-core.js"></script>\n' if P.get("core", True) else ""
    note = P.get("note", "The interactive figures are computed live in the browser.")
    page = (head + body + FOOT.format(foot=foot, note=note, navtag=navtag, core=core, js=open(os.path.join(HERE, P["js"])).read(),
                                      symbols=f' data-symbols="{mathit.FIGCAPS[pid]}"' if mathit.FIGCAPS[pid] else ""))
    page = mathit.page(page, pid)          # variables in italic, curly quotes
    os.makedirs(OUT, exist_ok=True)
    page = versioned(page)
    open(os.path.join(OUT, P["file"]), "w").write(page)
    print("wrote", os.path.relpath(os.path.join(OUT, P["file"])), len(page))

def write_extra(fname, pid, title, brand, desc, body, foot, note):
    """Write a page outside the fourteen chapters: the preface, the back matter or the guide."""
    if MODE != "repo":
        body = re.sub(r'href="([A-Za-z0-9_]+\.html)(#[^"]*)?"',
                      lambda m: f'href="https://matscied.github.io/Quantum/{m.group(1)}{m.group(2) or ""}" target="_blank"', body)
    head = HEAD.format(desc=desc, title=title, num=0, extra="")
    head = head.replace("&nbsp;/&nbsp; chapter 0 of 14", "&nbsp;/&nbsp; " + brand)
    if MODE == "repo":
        navtag = f'<script src="assets/quantum-nav.js" data-page="{pid}"></script>'
    else:
        navtag = f'<script src="assets/quantum-nav.js" data-page="{pid}" data-base="https://matscied.github.io/Quantum/" data-target="_blank"></script>'
    page = head + body + FOOT.format(foot=foot, note=note, navtag=navtag,
                                     core='<script src="assets/quantum-core.js"></script>\n', js="QC.tocBuild();", symbols="")
    if pid != "guide":                     # the guide sets each chapter with its own letters
        page = mathit.page(page, pid)
    page = versioned(page)
    open(os.path.join(OUT, fname), "w").write(page)
    print("wrote", os.path.relpath(os.path.join(OUT, fname)), len(page))

def hero(series, kicker, h1, stand):
    return (f'<header class="hero">\n  <div>\n    <div class="series"><b>{series}</b></div>\n'
            f'    <div class="kicker">{kicker}</div>\n    <h1>{h1}</h1>\n    <p class="stand">{stand}</p>\n  </div>\n</header>\n')

def section(sid, short, snum, h2, inner, sdek=""):
    d = f'\n      <p class="sdek">{sdek}</p>' if sdek else ""
    return (f'<section id="{sid}" data-title="{short}">\n  <div class="shead">\n    <div class="snum">{snum}</div>\n    <div>\n'
            f'      <h2>{h2}</h2>{d}\n    </div>\n  </div>\n  <div class="body"><div></div><div class="col">\n{inner}\n  </div></div>\n</section>\n')

def build_preface():
    B = backmatter
    out = [hero("Front matter", "MatSciEd Quantum", "Preface",
                "Who the book is for, how it is organized, and which chapters to read for your purpose.")]
    for i, (sid, h2, inner) in enumerate(B.PREFACE, 1):
        short = {"who": "Readers", "routes": "Routes", "anatomy": "Chapters", "key": "Colors", "notation": "Notation", "back": "Back matter"}[sid]
        out.append(section(sid, short, f"{i}", h2, f'    <div class="prose">{inner}    </div>'))
    out.append('<p class="prose" style="margin-top:28px"><a href="HS1_From_a_Bit_to_a_Qubit.html">Start with chapter 1</a>, or with <a href="FY1_The_Qubit_and_Measurement.html">chapter 4</a> if you already know trigonometry.</p>\n')
    write_extra("Preface.html", "preface", "Preface", "front matter",
                "Preface to MatSciEd Quantum: who the book is for, its four parts, routes through the fourteen chapters, and its numbering.",
                "\n".join(out), "MatSciEd Quantum · preface.", "An interactive textbook in fourteen chapters.")

def gloss_data():
    """Every defined term in the book, with the sections that define it and those that mention it."""
    defs, mentions = {}, []
    for pid, P in PAGES.items():
        n = NUM[pid]
        body = open(os.path.join(HERE, P["body"])).read()
        for sec in re.finditer(r'<section id="s(\d+)"[^>]*>(.*?)</section>', body, re.S):
            k, inner = sec.group(1), sec.group(2)
            loc = (n, int(k), P["file"])
            for m in re.finditer(r'<dfn id="([^"]+)">(.*?)</dfn>', inner, re.S):
                defs.setdefault(m.group(1), [])
                if loc not in defs[m.group(1)]:
                    defs[m.group(1)].append(loc)
            head = " ".join(strip_tags(x) for x in re.findall(r'<h2>(.*?)</h2>|<p class="(?:msg|takeaway)">(.*?)</p>', inner, re.S) for x in x if x)
            mentions.append((loc, head.lower()))
    return defs, mentions

def index_key(t):
    t = strip_tags(t).lower().replace("ħ", "h").replace("é", "e").replace("ö", "o").replace("*", " star")
    return re.sub(r"[^a-z0-9 ]", "", t.replace("-", " ")).strip()

def glossary_entries():
    """The defined terms of the whole book: display term -> definition, sections that define it, see and see also."""
    B = backmatter
    defs, mentions = gloss_data()
    merged = {i: m for m in B.MERGE for i in m["ids"]}
    entries = {}
    def term_of(did):
        if did in B.RENAME:
            return B.RENAME[did]
        t, d = GLOSS[did]
        if t is None:
            # the word used at the first definition, made singular as in the chapter glossaries
            n, k, f = defs[did][0]
            body = open(os.path.join(HERE, [P["body"] for P in PAGES.values() if P["file"] == f][0])).read()
            t = strip_tags(re.search(rf'<dfn id="{did}">(.*?)</dfn>', body, re.S).group(1))
            t = {"photons": "photon", "amplitudes": "amplitude", "components": "component", "gates": "gate",
                 "fringes": "fringe", "dipoles": "magnetic dipole", "entangled": "entanglement"}.get(t, t)
        return t
    for did, locs in defs.items():
        if did in merged:
            m = merged[did]
            e = entries.setdefault(m["term"], dict(d=m["d"], locs=[], also=[]))
        else:
            e = entries.setdefault(term_of(did), dict(d=GLOSS[did][1], locs=[], also=[]))
        for l in locs:
            if l not in e["locs"]:
                e["locs"].append(l)
    for m in B.MERGE:
        for s_ in m["see"]:
            entries[s_] = dict(see=m["term"])
    for s_, t in B.SEE.items():
        if t not in entries:
            raise SystemExit("see-target missing: " + t)
        entries[s_] = dict(see=t)
    for t, also in B.SEE_ALSO.items():
        for a in also:
            if a not in entries or t not in entries:
                raise SystemExit("see-also target missing: " + a)
        entries[t]["also"] = also
    return entries, mentions

def term_anchor(t, pre="g-"):
    return pre + re.sub(r"[^a-z0-9]+", "-", index_key(t)).strip("-")

def az_sorted(terms):
    # senses of one word, such as phase (of a complex number) and phase (of a qubit), sort together
    return sorted(terms, key=lambda t: (index_key(re.sub(r"\s*\(.*\)$", "", t)), index_key(t)))

GLOSSARY_FILE, INDEX_FILE = "Glossary_and_Index.html", "Book_Index.html"     # the first keeps its old name, so links to it still work

def build_glossary():
    entries, _ = glossary_entries()
    rows, letters = [], []
    for t in az_sorted(entries):
        e, L = entries[t], index_key(t)[:1].upper()
        if L not in letters:
            letters.append(L)
            rows.append(f'      <dt class="letter" id="letter-{L}">{L}</dt><dd class="letter"></dd>')
        if "see" in e:
            rows.append(f'      <dt id="{term_anchor(t)}">{t}</dt><dd><i>See</i> <a href="#{term_anchor(e["see"])}">{e["see"]}</a>.</dd>')
            continue
        where = '<span class="where">Defined in ' + ", ".join(f'<a href="{f}#s{k}">{n}.{k}</a>' for n, k, f in sorted(e["locs"])) + ".</span>"
        also = (' <span class="where"><i>See also</i> ' + ", ".join(f'<a href="#{term_anchor(a)}">{a}</a>' for a in e["also"]) + ".</span>") if e["also"] else ""
        rows.append(f'      <dt id="{term_anchor(t)}">{t}</dt><dd>{e["d"]} {where}{also}</dd>')
    jump = " ".join(f'<a href="#letter-{L}">{L}</a>' for L in letters)
    inner = (f'    <div class="prose"><p>Every term defined in the fourteen chapters, in one alphabetical list. A term defined in more than one chapter has one entry, with a link to each place. Where the book uses two names for one idea, the entry sits under one name and the other names point to it. The <a href="{INDEX_FILE}">index</a> lists the other places where a term is used.</p></div>\n'
             f'    <nav class="azbar" aria-label="Letters">{jump}</nav>\n    <dl class="glossary gx" id="glossary">\n' + "\n".join(rows) + '\n    </dl>')
    body = hero("Back of the book", "MatSciEd Quantum", "Glossary",
                f"{sum(1 for e in entries.values() if 'see' not in e)} terms from all fourteen chapters, each with its definition and the section that introduces it.") + section("terms", "Terms", "A–Z", "Terms from all fourteen chapters", inner)
    write_extra(GLOSSARY_FILE, "glossary", "Glossary", "back of the book",
                "Glossary of MatSciEd Quantum: every defined term from the fourteen chapters, with its definition and the section that introduces it.",
                body, "MatSciEd Quantum · glossary.", "Built from the chapters' own definitions.")

def build_index():
    """The index: defined terms, people, experiments, materials and applications, with the sections that treat them."""
    entries, heads_text = glossary_entries()
    # the running text of every section, without drawings
    text, title, boxes = {}, {}, {"home": [], "analogy": [], "real": []}
    for pid, P in PAGES.items():
        body = open(os.path.join(HERE, P["body"])).read()
        l = (NUM[pid], 0, P["file"])                              # the opening story counts as section 0
        story = re.search(r'<div class="opener" id="story">(.*?)</div>', body, re.S).group(1)
        text[l], title[l] = re.sub(r"\s+", " ", strip_tags(story.replace("</p>", " "))), "the opening story"
        for sec in re.finditer(r'<section id="s(\d+)"[^>]*>(.*?)</section>', body, re.S):
            l = (NUM[pid], int(sec.group(1)), P["file"])
            inner = re.sub(r"<svg.*?</svg>", " ", sec.group(2), flags=re.S)
            text[l] = re.sub(r"\s+", " ", strip_tags(inner))
            title[l] = strip_tags(re.search(r"<h2>(.*?)</h2>", inner, re.S).group(1))
            for h in re.findall(r'<div class="hh">', inner):
                boxes["home"].append((indexdata.EXPERIMENT[f"{l[0]}.{l[1]}"], l))
            for h in re.findall(r'<aside class="analogy">.*?<b>(.*?)</b>', inner, re.S):
                h = strip_tags(h).rstrip("."); boxes["analogy"].append((h[0].lower() + h[1:], l))
            for h in re.findall(r'<aside class="real">.*?<h4>(.*?)</h4>', inner, re.S):
                h = strip_tags(h); boxes["real"].append((h[0].lower() + h[1:], l))
    if sorted(f"{l[0]}.{l[1]}" for _, l in boxes["home"]) != sorted(indexdata.EXPERIMENT):
        raise SystemExit("index: experiments do not match the boxes")
    def link(l, bold=False):
        if l[1] == 0:
            return f'<a href="{l[2]}#story" title="{title[l]}">{l[0]} (opening)</a>'
        a = f'<a href="{l[2]}#s{l[1]}" title="{html.escape(title[l])}">{l[0]}.{l[1]}</a>'
        return f"<b>{a}</b>" if bold else a
    def links(ls, bold=()):
        """Section links in order. Three or more neighboring sections become a range, such as 12.1–12.5."""
        ls, out, i = sorted(ls), [], 0
        while i < len(ls):
            j = i
            while ls[i][1] and j + 1 < len(ls) and ls[j + 1][0] == ls[i][0] and ls[j + 1][1] == ls[j][1] + 1 and not {ls[j], ls[j + 1]} & set(bold):
                j += 1
            if j - i >= 2:
                a, b = ls[i], ls[j]
                out.append(f'<a href="{a[2]}#s{a[1]}" title="{html.escape(title[a])} to {html.escape(title[b])}">{a[0]}.{a[1]}–{b[0]}.{b[1]}</a>')
                i = j + 1
            else:
                out.append(link(ls[i], ls[i] in bold)); i += 1
        return out
    # A defined term is listed where it is defined, in bold, where a title, headline or takeaway uses it, and where
    # the text uses it at least four times. A word with two senses, such as phase, is listed only where it is defined,
    # since the text does not say which sense it means. Longer terms that contain the word are not counted for it.
    head = lambda t: re.sub(r"\s*\(.*\)$", "", strip_tags(t)).lower()
    heads = [head(t) for t in entries if "see" not in entries[t]]
    def used(t, locs):
        w = head(t)
        if len(w) < 3 or heads.count(w) > 1:
            return []
        longer = [h for h in set(heads) if h != w and re.search(r"(?<![a-z])" + re.escape(w) + r"(?![a-z])", h)]
        word = lambda x: re.compile(r"(?<![a-z])" + re.escape(x) + r"(?:s|es)?(?![a-z])")
        def count(txt):
            for h in longer:
                txt = word(h).sub(" ", txt)
            return len(word(w).findall(txt))
        return [l for l, txt in heads_text if l not in locs and (count(txt) or count(text[l].lower()) >= 4)]
    rows = {}                       # display -> html after the name
    for t, e in entries.items():
        if "see" in e:
            rows[t] = f'. <i>See</i> <a href="#{term_anchor(e["see"], "i-")}">{e["see"]}</a>'
            continue
        locs = sorted(e["locs"])
        more = [l for l in used(t, locs) if f"{l[0]}.{l[1]}" not in indexdata.NOT.get(t, [])]
        where = links(locs + more, locs)
        # a word such as qubit or wave is used nearly everywhere, and a long list of sections helps nobody
        rows[t] = ", " + (", ".join(where) if len(where) <= 10 else ", ".join(link(l, True) for l in locs) + ", and throughout")
        if e["also"]:
            rows[t] += '. <i>See also</i> ' + ", ".join(f'<a href="#{term_anchor(a, "i-")}">{a}</a>' for a in e["also"])
    names = {**{k: re.escape(v) for k, v in indexdata.PEOPLE.items()}, **indexdata.TOPICS}
    known = {index_key(t) for t in rows}
    for t, pat in names.items():
        hits = [l for l in sorted(text) if re.search(pat, text[l])]
        if not hits:
            raise SystemExit("index: nothing matches " + t)
        if index_key(t) in known:
            raise SystemExit("index: already a defined term: " + t)
        rows[t] = ", " + ", ".join(links(hits))
    for t, ls in indexdata.FIXED.items():
        rows[t] = ", " + ", ".join(links([l for l in text if f"{l[0]}.{l[1]}" in ls]))
    for t, to in indexdata.SEE.items():
        if to not in rows or t in rows:
            raise SystemExit("index: see-entry " + t + " points at " + to)
        rows[t] = f'. <i>See</i> <a href="#{term_anchor(to, "i-")}">{to}</a>'
    for t, kind in indexdata.LISTS.items():
        rows[t] = "<ul>" + "".join(f"<li>{a}, {link(l)}</li>" for a, l in sorted(boxes[kind], key=lambda x: index_key(x[0]))) + "</ul>"
    out, letters = [], []
    for t in az_sorted(rows):
        L = index_key(t)[:1].upper()
        if L not in letters:
            letters.append(L)
            out.append(f'      </ul></div>\n      <div class="ixl"><h3 class="letter" id="letter-{L}">{L}</h3><ul>')
        out.append(f'        <li id="{term_anchor(t, "i-")}">{t}{rows[t]}</li>')
    jump = " ".join(f'<a href="#letter-{L}">{L}</a>' for L in letters)
    inner = (f'    <div class="prose"><p>Terms, people, experiments, materials and applications, with the sections that treat them. The numbers are links. A number in <b>bold</b> is the section that defines the term, and the <a href="{GLOSSARY_FILE}">glossary</a> gives the definition. An entry such as 7 (opening) means the story at the start of chapter 7.</p></div>\n'
             f'    <nav class="azbar" aria-label="Letters">{jump}</nav>\n    <div class="ix" id="index">\n' + "\n".join(out).split("</ul></div>\n", 1)[1] + '\n      </ul></div>\n    </div>')
    body = hero("Back of the book", "MatSciEd Quantum", "Index",
                f"{len(rows)} entries, each linked to the sections that treat it.") + section("entries", "Index", "A–Z", "Index of all fourteen chapters", inner)
    write_extra(INDEX_FILE, "index-pages", "Index", "back of the book",
                "Index of MatSciEd Quantum: terms, people, experiments, materials and applications, linked to the sections that treat them.",
                body, "MatSciEd Quantum · index.", "Built from the text of the chapters.")

def build_appendices():
    B = backmatter
    sym = "\n".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>" for a, b, c in B.SYMBOLS)
    con = "\n".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td><td>{d}</td></tr>" for a, b, c, d in B.CONSTANTS)
    sho = "\n".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td><td>{d}</td></tr>" for a, b, c, d in B.SHORTCUTS)
    a_inner = ('    <div class="prose"><p>Symbols in the order the book introduces them, with the chapters that use them. Some letters stand for more than one thing, and the table says where each meaning applies.</p></div>\n'
               f'    <div class="tblscroll"><table class="tbl app"><thead><tr><th>Symbol</th><th>Meaning</th><th>Chapters</th></tr></thead><tbody>\n{sym}\n</tbody></table></div>\n'
               '    <h3 class="gh">Physical constants</h3>\n    <div class="prose"><p>Values from CODATA 2018, rounded to four figures. Since 2019 the values of c, h, e and k<sub>B</sub> are exact by definition of the SI units.</p></div>\n'
               f'    <div class="tblscroll"><table class="tbl app"><thead><tr><th>Constant</th><th>Symbol</th><th>Value</th><th>Note</th></tr></thead><tbody>\n{con}\n</tbody></table></div>\n'
               '    <h3 class="gh">Handy combinations</h3>\n'
               f'    <div class="tblscroll"><table class="tbl app"><thead><tr><th>Quantity</th><th>Value</th><th>Use</th><th>Chapters</th></tr></thead><tbody>\n{sho}\n</tbody></table></div>')
    b_inner = ['    <div class="prose"><p>Every rule of mathematics the book uses, in one place, with the chapters where it appears. Each chapter also explains its tools where it first needs them, in a refresher box.</p></div>']
    for sid, h, ch, txt in B.MATH:
        b_inner.append(f'    <h3 class="gh" id="{sid}">{h} <span class="used">chapters {ch}</span></h3>\n    <div class="prose">{txt}    </div>')
    c_inner = ['    <div class="prose"><p>Books and papers for going further, grouped by part of the book. The original papers are the experiments and results that the chapters describe.</p></div>']
    for h, items in B.READING:
        c_inner.append(f'    <h3 class="gh">{h}</h3>\n    <ul class="reading">' + "".join(f'<li>{a} <span class="why">{b}</span></li>' for a, b in items) + '</ul>')
    body = (hero("Back of the book", "MatSciEd Quantum", "Appendices",
                 "Symbols and constants, a math toolkit with every rule the book uses, and further reading.")
            + section("appA", "A Symbols", "A", "Symbols and constants", a_inner)
            + section("appB", "B Math", "B", "Math toolkit", "\n".join(b_inner))
            + section("appC", "C Reading", "C", "Further reading", "\n".join(c_inner)))
    write_extra("Appendices.html", "appendices", "Appendices", "back of the book",
                "Appendices of MatSciEd Quantum: symbols and physical constants, a math toolkit, and further reading.",
                body, "MatSciEd Quantum · appendices.", "Constants from CODATA 2018.")

def build_guide():
    """The instructor guide, one page for the whole book. For each chapter it gathers the aims from the
    chapter's goals box, a summary and section notes from guide_notes.py, and the worked solutions
    from problems.py."""
    G = guide_notes
    out = ['<header class="hero">\n  <div>\n    <div class="series"><b>For instructors</b> · all 14 chapters</div>\n'
           '    <div class="kicker">MatSciEd Quantum</div>\n    <h1>Instructor guide</h1>\n'
           '    <p class="stand">Chapter summaries, notes on individual sections, and worked solutions to every end-of-chapter problem.</p>\n'
           '  </div>\n</header>\n',
           '<section id="about" data-title="About">\n  <div class="shead">\n    <div class="snum">·</div>\n    <div>\n'
           '      <h2>How to use this guide</h2>\n    </div>\n  </div>\n  <div class="body"><div></div><div class="col">\n'
           '    <div class="prose">\n' + G.GUIDE_INTRO + '\n    </div>\n  </div></div>\n</section>\n']
    for pid, P in PAGES.items():
        n = NUM[pid]
        body = open(os.path.join(HERE, P["body"])).read()
        goals = re.search(r'<div class="goals">\s*<h4>[^<]*</h4>\s*<ol>(.*?)</ol>', body, re.S)
        notes = G.HS_NOTES.get(pid, []) + G.NOTES.get(pid, [])
        notes.sort(key=lambda t: int(t[0].split(".")[1]))
        f = P["file"]
        sec = [f'<section id="ch{n}" data-title="Ch. {n}">',
               f'  <div class="shead">\n    <div class="snum">{n}</div>\n    <div>',
               f'      <h2>Chapter {n} · {P["title"]}</h2>',
               f'      <p class="sdek">{SERIES[n]}. <a href="{f}">Read chapter {n}</a></p>',
               '    </div>\n  </div>\n  <div class="body"><div></div><div class="col">',
               f'    <div class="prose"><p>{G.INTRO.get(pid, "")}</p></div>']
        if goals:
            sec.append('    <h3 class="gh">Aims</h3>\n    <ol class="gaims">' + goals.group(1).rstrip() + '\n    </ol>')
        if notes:
            sec.append('    <h3 class="gh">Section notes</h3>\n    <dl class="gnotes">')
            for s_, t in notes:
                k = s_.split(".")[1]
                sec.append(f'      <dt><a href="{f}#s{k}">Section {s_}</a></dt><dd>{t}</dd>')
            sec.append('    </dl>')
        sec.append(f'    <h3 class="gh" id="sol{n}">Solutions to the problems</h3>')
        for m, p in enumerate(PROBLEMS.get(pid, []), 1):
            star = " ★" if p["star"] else ""
            li = "\n".join(f"        <li>{x}</li>" for x in p["sol"])
            sec.append(f'    <div class="worked" id="p{n}-{m}">\n      <div class="wh"><b>Problem {n}.{m}</b>{star} · section {p["s"]}</div>\n'
                       f'      <div class="wq"><p>{p["q"]}</p></div>\n      <ol class="steps">\n{li}\n      </ol>\n'
                       f'      <p class="wa">{p["a"]}</p>\n    </div>')
        sec.append('  </div></div>\n</section>\n')
        out.append(mathit.page("\n".join(sec), pid))
    out[:2] = [mathit.page(x, "preface") for x in out[:2]]
    write_extra(GUIDE_FILE, "guide", "Instructor Guide", "for instructors",
                "Instructor guide for the fourteen chapters of MatSciEd Quantum: chapter summaries, section notes and worked solutions to every problem.",
                "\n".join(out), "MatSciEd Quantum · instructor guide for all 14 chapters.",
                "Solutions use the constants and numbers given in the chapters.")

def check_refs():
    """Every "section N.K", "Example N.m", "Figure N.m" and "Eq. (N.m)" must name a real label,
    and no reference in the old chapter-relative form may remain."""
    labels = {"section": set(), "Example": set(), "Figure": set(), "Eq.": set(), "Problem": set()}
    texts = {}
    for pid, P in PAGES.items():
        n = NUM[pid]
        b = open(os.path.join(HERE, P["body"])).read()
        j = open(os.path.join(HERE, P["js"])).read()
        texts[pid] = b + "\n" + j
        labels["section"] |= {f"{n}.{k}" for k in re.findall(rf'<div class="snum">{n}\.(\d+)</div>', b)}
        labels["Example"] |= set(re.findall(r'<b>Example (\d+\.\d+)</b>', b))
        labels["Figure"] |= set(re.findall(r'<figcaption><b>Figure (\d+\.\d+) ·', b))
        labels["Eq."] |= set(re.findall(r'<span class="eqn">\((\d+\.\d+)\)</span>', b))
        labels["Problem"] |= {f"{n}.{m}" for m in range(1, len(PROBLEMS.get(pid, [])) + 1)}
        for p in PROBLEMS.get(pid, []):
            texts[pid] += "\n" + p["q"] + " " + " ".join(p["sol"]) + " " + p["a"]
            if p["s"] not in {f"{n}.{k}" for k in re.findall(rf'<div class="snum">{n}\.(\d+)</div>', b)}:
                raise SystemExit(f"{pid}: problem points at missing section {p['s']}")
    G = guide_notes
    texts["backmatter"] = " ".join(t for _, _, t in backmatter.PREFACE) + " ".join(t for *_, t in backmatter.MATH)
    texts["guide"] = G.GUIDE_INTRO + " ".join(G.INTRO.values()) + " ".join(t for v in list(G.NOTES.values()) + list(G.HS_NOTES.values()) for _, t in v)
    bad = []
    # numbers are written into the sources, so each chapter's labels must run 1, 2, 3 ... in reading order
    for pid, P in PAGES.items():
        n, b = NUM[pid], texts[pid]
        for kind, pat in [("Example", r'<b>Example (\d+\.\d+)</b>'), ("Figure", r'<figcaption><b>Figure (\d+\.\d+) ·'),
                          ("Eq.", r'<span class="eqn">\((\d+\.\d+)\)</span>')]:
            got = re.findall(pat, b)
            if got != [f"{n}.{i}" for i in range(1, len(got) + 1)]:
                bad.append(f"{pid}: {kind} labels out of order {got}")
    for pid, t in texts.items():
        t = re.sub(r"<[^>]+>", " ", t)
        for kind, pat in [("section", r"\b[Ss]ections? (\d+\.\d+)"), ("Example", r"\bExamples? (\d+\.\d+)"),
                          ("Figure", r"\bFigures? (\d+\.\d+)"), ("Eq.", r"\bEqs?\. \((\d+\.\d+)\)"),
                          ("Problem", r"\b[Pp]roblems? (\d+\.\d+)")]:
            bad += [f"{pid}: {kind} {x}" for x in re.findall(pat, t) if x not in labels[kind]]
        for pat in [r"\b[Ss]ection 0\d\b", r"\b[Ww]orked example \d", r"\b[Cc]hapter \d+, section"]:
            bad += [f"{pid}: old form '{x}'" for x in re.findall(pat, t)]
    if bad:
        raise SystemExit("broken references:\n  " + "\n  ".join(bad))
    print("references ok:", {k: len(v) for k, v in labels.items()})

check_refs()
for pid in PAGES:
    build(pid)
build_guide()
build_preface()
build_glossary()
build_index()
build_appendices()
if MODE == "repo":                         # the contents page is written by hand, only its version tags are set here
    path = os.path.join(OUT, "index.html")
    page = open(path).read()
    open(path, "w").write(versioned(page))

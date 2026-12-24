"""Notes for instructors, shown in the instructor guide. The section notes of chapters 1 to 3
were the "For teachers" boxes on those chapters, moved here on 2026-12-22 with their
place words adjusted ("the footer" became the section it sits in)."""

HS_NOTES = {
 "hs1": [
  ('1.1', 'This section establishes n bits ↔ 2<sup>n</sup> states, which is the baseline that section 1.6 and chapter 2 contrast against. The binary-to-decimal readout is optional. What matters is the doubling rule, since students will need it when the chapter states that n qubits require 2<sup>n</sup> numbers to describe. There is no probability yet. The switches are deterministic on purpose.'),
  ('1.2', "A Bernoulli trial with bias p. The point to land is the separation between the parameter (p, continuous, never directly observed) and the outcome (0 or 1). The Bloch vector's height in section 1.3 plays the role of p. The row of a hundred coins also seeds the idea, used in chapter 3, that estimating p to precision ε costs about 1/ε² trials."),
  ('1.3', 'This is the Bloch sphere with the phase suppressed until section 1.6. The height rule P(0) = (1 + cos θ)/2 is exactly cos²(θ/2) by the half-angle identity, and is chosen since it needs no half angle and can be read off a ruler. The state is |ψ⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩ with real amplitudes. The word "sphere" rather than "circle" is deliberate, so that the second angle has somewhere to go later. The pole convention is the one used in quantum computing. |0⟩ is the +1 eigenstate of Z and sits at the north pole, and for superconducting and trapped-ion qubits it is the ground state. Texts on magnetic resonance and on the optical Bloch equations often put the ground state at the south pole instead. Students coming from digital logic expect 1 to be "high," and the note in section 1.3 heads that off.'),
  ('1.4', 'The projective measurement postulate, presented as a game mechanic rather than a mystery. Two things students commonly get wrong are addressed by the two buttons. A repeated measurement gives the same result (the state has collapsed onto an eigenstate), and the statistics of many prepare-and-measure cycles recover the height rule. Avoid the phrase "the qubit is 0 and 1 at the same time." The arrow picture makes it unnecessary.'),
  ('1.5', 'Flip is the Pauli X gate (a π rotation about x). Tip sideways is the Hadamard (a π rotation about the axis halfway between x and z, which carries a pole to the equator). Quarter turn is the S gate (a π/2 rotation about z). Two S gates make a Z, and H·Z·H = X, which is the puzzle under the figure of section 1.5. All single-qubit gates are rotations since they must preserve the length of the state vector. The circuit strip records the sequence in the usual left-to-right notation.'),
  ('1.6', 'The azimuthal angle φ, the relative phase between the two amplitudes. |+⟩ and |−⟩ are indistinguishable under a Z-basis measurement and become |0⟩ and |1⟩ after a Hadamard. This is the entire mechanism behind interference in chapter 2, so it is worth slowing down here. Students should leave with the picture that a measurement reads latitude only, and that longitude is accessed by rotating first.'),
 ],
 "hs2": [
  ('2.1', 'Superposition of two sinusoids of equal amplitude, sin(x) + sin(x + φ) = 2 cos(φ/2) sin(x + φ/2). The envelope 2 cos(φ/2) is what the readout reports. The important idea for what follows is that a phase is an angle and that 180° means cancellation. Students who know the identity can verify the readout. Those who do not can read it off the picture.'),
  ('2.2', 'The state (|0⟩ + e<sup>iφ</sup>|1⟩)/√2 with φ the azimuth of the Bloch vector. The wave drawn is cos(x + φ), a visual stand-in for the complex amplitude e<sup>iφ</sup>. It is a metaphor with a precise core. Relative phases between amplitudes combine exactly as phases of interfering waves, which is the content of section 2.3.'),
  ('2.3', 'The Mach–Zehnder interferometer, or equivalently the circuit H · R<sub>z</sub>(φ) · H. Output probability P(0) = cos²(φ/2) = (1 + cos φ)/2. The which-path point under the figure is the standard argument that the superposition is physical, since removing one arm destroys the interference. The word "score" is introduced here and made precise in section 2.4 as the amplitude.'),
  ('2.4', 'Real amplitudes for a two-qubit state, with the Born rule P = |a|². The bench renormalizes after each drag so that Σ a² = 1 is always visible. Complex phases are suppressed. Every example in this chapter, including Grover on four items, needs only real amplitudes with signs, which is a deliberate simplification that loses nothing for these cases.'),
  ('2.5', 'Grover\'s algorithm for N = 4, M = 1, which is exact after one iteration since ⌊(π/4)√4⌋ = 1. The oracle is a phase flip on the marked state and the diffusion operator 2|s⟩⟨s| − I is the "inversion about the mean". For larger N the speedup is √N, not exponential, and students should hear that. The 2.25 figure is the expected number of sequential openings with four boxes, (1 + 2 + 3 + 3)/4.'),
 ],
 "hs3": [
  ('3.1', 'Larmor precession. The Bloch vector rotates about the field axis at ω = γB, with γ/2π ≈ 28 GHz/T for a free electron and about 42.6 MHz/T for a proton. The dial is the equatorial plane of the Bloch sphere, so its angle is the phase φ from chapter 1. Precession, not alignment, is the point students most often miss, since a compass needle is the only field-following object they have handled.'),
  ('3.2', 'This is the Ramsey sequence, a π/2 pulse, free evolution for τ, a second π/2 pulse, and a measurement. P(0) = cos²(γBτ/2) = (1 + cos γBτ)/2. It is the H · R<sub>z</sub>(φ) · H circuit of chapter 2, with a phase of size γBτ set by the environment. Its sign depends on conventions and does not change P. The cesium fountain clocks that define the second run exactly this sequence and adjust their oscillator until the fringe sits at its steepest point. Field units on the bench are relative. The footer of section 3.1 gives the real scale.'),
  ('3.3', 'Binomial statistics. The standard error of an estimated probability is √(p(1−p)/N), at most 1/(2√N). Propagated through the fringe at its steepest point, the phase uncertainty is 1/√N radians, which is the standard quantum limit. The bench biases the hidden field so the operating point sits on a steep part of the fringe. A real sensor does this deliberately. Entangled sensors can beat 1/√N, but that is beyond this chapter.'),
  ('3.4', 'Dephasing. Without an echo the decay time of the fringes is called T<sub>2</sub>*. If the fringe contrast decays as e<sup>−τ/T₂*</sup>, the best interrogation time for sensitivity is τ = T<sub>2</sub>*/2, and the same holds for a Gaussian decay e<sup>−(τ/T₂*)²</sup>. Chapter 14, <em>Why a Qubit Forgets</em>, develops this fully, including why fast-moving surroundings are less harmful than slow ones and how a spin echo undoes slow noise.'),
 ],
}

# One paragraph per chapter on what it does and how it connects.
INTRO = {
 "hs1": "Chapters 1 to 3 need only high-school math. This chapter takes a reader from switches to the qubit drawn as an arrow, with one rule, the height rule, for the probability of reading 0. Cosine appears once and can be skipped by reading heights off the ruler. Section 1.6 holds the idea the next two chapters use, that the hidden direction is real.",
 "hs2": "The hidden direction of chapter 1 becomes the phase of a wave. The chapter builds a two-road interferometer out of two tip-sideways turns and then runs Grover's search on four boxes with scores that can be negative. Only real amplitudes with signs are used.",
 "hs3": "The same interferometer, with the delay set by a field instead of by the reader. The chapter turns the stopwatch experiment into a sensor, adds the square-root rule for counting, and ends with the coherence time. It closes part 1.",
 "fy1": "Chapter 4 restarts the subject with numbers. Polarized light gives Malus's law, which read one photon at a time turns cos<sup>2</sup>α from an intensity fraction into a probability. From there the chapter builds the state a|0⟩ + b|1⟩, measurement along any direction, complex amplitudes and the Bloch sphere. Trigonometry, vectors and complex numbers are introduced where they are needed.",
 "fy2": "Chapter 5 asks what can be done to a qubit before it is measured. Wave plates are the physical gates for light, and X, Z, H and S follow as rotations of the sphere. The chapter then shows amplitudes cancelling, first for two Hadamards, then for ordinary waves, then for one photon in an interferometer.",
 "howmany": "Chapter 6 counts information. It compares switches, dials and noisy dials with the quantum dial, whose readout is always one bit, and arrives at the Holevo bound. Copies bring the angle back with a 1/√N error, the phase adds a second angle, and registers need 2<sup>n+1</sup> − 2 real numbers. Superdense coding closes the chapter.",
 "qf1": "Chapter 7 opens part 3, and calculus enters in chapter 8. The chapter moves from waves to photons through the photoelectric effect, gives matter a wavelength h/p, confirms it with electron diffraction, and runs the double slit one particle at a time.",
 "qf2": "Chapter 8 introduces the wave function as an amplitude at every place. It uses integrals for normalization, the average ⟨x⟩ and the spread Δx, and it links the turning phase of e<sup>ikx</sup> to momentum.",
 "qf3": "Chapter 9 builds a localized particle from plane waves, first as a sum and then as a Fourier integral. The uncertainty principle follows from the width relation, and the chapter applies it to single-slit diffraction and to the spreading of a free packet.",
 "qf4": "Chapter 10 presents the Schrödinger equation as energy bookkeeping, with kinetic energy read from the curvature of ψ. The particle in a box gives quantized energies, quantum dots give the color, and the time dependence shows a two-level superposition sloshing.",
 "qf5": "Chapter 11 lets the walls of the box become finite. The wave function leaks into them, tunnels through barriers and maps atoms in the scanning tunneling microscope. The harmonic oscillator then gives zero-point energy and the vibrations of molecules.",
 "qf6": "Chapter 12 applies the tools of part 3 to hydrogen. An uncertainty estimate gives the size and energy of the atom, the levels give the line spectrum, and the ground state and orbitals give the shapes that chemistry uses.",
 "bits": "Chapter 13 retells the qubit for engineering readers. It starts from reversible logic, writes a qubit as a pair of phasors, treats gates as rotations, and then covers entanglement, Grover's search and quantum sensing up to the Heisenberg limit. It is denser than the earlier chapters.",
 "forgets": "Chapter 14 explains decoherence with one model, a qubit whose rate is pushed around by its neighbors. Slow noise and fast noise give different decays, T<sub>1</sub> and T<sub>φ</sub> combine into T<sub>2</sub>, an echo undoes slow noise, and sweet spots reduce the damage. Three platforms close the book.",
}

# Section notes for chapters 4 to 14, written for the guide.
NOTES = {
 "fy1": [
  ("4.3", "Figure 4.2 is live on screen. Students can drag the second filter or press Turn it slowly. Ask the class to predict how bright the overlap is at 45° before anyone turns it, then check with the readout, which gives 50 percent of the light through one filter."),
  ("4.2", "The difference between a probability and a measured frequency carries the whole book. The spread √(N p (1 − p)) returns in chapters 3, 6 and 13 as the 1/√N rule, so it is worth one worked example in class. Problem 4.1 practices it."),
  ("4.6", "Example 4.8, light through polarizers at 0°, 30° and 90°, is the result the section builds toward. Ask for a prediction before showing it. A third filter placed between crossed polarizers lets light through, and Eq. (4.4) says why."),
  ("4.7", "Complex numbers enter only as arrows in a plane. A reader who has not met e<sup>iφ</sup> can still follow section 4.8 by working with the angle alone."),
  ("4.8", "The polar angle θ on the sphere is twice the polarization angle α, as the last check-up asks. The factor of 2 is worth a minute at the board. Perpendicular polarizations are 90° apart in the lab and 180° apart on the sphere."),
 ],
 "fy2": [
  ("5.2", "A wave plate absorbs nothing, which is what makes it a gate. The first check-up asks how it differs from a polarizer."),
  ("5.4", "Two Hadamards undoing each other is the first place where amplitudes cancel. Writing out the two contributions to the final amplitude of |1⟩, one +½ and one −½, makes the cancellation concrete."),
  ("5.6", "Example 5.10 and the check-up on blocking one path carry the which-path idea that chapter 7 returns to with electrons."),
  ("5.7", "The rule \"interfere, then measure\" is the core of chapters 2, 3 and 13. Section 13.4 writes the same interferometer as the circuit H · R<sub>z</sub>(φ) · H, and problem 5.3 is a short version of it."),
 ],
 "howmany": [
  ("6.3", "The sentence \"what a thing stores is what you can read back from it\" prepares the Holevo bound of section 6.5. Problems 6.1 and 6.2 practice the counting."),
  ("6.5", "The rotatable detector on the second bench reaches the Helstrom limit. Students can find the best angle by hand before reading the formula in the box under the figure. Example 6.4 and problem 6.3 work through two cases."),
  ("6.8", "This is the place to stress that the description grows as 2<sup>n</sup> while the readout stays at n bits. Problem 6.5 asks when the count passes a billion."),
  ("6.9", "Superdense coding respects the Holevo bound, since Bob ends up holding two qubits. Asking when the second qubit traveled is a good discussion question."),
 ],
 "qf1": [
  ("7.2", "hc = 1240 eV·nm is used through chapter 12. Students who keep it at hand save time on every photon calculation."),
  ("7.5", "The Davisson and Germer numbers are the historical ones, 54 V and nickel rows 0.215 nm apart. Example 7.7 compares the predicted 51° with the measured 50°."),
  ("7.6", "The pattern building up one particle at a time is the center of the chapter. Figure 7.6 shows one slit and both slits on the same scale. Ask the class to predict the pattern for both slits before they see it, since most expect the sum. The which-path check-up links back to section 5.6."),
 ],
 "qf2": [
  ("8.2", "Normalization is the first use of integrals in the book. Problems 8.1 and 8.2 are a short drill on the same wave function."),
  ("8.3", "The two-bump wave function, whose average position falls in the gap where the particle is never found, is a good discussion question about what an average means."),
  ("8.4", "Euler's formula is derived from power series. If time is short it can be stated, since only e<sup>iθ</sup> = cos θ + i sin θ is used later."),
  ("8.6", "Collapse in position prepares the uncertainty principle of chapter 9. Problem 8.5 asks why the collapsed peak spreads."),
 ],
 "qf3": [
  ("9.2", "Adding waves one at a time on the bench shows the Fourier idea before the integral appears."),
  ("9.3", "Δx = 1/(2Δk) holds for Gaussian packets whose waves start in step, as the section states. Other shapes give a larger product."),
  ("9.4", "Examples 9.3 and 9.4 put numbers on why electrons show the principle and dust grains do not. Problem 9.3 extends this to a proton in a nucleus."),
  ("9.6", "The spreading time τ = 2mΔx<sub>0</sub><sup>2</sup>/ħ is a fraction of a femtosecond for an electron and milliseconds for a cold atom, as problem 9.5 shows."),
 ],
 "qf4": [
  ("10.1", "The equation is presented as energy bookkeeping, kinetic plus potential equals total, with kinetic energy read from the curvature of ψ. It is not derived."),
  ("10.3", "0.376 eV for an electron in a 1 nm box is a handy reference. Every box energy follows from it, since E<sub>n</sub> goes as n<sup>2</sup>/L<sup>2</sup>."),
  ("10.4", "The box model treats a dot as a one-dimensional box whose length is the diameter. It reproduces the trend and the rough colors, which is all it is used for."),
  ("10.5", "The sloshing of a two-level superposition is the qubit phase of chapter 4 turning at the rate (E<sub>2</sub> − E<sub>1</sub>)/ħ."),
 ],
 "qf5": [
  ("11.2", "Inside a finite barrier both exponentials are needed. T ≈ e<sup>−2κa</sup> is the estimate for a wide barrier, and the section gives the prefactor, which is at most 4."),
  ("11.3", "The factor of about 10 per 0.1 nm of gap is why an STM resolves single atoms. Problem 11.3 asks for the effect of a smaller step."),
  ("11.5", "HCl and DCl compare the spring model with measured lines. Problem 11.5 repeats the isotope reasoning for carbon monoxide."),
 ],
 "qf6": [
  ("12.1", "The uncertainty estimate gives a<sub>0</sub> and −13.6 eV exactly. The agreement depends on the choice of factors in E(r), and the estimate should be presented as an estimate."),
  ("12.3", "The Balmer wavelengths quoted are measured in air. The formula with hc = 1240 eV·nm gives vacuum wavelengths, which differ in the fourth digit."),
  ("12.4", "The density peaks at the proton, while the radial probability peaks at a<sub>0</sub>. This distinction is the main conceptual point of the section, and problem 12.4 adds the probability inside a<sub>0</sub>."),
 ],
 "bits": [
  ("13.1", "Landauer's principle and reversibility give the reason every quantum gate can be run backwards, which section 13.5 uses."),
  ("13.2", "The Jones vector links the qubit to the polarization of chapter 4 for readers who know optics."),
  ("13.6", "The shrunken Bloch arrow of an entangled qubit is the bridge to chapter 14, where noise does the same to a single qubit."),
  ("13.8", "The best wait τ = T<sub>2</sub>*/2 follows from maximizing √τ e<sup>−τ/T₂*</sup>, a short calculus exercise for strong students."),
 ],
 "forgets": [
  ("14.3", "One slow neighbor gives revivals, many neighbors give a smooth decay. The fan of pointers on the bench is the picture to keep."),
  ("14.5", "Motional narrowing, 1/T<sub>2</sub> = σ<sup>2</sup>τ<sub>c</sub>, is the surprising result that faster noise does less harm. Problem 14.3 puts numbers on both regimes."),
  ("14.7", "Problem 14.5 extends the echo to two flips, the first step toward the multi-pulse sequences used in practice."),
  ("14.9", "The comparison of three platforms suits a short student presentation, one platform per group."),
 ],
}

GUIDE_INTRO = """<p>This guide goes with the fourteen chapters of MatSciEd Quantum. For each chapter it gives a short summary, notes on individual sections, and worked solutions to the problems at the end of the chapter. It is public, like the chapters, so students can use it to check their work.</p>
<p>The book has four parts. Part 1, chapters 1 to 3, needs only high-school math. Part 2, chapters 4 to 6, adds trigonometry, vectors and complex numbers as it goes. Part 3, chapters 7 to 12, uses calculus from chapter 8 on. Part 4, chapters 13 and 14, is written for engineering readers. A course can start at chapter 1 or at chapter 4.</p>
<p>Every section ends with a takeaway, and most have one or more worked examples and check-up questions. The check-ups give hints and keep each reader's answers in their own browser. Sections, examples, figures, display equations and problems are numbered by chapter, so Problem 8.2 is the second problem of chapter 8. A ★ marks a problem that takes more steps.</p>
<p>Every chapter has a hands-on experiment, headed <i>Try this at home</i> or <i>Try this with friends</i>, that needs only everyday things. Each can also serve as a class demonstration or a short lab.</p>"""

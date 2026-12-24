"""Index entries that are not defined terms: people, experiments, materials, instruments and applications.

The defined terms enter the index on their own, from the dfn tags of the chapters. Here each entry has a
name and a pattern. build.py lists every section whose text matches, and stops if a pattern matches nothing.
Patterns are case-sensitive.
"""
# surname first, then the name as the chapters print it
PEOPLE = {
    "Blodgett, Katharine Burr": "Katharine Burr Blodgett", "Bose, Satyendra Nath": "Satyendra Nath Bose",
    "Carruthers, George": "George Carruthers", "Franklin, Rosalind": "Rosalind Franklin",
    "Gosling, Raymond": "Raymond Gosling", "Hodgkin, Dorothy": "Dorothy Hodgkin", "Imes, Elmer": "Elmer Imes",
    "Kahng, Dawon": "Dawon Kahng", "Lovelace, Ada": "Ada Lovelace", "Noether, Emmy": "Emmy Noether",
    "Shaknov, Irving": "Irving Shaknov", "Sze, Simon": "Simon Sze", "West, Gladys": "Gladys West",
    "Wu, Chien-Shiung": "Chien-Shiung Wu",
    "Agostini, Pierre": "Pierre Agostini", "Arago, François": "François Arago", "Aspect, Alain": "Alain Aspect",
    "Babbage, Charles": "Charles Babbage", "Bach, Roger": "Roger Bach", "Balmer, Johann": "Johann Balmer",
    "Barish, Barry": "Barry Barish", "Bawendi, Moungi": "Moungi Bawendi", "Bell, John": "John Bell",
    "Bennett, Charles": "Charles Bennett", "Binnig, Gerd": "Gerd Binnig", "Bloch, Felix": "Felix Bloch",
    "Bohr, Niels": "Niels Bohr", "Born, Max": "Max Born", "Brassard, Gilles": "Gilles Brassard", "Broglie, Louis de": "Louis de Broglie",
    "Brus, Louis": "Louis Brus", "Clarke, John": "John Clarke", "Clauser, John": "John Clauser", "Condon, Edward": "Edward Condon",
    "Crommie, Michael": "Michael Crommie", "Debye, Peter": "Peter Debye", "Devoret, Michel": "Michel Devoret",
    "Eigler, Donald": "Donald Eigler", "Elitzur, Avshalom": "Avshalom Elitzur", "Fresnel, Augustin": "Augustin Fresnel",
    "Gardner, Martin": "Martin Gardner", "Harrison, John": "John Harrison", "Herapath, William": "William Herapath",
    "Jacquard, Joseph-Marie": "Joseph-Marie Jacquard", "Land, Edwin": "Edwin Land", "Lutz, Christopher": "Christopher Lutz",
    "Martinis, John": "John Martinis", "Payne, Cecilia": "Cecilia Payne", "Poisson, Siméon": "Siméon Poisson",
    "Russell, Henry Norris": "Henry Norris Russell", "Thomson, Joseph John": "Joseph John Thomson", "Vaidman, Lev": "Lev Vaidman",
    "Wien, Wilhelm": "Wilhelm Wien",
    "Davisson, Clinton": "Clinton Davisson", "Dirac, Paul": "Paul Dirac", "Einstein, Albert": "Albert Einstein",
    "Ekimov, Alexei": "Alexei Ekimov", "Fourier, Joseph": "Joseph Fourier", "Gamow, George": "George Gamow",
    "Germer, Lester": "Lester Germer", "Grangier, Philippe": "Philippe Grangier", "Grover, Lov": "Lov Grover",
    "Gurney, Ronald": "Ronald Gurney", "Hadamard, Jacques": "Jacques Hadamard", "Hahn, Erwin": "Erwin Hahn",
    "Heisenberg, Werner": "Werner Heisenberg", "Holevo, Alexander": "Alexander Holevo", "Kennard, Earle": "Earle Kennard",
    "Krausz, Ferenc": "Ferenc Krausz", "L'Huillier, Anne": "Anne L'Huillier", "Lockyer, Norman": "Norman Lockyer",
    "Malus, Étienne-Louis": "Étienne-Louis Malus", "Ramsey, Norman": "Norman Ramsey", "Roger, Gérard": "Gérard Roger",
    "Rohrer, Heinrich": "Heinrich Rohrer", "Ruska, Ernst": "Ernst Ruska", "Rydberg, Johannes": "Johannes Rydberg",
    "Schrödinger, Erwin": "Erwin Schrödinger", "Schumacher, Benjamin": "Benjamin Schumacher", "Shor, Peter": "Peter Shor",
    "Thomson, George Paget": "George Paget Thomson", "Thorne, Kip": "Kip Thorne", "Tonomura, Akira": "Akira Tonomura",
    "Weiss, Rainer": "Rainer Weiss", "Wootters, William": "William Wootters", "Zeilinger, Anton": "Anton Zeilinger",
}
TOPICS = {
    "antireflection coating": r"hardly reflects", "Apollo 16": r"Apollo 16", "Göttingen": r"Göttingen", "penicillin": r"penicillin",
    "alpha decay": r"alpha (?:decay|particle)", "atomic clock": r"[Aa]tomic clock", "attosecond pulse": r"attosecond",
    "baseball, wavelength of": r"baseball", "bomb test": r"\bbomb\b", "CERN": r"CERN", "encyclopedia on a rod": r"encyclopedia",
    "flash memory": r"flash memory", "loom, Jacquard's": r"\bloom\b", "longitude": r"longitude", "Polaroid": r"Polaroid",
    "quantum corral": r"quantum corral", "bright spot in a shadow": r"the shadow of a round disk", "stars, hydrogen in": r"mostly hydrogen", "carbon dioxide": r"[Cc]arbon dioxide|CO₂",
    "CD, as a grating": r"\bCDs?\b", "coin, as a model of a random bit": r"\bcoins?\b", "crystal, diffraction from": r"from crystals|nickel crystal|crystallograph",
    "diamond sensor": r"[Dd]iamond", "DNA, structure of": r"DNA", "double slit": r"[Dd]ouble slit|two slits",
    "electron microscope": r"[Ee]lectron microscopes?", "fingerprint": r"fingerprint", "GPS": r"GPS", "greenhouse effect": r"[Gg]reenhouse|warms the Earth",
    "guitar string": r"guitar string", "hair, width of": r"\bhair\b", "headphones, noise-cancelling": r"headphones", "helium": r"[Hh]elium",
    "hydrogen chloride (HCl)": r"HCl", "International Space Station": r"International Space Station", "ion trap": r"[Tt]rapped ion|\bions\b",
    "key distribution, quantum": r"secret key|\bkeys?\b.*eavesdropper", "laser": r"[Ll]aser", "LIGO": r"LIGO", "liquid-crystal display (LCD)": r"LCD|liquid[- ]crystal",
    "magnetometer": r"[Mm]agnetometer", "molecular spin qubit": r"[Mm]olecular (?:spin|qubit)", "MRI": r"\bMRI\b", "nickel": r"[Nn]ickel",
    "Nobel Prize": r"Nobel Prize", "nuclear spin": r"nuclear spin", "Orion Nebula": r"Orion", "polarized sunglasses": r"sunglasses",
    "quantum computer": r"quantum computer", "quantum-dot television": r"QLED|TVs?\b|television",
    "rope, waves on a": r"\brope\b", "Shor's algorithm": r"Peter Shor|Shor's", "sodium": r"[Ss]odium", "solar cell": r"solar cell", "spinning top": r"spinning top",
    "Sun": r"\bthe Sun\b", "superconducting circuit": r"[Ss]uperconducting", "swing": r"[Pp]ush(?:ing)? a swing|playground", "total internal reflection": r"total internal reflection|totally reflected",
    "twenty questions": r"[Tt]wenty questions", "Wi-Fi": r"Wi-Fi", "X-ray crystallography": r"X-ray",
    "electron diffraction": r"[Ee]lectron diffraction", "electron spin": r"[Ee]lectron spin", "error bar": r"[Ee]rror bars?",
    "Euler's formula": r"Euler's formula", "Grover's search": r"Grover's|Lov Grover", "Hooke's law": r"Hooke's law", "Jones vector": r"Jones",
    "magnetic field": r"magnetic field", "Malus's law": r"Malus's law", "optical fiber": r"fiber",
    "Pauli operators": r"Pauli operator", "phasor": r"[Pp]hasor", "Pythagoras, theorem of": r"Pythagoras",
    "Stokes parameters": r"Stokes", "superdense coding": r"[Ss]uperdense", "unitary operation": r"[Uu]nitary",
}
# entries given by hand, where the subject fills whole sections without being named in each
FIXED = {
    "hydrogen atom": ["12.1", "12.2", "12.3", "12.4", "12.5"],
    "decoherence": ["3.4", "13.9", "14.1", "14.2", "14.3", "14.4", "14.5", "14.6", "14.7", "14.8"],
    "noise": ["3.4", "6.3", "13.9", "14.3", "14.4", "14.5", "14.6", "14.7", "14.8"],
    "sensor, quantum": ["3.1", "3.2", "3.3", "3.4", "3.5", "6.6", "13.8", "13.9"],
    "vibration of a molecule": ["11.5"],
}
# further names that point to an entry
SEE = {"uncertainty principle": "Heisenberg uncertainty principle", "standard deviation": "spread (standard deviation)", "STM": "scanning tunneling microscope (STM)",
       "LCD": "liquid-crystal display (LCD)", "X gate": "bit flip (X gate)", "H gate": "Hadamard gate (H)", "controlled NOT": "CNOT (controlled NOT)",
       "sunglasses, polarized": "polarized sunglasses", "Davisson–Germer experiment": "electron diffraction", "spin echo": "echo", "search algorithm": "Grover's search"}
# places where a defined word is used in another sense
NOT = {"series": ["8.4"], "spin": ["2.2"], "hole": ["7.5"], "collapse": ["12.1"]}
# lists built from the boxes of the chapters, as (index entry, sub-entries)
LISTS = {"experiments to try": "home", "analogies": "analogy", "real-world examples": "real"}
# short names for the experiments, since some box titles do not name the chapter's subject
EXPERIMENT = {
    "1.7": "coin flips, and polarized light", "2.6": "two sound waves that cancel", "3.5": "compass needle and phone magnetometer",
    "4.6": "Malus's law with a laptop screen", "5.2": "colors from clear tape", "6.2": "twenty questions with numbers",
    "7.5": "tracks of a CD, with a laser pointer", "8.2": "where a pendulum spends its time", "9.5": "width of a hair, with a laser pointer",
    "10.3": "standing waves on a rope", "11.2": "fingerprints through a glass of water", "12.6": "spectrum of a lamp",
    "13.7": "search among four cups", "14.7": "clapping clocks and an echo",
}

/* MatSciEd Quantum: the Chapters menu and the previous / next links at the end of each chapter.

   The chapters form one reading path of 14 chapters in four parts, one web page each. The path
   lives here and nowhere else in the scripts. To add a chapter, add one entry to MODULES at its
   place in the path, then renumber the "chapter N of 14" lines and add a card to index.html.

   Each chapter loads this file with
     <script src="assets/quantum-nav.js" data-page="hs1"></script>
   data-page    id of the current chapter in MODULES
   data-base    optional prefix for links (the shared artifacts point at the live site)
   data-target  optional link target (the shared artifacts open chapters in a new tab)
   data-map     optional JSON {id: full URL} for modules that live somewhere else, used by
                shared artifacts to link to each other before a chapter is on the live site
*/
(function () {
  "use strict";

  /* the reading path, in order */
  var MODULES = [
    { id: "hs1",     file: "HS1_From_a_Bit_to_a_Qubit.html",           title: "From a Bit to a Qubit",            part: 1 },
    { id: "hs2",     file: "HS2_Finding_an_Answer_with_Waves.html",    title: "Finding an Answer with Waves",     part: 1 },
    { id: "hs3",     file: "HS3_A_Qubit_as_a_Sensor.html",             title: "A Qubit as a Sensor",              part: 1 },
    { id: "fy1",     file: "FY1_The_Qubit_and_Measurement.html",       title: "The Qubit and Measurement",        part: 2 },
    { id: "fy2",     file: "FY2_Gates_and_Interference.html",          title: "Gates and Interference",           part: 2 },
    { id: "howmany", file: "How_Many_Bits_Fit_in_a_Qubit.html",        title: "How Many Bits Fit in a Qubit?",    part: 2 },
    { id: "qf1",     file: "QF1_Particles_That_Act_Like_Waves.html",   title: "Particles That Act Like Waves",    part: 3 },
    { id: "qf2",     file: "QF2_The_Wave_Function.html",               title: "The Wave Function",                part: 3 },
    { id: "qf3",     file: "QF3_Wave_Packets_and_Uncertainty.html",    title: "Wave Packets and Uncertainty",     part: 3 },
    { id: "qf4",     file: "QF4_The_Schrodinger_Equation.html",        title: "The Schrödinger Equation",         part: 3 },
    { id: "qf5",     file: "QF5_Tunneling_and_Zero_Point_Motion.html", title: "Tunneling and Zero-Point Motion",  part: 3 },
    { id: "qf6",     file: "QF6_The_Hydrogen_Atom.html",               title: "The Hydrogen Atom",                part: 3 },
    { id: "bits",    file: "Bits_Qubits_and_Phase.html",               title: "Bits, Qubits, and Phase",          part: 4 },
    { id: "forgets", file: "Why_a_Qubit_Forgets.html",                 title: "Why a Qubit Forgets",              part: 4 }
  ];
  var PARTS = { 1: "Part 1 · A first look", 2: "Part 2 · The qubit in detail", 3: "Part 3 · Quantum foundations", 4: "Part 4 · Quantum technology" };
  var HOME = { file: "index.html", title: "Contents" };
  var PREFACE = { id: "preface", file: "Preface.html", title: "Preface" };
  var BACK = [{ id: "glossary", file: "Glossary_and_Index.html", title: "Glossary" },
              { id: "index-pages", file: "Book_Index.html", title: "Index" },
              { id: "appendices", file: "Appendices.html", title: "Appendices" }];
  var GUIDE = { id: "guide", file: "Instructor_Guide.html", title: "Instructor guide" };
  var EXTRA = [PREFACE, GUIDE].concat(BACK);

  var me = document.currentScript;
  var page = me ? me.getAttribute("data-page") : null;
  var base = (me && me.getAttribute("data-base")) || "";
  var target = me ? me.getAttribute("data-target") : null;
  var map = {};
  try { map = JSON.parse((me && me.getAttribute("data-map")) || "{}") || {}; } catch (e) { map = {}; }
  function urlOf(file) {
    for (var i = 0; i < MODULES.length; i++) if (MODULES[i].file === file && map[MODULES[i].id]) return map[MODULES[i].id];
    return base + file;
  }

  function indexOf(id) { for (var i = 0; i < MODULES.length; i++) if (MODULES[i].id === id) return i; return -1; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function anchor(file, cls) {
    var a = el("a", cls);
    a.href = urlOf(file);
    if (target) { a.target = target; a.rel = "noopener"; }
    return a;
  }

  /* ---------- the Chapters menu ---------- */
  var btn = document.querySelector(".qnav-btn");
  var panel = document.getElementById("qnav-panel");
  if (btn && panel) {
    var home = anchor(HOME.file, "qnav-home");
    home.textContent = HOME.title;
    panel.appendChild(home);
    var extraLink = function (m) {
      var a;
      if (m.id === page) { a = el("a"); a.setAttribute("aria-current", "page"); }
      else { a = anchor(m.file); }
      a.textContent = m.title;
      panel.appendChild(a);
    };
    extraLink(PREFACE);
    var lastPart = 0;
    MODULES.forEach(function (m, i) {
      if (m.part !== lastPart) { panel.appendChild(el("h5", null, PARTS[m.part])); lastPart = m.part; }
      var a;
      if (m.id === page) { a = el("a"); a.setAttribute("aria-current", "page"); }
      else { a = anchor(m.file); }
      a.textContent = (i + 1) + "  " + m.title;
      panel.appendChild(a);
    });
    panel.appendChild(el("h5", null, "Back of the book"));
    BACK.forEach(extraLink);
    panel.appendChild(el("h5", null, "For instructors"));
    extraLink(GUIDE);

    var setOpen = function (open) {
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", function () { setOpen(panel.hidden); });
    document.addEventListener("click", function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) { setOpen(false); btn.focus(); }
    });
    panel.addEventListener("click", function (e) { if (e.target.closest("a[href]")) setOpen(false); });
  }

  /* ---------- the reading path: one mark per chapter, under the series line ---------- */
  var series = document.querySelector(".series");
  var here = indexOf(page);
  if (series && here >= 0) {
    var path = el("nav", "path");
    path.setAttribute("aria-label", "Reading path, chapter " + (here + 1) + " of " + MODULES.length);
    var grp = null, lp = 0;
    MODULES.forEach(function (m, i) {
      if (m.part !== lp) { grp = el("div", "pp"); path.appendChild(grp); lp = m.part; }
      var a = anchor(m.file, i < here ? "done" : (i === here ? "here" : null));
      a.title = (i + 1) + "  " + m.title;
      a.setAttribute("aria-label", "Chapter " + (i + 1) + ", " + m.title);
      if (i === here) a.setAttribute("aria-current", "page");
      grp.appendChild(a);
    });
    series.parentNode.insertBefore(path, series.nextSibling);
  }

  /* ---------- previous / next at the end of each chapter ---------- */
  var pager = document.querySelector(".pager");
  var at = indexOf(page);
  var card = function (m, label, cls) {
    var a = anchor(m.file, cls);
    a.appendChild(el("span", "lab", label));
    a.appendChild(el("span", "t", m.title));
    return a;
  };
  if (pager && at >= 0) {
    var prev = at > 0 ? MODULES[at - 1] : null, next = at < MODULES.length - 1 ? MODULES[at + 1] : null;
    pager.appendChild(prev ? card(prev, "Previous · chapter " + at, "prev") : card(HOME, "Back to", "prev"));
    pager.appendChild(next ? card(next, "Next · chapter " + (at + 2), "next") : card(HOME, "Back to", "next"));
  } else if (pager && EXTRA.some(function (m) { return m.id === page; })) {
    pager.appendChild(card(HOME, "Back to", "prev"));
    pager.appendChild(card(MODULES[0], "Start reading · chapter 1", "next"));
  }

  /* ---------- print: open every collapsed box so it reaches the paper ---------- */
  window.addEventListener("beforeprint", function () {
    [].forEach.call(document.querySelectorAll("details"), function (d) { d.open = true; });
  });
})();

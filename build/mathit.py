"""Typography of the finished pages: variables in italic, curly quotation marks.

Printed physics books set quantities in italic and everything else upright (NIST SP 811, chapter 10):
numbers, units, functions such as cos, the constants e, i and pi, and words. Subscripts that are words
or name a particle are upright too. The sources stay plain text, and build.py calls page() on each page.

Capital letters mean different things in different chapters (T is a period in chapter 10, a transmission
probability in chapter 11, tritium in one figure). CAPS lists the capitals that are quantities in each
chapter. Every other capital, such as the gates X, Z, H and S or the atoms H and D, stays upright.
"""
import re

CAPS = {"hs1": "", "hs2": "N", "hs3": "N", "fy1": "AEINP", "fy2": "APQ", "howmany": "NP", "qf1": "ELVW",
        "qf2": "AFLP", "qf3": "ALN", "qf4": "ELTV", "qf5": "CDEFITVW", "qf6": "EPRV", "bits": "BMNPT",
        "forgets": "BENT", "glossary": "ABEFLNPRTVW", "appendices": "ABEFILNPRTVW", "preface": "E", "index-pages": "ABEFLNPRTVW"}
# capitals that are quantities inside the figures of a chapter
FIGCAPS = {**CAPS, "fy1": "ENP", "qf5": "CDEVW"}

GREEK = "αβγδεζηθκλμνξρστφϕχψωħ"            # pi and the Greek capitals stay upright
LET = r"A-Za-zÀ-ÖØ-öø-ĦĨ-žα-ωϕħµ"
SUBROMAN = set("eghifcBsp")                # electron, gap, hole, initial, final, correlation, Boltzmann, spring, proton
UNIT1 = set("mJVKTWNCgAu")                 # one-letter units; s is always a unit or an orbital here
UNITTXT = r"(?:kg|[kMGmnpfµμ]?(?:m|s|J|eV|V|W|N|K|Hz|T|C))(?:\^?[−-]?\d+|[²³]|⁻¹)?"
# products and differentials written without a space
RUNS = ("dx dk dr du dE dV dP dφ hf hc ikx iφ iθ iχ iy iE ik ke mke κa κx κd πr πa πx πf mv mr ma mb mL mω δk δB δT "
        "σt kx nλ λL γBτ γB nπx fλ cx Np Nφ ax xy Eψ Vψ rψ βr μω στ mgh kA ħω ħk ħΔk iħ δφ").split()
RUN = re.compile(r"(?<![%s])(?:%s)(?![%s'’])" % (LET, "|".join(sorted(RUNS, key=len, reverse=True)), LET))
FUN = re.compile(r"(?<![%s])(sin|cos|tan)([θφαβ])" % LET)
SYM = re.compile(r"(?<![%s&#'’])[A-Za-z%s](?![%s'’])" % (LET, GREEK, LET))
TOK = re.compile(r"(<[^>]+>)")
BLOCK = re.compile(r"(<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<head>.*?</head>|<title>.*?</title>|<!--.*?-->)", re.S)
VOID = {"br", "img", "input", "hr", "wbr", "meta", "link"}
SKIP = {"nav", "canvas", "select", "code", "option"}
SKIPCLS = {"top", "ufbar", "credit", "coin", "azbar", "letter", "reading", "eqn", "L", "snum"}
IT = ("<var>", "</var>")

def _ital(s, tag=IT):
    """Italic for each letter of a product, except a differential d, the unit i, and pi."""
    out = ""
    for n, c in enumerate(s):
        roman = c in "iπΔ" or (c == "d" and n == 0 and len(s) == 2)
        out += c if roman else tag[0] + c + tag[1]
    return out.replace(tag[1] + tag[0], "")

def _decide(w, before, rest, caps, sub, eq, pid):
    """True if the single letter w is a quantity. before and rest are the plain text around it."""
    if w == "i" and sub: return pid in ("qf2", "appendices")                       # an index that is summed over
    if w == "e" and pid == "appendices" and (before.endswith("h, ") or before == rest.strip() == ""): return True   # the elementary charge
    if w == "u" and pid == "appendices" and before == rest.strip() == "": return False          # the atomic mass unit
    if w in "ei": return False
    if w == "d" and re.match(r"\s?[²2]?\s?[ψuf]?/d", rest): return False            # a derivative d/dx
    if sub and w == "n" and before.endswith("m"): return False                     # neutron mass
    if sub: return w not in SUBROMAN and not (w.isupper() and w not in caps)
    if w == "A" and re.search(r"\b(?:amplitude|length) $", before): return True     # a wave of amplitude A
    if w.isupper() and w.isascii() and w not in caps: return False
    if eq:
        return not (w == "a" and rest.startswith(" cycle"))
    if w == "s":                                                                # a second, or a score or a length s
        return pid in ("hs2", "qf2") and not re.search(r"\d[\s\u00a0]$|[A-Za-zµ][/·]$|[\s·][mk]$", before) \
            and bool(re.search(r"[=×−+(]\s?$", before) or re.match(r"\s?[=×≈(]", rest))
    if w in "pd" and (pid == "qf6" or (pid in ("glossary", "index-pages") and re.search(r"(s, |p and )$", before))): return False   # orbitals
    if w == "u" and pid == "qf5": return False                                     # the atomic mass unit
    if w in "mVTJKuW" and (rest.startswith("/s") or before in (" ", "\u00a0") and not re.match(r"\s?[=≈]", rest) and pid != "appendices"
                           or before.endswith("kg/") or (pid == "qf2" and before.endswith("1/√"))): return False
    if pid == "bits" and w == "B": return before.endswith("field ")                 # not the qubit B
    if pid == "bits" and w == "T": return bool(re.match(r"[₁₂2]|\s?ln| the temp", rest))   # not the T gate
    if w in UNIT1 and not re.match(r"\s?(?:Δ|KE)", rest) and (re.search(r"[\d½][\s\u00a0]$", before) or re.search(r"\d[\s\u00a0]?" + UNITTXT + r"[/·\s\u00a0]$", before)
                       or re.search(r"(?:per|in|GHz/|[JNW]/|kg·)\s?$", before) and w in "mTJK" and not re.match(r"\s*[=(]", rest)):
        return False
    if w in "CD" and pid == "qf5": return bool(re.match(r"\s?e", rest)) or before.endswith("= ") and False
    if w == "T" and "S," in before[-4:]: return False                              # the gates X, Z, H, S, T
    if w == "A" and pid == "fy1": return before.endswith("stretch ") or before.endswith("k")
    if w in "aAI":
        r = rest.lstrip()
        if w == "a" and re.match(r"(cos|sin|a|AND|NAND|XOR|OR) ", r): return True
        if re.match(r"(★|0-or|1-|–Z)", r) or before.endswith("lectron "): return False
        if r[:1].isalpha():                                    # no article stands before these words
            return bool(re.match(r"(is|be|are|and|or|in|at|of|to|from|stays|for|with|as|sin|cos)\b", r) or re.match(r"e(?:ik|i[φθ]|−|\^|κ)", r))
        if not r: return rest == "" or "\n" in rest                                # an article never ends a block
        if r[0] in "“\"‘([": return w == "A" and r[0] == "("                       # A(k)
        if w in "aA" and rest[0].isspace() and re.match(r"[−+]?\d", r, re.A): return False
    return True

def _text(t, before, rest, caps, sub, eq, pid, tag=IT, log=None):
    """One run of text. before and rest are the plain text around it."""
    marks = []
    def keep(s):
        marks.append(s); return chr(0xE000 + len(marks) - 1)
    t0 = t
    t = re.sub(r"&\w+;", lambda m: keep(m[0]), t)
    if tag is IT and not eq:                          # a ket such as |−⟩ stays on one line, and so does x with its =
        t = re.sub(r"\|[+−]i?⟩", lambda m: keep('<span class="nb">%s</span>' % m[0]), t)
        t = re.sub(r"(?<=\S) (?=[=≈] )", "\u00a0", t)
    t = FUN.sub(lambda m: m[1] + keep(tag[0] + m[2] + tag[1]), t)
    t = RUN.sub(lambda m: keep(_ital(m[0], tag)), t)
    if eq: t = re.sub(r"(?<=2)mW\b", lambda m: keep(_ital("mW", tag)), t)
    def one(m):
        a, b = m.start(), m.end()
        yes = _decide(m[0], before + t[:a], t[b:] + rest, caps, sub, eq, pid)
        if log is not None: log.append((m[0], yes, (before + t[:a])[-22:] + "[" + m[0] + "]" + (t[b:] + rest)[:22]))
        return keep(tag[0] + m[0] + tag[1]) if yes else m[0]
    t = SYM.sub(one, t)
    return re.sub("[\ue000-\uf8ff]", lambda m: marks[ord(m[0]) - 0xE000], t)

ENT = {"&psi;": "ψ", "&phi;": "φ", "&theta;": "θ", "&gamma;": "γ", "&tau;": "τ", "&sigma;": "σ", "&alpha;": "α", "&beta;": "β",
       "&delta;": "δ", "&lambda;": "λ", "&kappa;": "κ", "&mu;": "μ", "&omega;": "ω", "&nbsp;": "\u00a0", "&pi;": "π",
       "&minus;": "−", "&times;": "×", "&#10217;": "⟩", "&#10216;": "⟨", "&radic;": "√", "&#8322;": "₂", "&#8321;": "₁", "&Delta;": "Δ"}

def html(s, pid, caps=None, tag=IT, log=None):
    """A piece of HTML: italic variables and curly quotes in its text, nothing changed inside tags."""
    caps = CAPS[pid] if caps is None else caps
    s = re.sub(r"&#?\w+;", lambda m: ENT.get(m[0], m[0]), s)
    parts, stack, plain = TOK.split(s), [], ""
    after = [""] * (len(parts) + 1)                 # plain text following each part
    for i in range(len(parts) - 1, -1, -1):
        p = parts[i]
        if p.startswith("<"):
            brk = re.match(r"</?(?:p|li|div|td|dd|dt|h\d|figcaption|br|hr|section)\b", p)
            after[i] = "\n" if brk else after[i + 1]
        else: after[i] = (p + after[i + 1])[:40]
    prev = " "
    for i, p in enumerate(parts):
        if not p: continue
        if p.startswith("<"):
            m = re.match(r"<(/?)([a-z0-9]+)", p)
            if m and m[1]:
                while stack and stack.pop()[0] != m[2]: pass
            elif m and m[2] not in VOID and not p.endswith("/>"):
                c = re.search(r'class="([^"]*)"', p); c = set((c[1] if c else "").split())
                stack.append((m[2], m[2] in SKIP or bool(c & SKIPCLS), m[2] == "sub", m[2] == "sup", "eq" in c or "inl" in c, "c" in c, m[2] == "var"))
            if re.match(r"</?(?:p|li|div|td|dd|dt|h\d|figcaption|br|section|span|text)\b", p) and not re.match(r"</?span", p): prev, plain = " ", ""
            continue
        eq = any(x[4] for x in stack)
        if not any(x[1] or x[6] for x in stack) and not (eq and any(x[5] for x in stack)):
            sup = bool(stack) and stack[-1][3]
            new = _text(p, plain[-40:], after[i + 1], caps, bool(stack) and stack[-1][2], eq or sup, pid, tag, log)
        else: new = p
        plain += ("^" if stack and stack[-1][3] else "") + p
        # quotation marks
        q, out = None, []
        for t in TOK.split(new):
            if t.startswith("<"): out.append(t); continue
            r = ""
            for c in t:
                if c == '"': c = "“" if prev in " \n\t(\u00a0[—–/" else "”"
                elif c == "'": c = "‘" if prev in " \n\t(\u00a0[“—–" else "’"
                r += c; prev = c
            out.append(r)
        parts[i] = "".join(out)
    return "".join(parts)

def _notation(s, sup, sub):
    """Plain-text powers and subscripts, e^(−κx) and T_φ, as real ones."""
    s = re.sub(r"\^\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)", lambda m: sup % m[1], s)
    s = re.sub(r"(?<![A-Za-hj-z_.])(T|p|d|E|m|τ|ψ)_(φ|c|n|e|xz|yz|xy|x|y|z)(?!\w)", lambda m: m[1] + sub % m[2], s)
    return re.sub(r"τc(?!\w)", "τ" + sub % "c", s)

SVGIT = ('<tspan class="mv">', "</tspan>")

def svg(s, pid, log=None):
    """Labels of a drawn figure."""
    caps = FIGCAPS[pid]
    up = '<tspan dy="-.5em" font-size="72%%">%s</tspan><tspan dy=".36em">\u200b</tspan>'
    dn = '<tspan dy=".28em" font-size="72%%">%s</tspan><tspan dy="-.2em">\u200b</tspan>'
    return re.sub(r"(<text\b[^>]*>)(.*?)(</text>)", lambda m: m[1] + html(_notation(m[2], up, dn), pid, caps, SVGIT, log) + m[3], s, flags=re.S)

STR = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'')

def _jsstr(m, pid, log, quiz=False):
    """One string of HTML in a script. A piece of a tag at either end is left alone."""
    q, s = m[0][0], m[0][1:-1].replace("< ", "&lt; ")
    if not quiz and re.fullmatch(r"[\w -]*", s, re.A): return m[0]                              # a class name, an id or a plain word
    a = re.match(r"[^<>]*>", s); a = a.end() if a else 0
    z = re.search(r"<[^<>]*$", s); z = z.start() if z else len(s)
    if z <= a: return m[0]
    t = s[a:z].replace("\\'", "\x01").replace('\\"', "\x02")
    t = _notation(t, "<sup>%s</sup>", "<sub>%s</sub>")
    t = html(t.replace("\x01", "'").replace("\x02", '"') if q == "'" else t.replace("\x02", '"').replace("\x01", "'"), pid, None, IT, log)
    t = t.replace(q, "\\" + q)                       # only quotes inside tags can be left
    return q + s[:a] + t + s[z:] + q

def script(js, pid, log=None):
    """The quick checks and the readouts, which the page script writes as HTML."""
    k = js.find("quizEngine([")
    head, quiz = (js[:k], js[k:]) if k >= 0 else (js, "")
    # questions, options, solutions and hints; ids, units and types are left alone
    out = []
    for line in quiz.split("\n"):
        pos = 0; new = ""
        for m in STR.finditer(line):
            pre = line[pos:m.start()]
            new += pre
            key = re.search(r"(id|sec|type|unit)\s*:\s*$", line[:m.start()])
            last = line.lstrip().startswith("],")
            new += m[0] if key or last else _jsstr(m, pid, log, True)
            pos = m.end()
        out.append(new + line[pos:])
    quiz = "\n".join(out)
    # statements of the form x.innerHTML = ... ; and any other string that holds HTML
    def loose(code):
        return STR.sub(lambda x: _jsstr(x, pid, log) if re.search(r"<(?:sup|sub|span|br|b)\b|&nbsp;", x[0]) else x[0], code)
    res, pos = "", 0
    for m in re.finditer(r"\.innerHTML\s*=(?!=)", head):
        if m.start() < pos: continue
        i, depth = m.end(), 0
        while i < len(head):
            c = head[i]
            if c in "\"'":
                x = STR.match(head, i)
                if x: i = x.end(); continue
            if c == "`": i = head.index("`", i + 1) + 1; continue
            if c in "([{": depth += 1
            elif c in ")]}":
                depth -= 1
                if depth < 0: break
            elif c == ";" and depth == 0: break
            i += 1
        res += loose(head[pos:m.end()]) + STR.sub(lambda x: _jsstr(x, pid, log), head[m.end():i]); pos = i
    return res + loose(head[pos:]) + quiz

def page(s, pid, log=None):
    """A finished page. In the instructor guide each section uses its own chapter's letters."""
    held = []
    def hold(m):
        t = m[0]
        if t.startswith("<svg"): t = svg(t, pid, log)
        elif t.startswith("<script") and "src=" not in t[:60]: t = script(t, pid, log)
        held.append(t); return "<hold%d/>" % (len(held) - 1)
    s = html(BLOCK.sub(hold, s), pid, None, IT, log)
    return re.sub(r"<hold(\d+)/>", lambda m: held[int(m[1])], s)

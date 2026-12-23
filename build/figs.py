"""SVG figures for the first-year qubit pages. Colors come from CSS classes in
quantum-firstyear.css (ink, zero, one, phase, rule, fill-*) so they follow light and dark mode.
Each function returns an <svg> string; build.py drops them into the page templates."""
from math import cos, sin, radians, sqrt, atan2, degrees

def arrowhead(x1, y1, x2, y2, cls, size=11):
    """Filled triangle at (x2, y2) pointing along the segment."""
    a = atan2(y2 - y1, x2 - x1)
    p1 = (x2 - size * cos(a - 0.4), y2 - size * sin(a - 0.4))
    p2 = (x2 - size * cos(a + 0.4), y2 - size * sin(a + 0.4))
    return f'<path class="{cls}" d="M{x2:.1f},{y2:.1f} L{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f} Z"/>'

def arrow(x1, y1, x2, y2, cls="ink", w=2.5, fill=None, dash=None):
    fill = fill or ("fill-" + cls if cls in ("zero", "one", "phase") else "fill-ink")
    d = f' stroke-dasharray="{dash}"' if dash else ""
    # stop the shaft short of the tip so the line end does not poke through the head
    a = atan2(y2 - y1, x2 - x1)
    xs, ys = x2 - 7 * cos(a), y2 - 7 * sin(a)
    return (f'<line class="{cls}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{xs:.1f}" y2="{ys:.1f}" stroke-width="{w}"{d}/>'
            + arrowhead(x1, y1, x2, y2, fill))

def line(x1, y1, x2, y2, cls="ink", w=1.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line class="{cls}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke-width="{w}"{d}/>'

def text(x, y, s, cls="", anchor="middle", extra=""):
    c = f' class="{cls}"' if cls else ""
    return f'<text{c} x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" dominant-baseline="middle"{extra}>{s}</text>'

def arc(cx, cy, r, a0, a1, cls="phase", w=2):
    """Arc from angle a0 to a1 (degrees, counter-clockwise on screen means negative y)."""
    x0, y0 = cx + r * cos(radians(a0)), cy - r * sin(radians(a0))
    x1, y1 = cx + r * cos(radians(a1)), cy - r * sin(radians(a1))
    large = 1 if abs(a1 - a0) > 180 else 0
    sweep = 0 if a1 > a0 else 1
    return f'<path class="{cls}" stroke-width="{w}" d="M{x0:.1f},{y0:.1f} A{r},{r} 0 {large} {sweep} {x1:.1f},{y1:.1f}"/>'

def svg(w, h, body, label):
    return f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{body}</svg>'


# ---------------------------------------------------------------- page 1
def fig_bit_tree():
    b = []
    X = [40, 190, 340, 490]
    leaves = [25 + 30 * k for k in range(8)]
    lvl2 = [(leaves[2 * k] + leaves[2 * k + 1]) / 2 for k in range(4)]
    lvl1 = [(lvl2[0] + lvl2[1]) / 2, (lvl2[2] + lvl2[3]) / 2]
    root = (lvl1[0] + lvl1[1]) / 2
    b.append(text(X[0] - 6, root - 22, "start", "small"))
    b.append(f'<circle class="fill-ink" cx="{X[0]}" cy="{root}" r="5"/>')
    def edge(x0, y0, x1, y1, bit):
        cls = "zero" if bit == 0 else "one"
        b.append(line(x0, y0, x1, y1, cls, 2))
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        if bit == 0:
            b.append(text(mx - 4, my - 11, "0", "t-zero small"))
        else:
            b.append(text(mx + 4, my + 13, "1", "t-one small"))
    for i, y in enumerate(lvl1):
        edge(X[0], root, X[1], y, i)
        b.append(f'<circle class="fill-ink" cx="{X[1]}" cy="{y}" r="4"/>')
    for i, y in enumerate(lvl2):
        edge(X[1], lvl1[i // 2], X[2], y, i % 2)
        b.append(f'<circle class="fill-ink" cx="{X[2]}" cy="{y}" r="4"/>')
    for i, y in enumerate(leaves):
        edge(X[2], lvl2[i // 2], X[3], y, i % 2)
        b.append(f'<circle class="fill-ink" cx="{X[3]}" cy="{y}" r="4"/>')
        b.append(text(X[3] + 16, y, format(i, "03b"), "", "start"))
    for x, lab in zip(X[1:], ["first bit", "second bit", "third bit"]):
        b.append(text(x, 254, lab, "small"))
    b.append(text(600, 130, "8 patterns", "t-zero", "middle"))
    return svg(660, 268, "".join(b), "A tree that doubles at each bit: 2 paths, then 4, then 8 patterns from 000 to 111")


def fig_malus(alpha=35):
    b = []
    O = (110, 236)
    E = 300
    ux, uy = cos(radians(alpha)), -sin(radians(alpha))
    # horizontal reference
    b.append(line(O[0] - 30, O[1], O[0] + 440, O[1], "grid", 1.5))
    # polarizer axis, long dashed line
    L = 400
    b.append(line(O[0] - 40 * ux, O[1] - 40 * uy, O[0] + L * ux, O[1] + L * uy, "phase", 2, "8 6"))
    b.append(text(O[0] + 330 * ux - 12, O[1] + 330 * uy, "polarizer axis", "t-phase", "end"))
    # incoming field
    tip = (O[0] + E, O[1])
    b.append(arrow(O[0], O[1], tip[0], tip[1], "ink", 3))
    b.append(text(O[0] + E / 2, O[1] + 24, "E  (incoming field)", ""))
    # projection
    proj = E * cos(radians(alpha))
    P = (O[0] + proj * ux, O[1] + proj * uy)
    b.append(line(tip[0], tip[1], P[0], P[1], "rule", 1.5, "4 4"))
    # right-angle mark at P
    s = 12
    vx, vy = (tip[0] - P[0]), (tip[1] - P[1])
    n = sqrt(vx * vx + vy * vy); vx, vy = vx / n, vy / n
    q1 = (P[0] - s * ux, P[1] - s * uy); q2 = (q1[0] + s * vx, q1[1] + s * vy); q3 = (P[0] + s * vx, P[1] + s * vy)
    b.append(f'<path class="rule" stroke-width="1.3" d="M{q1[0]:.1f},{q1[1]:.1f} L{q2[0]:.1f},{q2[1]:.1f} L{q3[0]:.1f},{q3[1]:.1f}"/>')
    b.append(arrow(O[0], O[1], P[0], P[1], "zero", 4))
    mid = (O[0] + proj * 0.55 * ux, O[1] + proj * 0.55 * uy)
    b.append(text(mid[0] - 22, mid[1] - 24, "E cos α", "t-zero big", "end"))
    b.append(text(mid[0] - 22, mid[1] - 2, "(what gets through)", "small", "end"))
    b.append(arc(O[0], O[1], 70, 0, alpha, "phase", 2))
    b.append(text(O[0] + 86 * cos(radians(alpha / 2)), O[1] - 86 * sin(radians(alpha / 2)), "α", "t-phase big"))
    b.append(f'<circle class="fill-ink" cx="{O[0]}" cy="{O[1]}" r="4"/>')
    return svg(600, 268, "".join(b), "The incoming field E, the polarizer axis at angle alpha, and the part of the field along the axis, E cos alpha")


def fig_axis():
    """Two polarizers. Top, what you see with two filters over a lamp: where they overlap the light is
    as bright as one filter (axes parallel), half as bright (45 degrees) or dark (crossed). Bottom, why:
    the field that leaves the first filter, split into the part along the second filter's axis, which
    passes, and the part across it, which is absorbed."""
    LAMP, b = "#fff4cc", []
    b.append(text(14, 18, "what you see, two filters over a lamp", "small", "start"))
    b.append(text(14, 256, "why, the field that reaches the second filter", "small", "start"))
    cases = [(110, 0, "axes parallel", ["overlap as bright", "as one filter"], ["all of the field passes"]),
             (320, 45, "axes at 45°", ["overlap half as bright", "as one filter"], ["0.71 of the field passes,", "which is half of its light"]),
             (530, 90, "axes crossed", ["overlap dark"], ["nothing passes"])]
    r, off, L = 42, 21, 80
    for i, (x0, a, title, see, why) in enumerate(cases):
        y0 = 98
        ca, sa = cos(radians(a)), sin(radians(a))
        b.append(f'<rect x="{x0 - 96}" y="{y0 - 64}" width="192" height="128" rx="6" style="fill:{LAMP};stroke:var(--rule-strong)"/>')
        xa, xb = x0 - off, x0 + off
        cid = f"pz{i}"
        b.append(f'<clipPath id="{cid}a"><circle cx="{xa}" cy="{y0}" r="{r}"/></clipPath><clipPath id="{cid}b"><circle cx="{xb}" cy="{y0}" r="{r}"/></clipPath>')
        # each filter alone passes half of the lamp's light
        for xc in (xa, xb):
            b.append(f'<circle cx="{xc}" cy="{y0}" r="{r}" style="fill:#000;fill-opacity:0.5;stroke:none"/>')
        # the overlap passes half times cos^2 of the angle between the axes
        bright = 0.5 * ca * ca
        b.append(f'<g clip-path="url(#{cid}a)"><circle cx="{xb}" cy="{y0}" r="{r}" style="fill:{LAMP};stroke:none"/>'
                 f'<circle cx="{xb}" cy="{y0}" r="{r}" style="fill:#000;fill-opacity:{1 - bright:.2f};stroke:none"/></g>')
        # lines on each filter run along its axis, vertical for the first one
        for xc, cid2, ang in ((xa, cid + "a", 0), (xb, cid + "b", a)):
            ux, uy = sin(radians(ang)), -cos(radians(ang))
            vx, vy = -uy, ux
            g = []
            for k in range(-5, 6):
                cx, cy = xc + k * 8 * vx, y0 + k * 8 * vy
                g.append(f'<line x1="{cx - 60 * ux:.1f}" y1="{cy - 60 * uy:.1f}" x2="{cx + 60 * ux:.1f}" y2="{cy + 60 * uy:.1f}"/>')
            b.append(f'<g clip-path="url(#{cid2})" style="stroke:#000;stroke-opacity:0.35;stroke-width:1">' + "".join(g) + '</g>')
            b.append(f'<circle cx="{xc}" cy="{y0}" r="{r}" style="fill:none;stroke:#444;stroke-width:1.2"/>')
        b.append(text(x0, 180, title, "t-phase small"))
        for j, t in enumerate(see):
            b.append(text(x0, 198 + 16 * j, t, "small"))
        # why: the field leaving the first filter is vertical, length L
        y1 = 374
        ux, uy = sa, -ca              # along the second filter's axis
        vx, vy = -ca, -sa             # across it
        b.append(line(x0 - 76 * ux, y1 - 76 * uy, x0 + 96 * ux, y1 + 96 * uy, "phase", 1.6, "6 4"))
        b.append('<g style="opacity:0.4">' + arrow(x0, y1, x0, y1 - L, "ink", 7) + '</g>')
        pa, pc = L * ca, L * sa
        if pa > 1 and pc > 1:
            b.append(line(x0, y1 - L, x0 + pa * ux, y1 + pa * uy, "rule", 1.2, "3 3"))
            b.append(line(x0, y1 - L, x0 + pc * vx, y1 + pc * vy, "rule", 1.2, "3 3"))
        if pc > 1:
            b.append(arrow(x0, y1, x0 + pc * vx, y1 + pc * vy, "muted", 2.6, fill="fill-muted", dash="5 3"))
            tx, ty = x0 + (pc + 14) * vx, y1 + (pc + 14) * vy
            b.append(text(tx - (6 if a == 45 else 0), ty - (6 if a == 90 else 0), "absorbed", "t-muted small", "end" if a == 45 else "middle"))
        if pa > 1:
            b.append(arrow(x0, y1, x0 + pa * ux, y1 + pa * uy, "zero", 3.2))
            tx, ty = x0 + (pa + 12) * ux, y1 + (pa + 12) * uy
            b.append(text(tx + (4 if a == 45 else 0), ty - (6 if a == 0 else 0), "passes", "t-zero small", "start" if a == 45 else "middle"))
        b.append(f'<circle class="fill-ink" cx="{x0}" cy="{y1}" r="2.5"/>')
        for j, t in enumerate(why):
            b.append(text(x0, 474 + 16 * j, t, "small"))
    return svg(640, 506, "".join(b), "Two polarizing filters over a lamp, in three cases. With the axes parallel the overlap is as bright as one filter. With the axes at 45 degrees the overlap is half as bright. With the axes crossed the overlap is dark. Below each case, the field that leaves the first filter is split into a part along the second filter's axis, which passes, and a part across it, which is absorbed")


def fig_unit_circle():
    b = []
    cx, cy, R = 220, 210, 160
    a, bb = 0.6, 0.8
    b.append(f'<circle class="grid" cx="{cx}" cy="{cy}" r="{R}" stroke-width="1.5"/>')
    b.append(arrow(cx - 20, cy, cx + R + 40, cy, "ink", 1.6))
    b.append(arrow(cx, cy + 20, cx, cy - R - 40, "ink", 1.6))
    b.append(text(cx + R + 50, cy, "|0⟩  horizontal", "", "start"))
    b.append(text(cx + 12, cy - R - 34, "|1⟩  vertical", "", "start"))
    tip = (cx + R * a, cy - R * bb)
    b.append(line(tip[0], tip[1], tip[0], cy, "zero", 1.6, "5 4"))
    b.append(line(tip[0], tip[1], cx, tip[1], "one", 1.6, "5 4"))
    b.append(arrow(cx, cy, tip[0], tip[1], "phase", 4))
    b.append(text(tip[0] + 14, tip[1] - 12, "|ψ⟩", "t-phase big", "start"))
    b.append(f'<line class="zero" x1="{cx}" y1="{cy}" x2="{tip[0]:.1f}" y2="{cy}" stroke-width="6" stroke-linecap="round"/>')
    b.append(f'<line class="one" x1="{cx}" y1="{cy}" x2="{cx}" y2="{tip[1]:.1f}" stroke-width="6" stroke-linecap="round"/>')
    b.append(text((cx + tip[0]) / 2, cy + 24, "a = 0.6", "t-zero"))
    b.append(text(cx - 12, (cy + tip[1]) / 2, "b = 0.8", "t-one", "end"))
    b.append(arc(cx, cy, 46, 0, degrees(atan2(bb, a)), "phase", 2))
    b.append(text(cx + 64, cy - 30, "α", "t-phase"))
    b.append(text(cx - R + 10, cy - R + 20, "radius 1", "small", "start"))
    b.append(text(470, 300, "a² + b² = 0.36 + 0.64 = 1", "", "middle"))
    return svg(640, 330, "".join(b), "A unit circle with the state arrow psi at 53 degrees, its horizontal component a = 0.6 and vertical component b = 0.8")


def polarizer_disk(cx, cy, r, ang, cls="phase", label=None):
    """Face-on polarizer: a circle with lines parallel to its axis at angle ang (degrees)."""
    b = [f'<circle class="fill-surface" cx="{cx}" cy="{cy}" r="{r}" stroke-width="1.5"/>']
    ux, uy = cos(radians(ang)), -sin(radians(ang))
    vx, vy = -uy, ux
    for k in (-2, -1, 0, 1, 2):
        off = k * r * 0.33
        half = sqrt(max(r * r - off * off, 0)) * 0.92
        x0, y0 = cx + off * vx - half * ux, cy + off * vy - half * uy
        x1, y1 = cx + off * vx + half * ux, cy + off * vy + half * uy
        b.append(line(x0, y0, x1, y1, cls, 2.2 if k == 0 else 1.1))
    if label:
        b.append(text(cx, cy + r + 18, label, "small"))
    return "".join(b)


def fig_three_polarizers():
    b = []
    rows = [(70, False), (210, True)]
    for y, middle in rows:
        b.append(text(20, y - 46, "with a middle filter at 45°" if middle else "two filters only", "t-muted", "start"))
        b.append(text(48, y, "photon", "small"))
        b.append(f'<circle class="fill-zero" cx="48" cy="{y - 18}" r="6"/>')
        xs = [140, 300, 460] if middle else [140, 460]
        angs = [0, 45, 90] if middle else [0, 90]
        labs = ["0°", "45°", "90°"] if middle else ["0°", "90°"]
        b.append(arrow(70, y, xs[0] - 34, y, "ink", 2))
        for i, (x, a, lab) in enumerate(zip(xs, angs, labs)):
            b.append(polarizer_disk(x, y, 28, a, "phase", lab))
        probs = ["1", "½", "¼"] if middle else ["1", "0"]
        for i in range(len(xs) - 1):
            x0, x1 = xs[i] + 34, xs[i + 1] - 34
            b.append(arrow(x0, y, x1, y, "zero" if probs[i] != "0" else "rule", 2))
            b.append(text((x0 + x1) / 2, y - 16, f"P = {probs[i]}", "t-zero small"))
        x0 = xs[-1] + 34
        b.append(arrow(x0, y, 560, y, "zero" if probs[-1] != "0" else "rule", 2))
        b.append(text((x0 + 560) / 2, y - 16, f"P = {probs[-1]}", "t-zero small" if probs[-1] != "0" else "t-one small"))
        b.append(f'<rect class="fill-surface" x="566" y="{y - 20}" width="40" height="40" rx="4" stroke-width="1.5"/>')
        b.append(text(586, y + 34, "detector", "small"))
        b.append(text(586, y, "✓" if middle else "✗", "t-zero" if middle else "t-one"))
    return svg(640, 268, "".join(b), "Top row: filters at 0 and 90 degrees pass nothing. Bottom row: adding a 45 degree filter between them lets one quarter through")


def fig_plus_minus():
    b = []
    def panel(cx, cy, ang, name, sign):
        R = 110
        b.append(f'<circle class="grid" cx="{cx}" cy="{cy}" r="{R}" stroke-width="1.2"/>')
        b.append(line(cx - R - 10, cy, cx + R + 14, cy, "rule", 1.2))
        b.append(line(cx, cy + R + 10, cx, cy - R - 14, "rule", 1.2))
        b.append(text(cx + R + 18, cy, "|0⟩", "small", "start"))
        b.append(text(cx, cy - R - 24, "|1⟩", "small"))
        # diagonal measuring axis at +45
        d = R + 10
        b.append(line(cx - d * 0.7071, cy + d * 0.7071, cx + d * 0.7071, cy - d * 0.7071, "phase", 1.6, "6 5"))
        b.append(text(cx + d * 0.7071 + 4, cy - d * 0.7071 - 10, "45° filter", "t-phase small", "start"))
        ux, uy = cos(radians(ang)), -sin(radians(ang))
        tip = (cx + R * ux, cy + R * uy)
        b.append(line(tip[0], tip[1], tip[0], cy, "zero", 1.4, "4 4"))
        b.append(arrow(cx, cy, tip[0], tip[1], "phase" if sign > 0 else "one", 3.5))
        b.append(text(cx, cy + R + 34, name, "big"))
        b.append(text(tip[0], cy + (18 if ang > 0 else -14), "a = 0.71", "t-zero small"))
    panel(170, 150, 45, "|+⟩ = 0.71|0⟩ + 0.71|1⟩", 1)
    panel(470, 150, -45, "|−⟩ = 0.71|0⟩ − 0.71|1⟩", -1)
    return svg(640, 310, "".join(b), "Two states at plus and minus 45 degrees. Both have horizontal component 0.71, but one lies along the 45 degree filter and the other is perpendicular to it")


def fig_complex_plane():
    b = []
    O = (130, 250)
    s = 44  # pixels per unit
    x, y = 3, 4
    b.append(arrow(O[0] - 30, O[1], O[0] + 6.2 * s, O[1], "ink", 1.6))
    b.append(arrow(O[0], O[1] + 30, O[0], O[1] - 5.2 * s, "ink", 1.6))
    b.append(text(O[0] + 6.2 * s + 8, O[1], "real part", "", "start"))
    b.append(text(O[0] + 12, O[1] - 5.2 * s - 6, "imaginary part", "", "start"))
    for k in range(1, 6):
        b.append(line(O[0] + k * s, O[1] - 5, O[0] + k * s, O[1] + 5, "ink", 1.2))
        b.append(text(O[0] + k * s, O[1] + 18, str(k), "small"))
        b.append(line(O[0] - 5, O[1] - k * s, O[0] + 5, O[1] - k * s, "ink", 1.2))
        b.append(text(O[0] - 14, O[1] - k * s, str(k), "small", "end"))
    tip = (O[0] + x * s, O[1] - y * s)
    b.append(line(tip[0], tip[1], tip[0], O[1], "zero", 1.5, "5 4"))
    b.append(line(tip[0], tip[1], O[0], tip[1], "one", 1.5, "5 4"))
    b.append(arrow(O[0], O[1], tip[0], tip[1], "phase", 3.5))
    b.append(text(tip[0] + 14, tip[1] - 4, "z = 3 + 4i", "t-phase big", "start"))
    b.append(text(O[0] + 1.2 * s + 6, O[1] - 1.6 * s + 14, "|z| = 5", "t-phase", "start"))
    b.append(arc(O[0], O[1], 52, 0, degrees(atan2(y, x)), "phase", 2))
    b.append(text(O[0] + 70, O[1] - 26, "φ", "t-phase big"))
    b.append(text(tip[0], O[1] + 38, "x = 3", "t-zero small"))
    b.append(text(O[0] + 1.5 * s, tip[1] - 12, "y = 4", "t-one small"))
    return svg(560, 300, "".join(b), "The complex number z = 3 + 4i drawn as an arrow from the origin to the point (3, 4), with length 5 and angle phi")


def fig_doubling():
    b = []
    cy, R = 178, 96
    def lab(x, y, ux, uy, s, cls):
        anchor = "start" if ux > 0.3 else ("end" if ux < -0.3 else "middle")
        dy = -16 if uy < -0.3 else (18 if uy > 0.3 else 0)
        dx = 10 if anchor == "start" else (-10 if anchor == "end" else 0)
        b.append(text(x + R * ux + dx, y + R * uy + dy, s, f"t-{cls} small", anchor))
    pts = [(0, "H", "zero"), (45, "D", "phase"), (90, "V", "one"), (135, "A", "phase")]
    # left: polarization directions, angle alpha from horizontal
    cx = 150
    b.append(text(cx, 22, "polarization angle α", "t-muted"))
    b.append(f'<circle class="grid" cx="{cx}" cy="{cy}" r="{R}" stroke-width="1.2"/>')
    for a, nm, cls in pts:
        ux, uy = cos(radians(a)), -sin(radians(a))
        b.append(arrow(cx, cy, cx + R * ux, cy + R * uy, cls, 2.6))
        lab(cx, cy, ux, uy, f"{nm} {a}°", cls)
    # right: a vertical slice of the Bloch sphere, theta from the top
    cx2 = 530
    b.append(text(cx2, 22, "Bloch sphere angle θ = 2α", "t-muted"))
    b.append(f'<circle class="grid" cx="{cx2}" cy="{cy}" r="{R}" stroke-width="1.2"/>')
    for a, nm, cls in pts:
        th = 2 * a
        ux, uy = sin(radians(th)), -cos(radians(th))
        b.append(arrow(cx2, cy, cx2 + R * ux, cy + R * uy, cls, 2.6))
        lab(cx2, cy, ux, uy, f"{nm} {th}°", cls)
    b.append(arrow(300, cy, 352, cy, "ink", 2))
    b.append(text(326, cy - 18, "double", "small"))
    return svg(700, 320, "".join(b), "Left: H, D, V and A polarizations at 0, 45, 90 and 135 degrees. Right: on the Bloch sphere the angles double, so H and V become opposite poles")


# ---------------------------------------------------------------- page 2
def fig_rotation_vs_gate():
    """Hadamard as amplitude recipe: a 2-in 2-out diagram."""
    b = []
    xl, xr = 120, 460
    ys = [80, 200]
    b.append(text(xl, 30, "amplitudes before", "t-muted"))
    b.append(text(xr, 30, "amplitudes after H", "t-muted"))
    for y, lab in zip(ys, ["a", "b"]):
        b.append(f'<rect class="fill-surface" x="{xl - 40}" y="{y - 24}" width="80" height="48" rx="6" stroke-width="1.5"/>')
        b.append(text(xl, y, lab, "big"))
    labs = ["(a + b)/√2", "(a − b)/√2"]
    for y, lab in zip(ys, labs):
        b.append(f'<rect class="fill-surface" x="{xr - 80}" y="{y - 24}" width="160" height="48" rx="6" stroke-width="1.5"/>')
        b.append(text(xr, y, lab, "big"))
    # four arrows with weights. Straight arrows are labeled at their middle, crossing arrows near their start
    pairs = [(0, 0, "+1/√2", "zero"), (1, 0, "+1/√2", "zero"), (0, 1, "+1/√2", "zero"), (1, 1, "−1/√2", "one")]
    for i, j, w, cls in pairs:
        x0, y0 = xl + 42, ys[i]
        x1, y1 = xr - 84, ys[j]
        b.append(arrow(x0, y0, x1, y1, cls, 2))
        if i == j:
            b.append(text((x0 + x1) / 2, y0 + (-13 if i == 0 else 17), w, f"t-{cls} small"))
        else:
            # in the wedge between the crossing line and the straight line it arrives next to
            b.append(text(x1 - 46, y1 + (-13 if j == 1 else 13), w, f"t-{cls} small", "end"))
    b.append(text(xl, 250, "row for |0⟩ on top, |1⟩ below", "small"))
    return svg(620, 270, "".join(b), "The Hadamard recipe: the new top amplitude is a plus b over root 2, the new bottom amplitude is a minus b over root 2")


def fig_paths():
    """Two Hadamards as a path diagram. First-layer edges carry 1/root 2. Second-layer edges are labeled with the
    amplitude of the whole path that ends there: +1/2, +1/2 into |0>, +1/2 and -1/2 into |1>."""
    b = []
    x0, x1, x2 = 70, 300, 560
    y0 = 150
    ys = [70, 230]
    b.append(f'<circle class="fill-zero" cx="{x0}" cy="{y0}" r="7"/>')
    b.append(text(x0, y0 + 26, "start |0⟩", "small"))
    b.append(text(x0, y0 - 24, "amplitude 1", "small"))
    for k, y in enumerate(ys):
        b.append(arrow(x0 + 10, y0, x1 - 10, y, "zero", 2))
        mx, my = (x0 + x1) / 2, (y0 + y) / 2
        b.append(text(mx - 8, my + (-14 if k == 0 else 18), "× 1/√2", "t-zero small", "end"))
        b.append(f'<circle class="fill-ink" cx="{x1}" cy="{y}" r="6"/>')
        b.append(text(x1, y + (-22 if k == 0 else 24), ["|0⟩, amplitude 1/√2", "|1⟩, amplitude 1/√2"][k], "small"))
    # second layer, labeled near the arrival end with the amplitude of the whole path
    edges = [(0, 0, "+1/2", "zero"), (1, 0, "+1/2", "zero"), (0, 1, "+1/2", "zero"), (1, 1, "−1/2", "one")]
    for i, j, lab, cls in edges:
        xa, ya = x1 + 10, ys[i]
        xb, yb = x2 - 10, ys[j]
        b.append(arrow(xa, ya, xb, yb, cls, 2))
        t = 0.82
        mx, my = xa + (xb - xa) * t, ya + (yb - ya) * t
        if i == j:
            dy = -12 if j == 0 else 18
        else:
            dy = 18 if j == 0 else -12
        b.append(text(mx, my + dy, lab, f"t-{cls} small"))
    for k, (lab, res, cls) in enumerate([("|0⟩", "1/2 + 1/2 = 1", "t-zero"), ("|1⟩", "1/2 − 1/2 = 0", "t-one")]):
        y = ys[k]
        b.append(f'<rect class="fill-surface" x="{x2}" y="{y - 24}" width="120" height="48" rx="5" stroke-width="1.5"/>')
        b.append(text(x2 + 60, y - 8, lab, ""))
        b.append(text(x2 + 60, y + 11, res, cls + " small"))
    b.append(text(x1, 290, "after the first H", "t-muted"))
    b.append(text(x2 + 60, 290, "after the second H", "t-muted"))
    return svg(700, 305, "".join(b), "Path diagram for two Hadamards: two paths reach |0> with plus one half each and add to 1; two paths reach |1> with plus and minus one half and cancel")


def fig_mach_zehnder():
    b = []
    # layout: source at left, BS1, mirrors, phase plate on upper arm, BS2, two detectors
    sx, sy = 40, 200
    bs1 = (150, 200)
    m_up = (150, 70)
    m_dn = (430, 200)
    bs2 = (430, 70)
    b.append(text(sx + 6, sy + 30, "photon in", "small"))
    b.append(f'<circle class="fill-zero" cx="{sx + 6}" cy="{sy}" r="6"/>')
    b.append(arrow(sx + 14, sy, bs1[0] - 16, sy, "zero", 2))
    def splitter(x, y, lab):
        d = 20
        b.append(f'<rect class="fill-surface" x="{x - d}" y="{y - d}" width="{2 * d}" height="{2 * d}" stroke-width="1.5" transform="rotate(45 {x} {y})"/>')
        b.append(line(x - d, y + d, x + d, y - d, "phase", 2))
        b.append(text(x, y + 38, lab, "small"))
    def mirror(x, y):
        b.append(line(x - 18, y + 18, x + 18, y - 18, "ink", 5))
        b.append(text(x, y + (-30 if y < 150 else 32), "mirror", "small"))
    # paths
    b.append(arrow(bs1[0], bs1[1] - 18, m_up[0], m_up[1] + 18, "zero", 2))
    b.append(arrow(bs1[0] + 18, bs1[1], m_dn[0] - 18, m_dn[1], "zero", 2))
    b.append(arrow(m_up[0] + 18, m_up[1], bs2[0] - 18, bs2[1], "zero", 2))
    b.append(arrow(m_dn[0], m_dn[1] - 18, bs2[0], bs2[1] + 18, "zero", 2))
    splitter(*bs1, "beam splitter 1")
    splitter(*bs2, "")
    b.append(text(bs2[0] + 30, bs2[1] + 30, "beam splitter 2", "small", "start"))
    mirror(*m_up)
    mirror(*m_dn)
    # phase plate on upper arm
    px = 290
    b.append(f'<rect class="fill-surface" x="{px - 22}" y="{m_up[1] - 18}" width="44" height="36" rx="3" stroke-width="1.5"/>')
    b.append(text(px, m_up[1], "φ", "t-phase big"))
    b.append(text(px, m_up[1] - 32, "delay (phase φ)", "t-phase small"))
    b.append(text(290, 136, "upper path, called 1", "t-muted small"))
    b.append(text(290, 222, "lower path, called 0", "t-muted small"))
    # detectors
    b.append(arrow(bs2[0] + 18, bs2[1], 560, bs2[1], "zero", 2))
    b.append(arrow(bs2[0], bs2[1] - 18, bs2[0], 18, "one", 2))
    b.append(f'<rect class="fill-surface" x="562" y="{bs2[1] - 18}" width="56" height="36" rx="4" stroke-width="1.5"/>')
    b.append(text(590, bs2[1], "D0", "t-zero"))
    b.append(f'<rect class="fill-surface" x="{bs2[0] - 28}" y="-20" width="56" height="36" rx="4" stroke-width="1.5"/>')
    b.append(text(bs2[0], -2, "D1", "t-one"))
    return svg(640, 300, '<g transform="translate(0,40)">' + "".join(b) + '</g>', "A Mach-Zehnder interferometer: a beam splitter, two paths with a delay on the upper one, mirrors, a second beam splitter and two detectors D0 and D1")


def sine_path(x0, x1, y0, amp, cycles, shift_deg=0, n=160):
    pts = []
    for i in range(n + 1):
        u = i / n
        x = x0 + (x1 - x0) * u
        y = y0 - amp * sin(2 * 3.141592653589793 * cycles * u + radians(shift_deg))
        pts.append(f"{x:.1f},{y:.1f}")
    return "M" + " L".join(pts)


def fig_waveplate():
    """Side view: the part of the field along the plate's axis passes unchanged, the part across it falls behind."""
    b = []
    yA, yB = 80, 200
    xp0, xp1 = 300, 340
    b.append(f'<rect class="fill-soft" x="{xp0}" y="30" width="{xp1 - xp0}" height="220" rx="3"/>')
    b.append(f'<rect class="rule" x="{xp0}" y="30" width="{xp1 - xp0}" height="220" rx="3" fill="none" stroke-width="1.2"/>')
    b.append(text((xp0 + xp1) / 2, 268, "wave plate", "small"))
    go = 360 * 2.5 * (xp1 - 30) / (xp0 - 30)       # the phase the wave would have behind the plate without it
    for y, cls, lab, shift in [(yA, "zero", "part along the plate axis", go), (yB, "one", "part across the plate axis", go + 180)]:
        b.append(line(30, y, 620, y, "grid", 1))
        b.append(f'<path class="{cls}" stroke-width="2.4" d="{sine_path(30, xp0, y, 34, 2.5)}"/>')
        b.append(f'<path class="{cls}" stroke-width="2.4" d="{sine_path(xp1, 620, y, 34, 2.5, shift + 0)}"/>')
        b.append(text(30, y - 50, lab, f"t-{cls} small", "start"))
    # mark the delay on the lower wave
    b.append(text(352, yB + 50, "half a cycle behind, sign flipped", "t-one small", "start"))
    b.append(text(352, yA + 50, "unchanged", "t-zero small", "start"))
    b.append(arrow(560, 18, 616, 18, "ink", 1.6))
    b.append(text(552, 18, "light travels", "small", "end"))
    return svg(640, 290, "".join(b), "A wave plate seen from the side. The part of the field along the axis passes unchanged. The part across the axis comes out half a cycle behind, with its sign flipped")


def fig_mirror():
    """A half-wave plate mirrors the polarization across its axis. With the axis at 22.5 degrees this is the H gate."""
    b = []
    def panel(cx, cy, gamma, title, pairs):
        R = 100
        b.append(text(cx, 22, title, "t-muted"))
        b.append(f'<circle class="grid" cx="{cx}" cy="{cy}" r="{R}" stroke-width="1.2"/>')
        ux, uy = cos(radians(gamma)), -sin(radians(gamma))
        b.append(line(cx - (R + 18) * ux, cy - (R + 18) * uy, cx + (R + 18) * ux, cy + (R + 18) * uy, "phase", 2, "7 5"))
        b.append(text(cx + (R + 24) * ux, cy + (R + 24) * uy - 12, "axis", "t-phase small", "start"))
        for a_in, a_out, lab_in, lab_out in pairs:
            vx, vy = cos(radians(a_in)), -sin(radians(a_in))
            wx, wy = cos(radians(a_out)), -sin(radians(a_out))
            b.append(arrow(cx, cy, cx + R * vx, cy + R * vy, "zero", 2.6))
            b.append(arrow(cx, cy, cx + R * wx, cy + R * wy, "one", 2.6, dash="6 4"))
            b.append(text(cx + (R + 16) * vx, cy + (R + 16) * vy, lab_in, "t-zero small", "start" if vx > 0.3 else ("end" if vx < -0.3 else "middle")))
            b.append(text(cx + (R + 16) * wx, cy + (R + 16) * wy + (8 if wy > 0 else 0), lab_out, "t-one small", "start" if wx > 0.3 else ("end" if wx < -0.3 else "middle")))
    panel(170, 160, 0, "axis at 0°: the Z gate", [(53.13, -53.13, "in 53°", "out −53°")])
    panel(500, 160, 22.5, "axis at 22.5°: the H gate", [(0, 45, "in |0⟩", "out |+⟩")])
    return svg(680, 290, "".join(b), "Left: a half-wave plate with its axis at 0 degrees mirrors 53 degrees to minus 53 degrees. Right: with the axis at 22.5 degrees it mirrors horizontal to 45 degrees")


def fig_interference():
    b = []
    for k, (ph, title, cls) in enumerate([(0, "in step, φ = 0°", "zero"), (90, "φ = 90°", "phase"), (180, "opposite, φ = 180°", "one")]):
        x0 = 20 + k * 215
        x1 = x0 + 190
        b.append(text((x0 + x1) / 2, 14, title, "t-muted small"))
        y1, y2, y3 = 76, 150, 240
        for y in (y1, y2, y3):
            b.append(line(x0, y, x1, y, "grid", 1))
        b.append(f'<path class="zero" stroke-width="2" d="{sine_path(x0, x1, y1, 22, 1.5)}"/>')
        b.append(f'<path class="zero" stroke-width="2" d="{sine_path(x0, x1, y2, 22, 1.5, ph)}"/>')
        amp = 2 * abs(cos(radians(ph / 2)))
        b.append(f'<path class="phase" stroke-width="2.8" d="{sine_path(x0, x1, y3, 22 * amp, 1.5, ph / 2)}"/>')
        b.append(text(x0 - 2, y1 - 32, "wave 1", "small", "start"))
        b.append(text(x0 - 2, y2 - 32, "wave 2", "small", "start"))
        b.append(text(x0 - 2, y3 - 54, "sum", "t-phase small", "start"))
        b.append(text((x0 + x1) / 2, 306, f"sum amplitude {amp:.2f}".replace("0.00", "0").replace("2.00", "2"), "t-phase small"))
        b.append(text((x0 + x1) / 2, 324, f"intensity × {amp * amp:.0f}" if abs(amp * amp - round(amp * amp)) < 1e-6 else f"intensity × {amp * amp:.1f}", "t-phase small"))
    return svg(660, 334, "".join(b), "Two equal waves added. In step they double. A quarter cycle apart they give 1.41 times one wave. Opposite they cancel")

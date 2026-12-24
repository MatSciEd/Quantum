"""The drawn figures for a phone. Each figure of figs.py and figs_qf.py is 560 to 700 units wide, so on a
phone its labels would shrink to half size. Here is a second drawing of each one, 350 units wide, which is
about the width of the text on a phone, so its labels keep their size. build.py puts both into the page,
and quantum-firstyear.css shows the one that fits. A function here has the name of the wide figure and
returns the height and the drawing. The description for screen readers is taken from the wide figure."""
import re
import story_pics
from math import cos, sin, tan, radians, sqrt, atan2, degrees, pi, exp
from figs import arrow, line, text, arc, sine_path, polarizer_disk
from figs_qf import _curve, _barrier_psi, slit_panels

W = 350


def pair(wide, name):
    """The wide drawing of a figure, followed by its phone drawing if there is one."""
    s = wide()
    f = globals().get(name)
    if f is None:
        return s
    h, body = f()
    label = re.search(r'aria-label="([^"]*)"', s).group(1)
    label = label.replace("Left:", "Top:").replace("Right:", "Bottom:")      # the panels are stacked
    return (s.replace("<svg ", '<svg class="fw" ', 1)
            + f'<svg class="fn" viewBox="0 0 {W} {h}" role="img" aria-label="{label}">{"".join(body)}</svg>')


def lines(x, y, rows, cls="small", anchor="middle", dy=16):
    return "".join(text(x, y + dy * i, r, cls, anchor) for i, r in enumerate(rows))

def dot(x, y, r, cls="fill-ink"):
    return f'<circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>'

def ring(x, y, r, cls="grid", w=1.2):
    return f'<circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="{r}" stroke-width="{w}"/>'

def box(x, y, w, h, rx=5):
    return f'<rect class="fill-surface" x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" stroke-width="1.5"/>'

def path(pts, cls, w, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<path class="{cls}" stroke-width="{w}"{d} d="M{" L".join(pts)}"/>'

def span(x0, y0, x1, y1, t=6):
    """A measuring line with a short tick at each end, horizontal or vertical."""
    if y0 == y1:
        return line(x0, y0, x1, y0, "ink", 1.2) + line(x0, y0 - t, x0, y0 + t, "ink", 1.2) + line(x1, y0 - t, x1, y0 + t, "ink", 1.2)
    return line(x0, y0, x0, y1, "ink", 1.2) + line(x0 - t, y0, x0 + t, y0, "ink", 1.2) + line(x0 - t, y1, x0 + t, y1, "ink", 1.2)


# ---------------------------------------------------------------- chapter 4
def fig_bit_tree():
    b, X = [], [26, 116, 206, 290]
    leaves = [22 + 30 * k for k in range(8)]
    lvl2 = [(leaves[2 * k] + leaves[2 * k + 1]) / 2 for k in range(4)]
    lvl1 = [(lvl2[0] + lvl2[1]) / 2, (lvl2[2] + lvl2[3]) / 2]
    root = (lvl1[0] + lvl1[1]) / 2
    b += [text(X[0], root - 20, "start", "small"), dot(X[0], root, 5)]
    for prev, cur, k in (([root], lvl1, 1), (lvl1, lvl2, 2), (lvl2, leaves, 3)):
        for i, y in enumerate(cur):
            y0, bit = prev[i // 2], i % 2
            b.append(line(X[k - 1], y0, X[k], y, "one" if bit else "zero", 2))
            mx, my = (X[k - 1] + X[k]) / 2, (y0 + y) / 2
            b.append(text(mx + (4 if bit else -4), my + (13 if bit else -11), str(bit), "t-one small" if bit else "t-zero small"))
            b.append(dot(X[k], y, 4))
    for i, y in enumerate(leaves):
        b.append(text(X[3] + 14, y, format(i, "03b"), "", "start"))
    for x, lab in zip(X[1:], ("first bit", "second bit", "third bit")):
        b.append(text(x, 256, lab, "small"))
    b.append(text(296, 278, "8 patterns", "t-zero"))
    return 292, b


def fig_malus(alpha=35):
    b, O, E = [], (36, 226), 236
    ux, uy = cos(radians(alpha)), -sin(radians(alpha))
    at = lambda r: (O[0] + r * ux, O[1] + r * uy)
    b.append(line(O[0] - 26, O[1], 340, O[1], "grid", 1.5))
    b.append(line(*at(-30), *at(318), "phase", 2, "8 6"))
    x, y = at(296)
    b.append(text(x - 12, y - 2, "polarizer axis", "t-phase", "end"))
    tip = (O[0] + E, O[1])
    b.append(arrow(*O, *tip, "ink", 3))
    b.append(text(O[0] + E / 2, O[1] + 24, "E  (incoming field)"))
    proj = E * cos(radians(alpha))
    P = at(proj)
    b.append(line(*tip, *P, "rule", 1.5, "4 4"))
    n = sqrt((tip[0] - P[0]) ** 2 + (tip[1] - P[1]) ** 2)
    vx, vy, s = (tip[0] - P[0]) / n, (tip[1] - P[1]) / n, 11
    b.append(f'<path class="rule" stroke-width="1.3" d="M{P[0] - s * ux:.1f},{P[1] - s * uy:.1f} L{P[0] - s * ux + s * vx:.1f},{P[1] - s * uy + s * vy:.1f} L{P[0] + s * vx:.1f},{P[1] + s * vy:.1f}"/>')
    b.append(arrow(*O, *P, "zero", 4))
    b.append(text(98, 122, "E cos α", "t-zero big", "end"))
    b.append(lines(98, 143, ["(what gets", "through)"], anchor="end"))
    b.append(arc(*O, 54, 0, alpha, "phase", 2))
    b.append(text(O[0] + 70 * cos(radians(alpha / 2)), O[1] - 70 * sin(radians(alpha / 2)), "α", "t-phase big"))
    b.append(dot(*O, 4))
    return 262, b


def fig_unit_circle():
    b, cx, cy, R, a, c = [], 128, 168, 112, 0.6, 0.8
    b.append(ring(cx, cy, R, w=1.5))
    b.append(arrow(cx - 18, cy, cx + R + 26, cy, "ink", 1.6))
    b.append(arrow(cx, cy + 18, cx, cy - R - 34, "ink", 1.6))
    b.append(text(cx + R + 32, cy, "|0⟩", "", "start"))
    b.append(text(cx + R + 14, cy + 22, "horizontal", "", "start"))
    b.append(text(cx + 12, cy - R - 28, "|1⟩  vertical", "", "start"))
    tip = (cx + R * a, cy - R * c)
    b.append(line(tip[0], tip[1], tip[0], cy, "zero", 1.6, "5 4"))
    b.append(line(tip[0], tip[1], cx, tip[1], "one", 1.6, "5 4"))
    b.append(arrow(cx, cy, *tip, "phase", 4))
    b.append(text(tip[0] + 14, tip[1] - 10, "|ψ⟩", "t-phase big", "start"))
    b.append(f'<line class="zero" x1="{cx}" y1="{cy}" x2="{tip[0]:.1f}" y2="{cy}" stroke-width="6" stroke-linecap="round"/>')
    b.append(f'<line class="one" x1="{cx}" y1="{cy}" x2="{cx}" y2="{tip[1]:.1f}" stroke-width="6" stroke-linecap="round"/>')
    b.append(text((cx + tip[0]) / 2, cy + 24, "a = 0.6", "t-zero"))
    b.append(text(cx - 12, (cy + tip[1]) / 2, "b = 0.8", "t-one", "end"))
    b.append(arc(cx, cy, 36, 0, degrees(atan2(c, a)), "phase", 2))
    b.append(text(cx + 50, cy - 24, "α", "t-phase"))
    b.append(text(6, cy - R + 8, "radius 1", "small", "start"))
    b.append(text(W / 2, 308, "a² + b² = 0.36 + 0.64 = 1"))
    return 324, b


def fig_three_polarizers():
    b, r, xd = [], 22, 322
    for y, middle in ((88, False), (234, True)):
        b.append(text(6, y - 62, "with a middle filter at 45°" if middle else "two filters only", "t-muted", "start"))
        b.append(dot(20, y, 6, "fill-zero"))
        b.append(text(2, y + 22, "photon", "small", "start"))
        xs = [86, 166, 246] if middle else [86, 246]
        angs = [0, 45, 90] if middle else [0, 90]
        probs = ["1", "½", "¼"] if middle else ["1", "0"]
        b.append(arrow(32, y, xs[0] - r - 5, y, "ink", 2))
        for x, a in zip(xs, angs):
            b.append(polarizer_disk(x, y, r, a))
            b.append(text(x, y + r + 15, f"{a}°", "small"))
        ends = xs[1:] + [xd]
        for x, x2, p in zip(xs, ends, probs):
            u, v = x + r + 5, x2 - (18 if x2 == xd else r) - 5
            b.append(arrow(u, y, v, y, "zero" if p != "0" else "rule", 2))
            b.append(text((u + v) / 2, y - 32, f"P = {p}", "t-zero small" if p != "0" else "t-one small"))
        b.append(box(xd - 18, y - 18, 36, 36, 4))
        b.append(text(xd, y, "✓" if middle else "✗", "t-zero" if middle else "t-one"))
        b.append(text(346, y + 34, "detector", "small", "end"))
    return 284, b


def fig_plus_minus():
    b, cx, R = [], 118, 84
    d = (R + 10) * 0.7071
    for cy, ang, name, sgn in ((124, 45, "|+⟩", "+"), (360, -45, "|−⟩", "−")):
        b.append(ring(cx, cy, R))
        b.append(line(cx - R - 10, cy, cx + R + 14, cy, "rule", 1.2))
        b.append(line(cx, cy + R + 8, cx, cy - R - 12, "rule", 1.2))
        b.append(text(cx + R + 18, cy, "|0⟩", "small", "start"))
        b.append(text(cx, cy - R - 22, "|1⟩", "small"))
        b.append(line(cx - d, cy + d, cx + d, cy - d, "phase", 1.6, "6 5"))
        b.append(text(cx + d + 6, cy - d - 6, "45° filter", "t-phase small", "start"))
        tip = (cx + R * cos(radians(ang)), cy - R * sin(radians(ang)))
        b.append(line(tip[0], tip[1], tip[0], cy, "zero", 1.4, "4 4"))
        b.append(arrow(cx, cy, *tip, "phase" if ang > 0 else "one", 3.5))
        b.append(text(tip[0], cy + (16 if ang > 0 else -14), "a = 0.71", "t-zero small"))
        b.append(text(232, cy + 38, name, "big", "start"))
        b.append(lines(232, cy + 60, ["= 0.71|0⟩", f"{sgn} 0.71|1⟩"], "", "start", 21))
    return 462, b


def fig_complex_plane():
    b, O, s, x, y = [], (44, 258), 43, 3, 4
    b.append(arrow(O[0] - 26, O[1], O[0] + 6.8 * s, O[1], "ink", 1.6))
    b.append(arrow(O[0], O[1] + 26, O[0], O[1] - 5.6 * s, "ink", 1.6))
    b.append(text(344, O[1] - 16, "real part", "", "end"))
    b.append(text(O[0] + 12, O[1] - 5.6 * s + 4, "imaginary part", "", "start"))
    for k in range(1, 6):
        b.append(line(O[0] + k * s, O[1] - 5, O[0] + k * s, O[1] + 5, "ink", 1.2))
        b.append(text(O[0] + k * s, O[1] + 18, str(k), "small"))
        b.append(line(O[0] - 5, O[1] - k * s, O[0] + 5, O[1] - k * s, "ink", 1.2))
        b.append(text(O[0] - 14, O[1] - k * s, str(k), "small", "end"))
    tip = (O[0] + x * s, O[1] - y * s)
    b.append(line(tip[0], tip[1], tip[0], O[1], "zero", 1.5, "5 4"))
    b.append(line(tip[0], tip[1], O[0], tip[1], "one", 1.5, "5 4"))
    b.append(arrow(*O, *tip, "phase", 3.5))
    b.append(text(tip[0] + 14, tip[1] - 4, "z = 3 + 4i", "t-phase big", "start"))
    b.append(text(O[0] + 1.35 * s, O[1] - 1.6 * s + 10, "|z| = 5", "t-phase", "start"))
    b.append(arc(*O, 46, 0, degrees(atan2(y, x)), "phase", 2))
    b.append(text(O[0] + 63, O[1] - 26, "φ", "t-phase big"))
    b.append(text(tip[0], O[1] + 38, "x = 3", "t-zero small"))
    b.append(text(O[0] + 1.5 * s, tip[1] - 12, "y = 4", "t-one small"))
    return 308, b


def fig_doubling():
    b, cx, R = [], W / 2, 76
    pts = [(0, "H", "zero"), (45, "D", "phase"), (90, "V", "one"), (135, "A", "phase")]
    def panel(cy, title, sphere):
        b.append(text(cx, cy - R - 42, title, "t-muted"))
        b.append(ring(cx, cy, R))
        for a, nm, cls in pts:
            t = 2 * a if sphere else a
            ux, uy = (sin(radians(t)), -cos(radians(t))) if sphere else (cos(radians(t)), -sin(radians(t)))
            b.append(arrow(cx, cy, cx + R * ux, cy + R * uy, cls, 2.6))
            anchor = "start" if ux > 0.3 else ("end" if ux < -0.3 else "middle")
            dx = {"start": 10, "end": -10, "middle": 0}[anchor]
            b.append(text(cx + R * ux + dx, cy + R * uy + (-14 if uy < -0.3 else 16 if uy > 0.3 else 0), f"{nm} {t}°", f"t-{cls} small", anchor))
    panel(132, "polarization angle α", False)
    b.append(arrow(cx, 216, cx, 246, "ink", 2))
    b.append(text(cx + 12, 229, "double", "small", "start"))
    panel(382, "Bloch sphere angle θ = 2α", True)
    return 484, b


# ---------------------------------------------------------------- chapter 5
def fig_waveplate():
    b, yA, yB, x0, xa, xb, x1, per = [], 82, 202, 8, 158, 190, 342, 100
    b.append(f'<rect class="fill-soft" x="{xa}" y="34" width="{xb - xa}" height="216" rx="3"/>')
    b.append(f'<rect class="rule" x="{xa}" y="34" width="{xb - xa}" height="216" rx="3" fill="none" stroke-width="1.2"/>')
    go = 360 * (xb - x0) / per                      # the phase the wave would have behind the plate without it
    for y, cls, lab, shift in ((yA, "zero", "part along the plate axis", go), (yB, "one", "part across the plate axis", go + 180)):
        b.append(line(x0, y, x1, y, "grid", 1))
        b.append(f'<path class="{cls}" stroke-width="2.4" d="{sine_path(x0, xa, y, 28, (xa - x0) / per)}"/>')
        b.append(f'<path class="{cls}" stroke-width="2.4" d="{sine_path(xb, x1, y, 28, (x1 - xb) / per, shift)}"/>')
    b.append(lines(x0, yA - 58, ["part along", "the plate axis"], "t-zero small", "start"))
    b.append(lines(x0, yB - 56, ["part across", "the plate axis"], "t-one small", "start"))
    b.append(text(xb + 10, yA + 44, "unchanged", "t-zero small", "start"))
    b.append(lines(xb + 10, yB + 44, ["half a cycle behind,", "sign flipped"], "t-one small", "start"))
    b.append(text(xa - 8, 244, "wave plate", "small", "end"))
    b.append(arrow(300, 14, 342, 14, "ink", 1.6))
    b.append(text(293, 14, "light travels", "small", "end"))
    return 274, b


def fig_mirror():
    b, cx, R = [], 150, 84
    def panel(cy, gamma, title, a_in, a_out, lab_in, lab_out):
        b.append(text(W / 2, cy - R - 28, title, "t-muted"))
        b.append(ring(cx, cy, R))
        ux, uy = cos(radians(gamma)), -sin(radians(gamma))
        b.append(line(cx - (R + 16) * ux, cy - (R + 16) * uy, cx + (R + 16) * ux, cy + (R + 16) * uy, "phase", 2, "7 5"))
        b.append(text(cx + (R + 22) * ux, cy + (R + 22) * uy - (12 if gamma else 0), "axis", "t-phase small", "start"))
        for a, cls, lab, dash in ((a_in, "zero", lab_in, None), (a_out, "one", lab_out, "6 4")):
            vx, vy = cos(radians(a)), -sin(radians(a))
            b.append(arrow(cx, cy, cx + R * vx, cy + R * vy, cls, 2.6, dash=dash))
            b.append(text(cx + (R + 12) * vx, cy + (R + 12) * vy + (6 if vy > 0.1 else 0), lab, f"t-{cls} small", "start"))
    panel(128, 0, "axis at 0°: the Z gate", 53.13, -53.13, "in 53°", "out −53°")
    panel(354, 22.5, "axis at 22.5°: the H gate", 0, 45, "in |0⟩", "out |+⟩")
    return 446, b


def fig_rotation_vs_gate():
    b, xl, xr, ys = [], 50, 272, [84, 204]
    b.append(lines(xl, 16, ["amplitudes", "before"], "t-muted", dy=20))
    b.append(lines(xr, 16, ["amplitudes", "after H"], "t-muted", dy=20))
    for y, lab, new in zip(ys, ("a", "b"), ("(a + b)/√2", "(a − b)/√2")):
        b += [box(xl - 34, y - 22, 68, 44, 6), text(xl, y, lab, "big"), box(xr - 66, y - 22, 132, 44, 6), text(xr, y, new, "big")]
    x0, x1 = xl + 36, xr - 69
    for i, j, w, cls in ((0, 0, "+1/√2", "zero"), (1, 0, "+1/√2", "zero"), (0, 1, "+1/√2", "zero"), (1, 1, "−1/√2", "one")):
        b.append(arrow(x0, ys[i], x1, ys[j], cls, 2))
        if i == j:
            b.append(text((x0 + x1) / 2, ys[i] + (-13 if i == 0 else 17), w, f"t-{cls} small"))
        else:                                       # in the wedge next to the straight arrow it meets
            b.append(text(x1 - 26, ys[j] + (-13 if j == 1 else 14), w, f"t-{cls} small", "end"))
    b.append(text(6, 250, "row for |0⟩ on top, |1⟩ below", "small", "start"))
    return 264, b


def fig_paths():
    b, x0, x1, x2, y0, ys = [], 18, 146, 248, 150, [70, 230]
    b += [dot(x0, y0, 7, "fill-zero"), text(2, y0 - 44, "amplitude 1", "small", "start"), text(2, y0 + 28, "start |0⟩", "small", "start")]
    for k, y in enumerate(ys):
        b.append(arrow(x0 + 10, y0, x1 - 10, y, "zero", 2))
        b.append(text(94, y0 - 66, "× 1/√2", "t-zero small", "end") if k == 0 else text(80, y0 + 58, "× 1/√2", "t-zero small", "end"))
        b.append(dot(x1, y, 6))
        b.append(text(x1 + 32, y + (-22 if k == 0 else 24), ("|0⟩", "|1⟩")[k] + ", amplitude 1/√2", "small", "end"))
    xa, xb = x1 + 10, x2 - 6
    for i, j, lab, cls in ((0, 0, "+1/2", "zero"), (1, 0, "+1/2", "zero"), (0, 1, "+1/2", "zero"), (1, 1, "−1/2", "one")):
        b.append(arrow(xa, ys[i], xb, ys[j], cls, 2))
        if i == j:
            b.append(text((xa + xb) / 2 + 8, ys[j] + (-12 if j == 0 else 17), lab, f"t-{cls} small"))
        else:                                       # to the right of the crossing arrow, near its end
            y = ys[j] + (48 if j == 0 else -48)
            x = xb - (xb - xa) * 48 / (ys[1] - ys[0])
            b.append(text(x + 9, y, lab, f"t-{cls} small", "start"))
    for y, lab, res, cls in ((ys[0], "|0⟩", "1/2 + 1/2 = 1", "t-zero"), (ys[1], "|1⟩", "1/2 − 1/2 = 0", "t-one")):
        b += [box(x2, y - 24, 98, 48), text(x2 + 49, y - 9, lab), text(x2 + 49, y + 11, res, cls + " small")]
    b.append(lines(x1, 284, ["after the", "first H"], "t-muted", dy=19))
    b.append(lines(x2 + 49, 284, ["after the", "second H"], "t-muted", dy=19))
    return 316, b


def fig_interference():
    b, w = [], 104
    for k, (ph, t1, cls) in enumerate(((0, "in step", "zero"), (90, "", "phase"), (180, "opposite", "one"))):
        x0 = 6 + k * 117
        x1, xm = x0 + w, x0 + w / 2
        if t1:
            b.append(text(xm, 12, t1, "t-muted small"))
        b.append(text(xm, 29, f"φ = {ph}°", "t-muted small"))
        y1, y2, y3 = 82, 156, 246
        for y in (y1, y2, y3):
            b.append(line(x0, y, x1, y, "grid", 1))
        amp = 2 * abs(cos(radians(ph / 2)))
        b.append(f'<path class="zero" stroke-width="2" d="{sine_path(x0, x1, y1, 20, 1.5)}"/>')
        b.append(f'<path class="zero" stroke-width="2" d="{sine_path(x0, x1, y2, 20, 1.5, ph)}"/>')
        b.append(f'<path class="phase" stroke-width="2.8" d="{sine_path(x0, x1, y3, 20 * amp, 1.5, ph / 2)}"/>')
        b.append(text(x0, y1 - 30, "wave 1", "small", "start"))
        b.append(text(x0, y2 - 30, "wave 2", "small", "start"))
        b.append(text(x0, y3 - 50, "sum", "t-phase small", "start"))
        b.append(text(xm, 308, "amplitude " + {0: "2", 90: "1.41", 180: "0"}[ph], "t-phase small"))
        b.append(text(xm, 326, "intensity × " + {0: "4", 90: "2", 180: "0"}[ph], "t-phase small"))
    return 338, b


def fig_mach_zehnder():
    b, xl, xr, yt, yb = [], 66, 236, 116, 246
    b.append(dot(12, yb, 6, "fill-zero"))
    b.append(text(2, yb - 22, "photon in", "small", "start"))
    b.append(arrow(20, yb, xl - 26, yb, "zero", 2))
    b += [arrow(xl, yb - 26, xl, yt + 18, "zero", 2), arrow(xl + 26, yb, xr - 18, yb, "zero", 2),
          arrow(xl + 18, yt, xr - 26, yt, "zero", 2), arrow(xr, yb - 18, xr, yt + 26, "zero", 2)]
    for x, y in ((xl, yb), (xr, yt)):
        b.append(f'<rect class="fill-surface" x="{x - 17}" y="{y - 17}" width="34" height="34" stroke-width="1.5" transform="rotate(45 {x} {y})"/>')
        b.append(line(x - 17, y + 17, x + 17, y - 17, "phase", 2))
    for x, y in ((xl, yt), (xr, yb)):
        b.append(line(x - 17, y + 17, x + 17, y - 17, "ink", 5))
    b += [text(xl, yb + 38, "beam splitter 1", "small"), text(xr + 10, yt + 36, "beam splitter 2", "small", "start"),
          text(xl, yt - 30, "mirror", "small"), text(xr, yb + 32, "mirror", "small")]
    px = 148
    b += [box(px - 20, yt - 17, 40, 34, 3), text(px, yt, "φ", "t-phase big"), text(px, yt - 30, "delay (phase φ)", "t-phase small")]
    b += [lines(px, yt + 34, ["upper path,", "called 1"], "t-muted small"), lines(px, yb - 34, ["lower path,", "called 0"], "t-muted small")]
    b.append(arrow(xr + 26, yt, 294, yt, "zero", 2))
    b.append(arrow(xr, yt - 26, xr, 46, "one", 2))
    b += [box(296, yt - 17, 50, 34, 4), text(321, yt, "D0", "t-zero"), box(xr - 25, 10, 50, 34, 4), text(xr, 27, "D1", "t-one")]
    return 294, b


# ---------------------------------------------------------------- chapter 7
def fig_wave_terms():
    b, x0, x1, y0, A = [], 8, 334, 116, 54
    b.append(line(x0, y0, x1 + 10, y0, "grid", 1.2))
    b.append(f'<path class="zero" stroke-width="2.6" d="{sine_path(x0, x1, y0, A, 2.5)}"/>')
    L = (x1 - x0) / 2.5
    c1, c2, c3 = (x0 + L * u for u in (0.25, 1.25, 2.25))
    y = y0 - A - 22
    for c in (c1, c2):
        b.append(line(c, y0 - A - 6, c, y - 10, "ink", 1.2))
        b.append(arrow((c1 + c2) / 2, y, c, y, "ink", 1.6))
    b.append(text((c1 + c2) / 2, y - 18, "wavelength λ"))
    b.append(arrow(c3, y0, c3, y0 - A + 2, "one", 1.8))
    b.append(text(346, y0 - A - 16, "amplitude A", "t-one", "end"))
    b.append(text(346, y0 + 16, "position", "small", "end"))
    return 188, b


def fig_photoelectric():
    b, xm, xc = [], 104, 304
    b.append(f'<rect class="fill-surface" x="62" y="40" width="282" height="170" rx="36" stroke-width="1.5"/>')
    b.append(text(203, 24, "glass tube with no air inside", "small"))
    b.append(f'<rect class="fill-ink" x="{xm - 6}" y="80" width="12" height="90"/><rect class="fill-ink" x="{xc - 6}" y="80" width="12" height="90"/>')
    b.append(text(xm + 12, 186, "metal", "small", "start"))
    b.append(text(xc - 12, 186, "collector", "small", "end"))
    for k in range(3):
        b.append(f'<path class="phase" stroke-width="2" d="{sine_path(4, xm - 12, 104 + 16 * k, 5, 4)}"/>')
    b.append(arrow(xm - 34, 120, xm - 10, 120, "phase", 2))
    b.append(text(4, 82, "light", "t-phase", "start"))
    for dy, u, v in ((-22, 14, 96), (4, 20, 142), (28, 12, 78)):
        b += [dot(xm + 12 + u, 125 + dy, 5, "fill-zero"), arrow(xm + 21 + u, 125 + dy, xm + 21 + v, 125 + dy, "zero", 1.6)]
    b.append(text(203, 64, "electrons knocked out", "t-zero small"))
    m = (xm + xc) / 2
    b += [line(xm, 170, xm, 258, "ink", 1.4), line(xc, 170, xc, 258, "ink", 1.4), line(xm, 258, m - 6, 258, "ink", 1.4), line(m + 6, 258, xc, 258, "ink", 1.4),
          line(m - 6, 244, m - 6, 272, "ink", 2.2), line(m + 6, 250, m + 6, 266, "ink", 3.5)]
    b.append(lines(m, 290, ["stopping voltage V,", "set to push electrons back"]))
    return 318, b


def fig_ke_vs_f():
    b, X0, Y0, w, H, fmax, emax = [], 30, 236, 300, 196, 1.6, 3.0
    X, Y = (lambda f: X0 + w * f / fmax), (lambda e: Y0 - H * e / emax)
    b.append(arrow(X0, Y0, X0 + w + 14, Y0, "ink", 1.4))
    b.append(arrow(X0, Y0, X0, Y0 - H - 14, "ink", 1.4))
    for f in (0.4, 0.8, 1.2, 1.6):
        b += [line(X(f), Y0, X(f), Y0 + 5, "ink", 1.2), text(X(f), Y0 + 18, f"{f:.1f}", "small")]
    for e in (1, 2, 3):
        b += [line(X0 - 5, Y(e), X0, Y(e), "ink", 1.2), text(X0 - 10, Y(e), str(e), "small", "end")]
    b.append(lines(X0 + w / 2, Y0 + 42, ["frequency of the light,", "in units of 10¹⁵ Hz"], "", dy=20))
    b.append(text(X0 + 8, Y0 - H - 20, "most energetic electron, eV", "", "start"))
    h = 4.1357
    for W_, name, cls in ((2.3, "sodium", "zero"), (4.3, "zinc", "one")):
        f0, f1 = W_ / h, min(fmax, (emax + W_) / h)
        b.append(line(X(f0), Y(0), X(f1), Y(h * f1 - W_), cls, 2.6))
        b += [dot(X(f0), Y0, 4.5, "fill-" + cls), text(X(f0) - 8, Y0 - 12, name, f"t-{cls} small", "end")]
    b.append(text(X(1.08), Y(2.55), "both lines have slope h", "t-muted small", "end"))
    return 312, b


def fig_rows():
    b, y0, r = [], 200, 14
    xs = [30 + 72 * k for k in range(5)]
    for x in xs:
        b += [dot(x, y0, r, "fill-soft"), ring(x, y0, r, "zero", 1.4)]
    b.append(span(xs[1], y0 + 28, xs[2], y0 + 28))
    b.append(text((xs[1] + xs[2]) / 2, y0 + 46, "atom spacing d", "small"))
    top = y0 - r - 2
    for x in xs[1:3]:
        b.append(arrow(x, 26, x, top - 2, "phase", 1.8))
    b.append(text(xs[2] + 10, 32, "electron beam in", "t-phase small", "start"))
    th = radians(40)
    ux, uy = -sin(th), -cos(th)
    for x in xs[1:3]:
        b.append(arrow(x, top, x + 146 * ux, top + 146 * uy, "one", 2))
    t = (xs[1] - xs[2]) * ux
    fx, fy = xs[2] + t * ux, top + t * uy
    b += [line(xs[1], top, fx, fy, "ink", 1.2, "4 3"), line(xs[2], top, fx, fy, "ink", 4)]
    b.append(text(xs[2] + 12, fy + 14, "extra path d sin θ", "small", "start"))
    b.append(arc(xs[2], top, 50, 90, 130, "phase", 1.6))
    b.append(text(xs[2] - 23, top - 64, "θ", "t-phase big"))
    return 258, b


def fig_double_slit():
    b, xb, xs = [], 100, 264
    b += [dot(14, 150, 7, "fill-zero"), text(2, 174, "source", "small", "start")]
    for y0, y1 in ((30, 118), (132, 168), (182, 270)):
        b.append(f'<rect class="fill-ink" x="{xb - 4}" y="{y0}" width="8" height="{y1 - y0}"/>')
    b.append(span(xb + 15, 125, xb + 15, 175, 5))
    b.append(text(xb + 24, 150, "d", "", "start"))
    for y in (125, 175):
        b += [line(23, 150, xb - 6, y, "phase", 1.4, "5 4"), line(xb + 4, y, xs, 80, "one", 1.6)]
    b.append(f'<rect class="fill-surface" x="{xs}" y="20" width="12" height="260" stroke-width="1.4"/>')
    pts = []
    for i in range(121):
        y = 20 + 260 * i / 120
        u = (y - 150) / 26.0
        pts.append(f"{xs + 16 + 32 * cos(pi * u) ** 2 * exp(-(u / 3.2) ** 2):.1f},{y:.1f}")
    b.append(path(pts, "zero", 2))
    b.append(span(xs + 56, 150, xs + 56, 176, 5))
    b.append(text(xs + 64, 163, "Δy", "", "start"))
    b.append(span(xb, 294, xs, 294))
    b.append(text((xb + xs) / 2, 312, "distance to the screen L", "small"))
    b.append(text(xs + 6, 10, "screen", "small"))
    return 322, b


def fig_apparatus():
    return story_pics.apparatus_phone()


def fig_one_or_two():
    return 296, slit_panels((57, 175, 293), 55)


# ---------------------------------------------------------------- chapter 8
def fig_density():
    b, X0, Y0, w, H = [], 14, 232, 314, 180
    X, Y, f = (lambda x: X0 + w * x), (lambda v: Y0 - H * v / 2.2), (lambda x: 2 * sin(pi * x) ** 2)
    b.append(arrow(X0, Y0, X0 + w + 14, Y0, "ink", 1.4))
    b.append(arrow(X0, Y0, X0, Y0 - H - 14, "ink", 1.4))
    b.append(text(344, Y0 + 38, "position x", "small", "end"))
    b.append(text(X0 + 8, Y0 - H - 24, "probability density |ψ(x)|²", "", "start"))
    a_, b_ = 0.55, 0.8
    pts = [f"{X(a_):.1f},{Y0}"] + [f"{X(a_ + (b_ - a_) * i / 60):.1f},{Y(f(a_ + (b_ - a_) * i / 60)):.1f}" for i in range(61)] + [f"{X(b_):.1f},{Y0}"]
    b.append(f'<path class="fill-soft" d="M{" L".join(pts)} Z"/>')
    xs, dx = 0.22, 0.03
    b.append(f'<rect class="fill-one" x="{X(xs):.1f}" y="{Y(f(xs)):.1f}" width="{w * dx:.1f}" height="{Y0 - Y(f(xs)):.1f}" opacity="0.8"/>')
    b.append(f'<path class="zero" stroke-width="2.6" d="{_curve(f, 0, 1, X, Y)}"/>')
    b.append(lines(X0 + 8, 58, ["thin strip of", "width dx:", "probability", "|ψ(x)|² dx"], "t-one small", "start"))
    xm = X(xs + dx / 2)
    b.append(line(xm - 12, 116, xm - 1, Y(f(xs)) - 4, "one", 1))
    b.append(lines(X((a_ + b_) / 2), Y0 - 52, ["area =", "P(a < x < b)"], "t-zero small"))
    for v, lab in ((a_, "a"), (b_, "b")):
        b += [line(X(v), Y0, X(v), Y0 + 6, "ink", 1.2), text(X(v), Y0 + 18, lab)]
    b.append(text(xm, Y0 + 18, "x", "t-one"))
    return 280, b


def fig_phasor_wave():
    b, X0, Y0, w, n, R = [], 26, 88, 298, 13, 21
    k = 4 * pi / w
    b.append(line(X0, Y0, X0 + w + 10, Y0, "grid", 1.2))
    for i in range(n):
        x = X0 + w * i / (n - 1)
        b += [ring(x, Y0, R, w=0.8), arrow(x, Y0, x + R * cos(k * (x - X0)), Y0 - R * sin(k * (x - X0)), "phase", 1.8)]
    yc = Y0 + 88
    b.append(line(X0, yc, X0 + w + 10, yc, "grid", 1.2))
    b.append(path([f"{X0 + w * i / 200:.1f},{yc - 28 * cos(k * w * i / 200):.1f}" for i in range(201)], "zero", 2.4))
    b.append(text(6, Y0 + 44, "real part, A cos(kx)", "t-zero small", "start"))
    b.append(text(6, 14, "ψ(x) = A e^(ikx): an arrow of fixed length A", "t-phase small", "start"))
    b.append(text(6, 32, "that turns as x grows", "t-phase small", "start"))
    b.append(span(X0, yc + 44, X0 + w / 2, yc + 44))
    b.append(lines(X0, yc + 64, ["one full turn =", "one wavelength λ = 2π/k"], anchor="start"))
    return 268, b


def fig_two_bumps():
    b, X0, Y0, w, H = [], 10, 200, 322, 156
    X = lambda x: X0 + w * x
    f = lambda x: exp(-((x - 0.25) / 0.07) ** 2 / 2) + exp(-((x - 0.75) / 0.07) ** 2 / 2)
    Y = lambda v: Y0 - H * v / 1.1
    b.append(arrow(X0, Y0, X0 + w + 14, Y0, "ink", 1.4))
    b.append(f'<path class="zero" stroke-width="2.6" d="{_curve(f, 0, 1, X, Y)}"/>')
    b.append(line(X(0.5), Y0, X(0.5), Y0 - H - 6, "one", 2, "6 4"))
    b.append(text(X(0.5), Y0 - H - 18, "average position ⟨x⟩", "t-one small"))
    b.append(lines(X(0.5), Y0 + 18, ["rarely", "here"], "t-one small"))
    for m in (0.25, 0.75):
        b.append(lines(X(m), Y0 + 18, ["often", "found here"], "t-zero small"))
    return 246, b


# ---------------------------------------------------------------- chapter 9
def fig_gauss_pair():
    b, w, h = [], 144, 66
    def panel(x0, y0, sig, cls, lab, axis):
        b.append(line(x0, y0, x0 + w, y0, "ink", 1.2))
        us = [-1 + i / 80 for i in range(161)]
        b.append(path([f"{x0 + w * (u + 1) / 2:.1f},{y0 - h * exp(-u * u / (2 * sig * sig)):.1f}" for u in us], cls, 2.4))
        b.append(text(x0 + w / 2, y0 + 16, axis, "small"))
        b.append(text(x0 + w / 2, y0 - h - 14, lab, f"t-{cls} small"))
    for y, sx, sk, title in ((126, 0.12, 0.5, "a narrow packet"), (276, 0.45, 0.13, "a wide packet")):
        b.append(text(6, y - 110, title, "t-muted", "start"))
        panel(6, y, sx, "zero", "|ψ(x)|²", "position x")
        panel(200, y, sk, "one", "|A(k)|²", "wave number k")
        b.append(arrow(159, y - 30, 191, y - 30, "ink", 1.6))
    return 304, b


def fig_single_slit():
    b, xs, xc = [], 100, 270
    b.append(lines(6, 36, ["particles", "arrive"], anchor="start"))
    for y in (100, 130, 160, 190, 220):
        b.append(arrow(6, y, 52, y, "phase", 1.4))
    b.append(f'<rect class="fill-ink" x="{xs - 4}" y="20" width="8" height="122"/><rect class="fill-ink" x="{xs - 4}" y="178" width="8" height="122"/>')
    b.append(span(xs - 15, 142, xs - 15, 178, 5))
    b.append(text(xs - 25, 160, "a", "", "end"))
    L = xc - xs - 6
    for ang in (-14, -7, 0, 7, 14):
        a = radians(ang)
        b.append(line(xs + 4, 160, xs + 4 + L * cos(a), 160 - L * sin(a), "zero", 1.2, "4 4"))
    b.append(f'<rect class="fill-surface" x="{xc}" y="20" width="12" height="280" stroke-width="1.4"/>')
    pts = []
    for i in range(141):
        y = 20 + 280 * i / 140
        u = (y - 160) / ((xc - xs - 4) * tan(radians(14)))      # the first dark band is where the ray at the angle lambda/a lands
        I = 1.0 if abs(u) < 1e-6 else (sin(pi * u) / (pi * u)) ** 2
        pts.append(f"{xc + 16 + 48 * I:.1f},{y:.1f}")
    b.append(path(pts, "one", 2))
    b.append(text(xc + 6, 10, "screen", "small"))
    b.append(arc(xs + 4, 160, 96, 0, 14, "phase", 1.6))
    b.append(text(xs + 44, 116, "θ ≈ λ/a", "t-phase", "start"))
    return 304, b


# ---------------------------------------------------------------- chapter 10
def fig_curvature():
    b, x0, w = [], 24, 302
    def panel(y0, A, title, sub, foot, f, cls, yt, yf):
        b.append(text(W / 2, yt, title, "t-muted"))
        b.append(text(W / 2, yt + 20, sub, f"t-{cls} small"))
        b.append(line(x0, y0, x0 + w, y0, "ink", 1.2))
        b.append(path([f"{x0 + w * i / 160:.1f},{y0 - A * f(i / 160):.1f}" for i in range(161)], cls, 2.6))
        b.append(text(x0 + w, y0 + 16, "x", "small", "end"))
        b.append(text(W / 2, yf, foot, "small"))
    panel(116, 56, "E greater than V", "ψ bends back toward the axis and oscillates", "kinetic energy E − V > 0", lambda u: sin(3 * pi * u), "zero", 14, 192)
    panel(346, 72, "E less than V", "ψ bends away from the axis", "classically forbidden, E − V < 0", lambda u: 0.98 * exp(-4 * u) + 0.02, "one", 236, 380)
    return 392, b


def fig_box_levels():
    b, xl, xr, yb = [], 102, 216, 300
    for x in (xl - 9, xr):
        b.append(f'<rect class="fill-ink" x="{x}" y="20" width="9" height="{yb - 16}"/>')
    b.append(line(xl, yb, xr, yb, "ink", 1.4))
    b.append(text((xl + xr) / 2, yb + 20, "box of length L", "small"))
    for n, cls in ((1, "zero"), (2, "one"), (3, "phase"), (4, "zero")):
        y = yb - 15 * n * n - 10
        b.append(line(xl, y, xr, y, "rule", 1, "4 4"))
        b.append(path([f"{xl + (xr - xl) * i / 120:.1f},{y - 18 * sin(n * pi * i / 120):.1f}" for i in range(121)], cls, 2.2))
        b.append(text(xr + 17, y, f"n = {n},  E = {n * n} E₁", f"t-{cls} small", "start"))
        b.append(text(xl - 16, y, f"{n} half-wave{'s' if n > 1 else ''}", "small", "end"))
    b.append(text(xr + 17, 16, "energy ↑", "t-muted", "start"))
    return 332, b


# ---------------------------------------------------------------- chapter 11
def fig_finite_well():
    b, xl, xr, yb, yt, E, dec = [], 112, 238, 250, 60, 180, 24
    b.append(f'<path class="ink" stroke-width="2" d="M6,{yt} L{xl},{yt} L{xl},{yb} L{xr},{yb} L{xr},{yt} L344,{yt}"/>')
    b.append(text(10, yt - 15, "V₀", "", "start"))
    b.append(line(6, E, 344, E, "rule", 1, "5 4"))
    b.append(text(344, E - 11, "energy E", "small", "end"))
    m, kin = (xl + xr) / 2, pi / ((xr - xl) * 1.25)
    pts = []
    for i in range(301):
        x = 8 + 334 * i / 300
        d = max(xl - x, x - xr, 0)
        v = cos(kin * (min(max(x, xl), xr) - m)) * exp(-d / dec)
        pts.append(f"{x:.1f},{E - 70 * v:.1f}")
    b.append(path(pts, "zero", 2.6))
    b.append(text(xl - 10, E - 48, "decaying tail", "t-zero small", "end"))
    b.append(text(xr + 10, E - 48, "decaying tail", "t-zero small", "start"))
    b.append(span(xr, E + 24, xr + dec, E + 24))
    b.append(lines(xr + dec + 8, E + 24, ["1/κ, the", "penetration", "depth"], anchor="start"))
    b.append(text(W / 2, yb + 20, "inside the well E > V, so ψ oscillates", "small"))
    return 282, b


def fig_stm():
    b, xm = [], 175
    b.append(f'<path class="fill-ink" d="M{xm - 36},14 L{xm + 36},14 L{xm + 5},148 L{xm - 5},148 Z"/>')
    b.append(dot(xm, 150, 6))
    b.append(text(xm + 44, 34, "sharp metal tip", "small", "start"))
    for k in range(-2, 3):
        b += [dot(xm + 64 * k, 222, 29, "fill-soft"), ring(xm + 64 * k, 222, 29, "zero", 1.3)]
    b.append(text(xm, 268, "atoms of the surface", "small"))
    b.append(span(xm + 14, 157, xm + 14, 192))
    b.append(text(xm + 26, 174, "gap d, under 1 nm", "small", "start"))
    for dx in (-6, 0, 6):
        b.append(arrow(xm + dx, 160, xm + dx, 189, "one", 1.3))
    b.append(lines(6, 128, ["electrons tunnel", "across the gap,", "current ∝ e^(−2κd)"], "t-one small", "start", 18))
    return 282, b


def fig_hcl():
    b, y = [], 50
    b += [dot(82, y, 22, "fill-soft"), ring(82, y, 22, "zero", 1.4), text(82, y, "H", "big"),
          dot(252, y, 40, "fill-soft"), ring(252, y, 40, "one", 1.4), text(252, y, "Cl", "big")]
    b.append(path([f"{104 + 108 * i / 120:.1f},{y + 12 * sin(12 * pi * i / 120):.1f}" for i in range(121)], "ink", 1.8))
    b.append(text(W / 2, 112, "the bond acts like a spring", "small"))
    x0, x1, y0 = 134, 290, 366
    for n in range(5):
        yn = y0 - 22 - 44 * n
        b.append(line(x0, yn, x1, yn, "zero" if n == 0 else "rule", 2 if n == 0 else 1.4))
        b.append(text(x1 + 10, yn, f"n = {n}", "small", "start"))
    b.append(line(x0, y0, x1, y0, "ink", 1, "4 4"))
    b.append(text(x0 - 8, y0 + 1, "bottom of the well", "small", "end"))
    b.append(text(x0 - 8, y0 - 22, "½hf above it", "t-zero small", "end"))
    b.append(arrow(158, y0 - 22, 158, y0 - 66, "phase", 2.2))
    b.append(lines(170, y0 - 52, ["one infrared", "photon, hf"], "t-phase small", "start"))
    return 380, b


def fig_barrier():
    b, x0, x1, xa, xb = [], 6, 344, 128, 212
    k, kap = 2 * pi / 50, 1.5 / (xb - xa)
    psi, T = _barrier_psi(k, kap, xb - xa)
    yc, A = 128, 27
    b.append(f'<rect class="fill-soft" x="{xa}" y="34" width="{xb - xa}" height="190"/>')
    b.append(line(x0, yc, x1, yc, "grid", 1))
    xs = [x0 + (x1 - x0) * i / 500 for i in range(501)]
    b.append(path([f"{x:.1f},{yc - A * psi(x - xa).real:.1f}" for x in xs], "zero", 2.4))
    b.append(path([f"{x:.1f},{yc - A * abs(psi(x - xa)):.1f}" for x in xs], "one", 1.4, "4 4"))
    xm, xr = (xa + xb) / 2, (xb + x1) / 2
    b.append(text(xm, 16, "C e^(−κx) + D e^(κx)", "t-zero small"))
    b.append(text(4, 48, "e^(ikx) + r e^(−ikx)", "t-zero small", "start"))
    b.append(text(xr, 48, "t e^(ikx)", "t-zero small"))
    b.append(lines((x0 + xa) / 2, 200, ["incoming +", "reflected"]))
    b.append(text(xm, 200, "inside", "small"))
    b.append(text(xr, 200, "transmitted", "small"))
    b.append(text(342, 108, "|ψ|", "t-one small", "end"))
    yb, yv, ye = 312, 250, 278
    b.append(f'<path class="ink" stroke-width="2" d="M{x0},{yb} L{xa},{yb} L{xa},{yv} L{xb},{yv} L{xb},{yb} L{x1},{yb}"/>')
    b.append(line(x0, ye, x1, ye, "rule", 1.2, "5 4"))
    b.append(text(x0, ye - 12, "energy E", "small", "start"))
    b.append(text(xb + 8, yv, "V₀", "", "start"))
    b.append(text(xa - 8, yb - 13, "V = 0", "small", "end"))
    b.append(span(xa, yb + 14, xb, yb + 14, 5))
    b.append(text(xm, yb + 31, "width a", "small"))
    return 354, b


# ---------------------------------------------------------------- chapter 12
def fig_coulomb():
    b, xc, sx, y0, sy = [], 175, 8.4, 44, 17.0
    Y = lambda E: y0 - sy * E
    rmin = 27.2114 / 16
    b.append(line(6, y0, 344, y0, "rule", 1.2, "5 4"))
    b.append(text(344, y0 - 16, "E = 0, the electron is free", "small", "end"))
    for sg in (-1, 1):
        rs = [rmin + (20 - rmin) * (i / 399) ** 2 for i in range(400)]
        b.append(path([f"{xc + sg * sx * r:.1f},{Y(-27.2114 / r):.1f}" for r in rs], "ink", 2.2))
        b.append(arrow(xc + sg * sx * rmin, Y(-16) - 2, xc + sg * sx * rmin * 0.93, Y(-16) + 16, "ink", 1.6))
    b.append(text(xc + sx * rmin + 12, Y(-16) + 8, "keeps falling", "small", "start"))
    b.append(dot(xc, Y(-16) + 18, 6, "fill-one"))
    b.append(text(xc, Y(-16) + 36, "proton", "small"))
    for n, cls in ((1, "zero"), (2, "one"), (3, "phase")):
        rt = 2 * n * n
        b.append(line(xc - sx * rt, Y(-13.6 / n ** 2), xc + sx * rt, Y(-13.6 / n ** 2), cls, 2.2))
    b.append(text(xc + sx * 2 + 10, Y(-13.6), "E₁ = −13.6 eV", "t-zero small", "start"))
    b.append(text(xc, Y(-3.4) - 11, "E₂ = −3.4 eV", "t-one small"))
    b.append(text(xc, Y(-13.6 / 9) - 11, "E₃ = −1.5 eV", "t-phase small"))
    b.append(text(8, Y(-9), "V(r) = −ke²/r", "", "start"))
    b.append(text(xc + sx * 2 + 10, Y(-13.6) + 18, "out to r = 2a₀", "small", "start"))
    return 366, b


def fig_h_levels():
    b, xl, xr, yt, sy = [], 118, 344, 42, 21.0
    Y = lambda n: yt + sy * 13.6 / n ** 2
    for n in range(1, 8):
        b.append(line(xl, Y(n), xr, Y(n), "ink" if n <= 3 else "rule", 1.6 if n <= 3 else 1))
    b.append(line(xl, yt, xr, yt, "rule", 1.2, "5 4"))
    for n, lab in ((1, "n = 1, −13.6 eV"), (2, "n = 2, −3.40 eV"), (3, "n = 3, −1.51 eV")):
        b.append(text(xl - 8, Y(n), lab, "small", "end"))
    b.append(text(xl - 8, yt - 10, "n → ∞, 0 eV", "small", "end"))
    def drop(x, ni, nf, col):
        b.append(f'<line x1="{x}" y1="{Y(ni):.1f}" x2="{x}" y2="{Y(nf) - 8:.1f}" stroke-width="2.2" style="stroke:{col}"/>')
        b.append(f'<path d="M{x},{Y(nf):.1f} L{x - 5},{Y(nf) - 10:.1f} L{x + 5},{Y(nf) - 10:.1f} Z" style="fill:{col}"/>')
    for i, ni in enumerate((2, 3, 4)):
        drop(134 + 17 * i, ni, 1, "var(--phase)")
    b.append(text(xl, Y(1) + 20, "Lyman, ultraviolet", "t-phase small", "start"))
    for i, col in enumerate(("#d23c3c", "#1aa3b8", "#3e5fd6", "#7a4fd0")):
        drop(200 + 19 * i, 3 + i, 2, col)
    b.append(text(228, Y(2) + 20, "Balmer, visible", "small"))
    for i, ni in enumerate((4, 5, 6)):
        drop(296 + 17 * i, ni, 3, "var(--one)")
    b.append(lines(313, Y(3) + 14, ["Paschen,", "infrared"], "t-one small", dy=15))
    b.append(text(xr, 14, "energy ↑", "t-muted", "end"))
    return 364, b


def fig_shell():
    b, x0, x1, yb, H = [], 16, 330, 230, 186
    X = lambda r: x0 + (x1 - x0) * r / 5
    b.append(line(x0, yb, x1 + 12, yb, "ink", 1.2))
    b.append(line(x0, yb, x0, yb - H - 10, "ink", 1.2))
    for r in range(6):
        b.append(text(X(r), yb + 16, f"{r}a₀" if r else "0", "small"))
    b.append(text(344, yb + 36, "distance r from the proton", "small", "end"))
    rs = [i / 40 for i in range(201)]
    b.append(path([f"{X(r):.1f},{yb - H * exp(-2 * r):.1f}" for r in rs], "one", 2, "6 4"))
    b.append(path([f"{X(r):.1f},{yb - H * r * r / 4:.1f}" for r in rs if r * r / 4 <= 1.05], "phase", 2, "2 4"))
    b.append(path([f"{X(r):.1f},{yb - H * r * r * exp(2 - 2 * r):.1f}" for r in rs], "zero", 2.8))
    b.append(line(X(1), yb, X(1), yb - H, "zero", 1, "3 3"))
    b.append(text(X(1), yb - H - 16, "peak at a₀", "t-zero small"))
    for i, (cls, w, dash, lab) in enumerate((("one", 2, "6 4", "|ψ|², largest at the proton"), ("phase", 2, "2 4", "shell area 4πr²"), ("zero", 2.8, None, "P(r) = 4πr²|ψ|²"))):
        y = yb + 62 + 22 * i
        b += [line(x0, y, x0 + 32, y, cls, w, dash), text(x0 + 42, y, lab, f"t-{cls} small", "start")]
    return 348, b

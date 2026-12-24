"""SVG figures for the quantum-foundations pages (QF1 ...). Same helpers and CSS classes as figs.py."""
import random
import story_pics
from math import cos, sin, tan, radians, sqrt, pi, exp
from figs import arrow, line, text, arc, svg, sine_path


# ---------------------------------------------------------------- QF1
def fig_wave_terms():
    b = []
    x0, x1, y0, A = 40, 600, 120, 60
    b.append(line(x0, y0, x1 + 10, y0, "grid", 1.2))
    b.append(f'<path class="zero" stroke-width="2.6" d="{sine_path(x0, x1, y0, A, 2.5)}"/>')
    # wavelength between two crests: crests at u = 1/4 and 5/4 of a cycle
    L = (x1 - x0) / 2.5
    c1, c2 = x0 + L * 0.25, x0 + L * 1.25
    b.append(line(c1, y0 - A - 6, c1, y0 - A - 34, "ink", 1.2))
    b.append(line(c2, y0 - A - 6, c2, y0 - A - 34, "ink", 1.2))
    b.append(arrow(c1 + (c2 - c1) / 2, y0 - A - 24, c2, y0 - A - 24, "ink", 1.6))
    b.append(arrow(c1 + (c2 - c1) / 2, y0 - A - 24, c1, y0 - A - 24, "ink", 1.6))
    b.append(text((c1 + c2) / 2, y0 - A - 40, "wavelength λ", ""))
    # amplitude at the third crest
    c3 = x0 + L * 2.25
    b.append(arrow(c3, y0, c3, y0 - A + 2, "one", 1.8))
    b.append(text(c3, y0 - A - 16, "amplitude A", "t-one", "middle"))
    b.append(text(x1 + 14, y0 + 18, "position", "small", "end"))
    return svg(640, 200, "".join(b), "A sine wave with its wavelength marked between two crests and its amplitude marked as the height of a crest")


def fig_photoelectric():
    b = []
    # vacuum tube
    b.append('<rect class="fill-surface" x="150" y="40" width="340" height="170" rx="40" stroke-width="1.5"/>')
    b.append(text(320, 28, "glass tube with no air inside", "small"))
    # metal plate (left) and collector (right)
    b.append('<rect class="fill-ink" x="196" y="80" width="12" height="90"/>')
    b.append(text(212, 186, "metal", "small", "start"))
    b.append('<rect class="fill-ink" x="432" y="80" width="12" height="90"/>')
    b.append(text(428, 186, "collector", "small", "end"))
    # light coming in
    for k in range(3):
        y = 60 + 16 * k
        b.append(f'<path class="phase" stroke-width="2" d="{sine_path(40, 190, y + 40, 5, 6)}"/>')
    b.append(arrow(150, 120, 192, 120, "phase", 2))
    b.append(text(40, 70, "light", "t-phase", "start"))
    # electrons
    for k, (dy, L) in enumerate([(-22, 150), (4, 210), (28, 120)]):
        y = 125 + dy
        b.append(f'<circle class="fill-zero" cx="{214 + L * 0.15:.0f}" cy="{y}" r="5"/>')
        b.append(arrow(222 + L * 0.15, y, 222 + L * 0.15 + L * 0.55, y, "zero", 1.6))
    b.append(text(320, 66, "electrons knocked out", "t-zero small"))
    # circuit: battery pushes back
    b.append(line(202, 170, 202, 270, "ink", 1.4))
    b.append(line(438, 170, 438, 270, "ink", 1.4))
    b.append(line(202, 270, 300, 270, "ink", 1.4))
    b.append(line(340, 270, 438, 270, "ink", 1.4))
    b.append(line(300, 256, 300, 284, "ink", 2.2))
    b.append(line(312, 262, 312, 278, "ink", 3.5))
    b.append(line(312, 270, 340, 270, "ink", 1.4))
    b.append(text(306, 300, "stopping voltage V, set to push electrons back", "small"))
    return svg(640, 316, "".join(b), "Light falls on a metal plate inside an evacuated tube. Electrons fly to a collector. A battery sets a voltage that pushes them back")


def fig_ke_vs_f():
    b = []
    X0, Y0, W, H = 70, 240, 520, 200
    fmax, emax = 1.6, 3.0           # 10^15 Hz, eV
    X = lambda f: X0 + W * f / fmax
    Y = lambda e: Y0 - H * e / emax
    b.append(arrow(X0, Y0, X0 + W + 14, Y0, "ink", 1.4))
    b.append(arrow(X0, Y0, X0, Y0 - H - 14, "ink", 1.4))
    for f in (0.4, 0.8, 1.2, 1.6):
        b.append(line(X(f), Y0, X(f), Y0 + 5, "ink", 1.2))
        b.append(text(X(f), Y0 + 18, f"{f:.1f}", "small"))
    for e in (1, 2, 3):
        b.append(line(X0 - 5, Y(e), X0, Y(e), "ink", 1.2))
        b.append(text(X0 - 10, Y(e), str(e), "small", "end"))
    b.append(text(X0 + W / 2, Y0 + 38, "frequency of the light, in units of 10¹⁵ Hz", ""))
    b.append(text(X0 + 6, Y0 - H - 16, "most energetic electron, eV", "", "start"))
    h = 4.1357  # eV per 10^15 Hz
    for W_, name, cls in ((2.3, "sodium", "zero"), (4.3, "zinc", "one")):
        f0 = W_ / h
        f1 = min(fmax, (emax + W_) / h)
        b.append(line(X(f0), Y(0), X(f1), Y(h * f1 - W_), cls, 2.6))
        b.append(f'<circle class="fill-{cls}" cx="{X(f0):.1f}" cy="{Y0}" r="4.5"/>')
        b.append(text(X(f0) - 8, Y0 - 12, f"{name}", f"t-{cls} small", "end"))
    b.append(text(X(1.12), Y(2.55), "both lines have slope h", "t-muted small", "end"))
    return svg(640, 300, "".join(b), "Energy of the fastest electrons against light frequency for sodium and zinc. Two parallel lines with slope h, starting at different threshold frequencies")


def fig_rows():
    """A row of atoms on a crystal surface; two rays leave at angle theta; the extra path is d sin theta."""
    b = []
    y0 = 200
    xs = [120 + 90 * k for k in range(5)]
    for x in xs:
        b.append(f'<circle class="fill-soft" cx="{x}" cy="{y0}" r="16"/>')
        b.append(f'<circle class="zero" cx="{x}" cy="{y0}" r="16" stroke-width="1.4"/>')
    b.append(line(xs[1], y0 + 30, xs[2], y0 + 30, "ink", 1.2))
    b.append(line(xs[1], y0 + 24, xs[1], y0 + 36, "ink", 1.2))
    b.append(line(xs[2], y0 + 24, xs[2], y0 + 36, "ink", 1.2))
    b.append(text((xs[1] + xs[2]) / 2, y0 + 48, "atom spacing d", "small"))
    # incoming beam straight down
    for x in xs[1:3]:
        b.append(arrow(x, 30, x, y0 - 20, "phase", 1.8))
    b.append(text(xs[2] + 10, 36, "electron beam in", "t-phase small", "start"))
    th = radians(40)
    ux, uy = -sin(th), -cos(th)   # leaving up and to the left, angle theta from the vertical
    for x in xs[1:3]:
        b.append(arrow(x, y0 - 18, x + 150 * ux, y0 - 18 + 150 * uy, "one", 2))
    # extra path: perpendicular dropped from atom 1 onto ray 2
    x1, x2 = xs[1], xs[2]
    t = (x1 - x2) * ux
    fx, fy = x2 + t * ux, y0 - 18 + t * uy
    b.append(line(x1, y0 - 18, fx, fy, "ink", 1.2, "4 3"))
    b.append(line(x2, y0 - 18, fx, fy, "ink", 4))
    b.append(text(fx + 40, fy + 26, "extra path d sin θ", "small", "start"))
    b.append(arc(x2, y0 - 18, 46, 90, 90 + 40, "phase", 1.6))
    b.append(text(x2 - 20, y0 - 80, "θ", "t-phase big"))
    return svg(640, 262, "".join(b), "Electrons fall on a row of atoms. Waves leaving two neighboring atoms at angle theta differ in path by d sin theta")


def fig_double_slit():
    b = []
    xb, xs = 200, 560
    b.append(f'<circle class="fill-zero" cx="50" cy="150" r="7"/>')
    b.append(text(50, 176, "source", "small"))
    # barrier with two slits at y = 125 and 175
    for y0, y1 in ((30, 118), (132, 168), (182, 270)):
        b.append(f'<rect class="fill-ink" x="{xb - 4}" y="{y0}" width="8" height="{y1 - y0}"/>')
    b.append(line(xb + 16, 125, xb + 16, 175, "ink", 1.2))
    b.append(line(xb + 10, 125, xb + 22, 125, "ink", 1.2))
    b.append(line(xb + 10, 175, xb + 22, 175, "ink", 1.2))
    b.append(text(xb + 26, 150, "d", "", "start"))
    for y in (125, 175):
        b.append(line(60, 150, xb - 6, y, "phase", 1.4, "5 4"))
    # paths to a point on the screen
    P = (xs, 80)
    for y in (125, 175):
        b.append(line(xb + 4, y, P[0], P[1], "one", 1.6))
    # screen
    b.append(f'<rect class="fill-surface" x="{xs}" y="20" width="14" height="260" stroke-width="1.4"/>')
    # fringe pattern drawn beside the screen
    pts = []
    for i in range(121):
        y = 20 + 260 * i / 120
        u = (y - 150) / 26.0
        I = cos(pi * u) ** 2 * exp(-(u / 3.2) ** 2)
        pts.append(f"{xs + 18 + 52 * I:.1f},{y:.1f}")
    b.append(f'<path class="zero" stroke-width="2" d="M{" L".join(pts)}"/>')
    b.append(line(xs + 82, 150, xs + 82, 176, "ink", 1.2))
    b.append(line(xs + 76, 150, xs + 88, 150, "ink", 1.2))
    b.append(line(xs + 76, 176, xs + 88, 176, "ink", 1.2))
    b.append(text(xs + 92, 163, "Δy", "", "start"))
    b.append(line(xb, 296, xs, 296, "ink", 1.2))
    b.append(line(xb, 290, xb, 302, "ink", 1.2))
    b.append(line(xs, 290, xs, 302, "ink", 1.2))
    b.append(text((xb + xs) / 2, 312, "distance to the screen L", "small"))
    b.append(text(xs + 7, 12, "screen", "small"))
    return svg(680, 322, "".join(b), "A source, a barrier with two slits a distance d apart, and a screen a distance L away. The pattern on the screen has bright bands spaced by delta y")


def slit_panels(centers, hw):
    """Slit 1 open, slit 2 open, both open. The dots on the screen, and how many land at each place."""
    rnd = random.Random(7)
    env = lambda v: 1.0 if abs(v) < 1e-9 else (sin(pi * v / 0.93) / (pi * v / 0.93)) ** 2      # v from -1 to 1 across the screen
    both = lambda v: 4 * env(v) * cos(pi * v / 0.2) ** 2
    b, y1, u = [], 262, 23                                                                     # baseline and height of one unit
    for k, cx in enumerate(centers):
        b.append(text(cx, 12, ("slit 1 open", "slit 2 open", "both open")[k], "small"))
        x, gaps = cx - hw, [(-9, k != 1), (9, k != 0)]
        for g, is_open in gaps:                                                                # the wall, seen from above
            b.append(f'<rect class="fill-ink" x="{x:.1f}" y="28" width="{cx + g - 4 - x:.1f}" height="6"/>')
            x = cx + g + 4
            if not is_open:
                b.append(f'<rect class="fill-one" x="{cx + g - 7:.1f}" y="21" width="14" height="6"/>')
        b.append(f'<rect class="fill-ink" x="{x:.1f}" y="28" width="{cx + hw - x:.1f}" height="6"/>')
        b.append(f'<rect class="fill-surface" x="{cx - hw:.1f}" y="62" width="{2 * hw}" height="70" stroke-width="1.2"/>')
        f, top, d = (both, 4, []) if k == 2 else (env, 1, [])
        while len(d) < (440 if k == 2 else 220):
            v = rnd.uniform(-1, 1)
            if rnd.uniform(0, top) < f(v):
                d.append(f"M{cx + v * (hw - 3):.0f},{rnd.uniform(65, 128):.0f}h2v2h-2z")
        b.append(f'<path class="fill-zero" d="{"".join(d)}"/>')
        curve = lambda f, n: " L".join(f"{cx - hw + 2 * hw * i / n:.1f},{y1 - u * f(2 * i / n - 1):.1f}" for i in range(n + 1))
        b.append(line(cx - hw, y1, cx + hw, y1, "rule", 1.2))
        if k == 2:
            b.append(f'<path class="ink" stroke-width="1.6" stroke-dasharray="5 4" d="M{curve(lambda v: 2 * env(v), 40)}"/>')
        b.append(f'<path class="zero" stroke-width="2.2" d="M{curve(f, 160 if k == 2 else 40)}"/>')
    b.append(text(centers[0] - hw, 50, "on the screen", "small", "start"))
    b.append(text(centers[0] - hw, 156, "how many land at each place", "small", "start"))
    b.append(line(centers[2] - hw - 6 if hw > 60 else centers[2] - hw - 62, 284, centers[2] - hw + 20 if hw > 60 else centers[2] - hw - 36, 284, "ink", 1.6, "5 4"))
    b.append(text(centers[2] - hw + 27 if hw > 60 else centers[2] - hw - 29, 284, "the sum of 1 and 2", "small", "start"))
    return b

def fig_apparatus():
    """The electron biprism experiment of 1989, drawn like an old engraving. The drawing is in story_pics.py."""
    return story_pics.apparatus()

def fig_one_or_two():
    return svg(680, 296, "".join(slit_panels((115, 340, 565), 98)), "Three panels. With slit 1 open, the dots on the screen form one broad hump. With slit 2 open, they form the same hump. With both slits open they form stripes. The stripes reach twice as high as the sum of the two humps at the center and fall to zero in between")


# ---------------------------------------------------------------- QF2
def _curve(f, x0, x1, X, Y, n=200):
    pts = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        pts.append(f"{X(x):.1f},{Y(f(x)):.1f}")
    return "M" + " L".join(pts)


def fig_density():
    """|psi|^2 with a thin strip dx at one place and a shaded area between a and b."""
    b = []
    X0, Y0, W, H = 50, 230, 560, 180
    X = lambda x: X0 + W * x
    Y = lambda v: Y0 - H * v / 2.2
    f = lambda x: 2 * sin(pi * x) ** 2
    b.append(arrow(X0, Y0, X0 + W + 16, Y0, "ink", 1.4))
    b.append(arrow(X0, Y0, X0, Y0 - H - 14, "ink", 1.4))
    b.append(text(X0 + W + 18, Y0 + 16, "position x", "small", "end"))
    b.append(text(X0 + 8, Y0 - H - 16, "probability density |ψ(x)|²", "", "start"))
    a_, b_ = 0.55, 0.8
    pts = [f"{X(a_):.1f},{Y0}"] + [f"{X(a_ + (b_ - a_) * i / 60):.1f},{Y(f(a_ + (b_ - a_) * i / 60)):.1f}" for i in range(61)] + [f"{X(b_):.1f},{Y0}"]
    b.append(f'<path class="fill-soft" d="M{" L".join(pts)} Z"/>')
    xs, dx = 0.22, 0.025
    b.append(f'<rect class="fill-one" x="{X(xs):.1f}" y="{Y(f(xs)):.1f}" width="{W * dx:.1f}" height="{Y0 - Y(f(xs)):.1f}" opacity="0.8"/>')
    b.append(f'<path class="zero" stroke-width="2.6" d="{_curve(f, 0, 1, X, Y)}"/>')
    b.append(text(X(xs) - 6, Y(f(xs)) - 62, "thin strip of width dx:", "t-one small", "end"))
    b.append(text(X(xs) - 6, Y(f(xs)) - 46, "probability |ψ(x)|² dx", "t-one small", "end"))
    b.append(line(X(xs) + W * dx / 2, Y(f(xs)) - 38, X(xs) + W * dx / 2, Y(f(xs)) - 6, "one", 1))
    b.append(text(X((a_ + b_) / 2), Y0 - 40, "area = P(a < x < b)", "t-zero small"))
    for v, lab in ((a_, "a"), (b_, "b")):
        b.append(line(X(v), Y0, X(v), Y0 + 6, "ink", 1.2))
        b.append(text(X(v), Y0 + 18, lab, ""))
    b.append(text(X(xs + dx / 2), Y0 + 18, "x", "t-one"))
    return svg(660, 260, '<g transform="translate(20,0)">' + "".join(b) + '</g>', "A probability density curve. A thin strip of width dx at x has area |psi|^2 dx. The shaded area between a and b is the probability of finding the particle there")


def fig_phasor_wave():
    """e^{ikx}: an arrow of fixed length turning as x increases; its real part traces a cosine."""
    b = []
    X0, Y0, W = 40, 110, 580
    n, R = 17, 34
    k = 2 * pi / (W / 2.0)  # two wavelengths across
    b.append(line(X0, Y0, X0 + W + 10, Y0, "grid", 1.2))
    for i in range(n - 1):                       # an arrow at the very end would leave the drawing
        x = X0 + W * i / (n - 1)
        th = k * (x - X0)
        b.append(f'<circle class="grid" cx="{x:.1f}" cy="{Y0}" r="{R}" stroke-width="0.8"/>')
        b.append(arrow(x, Y0, x + R * cos(th) * 0.0 + R * 0.0 + R * cos(th), Y0 - R * sin(th), "phase", 1.8))
    pts = []
    for i in range(201):
        x = X0 + W * i / 200
        pts.append(f"{x:.1f},{Y0 + 90 - 30 * cos(k * (x - X0)):.1f}")
    b.append(line(X0, Y0 + 90, X0 + W + 10, Y0 + 90, "grid", 1.2))
    b.append(f'<path class="zero" stroke-width="2.4" d="M{" L".join(pts)}"/>')
    b.append(text(X0, Y0 + 52, "real part, A cos(kx)", "t-zero small", "start"))
    b.append(text(X0, 18, "ψ(x) = A e^(ikx): an arrow of fixed length A that turns as x grows", "t-phase small", "start"))
    x1, x2 = X0, X0 + W / 2
    b.append(line(x1, Y0 + 134, x2, Y0 + 134, "ink", 1.2))
    b.append(line(x1, Y0 + 128, x1, Y0 + 140, "ink", 1.2))
    b.append(line(x2, Y0 + 128, x2, Y0 + 140, "ink", 1.2))
    b.append(text((x1 + x2) / 2, Y0 + 150, "one full turn = one wavelength λ = 2π/k", "small"))
    return svg(640, 272, "".join(b), "A row of arrows of equal length, each turned a little more than the last. Below, their horizontal parts trace a cosine wave")


def fig_two_bumps():
    b = []
    X0, Y0, W, H = 50, 200, 560, 160
    X = lambda x: X0 + W * x
    g = lambda x, m: exp(-((x - m) / 0.07) ** 2 / 2)
    f = lambda x: g(x, 0.25) + g(x, 0.75)
    Y = lambda v: Y0 - H * v / 1.1
    b.append(arrow(X0, Y0, X0 + W + 16, Y0, "ink", 1.4))
    b.append(f'<path class="zero" stroke-width="2.6" d="{_curve(f, 0, 1, X, Y)}"/>')
    b.append(line(X(0.5), Y0, X(0.5), Y0 - H - 6, "one", 2, "6 4"))
    b.append(text(X(0.5), Y0 - H - 16, "average position ⟨x⟩", "t-one small"))
    b.append(text(X(0.5), Y0 + 18, "rarely here", "t-one small"))
    for m in (0.25, 0.75):
        b.append(text(X(m), Y0 + 18, "often found here", "t-zero small"))
    return svg(640, 228, "".join(b), "A probability density with two bumps. The average position sits in the gap between them, where the particle is almost never found")


# ---------------------------------------------------------------- QF3
def fig_gauss_pair():
    """Narrow in x goes with wide in k, and the other way round."""
    b = []
    def panel(x0, y0, w, h, sig, cls, lab, axis):
        b.append(line(x0, y0, x0 + w, y0, "ink", 1.2))
        pts = []
        for i in range(161):
            u = -1 + 2 * i / 160
            pts.append(f"{x0 + w * (u + 1) / 2:.1f},{y0 - h * exp(-u * u / (2 * sig * sig)):.1f}")
        b.append(f'<path class="{cls}" stroke-width="2.4" d="M{" L".join(pts)}"/>')
        b.append(text(x0 + w / 2, y0 + 16, axis, "small"))
        b.append(text(x0 + w / 2, y0 - h - 12, lab, f"t-{cls} small"))
    for row, (sx, sk, title) in enumerate(((0.12, 0.5, "a narrow packet"), (0.45, 0.13, "a wide packet"))):
        y = 124 + 140 * row
        b.append(text(20, y - 104, title, "t-muted", "start"))
        panel(40, y, 260, 70, sx, "zero", "|ψ(x)|²", "position x")
        panel(360, y, 260, 70, sk, "one", "|A(k)|²", "wave number k")
        b.append(arrow(310, y - 30, 350, y - 30, "ink", 1.6))
    return svg(660, 300, "".join(b), "Top: a narrow packet in position needs a wide spread of wave numbers. Bottom: a wide packet needs only a narrow spread")


def fig_single_slit():
    b = []
    xs, xscr = 220, 560
    b.append(text(40, 40, "particles arrive", "small", "start"))
    for y in (90, 120, 150, 180, 210):
        b.append(arrow(40, y, xs - 40, y, "phase", 1.4))
    b.append('<rect class="fill-ink" x="216" y="20" width="8" height="122"/>')
    b.append('<rect class="fill-ink" x="216" y="178" width="8" height="122"/>')
    b.append(line(xs - 16, 142, xs - 16, 178, "ink", 1.2))
    b.append(line(xs - 22, 142, xs - 10, 142, "ink", 1.2))
    b.append(line(xs - 22, 178, xs - 10, 178, "ink", 1.2))
    b.append(text(xs - 26, 160, "a", "", "end"))
    for ang in (-14, -7, 0, 7, 14):
        a = radians(ang)
        b.append(line(xs + 4, 160, xs + 4 + 330 * cos(a), 160 - 330 * sin(a), "zero", 1.2, "4 4"))
    b.append(f'<rect class="fill-surface" x="{xscr}" y="20" width="14" height="280" stroke-width="1.4"/>')
    pts = []
    for i in range(141):
        y = 20 + 280 * i / 140
        u = (y - 160) / ((xscr - xs - 4) * tan(radians(14)))    # the first dark band is where the ray at the angle lambda/a lands
        I = 1.0 if abs(u) < 1e-6 else (sin(pi * u) / (pi * u)) ** 2
        pts.append(f"{xscr + 18 + 56 * I:.1f},{y:.1f}")
    b.append(f'<path class="one" stroke-width="2" d="M{" L".join(pts)}"/>')
    b.append(text(xscr + 7, 12, "screen", "small"))
    b.append(arc(xs + 4, 160, 120, 0, 14, "phase", 1.6))
    b.append(text(xs + 118, 102, "θ ≈ λ/a", "t-phase"))
    return svg(680, 304, "".join(b), "Particles pass a single slit of width a. Behind it the beam spreads by an angle of about lambda over a, and the screen shows a central bright band")


# ---------------------------------------------------------------- QF4
def fig_curvature():
    """Where E > V, psi bends back toward the axis; where E < V it bends away."""
    b = []
    def panel(x0, title, sub, f, cls):
        w, y0, A = 270, 150, 70
        b.append(text(x0 + w / 2, 24, title, "t-muted"))
        b.append(text(x0 + w / 2, 44, sub, f"t-{cls} small"))
        b.append(line(x0, y0, x0 + w, y0, "ink", 1.2))
        pts = [f"{x0 + w * i / 160:.1f},{y0 - A * f(i / 160):.1f}" for i in range(161)]
        b.append(f'<path class="{cls}" stroke-width="2.6" d="M{" L".join(pts)}"/>')
        b.append(text(x0 + w, y0 + 18, "x", "small", "end"))
    panel(30, "E greater than V", "ψ bends back toward the axis and oscillates", lambda u: sin(2 * pi * 1.5 * u), "zero")
    panel(360, "E less than V", "ψ bends away from the axis", lambda u: 0.98 * exp(-4 * u) + 0.02, "one")
    b.append(text(30 + 135, 250, "kinetic energy E − V > 0", "small"))
    b.append(text(360 + 135, 250, "classically forbidden, E − V < 0", "small"))
    return svg(680, 266, '<g transform="translate(10,0)">' + "".join(b) + '</g>', "Left: where the energy is above the potential, the wave function curves back toward the axis and oscillates. Right: where it is below, the wave function curves away and dies off")


def fig_box_levels():
    b = []
    xl, xr, yb = 200, 440, 300
    b.append(f'<rect class="fill-ink" x="{xl - 10}" y="20" width="10" height="{yb - 20 + 4}"/>')
    b.append(f'<rect class="fill-ink" x="{xr}" y="20" width="10" height="{yb - 20 + 4}"/>')
    b.append(line(xl, yb, xr, yb, "ink", 1.4))
    b.append(text((xl + xr) / 2, yb + 18, "box of length L", "small"))
    scale = 28
    for n, cls in ((1, "zero"), (2, "one"), (3, "phase"), (4, "zero")):
        y = yb - 15 * n * n - 10
        b.append(line(xl, y, xr, y, "rule", 1, "4 4"))
        pts = [f"{xl + (xr - xl) * i / 120:.1f},{y - 18 * sin(n * pi * i / 120):.1f}" for i in range(121)]
        b.append(f'<path class="{cls}" stroke-width="2.2" d="M{" L".join(pts)}"/>')
        b.append(text(xr + 22, y, f"n = {n},  E = {n * n} E₁", f"t-{cls} small", "start"))
        b.append(text(xl - 22, y, f"{n} half-wave{'s' if n > 1 else ''}", "small", "end"))
    b.append(text(xr + 22, 16, "energy ↑", "t-muted", "start"))
    return svg(660, 326, "".join(b), "A box with its first four energy levels. Each level's wave function is a whole number of half-waves that fit between the walls. The energies grow as n squared")


# ---------------------------------------------------------------- QF5
def fig_finite_well():
    b = []
    xl, xr, yb, yt = 220, 440, 250, 60
    # potential: high outside, low inside
    b.append(f'<path class="ink" stroke-width="2" d="M40,{yt} L{xl},{yt} L{xl},{yb} L{xr},{yb} L{xr},{yt} L620,{yt}"/>')
    b.append(text(60, yt - 14, "V₀", "", "start"))
    E = 180
    b.append(line(40, E, 620, E, "rule", 1, "5 4"))
    b.append(text(612, E - 12, "energy E", "small", "end"))
    pts = []
    w = xr - xl
    kin = pi / (w * 1.25)
    for i in range(301):
        x = 60 + (600 - 60) * i / 300
        if x < xl:
            v = cos(kin * (xl - (xl + xr) / 2)) * exp(-(xl - x) / 34)
        elif x > xr:
            v = cos(kin * (xr - (xl + xr) / 2)) * exp(-(x - xr) / 34)
        else:
            v = cos(kin * (x - (xl + xr) / 2))
        pts.append(f"{x:.1f},{E - 70 * v:.1f}")
    b.append(f'<path class="zero" stroke-width="2.6" d="M{" L".join(pts)}"/>')
    b.append(text(xl - 70, E - 40, "decaying tail", "t-zero small"))
    b.append(text(xr + 70, E - 40, "decaying tail", "t-zero small"))
    b.append(line(xr, E + 34, xr + 34, E + 34, "ink", 1.4))
    b.append(line(xr, E + 27, xr, E + 41, "ink", 1.4))
    b.append(line(xr + 34, E + 27, xr + 34, E + 41, "ink", 1.4))
    b.append(text(xr + 42, E + 34, "1/κ, the", "small", "start"))
    b.append(text(xr + 42, E + 50, "penetration depth", "small", "start"))
    b.append(text((xl + xr) / 2, yb + 18, "inside the well E > V, so ψ oscillates", "small"))
    return svg(660, 280, "".join(b), "A well with walls of finite height. Inside, the wave function oscillates. It does not stop at the walls but leaks into them with tails that decay over a length of about one over kappa")


def fig_stm():
    b = []
    # tip
    b.append('<path class="fill-ink" d="M300,20 L380,20 L345,150 L335,150 Z"/>')
    b.append('<circle class="fill-ink" cx="340" cy="152" r="6"/>')
    b.append(text(392, 40, "sharp metal tip", "small", "start"))
    # atoms of the surface
    for k in range(9):
        x = 100 + 60 * k
        b.append(f'<circle class="fill-soft" cx="{x}" cy="222" r="28"/>')
        b.append(f'<circle class="zero" cx="{x}" cy="222" r="28" stroke-width="1.3"/>')
    b.append(text(340, 268, "atoms of the surface", "small"))
    b.append(line(352, 158, 352, 192, "ink", 1.2))
    b.append(line(346, 158, 358, 158, "ink", 1.2))
    b.append(line(346, 194, 358, 194, "ink", 1.2))
    b.append(text(362, 176, "gap d, under 1 nm", "small", "start"))
    for dx in (-6, 0, 6):
        b.append(arrow(340 + dx, 162, 340 + dx, 190, "one", 1.3))
    b.append(text(200, 150, "electrons tunnel across the gap", "t-one small"))
    b.append(text(200, 166, "current ∝ e^(−2κd)", "t-one small"))
    return svg(660, 284, "".join(b), "A scanning tunneling microscope. A sharp metal tip sits less than a nanometer above a row of surface atoms, and electrons tunnel across the gap")


def fig_hcl():
    b = []
    # molecule
    b.append('<circle class="fill-soft" cx="90" cy="120" r="22"/><circle class="zero" cx="90" cy="120" r="22" stroke-width="1.4"/>')
    b.append(text(90, 120, "H", "big"))
    b.append('<circle class="fill-soft" cx="250" cy="120" r="40"/><circle class="one" cx="250" cy="120" r="40" stroke-width="1.4"/>')
    b.append(text(250, 120, "Cl", "big"))
    pts = []
    for i in range(121):
        x = 112 + (210 - 112) * i / 120
        pts.append(f"{x:.1f},{120 + 12 * sin(2 * pi * 6 * i / 120):.1f}")
    b.append(f'<path class="ink" stroke-width="1.8" d="M{" L".join(pts)}"/>')
    b.append(text(170, 178, "the bond acts like a spring", "small"))
    # ladder of levels
    x0, x1, y0 = 380, 600, 250
    for n in range(5):
        y = y0 - 22 - 42 * n
        b.append(line(x0, y, x1, y, "zero" if n == 0 else "rule", 2 if n == 0 else 1.4))
        b.append(text(x1 + 8, y, f"n = {n}", "small", "start"))
    b.append(line(x0, y0, x1, y0, "ink", 1, "4 4"))
    b.append(text(x0 - 6, y0, "bottom of the well", "small", "end"))
    b.append(text(x0 - 6, y0 - 22, "½hf above it", "t-zero small", "end"))
    b.append(arrow(490, y0 - 22, 490, y0 - 64, "phase", 2.2))
    b.append(text(500, y0 - 44, "one infrared photon, hf", "t-phase small", "start"))
    return svg(680, 270, "".join(b), "Left: an HCl molecule, with its bond drawn as a spring. Right: its vibrational levels, equally spaced by h f, with the lowest level half a step above the bottom of the well")


def _barrier_psi(k, kap, a):
    """Wave function for a rectangular barrier from x = 0 to a, incoming amplitude 1 from the left.
    Returns a function x -> complex psi. Inside: C e^(-kap x) + D e^(kap x)."""
    from cmath import exp as cexp
    # anchor on the right: psi = e^(ik(x-a)) for x > a
    Cr, Dr = (1 - 1j * k / kap) / 2, (1 + 1j * k / kap) / 2
    p0 = Cr * cexp(kap * a) + Dr * cexp(-kap * a)
    d0 = -kap * Cr * cexp(kap * a) + kap * Dr * cexp(-kap * a)
    A, B = (p0 + d0 / (1j * k)) / 2, (p0 - d0 / (1j * k)) / 2
    def psi(x):
        if x < 0:
            return (cexp(1j * k * x) + B / A * cexp(-1j * k * x))
        if x > a:
            return cexp(1j * k * (x - a)) / A
        return (Cr * cexp(-kap * (x - a)) + Dr * cexp(kap * (x - a))) / A
    return psi, 1 / abs(A) ** 2


def fig_barrier():
    """Top: a snapshot of Re psi across a finite barrier. Bottom: the potential, drawn schematically."""
    b = []
    x0, x1, xa, xb = 40, 640, 270, 410
    k = 2 * pi / 80          # per pixel
    kap = 1.5 / (xb - xa)    # kappa a = 1.5
    psi, T = _barrier_psi(k, kap, xb - xa)
    yc, A = 122, 30
    b.append(f'<rect class="fill-soft" x="{xa}" y="8" width="{xb - xa}" height="{210}"/>')
    b.append(line(x0, yc, x1, yc, "grid", 1))
    pts = [f"{x:.1f},{yc - A * psi(x - xa).real:.1f}" for x in [x0 + (x1 - x0) * i / 600 for i in range(601)]]
    b.append(f'<path class="zero" stroke-width="2.4" d="M{" L".join(pts)}"/>')
    env = [f"{x:.1f},{yc - A * abs(psi(x - xa)):.1f}" for x in [x0 + (x1 - x0) * i / 300 for i in range(301)]]
    b.append(f'<path class="one" stroke-width="1.4" stroke-dasharray="4 4" d="M{" L".join(env)}"/>')
    b.append(text(150, 24, "e^(ikx) + r e^(−ikx)", "t-zero small"))
    b.append(text((xa + xb) / 2, 24, "C e^(−κx) + D e^(κx)", "t-zero small"))
    b.append(text(540, 24, "t e^(ikx)", "t-zero small"))
    b.append(text(150, 204, "incoming + reflected", "small"))
    b.append(text((xa + xb) / 2, 204, "inside", "small"))
    b.append(text(540, 204, "transmitted", "small"))
    b.append(text(636, 84, "|ψ|", "t-one small", "end"))
    # potential below
    yb, yv, ye = 300, 238, 266
    b.append(f'<path class="ink" stroke-width="2" d="M{x0},{yb} L{xa},{yb} L{xa},{yv} L{xb},{yv} L{xb},{yb} L{x1},{yb}"/>')
    b.append(line(x0, ye, x1, ye, "rule", 1.2, "5 4"))
    b.append(text(x0, ye - 12, "energy E", "small", "start"))
    b.append(text(xb + 8, yv, "V₀", "", "start"))
    b.append(text(xa - 6, yb - 12, "V = 0", "small", "end"))
    b.append(line(xa, yb + 14, xb, yb + 14, "ink", 1.2))
    b.append(text((xa + xb) / 2, yb + 28, "width a", "small"))
    return svg(680, 338, "".join(b), "Top: a snapshot of the wave function meeting a barrier. On the left the incoming and reflected waves overlap. Inside the barrier the wave function falls off. On the right a smaller wave leaves. Bottom: the barrier of height V naught and width a, with the particle's energy E below its top")


# ---------------------------------------------------------------- QF6
def fig_coulomb():
    """The Coulomb well -ke^2/r drawn on both sides of the proton, with the first three levels."""
    b = []
    xc, sx = 340, 15.0           # px per Bohr radius
    y0, sy = 40, 17.0            # y of E = 0, px per eV
    Y = lambda E: y0 - sy * E
    rmin = 27.2114 / 16          # where V = -16 eV, the bottom of the drawing
    b.append(line(40, y0, 640, y0, "rule", 1.2, "5 4"))
    b.append(text(636, y0 - 14, "E = 0, the electron is free", "small", "end"))
    for sgn in (-1, 1):
        pts = []
        for i in range(400):
            r = rmin + (20 - rmin) * i / 399
            pts.append(f"{xc + sgn * sx * r:.1f},{Y(-27.2114 / r):.1f}")
        b.append(f'<path class="ink" stroke-width="2.2" d="M{" L".join(pts)}"/>')
        b.append(arrow(xc + sgn * sx * rmin, Y(-16) - 2, xc + sgn * sx * rmin * 0.93, Y(-16) + 16, "ink", 1.6))
    b.append(text(xc + sx * rmin + 10, Y(-16) + 8, "keeps falling", "small", "start"))
    b.append(f'<circle class="fill-one" cx="{xc}" cy="{Y(-16) + 14}" r="6"/>')
    b.append(text(xc, Y(-16) + 32, "proton", "small"))
    for n, cls in ((1, "zero"), (2, "one"), (3, "phase")):
        E = -13.6 / n ** 2
        rt = 2 * n * n                  # turning radius in a0, where -ke^2/r = E
        b.append(line(xc - sx * rt, Y(E), xc + sx * rt, Y(E), cls, 2.2))
    b.append(text(xc + sx * 2 + 8, Y(-13.6), "E₁ = −13.6 eV", "t-zero small", "start"))
    b.append(text(xc, Y(-3.4) - 10, "E₂ = −3.4 eV", "t-one small"))
    b.append(text(xc, Y(-13.6 / 9) - 10, "E₃ = −1.5 eV", "t-phase small"))
    b.append(text(60, Y(-9), "V(r) = −ke²/r", "", "start"))
    b.append(text(xc + sx * 2 + 8, Y(-13.6) + 18, "out to r = 2a₀", "small", "start"))
    return svg(680, 360, "".join(b), "The potential energy of an electron near a proton, minus k e squared over r, drawn on both sides of the proton. It plunges toward the proton without limit. The first three energy levels are drawn inside it, at minus 13.6, minus 3.4 and minus 1.5 electron volts, each reaching out to where it meets the curve")


def fig_h_levels():
    b = []
    xl, xr, ytop, sy = 150, 600, 40, 21.0
    Y = lambda E: ytop - sy * E
    for n in range(1, 8):
        E = -13.6 / n ** 2
        b.append(line(xl, Y(E), xr, Y(E), "ink" if n <= 3 else "rule", 1.6 if n <= 3 else 1))
    b.append(line(xl, Y(0), xr, Y(0), "rule", 1.2, "5 4"))
    for n, lab in ((1, "n = 1, −13.6 eV"), (2, "n = 2, −3.40 eV"), (3, "n = 3, −1.51 eV")):
        b.append(text(xl - 8, Y(-13.6 / n ** 2), lab, "small", "end"))
    b.append(text(xl - 8, Y(0) - 10, "n → ∞, 0 eV", "small", "end"))
    def drop(x, ni, nf, style):
        y1, y2 = Y(-13.6 / ni ** 2), Y(-13.6 / nf ** 2)
        b.append(f'<line x1="{x}" y1="{y1:.1f}" x2="{x}" y2="{y2 - 8:.1f}" stroke-width="2.2" style="{style}"/>')
        b.append(f'<path d="M{x},{y2:.1f} L{x - 5},{y2 - 10:.1f} L{x + 5},{y2 - 10:.1f} Z" style="fill:{style.split(":")[1]}"/>')
    for i, ni in enumerate((2, 3, 4)):
        drop(182 + 18 * i, ni, 1, "stroke:var(--phase)")
    b.append(text(200, Y(-13.6) + 20, "Lyman, ultraviolet", "t-phase small"))
    vis = {3: "#d23c3c", 4: "#1aa3b8", 5: "#3e5fd6", 6: "#7a4fd0"}
    for i, ni in enumerate((3, 4, 5, 6)):
        drop(330 + 22 * i, ni, 2, "stroke:" + vis[ni])
    b.append(text(363, Y(-3.4) + 20, "Balmer, visible", "small"))
    for i, ni in enumerate((4, 5, 6)):
        drop(500 + 18 * i, ni, 3, "stroke:var(--one)")
    b.append(text(518, Y(-1.51) + 20, "Paschen, infrared", "t-one small"))
    b.append(text(xr + 6, 14, "energy ↑", "t-muted", "end"))
    return svg(660, 362, "".join(b), "The energy levels of hydrogen, to scale, crowding together toward zero. Arrows show jumps down to level 1 in the ultraviolet, to level 2 in the visible, and to level 3 in the infrared")


def fig_shell():
    """|psi|^2 falls from the center, the shell area 4 pi r^2 grows, their product P(r) peaks at a0."""
    b = []
    x0, x1, yb, H = 60, 620, 250, 190
    X = lambda r: x0 + (x1 - x0) * r / 5
    b.append(line(x0, yb, x1 + 10, yb, "ink", 1.2))
    b.append(line(x0, yb, x0, yb - H - 10, "ink", 1.2))
    for r in range(6):
        b.append(text(X(r), yb + 16, f"{r}a₀" if r else "0", "small"))
    b.append(text(x1 + 10, yb + 34, "distance r from the proton", "small", "end"))
    dens = [f"{X(r):.1f},{yb - H * exp(-2 * r):.1f}" for r in [5 * i / 200 for i in range(201)]]
    b.append(f'<path class="one" stroke-width="2" stroke-dasharray="6 4" d="M{" L".join(dens)}"/>')
    shell = [f"{X(r):.1f},{yb - H * min(r * r / 4.0, 1.05):.1f}" for r in [5 * i / 200 for i in range(201)] if r * r / 4.0 <= 1.05]
    b.append(f'<path class="phase" stroke-width="2" stroke-dasharray="2 4" d="M{" L".join(shell)}"/>')
    P = [f"{X(r):.1f},{yb - H * r * r * exp(2 - 2 * r):.1f}" for r in [5 * i / 200 for i in range(201)]]
    b.append(f'<path class="zero" stroke-width="2.8" d="M{" L".join(P)}"/>')
    b.append(line(X(1), yb, X(1), yb - H, "zero", 1, "3 3"))
    lx, ly = X(3.05), yb - H + 4
    b.append(line(lx, ly, lx + 30, ly, "one", 2, "6 4"))
    b.append(text(lx + 38, ly, "|ψ|², largest at the proton", "t-one small", "start"))
    b.append(line(lx, ly + 24, lx + 30, ly + 24, "phase", 2, "2 4"))
    b.append(text(lx + 38, ly + 24, "shell area 4πr²", "t-phase small", "start"))
    b.append(line(lx, ly + 48, lx + 30, ly + 48, "zero", 2.8))
    b.append(text(lx + 38, ly + 48, "P(r) = 4πr²|ψ|²", "t-zero small", "start"))
    b.append(text(X(1), yb - H - 14, "peak at a₀", "t-zero small"))
    return svg(680, 296, "".join(b), "Three curves against the distance from the proton. The probability density falls from its largest value at the proton. The area of a shell at radius r grows as r squared. Their product, the radial probability, starts at zero, peaks at one Bohr radius and then falls")

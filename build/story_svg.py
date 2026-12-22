"""Drawn figures and icons for the real-world cards. Colors come from the page theme
through CSS variables, so every drawing follows light and dark mode."""
import math
import re
import numpy as np

INK = "stroke:var(--ink-2)"
Z, O, P = "var(--zero)", "var(--one)", "var(--phase)"


def svg(w, h, body, label):
    body = re.sub(r'<text[^>]*> </text>', '', body)
    return (f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="{label}">'
            + body + '</svg>')


def path(pts):
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)


def wave(x0, x1, y, amp, period, phase=0.0, env=None, n=240):
    pts = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        a = amp * (env(x) if env else 1.0)
        pts.append((x, y - a * math.sin(2 * math.pi * (x - x0) / period + phase)))
    return path(pts)


def phone_bits():
    from gator_grid import grid
    g = grid()
    x0, y0, p = 62, 46, 5
    cells = {0: [], 1: []}
    for r in range(g.shape[0]):
        for c in range(g.shape[1]):
            cells[int(g[r, c])].append(f"M{x0 + c * p},{y0 + r * p}h4v4h-4z")
    body = ('<rect x="48" y="32" width="236" height="128" rx="16" style="fill:var(--surface);stroke:var(--ink-2);stroke-width:2"/>'
            '<rect x="59" y="43" width="206" height="106" rx="3" style="fill:var(--bench);stroke:var(--rule-strong)"/>'
            f'<path d="{"".join(cells[0])}" style="fill:var(--zero);opacity:.8"/>'
            f'<path d="{"".join(cells[1])}" style="fill:var(--one)"/>'
            '<circle cx="275" cy="96" r="4" style="fill:none;stroke:var(--ink-2)"/>'
            '<rect x="92" y="178" width="11" height="11" rx="1.5" style="fill:var(--zero);opacity:.8"/><text x="109" y="188">0, off</text>'
            '<rect x="182" y="178" width="11" height="11" rx="1.5" style="fill:var(--one)"/><text x="199" y="188">1, on</text>')
    return svg(320, 200, body, "A phone whose screen is a grid of 800 bits. The bits that are on, in orange, draw an alligator on a blue background of bits that are off")


def headphones():
    body = ('<path d="M60,112 A100,92 0 0 1 260,112" style="fill:none;stroke:var(--ink-2);stroke-width:6;stroke-linecap:round"/>'
            '<rect x="40" y="104" width="38" height="66" rx="13" style="fill:var(--surface);stroke:var(--ink-2);stroke-width:2"/>'
            '<rect x="242" y="104" width="38" height="66" rx="13" style="fill:var(--surface);stroke:var(--ink-2);stroke-width:2"/>'
            f'<path d="{wave(100, 220, 94, 12, 40)}" style="fill:none;stroke:{O};stroke-width:2.2"/>'
            f'<path d="{wave(100, 220, 150, 12, 40, math.pi)}" style="fill:none;stroke:{P};stroke-width:2.2"/>'
            f'<path d="M100,180 L220,180" style="fill:none;stroke:{Z};stroke-width:2.6"/>'
            '<text x="160" y="74" text-anchor="middle">noise</text>'
            '<text x="160" y="127" text-anchor="middle">+ speaker</text>'
            '<text x="160" y="197" text-anchor="middle">= you hear</text>')
    return svg(320, 200, body, "Headphones. The noise wave and the speaker wave, half a cycle apart, add to a flat line")


def lcd():
    rods = []
    for i in range(5):
        ang = 90 - 90 * i / 4
        cx, cy = 136 + i * 13, 80
        dx, dy = 9 * math.cos(math.radians(ang)), 9 * math.sin(math.radians(ang))
        rods.append(f'<line x1="{cx - dx:.1f}" y1="{cy - dy:.1f}" x2="{cx + dx:.1f}" y2="{cy + dy:.1f}" '
                    f'style="stroke:{P};stroke-width:4;stroke-linecap:round"/>')
    vlines = "".join(f'<line x1="{72 + k * 3}" y1="34" x2="{72 + k * 3}" y2="126" style="stroke:var(--ink-2);stroke-width:.8"/>' for k in range(5))
    hlines = "".join(f'<line x1="222" y1="{38 + k * 10}" x2="240" y2="{38 + k * 10}" style="stroke:var(--ink-2);stroke-width:.8"/>' for k in range(9))
    body = ('<rect x="10" y="30" width="24" height="100" rx="3" style="fill:var(--one-soft);stroke:var(--one)"/>'
            + "".join(f'<line x1="36" y1="{48 + k * 16}" x2="54" y2="{48 + k * 16}" style="stroke:var(--one);stroke-width:1.5"/>' for k in range(5)) +
            '<rect x="68" y="30" width="20" height="100" rx="2" style="fill:var(--surface);stroke:var(--ink-2)"/>' + vlines +
            f'<line x1="106" y1="66" x2="106" y2="94" style="stroke:{Z};stroke-width:2.4"/>'
            f'<path d="M101,71 L106,64 L111,71 M101,89 L106,96 L111,89" style="fill:none;stroke:{Z};stroke-width:2"/>'
            '<rect x="124" y="30" width="76" height="100" rx="4" style="fill:var(--phase-soft);stroke:var(--phase)"/>' + "".join(rods) +
            f'<line x1="204" y1="80" x2="216" y2="80" style="stroke:{Z};stroke-width:2.4"/>'
            '<rect x="218" y="30" width="26" height="100" rx="2" style="fill:var(--surface);stroke:var(--ink-2)"/>' + hlines +
            '<path d="M262,80 Q292,56 322,80 Q292,104 262,80 Z" style="fill:var(--surface);stroke:var(--ink-2);stroke-width:1.6"/>'
            '<circle cx="292" cy="80" r="8" style="fill:var(--ink-2)"/>'
            '<text x="22" y="150" text-anchor="middle">light</text><text x="78" y="150" text-anchor="middle">filter</text>'
            '<text x="162" y="150" text-anchor="middle">crystal</text><text x="231" y="150" text-anchor="middle">filter</text>'
            f'<text x="162" y="116" text-anchor="middle" style="font-size:11px;fill:{P}">turns 90°</text>')
    return svg(330, 160, body, "An LCD pixel. Light, a filter, a liquid crystal that turns the polarization, a crossed filter, and the eye")


def ligo():
    body = ('<rect x="14" y="170" width="40" height="22" rx="3" style="fill:var(--one-soft);stroke:var(--one)"/>'
            '<text x="34" y="210" text-anchor="middle">laser</text>'
            f'<line x1="54" y1="181" x2="292" y2="181" style="stroke:{Z};stroke-width:2.2"/>'
            f'<line x1="96" y1="181" x2="96" y2="22" style="stroke:{Z};stroke-width:2.2"/>'
            '<line x1="86" y1="191" x2="106" y2="171" style="stroke:var(--ink-2);stroke-width:3"/>'
            '<line x1="296" y1="168" x2="296" y2="194" style="stroke:var(--ink-2);stroke-width:5"/>'
            '<line x1="83" y1="18" x2="109" y2="18" style="stroke:var(--ink-2);stroke-width:5"/>'
            '<path d="M84,206 A12,12 0 0 0 108,206 Z" style="fill:var(--phase-soft);stroke:var(--phase)"/>'
            f'<line x1="96" y1="181" x2="96" y2="200" style="stroke:{P};stroke-width:2;stroke-dasharray:3 3"/>'
            '<text x="196" y="172" text-anchor="middle">4 km</text>'
            '<text x="104" y="104" transform="rotate(-90 104 104)" text-anchor="middle" dy="-2"> </text>'
            '<text x="120" y="100">4 km</text>'
            '<text x="300" y="160" text-anchor="end">mirror</text><text x="116" y="22">mirror</text>'
            '<text x="120" y="214">detector</text>')
    return svg(320, 222, body, "An L-shaped interferometer with two 4 km arms, a beam splitter at the corner, mirrors at the ends and a detector")


def qkd():
    phot = []
    for i, ang in enumerate([0, 45, 90, 135, 0, 90]):
        cx = 92 + i * 34
        dx, dy = 9 * math.cos(math.radians(ang)), -9 * math.sin(math.radians(ang))
        phot.append(f'<circle cx="{cx}" cy="80" r="12" style="fill:var(--surface);stroke:var(--rule-strong)"/>'
                    f'<line x1="{cx - dx:.1f}" y1="{80 - dy:.1f}" x2="{cx + dx:.1f}" y2="{80 + dy:.1f}" style="stroke:{Z};stroke-width:2.4;stroke-linecap:round"/>')
    body = ('<line x1="58" y1="80" x2="284" y2="80" style="stroke:var(--rule-strong);stroke-width:3"/>'
            + "".join(phot) +
            '<circle cx="36" cy="80" r="22" style="fill:var(--zero-soft);stroke:var(--zero)"/><text x="36" y="85" text-anchor="middle">A</text>'
            '<circle cx="306" cy="80" r="22" style="fill:var(--zero-soft);stroke:var(--zero)"/><text x="306" y="85" text-anchor="middle">B</text>'
            '<path d="M150,26 Q176,8 202,26 Q176,44 150,26 Z" style="fill:var(--surface);stroke:var(--one);stroke-width:1.6"/>'
            '<circle cx="176" cy="26" r="6" style="fill:var(--one)"/>'
            f'<line x1="176" y1="40" x2="176" y2="64" style="stroke:{O};stroke-width:1.6;stroke-dasharray:3 3"/>'
            '<text x="36" y="124" text-anchor="middle">sender</text><text x="306" y="124" text-anchor="middle">receiver</text>'
            '<text x="214" y="30">listener?</text>')
    return svg(340, 134, body, "A sender and a receiver linked by single photons, each with its own polarization, and an eavesdropper trying to listen")


def density():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    x = np.linspace(0, 320, 321)
    y = np.linspace(0, 200, 201)
    X, Y = np.meshgrid(x, y)
    f = (np.exp(-((X - 122) ** 2 + (Y - 100) ** 2) / (2 * 30 ** 2))
         + np.exp(-((X - 198) ** 2 + (Y - 100) ** 2) / (2 * 30 ** 2)))
    levels = [0.12, 0.3, 0.55, 0.8, 0.95]
    cs = plt.contour(X, Y, f, levels=levels)
    paths = []
    for li, segs in enumerate(cs.allsegs):
        for seg in segs:
            if len(seg) < 3:
                continue
            op = 0.25 + 0.15 * li
            paths.append(f'<path d="{path(seg[::4])} Z" style="fill:var(--zero);fill-opacity:{0.07 + 0.05 * li:.2f};stroke:var(--zero);stroke-opacity:{op:.2f};stroke-width:1.4"/>')
    plt.close("all")
    body = ("".join(paths) +
            '<circle cx="122" cy="100" r="4" style="fill:var(--ink-2)"/><circle cx="198" cy="100" r="4" style="fill:var(--ink-2)"/>'
            '<text x="122" y="174" text-anchor="middle">atom</text><text x="198" y="174" text-anchor="middle">atom</text>'
            '<text x="160" y="28" text-anchor="middle">bond</text>'
            '<line x1="160" y1="34" x2="160" y2="90" style="stroke:var(--ink-2);stroke-width:1;stroke-dasharray:2 3"/>')
    return svg(320, 200, body, "A contour map of electron density around two atoms, with density shared between them in the bond")


def pulses():
    def gauss(c, s):
        return lambda x: math.exp(-((x - c) / s) ** 2 / 2)
    long_t = wave(14, 166, 54, 22, 11, env=gauss(90, 34), n=300)
    short_t = wave(14, 166, 150, 22, 11, env=gauss(90, 7), n=300)
    def spec(c, s, y0, amp):
        return path([(x, y0 - amp * math.exp(-((x - c) / s) ** 2 / 2)) for x in np.linspace(206, 326, 90)])
    body = (f'<path d="{long_t}" style="fill:none;stroke:{Z};stroke-width:1.8"/>'
            f'<path d="{short_t}" style="fill:none;stroke:{P};stroke-width:1.8"/>'
            f'<line x1="206" y1="80" x2="326" y2="80" style="stroke:var(--rule-strong)"/>'
            f'<line x1="206" y1="176" x2="326" y2="176" style="stroke:var(--rule-strong)"/>'
            f'<path d="{spec(266, 5, 80, 52)}" style="fill:var(--zero-soft);stroke:{Z};stroke-width:1.8"/>'
            f'<path d="{spec(266, 26, 176, 40)}" style="fill:var(--phase-soft);stroke:{P};stroke-width:1.8"/>'
            '<path d="M174,54 L196,54 M190,49 L196,54 L190,59 M174,150 L196,150 M190,145 L196,150 L190,155" style="fill:none;stroke:var(--ink-2);stroke-width:1.5"/>'
            '<text x="90" y="98" text-anchor="middle">long flash</text><text x="90" y="194" text-anchor="middle">short flash</text>'
            '<text x="266" y="98" text-anchor="middle">few colors</text><text x="266" y="194" text-anchor="middle">many colors</text>')
    return svg(340, 200, body, "A long flash of light holds a narrow range of frequencies. A short flash holds a wide range")


def vials():
    cols = ["#3D6BF2", "#1FB6C9", "#46B84A", "#EBA12A", "#E0483E"]
    radii = [3.5, 4.5, 5.8, 7.2, 8.8]
    defs = "".join(f'<radialGradient id="vg{i}" cx="50%" cy="60%" r="65%"><stop offset="0" stop-color="{c}" stop-opacity="1"/>'
                   f'<stop offset="1" stop-color="{c}" stop-opacity=".55"/></radialGradient>' for i, c in enumerate(cols))
    parts = [f"<defs>{defs}</defs>"]
    for i, (c, r) in enumerate(zip(cols, radii)):
        x = 30 + i * 62
        parts.append(f'<circle cx="{x + 18}" cy="34" r="{r}" style="fill:{c}"/>'
                     f'<rect x="{x + 6}" y="60" width="24" height="10" rx="2" style="fill:var(--ink-2)"/>'
                     f'<rect x="{x}" y="70" width="36" height="88" rx="8" style="fill:url(#vg{i});stroke:var(--rule-strong)"/>'
                     f'<rect x="{x + 6}" y="78" width="5" height="64" rx="2.5" style="fill:#fff;opacity:.35"/>')
    parts.append('<path d="M40,182 L300,182 M292,177 L300,182 L292,187" style="fill:none;stroke:var(--ink-2);stroke-width:1.5"/>'
                 '<text x="30" y="200">smaller dots</text><text x="318" y="200" text-anchor="end">larger dots</text>')
    return svg(340, 206, "".join(parts), "Five vials of quantum dots glowing blue, cyan, green, orange and red, from the smallest dots to the largest")


def co2():
    up1 = path([(80 + 7 * math.sin(t / 7), 180 - t) for t in np.linspace(0, 120, 120)])
    up2 = path([(150 + 7 * math.sin(t / 7), 180 - t) for t in np.linspace(0, 90, 120)])
    down = path([(262 + 7 * math.sin(t / 7), 80 + t) for t in np.linspace(0, 96, 120)])
    body = ('<path d="M0,196 Q160,150 320,196 L320,210 L0,210 Z" style="fill:var(--one-soft);stroke:var(--one)"/>'
            '<text x="40" y="206">Earth, about 15 °C</text>'
            f'<path d="{up1}" style="fill:none;stroke:{O};stroke-width:2"/>'
            '<path d="M73,66 L80,56 L87,66" style="fill:none;stroke:var(--one);stroke-width:2"/>'
            f'<path d="{up2}" style="fill:none;stroke:{O};stroke-width:2"/>'
            f'<path d="{down}" style="fill:none;stroke:{P};stroke-width:2"/>'
            '<path d="M255,166 L262,176 L269,166" style="fill:none;stroke:var(--phase);stroke-width:2"/>'
            '<line x1="190" y1="64" x2="214" y2="80" style="stroke:var(--ink-2);stroke-width:3"/>'
            '<line x1="214" y1="80" x2="238" y2="64" style="stroke:var(--ink-2);stroke-width:3"/>'
            '<circle cx="190" cy="64" r="13" style="fill:#E0483E"/><circle cx="238" cy="64" r="13" style="fill:#E0483E"/>'
            '<circle cx="214" cy="80" r="11" style="fill:var(--ink-2)"/>'
            '<text x="190" y="68" text-anchor="middle" style="fill:#fff">O</text><text x="238" y="68" text-anchor="middle" style="fill:#fff">O</text>'
            '<text x="214" y="84" text-anchor="middle" style="fill:var(--surface)">C</text>'
            '<path d="M178,44 Q190,34 202,44 M226,44 Q238,34 250,44" style="fill:none;stroke:var(--phase);stroke-width:1.5"/>'
            '<text x="214" y="22" text-anchor="middle">bends, absorbs 15 µm</text>'
            '<text x="6" y="112">infrared</text><text x="278" y="140">back</text>')
    return svg(320, 212, body, "Infrared light rising from the Earth is absorbed by a bending carbon dioxide molecule, and part of it is sent back down")


def mri_t2():
    x0, y0, w, h = 46, 24, 262, 140
    def curve(T):
        return path([(x0 + t, y0 + h - h * 0.92 * math.exp(-t / T)) for t in np.linspace(0, w, 160)])
    te = 110
    body = (f'<line x1="{x0}" y1="{y0}" x2="{x0}" y2="{y0 + h}" style="stroke:var(--ink-2)"/>'
            f'<line x1="{x0}" y1="{y0 + h}" x2="{x0 + w}" y2="{y0 + h}" style="stroke:var(--ink-2)"/>'
            f'<path d="{curve(220)}" style="fill:none;stroke:{Z};stroke-width:2.4"/>'
            f'<path d="{curve(32)}" style="fill:none;stroke:{O};stroke-width:2.4"/>'
            f'<line x1="{x0 + te}" y1="{y0}" x2="{x0 + te}" y2="{y0 + h}" style="stroke:var(--phase);stroke-dasharray:4 4"/>'
            f'<text x="{x0 + te + 6}" y="{y0 + 12}">read here</text>'
            f'<text x="{x0 + w}" y="{y0 + 52}" text-anchor="end">fluid, long T₂</text>'
            f'<text x="{x0 + te + 8}" y="{y0 + h - 18}">muscle, short T₂</text>'
            f'<text x="{x0 + w}" y="{y0 + h + 18}" text-anchor="end">time</text>'
            f'<text x="{x0 - 8}" y="{y0 + 4}" text-anchor="end" transform="rotate(-90 {x0 - 20} {y0 + 50})"> </text>'
            f'<text x="{x0 + 4}" y="{y0 - 8}">signal</text>')
    return svg(320, 190, body, "Signal against time for two tissues. Fluid keeps its signal much longer than muscle")


ICON = {
    "ion": '<line x1="6" y1="10" x2="34" y2="10"/><line x1="6" y1="30" x2="34" y2="30"/><circle cx="20" cy="20" r="4.5" fill="currentColor"/><path d="M2,20 H12 M28,20 H38" stroke-dasharray="2 2"/>',
    "diamond": '<path d="M8,14 L14,7 H26 L32,14 L20,34 Z"/><path d="M8,14 H32 M14,7 L20,14 L26,7 M20,14 V34"/>',
    "loop": '<rect x="7" y="9" width="26" height="22" rx="6"/><path d="M17,5 L23,13 M23,5 L17,13"/>',
    "molecule": '<circle cx="11" cy="27" r="5"/><circle cx="29" cy="27" r="5"/><circle cx="20" cy="11" r="5"/><path d="M14,23 L17,15 M26,23 L23,15"/><circle cx="20" cy="11" r="1.5" fill="currentColor"/>',
    "satellite": '<rect x="15" y="15" width="10" height="10" rx="1.5"/><rect x="2" y="16" width="11" height="8"/><rect x="27" y="16" width="11" height="8"/><path d="M20,25 V31 M15,34 Q20,29 25,34"/>',
    "mri": '<circle cx="20" cy="18" r="13"/><circle cx="20" cy="18" r="6"/><path d="M4,34 H36 M14,24 V34 M26,24 V34"/>',
    "compass": '<circle cx="20" cy="20" r="15"/><path d="M20,8 L24,20 L20,32 L16,20 Z"/><path d="M20,8 L24,20 L16,20 Z" fill="currentColor"/>',
    "lock": '<rect x="9" y="18" width="22" height="16" rx="2.5"/><path d="M13,18 V13 A7,7 0 0 1 27,13 V18"/><circle cx="20" cy="26" r="2" fill="currentColor"/>',
    "search": '<circle cx="17" cy="17" r="9"/><path d="M24,24 L34,34" stroke-width="2.6"/>',
    "mail": '<rect x="5" y="10" width="30" height="21" rx="2"/><path d="M5,11 L20,23 L35,11"/>',
}


def icon(name):
    return ('<svg class="ic" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" '
            'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>')

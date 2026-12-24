"""The picture beside each opening story, and the plate of the electron apparatus in section 7.6. build.py puts them
into the chapters. A picture is a drawing made here, a picture computed by compute_pics.py, or a historical image in
docs/assets/img. No photographs of people are used."""
from math import cos, sin, pi, radians, sqrt
import random

INK, PAPER = "#3B2D20", "#F3EAD6"

def t(x, y, s, a="middle", c="", size=None):
    z = f' style="font-size:{size}px"' if size else ""
    k = f' class="{c}"' if c else ""
    return f'<text x="{x:g}" y="{y:g}" text-anchor="{a}"{k}{z}>{s}</text>'

def ln(x0, y0, x1, y1, c="var(--ink-2)", w=1.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<path d="M{x0:g},{y0:g}L{x1:g},{y1:g}" style="stroke:{c};stroke-width:{w};fill:none"{d}/>'

def pa(d, stroke="var(--ink-2)", w=1.5, fill="none", extra=""):
    return f'<path d="{d}" style="stroke:{stroke};stroke-width:{w};fill:{fill}"{extra}/>'

def ci(x, y, r, stroke="var(--ink-2)", w=1.5, fill="none"):
    return f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" style="stroke:{stroke};stroke-width:{w};fill:{fill}"/>'

def re_(x, y, w, h, stroke="var(--ink-2)", sw=1.5, fill="none", rx=0, tr=""):
    k = f' transform="{tr}"' if tr else ""
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx}" style="stroke:{stroke};stroke-width:{sw};fill:{fill}"{k}/>'

def head(x, y, ang, c, s=7):
    """An arrow head at x, y pointing along ang in degrees, 0 to the right and 90 down."""
    p = [(x + s * cos(radians(ang + d)) * k, y + s * sin(radians(ang + d)) * k) for d, k in ((0, .2), (155, 1), (205, 1))]
    return f'<path d="M{" L".join(f"{a:.1f},{b:.1f}" for a, b in p)}Z" style="fill:{c}"/>'

def svg(w, h, body, label):
    return f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{"".join(body)}</svg>'

def clock(x, y, hour, r=30):
    b = [ci(x, y, r, "var(--ink-2)", 2, "var(--surface)")]
    for k in range(12):
        a = radians(30 * k); b.append(ln(x + (r - 5) * sin(a), y - (r - 5) * cos(a), x + (r - 1.5) * sin(a), y - (r - 1.5) * cos(a), "var(--muted)", 1.4))
    a = radians(30 * hour)
    b += [ln(x, y, x + .5 * r * sin(a), y - .5 * r * cos(a), "var(--ink)", 3), ln(x, y, x, y - .74 * r, "var(--ink)", 1.8), ci(x, y, 2, "none", 0, "var(--ink)")]
    return "".join(b)

def longitude():
    cx, cy, R = 118, 122, 78
    b = [ci(cx, cy, R, "var(--zero)", 1.6, "var(--surface)")]
    for k in range(24):
        a = radians(15 * k); b.append(ln(cx, cy, cx + R * cos(a), cy + R * sin(a), "var(--rule-strong)", .8))
    P = lambda deg, r: (cx + r * cos(radians(deg)), cy + r * sin(radians(deg)))
    lon, ship = 20, 65                              # seen from above the North Pole, west is clockwise on the page
    lon, ship = -60, -15
    a0, a1 = P(lon, 46), P(ship, 46)
    b.append(pa(f"M{cx},{cy}L{a0[0]:.1f},{a0[1]:.1f}A46,46 0 0 1 {a1[0]:.1f},{a1[1]:.1f}Z", "none", 0, "color-mix(in srgb,var(--phase) 22%,transparent)"))
    b += [ln(cx, cy, *P(lon, R), "var(--phase)", 2), ln(cx, cy, *P(ship, R), "var(--phase)", 2)]
    x, y = P((lon + ship) / 2, 58); b.append(t(x, y + 5, "45°", "middle", "ph"))
    x, y = P(lon, R); b += [ci(x, y, 4, "none", 0, "var(--ink)"), t(x + 6, y - 10, "London")]
    x, y = P(ship, R); b += [ci(x, y, 4, "none", 0, "var(--one)"), t(x + 10, y + 5, "ship", "start")]
    b.append(t(cx, cy + R + 20, "the Earth from above the North Pole"))
    b += [clock(292, 60, 0), t(292, 110, "on board, noon"), clock(292, 160, 3), t(292, 210, "in London, 3:00")]
    return svg(370, 226, b, "The Earth seen from above the North Pole, with London and a ship 45 degrees west of it. A clock on board shows noon and a clock set in London shows three")

def crystals():
    g = "color-mix(in srgb,#2E9E6B 26%,transparent)"
    b = ['<defs><clipPath id="spC"><circle cx="180" cy="112" r="100"/></clipPath></defs>', ci(180, 112, 100, "none", 0, "#EFF4EC"), '<g clip-path="url(#spC)">']
    def needle(x, y, l, w, a): return re_(-l / 2, -w / 2, l, w, "#2E7F5A", 1, g, 1, f"translate({x},{y}) rotate({a})")
    b += [needle(150, 104, 150, 24, 35), needle(150, 104, 130, 22, 125), re_(-12, -11, 24, 22, "none", 0, "#0B0F0C", 0, "translate(150,104) rotate(35)")]
    b += [needle(236, 132, 120, 20, 70), needle(243, 128, 96, 20, 70), needle(196, 186, 90, 12, 10), needle(118, 172, 60, 10, 75), needle(212, 46, 80, 11, 160), needle(92, 62, 50, 9, 20)]
    b += ["</g>", ci(180, 112, 100, "#1E2A24", 5)]
    return svg(360, 224, b, "Thin pale green crystals under a microscope. Where two of them cross at a right angle, the crossing is black. Where two lie along each other, light still passes")

def bomb_box():
    z, o = "var(--zero)", "var(--one)"
    b = [ln(24, 176, 82, 176, z, 2), ln(82, 176, 82, 60, z, 2), ln(82, 176, 246, 176, z, 2), ln(82, 60, 246, 60, z, 2), ln(246, 176, 246, 60, z, 2),
         ln(246, 60, 306, 60, z, 2), ln(246, 60, 246, 26, o, 2), head(306, 60, 0, z), head(246, 24, 270, o), ci(22, 176, 5, "none", 0, z)]
    for x, y in ((82, 176), (246, 60)): b.append(re_(-13, -2.5, 26, 5, "var(--phase)", 1, "var(--phase)", 1, f"translate({x},{y}) rotate(-45)"))
    for x, y in ((82, 60), (246, 176)): b.append(re_(-13, -2, 26, 4, "none", 0, "var(--ink-2)", 1, f"translate({x},{y}) rotate(-45)"))
    b += [re_(134, 32, 60, 56, "var(--ink-2)", 2, "var(--surface)", 4), t(164, 70, "?", size=26), t(24, 200, "one photon", "start"),
          t(260, 24, "clicks only if the", "start", "on"), t(260, 40, "path is blocked", "start", "on"), t(314, 65, "clicks", "start", "ze"), t(164, 108, "the box")]
    return svg(384, 210, b, "One photon meets a beam splitter. One path runs through a closed box and the other does not, and a second beam splitter joins them. One of the two detectors clicks only if the path through the box is blocked")

def rod():
    b = [t(186, 26, "H E L L O", size=17), t(186, 58, "008 005 012 012 015", size=15), t(186, 90, "0.008005012012015", size=15)]
    for y in (32, 64): b += [ln(186, y, 186, y + 8, "var(--muted)", 1.3), head(186, y + 9, 90, "var(--muted)", 5)]
    b += [re_(20, 150, 332, 14, "var(--ink-2)", 1.5, "var(--surface)", 3)]
    for k in range(1, 10): b.append(ln(20 + 33.2 * k, 158, 20 + 33.2 * k, 164, "var(--muted)", 1))
    x = 20 + 332 * .008005
    b += [ln(x, 147, x, 167, "var(--one)", 2), pa(f"M{x},145C{x},122 60,132 60,118", "var(--one)", 1.3), t(66, 124, "one scratch, 8.005012… mm from the end", "start", "on"),
          t(20, 184, "0", "start"), t(352, 184, "1 meter", "end")]
    return svg(372, 194, b, "The word hello turned into three-digit numbers, then into one decimal, then into a single scratch on a rod one meter long, about 8 millimeters from the end")

def flash_cell():
    z = "var(--zero)"
    rnd = random.Random(5)
    b = [re_(70, 14, 180, 28, "var(--ink-2)", 1.5, "color-mix(in srgb,var(--ink-2) 22%,var(--surface))", 2), re_(70, 42, 180, 112, "none", 0, "color-mix(in srgb,var(--one) 14%,var(--surface))"),
         re_(84, 72, 152, 46, z, 2, "color-mix(in srgb,var(--zero) 16%,var(--surface))", 3), re_(34, 136, 252, 56, "var(--ink-2)", 1.5, "color-mix(in srgb,var(--ink-2) 10%,var(--surface))", 2)]
    for k in range(9): b.append(ci(98 + 15.6 * k, 88 + rnd.uniform(-4, 14), 4, "none", 0, z))
    for x in (116, 160, 204): b += [ln(x, 158, x, 124, z, 1.8, "4 3"), head(x, 122, 270, z), ci(x, 164, 4, "none", 0, z)]
    b += [t(160, 33, "voltage on"), t(160, 62, "insulation"), t(300, 98, "the island", "start"), ln(240, 95, 296, 95, "var(--muted)", 1),
          t(300, 124, "insulation,", "start"), t(300, 140, "under 10 nm", "start"), ln(254, 127, 296, 122, "var(--muted)", 1), t(160, 184, "silicon")]
    return svg(384, 204, b, "Cross section of a flash memory cell. Electrons pass from the silicon through less than 10 nanometers of insulation onto an island that is insulated on all sides")

def circuit():
    m = "color-mix(in srgb,var(--zero) 30%,var(--surface))"
    b = [re_(16, 24, 200, 150, "var(--rule-strong)", 1.5, "var(--surface)", 4), re_(38, 58, 60, 82, "var(--zero)", 1.6, m, 2), re_(134, 58, 60, 82, "var(--zero)", 1.6, m, 2),
         re_(98, 94, 15, 10, "var(--zero)", 1.4, m), re_(119, 94, 15, 10, "var(--zero)", 1.4, m), re_(112, 91, 8, 16, "none", 0, "var(--one)"),
         pa("M116,86C116,60 116,52 116,46", "var(--one)", 1.2), t(116, 42, "junction", "middle", "on"), t(68, 104, "metal"), t(164, 104, "metal"), t(116, 162, "chip"),
         pa("M68,140C68,190 40,196 6,196", "var(--ink-2)", 2.4), t(48, 208, "cable", "start")]
    x0, x1 = 262, 346
    for k, y in enumerate((164, 124, 90, 62)): b += [ln(x0, y, x1, y, "var(--phase)", 2.4)]
    b += [ln(304, 160, 304, 131, "var(--one)", 2), head(304, 128, 270, "var(--one)"), t(304, 40, "energy levels"), t(304, 188, "as in an atom")]
    return svg(366, 212, b, "A chip with two pieces of superconducting metal joined by a thin junction, with a cable attached. Beside it, a ladder of energy levels like that of an atom")

def ring_map():
    rail = "M22,150C146,196 202,176 262,184"
    b = [pa("M352,186C302,150 276,170 244,140C252,170 282,196 312,206L352,206Z", "none", 0, "color-mix(in srgb,var(--zero) 30%,var(--surface))"), t(350, 202, "Lake Geneva", "end"),
         ci(176, 98, 74, "var(--phase)", 4), t(176, 90, "ring"), t(176, 106, "27 km around"), pa(rail, "var(--ink-2)", 5), pa(rail, "var(--surface)", 2.4, extra=' stroke-dasharray="5 5"'),
         re_(-24, -8, 48, 15, "var(--ink-2)", 1.2, "var(--one)", 5, "translate(72,161) rotate(15)"), t(20, 140, "to France", "start"),
         pa("M100,172C116,170 124,162 127,154", "var(--one)", 1.8, extra=' stroke-dasharray="4 4"'), head(128, 151, 290, "var(--one)"), t(66, 196, "stray current", "middle", "on"),
         ci(50, 40, 17, "var(--muted)", 1.2, "color-mix(in srgb,var(--ink-2) 16%,var(--surface))"), ci(44, 36, 3.4, "var(--muted)", .8), ci(56, 45, 2.4, "var(--muted)", .8), t(50, 76, "Moon")]
    return svg(372, 212, b, "A map of the ring west of Lake Geneva, 27 kilometers around. A railway line to France passes close by, and part of its current strays into the ring. The Moon is in the sky")

# ------------------------------------------------------------------ the plate in section 7.6
def _cyl(x, y, w, h, n=26, lo=.26, hi=.44):
    """A metal cylinder as an engraver would shade it, with lines close together at the edges."""
    d = []
    for i in range(1, n):
        u = .5 - .5 * cos(pi * i / n)
        if lo < u < hi: continue
        d.append(f"M{x + w * u:.1f},{y:g}v{h:g}")
        if u > .72: d.append(f"M{x + w * (u + .006):.1f},{y:g}v{h:g}")
    return (f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" style="fill:{PAPER};stroke:{INK};stroke-width:1.5"/>'
            f'<path d="{"".join(d)}" style="stroke:{INK};stroke-width:.7;fill:none"/>')

def _letter(x, y, s, x1=None, y1=None):
    b = f'<path d="M{x:g},{y:g}L{x1:g},{y1:g}" style="stroke:{INK};stroke-width:.8;fill:none"/>' if x1 is not None else ""
    dx = 0 if x1 is None else (9 if x > x1 else -9)
    return b + f'<text class="pl" x="{x + dx:g}" y="{y + 5:g}" text-anchor="middle">{s}</text>'

def _column(cx, y):
    """The instrument, from the source at the top to the detector at the bottom. About 390 units tall."""
    b = [f'<path d="M{cx},{y + 2}C{cx},{y - 22} {cx + 34},{y - 16} {cx + 62},{y - 24}" style="stroke:{INK};stroke-width:5;fill:none"/>',
         f'<path d="M{cx},{y + 2}C{cx},{y - 22} {cx + 34},{y - 16} {cx + 62},{y - 24}" style="stroke:{PAPER};stroke-width:2.4;fill:none"/>']
    for k in range(4): b.append(f'<path d="M{cx - 16 - 2 * k},{y + 9 + 8 * k}q{16 + 2 * k},-11 {32 + 4 * k},0q-{16 + 2 * k},7 -{32 + 4 * k},0Z" style="fill:{PAPER};stroke:{INK};stroke-width:1.3"/>')
    parts = [(36, 44, 58, 24), (80, 9, 78, 30), (89, 34, 46, 20), (123, 46, 92, 34), (169, 9, 104, 36), (178, 64, 66, 0), (242, 9, 104, 36), (251, 40, 92, 34), (291, 8, 60, 24), (299, 34, 84, 32), (333, 9, 104, 36), (342, 40, 70, 28)]
    for dy, h, w, n in parts:
        if n: b.append(_cyl(cx - w / 2, y + dy, w, h, n))
    for sx in (-1, 1):                                             # bolts on the flanges, and knobs on the lenses
        for dy in (84, 173, 246, 337): b.append(f'<circle cx="{cx + sx * 34}" cy="{y + dy + .5}" r="2" style="fill:{PAPER};stroke:{INK}"/>')
        for dy in (146, 271): b.append(f'<rect x="{cx + (46 if sx > 0 else -55)}" y="{y + dy - 6}" width="9" height="12" rx="2" style="fill:{PAPER};stroke:{INK};stroke-width:1.2"/>')
    yb = y + 178                                                    # the opened section with the biprism
    b.append(f'<rect x="{cx - 33}" y="{yb}" width="66" height="64" style="fill:{INK};stroke:{INK};stroke-width:1.5"/>')
    for sx in (-1, 1): b.append(f'<rect x="{cx + (17 if sx > 0 else -23)}" y="{yb + 20}" width="6" height="26" style="fill:{PAPER}"/>')
    b.append(f'<circle cx="{cx}" cy="{yb + 33}" r="2.2" style="fill:{PAPER}"/>')
    b.append(f'<path d="M{cx},{yb}L{cx - 9},{yb + 33}L{cx + 5},{yb + 64}M{cx},{yb}L{cx + 9},{yb + 33}L{cx - 5},{yb + 64}" style="stroke:{PAPER};stroke-width:.9;fill:none"/>')
    b.append(f'<path d="M{cx - 60},{y + 382}h120l10,14h-140Z" style="fill:{PAPER};stroke:{INK};stroke-width:1.5"/><path d="' + "".join(f"M{cx - 58 + 6 * k},{y + 384}l-1,11" for k in range(20)) + f'" style="stroke:{INK};stroke-width:.6"/>')
    return "".join(b)

def _detail(cx, cy, R, cid):
    """The biprism enlarged. A wave comes from above, passes the thread on both sides, and the halves cross below it."""
    b = [f'<defs><clipPath id="{cid}"><circle cx="{cx}" cy="{cy}" r="{R}"/></clipPath></defs><circle cx="{cx}" cy="{cy}" r="{R}" style="fill:{PAPER}"/><g clip-path="url(#{cid})">']
    b[0] = b[0].replace("</defs>", f'<clipPath id="{cid}b"><rect x="{cx - R}" y="{cy + 4}" width="{2 * R}" height="{R}"/></clipPath></defs>')
    d, up = [], []
    for k in range(int((R - 6) / 11) + 1): up.append(f"M{cx - R},{cy - 4 - 11 * k}h{2 * R}")        # crests above
    tilt = .24
    for sx in (-1, 1):                                                                             # below, two halves bent toward each other
        for k in range(1, 24):                                                                     # crest number k, y = y0 - tilt * u, with u from the axis
            y0, u0 = cy + 7 + 11 * k - tilt * R * .45 - 22, -R
            u1 = min((y0 - cy) / (tilt + 1 / .62), R)                                              # as far as the edge of its half wave
            if u1 > u0: d.append(f"M{cx + sx * u0:.1f},{y0 - tilt * u0:.1f}L{cx + sx * u1:.1f},{y0 - tilt * u1:.1f}")
    b.append(f'<path d="{"".join(up)}" style="stroke:{INK};stroke-width:.8;fill:none"/><g clip-path="url(#{cid}b)"><path d="{"".join(d)}" style="stroke:{INK};stroke-width:.8;fill:none"/></g>')
    for sx in (-1, 1):
        x = cx + sx * R * .66 - 9
        b.append(f'<rect x="{x:.1f}" y="{cy - 34}" width="18" height="68" style="fill:{PAPER};stroke:{INK};stroke-width:1.5"/><path d="' + "".join(f"M{x:.1f},{cy - 34 + 6 * k + 6}l18,-6" for k in range(11)) + f'" style="stroke:{INK};stroke-width:.8"/>')
    b.append(f'<circle cx="{cx}" cy="{cy}" r="9" style="fill:{INK};stroke:{PAPER};stroke-width:3"/><path d="M{cx - 4},{cy}h8M{cx},{cy - 4}v8" style="stroke:{PAPER};stroke-width:1.6"/>')
    b.append(f'</g><circle cx="{cx}" cy="{cy}" r="{R}" style="fill:none;stroke:{INK};stroke-width:2.4"/><circle cx="{cx}" cy="{cy}" r="{R + 4}" style="fill:none;stroke:{INK};stroke-width:.8"/>')
    return "".join(b)

def _monitor(x, y, w, h):
    rnd = random.Random(11)
    b = [f'<path d="M{x + 8},{y - 10}h{w}l-8,10h-{w}Z" style="fill:{PAPER};stroke:{INK};stroke-width:1.4"/><path d="M{x + w},{y}l8,-10v{h}l-8,10Z" style="fill:{PAPER};stroke:{INK};stroke-width:1.4"/><path d="' + "".join(f"M{x + w + 1.4 * k:.1f},{y - 1.6 * k:.1f}v{h}" for k in range(1, 6)) + f'" style="stroke:{INK};stroke-width:.6"/>',
         f'<rect x="{x}" y="{y}" width="{w}" height="{h}" style="fill:{PAPER};stroke:{INK};stroke-width:1.6"/><rect x="{x + 9}" y="{y + 9}" width="{w - 40}" height="{h - 18}" rx="12" style="fill:{INK}"/>']
    d, sw, sh = [], w - 40, h - 18
    while len(d) < 520:
        u, v = rnd.random(), rnd.random()
        if rnd.random() < cos(pi * u * 6) ** 2: d.append(f"M{x + 13 + u * (sw - 9):.0f},{y + 13 + v * (sh - 9):.0f}h1.6v1.6h-1.6z")
    b.append(f'<path d="{"".join(d)}" style="fill:{PAPER}"/>')
    for k in range(3): b.append(f'<circle cx="{x + w - 15}" cy="{y + 20 + 21 * k}" r="6" style="fill:{PAPER};stroke:{INK};stroke-width:1.2"/><path d="M{x + w - 15},{y + 20 + 21 * k}l3,-4" style="stroke:{INK}"/>')
    b.append(f'<path d="' + "".join(f"M{x + w - 24},{y + h - 22 + 4 * k}h18" for k in range(4)) + f'" style="stroke:{INK};stroke-width:.9"/>')
    return "".join(b)

LABEL = ("A drawing in the style of an old engraving. An electron microscope stands upright, with the source at the top. In its middle an opened section shows "
         "a thin thread between two plates, enlarged in a round picture beside it. The detector at the bottom is wired to a monitor, where dots form stripes")

def apparatus():
    w, h, cx = 680, 500, 190
    b = [f'<rect x="1" y="1" width="{w - 2}" height="{h - 2}" style="fill:{PAPER};stroke:{INK};stroke-width:1.4"/><rect x="7" y="7" width="{w - 14}" height="{h - 14}" style="fill:none;stroke:{INK};stroke-width:.7"/>',
         _column(cx, 62), _detail(480, 168, 108, "spD1"), _monitor(392, 338, 190, 104),
         f'<path d="M{cx + 33},252L388,112M{cx + 33},292L392,232" style="stroke:{INK};stroke-width:.9;stroke-dasharray:5 4;fill:none"/>',
         f'<path d="M{cx + 35},428C280,428 300,392 392,392" style="stroke:{INK};stroke-width:3.4;fill:none"/><path d="M{cx + 35},428C280,428 300,392 392,392" style="stroke:{PAPER};stroke-width:1.2;fill:none"/>',
         _letter(88, 120, "a", cx - 29, 120), _letter(88, 208, "b", cx - 55, 208), _letter(88, 274, "c", cx - 33, 274), _letter(88, 346, "b", cx - 46, 338), _letter(88, 424, "d", cx - 35, 424),
         _letter(610, 168, "e", 490, 168), _letter(640, 212, "f", 564, 190), _letter(624, 390, "g", 591, 390)]
    return f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="{LABEL}">{"".join(b)}</svg>'

def apparatus_phone():
    h, cx = 760, 150
    b = [f'<rect x="1" y="1" width="348" height="{h - 2}" style="fill:{PAPER};stroke:{INK};stroke-width:1.4"/><rect x="6" y="6" width="338" height="{h - 12}" style="fill:none;stroke:{INK};stroke-width:.7"/>',
         _column(cx, 50), _detail(98, 606, 78, "spD2"), _monitor(202, 540, 124, 92),
         f'<path d="M{cx - 33},292L28,566M{cx - 6},292L168,570" style="stroke:{INK};stroke-width:.9;stroke-dasharray:5 4;fill:none"/>',
         f'<path d="M{cx + 35},412C300,412 268,470 268,530" style="stroke:{INK};stroke-width:3.4;fill:none"/><path d="M{cx + 35},412C300,412 268,470 268,530" style="stroke:{PAPER};stroke-width:1.2;fill:none"/>',
         _letter(262, 108, "a", cx + 29, 108), _letter(262, 196, "b", cx + 55, 196), _letter(262, 262, "c", cx + 33, 262), _letter(262, 330, "b", cx + 46, 326), _letter(262, 392, "d", cx + 35, 404),
         _letter(118, 712, "e", 100, 617), _letter(190, 700, "f", 152, 632), _letter(262, 664, "g", 262, 634)]
    return h, b

# ------------------------------------------------------------------ which picture goes with which chapter
def _img(f, alt, w, h):
    return f'<img src="assets/img/{f}" width="{w}" height="{h}" alt="{alt}">'

MADE = "Computed for this book."
PICS = {
 "hs1": ('<div class="two">' + _img("jacquard-woven-1839.jpg", "A finely woven black and white silk portrait of Joseph-Marie Jacquard, seated in his workshop with punched cards and a model loom", 420, 602)
         + _img("ada-lovelace-1840.jpg", "A watercolor of Ada Lovelace in a purple dress with black lace, holding a fan", 420, 603) + "</div>",
         "Joseph-Marie Jacquard, woven in silk in 1839 from punched cards, and Ada Lovelace, painted about 1840. Library of Congress and Science Museum Group, public domain."),
 "hs2": (_img("story-bright-spot.jpg", "The dark round shadow of a disk in red light, with faint rings and a bright spot in its center", 640, 460),
         "The shadow of a round disk in red light. The spot in the middle is as bright as if the disk were not there. " + MADE),
 "hs3": (longitude, "At noon on board, a clock set in London shows three o'clock. The ship is three hours, or 45°, west of London."),
 "fy1": (crystals, "Thin crystals under a microscope. Where two of them cross at a right angle, no light gets through."),
 "fy2": (bomb_box, "The bomb test. The upper detector clicks only if something blocks the path through the box."),
 "howmany": (rod, "The word HELLO as one scratch. A code for a whole encyclopedia would have to be exact to hundreds of millions of digits."),
 "qf1": (_img("story-electron-rings.jpg", "Bright rings around a bright center on a dark screen", 640, 460), "Rings from electrons that went through a thin film of gold. " + MADE),
 "qf2": (_img("story-corral.jpg", "A ring of 48 round bumps on a copper-colored surface, with circular ripples inside", 640, 480),
         "Electron waves inside a ring of 48 iron atoms on copper. " + MADE),
 "qf3": (_img("story-two-points.jpg", "Three panels. Two separate spots of light, two spots that just touch, and two spots merged into one", 640, 230),
         "Two points of light seen through a microscope. On the right they are too close to tell apart. " + MADE),
 "qf4": (_img("story-box-wave.jpg", "A symmetric pattern of teal and amber patches in a square", 460, 460),
         "The wave of an electron in a square box, one solution of Schrödinger's equation. Teal and amber mark opposite signs. " + MADE),
 "qf5": (flash_cell, "A flash memory cell, cut open. With the voltage on, electrons reach the island. With the voltage off, they stay."),
 "qf6": (_img("story-star-spectrum.jpg", "A rainbow band crossed by dark lines, one in the red, one in the blue-green and several in the violet", 640, 210),
         "The spectrum of a hot star. The dark lines are the colors that hydrogen takes out of the light. " + MADE),
 "bits": (circuit, "Two pieces of superconducting metal and a thin junction share one ladder of energy levels, as an atom does."),
 "forgets": (ring_map, "The ring at CERN, the lake, the railway and the Moon. Not to scale."),
}

def picture(pid):
    p, cap = PICS[pid]
    kind, inner = ("drawn", p()) if callable(p) else ("img", p)
    return f'  <figure class="storypic {kind}">{inner}<figcaption>{cap}</figcaption></figure>\n'

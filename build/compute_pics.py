"""The computed pictures beside the opening stories. Each one is calculated from the physics it shows and saved in
docs/assets/img. Run it only to change a picture. It needs numpy, scipy and Pillow, and build.py does not need it."""
import os, sys
import numpy as np
from scipy.special import j0, j1, jv, jn_zeros
from scipy.ndimage import gaussian_filter
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else "../docs/assets/img"
S = 2                                                   # draw at twice the size, then shrink
rng = np.random.default_rng(3)

def save(name, rgb, q=86):
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype("uint8"))
    im = im.resize((im.width // S, im.height // S), Image.LANCZOS)
    im.save(os.path.join(OUT, name), quality=q, optimize=True, progressive=True)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name)))

def ramp(v, stops):
    """Color from a list of (value, (r, g, b)) stops, r g b from 0 to 255."""
    x = [s[0] for s in stops]
    return np.stack([np.interp(v, x, [s[1][k] / 255 for s in stops]) for k in range(3)], -1)

def grid(w, h, half):
    """Coordinates of a w by h picture whose half width is `half`."""
    x = np.linspace(-half, half, w * S); y = np.linspace(-half * h / w, half * h / w, h * S)
    return np.meshgrid(x, y)

def poisson_spot():
    """Fresnel diffraction behind a round disk, radius 1.5 mm, red light of 633 nm, screen 1 m away."""
    a, lam, z = 1.5e-3, 633e-9, 1.0
    k = 2 * np.pi / lam
    rho = np.linspace(0, a, 6000)
    r = np.linspace(0, 4.4e-3, 1500)
    inner = np.array([np.trapezoid(np.exp(1j * k * rho ** 2 / (2 * z)) * j0(k * rho * ri / z) * rho, rho) for ri in r])
    U = 1 - (k / (1j * z)) * np.exp(1j * k * r ** 2 / (2 * z)) * inner          # Babinet: the open wave minus the disk
    X, Y = grid(640, 460, 2.7e-3)
    I = np.interp(np.hypot(X, Y), r, np.abs(U) ** 2)
    save("story-bright-spot.jpg", ramp(np.clip(I / 1.5, 0, 1) ** 0.75, [(0, (10, 4, 6)), (.45, (150, 22, 20)), (.8, (238, 70, 48)), (1, (255, 214, 190))]))
    print("  center", round(np.abs(U[0]) ** 2, 3), "darkest in shadow", round((np.abs(U[r < a]) ** 2).min(), 4))

def electron_rings():
    """Rings from electrons of 30 keV in a film of many small gold crystals (fcc, a = 0.408 nm)."""
    hkl = [(3, 1.0), (4, .5), (8, .42), (11, .46), (12, .14), (16, .06), (19, .2), (20, .17), (24, .14)]
    X, Y = grid(640, 460, 6.4)
    R = np.hypot(X, Y)
    I = 1.7 * np.exp(-(R / .42) ** 2) + .55 * np.exp(-R / 1.0) + .05
    for n, w in hkl:
        I += w * np.exp(-((R - np.sqrt(n)) / .055) ** 2) * .9
    I = gaussian_filter(I * (1 + .10 * rng.normal(size=I.shape)), 1.2)
    save("story-electron-rings.jpg", ramp(np.clip(I, 0, 1.3) / 1.3, [(0, (8, 14, 16)), (.35, (40, 92, 96)), (.7, (150, 208, 200)), (1, (246, 255, 250))]))

def corral():
    """Electron density at the Fermi energy inside a ring of 48 atoms, radius 7.13 nm, on copper (111).
    Free electrons of mass 0.38 m in a round box, bottom of the band 0.44 eV below the Fermi energy."""
    R, m, EF, width = 7.13, 0.38, 0.44, 0.02
    c = 0.0762 / (2 * m)                                    # hbar^2/2m in eV nm^2
    r = np.linspace(0, R, 900); dens = np.zeros_like(r)
    for l in range(0, 26):
        for z in jn_zeros(l, 12):
            E = c * (z / R) ** 2
            if E < 1.2:
                dens += (1 if l == 0 else 2) * jv(l, z * r / R) ** 2 / jv(l + 1, z) ** 2 * width / ((E - EF) ** 2 + width ** 2)
    dens = dens / dens[(r > 1) & (r < 6)].mean() - 1
    X, Y = grid(640, 480, 10.4)
    P = np.hypot(X, Y)
    H = np.where(P < R, .16 * np.interp(P, r, dens) * np.clip((R - P) / .7, 0, 1) ** 2, 0)
    H += .035 * np.sin(2 * np.sqrt(EF / c) * np.maximum(P - R, 0)) / np.sqrt(np.maximum(P - R, .6))       # weak ripples outside
    for i in range(48):
        t = 2 * np.pi * i / 48
        H += .62 * np.exp(-((X - R * np.cos(t)) ** 2 + (Y - R * np.sin(t)) ** 2) / (2 * .2 ** 2))
    gy, gx = np.gradient(H, Y[1, 0] - Y[0, 0], X[0, 1] - X[0, 0])
    n = np.stack([-gx, -gy, np.ones_like(H) * .85], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-.55, -.6, .58]); L /= np.linalg.norm(L)
    sh = np.clip((n * L).sum(-1), 0, 1)
    base = ramp(np.clip((H + .16) / .75, 0, 1), [(0, (120, 62, 34)), (.25, (186, 108, 62)), (.5, (226, 160, 104)), (1, (255, 236, 206))])
    save("story-corral.jpg", base * (.35 + .95 * sh[..., None]) + .35 * (sh[..., None] ** 24))
    k = np.sqrt(EF / c); print("  ripple spacing", round(np.pi / k, 2), "nm")

def two_points():
    """Two points of light through a microscope, far apart, just resolved, and too close."""
    h, w = 230, 640
    X, Y = np.meshgrid(np.arange(w * S) / S, np.arange(h * S) / S)
    airy = lambda q: np.where(q < 1e-6, 1, (2 * j1(np.maximum(q, 1e-6)) / np.maximum(q, 1e-6)) ** 2)
    I = np.zeros_like(X); ray = 40                          # the Rayleigh distance in pixels, first zero of the Airy pattern
    for cx, d in ((107, 2.3), (320, 1.0), (533, .45)):
        for s in (-.5, .5):
            I += airy(3.8317 * np.hypot(X - cx - s * d * ray, Y - h / 2) / ray)
    I = I / 1.15
    for cx in (213, 427):
        I[:, int((cx - 1) * S):int((cx + 1) * S)] = .22
    save("story-two-points.jpg", ramp(np.clip(I, 0, 1) ** .6, [(0, (8, 10, 18)), (.4, (40, 52, 110)), (.75, (150, 160, 225)), (1, (255, 255, 255))]))

def box_wave():
    """A standing wave of an electron in a square box. Two solutions of the same energy, n = 3 with 7 and 7 with 3."""
    w = 460
    x = np.linspace(0, 1, w * S); X, Y = np.meshgrid(x, x)
    s = lambda n, u: np.sin(n * np.pi * u)
    P = s(3, X) * s(7, Y) + s(7, X) * s(3, Y)
    P = np.tanh(1.5 * P / np.abs(P).max()) / np.tanh(1.5)
    save("story-box-wave.jpg", ramp(P, [(-1, (0, 74, 96)), (-.45, (36, 140, 158)), (0, (243, 244, 240)), (.45, (222, 156, 78)), (1, (132, 70, 0))]))

def star_spectrum():
    """The spectrum of a hot star near 10,000 K, with the lines that hydrogen takes out."""
    w, h = 640, 210
    lam = np.linspace(385, 690, w * S)
    def rgb(l):
        r = np.interp(l, [380, 420, 440, 490, 510, 580, 645, 780], [.45, .42, 0, 0, 0, 1, 1, 1])
        g = np.interp(l, [380, 440, 490, 510, 580, 645, 780], [0, 0, 1, 1, 1, 0, 0])
        b = np.interp(l, [380, 420, 440, 490, 510, 780], [.75, 1, 1, 1, 0, 0])
        return np.stack([r, g, b], -1) * np.interp(l, [380, 420, 650, 700], [.55, 1, 1, .6])[:, None]
    dip = np.ones_like(lam)
    for l, d, g in ((656.3, .82, 1.5), (486.1, .85, 1.7), (434.0, .86, 1.8), (410.2, .86, 1.8), (397.0, .85, 1.7), (388.9, .84, 1.5)):
        dip *= 1 - d / (1 + ((lam - l) / g) ** 2)
    row = (rgb(lam) ** .85) * dip[:, None]
    save("story-star-spectrum.jpg", np.repeat(row[None], h * S, 0) * (.93 + .07 * rng.random((h * S, 1, 1))), 88)

for f in (poisson_spot, electron_rings, corral, two_points, box_wave, star_spectrum):
    f()

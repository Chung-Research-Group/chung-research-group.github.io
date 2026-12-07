#!/usr/bin/env python3
"""Generate the site's icon set as standalone SVG files in images/icons/.

One system for every icon: 1 unit = 1 CSS pixel at the display size, a 2.5 px
navy outline with round caps and joins, flat fills from the PNU blue family,
orange and green as small accents, and one white highlight mark. Each role has
exactly one display size:

    nav 24 · section heading 32 · row (topic, news) 40 · mascot 40
    molecule 48 · tool card 56 · back-to-top arrow 24 · paper metric 24

Faces appear only on the mascot and the three gas molecules. The icons are
decorative: pages include them as <img alt=""> beside a text label.

Requires Python 3.10+ and no third-party packages. Output is deterministic.

Usage: python scripts/generate-site-icons.py [--check]
--check verifies the checked-in files against regeneration without writing.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path
import sys


REPOSITORY = Path(__file__).resolve().parents[1]
OUTPUT = REPOSITORY / "images" / "icons"

NAVY = "#0b2a4a"
DEEP = "#005baa"
SKY = "#2da7e0"
TINT = "#d3e5f5"
ORANGE = "#ffa500"
GREEN = "#00a651"
WHITE = "#ffffff"


def path(d: str, **attrs: str) -> str:
    return element("path", d=d, **attrs)


def circle(cx: float, cy: float, r: float, **attrs: str) -> str:
    return element("circle", cx=number(cx), cy=number(cy), r=number(r), **attrs)


def rect(x: float, y: float, width: float, height: float, **attrs: str) -> str:
    return element("rect", x=number(x), y=number(y), width=number(width), height=number(height), **attrs)


def ellipse(cx: float, cy: float, rx: float, ry: float, **attrs: str) -> str:
    return element("ellipse", cx=number(cx), cy=number(cy), rx=number(rx), ry=number(ry), **attrs)


def number(value: float) -> str:
    return f"{value:.2f}".rstrip("0").rstrip(".")


def element(name: str, **attrs: str) -> str:
    rendered = " ".join(f'{key.replace("_", "-")}="{value}"' for key, value in attrs.items())
    return f"<{name} {rendered}/>"


def highlight(d: str, width: str = "1.5") -> str:
    return path(d, stroke=WHITE, stroke_width=width)


def star(cx: float, cy: float, outer: float, inner: float) -> str:
    points = []
    for k in range(10):
        angle = math.radians(-90 + 36 * k)
        radius = outer if k % 2 == 0 else inner
        points.append(f"{cx + radius * math.cos(angle):.1f} {cy + radius * math.sin(angle):.1f}")
    return "M" + "L".join(points) + "z"


def face(cx: float, cy: float, color: str = NAVY, scale: float = 1.0) -> str:
    """Two eyes and a smile. A smaller scale fits a smaller atom; white reads on a dark atom."""
    smile = f"M{number(cx - 2.8 * scale)} {number(cy + 3 * scale)}q{number(2.8 * scale)} {number(2.5 * scale)} {number(5.6 * scale)} 0"
    attrs = {"stroke_width": number(2 * scale)}
    if color != NAVY:
        attrs["stroke"] = color
    return (
        circle(cx - 3.5 * scale, cy - 1 * scale, 1.5 * scale, fill=color, stroke="none")
        + circle(cx + 3.5 * scale, cy - 1 * scale, 1.5 * scale, fill=color, stroke="none")
        + path(smile, **attrs)
    )


def charge(cx: float, cy: float) -> str:
    """A small white disc with a plus sign, for a positive ion."""
    return circle(cx, cy, 4.2, fill=WHITE) + path(f"M{number(cx - 2.1)} {number(cy)}h4.2M{number(cx)} {number(cy - 2.1)}v4.2", stroke_width="2")


def ring(cx: float, cy: float, radius: float) -> str:
    """A hexagon with a vertex at the top, for an aromatic ring."""
    points = [f"{cx + radius * math.cos(math.radians(90 - 60 * k)):.2f} {cy - radius * math.sin(math.radians(90 - 60 * k)):.2f}" for k in range(6)]
    return "M" + "L".join(points) + "z"


def orbit(cx: float, cy: float, rx: float, ry: float, degrees: float) -> str:
    dx = rx * math.cos(math.radians(degrees))
    dy = rx * math.sin(math.radians(degrees))
    a, b = (cx + dx, cy + dy), (cx - dx, cy - dy)
    arc = f"A{number(rx)} {number(ry)} {number(degrees)} 1 0"
    return path(f"M{a[0]:.2f} {a[1]:.2f}{arc} {b[0]:.2f} {b[1]:.2f}{arc} {a[0]:.2f} {a[1]:.2f}z")


ICONS: dict[str, tuple[int, str]] = {}

# ---------- navigation, 24 ----------
ICONS["nav-news"] = (24, (
    path("M3 9.5h4.5v5H3z", fill=ORANGE)
    + path("M7.5 9.5L16 4.5v15l-8.5-5z", fill=SKY)
    + path("M19.6 9.2q2 2.8 0 5.6")
    + highlight("M13.3 8.4l-2.6 1.5")
))
ICONS["nav-people"] = (24, (
    path("M12.5 20.5v-2a4.5 4.5 0 0 1 9 0v2z", fill=TINT)
    + circle(17, 9.5, 3, fill=TINT)
    + path("M2.5 20.5V19a6.5 6.5 0 0 1 13 0v1.5z", fill=SKY)
    + circle(9, 8, 3.6, fill=SKY)
    + highlight("M7.7 7.3l.9-.9")
))
ICONS["nav-software"] = (24, (
    path("M4 6.5v11c0 1.7 3.6 3 8 3s8-1.3 8-3v-11z", fill=SKY)
    + ellipse(12, 6.5, 8, 3, fill=TINT)
    + path("M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3")
    + highlight("M16.8 16.4v1.2")
))
ICONS["nav-publications"] = (24, (
    path("M12 7C10 5.2 6.5 4.8 3 5.5V18c3.5-.7 7-.2 9 1.5z", fill=TINT)
    + path("M12 7c2-1.8 5.5-2.2 9-1.5V18c-3.5-.7-7-.2-9 1.5z", fill=SKY)
    + highlight("M15.3 9.4c1-.4 1.9-.5 2.7-.5")
))
ICONS["nav-join"] = (24, (
    path("M2.5 10.5L21.5 2.5l-11 11.5z", fill=WHITE)
    + path("M21.5 2.5l-6 18.5-5-7z", fill=ORANGE)
))

# ---------- section headings, 32 ----------
ICONS["section-software"] = (32, (
    rect(3, 4.5, 22, 17.5, rx="4", fill=TINT)
    + path("M3 10.5v-2a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v2z", fill=SKY)
    + path("M9.5 13.5L7 16l2.5 2.5M12.5 13.5L15 16l-2.5 2.5")
    + path("M17.5 20.5V26c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-5.5z", fill=SKY)
    + ellipse(23, 20.5, 5.5, 2.5, fill=ORANGE)
    + highlight("M7 7.6h3")
))
ICONS["section-publications"] = (32, (
    path("M16 9.5C13.2 7 8.5 6.4 4 7.3V24c4.5-.9 9.2-.3 12 2.2z", fill=TINT)
    + path("M16 9.5c2.8-2.5 7.5-3.1 12-2.2V24c-4.5-.9-9.2-.3-12 2.2z", fill=SKY)
    + path("M20.5 7.3v7l2-1.8 2 1.8V6.9", fill=ORANGE)
    + path("M7.5 12.5c1.7-.2 3.3.1 4.7.7M7.5 17c1.7-.2 3.3.1 4.7.7")
    + highlight("M19.5 18.2c1.8-.6 3.5-.8 5.2-.7")
))
ICONS["section-news"] = (32, (
    path("M11 20.5l1.2 6h3.6l-1-5.5", fill=DEEP)
    + path("M4 12.5h6v8H4z", fill=ORANGE)
    + path("M10 12.5L22 6v21l-12-6.5z", fill=SKY)
    + path("M26 12.5q2.6 4 0 8")
    + highlight("M18.5 10.8l-4 2.2")
))

ICONS["section-activities"] = (32, (
    path("M11.5 9.5l2-3.5h5l2 3.5", fill=TINT)
    + rect(4, 9.5, 24, 16.5, rx="3.5", fill=SKY)
    + circle(16, 17.5, 5, fill=WHITE)
    + circle(16, 17.5, 1.8, fill=DEEP, stroke="none")
    + circle(23.5, 13.5, 1.2, fill=ORANGE, stroke="none")
    + highlight("M7.5 13.8h2.5")
))

ICONS["section-professor"] = (32, (
    path("M4.5 27.5v-2a10 10 0 0 1 20 0v2z", fill=SKY)
    + circle(14.5, 10.2, 5.2, fill=SKY)
    + highlight("M12.6 9.2l1.3-1.3")
    + path(star(25.5, 8.6, 4.8, 2.1), fill=ORANGE, stroke_width="2")
))
ICONS["section-members"] = (32, (
    path("M16.7 27.3v-2.7a6 6 0 0 1 12 0v2.7z", fill=TINT)
    + circle(22.7, 12.7, 4, fill=TINT)
    + path("M3.3 27.3v-2a8.7 8.7 0 0 1 17.4 0v2z", fill=SKY)
    + circle(12, 10.7, 4.8, fill=SKY)
    + highlight("M10.3 9.8l1.2-1.2")
))
ICONS["section-alumni"] = (32, (
    path("M8.5 15.5v6.5c0 2 3.4 3.5 7.5 3.5s7.5-1.5 7.5-3.5v-6.5", fill=TINT)
    + path("M16 6L3 12.5l13 6.5 13-6.5z", fill=SKY)
    + highlight("M10.5 11.9l3.2-1.6")
    + path("M27 13.5v6.5")
    + circle(27, 22.3, 1.9, fill=ORANGE, stroke_width="2")
))

# ---------- software and data cards, 56 ----------
ICONS["tool-core-mof"] = (56, (
    path("M5 21v24.5c0 3.6 7.6 6.5 17 6.5s17-2.9 17-6.5V21z", fill=SKY)
    + ellipse(22, 21, 17, 6.5, fill=TINT)
    + path("M5 29.5c0 3.6 7.6 6.5 17 6.5s17-2.9 17-6.5M5 37.5c0 3.6 7.6 6.5 17 6.5s17-2.9 17-6.5")
    + highlight("M11 30.2v2.6", "2")
    + rect(35, 7, 15, 15, fill=WHITE)
    + "".join(circle(x, y, 4, fill=ORANGE) for x, y in ((35, 7), (50, 7), (35, 22), (50, 22)))
))
ICONS["tool-pacman"] = (56, (
    orbit(28, 28, 24, 11, -35)
    + orbit(28, 28, 24, 11, 35)
    + circle(28, 28, 7, fill=SKY)
    + highlight("M25.6 26.6l1.2-1.2")
    + circle(46.5, 14, 7.5, fill=ORANGE) + path("M46.5 10.5v7M43 14h7")
    + circle(9.5, 42, 7.5, fill=DEEP) + path("M6 42h7", stroke=WHITE)
))
ICONS["tool-aim"] = (56, (
    rect(5, 6, 46, 44, rx="8", fill=TINT)
    + path("M14 41C17 25 26 19 44 17.5V41z", fill=SKY, stroke="none")
    + path("M14 41C17 25 26 19 44 17.5")
    + path("M14 13.5V41h30.5")
    + "".join(circle(x, y, 3.4, fill=ORANGE) for x, y in ((18.4, 29.1), (26.5, 21.8), (36.5, 18.5)))
    + highlight("M39.5 11.5h5", "2")
))
ICONS["tool-mofclassifier"] = (56, (
    rect(10, 10, 28, 28, fill=TINT)
    + circle(24, 24, 6, fill=WHITE)
    + "".join(circle(x, y, 5, fill=ORANGE) for x, y in ((10, 10), (38, 10), (10, 38), (38, 38)))
    + highlight("M16.5 14.5h4.5", "2")
    + circle(41, 41, 10.5, fill=GREEN)
    + path("M36 41.2l3.6 3.6 6.6-7.2", stroke=WHITE)
))
ICONS["tool-gwp-estimator"] = (56, (
    circle(23, 31, 18, fill=SKY)
    + ellipse(23, 31, 7.5, 18)
    + path("M5 31h36")
    + highlight("M10.8 22q2-3.4 5.4-5.2", "2")
    + rect(40, 4.5, 9, 24, rx="4.5", fill=WHITE)
    + circle(44.5, 31, 7.5, fill=ORANGE)
    + path("M44.5 29V13", stroke=ORANGE, stroke_width="3")
))
ICONS["tool-sesami"] = (56, (
    rect(5, 33, 46, 12, rx="4", fill=SKY)
    + highlight("M10 37.4h5", "2")
    + "".join(circle(x, 26.5, 5.2, fill=ORANGE) for x in (11.5, 22.5, 33.5, 44.5))
    + "".join(circle(x, 17.7, 5.2, fill=TINT) for x in (17, 39))
))
ICONS["tool-isompd"] = (56, (
    "".join(
        rect(x, 46 - height, 7, height, rx="2", fill=ORANGE if x == 24.5 else SKY)
        for x, height in ((6.5, 12), (15.5, 24), (24.5, 36), (33.5, 22), (42.5, 10))
    )
    + path("M4.5 46h47")
    + highlight("M18 26v5", "2")
))
ICONS["tool-cmonet"] = (56, (
    rect(9, 25, 24, 24, fill=TINT)
    + "".join(circle(x, y, 4.5, fill=ORANGE) for x, y in ((9, 25), (33, 25), (9, 49), (33, 49)))
    + path("M40 3.5C40 3.5 30 14.5 30 21.5a10 10 0 0 0 20 0C50 14.5 40 3.5 40 3.5z", fill=SKY)
    + highlight("M34.4 21.6q.4 3 2.8 4.6", "2")
))
ICONS["tool-raspa3-mbx"] = (56, (
    rect(6, 6, 34, 34, rx="8", fill=TINT)
    + "".join(circle(x, y, 2.6, fill=NAVY, stroke="none") for x, y in ((15, 15), (31, 15), (15, 31)))
    + circle(23, 23, 2.6, fill=ORANGE, stroke="none")
    + highlight("M11 20v-4", "2")
    + circle(50, 45.5, 4, fill=TINT)
    + circle(34.5, 49.5, 4, fill=TINT)
    + circle(41, 41, 8, fill=SKY)
))

# ---------- publication topics, 40 ----------
ICONS["topic-reaction"] = (40, (
    path("M16 5.5V14L8.2 30Q5.5 35.5 11.5 35.5H28.5Q34.5 35.5 31.8 30L24 14V5.5z", fill=TINT)
    + path("M10.9 24.5H29.1L31.8 30Q34.5 35.5 28.5 35.5H11.5Q5.5 35.5 8.2 30z", fill=SKY)
    + path("M13.5 5.5h13")
    + circle(23.5, 30, 2.2, fill=ORANGE, stroke="none")
    + circle(20, 18.5, 1.8, fill=GREEN, stroke="none")
    + highlight("M13.6 28.2l-1.4 2.8")
))
ICONS["topic-review"] = (40, (
    path("M5.5 15.5v18h18v-18z")
    + "".join(circle(x, y, 3, fill=DEEP, stroke="none") for x, y in ((5.5, 15.5), (5.5, 33.5), (23.5, 33.5)))
    + path("M32 23l4 4", stroke_width="5.5")
    + circle(24, 15, 10.5, fill=TINT)
    + path("M24 15.5h-6.5M24 15.5v6.5")
    + circle(24, 15.5, 4.2, fill=ORANGE)
    + highlight("M18.2 9.6q2-2 4.6-2.4")
))
ICONS["topic-energy"] = (40, (
    rect(3.5, 11, 28.5, 18, rx="4", fill=SKY)
    + path("M32 16.5h2.5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5H32z", fill=DEEP)
    + highlight("M7.5 15.2h3.5")
    + path("M23.5 4.5L12 22h6.5l-3 13.5L28 18h-6.5z", fill=ORANGE)
))
ICONS["topic-adsorption"] = (40, (
    path("M11 17.5a4.5 4.5 0 0 1 0-9A7 7 0 0 1 24.6 9.9 4.5 4.5 0 1 1 28 17.5z", fill=TINT)
    + circle(15.2, 12.6, 2.1, fill=DEEP, stroke="none")
    + circle(24.4, 12.6, 2.1, fill=DEEP, stroke="none")
    + circle(19.8, 12.6, 2.6, fill=NAVY, stroke="none")
    + path("M16.5 21h7L20 25z", fill=GREEN, stroke=GREEN, stroke_width="1.5")
    + rect(7, 28, 26, 8.5, rx="4", fill=SKY)
    + "".join(circle(x, 32.25, 1.4, fill=WHITE, stroke="none") for x in (13.5, 20, 26.5))
))
ICONS["topic-machine-learning"] = (40, (
    path("M14 9V4.5M20 9V4.5M26 9V4.5M14 31v4.5M20 31v4.5M26 31v4.5M9 14H4.5M9 20H4.5M9 26H4.5M31 14h4.5M31 20h4.5M31 26h4.5")
    + rect(9, 9, 22, 22, rx="4", fill=SKY)
    + rect(15, 15, 10, 10, rx="2", fill=TINT)
    + circle(20, 20, 2.2, fill=ORANGE, stroke="none")
    + highlight("M12.2 12.4v3")
))
ICONS["topic-data"] = (40, (
    path("M6.7 10.8v18.4c0 2.8 6 5 13.3 5s13.3-2.2 13.3-5V10.8z", fill=SKY)
    + ellipse(20, 10.8, 13.3, 5, fill=TINT)
    + path("M6.7 20c0 2.8 6 5 13.3 5s13.3-2.2 13.3-5")
    + highlight("M28 27.4v2")
    + circle(11.5, 29.2, 1.6, fill=ORANGE, stroke="none")
))
ICONS["topic-simulation"] = (40, (
    orbit(20, 20, 16.5, 7.2, -35)
    + orbit(20, 20, 16.5, 7.2, 35)
    + circle(20, 20, 5.2, fill=SKY)
    + highlight("M18.2 19l.9-.9")
    + circle(33.52, 10.54, 3, fill=ORANGE)
    + circle(6.48, 10.54, 3, fill=GREEN)
))

# ---------- news kinds, 40 ----------
ICONS["news-award"] = (40, (
    path("M9.5 3.5h7L22 15h-7z", fill=DEEP)
    + path("M30.5 3.5h-7L18 15h7z", fill=SKY)
    + circle(20, 25.5, 11, fill=ORANGE)
    + path(star(20, 25.8, 6, 2.6), fill=WHITE, stroke="none")
))
ICONS["news-paper"] = (40, (
    rect(7.5, 4, 25, 32, rx="4", fill=TINT)
    + path("M13 4h-1.5a4 4 0 0 0-4 4v24a4 4 0 0 0 4 4H13z", fill=DEEP)
    + path(star(22.75, 14.5, 6.2, 2.8), fill=ORANGE)
    + path("M18 26h9.5M18 31h6")
    + highlight("M10.2 8.5v4")
))
ICONS["news-people"] = (40, (
    path("M20.8 34.2v-3.3a7.5 7.5 0 0 1 15 0v3.3z", fill=TINT)
    + circle(28.3, 15.8, 5, fill=TINT)
    + path("M4.2 34.2v-2.5a10.8 10.8 0 0 1 21.6 0v2.5z", fill=SKY)
    + circle(15, 13.3, 6, fill=SKY)
    + highlight("M12.8 12.2l1.5-1.5")
))
ICONS["news-media"] = (40, (
    path("M13.75 25.6l1.5 7.5h4.5l-1.25-6.9", fill=DEEP)
    + path("M5 15.6h7.5v10H5z", fill=ORANGE)
    + path("M12.5 15.6L27.5 7.5v26.25l-15-8.15z", fill=SKY)
    + path("M32.5 15.6q3.25 5 0 10")
    + highlight("M23.1 13.5l-5 2.75")
))

# ---------- hero guest molecules, 48 ----------
# One colour for each element, from the site palette: carbon sky, hydrogen pale blue, oxygen
# orange, nitrogen deep blue, fluorine and chlorine green (chlorine is the larger atom), sulfur
# orange, lithium deep blue. Atoms overlap in place of bond sticks, and one atom of each
# molecule carries the face. Hexane isomers use one bead for each CH3, CH2 or C group; in PFOA
# a green bead is one CF2 or CF3 group.
CARBON, HYDROGEN, OXYGEN, NITROGEN, HALOGEN, SULFUR, LITHIUM = SKY, TINT, ORANGE, DEEP, GREEN, ORANGE, DEEP


def atoms(positions, radius: float, fill: str) -> str:
    return "".join(circle(x, y, radius, fill=fill) for x, y in positions)


def around(cx: float, cy: float, distance: float, degrees) -> list:
    """Points at a distance from a centre; 0 degrees is right and 90 degrees is up."""
    return [(cx + distance * math.cos(math.radians(d)), cy - distance * math.sin(math.radians(d))) for d in degrees]


# Small gases: centre atom r 10, outer atoms r 6.5; diatomics are two equal atoms.
ICONS["molecule-h2"] = (48, (
    circle(16.5, 24, 8, fill=HYDROGEN)
    + circle(31.5, 24, 8, fill=HYDROGEN)
    + highlight("M12.2 20.4q.9-1.9 2.8-2.7")
    + face(31.5, 24, scale=0.85)
))
ICONS["molecule-n2"] = (48, (
    circle(14.5, 24, 10.25, fill=NITROGEN)
    + circle(33.5, 24, 10.25, fill=NITROGEN)
    + highlight("M8.6 19.6q1.1-2.4 3.5-3.4")
    + face(33.5, 24, color=WHITE)
))
ICONS["molecule-o2"] = (48, (
    circle(14.5, 24, 10.25, fill=OXYGEN)
    + circle(33.5, 24, 10.25, fill=OXYGEN)
    + highlight("M8.6 19.6q1.1-2.4 3.5-3.4")
    + face(33.5, 24)
))
ICONS["molecule-co2"] = (48, (
    atoms(((8.5, 24), (39.5, 24)), 6.5, OXYGEN)
    + circle(24, 24, 10, fill=CARBON)
    + highlight("M5.6 21.6q.8-1.6 2.4-2.2")
    + face(24, 24)
))
ICONS["molecule-h2o"] = (48, (
    atoms(((11.5, 31), (36.5, 31)), 6.5, HYDROGEN)
    + circle(24, 21, 10, fill=OXYGEN)
    + highlight("M17.6 17.4q1.2-2.6 3.8-3.6")
    + face(24, 21)
))
ICONS["molecule-ch4"] = (48, (
    atoms(((12.5, 12.5), (35.5, 12.5), (12.5, 35.5), (35.5, 35.5)), 6.5, HYDROGEN)
    + circle(24, 24, 10, fill=CARBON)
    + highlight("M17.6 20.4q1.2-2.6 3.8-3.6")
    + face(24, 24)
))

# Hydrocarbons.
ICONS["molecule-ethane"] = (48, (
    atoms(((7.5, 24), (12.5, 12.5), (12.5, 35.5), (40.5, 24), (35.5, 12.5), (35.5, 35.5)), 5, HYDROGEN)
    + circle(17.5, 24, 8.5, fill=CARBON)
    + circle(30.5, 24, 8.5, fill=CARBON)
    + highlight("M12.6 20.4q.9-1.9 2.8-2.7")
    + face(30.5, 24, scale=0.85)
))
ICONS["molecule-ethylene"] = (48, (
    atoms(((9.5, 14), (9.5, 34), (38.5, 14), (38.5, 34)), 5, HYDROGEN)
    + circle(17.5, 24, 8.5, fill=CARBON)
    + circle(30.5, 24, 8.5, fill=CARBON)
    + highlight("M12.6 20.4q.9-1.9 2.8-2.7")
    + face(30.5, 24, scale=0.85)
))
ICONS["molecule-hexane"] = (48, (
    atoms(((6.5, 28), (13.3, 21), (20.1, 28), (26.9, 21), (33.7, 28)), 5, CARBON)
    + circle(39.5, 20.5, 7, fill=CARBON)
    + face(39.5, 20.5, scale=0.75)
))
ICONS["molecule-dimethylbutane"] = (48, (
    atoms(((40, 19.5), (31.5, 24), (8, 24), (20, 11.5), (20, 36.5)), 5, CARBON)
    + circle(20, 24, 7.5, fill=CARBON)
    + face(20, 24, scale=0.8)
))
ICONS["molecule-o-xylene"] = (48, (
    atoms(((19, 13), (32.69, 20.9)), 4.8, CARBON)
    + path(ring(19, 28.8, 11), fill=CARBON)
    + face(19, 28.8)
))
ICONS["molecule-m-xylene"] = (48, (
    atoms(((19.5, 13), (33.18, 36.7)), 4.8, CARBON)
    + path(ring(19.5, 28.8, 11), fill=CARBON)
    + face(19.5, 28.8)
))
ICONS["molecule-p-xylene"] = (48, (
    atoms(((24, 8.2), (24, 39.8)), 4.8, CARBON)
    + path(ring(24, 24, 11), fill=CARBON)
    + face(24, 24)
))

# Fluorinated compounds and ions.
ICONS["molecule-sf6"] = (48, (
    atoms(around(24, 24, 13.5, (90, 30, 330, 270, 210, 150)), 5.5, HALOGEN)
    + circle(24, 24, 9.5, fill=SULFUR)
    + face(24, 24)
))
ICONS["molecule-cfc"] = (48, (
    atoms(((13.5, 13.5), (34.5, 13.5)), 5.2, HALOGEN)
    + atoms(((13, 34), (35, 34)), 7, HALOGEN)
    + circle(24, 24, 9.5, fill=CARBON)
    + face(24, 24)
))
ICONS["molecule-pfoa"] = (48, (
    # Seven fluorinated carbons rise from the lower left to the acid head with its two oxygens.
    atoms([(5.8 + 4.558 * k + (1.15 if k % 2 == 0 else -1.15), 36.5 - 2.65 * k + (1.98 if k % 2 == 0 else -1.98)) for k in range(7)], 4.1, HALOGEN)
    + atoms(((29.8, 9.2), (42.2, 7.4)), 3.6, OXYGEN)
    + circle(37, 14.5, 6.6, fill=CARBON)
    + face(37, 14.5, scale=0.72)
))
ICONS["molecule-plasma-ion"] = (48, (
    path("M9.5 3.5l-5 7.5h4l-1.5 6 6.5-8.5H9.2l2-5z", fill=ORANGE, stroke_width="2")
    + atoms(around(22, 27, 13.5, (90, 210, 330)), 5.8, HALOGEN)
    + circle(22, 27, 9.5, fill=CARBON)
    + face(22, 27)
    + charge(40.5, 9.5)
))
def hydrated(cx: float, cy: float, core: float, directions, shell: float, oxygen: float, hydrogen: float, reach: float) -> str:
    """Water molecules around an ion, each with its oxygen toward the ion."""
    return "".join(
        atoms(around(ox, oy, reach, (direction - 55, direction + 55)), hydrogen, HYDROGEN) + circle(ox, oy, oxygen, fill=OXYGEN)
        for direction, (ox, oy) in zip(directions, around(cx, cy, shell, directions))
    )


# Three waters of the hydration shell are drawn; a fourth would sit behind the ion.
ICONS["molecule-lithium"] = (48, (
    hydrated(24, 25, 7.5, (90, 210, 330), 12, 5.6, 3.6, 7.8)
    + circle(24, 25, 7.5, fill=LITHIUM)
    + face(24, 25, color=WHITE, scale=0.8)
    + charge(41.5, 7)
))

# ---------- mascot, 40: a framework cage with four nodes ----------
ICONS["mascot"] = (40, (
    rect(7, 7, 26, 26, rx="8", fill=SKY)
    + rect(12, 12, 16, 16, rx="4", fill=TINT, stroke="none")
    + "".join(circle(x, y, 4, fill=ORANGE) for x, y in ((9, 9), (31, 9), (9, 31), (31, 31)))
    + highlight("M16.5 10h3.5")
    + face(20, 20)
))

# ---------- paper metrics, 24: one icon per indicator, not per data source ----------
ICONS["metric-citations"] = (24, (
    path("M3.5 19v-6.5c0-4 2-6.6 5.8-7.6l1 2.7c-1.8.7-2.7 1.9-2.9 3.9h3.1V19z", fill=SKY)
    + path("M13.5 19v-6.5c0-4 2-6.6 5.8-7.6l1 2.7c-1.8.7-2.7 1.9-2.9 3.9h3.1V19z", fill=SKY)
))
ICONS["metric-fwci"] = (24, (
    path("M3 18a9 9 0 0 1 18 0z", fill=TINT)
    + path("M12 18l4.2-6.4", stroke=ORANGE)
    + circle(12, 18, 1.4, fill=NAVY, stroke="none")
))
ICONS["metric-percentile"] = (24, (
    path("M8.4 13.2L6.5 21l5.5-2.8 5.5 2.8-1.9-7.8z", fill=SKY)
    + circle(12, 9, 6, fill=ORANGE)
    + highlight("M9.3 7.6q.8-1.5 2.3-1.9")
))
ICONS["metric-influential"] = (24, (
    path(star(12, 12.6, 9.6, 4.3), fill=ORANGE)
    + highlight("M9.6 10.4l1.2-2.4")
))

# ---------- back to top, 24 ----------
ICONS["arrow-up"] = (24, path("M12 3.5l8.5 9H16v8H8v-8H3.5z", fill=WHITE))


def render(name: str) -> str:
    size, body = ICONS[name]
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" '
        f'fill="none" stroke="{NAVY}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'
        f"{body}</svg>\n"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="Verify the existing files without writing")
    args = parser.parse_args()

    expected = {f"{name}.svg": render(name) for name in sorted(ICONS)}
    if args.check:
        existing = {file.name for file in OUTPUT.glob("*.svg")} if OUTPUT.is_dir() else set()
        problems = sorted(existing ^ set(expected))
        problems += [
            name for name, content in expected.items()
            if name in existing and (OUTPUT / name).read_text(encoding="utf-8") != content
        ]
        if problems:
            print("Site icons differ from regeneration: " + ", ".join(sorted(set(problems))), file=sys.stderr)
            return 1
        print(f"Verified {len(expected)} site icons in images/icons/.")
        return 0

    OUTPUT.mkdir(parents=True, exist_ok=True)
    for stale in OUTPUT.glob("*.svg"):
        if stale.name not in expected:
            stale.unlink()
    for name, content in expected.items():
        (OUTPUT / name).write_text(content, encoding="utf-8", newline="\n")
    print(f"Wrote {len(expected)} site icons to images/icons/.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

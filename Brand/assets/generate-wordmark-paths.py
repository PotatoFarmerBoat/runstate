#!/usr/bin/env python3
"""
generate-wordmark-paths.py
Generates path-converted SVG wordmarks for RunState using Inter TTF files.

Usage:
    python3 generate-wordmark-paths.py

Requirements:
    pip install fonttools

Inter font files needed (download from https://github.com/rsms/inter/releases):
    - Inter-Regular.ttf  (weight 400)
    - Inter-Bold.ttf     (weight 700)

Place both TTF files alongside this script, or update REGULAR and BOLD paths below.

Output:
    wordmark-light-paths.svg  (dark text + blue "State", for light surfaces)
    wordmark-dark-paths.svg   (light text + blue "State", for dark surfaces)
"""

import os
import sys

try:
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
except ImportError:
    print("fonttools not found. Run: pip install fonttools")
    sys.exit(1)

# --- Config ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REGULAR    = os.path.join(SCRIPT_DIR, "Inter-Regular.ttf")
BOLD       = os.path.join(SCRIPT_DIR, "Inter-Bold.ttf")
FONT_SIZE  = 48
BASELINE_Y = 46   # baseline within 60px viewBox height
TRACKING   = -0.035  # em — matches identity.md spec

LIGHT_RUN_FILL   = "#0F1419"
DARK_RUN_FILL    = "#E8ECF1"
STATE_FILL       = "#006FFF"


def word_to_path(font, text, font_size, x_start, baseline_y, letter_spacing_em):
    """Render a string as SVG path data using the given TTFont."""
    glyph_set = font.getGlyphSet()
    cmap      = font.getBestCmap()
    hmtx      = font["hmtx"].metrics
    upm       = font["head"].unitsPerEm
    scale     = font_size / upm
    ls_px     = letter_spacing_em * font_size

    paths = []
    x = x_start

    for char in text:
        glyph_name = cmap.get(ord(char))
        if not glyph_name:
            print(f"  Warning: no glyph for '{char}'", file=sys.stderr)
            continue

        pen       = SVGPathPen(glyph_set)
        transform = TransformPen(pen, (scale, 0, 0, -scale, x, baseline_y))
        glyph_set[glyph_name].draw(transform)

        d = pen.getCommands()
        if d:
            paths.append(d)

        advance = hmtx[glyph_name][0] * scale + ls_px
        x += advance

    return " ".join(paths), x


def generate(regular_path, bold_path, run_fill, state_fill, out_path):
    print(f"Generating {os.path.basename(out_path)}...")
    fr = TTFont(regular_path)
    fb = TTFont(bold_path)

    run_d,   run_end_x = word_to_path(fr, "Run",   FONT_SIZE, 0,          BASELINE_Y, TRACKING)
    state_d, _         = word_to_path(fb, "State", FONT_SIZE, run_end_x,  BASELINE_Y, TRACKING)

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 60"'
        ' role="img" aria-label="RunState logotype">\n'
        "  <title>RunState</title>\n"
        "  <desc>RunState wordmark — Inter outlines converted to paths.</desc>\n"
        f'  <path fill="{run_fill}" d="{run_d}"/>\n'
        f'  <path fill="{state_fill}" d="{state_d}"/>\n'
        "</svg>"
    )

    with open(out_path, "w") as f:
        f.write(svg)

    size_kb = os.path.getsize(out_path) / 1024
    print(f"  Saved {out_path} ({size_kb:.1f} KB)")


def main():
    for path, label in [(REGULAR, "Inter-Regular.ttf"), (BOLD, "Inter-Bold.ttf")]:
        if not os.path.exists(path):
            print(f"Missing: {path}")
            print(f"Download Inter from https://github.com/rsms/inter/releases")
            print(f"Place {label} alongside this script and re-run.")
            sys.exit(1)

    generate(
        REGULAR, BOLD,
        run_fill=LIGHT_RUN_FILL, state_fill=STATE_FILL,
        out_path=os.path.join(SCRIPT_DIR, "wordmark-light-paths.svg"),
    )
    generate(
        REGULAR, BOLD,
        run_fill=DARK_RUN_FILL, state_fill=STATE_FILL,
        out_path=os.path.join(SCRIPT_DIR, "wordmark-dark-paths.svg"),
    )
    print("Done. Open the SVGs in a browser to verify before use.")


if __name__ == "__main__":
    main()

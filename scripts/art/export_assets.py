"""Export the art for the app: WebP images and traced SVG muscle outlines.

Usage: python3 scripts/art/export_assets.py <render-dir> <repo-root>
Needs numpy, pillow and scikit-image.
Writes public/body/{front,back,sole}.webp and src/body/art.json.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure

HERE = Path(__file__).parent
SIMPLIFY_PX = 1.2


def disk(r):
    y, x = np.ogrid[-r : r + 1, -r : r + 1]
    return x * x + y * y <= r * r


def clean(mask, midline_x=None, scale=1.0):
    """One consistent look for every muscle (raw scan outlines are ragged):
    close the gaps between a muscle's columns, fill holes, drop tendon strands and
    tiny fragments, smooth the edge, and keep a small gap at the spine so left and
    right read as two muscles. `scale` is pixels per base pixel (1 for the 2400 px views)."""
    r = lambda v: max(1, int(round(v * scale)))  # noqa: E731
    m = ndimage.binary_closing(np.pad(mask, r(16)), structure=disk(r(9)))[r(16):-r(16), r(16):-r(16)]
    m = ndimage.binary_fill_holes(m)
    m = ndimage.binary_opening(m, structure=disk(r(4)))  # tendons into the fingers, slivers
    lab, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        keep = 1 + np.nonzero(sizes >= max(sizes.max() * 0.15, 60 * scale * scale))[0]
        m = np.isin(lab, keep)
    m = ndimage.gaussian_filter(m.astype(float), r(3)) > 0.5
    if midline_x is not None:
        x0, x1 = int(midline_x - r(3)), int(midline_x + r(3)) + 1
        m[:, x0:x1] = False
    return m


def trace(mask):
    """Outline a boolean mask as SVG path data (pixel coordinates), holes included."""
    padded = np.pad(mask.astype(float), 1)
    parts = []
    for c in measure.find_contours(padded, 0.5):
        if len(c) < 8:
            continue
        c = measure.approximate_polygon(c, SIMPLIFY_PX)
        pts = [(x - 1, y - 1) for y, x in c]
        parts.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z")
    return " ".join(parts)


def main(render_dir, repo):
    r, repo = Path(render_dir), Path(repo)
    meta = json.loads((r / "meta.json").read_text())
    out_img = repo / "public" / "body"
    out_img.mkdir(parents=True, exist_ok=True)
    views = {}
    alpha = {}
    for view in ("front", "back", "sole"):
        img = Image.open(r / f"{view}.png").convert("RGBA")
        img.save(out_img / f"{view}.webp", "WEBP", quality=82, method=6)
        views[view] = {"width": img.width, "height": img.height, "src": f"body/{view}.webp"}
        alpha[view] = np.asarray(img)[..., 3] > 127
        print(view, img.size, (out_img / f"{view}.webp").stat().st_size // 1024, "KB")
    spec = {k: v for k, v in json.loads((HERE / "muscle_parts.json").read_text()).items() if not k.startswith("_")}
    masks = np.load(r / "muscle-masks.npz")
    muscles = {}
    for mid, m in spec.items():
        view = m["view"]
        mid_x = None if view == "sole" else views[view]["width"] / 2
        mask = clean(masks[mid] & alpha[view], mid_x, 0.25 if view == "sole" else 1.0)
        muscles[mid] = {"view": m["view"], "d": trace(mask), "source": "drawn" if "drawn" in m else "BodyParts3D"}
    art = {
        "credit": "Body and muscle shapes: BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (adapted).",
        "views": views,
        "muscles": muscles,
    }
    (repo / "src" / "body" / "art.json").write_text(json.dumps(art, separators=(",", ":")))
    print("art.json", (repo / "src" / "body" / "art.json").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

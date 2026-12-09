"""Render the BodyParts3D skin to buffers in the format shade_body.py expects.

Usage: python3 scripts/art/bp3d_render.py <dagno-model-dir> <out-dir>
"""

import json
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from bp3d import Atlas, vertex_normals  # noqa: E402
from render_body import rasterise  # noqa: E402

H_PX = 2400
SOLE_PX = 600
MARGIN = 0.03


def frame(pos):
    lo = pos.min(axis=0) - MARGIN
    hi = pos.max(axis=0) + MARGIN
    scale = H_PX / (hi[1] - lo[1])
    width = int(math.ceil((hi[0] - lo[0]) * scale))
    return lo, hi, scale, width


def project(pos, view, lo, hi, scale):
    sx = 1 if view == "front" else -1
    x = (pos[:, 0] * sx - (lo[0] if sx == 1 else -hi[0])) * scale
    y = (hi[1] - pos[:, 1]) * scale
    return np.c_[x, y], pos[:, 2] * sx, sx


# Front-view groin region (metres): replaced with a smooth, featureless surface.
GROIN = {"x": (-0.06, 0.06), "y": (0.735, 0.895)}


def _jacobi(v, unknown, iters):
    for _ in range(iters):
        avg = (np.roll(v, 1, 0) + np.roll(v, -1, 0) + np.roll(v, 1, 1) + np.roll(v, -1, 1)) / 4
        v[unknown] = avg[unknown]
    return v


def harmonic_fill(values, unknown, levels=(16, 8, 4, 2, 1), iters=400):
    """Fill unknown pixels smoothly from their known neighbours (coarse-to-fine Jacobi)."""
    known_mean = values[~unknown].mean()
    guess = None
    for f in levels:
        h, w = -(-values.shape[0] // f), -(-values.shape[1] // f)
        pad = np.full((h * f, w * f), np.nan)
        pad[: values.shape[0], : values.shape[1]] = np.where(unknown, np.nan, values)
        blocks = pad.reshape(h, f, w, f)
        with np.errstate(all="ignore"), __import__('warnings').catch_warnings():
            __import__('warnings').simplefilter('ignore')
            coarse = np.nanmean(blocks, axis=(1, 3))
        unk = np.isnan(coarse)
        if guess is None:
            v = np.where(unk, known_mean, coarse)
        else:
            up = np.kron(guess, np.ones((2, 2)))[:h, :w]
            if up.shape != (h, w):
                up = np.pad(up, ((0, h - up.shape[0]), (0, w - up.shape[1])), mode="edge")
            v = np.where(unk, up, coarse)
        guess = _jacobi(v, unk, iters)
    return guess[: values.shape[0], : values.shape[1]]


def smooth_groin(z, n, meta):
    """Replace the genitals with a smooth crotch, like a shop mannequin."""
    s = meta["scale_px_per_m"]
    x0 = int((GROIN["x"][0] - meta["x_min_m"]) * s)
    x1 = int((GROIN["x"][1] - meta["x_min_m"]) * s)
    y0 = int((meta["y_max_m"] - GROIN["y"][1]) * s)
    y1 = int((meta["y_max_m"] - GROIN["y"][0]) * s)
    body = np.isfinite(z)
    # Inner thigh edges just below the region, extrapolated upwards as straight lines.
    rows = np.arange(y1 + 5, y1 + 60)
    cx = (x0 + x1) // 2
    left, right = [], []
    for r in rows:
        gap = np.nonzero(~body[r, x0:x1])[0]
        if len(gap):
            left.append(x0 + gap.min())
            right.append(x0 + gap.max())
    lfit = np.polyfit(rows[: len(left)], left, 1)
    rfit = np.polyfit(rows[: len(right)], right, 1)
    apex = int(round((rfit[1] - lfit[1]) / (lfit[0] - rfit[0]))) - 30  # rounded tip a little higher
    m = 24  # margin of real skin around the patch, so the fill blends into it
    sub_z, sub_n = z[y0 - m:y1 + 60, x0 - m:x1 + m], n[y0 - m:y1 + 60, x0 - m:x1 + m]
    yy, xx = np.mgrid[y0 - m:y1 + 60, x0 - m:x1 + m]
    xl, xr = np.polyval(lfit, yy), np.polyval(rfit, yy)
    tip = np.clip((yy - apex) / 40, 0, 1)  # round the top of the gap
    half = (xr - xl) / 2 * np.sqrt(tip)
    gap = (yy > apex) & (np.abs(xx - (xl + xr) / 2) < half)
    region = (yy >= y0) & (yy < y1) & (xx >= x0) & (xx < x1)
    region |= gap
    unknown = region & ~gap
    known_z = np.where(np.isfinite(sub_z), sub_z, np.nan)
    border = ~region & np.isfinite(known_z)
    zf = harmonic_fill(np.where(border, known_z, np.nanmean(known_z[border])), ~border)
    nf = np.stack([harmonic_fill(np.where(border, sub_n[..., k], 0.0), ~border) for k in range(3)], axis=-1)
    sub_z[unknown] = zf[unknown]
    sub_n[unknown] = nf[unknown]
    sub_z[gap] = np.nan
    sub_n[gap] = 0
    return z, n


def fill_holes(z, n, meta, depth_jump=0.03, pad=3, above_m=1.45):
    """Close see-through holes in the skin (eye sockets): pixels much deeper than their surroundings."""
    body = np.isfinite(z)
    zf = np.where(body, z, np.nan)
    ys, xs = np.nonzero(body)
    # Local maximum depth nearby (towards the viewer); a hole sits far behind it.
    from numpy.lib.stride_tricks import sliding_window_view
    k = 15
    zp = np.pad(np.where(body, zf, -np.inf), k, constant_values=-np.inf)
    near = sliding_window_view(zp, (2 * k + 1, 2 * k + 1))[:, :, ::3, ::3].max(axis=(2, 3))
    hole = body & (near - np.where(body, zf, 0) > depth_jump)
    head_rows = int((meta["y_max_m"] - above_m) * meta["scale_px_per_m"])
    hole[head_rows:, :] = False  # only the head has see-through holes
    if not hole.any():
        return z, n
    hy, hx = np.nonzero(hole)
    y0, y1 = max(hy.min() - 30, 0), hy.max() + 30
    x0, x1 = max(hx.min() - 30, 0), hx.max() + 30
    hz = hole[y0:y1, x0:x1]
    hz = np.asarray(__import__("PIL.Image", fromlist=["Image"]).fromarray(hz.astype(np.uint8) * 255).filter(
        __import__("PIL.ImageFilter", fromlist=["ImageFilter"]).MaxFilter(2 * pad + 1))) > 0
    sub_z, sub_n = z[y0:y1, x0:x1], n[y0:y1, x0:x1]
    known = ~hz & np.isfinite(sub_z)
    unknown = hz & np.isfinite(sub_z)
    zf_ = harmonic_fill(np.where(known, sub_z, np.nanmean(sub_z[known])), ~known)
    nf = np.stack([harmonic_fill(np.where(known, sub_n[..., k], 0.0), ~known) for k in range(3)], axis=-1)
    sub_z[unknown] = zf_[unknown]
    sub_n[unknown] = nf[unknown]
    print("filled", int(unknown.sum()), "hole px")
    return z, n


def main(model_dir, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    atlas = Atlas(model_dir)
    skin = atlas.find("skin", "integumentary")[0]
    pos, tris = atlas.mesh(skin["id"])
    nrm = vertex_normals(pos, tris)
    lo, hi, scale, width = frame(pos)
    meta = {"height": H_PX, "width": width, "scale_px_per_m": scale, "x_min_m": lo[0], "x_max_m": hi[0], "y_max_m": hi[1]}
    for view in ("front", "back"):
        xy, depth, sx = project(pos, view, lo, hi, scale)
        normals = nrm * np.array([sx, 1, sx])
        zbuf, nbuf, mbuf = rasterise(xy, depth, normals, tris, np.zeros(len(tris), int), width, H_PX)
        zbuf = np.where(np.isfinite(zbuf), zbuf, np.nan)
        zbuf, nbuf = fill_holes(zbuf, nbuf, meta)
        if view == "front":
            zbuf, nbuf = smooth_groin(zbuf, nbuf, meta)
        zbuf = np.where(np.isfinite(zbuf), zbuf, -np.inf)
        mask = np.isfinite(zbuf)
        np.savez_compressed(out / f"{view}-buffers.npz", z=np.where(mask, zbuf, np.nan), n=nbuf.astype(np.float32), m=mbuf)
        print(view, mask.sum(), "px")
    # Sole view: both feet from below, toes at the top. Must match project_muscles.py.
    foot = pos[:, 1] < 0.12
    lo_s = pos[foot].min(axis=0) - 0.01
    hi_s = pos[foot].max(axis=0) + 0.01
    sole_scale = SOLE_PX / (hi_s[2] - lo_s[2])
    sole_w = int((hi_s[0] - lo_s[0]) * sole_scale) + 1
    keep = foot[tris].all(axis=1)
    xy = np.c_[(pos[:, 0] - lo_s[0]) * sole_scale, (hi_s[2] - pos[:, 2]) * sole_scale]
    depth = -pos[:, 1]
    normals = np.c_[nrm[:, 0], nrm[:, 2], -nrm[:, 1]]
    zbuf, nbuf, mbuf = rasterise(xy, depth, normals, tris[keep], np.zeros(keep.sum(), int), sole_w, SOLE_PX)
    np.savez_compressed(out / "sole-buffers.npz", z=np.where(np.isfinite(zbuf), zbuf, np.nan), n=nbuf.astype(np.float32), m=mbuf)
    meta["sole"] = {"width": sole_w, "height": SOLE_PX}
    (out / "meta.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

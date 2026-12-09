"""Turn the rendered buffers into the illustration style used in the app.

Usage: python3 scripts/art/shade_body.py <buffers-dir> <out-dir>

Also writes <view>-labels.png: the smoothed per-pixel muscle id map that the
outline tracer uses, so highlights line up exactly with the drawn seams.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SKIN_LIGHT = np.array([247, 240, 233]) / 255
SKIN_MID = np.array([226, 208, 194]) / 255
SKIN_SHADOW = np.array([176, 150, 136]) / 255
OUTLINE = np.array([96, 78, 70]) / 255
SEAM = np.array([186, 164, 150]) / 255
SEAM_STRENGTH = 0.16  # barely-there borders; muscles only stand out when highlighted
# Seam clean-up: the abdominal slip of pectoralis major joins the sternocostal head, and
# rectus abdominis is only mapped on one side in the source model, so it is left unseamed.
SEAM_MERGE = {227: 226, 230: 229, 252: 0}
KEY = np.array([-0.45, -0.55, 0.70])  # image space: x right, y down, z towards viewer
KEY /= np.linalg.norm(KEY)


def _box(a, k, axis):
    """Box filter of width 2k+1 along one axis, edges clamped."""
    pad = [(0, 0), (0, 0)]
    pad[axis] = (k + 1, k)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * k + 1, 2 * k + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return (hi - lo) / (2 * k + 1)


def blur(a, r):
    """Approximate Gaussian blur (three box passes) for float arrays."""
    a = a.astype(np.float64)
    k = max(int(round(r * 0.9)), 1) if r >= 0.5 else 0
    if k == 0:
        return a
    for _ in range(3):
        a = _box(_box(a, k, 0), k, 1)
    return a


def smooth_labels(m, body, radius=11):
    """Smooth jagged per-vertex muscle borders: blur each label's mask and take the strongest."""
    ids = [i for i in np.unique(m[body])]
    best = np.full(m.shape, -1.0)
    out = np.zeros_like(m)
    for i in ids:
        score = blur((m == i) & body, radius)
        win = score > best
        best[win] = score[win]
        out[win] = i
    out[~body] = -1
    return out


def edge_map(labels):
    e = np.zeros(labels.shape, bool)
    e[1:, :] |= labels[1:, :] != labels[:-1, :]
    e[:, 1:] |= labels[:, 1:] != labels[:, :-1]
    return e


def mix(rgb, colour, alpha):
    return rgb * (1 - alpha[..., None]) + colour * alpha[..., None]


def shade(buffers, out_dir, view, skin_id):
    data = np.load(buffers)
    z, n, m = data["z"], data["n"].astype(np.float64), data["m"]
    body = np.isfinite(z)
    # Smooth faceting from the low-poly skin: blur normals inside the body only.
    w = blur(body.astype(float), 3) + 1e-9
    n = np.stack([blur(np.where(body, n[..., k], 0), 3) / w for k in range(3)], axis=-1)
    n = n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-9)
    n_img = n * np.array([1, -1, 1])  # buffers are y-up; image is y-down

    diffuse = np.clip((n_img * KEY).sum(axis=2), 0, 1)
    rim = np.clip(1 - n[..., 2], 0, 1) ** 3
    # Cavity term: recessed pixels (between muscles) sit behind their blurred surroundings.
    zf = np.where(body, z, np.nanmin(z))
    cavity = np.clip((blur(zf, 6) - zf) * 120, 0, 1)

    t = np.clip(0.18 + 0.82 * diffuse - 0.55 * cavity - 0.15 * rim, 0, 1)
    t = 0.7 * t + 0.3 * (np.round(t * 5) / 5)  # gentle banding for an illustrated finish
    lo = SKIN_SHADOW + (SKIN_MID - SKIN_SHADOW) * np.clip(t / 0.55, 0, 1)[..., None]
    hi = SKIN_MID + (SKIN_LIGHT - SKIN_MID) * np.clip((t - 0.55) / 0.45, 0, 1)[..., None]
    rgb = np.where((t < 0.55)[..., None], lo, hi)

    merged = np.where(m == skin_id, 0, m)
    for src, dst in SEAM_MERGE.items():
        merged[merged == src] = dst
    labels = smooth_labels(merged, body)
    seams = edge_map(labels) & body & (blur(body, 2) > 0.99)
    rgb = mix(rgb, SEAM, np.clip(blur(seams, 1.2) * 1.2, 0, 1) * SEAM_STRENGTH)

    sil = edge_map(body.astype(int))
    depth_step = np.zeros(z.shape, bool)
    dzx = np.abs(np.diff(zf, axis=1)) > 0.035
    dzy = np.abs(np.diff(zf, axis=0)) > 0.035
    depth_step[:, 1:] |= dzx
    depth_step[1:, :] |= dzy
    if view != "sole":
        depth_step[: int(z.shape[0] * 0.14), :] = False
    else:
        depth_step[:] = False  # no inner lines on the face
    line = sil | (depth_step & body)
    line_a = np.clip(blur(np.asarray(Image.fromarray(line.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3))) / 255, 0.9) * 1.5, 0, 1)
    rgb = mix(rgb, OUTLINE, line_a)

    alpha = np.maximum(blur(body, 0.7), line_a)
    img = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), alpha]) * 255).astype(np.uint8), "RGBA")
    img.save(out_dir / f"{view}.png")
    Image.fromarray(np.where(labels < 0, 0, labels).astype(np.uint16)).save(out_dir / f"{view}-labels.png")


if __name__ == "__main__":
    import json

    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    skin_id = json.loads(Path(sys.argv[3]).read_text())["skin_id"] if len(sys.argv) > 3 else -1
    dst.mkdir(parents=True, exist_ok=True)
    for view in ("front", "back", "sole"):
        if not (src / f"{view}-buffers.npz").exists():
            continue
        shade(src / f"{view}-buffers.npz", dst, view, skin_id)
        print("wrote", dst / f"{view}.png")

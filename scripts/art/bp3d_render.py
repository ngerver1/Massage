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
        mask = np.isfinite(zbuf)
        np.savez_compressed(out / f"{view}-buffers.npz", z=np.where(mask, zbuf, np.nan), n=nbuf.astype(np.float32), m=mbuf)
        print(view, mask.sum(), "px")
    (out / "meta.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

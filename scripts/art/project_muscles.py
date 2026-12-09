"""Project each app muscle (BodyParts3D) onto the front/back/sole views.

Usage: python3 scripts/art/project_muscles.py <dagno-model-dir> <render-dir>
Writes <render-dir>/muscle-masks.npz (one boolean mask per muscle, in its view)
and <render-dir>/bones-<view>.png (skeleton silhouette, for landmark checks).
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).parent))
from bp3d import Atlas  # noqa: E402

HERE = Path(__file__).parent
SOLE_PX = 600  # sole view: height of the foot image


def fill(mask_img, xy, tris):
    d = ImageDraw.Draw(mask_img)
    for t in tris:
        d.polygon([tuple(xy[t[0]]), tuple(xy[t[1]]), tuple(xy[t[2]])], fill=255)


def to_view(pos, view, meta):
    s = meta["scale_px_per_m"]
    if view == "front":
        x = (pos[:, 0] - meta["x_min_m"]) * s
    else:
        x = (meta["x_max_m"] - pos[:, 0]) * s
    y = (meta["y_max_m"] - pos[:, 1]) * s
    return np.c_[x, y]


def main(model_dir, render_dir):
    out = Path(render_dir)
    meta = json.loads((out / "meta.json").read_text())
    W, H = meta["width"], meta["height"]
    atlas = Atlas(model_dir)
    spec = {k: v for k, v in json.loads((HERE / "muscle_parts.json").read_text()).items() if not k.startswith("_")}

    t12 = atlas.find("twelfth thoracic vertebra")[0]
    t12_y = atlas.mesh(t12["id"])[0][:, 1].mean()

    # Sole view frame: both feet seen from below (x across, z = toes up the image).
    feet = []
    for name in ("right calcaneus", "left calcaneus", "right first metatarsal", "left first metatarsal"):
        for p in atlas.find(name):
            feet.append(atlas.mesh(p["id"])[0])
    skin_pos, skin_tris = atlas.mesh(atlas.find("skin", "integumentary")[0]["id"])
    foot_skin = skin_pos[skin_pos[:, 1] < 0.12]
    sole_lo = foot_skin.min(axis=0) - 0.01
    sole_hi = foot_skin.max(axis=0) + 0.01
    sole_scale = SOLE_PX / (sole_hi[2] - sole_lo[2])
    sole_w = int((sole_hi[0] - sole_lo[0]) * sole_scale) + 1

    def sole_xy(pos):
        return np.c_[(pos[:, 0] - sole_lo[0]) * sole_scale, (sole_hi[2] - pos[:, 2]) * sole_scale]

    masks = {}
    for mid, m in spec.items():
        size = (sole_w, SOLE_PX) if m["view"] == "sole" else (W, H)
        img = Image.new("L", size, 0)
        for pid in m["parts"]:
            pos, tris = atlas.mesh(pid)
            cy = pos[tris].mean(axis=1)[:, 1]
            if "clipAboveVertebra" in m:
                tris = tris[cy > t12_y]
            if "clipBelowVertebra" in m:
                tris = tris[cy <= t12_y]
            xy = sole_xy(pos) if m["view"] == "sole" else to_view(pos, m["view"], meta)
            fill(img, xy, tris)
        masks[mid] = np.asarray(img) > 0
        print(f"{mid:26s} {m['view']:5s} {masks[mid].sum():7d} px")
    np.savez_compressed(out / "muscle-masks.npz", **masks)

    # Skeleton silhouettes for landmark checks and reference overlays.
    bones = [p for p in atlas.meta["parts"] if p["system"] == "skeletal" and "levator" not in p["name"].lower() and "tract" not in p["name"].lower()]
    for view in ("front", "back"):
        img = Image.new("L", (W, H), 0)
        for p in bones:
            pos, tris = atlas.mesh(p["id"])
            fill(img, to_view(pos, view, meta), tris)
        img.save(out / f"bones-{view}.png")
    img = Image.new("L", (sole_w, SOLE_PX), 0)
    sk = Image.new("L", (sole_w, SOLE_PX), 0)
    fill(sk, sole_xy(skin_pos), skin_tris[(skin_pos[skin_tris][:, :, 1] < 0.12).all(axis=1)])
    sk.save(out / "skin-sole.png")
    for p in bones:
        pos, tris = atlas.mesh(p["id"])
        if pos[:, 1].max() < 0.12:
            fill(img, sole_xy(pos), tris)
    img.save(out / "bones-sole.png")
    (out / "t12.json").write_text(json.dumps({"t12_y_m": t12_y}))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

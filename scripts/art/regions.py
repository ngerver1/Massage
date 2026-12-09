"""Grow the named seeds into non-overlapping, bilateral body regions (SPEC D18).

Usage: python scripts/art/regions.py <dagno-model-dir> <render-dir> <repo-root>
Needs numpy, pillow, scipy and scikit-image.

Each body pixel is first labelled with its nearest bone group (head and neck,
trunk, upper arm, forearm and hand, thigh, lower leg and foot) using the
BodyParts3D skeleton, so a region never spills from one limb segment onto
another. Within a group, each pixel joins the nearest seed. Writes
src/body/regions.json and <render-dir>/regions-<view>.png for checking.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from skimage import measure

sys.path.insert(0, str(Path(__file__).parent))
from bp3d import Atlas  # noqa: E402

GROUPS = {
    "head": ["skull", "occipital", "parietal", "frontal", "temporal", "sphenoid", "zygomatic", "maxilla", "mandible",
             "nasal", "cervical vertebra", "atlas", "axis", "hyoid", "vomer", "lacrimal", "ethmoid", "palatine", "concha"],
    "trunk": ["thoracic vertebra", "lumbar vertebra", "rib", "sternum", "manubrium", "xiphoid", "clavicle", "scapula",
              "hip bone", "sacrum", "coccyx", "costal"],
    "upper-arm": ["humerus"],
    "forearm": ["radius", "ulna", "carpal", "metacarpal", "phalanx of", "scaphoid", "lunate", "triquetr", "pisiform",
                "trapezium", "trapezoid", "capitate", "hamate", "thumb", "finger"],
    "thigh": ["femur", "patella"],
    "lower-leg": ["tibia", "fibula", "talus", "calcaneus", "navicular", "cuboid", "cuneiform", "metatarsal", "toe",
                  "sesamoid"],
}
SIMPLIFY_PX = 1.5


def bone_group(name):
    n = name.lower()
    # Hand and foot phalanges share words; check the limb-specific groups first.
    for g in ("forearm", "lower-leg", "upper-arm", "thigh", "head", "trunk"):
        if any(k in n for k in GROUPS[g]):
            if g == "forearm" and "toe" in n:
                continue
            return g
    return None


def trace(mask):
    parts = []
    for c in measure.find_contours(np.pad(mask.astype(float), 1), 0.5):
        if len(c) < 8:
            continue
        c = measure.approximate_polygon(c, SIMPLIFY_PX)
        parts.append("M" + " L".join(f"{x - 1:.1f} {y - 1:.1f}" for y, x in c) + " Z")
    return " ".join(parts)


def main(model_dir, render_dir, repo):
    r, repo = Path(render_dir), Path(repo)
    meta = json.loads((r / "meta.json").read_text())
    seeds = json.loads((repo / "scripts" / "art" / "seeds.json").read_text())
    atlas = Atlas(model_dir)

    pts, labels = [], []
    names = sorted(GROUPS) + ["knee"]
    KNEE_BAND_M = 0.05  # bone within this distance of the knee joint belongs to the knee zone
    for p in atlas.meta["parts"]:
        if p["system"] != "skeletal":
            continue
        g = bone_group(p["name"])
        if g is None or "ligament" in p["name"].lower() or "tract" in p["name"].lower() or "levator" in p["name"].lower():
            continue
        v = atlas.mesh(p["id"])[0]
        v = v[:: max(1, len(v) // 400)]
        lab = np.full(len(v), names.index(g))
        n = p["name"].lower()
        if "patella" in n:
            lab[:] = names.index("knee")
        elif "femur" in n:
            lab[v[:, 1] < v[:, 1].min() + KNEE_BAND_M] = names.index("knee")
        elif "tibia" in n or "fibula" in n:
            lab[v[:, 1] > v[:, 1].max() - KNEE_BAND_M] = names.index("knee")
        pts.append(v)
        labels += lab.tolist()
    tree = cKDTree(np.vstack(pts))
    labels = np.array(labels)

    s = meta["scale_px_per_m"]
    regions = []
    for view in ("front", "back", "sole"):
        buf = np.load(r / f"{view}-buffers.npz")
        z = buf["z"]
        body = np.isfinite(z)
        ys, xs = np.nonzero(body)
        view_seeds = [(i, sx, sy) for i, sd in enumerate(seeds) if sd["view"] == view for sx, sy in sd["spots"]]
        seed_xy = np.array([[sx, sy] for _, sx, sy in view_seeds])
        seed_idx = np.array([i for i, _, _ in view_seeds])

        if view == "sole":
            # The soles are all one segment: plain nearest-seed.
            group_px = np.zeros(len(xs), int)
            group_seed = np.zeros(len(seed_xy), int)
        else:
            if view == "front":
                X = meta["x_min_m"] + (xs + 0.5) / s
                Z = z[ys, xs]
            else:
                X = meta["x_max_m"] - (xs + 0.5) / s
                Z = -z[ys, xs]
            Y = meta["y_max_m"] - (ys + 0.5) / s
            group_px = labels[tree.query(np.c_[X, Y, Z])[1]]
            sy_i = np.clip(seed_xy[:, 1].round().astype(int), 0, z.shape[0] - 1)
            sx_i = np.clip(seed_xy[:, 0].round().astype(int), 0, z.shape[1] - 1)
            lut = np.full(z.shape, -1)
            lut[ys, xs] = group_px
            group_seed = lut[sy_i, sx_i]
            missing = group_seed < 0
            if missing.any():  # a seed just off the silhouette: take the nearest body pixel's group
                near = cKDTree(np.c_[xs, ys]).query(seed_xy[missing])[1]
                group_seed[missing] = group_px[near]

        owner = np.full(len(xs), -1)
        for g in np.unique(group_px):
            px = group_px == g
            cand = group_seed == g
            if not cand.any():
                cand = np.ones(len(seed_xy), bool)
            d, k = cKDTree(seed_xy[cand]).query(np.c_[xs[px], ys[px]])
            owner[px] = seed_idx[cand][k]

        label_img = np.full(z.shape, -1)
        label_img[ys, xs] = owner
        for i in sorted(set(seed_idx.tolist())):
            sd = seeds[i]
            regions.append({"id": sd["id"], "label": sd["label"], "group": sd["group"], "view": view,
                            "shape": trace(label_img == i)})
        # Preview: each region a flat colour.
        rng = np.random.default_rng(3)
        pal = rng.integers(90, 235, size=(len(seeds), 3))
        prev = np.full(z.shape + (3,), 246)
        prev[ys, xs] = pal[owner]
        Image.fromarray(prev.astype(np.uint8)).save(r / f"regions-{view}.png")
        print(view, len(set(seed_idx.tolist())), "regions")

    (repo / "src" / "body" / "regions.json").write_text(json.dumps(regions, indent=1))
    print(len(regions), "regions written")


if __name__ == "__main__":
    main(*sys.argv[1:4])

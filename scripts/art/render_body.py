"""Render the Pain Map body art from the ecorche-body anatomy model.

Input:  male_anatomy_mobile.glb and muscles.json from the ecorche-body npm package
        (models CC BY-SA 4.0: MakeHuman body (CC0), Z-Anatomy / BodyParts3D muscle map).
Output: front/back illustration images plus per-pixel muscle id maps, used to trace
        muscle outlines for highlighting.

Usage:  python3 scripts/art/render_body.py <models-dir> <out-dir>

Only reads the model as data (glTF binary); no package code is run.
"""

import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

H_PX = 2400  # output height in pixels; width follows the figure
MARGIN = 0.03  # metres of padding around the figure
ARM_DROP_DEG = 36  # how far to lower each arm from the model's A-pose
LEG_IN_DEG = 5  # how far to bring each leg in towards the midline


def load_glb(path):
    data = Path(path).read_bytes()
    json_len = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + json_len])
    bin_start = 20 + json_len + 8
    blob = data[bin_start:]

    def accessor(i):
        acc = gltf["accessors"][i]
        view = gltf["bufferViews"][acc["bufferView"]]
        dtype = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[
            acc["componentType"]
        ]
        width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[acc["type"]]
        offset = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        arr = np.frombuffer(blob, dtype=dtype, count=acc["count"] * width, offset=offset)
        return arr.reshape(acc["count"], width) if width > 1 else arr

    return gltf, accessor


def quat_to_mat(q):
    x, y, z, w = q
    return np.array(
        [
            [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
        ]
    )


def node_matrix(node):
    m = np.eye(4)
    s = np.diag(node.get("scale", [1, 1, 1]) + [1])
    r = np.eye(4)
    r[:3, :3] = quat_to_mat(node.get("rotation", [0, 0, 0, 1]))
    t = np.eye(4)
    t[:3, 3] = node.get("translation", [0, 0, 0])
    return t @ r @ s @ m


def global_matrices(gltf):
    nodes = gltf["nodes"]
    out = {}

    def walk(i, parent):
        out[i] = parent @ node_matrix(nodes[i])
        for c in nodes[i].get("children", []):
            walk(c, out[i])

    for root in gltf["scenes"][0]["nodes"]:
        walk(root, np.eye(4))
    return out


def subtree(gltf, i):
    ids = [i]
    for c in gltf["nodes"][i].get("children", []):
        ids += subtree(gltf, c)
    return ids


def rot_about(point, axis, deg):
    a = math.radians(deg)
    axis = np.asarray(axis, float) / np.linalg.norm(axis)
    x, y, z = axis
    c, s = math.cos(a), math.sin(a)
    r = np.array(
        [
            [c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
            [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
            [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)],
        ]
    )
    m = np.eye(4)
    m[:3, :3] = r
    m[:3, 3] = point - r @ point
    return m


def posed_vertices(gltf, accessor):
    prim = gltf["meshes"][0]["primitives"][0]
    pos = accessor(prim["attributes"]["POSITION"]).astype(np.float64)
    nrm = accessor(prim["attributes"]["NORMAL"]).astype(np.float64)
    joints = accessor(prim["attributes"]["JOINTS_0"]).astype(int)
    weights = accessor(prim["attributes"]["WEIGHTS_0"]).astype(np.float64)
    skin = gltf["skins"][0]
    joint_nodes = skin["joints"]
    g = global_matrices(gltf)
    names = {n.get("name"): i for i, n in enumerate(gltf["nodes"])}

    deform = [np.eye(4) for _ in joint_nodes]
    for side in ("R", "L"):
        arm = names[f"UpperArm_{side}"]
        pivot = g[arm][:3, 3]
        # Lower the arm towards the body: rotate about the front-back axis (Z).
        sign = -1 if pivot[0] > 0 else 1
        m = rot_about(pivot, [0, 0, 1], sign * ARM_DROP_DEG)
        for n in subtree(gltf, arm):
            deform[joint_nodes.index(n)] = m
        thigh = names[f"Thigh_{side}"]
        hip = g[thigh][:3, 3]
        sign = -1 if hip[0] > 0 else 1
        m = rot_about(hip, [0, 0, 1], sign * LEG_IN_DEG)
        for n in subtree(gltf, thigh):
            deform[joint_nodes.index(n)] = m

    deform = np.stack(deform)  # (J, 4, 4)
    hom = np.c_[pos, np.ones(len(pos))]
    out = np.zeros_like(pos)
    out_n = np.zeros_like(nrm)
    for k in range(4):
        mats = deform[joints[:, k]]  # (V, 4, 4)
        w = weights[:, k : k + 1]
        out += w * np.einsum("vij,vj->vi", mats, hom)[:, :3]
        out_n += w * np.einsum("vij,vj->vi", mats[:, :3, :3], nrm)
    out_n /= np.linalg.norm(out_n, axis=1, keepdims=True) + 1e-9
    return out, out_n


def rasterise(verts2d, depth, normals, tris, muscle_of_tri, width, height):
    zbuf = np.full((height, width), -np.inf)
    nbuf = np.zeros((height, width, 3))
    mbuf = np.zeros((height, width), dtype=np.int32)
    v = verts2d
    for t, (a, b, c) in enumerate(tris):
        pa, pb, pc = v[a], v[b], v[c]
        x0 = max(int(math.floor(min(pa[0], pb[0], pc[0]))), 0)
        x1 = min(int(math.ceil(max(pa[0], pb[0], pc[0]))), width - 1)
        y0 = max(int(math.floor(min(pa[1], pb[1], pc[1]))), 0)
        y1 = min(int(math.ceil(max(pa[1], pb[1], pc[1]))), height - 1)
        if x1 < x0 or y1 < y0:
            continue
        den = (pb[1] - pc[1]) * (pa[0] - pc[0]) + (pc[0] - pb[0]) * (pa[1] - pc[1])
        if abs(den) < 1e-12:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        w0 = ((pb[1] - pc[1]) * (xs - pc[0]) + (pc[0] - pb[0]) * (ys - pc[1])) / den
        w1 = ((pc[1] - pa[1]) * (xs - pc[0]) + (pa[0] - pc[0]) * (ys - pc[1])) / den
        w2 = 1 - w0 - w1
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not inside.any():
            continue
        z = w0 * depth[a] + w1 * depth[b] + w2 * depth[c]
        sub = zbuf[y0 : y1 + 1, x0 : x1 + 1]
        win = inside & (z > sub)
        if not win.any():
            continue
        sub[win] = z[win]
        n = w0[..., None] * normals[a] + w1[..., None] * normals[b] + w2[..., None] * normals[c]
        nbuf[y0 : y1 + 1, x0 : x1 + 1][win] = n[win]
        mbuf[y0 : y1 + 1, x0 : x1 + 1][win] = muscle_of_tri[t]
    return zbuf, nbuf, mbuf


def main(models_dir, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    gltf, accessor = load_glb(Path(models_dir) / "male_anatomy_mobile.glb")
    prim = gltf["meshes"][0]["primitives"][0]
    tris = accessor(prim["indices"]).astype(int).reshape(-1, 3)
    muscle = accessor(prim["attributes"]["_MUSCLE"])
    muscle = np.rint(np.asarray(muscle, dtype=np.float64)).astype(int).reshape(-1)
    pos, nrm = posed_vertices(gltf, accessor)

    # Triangle muscle id: the most common id among its three vertices.
    tm = muscle[tris]
    muscle_of_tri = np.where(tm[:, 1] == tm[:, 2], tm[:, 1], tm[:, 0])

    lo = pos.min(axis=0) - MARGIN
    hi = pos.max(axis=0) + MARGIN
    scale = H_PX / (hi[1] - lo[1])
    width = int(math.ceil((hi[0] - lo[0]) * scale))
    meta = {"height": H_PX, "width": width, "scale_px_per_m": scale, "x_min_m": lo[0], "y_max_m": hi[1]}

    for view in ("front", "back"):
        # Front: camera on +Z looking at the face. Back: camera on -Z, so x is mirrored.
        sx = 1 if view == "front" else -1
        x = (pos[:, 0] * sx - (lo[0] if sx == 1 else -hi[0])) * scale
        y = (hi[1] - pos[:, 1]) * scale
        depth = pos[:, 2] * sx
        normals = nrm * np.array([sx, 1, sx])
        zbuf, nbuf, mbuf = rasterise(np.c_[x, y], depth, normals, tris, muscle_of_tri, width, H_PX)
        mask = np.isfinite(zbuf)
        np.savez_compressed(out / f"{view}-buffers.npz", z=np.where(mask, zbuf, np.nan), n=nbuf.astype(np.float32), m=mbuf)
        print(view, "rendered", mask.sum(), "px")
    (out / "meta.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

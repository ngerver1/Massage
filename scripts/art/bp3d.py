"""Load BodyParts3D meshes from the @dagno/anatomy-model package (CC BY 4.0).

BodyParts3D, (c) The Database Center for Life Science, licensed under CC BY 4.0.
Reads the package's atlas.json and gzipped binary chunks as data; no package code runs.
Layout per part: float32 xyz positions, int16 normals (padded), uint32 triangle indices.
"""

import gzip
import json
from pathlib import Path

import numpy as np


class Atlas:
    def __init__(self, model_dir):
        self.dir = Path(model_dir)
        self.meta = json.loads((self.dir / "atlas.json").read_text())
        self.parts = {p["id"]: p for p in self.meta["parts"]}
        self._chunks = {}

    def chunk(self, i):
        if i not in self._chunks:
            self._chunks[i] = gzip.open(self.dir / self.meta["chunks"][i]["gzip"]).read()
        return self._chunks[i]

    def find(self, text, system=None):
        text = text.lower()
        return [p for p in self.meta["parts"] if text in p["name"].lower() and (system is None or p["system"] == system)]

    def mesh(self, part_id):
        p = self.parts[part_id]
        raw = self.chunk(p["chunk"])
        pos = np.frombuffer(raw, np.float32, p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(np.float64)
        idx = np.frombuffer(raw, np.uint32, p["indexCount"], p["indices"]).reshape(-1, 3).astype(np.int64)
        return pos, idx


def vertex_normals(pos, tris):
    n = np.zeros_like(pos)
    fn = np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]])
    for k in range(3):
        np.add.at(n, tris[:, k], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

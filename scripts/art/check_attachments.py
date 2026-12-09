"""Verify each muscle mesh reaches the bones it attaches to (within TOL metres).

Usage: python3 scripts/art/check_attachments.py <dagno-model-dir>
Attachment bones are the standard origins and insertions; checked on the right side.
"""
import json, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from bp3d import Atlas

TOL = 0.012
ATTACH = {
    "upper-trapezius": ["occipital", "right clavicle"],
    "sternocleidomastoid": ["right temporal bone", "sternum|manubrium", "right clavicle"],
    "suboccipitals": ["occipital", "atlas|first cervical", "axis|second cervical"],
    "splenius-cervicis": ["thoracic vertebra", "atlas|first cervical|axis|second cervical|third cervical"],
    "levator-scapulae": ["atlas|first cervical|axis|second cervical", "right scapula"],
    "scalenes": ["cervical vertebra", "right first rib|right second rib"],
    "rhomboids": ["thoracic vertebra|seventh cervical", "right scapula"],
    "thoracic-erector-spinae": ["thoracic vertebra", "rib"],
    "lumbar-erector-spinae": ["sacrum|right hip bone", "lumbar vertebra|rib"],
    "infraspinatus": ["right scapula", "right humerus"],
    "pectoralis-major": ["right clavicle", "sternum", "right humerus"],
    "anterior-deltoid": ["right clavicle", "right humerus"],
    "mobile-wad": ["right humerus", "right radius|second metacarpal|third metacarpal"],
    "extensor-digitorum": ["right humerus"],
    "supinator": ["right ulna|right humerus", "right radius"],
    "gluteus-maximus": ["right hip bone|sacrum|coccyx", "right femur"],
    "gluteus-medius": ["right hip bone", "right femur"],
    "gluteus-minimus": ["right hip bone", "right femur"],
    "piriformis": ["sacrum", "right femur"],
    "iliopsoas": ["lumbar vertebra|twelfth thoracic", "right hip bone", "right femur"],
    "tensor-fasciae-latae": ["right hip bone"],
    "vastus-lateralis": ["right femur"],
    "rectus-femoris": ["right hip bone", "right patella"],
    "vastus-medialis": ["right femur", "right patella"],
    "adductor-longus": ["right hip bone|pubi", "right femur"],
    "soleus": ["right tibia", "right fibula"],
    "abductor-hallucis": ["right calcaneus", "big toe|first metatarsal|hallux"],
    "quadratus-plantae": ["right calcaneus"],
}

def main(model_dir):
    a = Atlas(model_dir)
    spec = json.loads((Path(__file__).parent / "muscle_parts.json").read_text())
    bones = [p for p in a.meta["parts"] if p["system"] == "skeletal" and "levator" not in p["name"].lower() and "tract" not in p["name"].lower() and "ligament" not in p["name"].lower()]
    cache = {}
    def pts(pid):
        if pid not in cache:
            cache[pid] = a.mesh(pid)[0]
        return cache[pid]
    failures = 0
    for mid, targets in ATTACH.items():
        right = [pid for pid in spec[mid]["parts"] if not pid.endswith("M")]
        mp = np.vstack([pts(pid) for pid in right])
        lo, hi = mp.min(0) - TOL, mp.max(0) + TOL
        line = []
        for t in targets:
            alts = t.split("|")
            cand = [p for p in bones if any(x in p["name"].lower() for x in alts) and not ("left" in p["name"].lower() and "right" in t)]
            best, best_name = 9.0, None
            for b in cand:
                bp = pts(b["id"])
                bp = bp[((bp > lo) & (bp < hi)).all(1)]
                if len(bp) == 0:
                    continue
                sample = mp[:: max(1, len(mp) // 4000)]
                d = np.sqrt(((sample[:, None, :] - bp[None, :: max(1, len(bp) // 2000), :]) ** 2).sum(-1)).min()
                if d < best:
                    best, best_name = d, b["name"]
            ok = best <= TOL
            failures += not ok
            line.append(f"{'OK ' if ok else 'FAIL'} {t.split('|')[0]} ({best*1000:.0f} mm, {best_name})")
        print(f"{mid:24s} " + " | ".join(line))
    print("failures:", failures)

if __name__ == "__main__":
    main(sys.argv[1])

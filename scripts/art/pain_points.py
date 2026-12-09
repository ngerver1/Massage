"""Place the region seeds on the body art, anchored to BodyParts3D bone landmarks.

Usage: python3 scripts/art/pain_points.py <dagno-model-dir> <render-dir> <repo-root>
Writes scripts/art/seeds.json (one seed per named region, in image pixels).
regions.py grows each seed into a region (SPEC D18).
Bilateral points are defined on the right side (x < 0) and mirrored.
"""

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from bp3d import Atlas  # noqa: E402


def main(model_dir, render_dir, repo):
    atlas = Atlas(model_dir)
    meta = json.loads((Path(render_dir) / "meta.json").read_text())
    cache = {}

    def B(name):
        if name not in cache:
            part = [p for p in atlas.find(name) if p["system"] == "skeletal" and p["name"].lower() == name.lower()]
            if not part:
                part = [p for p in atlas.find(name) if p["system"] == "skeletal"]
            cache[name] = atlas.mesh(part[0]["id"])[0]
        return cache[name]

    def ext(name, axis, sign, where=None):
        v = B(name)
        if where is not None:
            v = v[where(v)]
        return v[np.argmax(v[:, axis] * sign)]

    def mid(*pts):
        return np.mean(pts, axis=0)

    def off(p, dx=0.0, dy=0.0, dz=0.0):
        return np.asarray(p, float) + [dx, dy, dz]

    skin = atlas.mesh(atlas.find("skin", "integumentary")[0]["id"])[0]

    # ---- landmarks (right side) ----
    hum = "right humerus"
    lat_epicondyle = ext(hum, 0, -1, lambda v: v[:, 1] < B(hum)[:, 1].min() + 0.05)
    med_epicondyle = ext(hum, 0, +1, lambda v: v[:, 1] < B(hum)[:, 1].min() + 0.05)
    acromion = ext("right scapula", 0, -1, lambda v: v[:, 1] > B("right scapula")[:, 1].max() - 0.03)
    scap = B("right scapula")
    sup_angle = ext("right scapula", 1, +1, lambda v: v[:, 0] > v[:, 0].mean())
    inf_angle = ext("right scapula", 1, -1)
    scap_spine_y = acromion[1] - 0.01
    clav_mid = B("right clavicle").mean(axis=0)
    occiput_low = ext("occipital bone", 1, -1)
    c7 = B("seventh cervical vertebra").mean(axis=0)
    t7 = B("seventh thoracic vertebra").mean(axis=0)
    l3 = B("third lumbar vertebra").mean(axis=0)
    sacrum = B("sacrum").mean(axis=0)
    hip = B("right hip bone")
    crest_top = ext("right hip bone", 1, +1)
    asis = ext("right hip bone", 2, +1, lambda v: v[:, 1] > crest_top[1] - 0.06)
    ischial = ext("right hip bone", 1, -1, lambda v: v[:, 2] < -0.02)
    pubic = ext("right hip bone", 2, +1, lambda v: v[:, 1] < asis[1] - 0.06)
    fem = B("right femur")
    gtroch = ext("right femur", 0, -1, lambda v: v[:, 1] > fem[:, 1].max() - 0.1)
    fem_mid = fem.mean(axis=0)
    patella = B("right patella").mean(axis=0)
    tib = B("right tibia")
    tib_top = ext("right tibia", 1, +1)
    fem_low = fem[fem[:, 1] < fem[:, 1].min() + 0.06]
    lat_condyle = fem_low[np.argmin(fem_low[:, 0])]  # outermost point of the lower femur (right side)
    med_malleolus = ext("right tibia", 1, -1)
    lat_malleolus = ext("right fibula", 1, -1)
    calc = B("right calcaneus")
    heel_back = ext("right calcaneus", 2, -1)
    heel_bottom = ext("right calcaneus", 1, -1)
    met1_head = ext("right first metatarsal bone", 2, +1)
    navicular = B("right navicular bone of foot").mean(axis=0) if atlas.find("right navicular") else mid(calc.mean(0), met1_head)
    radius = B("right radius")
    ulna = B("right ulna")
    forearm_mid = mid(radius.mean(axis=0), ulna.mean(axis=0))
    wrist = mid(ext("right radius", 1, -1), ext("right ulna", 1, -1))
    sternum = B("body of sternum").mean(axis=0)
    frontal = B("frontal bone")
    temporal = B("right temporal bone")
    mandible_angle = ext("mandible", 0, -1, lambda v: v[:, 1] < B("mandible")[:, 1].min() + 0.03)
    rib12 = B("right twelfth rib").mean(axis=0)

    # ---- points: id, label, group, view, 3D position (right side), bilateral ----
    P = [
        # Head and neck
        ("forehead", "Forehead", "Head and neck", "front", off(ext("frontal bone", 2, +1), dy=0.03), False),
        ("temple", "Temple", "Head and neck", "front", off(ext("right temporal bone", 0, -1, lambda v: v[:, 1] > 1.6), dy=0.02), True),
        ("jaw", "Jaw angle", "Head and neck", "front", mandible_angle, True),
        ("side-neck", "Side of neck", "Head and neck", "front", off(mid(mandible_angle, clav_mid), dx=0.012, dy=0.02), True),
        ("back-head", "Back of head", "Head and neck", "back", off(occiput_low, dy=0.05), False),
        ("skull-base", "Base of skull", "Head and neck", "back", off(occiput_low, dx=-0.03, dy=-0.005), True),
        ("back-neck", "Back of neck", "Head and neck", "back", off(mid(occiput_low, c7), dx=-0.02), True),
        # Shoulder and upper back
        ("top-shoulder", "Top of shoulder", "Shoulder and upper back", "back", off(mid(c7, acromion), dy=0.005), True),
        ("front-shoulder", "Front of shoulder", "Shoulder and upper back", "front", off(acromion, dx=0.02, dy=-0.04), True),
        ("side-shoulder", "Side of shoulder", "Shoulder and upper back", "front", off(acromion, dx=-0.025, dy=-0.06), True),
        ("back-shoulder", "Back of shoulder", "Shoulder and upper back", "back", off(acromion, dx=0.01, dy=-0.05), True),
        ("shoulder-blade-top", "Top corner of shoulder blade", "Shoulder and upper back", "back", sup_angle, True),
        ("between-blades", "Between the shoulder blades", "Shoulder and upper back", "back", off(mid(sup_angle, inf_angle), dx=0.035), True),
        ("over-blade", "Over the shoulder blade", "Shoulder and upper back", "back", off(mid(acromion, inf_angle), dx=-0.025, dy=0.01), True),
        ("collarbone", "Below the collarbone", "Shoulder and upper back", "front", off(clav_mid, dy=-0.03), True),
        # Chest and abdomen
        ("chest", "Chest", "Chest and abdomen", "front", off(sternum, dx=-0.07, dy=0.02), True),
        ("breastbone", "Breastbone", "Chest and abdomen", "front", sternum, False),
        ("side-ribs", "Side of ribs", "Chest and abdomen", "front", off(sternum, dx=-0.13, dy=-0.08), True),
        ("lower-abdomen", "Lower abdomen", "Chest and abdomen", "front", off(mid(asis, pubic), dx=0.04, dy=0.04), True),
        # Mid and lower back
        ("mid-back", "Mid back beside spine", "Lower back", "back", off(t7, dx=-0.035, dy=-0.04), True),
        ("lower-back-spine", "Lower back beside spine", "Lower back", "back", off(l3, dx=-0.035), True),
        ("flank", "Side of lower back", "Lower back", "back", off(rib12, dx=-0.05, dy=-0.06), True),
        ("pelvic-rim", "Top of the pelvis", "Lower back", "back", off(crest_top, dy=0.005), True),
        ("sacrum", "Sacrum", "Lower back", "back", off(sacrum, dy=0.01), False),
        ("si-joint", "Beside the sacrum", "Lower back", "back", off(sacrum, dx=-0.045, dy=0.02), True),
        # Hip and buttock
        ("upper-buttock", "Upper outer buttock", "Hip and buttock", "back", off(crest_top, dx=-0.02, dy=-0.06), True),
        ("mid-buttock", "Centre of buttock", "Hip and buttock", "back", off(mid(sacrum, gtroch), dy=-0.01), True),
        ("sit-bone", "Sit bone", "Hip and buttock", "back", off(ischial, dy=0.01), True),
        ("outer-hip", "Outer hip", "Hip and buttock", "back", gtroch, True),
        ("front-hip", "Front of hip", "Hip and buttock", "front", off(asis, dx=0.01, dy=-0.04), True),
        ("groin", "Groin", "Hip and buttock", "front", off(pubic, dx=-0.04, dy=-0.03), True),
        # Arm
        ("front-upper-arm", "Front of upper arm", "Arm", "front", off(B(hum).mean(axis=0), dy=-0.02), True),
        ("back-upper-arm", "Back of upper arm", "Arm", "back", off(B(hum).mean(axis=0), dy=-0.02), True),
        ("outer-elbow", "Outer elbow", "Arm", "back", lat_epicondyle, True),
        ("inner-elbow", "Inner elbow", "Arm", "front", med_epicondyle, True),
        ("back-forearm", "Back of forearm", "Arm", "back", off(mid(lat_epicondyle, forearm_mid), dx=-0.005), True),
        ("front-forearm", "Front of forearm", "Arm", "front", forearm_mid, True),
        ("wrist", "Wrist", "Arm", "back", wrist, True),
        # Thigh and knee
        ("front-thigh", "Front of thigh", "Thigh and knee", "front", off(fem_mid, dz=0.05), True),
        ("above-kneecap", "Above the kneecap", "Thigh and knee", "front", off(patella, dy=0.07), True),
        ("inner-thigh", "Inner thigh", "Thigh and knee", "front", off(fem_mid, dx=0.06, dy=0.06), True),
        ("outer-thigh", "Outer thigh", "Thigh and knee", "back", off(fem_mid, dx=-0.045, dy=0.03), True),
        ("back-thigh", "Back of thigh", "Thigh and knee", "back", off(fem_mid, dx=0.01), True),
        ("outer-knee", "Outer knee", "Thigh and knee", "front", off(lat_condyle, dx=0.005, dy=-0.01), True),
        ("kneecap", "Kneecap", "Thigh and knee", "front", patella, True),
        ("inner-knee", "Inner knee", "Thigh and knee", "front", off(tib_top, dx=0.035, dy=0.0), True),
        ("back-knee", "Back of knee", "Thigh and knee", "back", off(tib_top, dy=0.02), True),
        # Lower leg and foot
        ("shin", "Shin", "Lower leg and foot", "front", off(mid(tib_top, med_malleolus), dx=-0.01), True),
        ("upper-calf", "Upper calf", "Lower leg and foot", "back", off(tib_top, dy=-0.1), True),
        ("lower-calf", "Lower calf", "Lower leg and foot", "back", off(mid(tib_top, med_malleolus), dy=-0.05), True),
        ("achilles", "Achilles", "Lower leg and foot", "back", off(heel_back, dy=0.06), True),
        ("heel-back", "Back of heel", "Lower leg and foot", "back", off(heel_back, dy=0.015), True),
        ("heel-pad", "Bottom of heel", "Lower leg and foot", "sole", heel_bottom, True),
        ("arch", "Arch", "Lower leg and foot", "sole", off(mid(heel_bottom, met1_head), dx=0.012), True),
        ("ball-of-foot", "Ball of foot", "Lower leg and foot", "sole", met1_head, True),
    ]

    s = meta["scale_px_per_m"]

    def project(p, view):
        if view == "sole":
            sm = meta["sole"]
            foot = skin[skin[:, 1] < 0.12]
            lo = foot.min(axis=0) - 0.01
            hi = foot.max(axis=0) + 0.01
            sc = sm["height"] / (hi[2] - lo[2])
            return [(p[0] - lo[0]) * sc, (hi[2] - p[2]) * sc]
        x = (p[0] - meta["x_min_m"]) * s if view == "front" else (meta["x_max_m"] - p[0]) * s
        return [x, (meta["y_max_m"] - p[1]) * s]

    out = []
    for pid, label, group, view, pos, bilateral in P:
        spots = [project(pos, view)]
        if bilateral:
            spots.append(project(pos * np.array([-1, 1, 1]), view))
        out.append({"id": pid, "label": label, "group": group, "view": view, "spots": [[round(a, 1) for a in sp] for sp in spots]})
    Path(repo, "scripts", "art", "seeds.json").write_text(json.dumps(out, indent=1))
    print(len(out), "points")


if __name__ == "__main__":
    main(*sys.argv[1:4])

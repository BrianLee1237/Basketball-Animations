"""CMU BVH -> Swysh court targets.

Directions come from the capture, lengths from the target rig. A global
scale would hand the athlete CMU's proportions, whose torso is short
against its legs; rebuilding each limb along the captured direction at the
athlete's own segment length keeps the performance and the body.
"""
import os, sys, json, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preview_bvh import parse, fk

UPPER_ARM, FORE_ARM, SHOULDER_UP, SHOULDER_HALF = 31.0, 31.0, 53.0, 20.0
HIP_STAND = 93.0
FLOOR = 8.0

# CMU's forward is the opposite of the rig's, so the retarget came out
# facing away from camera with both arms swept behind the back -- which
# reads as a torn deltoid rather than as a turn. A 180-degree yaw about Y
# puts him round the right way; it also moves the anatomical side that
# sits at -x, so the limb indices go back to right-first.
def yaw180(v):
    return np.array([-v[0], v[1], -v[2]])

def unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else np.array([0.0, 1.0, 0.0])

def main():
    src, out = sys.argv[1], sys.argv[2]
    every = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    joints, motion, ftime = parse(src)
    idx = {j[0]: i for i, j in enumerate(joints)}
    frames = list(range(0, len(motion), every))
    P = [fk(joints, motion[f]) for f in frames]

    # Scale from the capture's own standing hip height.
    hipsY = np.array([p[idx["Hips"]][1] for p in P])
    footY = min(min(p[idx["LeftFoot"]][1], p[idx["RightFoot"]][1]) for p in P)
    scale = HIP_STAND / max(np.percentile(hipsY, 95) - footY, 1e-6)

    out_frames = []
    for p in P:
        g = lambda n: np.array(p[idx[n]], float)
        hips = g("Hips")
        to_cm = lambda v: (v - hips) * scale
        lsh, rsh = g("LeftArm"), g("RightArm")
        across = unit(lsh - rsh)                      # right -> left
        chest = unit(g("Neck") - g("Hips"))
        facing = unit(np.cross(across, chest))        # forward
        # `face` is the head's UP axis, not a heading. The rig's own drills
        # pass [0, 1, 0.08] -- almost straight up with a touch of forward.
        # Handing it a horizontal forward vector lays the head over ninety
        # degrees and buries it in the chest.
        head_up = unit(g("Head") - g("Neck"))
        hip_cm = np.array([hips[0] * scale, (hips[1] - footY) * scale, hips[2] * scale])
        shoulder = hip_cm + chest * SHOULDER_UP

        wrists, elbows, guides = [], [], []
        # Index 0 is the LEFT side, matching the rig's own drills, which
        # write ankle(-28, ...) first. Mapping 0 to the right crosses every
        # limb, which the uncrossed-feet test catches on 179 frames of 180.
        for side, (sj, ej, hj) in ((-1, ("RightArm", "RightForeArm", "RightHand")),
                                   (1, ("LeftArm", "LeftForeArm", "LeftHand"))):
            s, e, h = g(sj), g(ej), g(hj)
            joint = shoulder + across * (SHOULDER_HALF * side)
            elbow = joint + unit(e - s) * UPPER_ARM
            wrist = elbow + unit(h - e) * FORE_ARM
            elbows.append(elbow.tolist()); wrists.append(wrist.tolist())
            guides.append(unit(np.cross(unit(h - e), unit(e - s))).tolist())

        feet = []
        for fj in ("RightFoot", "LeftFoot"):
            f = g(fj)
            feet.append([f[0] * scale, max(FLOOR, (f[1] - footY) * scale + FLOOR), f[2] * scale])

        # Forward lean of the chest from vertical, which is what the rig
        # means by pitch. Taking it off the facing vector's Y measured
        # something else entirely.
        # Measured against a HORIZONTAL forward taken from the shoulder
        # axis and world up. Using `facing` reads identically zero: it is
        # the cross product of chest, so the two are orthogonal by
        # construction and the dot product can never say anything.
        fwd_h = unit(np.cross(across, np.array([0.0, 1.0, 0.0])))
        lean = float(math.atan2(float(np.dot(chest, fwd_h)), max(float(chest[1]), 1e-6)))
        F = yaw180
        out_frames.append({
            # The shoulder goes back in. The arm targets are rebuilt around
            # THIS shoulder, so letting the rig derive its own from hip and
            # pitch leaves the arms solving against a joint that is not
            # where they were built, and the deltoids tear.
            "hip": F(hip_cm).tolist(), "shoulder": F(shoulder).tolist(),
            "across": F(across).tolist(), "face": F(head_up).tolist(),
            "pitch": round(max(-0.2, min(1.1, lean)), 4),
            "feet": [F(np.array(v)).tolist() for v in feet],
            "wrists": [F(np.array(v)).tolist() for v in wrists],
            "elbows": [F(np.array(v)).tolist() for v in elbows],
            "elbowGuides": [F(np.array(v)).tolist() for v in guides],
        })
    # Drop a degenerate lead-in. The first sampled frame of 06_15 has its
    # across axis pointing the opposite way to every frame after it -- a
    # 180-degree flip in one frame, which is a capture artefact and not
    # motion. Trim any leading frame that disagrees with the clip's
    # settled orientation rather than let one bad frame cross every limb.
    ref = np.median(np.array([f["across"] for f in out_frames[len(out_frames)//4:]]), axis=0)
    while len(out_frames) > 1 and float(np.dot(out_frames[0]["across"], ref)) < 0:
        out_frames.pop(0)

    json.dump({
        "source": "CMU Graphics Lab Motion Capture Database, subject 06",
        "via": "https://github.com/Shriinivas/cmubvh",
        "terms": "CMU places no restrictions on the use of the original dataset",
        "clip": src.split("/")[-1].replace(".bvh", ""),
        "fps": round(1 / (ftime * every), 3), "frames": out_frames,
    }, open(out, "w"))
    print(f"  {len(out_frames)} frames at {1/(ftime*every):.1f}fps, scale {scale:.2f} cm/unit -> {out}")

main()

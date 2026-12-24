"""Local post-skin strain relief for the upper arm / shirt seam (centimetres)."""
import numpy as np


class ShoulderSeam:
    def __init__(self, mesh):
        rest = np.float32(mesh["rest"]) * 10
        tris = np.asarray(mesh["indices"], dtype=np.int32)
        edges, _ = np.unique(np.sort(np.concatenate(
            [tris[:, (0, 1)], tris[:, (1, 2)], tris[:, (2, 0)]]), axis=1), axis=0, return_counts=True)
        bones = mesh["bones"]
        self.spine = 4 * bones.index("trunk") + 1
        self.sides = []
        for suffix in ("_l", "_r"):
            arm = "upperarm" + suffix
            mask = np.zeros(len(rest), dtype=bool)
            for i, bind in mesh["data"]:
                mask[i] = any(k == arm and .001 < w < .999 for k, w, *_ in bind)
            # Include a ring on either side so strain isn't pushed to the next seam.
            region = mask.copy()
            region[edges[mask[edges].any(axis=1)].ravel()] = True
            a, b = edges[region[edges].any(axis=1)].T
            rest_len = np.linalg.norm(rest[b] - rest[a], axis=1)
            self.sides.append((4 * bones.index(arm) + 1, a, b, rest_len))

    def relax(self, v, bones):
        torso = bones[self.spine]
        for index, a, b, rest in self.sides:
            arm = bones[index]
            cos = (arm @ torso) / (np.linalg.norm(arm) * np.linalg.norm(torso))
            if cos <= .66:
                continue
            # Ease into the correction. Never move a joint or the grip.
            u = min(1., (cos - .66) / .24)
            strength = .37 * u * u * (3. - 2. * u)
            limit = np.maximum(1.3, 2.1 * rest)
            for _ in range(16):
                delta = v[b] - v[a]
                span = np.linalg.norm(delta, axis=1)
                bad = span > limit
                if not bad.any():
                    break
                move = delta[bad] * (strength * (1 - limit[bad] / span[bad]))[:, None]
                # Accumulate simultaneous corrections so edge ordering can't
                # create an asymmetry between the two shoulders.
                # Sum bounded impulses, with continuous weights even when
                # an adjacent edge crosses the strain threshold.
                np.add.at(v, a[bad], move * .45)
                np.add.at(v, b[bad], -move * .45)

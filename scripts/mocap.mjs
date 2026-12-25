// Captured motion, played back on our athlete.
//
// Directions come from the capture and lengths from this rig, so the
// performance is the mocap subject's and the body is ours. The alternative,
// scaling the capture globally, hands the athlete CMU's proportions, whose
// torso is short against its legs.
//
// Source: CMU Graphics Lab Motion Capture Database, subject 06 (basketball),
// via https://github.com/Shriinivas/cmubvh. CMU places no restrictions on
// the use of the original dataset and the BVH conversion adds none.
import clip from "./motions/cmu-06-15-dribble-shoot.json" with { type: "json" };

export const mocapClips = { mocapDribbleShoot: clip };
export const mocapDurations = Object.fromEntries(
  Object.entries(mocapClips).map(([id, c]) => [id, (c.frames.length - 1) / c.fps]),
);

const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

export function mocapTargets(id, normalizedTime) {
  const c = mocapClips[id];
  const span = c.frames.length - 1;
  // Sampled between frames rather than snapped to the nearest. At 30fps a
  // snap would quantise every joint to the capture's grid, which shows up
  // as a judder the continuity test would and should reject.
  const at = Math.max(0, Math.min(span, normalizedTime * span));
  const i = Math.min(span - 1, Math.floor(at));
  const u = at - i;
  const a = c.frames[i], b = c.frames[i + 1];
  return {
    hip: lerp(a.hip, b.hip, u),
    shoulder: lerp(a.shoulder, b.shoulder, u),
    across: lerp(a.across, b.across, u),
    face: lerp(a.face, b.face, u),
    pitch: a.pitch + (b.pitch - a.pitch) * u,
    feet: [0, 1].map((k) => lerp(a.feet[k], b.feet[k], u)),
    wrists: [0, 1].map((k) => lerp(a.wrists[k], b.wrists[k], u)),
    elbows: [0, 1].map((k) => lerp(a.elbows[k], b.elbows[k], u)),
    elbowGuides: [0, 1].map((k) => lerp(a.elbowGuides[k], b.elbowGuides[k], u)),
    footYaws: [0, 0],
    grips: [[0, -0.3, 0.95], [0, -0.3, 0.95]],
    palmNormals: [[0, -0.9, -0.3], [0, -0.9, -0.3]],
    props: [],
  };
}

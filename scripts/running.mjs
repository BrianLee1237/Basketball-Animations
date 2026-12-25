// Centimetres, +Z towards the basket. The rear camera follows the runner.
// A full stride contains two steps. Keep the shoe fixed in court space
// during stance and bring the heel under the thigh before extending again.
export const strideTime = 0.6;
const tau = Math.PI * 2;
export const cycle = t => t - Math.floor(t);
const lengthen = (p, v, length) => p.map((x, i) => x + v[i] * length / Math.hypot(...v));

// Periodic cubic Hermite interpolation, with tangents in cm per stride.
function swing(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  const j = keys.findIndex(([end]) => end >= t);
  const [a, x, v] = keys[j - 1];
  const [b, y, w] = keys[j];
  const u = (t - a) / (b - a);
  return x + (y - x) * u * u * (3 - 2 * u) + (b - a) * u * (1 - u) * ((1 - u) * v - u * w);
}

// Exported so the court drills share one stride. A drill that runs into a
// shot was building its own from a sine, which slides the foot along the
// floor for the whole stance; this plants it.
export function shoe(t, side, distance) {
  const stance = 0.33;
  const contact = 0.105 * distance;
  const back = contact - stance * distance;
  const z = t <= stance ? contact - t * distance : swing(t, [
    [stance, back, -distance], [0.44, back - 11, 0], [0.71, 0, 310],
    [0.89, contact + 9, 0], [1, contact, -distance],
  ]);
  const y = t <= 0.22 ? 8 : swing(t, [
    [0.22, 8, 0], [stance, 18, 156], [0.51, 49, 0], [0.75, 26, -117], [0.96, 8.7, -32], [1, 8, 0],
  ]);
  const heel = swing(t, [
    [0, 0, 0], [0.21, 0, 0], [0.42, 1.23, 2], [0.55, 1.29, -1],
    [0.86, 0.04, -1.4], [0.95, -0.045, 0], [1, 0, 0],
  ]);
  // Keep the loaded shoe on its lane. Widen only in recovery.
  const width = t <= stance ? 7 : swing(t, [[stance, 7, 0], [0.57, 10, 0], [1, 7, 0]]);
  return { foot: [side * width, y, z], heel };
}

export function runTargets(phase) {
  const a = tau * phase;
  const weight = Math.cos(a - 0.96);
  const loading = Math.cos(2 * a - 1.85);
  const hip = [-2.1 * weight, 86 - 1.6 * loading, 0];
  const yaw = 0.145 * Math.cos(a - 0.40);
  const roll = 0.039 * Math.sin(a - 0.32);
  const across = [Math.cos(yaw) * Math.cos(roll), Math.sin(roll), -Math.sin(yaw) * Math.cos(roll)];
  const shoulder = lengthen(hip, [0.025 * Math.sin(a), 1, 0.32 + 0.012 * Math.cos(2 * a - 2.4)], 53);
  const sides = [-1, 1];
  const shoes = sides.map(s => shoe(cycle(phase + (s > 0 ? 0.5 : 0)), s, 330 * strideTime));
  const pelvis = sides.map(s => [hip[0] + s * 9, hip[1] + s * 0.95 * weight, -s * 3.4 * Math.cos(a + 0.18)]);
  const elbows = [], wrists = [], grips = [], palmNormals = [];
  for (const s of sides) {
    const joint = shoulder.map((x, i) => x + s * 20 * across[i]);
    const drive = s * Math.cos(a - 0.28);
    const upper = 0.77 * drive - 0.42;
    const elbow = lengthen(joint, [s * 0.085, -Math.cos(upper), Math.sin(upper)], 31);
    const fore = upper + 1.61 + 0.19 * drive + 0.12 * s * Math.sin(a - 0.28);
    const direction = [-s * (0.21 + 0.18 * drive), -Math.cos(fore), Math.sin(fore)];
    elbows.push(elbow);
    wrists.push(lengthen(elbow, direction, 31));
    // The hand lags the elbow on reversal. Keep the thumb up
    // through the swing.
    const hand = fore - 0.035 + 0.058 * s * Math.sin(a - 0.48);
    const inward = 0.21 + 0.18 * drive;
    grips.push([-s * inward, -Math.cos(hand), Math.sin(hand)]);
    palmNormals.push([-s, -0.24 * Math.sin(hand), -0.24 * Math.cos(hand)]);
  }
  return {
    hip, shoulder, across, pelvis, pitch: 0.30, face: [0, 1, 0.08],
    feet: shoes.map(p => p.foot), heels: shoes.map(p => p.heel),
    footYaws: sides.map(s => s * 0.07), wrists, elbows, grips,
    palmNormals, closedHands: true,
    elbowGuides: sides.map(s => [s * 0.2, -1, -1]), props: [],
  };
}

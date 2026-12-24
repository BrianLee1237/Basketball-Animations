// Offline foot placement. The authored foot point is the ankle, not the sole.
// Local X = across the shoe, Y = normal out of the sole towards the leg,
// Z = heel to toe. All shell dimensions and support distances are in cm.
const { sin, cos, hypot, atan2 } = Math;
const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, k) => a.map((v) => v * k);
const unit = (a) => scale(a, 1 / (hypot(...a) || 1));
const turn = (a, b, t) => a.map((v, i) => v * cos(t) + b[i] * sin(t));
const smooth = (lo, hi, v) => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
export const shells = [
  // Vertical and longitudinal offsets, radii, material.
  [-5.9, 5, 5.8, 2, 12.95, 8],
  [-4.65, 5, 5.95, 2.04, 13.05, 3],
  [-2.7, 5.4, 5.66, 3.65, 12.56, 9],
  [-0.3, 1, 5.55, 5, 8.3, 3],
  [1.7, -1.65, 5.5, 4.36, 5.65, 6],
];
export function soleHeight({ x, y, z }) {
  return Math.max(
    ...shells.map(([j, k, w, b, d]) => hypot(w * x[1], b * y[1], d * z[1]) - j * y[1] - k * z[1]),
  );
}
export function shoeFrame(p, l) {
  const { foot, heel = 0, roll = 0 } = l;
  if (l.yaw !== undefined) {
    const toe = [sin(l.yaw), 0, cos(l.yaw)];
    const x = [cos(l.yaw), 0, -sin(l.yaw)];
    const y = turn([0, 1, 0], toe, heel);
    const z = unit(cross(x, y));
    const frame = { x, y, z, center: [...foot] };
    frame.center[1] = Math.max(foot[1], soleHeight(frame) + 0.04);
    return frame;
  }
  if (l.courtPitch !== undefined) {
    const a = l.courtPitch;
    return { x: [1, 0, 0], y: [0, cos(a), sin(a)], z: [0, -sin(a), cos(a)], center: [...foot] };
  }
  if (l.flat) {
    const frame = {
      x: [cos(roll), 0, -sin(roll)],
      y: [0, 1, 0],
      z: [sin(roll), 0, cos(roll)],
      center: [...foot],
    };
    frame.center[1] = Math.max(foot[1], soleHeight(frame) + 0.04);
    return frame;
  }
  const up = unit(sub(l.knee, foot)),
    across = unit(p.footAcross || p.across);
  const front = unit(cross(across, up)),
    side = unit(cross(up, front));
  // Respect authored poses only in the correct half-space. At extension a
  // knee cross-product loses its sign; use the pelvis as a stable roll pole.
  const target = p.lane
    ? [p.lane[0] * sin(heel), cos(heel), p.lane[2] * sin(heel)]
    : [0, cos(heel), sin(heel)];
  const match = dot(target, up);
  let bend = atan2(dot(front, target), match) * smooth(0, 0.68, match);
  bend *= 1 - smooth(0.25, 0.8, Math.abs(across[1]));
  // In prone and kneeling poses an untucked instep trails behind the knee.
  if (heel === 0 || (heel < 0 && up[2] > 0)) {
    const follow = smooth(11, 34, foot[1]) * smooth(0.1, 0.65, up[2]);
    bend = bend * (1 - follow) + 0.1 * follow;
  }
  const trail =
    smooth(0.35, 0.86, up[2]) *
    Math.max(smooth(0.05, 0.66, -heel), (1 - smooth(6, 11, l.knee[1])) * (1 - smooth(0.01, 0.4, heel))) *
    (1 - smooth(0.25, 0.8, Math.abs(across[1])));
  const tuck = 1 - smooth(11, 31, foot[1]);
  bend = bend * (1 - trail) + trail * (0.18 + 0.8 * tuck);
  bend = Math.max(-0.72, Math.min(0.99, bend));
  if (p.stride && up[2] > 0)
    bend = -Math.min(0.64, Math.max(0, atan2(up[2], up[1]))) * (1 - smooth(8, 59, foot[1]));
  const y = turn(up, front, bend),
    aim = unit(cross(side, y));
  const z = turn(aim, side, roll),
    x = unit(cross(y, z));
  const frame = { x, y, z, center: [...foot] };
  // A planted sole follows the court, not the sideways slope of the calf.
  // Fade back into the anatomical ankle frame during toe-off and swing.
  if (!p.articulateAnkle && foot[1] < 19) {
    const contact =
      (1 - smooth(9, 19, foot[1])) *
      (1 - smooth(0.04, 0.7, Math.abs(heel))) *
      (1 - smooth(0.1, 0.46, Math.abs(across[1]))) *
      smooth(0.54, 0.68, up[1]);
    if (contact > 0) {
      const goal = unit(cross(across, [0, 1, 0]));
      const target = turn([0, 1, 0], goal, Math.max(-0.45, Math.min(0.45, heel)));
      const normal = unit(add(scale(y, 1 - contact), scale(target, contact)));
      const lateral = unit(cross(normal, goal));
      const toe = turn(unit(cross(lateral, normal)), lateral, roll);
      const basis = unit(add(scale(z, 1 - contact), scale(toe, contact)));
      frame.x = unit(cross(normal, basis));
      frame.y = normal;
      frame.z = unit(cross(frame.x, normal));
    }
  }
  frame.center[1] = Math.max(foot[1], soleHeight(frame) + 0.04);
  return frame;
}

// The sole, shin and sock must move together. Re-solve the bent knee in
// its original plane when the shoe would otherwise penetrate the mat.
export function fitShoes(p, bend, id) {
  p.articulateAnkle = /^bsc14[2-8]$/.test(id);
  p.stride = id === "butt" || id === "quadwalk";
  for (const l of p.limbs) {
    const guide = sub(l.knee, l.pelvis);
    // Low starts and deep ankle rocks can change the shin angle after a
    // reach correction. Iterate to sub-millimetre contact, not a fixed offset.
    for (let i = 0; i < 48; i++) {
      const { center } = shoeFrame(p, l);
      if (center[1] - l.foot[1] < 0.06) break;
      l.foot = center;
      if (hypot(...sub(l.foot, l.knee)) < 39.3 || hypot(...sub(l.foot, l.knee)) > 45.8)
        l.knee = bend(l.pelvis, center, guide, 44.5);
    }
  }
  return p;
}

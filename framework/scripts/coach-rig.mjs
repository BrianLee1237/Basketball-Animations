import { exercises as strengthRows } from "./strength-motion.mjs";
import { soleHeight } from "./foot-rig.mjs";
// World centimetres. Pose corrections apply to the rendered athlete AND the diagnostic sampler.
const { sin, cos, PI, hypot, sqrt, min, max, acos } = Math;
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, k) => a.map((v) => v * k);
const unit = (a) => mul(a, 1 / (hypot(...a) || 1)),
  clamp = (x) => min(1, max(0, x)),
  ease = (t) => (1 - cos(PI * clamp(t))) / 2;
const Y = [0, 1, 0],
  Z = [0, 0, 1];
const section = (t, a, b) => ease((t - a) / (b - a));
const rep = (t, peak = 0.443) => section(t, 0.025, peak) - section(t, peak + 0.075, 0.976);
const curl = /^(hammer|curl|up.*(?:Hammer|Dumbbell|Alternating|Incline)Curl|bsc258)$/;
function curlPath(p, id, t) {
  const seated = /Seated|Incline|^hammer/.test(id),
    alternate = id.includes("Alternating");
  const hammer = /Hammer|^hammer/.test(id),
    cross = id.includes("CrossBody");
  if (seated) {
    if (id === "hammer") {
      p.hip[1] = 53;
      p.shoulder[1] = 106;
    }
    for (const l of p.limbs) {
      const z = p.hip[2];
      l.pelvis = [l.s * 9, p.hip[1], z];
      l.knee = [l.s * 13, 52, z + 44];
      l.foot = [l.s * 14, 8, z + 46];
      l.shoulderP = add(p.shoulder, [l.s * 20, 0, 0]);
    }
  }
  for (const l of p.limbs) {
    if (!l.load) continue;
    const f = rep(alternate ? (t * 2 + (l.s > 0 ? 1 : 0)) % 2 : t);
    const a = 0.105 + 2.19 * f;
    // A fixed upper arm and a small carrying angle give the inner head of each dumbbell
    // room to pass OUTSIDE the quadriceps. Neutral grips rotate with the forearm.
    const outward = hammer ? 5 : 6.6;
    l.elbow = add(l.shoulderP, [l.s * outward, -sqrt(30.5 ** 2 - outward ** 2 - 1), 1]);
    const dx = cross ? 10 - 31 * f : (hammer ? 9 : 12) - 6 * f;
    const radius = sqrt(31 ** 2 - dx ** 2);
    l.wrist = add(l.elbow, [l.s * dx, -radius * cos(a), radius * sin(a)]);
    l.load = hammer
      ? [0, sin(a), cos(a)]
      : unit([1, ((l.s * dx) / 31) * cos(a), ((-l.s * dx) / 31) * sin(a)]);
  }
  p.yaw = seated ? 0.45 : 0.63;
  return p;
}

const press = /^(pushup|kneepush|slowpush|scap|renegade|up.*PushUp|bsc(174|456|457|458))$/;
function pushPath(p, id, t, bend) {
  const half = /Knee|kneepush/.test(id),
    wall = id === "upWallPushUp",
    elevated = /HandsElevated|Incline/.test(id);
  const scap = id === "scap",
    row = id === "renegade",
    plyo = id === "bsc456",
    dome = id === "bsc458",
    pike = id === "bsc457";
  const one = id.includes("SingleLeg"),
    stagger = id.includes("Stagger"),
    wide = id.includes("Wide");
  const v = row ? (2 * t) % 1 : t;
  const u = plyo
    ? section(t, 0.015, 0.37) -
      section(t, 0.41, 0.59) +
      0.24 * (section(t, 0.76, 0.85) - section(t, 0.85, 0.99))
    : row
      ? section(v, 0.02, 0.24) - section(v, 0.24, 0.47)
      : rep(t, id === "slowpush" ? 0.69 : 0.49);
  const air = plyo ? sin(PI * clamp((t - 0.59) / 0.17)) ** 2 * 9 : 0;
  const footY = (id.includes("FeetElevated") ? 44 : 0) + 18.7;
  const contact = (elevated ? 42 : dome ? 15 : 0) + 2.65 + air;
  const handY = row ? 8.1 : wall ? 139 : contact;
  const reach = stagger || wide ? 57 : 60;
  const height = handY + reach - (scap ? 3 : dome ? 20 : pike ? 20 : 31) * u;
  // The anchor is the toe (or padded knee), not the shoulder. Sweep the body in
  // an arc about it, avoiding the old backwards skating during the descent.
  const span = half ? 97 : 142,
    anchor = half ? 7 : footY;
  const toeZ = 48 - sqrt(span ** 2 - (handY - air + reach - anchor) ** 2);
  let dir = [0, (height - anchor) / span, sqrt(1 - ((height - anchor) / span) ** 2)];
  let hip = add([0, anchor, toeZ], mul(dir, span - 53)),
    shoulder = add(hip, mul(dir, 53));
  if (wall) {
    const a = 0.22 + 0.255 * u;
    dir = [0, cos(a), sin(a)];
    hip = add([0, 8, -34], mul(dir, 89));
    shoulder = add(hip, mul(dir, 53));
  } else if (pike) {
    const a = 0.8 - 0.063 * u,
      b = 0.49 + 0.39 * u;
    hip = [0, footY + 89 * sin(a), -58 + 89 * cos(a)];
    dir = [0, -sin(b), cos(b)];
    shoulder = add(hip, mul(dir, 53));
  }
  p.hip = hip;
  p.shoulder = shoulder;
  p.face = dir;
  p.across = [1, 0, 0];
  p.yaw = wall ? 1.22 : row ? 1.02 : 1.12;
  for (const l of p.limbs) {
    const s = l.s;
    l.pelvis = add(hip, [s * 9, 0, 0]);
    l.heel = wall ? 0 : 1.39;
    l.foot = [s * (row ? 24 : 12), footY + (one && s > 0 ? 11 : 0), toeZ];
    if (wall) l.foot = [s * 11, 8, -34];
    if (pike) l.foot = [s * 12, footY, -58];
    l.knee = mul(add(l.foot, l.pelvis), 0.5);
    if (half) {
      l.knee = [s * 11, 7, toeZ];
      l.heel = 1.44;
      l.foot = [s * 11, 19, toeZ - 42.6];
    }
    l.shoulderP = add(shoulder, [s * (scap ? 19 + 2 * u : 20), scap ? 3 * u : 0, 0]);
    const x = wide ? 38 : /Close|Narrow/.test(id) ? 12 : dome ? 18 : 24;
    const pull = row && t < 0.5 === s < 0 ? section(v, 0.5, 0.72) - section(v, 0.78, 0.98) : 0;
    l.wrist = [s * x, handY + 39 * pull, wall ? 57 : pike ? 42 : 48 + (stagger ? 10 * s : 0) - 23 * pull];
    l.grip = wall ? Y : Z;
    l.palm = !row;
    if (row) {
      l.load = Z;
      l.grip = null;
    }
    l.elbow = bend(
      l.shoulderP,
      l.wrist,
      wall ? [s * 0.55, -1, 0] : [s * (wide ? 0.95 : x === 12 ? 0.32 : 0.52), pull ? 0.54 : 0.12, -1],
      30.6,
    );
  }
  if (id === "bsc174") {
    p.gym = [-1, 1].map((s) => ["tube", add(shoulder, [s * 9, 3, 0]), add(hip, [s * 9, 7, 4]), 5, 17, 10]);
  }
  return p;
}

function clearPlates(p, id, bend, t) {
  const seated = id.startsWith("upSeated") || id === "upOneArmSeatedKickback" || id === "fly";
  const wristCurl = id === "bsc273" || id === "bsc274";
  for (const l of p.limbs) {
    const s = l.s;
    if (seated) {
      const z = p.hip[2];
      l.knee = [s * 13, 52, z + 44];
      l.foot = [s * 14, 8, z + 46];
    }
    if (!l.load) continue;
    if (wristCurl) {
      // Elbow and forearm supported on the thigh. Only the wrist flexes.
      p.hip = [0, 55, 0];
      p.shoulder = [0, 93, 37];
      p.face = unit(sub(p.shoulder, p.hip));
      l.shoulderP = add(p.shoulder, [s * 20, 0, 0]);
      l.elbow = [s * 16, 63, 26];
      l.wrist = [s * 16, 64, 52];
      const a = (id === "bsc273" ? 1 : -1) * (0.93 * rep(t) - 0.41);
      l.grip = [0, sin(a), cos(a)];
      l.wrist = add(l.wrist, mul(l.grip, 6));
      l.handBase = [s * 16, 64, 52];
      continue;
    }
    if (id === "bsc135" || id === "bsc136") {
      l.wrist = add(l.knee, [0, 26.7, -6]);
      l.load = Y;
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.2, 0, -1], 31);
      continue;
    }
    if (id === "flSidePlankWeightedSingle") {
      l.wrist[1] += 5.6;
      l.elbow = bend(l.shoulderP, l.wrist, [0, 1, 1], 31);
      continue;
    }
    if (id === "dstep" || id === "dbsquat" || id === "dblateral") {
      l.wrist = add(l.shoulderP, [s * (id === "dblateral" ? 16 : 13), -58, -1]);
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.35, 0, -1], 30.3);
    }
    if (id === "dblateral") {
      l.wrist = add(l.shoulderP, [s * 16, -53, 22]);
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.35, 0, -1], 30.3);
    }
    if (id === "rdl" || id === "loWideStanceDumbbellHinge") {
      l.load = Z;
      l.wrist = add(l.shoulderP, [s * (id === "rdl" ? 13 : 20), id === "rdl" ? -58 : -56, 0]);
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.22, 0, -1], 31);
    }
    if (id === "bsc385" || id === "bsc198") {
      const factor = clamp((l.shoulderP[1] - l.wrist[1]) / 42);
      const a = PI * 0.5 * factor;
      l.load = [cos(a), 0, sin(a)];
      l.wrist[0] += s * factor * 4;
      if (id === "bsc385") l.elbow = bend(l.shoulderP, l.wrist, [s * 0.81, 0, -1], 31);
    }
    if (id === "raise" || id.includes("FrontRaise")) {
      const offset = sub(l.wrist, l.shoulderP);
      const a = max(0.18, Math.atan2(offset[2], -offset[1]));
      const dx = (seated ? 28 : 14) - (seated ? 25 : 11) * sin(a);
      const reach = seated ? 54 : 57;
      l.wrist = add(l.shoulderP, [dx * s, -reach * cos(a), reach * sin(a)]);
      l.load = unit([sin(a), 0, cos(a)]);
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.52, -0.22, -1], 30.45);
    }
    if (/ReverseFly|RearDeltFly|SeatedVRaise|^fly$|^dbrfess$|^bsc048$/.test(id)) {
      const dir = sub(l.wrist, l.shoulderP);
      const extra = id === "fly" ? 14 : id === "upSeatedVRaise" ? 5 : 3;
      dir[0] += s * extra * clamp((l.shoulderP[1] - l.wrist[1]) / 58);
      l.wrist = add(l.shoulderP, mul(unit(dir), min(60, hypot(...dir))));
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.51, 0, -1], 30.6);
    }
  }
}
// One continuous held swing, not a throw. Express the ball in the moving
// shoulder frame so the grip stays reachable even as the hips travel back.
function centreChop(p, t, bend) {
  const down = section(t, 0.05, 0.465),
    rise = section(t, 0.515, 0.966);
  const u = down - rise;
  const load = section(t, 0.105, 0.475) - section(t, 0.493, 0.893);
  const hinge = 0.04 + 0.86 * load;
  const arc = 0.29 + 3.07 * u;
  const reach = [0, cos(arc), sin(arc)];
  const axis = [0, cos(hinge), sin(hinge)];
  p.hip = [0, 91 - 25 * load, -3 - 23 * load];
  p.shoulder = add(p.hip, mul(axis, 53));
  p.across = [1, 0, 0];
  p.face = [0, cos(0.7 * hinge), sin(0.7 * hinge)];
  p.yaw = 0.68;
  const radius = 63 - 1.8 * sin(PI * u) ** 2;
  const ball = add(p.shoulder, mul(reach, radius));
  p.balls = [ball];
  for (const l of p.limbs) {
    const { s } = l;
    l.foot = [s * 34, 8.12, 0];
    l.roll = s * 0.16;
    l.pelvis = add(p.hip, [s * 9, 0, 0]);
    l.knee = bend(l.pelvis, l.foot, [s * 0.5, 0, 1], 44.5);
    l.shoulderP = add(p.shoulder, [20 * s, 0, 0]);
    l.wrist = add(add(ball, [s * 12.45, 0, 0]), mul(reach, -5));
    l.grip = reach;
    l.elbow = bend(l.shoulderP, l.wrist, [s * 1.04, -sin(arc), cos(arc)], 30.5);
  }
  return p;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
// At full reach the two-link solution has no bend plane. Restore a
// small bend perpendicular to the line of reach without moving the
// planted foot or the gripping hand. Fade to the original articulation.
function softJoint(a, j, b, guide, flex) {
  const axis = unit(sub(b, a));
  const off = (v) => sub(v, mul(axis, dot(v, axis)));
  const line = add(a, mul(axis, dot(sub(j, a), axis)));
  const old = sub(j, line),
    h = hypot(...old);
  const target = hypot(...sub(b, a)) * 0.5 * Math.tan((PI * flex) / 360);
  if (h >= target * 1.65) return j;
  const ref = off(guide);
  const pole = hypot(...ref) > 0.03 ? unit(ref) : unit(off(Math.abs(axis[1]) > 0.7 ? Z : Y));
  const w = ease((h / target - 0.32) / 1.33);
  const direction = unit(add(mul(pole, 1 - w), mul(unit(old), w)));
  return add(line, mul(direction, max(h, target)));
}
function soften(p) {
  for (const l of p.limbs) {
    const kneePlane = cross(p.across, unit(sub(l.pelvis, l.foot)));
    l.knee = softJoint(l.pelvis, l.knee, l.foot, kneePlane, 6.5);
    const elbowPlane =
      l.shoulderP[1] < 8 && l.wrist[1] < 8 ? Z : l.guide || add(mul(p.across, l.s * 0.76), [0, -0.65, -0.58]);
    l.elbow = softJoint(l.shoulderP, l.elbow, l.wrist, elbowPlane, 9);
  }
  return p;
}
export function coachPose(id, t, p, bend) {
  return soften(coached(id, t, p, bend));
}
// The shoulders, hands and prop share a local frame. Keep the arm arc
// continuous through release; only the ball travels on to the floor.
function slamPath(p, id, t, bend) {
  const alt = id === "bsc403";
  const dir = alt ? (t < 0.5 ? -1 : 1) : id === "sideslam" ? 1 : 0;
  const v = alt ? (t * 2) % 1 : t;
  const recover = section(v, 0.61, 0.965);
  const down = section(v, 0.185, 0.55) - recover;
  const swing = section(v, 0.065, 0.404) - recover;
  const twist = dir * 0.7 * (section(v, 0.04, 0.348) - recover);
  const across = [cos(twist), 0, -sin(twist)],
    front = [sin(twist), 0, cos(twist)];
  const tilt = 1.255 * down;
  p.hip = [dir * 5 * down, 94 - 46 * down, -16 * down];
  p.shoulder = add(p.hip, add(mul(Y, 53 * cos(tilt)), mul(front, 53 * sin(tilt))));
  p.face = unit(add(mul(Y, cos(0.7 * tilt)), mul(front, sin(0.7 * tilt))));
  p.across = across;
  // Place the ball on the court beyond the outside knee. The retrieval
  // uses the same solved point so the prop never slides at the hand-off.
  const pickup = 2.71;
  const radius = (48 + 53 * cos(1.255) - 11.84) / -cos(pickup);
  const arc = 0.33 + (pickup - 0.33) * swing;
  const reach = add(mul(Y, cos(arc)), mul(front, sin(arc)));
  const hand = add(p.shoulder, mul(reach, 56 + (radius - 56) * swing - 13 * sin(PI * swing) ** 2));
  const target = add(
    [dir * 5, 11.84, -16],
    mul([sin(dir * 0.7), 0, cos(dir * 0.7)], 53 * sin(1.255) + radius * sin(pickup)),
  );
  const flight = clamp((v - 0.268) / 0.135),
    free = flight ** 2 * (1 - section(v, 0.55, 0.61));
  const ball = add(mul(hand, 1 - free), mul(target, free));
  p.balls = [ball];
  p.gym = [];
  for (const l of p.limbs) {
    const { s } = l;
    l.pelvis = add(p.hip, [s * 9, 0, 0]);
    l.foot = [s * 20, 8.1, 0];
    l.roll = 0.08 * s + 0.31 * twist;
    l.knee = bend(l.pelvis, l.foot, [s * 0.34 + 0.45 * twist, 0, 1], 44.5);
    l.shoulderP = add(p.shoulder, mul(across, s * 20));
    l.wrist = add(add(hand, mul(across, s * 12.25)), mul(reach, -4));
    l.grip = reach;
    const guide = add(mul(across, s * 1.25), add(mul(Y, -sin(arc)), mul(front, cos(arc))));
    l.elbow = bend(l.shoulderP, l.wrist, guide, 30.5);
  }
  p.yaw = dir ? -0.18 : 0.93;
  return p;
}
function diagonalChop(p, t, bend) {
  const u = rep(t),
    turn = -0.81 + 1.77 * u;
  const across = [cos(turn), 0, -sin(turn)],
    front = [sin(turn), 0, cos(turn)];
  const hinge = 0.045 + 0.31 * u,
    arc = 0.76 + 1.59 * u;
  const reach = add(mul(Y, cos(arc)), mul(front, sin(arc)));
  p.hip = [-4 + 9 * u, 92 - 17 * u, -4 - 9 * u];
  p.shoulder = add(p.hip, add(mul(Y, 53 * cos(hinge)), mul(front, 53 * sin(hinge))));
  p.face = unit(sub(p.shoulder, p.hip));
  p.across = across;
  const ball = add(p.shoulder, mul(reach, 56));
  p.balls = [ball];
  p.yaw = 0.16;
  for (const l of p.limbs) {
    const { s } = l;
    l.foot = [s * 23, 8.1, 0];
    l.pelvis = add(p.hip, [s * 9, 0, 0]);
    l.roll = s * 0.1 + 0.32 * turn;
    l.knee = bend(l.pelvis, l.foot, [s * 0.36 + turn * 0.57, 0, 1], 44.5);
    l.shoulderP = add(p.shoulder, mul(across, s * 20));
    l.wrist = add(add(ball, mul(across, s * 12.25)), mul(reach, -4));
    l.elbow = bend(
      l.shoulderP,
      l.wrist,
      add(mul(across, s * 0.87), add(mul(Y, -sin(arc)), mul(front, cos(arc)))),
      30.5,
    );
    l.grip = reach;
  }
  return p;
}
function pumpArms(l, side, f, lean, stroke) {
  const s = l.s;
  const arm = -lean * 0.72 + 0.96 * stroke,
    fore = arm + 1.48 + 0.15 * stroke;
  const sweep = (angle) => add(mul(Y, -cos(angle)), mul(f, sin(angle)));
  l.elbow = add(l.shoulderP, add(mul(side, s * 4), mul(sweep(arm), 30)));
  l.wrist = add(l.elbow, add(mul(side, -s * (2 + 5 * stroke)), mul(sweep(fore), 30)));
  l.grip = sweep(fore);
}
function skipPath(p, id, t, bend) {
  const lateral = id === "loSidewaysSkip",
    back = id === "loBackwardSkip",
    power = id === "skip";
  // Step-hop, step-hop. The free knee rises opposite the pumping arm;
  // the other foot leaves, then returns to the court before changing sides.
  const k = Math.floor(t * 2),
    u = t * 2 - k,
    lead = k === 0 ? 1 : -1;
  const side = [1, 0, 0],
    lane = lateral ? side : mul(Z, back ? -1 : 1);
  const travel = power ? 0 : lateral ? 32 : back ? 28 : 40;
  const fly = sin(PI * clamp((u - 0.26) / 0.54)) ** 2;
  const knee = sin(PI * u) ** 2;
  const hop = (power ? 17 : back ? 4 : 7) * fly;
  const lean = back ? 0.02 : 0.13;
  const gain = section(u, 0.26, 0.8);
  const locate = (x, y, z, g) => add([x, y, z], mul(lane, travel * (k + g - 1)));
  p.hip = locate(-lead * 4 * knee, 82 + 10 * knee + hop, 0, gain);
  p.shoulder = add(p.hip, [0, 53 * cos(lean), 53 * sin(lean)]);
  p.face = [0, cos(0.6 * lean), sin(0.6 * lean)];
  p.across = side;
  p.yaw = lateral ? 0.31 : 1.01;
  for (const l of p.limbs) {
    const { s } = l,
      swing = s === lead;
    const high = back ? 19 : lateral ? 30 : 42;
    l.pelvis = add(p.hip, [s * 9, 0, 0]);
    l.shoulderP = add(p.shoulder, [s * 20, 0, 0]);
    l.foot = locate(
      s * (12 + (lateral ? 5 * knee : 0)),
      7.94 + hop + (swing ? high * knee : 0),
      swing ? (back ? 17 : 36) * knee : 0,
      swing ? section(u, 0.1, 0.9) : gain,
    );
    l.knee = bend(l.pelvis, l.foot, [s * 0.09, 0, 1], 44.5);
    l.heel = 0;
    pumpArms(l, side, Z, lean, (swing ? -1 : 1) * knee * (back ? 0.52 : power ? 0.96 : 0.76));
  }
  return p;
}
// Local lane coordinates. Stride timing is deliberately slowed for the demonstration.
// Ground contacts are authored in court space, not relative to a translating pelvis.
function drivePath(p, id, t, bend) {
  const diagonal = id === "loDiagonalAcceleration",
    burst = id === "burst";
  const heading = diagonal ? 0.62 : 0;
  const side = [cos(heading), 0, -sin(heading)],
    f = [sin(heading), 0, cos(heading)];
  const coord = (x, y, z) => add(add(mul(side, x), [0, y, 0]), mul(f, z - (burst ? 79 : 120)));
  const clock = t * (burst ? 1.38 : 2.76);
  // Cubic, velocity-continuous centre of mass path, settling over shorter steps.
  const track = [
    [0, 0, 0],
    [0.14, 0, 0],
    [0.37, 10, 93],
    [0.73, 64, 171],
    [1.2, 149, 184],
    [1.65, 218, 114],
    [2.08, 249, 36],
    [2.4, 255, 0],
    [3, 255, 0],
  ];
  const i = track.findIndex(([at]) => at > clock);
  const [a, x, v] = track[i - 1],
    [b, y, w] = track[i],
    k = (clock - a) / (b - a);
  const z = x + (y - x) * k * k * (3 - 2 * k) + (b - a) * k * (1 - k) * ((1 - k) * v - k * w);
  const wave = (keys) => {
    let j = keys.findIndex((q) => q[0] > clock);
    if (j < 1) return keys.at(-1)[1];
    const [at, h] = keys[j - 1];
    return h + (keys[j][1] - h) * section(clock, at, keys[j][0]);
  };
  const height = wave([
    [0, 76],
    [0.19, 72],
    [0.7, 87],
    [0.82, 80],
    [1.153, 88],
    [1.29, 81],
    [1.61, 85],
    [1.8, 77],
    [2.17, 73],
    [2.61, 85],
  ]);
  const lean = wave([
    [0, 0.49],
    [0.38, 0.67],
    [0.91, 0.51],
    [1.44, 0.35],
    [1.79, 0.19],
    [2.21, 0.33],
    [2.65, 0.17],
  ]);
  const drive = wave([
    [0, 1],
    [0.2, 1],
    [0.636, -1],
    [1.09, 1],
    [1.53, -0.82],
    [1.983, 0.52],
    [2.36, -0.24],
    [2.64, 0],
  ]);
  p.across = side;
  p.lane = f;
  p.hip = coord(0, height, z);
  p.shoulder = add(p.hip, add(mul(f, 53 * sin(lean)), mul(Y, 53 * cos(lean))));
  p.face = add(mul(f, sin(lean * 0.51)), mul(Y, cos(lean * 0.51)));
  // Keep the sideline level in the oblique view so it reads as a diagonal.
  p.yaw = diagonal ? 0 : 1.12;
  // Push through the rear foot first. Keep the foot fixed until toe-off,
  // then fold the recovering leg, lead with the knee, and put the foot back down.
  for (const l of p.limbs) {
    const s = l.s;
    const steps =
      s < 0
        ? [
            [0.22, 0.735, 65, 30],
            [1.029, 1.645, 232, 34],
            [2.092, 2.427, 255, 9],
          ]
        : [
            [0.635, 1.174, 151, 36],
            [1.568, 2.075, 262, 19],
          ];
    let landing = s < 0 ? -36 : 13,
      sideStep = s * 12,
      lift = 0,
      heel = 0;
    for (const [start, end, goal, h] of steps) {
      const exit = section(clock, start - 0.139, start);
      if (clock < start) {
        heel = 0.67 * exit;
        break;
      }
      if (clock < end) {
        const phase = (clock - start) / (end - start);
        const u = section(phase, 0.03, 1);
        landing += (goal - landing) * u;
        sideStep += ((goal > 240 ? 15 : 9) * s - sideStep) * u;
        lift = h * sin(PI * phase) ** 1.6;
        heel = 0.67 * (1 - section(phase, 0.15, 0.86)) + 0.42 * sin(PI * phase) ** 2;
        break;
      }
      sideStep = (goal > 240 ? 15 : 9) * s;
      landing = goal;
    }
    l.pelvis = add(p.hip, mul(side, s * 9));
    // Roll over the toe at take-off, keeping the sole on the lane until the swing starts.
    const sole = soleHeight({ x: [0, 0, 0], y: [0, cos(heel), 0], z: [0, -sin(heel), 0] });
    l.foot = coord(sideStep, sole + 0.04 + lift, landing + 12 * (1 - cos(heel)) + 6 * sin(heel));
    l.heel = heel;
    l.knee = bend(l.pelvis, l.foot, add(f, mul(side, 0.09 * s)), 44.5);
    l.shoulderP = add(p.shoulder, mul(side, s * 20));
    pumpArms(l, side, f, lean, -s * drive);
  }
  p.gym = [];
  for (const s of [-1, 1]) {
    const plane = (x, z) => coord(x, 0.42, z);
    if (diagonal) {
      const start = plane(0, 0);
      p.gym.push(["tube", add(start, [s * 46, 0, 0]), add(start, [s * 174, 0, 0]), 0.7, 9]);
    }
    const dist = burst ? 190 : 285;
    p.gym.push(["tube", plane(s * 37, -59), plane(s * 37, dist), 0.65, 9]);
    for (const mark of [0, dist - 26])
      p.gym.push(["tube", plane(s * 36, mark), plane(s * 23, mark), 1.05, 5]);
  }
  return p;
}
// Court contact is a constraint, not a side effect of aiming a shin at the shoe.
const lateralIds = new Set([
  "lateral",
  "dblateral",
  "loGobletLateralLunge",
  "loDoubleRackLateralLunge",
  "loSuitcaseLateralLunge",
  "loOffsetRackLateralLunge",
  "loSideLungeToKneeDrive",
  "loGobletSideLungeToBalance",
  "loSideLungeWithReach",
  "loSideLungeWithOverheadReach",
  "loLateralLungeHold",
  "bsc045",
  "bsc422",
]);
const level = 7.94;
function translateUpper(p, hip, angle) {
  const target = add(hip, [0, 53 * cos(angle), 53 * sin(angle)]);
  const delta = sub(target, p.shoulder);
  p.shoulder = target;
  p.hip = hip;
  p.face = unit([0, cos(angle * 0.63), sin(angle * 0.63)]);
  for (const l of p.limbs) {
    l.pelvis = add(hip, [9 * l.s, 0, 0]);
    for (const key of ["wrist", "shoulderP", "elbow", "handBase"]) if (l[key]) l[key] = add(l[key], delta);
  }
  for (const part of p.gym || []) {
    if (!["tube", "sphere", "iron", "disk"].includes(part[0])) continue;
    part[1] = add(part[1], delta);
    if (part[0] === "tube") part[2] = add(part[2], delta);
  }
}
function sideStep(p, id, t, bend) {
  const hold = id === "loLateralLungeHold";
  const drive = id === "loSideLungeToKneeDrive" || id === "loGobletSideLungeToBalance";
  const dir = id === "bsc045" ? 1 : -1;
  const reach = id === "loSideLungeWithReach";
  const stride =
    section(t, 0.012, hold ? 0.152 : 0.22) -
    section(t, drive ? 0.638 : hold ? 0.848 : 0.78, drive ? 0.84 : 0.988);
  const load =
    section(t, hold ? 0.15 : 0.218, hold ? 0.296 : drive ? 0.408 : 0.456) -
    section(t, hold ? 0.704 : drive ? 0.508 : 0.544, hold ? 0.85 : drive ? 0.638 : 0.782);
  const knee = drive ? section(t, 0.703, 0.832) - section(t, 0.887, 0.995) : 0;
  const x = 26 * stride + 32 * load - 11 * knee;
  const z = -10 * stride - 15 * load;
  const leg = 86.5 + 1.65 * stride;
  const y = level + sqrt(leg ** 2 - (6 + x) ** 2 - z * z);
  translateUpper(p, [dir * x, y, z], 0.14 * stride + (reach ? 0.73 : 0.4) * load);
  p.yaw = dir * 0.096;

  const ball = add(p.shoulder, [dir * 7 * load, -10, 25 + 26 * load]);
  if (id === "bsc422") for (const part of p.gym) part[1] = ball;
  for (const l of p.limbs) {
    const { s } = l,
      work = s === dir;
    l.heel = 0;
    l.flat = true;
    l.foot = work
      ? [s * (15 + 59 * stride - 14 * knee), level + 10 * sin(PI * stride) ** 2 + 44 * knee, 37 * knee]
      : [s * 15, level, 0];
    l.knee = bend(l.pelvis, l.foot, [s * (work ? 0.155 : 0.09), 0, 1], 44.5);
    if (id === "bsc422") {
      l.wrist = add(ball, [12 * s, 0, -4]);
      l.grip = Z;
    } else if (l.load && l.wrist[1] < p.shoulder[1] - 25) {
      l.wrist = add(l.shoulderP, [s * 13, -54, 7 + 18 * load]);
    } else if (reach) {
      l.wrist = add(p.shoulder, [s * 11 + dir * 19 * load, -12 - 42 * load, 25 - 25 * load]);
    } else if (hold || id === "lateral" || id === "loSideLungeToKneeDrive") {
      l.wrist = add(p.shoulder, [s * 5, -10, 25 + 9 * load]);
    } else continue;
    const span = sub(l.wrist, l.shoulderP);
    l.wrist = add(l.shoulderP, mul(unit(span), min(59, hypot(...span))));
    l.elbow = bend(l.shoulderP, l.wrist, [s * 0.7, -0.74, -1], 30.5);
  }
  return p;
}
function carryStep(p, id, t, bend) {
  const march = id === "carry" || id.endsWith("March");
  const travel = march ? 0 : 74;
  const dir = t < 0.5 ? 1 : -1;
  const u = (t * 2) % 1;
  const peak = sin(PI * u) ** 2;
  const mid = travel * (t - 0.5);
  translateUpper(p, [0, 91 + 2 * peak, mid], 0);
  for (const l of p.limbs) {
    const swing = l.s === dir;
    const z = travel * ((t < 0.5 ? -0.25 : 0.25) + (swing ? section(u, 0, 1) - 0.5 : 0));
    const drive = swing ? peak : 0;
    const high = id === "carry" ? 15 : march ? 43 : 11;
    l.foot = [l.s * 11, level + high * drive, z + (march ? 34 : 0) * drive];
    l.heel = 0;
    l.flat = true;
    l.knee = bend(l.pelvis, l.foot, [l.s * 0.07, 0, 1], 44.5);
  }
  p.yaw = 0.87;
}
// Solve for the court height of the rolled shoe before solving the knee.
// The rounded toe, not the centre of the ankle, carries a heel raise.
function tip(l, x, z, a, air = 0) {
  l.courtPitch = a;
  l.heel = a;
  const h = soleHeight({ x: [1, 0, 0], y: [0, cos(a), sin(a)], z: [0, -sin(a), cos(a)] });
  l.foot = [x, h + 0.04 + air, z + 12 * (1 - cos(a)) + 5.9 * sin(a)];
}
function strideStep(p, id, t, bend, family, variant) {
  const fixed = family === "split" || ["iso", "split", "rfess", "dbsplit", "dbrfess"].includes(id);
  const forward = family === "forward" || ["forward", "dbforward", "overhead", "bsc420"].includes(id);
  const raised = variant.includes("raised") || id.endsWith("rfess");
  const hold = variant.includes("hold") || id === "iso";
  const lift = variant.includes("kneeDrive");
  const diagonal = variant.includes("diagonal");
  const lead = ["forward", "dbforward", "overhead"].includes(id) ? -1 : 1;
  const through = forward && lift;
  // Plant the lead shoe, shift the trunk and lift the rear leg. Reset the
  // rear toes before bringing the front shoe back underneath the body.
  const transfer = through ? section(t, 0.548, 0.697) - section(t, 0.737, 0.853) : 0;
  const step = through
    ? section(t, 0.01, 0.2) - section(t, 0.854, 0.998)
    : fixed
      ? 1
      : section(t, 0.016, 0.245) - section(t, lift ? 0.61 : 0.755, lift ? 0.807 : 0.984);
  const drop =
    section(t, fixed ? 0.045 : 0.246, lift ? 0.396 : 0.439) -
    section(t, lift ? 0.497 : 0.56, fixed ? 0.955 : lift ? 0.661 : 0.754);
  const deep = through ? section(t, 0.201, 0.376) - section(t, 0.535, 0.677) : hold ? 0.49 : drop;
  const knee = through ? 0 : lift ? section(t, 0.714, 0.846) - section(t, 0.9, 0.995) : 0;
  const dx = diagonal ? 26 : 0;
  const height = 93 - (raised ? 4 : 11) * step - (raised ? 30 : 25) * deep + 11 * transfer;
  const midx = (diagonal ? (forward ? 16 : 5) * step : 0) - lead * 9 * knee + lead * 11 * transfer;
  const z = (forward ? 1 : -1) * (raised ? 20 : 32) * step + 42 * transfer;
  translateUpper(p, [midx, height, z], 0.065 * step + 0.18 * deep);
  for (const l of p.limbs) {
    const { s } = l,
      moving = lead === s,
      back = forward ? !moving : moving;
    const air = fixed || !moving ? 0 : 10 * sin(PI * step) ** 2 + 43 * knee;
    const ankleZ = moving ? (forward ? 1 : -1) * step * (diagonal ? 67 : 75) + 36 * knee : 0;
    const x = s * (14 + (moving ? dx * step : 0));
    if (through && back) {
      tip(l, x, 112 * transfer, 0.98 * step * (1 - transfer), 43 * transfer + 12 * sin(PI * transfer));
    } else if (back && raised) {
      l.foot = [s * 14, 46, -86];
      l.heel = 1.45;
    } else tip(l, x, ankleZ, back ? 0.98 * step * (1 - knee) : 0, air);
    l.knee = bend(
      l.pelvis,
      l.foot,
      [s * (0.07 + (moving && diagonal ? (forward ? 0.28 : 0.18) * step : 0)), 0, 1],
      44.5,
    );
  }
  if (id === "loSplitSquatWithForwardReach") {
    for (const l of p.limbs) {
      l.wrist = add(l.shoulderP, [l.s * (-8 + 6 * deep), -12 + 6 * deep, 24 + 34 * deep]);
      l.elbow = bend(l.shoulderP, l.wrist, [l.s * 0.46, -1, -0.4], 30.5);
    }
  }
  if (diagonal) {
    p.yaw = forward ? 0.44 : -0.58;
    for (const l of p.limbs)
      if (l.load && l.s === lead) {
        l.wrist = add(l.shoulderP, [l.s * (15 + 9 * step), -54, 0]);
        l.elbow = bend(l.shoulderP, l.wrist, [l.s * 0.45, 0, -1], 30.5);
      }
  }
}
// A rigid bar is one object. Don't let the hand spacing change as if two
// independent dumbbells are converging. Reach is limited at the bar centre.
const barWidths = {
  upBarbellBenchPress: 37,
  upInclineBarbellPress: 37,
  upNarrowGripBarbellPress: 21,
  upCloseGripInclineBarbellPress: 21,
  upBarbellFloorPress: 36,
  bsc155: 37,
  bsc176: 31,
  bsc177: 31,
  bsc389: 48,
  bsc391: 48,
  upBarbellBentOverRow: 31,
  upWideGripBarbellHighRow: 41,
};
function barPath(p, id, t, bend) {
  const spec = p.gym.find((x) => x[0] === "iron" && x[3]);
  const w = barWidths[id],
    bench = /Barbell.*Press/.test(id) || id === "bsc155";
  const row = id.endsWith("Row");
  const delta = sub(spec[1], p.shoulder);
  if (bench) {
    // Lower to the chest first. The paused variation rests at the bottom.
    const pause = id === "bsc155";
    const down = section(t, 0.04, pause ? 0.37 : 0.493) - section(t, pause ? 0.646 : 0.539, 0.973);
    delta[1] = 58 - (id.includes("Floor") ? 27 : 40) * down;
    delta[2] = 2 + (id.includes("Incline") ? 3 : 8) * down;
  }
  const limit = sqrt(61.2 ** 2 - (w - 20) ** 2);
  const mid = add(p.shoulder, mul(unit(delta), min(hypot(...delta), limit)));
  spec[1] = mid;
  for (const l of p.limbs) {
    const s = l.s;
    l.wrist = add(mid, [s * w, 0, 0]);
    const guide = bench
      ? [s * (w > 30 ? 0.87 : 0.32), -0.58, 1.1]
      : row
        ? [s * 0.46, 0.5, -1]
        : [s * 0.64, -0.68, 0.88];
    l.elbow = bend(l.shoulderP, l.wrist, guide, 31);
  }
}
function inverted(p, id, t, bend) {
  const raised = id.includes("Elevated"),
    bent = id.includes("BentKnee"),
    wide = id.includes("Wide");
  const pull = rep(t),
    y = (wide ? 51 : 48) + (wide ? 36 : 39) * pull;
  const h = bent ? level : 9.5 + (raised ? 41 : 0);
  const footZ = bent ? 104 : raised ? 134 : 120;
  const span = bent ? 94 : 141;
  const rise = (y - (bent ? 44 : h)) / span;
  const run = sqrt(1 - rise ** 2);
  const dir = [0, rise, -run];
  p.shoulder = [0, y, bent ? -6 : footZ - run * span];
  p.hip = sub(p.shoulder, mul(dir, 53));
  p.face = dir;
  for (const l of p.limbs) {
    const s = l.s;
    l.foot = [s * 13, h, footZ];
    l.heel = bent ? 0 : -1.16;
    l.pelvis = add(p.hip, [9 * s, 0, 0]);
    l.knee = bend(l.pelvis, l.foot, Y, 44.5);
    l.shoulderP = add(p.shoulder, [20 * s, 0, 0]);
    l.wrist = [s * (wide ? 42 : 27), 105, 0];
    l.elbow = bend(l.shoulderP, l.wrist, [s * (wide ? 1 : 0.67), -1, 0.84], 31);
  }
}
function floorPatterns(p, id, t, bend) {
  const climb = id === "flBearCrawl" || id === "flBearLateral";
  if (climb) {
    const lateral = id === "flBearLateral",
      axis = lateral ? 0 : 2,
      length = lateral ? 10 : 15;
    const step = [
      section(t, 0.03, 0.225),
      section(t, 0.27, 0.475),
      section(t, 0.525, 0.73),
      section(t, 0.775, 0.97),
    ];
    const one = step[0] - step[3],
      two = step[1] - step[2];
    const shift = length * (one + two - 1) * 0.5;
    p.hip[axis] += shift;
    p.shoulder[axis] += shift;
    for (const l of p.limbs) {
      const s = l.s;
      const hand = s < 0 ? one : two,
        foot = s > 0 ? one : two;
      l.pelvis = add(p.hip, [s * 9, 0, 0]);
      l.shoulderP = add(p.shoulder, [20 * s, 0, 0]);
      l.wrist = [21 * s, 3.3 + 7 * sin(PI * hand), 50];
      l.wrist[axis] += (hand - 0.5) * length;
      l.grip = Z;
      l.elbow = bend(l.shoulderP, l.wrist, [s * 0.45, 0, -1], 31);
      l.foot = [s * 16, 19 + 7 * sin(PI * foot), -44];
      l.foot[axis] += (foot - 0.5) * length;
      l.knee = bend(l.pelvis, l.foot, [0.1 * s, -1, 0.8], 44.5);
    }
    p.yaw = lateral ? 0.53 : 1.03;
  }
  if (id === "flPlankJackStep") {
    for (const l of p.limbs) {
      const open =
        l.s < 0
          ? section(t, 0.015, 0.228) - section(t, 0.523, 0.73)
          : section(t, 0.262, 0.469) - section(t, 0.762, 0.977);
      l.foot = [l.s * (12 + 21 * open), 19 + 6 * sin(PI * open), -80];
      l.knee = bend(l.pelvis, l.foot, [l.s * 0.18, -1, 0], 44.5);
    }
    p.yaw = 0.61;
  }
}
function stanceWork(p, id, t, bend) {
  floorPatterns(p, id, t, bend);
  const [, , family, , variant = ""] = strengthRows.get(id) || [];
  const u = rep(t);
  if (id === "bsc350") {
    // Follow the overhead bell with the gaze, not the pelvis.
    const turn = 0.66 + 0.48 * p.across[1];
    p.headAcross = add(mul(p.across, cos(turn)), mul(Z, -sin(turn)));
    p.face = unit(add(p.face, mul(Z, -0.32)));
  }
  if (barWidths[id]) barPath(p, id, t, bend);
  if (family === "invertedRow") inverted(p, id, t, bend);
  if (family === "carry" || /^bsc3(5[235679]|6\d)$/.test(id) || id === "carry") carryStep(p, id, t, bend);
  if (
    ["reverse", "forward", "split"].includes(family) ||
    [
      "iso",
      "split",
      "dbsplit",
      "rfess",
      "dbrfess",
      "forward",
      "dbforward",
      "overhead",
      "lunge",
      "dblunge",
      "bsc420",
      "bsc421",
    ].includes(id)
  )
    strideStep(p, id, t, bend, family, variant);
  if (family === "balance") {
    const high = variant === "kneeDrive",
      tap = high ? section(t, 0.055, 0.305) - section(t, 0.705, 0.955) : u;
    const x = variant === "lateral" ? 47 : variant === "diagonal" ? 35 : 0;
    const z = variant === "backward" ? -43 : variant === "diagonal" ? 29 : x ? 0 : 35;
    translateUpper(p, [-6, 92 - (high ? 0 : 16 * tap), high ? 0 : -6 * tap], high ? 0.04 : 0.29 * tap);
    for (const l of p.limbs) {
      const s = l.s;
      if (s < 0) tip(l, -10, 0, 0);
      else if (high) {
        l.foot = [12, 10 + 42 * tap, 36 * tap];
        l.flat = true;
      } else tip(l, 14 + x * tap, z * tap, 0.43 * tap, 9 * (1 - tap));
      l.knee = bend(l.pelvis, l.foot, [s * (s < 0 ? -0.035 : 0.1 + (x * tap) / 82), 0, 1], 44.5);
    }
    p.yaw = x ? 0.18 : 0.9;
  }
  if (
    (family === "squat" && variant.includes("wide")) ||
    family === "calf" ||
    variant.includes("calf") ||
    ["calf", "onecalf", "dbcalf", "wide"].includes(id)
  ) {
    const wide = variant.includes("wide") || id === "wide";
    if (wide && p.hip[1] > 90) {
      const dy = 4 * section(p.hip[1], 90, 96);
      translateUpper(
        p,
        add(p.hip, [0, -dy, 0]),
        Math.atan2(p.shoulder[2] - p.hip[2], p.shoulder[1] - p.hip[1]),
      );
    }
    for (const l of p.limbs) {
      if (l.foot[1] > 28) continue;
      const z = family === "wallSit" ? 48 : variant.includes("stagger") ? 16 * l.s : 0;
      tip(
        l,
        l.s * (wide ? 33 : family === "wallSit" ? 20 : 12),
        z,
        Math.max(0, l.heel) * (family === "wallSit" ? 0.61 : variant.includes("stagger") ? 0.72 : 0.84),
      );
      l.knee = bend(l.pelvis, l.foot, [l.s * (wide ? 0.6 : 0.12), 0, 1], 44.5);
    }
  }
  return p;
}
// Match the named support, working side and return. Every target is in cm.
function overheadReach(p, t, bend) {
  const rise = section(t, 0.025, 0.385) - section(t, 0.62, 0.98);
  const [step, base] = p.limbs;
  translateUpper(p, [0, 50, 4 + 6 * rise], 0);
  p.yaw = 0.82;
  step.foot = [-14, 8, 48];
  step.flat = true;
  step.knee = bend(step.pelvis, step.foot, [0, 0, 1], 44.5);
  base.knee = [13, 6, 0];
  base.foot = [14, 11, -43];
  base.heel = -1.34;
  step.wrist = add(step.knee, [0, 8, -9]);
  step.grip = [0, 0, 1];
  step.elbow = bend(step.shoulderP, step.wrist, [-1, -0.3, -1], 31);
  // Sweep through the front, not through the head.
  const a = 0.35 + 2.55 * rise;
  base.elbow = add(base.shoulderP, [6, -29 * cos(a), 29 * sin(a)]);
  base.wrist = add(base.elbow, [-4, -30 * cos(a + 0.28), 30 * sin(a + 0.28)]);
  base.guide = [1, 0, -0.25];
  return p;
}
function seatedFly(p, t) {
  const lift = section(t, 0.04, 0.426) - section(t, 0.54, 0.974);
  translateUpper(p, [0, 52, -19], 1.09);
  p.face = unit(add(sub(p.shoulder, p.hip), [0, 4, 0]));
  p.yaw = 0.23;
  for (const l of p.limbs) {
    const s = l.s;
    l.knee = [s * 11, 52, 25];
    l.foot = [s * 11, 8, 24];
    l.flat = true;
    // Separate the visible plates from the shoes at the bottom.
    const a = 0.255 + 1.205 * lift;
    l.elbow = add(l.shoulderP, [s * 30 * sin(a), -30 * cos(a), -4]);
    l.wrist = add(l.elbow, [s * 29 * sin(a - 0.12), -29 * cos(a - 0.12), 6]);
    l.load = Z;
  }
  return p;
}
function spiderStep(p, t) {
  // A low plank, toes anchored. Sweep the knee OUT before drawing it
  // forward. Keep the near knee visible by looking down from the front.
  p.hip = [0, 28, 0];
  p.shoulder = [0, 35, 52.54];
  p.face = unit(sub(p.shoulder, p.hip));
  p.yaw = 0.1;
  p.pitch = 0.87;
  for (const l of p.limbs) {
    const s = l.s,
      phase = s < 0 ? t : t - 0.5;
    const d = section(phase, 0.018, 0.219) - section(phase, 0.273, 0.483);
    l.shoulderP = add(p.shoulder, [s * 19, 0, 0]);
    l.elbow = [s * 19, 5, 52.54];
    l.wrist = [s * 19, 3.65, 83];
    l.grip = Z;
    l.palm = true;
    l.pelvis = [s * 9, 28, 0];
    const a = 0.06 + 2.29 * d;
    const rise = sin(PI * d);
    const dy = 5 + 3 * d + 6 * rise;
    const radius = sqrt(44 ** 2 - dy ** 2);
    l.knee = add(l.pelvis, [s * radius * sin(a), -dy, -radius * cos(a)]);
    const shin = [s * (0.025 + 0.14 * d), -0.09 + 0.17 * d + 0.24 * rise, -1];
    l.foot = add(l.knee, mul(unit(shin), 44));
    l.heel = 1.41 - 0.58 * d;
  }
  return p;
}
function sideSupport(p, id, t, bend) {
  const [base, top] = p.limbs;
  const straight = id === "flSidePlankStraight";
  const half = id === "flSidePlankKnee" || id === "flSidePlankKneeStar";
  const dip = id === "flSidePlankHipDip",
    u = rep(t);
  const y = straight ? 81 : 54;
  p.hip = [0, straight ? 56 : half ? 33 : 39 - (dip ? 11 * u : 0), 0];
  const dy = y - p.hip[1];
  p.shoulder = [-sqrt(53 ** 2 - dy * dy), y, 0];
  p.face = unit(sub(p.shoulder, p.hip));
  p.across = [p.face[1], -p.face[0], 0];
  p.yaw = 0.27;
  for (const l of p.limbs) {
    l.pelvis = add(p.hip, mul(p.across, l.s * 9));
    l.shoulderP = add(p.shoulder, mul(p.across, l.s * 20));
    if (half && (l === base || id === "flSidePlankKnee")) {
      l.knee = [l.pelvis[0] + 40, l === base ? 7 : 24, 2];
      l.foot = add(l.knee, [8, 2, -43]);
      l.heel = -1.27;
    } else if (l === top && id === "flSidePlankKneeDrive") {
      const a = 0.07 + 1.48 * u;
      l.knee = add(l.pelvis, [42 * cos(a), -11 + 9 * u, 42 * sin(a)]);
      l.foot = add(l.knee, [42, -11, 0]);
    } else {
      const star = l === top && ["flSidePlankStar", "flSidePlankKneeStar"].includes(id);
      const angle = Math.asin(((l === base ? 8 : 23) - l.pelvis[1]) / 88.5) + (star ? 0.66 * u : 0);
      l.foot = add(l.pelvis, [88.5 * cos(angle), 88.5 * sin(angle), 0]);
      l.knee = bend(l.pelvis, l.foot, Z, 44.4);
    }
  }
  const [x, h] = base.shoulderP;
  base.elbow = [x, straight ? (h + 3) / 2 : 5, straight ? -3 : 0];
  base.wrist = [x, 3.6, straight ? 0 : 31];
  base.grip = Z;
  base.palm = true;
  if (top.load) {
    top.wrist = add(p.hip, [0, 19, 9]);
    return p;
  }
  const arc = id === "flSidePlankReach" ? 1.49 * u : 0;
  if (id === "flSidePlankThread") {
    // Roll the chest around the fixed supporting shoulder. Send the
    // elbow forward before passing the hand under the raised trunk.
    const angle = 1.1 * u;
    p.footAcross = p.across;
    p.across = add(mul(p.across, cos(angle)), mul(Z, sin(angle)));
    p.shoulder = add(base.shoulderP, mul(p.across, 20));
    top.shoulderP = add(base.shoulderP, mul(p.across, 40));
    p.face = unit(sub(p.shoulder, p.hip));
    const a = 3.91 * u;
    const x = 0.5 * u;
    top.elbow = add(
      top.shoulderP,
      mul([sin(x), cos(x) * cos(a - 0.12 - 0.33 * u), cos(x) * sin(a - 0.12 - 0.33 * u)], 30),
    );
    top.wrist = add(
      top.elbow,
      mul([sin(x), cos(x) * cos(a + 0.12 + 0.33 * u), cos(x) * sin(a + 0.12 + 0.33 * u)], 30),
    );
    p.yaw = -0.63;
    p.pitch = 0.14;
    return p;
  }

  const dir = [-sin(arc), cos(arc), 0];
  top.wrist = add(top.shoulderP, mul(dir, 61));
  top.guide = [0.6, 0, -1];
  top.elbow = bend(top.shoulderP, top.wrist, top.guide, 30.8);
  return p;
}
// Keep the load and hands in the turning rib cage's frame, even on
// a reclined trunk. A world-X grip drives the far forearm through the ribs.
function twoHandTurn(p, id, t, bend) {
  const seated = /^bsc(319|320|321|413)$/.test(id);
  const throwing = /^bsc41[123]$/.test(id);
  const fixed = seated || id === "bsc412";
  const plate = id === "bsc320",
    iron = id === "bsc321";
  const turn = section(t, 0.12, 0.47) - section(t, 0.74, 0.98);
  const extend = section(t, 0.29, 0.49) - section(t, 0.62, 0.84);
  const w = throwing
    ? -0.73 + 1.79 * turn
    : id === "bsc424"
      ? 0.9 * rep(t)
      : id === "bsc425"
        ? -1.09 * cos(2 * PI * t)
        : 0.98 * sin(2 * PI * t);
  const axis = unit(sub(p.shoulder, p.hip));
  const lateral = [1, 0, 0],
    neutral = cross(lateral, axis);
  const width = add(mul(lateral, cos(w)), mul(neutral, -sin(w)));
  const forward = cross(width, axis);
  p.across = width;
  p.face = seated ? unit(add(axis, mul(forward, 0.34))) : axis;
  const hipAngle = fixed ? 0 : w * 0.46;
  const belt = [cos(hipAngle), 0, -sin(hipAngle)];
  p.footAcross = belt;
  const depth = throwing ? 39 + 19 * extend : seated ? 43 : 42;
  const down = throwing
    ? (id === "bsc411" ? 28 : id === "bsc413" ? 8 : 12) * (1 - extend) + 4
    : seated
      ? 17 + 10 * sin(w) ** 2
      : 10;
  const grip = add(p.shoulder, add(mul(forward, depth), mul(axis, -down)));
  for (const l of p.limbs) {
    l.pelvis = add(p.hip, mul(belt, l.s * 9));
    if (!l.heel) l.knee = bend(l.pelvis, l.foot, seated ? Y : add(Z, [l.s * 0.19, 0, 0]), 44.5);
    l.shoulderP = add(p.shoulder, mul(width, l.s * 20));
    l.wrist = add(grip, mul(width, l.s * (plate ? 13 : iron ? 6 : 11.7)));
    l.guide = add(mul(width, l.s * 0.66), add(mul(axis, -1), mul(forward, -0.4)));
    l.elbow = bend(l.shoulderP, l.wrist, l.guide, 31);
    l.closed = iron ? width : axis;
  }
  const flight = throwing ? section(t, 0.49, 0.64) - section(t, 0.64, 0.83) : 0;
  const center = add(grip, add(mul(forward, 87 * flight), [0, 9 * flight, 0]));
  for (const part of p.gym) {
    if (!["sphere", "disk", "iron"].includes(part[0])) continue;
    part[1] = center;
    if (part[0] === "disk") part[2] = plate ? forward : axis;
    if (part[0] === "iron") {
      part[2] = width;
      part[3] = false;
      part[4] = true;
    }
  }
  p.yaw = throwing ? -0.39 : seated ? 0.27 : 0.11;
  p.pitch = seated ? 0.32 : 0.1;
  return p;
}
function coached(id, t, p, bend) {
  if (/^bsc(319|320|321|411|412|413|424|425)$/.test(id)) return twoHandTurn(p, id, t, bend);
  if (id === "flKneelOverhead") return overheadReach(p, t, bend);
  if (id === "spider") return spiderStep(p, t);
  if (id === "fly") return seatedFly(p, t);
  if (id.startsWith("flSidePlank")) {
    sideSupport(p, id, t, bend);
    if (!p.limbs[1].load) return p;
  }
  stanceWork(p, id, t, bend);
  if (lateralIds.has(id)) return sideStep(p, id, t, bend);
  if (["skip", "loBackwardSkip", "loSidewaysSkip", "loRhythmASkip"].includes(id))
    return skipPath(p, id, t, bend);
  if (["burst", "loDiagonalAcceleration", "loAccelerationToControlledStop"].includes(id))
    return drivePath(p, id, t, bend);
  if (id === "butt") {
    for (const l of p.limbs) {
      const f = max(0, l.s * sin(2 * PI * t)) ** 2;
      const bendAngle = 0.105 + 1.51 * f;
      l.knee = add(l.pelvis, [l.s * 2, -44 * cos(0.115 + 0.12 * f), 44 * sin(0.115 + 0.12 * f)]);
      l.foot = add(l.knee, [0, -44 * cos(bendAngle), -44 * sin(bendAngle)]);
    }
  }
  if (id === "press") {
    const u = rep(t);
    for (const l of p.limbs) {
      const k = l.s;
      l.wrist = add(l.shoulderP, [k * (24 - 17 * u), 15 + 43 * u, 9 - 4 * u]);
      l.elbow = bend(l.shoulderP, l.wrist, [k, -0.5, -0.19], 30.5);
    }
  }
  if (id === "swingchop") return centreChop(p, t, bend);
  if (id === "climber" || id === "flPlankCross") {
    // Sweep the femur below a stable pelvis, never fold the knee up
    // backwards to shorten the distance to a sliding ankle target.
    p.hip = [0, 51, 0];
    p.face = unit(sub(p.shoulder, p.hip));
    for (const l of p.limbs) {
      const s = l.s;
      l.pelvis = [s * 9, 51, 0];
      const cross = id === "flPlankCross";
      const drive = cross ? (s < 0 ? rep(t) : 0) : max(0, s * cos(2 * PI * t)) ** 2;
      const theta = 0.37 + drive * 2.24;
      const dx = s * (5 + 6 * sin(drive * PI) - (cross ? 23 * section(drive, 0.67, 1) : 0));
      const radius = sqrt(44 ** 2 - dx ** 2);
      l.knee = [s * 9 + dx, 51 - radius * sin(theta), -radius * cos(theta)];
      const height = 18.32 + 6 * drive;
      const x = s * (14 + 5 * sin(drive * PI) - (cross ? 10 * section(drive, 0.65, 1) : 0));
      l.foot = [x, height, l.knee[2] - sqrt(44 ** 2 - (height - l.knee[1]) ** 2 - (x - l.knee[0]) ** 2)];
      l.heel = 1.4 + 0.18 * drive;
    }
  }
  if (id === "hipcircle") {
    const l = p.limbs[1],
      a = 2 * PI * t;
    const dx = 13 + 10 * sin(a),
      dz = 20 - 10 * cos(a);
    l.knee = add(l.pelvis, [dx, -sqrt(44 ** 2 - dx ** 2 - dz ** 2), dz]);
    l.foot = add(l.knee, [-4, -43, -7]);
    l.heel = 0.22;
  }
  if (id === "dipleg") {
    for (const l of p.limbs) {
      const f = max(0, -l.s * sin(2 * PI * t)) ** 2;
      l.foot = [l.s * 12, 18.85 + 17 * f, -88];
      l.knee = add(mul(add(l.pelvis, l.foot), 0.5), [l.s * 1.3, -1.3, 0]);
    }
  }
  if (id === "flPlankKneeDrive") {
    const l = p.limbs[0];
    const u = rep(t);
    p.hip = [0, 31 + 11 * u + 11 * sin(PI * u), -2.5];
    for (const leg of p.limbs) {
      leg.pelvis = add(p.hip, [leg.s * 9, 0, 0]);
      if (leg !== l) {
        leg.foot = [15, 19, -86];
        leg.knee = add(mul(add(leg.pelvis, leg.foot), 0.5), [1, -3, 1]);
      }
    }
    const a = 0.21 + 2.25 * u;
    const dx = -5 - 12 * sin(PI * u);
    const r = sqrt(44 ** 2 - dx ** 2);
    l.knee = add(l.pelvis, [dx, -r * sin(a), -r * cos(a)]);
    l.foot = [l.knee[0], 20 + 4 * u, l.knee[2] - sqrt(44 ** 2 - (20 + 4 * u - l.knee[1]) ** 2)];
  }
  if (id === "flProneQuad") {
    const l = p.limbs[0],
      ang = 2.55 + 0.085 * rep(t);
    l.foot = add(l.knee, [0, 43 * sin(ang), -43 * cos(ang)]);
    l.wrist = add(l.foot, [-4, -1, 3]);
    l.elbow = bend(l.shoulderP, l.wrist, [-1, 0, 0], 31);
    l.grip = [0, 0, -1];
  }
  if (id === "flPlankElbowReach") {
    const arm = p.limbs[0],
      u = rep(t);
    arm.elbow = add(arm.shoulderP, [-1, -30 * cos(1.54 * u), 30 * sin(1.54 * u)]);
    arm.wrist = add(arm.elbow, [0, 2 * sin(PI * u), 30]);
    arm.grip = Z;
  }
  if (id === "bsc087") for (const l of p.limbs) l.palm = true;
  for (const l of p.limbs) {
    const s = l.s;
    // The near arm cradles the head when lying on the side. Offset
    // the shoulder from the floor and extend the arm along the mat.
    if (s < 0 && /^(flSideLying|bsc(097|098|293|491|496))/.test(id)) {
      l.shoulderP[1] = 7;
      l.wrist = [-111, 4, 1];
      l.elbow = [-81, 5, 3];
    }
    if (id === "bsc423") l.elbow = bend(l.shoulderP, l.wrist, [s, -0.26, 0], 31);
    if (/^flCrunch(Bicycle|Cross)$/.test(id)) {
      l.elbow = bend(l.shoulderP, l.wrist, [s, 0.09, 0.21], 30.5);
    }
    if (id === "flProneW") l.elbow = bend(l.shoulderP, l.wrist, [s, 0.15, -1], 31);
    if (/^flProneSnow$/.test(id)) {
      const out = unit(sub(l.wrist, l.shoulderP));
      l.wrist = add(l.shoulderP, mul(out, 60));
      l.elbow = add(l.shoulderP, mul(out, 30));
    }
    // A floor-contacting upper arm needs a lateral bend, not a
    // downward bend. Preserve wrist position and segment reach.
    if (l.elbow[1] < 5) {
      const a = l.shoulderP,
        b = l.wrist;
      const mid = mul(add(a, b), 0.5),
        side = unit([s * Math.abs(b[2] - a[2]), 0, -s * (b[0] - a[0]) * Math.sign(b[2] - a[2] || 1)]);
      const radial = sqrt(max(0, 30 ** 2 - (hypot(...sub(b, a)) * 0.5) ** 2));
      const target = add(mid, mul(side, radial));
      const blend = ease((5 - l.elbow[1]) / 4);
      l.elbow = add(mul(l.elbow, 1 - blend), mul(target, blend));
      l.elbow[1] = max(4.8, l.elbow[1]);
    }
  }
  if (id === "flSideLyingOpen") {
    const l = p.limbs[1];
    const sweep = rep(t);
    // Keep the pelvis on its side while the gaze leads the top arm.
    p.headAcross = add(mul(p.across, cos(1.37 * sweep)), [0, 0, -sin(1.37 * sweep)]);
    l.shoulderP = add(l.shoulderP, [0, -2 * sweep, -5.5 * sweep]);
    const theta = 1.48 - 2.79 * sweep;
    l.wrist = add(l.shoulderP, [0, 59 * cos(theta), 59 * sin(theta)]);
    l.elbow = bend(l.shoulderP, l.wrist, [1, 0, 0], 30);
  }
  if (["slam", "sideslam", "bsc403"].includes(id)) return slamPath(p, id, t, bend);
  if (id === "chop") return diagonalChop(p, t, bend);
  if (curl.test(id)) return curlPath(p, id, t);
  if (press.test(id)) return pushPath(p, id, t, bend);
  if (p.limbs.some((l) => l.load)) clearPlates(p, id, bend, t);
  if (
    [
      "bsc080",
      "flBridgeStandardSingle",
      "flBridgeSingleSingle",
      "flThrustStaggerSingle",
      "flThrustStandardSingle",
    ].includes(id)
  ) {
    const offset = [0, 5.5, -14];
    for (const part of p.gym) if (part[0] === "iron") part[1] = add(part[1], offset);
    for (const l of p.limbs) {
      l.wrist = add(l.wrist, offset);
      l.elbow = bend(l.shoulderP, l.wrist, [l.s * 0.72, -0.46, -0.7], 31);
    }
  }
  if (id === "dblunge" || id === "dbrfess" || id === "row") {
    for (const l of p.limbs)
      if (l.load) {
        l.wrist[0] += l.s * (id === "row" ? 3.3 : 1.4);
        l.elbow = bend(l.shoulderP, l.wrist, [l.s * 0.24, 0, -1], 31);
      }
  }
  return p;
}

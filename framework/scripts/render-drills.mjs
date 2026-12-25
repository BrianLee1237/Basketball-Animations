import { strideLength, strideTime } from "../../scripts/running.mjs";
import { courtDrillDurations } from "../../scripts/court-drills.mjs";
import { fundamentalDurations } from "../../scripts/fundamentals.mjs";
import { performance as bscMotion, motionTime, cut } from "./performance.mjs";
import { readFileSync as readIndex } from "node:fs";
const bscIndex = new Map(
  JSON.parse(readIndex("scripts/studio-selection.json", "utf8"))
    .added.filter((id) => /^bsc\d{3}$/.test(id))
    .map((id) => [id, Number(id.slice(3))]),
);
import { target, seconds, exercises } from "./strength-motion.mjs";
import { choreography } from "./court-motion.mjs";
import { shotId, drillId, drillDuration, formShotId, formShotDuration, movingShotDurations, trainingCourt, duration as shotDuration } from "../../scripts/shooting.mjs";
const courtDurations = {
  [shotId]: shotDuration,
  [drillId]: drillDuration,
  sideV: 1.1,
  [formShotId]: formShotDuration,
  ...fundamentalDurations,
  ...movingShotDurations,
  ...courtDrillDurations,
  frontV: 1.2,
  orbit: 2,
  hesitate: 2.3,
  pyramid: 2.2,
  backCross: 1.6,
  splitCross: 1.65,
  doubleCross: 2.2,
  tips: 0.8,
  slap: 1.2,
  waist: 1.9,
  headwrap: 1.8,
  kneewrap: 2.1,
  eight: 2.9,
  twin: 1.25,
  alternate: 1.3,
  twinside: 1.25,
  opposed: 1.35,
  twinlevels: 4.8,
  chestpass: 1.95,
  bouncepass: 2.25,
  pushpass: 2.2,
  dribblepass: 4.2,
  crossoverpass: 2.7,
  splitpass: 2.8,
  backpass: 2.8,
  onpass: 2.5,
  twinpass: 4.1,
  oneform: 2.7,
  setshot: 2.75,
  paint: 2.55,
  quickset: 2.8,
  pull: 3,
  pulltwo: 3.6,
  fakepull: 3.95,
  livepull: 3.35,
  lay: 2.55,
  samefoot: 2.55,
  insidehand: 2.6,
  powerlay: 2.7,
  hook: 2.8,
  fakehook: 3.65,
  jab: 2.5,
  tuck: 2.6,
  rip: 2.25,
  fake: 2.45,
  stepfake: 2.9,
  twoSlide: 5.5,
  zig: 3.5,
  contest: 2.5,
  closeout: 2.5,
  drop: 2.35,
  mirrorBall: 2.8,
  freeze: 2.5,
  backpedal: 1.8,
  burst: 1.8,
  kneedrib: 1.35,
  jogdrib: 1.5,
  skipdrib: 1.9,
  onepound: 1.5,
  onewrap: 2.15,
  ballhinge: 3.4,
  ballhold: 1.2,
  pullapart: 2.5,
  diagonal: 2.6,
  bandfront: 2.6,
  bandlat: 2.6,
  banddiag: 2.7,
  extrot: 2.9,
  introt: 2.8,
  bandrow: 2.65,
  widerow: 2.65,
  banddown: 2.8,
  bandhinge: 3.1,
  bandwalk: 2.8,
  pallof: 3.2,
  splitpallof: 3.2,
  highpallof: 3.25,
  wallslide: 3,
  scap: 2,
  proneI: 2.5,
  proneY: 2.5,
  proneT: 2.5,
  climber: 1.95,
  spider: 5,
  highplank: 3.2,
  plankrock: 2.5,
  bird: 3.4,
  birdtuck: 3.6,
  vhold: 2.6,
  twistball: 3.2,
  weaveball: 3.6,
  hydrant: 2.6,
  hipcircle: 2.8,
  rock: 2.9,
  groin: 2.8,
  quadwalk: 3,
  dorsi: 2.1,
  heel: 2.9,
  wallsit: 3.5,
  wide: 2.9,
  narrow: 2.8,
  stagger: 3,
  mbchest: 2.25,
  mbover: 2.5,
  mbside: 2.65,
  mbknee: 2.5,
  mbsit: 2.5,
  slam: 2.8,
  sideslam: 3.1,
  chop: 3,
  swingchop: 3.1,
  tuckjump: 2.55,
  splitjump: 2.8,
  boxjump: 3,
  incline: 2.9,
  renegade: 4.2,
  dstep: 3.2,
  rollcalf: 3.45,
  rollham: 3.65,
};
import { human, rigFrames } from "./athlete.mjs";
// Original motion and court; CC0 MakeHuman base. Run node scripts/prepare-athlete.mjs first.
// FFMPEG=/path/to/ffmpeg node scripts/render-drills.mjs [exercise ...]
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { once } from "node:events";
const dir = process.env.OUTPUT || "assets/workouts";
mkdirSync(dir, { recursive: true });
const encoder = process.env.FFMPEG || "ffmpeg";
let W = 1088, H = 816;
const TAU = Math.PI * 2;
const { cos, sin, max, min, sqrt, abs } = Math;
const add = (a, b) => a.map((v, i) => v + b[i]),
  mul = (a, k) => a.map((v) => v * k),
  sub = (a, b) => add(a, mul(b, -1));
const mid = (a, b, t = 0.5) => add(a, mul(sub(b, a), t));
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const up = [0, 1, 0],
  front = [0, 0, 1],
  side = [1, 0, 0];
const fabric = [190, 230, 60],
  skin = [158, 167, 180],
  dark = [40, 48, 62],
  shoe = [228, 238, 241],
  black = [19, 23, 29],
  bell = [255, 104, 43];
const skinTone = [166, 96, 67];
let depth = new Float32Array(W * H);
export let buf = Buffer.alloc(W * H * 3);
let project, view;
const opponentFabric = [235, 123, 89];
let defenderJersey = false;
function tri(a, b, c, col) {
  const [x, y] = a,
    dx = b[0] - x,
    dy = b[1] - y,
    ex = c[0] - x,
    ey = c[1] - y;
  const det = dx * ey - dy * ex;
  if (abs(det) < 0.001) return;
  const l = max(0, Math.ceil(min(x, b[0], c[0]))),
    r = min(W - 1, Math.floor(max(x, b[0], c[0])));
  const top = max(0, Math.ceil(min(y, b[1], c[1]))),
    bottom = min(H - 1, Math.floor(max(y, b[1], c[1])));
  for (let j = top; j <= bottom; j++)
    for (let i = l; i <= r; i++) {
      const v = ((i - x) * ey - (j - y) * ex) / det,
        w = (dx * (j - y) - dy * (i - x)) / det,
        u = 1 - v - w;
      if (min(u, v, w) < -0.00001) continue;
      const k = j * W + i,
        z = u * a[2] + v * b[2] + w * c[2];
      if (depth[k] >= z) continue;
      depth[k] = z;
      const shade = u * a[3] + v * b[3] + w * c[3],
        gloss = u * a[4] + v * b[4] + w * c[4];
      let rgb = col;
      if (!rgb) {
        const dx = u * a[5] + v * b[5] + w * c[5],
          y = u * a[6] + v * b[6] + w * c[6];
        const neck = 6.42 + dx * dx * 0.97,
          strap = 1.42 + 0.3 * (y - 5.42) ** 2;
        rgb = skinTone;
        if (y < 2.16 && y > -0.9 && dx < 2.5) rgb = y < -0.78 || dx > 2.14 ? fabric : y > 1.91 ? black : dark;
        if (y >= 2.16 && y < 7.32 && y < neck && dx < Math.min(2.38, strap))
          rgb =
            neck - y < 0.06 || strap - dx < 0.065 || y < 2.25 ? black : dx > 1.45 && y < 5.4 ? dark : fabric;
        if (rgb === fabric && y > 2.2 && y < 5.52) {
          const fold = 0.96 + 0.04 * sin(16 * y + 4 * dx) * cos(4 * y - dx);
          rgb = [185 * fold, 224 * fold, 64 * fold];
          if (y > 4.78 && y < 4.98 && abs(dx - (y - 4.78)) < 0.22) rgb = black;
        }
      }
      if (defenderJersey && ((rgb[1] > rgb[0] * 1.14 && rgb[2] < rgb[0] * 0.7) || rgb === fabric)) {
        rgb = opponentFabric;
      }
      for (let h = 0; h < 3; h++) buf[3 * k + h] = min(255, rgb[h] * shade + gloss);
    }
}
const key = unit([-0.45, 0.75, 0.75]),
  rim = unit([0.6, 0.7, -0.5]);
function solid(a, b, rings, color, aspect = 1, axis = side) {
  const n = unit(sub(b, a)),
    len = Math.hypot(...sub(a, b));
  const v = unit(cross(n, abs(dot(n, axis)) > 0.95 ? front : axis)),
    u = cross(v, n);
  let last;
  for (let j = 0; j < rings.length; j++) {
    const [t, r, col] = rings[j],
      lo = rings[max(0, j - 1)],
      hi = rings[min(rings.length - 1, j + 1)];
    const slope = (lo[1] - hi[1]) / ((hi[0] - lo[0]) * len || 1);
    const center = mid(a, b, t),
      row = [];
    for (let i = 0; i <= 20; i++) {
      const s = sin((TAU * i) / 20),
        c = cos((TAU * i) / 20);
      const p = project(add(center, add(mul(u, r * c), mul(v, r * s * aspect))));
      const normal = unit(add(add(mul(u, c), mul(v, s / aspect)), mul(n, slope)));
      const light = 0.42 + 0.65 * max(0, dot(key, normal)) + 0.15 * normal[1];
      const spec = 30 * max(0, dot(unit(add(key, view)), normal)) ** 24 + 60 * max(0, dot(normal, rim)) ** 4;
      row.push([...p, light, spec]);
      if (i && last) {
        tri(last[i - 1], last[i], row[i], col || color);
        tri(last[i - 1], row[i], row[i - 1], col || color);
      }
    }
    last = row;
  }
}
const orb = (p, r, color, h = r, d = r) =>
  solid(
    add(p, [0, -h, 0]),
    add(p, [0, h, 0]),
    Array.from({ length: 13 }, (_, i) => [(1 - cos((i * Math.PI) / 12)) / 2, r * sin((i * Math.PI) / 12)]),
    color,
    d / r,
  );
const tube = (a, b, r, col, r2 = r) =>
  solid(
    a,
    b,
    [
      [0, 0],
      [0.01, r],
      [0.99, r2],
      [1, 0],
    ],
    col,
  );

let lastCourtKey, background;
function court(yaw, span, center, shift, line, angle = 0.157) {
  const scale = H / span;
  view = [-sin(yaw) * cos(angle), sin(angle), cos(yaw) * cos(angle)];
  const horizontal = [cos(yaw), 0, sin(yaw)],
    vertical = cross(view, horizontal);
  project = (p) => [
    W / 2 + scale * (dot(horizontal, p) - shift),
    H / 2 - scale * (dot(vertical, p) - center),
    dot(view, p),
  ];
  depth.fill(-Infinity);
  const cache = [W, H, yaw, span, center, shift, line, angle].join("/");
  if (lastCourtKey === cache) {
    if (following) {
      // The player stays centred while the floor moves at stance speed.
      trainingFloor(camera, (moment.phase - 1) * durations[motion] * strideLength / strideTime);
    } else background.copy(buf);
    return;
  }
  lastCourtKey = cache;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = (i - W / 2) / scale + shift,
        z = ((j - H / 2) / scale - center) / sin(angle),
        r = x * x + z * z;
      const sheen = Math.exp(-((i - W / 2) ** 2 + (j - H * 0.47) ** 2) / 180000);
      let f = 23 + 31 * sheen;
      if (z > -275) {
        f += 21 * Math.exp(-r / 22000);
        if (abs(sqrt(r) - 107) < 1.3 || abs(abs(x) - 140) < 0.65) f += 20;
        if (abs(z % 40) < 1 || abs(x % 40) < 0.35) f += 3;
        if (line && abs(x) < 1.6) f += 95;
        f *= 1 - 0.37 * Math.exp((-x * x) / 3400 - (z * z) / 510);
      }
      const k = (j * W + i) * 3;
      buf[k] = f * 0.8;
      buf[k + 1] = f;
      buf[k + 2] = f * 1.07;
    }
  background = Buffer.from(buf);
}
function trainingFloor(camera, travel = 0) {
  const { freeThrowZ, baselineZ, laneHalfWidth, circleRadius, sidelineX,
    threePointRadius, cornerThreeX, hoopZ } = trainingCourt;
  const threePointJoin = hoopZ - Math.sqrt(threePointRadius ** 2 - cornerThreeX ** 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const wallLight = Math.exp(-((x / W - 0.42) ** 2 * 4 + (y / H - 0.48) ** 2 * 5));
      const floorPoint = camera.floorAt(x, y);
      let floor = 0;
      let wood = 0;
      let line = false;
      if (floorPoint) {
        const [px, , depthZ] = floorPoint;
        const pz = depthZ + travel;
        const absX = Math.abs(px);
        floor = Math.min(1, Math.max(0, (baselineZ + 150 - depthZ) / 45));
        const grainRow = Math.floor(px / 19);
        const grain = 3 * sin(pz * 0.096 + grainRow * 2.7) + 3 * sin(grainRow * 5.3);
        const seam = Math.abs(px / 19 - Math.round(px / 19)) < 0.025 ? 5 : 0;
        const inLane = pz >= freeThrowZ && pz <= baselineZ && absX <= laneHalfWidth;
        const laneEdge = pz >= freeThrowZ && pz <= baselineZ && Math.abs(absX - laneHalfWidth) < 2.54;
        const stripe = Math.abs(pz - freeThrowZ) < 2.54 && absX <= laneHalfWidth;
        const arc = pz <= freeThrowZ && Math.abs(Math.hypot(px, pz - freeThrowZ) - circleRadius) < 2.54;
        const baseline = Math.abs(pz - baselineZ) < 2.54 && absX <= sidelineX;
        const sideline = pz <= baselineZ && Math.abs(absX - sidelineX) < 2.54;
        const threePointArc = pz <= threePointJoin && Math.abs(Math.hypot(px, pz - hoopZ) - threePointRadius) < 2.54;
        const cornerThree = pz >= threePointJoin && pz <= baselineZ && Math.abs(absX - cornerThreeX) < 2.54;
        line = laneEdge || stripe || arc || baseline || sideline || threePointArc || cornerThree;
        wood = (inLane ? 89 : 135) + 42 * Math.exp(-Math.hypot(px * 0.65, pz - 65) / 520) + grain - seam;
      }
      buf[i] = (20 + 20 * wallLight) * (1 - floor) + (line ? 222 : wood * 1.04) * floor;
      buf[i + 1] = (26 + 23 * wallLight) * (1 - floor) + (line ? 225 : wood * 0.78) * floor;
      buf[i + 2] = (40 + 24 * wallLight) * (1 - floor) + (line ? 222 : wood * 0.55) * floor;
    }
  }
  background = Buffer.from(buf);
}

function trainingCameraFor(points, yaw, pitch, padding) {
  const right = [cos(yaw), 0, sin(yaw)];
  const outward = [-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)];
  const up = cross(outward, right);
  const target = [0, 165, 100];
  const nearest = Math.max(...points.map((point) => dot(sub(point, target), outward)));
  const cameraDistance = Math.max(1050, nearest + 400);
  const eye = add(target, mul(outward, cameraDistance));
  const projectPoint = (point) => {
    const delta = eye.map((value, axis) => point[axis] - value);
    const distance = -dot(delta, outward);
    return [dot(delta, right) / distance, dot(delta, up) / distance, -distance];
  };
  const coordinates = points.map(projectPoint);
  const horizontal = coordinates.map(([x]) => x);
  const vertical = coordinates.map(([, y]) => y);
  const bounds = (values) => [Math.min(...values), Math.max(...values)];
  const [left, rightEdge] = bounds(horizontal);
  const [bottom, top] = bounds(vertical);
  const shift = (left + rightEdge) / 2;
  const center = (bottom + top) / 2;
  const focal = Math.min(W / (rightEdge - left + 2 * padding / cameraDistance),
    H / (top - bottom + 2 * padding / cameraDistance));
  return {
    outward,
    project(point) {
      const [x, y, z] = projectPoint(point);
      return [W / 2 + focal * (x - shift), H / 2 - focal * (y - center), z];
    },
    floorAt(x, y) {
      const vertical = center + (H / 2 - y) / focal;
      const horizontal = shift + (x - W / 2) / focal;
      const yDirection = -outward[1] + up[1] * vertical;
      if (yDirection >= -0.000001) return null;
      const distance = -eye[1] / yDirection;
      return [
        eye[0] + distance * (-outward[0] + up[0] * vertical + right[0] * horizontal),
        0,
        eye[2] + distance * (-outward[2] + up[2] * vertical + right[2] * horizontal),
      ];
    },
  };
}
function weight(p, axis = front) {
  const point = (v) => add(p, mul(axis, v));
  tube(point(-13), point(13), 1.8, shoe);
  for (const s of [-1, 1]) {
    tube(point(7 * s), point(14 * s), 8.7, black);
    tube(point(9 * s), point(12 * s), 9, bell);
    tube(point(14 * s), point(14.7 * s), 5, bell);
  }
}
function bend(a, b, guide, length) {
  const delta = sub(b, a),
    n = unit(delta);
  const plane = unit(sub(guide, mul(n, dot(n, guide))));
  return add(mid(a, b), mul(plane, sqrt(max(0, length ** 2 - dot(delta, delta) / 4))));
}
function sneaker({ foot, heel = 0, yaw = 0 }) {
  const toe = [sin(yaw) * cos(heel), -sin(heel), cos(yaw) * cos(heel)],
    sole = [-sin(yaw) * sin(heel), -cos(heel), -cos(yaw) * sin(heel)],
    lateral = [cos(yaw), 0, -sin(yaw)];

  const at = (x, h, z) => add(add(add(foot, mul(lateral, x)), mul(sole, h)), mul(toe, z));
  solid(
    at(0, 1, -6),
    at(0, 2, 18),
    [
      [0, 3],
      [0.12, 5.4],
      [0.38, 5.6],
      [0.7, 5.35],
      [0.89, 4.93],
      [1, 1],
    ],
    shoe,
    0.76,
  );
  solid(
    at(0, 5.5, -6),
    at(0, 5.5, 18),
    [
      [0, 2.8],
      [0.1, 5.65],
      [0.7, 5.8],
      [0.9, 5],
      [1, 2],
    ],
    dark,
    0.34,
  );
  tube(at(0, -2, 0), at(0, 2, 0), 5.36, shoe);
  for (const dx of [-1, 1]) {
    tube(at(5.22 * dx, 3, 0), at(5.1 * dx, 1, 7), 0.84, dark);
    tube(at(5.31 * dx, 3, -3), at(5.33 * dx, 2, 3), 0.85, fabric);
  }
  for (let j = 4; j < 11; j += 2) tube(at(-3, -2, j), at(3, -2, j), 0.47, dark);
}
function basketball(ball, med, spin = 0) {
  if (ball) {
    orb(ball, 11.8, med ? [92, 129, 175] : [225, 96, 24]);
    for (const [a, b] of [
      [side, front],
      [side, up],
      [up, front],
    ]) {
      const seam = (t) => {
        const [x, y, z] = add(mul(a, 11.78 * cos(t)), mul(b, 11.78 * sin(t)));
        return add(ball, [x, y * cos(spin) - z * sin(spin), y * sin(spin) + z * cos(spin)]);
      };
      for (let j = 0; j < 24; j++) tube(seam((j * TAU) / 24), seam(((j + 1) * TAU) / 24), 0.29, black);
    }
  }
}
function shadeContact(p, amount) {
  const [x, y] = project([p[0], 0, p[2]]);
  for (let j = max(0, Math.round(y) - 16); j < min(H, Math.round(y) + 16); j++)
    for (let i = max(0, Math.round(x) - 74); i < min(W, Math.round(x) + 74); i++) {
      const k = j * W + i;
      if (depth[k] !== -Infinity) continue;
      const f = 1 - amount * Math.exp(-((i - x) ** 2 / 1600 + (j - y) ** 2 / 44));
      for (let h = 0; h < 3; h++) buf[3 * k + h] *= f;
    }
}
function drawBox(origin, width, height, depth, color) {
  const size = [width, height, depth];
  for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
    for (const side of [-1, 1]) {
      const face = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
        const point = [...origin];
        point[i] += size[i] * a * 0.5;
        point[j] += size[j] * b * 0.5;
        point[k] += size[k] * side * 0.5;
        return [...project(point), k === 1 ? 1.32 : k === 0 ? 0.65 : 0.88, 1];
      });
      tri(face[0], face[1], face[2], color);
      tri(face[0], face[2], face[3], color);
    }
  }
}
function drawPose(pose, model) {
  for (const leg of pose.limbs) {
    shadeContact(leg.foot, 0.74 * Math.exp(-Math.max(0, leg.foot[1] - 11) / 14));
    if (leg.wrist[1] < 15) shadeContact(leg.wrist, 0.62);
  }
  if (pose.hip[1] < 32) shadeContact(pose.hip, 0.58);

  for (const leg of pose.limbs) {
    sneaker(leg);
    if (leg.load) weight(leg.wrist, leg.load);
  }
  for (const p of pose.balls) basketball(p, pose.med, pose.ballSpin);
  for (const { o, w, h, d } of pose.props ?? []) drawBox(o, w, h, d, skin);
  for (const [a, b, r = 0.95, aspect] of pose.lines ?? []) {
    if (aspect)
      solid(
        a,
        b,
        [
          [0, 0],
          [0.03, r],
          [0.97, r],
          [1, 0],
        ],
        dark,
        aspect,
      );
    else tube(a, b, r, r === 8 ? [85, 157, 139] : r > 1 ? skin : bell);
  }

  defenderJersey = Boolean(pose.defending);
  human(pose, project, view, tri, orb, tube, model);
  defenderJersey = false;
}
import { coachPose } from "./coach-rig.mjs";

// Preserve authored positions and pose timing outside high-velocity transitions.
// Resample the phase, not joint coordinates: interpolation of world positions
// would shrink limbs, drift grips and break planted feet.
const timing = new Map();
function phaseAt(id, time) {
  if (!timing.has(id)) {
    const n = Math.round(durations[id] * 30) * 4;
    const cumulative = [0];
    let prev = rawFigure(id, 0, true);
    for (let i = 1; i <= n; i++) {
      const p = rawFigure(id, i / n, true);
      let travel = 0;
      for (let j = 0; j < 2; j++)
        for (const k of ["elbow", "wrist", "knee", "foot"]) {
          const a = p.limbs[j][k],
            b = prev.limbs[j][k];
          travel = Math.max(travel, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
        }
      cumulative.push(cumulative[i - 1] + Math.max(1.95, travel));
      prev = p;
    }
    timing.set(id, cumulative);
  }
  const d = timing.get(id);
  const target = time * d.at(-1);
  let lo = 0,
    hi = d.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (d[mid] < target) lo = mid;
    else hi = mid;
  }
  return (lo + (target - d[lo]) / (d[hi] - d[lo])) / (d.length - 1);
}
const paced = new Set([
  "bsc430",
  "bsc433",
  "bsc440",
  "bsc441",
  "bsc443",
  "bsc444",
  "bsc447",
  "bsc448",
  "bsc449",
  "bsc450",
  "slam",
  "tuckjump",
  "splitjump",
  "boxjump",
  "loLateralJumpAndStick",
  "loDiagonalJumpAndStick",
  "loSingleLegVerticalJumpAndStick",
  "loSingleLegLateralJumpAndStick",
  "loDiagonalSingleLegJumpAndStick",
  "loSplitStanceJumpAndStick",
  "stick",
  "broad",
  "jumpreach",
  "jump",
  "knees",
]);
import { fitShoes } from "./foot-rig.mjs";
export function figure(id, t, sample = false) {
  if (sample && paced.has(id)) t = phaseAt(id, t);
  const p = rawFigure(id, t, sample);
  return sample ? fitShoes(coachPose(id, t, p, bend), bend, id) : p;
}
function rawFigure(id, t, sample = false) {
  if (bscIndex.has(id)) return bscMotion(bscIndex.get(id), t, bend, target);
  if (exercises.has(id)) return target(exercises.get(id), t, bend);
  if (Object.hasOwn(courtDurations, id)) {
    const pose = choreography(id, t, bend);
    if (!sample) {
      court(pose.yaw, pose.span, pose.center, pose.shift, false);
      drawPose(pose);
    }
    return pose;
  }
  // Static squat start -> takeoff -> flight -> absorb -> reset.
  if (id === "jump") {
    const ease = (x) => (1 - cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
    t =
      t < 0.18
        ? 0.75
        : t < 0.34
          ? 0.75 + 0.25 * ease((t - 0.18) / 0.16)
          : t < 0.61
            ? (t - 0.34) / 0.54
            : t < 0.76
              ? 0.5 + 0.164 * ease((t - 0.61) / 0.15)
              : t < 0.87
                ? 0.664 - 0.164 * ease((t - 0.76) / 0.11)
                : 0.5 + 0.25 * ease((t - 0.87) / 0.13);
  }
  const wave = (1 - cos(TAU * t)) * 0.5,
    q = sin(TAU * t),
    alt = cos(TAU * t);
  const is = (x) => x.split(" ").includes(id);
  const ground = is("plank pushup row bridge slowpush kneepush highlift toetap dipleg onebridge");
  let lean = 0,
    hip = [0, 96, 0],
    yaw = 0.64,
    span = 218,
    center = 92,
    shift = 0;
  const lunge = is("lunge dblunge"),
    hop = is("hop skate");
  const squat = is("squat dbsquat stance jump ballSquat");
  const dip = id === "jump" ? max(0, -q) : id === "stance" ? min(1, wave * 4) * 0.5 : squat ? wave : 0;
  const air =
    id === "jump"
      ? max(0, q) * 32
      : id === "pogo"
        ? wave * 12
        : id === "jacks"
          ? q * q * 6
          : hop
            ? abs(q) * 13
            : 0;
  hip = [0, 96 - dip * 31 + air, -dip * 22];
  lean = 0.45 * dip;
  if (id === "jump") {
    span = 277;
    center = 121;
    yaw = 0.78;
  }
  if (id === "press" || id === "jacks") {
    span = 267;
    center = 116;
    yaw = 0.22;
  }
  if (id === "knees") {
    hip[1] += abs(alt) * 4;
    yaw = 0.94;
  }
  if (lunge) {
    hip = [0, 96 - 37 * wave, -17 * wave];
    lean = 0.14 * wave;
    yaw = 1.12;
  }
  // Three grounded lead-and-follow steps in each direction.
  const travel = t < 0.5 ? -1 : 1,
    stride = (t * 6) % 3;
  if (id === "shuffle") {
    hip = [travel * (32 * stride - 48), 74 + 3 * abs(sin(stride * TAU)), -14];
    lean = 0.32;
    yaw = 0.05;
    center = 85;
  }
  if (hop) {
    hip = [(id === "hop" ? 13 : 55) * alt, 85 + air, -10];
    lean = 0.26;
    yaw = 0.14;
    center = 91;
  }
  if (is("reach rdl")) {
    hip = [0, 96 - 10 * wave, -14 * wave];
    lean = 1.21 * wave;
    yaw = 1.18;
    shift = 12;
  }
  if (id === "balance") {
    hip = [0, 95, 0];
    yaw = 0.38;
  }
  if (ground) {
    span = 172;
    center = 55;
    yaw = 1.28;
    shift = 0;
  }
  if (id === "row") {
    hip = [0, 93, -12];
    lean = 1.32;
    center = 65;
    span = 169;
    shift = 9;
  }
  const push = is("pushup slowpush kneepush highlift"),
    bridge = is("bridge onebridge"),
    prone = is("plank pushup slowpush kneepush highlift dipleg toetap");
  // Anchor each drill to the court before solving knee and elbow flexion.
  const split = is("split dbsplit rfess dbrfess iso");
  const raised = is("rfess dbrfess"),
    strideForward = is("forward dbforward overhead");
  const sideways = is("lateral dblateral"),
    platform = is("stepup dbstep");
  const single = is("kickstand longreach singlerdl"),
    calf = is("calf onecalf dbcalf");
  const loadLegs = is("dbsplit dbrfess dbforward dblunge dblateral dbstep dbcalf singlerdl carry");
  const isHold = min(1, 4 * wave);
  const flex = id === "iso" ? isHold : wave;
  if (split || strideForward) {
    const slide = strideForward ? min(wave * 2.4, 1) : 1;
    hip = [0, 89 - 31 * flex, (-25 + 3 * flex) * slide + (strideForward ? 78 * wave : 0)];
    if (strideForward) {
      hip[1] = 96 - 36 * wave;
      hip[2] = 54 * wave;
    }
    lean = 0.16 * flex;
    yaw = 1.05;
    shift = strideForward ? 26 : -19;
    if (id === "overhead") {
      span = 268;
      center = 118;
    }
  }
  if (sideways) {
    hip = [-50 * wave, 96 - 29 * wave, -19 * wave];
    lean = 0.46 * wave;
    shift = -30;
    yaw = 0.23;
  }
  const climb = min(1, max(0, (wave - 0.27) / 0.73));
  if (platform) {
    hip = [0, 96 + 28 * climb, 39 * climb];
    yaw = 1.16;
    span = 252;
    center = 107;
    shift = 16;
    lean = 0.35 * sin(Math.PI * climb);
  }
  if (calf) {
    hip[1] += 9 * wave;
    hip[2] += 4 * wave;
    yaw = 1.13;
  }
  if (single || id === "hinge") {
    hip = [0, 96 - 11 * wave, -17 * wave];
    lean = (id === "hinge" ? 1 : 1.21) * wave;
    yaw = 1.21;
    shift = 5;
  }
  if (is("onesquat hiplock")) {
    hip = [0, 95 - (id === "onesquat" ? wave * 26 : 0), id === "onesquat" ? -18 * wave : 0];
    lean = id === "onesquat" ? 0.44 * wave : 0;
    yaw = 0.88;
  }
  if (id === "squatpress") {
    yaw = 0.35;
    span = 260;
    center = 116;
    lean = max(0, q) * 0.42;
    hip = [0, 96 - 33 * max(0, q), -22 * max(0, q)];
  }
  if (is("hammer fly raise")) {
    yaw = id === "fly" ? 1 : 0.59;
    span = 227;
    center = 91;
  }
  if (id === "fly") {
    hip = [0, 56, -16];
    lean = 1.18;
    center = 61;
    span = 163;
  }
  if (id === "hammer") {
    hip = [0, 56, -16];
    center = 76;
    span = 177;
  }
  if (id === "carry") {
    yaw = 0.66;
    span = 232;
    hip[1] -= 2 * abs(alt);
  }
  const moving = is("fire butt jog march skip"),
    walk = is("open kneehug swing sideSwing kick scoop oblique"),
    handles = is("low midball cross toss ballline");
  const lines = is("twohop forehop twoside ballline");
  const height = id === "low" ? 47 : id === "midball" ? 88 : 69;
  let ball = null;
  if (lines) {
    const fore = is("twohop forehop");
    hip = [fore ? 0 : 16 * alt, 89 + 11 * abs(q), fore ? 22 * alt - 7 : -7];
    yaw = fore ? 1.17 : 0.08;
    lean = 0.21;
  }
  if (id === "tandem") {
    yaw = 1.08;
  }
  if (moving) {
    hip = [0, id === "fire" ? 77 : 94 + abs(alt) * (id === "skip" ? 11 : 3), id === "fire" ? -13 : 0];
    lean = id === "fire" ? 0.32 : 0.12;
    yaw = id === "fire" ? 0.25 : 1.04;
  }
  if (walk) {
    yaw = id === "sideSwing" || id === "open" || id === "oblique" ? 0.13 : 1;
    if (id === "oblique") {
      hip[1] -= 4 * wave;
      span = 241;
      center = 102;
    }
    if (id === "scoop") {
      hip = [0, 96 - 13 * wave, -11 * wave];
      lean = 1.13 * wave;
    }
  }
  if (id === "ankle") {
    hip = [0, 81 - 9 * wave, 17 * wave];
    yaw = 1.33;
  }
  const spring = is("broad stick jumpreach");
  const flight = min(1, max(0, (t - 0.25) / 0.33)),
    leap = 4 * flight * (1 - flight);
  const landing = min(1, max(0, (t - 0.58) * 6));
  const springLoad = t < 0.25 ? sin(Math.PI * t * 4) : sin(Math.PI * landing);
  const travelZ = id === "jumpreach" ? 0 : 84 * flight - 42;
  if (spring) {
    const dir = id === "jumpreach" ? 0 : 1;

    hip = [0, 93 - 24 * springLoad + 29 * leap, travelZ - 19 * springLoad];
    lean = 0.38 * springLoad;
    yaw = dir ? 1.21 : 0.43;
    span = 278;
    center = 120;
  }

  if (handles) {
    yaw = 0.06;
    if (is("low midball cross")) {
      hip = [0, id === "low" ? 60 : 74, id === "low" ? -24 : -15];
      lean = id === "low" ? 0.92 : 0.43;
      ball = [id === "cross" ? 44 * alt : -47, 12 + (height - 12) * (1 - q * q), id === "cross" ? 56 : 46];
    }
    if (id === "toss") {
      ball = [0, 124 + 70 * wave, 37];
      span = 249;
      center = 107;
      yaw = 0.82;
    }
    if (id === "ballline") ball = [hip[0] - 42, 12 + 74 * alt * alt, 26];
  }
  if (id === "ballSquat") {
    yaw = 0.74;
    ball = add(hip, [0, 42, 27 + 20 * wave]);
  }
  let shoulder = add(hip, [0, 53 * cos(lean), 53 * sin(lean)]);
  if (id === "oblique") shoulder = add(hip, [18 * wave, 53 - 5 * wave, 0]);
  if (prone) {
    const h = push
      ? 64 -
        (id === "highlift"
          ? 0
          : id === "slowpush"
            ? (1 - cos(Math.PI * (t < 0.76 ? t / 0.76 : (1 - t) / 0.24))) / 2
            : wave) *
          38
      : 32;
    shoulder = [0, h, 52];
    hip = [0, h - (h - 9) * 0.36, 52 - sqrt(53 ** 2 - ((h - 9) * 0.36) ** 2)];
  }
  if (bridge) {
    shoulder = [0, 12, -50];
    hip = [0, 12 + 29 * wave, -50 + sqrt(53 ** 2 - (29 * wave) ** 2)];
    yaw = -1.34;
  }
  if (id === "bench") {
    hip = [0, 52, -13];
    shoulder = [0, 52, -66];
    span = 190;
    center = 67;
    yaw = -1.01;
    shift = 14;
  }
  if (!sample) court(yaw, span, center, shift, id === "hop" || is("ballline twoside"));

  const along = unit(sub(shoulder, hip));
  const ahead = cross(side, along);
  // Bench for supported row
  if (!sample && id === "row") {
    tube([8, 42, -75], [8, 42, 55], 5, dark, 5);
    solid(
      [8, 42, -75],
      [8, 42, 55],
      [
        [0, 0],
        [0.015, 17],
        [0.985, 17],
        [1, 0],
      ],
      skin,
      0.28,
    );
    for (const z of [-62, 39]) tube([8, 0, z], [8, 40, z], 3, skin);
  }

  if (!sample && (raised || platform || is("bench hammer fly"))) {
    const h = raised || platform ? 28 : 39;
    const z = raised ? -88 : platform ? 50 : id === "bench" ? -40 : -30;
    const width = platform || raised ? 39 : 17;
    const len = id === "bench" ? 58 : 22;
    solid(
      [0, h - 4, z - len],
      [0, h - 4, z + len],
      [
        [0, 0],
        [0.01, width],
        [0.99, width],
        [1, 0],
      ],
      dark,
      4 / width,
    );
    for (const e of [-1, 1])
      for (const j of [-1, 1]) {
        const x = j * width * 0.75;
        tube([x, 0, z + len * 0.8 * e], [x, h - 4, z + len * 0.8 * e], 2.6, skin);
      }
  }
  if (!sample && is("sideSwing")) {
    tube([-56, 136, 56], [56, 136, 56], 2.3, skin);
    for (const x of [-53, 53]) tube([x, 0, 56], [x, 136, 56], 2, dark);
  }
  const limbs = [];
  const face =
    bridge || id === "bench"
      ? [0, 0, -1]
      : prone || id === "row"
        ? along
        : unit(add(along, mul(ahead, -0.48 * lean)));
  for (const s of [-1, 1]) {
    const shoulderP = add(shoulder, [s * 20, -0.7, 0]);
    const pelvis = add(hip, [s * 9, 0, 0]);
    let foot = [s * 16, 8 + air, 0],
      knee,
      heel = 0;
    if (lunge && s === 1) {
      foot = [12, 8 + wave * 7 + abs(q) * 8, -wave * 78];
      heel = wave * 0.86;
    }
    if (id === "jacks") foot[0] = s * (11 + 24 * wave);
    if (id === "shuffle") {
      const phase = min(1, max(0, (stride % 1) * 2 - (s === travel ? 0 : 1)));
      const position = Math.floor(stride) + 0.5 - 0.5 * cos(Math.PI * phase);
      foot = [travel * (32 * position - 48) + s * 22, 8 + 8 * sin(Math.PI * phase), 0];
    }
    if (hop) {
      const lifted = max(0, -s * alt);
      foot = [hip[0] + s * (11 - 12 * lifted), 8 + air + lifted * 23, -lifted * 27];
      if (id === "hop") foot = s < 0 ? [hip[0] - 5, 8 + air, 0] : [hip[0] + 10, 8 + air + 22, -28];
    }
    if (is("balance reach") && s > 0) {
      const raise = id === "balance" ? min(1, wave * 4) : wave;
      foot = [12, 8 + raise * (id === "reach" ? 67 : 40), id === "reach" ? -95 * raise : 34 * raise];
    }
    if (is("balance reach") && s < 0) foot[0] = -5;
    if (id === "knees") {
      const raise = max(0, s * q);
      foot = [s * 10, 8 + raise * 46 + abs(alt) * 4, 35 * raise];
    }
    if (prone) {
      foot = [s * 11, 16, hip[2] - sqrt(88 ** 2 - (hip[1] - 16) ** 2)];
      heel = 1.38;
    }
    if (id === "plank") {
      const down = max(0, 1 - 5 * wave);
      knee = mid(mid(pelvis, foot), [s * 11, 6, hip[2] - 40], down);
      foot[2] += 7 * down;
    }
    if (bridge) {
      foot = [s * 13, 8, 53];
      knee = bend(pelvis, foot, up, 44.5);
    }
    if (id === "row") {
      foot = s > 0 ? [10, 52, -54] : [-33, 8, -11];
      if (s > 0) knee = [10, 52, -11];
    }

    if (split && s > 0) {
      foot = [11, raised ? 45 : 17, -80];
      heel = raised ? 1.5 : 1;
    }
    if (strideForward) {
      if (s < 0) foot = [-12, 8 + 9 * abs(q), wave * 77];
      else {
        heel = wave * 0.92;
        foot = [12, 8 + 9 * wave, 0];
      }
    }
    if (sideways) {
      foot = [s * 14 - (s < 0 ? wave * 57 : 0), 8 + (s < 0 ? 7 * abs(q) : 0), 0];
    }
    if (platform) {
      if (s < 0) foot = [-11, 36, 45];
      else foot = [11, 8 + 34 * min(1, climb * 2), 40 * climb];
    }
    if (calf) {
      if (s > 0 && id !== "calf") foot = [9, 38, -24];
      else {
        heel = wave * 0.67;
        foot = [s * (id === "calf" ? 13 : 4), 8 + 9 * wave, 4 * wave];
      }
    }
    if (single || is("onesquat hiplock")) {
      if (s < 0) foot[0] = -6;
      else if (id === "kickstand") {
        foot = [10, 14, -32];
        heel = 0.66;
      } else if (id === "onesquat") foot = [10, 21, -22 - 39 * wave];
      else if (id === "hiplock") foot = [9, 8 + 44 * isHold, 36 * isHold];
      else foot = [10, 14 + 61 * wave, -7 - 92 * wave];
    }
    if (id === "kneepush") {
      knee = [s * 10, 6, hip[2] - sqrt(max(0, 44.6 ** 2 - (hip[1] - 6) ** 2))];
      foot = [s * 11, 32, knee[2] - 36];
      heel = 1.13;
    }
    if (is("dipleg highlift") && s < 0) foot[1] += 25 * wave;
    if (id === "toetap" && s < 0) {
      foot[0] -= wave * 30;
      foot[1] += abs(q) * 6;
      foot[2] += 6 * wave;
    }
    if (id === "onebridge" && s < 0) {
      knee = add(hip, [s * 10, 12, 41]);
      foot = add(knee, [0, 13, 42]);
      heel = -1.13;
    }
    if (id === "bench") {
      foot = [s * 24, 8, 38];
      knee = bend(pelvis, foot, up, 44.6);
    }
    if (is("fly hammer")) {
      foot = [s * 25, 8, 26];
      knee = bend(pelvis, foot, up, 44.6);
    }
    if (id === "carry") foot = [s * 10, 8 + 10 * max(0, s * q), s * 26 * alt];
    if (lines) {
      foot = [hip[0] + s * 11, 8 + abs(q) * 11, hip[2] + 7];
      if (is("forehop ballline") && s > 0) {
        foot[1] += 25;
        foot[2] -= 31;
      }
    }
    if (spring) {
      const z = travelZ;
      foot = [s * 15, 8 + 29 * leap, z];
      if (id === "stick" && s > 0) {
        foot[1] += 27;
        foot[2] -= 34;
      }
    }
    if (id === "ankle") foot = [s * 11, 8, s > 0 ? -27 : 28];
    if (id === "tandem") foot = [s * (4 - 3 * isHold), 8, s * 14];
    if (walk && s > 0) {
      if (id === "open") {
        knee = add(pelvis, mul(unit([1 + 34 * wave, -44 + 43 * wave, 21 * abs(q)]), 44));
        foot = add(knee, [0, -44, 0]);
      }
      if (id === "kneehug" || id === "oblique") foot = [11, 8 + 56 * wave, 38 * wave];
      if (id === "swing" || id === "kick") {
        const a = id === "swing" ? q * 1.02 : wave * 1.23;
        foot = [11, 96 - 88 * cos(a), 88 * sin(a)];
      }
      if (id === "sideSwing")
        foot = [12 + 65 * sin(0.89 * q), 95 - 86 * cos(0.77 * q) + 6 * max(0, -q), 24 + max(0, -q) * 14];
      if (id === "scoop") {
        foot = [12, 8, 35 * wave];
        heel = -0.55 * wave;
      }
    }
    if (walk && s < 0) foot[0] = -6;
    if (moving) {
      const h = max(0, s * q);
      foot = [
        s * 10,
        8 + h * { butt: 54, jog: 23, fire: 8, march: 41, skip: 45 }[id] + abs(alt) * (id === "skip" ? 10 : 0),
        h * { butt: -37, jog: -17, fire: 3, march: 38, skip: 38 }[id],
      ];
    }
    if (is("low midball cross")) foot[0] = s * 31;
    foot[1] = max(foot[1], 7.55 * abs(cos(heel)) + max(-6 * sin(heel), 18 * sin(heel)));
    knee ??= bend(pelvis, foot, [s * 0.11, 0, 1], 44.6);
    let elbow,
      wrist,
      load = null;
    const aim = (a, dist = 31) => [0, -cos(a) * dist, sin(a) * dist];
    if (is("knees skate shuffle lunge")) {
      const swing = id === "knees" ? -s * q : lunge ? s * wave : id === "shuffle" ? 0.5 : s * alt;
      elbow = add(shoulderP, aim(0.84 * swing));
      wrist = add(elbow, aim(1.5 + 0.75 * swing));
    } else if (is("squat stance jump pogo")) {
      const theta =
        id === "jump" ? (q > 0 ? 1.5 + q * 1.46 : 1.5 + q * 2.4) : id === "pogo" ? 0.08 : 0.24 + dip * 1.29;
      elbow = add(shoulderP, aim(theta));
      wrist = add(elbow, aim(theta + 0.09, 30));
    } else if (id === "jacks") {
      const off = [s * 31 * sin(0.18 + wave * 2.65), -31 * cos(0.18 + wave * 2.65), 1];
      elbow = add(shoulderP, off);
      wrist = add(elbow, off);
    } else if (prone) {
      if (push) {
        wrist = [s * 23, 5, 51];
        elbow = bend(shoulderP, wrist, [s * 0.55, 0, -1], 30);
      } else {
        elbow = [s * 20, 5, 52];
        wrist = [s * 17, 4, 82];
      }
    } else if (bridge) {
      elbow = [s * 22, 6, -20];
      wrist = [s * 25, 5, 10];
    } else if (id === "row") {
      wrist = s < 0 ? [-24, shoulderP[1] - 60 + wave * 38, shoulderP[2] - wave * 22] : [12, 52, 42];
      elbow = bend(shoulderP, wrist, [s * 0.1, 0, -1], 30);
      if (s < 0) load = front;
    } else if (id === "press") {
      elbow = add(shoulderP, [s * 26 * (1 - wave), -14 + 44 * wave, 7]);
      wrist = add(elbow, [-s * 5 * (1 - wave), 29, 0]);
      load = side;
    } else if (id === "curl") {
      elbow = add(shoulderP, [s * 4, -31, 2]);
      wrist = add(elbow, aim(0.1 + 2.3 * wave, 29));
      load = side;
    } else if (is("rdl dbsquat")) {
      wrist = add(shoulderP, [s * 7, -60, id === "rdl" ? -wave * 13 : 0]);
      elbow = bend(shoulderP, wrist, [0, 0, -1], 30.4);
      load = id === "rdl" ? side : front;
    } else {
      elbow = add(shoulderP, [s * 7, -30, 0]);
      wrist = add(elbow, [s * 4, -28, 7]);
    }

    if (loadLegs) {
      wrist = add(shoulderP, [s * 9, -60, 0]);
      elbow = bend(shoulderP, wrist, [0, 0, -1], 30.6);
      load = front;
    } else if (id === "bench") {
      wrist = add(shoulderP, [s * (12 - 9 * wave), 26 + 35 * wave, 12 - 10 * wave]);
      elbow = bend(shoulderP, wrist, [s, -0.5, 0.52], 31);
      load = side;
    } else if (is("hammer raise fly")) {
      const a = id === "hammer" ? 0.12 : id === "raise" ? 1.45 * wave : 0;
      const dir = id === "fly" ? [s * 26 * wave, -Math.sqrt(900 - 676 * wave * wave), 0] : aim(a, 30);
      elbow = add(shoulderP, dir);
      wrist = add(
        elbow,
        id === "hammer"
          ? aim(0.24 + 2.18 * wave, 30)
          : id === "fly"
            ? add(dir, [0, 0, 6])
            : aim(a + 0.13, 30),
      );
      load = id === "raise" ? side : front;
    } else if (id === "squatpress") {
      const p = max(0, -q);
      wrist = add(shoulderP, [s * 3, 14 + 46 * p, 14 * (1 - p)]);
      elbow = bend(shoulderP, wrist, [s * 0.76, -1, 0.2], 30.7);
      load = side;
    } else if (id === "overhead" || id === "longreach") {
      elbow = add(shoulderP, mul(along, 30));
      wrist = add(elbow, mul(along, 29));
    } else if (split || strideForward || sideways || id === "onesquat") {
      wrist = add(shoulderP, [-s * 14, -8, 30]);
      elbow = bend(shoulderP, wrist, [s * 0.26, -1, 0], 30);
    } else if (id === "hiplock") {
      elbow = add(shoulderP, aim(-s * isHold));
      wrist = add(elbow, aim(1.55 - 0.75 * s * isHold));
    } else if (calf || id === "hinge" || id === "kickstand") {
      elbow = add(shoulderP, aim(0.08));
      wrist = add(elbow, aim(0.12));
    }
    if (spring) {
      const theta = 0.25 + 2.74 * leap - 1.35 * (t < 0.25 ? springLoad : -springLoad);
      elbow = add(shoulderP, aim(theta));
      wrist = add(elbow, aim(theta + 0.1));
    }
    if (moving) {
      const a = -s * q * (id === "fire" ? 0.31 : 0.88);
      elbow = add(shoulderP, aim(a));
      wrist = add(elbow, aim(1.6 + a));
    }
    if (walk || lines || is("tandem ankle")) {
      wrist = add(shoulderP, [s * 14, -54, 14]);
      if (id === "kneehug") wrist = mid(wrist, [11 + s * 7, 104, 48], wave);
      if (id === "kick" && s < 0) wrist = mid(wrist, [0, 137, 54], wave);
      if (id === "open") wrist = [s * 14, 131, 29];
      if (id === "sideSwing") wrist = [s * 21, 138, 56];
      if (id === "scoop") wrist = add(shoulderP, aim(0.41 * q, 58));
      if (id === "oblique") {
        wrist = add(shoulderP, [-s * 10, 18, 5]);
      }
      if (id === "ankle") wrist = add(shoulderP, [-s * 13, -8, 28]);
      elbow = bend(shoulderP, wrist, [s * 0.56, -1, 0.1], 31);
    }

    if (ball) {
      if (id === "ballSquat") {
        wrist = add(ball, [s * 11, -5, -4]);
      } else if (id === "toss") {
        wrist = [s * 10, 116 + 23 * wave, 36 + 15 * wave];
      } else if (s < 0 || id === "cross") {
        const active = id === "cross" ? max(0, s * alt) : abs(alt);
        wrist = [
          hip[0] + s * (32 + 12 * active),
          (id === "ballline" ? 86 : height) + 3 + 10 * active,
          ball[2] - 4,
        ];
      } else wrist = add(shoulderP, [s * 28, -27, 21]);
      elbow = bend(shoulderP, wrist, [s * 0.36, -0.45, -1], 30.5);
    }

    if (Math.hypot(...sub(wrist, shoulderP)) > 62) {
      wrist = add(shoulderP, mul(unit(sub(wrist, shoulderP)), 62));
      elbow = mid(shoulderP, wrist);
    }
    limbs.push({
      s,
      pelvis,
      knee,
      foot,
      heel,
      shoulderP,
      elbow,
      wrist,
      load,
      grip: prone ? front : bridge ? front : null,
    });
  }
  if (!sample && is("forehop twohop")) tube([-48, 0.1, 0], [48, 0.1, 0], 0.82, shoe);
  const pose = {
    hip,
    shoulder,
    face,
    limbs,
    across: side,
    balls: ball ? [ball] : [],
    yaw,
    span,
    center,
    shift,
  };
  if (!sample) drawPose(pose);
  return pose;
}
export const durations = {
  ...Object.fromEntries([...bscIndex].map(([id, n]) => [id, motionTime(n)])),
  ...courtDurations,
  ...Object.fromEntries(Array.from(exercises, ([id, row]) => [id, seconds(row)])),
  ...{
    split: 2.6,
    dbsplit: 2.6,
    rfess: 2.7,
    dbrfess: 2.7,
    forward: 2.8,
    dbforward: 2.8,
    dblunge: 3,
    lateral: 2.8,
    dblateral: 2.8,
    iso: 4,
    overhead: 2.8,
    stepup: 3,
    dbstep: 3,
    calf: 2.1,
    onecalf: 2.3,
    dbcalf: 2.4,
    hinge: 2.5,
    kickstand: 2.8,
    longreach: 3.5,
    singlerdl: 3.3,
    onesquat: 2.8,
    hiplock: 4,
    kneepush: 2.3,
    slowpush: 4.4,
    dipleg: 2.4,
    toetap: 2.3,
    highlift: 2.8,
    onebridge: 3.1,
    bench: 2.8,
    squatpress: 3.4,
    hammer: 2.6,
    raise: 2.4,
    fly: 3.2,
    carry: 1.6,
    ballSquat: 2.7,
    ankle: 2.1,
    open: 2.7,
    kneehug: 3.2,
    swing: 1.7,
    sideSwing: 1.6,
    kick: 2,
    scoop: 2.6,
    oblique: 2.4,
    forehop: 1,
    twohop: 1,
    twoside: 1,
    stick: 2.4,
    broad: 2.6,
    jumpreach: 2.4,
    fire: 1,
    butt: 1,
    jog: 1,
    march: 1.6,
    skip: 1.3,
    low: 1.25,
    midball: 1.55,
    cross: 1.5,
    toss: 2.2,
    ballline: 1.2,
    tandem: 4,
  },
  jump: 2.7,
  pogo: 0.65,
  skate: 1.8,
  hop: 1,
  shuffle: 3.6,
  knees: 0.9,
  jacks: 1.2,
  lunge: 3,
  squat: 2.9,
  stance: 5,
  balance: 5,
  reach: 3.5,
  plank: 2.5,
  pushup: 2.5,
  bridge: 3,
  dbsquat: 3.2,
  press: 3,
  curl: 3,
  rdl: 3.6,
  row: 3,
};
const args = process.argv.slice(2);
// Do not play a landing backwards. Dissolve the reset for drills that travel, switch feet or release a ball.
export const resetCuts = new Set([
  shotId,
  drillId,
  ...[...bscIndex].filter(([, n]) => cut(n)).map(([id]) => id),
  ...Array.from(exercises)
    .filter(([, r]) => ["jump", "sprint"].includes(r[2]) || (r[2] === "carry" && r[4] !== "march"))
    .map(([id]) => id),
  "dribblepass",
  "crossoverpass",
  "splitpass",
  "backpass",
  "onpass",
  "twinpass",
  "oneform",
  "setshot",
  "paint",
  "quickset",
  "pull",
  "pulltwo",
  "fakepull",
  "livepull",
  "lay",
  "samefoot",
  "insidehand",
  "powerlay",
  "hook",
  "fakehook",
  "twoSlide",
  "zig",
  "closeout",
  "backpedal",
  "burst",
  "splitjump",
  "boxjump",
  "stick",
  "broad",
]);
const trainingMaterials = { 9: [226, 230, 225], 17: [64, 74, 86], 19: [236, 96, 38] };

export function* trainingFrames({ motion, moments, yaw, pitch, width, height, framing, framingPhases, showThreePointLine = false, padding = framing === "court" ? 19 : 34 }) {
  const poses = new Map(framingPhases.map((phase) => [phase, figure(motion, phase, true)]));
  W = width;
  H = height;
  depth = new Float32Array(W * H);
  buf = Buffer.alloc(W * H * 3);

  const points = [...poses.values()].flatMap((pose) => [
    pose.hip, pose.shoulder, add(pose.shoulder, [0, 34, 0]),
    ...pose.limbs.flatMap((limb) => [limb.foot, limb.knee, limb.elbow, limb.wrist]),
    ...pose.balls.filter((ball) => framing === "court" || Math.hypot(...sub(ball, pose.hip)) < 165),
    ...(framing === "court" ? pose.framingPoints ?? [] : []),
  ]);
  if (showThreePointLine) points.push([0, 0, trainingCourt.hoopZ - trainingCourt.threePointRadius]);
  const camera = trainingCameraFor(points, yaw, pitch, padding);
  view = camera.outward;
  project = camera.project;
  const following = motion === "teachingRun";
  if (!following) trainingFloor(camera);

  const models = rigFrames([...poses.values()], true);
  const modelByPhase = new Map([...poses.keys()].map((phase, index) => [phase, models[index]]));
  for (const moment of moments) {
    const pose = poses.get(moment.phase);
    depth.fill(-Infinity);
    if (following) {
      // The player stays centred while the floor moves at stance speed.
      trainingFloor(camera, (moment.phase - 1) * durations[motion] * strideLength / strideTime);
    } else background.copy(buf);
    for (const [type, ...part] of pose.gym ?? []) {
      if (type === "box") {
        const [origin, width, height, depth, material] = part;
        if (origin[1] > 1) drawBox(origin, width, height, depth, trainingMaterials[material] ?? dark);
      } else if (type === "tube") {
        const [from, to, radius, material] = part;
        tube(from, to, radius, trainingMaterials[material] ?? dark);
      }
    }
    for (const partner of pose.partners ?? []) drawPose(partner);
    drawPose(pose, modelByPhase.get(moment.phase));
    yield { moment, pixels: buf };
  }
}

 // This rasterizer also supplies the dedicated training stills. Never overwrite the shaded studio assets with it.
if (!process.env.CHECK_MOTION && (!process.env.OUTPUT || dir === "assets/workouts")) {
  throw new Error(
    "Use scripts/studio.mjs and scripts/studio.py to render the workout library. For a diagnostic export, set OUTPUT to a separate directory.",
  );
}
if (!process.env.CHECK_MOTION)
  for (const id of args.length ? args : Object.keys(durations)) {
    if (process.env.POSE) {
      figure(id, Number(process.env.POSE));
      const img = spawnSync(
        encoder,
        [
          "-loglevel",
          "error",
          "-y",
          "-f",
          "rawvideo",
          "-pixel_format",
          "rgb24",
          "-video_size",
          W + "x" + H,
          "-i",
          "-",
          "-frames:v",
          "1",
          dir + "/" + id + ".png",
        ],
        { input: buf },
      );
      if (img.status) throw Error(String(img.stderr));
      continue;
    }
    const count = Math.round(durations[id] * 30);
    if (!count) throw Error("Unknown exercise");
    const base = [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "rawvideo",
      "-pixel_format",
      "rgb24",
      "-video_size",
      W + "x" + H,
      "-framerate",
      "30",
      "-i",
      "-",
    ];
    const ff = spawn(
      encoder,
      [
        ...base,
        "-vf",
        "scale=800:600:flags=lanczos",
        "-vcodec",
        "libx264",
        "-threads",
        "2",
        "-crf",
        "16",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        dir + "/" + id + ".mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(ff, "exit");
    for (let i = 0; i < count; i++) {
      figure(id, i / count);
      const edge = Math.min(i, count - 1 - i);
      if (resetCuts.has(id) && edge < 5) {
        const alpha = (1 - Math.cos((Math.PI * (edge + 0.5)) / 5.5)) / 2;
        for (let p = 0; p < buf.length; p++)
          buf[p] = Math.round(background[p] + (buf[p] - background[p]) * alpha);
      }
      if (
        i ===
        Math.round(
          count *
            ({
              jump: 0.23,
              skate: 0.13,
              shuffle: 0.25,
              knees: 0.22,
              hop: 0.15,
              stepup: 0.29,
              dbstep: 0.3,
              squatpress: 0.79,
              carry: 0.22,
              jumpreach: 0.42,
              broad: 0.44,
              stick: 0.46,
              fire: 0.18,
              jog: 0.26,
              skip: 0.23,
              forehop: 0.18,
              twoside: 0.13,
              swing: 0.23,
              sideSwing: 0.16,
              butt: 0.24,
              march: 0.25,
              ballline: 0.1,
            }[id] ?? 0.48),
        )
      ) {
        const out = spawnSync(
          encoder,
          [...base, "-vf", "scale=800:600:flags=lanczos", "-frames:v", "1", dir + "/" + id + ".png"],
          { input: buf },
        );
        if (out.status) throw Error(out.stderr);
      }
      if (!ff.stdin.write(Buffer.from(buf))) await once(ff.stdin, "drain");
    }
    ff.stdin.end();
    if ((await done)[0]) throw Error("Video export failed");
    console.log(id, count);
  }

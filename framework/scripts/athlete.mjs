// Offline only. Rigged anatomy: MPFB/MakeHuman core assets, CC0. See workout-sources.md.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  mul = (a, f) => a.map((x) => x * f);
const unit = (a) => mul(a, 1 / (Math.sqrt(dot(a, a)) || 1));
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const file = (name) => readFileSync("dist/court-athlete/" + name);
const rig = JSON.parse(file("rig.game_engine.json"));
const weights = JSON.parse(file("weights.game_engine.json")).weights;
const v = [],
  groups = {},
  faces = [];
let mode = "";
for (const line of file("base.obj").toString().split(/\r?\n/)) {
  const [type, ...args] = line.trim().split(/\s+/);
  if (type === "v") v.push(args.map(Number));
  if (type === "g") mode = args[0];
  if (type === "f") {
    const indices = args.map((s) => +s.split("/")[0] - 1);
    if (mode === "body") faces.push(indices);
    else if (mode.startsWith("joint")) for (const i of indices) (groups[mode] ??= new Set()).add(i);
  }
}
for (const name of ["african-male-young", "universal-male-young-maxmuscle-averageweight"]) {
  for (const line of gunzipSync(file(name + ".target.gz"))
    .toString()
    .trim()
    .split(/\r?\n/)) {
    const [i, x, y, z] = line.split(/\s+/).map(Number);
    if (v[i]) v[i] = add(v[i], [x, y, z]);
  }
}
const avg = (ids) =>
  mul(
    [...ids].reduce((a, i) => add(a, v[i]), [0, 0, 0]),
    1 / [...ids].length,
  );
const joint = (k) => avg(groups[rig[k].head.cube_name] ?? rig[k].head.vertex_indices);
const verts = Math.max(...faces.flat()) + 1;

// Compact the game rig into the chains authored by the motion library.
// Each source vertex is projected into a bone-local basis only once.
const H = joint("thigh_l"),
  S = joint("upperarm_l"),
  eye = avg(groups["joint-l-eye"]);
const hips = [0, H[1], H[2]],
  shoulders = [0, S[1], S[2]];
const bones = { trunk: [hips, shoulders], head: [joint("neck_01"), joint("head")] };
const weightsByV = Array.from({ length: verts }, () => []);
for (const side of ["l", "r"]) {
  for (const [k, end] of Object.entries({
    thigh: "calf",
    calf: "foot",
    upperarm: "lowerarm",
    lowerarm: "hand",
    hand: "middle_01",
  })) {
    bones[k + "_" + side] = [joint(k + "_" + side), joint(end + "_" + side)];
  }
}
for (const [name, entries] of Object.entries(weights)) {
  const key = bones[name]
    ? name
    : /^neck/.test(name)
      ? "head"
      : /^spine|pelvis|clavicle/.test(name)
        ? "trunk"
        : /^ball|^foot/.test(name)
          ? "calf_" + name.at(-1)
          : "hand_" + name.at(-1);
  for (const [n, w] of entries) if (n < verts && w > 0.001) weightsByV[n].push([key, w]);
}
function basis(a, b, ref = [1, 0, 0]) {
  const dir = sub(b, a),
    z = unit(cross(ref, dir));
  return [a, dir, unit(cross(dir, z)), z];
}
const transforms = Object.fromEntries(Object.entries(bones).map(([k, [a, b]]) => [k, basis(a, b)]));
const skin = [166, 96, 67],
  hair = [23, 18, 20],
  piping = [226, 255, 105],
  kit = [115, 145, 17],
  shorts = [39, 50, 65],
  socks = [234, 237, 241];
const tris = [];
const vertsUsed = new Set();
for (const f of faces) {
  const [x, y, z] = avg(f);
  const dx = Math.abs(x);
  // Hide surfaces covered by tailored shoe or below the mouth.
  if (y < -7.3) continue;
  let color = skin;
  if (y > 9.56 + 0.5 * (z - 1) || (y > 9.2 && dx > 0.68 && z < 0.85)) color = hair;
  if (y < -5.75) color = socks;
  const influences = weightsByV[f[0]];
  const torso = influences.some(([k, w]) => k === "trunk" && w > 0.28);
  if (y > -1.4 && y < 7.35 && (torso || (y < 2.5 && dx < 2.65) || dx < 2.2)) color = null;
  for (const i of f) vertsUsed.add(i);
  for (let i = 2; i < f.length; i++) tris.push([f[0], f[i - 1], f[i], color]);
}

const pts = v.slice(0, verts).map(() => [0, 0, 0, 0, 0, 0]),
  projected = [];
const data = [...vertsUsed].map((i) => {
  const sum = weightsByV[i].reduce((s, [, w]) => s + w, 0);
  const p = v[i].slice();
  if (p[1] < 2 && p[1] > -0.9 && Math.abs(p[0]) < 2.7) {
    p[0] *= 1.125;
    p[2] *= 1.18;
  }
  if (p[1] > 2 && p[1] < 6 && Math.abs(p[0]) < 2.12) {
    const hem = Math.min(1, (6 - p[1]) / 2);
    p[0] *= 1 + 0.087 * hem;
    p[2] *= 1 + 0.16 * hem;
  }
  return [
    i,
    weightsByV[i].map(([k, w]) => {
      const [a, dir, x, z] = transforms[k],
        diff = sub(p, a);
      return [k, w / sum, dot(diff, dir) / dot(dir, dir), dot(diff, x) * 10, dot(diff, z) * 10];
    }),
  ];
});
function align(a, b, ref, guide) {
  const n = unit(sub(b, a));
  let axis = ref;
  if (Math.abs(dot(n, axis)) > 0.93) axis = guide;
  return basis(a, b, axis);
}
// Carry each *bind* cross section through its parent swing. A raised arm
// must rotate out from the shoulder; reprojecting world X turns its sleeve
// inside out. Use the parent's transported frame for the hinge below it.
const chain = Object.fromEntries(
  ["_l", "_r"].flatMap((s) => [
    ["upperarm" + s, "trunk"],
    ["lowerarm" + s, "upperarm" + s],
    ["thigh" + s, "trunk"],
    ["calf" + s, "thigh" + s],
  ]),
);
function orient(bind, pose, v) {
  return add(
    mul(unit(pose[1]), dot(unit(bind[1]), v)),
    add(mul(unit(pose[2]), dot(bind[2], v)), mul(unit(pose[3]), dot(bind[3], v))),
  );
}
function swingBasis(k, parent, m) {
  const dir = unit(m[k][1]),
    from = transforms[k];
  const rotate = (v) => orient(transforms[parent], m[parent], v);
  const base = unit(rotate(unit(from[1])));
  const x = unit(rotate(from[2]));
  return [carry(x, base, dir), dot(base, dir)];
}
// The radial part of a linear blend collapses at a bent joint. Supply
// a quadratic midpoint correction in bind space, rotating about that
// joint, not the world origin. Keep axial stretch and grip points intact.
const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
function volumeMatrix(k, parent, m) {
  const p = axes.map((v) => orient(transforms[parent], m[parent], v));
  const q = axes.map((v) => orient(transforms[k], m[k], v));
  const c = Math.max(-1, Math.min(1, (p.reduce((sum, v, i) => sum + dot(v, q[i]), 0) - 1) * 0.5));
  const half = Math.sqrt((1 + c) * 0.5);
  const gain = k.startsWith("upperarm") ? 0.83 : k.startsWith("thigh") ? 0.7 : 0.59;
  // The perpendicular component is scaled by cos(theta/2). The
  // symmetric rotation difference isolates that component; unlike an
  // inverse, this has a bounded, continuous limit at a full fold.
  const mulBy = (gain * 0.125) / ((1 + half) * Math.max(half, 0.28));
  return [
    [0, 0, 0],
    ...p.map((a, i) => {
      const b = q[i];
      const reflected = p.map((e, j) => add(mul(e, dot(q[j], a)), mul(q[j], dot(e, b)))).reduce(add);
      return mul(sub(add(a, b), reflected), mulBy);
    }),
  ];
}
function volumeData() {
  return data.map(([i, bind]) => {
    const next = bind.slice();
    for (const [k, w, u, x, z] of bind) {
      if (!chain[k]) continue;
      const a = bind.reduce((s, [bone, t]) => s + (bone === chain[k] ? t : 0), 0);
      if (a <= 0) continue;
      const [, dir, dx, dz] = transforms[k];
      const offset = add(mul(dir, 10 * u), add(mul(dx, x), mul(dz, z)));
      next.push(["joint_" + k, (4 * a * w) / (a + w), ...offset]);
    }
    return [i, next];
  });
}
export function trainerRig() {
  return {
    data: volumeData(),
    indices: tris.map(([i, j, k]) => [i, j, k]),
    rest: v.slice(0, verts),
    bones: [...Object.keys(bones), ...Object.keys(chain).map((k) => "joint_" + k)],
    eye,
  };
}
export function palette({ hip, shoulder, face, across, headAcross = across, limbs }) {
  const along = unit(sub(shoulder, hip));
  const ahead = cross(across, along);
  const neck = add(shoulder, add(mul(along, 10.4), mul(ahead, -0.5)));
  // When the hips lift the trunk is no longer the neck axis. Keep the
  // occiput on the mat rather than extending the spine into the floor.
  if (shoulder[1] < 16 && face[2] < -0.9) neck[1] = Math.max(neck[1], 12.6);
  const head = add(neck, mul(face, 10.7));
  const model = { trunk: basis(hip, shoulder, across), head: basis(neck, head, headAcross) };
  for (const { s, pelvis, knee, foot, shoulderP, elbow, wrist, load, grip, handBase, palmNormal } of limbs) {
    const k = s > 0 ? "_l" : "_r";
    model["thigh" + k] = align(pelvis, knee, across, ahead);
    model["calf" + k] = align(knee, foot, across, ahead);
    model["upperarm" + k] = align(shoulderP, elbow, across, along);
    const dir = unit(sub(wrist, elbow));
    const planted = grip && wrist[1] <= 5.1;
    const base =
      handBase || (palmNormal ? wrist : planted ? [wrist[0], 3.6, wrist[2]] : sub(wrist, mul(dir, load || grip ? 6 : 4.5)));
    model["lowerarm" + k] = align(elbow, base, across, along);
    const fingers = unit(grip || dir);
    const handEnd = add(base, mul(fingers, load ? 5.8 : 8.8));
    if (palmNormal) {
      const normal = projectAxis(palmNormal, fingers);
      model["hand" + k] = basis(base, handEnd, mul(cross(fingers, normal), -s));
    } else {
      model["hand" + k] = align(base, handEnd, across, along);
    }
  }
  return model;
}
export function human(pose, project, view, tri, orb, tube, model = palette(pose)) {
  const [, headAxis, headRight, F] = model.head;
  const head = add(model.head[0], model.head[1]);
  // Attach the curled fingers to the moving palm, with the thumb outside.
  for (const limb of pose.limbs) {
    if (!limb.closed) continue;
    const { wrist, grip, palmNormal, s } = limb;
    const along = unit(grip);
    const inward = projectAxis(palmNormal, along);
    const thumb = mul(unit(cross(along, inward)), -s);
    const point = (x, y, z) => add(wrist, add(mul(along, x), add(mul(inward, y), mul(thumb, z))));
    tube(wrist, point(5, 0, 0), 3.35, skin);
    for (let i = 0; i < 4; i++) {
      const z = 3.1 - 2.07 * i;
      const knuckle = point(8.4 - 0.18 * i * i, 0.3, z);
      tube(point(3, 0, z * 0.7), knuckle, 1.38, skin);
      tube(knuckle, point(7 - 0.32 * i, 3.3, z), 1.26, skin);
      tube(point(7 - 0.32 * i, 3.3, z), point(4.6, 2.6, z), 1.12, skin);
    }
    tube(point(2, 0.5, 2.3), point(5, 2.8, 3.4), 1.65, skin);
    tube(point(5, 2.8, 3.4), point(6, 4.5, 0.6), 1.38, skin);
  }
  const curls = pose.limbs.map((limb) => limb.fingerCurl ?? 0);
  for (const [i, bind] of data) {
    const p = pts[i];
    p.fill(0);
    for (const [k, w, a, b, c] of bind) {
      const m = model[k];
      const hand = k.startsWith("hand");
      let d = hand ? Math.min(a, 1.62) : a;
      let palmDepth = c;
      const curl = hand ? curls[k.endsWith("_r") ? 0 : 1] : 0;
      if (curl > 0 && d > 0.80) {
        const length = (d - 0.80) * Math.hypot(...m[1]);
        const angle = curl * (d - 0.80);
        d = 0.80 + (d - 0.80) * Math.sin(angle) / angle;
        const side = k.endsWith("_r") ? 1 : -1;
        palmDepth -= side * length * 2 * Math.sin(angle / 2) ** 2 / angle;
      }
      for (let j = 0; j < 3; j++) p[j] += w * (m[0][j] + m[1][j] * d + m[2][j] * b + m[3][j] * palmDepth);
    }
    if (p[1] < 0.45) p[1] = 0.45;
  }
  for (const [i, j, k] of tris) {
    const a = pts[i],
      b = pts[j],
      c = pts[k];
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      u = c[0] - a[0],
      v = c[1] - a[1],
      w = c[2] - a[2];
    for (const p of [a, b, c]) {
      p[3] += y * w - z * v;
      p[4] += z * u - x * w;
      p[5] += x * v - y * u;
    }
  }

  const rest = v;
  const light = unit(add(view, [-0.6, 1, 0.25])),
    edge = unit(add(mul(view, -1), [0.35, 0.6, 0]));
  for (const [i] of data) {
    const p = pts[i],
      n = unit([p[3], p[4], p[5]]),
      v = project(p);
    v[3] = 0.6 + 0.51 * Math.max(0, dot(n, light)) + 0.12 * n[1];
    v[4] = 64 * Math.max(0, dot(n, edge)) ** 3 + 9 * Math.max(0, dot(n, light)) ** 12;
    v.push(Math.abs(rest[i][0]), rest[i][1], rest[i][2]);
    projected[i] = v;
  }
  for (const [i, j, k, col] of tris) tri(projected[i], projected[j], projected[k], col);
  const hp = (x, y, z) => add(head, add(mul(headRight, x), add(mul(unit(headAxis), y), mul(F, z))));
  for (const sign of [-1, 1]) {
    const p = hp(eye[0] * 10 * sign, 4.05, 8.22);
    orb(p, 1.04, [185, 171, 154], 0.46, 0.87);
    orb(add(p, mul(F, 0.83)), 0.43, hair);
    tube(hp(sign * 1.25, 5.73, 9), hp(sign * 5.12, 5.85, 7.85), 0.32, hair);
  }
  // Short textured fade
  for (let i = 0; i < 94; i++) {
    const t = i * 2.4,
      y = i / 94,
      r = Math.sqrt(1 - y * y);
    const a = Math.sin(t) * r,
      b = Math.cos(t) * r;
    orb(hp(8.24 * a, 8.5 + 6.42 * y + 1.32 * b, 9.24 * b - 0.78), 1.44 + Math.sin(i) * 0.26, hair);
  }
}

// The projected across-vector vanishes when an arm points sideways. A hard
// pole switch rolls the skin ~180 degrees in one frame. In those chains,
// parallel-transport a stable cross section; distribute residual twist evenly
// over loops so the last-to-first frame is as continuous as the middle.
const projectAxis = (x, n) => unit(sub(x, mul(n, dot(x, n))));
function carry(x, from, to) {
  const d = 1 + dot(from, to);
  if (d < 1e-6) return projectAxis(x, to);
  return unit(sub(x, mul(add(from, to), dot(x, to) / d)));
}
export function rigFrames(poses, cut = false) {
  const frames = poses.map((p) => palette(p)),
    N = frames.length;
  for (const key of Object.keys(frames[0])) {
    if (key === "head" || key === "trunk") continue;
    const bones = frames.map((m) => m[key]);
    const parent = chain[key];
    const reliable = [];
    if (parent) {
      for (const [i, m] of frames.entries()) {
        const [x, score] = swingBasis(key, parent, m);
        reliable.push(score);
        bones[i][2] = x;
        bones[i][3] = unit(cross(x, unit(bones[i][1])));
      }
    }
    if (key.startsWith("upperarm")) {
      // Low-pass the roll only, with each sample transported into the
      // current swing plane. Do not replace a fast overhead reach with a
      // full cycle of unconstrained roll.
      const dirs = bones.map((b) => unit(b[1]));
      let xs = bones.map((b) => b[2]);
      for (let j = 0; j < 4; j++) {
        const smoothed = xs.map((x, i) => {
          const adjacent = (d) => {
            const a = cut ? Math.min(N - 1, Math.max(0, i + d)) : (N + i + d) % N;
            return carry(xs[a], dirs[a], dirs[i]);
          };
          return unit(add(mul(x, 2.25), add(adjacent(-1), adjacent(1))));
        });
        xs = smoothed;
      }
      for (const [i, b] of bones.entries()) {
        b[2] = xs[i];
        b[3] = unit(cross(xs[i], dirs[i]));
      }
    }
    if (
      (key.startsWith("hand") && poses.some((pose) => pose.limbs.some((limb) => limb.palmNormal))) ||
      !bones.some(
        (b, i) => dot(b[2], bones[(i + N - 1) % N][2]) < (parent ? 0.825 : 0.93) || dot(b[2], b[2]) < 0.99,
      )
    )
      continue;
    const along = bones.map((b) => unit(b[1]));
    // Start where lateral roll is well constrained by the torso.
    let start = 0,
      best = -Infinity;
    for (let i = 0; i < N; i++) {
      let score = parent ? reliable[i] : 1 - Math.abs(dot(poses[i].across, along[i]));
      if (score > best) {
        best = score;
        start = i;
      }
    }
    const axes = [];
    axes[start] = parent ? bones[start][2] : projectAxis(poses[start].across, along[start]);
    for (let k = 1; k < N; k++) {
      const i = (start + k) % N,
        j = (i + N - 1) % N;
      axes[i] = carry(axes[j], along[j], along[i]);
    }
    const last = (start + N - 1) % N;
    const end = carry(axes[last], along[last], along[start]);
    const residual = Math.atan2(dot(along[start], cross(end, axes[start])), dot(end, axes[start]));
    if (cut) {
      for (let i = start - 1; i >= 0; i--) axes[i] = carry(axes[i + 1], along[i + 1], along[i]);
    }
    for (let k = 0; k < N; k++) {
      const i = (start + k) % N,
        t = cut ? 0 : (residual * k) / N;
      bones[i][2] = add(mul(axes[i], Math.cos(t)), mul(cross(along[i], axes[i]), Math.sin(t)));
      bones[i][3] = unit(cross(bones[i][2], along[i]));
    }
  }
  const supports = new Set(
    poses.flatMap((p) => p.limbs.filter((l) => l.grip && l.wrist[1] <= 5.1).map((l) => l.s)),
  );
  for (let i = 0; i < N; i++)
    for (const l of poses[i].limbs) {
      const m = frames[i],
        suffix = l.s < 0 ? "_r" : "_l",
        hand = m["hand" + suffix];
      if (l.load || l.closed || poses[i].barGrip) {
        // The equipment renderer supplies curled fingers. Keep only the wrist
        // bridge of the flat bind-pose hand so fingers do not poke through it.
        hand[1] = mul(sub(l.wrist, hand[0]), 0.52);
        hand[2] = mul(hand[2], 0.74);
        hand[3] = mul(hand[3], 0.72);
      }
      if (l.palm || (l.grip && supports.has(l.s))) {
        const point = l.palm ? l.wrist : [l.wrist[0], Math.max(2.3, l.wrist[1] - 1.4), l.wrist[2]];
        const dir = unit(l.grip),
          normal = projectAxis(Math.abs(dir[1]) > 0.92 ? [0, 0, -1] : [0, 1, 0], dir);
        hand[0] = point;
        hand[1] = mul(dir, 9);
        hand[2] = mul(normal, l.s * 0.73);
        hand[3] = mul(cross(normal, dir), l.s * 1.05);
      }
    }
  return frames;
}
// The corrective matrices are displacements, not physical bones. Only
// append them at export, after the individual joint rotations are solved.
export function skinPalette(m) {
  const output = { ...m };
  for (const [k, parent] of Object.entries(chain)) output["joint_" + k] = volumeMatrix(k, parent, m);
  return output;
}

import { shoeFrame, shells } from "./foot-rig.mjs";
// Offline rig + props. Coordinates in cm, Y up; the trainer faces +Z.
import { writeFileSync } from "node:fs";
import { trainerRig, rigFrames, skinPalette } from "./athlete.mjs";
process.env.CHECK_MOTION = "1";
const { figure, durations, resetCuts } = await import("./render-drills.mjs");
const root = "dist/court-athlete/",
  rig = trainerRig();
const add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (a, x) => a.map((v) => v * x),
  sub = (a, b) => add(a, mul(b, -1));
const norm = (v) => mul(v, 1 / (Math.hypot(...v) || 1)),
  cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  neg = (v) => mul(v, -1);
const equipment = (id, p, m) => {
  const parts = [];
  function part(type, c, x, y, z, material) {
    const primitive = [type, material, ...c, ...x, ...y, ...z];
    if (primitive.length !== 14 || !primitive.every(Number.isFinite))
      throw Error(id + ": invalid attachment " + JSON.stringify(primitive));
    parts.push(primitive);
  }
  function axis(d, x) {
    if (Math.hypot(...cross(d, x)) < 0.02) x = Math.abs(d[2]) > 0.85 ? Y : Z;
    const z = norm(cross(x, d));
    return [norm(cross(d, z)), z];
  }
  function tube(a, b, r, mat, w = r, ref = X, kind = 0) {
    const d = mul(sub(b, a), 0.5);
    if (Math.hypot(...d) < 0.001) return;
    const [x, z] = axis(norm(d), ref);
    part(kind, add(a, d), mul(x, r), d, mul(z, w), mat);
  }
  const sphere = (c, r, m, y = r, z = r) => part(1, c, mul(X, r), mul(Y, y), mul(Z, z), m);
  const box = (c, w, h, d, mat = 6) => part(2, c, mul(X, w / 2), mul(Y, h / 2), mul(Z, d / 2), mat);
  function bench(x, y, z, w, d) {
    box([x, y - 4, z], w, 8, d, 6);
    box([x, y - 8, z], w - 0.6, 1, d - 0.6, 5);
    for (const s of [-1, 1]) {
      const j = z + s * d * 0.37;
      box([x, y / 2 - 4, j], 6, y - 8, 7, 7);
      box([x, 2, j], w + 7, 4, 7, 7);
    }
  }
  function disk(c, dir, r, w, mat) {
    tube(add(c, mul(dir, -w)), add(c, mul(dir, w)), r, mat);
  }
  function iron(c, dir, bar = false, twoHands = false) {
    const pt = (t) => add(c, mul(dir, t)),
      // With two hands centered at +/-6, leave clearance for both palms.
      end = bar ? 73 : twoHands ? 15.5 : 10;
    disk(c, dir, bar ? 1.62 : 1.57, bar ? 94 : end + 3, 7);
    for (const s of [-1, 1]) {
      const a = pt(s * end),
        r = bar ? 18 : 8.1;
      disk(a, dir, r, 3.9, 6);
      disk(a, dir, r + 0.12, 0.63, 5);
      disk(pt(s * (end + 3.95)), dir, r * 0.82, 0.34, 8);
      disk(pt(s * (end + 4.3)), dir, r * 0.42, 0.35, 7);
      disk(pt(s * (end + 4.7)), dir, r * 0.27, 0.41, 6);
    }
  }

  for (const l of p.limbs) {
    const { s } = l;
    const { x: lateral, y, z, center: foot } = shoeFrame(p, l);
    const at = (i, j, k) => add(foot, add(mul(lateral, i), add(mul(y, j), mul(z, k))));
    for (const [h, d, w, b, t, mat] of shells)
      part(1, at(0, h, d), mul(lateral, w), mul(y, b), mul(z, t), mat);
    const shin = norm(sub(l.knee, l.foot)),
      sock = (t) => add(foot, mul(shin, t));
    tube(sock(0), sock(9), 4.18, 3, 4.18, lateral);
    tube(sock(5.5), sock(6.6), 4.28, 6, 4.28, lateral);
    for (const a of [-1, 1]) {
      tube(at(a * 4.53, 1.9, -4.52), at(a * 5.59, -2.8, 4), 0.81, 6);
      tube(at(a * 5.59, -2.8, 4), at(a * 4.69, -3.2, 11), 0.64, 6);
      tube(at(a * 5.54, -2.3, 2.7), at(a * 5.16, 0.39, 5), 0.65, 5);
      tube(at(a * 5.68, -2.43, 5.21), at(a * 4.75, 0.38, 7.4), 0.53, 5);
    }
    for (let i = 0; i < 5; i++) {
      const k = 4.6 + i * 1.23,
        h = 4.39 - i * 0.85;
      for (const a of [-1, 1]) tube(at(a * 2.25, h - 0.38, k), at(-a * 2.25, h - 0.84, k + 1.1), 0.25, 8);
    }
    if (l.load) iron(l.wrist, norm(l.load));
    if (l.cuff) tube(sock(7), sock(14), 6.4, 8);
    if (l.load || l.closed || p.barGrip) {
      const gripAxis = norm(l.load || l.closed || X);
      const towards = norm(sub(l.wrist, l.elbow));
      const normal = axis(gripAxis, towards)[0];
      // Wrap a palm, four curled fingers and an opposing thumb around the handle.
      const back = mul(norm(cross(gripAxis, normal)), l.s);
      const atGrip = (x, y, z) => add(l.wrist, add(mul(gripAxis, x), add(mul(normal, y), mul(back, z))));
      const palm = atGrip(0, -2.55, 1.1);
      part(1, palm, mul(gripAxis, 4.28), mul(normal, 4.7), mul(back, 2.47), 16);
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 1.78;
        const point = (a) => atGrip(x, 2.42 * Math.sin(a), 2.42 * Math.cos(a));
        const reach = j === 0 ? 3.32 : 3.69;
        for (let k = 0; k < 4; k++) {
          const a = point((k * reach) / 4),
            b = point(((k + 1) * reach) / 4);
          tube(a, b, 0.93, 16);
          sphere(b, 0.94, 16);
        }
      }
      tube(atGrip(2.6, -4.2, 0), atGrip(3.8, -1, -1.7), 1.35, 16);
      tube(atGrip(3.8, -1, -1.7), atGrip(1, 0.65, -3.2), 1.07, 16);
      sphere(atGrip(1, 0.65, -3.2), 1.08, 16);
    }
  }
  // Material by what the ball IS, not by which drill is playing. This asked
  // whether the motion was one of two ids -- the free throw and its one-dribble
  // variant -- and gave everything else the medicine ball. So the whole court
  // catalog dribbled, passed and shot a blue medicine ball: measured off the
  // render, the low-dribble ball came back (58,116,145) while the free throw's
  // was (235,92,36). The image path in render-drills.mjs has always keyed this
  // off `med`; only this path drifted.
  for (const b of p.balls ?? []) sphere(b, 11.8, p.med ? 10 : 20);
  for (const { o, w, h, d } of p.props ?? []) box(o, w, h, d, h > 110 ? 12 : 6);
  for (const [a, b, r = 0.95, aspect = 1] of p.lines ?? [])
    tube(a, b, r, r > 10 ? 6 : r > 1 ? 7 : 5, r * aspect);

  if (id === "row") bench(8, 47, -10, 33, 130);
  if (["rfess", "dbrfess"].includes(id)) bench(0, 28, -88, 75, 36);
  if (["stepup", "dbstep"].includes(id)) box([0, 14, 50], 68, 28, 43);
  if (id === "bench") bench(0, 39, -40, 32, 121);
  if (["hammer", "fly"].includes(id)) bench(0, 39, -30, 34, 46);
  if (id === "sideSwing") {
    tube([-56, 136, 56], [56, 136, 56], 2, 7);
    for (const a of [-53, 53]) tube([a, 0, 56], [a, 136, 56], 2, 7);
  }
  for (const [what, ...args] of p.gym ?? []) ({ tube, box, bench, iron, disk, sphere })[what](...args);
  const [neck, slope, hx, hz] = m.head,
    hy = norm(slope),
    base = add(neck, slope);
  const hp = (x, y, z) => add(base, add(mul(hx, x), add(mul(hy, y), mul(hz, z))));
  for (const sign of [-1, 1]) {
    // Align the eyes with the bind-space sockets, including the head's axial scale.
    const x = rig.eye[0] * 10 * sign;
    part(1, hp(x, 6.66, 7.16), mul(hx, 1.12), mul(hy, 0.74), mul(hz, 1.02), 15);
    part(1, hp(x, 6.67, 8.07), mul(hx, 0.39), mul(hy, 0.42), mul(hz, 0.19), 2);
    tube(hp(sign * 1.61, 7.84, 8.95), hp(sign * 3.64, 8.14, 8.41), 0.31, 2);
    tube(hp(sign * 3.61, 8.11, 8.44), hp(sign * 5.09, 7.77, 7.42), 0.21, 2);
  }

  part(1, hp(0, 9.41, -1.22), mul(hx, 8.67), mul(hy, 6.18), mul(hz, 9.44), 2);
  for (let i = 0; i < 112; i++) {
    const t = i * 2.4,
      y = i / 112,
      r = Math.sqrt(1 - y * y),
      z = Math.cos(t) * r;
    const k = 0.73 + 0.14 * Math.sin(i * 7);
    part(
      1,
      hp(8.27 * Math.sin(t) * r, 9.98 + 5.57 * y + 0.83 * z, 9.1 * z - 1.05),
      mul(hx, k),
      mul(hy, k),
      mul(hz, k),
      2,
    );
  }
  return parts;
};
writeFileSync(root + "mesh.json", JSON.stringify(rig));
for (const id of process.argv.slice(2)) {
  if (!durations[id]) throw Error("Unknown motion " + id);
  const n = Math.round(durations[id] * 30);
  const poses = Array.from({ length: n }, (_, i) => {
    const p = figure(id, i / n, true);
    if (id === "row") {
      p.limbs[1].wrist = [13, 49, 34];
      p.limbs[1].grip = Z;
      p.limbs[1].palm = true;
    }
    // Keep the support joints planted in isometric holds. Expand the rib cage gently on the breath.
    return p;
  });
  const skin = rigFrames(poses, resetCuts.has(id));
  const frames = poses.map((p, i) => {
    const m = skin[i];
    if (
      [
        "highplank",
        "wallsit",
        "loFrontRackWallSit",
        "loGobletWallSit",
        "flBearHover",
        "flDeadbugPress",
        "flDeadbugHold",
        "flDeadbugCrossPress",
        "flKneelTall",
        "flPlankKnee",
        "flPlankElbowKnee",
        "flPlankLong",
        "flSeatedBoat",
        "flSidePlankElbow",
        "flSidePlankStraight",
        "flSidePlankWeightedSingle",
      ].includes(id)
    ) {
      const inhale = 1 - Math.cos((2 * Math.PI * i) / n);
      m.trunk[3] = mul(m.trunk[3], 1 + 0.023 * inhale);
      m.trunk[2] = mul(m.trunk[2], 1 + 0.009 * inhale);
      m.head[0] = add(m.head[0], mul(norm(m.trunk[1]), 0.29 * inhale));
    }
    const palette = skinPalette(m);
    return {
      bones: rig.bones.map((k) => palette[k]),
      pitch: p.cameraPitch ?? p.pitch,
      props: equipment(id, p, m),
      yaw: p.yaw,
      hip: p.hip,
      lane: p.lane,
      joints: [
        p.hip,
        p.shoulder,
        add(m.head[0], mul(m.head[1], 2.47)),
        ...p.limbs.flatMap((l) => [l.knee, l.foot, l.elbow, l.wrist]),
        ...(p.balls ?? []),
        ...(p.framingPoints ?? []),
      ],
    };
  });
  writeFileSync(
    root + id + ".json",
    JSON.stringify({ frames, fade: resetCuts.has(id) }, (_, v) =>
      typeof v === "number" ? Math.round(v * 10000) / 10000 : v,
    ),
  );
}

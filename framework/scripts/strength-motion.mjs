// Strength and conditioning: pose targets in centimetres. Only the offline renderer imports these.
import { readFileSync } from "node:fs";
const { original, added } = JSON.parse(readFileSync("scripts/studio-selection.json"));
const rows = ["lower", "upper", "floor"].flatMap((k) =>
  JSON.parse(readFileSync("docs/" + k + "-exercises.json")),
);
export const exercises = new Map(rows.filter((r) => added.includes(r[0])).map((row) => [row[0], row]));
export const included = original;
const { sin, cos, PI, sqrt, max, min, abs, hypot } = Math,
  X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
const add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (a, x) => a.map((i) => i * x),
  sub = (a, b) => add(a, mul(b, -1));
const norm = (v) => mul(v, 1 / (hypot(...v) || 1)),
  mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  sqr = (x) => sqrt(max(0, x));
const clamp = (x) => min(1, max(0, x)),
  ease = (t) => (1 - cos(PI * clamp(t))) / 2;
const has = (v, k) => v.split(" ").includes(k);
export function seconds([id, , family, , variant]) {
  if (["flBearLateral", "flBearCrawl", "flPlankJackStep"].includes(id)) return 4.2;
  if (family === "forward" && variant.includes("kneeDrive")) return 4.8;
  if (family === "sideLunge")
    return variant.includes("hold") ? 5.4 : variant.includes("kneeDrive") ? 4.4 : 3.6;
  if (id === "loDiagonalAcceleration" || id === "loAccelerationToControlledStop") return 2.9;
  if (family === "sprint") return 1.8;
  if (family === "hop") return 1.4;
  if (family === "carry" || family === "jump") return 2.4;
  if (has(variant, "alternating")) return 4.3;
  return 2.9;
}
export function target(row, t, bend) {
  const [id, , group, load, variant] = row;
  const is = (v) => has(v, group),
    h = (v) => has(variant, v),
    w = (v) => has(v, load);
  const a = 2 * PI * t,
    u = ease(2 * t) - ease(2 * t - 1),
    q = sin(a),
    c = cos(a);
  let hip = [0, 96, 0],
    shoulder = null,
    face = null,
    tilt = 0,
    across = X,
    yaw = 0.64,
    barGrip = false;
  const limbs = [-1, 1].map((s) => ({ s, foot: [s * 14, 8, 0], heel: 0 })),
    [r, l] = limbs,
    gym = [];
  const top = () => shoulder ?? add(hip, [0, 53 * cos(tilt), 53 * sin(tilt)]);
  const bench = (x, y, z, width = 34, length = 49) => gym.push(["bench", x, y, z, width, length]);
  const box = (o, b, d, f, color = 6) => gym.push(["box", o, b, d, f, color]);
  const tube = (a, b, r = 2.5, k = 7, w = r) => gym.push(["tube", a, b, r, k, w]);

  const standArms = () => {
    const T = top();
    for (const p of limbs) {
      const s = p.s;
      p.wrist = add(T, [s * 15, -54, 11]);
      if (h("reach") || (is("squat split sideLunge") && load === "none" && !h("overhead")))
        p.wrist = add(T, [s * 2, -10, 55]);
      if (h("overhead")) p.wrist = add(T, [s * 22, 57, 11]);
      if (w("goblet")) {
        p.closed = Y;
        p.wrist = add(T, [s * 8, -10, 27]);
        p.grip = Y;
      }
      if (w("pair") || (w("suitcase") && s < 0)) {
        const dx =
          is("squat sideLunge") && h("wide")
            ? 51
            : is("squat split reverse forward sideLunge step")
              ? 39
              : 32;
        p.wrist = add(T, [s * dx, -55, 7]);
        p.load = Z;
      }
      if (w("frontRack") || (w("offset") && s < 0)) {
        p.wrist = add(T, [s * 29, 2, 15]);
        p.load = Z;
        p.guide = [s * 0.55, -1, 0.5];
      }
      if (w("bar frontBar")) {
        p.wrist = add(T, is("hinge") ? [s * 33, -55, 16] : [s * 41, 3, w("bar") ? -9 : 14]);
        p.guide = [s, -1, w("bar") ? -1 : 1];
      }
    }
    if (is("hinge") && w("bar pair suitcase single")) {
      for (const p of limbs)
        if (p.load || w("bar")) p.wrist = add(top(), [p.s * (w("bar") ? 33 : 31), -59, 14 - 24 * u]);
    }
    if (w("goblet")) gym.push(["iron", add(T, [0, -13, 28]), Y]);
    if (w("bar frontBar")) {
      gym.push(["iron", mul(add(l.wrist, r.wrist), 0.5), X, true]);
      barGrip = true;
    }
  };
  if (id.startsWith("lo")) {
    const v = h("hold") ? 0.94 + 0.04 * u : u;
    const single = h("single"),
      wide = h("wide"),
      lateral = h("lateral");
    const drive = h("kneeDrive") ? sin(PI * clamp((t - 0.74) / 0.26)) ** 2 : 0;
    if (is("squat")) {
      const k = h("calf") ? ease(t * 3) - ease((t - 0.36) * 3) : u;
      const lift = h("calf") ? sin(PI * clamp((t - 0.72) / 0.28)) ** 2 : 0;
      hip = [0, 96 - (h("box") ? 41 : 35) * k + 6 * lift, -k * (h("box") ? 27 : 21)];
      tilt = k * 0.49;
      for (const p of limbs) {
        const z = h("stagger") ? -p.s * 18 : 0;
        p.foot = [p.s * (wide ? 34 : h("narrow") ? 8 : 16), 8 + 10 * lift, z + lift * 3];
        p.heel = lift * 0.95;
        if (single && p === l) p.foot = [15, 13 + 28 * k, 26 + 29 * k];
        if (wide) p.kneeGuide = [p.s * 0.58, 0, 1];
      }
      if (h("box")) bench(0, 44, -39, 66, 38);
      yaw = wide ? 0.36 : 0.78;
    } else if (is("split reverse forward")) {
      const fixed = is("split"),
        front = is("forward"),
        // Plant the stepping foot before the main descent rather than sliding it through the bottom.
        stride = fixed ? 1 : ease(t / 0.265) - ease((t - 0.735) / 0.265);
      const step = front ? 1 : -1;
      hip = [0, 96 - 34 * v - (fixed ? 9 : 0), step * stride * (fixed ? 28 : 29)];
      tilt = 0.22 * v;
      r.foot = [-15, 8, 0];
      l.foot = [15 + (h("diagonal") ? 30 * stride : 0), 8, step * 78 * stride];
      const back = front ? r : l;
      back.heel = 0.99 * stride;
      back.foot[1] += 10 * stride;
      if (h("raised")) {
        l.foot = [15, 46, -87];
        l.heel = 1.47;
        bench(0, 28, -88, 70, 33);
      }
      if (!fixed) {
        l.foot[1] += 10 * sin(PI * stride) ** 2 + 44 * drive;
        l.foot[2] += drive * 36;
      }
      yaw = front ? -1.04 : 1.09;
    } else if (is("sideLunge")) {
      hip = [-39 * v, 96 - 31 * v, -17 * v];
      tilt = 0.49 * v;
      r.foot = [-16 - 55 * v, 8 + 7 * abs(q) + 44 * drive, 36 * drive];
      l.foot = [16, 8, 0];
      yaw = 0.27;
    } else if (is("step")) {
      const k = u,
        dx = lateral ? -30 : 0,
        z = lateral ? 0 : 42;
      box([dx, 14, z], lateral ? 38 : 60, 28, lateral ? 56 : 38);
      r.foot = [lateral ? -26 : -13, 36, z];
      l.foot = [14, 8 + 28 * k + 39 * drive, 35 * drive + z * k];
      hip = [dx * k * 0.75, 94 + 29 * k, z * k];
      tilt = 0.3 * (1 - k);
      yaw = lateral ? 0.34 : 1.07;
      if (h("kneeDrive")) l.foot = [lateral ? 4 : 14, 8 + 43 * k + 24 * k * k, 37 * k * k + z * k];
    } else if (is("hinge")) {
      hip = [0, 96 - 12 * u, -22 * u];
      tilt = 1.16 * u;
      yaw = 1.07;
      if (wide) {
        r.foot[0] = -32;
        l.foot[0] = 32;
      }
      if (single) {
        r.foot[0] = -7;
        l.foot = [14, 12 + 64 * u, -13 - 88 * u];
      }
      if (h("stagger")) {
        l.foot = [14, 19, -34];
        l.heel = 1.15;
      }
    } else if (is("calf")) {
      hip = [0, 96 - (h("bent") ? 16 : 0) + 7 * u, h("bent") ? -8 : 1];
      yaw = 1.05;
      for (const p of limbs) {
        p.foot = [p.s * 12, 8 + 10 * u, h("stagger") ? p.s * 16 : 0];
        p.heel = u;
      }
      if (single) l.foot = [13, 42, 30];
    } else if (is("wallSit")) {
      hip = [0, 55, 0];
      box([0, 92, -15], 106, 184, 4, 12);
      yaw = 0.96;
      for (const p of limbs) {
        const m = h("march") ? max(0, p.s * q) ** 2 : 0;
        p.foot = [20 * p.s, 8 + 19 * m + (h("calf") ? 10 * u : 0), 48];
        if (h("calf")) p.heel = u;
      }
      if (single) l.foot = [20, 53 + 2 * u, 85];
    } else if (is("balance")) {
      const lift = h("kneeDrive");
      r.foot = [-6, 8, 0];
      hip = [0, lift ? 96 : 95 - 12 * u, -6 * u];
      tilt = 0.29 * u;
      l.foot = lift
        ? [12, 52 + 2 * u, 36]
        : [
            15 + u * (lateral ? 47 : h("diagonal") ? 35 : 0),
            18 - 10 * u,
            u * (lateral ? 0 : h("backward") ? -43 : h("diagonal") ? 29 : 35),
          ];
    } else if (is("jump hop")) {
      const one = is("jump"),
        k = one ? ease((t - 0.28) / 0.31) : 0.5,
        arc = one ? 4 * k * (1 - k) : q * q;
      const bendTime = one
        ? sin(PI * clamp(t / 0.375)) ** 2 + sin(PI * clamp((t - 0.5) / 0.39)) ** 2
        : 1 - arc;
      const x = (k - 0.5) * (lateral ? 70 : h("diagonal") ? 46 : 0) + (one ? 0 : h("diagonal") ? 17 * c : 0);
      const z = (k - 0.5) * (h("diagonal") ? 56 : 0) + (one ? 0 : h("diagonal") ? 18 * c : 0);
      const lift = arc * (one ? 30 : 10);
      hip = [x, 96 + lift - bendTime * (one ? 27 : 7), z - 14 * bendTime];
      tilt = 0.37 * bendTime;
      for (const p of limbs) {
        p.foot = [x + p.s * (single ? 7 : wide ? 29 : 14), 8 + lift, z + p.s * (h("stagger") ? 24 : 0)];
        if (single && p === l) p.foot = [x + 16, 38 + lift, z - 24];
      }
      yaw = lateral ? 0.29 : 0.68;
    } else {
      const march = h("march"),
        run = is("sprint"),
        skip = h("skip"),
        amp = march ? 0 : run ? 72 : 43;
      const z = (t - 0.5) * amp * (h("backward") ? -1 : 1),
        x = lateral ? z : h("diagonal") ? z * 0.73 : 0;
      hip = [x, 92 + 3 * abs(q), lateral ? 0 : z];
      tilt = run ? 0.24 : 0;
      yaw = lateral ? 0.31 : 1.22;
      for (const p of limbs) {
        const k = p.s * c,
          v = max(0, p.s * q);
        p.foot = [
          x + p.s * (lateral ? 24 : 11) + (lateral ? 13 * k : 0),
          8 + v * (march || skip ? 42 : run ? 28 : 13),
          hip[2] + (lateral ? 0 : (run ? 41 : 28) * k) + v * (march || skip ? 26 : 0),
        ];
      }
    }
    standArms();
    if (is("jump hop sprint"))
      for (const p of limbs) {
        const th = is("sprint")
          ? p.s * c * 1.02
          : is("jump")
            ? 2.86 * ease((t - 0.25) * 6) - 2.86 * ease((t - 0.56) * 4) - 0.7 * sin(a)
            : 0.43 + 0.42 * u;
        p.wrist = add(top(), [
          p.s * 22,
          -(is("sprint") ? 34 : 56) * cos(th),
          is("sprint") ? 15 + 37 * sin(th) : 56 * sin(th),
        ]);
      }
  } else if (id.startsWith("up")) {
    const seat = h("seated"),
      knee = h("kneeling") || h("halfKneel"),
      hinged = h("hinged") || h("tripod") || (is("triceps") && h("kickback")),
      chest = h("chestSupported");
    const inc = h("incline"),
      ground = h("floor"),
      neutral = h("neutral") || h("hammer");
    const alt = h("alternating"),
      single = w("single");
    if (is("pushup")) {
      const wall = h("wall"),
        half = h("knees"),
        el = h("incline"),
        decl = h("decline");
      const base = el ? 42 : 0,
        high = decl ? 44 : 0;
      const height = half ? 59 - 34 * u : 62 - 35 * u;
      const th = wall ? 0.26 + 0.31 * u : Math.asin((base + height - 19 - high) / 140);
      const along = [0, sin(th), cos(th)];
      if (wall) {
        hip = [0, 8 + 86 * cos(th), -71 + 86 * sin(th)];
        shoulder = add(hip, [0, 53 * cos(th), 53 * sin(th)]);
        box([0, 103, 61], 62, 206, 3, 12);
      } else {
        shoulder = [0, base + height, 48];
        hip = sub(shoulder, mul(along, 53));
      }
      face = norm(sub(shoulder, hip));
      yaw = wall ? 1.52 : 1.01;
      if (el) bench(0, 42, 57, 97, 47);
      if (decl) bench(0, 44, -84, 82, 54);
      for (const p of limbs) {
        const s = p.s;
        p.foot = wall
          ? [s * 14, 8, -71]
          : [
              s * 16,
              19 + high + (h("legLift") && s === 1 ? 24 : 0),
              hip[2] - sqr(88 ** 2 - (hip[1] - high - 19) ** 2),
            ];
        p.heel = wall ? 0 : 1.43;
        p.kneeGuide = [s * 0.25, -1, 0];
        if (half) {
          p.knee = [s * 12, 6, hip[2] - sqr(44 ** 2 - (hip[1] - 6) ** 2)];
          p.foot = add(p.knee, [0, 19, -39]);
          p.heel = -1.36;
        }
        p.wrist = [
          s * (h("close") ? 10 : h("wide") ? 37 : 23),
          wall ? 141 : base + 2.5,
          wall ? 56 : 48 + (h("stagger") ? s * 12 : 0),
        ];
        p.guide = [s * (h("wide") ? 1 : 0.43), wall ? -1 : 0.15, -1];
        p.grip = wall ? Y : Z;
        p.palm = !wall;
      }
    } else if (is("pullup invertedRow")) {
      const vert = is("pullup"),
        bent = h("bentKnee"),
        elev = h("elevated");
      const barY = vert ? 223 : 105,
        sz = h("wide") ? 42 : h("close") ? 12 : 27;
      tube([-65, barY, 0], [65, barY, 0], 1.65, 7);
      for (const x of [-63, 63]) {
        tube([x, 1, 0], [x, barY, 0], 2.6, 8);
        box([x, 2, 0], 7, 4, 72, 8);
      }
      if (vert) {
        hip = [0, barY - 112 + 44 * u, -7 - 7 * u];
        yaw = 0.5;
        for (const p of limbs) {
          p.knee = add(hip, [p.s * 10, -43, 8]);
          p.foot = add(p.knee, [p.s * 3, -34, -28]);
          p.wrist = [p.s * sz, barY, 0];
          p.guide = [p.s * 0.8, -1, 0.72];
        }
      } else {
        shoulder = [0, 45 + 41 * u, -6];
        face = [0, 0, -1];
        yaw = -0.92;
        const rise = (shoulder[1] - (elev ? 51 : bent ? 40 : 10)) / (bent ? 94 : 141);
        hip = add(shoulder, [0, -53 * rise, 53 * sqr(1 - rise * rise)]);
        if (elev) bench(0, 41, 129, 76, 45);
        for (const p of limbs) {
          p.foot = [
            p.s * 13,
            elev ? 51 : 10,
            bent ? 100 : hip[2] + sqr(88 ** 2 - (hip[1] - (elev ? 51 : 10)) ** 2),
          ];
          p.kneeGuide = Y;
          p.heel = bent ? 0 : -1.21;
          p.wrist = [p.s * sz, barY, 0];
          p.guide = [p.s * 0.6, -1, 0.1];
        }
      }
      barGrip = true;
    } else {
      const horizontal = is("bench fly pullover");
      if (horizontal) {
        const y = ground ? 13 : 55,
          angle = inc ? 0.53 : 0;
        hip = [0, y, 7];
        shoulder = add(hip, [0, 53 * sin(angle), -53 * cos(angle)]);
        face = norm(sub(shoulder, hip));
        yaw = -0.92;
        if (!ground) {
          if (inc) {
            bench(0, 42, 16, 36, 31);
            tube([0, 38, 0], [0, 81, -75], 17, 6, 0.27);
            tube([0, 0, -56], [0, 69, -56], 4);
          } else bench(0, 42, -25, 35, 132);
        }
        for (const p of limbs) {
          p.foot = [p.s * 25, 8, 61];
          p.kneeGuide = Y;
        }
      } else if (h("longSit")) {
        hip = [0, 13, 0];
        yaw = 0.85;
        for (const p of limbs) {
          p.foot = [p.s * 22, 11, 86];
          p.heel = -1.32;
          p.kneeGuide = Y;
        }
      } else if (seat) {
        hip = [0, 56, 0];
        bench(0, 42, -10, 32, 44);
        for (const p of limbs) {
          p.foot = [p.s * 29, 8, 43];
          p.kneeGuide = Y;
        }
        if (inc) {
          tilt = -0.36;
          tube([0, 41, -13], [0, 113, -40], 17, 6, 0.27);
        }
      } else if (knee) {
        hip = [0, 50, 0];
        yaw = 0.72;
        for (const p of limbs) {
          if (h("halfKneel") && p === l) p.foot = [16, 8, 50];
          else {
            p.knee = [p.s * 12, 6, 0];
            p.foot = [p.s * 12, 10, -44];
            p.heel = -1.34;
          }
        }
      } else if (h("split")) {
        hip = [0, 88, 0];
        r.foot[2] = -28;
        l.foot[2] = 29;
      }
      if (chest) {
        tilt = 0.98;
        hip = [0, 73, 0];
        tube([0, 48, -8], [0, 94, 62], 15, 6, 0.31);
        tube([0, 0, 49], [0, 85, 49], 3);
        for (const p of limbs) p.foot = [p.s * 22, 8, -49];
      } else if (hinged) {
        tilt = seat ? 0.65 : 1.08;
        if (!seat) hip = [0, 83, -19];
        if (h("tripod")) {
          bench(29, 48, 53, 36, 72);
          tilt = 1.29;
        }
        yaw = 1.05;
      }
      if (h("push")) {
        const dip = sin(PI * clamp(t / 0.32)) ** 2;
        hip = [0, 96 - 20 * dip, -14 * dip];
        tilt = 0.24 * dip;
      }
      const T = top();
      if (is("shrug")) shoulder = add(T, [0, 4 * u, 0]);
      for (const p of limbs) {
        const s = p.s,
          k = alt ? max(0, s * q) ** 2 : h("push") ? ease((t - 0.17) / 0.28) - ease((t - 0.6) / 0.4) : u;
        const active = !single || p === r;
        let dir = neutral ? Z : X;
        const origin = add(shoulder ?? T, [s * 20, 0, 0]);
        const reach = (x, y, z) => (p.wrist = add(origin, [x * s, y, z]));
        if (!active) {
          reach(14, -54, 12);
          if (horizontal) reach(14, -4, 27);
          if (h("tripod")) {
            p.wrist = [29, 50, 46];
            p.grip = Z;
            p.palm = true;
          }
          if (h("concentration")) reach(9, -39, 36);
          continue;
        }

        if (is("press")) {
          reach((neutral ? 6 : 19) * (1 - k), 9 + 52 * k, (neutral ? 24 : 13) * (1 - k) + 4);
          p.guide = [s * (neutral ? 0.22 : 1), -1, neutral ? 0.78 : 0.18];
        } else if (is("bench")) {
          const v = h("close") ? (neutral ? -11 : -2) : neutral ? 5 : 15;
          reach(
            v * (neutral && h("close") ? 1 : 1 - 0.88 * k),
            (ground ? 31 : 22) + (ground ? 29 : 38) * k,
            6 - 4 * k,
          );
          p.guide = [s * (h("close") ? 0.23 : 1), -1, 0.74];
        } else if (is("fly")) {
          const th = (alt ? 1 - k : k) * 1.32 + 0.21;
          reach(57 * cos(th), 57 * sin(th) + (ground ? 3 : 0), 2);
          p.guide = [s, -1, 0.66];
          dir = Z;
        } else if (is("row")) {
          reach((h("high") ? 19 : 8) * k + 6, -54 + 43 * k, -(h("high") ? 7 : 20) * k + 5);
          p.guide = [s * (h("high") ? 1 : 0.28), 0.44, -1];
          dir = w("bar") ? X : Z;
        } else if (is("raise reverseFly")) {
          const rear = is("reverseFly"),
            front = h("front"),
            scap = h("scaption");
          const a = 0.13 + 1.36 * k;
          reach(
            front ? (w("plate") ? -9 : 5) : (scap ? 39 : 58) * sin(a),
            -58 * cos(a),
            rear ? -6 * k : front ? 58 * sin(a) : scap ? 40 * sin(a) : 9,
          );
          p.guide = [s, -0.45, -1];
          dir = front ? X : Z;
        } else if (is("curl")) {
          const th = 0.16 + 2.24 * k;
          p.elbow = add(origin, [s * 9, -29, 5]);
          p.wrist = add(p.elbow, [h("cross") ? -s * 22 * k : 0, -29 * cos(th), 29 * sin(th)]);
          if (h("cross")) p.wrist = add(p.elbow, mul(norm(sub(p.wrist, p.elbow)), 30));
        } else if (is("triceps")) {
          if (h("overhead")) {
            const th = 2.48 - 2.38 * k;
            p.elbow = add(origin, [s * 8, 29, -4]);
            p.wrist = add(p.elbow, [0, 29 * cos(th), -29 * sin(th)]);
          } else {
            p.elbow = add(origin, [s * 9, -9, -28]);
            p.wrist = add(p.elbow, [0, -29 * cos(1.45 * k), -29 * sin(1.45 * k)]);
          }
          dir = Z;
        } else if (is("pullover")) {
          reach(0, 56 * cos(1.34 * k), -56 * sin(1.34 * k));
          p.guide = [s, -1, 0.1];
        } else if (is("shrug")) {
          reach(10, -59, w("bar") ? 19 : 5);
          dir = Z;
        }
        if (!w("bar plate")) p.load = dir;
      }
      if (w("bar")) {
        barGrip = true;
        gym.push(["iron", mix(r.wrist, l.wrist, 0.5), X, true]);
      }
      if (w("plate")) gym.push(["disk", mix(r.wrist, l.wrist, 0.5), Z, 12, 2, 6]);
    }
  } else if (id.startsWith("fl")) {
    const v = h("hold") ? 0.03 * u : u;
    yaw = 1.05;
    if (is("plank bear bird quadruped")) {
      const elbow = variant.startsWith("elbow") || h("kneeDrive") || h("long");
      const crawl = is("bird quadruped"),
        bear = is("bear"),
        knee = h("knee") || h("elbowKnee"),
        pike = h("pike") || h("elbowPike");
      const high = elbow ? 34 : 64;
      const shiftZ = h("rock") ? 18 * u : 0;
      shoulder = [0, high, 50 - shiftZ];
      hip = [
        0,
        crawl ? 50 - 0.2 * shiftZ : bear ? 57 : high - (high - 18) * 0.37 + (pike ? 32 * u : 0),
        50 - shiftZ,
      ];
      hip[2] -= sqr(53 ** 2 - (hip[1] - high) ** 2);
      face = norm(sub(shoulder, hip));
      for (const p of limbs) {
        const s = p.s,
          rSide = p === r,
          third = elbow ? 81 : h("long") ? 76 : 50;
        p.wrist = [s * 21, elbow ? 4 : 2.3, third];
        p.grip = Z;
        if (elbow) p.elbow = [s * 21, 4, 51];
        p.foot = [s * 17, 19, hip[2] - sqr(87 ** 2 - (hip[1] - 19) ** 2)];
        p.kneeGuide = [s * 0.28, -1, 0];
        p.heel = 1.43;
        if (knee) {
          p.knee = [s * 11, 6, hip[2] - sqr(44 ** 2 - (hip[1] - 6) ** 2)];
          p.foot = add(p.knee, [0, 16, -41]);
          p.heel = -1.3;
        }
        if (crawl || bear) {
          p.knee = [s * 12, bear ? 13 : 6, hip[2] + shiftZ];
          p.foot = [s * 14, bear ? 19 : 10, p.knee[2] - 43];
          p.heel = bear ? 1.4 : -1.31;
          if (p === l && (h("leg") || (h("lateral") && crawl) || h("kick") || h("lift"))) {
            const z = h("lateral") ? 0.61 * v : 0,
              pitch = v * 1.55;
            p.knee = add(hip, [10 + 44 * sin(z), -44 * cos(pitch) * cos(z), -44 * sin(pitch) * cos(z)]);
            p.foot = add(
              p.knee,
              h("kick") ? [0, 44 * sin(1.46 * u + 0.1), -44 * cos(1.46 * u + 0.1)] : [1, 5, -43],
            );
          }
        }
        if (bear && rSide && h("reach")) {
          p.wrist = [-21, 2.3 + 21 * u, 50 + 42 * u];
          p.grip = null;
        }
        if (
          rSide &&
          ["reach", "arm", "elbowReach", "lateral"].includes(variant) &&
          !bear &&
          (!h("lateral") || crawl)
        ) {
          p.wrist = add(shoulder, [
            -21 - (h("lateral") ? 25 * v : 0),
            -60 * cos(1.58 * v),
            59 * sin(1.58 * v),
          ]);
          p.grip = null;
          p.elbow = null;
        }
        if ((h("crawl") || h("lateral")) && !crawl) {
          const idx = max(0, q * s);
          const d = h("crawl") ? 2 : 0;
          const travel = d ? 14 : 8;
          p.foot[d] += travel * c * s;
          p.foot[1] += idx * 7;
          p.wrist[d] -= s * travel * c;
          p.wrist[1] += idx * 8;
          if (!d) {
            p.foot[0] += s * 10;
            p.wrist[0] += s * 5;
          }
          if (bear) {
            p.knee[d] += travel * c * s + (d ? 0 : s * 10);
            p.knee[1] += idx * 7;
            p.knee[1] = hip[1] - sqr(44 * 44 - (p.knee[0] - 9 * s) ** 2 - (p.knee[2] - hip[2]) ** 2);
          }
        }
        if (h("jackStep")) p.foot[0] += s * 26 * u;
        if (h("wrist")) p.grip = mul(Z, -1);
        if (rSide && (h("tap") || h("elbowTap") || h("drag"))) {
          p.wrist = mix(p.wrist, h("drag") ? [23, 9, 28] : [16, high - 6, 50], u);
          if (h("drag")) {
            p.wrist[1] = 10;
            p.load = Z;
          }
          p.elbow = null;
          p.grip = null;
        }
        if (rSide && (h("cross") || h("kneeDrive"))) {
          const th = 0.04 + 2.83 * v,
            dy = 7 + 8 * v;
          const theta = th + (h("cross") ? 0.33 * v : 0);
          p.knee = add(hip, [
            -9 - sin(theta) * sqr(44 ** 2 - dy ** 2),
            -dy,
            -cos(theta) * sqr(44 ** 2 - dy ** 2),
          ]);
          p.foot = add(p.knee, [0, 19 - p.knee[1], -sqr(44 ** 2 - (19 - p.knee[1]) ** 2)]);
        }
      }
    } else if (is("sidePlank sideLying")) {
      const floor = is("sideLying"),
        knees = h("knee") || h("kneeStar"),
        straight = h("straight");
      yaw = -0.33;
      hip = [0, floor ? 21 : h("hipDip") ? 29 + 13 * u : knees ? 38 : 42, 0];
      shoulder = [-51, floor ? 22 : straight ? 79 : 54, 0];
      const dir = norm(sub(shoulder, hip));
      across = norm([dir[1], -dir[0], 0]);
      face = dir;
      for (const p of limbs) {
        const s = p.s,
          high = p === l,
          active = high || (h("lower") && p === r);
        const swing =
          h("raise") || h("star") || h("kneeStar")
            ? 0.65 * u
            : h("circle")
              ? 0.43 + 0.18 * q
              : h("lower")
                ? high
                  ? 0.56
                  : 0.25 * u
                : 0;
        const elev = floor ? 18 + s * 10 : high ? 24 : 8;
        p.foot = [82, elev, 0];
        p.heel = 0;
        if (active && swing) p.foot = [85 * cos(swing), elev + 78 * sin(swing), h("circle") ? 14 * c : 0];
        p.kneeGuide = [0, 0, 1];
        if (knees || h("clam") || h("knee") || (h("kneeDrive") && high) || (h("kick") && high)) {
          const angle = h("kneeDrive") ? v * 1.77 : h("kick") ? v * 1.12 : 0.62;
          const tilt = high ? (h("kneeStar") || h("knee") || h("clam") ? 0.72 * u : 0) : 0;
          p.knee = add(add(hip, mul(across, s * 9)), [
            42 * cos(angle) * cos(tilt),
            41 * sin(tilt),
            42 * sin(angle) * cos(tilt),
          ]);
          if (knees && p === r) p.knee = [36, 8, 8];
          p.foot = add(p.knee, [36, 0, -24]);
          if (h("knee")) {
            p.foot[1] = high ? 30 + 30 * u : 10;
            p.knee = null;
            p.kneeGuide = [0, 0, 1];
          }
          if (h("clam") && high) {
            p.foot = [67, 27, 0];
            p.knee = null;
            p.kneeGuide = [0, u * 1.4, 1];
          }
        }
      }
      r.wrist = add(shoulder, [-6, -18, 32]);
      r.elbow = [-50, 5, 0];
      r.wrist[1] = 5;
      if (straight) {
        r.elbow = null;
        r.wrist = [-50, 3, 0];
      }
      if (floor) {
        r.elbow = null;
        r.wrist = [-102, 5, 3];
      }
      l.guide = [0, -0.4, 1];
      r.grip = Z;
      if (floor) {
        r.grip = [-1, 0, 0];
        r.wrist = [-104, 4, 1];
      }
      const theta = h("thread") ? 2.1 * u : h("open") ? PI * (u - 0.5) : h("reach") ? 1.47 * u : 0;
      l.wrist = add(shoulder, [
        h("reach") ? -55 * sin(theta) : 0,
        20 + 42 * cos(theta),
        h("reach") ? 0 : 54 * sin(theta),
      ]);
      if (floor && !h("open")) l.wrist = [-26, 5, 36];
      if (h("weighted")) {
        l.wrist = add(hip, [0, 19, 9]);
        l.load = X;
      }
    } else if (is("bridge thrust")) {
      const high = is("thrust"),
        back = high ? 54 : 13,
        foot = h("bench") ? 42 : 0;
      const lift = h("march") || h("walkout") ? 1 : v;
      if (high) bench(0, 42, -56, 98, 38);
      if (foot) bench(0, 42, 58, 76, 44);
      hip = [0, high ? 23 + 31 * lift : 13 + 28 * lift, 0];
      shoulder = [0, back, -sqr(53 ** 2 - (hip[1] - back) ** 2)];
      face = high ? norm(sub(shoulder, hip)) : [0, 0.1, -1];
      for (const p of limbs) {
        const s = p.s;
        p.kneeGuide = [h("frog") ? s * 0.96 : 0, 1, 0];
        p.foot = [
          s * (h("frog") ? 8 : 17),
          foot + (h("heels") ? 10 : 8),
          h("long") ? 74 : h("walkout") ? 47 + 26 * v : h("stagger") ? 50 + s * 16 : 48,
        ];
        if (h("heels")) p.heel = -1.08;
        if (h("single") && s > 0) {
          p.foot = [14, hip[1] + 44, 74];
          p.heel = -1.3;
        }
        if (h("march") && s > 0) {
          p.foot = [14, 8 + 68 * v, 48];
          p.heel = -v;
        }
        p.wrist = add(hip, [s * 24, 5 - hip[1], 9]);
        p.grip = Z;
        if (!w("none")) p.wrist = add(hip, [s * 11, 17, 3]);
        if (h("reach")) p.wrist = add(shoulder, [s * 20, 58, 0]);
      }
      if (!w("none")) gym.push(["iron", add(hip, [0, 16, 3]), X]);
    } else if (is("prone")) {
      hip = [0, 13, 0];
      shoulder = [0, 15 + (h("back") ? 17 * u : 0), 51];
      face = norm(sub(shoulder, hip));
      for (const p of limbs) {
        const s = p.s,
          k = h("alternate") ? max(0, q * s) : u;
        const angle = h("snow") ? PI * v : h("W") ? 1.5 : h("curl") ? 2.9 : 0.19;
        p.wrist = add(shoulder, [
          s * (20 + 56 * sin(angle)),
          5 - shoulder[1] + (h("arm") || h("W") || h("alternate") || h("snow") ? k * 16 : 0),
          56 * cos(angle),
        ]);
        if (h("W")) p.wrist = [s * 45, 4 + 12 * u, 68];
        p.knee = [s * 12, 9 + (h("leg") ? 12 * u : h("alternate") ? max(0, -s * q) * 12 : 0), -43];
        const rot = h("curl") && s < 0 ? v * 1.8 : h("quad") && s < 0 ? 1.7 + 0.3 * v : 0;
        p.foot = add(p.knee, [0, 2 + 43 * sin(rot) + (p.knee[1] - 9), -43 * cos(rot)]);
        p.heel = -1.23;
        if (h("quad") && s < 0) p.wrist = p.foot;
      }
    } else if (is("seated kneel standing")) {
      const seated = is("seated"),
        kneel = is("kneel");
      const bend = h("fold") || h("straddle") || h("child");
      const side = h("side");
      const boat = h("boat") || h("tuck");
      hip = [0, seated ? 14 : kneel ? 50 : 96, 0];
      tilt = bend ? (h("child") ? 1.56 : 0.87) * u : h("hinge") ? 0.86 * u : boat ? -0.53 : 0;
      if (h("child")) {
        hip = [0, 50 - 14 * u, -35 * u];
        tilt = 1.27 + 0.5 * u;
        face = Z;
      }
      if (side) shoulder = [-26 * u, hip[1] + 53 - 7 * u, 0];
      if (h("twist") || h("rotation")) across = [cos(0.8 * q), 0, sin(0.8 * q)];
      yaw = bend || boat ? 1.17 : 0.38;
      for (const p of limbs) {
        const s = p.s;
        if (seated) {
          p.foot = [
            s * (h("straddle") ? 59 : 14),
            10 + (boat ? 34 : 0) + (h("straight") && p === r ? 24 * u : 0),
            boat ? 59 - (h("tuck") ? 28 * u : 0) : h("straddle") ? 61 : 85,
          ];
          p.heel = -1.24;
          p.kneeGuide = Y;
          if (h("butterfly")) {
            p.foot = [s * 6, 11, 39];
            p.kneeGuide = [s, 1 - u * 0.87, 0];
          }
        } else if (kneel) {
          p.knee = [s * 12, 6, h("child") ? -3 * u : 0];
          p.foot = [s * 14, 11, -43];
          p.heel = -1.34;
          if (h("hip") || h("quad")) {
            if (p === r) {
              p.knee = null;
              p.foot = [-16, 8, 64];
              p.heel = 0;
            }
            hip = [0, 50 - 4 * u, 17 * u];
            if (h("quad") && p === l) {
              p.foot = [16, 44, -21];
              p.wrist = p.foot;
            }
          }
        }
        const T = top();
        p.wrist ??= add(T, [s * 29, -53, 10]);
        if (seated) p.wrist = add(hip, [s * 21, 8, 53]);
        if (h("boat")) p.wrist = add(T, [s * 26, -4, 55]);
        if (h("straight")) p.wrist = add(hip, [s * 26, -11, -19]);
        if (bend) p.wrist = add(T, [s * 19, h("child") ? -24 : -42, 43]);
        if (h("child")) {
          p.wrist = [s * 19, 2.4, 68];
          p.grip = Z;
          p.palm = true;
          p.guide = [s * 0.4, -1, 0];
        }
        if (h("twist") || h("rotation")) p.wrist = add(T, mul(across, s * 64));
        if (h("overhead") || h("reach") || (side && p === l))
          p.wrist = add(T, [s * 19 - (side ? 29 * u : 0), 54 + 6 * u, 5]);
        if (h("chest")) p.wrist = add(T, [s * (23 + 48 * u), -6, 51 - 67 * u]);
        if (h("shoulder")) p.wrist = add(T, [p === r ? 37 * u : -12, -11, 36]);
        if (h("butterfly")) p.wrist = add(hip, [s * 9, 0, 38]);
      }
    } else {
      const dead = is("deadbug"),
        crunch = is("crunch"),
        leg = is("legRaise"),
        supine = is("supine");
      const full = h("full") || h("single"),
        arch = h("hollow") || full;
      const upper = h("reverse") ? 0 : crunch ? (full ? 0.86 : 0.43) * v : arch ? 0.33 : 0;
      hip = [0, 13 + (h("reverse") ? 6 * u : h("pelvic") ? 3 * u : 0), 0];
      shoulder = [0, 13 + 53 * sin(upper), -53 * cos(upper)];
      face = norm([0, upper + 0.08, -1]);
      yaw = -1.16;
      if (h("cross") || h("bicycle")) across = norm([1, 0.49 * (h("cross") ? u : q), 0]);
      for (const p of limbs) {
        const s = p.s,
          k = s < 0 ? u : max(0, -q),
          active = s < 0;
        const down = h("straight") || h("hollow") || h("circles") || h("flutter") || h("single");
        p.foot = [s * 15, 8, 54];
        p.kneeGuide = Y;
        p.wrist = [s * 25, 5, -1];
        p.grip = Z;
        if (leg || full) {
          let angle = 0.05 + 1.34 * v;
          if (h("single") && !active) angle = 0.04;
          if (h("flutter")) angle = 0.34 + 0.23 * s * q;
          if (h("hollow")) angle = 0.27 + 0.015 * u;
          if (h("circles")) angle = 0.64 + 0.22 * c;
          const f = h("bent") ? 63 : 87;
          p.foot = [s * 14 + (h("circles") ? 17 * q : 0), 13 + f * sin(angle), f * cos(angle)];
          p.heel = -1.35;
        }
        if (dead || h("bicycle") || h("reverse") || h("tuck")) {
          let m = h("bicycle")
            ? 0.5 + 0.5 * s * q
            : h("legs")
              ? v
              : h("arms") || h("press") || h("hold") || h("pullover")
                ? 0
                : active
                  ? v
                  : 0;
          p.foot = [s * 13, 56 - m * 42, 44 + 39 * m];
          if (h("march")) p.foot = [s * 14, 8 + 48 * m, 54 - 10 * m];
          if (h("heelSlide")) p.foot = [s * 14, 8, 49 + 37 * m];
          if (h("tap")) p.foot = [s * 13, 56 - 48 * m, 44 + 13 * m];
          if (h("straight")) p.foot = [s * 13, 13 + 86 * cos(m * 1.47), 86 * sin(m * 1.47)];
          if (h("reverse") || h("tuck")) p.foot = [s * 12, 54 + 12 * u, 48 - 29 * u];
          if (h("crossPress") && active) p.foot = [s * 15, 8, 52];
          p.heel = -1;
        }

        if (crunch || arch) {
          p.grip = null;
          p.wrist = add(shoulder, [s * 21, 24, 37]);
          if (full || h("reach") || h("vertical")) p.wrist = add(shoulder, [s * 14, 52, 22]);
          if (h("vertical")) {
            p.foot = [s * 13, 99, 0];
            p.heel = -1.29;
          }
          if (h("heel")) p.wrist = add(hip, [s * 19, 0, 11 + s * 12 * q]);
          if (h("bicycle") || h("cross")) p.wrist = add(shoulder, [s * 16, 8, -18]);
          if (h("hollow")) p.wrist = add(shoulder, [s * 21, 1, -56]);
          if (w("plate")) p.wrist = add(shoulder, [s * 12, 15, 13]);
        }
        if (dead) {
          const reach = h("pullover") || h("arms") || (!active && (h("opposite") || h("straight")));
          const th = reach ? u * 1.62 : 0;
          p.grip = null;
          p.wrist = add(shoulder, [s * (h("pullover") ? 7 : 19), 59 * cos(th), -59 * sin(th)]);
          if (h("press")) p.wrist = [s * 12, 53, -6];
          if (h("crossPress") && active) p.wrist = [12, 51, -7];
          if (w("pair")) p.load = X;
        }
        if (supine) {
          if (h("rotation")) {
            p.kneeGuide = [q, 0.93, 0];
            yaw = -0.56;
          }
          if (h("bent") && active) p.kneeGuide = [-1.9 * u, 1, 0];
          if (h("hug") || h("double")) {
            if (active || h("double")) {
              p.foot = [s * 14, 51, 41 - 29 * v];
              p.wrist = [s * 14, 52, 0 - 17 * v];
              p.grip = null;
            }
          }
          if (h("ham") && active) {
            p.foot = [-14, 58 + 38 * u, 43 - 34 * u];
            p.heel = -1.21;
            p.wrist = [-19, 51, -4];
            p.grip = null;
          }
          if (h("straight") && active) {
            p.foot = [-12, 13 + 85 * sin(1.3 * u), 86 * cos(1.3 * u)];
            p.heel = -1;
          }
          if (h("reach")) {
            p.grip = null;
            p.wrist = add(shoulder, [s * 18, 55 * cos(1.66 * v), -55 * sin(1.66 * v)]);
          }
        }
      }
      if (w("single")) gym.push(["iron", mix(r.wrist, l.wrist, 0.5), X]);
      if (w("plate")) gym.push(["disk", mix(r.wrist, l.wrist, 0.5), Y, 13, 2, 6]);
    }
  } else throw Error(id);
  shoulder = top();
  const dir = norm(sub(shoulder, hip));
  for (const p of limbs) {
    const s = p.s;
    p.pelvis ??= add(hip, mul(across, s * 9));
    p.shoulderP ??= add(shoulder, mul(across, s * 20));
    p.foot[1] = max(p.foot[1], 7.55 * abs(cos(p.heel)) + max(-6 * sin(p.heel), 18 * sin(p.heel)));
    const footReach = sub(p.foot, p.pelvis);
    if (hypot(...footReach) > 90) p.foot = add(p.pelvis, mul(norm(footReach), 90));
    p.knee ??= bend(p.pelvis, p.foot, p.kneeGuide ?? [s * 0.09, 0, 1], 44.6);
    p.wrist ??= add(p.shoulderP, [s * 12, -55, 13]);
    const reach = sub(p.wrist, p.shoulderP);
    if (hypot(...reach) > 63) p.wrist = add(p.shoulderP, mul(norm(reach), 63));
    p.elbow ??= bend(p.shoulderP, p.wrist, p.guide ?? [s * 0.52, -0.78, -0.69], 31);
  }
  return {
    hip,
    shoulder,
    face: face ?? norm(add(dir, [0, 0, -0.42 * tilt])),
    across,
    limbs,
    balls: [],
    gym,
    barGrip,
    yaw,
  };
}

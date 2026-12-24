// Motion specifications for the numbered BSC source index. World in cm, Y up, feet facing +Z.
// Motion, grip and apparatus are solved together; equipment follows the moving attachment.
const { sin, cos, PI, abs, hypot, min, max, sqrt } = Math;
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  plus = (a, b) => a.map((v, i) => v + b[i]),
  times = (a, t) => a.map((v) => v * t),
  diff = (a, b) => a.map((v, i) => v - b[i]),
  unit = (a) => times(a, 1 / (hypot(...a) || 1)),
  lerp = (a, b, t) => plus(a, times(diff(b, a), t)),
  rot = (a, w) => [a[0] * cos(w) + a[2] * sin(w), a[1], a[2] * cos(w) - a[0] * sin(w)],
  clamp = (x) => max(0, min(1, x)),
  ease = (x) => 0.5 - 0.5 * cos(PI * clamp(x)),
  bell = (x) => sin(PI * clamp(x)) ** 2;
export const motionTime = (n) =>
  n === 8
    ? 5.8
    : n === 400
      ? 6.8
      : [48, 403, 467, 479, 378].includes(n)
        ? 5.4
        : n >= 376 && n <= 396
          ? 3.7
          : n === 7 || n === 155 || n === 25
            ? 4
            : n >= 426 && n <= 450
              ? 2.6
              : 3;
export const cut = (n) =>
  [
    40, 42, 331, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393,
    394, 396, 397, 398, 399, 400, 430, 433, 440, 441, 443, 446, 447, 448, 449, 450, 492, 493,
  ].includes(n) ||
  (n >= 351 && n <= 375) ||
  (n >= 401 && n <= 417) ||
  n === 423;
export function performance(n, t, bend, target) {
  const any = (...ns) => ns.includes(n),
    range = (a, b) => n >= a && n <= b,
    phase = (a, b) => ease((t - a) / (b - a)),
    ramp = (a, b, c, d) => phase(a, b) - phase(c, d);
  const u = any(7, 155, 25)
      ? ramp(0, 0.36, 0.7, 1)
      : n === 8
        ? ramp(0, 0.73, 0.74, 1)
        : ramp(0, 0.49, 0.54, 1),
    a = t * 2 * PI,
    q = sin(a),
    c = cos(a);
  const base = (family, load = "none", variant = "standard", time = t) =>
    target([(n < 151 ? "lo" : "up") + "Custom", "", family, load, variant], time, bend);
  const floor = (g, v, load = "none", time = t) => target(["flCustom", "", g, load, v], time, bend);
  let H = [0, 96, 0],
    T = null,
    tilt = 0,
    A = X,
    F = null,
    yaw = 0.75,
    gym = [],
    arms = [-1, 1].map((s) => ({ s, foot: [s * 14, 8, 0], heel: 0 })),
    [r, l] = arms,
    barGrip = false;
  const top = () => T || plus(H, [0, 53 * cos(tilt), 53 * sin(tilt)]),
    pos = (p, x, y, z) => plus(top(), [p.s * x, y, z]),
    both = (fn) => arms.forEach((p) => fn(p, p.s)),
    tube = (a, b, r = 2, k = 7, w = r) => gym.push(["tube", a, b, r, k, w]),
    box = (o, w, h, d, k = 8) => gym.push(["box", o, w, h, d, k]),
    sphere = (o, r, k = 17, y = r, z = r) => gym.push(["sphere", o, r, k, y, z]),
    disk = (o, axis, r = 13, w = 2, k = 6) => gym.push(["disk", o, axis, r, w, k]),
    bench = (y = 44, z = -3, w = 36, length = 55) => gym.push(["bench", 0, y, z, w, length]),
    lift = (p, w, guide = null) => {
      p.wrist = w;
      if (guide) p.guide = guide;
      return w;
    },
    grips = (x, y, z, guide) =>
      both((p, s) => lift(p, pos(p, x, y, z), guide && [s * guide[0], guide[1], guide[2]])),
    db = (p, d = Z) => (p.load = d),
    bar = (o, axis = X) => {
      gym.push(["iron", o, axis, true]);
      barGrip = true;
    },
    center = () => lerp(r.wrist, l.wrist, 0.5),
    held = (o, spread = 9) =>
      both((p, s) => {
        p.wrist = plus(o, [s * spread, 0, 0]);
        p.closed = Y;
      }),
    plate = (o, d = Z) => {
      held(o, 13);
      disk(o, d);
      disk(o, d, 5, 2.3, 7);
    },
    kb = (p, invert = false, rack = false) => {
      const hold = p.wrist,
        g = rack ? p.s * 7 : 0,
        dir = invert ? 1 : -1;
      p.closed = Z;
      const O = plus(hold, [g, dir * (rack ? 10 : 15), 0]);
      sphere(O, 9.2);
      disk(O, Y, 9.4, 0.7, 5);
      tube(plus(hold, [0, 0, -7]), plus(hold, [0, 0, 7]), 1.6, 6);
      for (const k of [-1, 1]) tube(plus(hold, [0, 0, k * 7]), plus(O, [0, 0, k * 6]), 1.4, 6);
    },
    ball = (o, d = 11) => {
      held(o, d);
      sphere(o, d, 10);
      disk(o, Y, d + 0.09, 0.65, 5);
    },
    line = (src, to, band = false, mastZ = src[2]) => {
      if (!band) {
        tube([src[0], 0, mastZ], [src[0], max(132, src[1] + 13), mastZ], 2.8, 8);
        if (mastZ !== src[2]) tube([src[0], src[1], mastZ], src, 2.8, 8);
        disk(src, X, 4.1, 2, 7);
      }
      sphere(src, 2.2, 5);
      tube(src, to, band ? 1.1 : 0.59, band ? 18 : 6);
      sphere(to, 2.1, 7);
    },
    tether = (p, src, band = false) => {
      p.closed = X;
      line(src, p.wrist, band);
    },
    pairbar = (o, w = 34) => {
      bar(o);
      both((p, s) => (p.wrist = plus(o, [s * w, 0, 0])));
    },
    pivot = (o, ground) => {
      tube(ground, o, 1.68, 7);
      disk(lerp(o, ground, 0.12), unit(diff(o, ground)), 15, 3);
      sphere(ground, 5, 6);
      box(ground, 30, 4, 23);
    },
    seat = (back = true) => {
      H = [0, 55, 0];
      bench();
      if (back) box([0, 79, -17], 38, 88, 7, 6);
      both((p, s) => {
        p.foot = [s * 16, 8, 48];
      });
      yaw = 0.93;
    },
    kneel = (half = false) => {
      H = [0, 49, 0];
      both((p, s) => {
        if (half && s < 0) p.foot = [-16, 8, 43];
        else {
          p.knee = [s * 12, 6, 0];
          p.foot = [s * 14, 14, -43];
          p.heel = -1.05;
        }
      });
      yaw = 0.93;
    },
    bosu = () => {
      sphere([0, 1, 0], 31, 18, 17, 31);
      disk([0, 1, 0], Y, 32, 1);
      H = [0, 109, 0];
      r.foot = [-3, 25, 0];
      l.foot = [17, 63, 33];
    },
    split = () => {
      H = [0, 86, 0];
      r.foot = [-15, 8, 33];
      l.foot = [15, 20, -39];
      l.heel = 1.09;
    },
    column = (x, h, z = 0) => {
      box([x, h / 2, z], 5, h, 6);
      box([x, 2, z], 12, 4, 56, 6);
      disk([x, h, z], X, 4, 3, 7);
    },
    vest = () => {
      let e = top();
      for (let s of [-1, 1]) {
        tube(plus(e, [s * 11, 0, 0]), plus(H, [s * 11, 7, 0]), 4.6, 17, 14);
      }
    },
    runway = (v = 0) => {
      H = [0, 94 - 2 * abs(q), v];
      both((p, s) => {
        p.foot = [s * 11, 8 + 13 * max(0, s * q), v + s * 25 * c];
      });
      yaw = 1.02;
    },
    brace = () => {
      grips(10, -12, 21, [1, -1, 0]);
    };
  function finish() {
    T = top();
    for (const p of arms) {
      const s = p.s;
      p.pelvis ??= plus(H, times(A, s * 9));
      p.shoulderP ??= plus(T, times(A, s * 20));
      p.foot[1] = max(p.foot[1], 7.55 * abs(cos(p.heel)) + max(-6 * sin(p.heel), 18 * sin(p.heel)));
      const dv = diff(p.foot, p.pelvis);
      if (!p.knee && hypot(...dv) > 90) p.foot = plus(p.pelvis, times(unit(dv), 90));
      p.knee ??= bend(p.pelvis, p.foot, p.kneeGuide ?? [s * 0.08, 0, 1], 44.5);
      p.wrist ??= plus(p.shoulderP, [s * 9, -55, 11]);
      const reach = diff(p.wrist, p.shoulderP);
      if (!p.elbow && hypot(...reach) > 63) p.wrist = plus(p.shoulderP, times(unit(reach), 63));
      p.elbow ??= bend(p.shoulderP, p.wrist, p.guide ?? [s * 0.44, -0.8, -0.75], 31);
    }
    return {
      hip: H,
      shoulder: T,
      face: F || unit(plus(diff(T, H), [0, 0, -17 * tilt])),
      across: A,
      limbs: arms,
      gym,
      barGrip,
      yaw,
      balls: [],
    };
  }
  function adapt(p) {
    H = p.hip;
    T = p.shoulder;
    A = p.across;
    F = p.face;
    yaw = p.yaw;
    arms = p.limbs;
    [r, l] = arms;
    gym = p.gym;
  }

  if (n <= 25) {
    const v = any(24) ? ramp(0, 0.5, 0.55, 0.77) : u,
      half = any(10, 22),
      mach = any(19, 20, 23, 24, 25);
    H = [
      0,
      96 - v * (half ? 19 : n === 6 ? 41 : 36),
      -(n === 19 ? 33 : n === 20 ? 35 : 0) - v * (n === 3 ? 14 : n === 4 ? 29 : mach ? 17 : 23),
    ];
    tilt = mach ? -0.22 : v * (n === 3 ? 0.33 : n === 4 ? 0.68 : 0.46);
    yaw = 0.96;
    if (n <= 10) {
      pairbar(plus(top(), [0, n === 4 ? -1 : 5, n === 4 ? -13 : -8]), n === 4 ? 48 : 41);
      if (n === 5)
        both((p, s) => {
          p.wrist = pos(p, 19, -10, 22);
          tube(pos(p, 19, 5, -9), p.wrist, 2.7, 8);
        });
      if (n === 6) bench(44, -41, 67, 39);
      if (n === 9)
        for (let s of [-1, 1]) {
          column(54 * s, 164, -43);
          tube([s * 54, 110, -43], [s * 54, 110, 26], 2, 8);
        }
    } else if (n === 12) {
      const o = pos(r, 0, -6, 23);
      held(o);
      sphere(o, 10);
      tube(plus(o, [-8, 7, 0]), plus(o, [8, 7, 0]), 1.5, 7);
    } else if (n === 13) {
      grips(24, 2, 15);
      both((p) => kb(p, false, true));
    } else if (n === 16 || n === 21) {
      const o = pos(r, 0, -6, 28);
      held(o, 5);
      if (n === 16) pivot(o, [0, 2, 176]);
      else line([0, 10, 142], o);
    } else if (any(17, 18, 22)) {
      brace();
      tube(plus(H, [-15, 2, 0]), plus(H, [15, 2, 0]), 5, 17);
      if (n === 17) pivot(H, [0, 2, 144]);
      else {
        disk([0, 0, 0], X, n === 22 ? 16 : 11, 6);
        line([0, 2, 0], H, true);
        both((p, s) => box([s * 19, 2, 0], 20, 4, 39));
      }
    } else {
      const O = top();
      grips(24, 0, 19);
      both((p, s) => {
        let pad = pos(p, 16, 7, -7);
        tube(pad, pos(p, 16, 7, 17), 5, 6);
        tube(pos(p, 16, 7, 17), p.wrist, 1.6, 7);
        if (n === 20) tube(pad, [s * 16, 167, -146], 4, 7);
        else tube([s * 16, 1, -78], [s * 16, 197, -15], 3, 7);
      });
      tube(plus(H, [0, -4, -11]), plus(O, [0, 3, -12]), 18, 8, 6);
    }
  } else if (n <= 50 || n === 479) {
    const step = range(34, 37),
      walk = any(40, 42),
      v = walk ? ramp(0, 0.46, 0.58, 0.95) : u;
    if (n < 33 || n === 49) {
      H = [0, 87 - 32 * v, -27];
      tilt = 0.23 * v;
      l.foot = [14, n === 27 || n === 28 ? 47 : 20, -78];
      l.heel = 1.25;
      if (n <= 28) bench(28, -78, 72, 33);
      if (n === 32) {
        box([0, 5, 0], 60, 10, 38);
        r.foot[1] = 18;
      }
      if (n === 49) {
        H[2] *= v;
        l.foot = [15, 8 + 13 * v + 10 * abs(q), -78 * v];
        l.heel = v;
      }
    } else if (step) {
      const cross = n === 37;
      box(cross ? [29, 14, 35] : [0, 14, 42], 63, 28, 42);
      H = [(cross ? 18 : 0) * u, 92 + 31 * u, 40 * u];
      tilt = 0.28 * (1 - u);
      r.foot = [cross ? 13 : -14, 36, 42];
      l.foot = [cross ? 32 : 14, 8 + 28 * u + 12 * abs(q), 40 * u * u];
      if (cross) yaw = -0.43;
    } else if (n === 50) {
      H = [-6, 94 - 30 * u, -12 * u];
      l.foot = [14, 27 + 21 * u, 35];
      grips(18, 3, 16);
      both((p, s) => {
        column(31 * s, 180, -22);
        tube(pos(p, 17, 7, -18), pos(p, 17, 7, 13), 5, 6);
        tube(p.wrist, pos(p, 17, 7, 13), 1.6, 7);
      });
    } else {
      const multi = any(48, 479),
        cycle = multi ? (3 * t) % 1 : t,
        d = multi ? Math.floor(3 * t) : 0;
      const lungeDir = walk || (multi && d === 0) ? 1 : -1,
        side = n === 45 || (multi && d === 1),
        stepLen = walk ? phase(0, 0.38) : ease(cycle / 0.3) - ease((cycle - 0.7) / 0.3),
        drop = multi ? ease(cycle / 0.49) - ease((cycle - 0.51) / 0.49) : v;
      H = [
        side ? 34 * drop : 0,
        95 - 35 * drop,
        side ? -15 * drop : walk ? 74 * phase(0, 1) : lungeDir * 28 * drop,
      ];
      tilt = drop * (side ? 0.48 : 0.24);
      l.foot = [
        15 + (side ? 56 : n === 46 ? -38 : 0) * stepLen,
        8 + 10 * sin(PI * stepLen),
        side ? 0 : lungeDir * 74 * stepLen,
      ];
      if (!side) {
        let trail = walk || lungeDir > 0 ? r : l;
        trail.heel = drop;
        trail.foot[1] += 12 * drop;
        if (walk) {
          r.foot[2] = 74 * phase(0.58, 1);
          r.foot[1] += 16 * bell((t - 0.58) / 0.42);
        }
      }
      if (n === 47) {
        box([-14, 4, 0], 30, 8, 37);
        r.foot[1] = 16;
      }
      yaw = side ? 0.3 : n === 46 ? -0.33 : 1.04;
    }
    if (any(27, 34, 42)) pairbar(plus(top(), [0, 5, -8]), 41);
    else if (any(28, 35)) {
      r.wrist = pos(r, 26, 0, 14);
      kb(r, false, true);
    } else if (any(31, 43, 45)) {
      let o = pos(r, 0, -6, 24);
      held(o);
      sphere(o, 10);
      tube(plus(o, [-8, 8, 0]), plus(o, [8, 8, 0]), 2);
    } else if (n === 49) {
      let o = pos(r, 0, 0, 24);
      held(o, 5);
      pivot(o, [0, 2, 171]);
    } else if (n !== 50) {
      grips(38, -56, 1);
      if (n !== 479) db(r);
      if (n !== 48 && n !== 479) db(l);
    }
  } else if (n <= 75) {
    const high = range(65, 67),
      sumo = n === 53,
      single = any(58, 59, 63),
      trap = any(51, 74),
      deep = !high && !single && !any(56, 62);
    if (n === 67) {
      seat(false);
      tilt = 0.93 * u;
    } else {
      H = [
        0,
        96 - (deep ? (sumo ? 30 : n === 72 ? 25 : n === 73 || n === 74 ? 12 : 19) : 11) * u,
        -(deep ? 29 : 22) * u,
      ];
      tilt = u * (sumo ? 0.96 : single ? 1.33 : high ? 0.98 : n === 74 || n === 73 ? 0.96 : 1.23);
      if (sumo)
        both((p, s) => {
          p.foot[0] = s * 38;
          p.kneeGuide = [s * 0.78, 0, 1];
        });
      if (single) {
        r.foot[0] = -6;
        l.foot = [15, 11 + 72 * u, -14 - 87 * u];
      }
    }
    yaw = sumo ? 0.43 : 1.1;
    if (high) {
      pairbar(plus(top(), [0, 5, -10]), 43);
      if (n === 66)
        both((p, s) => {
          p.wrist = pos(p, 18, -9, 22);
          tube(pos(p, 18, 5, -10), p.wrist, 3, 6);
        });
    } else if (n === 64) {
      const o = plus(H, [0, -21 * u, 23 - 31 * u]);
      held(o, 5);
      line([0, 5, -137], o);
    } else {
      const wide = n === 75 ? 54 : sumo ? 19 : trap ? 41 : 34;
      grips(wide, -(n === 75 ? 51 : 58), 14 - (trap ? 30 : 18) * u);
      if (any(56, 58, 68, 69)) {
        if (n === 68) {
          held([0, top()[1] - 53, 14], 5);
          kb({ ...r, wrist: center() });
        } else if (n === 58) kb(l);
        else both((p) => kb(p));
      } else if (any(62, 63)) {
        if (n === 62) held(center(), 5);
        pivot(n === 63 ? l.wrist : center(), [0, 1, 174]);
      } else if (any(70, 71)) {
        db(r);
        if (n === 70) db(l);
      } else if (trap) {
        trapBar();
      } else bar(center());
      if (any(73, 74)) both((p, s) => box([73 * s, 10, 9], 36, 20, 54));
      if (n === 72) box([0, 2, 0], 56, 4, 18);
    }
  } else if (n <= 85 || n === 488) {
    const high = any(76, 80, 81, 83, 84, 488);
    const p = floor(
      high ? "thrust" : "bridge",
      any(80, 488) ? "single" : n === 81 ? "stagger" : n === 85 ? "frog" : "standard",
      "single",
      n === 488 ? 0.5 * ramp(0.03, 0.3, 0.7, 0.97) : t,
    );
    if (any(76, 77, 81, 84, 85)) {
      p.gym.pop();
      p.gym.push(["iron", plus(p.hip, [0, 16, 3]), X, true]);
      p.barGrip = true;
      if (n === 84) for (let s of [-1, 1]) p.gym.push(["tube", [s * 58, 0, 3], [s * 58, 132, 3], 3, 7]);
    }
    if (n === 83) {
      p.gym.pop();
      p.gym.push(["tube", plus(p.hip, [-33, 17, 2]), plus(p.hip, [33, 17, 2]), 8, 8]);
      for (let s of [-1, 1]) p.gym.push(["tube", [s * 33, 4, 38], plus(p.hip, [s * 33, 17, 2]), 3, 7]);
    }
    if (n === 488) {
      p.gym.pop();
      // Keep the free knee flexed, not pointing the toe into a straight-leg raise.
      const free = p.limbs.find((a) => a.s > 0);
      free.knee = plus(free.pelvis, [2, 40, 19]);
      free.foot = plus(free.knee, [0, -30, 32]);
      free.heel = 0;
      for (let a of p.limbs) {
        a.wrist = plus(p.hip, [a.s * 16, 10, 0]);
        a.elbow = bend(a.shoulderP, a.wrist, [a.s, 0, 0], 31);
      }
    }
    return p;
  } else if (any(86, 88, 92, 93, 94, 103, 108)) {
    tilt = any(86, 88) ? 0.35 : 0.04;
    H = [5, 94, 0];
    l.foot = [11, 8, 0];
    r.cuff = true;
    if (any(86, 88)) r.foot = [-14, 11 + 14 * u, 11 - 52 * u];
    if (n === 94) {
      r.foot = [-14, 9 + 45 * u, -17 + 51 * u];
      line([0, 48, -96], H, true);
      box(H, 35, 10, 22, 17);
    } else if (n === 92 || n === 93) {
      r.foot = n === 92 ? [-18 - 40 * u, 12 + 14 * u, 4] : [-52 + 65 * u, 21 - 8 * u, 24];
      yaw = 0.34;
    } else if (any(103, 108)) {
      r.knee = [-12, 51, 0];
      r.foot = [-12, 51 - 43 * cos(1.56 * u), -43 * sin(1.56 * u)];
      r.heel = -1.26 * u;
    }
    if (any(88, 103)) {
      column(-42, 106, -4);
      tube([-42, 55, -4], plus(r.foot, [-30, 5, 0]), 3);
      disk(plus(r.foot, [-7, 6, 7]), X, 7, 14, 6);
    } else if (n !== 94)
      line(n === 92 ? [107, 8, 0] : n === 93 ? [-115, 9, 23] : [0, 9, 119], plus(r.foot, [0, 7, 0]));
    if (n !== 94) {
      column(31, 134, 57);
      l.wrist = [31, 123, 57];
    }
  } else if (n === 87) {
    const p = floor("quadruped", "kick");
    p.hip[1] += 39;
    p.shoulder[1] += 39;
    for (const l of p.limbs)
      for (const k of ["pelvis", "shoulderP", "knee", "foot", "elbow", "wrist"])
        l[k] = plus(l[k], [0, 39, 0]);
    p.gym.push(
      ["bench", 0, 39, 31, 47, 99],
      ["tube", [24, 25, 141], p.limbs[1].foot, 0.92, 7],
      ["tube", [24, 1, 141], [24, 143, 141], 3, 8],
    );
    p.limbs[1].cuff = true;
    p.yaw = -1.24;
    return p;
  } else if (any(89, 90, 91, 349)) {
    const incline = n === 89,
      rev = n === 91;
    H = [0, 99, 0];
    tilt = rev
      ? PI / 2
      : (incline ? 0.8 : 1.55) +
        (n === 349 ? 0.58 * (1 - ramp(0.025, 0.28, 0.72, 0.975)) : incline ? 0.92 * u : 0.85 * u);
    yaw = 1.18;
    bench(85, rev ? 19 : -17, 48, 54);
    if (rev) {
      grips(24, -25, 8);
      both((p, s) => {
        p.foot = [s * 13, 17 + 78 * u, -21 - 66 * u];
        p.kneeGuide = [0, -1, 0];
        p.heel = -0.92;
        disk(p.foot, X, 6, 7, 8);
      });
      tube(center(), [0, 79, 46], 2);
      tube([0, 88, 0], lerp(r.foot, l.foot, 0.5), 3);
      disk(lerp(r.foot, l.foot, 0.5), X, 13, 5);
    } else {
      both((p, s) => {
        p.foot = [s * 12, incline ? 36 : 96, incline ? -60 : -88];
        p.kneeGuide = [0, -1, 0];
        p.heel = -1.24;
        disk(p.foot, X, 7, 10);
      });
      column(0, incline ? 36 : 96, incline ? -60 : -88);
      plate(plus(top(), [0, -17, 3]));
    }
  } else if (any(95, 96, 100)) {
    seat();
    yaw = 0.39;
    both((p, s) => {
      let angle = 0.18 + 0.82 * (n === 95 ? u : 1 - u);
      if (n === 100) {
        p.knee = [s * 12, 54 + (s < 0 ? 22 * u : 0), 44 - (s < 0 ? 6 * u : 0)];
        p.foot = plus(p.knee, [0, -43, 0]);
        p.cuff = true;
      } else {
        p.knee = [s * (10 + 44 * sin(angle)), 55, 44 * cos(angle)];
        p.foot = plus(p.knee, [0, -43, 3]);
        const end = plus(p.knee, [s * (n === 95 ? 9 : -9), -6, 0]);
        disk(end, Y, 5, 10);
        tube([0, 32, 0], end, 3);
      }
    });
  } else if (n <= 99 || n === 491 || n === 496) {
    const p =
      n === 99
        ? floor("supine", "straight")
        : floor("sideLying", n === 496 ? "clam" : n === 98 ? "lower" : "raise");
    if (n === 496) p.gym.push(["tube", ...p.limbs.map((x) => x.knee), 2.4, 18]);
    else if (n === 491) p.limbs[1].heel = 0.38;
    else p.limbs[n === 97 ? 1 : 0].cuff = true;
    return p;
  } else if (any(101, 102, 104, 105, 106, 107, 109, 119, 120)) {
    const prone = any(102, 105, 107),
      quad = any(119, 120);
    if (prone) {
      H = [0, 61, 0];
      T = [0, 61, 53];
      bench(48, 16, 40, 122);
      grips(29, -23, -5);
    } else seat();
    both((p, s) => {
      const v =
        n === 106 && s < 0
          ? ramp(0, 0.35, 0.37, 1)
          : s < 0 || any(101, 102, 107, 119)
            ? u
            : n === 106
              ? ramp(0, 0.35, 0.37, 0.5)
              : 0;
      p.knee = [s * 12, prone ? 58 : 54, prone ? -44 : 44];
      let th = prone ? 1.64 * v : quad ? 1.52 * v : n === 109 ? 0.65 - 1.18 * v : 1.51 - 1.68 * v;
      p.foot = plus(p.knee, prone ? [0, 43 * sin(th), -43 * cos(th)] : [0, -43 * cos(th), 43 * sin(th)]);
      p.heel = prone ? th - 1.5 : -th;
      if (s > 0 && any(104, 105, 109, 120)) return;
      if (n === 107) {
        if (s < 0) gym.push(["iron", plus(p.foot, [12, 2, 0]), Y]);
        return;
      }
      const axle = lerp(p.knee, p.foot, 0.84);
      if (n === 109) {
        line([0, 8, 132], axle, true);
        return;
      }
      disk(plus(axle, [0, prone ? 7 : 0, prone ? 0 : quad ? 6 : -6]), X, 6, 11, 6);
      tube(plus(p.knee, [s * 14, 0, 0]), plus(axle, [s * 14, 0, 0]), 2.4);
    });
  } else if (range(110, 114) || n === 125) {
    const rev = n === 125,
      pad = n >= 113 && !rev ? 50 : 0,
      th = (rev ? -0.55 : pad ? 1.4 : 0.78) * u;
    yaw = 1.25;
    H = [0, pad + 6 + 44 * cos(th), 44 * sin(th)];
    tilt = th;
    both((p, s) => {
      p.knee = [s * 11, pad + 6, 0];
      p.foot = [s * 13, pad + 12, -44];
      p.heel = -1.39;
    });
    if (pad) bench(pad, -4, 52, 33);
    if (!rev) {
      disk([0, pad + 18, -41], X, 6, 31);
      column(0, pad + 18, -44);
    }
    if (n === 111) line([0, 152, -93], top(), true);
    if (any(110, 113, 125)) plate(pos(r, 0, -10, 15));
    else brace();
  } else if (range(115, 118)) {
    const ball = n >= 117;
    yaw = 0.96;
    let lift = ball ? 41 : 0;
    H = [0, 28 + 12 * u + lift * 0.22, 0];
    T = [0, 13, -sqrt(53 ** 2 - (H[1] - 13) ** 2)];
    F = [0, 0.2, -1];
    if (ball) sphere([0, 24, 82 - 43 * u], 24, 18);
    both((p, s) => {
      p.foot = [s * 11, 12 + lift, 82 - 43 * u];
      p.heel = -1.15;
      p.kneeGuide = [0, 1, 0];
      if (s > 0 && any(116, 118)) p.foot = [14, H[1] + 32, 79];
      else if (!ball) disk([s * 11, 2, 82 - 43 * u], Y, 9, 2, 8);
      p.wrist = [s * 36, 3, 3];
      p.grip = Z;
    });
  } else if (range(121, 124) || any(132, 133)) {
    const th = any(123, 124) ? 0 : 0.78,
      calf = n > 125,
      e = [0, sin(th), cos(th)],
      d = calf ? 85.5 : 68 + 19 * u;
    H = [0, 49, 0];
    tilt = -0.63;
    bench(37, 0, 49, 40);
    tube([0, 35, -12], [0, 93, -53], 22, 6, 5);
    both((p, s) => {
      p.wrist = [s * 29, 46, 11];
      p.foot = plus(plus(H, [s * 14, 0, 0]), times(e, d));
      // The sole opposes the sled normal, not the angle of the rail.
      p.heel = -Math.PI / 2 - th + (calf ? 0.48 * u : 0);
      if (s > 0 && any(122, 124, 133)) {
        p.foot = [17, 8, 51];
        p.heel = 0;
      }
      p.kneeGuide = [s * 0.17, 1, 0];
      p.closed = Z;
      tube([s * 29, 36, 4], [s * 29, 46, 4], 1.6, 7);
      tube([s * 29, 46, 2], [s * 29, 46, 19], 1.8, 6);
      const guide = [s * 36, 31, 4];
      tube(guide, plus(guide, times(e, 110)), 2.5);
      tube([s * 36, 31, 4], [s * 17, 31, 4], 2.5);
      const bracket = plus(guide, times(e, d + 12));
      tube(bracket, plus(bracket, [0, 15, -5]), 2.6, 8);
    });
    const a = calf ? 0.48 * u : 0;
    // Support radius of the outsole along the platform normal plus the pad.
    const b = plus(H, times(e, d + 3 + 5.9 * cos(a) + 5 * sin(a) + Math.hypot(2 * cos(a), 12.95 * sin(a))));
    tube(plus(b, [0, -26 * e[2], 26 * e[1]]), plus(b, [0, 26 * e[2], -26 * e[1]]), 34, 6, 3);
    yaw = 1.39;
  } else if (n <= 150) {
    const seated = any(127, 135, 136, 137) || n >= 142,
      one = any(136, 138, 139, 143) || n >= 144,
      flex = range(144, 148);
    if (seated) {
      seat(n < 142);
      if (n >= 142) {
        yaw = flex ? 0.31 : 1.18;
        both((p, s) => {
          p.foot = [s * 14, 52, 88];
          p.heel = -1.22;
          if (one && s > 0) {
            p.foot = [20, 8, 42];
            p.heel = 0;
            return;
          }
          let angle = n <= 144 ? -0.95 - 0.86 * u : -1.5;
          p.heel = angle;
          p.roll = n > 144 ? (any(145, 147) ? 1 : -1) * 0.65 * u : 0;
          const toe = plus(p.foot, [15 * sin(p.roll), -15 * sin(angle), 15 * cos(angle)]);
          if (flex)
            line([n === 144 ? -14 : any(145, 147) ? -89 : 70, 52, n === 144 ? 165 : 93], toe, n >= 147);
          else {
            tube(p.foot, toe, 2);
            disk(plus(toe, [0, 0, 10]), Z, 11, 4);
          }
        });
        return finish();
      }
    }
    const k = n === 139 ? 0.84 * ramp(0.03, 0.28, 0.72, 0.97) : u;
    both((p, s) => {
      p.heel = 0.76 * k;
      p.foot = [s * 13, 8 + 10 * k, seated ? 47 : 0];
    });
    if (!seated) {
      H = [0, (n === 138 ? 77 : 95) + 10 * k, 0];
      if (one) {
        H[0] = -8;
        l.foot = [13, 37, 17];
        l.heel = 0;
      }
    }
    if (any(126, 131)) {
      both((p, s) => column(s * 52, 190, -8));
      if (n === 131) pairbar(pos(r, 0, 4, -8), 40);
      else {
        both((p, s) => tube(pos(p, 16, 8, -10), pos(p, 16, 8, 14), 6, 8));
        grips(16, 3, 16);
      }
    }
    if (n === 127 || any(135, 136, 137)) {
      grips(15, -40 + 9 * k, 39);
      if (n === 137) bar(center());
      else if (n === 127) {
        tube(l.wrist, r.wrist, 7, 8);
        tube(center(), [0, 30, 83], 4);
      } else {
        db(r);
        if (n === 135) db(l);
      }
      if (n === 136) {
        l.foot = [19, 8, 42];
        l.heel = 0;
      }
    }
    if (n === 130) pairbar(pos(r, 0, 4, -8), 40);
    if (n === 134) {
      tilt = 1.16;
      box([0, H[1] + 15, 0], 41, 9, 27);
      column(0, 169, -37);
      tube([0, 140, -37], [0, H[1] + 15, 0], 3);
      bench(92, 66, 46, 39);
      grips(20, -23, 20);
    }
    if (any(138, 139, 140, 141)) {
      grips(32, -57 + (n === 141 ? 8 * u : 0), 4);
      if (n === 140) both((p) => kb(p));
      else {
        db(r);
        if (n === 141) db(l);
        if (n === 139) {
          column(41, 145, 25);
          l.wrist = [41, 122, 25];
          l.grip = Y;
          l.guide = [0.45, -1, -0.3];
        }
      }
    }
  } else if (any(155, 165)) {
    const p = base(
      "bench",
      n === 155 ? "bar" : "pair",
      "flat",
      n === 155 ? Math.acos(1 - 2 * u) / (2 * PI) : t,
    );
    if (n === 165) {
      p.gym = p.gym.filter((a) => a[0] !== "bench");
      p.gym.push(["sphere", [0, 22, -47], 24, 18]);
    }
    return p;
  } else if (range(166, 172)) {
    const machine = n <= 168,
      fly = n === 172,
      one = any(167, 170),
      inc = n === 168;
    if (machine || n === 171) seat(machine);
    else if (n !== 170) split();
    if (inc) tilt = -0.34;
    both((p, s) => {
      if (one && s > 0) return;
      const o = pos(
        p,
        fly ? 56 - 49 * u : 27 - 8 * u,
        (inc ? 15 * u : 0) - 6 + 6 * u,
        fly ? 17 + 38 * u : 13 + 45 * u,
      );
      lift(p, o, [s, -0.66, -1]);
      p.closed = machine ? X : Y;
      if (machine) {
        column(s * 45, top()[1] + 43, -24);
        tube([s * 45, top()[1] + 43, -24], plus(o, [s * 15, 0, 0]), 3);
        tube(plus(o, [s * 15, 0, 0]), o, 1.6, 6);
      } else line([s * (fly ? 100 : 55), top()[1], -78], o);
    });
  } else if (any(174, 456, 457, 458)) {
    const p = base("pushup", "none", "standard", n === 456 ? t + 0.5 : t);
    adapt(p);
    if (n === 174) vest();
    if (n === 456) {
      const air = 12 * bell((t - 0.33) / 0.34);
      T[1] += air;
      H[1] += air * 0.68;
      both((p, s) => {
        p.wrist[1] += air;
        p.palm = true;
      });
    }
    if (n === 457) {
      H = [0, 82 - 9 * u, -1];
      T = [0, 55 - 18 * u, 44 - 8 * u];
      F = unit(diff(T, H));
      both((p, s) => {
        p.foot = [s * 14, 20, -1 - sqrt(88 ** 2 - (H[1] - 20) ** 2)];
        p.wrist = [s * 23, 3, 49];
        p.guide = [s * 0.52, 0, -1];
        p.kneeGuide = [0, -1, 0];
      });
    }
    if (n === 458) {
      sphere([0, 1, 47], 33, 18, 19);
      T[1] += 13;
      H[1] += 8;
      both((p, s) => (p.wrist = [s * 21, 16, 50]));
    }
    both((p) => {
      p.pelvis = p.knee = p.elbow = p.shoulderP = null;
    });
    yaw = 1.13;
  } else if (any(175, 461)) {
    H = [0, 124 - 30 * u, -9 * u];
    tilt = 0.08 + 0.22 * u;
    both((p, s) => {
      p.wrist = [s * 31, 120, 0];
      p.guide = [s * 0.3, 0, -1];
      p.closed = Z;
      p.foot = [s * 12, H[1] - 65, -43];
      p.heel = -0.9;
      tube([s * 31, 120, -51], [s * 31, 120, 45], 2.3);
      column(s * 31, 120, 45);
    });
    if (n === 175) vest();
    yaw = 1.13;
  } else if (n <= 200) {
    const land = range(191, 195),
      machine = any(196, 197),
      single = any(186, 188, 189, 190, 191, 192, 193, 195, 197, 198);
    if (any(177, 185, 196, 197)) seat();
    if (any(188, 189, 192, 193)) kneel(any(188, 192));
    if (n === 195) split();
    if (n === 200) bosu();
    const v = n === 198 ? ramp(0.22, 0.48, 0.58, 0.81) : u;
    both((p, s) => {
      if (single && s > 0) return;
      const x = n === 194 ? 6 : n === 185 ? 17 + 17 * sin(PI * v) : 33 - v * 5;
      let o = pos(p, x, land ? 1 + 38 * v : 4 + 55 * v, land ? 21 + 25 * v : 17 - 12 * v);
      if (n === 198) {
        const k = ramp(0, 0.24, 0.8, 1);
        o = pos(p, 28, -56 + 59 * k + 55 * v, 12 + 25 * sin(PI * k) - 8 * v);
      }
      if (n === 185) o = pos(p, x, 3 + 55 * v, 25 - 19 * v);
      lift(p, o, [s * 0.75, -1, 0.11]);
      p.closed = X;
      if (any(185, 198, 200)) db(p, n === 185 ? rot(X, PI * v) : X);
      if (range(186, 190)) kb(p, n === 190, n !== 190);
      if (machine) {
        column(s * 41, 158, -22);
        tube([s * 41, 158, -22], plus(o, [s * 14, 0, 0]), 3);
        tube(plus(o, [s * 14, 0, 0]), o, 1.7, 6);
      }
    });
    if (land) {
      pivot(single ? r.wrist : center(), [-6, 2, 177]);
      yaw = 1.01;
    }
    if (any(176, 177)) {
      bar(center());
      barGrip = true;
    }
  } else if (any(202, 203) || range(209, 225) || n === 339) {
    const pulley = range(209, 218),
      one = any(210, 213, 217, 218, 221, 222, 224);
    if (n === 225 || n === 339) {
      const p = base("pushup", "none", "wide", 0);
      adapt(p);
      H[1] += n === 339 ? 4 : 6;
      T[1] += n === 339 ? 4 : 6;
      both((p, s) => {
        p.pelvis = p.knee = p.elbow = p.shoulderP = null;
        p.grip = null;
        p.palm = false;
        p.foot[0] = s * 32;
        const z =
          n === 339
            ? s < 0
              ? ramp(0.02, 0.29, 0.71, 0.98)
              : 0
            : s < 0
              ? ramp(0, 0.21, 0.27, 0.48)
              : ramp(0.5, 0.72, 0.77, 0.98);
        p.wrist = [s * 22, 9 + 43 * z, 48 - 29 * z];
        p.guide = [s * 0.37, 1, -1];
        if (n !== 339 || s < 0) db(p);
        else {
          p.wrist[1] = 3;
          p.palm = true;
          p.grip = Z;
        }
      });
      yaw = 0.81;
    } else {
      if (range(209, 212) || n === 224) seat(false);
      else if (any(214, 217)) split();
      else if (n === 215) kneel(true);
      else if (n === 223) {
        bosu();
        tilt = 0.95;
        H[2] = -19;
        H[1] = 102;
      } else if (!pulley) {
        H = [0, n === 202 ? 79 : 86, -22];
        tilt = n === 202 ? 1.47 : 1.11;
      }
      if (any(219, 220)) {
        // Straddle the lever. The weight is on the far side of the grip,
        // not behind it where it would pass between the athlete's thighs.
        both((p, s) => (p.foot[0] = s * 23));
        if (n === 220) {
          tube([0, 81, 1], [0, 96, 31], 13, 6, 5);
          tube([0, 89, 29], [0, 89, 65], 3, 8);
          column(0, 89, 65);
        }
      }
      if (n === 217) {
        r.foot[2] = 12 - 59 * u;
        H[2] = 21 - 23 * u;
        A = rot(X, -0.62 * u);
      }
      both((p, s) => {
        if (one && s > 0) return;
        if (pulley || n === 224) {
          const high = any(216, 218),
            o = pos(
              p,
              n === 211 ? 44 : n === 212 ? 9 : 18,
              n === 212 ? -21 : -12 + (high ? 45 : 11) * (1 - u),
              n === 212 ? 57 - 36 * u : 56 - 41 * u,
            );
          lift(p, o, [s * 0.42, 0, -1]);
          const src = [n === 218 ? 52 : s * 19, top()[1] + (high ? 44 : 0), 116];
          if (n === 224) {
            column(s * 37, 145, 80);
            tube([s * 37, 145, 80], o, 2.7);
          } else {
            if (n === 218) {
              o[0] = 20 - 49 * u;
              o[2] = 29 - 14 * u;
              p.guide = [-0.68, -1, -0.2];
            }
            if (n === 212) p.closed = Y;
            else tether(p, src);
          }
        } else {
          const o = any(219, 220)
            ? pos(p, n === 220 ? 23 : 12, -59 + 36 * u, 9 - 15 * u)
            : pos(p, n === 222 ? 40 : 31, -58 + 42 * u, -5 - 10 * u);
          lift(p, o, [s * 0.74, 1, -1]);
          p.closed = n === 203 ? times(X, -1) : Z;
          if (n === 223) db(p);
        }
      });
      if (n === 211 || n === 212) {
        if (n === 211) tube(r.wrist, l.wrist, 1.65, 7);
        else {
          const tip = plus(center(), [0, 0, 10]);
          both((p) => {
            const high = plus(p.wrist, [0, 7, 0]);
            const low = plus(p.wrist, [0, -7, 0]);
            tube(high, low, 1.65, 6);
            tube(high, tip, 1.15, 7);
            tube(low, tip, 1.15, 7);
          });
          line([0, 79, 120], tip);
        }
      }
      if (any(202, 203)) bar(center());
      if (any(219, 220)) {
        const base = [0, 3, -131],
          handle = plus(center(), [0, -13, 0]);
        const d = unit(diff(handle, base));
        tube(base, plus(handle, times(d, 24)), 1.7);
        disk(plus(handle, times(d, 15)), d, 13, 3);
        box(base, 31, 6, 17, 8);
        tube(handle, center(), 1.8);
        tube(r.wrist, l.wrist, 1.7);
        both((p) => tube(plus(p.wrist, [0, 0, -8]), plus(p.wrist, [0, 0, 8]), 1.6, 6));
      } else if (any(221, 222)) pivot(r.wrist, n === 222 ? [-169, 1, 14] : [0, 1, -139]);
      yaw = 0.92;
    }
  } else if (n <= 250) {
    const assisted = any(230, 231),
      neutral = any(228, 249),
      chin = any(227, 231, 248);
    if (n <= 231 || n >= 247) {
      adapt(base("pullup", "none", n === 229 ? "wide" : "standard"));
      barGrip = true;
      if (n <= 229) vest();
      if (chin || neutral) {
        if (neutral) gym.shift();
        both((p, s) => {
          p.wrist = [s * (chin ? 17 : 22), 223, 0];
          p.closed = neutral ? Z : times(X, -1);
          p.elbow = null;
          p.guide = [s * 0.18, -1, 1];
          if (neutral) {
            tube([s * 22, 223, -16], [s * 22, 223, 16], 1.8, 6);
            tube([s * 22, 223, -16], [s * 63, 223, 0], 2);
          }
        });
      }
      if (assisted) {
        // The carriage supports both knees, with the shins behind it, throughout the pull.
        both((p, s) => {
          p.knee = [s * 11, p.pelvis[1] - 44, -6];
          p.foot = plus(p.knee, [s * 1.5, 2, -44]);
          p.heel = 1.35;
        });
        const h = r.knee[1] - 9;
        box([0, h, -11], 49, 6, 26, 17);
        tube([0, h, -11], [0, 6, -11], 4);
        box([0, 3, -11], 51, 6, 34, 6);
      }
      if (n === 250) {
        line([0, 223, 0], r.foot, true);
      }
      yaw = assisted ? (chin ? 1.17 : 0.9) : neutral ? 0.83 : chin ? 1.17 : 0.36;
    } else if (n === 244) {
      const p = base("pullover", "pair", "flat");
      adapt(p);
      both((p, s) => {
        p.load = null;
        p.wrist[0] = s * 6;
        p.elbow = null;
      });
      gym.push(["iron", center(), Y]);
    } else {
      const single = any(237, 238, 241, 243),
        straight = any(240, 241, 245, 246),
        machine = any(242, 243, 246);
      if (any(238, 239)) kneel(n === 238);
      else if (any(240, 241, 245)) tilt = n === 245 ? 0.56 : 0.22;
      else {
        seat(false);
        tilt = -0.14;
        disk([0, 68, 29], X, 7, 31);
      }

      const width = n === 235 ? 47 : n === 234 ? 9 : n === 236 ? 17 : n === 233 ? 22 : 32;
      both((p, s) => {
        if (single && s > 0) return;
        const a = (n === 245 ? 1.73 : 2.16) * (1 - u) + 0.21;
        const o = straight
          ? pos(p, 20, -58 * cos(a), 58 * sin(a))
          : pos(p, width, 56 - 57 * u, 15 + 13 * sin(PI * u) + (machine ? 23 * (1 - u) : 0));
        lift(p, o, [s * 0.9, -1, -0.4]);
        p.closed = n === 233 ? Z : n === 236 ? times(X, -1) : X;
        if (machine) {
          column(42 * s, 145, 28);
          tube([42 * s, 145, 28], o, 2.9);
        } else if (single) tether(p, [s * 25, 220, 64]);
      });
      if (!single && !machine) {
        tube(r.wrist, l.wrist, 1.6);
        line([0, 219, straight ? 104 : 33], center(), false, 104);
        if (any(233, 234)) both((p) => tube(plus(p.wrist, [0, 0, -8]), plus(p.wrist, [0, 0, 8]), 1.6, 6));
      }
      yaw = single || machine || straight ? 0.58 : 0.95;
    }
  } else if (n <= 275) {
    if (n === 258) bosu();
    if (n === 259) {
      seat(false);
      tilt = 0.28;
      tube([0, 99, 20], [0, 63, 46], 28, 8, 7);
    }
    if (any(271, 272)) {
      bench(44, -31, 35, 129);
      H = [0, 56, 0];
      T = [0, 56, -53];
      F = [0, 0, -1];
      both((p, s) => {
        p.foot = [s * 23, 8, 52];
        p.kneeGuide = Y;
      });
    }
    if (any(273, 274)) seat(false);
    if (n === 266) {
      H = [0, 79, -20];
      tilt = 1.15;
      sphere([25, 30, 42], 30, 18);
      l.wrist = [25, 62, 42];
      l.grip = Z;
      l.palm = true;
    }
    both((p, s) => {
      if (s > 0 && any(261, 266, 269)) return;
      let e = pos(p, 25, -30, 6),
        angle = 2.29 * u;
      if (n === 259) {
        e = pos(p, 20, -26, 17);
        angle = 0.61 + 1.72 * u;
      }
      if (n === 275) {
        p.wrist = pos(p, 39, -58, 3);
        disk(plus(p.wrist, [0, -8, 0]), X, 11, 1.4);
        return;
      }
      if (any(273, 274)) {
        p.elbow = pos(p, 17, -29, 11);
        let w = plus(p.elbow, [0, -14, 24]);
        p.wrist = plus(w, [0, -4 + 8 * u, 2]);
        p.grip = [0, (n === 273 ? 1 : -1) * (0.56 - u), 0.9];
        db(p, X);
        return;
      }
      if (any(264, 270, 271, 272)) {
        const flat = n >= 271,
          b = flat ? 1.55 * (1 - u) : n === 264 ? 0.43 + 1.66 * (1 - u) : 2.09 * (1 - u),
          x = n === 264 ? 7 : 19;
        p.elbow = pos(p, n === 264 ? 14 : 22, 29, flat ? 3 : -6);
        p.wrist = plus(p.elbow, [s * (x - (n === 264 ? 14 : 22)), 29 * cos(b), -29 * sin(b)]);
        if (n === 272) db(p);
        return;
      }
      if (n === 266) {
        p.elbow = pos(p, 31, -1, -29);
        p.wrist = plus(p.elbow, [0, -29 * cos(1.45 * u), -29 * sin(1.45 * u)]);
        db(p);
        return;
      }
      if (range(267, 269)) angle = 1.64 * (1 - u);
      p.elbow = e;
      if (n === 263) {
        angle *= 0.84;
        p.grip = [0, -cos(angle - 0.14), sin(angle - 0.14)];
      }
      p.wrist = plus(e, [0, -29 * cos(angle), 29 * sin(angle)]);
      if (n === 258) db(p, X);
    });
    if (any(257, 259, 263, 271)) {
      let o = center();
      for (const s of [-1, 1]) {
        let pt = (x) => plus(o, [s * x, x === 18 ? 3 : 0, 0]);
        for (let x of [0, 18, 32]) tube(pt(x), pt(x === 0 ? 18 : x === 18 ? 32 : 61), 1.56);
        disk(pt(51), X, 13, 3);
      }
      barGrip = true;
    } else if (n === 264) gym.push(["iron", center(), Y]);
    else if (any(260, 261, 262, 267, 268, 269, 270)) {
      const one = any(261, 269),
        o = one ? r.wrist : center(),
        src = [0, n >= 267 ? 189 : 3, n === 270 ? -71 : 61];
      line(src, o);
      if (!one) {
        if (any(262, 268)) both((p) => tube(lerp(o, src, 0.18), p.wrist, 1.4, 6));
        else tube(r.wrist, l.wrist, 1.45);
      }
    }
  } else if (n <= 300) {
    if (any(278, 280, 297)) {
      let theta = (n === 297 ? 2.43 : 1.49) * u;
      r.wrist = pos(
        r,
        19 + 53 * sin(theta) - (n === 297 ? 34 * (1 - u) : 0),
        -53 * cos(theta),
        n === 278 ? 4 : 26,
      );
      tether(r, [66, 6, 13]);
      yaw = 0.18;
    } else if (any(282, 283, 284, 294)) {
      bench(60, -32, 30, 121);
      H = [0, 72, 0];
      T = [0, 72, 53];
      F = Z;
      both((p, s) => {
        p.foot = [s * 12, 64, -86];
        p.kneeGuide = [0, -1, 0];
        p.heel = 1.16;
        if (any(284, 294)) {
          p.elbow = pos(p, 46, n === 294 ? 0 : -19 * (1 - u), -5);
          p.wrist = plus(p.elbow, [s * 4, -28 * cos(u * 1.56), 28 * sin(u * 1.56)]);
        } else {
          const ang = 1.47 * u,
            wd = n === 282 ? 0.68 : 1;
          p.wrist = pos(p, 24 + wd * 56 * sin(ang), -56 * cos(ang), n === 282 ? 39 * sin(ang) : 1);
        }
        db(p);
      });
      yaw = 0.52;
    } else if (any(287, 288, 289, 290)) {
      if (n === 287) {
        seat(false);
        column(0, 145, 42);
        box([0, 92, 18], 26, 50, 6);
      }
      both((p, s) => {
        if (s > 0 && n === 288) return;
        let h = any(289, 290),
          ang = u * 1.41;
        p.wrist = pos(
          p,
          h ? 8 + 23 * u : 11 + 60 * sin(ang),
          h ? 8 + 14 * u * (n === 290 ? 1 : 0) : 0,
          h ? 55 - 33 * u : 54 * cos(ang),
        );
        p.guide = [s, 0, -1];
        if (n === 287) tube([s * 17, 148, 40], p.wrist, 2.3);
        else tether(p, [h ? 0 : -s * 49, h ? 155 : 145, 101]);
      });
      yaw = 0.33;
    } else if (n === 293) {
      adapt(floor("sideLying", "clam", "none", 0));
      l.elbow = plus(l.shoulderP, [28, 0, 0]);
      l.wrist = plus(l.elbow, [0, 30 * sin(u * 1.4), 30 * cos(u * 1.4)]);
      l.grip = null;
      db(l, X);
    } else if (n === 298) {
      H = [0, 13, 0];
      T = [0, 13, -53];
      F = [0, 0, -1];
      both((p, s) => {
        p.foot = [s * 14, 8, 44];
        p.kneeGuide = Y;
        p.wrist = [s * 24, 3, -4];
      });
      r.shoulderP = pos(r, 20, 6 * u, 0);
      r.wrist = pos(r, 20, 59 + 6 * u, 0);
      db(r, X);
    } else {
      const internal = any(292, 296),
        angle = 1.45 * (internal ? 1 - u : u) - 0.49;
      r.elbow = pos(r, 24, -30, 2);
      r.wrist = plus(r.elbow, [-30 * sin(angle), 0, 30 * cos(angle)]);
      tether(r, [internal ? -109 : 90, 118, 27], n >= 295);
      yaw = 0.13;
    }
  } else if (n <= 335 || n === 424 || n === 425) {
    const land = any(301, 315, 316),
      russian = range(319, 321),
      anti = range(326, 335),
      band = any(322, 323, 324, 334, 335),
      up = any(304, 306, 308, 310, 318, 323, 325),
      down = any(303, 305, 307, 309, 317, 322),
      rotary = any(301, 316, 319, 320, 321, 425);
    if (any(305, 306, 316, 328, 335)) kneel(true);
    if (any(307, 308, 329)) kneel();
    if (any(309, 310, 315, 325, 330)) split();
    if (n === 311) seat(false);
    if (russian) {
      H = [0, 12, 0];
      tilt = -0.49;
      both((p, s) => {
        p.foot = [s * 13, 8, 66];
        p.kneeGuide = Y;
      });
    }
    if (n === 331) {
      H[0] = 36 * u;
      both(
        (p, s) =>
          (p.foot[0] +=
            36 * ease((t - (s > 0 ? 0 : 0.12)) / 0.32) - 36 * ease((t - (s > 0 ? 0.66 : 0.54)) / 0.32)),
      );
    }
    const w = anti
        ? 0
        : rotary
          ? 0.94 * q
          : n === 424
            ? 0.95 * u
            : any(313, 314, 315)
              ? 0.88 * (u - 0.42)
              : 1.48 * (u - 0.5),
      ext = any(327, 333) ? 20 + 32 * ramp(0.03, 0.28, 0.72, 0.97) : 20 + 32 * u;
    A = rot(X, w);
    const end = anti
      ? [0, n === 332 ? 44 * u : -6, n === 332 ? 21 + 14 * sin(PI * u) : ext]
      : land
        ? [51 * q, -23 * abs(q) + 6, 43]
        : russian
          ? [32 * q, -22, 28 - 9 * abs(q)]
          : [36 * sin(w), up ? -39 + 66 * u : down ? 23 - 62 * u : -8, 39 * cos(w) + 6];
    const o = plus(top(), end);
    if (n === 332) {
      const push = ramp(0.035, 0.235, 0.765, 0.965),
        raise = ramp(0.235, 0.458, 0.542, 0.765);
      const a = 1.31 * raise;
      o[1] = top()[1] - 7 * (1 - push) + 55 * sin(a);
      o[2] = (21 + 34 * push) * cos(a);
      both((p, s) => (p.guide = [s * 0.91, -0.8, -0.42]));
    }
    held(o, 6);
    if (n === 315 || n === 313 || n === 314 || n === 302) {
      r.wrist = pos(
        r,
        n === 302 ? -15 + 50 * u : 25,
        -12 + u * (n === 302 ? 27 : n === 315 ? 49 : 8),
        n === 314 ? 48 - 26 * u : n === 302 ? 48 - 32 * u : 13 + 39 * u,
      );
      l.wrist = pos(l, 28, -41, 16);
      if (land) pivot(r.wrist, [-12, 1, 151]);
      else tether(r, [n === 313 ? -55 : 46, n === 302 ? 8 : top()[1], n === 313 ? -75 : 118]);
    } else if (land) pivot(o, [0, 4, 155]);
    else if (n === 320) plate(o);
    else if (any(319, 424, 425)) ball(o);
    else if (any(317, 318, 321)) gym.push(["iron", o, X]);
    else line([n === 331 ? -101 : -114, up ? 4 : down ? 201 : top()[1] - 5, anti ? 36 : 17], o, band);
    if (n === 325) {
      l.foot[2] = -18;
      r.foot[2] = 19;
    }
    if (n === 327) {
      column(-114, 149, 18);
      box([-114, 65, 16], 16, 92, 17, 17);
    }
    yaw = anti ? 0.58 : 0.29;
  } else if (n === 336) {
    adapt(floor("plank", "long"));
    vest();
  } else if (n === 340) {
    H = [0, 52, 0];
    const th = -0.26 + 0.84 * u;
    T = [0, 52 + 53 * sin(th), -53 * cos(th)];
    F = unit(diff(T, H));
    tube([0, 19, -85], [0, 56, 49], 19, 6, 4);
    column(0, 61, 67);
    disk([0, 49, 73], X, 7, 32);
    both((p, s) => {
      p.foot = [s * 12, 42, 75];
      p.kneeGuide = Y;
    });
    plate(plus(T, [0, 13, 11]), Y);
  } else if (range(341, 343)) {
    if (n === 342) kneel();
    if (n === 343) seat();
    tilt = 0.18 + 0.73 * u;
    grips(17, 7, 12, [0.2, -1, 1]);
    if (n === 343) tube(center(), [0, 98, -18], 5, 6);
    else both((p) => tether(p, [0, 222, -21]));
    yaw = 1.14;
  } else if (any(345, 346)) {
    adapt(floor("deadbug", n === 345 ? "pullover" : "opposite"));
    const o = n === 345 ? center() : [0, 70, -50];
    held(o, n === 345 ? 6 : 12);
    both((p) => {
      p.elbow = null;
      p.load = null;
    });
    if (n === 345) {
      sphere(plus(o, [0, -10, 0]), 8.8);
      tube(l.wrist, r.wrist, 1.8);
      both((p) => tube(p.wrist, plus(o, [0, -9, 0]), 1.6));
    } else disk(o, Y);
  } else if (n <= 350) {
    const wind = n === 350,
      angle = wind ? 0.94 * u : 0.29 * u;
    // Separate shoulder tilt from hip line. Carry the back hip behind
    // the heels in the windmill without dragging either shoe off the floor.
    H = wind ? [12 * u, 94 - 8 * u, -13 * u] : [1.5 * u, 95, 0];
    A = [cos(angle), sin(angle), 0];
    const hinge = wind ? 0.32 * u : 0;
    T = plus(H, [-53 * sin(angle) * cos(hinge), 53 * cos(angle) * cos(hinge), 53 * sin(hinge)]);
    F = unit(diff(T, H));
    both((p, s) => {
      p.pelvis = plus(H, [s * 9, 0, 0]);
      p.kneeGuide = [wind ? -0.31 : s * 0.13, 0, 1];
      const shoulder = plus(T, times(A, s * 20));
      p.wrist = plus(shoulder, [s * 12, -57, 6]);
      p.foot = [s * (wind ? 29 : 18), 8, 0];
      p.flat = true;
      p.roll = wind ? (s < 0 ? -0.65 : -0.35) : 0;
    });
    if (wind) {
      l.wrist = plus(plus(T, times(A, 20)), [0, 61, 0]);
      l.guide = [1, 0, -0.35];
      kb(l, false, true);
      r.wrist[0] = -30;
      r.wrist[2] = 9;
      r.wrist[1] = T[1] - 20 * sin(angle) - 58;
    } else if (n === 347) db(r);
    else tether(r, [-71, 4, 0]);
    yaw = 0.15;
  } else if (n <= 375) {
    runway(62 * (t - 0.5));
    grips(35, -57, 4);
    if (n === 353) {
      grips(41, -55, 0);
      trapBar();
    }
    if (any(352, 355, 356, 357, 361, 362, 363, 368)) {
      if (any(356, 357, 363, 368)) grips(25, 2, 14);
      if (any(361, 362)) r.wrist = pos(r, 26, 58, 4);
      if (n === 368) l.wrist = pos(l, 26, 58, 4);
      if (any(355, 357, 361, 362, 363)) l.wrist = pos(l, 24, -44, 29);
      kb(r, any(362, 363), !any(352, 355, 362, 363));
      if (any(352, 356, 368)) kb(l, false, true);
    }
    if (any(359, 360)) {
      r.wrist = pos(r, 24, 58, 2);
      db(r, X);
      if (n === 359) {
        l.wrist = pos(l, 24, 58, 2);
        db(l, X);
      }
    }
    if (range(364, 366)) {
      const o = n === 365 ? pos(r, 21, 8, 2) : pos(r, 0, n === 364 ? -17 : -28, 23);
      held(o, n === 364 ? 13 : 20);
      disk(o, n === 364 ? Y : n === 365 ? Z : X, 14, 25, 17);
      for (let s of [-1, 1]) {
        let d = n === 364 ? Y : n === 365 ? Z : X;
        disk(plus(o, times(d, s * 16)), d, 14.3, 1, 6);
      }
    }
    if (n === 367) {
      db(r);
      db(l);
      disk(r.wrist, Z, 9, 4, 8);
    }
    if (n === 369) plate(pos(r, 0, -15, 16));
    if (n >= 370) {
      const push = n <= 371,
        lateral = n === 374,
        back = n === 373,
        pull = n === 375;
      if (back) runway(-62 * (t - 0.5));
      if (pull) {
        split();
        H[1] = 76;
        tilt = 0.38;
      }
      if (push) {
        tilt = n === 370 ? 0.61 : 1.09;
        H[1] -= n === 370 ? 13 : 29;
      }
      const z = push ? H[2] + 125 : pull ? 148 - 52 * t : back ? H[2] + 156 : lateral ? 0 : H[2] - 138,
        x = lateral ? -137 : 0;
      box([x, 6, z], 65, 10, 61);
      tube([x, 7, z], [x, 57, z], 3);
      disk([x, 18, z], Y, 19, 8);
      if (push) {
        both((p, s) => {
          let o = [s * 26, n === 370 ? 119 : 71, z - 41];
          p.wrist = o;
          tube([s * 26, 5, z - 41], [s * 26, 130, z - 41], 2.5);
        });
      } else if (pull || back) {
        both((p, s) => {
          p.wrist = pos(p, pull ? 8 : 26, -21, pull ? 34 + s * 21 * q : 47);
          tether(p, [x, 13, z]);
        });
      } else {
        if (lateral) {
          H[0] = 54 * (t - 0.5);
          H[2] = 0;
          both((p, s) => {
            p.foot[0] = H[0] + s * (24 + 12 * c);
            p.foot[2] = 0;
          });
          yaw = 0.26;
        }
        line([x, 13, z], H);
        vest();
      }
    }
  } else if (range(376, 400)) {
    const kbSwing = n <= 379,
      kbell = n <= 383,
      dumb = any(384, 385, 386, 398),
      single = any(377, 380, 382, 383, 386, 396),
      overhead = any(382, 383, 386, 389, 394, 396, 400),
      press = any(383, 394, 396),
      floorStart = any(385, 387 + 1, 390, 391, 393, 400),
      jump = n >= 397 && n <= 399,
      high = any(392, 393),
      pull = any(390, 391);
    const k = n === 400 ? min(1, t * 1.84) : t,
      P = (a, b) => ease((k - a) / (b - a)),
      flight = bell((k - 0.32) / 0.31);
    let flex = kbSwing
      ? n === 378
        ? (1 + cos(a * 2)) / 2
        : 1 - u
      : jump
        ? ramp(0, 0.21, 0.29, 0.37) + ramp(0.6, 0.71, 0.73, 0.94) * 0.65
        : press
          ? ramp(0, 0.2, 0.21, 0.35) * 0.55
          : 1 - P(0.12, 0.31) + (P(0.33, 0.42) - P(0.47, 0.64)) * (n === 400 ? 1 : pull ? 0 : 0.56);
    const jerk = n === 400 ? phase(0.61, 0.69) : 0;
    const drop = n === 400 ? 0.37 * ramp(0.54, 0.595, 0.6, 0.64) + 0.47 * ramp(0.64, 0.695, 0.72, 0.86) : 0;
    const hipDrop =
      jump || press
        ? 30 * flex
        : (floorStart ? 21 : 13) * (1 - P(0.12, 0.31)) +
          (n === 400 ? 40 : 18) * (P(0.33, 0.42) - P(0.47, 0.64)) * (pull || high ? 0 : 1);
    H = [
      0,
      96 - (kbSwing ? 15 * flex : hipDrop) + (jump ? 29 * flight : 0) - drop * 34,
      -(jump || press ? 17 * flex : kbSwing ? 23 * flex : 25 * (1 - P(0.12, 0.31)) + 8 * flex) - drop * 9,
    ];
    tilt =
      jump || press
        ? 0.32 * flex
        : kbSwing
          ? 1.2 * flex
          : (floorStart ? 1.27 : kbell ? 0.95 : 0.85) * (1 - P(0.12, 0.31)) + 0.13 * flex;
    yaw = 1.04;
    both((p, s) => {
      p.foot = [s * (kbell ? 24 : 16), 8 + (jump ? 29 * flight : 0), 0];
      if (n === 400) {
        let a = s < 0 ? ramp(0.63, 0.69, 0.76, 0.84) : ramp(0.63, 0.69, 0.83, 0.91);
        p.foot[2] = -s * 36 * a;
        if (s > 0) {
          p.heel = a;
          p.foot[1] += 12 * a;
        }
      }
    });
    if (jump) {
      if (n === 399) {
        vest();
        brace();
      } else {
        grips(n === 397 ? 41 : 34, -57, 0);
        if (n === 397) trapBar();
        else both((p) => db(p));
      }
    } else if (n === 378) {
      // Exchange one handle during the float, with both hands in reach before release.
      const o = plus(top(), [0, -41 * flex - 11 * sin(flex * PI), 56 - 92 * flex]);
      const mass = plus(o, [0, -14 * flex - 5, 16 - 24 * flex]);
      tube(plus(o, [-11, 0, 0]), plus(o, [11, 0, 0]), 1.7);
      sphere(mass, 10);
      both((p, s) => {
        const reach = plus(o, [s * 6, 0, 0]);
        const progress = ease((-s * c + 0.53) / 0.41);
        p.wrist = lerp(pos(p, 30, -47, -18 * flex), reach, progress);
        p.guide = [s * 0.7, -1, -0.2];
        p.closed = X;
        tube(plus(o, [s * 11, 0, 0]), mass, 1.5);
      });
    } else if (kbSwing) {
      const v = 1 - flex;
      both((p, s) => {
        let active = n === 376 || n === 379 || (n === 377 && s < 0);
        const dx = n === 379 ? 14 : n === 376 ? 7 : 0;
        p.wrist = active
          ? pos(p, dx, -41 * flex - 11 * sin(v * PI), -36 + 92 * v)
          : pos(p, 30, -47, -18 * flex);
        if (active && n !== 376) {
          kb(p, false, v > 0.55);
          p.closed = Z;
        }
      });
      if (n === 376) {
        const o = center();
        tube(l.wrist, r.wrist, 1.8);
        let mass = plus(o, [0, -14 * flex, 16 * v - 7 * flex]);
        sphere(mass, 10);
        both((p) => tube(p.wrist, mass, 1.5));
      }
    } else {
      const drive = press ? 1 : P(0.17, 0.4),
        rotate = high ? P(0.2, 0.39) : P(0.29, 0.43),
        extension = n === 400 ? jerk : press ? P(0.22, 0.4) : n === 382 ? P(0.58, 0.8) : P(0.25, 0.43);
      let h = pull
        ? -58 + 19 * drive
        : high
          ? -56 + 39 * rotate
          : -57 + 61 * drive + (overhead ? 54 * extension : 0);
      if (n === 382) h -= 53 * P(0.83, 1);
      const wide = any(389, 391),
        width = wide ? 51 : kbell ? 23 : 31;
      both((p, s) => {
        if (s > 0 && single) return;
        p.wrist = pos(
          p,
          n === 396 ? 18 : width,
          h,
          n === 396
            ? 23 + 24 * extension
            : 15 +
                (floorStart ? -19 : -5) * (1 - drive) -
                (overhead ? 11 * extension : 0) +
                (n === 382 ? 12 * P(0.83, 1) : 0),
        );
        p.guide = high || pull ? [s * 1.8, 0.48, -0.5] : [s * 0.57, -1, rotate * 1.8 - 0.64];
        if (kbell) kb(p, false, true);
        else if (dumb) db(p, X);
      });
      if (n === 396) pivot(r.wrist, [-18, 3, 171]);
      else if (!kbell && !dumb) bar(center());
    }
  } else if (n <= 425) {
    const slam = n === 403,
      throwing = n <= 417 || n === 423,
      side = any(411, 412, 413),
      one = any(415, 416);
    const cycle = slam ? (t * 2) % 1 : t,
      v = throwing ? ease((cycle - 0.13) / 0.38) : u;
    if (any(405, 412)) kneel(true);
    if (any(411, 415)) split();
    if (any(413, 423)) {
      H = [0, 13, 0];
      tilt = n === 423 ? -1.47 + 1.24 * v : -0.25;
      both((p, s) => {
        p.foot = [s * 14, 8, 61];
        p.kneeGuide = Y;
      });
    }
    if (any(409, 417, 419)) {
      const d = throwing ? 1 - v : 1 - u;
      H = [0, 96 - 35 * d, -18 * d];
      tilt = 0.46 * d;
    }
    if (n === 414) {
      H[0] = -9;
      l.foot = [15, 56, 41];
    }
    if (range(418, 422) && n !== 419) {
      const name = { 418: "step", 420: "forward", 421: "reverse", 422: "sideLunge" }[n];
      adapt(target(["loCustom", "", name, "none", n === 418 ? "kneeDrive" : "standard"], t, bend));
      both((p) => {
        p.elbow = null;
        p.shoulderP = null;
      });
    }
    const w = side ? 1.73 * v - 0.99 : n === 420 ? 0.83 * u : 0;
    A = rot(X, w);
    const o = plus(
      top(),
      rot(
        slam
          ? [(t < 0.5 ? -1 : 1) * 33 * v, 51 - 67 * v, 17 + 18 * v]
          : n === 408
            ? [0, 20 + 35 * v, 43 - 66 * v]
            : n === 409 || side
              ? [0, -43 + 56 * v, 28 + 19 * v]
              : any(417, 419, 421)
                ? [0, -12 + 64 * v, 24 - 8 * v]
                : n === 422
                  ? [-29 * v, -11, 24 + 24 * v]
                  : n === 423
                    ? [0, 25 - 22 * v, 10 + 45 * v]
                    : [one ? -23 : 0, -6 + 9 * v, 24 + 31 * v],
        w,
      ),
    );
    held(o, 11);
    if (any(417, 419, 421)) both((p, s) => (p.guide = [s, -0.42, -0.22]));
    if (one) {
      r.wrist = plus(o, [0, -3, -10]);
      l.wrist = pos(l, 36, -24, 17);
    }

    const release = throwing ? clamp((cycle - 0.485) / 0.38) : 0;
    let dir = rot([0, 0, n === 408 ? -1 : 1], w);
    let end = plus(o, times(dir, (slam ? 21 : 112) * release));
    end[1] = max(12, o[1] + release * (slam ? -110 : any(408, 417) ? 87 : 22) - 41 * release ** 2);
    sphere(end, 11.9, 10);
    disk(end, Y, 12, 0.62, 5);
    if (n === 414) yaw = 0.78;
    else yaw = side ? 0.57 : 1.13;
  } else if (n <= 450) {
    const depth = any(440, 441, 446, 447),
      boxJump = n === 430,
      one = any(433, 443, 450),
      side = any(441, 443),
      band = n >= 449;
    let d = depth ? phase(0.07, 0.245) : 0,
      j = depth ? phase(0.38, 0.66) : phase(0.33, 0.62),
      fly = n === 446 ? 0 : 4 * j * (1 - j);
    const load = depth
      ? ramp(0.186, 0.28, 0.32, 0.43)
      : boxJump
        ? 1 - phase(0.15, 0.36)
        : ramp(0, 0.19, 0.22, 0.35);
    const stop = n === 446 ? ramp(0.21, 0.3, 0.38, 0.61) : ramp(0.59, 0.69, 0.73, 0.926);
    const ground = depth ? 24 * (1 - d) : boxJump ? 24 * phase(0.38, 0.54) : 0;
    const x = side ? 78 * j - 39 : 0;
    const z = depth ? 50 * d - 58 + (n === 440 ? 78 * j : 0) : any(430, 433, 443, 448) ? 86 * j - 43 : 0;
    H = [x, ground + 95 + 36 * fly - load * (boxJump ? 42 : 31) - stop * 27, z - 20 * load - 14 * stop];
    tilt = 0.46 * (load + stop);
    if (depth) box([0, 12, -70], 99, 24, 37);
    if (boxJump) {
      bench(42, -75, 61, 32);
      box([0, 12, 53], 70, 24, 48);
    }
    if (n === 448) {
      tube([-32, 16, 0], [32, 16, 0], 2, 19);
      both((p, s) => tube([s * 32, 0, 0], [s * 32, 16, 0], 1.5));
    }
    if (band) {
      tube(plus(H, [-14, 0, 0]), plus(H, [14, 0, 0]), 5, 6);
      both((p, s) => line([s * 39, 1, -32], plus(H, [s * 14, 0, 0]), true));
    }
    if (n === 444) H[1] -= 8;
    both((p, s) => {
      const raised = !one ? 0 : n === 443 ? ease(0.5 + s * (0.5 - j) * 1.6) : +(s > 0);
      p.foot = [x + s * 13, ground + 8 + fly * (boxJump ? 50 : 36), z + (n === 444 ? s * 32 : 0)];
      if (raised) {
        p.foot[1] += 23 * raised;
        p.foot[2] += 19 * raised;
      }
      if (n === 444 && s < 0) {
        p.heel = 0.88;
        p.foot[1] += 11;
      }
      const theta = 2.52 * fly - 0.78 * load + 0.34;
      p.wrist = pos(p, 24, -54 * cos(theta), 54 * sin(theta));
    });
    yaw = side ? 0.31 : 1.14;
  } else if (n === 460) {
    adapt(base("invertedRow", "none", "elevated"));
    gym = gym.filter((g) => g[0] !== "tube");
    both((p, s) => {
      column(s * 56, 188, 0);
      let o = plus(p.wrist, [0, 10, 0]);
      tube([s * 56, 188, 0], plus(o, [0, 10, 0]), 1, 6);
      for (let i = 0; i < 18; i++) {
        const pt = (i) => plus(o, [0, 10 * cos((i * PI) / 9), 10 * sin((i * PI) / 9)]);
        tube(pt(i), pt(i + 1), 1.5, 19);
      }
      p.closed = Z;
    });
  } else if (any(467, 468, 475)) {
    if (n === 467) {
      adapt(base("pushup", "none", "wide", 0));
      const b = Math.floor(t * 4),
        w = bell(t * 4 - b);
      r.wrist = plus(
        r.wrist,
        [b === 0 ? 0 : b === 1 ? -24 : b === 2 ? -33 : -12, 16 * w, [31, 19, 0, -34][b]].map((v, i) =>
          i === 1 ? v : v * w,
        ),
      );
      r.elbow = null;
      r.palm = false;
    } else if (n === 468) {
      T = [0, 82, 47];
      H = [0, 60, 0];
      F = unit(diff(T, H));
      yaw = 1.04;
      sphere([8 * q, 27, 50 + 8 * c], 27, 18);
      both((p, s) => {
        p.foot = [s * 19, 19, -76];
        p.kneeGuide = [0, -1, 0];
        p.heel = 1.47;
        p.elbow = [s * 12 + 8 * q, 54, 47 + 8 * c];
        p.wrist = plus(p.elbow, [0, 0, 29]);
      });
    } else {
      // Keep knees anchored, neck in line and the axle within reach. Derive
      // wheel travel from the shoulder arc, not an independent linear slide.
      const hipAngle = -0.16 + 1.185 * u;
      H = [0, 7 + 44 * cos(hipAngle), 44 * sin(hipAngle)];
      const theta = 0.38 - 0.15 * u;
      T = plus(H, [0, 53 * sin(theta), 53 * cos(theta)]);
      F = unit(diff(T, H));
      let z = T[2] + sqrt(max(0, 60 ** 2 - 7 ** 2 - (T[1] - 11) ** 2));
      disk([0, 11, z], X, 11, 4);
      tube([-21, 11, z], [21, 11, z], 1.75);
      both((p, s) => {
        p.knee = [s * 12, 7, 0];
        p.foot = [s * 12, 14, -43];
        p.heel = -1.3;
        p.wrist = [s * 13, 11, z];
        p.closed = X;
        p.guide = [s * 0.7, -0.15, -1];
      });
      yaw = 1.21;
    }
  } else if (any(471, 473, 474)) {
    const hang = n !== 471,
      th = hang ? 1.48 * u : 0.1 + 1.35 * u;
    H = [0, hang ? 122 : 48, 0];
    tilt = hang ? 0 : -1.25;
    if (hang) {
      column(68, 234, 0);
      column(-68, 234, 0);
      tube([-68, 234, 0], [68, 234, 0], 2);
      barGrip = true;
    } else {
      tube([0, 60, -84], [0, 23, 44], 18, 6, 4);
      column(0, 53, -65);
    }
    both((p, s) => {
      p.wrist = hang ? [s * 29, 234, 0] : pos(p, 20, 8, -24);
      const dir = hang ? [0, -cos(th), sin(th)] : [0, sin(th), cos(th)];
      p.knee = plus(plus(H, [s * 11, 0, 0]), times(dir, 43));
      p.foot = plus(p.knee, n === 473 ? [0, -43, 0] : times(dir, 43));
      p.heel = hang ? -th : -1.23;
    });
    yaw = 1.06;
  } else if (n === 483) {
    H = [-7, 96 - 53 * u, -27 * u];
    r.foot = [-8, 8, 0];
    l.foot = [14, 12 + 20 * u, 17 + 42 * u];
    l.heel = -1.2 * u;
    tilt = 0.83 * u;
    grips(14, 0, 58);
    yaw = 1.17;
  } else if (any(484, 485)) {
    const side = n === 485;
    box([0, 11, -11], 40, 22, 51);
    H = [-7, 117 - 28 * u, -18 * u];
    tilt = 0.31 * u;
    r.foot = [-8, 30, -6];
    l.foot = [side ? 31 : 14, 32 - 24 * u, side ? 0 : 27];
    brace();
    yaw = side ? 0.4 : 1.26;
  } else if (n <= 495) {
    const walk = any(492, 493),
      side = n === 493;
    H = [
      walk && side ? 44 * (t - 0.5) : 0,
      walk ? 76 : n === 494 ? 95 - 33 * u : 71,
      walk && !side ? 51 * (t - 0.5) : -18 * u,
    ];
    tilt = walk ? 0.28 : 0.31 * u;
    both((p, s) => {
      p.kneeGuide = [s * (walk ? 0.21 : n === 494 ? 0.46 * u : 0.04 + 0.81 * u), 0, 1];
      p.foot = [
        H[0] + s * (22 + (side ? 11 : 4) * c),
        8 + (walk ? 9 * max(0, s * q) : 0),
        walk && !side ? H[2] + s * 21 * c : 0,
      ];
    });
    brace();
    yaw = walk && !side ? 0.74 : 0.11;
    let result = finish();
    tube(...arms.map((p) => lerp(p.knee, p.pelvis, 0.24)), 2.7, 18);
    return result;
  } else if (any(497, 498)) {
    const p = floor("sidePlank", "elbow");
    adapt(p);
    const short = n === 497;
    H[1] = 44 + 3 * u;
    T = [-52, 50, 0];
    A = unit([6, 52, 0]);
    F = unit(diff(T, H));
    both((p, s) => {
      p.pelvis = p.knee = p.shoulderP = null;
      if (s > 0) p.elbow = null;
      p.kneeGuide = Z;
      p.foot = [84, 44 + s * 10, 0];
      p.heel = 0;
    });
    if (short) {
      l.knee = [44, 55, 1];
      l.foot = [43, 59, -42];
      r.knee = [44, 34, 0];
      r.foot = [44, 34, -43];
    }
    box([short ? 47 : 82, 41, 0], short ? 32 : 25, 8, 54, 6);
    column(short ? 47 : 82, 39, 0);
  } else throw Error("No BSC choreography " + n);
  function trapBar() {
    const o = center();
    for (let s of [-1, 1]) {
      const h = s < 0 ? r : l;
      h.closed = Z;
      tube(plus(h.wrist, [0, 0, -27]), plus(h.wrist, [0, 0, 27]), 1.8);
      tube(h.wrist, plus(o, [s * 78, 0, 0]), 1.6);
      disk(plus(o, [s * 68, 0, 0]), X, 19, 4);
      tube(plus(o, [-41, 0, s * 27]), plus(o, [41, 0, s * 27]), 2);
    }
  }
  return finish();
}

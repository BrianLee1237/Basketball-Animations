import { courtDrillDurations, courtDrillTargets } from "../../scripts/court-drills.mjs";
import { fundamentalDurations, fundamentalTargets } from "../../scripts/fundamentals.mjs";
import { shotId, drillId, formShotId, freeThrowTargets, freeThrowDrillTargets, formShotTargets, movingShotDurations, movingShotTargets, hoop } from "../../scripts/shooting.mjs";

// Court drill choreography, centimetres, +Z toward the hoop. All animation is baked offline.
const { sin, cos, max, min, abs, sqrt, PI } = Math,
  tau = PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  scale = (a, f) => a.map((x) => x * f);
const norm = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
const clamp = (x) => max(0, min(1, x));
const ease = (x) => 0.5 - 0.5 * cos(PI * clamp(x));
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const up = [0, 1, 0],
  side = [1, 0, 0],
  ahead = [0, 0, 1];
export function choreography(id, t, bend) {
  const has = (ids) => ids.split(" ").includes(id);
  const a = t * tau,
    c = cos(a),
    q = sin(a),
    u = (1 - c) * 0.5;
  const ramp = (lo, hi) => ease((t - lo) / (hi - lo)),
    pulse = (lo, mid, hi) => ramp(lo, mid) - ramp(mid, hi);
  let hip = [0, 96, 0],
    pitch = 0,
    shoulder = null,
    face = null,
    across = side;
  let yaw = 0.49,
    span = 220,
    center = 94,
    shift = 0;
  const balls = [],
    props = [],
    lines = [];
  const limbs = [-1, 1].map((s) => ({ s, foot: [s * 15, 8, 0], heel: 0 }));
  const [r, l] = limbs;
  const stance = (drop = 17, w = 26) => {
    hip = [0, 96 - drop, -drop * 0.6];
    pitch = drop * 0.016;
    r.foot[0] = -w;
    l.foot[0] = w;
  };
  const top = () => shoulder ?? add(hip, [0, 53 * cos(pitch), 53 * sin(pitch)]);
  const reach = (leg, p) => {
    leg.wrist = p;
  };
  const hold = (b, axis = side, offset = [0, -2, -4]) => {
    for (const p of limbs) reach(p, add(add(b, scale(axis, p.s * 11)), offset));
  };
  const hand = (leg, b) => reach(leg, [b[0], b[1] + 11, b[2] - 3]);
  const lead = (leg, p) => {
    leg.foot = p;
  };
  const volume = (o, w, h, d) => props.push({ o, w, h, d });
  const elastic = (v, w) => lines.push([v, w]);
  const jump = (x) => 4 * clamp(x) * (1 - clamp(x));
  let med = false,
    ground = false;
  const dribble = (p, x, z, height, k) => {
    const h = 12 + (height - 12) * (1 - k * k);
    const b = [x, h, z];
    balls.push(b);
    if (p) hand(p, [x, height - 13 * k * k, z]);
  };
  let shot;
  const dual = has("twin alternate twinside opposed twinlevels");
  let scene;
  if (Object.hasOwn(fundamentalDurations, id) || Object.hasOwn(courtDrillDurations, id)) {
    const targets = Object.hasOwn(courtDrillDurations, id) ? courtDrillTargets(id, t) : fundamentalTargets(id, t);
    ({ hip, pitch } = targets);
    across = targets.across ?? side;
    shoulder = targets.shoulder;
    face = targets.face;
    scene = targets.partners ? targets : undefined;
    for (const [index, limb] of limbs.entries()) {
      limb.pelvis = targets.pelvis?.[index];
      limb.kneeGuide = targets.kneeGuides?.[index];
      limb.foot = targets.feet[index];
      limb.heel = targets.heels?.[index] ?? 0;
      limb.elbow = targets.elbows?.[index];
      limb.fingerCurl = targets.fingerCurls?.[index] ?? 0;
      limb.closed = targets.closedHands ?? false;
      limb.yaw = targets.footYaws[index];
      limb.wrist = targets.wrists[index];
      limb.grip = targets.grips[index];
      limb.guide = targets.elbowGuides[index];
      limb.palmNormal = targets.palmNormals[index];
      // Pass the finger curl through for the drills too. The rig has read
      // it since athlete.mjs was written, but only the shooting path ever
      // set it, so a drill could not close a hand at all -- every pose in
      // every fundamental and court drill had flat, open fingers whatever
      // the movement called for.
      limb.fingerCurl = targets.fingerCurls?.[index] ?? 0;
    }
    if (targets.ball) balls.push(targets.ball);
    props.push(...targets.props);
    lines.push(...(targets.lines ?? []));
  } else if (id === shotId || id === drillId || id === formShotId || Object.hasOwn(movingShotDurations, id)) {
    shot = id === shotId ? freeThrowTargets(t) : id === drillId ? freeThrowDrillTargets(t) : id === formShotId ? formShotTargets(t) : movingShotTargets(id, t);
    ({ hip, pitch, yaw, across, shoulder } = shot);
    face = shot.headAxis;
    for (const [index, limb] of limbs.entries()) {
      limb.foot = [...shot.feet[index]];
      limb.heel = shot.heels[index];
      limb.yaw = shot.footYaws[index];
      limb.wrist = shot.wrists[index];
      limb.guide = shot.elbowGuides[index];
      limb.shoulderP = add(add(top(), scale(across, 20 * limb.s)), shot.shoulderOffsets[index]);
      limb.grip = shot.grips[index];
      limb.palmNormal = shot.palmNormals[index];
      limb.fingerCurl = shot.fingerCurls[index];
    }
    if (shot.ball) balls.push(shot.ball);
  } else if (dual || has("sideV frontV orbit hesitate pyramid backCross splitCross doubleCross")) {
    stance(24);
    yaw = has("sideV twinside opposed") ? 0.76 : has("backCross") ? 2.85 : 0.18;
    if (dual)
      for (const p of limbs) {
        const d = id === "alternate" && p.s > 0 ? c : q;
        const z = has("twinside opposed") ? 8 + 29 * c * (id === "opposed" ? p.s : 1) : 31;
        const h = id === "twinlevels" ? 55 + 28 * (1 - ease((t - 0.41) * 11) + ease((t - 0.91) * 11)) : 78;
        dribble(p, 47 * p.s, z, h, id === "twinlevels" ? sin(5 * a) : d);
      }
    if (id === "sideV") dribble(r, -48, 10 + 32 * c, 78, q);
    if (id === "frontV") dribble(r, -23 - 27 * c, 52, 76, q);
    if (id === "orbit") {
      stance(31, 29);
      pitch = 0.73;
      dribble(r, -31 - 24 * c, 15 + 34 * q, 53, sin(a * 2));
      yaw = 0.89;
    }
    if (has("hesitate pyramid")) {
      hip[1] += id === "hesitate" ? 14 * u : 10 * u - 6;
      dribble(r, -45, 38, id === "hesitate" ? 72 + 27 * u : 54 + 37 * u, sin(a * 2));
    }
    if (has("backCross splitCross doubleCross")) {
      const back = id === "backCross",
        split = id === "splitCross",
        hold = id === "doubleCross" && t < 0.333;
      if (split) {
        r.foot = [-26, 8, -33];
        l.foot = [26, 8, 39];
        yaw = 0.65;
      }
      if (back) {
        pitch = 0.23;
        hip[1] = 68;
      }
      const sc = id === "doubleCross" ? clamp((t - 1 / 3) * 1.5) : t;
      const d = hold ? sin(3 * PI * t) : sin(tau * sc),
        x = -45 * cos(tau * sc);
      const z = back ? -40 : split ? 1 - 32 * cos(tau * sc) : 55;
      const y = back ? 80 : 76;
      dribble(null, x, z, y, d);
      for (const p of limbs) reach(p, [p.s * 44, y + 9 - 18 * d * d, split ? 1 + p.s * 32 : z]);
    }
  } else if (has("tips slap waist headwrap kneewrap eight onewrap ballhold onepound")) {
    const one = has("onewrap ballhold onepound");
    yaw = has("waist headwrap onewrap") ? 0.55 : 0.22;
    if (one) {
      r.foot = [-6, 8, 0];
      l.foot = [11, 51, 34];
    }
    if (has("tips ballhold slap")) {
      const slap = id === "slap",
        b = [slap ? 0 : 7 * c, slap ? 121 : 142, 36];
      balls.push(b);
      for (const p of limbs) reach(p, [p.s * (slap ? 13 : 17) + b[0], b[1] + (slap ? 18 * p.s * c : -2), 34]);
    } else if (id === "onepound") {
      dribble(r, -42, 25, 95, q);
    } else if (id === "eight") {
      stance(35, 37);
      pitch = 0.94;
      yaw = 0.46;
      const b = [51 * q, 48, 24 + 32 * sin(a * 2)];
      balls.push(b);
      for (const p of limbs) {
        const k = clamp(1 + p.s * q);
        reach(p, mix([p.s * 31, 65, 51], add(b, [p.s * 7, 6, 0]), k));
      }
    } else {
      const low = id === "kneewrap",
        high = id === "headwrap";
      if (low) {
        stance(27, 10);
        pitch = 1.15;
        yaw = 0.88;
      }
      const z = low ? 14 : 0,
        y = low ? 53 : high ? 172 : 106;
      const b = [(high ? 24 : 35) * q, y, z + (low ? 35 : high ? 24 : 30) * c];
      balls.push(b);
      for (const p of limbs) {
        const k = clamp(1 + p.s * q);
        reach(p, mix([p.s * 39, y, z], add(b, [p.s * 9, low ? 5 : -3, -3 * c]), k));
      }
    }
  } else if (
    has(
      "chestpass bouncepass pushpass dribblepass crossoverpass splitpass backpass onpass twinpass mbchest mbover mbside mbknee mbsit",
    )
  ) {
    const pass = has("dribblepass crossoverpass splitpass backpass onpass twinpass"),
      two = id === "twinpass",
      back = id === "backpass",
      split = id === "splitpass";
    const from = pass ? (has("dribblepass twinpass") ? 0.59 : 0.32) : 0;
    const right = pass || id === "pushpass",
      sidepass = id === "mbside",
      over = id === "mbover";
    const v = clamp((t - from) / (1 - from));
    const send = ease(v * 3.5) - ease((v - 0.75) * 4);
    med = id.startsWith("mb");
    stance(pass ? 20 : 9, 18);
    yaw = pass ? 0.69 : 1.18;
    span = 256;
    center = 98;
    shift = 57;
    if (id === "mbknee" || id === "mbsit") {
      const seat = id === "mbsit";
      hip = [0, seat ? 12 : 51, 0];
      pitch = 0;
      span = 221;
      center = 73;
      for (const p of limbs) {
        p.foot = [p.s * 17, seat ? 8 : 9, seat ? 64 : -43];
        p.knee = seat ? bend(add(hip, [p.s * 9, 0, 0]), p.foot, up, 44.6) : [p.s * 13, 6, 0];
      }
    } else {
      if (split) {
        r.foot = [-18, 8, -34];
        l.foot = [18, 8, 36];
      } else {
        l.foot[2] = 24 * send;
        l.foot[1] += 6 * abs(sin(PI * send));
      }
      if (sidepass) r.heel = 0.64 * send;
    }
    const y = top()[1] - (over ? -31 : sidepass ? 18 : 8),
      x = right ? -21 : sidepass ? -35 : 0;
    const toss = [
      x * (1 - send) + (right ? -13 * send : 0),
      y + (over ? -22 : sidepass ? 14 : 6) * send,
      32 + (over ? 17 : 28) * send,
    ];
    let b = [...toss];
    const bounce = id === "bouncepass";
    const f = clamp((v - 0.28) / 0.46);
    if (f > 0 && f < 1) {
      b[2] += (160 - b[2]) * sin(PI * f);
      b[1] += bounce ? -(b[1] - 12) * sin(2 * PI * f) ** 4 : 7 * sin(PI * f);
    }
    if (!right) hold(toss, side, [0, -1, -5]);
    else {
      reach(r, add(toss, [-3, 0, -10]));
      reach(l, [25, 120, 32]);
      if (t < from) {
        const ph = t / from,
          z = back ? -37 : split ? 26 * cos(PI * ph) : 39,
          xx = has("crossoverpass splitpass backpass") ? 44 * cos(PI * ph) : -44;
        const d = sin(PI * ph * (has("dribblepass twinpass") ? 5 : 1)),
          g = ease((ph - 0.86) / 0.14);
        b = mix([xx, 12 + 74 * (1 - d * d), z], toss, g);
        for (const p of limbs) reach(p, mix([p.s * 44, 95 - 16 * d * d, split ? p.s * 26 : z], p.wrist, g));
      }
      if (two) dribble(l, 45, 32, 84, sin(8 * PI * t));
    }
    balls.push(b);
    volume([0, 99, 174], 58, 198, 3);
  } else if (
    has(
      "oneform setshot paint quickset pull pulltwo fakepull livepull lay samefoot insidehand powerlay hook fakehook jab tuck rip fake stepfake",
    )
  ) {
    const feint = has("jab tuck rip fake stepfake"),
      lay = has("lay samefoot insidehand powerlay hook fakehook");
    const fake = has("fakepull fakehook"),
      hook = has("hook fakehook");
    const dr = has("pull pulltwo livepull fakepull");
    const drive = has("lay samefoot insidehand") || hook;
    const leadR = id === "samefoot";
    const arm = id === "insidehand" ? l : r;
    const sign = arm.s;
    const gather = dr || id === "quickset" || fake ? 0.46 : 0.22;
    const dur = 1 - gather;
    const x = (t - gather) / dur;
    const elevate = jump((x - 0.24) / 0.51);
    const loading = pulse(-0.24, 0.09, 0.29) + pulse(0.69, 0.79, 0.98);
    const lift = ease((x - 0.08) / 0.32) - ease((x - 0.72) / 0.28);
    const dip = feint ? 16 : 9 + loading * 14;
    stance(dip, feint ? 22 : 16);
    yaw = feint ? 0.6 : hook ? 0.35 : 1.14;
    span = feint ? 220 : 292;
    center = feint ? 92 : 127;
    shift = feint ? 5 : 22;
    const travel = dr || drive ? 55 * ramp(0.13, 0.5) - 20 : 0;
    hip[2] += travel;
    if (id === "livepull") hip[0] = -20 + 20 * ramp(0, 0.45);
    const show = feint
      ? id === "fake"
        ? u
        : id === "stepfake"
          ? pulse(0.4, 0.66, 1)
          : 0
      : fake
        ? pulse(0, 0.16, 0.32)
        : 0;
    const height = has("oneform setshot") ? 7 * lift : feint ? 0 : 26 * elevate;
    hip[1] += height;
    pitch *= 1 - lift;
    for (const p of limbs) {
      const step = dr || drive ? 55 * ramp(p.s > 0 ? 0.19 : 0.29, p.s > 0 ? 0.38 : 0.48) - 20 : 0;
      p.foot = [hip[0] + p.s * 15, 8 + height + (dr || drive ? 8 * sin((PI * (step + 20)) / 55) : 0), step];
      if (drive && (leadR ? p === l : p === r)) {
        p.foot[1] += 43 * elevate;
        p.foot[2] += 33 * elevate;
      }
      if (!feint) p.heel = 0.48 * lift;
    }
    if (feint) {
      const sell = id === "stepfake" ? pulse(0, 0.21, 0.45) : u;
      if (id !== "fake") {
        r.foot = [-22 - 17 * sell, 8 + 7 * sin(PI * sell), (id === "tuck" ? -33 : 30) * sell];
        hip[0] = -11 * sell;
      }
      const b = [
        id === "rip" ? 31 * c : -23 * sell * (1 - show),
        108 + (id === "rip" ? -24 * u : 49 * show),
        32 + (id === "tuck" ? -25 : 4) * sell,
      ];
      balls.push(b);
      hold(b);
    } else {
      const set = ease((x + 0.03) / 0.22) - ease((x - 0.75) / 0.25);
      let b = [
        sign * (12 + (hook ? 30 : 3) * set),
        top()[1] - 22 + 38 * set + 49 * lift,
        hip[2] + 38 + 7 * show - 17 * lift,
      ];
      b[1] += 45 * show;
      if (dr && t < gather) {
        const phase = clamp((t - (fake ? 0.24 : 0)) / (gather - (fake ? 0.24 : 0)));
        const d = sin(PI * phase * (id === "pulltwo" ? 2 : 1));
        b = mix(b, [hip[0] - 42, 12 + 65 * (1 - d * d), hip[2] + 39], min(1, 3 * abs(d)));
      }
      if (id === "quickset" && t < 0.3) {
        const g = t / 0.3;
        b[2] += 30 * sin(PI * g);
        b[1] += 28 * sin(PI * g);
      }
      const wrist = add(b, [0, -10, -4]);
      reach(arm, wrist);
      const other = arm === r ? l : r;
      reach(
        other,
        id === "oneform"
          ? add(top(), [31, -52, 17])
          : mix(add(b, [-sign * 11, 0, -2]), add(top(), [-sign * 22, 11, 39]), drive ? lift : set * lift),
      );
      if (x > 0.4) {
        const f = clamp((x - 0.4) / 0.31);
        b = add(b, [0, f * 92, 140 * f]);
        arm.grip = [0, -0.77, 0.64];
        if (f === 1) b = null;
      }
      if (b) balls.push(b);
    }
  } else if (has("twoSlide zig contest closeout drop mirrorBall")) {
    stance(23, 24);
    yaw = has("drop zig") ? 0.49 : 0.09;
    const back = id === "zig",
      go = id === "closeout";
    if (go) {
      hip[2] += 80 * ramp(0.06, 0.8) - 40;
      yaw = 0.59;
      for (const p of limbs) {
        const s = p.s,
          w = sin(5 * PI * t + (s * PI) / 2);
        p.foot = [
          s * 20,
          8 + 7 * max(w, 0) * (1 - ramp(0.57, 0.8)),
          hip[2] + 13 + 15 * w * (1 - ramp(0.58, 0.8)),
        ];
      }
    } else if (id === "drop") {
      r.foot = [-36, 8 + 10 * q * q, -44 * u];
      hip[2] -= 16 * u;
    } else {
      const count = id === "twoSlide" ? 2 : 1,
        phase = clamp(t / (id === "twoSlide" ? 0.49 : 1)),
        travel = phase < 0.5 ? -1 : 1;
      const v = ((phase * 2) % 1) * count;
      const distance = 25;
      hip[0] = travel * distance * (v - count / 2);
      if (back) hip[2] -= t * 60 - 30;
      for (const p of limbs) {
        const e = clamp((v % 1) * 2 - (p.s === travel ? 0 : 1)),
          move = Math.floor(v) + ease(e);
        p.foot = [
          travel * distance * (move - count / 2) + p.s * 24,
          8 + 7 * sin(PI * e),
          back ? 30 - (move + (travel > 0 ? count : 0)) * 30 : 0,
        ];
      }
    }
    for (const p of limbs) {
      const up = (id === "contest" ? u : go ? ramp(0.15, 0.63) : 0) * (p === r ? 1 : 0);
      reach(p, add(top(), [p.s * (42 - 31 * up), -6 + 61 * up, 17]));
    }
    if (id === "mirrorBall") {
      const b = [hip[0] + 50 * c, 12 + 59 * c * c, 55];
      balls.push(b);
      for (const p of limbs) reach(p, [hip[0] + p.s * 41, 77 - 13 * (1 - c * c), 51]);
    }
  } else if (has("freeze backpedal burst kneedrib jogdrib skipdrib")) {
    const one = id === "freeze",
      run = has("backpedal burst"),
      high = has("freeze skipdrib kneedrib");
    yaw = run || one ? 1.07 : 0.66;
    const drive = id === "burst",
      z = run ? (drive ? 1 : -1) * (108 * t - 54) : 0;
    hip = [0, (run ? 84 : 94) + abs(c) * (id === "skipdrib" ? 8 : 0), z];
    pitch = drive ? 0.39 : run ? 0.17 : 0.08;
    for (const p of limbs) {
      const v = one ? (p === l ? min(1, 3 * u) : 0) : max(0, p.s * (run ? sin(2 * a) : q));
      p.foot = [
        p.s * 12,
        8 + (id === "skipdrib" ? 8 * abs(c) : 0) + v * (high ? 44 : run ? 23 : 20),
        z + (run ? (drive ? 1 : -1) * p.s * 26 * cos(a * 2) : v * (high ? 32 : -14)),
      ];
      reach(p, add(top(), [p.s * 8, -28 + 30 * v, 29 + 9 * v]));
    }
    if (!run && !one) dribble(r, -49, 23, 95, q);
  } else if (id === "ballhinge") {
    pitch = 1.12 * u;
    hip = [0, 96 - 10 * u, -16 * u];
    yaw = 1.1;
    l.foot = [11, 10 + 62 * u, -92 * u];
    r.foot = [-7, 8, 0];
    const b = add(top(), [0, -17 + 2 * u, 40]);
    hold(b);
    balls.push(b);
    shift = 9;
  } else if (
    has(
      "pullapart diagonal bandfront bandlat banddiag extrot introt bandrow widerow banddown bandhinge bandwalk pallof splitpallof highpallof wallslide",
    )
  ) {
    const pull = has("pullapart diagonal");
    if (pull) {
      yaw = 0.32;
      for (const p of limbs) {
        const ang = 0.08 + 1.19 * u;
        reach(p, [
          p.s * (20 + 58 * sin(ang) * (id === "diagonal" ? 0.83 : 1)),
          144 + (id === "diagonal" ? p.s * 31 * u : 0),
          59 * cos(ang),
        ]);
      }
      elastic(r.wrist, l.wrist);
    } else if (id === "bandwalk") {
      stance(19, 20);
      yaw = 0.12;
      const step = (p, dt) => {
        const g = pulse(0 + dt, 0.3 + dt, 1 - dt);
        p.foot[0] += 34 * g;
        p.foot[1] += 6 * abs(sin(PI * g));
      };
      step(l, 0);
      step(r, 0.18);
      hip[0] += 34 * u;
      for (const p of limbs) reach(p, add(top(), [p.s * 7, -7, 29]));
    } else if (has("bandfront bandlat banddiag bandhinge")) {
      const hinge = id === "bandhinge";
      if (hinge) {
        pitch = 1.05 * u;
        hip = [0, 96 - 14 * u, -16 * u];
        yaw = 1.14;
      }
      for (const p of limbs) {
        if (id === "banddiag" && p === l) continue;
        const ang = 1.49 * u;
        const offset = hinge
          ? [p.s * 8, -60, 0]
          : id === "banddiag"
            ? [22 - 67 * u, -53 + 57 * u, 31]
            : [
                p.s * (id === "bandlat" ? 57 * sin(ang) : 4),
                -59 * cos(ang),
                id === "bandlat" ? 11 : 59 * sin(ang),
              ];
        reach(p, add(top(), offset));
        elastic(p.wrist, id === "banddiag" ? [15, 1, 7] : [p.s * 17, 1, 6]);
      }
    } else if (id === "wallslide") {
      volume([0, 110, -17], 120, 220, 2);
      yaw = 0.34;
      span = 259;
      center = 114;
      for (const p of limbs) {
        const th = 1.3 * u;
        p.elbow = [p.s * (20 + 30 * cos(th)), 148 + 30 * sin(th), -5];
        p.wrist = add(p.elbow, [0, 30, 0]);
      }
    } else if (has("extrot introt")) {
      const ext = id === "extrot",
        angle = -0.91 + 1.69 * (ext ? u : 1 - u);
      r.elbow = [-23, 118, 0];
      reach(r, [-23 - 30 * sin(angle), 118, 30 * cos(angle)]);
      yaw = 0.13;
      elastic(r.wrist, [ext ? 110 : -110, 118, 15]);
    } else if (has("bandrow widerow banddown")) {
      yaw = 0.88;
      for (const p of limbs) {
        const wide = id === "widerow",
          high = id === "banddown";
        const ang = 0.8 + 2.35 * (1 - u);
        const w = high
          ? [p.s * 20, 148 - 59 * cos(ang - 0.31), 59 * sin(ang - 0.31)]
          : [p.s * (wide ? 32 : 20), (wide ? 146 : 128) + 10 * (1 - u), 57 - 36 * u];
        reach(p, w);
        p.guide = wide ? [p.s, 0, -1] : [p.s * 0.18, -0.45, -1];
        elastic(w, [p.s * 7, high ? 219 : wide ? 145 : 130, 123]);
      }
    } else {
      if (id === "splitpallof") {
        l.foot = [16, 8, 31];
        r.foot = [-16, 8, -31];
        hip[1] = 81;
      }
      const a = id === "highpallof" ? u : 0;
      const v = add(top(), [0, -14 + 65 * a, 25 + 32 * u - 29 * a]);
      if (id === "highpallof") {
        span = 255;
        center = 111;
      }
      hold(v, side, [0, 0, 0]);
      elastic([119, 132, 18], l.wrist);
    }
  } else if (
    has("scap proneI proneY proneT climber spider highplank plankrock bird birdtuck hydrant groin renegade")
  ) {
    ground = true;
    span = 188;
    center = 55;
    yaw = 1.21;
    const crawl = has("bird birdtuck hydrant groin"),
      flat = has("proneI proneY proneT"),
      fore = has("spider plankrock");
    const row = id === "renegade",
      lift = pulse(0.45, 0.71, 0.96);
    const h = flat
      ? 15
      : crawl
        ? 63
        : fore
          ? 33
          : row
            ? 73 - 37 * pulse(0, 0.22, 0.48)
            : id === "scap"
              ? 62 - 6 * u
              : 64;
    const shiftRock = id === "plankrock" ? 10 * q : 0;
    shoulder = [0, h, 51 + shiftRock];
    hip = [
      0,
      crawl ? 50 : flat ? 13 : h - (h - 12) * 0.36,
      shoulder[2] - sqrt(53 ** 2 - (crawl ? 13 : flat ? 2 : (h - 12) * 0.36) ** 2),
    ];
    face = norm(sub(shoulder, hip));
    if (flat) {
      yaw = 0.93;
      span = 210;
      center = 35;
      shift = 7;
      face = [0, -0.08, 0.997];
    }
    for (const p of limbs) {
      const s = p.s;
      const xf = row ? 25 : 12;
      const sole = flat ? 10 : 19;
      p.foot = [s * xf, sole, hip[2] - sqrt(88 ** 2 - (hip[1] - sole) ** 2)];
      p.heel = flat ? -1.35 : 1.42;
      p.knee = mix([s * 9, hip[1], hip[2]], p.foot, 0.5);
      reach(p, [s * 22, 4, 51]);
      p.grip = ahead;
      if (fore) {
        p.elbow = [s * 20, 5, 51];
        p.wrist = [s * 17, 4, 81];
      }
      if (crawl) {
        p.knee = [s * 11, 6, hip[2]];
        p.foot = [s * 12, 10, hip[2] - 43];
        p.heel = -1.35;
        if (p === l) {
          if (id === "groin") {
            hip[2] -= 21 * u;
            hip[1] -= 6 * u;
            shoulder[2] -= 21 * u;
            shoulder[1] -= 6 * u;
            p.foot = [89, 8, -4];
            p.knee = mix([10, hip[1], hip[2]], p.foot, 0.5);
            p.heel = 0;
            yaw = 0.55;
          } else if (id === "hydrant") {
            p.knee = [11 + 44 * sin(u), 50 - 44 * cos(u), hip[2]];
            p.foot = add(p.knee, [0, 3, -43]);
            yaw = 0.55;
          } else {
            const tuck = id === "birdtuck",
              k = tuck ? 1 - u : u;
            const b = tuck ? u : 0;
            const theta = (k * PI) / 2 - b * 0.75;
            p.knee = [10, 50 - 44 * cos(theta), hip[2] - 44 * sin(theta)];
            p.foot = add(p.knee, [0, 4, -44]);
            p.heel = -1.35;
            const hand = [-20, 4 + 58 * k + 14 * b, 51 + 59 * k - 28 * b];
            r.wrist = hand;
            r.grip = k > 0.5 ? ahead : null;
            if (tuck) {
              r.guide = [0.5, -0.5, -1];
              r.wrist = mix(hand, [-12, 18, 53], b);
            }
          }
        }
      }
      if (flat) {
        const theta = id === "proneY" ? 0.74 : id === "proneT" ? 1.57 : 0.06;
        reach(p, [s * (20 + 58 * sin(theta)), 5 + 12 * u, 51 + 58 * cos(theta)]);
        p.grip = [s * sin(theta), 0, cos(theta)];
      }
      if (id === "climber" || id === "spider") {
        const v = id === "climber" ? max(0, q * s) : p === r ? u : 0;
        // Sweep on a sphere around the hip rather than lerping through the thigh.
        // The support foot stays planted; the driving knee swings outward for clearance.
        const drop = (hip[1] - sole) / 2;
        const dy = drop + v * (fore ? 5 : 12) + sin(PI * v) * (fore ? 4 : 8);
        const radius = sqrt(44 * 44 - dy * dy);
        const sweep = 0.035 + (fore ? 2.4 : 3.03) * v;
        p.knee = [s * (9 + radius * sin(sweep)), hip[1] - dy, hip[2] - radius * cos(sweep)];
        const rise = sole - p.knee[1] + v * 4;
        p.foot = add(p.knee, [s * 1.5, rise, -sqrt(44 * 44 - rise * rise - 2.25)]);
      }
      if (row) {
        p.load = ahead;
        p.grip = null;
        p.guide = [s * 0.55, 0, -1];
        p.wrist = [s * 24, 12 + (s < 0 ? 38 * lift : 0), 51 - (s < 0 ? 23 * lift : 0)];
      }
    }
  } else if (has("vhold twistball weaveball rollcalf rollham")) {
    const roll = has("rollcalf rollham"),
      ham = id === "rollham",
      weave = id === "weaveball";
    hip = [0, roll ? 23 : 13, roll ? 23 * q : 0];
    pitch = roll ? -0.55 : -0.46;
    yaw = roll ? 1.19 : 0.74;
    span = 166;
    center = 43;
    for (const p of limbs) {
      p.foot = [
        p.s * 15,
        roll ? 20 + (ham ? 0 : 4) : weave ? 21 + 18 * p.s * q : 25,
        hip[2] + (roll ? 86 : 62),
      ];
      p.heel = -1.22;
      if (roll && p === l) {
        p.foot = [28, 8, hip[2] + 47];
        p.heel = 0;
      }
      p.knee = bend(add(hip, [p.s * 9, 0, 0]), p.foot, up, 44.6);
    }
    if (roll) {
      for (const p of limbs) {
        p.wrist = [p.s * 23, 4, -33 + 23 * q];
        p.grip = ahead;
      }
      const z = ham ? 28 : 68;
      lines.push([[-32, 8, z], [-1, 8, z], 8]);
    } else {
      const b = weave
        ? [42 * c, 29 - 6 * sin(2 * a), 34]
        : id === "vhold"
          ? [0, 68 + 1.5 * q, 24]
          : [41 * q, 69 - 42 * abs(q), 21 - 22 * q * q];
      balls.push(b);
      hold(b);
    }
  } else if (has("hipcircle rock quadwalk dorsi heel wallsit wide narrow stagger")) {
    if (id === "hipcircle" || id === "quadwalk") {
      const quad = id === "quadwalk";
      yaw = quad ? 1.26 : 0.59;
      r.foot = [-8, 8, 0];
      if (quad) {
        const v = clamp(u * 2),
          a = 2.31 * v;
        l.knee = [12, 52, 0];
        l.foot = [13, 52 - 44 * cos(a), -44 * sin(a)];
        l.heel = -1.32 * v;
        l.wrist = mix([32, 91, 14], [17, 89, -27], v);
        r.wrist = [-58, 139, 32];
        yaw = -1.1;
        lines.push([[-61, 0, 32], [-61, 139, 32], 2.3]);
      } else {
        for (const p of limbs) p.wrist = [p.s * 13, 132, 28];
        l.knee = add([9, 96, 0], scale(norm([1 + 25 * u, -44 + 25 * u, 21 * q]), 44));
        l.foot = add(l.knee, [0, -43, 0]);
      }
    } else if (id === "rock") {
      hip = [0, 49, -15 - 21 * u];
      l.knee = [12, 6, -24];
      l.foot = [14, 12, -67];
      l.heel = -1.31;
      r.foot = [-14, 8, 34];
      r.heel = -0.95 * u;
      pitch = 0.65 * u;
      yaw = 1.1;
      span = 172;
      center = 68;
    } else if (id === "wallsit" || id === "dorsi") {
      const sit = id === "wallsit";
      hip = [0, sit ? 59 : 92, 0];
      volume([0, 96, -14], 108, 192, 3);
      yaw = 1.03;
      for (const p of limbs) {
        p.foot = [p.s * 17, 8, sit ? 46 : 28];
        p.heel = sit ? 0 : -0.56 * u;
        p.wrist = add(top(), [p.s * 10, -14, 48]);
      }
    } else if (id === "heel") {
      hip[1] += 22 - 6 * u;
      volume([0, 10, 23], 80, 20, 31);
      yaw = 1.2;
      span = 238;
      center = 106;
      for (const p of limbs) {
        p.foot = [p.s * 12, 28 - 6 * u, 0];
        p.heel = -0.4 * u;
        p.wrist = [p.s * 23, 145, 49];
      }
      lines.push([[-42, 142, 49], [42, 142, 49], 2.5]);
    } else {
      stance(28 * u, id === "wide" ? 34 : id === "narrow" ? 7 : 17);
      hip[1] -= id === "wide" ? 4 : id === "stagger" ? 2 : 0;
      if (id === "stagger") {
        r.foot[2] = 16;
        l.foot[2] = -16;
      }
      for (const p of limbs) p.wrist = add(top(), [p.s * 3, -11, 29]);
    }
  } else if (has("slam sideslam chop swingchop")) {
    const isThrow = id.endsWith("slam"),
      lateral = has("sideslam chop");
    const ang = isThrow ? pulse(0, 0.39, 0.63) : 1 - u;
    const hinge = isThrow ? pulse(0.41, 0.75, 1) : u;
    hip = [0, 93 - hinge * 33, -hinge * 20];
    pitch = hinge * 0.92;
    med = true;
    span = 277;
    center = 119;
    yaw = lateral ? 0.46 : 1.08;
    shift = 14;
    for (const p of limbs) p.foot[0] = p.s * 30;
    const b = [
      lateral ? -23 * ang + 42 * hinge : 0,
      118 + 91 * ang - (isThrow ? 106 : id === "chop" ? 28 : 74) * hinge,
      39 - 13 * ang + 21 * hinge,
    ];
    hold(b);
    if (isThrow && t > 0.53 && t < 0.73) b[1] = max(12, b[1] - 50 * jump((t - 0.53) / 0.2));
    balls.push(b);
  } else if (has("boxjump splitjump tuckjump dstep")) {
    const step = id === "dstep",
      box = id === "boxjump",
      split = id === "splitjump";
    const load = pulse(0, 0.17, 0.32) + pulse(0.62, 0.72, 0.84);
    const air = jump((t - 0.31) / 0.34);
    const elevated = step ? u : box ? ramp(0.32, 0.62) : 0;
    const z = box ? 58 * elevated - 24 : step ? 44 * u : 0;
    hip = [0, split ? 87 : 94, 0];
    hip[1] += 25 * elevated + 34 * air * (step ? 0 : 1) - load * (step ? 0 : 28);
    hip[2] = z - (step ? 0 : 16 * load);
    pitch = step ? 0.2 * (1 - u) : 0.43 * load;
    yaw = 1.13;
    span = box ? 304 : 268;
    center = span / 2 - 19;
    shift = box || step ? 22 : 0;
    if (step || box) volume([0, 12.5, step ? 51 : 42], 95, 25, 42);
    for (const p of limbs) {
      if (step) {
        p.foot = p === r ? [-14, 33, 44] : [14, 8 + 68 * u, 76 * u];
        p.load = ahead;
        reach(p, add(top(), [p.s * 14, -58, 5]));
      } else {
        p.foot = [
          p.s * 14,
          8 + 34 * air + (box ? 25 * ramp(0.32, 0.53) : id === "tuckjump" ? 37 * air : 0),
          z + (split ? p.s * 31 * (1 - 2 * ramp(0.32, 0.63)) : id === "tuckjump" ? 21 * air : 0),
        ];
        if (split) {
          p.heel = clamp(-p.foot[2] / 31) * 0.85;
          p.foot[1] += 10 * p.heel;
        }
        const th = -0.88 * load + 2.35 * air + 0.29;
        reach(p, add(top(), [p.s * 6, -58 * cos(th), 58 * sin(th)]));
      }
    }
  } else if (id === "incline") {
    hip = [0, 50, 0];
    shoulder = [0, 76, -46];
    face = norm(sub(shoulder, hip));
    yaw = -1.11;
    span = 184;
    center = 72;
    volume([0, 36, 10], 37, 6, 37);
    lines.push([[0, 35, -4], [0, 79, -80], 14, 0.26]);
    for (const s of [-1, 1]) {
      lines.push([[s * 12, 0, 10], [s * 12, 35, 10], 2.4]);
      lines.push([[s * 12, 0, -58], [s * 12, 66, -58], 2.4]);
    }
    for (const p of limbs) {
      p.foot = [p.s * 24, 8, 37];
      p.knee = bend(add(hip, [p.s * 9, 0, 0]), p.foot, up, 44.6);
      p.load = side;
      p.guide = [p.s, -0.5, 0.46];
      reach(p, [p.s * (39 - u * 16), 101 + 35 * u, -23 - u * 19]);
    }
  } else throw Error("No choreography for " + id);
  const shoulderPos = top(),
    axis = norm(sub(shoulderPos, hip));
  for (const p of limbs) {
    const s = p.s,
      shoulderP = p.shoulderP ?? add(shoulderPos, scale(across, 20 * s)),
      pelvis = p.pelvis ?? add(hip, shot ? scale(across, s * 9) : [s * 9, 0, 0]);
    Object.assign(p, { shoulderP, pelvis });
    p.foot[1] = max(p.foot[1], 7.55 * abs(cos(p.heel)) + max(-6 * sin(p.heel), 18 * sin(p.heel)));
    const kneeGuide = shot ? [sin(p.yaw) + s * 0.12, 0, cos(p.yaw)] : [s * 0.11, 0, 1];
    p.knee ??= bend(pelvis, p.foot, p.kneeGuide ?? kneeGuide, 44.6);
    p.wrist ??= add(shoulderP, [s * 11, -50, 20]);
    const d = sub(p.wrist, shoulderP);
    // Ease into full extension. A hard clamp makes the elbow snap straight
    // because its offset is the square root of the remaining reach.
    if (p.elbow == null && !shot && (scene || Object.hasOwn(fundamentalDurations, id))) {
      const distance = Math.hypot(...d);
      if (distance > 55) p.wrist = add(shoulderP, scale(norm(d), 55 + 7 * Math.tanh((distance - 55) / 7)));
      const forward = [-across[2], 0, across[0]];
      const reach = d[0] * forward[0] + d[2] * forward[2];
      p.guide = add(scale(across, s * 4), add(scale(up, -reach), scale(forward, d[1])));
    } else if (id === formShotId && Math.hypot(...d) > 59) {
      p.wrist = add(shoulderP, scale(norm(d), 59 + 3 * Math.tanh((Math.hypot(...d) - 59) / 3)));
    } else if (Math.hypot(...d) > 62) p.wrist = add(shoulderP, scale(norm(d), 62));
    p.elbow ??= bend(shoulderP, p.wrist, p.guide ?? [s * 0.47, -0.9, -0.54], 31);
  }
  if (id === "bandwalk") {
    const knees = limbs.map((p) => mix(p.knee, p.pelvis, 0.2));
    for (const z of [-8, 8]) lines.push([add(knees[0], [-2, 0, z]), add(knees[1], [2, 0, z]), 1.9]);
  }
  if (has("extrot introt bandrow widerow banddown pallof splitpallof highpallof")) {
    for (const [, b] of [...lines]) lines.push([[b[0], 0, b[2]], add(b, [0, 6, 0]), 2.5]);
  }

  return {
    hip,
    shoulder: shoulderPos,
    ...(id === "teachingRun" ? { headAcross: side } : {}),
    face: face ?? norm(add(axis, [0, 0, -0.38 * pitch])),
    across,
    limbs,
    balls,
    med,
    props,
    lines,
    yaw,
    span,
    center,
    shift,
    ...(scene && {
      partners: scene.partners.map((partner) => solvePartner(partner, bend)),
      defending: scene.defending,
      framingPoints: scene.framingPoints,
      gym: hoop,
    }),
    ...(shot && {
      cameraPitch: shot.cameraPitch,
      ballSpin: shot.ballSpin,
      framingPoints: shot.framingPoints,
      gym: shot.gym,
    }),
  };
}

function solvePartner(target, bend) {
  const { hip, across, pitch } = target;
  const forward = [-across[2], 0, across[0]];
  const shoulder = add(add(hip, [0, 53 * cos(pitch), 0]), scale(forward, 53 * sin(pitch)));
  const limbs = [-1, 1].map((s, index) => {
    const foot = target.feet[index];
    const pelvis = add(hip, scale(across, s * 9));
    const shoulderP = add(shoulder, scale(across, s * 20));
    const delta = sub(target.wrists[index], shoulderP);
    const wrist = add(shoulderP, scale(delta, Math.min(1, 61 / Math.hypot(...delta))));
    return {
      s, foot, pelvis, shoulderP, wrist,
      knee: bend(pelvis, foot, forward, 44.6),
      elbow: bend(shoulderP, wrist, target.elbowGuides[index], 31),
      grip: target.grips[index], palmNormal: target.palmNormals[index], yaw: target.footYaws[index],
    };
  });
  return { hip, across, shoulder, limbs, face: [0, 1, 0], balls: [], defending: target.defending };
}

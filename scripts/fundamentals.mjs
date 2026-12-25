import { runTargets, strideTime } from "./running.mjs";
import { bounceHeight, dribbleArm } from "./dribble-motion.mjs";
export const fundamentalDurations = {
  teachingRun: strideTime * 5,
  teachingLowDribble: 3.65,
  teachingCrossover: 3.3,
  teachingWallPass: 3,
  teachingDribblePass: 3.8,
  teachingSlide: 2.55,
  teachingCloseout: 3.35,
};

const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
const clamp = (n) => Math.min(1, Math.max(0, n));
const phase = (time, start, end) => clamp((time - start) / (end - start));
const ease = (t) => t ** 3 * (10 - 15 * t + 6 * t * t);
const ramp = (time, start, end) => ease(phase(time, start, end));
const ankle = (x, z) => [x, 8, z];

function base() {
  return {
    hip: [0, 88, -7],
    pitch: 0.15,
    feet: [ankle(-17, 5), ankle(17, -7)],
    footYaws: [0.13, 0.22],
    wrists: [[-24, 91, 15], [24, 91, 15]],
    grips: [[0, -0.95, 0.31], [0, -0.95, 0.31]],
    palmNormals: [[0.98, 0, 0.18], [-0.98, 0, 0.18]],
    elbowGuides: [[-0.65, -0.55, -0.52], [0.65, -0.55, -0.52]],
    props: [],
  };
}

function step(time, start, end, from, to, height = 10) {
  const t = phase(time, start, end);
  const point = blend(from, to, ease(t));
  point[1] += height * Math.sin(Math.PI * t) ** 2;
  return point;
}

function dribbleTargets(time, cross) {
  const p = base();
  const first = cross ? 0.26 : 0.40;
  const period = cross ? 0.68 : 0.70;
  const count = 4;
  const run = Math.min(count - 1e-8, Math.max(0, (time - first) / period));
  const rep = Math.floor(run);
  const t = run - rep;
  const startSide = cross ? (rep % 2 === 0 ? -1 : 1) : 1;
  const endSide = cross ? -startSide : startSide;
  const handX = cross ? 46 : 33;
  const high = cross ? 70 : mix(54, 74, ramp(time, 1.62, 2.0));
  // The ball travels diagonally through the bounce, slowing at the catch.
  const crossing = cross ? t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) : 0;
  const transfer = cross ? (2 * crossing - 1) * endSide : 1;
  const y = bounceHeight(t, high);
  p.ball = [transfer * handX, y, cross ? 40 + 14 * Math.sin(Math.PI * t) ** 2 : 35];
  // Sample successive links at different phases of the same bounce.
  // The hips lead the change of direction and the chest follows through it.
  const cycle = (delay) => Math.PI * ((time - first - delay) / period);
  const active = ramp(time, 0, first) * (1 - ramp(time, first + count * period, first + count * period + 0.55));
  const sway = (delay) => active * (cross ? -Math.cos(cycle(delay)) : Math.cos(2 * cycle(delay)));
  const load = active * Math.sin(cycle(-0.09)) ** 2;
  const weight = sway(-0.08);
  const lean = cross ? sway(0.03) : 0.6 + 0.4 * sway(0.03);
  const turn = (cross ? 0.29 : 0.15) * sway(0.10);
  const roll = (cross ? 0.19 : 0.10) * lean;
  p.hip = [cross ? 17 * weight : 5 + 4 * weight, (cross ? 75 : 80) - 8 * load, -9 - 4 * load];
  p.pitch = (cross ? 0.29 : 0.22) + 0.13 * load;
  p.across = [Math.cos(turn) * Math.cos(roll), -Math.sin(roll), -Math.sin(turn) * Math.cos(roll)];
  const lateral = lean * (cross ? 10 : 6);
  const depth = 53 * Math.sin(p.pitch);
  p.shoulder = [p.hip[0] + lateral, p.hip[1] + Math.sqrt(53 ** 2 - lateral ** 2 - depth ** 2), p.hip[2] + depth];
  p.face = [0, 1, 0.10];
  p.pelvis = [-1, 1].map(s => [p.hip[0] + s * 9, p.hip[1] - s * weight * 1.5, p.hip[2] - s * 2 * weight]);
  p.feet = [ankle(-28, 4), ankle(27, -4)];
  for (const [i, s] of [-1, 1].entries()) {
    const push = s === startSide ? 1 - ramp(t, 0.11, 0.39) : 0;
    const receive = s === endSide ? ramp(t, 0.61, 0.90) : 0;
    const touch = Math.max(push, receive);
    const press = ramp(t, 0.05, 0.24) - ramp(t, 0.32, 0.62);
    const arm = dribbleArm(p.ball, p.hip, s, touch, press);
    // Carry the free hand forward in protection as the opposite shoulder drops.
    const guard = [p.shoulder[0] + s * 32, p.shoulder[1] - 26 - s * lean * 6, p.shoulder[2] + 24 - s * turn * 23];
    p.wrists[i] = blend(arm.wrist, guard, (1 - touch) * (cross ? 0.65 : 0.48));
    // Let the free hand turn inward as it rises, then meet the ball from the side.
    const protect = cross ? (1 - touch) * (1 - ramp(t, 0.21, 0.5) * ramp(1 - t, 0.21, 0.5)) : 0;
    p.grips[i] = blend(arm.grip, [-s * 0.32, 0.38, 0.87], protect);
    p.palmNormals[i] = blend(arm.palmNormal, [-s * 0.87, -0.44, 0.2], protect);
    p.elbowGuides[i] = arm.elbow;
  }
  return p;
}

function passTargets(time, onDribble) {
  const p = base();
  const offset = onDribble ? 0.92 : 0;
  const clock = time - offset;
  const push = ramp(clock, 0.40, 0.80);
  const recover = ramp(clock, 1.07, 1.93);
  const advance = 24 * (push - 0.32 * recover);
  const pocket = [0, 114, 37];
  const send = [0, 117, 74];
  const impact = [0, 113, 184];
  const returning = [0, 106, 65];
  p.feet[1] = step(clock, 0.30, 0.69, ankle(17, -7), ankle(17, 27));
  p.hip = [0, 87 - 5 * push + 4 * recover, -7 + advance];
  p.pitch = 0.14 + 0.10 * push - 0.06 * recover;
  p.ball = clock < 0.80 ? blend(pocket, send, push)
    : clock < 1.00 ? blend(send, impact, phase(clock, 0.80, 1.00))
    : clock < 1.34 ? blend(impact, returning, phase(clock, 1.00, 1.34))
    : blend(returning, [0, 108, 50], ramp(clock, 1.34, 1.60));
  const gather = ramp(clock, 1.05, 1.34);
  const wristBall = clock < 0.80 ? p.ball : blend(send, returning, gather);
  for (const [i, s] of [-1, 1].entries()) {
    const passWrist = [wristBall[0] + s * mix(10, 8, push), wristBall[1] - 3, wristBall[2] - 10];
    p.wrists[i] = blend(passWrist, [p.ball[0] + s * 10, p.ball[1] - 3, p.ball[2] - 9], ramp(clock, 1.34, 1.57));
    p.grips[i] = [s * -0.18, -0.10 - 0.27 * (push - gather), 1];
    p.palmNormals[i] = [s * -0.84, 0, 0.54];
  }
  if (onDribble && clock < 0) {
    const t = phase(time, 0.08, 0.66);
    const pickup = ramp(time, 0.66, offset);
    const dribble = [-36, bounceHeight(t, 82), 39];
    p.ball = blend(dribble, pocket, pickup);
    const contact = 1 - ramp(t, 0.10, 0.39) + ramp(t, 0.61, 0.91);
    const arm = dribbleArm(dribble, p.hip, -1, contact, ramp(t, 0.04, 0.24) - ramp(t, 0.28, 0.56));
    p.wrists[0] = blend(arm.wrist, [-10, 111, 28], pickup);
    p.grips[0] = blend(arm.grip, p.grips[0], pickup);
    p.palmNormals[0] = blend(arm.palmNormal, p.palmNormals[0], pickup);
    p.elbowGuides[0] = blend(arm.elbow, p.elbowGuides[0], pickup);
    p.wrists[1] = blend([23, 97, 24], [10, 111, 28], pickup);
    p.hip[1] -= 12 * (1 - pickup);
    p.feet[0] = step(time, 0.14, 0.47, ankle(-17, 5), ankle(-22, 23));
  } else if (onDribble) {
    p.feet[0] = ankle(-22, 23);
  }
  p.props.push({ o: [0, 102, 196], w: 185, h: 204, d: 3 });
  p.lines = [[[-19, 113, 193], [19, 113, 193], 1.25], [[0, 94, 193], [0, 132, 193], 1.25]];
  return p;
}

function defenseTargets(time, closeout) {
  const p = base();
  if (closeout) {
    const steps = [
      [0, 0.19, 0.51, 55], [1, 0.50, 0.82, 103], [0, 0.81, 1.08, 143],
      [1, 1.07, 1.29, 167], [0, 1.28, 1.49, 181],
    ];
    for (const [i, start, end, z] of steps) {
      p.feet[i] = step(time, start, end, p.feet[i], ankle(i === 0 ? -22 : 23, z), 9);
    }
    const progress = ramp(time, 0.15, 1.59);
    p.hip = [3 * Math.sin(progress * Math.PI * 3), 85 - 8 * ramp(time, 0.90, 1.53), -12 + 177 * progress];
    p.pitch = 0.24 + 0.15 * Math.sin(progress * Math.PI) - 0.11 * progress;
    const contest = ramp(time, 0.92, 1.57) - 0.54 * ramp(time, 1.99, 2.70);
    p.wrists = [[-29, p.hip[1] + 25 + 73 * contest, p.hip[2] + 19],
      [30, p.hip[1] + 24, p.hip[2] + 20]];
    p.props.push({ o: [0, 5, 222], w: 15, h: 10, d: 15 });
    return p;
  }
  const shifts = [[-61, 0.18, 0.57], [-119, 0.54, 0.96], [-60, 1.00, 1.42], [0, 1.41, 1.85], [56, 1.85, 2.29]];
  let x = 0;
  let previous = 0;
  p.feet = [ankle(-26, 3), ankle(26, -3)];
  for (const [target, start, end] of shifts) {
    const lead = target < previous ? 0 : 1;
    const follow = 1 - lead;
    p.feet[lead] = step(time, start, start + 0.23, p.feet[lead], ankle(target + (lead ? 26 : -26), lead ? -3 : 3), 5);
    p.feet[follow] = step(time, start + 0.15, end, p.feet[follow], ankle(target + (follow ? 26 : -26), follow ? -3 : 3), 5);
    x += (target - previous) * ramp(time, start, end);
    previous = target;
  }
  p.hip = [x, 75 + 1.6 * Math.sin(time * 10) * Math.sin(Math.PI * clamp(time / 3)) ** 2, -11];
  p.pitch = 0.26;
  const armSwing = 3.5 * Math.sin(time * 13.5);
  p.wrists = [[x - 60, 111 + armSwing, 14], [x + 60, 113 - armSwing, 12]];
  p.grips = [[-0.91, -0.19, 0.35], [0.91, -0.19, 0.35]];
  p.palmNormals = [[0, 0.10, 0.99], [0, 0.10, 0.99]];
  return p;
}

export function fundamentalTargets(id, normalizedTime) {
  const time = normalizedTime * fundamentalDurations[id];
  if (id === "teachingRun") return runTargets(time / strideTime);
  if (id === "teachingLowDribble" || id === "teachingCrossover") return dribbleTargets(time, id === "teachingCrossover");
  if (id === "teachingWallPass" || id === "teachingDribblePass") return passTargets(time, id === "teachingDribblePass");
  return defenseTargets(time, id === "teachingCloseout");
}

import { runTargets, strideTime } from "./running.mjs";
import { mocapDurations, mocapTargets } from "./mocap.mjs";
import { bounceHeight, dribbleArm } from "./dribble-motion.mjs";
import { CHAIN, idle, leanInto, uneven } from "./motion-feel.mjs";
export const fundamentalDurations = {
  ...mocapDurations,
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
  const first = cross ? 0.45 : 0.40;
  const period = cross ? 0.77 : 0.70;
  const count = cross ? 2 : 4;
  const run = Math.min(count - 1e-8, Math.max(0, (time - first) / period));
  const rep = Math.floor(run);
  const t = run - rep;
  const startSide = cross ? (rep === 0 ? -1 : 1) : 1;
  const endSide = cross ? -startSide : startSide;
  const handX = cross ? 39 : 33;
  // A control dribble is kept below the knee -- that is what makes it a
  // control dribble, and it is the whole point of the drill. The floor was
  // 54cm against a knee at roughly 42cm on this rig, so the ball never got
  // below waist height and the teaching value was lost. The rise to the
  // waist is authored on purpose (the catalogue calls it "low-to-waist-high"),
  // so only the bottom of the range moves.
  const high = cross ? 70 : mix(40, 74, ramp(time, 1.62, 2.0));
  const crossing = cross ? ramp(t, 0.11, 0.88) : 0;
  const transfer = cross ? (2 * crossing - 1) * endSide : 1;
  const y = bounceHeight(t, high);
  // A dribble is not a plumb line. Held at a fixed x and z the ball ran up
  // and down one vertical track -- measured over the drill its horizontal
  // range was 0.0cm on both axes, which is the single most mechanical thing
  // in the clip: a real ball is met slightly off centre each time and sent
  // back at an angle, so it works a small, wandering ellipse in front of
  // the hand. The two components are incommensurate, so the path never
  // closes on itself exactly.
  const wander = cross ? 0 : 2.9 * Math.sin(run * Math.PI * 2 + 0.7)
    + 1.2 * Math.sin(run * Math.PI * 2 / 0.41 + 1.9);
  const reach = cross ? 0 : 3.4 * Math.sin(t * Math.PI) - 1.1;
  p.ball = [transfer * handX + wander, y, (cross ? 56 : 35) + reach];
  const shift = cross ? mix(startSide, endSide, ramp(t, 0.06, 0.93)) : 0.45 + 0.16 * Math.sin(run * Math.PI * 2);
  // The hip no longer bobs in lockstep with the ball. Driving it straight
  // off the bounce phase put body and ball on exactly the same beat, which
  // is the clearest tell that both came from one clock.
  // The body has to work the dribble, not stand over it. At 4cm the hip
  // moved less across a whole dribble than it does breathing, so only the
  // arm and the ball were alive and the rest was a mannequin. A dribbler
  // drives DOWN through the push and rides back up as the ball returns,
  // so the fall is quicker than the recovery rather than a symmetric sine.
  const drive = Math.sin(t * Math.PI) ** 2;
  const bob = 9.5 * drive ** 0.7;
  const breathing = idle(time, 0.7);
  // Sit into the stance. Against a standing hip of 93cm the control
  // dribble was riding at 78cm -- 84% of standing, and more upright than
  // the crossover beside it at 74%, which is backwards: a protective
  // dribble is the lower of the two, not the higher. Both now sit where a
  // loaded athletic stance does, around 70% of standing, which is what
  // puts the knees over the toes and the hand down near the ball.
  p.hip = [
    shift * (cross ? 22 : 8) + breathing.sway,
    (cross ? 67 : 66) - bob + breathing.breath,
    -8 + breathing.drift,
  ];
  // Lean into the direction the hips are travelling, trailing them
  // slightly, instead of holding one fixed angle for the whole drill.
  const earlierShift = cross
    ? mix(startSide, endSide, ramp(Math.max(0, t - CHAIN.torso / period), 0.06, 0.93))
    : 0.45 + 0.16 * Math.sin(Math.max(0, run - CHAIN.torso / period) * Math.PI * 2);
  p.pitch = (cross ? 0.37 : 0.30) + 0.055 * bob / 4
    + leanInto(shift * (cross ? 22 : 8), earlierShift * (cross ? 22 : 8), 0.004);
  // Put weight through the feet. These were two constants, so the legs held
  // one shape for the whole drill however the hips moved above them. The
  // loaded foot settles and the trailing one lightens as the weight crosses.
  // Signed, so the weight actually crosses. Reusing the hip's `shift` here
  // did not work: on the straight dribble it never goes negative, so one
  // foot carried the load for the whole drill and the other never took it.
  const onto = cross ? mix(startSide, endSide, ramp(t, 0.06, 0.93)) : Math.sin(run * Math.PI * 2);
  // Scale the foot's response to how far the hips actually travel. A fixed
  // 1.4cm was invisible under a crossover whose hip swings 45cm: the body
  // rocked from one side to the other over two planted feet. The weighted
  // foot presses and rolls slightly onto its inside edge; the free one
  // lightens.
  const span = cross ? 6.2 : 1.4;
  p.feet = [-1, 1].map((s, i) => {
    const loaded = Math.max(0, s * onto);
    const free = 1 - loaded;
    const base = i === 0 ? ankle(-28, 4) : ankle(27, -4);
    return [
      base[0] + s * span * loaded - s * 0.4 * span * free,
      8 + (cross ? 3.4 : 1.9) * free * drive,
      base[2] - 1.6 * loaded * drive,
    ];
  });
  for (const [i, s] of [-1, 1].entries()) {
    const push = s === startSide ? 1 - ramp(t, 0.11, 0.39) : 0;
    const receive = s === endSide ? ramp(t, 0.61, 0.90) : 0;
    const touch = Math.max(push, receive);
    const press = ramp(t, 0.05, 0.24) - ramp(t, 0.32, 0.62);
    const arm = dribbleArm(p.ball, p.hip, s, touch, press);
    // The hand that never touches the ball is the off arm, and it guards.
    // It was being handed the same `press` as the dribbling hand, so it
    // pumped up and down on the bounce -- 29cm of vertical travel, both
    // arms working the ball at once. The off arm holds a shield: elbow out
    // and bent, forearm up across the body, palm turned outward at roughly
    // chest height, between a defender and the ball. It is the first thing
    // a coach puts on a beginner and it does not move with the dribble.
    const guarding = !cross && s !== startSide;
    if (guarding) {
      const steady = idle(time, 0.5);
      // Hang the guard off a LAGGED body, and let it breathe against the
      // drive. Pinned to the live hip by a fixed offset it travelled in
      // perfect lockstep with the torso, which on a contact sheet is
      // indistinguishable from frozen: the arm never moved RELATIVE to the
      // body it belongs to. A real guard arm trails the trunk it hangs off
      // and floats slightly as the body sinks under it.
      const trailed = Math.sin(Math.max(0, t - CHAIN.shoulder / period) * Math.PI) ** 2;
      const trail = 9.5 * trailed ** 0.7;
      const float = 2.4 * (drive - trailed);
      // In front, not out to the side. Held wide with a straight arm it
      // reads as a wave; the shield is the forearm coming up with the
      // elbow tucked near the ribs, hand about shoulder height and across
      // the body, so it sits between a defender and the ball.
      p.wrists[i] = [
        p.hip[0] + s * 21 + steady.sway + 1.7 * float,
        (cross ? 67 : 66) - trail + 52 + steady.breath + float,
        p.hip[2] + 22 + steady.drift - 1.3 * float,
      ];
      // Let the hand follow the forearm instead of posing. Turning the
      // palm hard outward aims it like a repulsor -- a deliberate gesture,
      // not a guard. The fingers now continue the line of the forearm and
      // the palm faces where that line leaves it.
      // The forearm rolls a little through the cycle. Three fixed numbers
      // held one angle for the whole drill, and a hand that never changes
      // angle is the thing the eye catches first.
      p.grips[i] = [s * (0.07 + 0.06 * float), 0.52 + 0.05 * float, 0.85];
      p.palmNormals[i] = [s * 0.30, -0.52, 0.80];
      // Elbow up and out, which is what turns the arm into a wall. Pointed
      // down it is just an arm held in the air.
      // The elbow rides out to the side and a little below the hand, so
      // the forearm comes UP off it. Guided upward instead, the arm solves
      // straight and sticks out sideways like a wing.
      p.elbowGuides[i] = [s * 0.86, -0.44, -0.26];
      p.fingerCurls = p.fingerCurls ?? [0, 0];
      // Loosely closed, not clenched. A hard fist looks braced for a
      // fight; a guard hand rests curled, ready to open for a pass.
      p.fingerCurls[i] = 1.35;
      continue;
    }
    p.wrists[i] = arm.wrist;
    p.grips[i] = arm.grip;
    p.palmNormals[i] = arm.palmNormal;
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
  // The back foot drives the pass. It was never assigned on the wall-pass
  // variant, so while the lead foot stepped 34cm the left one sat at its
  // default for the whole drill -- 0.0cm of travel, measured. A chest pass
  // is thrown off the back leg: the heel comes up as the push goes out and
  // the foot trails in, then settles as the player recovers.
  const drivingHeel = push - 0.55 * recover;
  p.feet[0] = [-17, 8 + 5.2 * drivingHeel, 5 + 7 * drivingHeel];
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
  // A slide that bobs and swings on clean sines reads as clockwork. Both
  // now carry a second, incommensurate component so no two cycles land on
  // the same beat, and the torso leans into the direction of travel rather
  // than holding one angle across the whole drill.
  const active = Math.sin(Math.PI * clamp(time / 3)) ** 2;
  const alive = idle(time, 0.5);
  p.hip = [
    x,
    75 + uneven(time, 0.63, 1.6) * active + alive.breath,
    -11 + alive.drift,
  ];
  let earlierX = 0;
  {
    let previousX = 0;
    for (const [target, start, end] of shifts) {
      earlierX += (target - previousX) * ramp(time - CHAIN.torso, start, end);
      previousX = target;
    }
  }
  p.pitch = 0.26 + leanInto(x, earlierX, 0.010);
  const armSwing = uneven(time, 0.47, 3.5);
  // Hands live low and wide in a stance, around hip height, palms turned
  // out and down to take away the dribble. They were pinned at 111-113cm
  // against a hip at 73cm -- up by the chest, where they deter nothing and
  // make the stance read as a shrug. The lead hand sits lower than the
  // trail hand, which is how a defender mirrors the ball.
  const leadLow = x < 0 ? 0 : 1;
  p.wrists = [
    [x - 64, 92 + armSwing - (leadLow === 0 ? 7 : 0), 20],
    [x + 64, 94 - armSwing - (leadLow === 1 ? 7 : 0), 18],
  ];
  p.grips = [[-0.86, -0.42, 0.29], [0.86, -0.42, 0.29]];
  p.palmNormals = [[0.12, -0.28, 0.95], [-0.12, -0.28, 0.95]];
  return p;
}

export function fundamentalTargets(id, normalizedTime) {
  if (Object.hasOwn(mocapDurations, id)) return mocapTargets(id, normalizedTime);
  const time = normalizedTime * fundamentalDurations[id];
  if (id === "teachingRun") return runTargets(time / strideTime);
  if (id === "teachingLowDribble" || id === "teachingCrossover") return dribbleTargets(time, id === "teachingCrossover");
  if (id === "teachingWallPass" || id === "teachingDribblePass") return passTargets(time, id === "teachingDribblePass");
  return defenseTargets(time, id === "teachingCloseout");
}

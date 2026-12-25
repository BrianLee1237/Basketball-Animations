import { bounceHeight, dribbleArm } from "./dribble-motion.mjs";
export const trainingCamera = { view: "rear", yaw: Math.PI, pitch: 0.23 };
export const shotId = "freeThrow";
export const duration = 3.6;
export const release = 1.16;
export const flight = 0.92;
export const rim = [0, 304.8, 419];

const releasePoint = [-16, 207, 48];
const gravity = 981;
const ballRadius = 11.8;
const initialUpSpeed = (rim[1] - releasePoint[1]) / flight + 0.5 * gravity * flight;
const floorTime =
  (initialUpSpeed + Math.sqrt(initialUpSpeed ** 2 + 2 * gravity * (releasePoint[1] - ballRadius))) / gravity;
const interpolate = (from, to, amount) => from.map((value, index) => value + (to[index] - value) * amount);
const limit = (value) => Math.max(0, Math.min(1, value));
const transition = (time, start, end) => {
  const phase = limit((time - start) / (end - start));
  return phase ** 3 * (10 + phase * (-15 + phase * 6));
};

const launchVelocity = [
  (rim[0] - releasePoint[0]) / flight,
  initialUpSpeed,
  (rim[2] - releasePoint[2]) / flight,
];
const still = [0, 0, 0];
const launchAcceleration = [0, -gravity, 0];
const pocketTime = 0.58;
const pocketPoint = [-14, 107, 25];
const setTime = 1.035;
const setPoint = [-17, 174, 39];
const setVelocity = [0, 240, 105];
const setAcceleration = [0, 350, 850];

function motionSegment(time, start, end, from, to, initialVelocity = still,
  finalVelocity = still, initialAcceleration = still, finalAcceleration = still) {
  const seconds = end - start;
  const t = limit((time - start) / seconds);
  const u = 1 - t;
  const position = t ** 3 * (10 + t * (-15 + 6 * t));
  const startSlope = t * u ** 3 * (1 + 3 * t);
  const endSlope = -(t ** 3) * u * (1 + 3 * u);
  return interpolate(from, to, position).map((value, index) =>
    value + seconds * (startSlope * initialVelocity[index] + endSlope * finalVelocity[index]) +
    0.5 * seconds ** 2 * (t ** 2 * u ** 3 * initialAcceleration[index] + t ** 3 * u ** 2 * finalAcceleration[index]),
  );
}

export function ballAt(time) {
  if (time < pocketTime) return motionSegment(time, 0.08, pocketTime, [-13, 122, 33], pocketPoint);
  if (time < setTime) {
    return motionSegment(time, pocketTime, setTime, pocketPoint, setPoint,
      still, setVelocity, still, setAcceleration);
  }
  if (time < release) {
    return motionSegment(time, setTime, release, setPoint, releasePoint,
      setVelocity, launchVelocity, setAcceleration, launchAcceleration);
  }
  return flightBall(time - release, releasePoint, launchVelocity, floorTime);
}

function flightBall(elapsed, origin, velocity, floorContact) {
  const airborne = Math.min(elapsed, floorContact);
  const point = origin.map((value, axis) => value + velocity[axis] * airborne);
  point[1] -= 0.5 * gravity * airborne ** 2;
  if (elapsed <= floorContact) return point;

  const rebound = elapsed - floorContact;
  const bounceUpSpeed = 0.47 * (gravity * floorContact - velocity[1]);
  const bounceTime = Math.min(rebound, 2 * bounceUpSpeed / gravity);
  point[1] = ballRadius + bounceUpSpeed * bounceTime - 0.5 * gravity * bounceTime ** 2;
  point[2] += 52 * rebound;
  return point;
}

export const hoop = [];
const radius = 23.85;
const rimPoint = (angle, scale = 1, drop = 0) => [
  radius * scale * Math.cos(angle),
  rim[1] - drop,
  rim[2] + radius * scale * Math.sin(angle),
];

for (let index = 0; index < 24; index++) {
  const angle = index * Math.PI / 12;
  hoop.push(["tube", rimPoint(angle), rimPoint(angle + Math.PI / 12), 0.95, 19]);
}
for (let index = 0; index < 12; index++) {
  const angle = index * Math.PI / 6;
  hoop.push(["tube", rimPoint(angle), rimPoint(angle + Math.PI / 12, 0.57, 38), 0.23, 9]);
  hoop.push(["tube", rimPoint(angle), rimPoint(angle - Math.PI / 12, 0.57, 38), 0.23, 9]);
}
const boardZ = rim[2] + 38.1;
hoop.push(["box", [0, 350, boardZ], 183, 107, 4, 9]);
for (const x of [-29.5, 29.5]) {
  hoop.push(["tube", [x, 305, boardZ - 2.2], [x, 351, boardZ - 2.2], 1.2, 17]);
}
for (const y of [305, 351]) {
  hoop.push(["tube", [-29.5, y, boardZ - 2.2], [29.5, y, boardZ - 2.2], 1.2, 17]);
}
hoop.push(["tube", [0, 303, rim[2] + radius], [0, 303, boardZ], 2, 17]);
export const trainingCourt = {
  freeThrowZ: 21,
  baselineZ: boardZ + 121.92,
  laneHalfWidth: 243.84,
  circleRadius: 182.88,
  sidelineX: 762,
  threePointRadius: 723.9,
  cornerThreeX: 670.56,
  hoopZ: rim[2],
};
hoop.push(["box", [0, 0.22, trainingCourt.freeThrowZ], trainingCourt.laneHalfWidth * 2, 0.4, 5, 9]);

const unit = (vector) => vector.map((value) => value / Math.hypot(...vector));
const direction = (from, to, amount) => unit(interpolate(from, to, amount));

function handContact(ball, palm, fingers) {
  return ball.map((value, index) => value - ballRadius * palm[index] - 3.5 * fingers[index]);
}

// The wrist releases into flexion and settles while the elbow remains high.
function shootingHandAxes(time) {
  const cock = transition(time, 0.63, 0.99);
  const extend = transition(time, release - 0.078, release + 0.05);
  const snap = transition(time, release - 0.028, release + 0.105);
  const settle = transition(time, release + 0.10, release + 0.34);
  const soften = transition(time, release + 0.27, release + 0.68);
  const angle = -0.16 + 1.00 * cock - 0.32 * extend - 1.88 * snap + 0.35 * settle - 0.12 * soften;
  const roll = 0.025 + 0.24 * snap - 0.112 * settle - 0.06 * soften;
  const fingers = direction([0, Math.sin(angle), Math.cos(angle)], [1, 0, 0], roll);
  return { fingers, palm: [0, Math.cos(angle), -Math.sin(angle)] };
}

const releaseAxes = shootingHandAxes(release);
const releaseWrist = handContact(releasePoint, releaseAxes.palm, releaseAxes.fingers);
const wristStep = 0.0001;
const wristBefore = (time) => {
  const { palm, fingers } = shootingHandAxes(time);
  return handContact(ballAt(time), palm, fingers);
};
const beforeReleaseWrist = wristBefore(release - wristStep);
const earlierWrist = wristBefore(release - 2 * wristStep);
const releaseWristVelocity = releaseWrist.map(
  (value, index) => (3 * value - 4 * beforeReleaseWrist[index] + earlierWrist[index]) / (2 * wristStep),
);

// Coast out of the release with a smooth velocity taper toward the held pose.
// Each axis gets its own stopping distance so the elbow does not hit its reach limit.
const travelAfterRelease = [0.5, 4.0, 2.8];
function followThroughWrist(time) {
  return releaseWrist.map((value, axis) => {
    const travel = travelAfterRelease[axis];
    const speed = releaseWristVelocity[axis];
    const distance = Math.sign(speed) * travel;
    return value - distance * Math.expm1(-Math.abs(speed) * (time - release) / travel);
  });
}

// Real shooting motion travels up the body and does not stop dead.
//
// Every joint here was driven by summing ramps that start and finish
// together, so hips, torso and shoulders moved as one rigid piece and each
// arrived at its target and halted. That reads as robotic however smooth
// the easing is, because the stiffness is in the coordination, not the
// curve. Three things fix it, and all three are how bodies actually work:
//
//   SEQUENCE   the hips lead, the torso follows, the shoulders come last.
//              Each trails the one below it by a few tens of milliseconds,
//              so the shot unrolls up the chain instead of snapping.
//   ASYMMETRY  a dip is slow going down and fast coming up. Loading and
//              firing on the same curve is what makes a shot look pumped
//              rather than driven.
//   SETTLE     a limb overshoots its mark and comes back. Arriving exactly
//              on target and stopping is the single most machine-like
//              thing a rig can do.
//
// Amplitudes are kept small enough that the authored key poses, the
// release timing and the ball's flight are unchanged.
const settle = (time, start, end, overshoot, period = 0.38) => {
  const base = transition(time, start, end);
  if (time <= end || !overshoot) return base;
  const since = time - end;
  return base + overshoot * Math.exp(-since / (0.55 * period))
    * Math.sin((2 * Math.PI * since) / period);
};

// The dip: down over half a second, up in a third of that. The drive
// overshoots the top of the extension and settles back onto it.
const loadAt = (time) => transition(time, 0.12, 0.62) - transition(time, 0.62, 0.97);
const driveAt = (time) => settle(time, 0.66, 1.21, 0.16) - transition(time, 1.34, 1.92);

// One lagged copy of the whole lower-body drive per link in the chain.
const CHAIN = { torso: 0.045, shoulder: 0.085, head: 0.115 };

// A shooter's eyes stay on the rim while the body moves under them, so the
// head travels far less than the chest it sits on. Letting it ride the
// torso at full value is what makes a rig look like it is nodding along to
// its own animation.
const GAZE_HOLD = 0.45;

// Nothing alive is ever perfectly still. Two slow, shallow cycles -- a
// balance sway through the stance and breathing at the shoulders -- run
// underneath the whole shot so the body is never frozen between key poses.
// Amplitudes are under a centimetre: enough that the figure reads as
// settled rather than parked, small enough that it never looks like a
// wobble. The periods are deliberately unequal so they do not beat
// together into one visible rhythm.
const SWAY_PERIOD = 3.7;
const BREATH_PERIOD = 2.9;
const idle = (time) => ({
  sway: 0.55 * Math.sin((2 * Math.PI * time) / SWAY_PERIOD),
  drift: 0.35 * Math.sin((2 * Math.PI * time) / (SWAY_PERIOD * 1.6) + 1.1),
  breath: 0.30 * Math.sin((2 * Math.PI * time) / BREATH_PERIOD),
});
const linkAt = (time, delay) => ({
  load: loadAt(time - delay),
  drive: driveAt(time - delay),
});

export function freeThrowTargets(normalizedTime) {
  const time = normalizedTime * duration;
  const load = loadAt(time);
  const drive = driveAt(time);
  const torso = linkAt(time, CHAIN.torso);
  const neck = linkAt(time, CHAIN.shoulder);
  const crown = linkAt(time, CHAIN.head);
  const { sway, drift, breath } = idle(time);
  // The shot itself swamps the idle motion; fade it out while the body is
  // working so it reads only in the quiet parts.
  const quiet = 1 - Math.max(Math.abs(load), Math.abs(drive));
  const heelRise = transition(time, 0.89, 1.19) - transition(time, 1.30, 1.81);
  const lowerShootingArm = transition(time, release + 0.30, release + 1.08);
  const elbowSoftens = transition(time, release + 0.082, release + 0.42);
  const forearmTurns = transition(time, release + 0.11, release + 0.56);
  const fingersRelax = transition(time, release + 0.094, release + 0.34);
  const handRests = transition(time, release + 0.45, release + 1.14);
  const elbowDrops = transition(time, release + 0.27, release + 0.87);
  const swing = transition(time, release + 0.69, release + 1.09)
    - transition(time, release + 1.09, release + 1.49);
  const guideSwing = transition(time, 1.59, 1.95) - transition(time, 1.95, 2.30);
  const lowerGuideArm = transition(time, 1.32, 2.02);
  const ball = ballAt(time);
  const lift = transition(time, 0.59, 1.07);
  const { fingers: shootingFingers, palm: shootingNormal } = shootingHandAxes(time);
  const shootingContact = handContact(ball, shootingNormal, shootingFingers);
  const shootingHand = time <= release ? shootingContact : interpolate(
    followThroughWrist(time)
      .map((value, index) => value + [-2.0, -3.2, 3.2][index] * elbowSoftens +
        [-6, -13, -1][index] * forearmTurns),
    [-25 - 1.3 * swing, 89 - 1.5 * swing, -4 - 6 * swing],
    lowerShootingArm,
  );

  const guideExit = transition(time, release - 0.14, release + 0.105);
  const guideNormal = direction(
    direction([-0.94, 0.18, 0.28], [-0.98, 0.08, 0.17], lift),
    [-0.75, 0.32, 0.59],
    guideExit,
  );
  const guideFingers = direction(
    direction([-0.20, 0.31, 0.93], [-0.07, 0.982, -0.17], lift),
    [0.10, 0.75, 0.65],
    guideExit,
  );
  // Keep the guide wrist rising after it starts to separate to the side.
  const peelStart = release - 0.10;
  const peelDuration = 0.14;
  const peel = limit((time - peelStart) / peelDuration);
  const guideTime = Math.min(time, peelStart + peelDuration) - peelDuration * (peel ** 3 - 0.5 * peel ** 4);
  const guideContact = handContact(ballAt(guideTime), guideNormal, guideFingers);
  const guideRise = transition(time, release - 0.11, release + 0.045);
  const guideFall = transition(time, release + 0.12, release + 0.315);
  const guideAway = guideContact.map((value, index) => value + [20, 0, -7][index] * guideExit +
    [0, 8, 0][index] * guideRise - [0, 33, 0][index] * guideFall);
  const guideHand = interpolate(guideAway, [24 + guideSwing, 89 - guideSwing, -8 - 4 * guideSwing], lowerGuideArm);
  const shootingElbow = direction(
    direction([-0.15, -0.93, 0.31], [-0.05, -0.56, 0.83], lift),
    [-0.69, -0.52, 0.51],
    forearmTurns,
  );
  const guideElbow = direction([0.76, -0.62, 0.17], [0.49, -0.84, 0.22], guideExit);
  const reach = transition(time, 0.90, release + 0.12) - transition(time, 1.50, 2.04);

  const torsoTurn = 0.18 + 0.045 * torso.load - 0.035 * torso.drive;
  const across = [Math.cos(torsoTurn), 0, -Math.sin(torsoTurn)];

  const hip = [
    -2 - 1.5 * load - 1.5 * drive + sway * quiet,
    93 - 18 * load + 5 * drive,
    -10 - 7 * load + 10 * drive + drift * quiet,
  ];
  const pitch = 0.07 + 0.28 * torso.load - 0.015 * torso.drive;
  // Athlete-left is +X. Ease out of the lean as the shooting arm extends.
  const leftLean = 0.067 + 0.028 * neck.load - 0.030 * neck.drive;
  // Built on a lagged hip. Hanging the shoulder off the live hip welds the
  // spine into a rod: the shoulder then peaks at the same instant as the
  // hip no matter how the lean is eased, which is exactly what measurement
  // showed -- 0ms between them.
  const spineHip = [
    -2 - 1.5 * torso.load - 1.5 * torso.drive,
    93 - 18 * torso.load + 5 * torso.drive,
    -10 - 7 * torso.load + 10 * torso.drive,
  ];
  const shoulder = [
    spineHip[0] + 53 * Math.sin(leftLean) + sway * quiet,
    spineHip[1] + (53 + breath * quiet) * Math.cos(leftLean) * Math.cos(pitch),
    spineHip[2] + 53 * Math.cos(leftLean) * Math.sin(pitch) + drift * quiet,
  ];

  return {
    across,
    // The rig's head axis runs from the neck to the crown. A forward
    // viewing vector would tip the head almost flat into the shoulders.
    headAxis: unit([0.035, 1,
      0.09 + GAZE_HOLD * (0.07 * crown.load - 0.15 * crown.drive)]),
    hip,
    pitch,
    shoulder,
    cameraPitch: trainingCamera.pitch,
    yaw: trainingCamera.yaw,
    feet: [[-15, 8, 1], [15, 8, -10]],
    footYaws: [0.18, 0.24],
    heels: [0.23 * heelRise, 0.16 * heelRise],
    wrists: [shootingHand, guideHand],
    elbowGuides: [
      direction(shootingElbow, [-0.08, 0, -1], elbowDrops),
      direction(guideElbow, [0.08, 0, -1], lowerGuideArm),
    ],
    shoulderOffsets: [[0.8 * reach, 4.9 * reach, 4.8 * reach], [0, -0.3 * guideExit, 0]],
    fingerCurls: [0.72 * fingersRelax + 0.38 * handRests, 0],
    grips: [direction(shootingFingers, [0.06, -1, 0.06], handRests),
      direction(guideFingers, [-0.06, -1, 0.10], lowerGuideArm)],
    palmNormals: [direction(shootingNormal, [0.72, 0.02, 0.69], handRests),
      direction(guideNormal, [-0.86, 0.05, 0.51], lowerGuideArm)],
    ball,
    gym: hoop,
    framingPoints: [[-91.5, 403.5, boardZ], [91.5, 403.5, boardZ]],
  };
}

export const drillId = "oneDribbleFreeThrow";
export const drillLeadIn = 1.40;
export const drillDuration = drillLeadIn + duration;

const dribbleStart = 0.34;
const dribbleFloor = 0.65;
const dribbleCatch = 0.98;
const dribbleFallTime = dribbleFloor - dribbleStart;
const dribbleFallSpeed = (ballRadius - 78 + 0.5 * gravity * dribbleFallTime ** 2) / dribbleFallTime;
const gatherBall = ballAt(0);

function drillBall(time) {
  if (time < dribbleStart) {
    return motionSegment(time, 0.05, dribbleStart, gatherBall, [-33, 78, 30],
      still, [0, dribbleFallSpeed, 0], still, launchAcceleration);
  }
  if (time < dribbleFloor) {
    const fall = time - dribbleStart;
    return [-33, 78 + dribbleFallSpeed * fall - 0.5 * gravity * fall ** 2, 30];
  }
  if (time < dribbleCatch) {
    const rise = time - dribbleFloor;
    const riseTime = dribbleCatch - dribbleFloor;
    const initialSpeed = (80 - ballRadius + 0.5 * gravity * riseTime ** 2) / riseTime;
    return [-33, ballRadius + initialSpeed * rise - 0.5 * gravity * rise ** 2, 30];
  }
  return motionSegment(time, dribbleCatch, 1.30, [-33, 80, 30], gatherBall,
    [0, (80 - ballRadius) / (dribbleCatch - dribbleFloor) - gravity * (dribbleCatch - dribbleFloor) / 2, 0]);
}

export function freeThrowDrillTargets(normalizedTime) {
  const time = normalizedTime * drillDuration;
  if (time >= drillLeadIn) return freeThrowTargets((time - drillLeadIn) / duration);

  const pose = freeThrowTargets(0);
  const ball = drillBall(time);
  const catchReady = transition(time, 0.74, dribbleCatch);
  const lower = transition(time, 0.08, 0.40) - transition(time, 0.79, 1.30);
  const rightWrist = time < dribbleStart
    ? [ball[0] - 1, ball[1] + 10, ball[2] - 3]
    : time < dribbleCatch
      ? interpolate([-34, 88, 27], [-34, 90, 27], catchReady)
      : [ball[0] - 1, ball[1] + 10, ball[2] - 3];
  const returnToShot = transition(time, dribbleCatch, 1.30);
  const fingers = direction(pose.grips[0], [0.07, -0.59, 0.80], lower);
  return {
    ...pose,
    ball,
    hip: [pose.hip[0] - 2 * lower, pose.hip[1] - 6 * lower, pose.hip[2]],
    shoulder: [pose.shoulder[0] - 2 * lower, pose.shoulder[1] - 6 * lower, pose.shoulder[2] + 4 * lower],
    wrists: [
      interpolate(interpolate(pose.wrists[0], rightWrist, transition(time, 0, 0.20)), pose.wrists[0], returnToShot),
      interpolate(pose.wrists[1], [13, 103, 21], lower),
    ],
    grips: [fingers, pose.grips[1]],
    palmNormals: [direction(pose.palmNormals[0], [0, -0.80, -0.60], lower * (1 - catchReady)), pose.palmNormals[1]],
  };
}

export const formShotId = "teachingFormShot";
export const formShotDuration = 3.2;

const formStart = 254;
const formRelease = [-16, 207, 299];
const formFlightTime = 0.66;
const formLaunchVelocity = rim.map((value, axis) => (value - formRelease[axis]) / formFlightTime);
formLaunchVelocity[1] += gravity * formFlightTime / 2;
const formFloorContact = (formLaunchVelocity[1] +
  Math.sqrt(formLaunchVelocity[1] ** 2 + 2 * gravity * (formRelease[1] - ballRadius))) / gravity;
const alignForm = (point) => [point[0], point[1], point[2] + formStart];

export function formBallAt(time) {
  if (time < setTime) return alignForm(ballAt(time));
  if (time < release) {
    return motionSegment(time, setTime, release, alignForm(setPoint), formRelease,
      setVelocity, formLaunchVelocity, setAcceleration, launchAcceleration);
  }
  return flightBall(time - release, formRelease, formLaunchVelocity, formFloorContact);
}

function formWristAt(time) {
  const axes = shootingHandAxes(time);
  return handContact(formBallAt(time), axes.palm, axes.fingers);
}

const formReleaseWrist = formWristAt(release);
const formWristBefore = formWristAt(release - wristStep);
const formWristEarlier = formWristAt(release - 2 * wristStep);
const formWristVelocity = formReleaseWrist.map(
  (value, axis) => (3 * value - 4 * formWristBefore[axis] + formWristEarlier[axis]) / (2 * wristStep),
);

export function formShotTargets(normalizedTime) {
  const time = normalizedTime * formShotDuration;
  const pose = freeThrowTargets(time / duration);
  const guide = [pose.hip[0] + 26, pose.hip[1] - 4, pose.hip[2] + 2];
  const formWrist = time <= release ? formWristAt(time) : interpolate(
    motionSegment(time, release, release + 0.18, formReleaseWrist,
      formReleaseWrist.map((value, axis) => value + [0.4, 5.6, 3.6][axis]), formWristVelocity),
    alignForm(pose.wrists[0]),
    transition(time, release + 0.12, release + 0.42),
  );
  return {
    ...pose,
    hip: alignForm(pose.hip),
    shoulder: alignForm(pose.shoulder),
    feet: pose.feet.map(alignForm),
    wrists: [formWrist, alignForm(guide)],
    grips: [pose.grips[0], [0, -0.99, 0.14]],
    palmNormals: [pose.palmNormals[0], [-0.86, 0.05, 0.51]],
    elbowGuides: [pose.elbowGuides[0], [0.08, 0, -1]],
    ball: formBallAt(time),
    ballSpin: Math.max(0, time - release) * 12,
  };
}

export const movingShotDurations = { topKeyPullUp: 4.4, catchStepShot: 4.3, wingCutShot: 4.8, fiveSpotShot: 15.0 };
const topArcZ = trainingCourt.hoopZ - trainingCourt.threePointRadius;
const movingShots = {
  topKeyPullUp: { from: [0, topArcZ - 27], to: [-75, -127], plant: 1.02, jump: 0.45, flight: 0.99, dribble: true },
  catchStepShot: { from: [228, -144], to: [180, -106], plant: 0.92, jump: 0.36, flight: 0.99, catch: true },
  wingCutShot: { from: [245, 265], cut: [285, 210], to: [420, -21], plant: 1.42, jump: 0.38, flight: 1.04, catch: true },

};

const topSpot = [0, topArcZ - 15];
const wingOffset = 510;
const wingDepth = trainingCourt.hoopZ - Math.sqrt(trainingCourt.threePointRadius ** 2 - wingOffset ** 2) - 14;
const fiveSpots = [[-684, 414], [-wingOffset, wingDepth], topSpot, [wingOffset, wingDepth], [684, 414]];

export function movingShotTargets(id, normalizedTime) {
  const duration = movingShotDurations[id];
  const time = normalizedTime * duration;
  if (id === "fiveSpotShot") {
    const secondsPerSpot = duration / fiveSpots.length;
    const index = Math.min(fiveSpots.length - 1, Math.floor(time / secondsPerSpot));
    const spot = fiveSpots[index];
    const shot = movingShotAt({ from: spot, to: spot, plant: 0.42, jump: 0.4, flight: 1.12 },
      time - index * secondsPerSpot);
    shot.framingPoints.push(...fiveSpots.map(([x, z]) => [x, 0, z]));
    return shot;
  }
  return movingShotAt(movingShots[id], time);
}

function movingShotAt(drill, time) {
  const { from, to, plant } = drill;
  const liftStart = plant - 0.18;
  const shotTime = release + (time - plant - drill.jump) * 1.85;
  const shot = freeThrowTargets(Math.max(0, shotTime) / duration);
  const planted = time >= plant;
  const getToSpot = transition(time, 0.10, plant);
  function approachAt(seconds) {
    if (drill.cut) {
      return seconds < 0.53 ? interpolate(from, drill.cut, transition(seconds, 0.06, 0.53))
        : interpolate(drill.cut, to, transition(seconds, 0.53, plant));
    }
    const progress = transition(seconds, 0.10, plant);
    const point = interpolate(from, to, progress);
    if (!drill.dribble) return point;
    const arc = Math.sin(Math.PI * progress) ** 2;
    return [point[0] - 34 * arc, point[1] - 14 * arc];
  }
  const path = approachAt(time);
  const translate = (point, height = 0) => [point[0] + path[0], point[1] + height, point[2] + path[1]];
  const takeoff = plant + drill.jump - 0.10;
  const landing = takeoff + 0.44;
  const air = limit((time - takeoff) / (landing - takeoff));
  const jump = 80 * air * (1 - air);
  const releaseTime = plant + drill.jump;
  const releaseAir = limit((releaseTime - takeoff) / (landing - takeoff));
  const origin = [to[0] + releasePoint[0], releasePoint[1] + 80 * releaseAir * (1 - releaseAir), to[1] + releasePoint[2]];
  const velocity = rim.map((value, axis) => (value - origin[axis]) / drill.flight);
  velocity[1] += gravity * drill.flight / 2;
  const floor = (velocity[1] + Math.sqrt(velocity[1] ** 2 + 2 * gravity * (origin[1] - ballRadius))) / gravity;
  const pocket = drill.dribble ? [-13, 101, 35] : [-14, 112, 38];
  const dribbleStart = 0.24;
  const dribbleEnd = liftStart - 0.017;
  const dribbleCycle = limit((time - dribbleStart) / (dribbleEnd - dribbleStart));
  const dribbleDrop = drill.dribble
    ? 11 * (transition(time, 0.10, 0.51) - transition(time, 0.61, 1.16))
    : 0;
  const phase = limit((time - liftStart) / (releaseTime - liftStart));
  const setAt = releaseTime - 0.135;
  const set = [to[0] - 16, 168, to[1] + 29];
  const setSpeed = [0, 258, 110];
  const gatherPath = approachAt(liftStart);
  const gatherPoint = [gatherPath[0] + pocket[0], pocket[1], gatherPath[1] + pocket[2]];
  const held = time <= setAt
    ? motionSegment(time, liftStart, setAt, gatherPoint, set, still, setSpeed)
    : motionSegment(time, setAt, releaseTime, set, origin, setSpeed, velocity, still, launchAcceleration);
  let ball = time < releaseTime ? held : flightBall(time - releaseTime, origin, velocity, floor);
  if (time < liftStart) {
    ball = translate(pocket);
    if (drill.dribble) {
      const out = transition(dribbleCycle, 0, 0.46) - transition(dribbleCycle, 0.46, 1);
      const around = Math.sin(Math.PI * dribbleCycle) ** 2;
      const topY = 91 + (pocket[1] - 91) * transition(dribbleCycle, 0.52, 1);
      const settle = transition(time, dribbleEnd - 0.06, liftStart);
      ball = interpolate(translate([
        pocket[0] - 29 * out, bounceHeight(dribbleCycle, topY), pocket[2] + 15 * around,
      ]), gatherPoint, settle);
    } else if (drill.catch) {
      const catchAmount = transition(time, liftStart - 0.36, liftStart);
      const feed = [to[0] + (drill.cut ? -220 : 185), 123, to[1] + 125];
      ball = interpolate(feed, ball, catchAmount);
    }
  }

  const arms = shot.wrists.map((point) => translate(point, jump));
  const grips = [...shot.grips];
  const palmNormals = [...shot.palmNormals];
  const elbowGuides = [...shot.elbowGuides];

  const contact = [[-4, -12, -6], [11, -1, -5]];
  if (time < releaseTime) {
    const rightTarget = drill.dribble
      ? handContact(ball, shot.palmNormals[0], shot.grips[0])
      : contact[0].map((offset, axis) => ball[axis] + offset);
    const gather = transition(time, liftStart - 0.165, liftStart + 0.018);
    arms[0] = rightTarget;
    if (time < liftStart + 0.018 && drill.dribble) {
      const touch = 1 - transition(dribbleCycle, 0.18, 0.36) + transition(dribbleCycle, 0.66, 0.86);
      const press = transition(dribbleCycle, 0.05, 0.24) - transition(dribbleCycle, 0.28, 0.57);
      const arm = dribbleArm(ball, translate([0, 82 - dribbleDrop, -5]), -1, touch, press);
      arms[0] = interpolate(arm.wrist, rightTarget, gather);
      grips[0] = direction(arm.grip, grips[0], gather);
      palmNormals[0] = direction(arm.palmNormal, palmNormals[0], gather);
    }
    if (drill.dribble) {
      const support = handContact(ball, [-1, 0, 0], [0, 0.82, 0.57]);
      const tuck = transition(time, 0.12, 0.49) - transition(time, 0.54, liftStart);
      const offHand = translate([18 + 2 * tuck, 101 - dribbleDrop * 0.42, 36 + 4 * tuck]);
      const peel = transition(time, releaseTime - 0.125, releaseTime);
      arms[1] = interpolate(interpolate(offHand, support, gather), translate([11, 167, 32], jump), peel);
      palmNormals[1] = [-0.95, 0.08, 0.29];
      grips[1] = direction([0, -0.13, 0.99], [0, 0.91, 0.42], gather);
    } else {
      arms[1] = contact[1].map((offset, axis) => ball[axis] + offset);
    }
    if (drill.catch) {
      const receive = transition(time, liftStart - 0.26, liftStart);
      arms[0] = interpolate(translate([-20, 116, 34]), arms[0], receive);
      arms[1] = interpolate(translate([20, 116, 34]), arms[1], receive);
    }
  }
  if (!drill.dribble) {
    const peel = transition(time, releaseTime - 0.145, releaseTime);
    const relax = transition(time, releaseTime, releaseTime + 0.24);
    arms[1] = interpolate(interpolate(arms[1], translate([11, 167, 32], jump), peel), arms[1], relax);
    if (time < releaseTime) {
      arms[0] = interpolate(arms[0], handContact(ball, shot.palmNormals[0], shot.grips[0]), peel);
    }
  }
  if (drill.dribble && time >= releaseTime) {
    const settle = transition(time, releaseTime, releaseTime + 0.22);
    arms[1] = interpolate(translate([11, 167, 32], jump), arms[1], settle);
    palmNormals[1] = direction([-0.95, 0.08, 0.29], palmNormals[1], settle);
    grips[1] = direction([0, 0.91, 0.42], grips[1], settle);
  }
  const feet = shot.feet.map((foot, i) => {
    if (drill.dribble && !planted) {
      // Keep the supporting shoe on the floor through the opposite step.
      const swingFoot = (a, b, start, end) => {
        const t = transition(time, start, end);
        const pos = interpolate(a, b, t);
        pos[1] += 11 * Math.sin(Math.PI * t);
        return pos;
      };
      const start = [from[0] + foot[0], 8, from[1] + foot[2]];
      const finish = [to[0] + foot[0], 8, to[1] + foot[2]];
      if (i === 1) return swingFoot(start, finish, 0.43, 0.84);
      const attack = [from[0] - 72, 8, from[1] + 99];
      return time < 0.62 ? swingFoot(start, attack, 0.11, 0.47)
        : swingFoot(attack, finish, 0.62, plant);
    }
    if (planted) return translate(foot, jump);
    const stride = drill.cut ? 4.4 : 3.1;
    const swing = Math.sin((time * stride + i * 0.5) * Math.PI * 2);
    const walking = Math.sin(Math.PI * getToSpot) * 1;
    return translate([foot[0], foot[1] + Math.max(0, swing) * walking * 12, foot[2] + swing * walking * 36]);
  });
  if (from === to && !planted) {
    for (const [index, foot] of shot.feet.entries()) feet[index] = translate(foot);
  }
  const body = transition(phase, 0, 0.53);
  const shoulder = translate(interpolate([0, 132 - dribbleDrop, 8 + dribbleDrop * 0.35], shot.shoulder, body), jump);
  // Rotate the elbow bend plane with the forearm instead of switching
  // between fixed directions as the guide wrist passes shoulder height.
  const relax = transition(time, releaseTime + 0.13, releaseTime + 0.54);
  for (const [i, side] of [-1, 1].entries()) {
    const joint = shoulder.map((v, axis) => v + 20 * side * shot.across[axis] + shot.shoulderOffsets[i][axis]);
    const dy = arms[i][1] - joint[1];
    const dz = arms[i][2] - joint[2];
    const pole = unit([side * 3, -Math.max(6, dz), dy]);
    elbowGuides[i] = direction(pole, [side * 0.13, -0.27, -1], relax);
  }
  return {
    ...shot,
    hip: translate(interpolate([0, 82 - dribbleDrop, -5], shot.hip, body), jump),
    shoulder,
    feet,
    wrists: arms,
    grips,
    palmNormals,
    elbowGuides,
    ball,
    ballSpin: Math.max(0, time - releaseTime) * 13,
    framingPoints: [...shot.framingPoints, [from[0], 0, from[1]], [to[0], 0, to[1]]],
  };
}

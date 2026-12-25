import { rim } from "./shooting.mjs";
import { idle, uneven } from "./motion-feel.mjs";
import { cycle, shoe, strideTime } from "./running.mjs";

// The quintic, matching shooting.mjs and fundamentals.mjs. The cubic
// smoothstep this replaced has a non-zero second derivative at both ends,
// so acceleration jumped at every segment boundary -- the court drills
// were the one place in the repo where the easing itself was a source of
// stiffness, while the other two motion files already used this curve.
const ease = (t) => t ** 3 * (10 + t * (-15 + t * 6));
const ramp = (t, a, b) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const world = ([x, z], y) => [x, y, z];
const at = (path, time) => {
  for (let i = 1; i < path.length; i++) {
    if (time <= path[i][0]) return mix(path[i - 1][1], path[i][1], ramp(time, path[i - 1][0], path[i][0]));
  }
  return path.at(-1)[1];
};

const top = [0, -320], rightWing = [-420, -55], leftWing = [420, -55];
const block = [-175, 293], leftBlock = [175, 293], rightCorner = [-615, 410], leftCorner = [615, 410];
const hoopRun = [-58, 340];
const still = (spot) => [[0, spot]];
const path = (...points) => [[0, points[0]], ...points.slice(1)];
const frame = (spot, end) => [[0, world(spot, 109)], [end, world(spot, 109)]];
const throwTo = (spot, start, end, target) => [[start, world(spot, 111)], [end, world(target, 117)]];
const lay = (spot, time) => [
  [time, world(spot, 212)], [time + 0.32, [spot[0] * 0.45, 337, 407]],
  [time + 0.63, rim], [time + 1.02, [0, 160, 460]],
];

const twoOnOne = {
  lead: path([-155, -370], [1.5, [-110, 120]], [2.1, [-155, 179]]),
  partners: [path([285, -324], [2.08, [120, 246]], [2.85, [60, 350]]), path([12, 245], [1.50, [-74, 173]], [2.4, [-104, 174]])],
  ball: [[0, [-180, 83, -344]], [0.46, [-173, 12, -232]], [0.81, [-160, 82, -130]],
    [1.08, [-144, 12, -48]], [1.42, [-132, 107, 103]], ...throwTo([-110, 120], 1.52, 2.08, [120, 246]),
    ...lay([60, 350], 2.84)],
  defenders: [1],
};

const drills = {
  laneAttack: {
    lead: path(top, [0.52, [-50, -249]], [1.1, [16, -50]], [2.02, [-84, 280]], [2.45, hoopRun]),
    partners: [path([0, -125], [0.58, [-65, -104]], [1.18, [-62, 38]], [2.1, [-121, 246]])],
    defenders: [0],
    ball: [[0, [-26, 109, -293]], [0.64, [-66, 12, -173]], [0.93, [1, 75, -73]], [1.33, [5, 12, 67]],
      [1.88, [-112, 92, 230]], ...lay(hoopRun, 2.43)],
  },
  alternateLayup: {
    lead: path(leftWing, [0.65, [302, 10]], [1.34, [193, 213]], [1.96, [58, 352]]),
    ball: [[0, [446, 110, -28]], [0.78, [304, 12, 70]], [1.25, [257, 98, 185]], ...lay([58, 352], 1.94)],
    leftHand: true,
  },
  catchFinish: {
    lead: path(block, [0.71, [-165, 241]], [1.98, hoopRun]),
    partners: [still(rightWing), path([-60, 280], [0.72, [-123, 282]], [1.65, [-110, 300]])],
    defenders: [1],
    ball: [...throwTo(rightWing, 0.2, 0.72, [-165, 241]), ...lay(hoopRun, 1.97)],
  },
  pivotFinish: {
    lead: path(block, [0.90, [-168, 279]], [1.55, [-131, 275]], [2.05, hoopRun]),
    ball: [...frame(block, 0.95), [1.88, [-105, 175, 318]], ...lay(hoopRun, 2.02)],
  },
  twoOnOneRead: twoOnOne,
  advantageRead: {
    ...twoOnOne,
    lead: path([-185, -330], [1.35, [-74, 106]], [2.12, [-42, 345]]),
    partners: [path([237, -260], [1.75, [143, 265]]), path([2, 248], [1.42, [94, 218]], [2.0, [110, 294]])],
    ball: [[0, [-210, 90, -302]], [0.55, [-160, 12, -149]], [0.94, [-132, 91, -19]],
      [1.4, [-93, 12, 180]], ...lay([-42, 345], 2.05)],
  },
  transitionAdvantage: {
    ...twoOnOne,
    lead: path([-220, -550], [1.15, [-137, -65]], [2.15, [-137, 165]]),
    partners: [path([312, -510], [1.7, [265, 81]], [2.59, [71, 343]]), path([2, 100], [1.70, [-92, 96]])],
    ball: [[0, [-243, 86, -514]], [0.51, [-197, 12, -308]], [0.91, [-169, 77, -145]],
      [1.15, [-161, 98, -65]], ...throwTo([-137, -65], 1.18, 1.72, [265, 81]), ...lay([71, 343], 2.53)],
  },
  vlFootwork: {
    lead: path(rightWing, [0.70, [-248, 147]], [1.35, [-438, 8]], [1.73, [-438, 8]], [2.28, [-438, 220]], [3.23, [-196, 220]]),
    markers: [[-248, 147], [-438, 220]],
  },
  passCutFill: {
    lead: path(top, [0.48, top], [1.53, [0, 310]], [2.28, leftBlock], [3.05, leftCorner]),
    partners: [still(rightWing), path(leftCorner, [3.1, leftWing])],
    ball: [...throwTo(top, 0.17, 0.52, rightWing), ...frame(rightWing, 3.8).slice(1)],
  },
  driveRelocate: {
    lead: path(leftWing, [0.60, leftWing], [1.60, leftCorner], [3.6, leftCorner]),
    partners: [path(top, [1.52, [49, 188]], [2.29, [175, 270]]), still(rightWing)],
    ball: [[0, [25, 112, -285]], [0.54, [41, 12, -160]], [0.87, [37, 83, -39]], [1.11, [34, 12, 74]],
      ...throwTo([49, 188], 1.53, 2.18, leftCorner), ...frame(leftCorner, 3.8).slice(1)],
  },
  helpRecover: {
    lead: path([270, 145], [1.1, [96, 231]], [2.3, [390, 4]]),
    partners: [path(top, [1.2, [43, 168]], [2.2, [115, 184]]), still(leftWing)],
    ball: [[0, [20, 95, -292]], [0.61, [42, 12, -95]], [1.2, [64, 106, 168]], ...throwTo([43, 168], 1.28, 1.97, leftWing)],
    defensiveLead: true,
  },
  guidedCloseout: {
    lead: path(rightWing, [0.9, rightWing], [1.82, [-321, 147]], [2.5, hoopRun]),
    partners: [path([-215, 115], [0.77, [-394, 7]], [1.78, [-380, 49]])],
    defenders: [0],
    ball: [...frame(rightWing, 0.90), [1.3, [-404, 12, 69]], [1.7, [-369, 89, 127]], ...lay(hoopRun, 2.45)],
  },
  findSecure: {
    lead: path([-93, 320], [0.68, [-115, 303]], [1.69, [-141, 270]], [2.60, [-141, 270]]),
    partners: [path([-148, 319], [0.72, [-141, 304]], [1.64, [-171, 302]]), still(rightWing)],
    defenders: [0],
    ball: [...throwTo(rightWing, 0.1, 0.86, [0, 419]).slice(0, 1), [0.91, [-7, 313, 417]],
      [1.68, [-141, 177, 292]], [2.2, [-141, 113, 293]]],
    rebound: 1.68,
  },
  readMiss: {
    lead: path(leftBlock, [0.80, [123, 286]], [1.82, [-126, 290]], [2.6, [-126, 290]]),
    partners: [still(leftWing)],
    ball: [...throwTo(leftWing, 0.08, 0.85, [0, 419]).slice(0, 1), [0.9, [7, 312, 416]], [1.82, [-126, 183, 312]], [2.25, [-126, 116, 313]]],
    rebound: 1.82,
  },
};

export const courtDrillDurations = Object.fromEntries(Object.keys(drills).map((id) => [id, id === "alternateLayup" ? 7.4 : 4]));

function playerTarget(track, time, ball, defensive, finish, leftHand) {
  const [x, z] = at(track, time);
  const ahead = at(track, time + 0.14);
  const behind = at(track, time - 0.14);
  const velocity = ahead.map((v, i) => (v - behind[i]) / 0.28);
  const speed = Math.hypot(...velocity);
  const running = ramp(speed, 15, 180);
  const angle = Math.max(-1.4, Math.min(1.4, Math.atan2(velocity[0], Math.max(32, velocity[1])))) * running;
  const side = [Math.cos(angle), 0, -Math.sin(angle)];
  const forward = [Math.sin(angle), 0, Math.cos(angle)];
  // Both halves of this. codex slowed the cadence from 2.7 to 2.05 strides
  // a second, which is nearer a real court stride; the clean sine it rides
  // on still puts every step on the same beat, so the second,
  // incommensurate component stays and no two strides repeat exactly.
  const stride = uneven(time, 1 / 2.05, 1);
  const release = finish ?? -10;
  const jump = ramp(time, release - 0.19, release + 0.02) - ramp(time, release + 0.02, release + 0.35);
  const touch = ball && !defensive
    ? (1 - ramp(Math.hypot(ball[0] - x, ball[2] - z), 55, 105)) * ramp(ball[1], 34, 80)
      * (1 - ramp(time, release - 0.34, release))
    : 0;
  const target = (s, y, f) => [x + s * side[0] + f * forward[0], y, z + s * side[2] + f * forward[2]];
  // A running body rises and falls once per step. Without it the figure
  // slides along at a fixed height while its legs cycle underneath, which
  // is the single most obvious tell that a rig is being translated rather
  // than running.
  const gaitBob = running * 2.2 * Math.cos(2 * stride * Math.PI * 0.5) ** 2;
  const alive = idle(time, 0.6 * (1 - running));
  const hipY = (defensive ? 76 : 91) - 4 * running + 17 * jump - gaitBob + alive.breath;
  const arms = [-1, 1].map((s) => {
    const swinging = running * stride * s * 24;
    const hand = target(s * (defensive ? 54 : 25), defensive ? 113 : 98 + swinging * 0.4, defensive ? 21 : 13 + swinging);
    const gather = touch ? mix(hand, [ball[0] + s * 10, ball[1] - 5, ball[2] - 11], touch) : hand;
    const shooting = s === (leftHand ? 1 : -1);
    const reach = ramp(time, release - 0.38, release) - ramp(time, release + 0.18, release + 0.78);
    const high = target(s * 20, shooting ? 190 + 17 * jump : 144 + 12 * jump, 38);
    return mix(gather, high, reach);
  });
  // Plant the foot. The stride used to be a sine shaping an offset that
  // travelled with the body, so a planted foot slid along the floor for
  // the whole of its stance -- a figure skating between poses rather than
  // running into them. running.mjs already solves this for the run: during
  // stance its shoe retreats in body space at exactly the speed the body
  // advances, which holds it still in court space. The drills now share
  // that stride instead of carrying their own.
  //
  // It is blended by `running`, so a defender holding a stance or a
  // shooter rising into a jumper keeps the planted pose the drill author
  // wrote, and only a player actually travelling gets the gait.
  // Drive the stride by DISTANCE TRAVELLED, not by the clock. A foot only
  // stays put if the stride advances at the rate the body does; keyed to
  // time it keeps cycling through a cut while the body has stopped, and
  // the planted foot skates. Measured on the v-cut that way: 794 cm/s of
  // slide under a foot that was supposed to be still.
  const strideLength = 330 * strideTime;
  // Integrated continuously. Accumulating only whole steps makes the total
  // jump as the clock crosses each boundary, which is a staircase in the
  // stride phase and worse than no locking at all -- it took the slide
  // from 794 cm/s to 2880.
  const STEP = 0.05;
  let travelled = 0;
  let mark = 0;
  while (mark + STEP <= time) {
    const a = at(track, mark);
    const b = at(track, mark + STEP);
    travelled += Math.hypot(b[0] - a[0], b[1] - a[1]);
    mark += STEP;
  }
  if (time > mark) {
    const a = at(track, mark);
    const b = at(track, time);
    travelled += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const strides = travelled / strideLength;
  const shoes = [-1, 1].map((s) => shoe(cycle(strides + (s > 0 ? 0.5 : 0)), s, strideLength));
  const feet = [-1, 1].map((s, i) => {
    const planted = target(shoes[i].foot[0], shoes[i].foot[1] + 16 * jump, shoes[i].foot[2]);
    const still = target(s * (defensive ? 25 : 16), 8 + 16 * jump, 0);
    return still.map((value, axis) => value + (planted[axis] - value) * running);
  });
  const heels = shoes.map((part) => part.heel * running);
  return {
    // Lean into the turn. The heading is already known from the velocity;
    // holding the torso square through a cut is what makes a change of
    // direction look like a dolly move rather than a body.
    hip: [x + alive.sway, hipY, z + alive.drift],
    pitch: (defensive ? 0.27 : 0.10 + 0.16 * running) + 0.09 * running * Math.abs(angle),
    across: side, feet, heels, footYaws: [angle + 0.1, angle + 0.18], wrists: arms,
    grips: defensive ? [[-0.9, -0.2, 0.32], [0.9, -0.2, 0.32]] : [[0, 0.20, 1], [0, 0.20, 1]],
    palmNormals: [[0.8, 0.23, 0.58], [-0.8, 0.23, 0.58]],
    elbowGuides: [[-0.28, -0.35, -1], [0.28, -0.35, -1]],
  };
}

export function courtDrillTargets(id, normalizedTime) {
  const drill = drills[id];
  const elapsed = normalizedTime * courtDrillDurations[id];
  const mirrored = id === "alternateLayup" && elapsed >= 3.7;
  const time = mirrored ? elapsed - 3.7 : elapsed;
  const ball = drill.ball ? at(drill.ball, time) : null;
  const tracks = [drill.lead, ...(drill.partners ?? [])];
  const positions = tracks.map((track) => at(track, time));
  const closest = ball ? positions.map(([x, z]) => Math.hypot(x - ball[0], z - ball[2]))
    .reduce((best, distance, i, values) => distance < values[best] ? i : best, 0) : -1;
  const scoring = drill.ball?.find(([, p]) => p[1] === 212);
  const finish = drill.rebound ?? scoring?.[0];
  const finishingPlayer = scoring ? tracks.map((track) => at(track, scoring[0]))
    .map(([x, z]) => Math.hypot(x - scoring[1][0], z - scoring[1][2]))
    .reduce((best, distance, i, values) => distance < values[best] ? i : best, 0) : 0;
  const lead = playerTarget(drill.lead, time, closest === 0 ? ball : null, drill.defensiveLead, finishingPlayer === 0 ? finish : undefined, drill.leftHand);
  const partners = (drill.partners ?? []).map((track, i) => ({
    ...playerTarget(track, time, closest === i + 1 ? ball : null, drill.defenders?.includes(i),
      finishingPlayer === i + 1 ? finish : undefined),
    defending: Boolean(drill.defenders?.includes(i)),
  }));
  const layout = tracks.flatMap((track) => track.map(([, spot]) => world(spot, 105)));
  return {
    ...(mirrored ? reflectPlayer(lead) : lead),
    ball: mirrored && ball ? reflectPosition(ball) : ball,
    partners,
    defending: Boolean(drill.defensiveLead),
    props: (drill.markers ?? []).map((spot) => ({ o: world(spot, 5), w: 16, h: 10, d: 16 })),
    framingPoints: [...layout, ...(id === "alternateLayup" ? layout.map(reflectPosition) : []), [0, 404, 457], [0, 0, Math.min(-350, ...layout.map((point) => point[2]))]],
  };
}

const reflectPosition = ([x, y, z]) => [-x, y, z];

function reflectPlayer(player) {
  const reflectLimbs = (points) => points.toReversed().map(reflectPosition);
  return {
    ...player,
    hip: reflectPosition(player.hip),
    across: reflectPosition(player.across).map((value) => -value),
    feet: reflectLimbs(player.feet),
    wrists: reflectLimbs(player.wrists),
    grips: reflectLimbs(player.grips),
    palmNormals: reflectLimbs(player.palmNormals),
    elbowGuides: reflectLimbs(player.elbowGuides),
    footYaws: player.footYaws.toReversed().map((angle) => -angle),
  };
}

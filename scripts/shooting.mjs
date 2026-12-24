export const shotId = "freeThrow";
export const duration = 3.6;
export const release = 1.18;
export const flight = 1.03;
export const rim = [0, 304.8, 419];

const releasePoint = [-16, 209, 37];
const gravity = 981;
const ballRadius = 11.8;
const initialUpSpeed = (rim[1] - releasePoint[1]) / flight + 0.5 * gravity * flight;
const floorTime =
  (initialUpSpeed + Math.sqrt(initialUpSpeed ** 2 + 2 * gravity * (releasePoint[1] - ballRadius))) / gravity;
const interpolate = (from, to, amount) => from.map((value, index) => value + (to[index] - value) * amount);
const limit = (value) => Math.max(0, Math.min(1, value));
const transition = (time, start, end) => {
  const phase = limit((time - start) / (end - start));
  return phase * phase * (3 - 2 * phase);
};

export function ballAt(time) {
  if (time < release) {
    const dip = transition(time, 0.25, 0.57) - transition(time, 0.57, 0.79);
    const pocket = [-15, 121 - 15 * dip, 32];
    const set = interpolate(pocket, [-17, 178, 25], transition(time, 0.54, 0.94));
    return interpolate(set, releasePoint, transition(time, 0.90, release));
  }
  const elapsed = time - release;
  const airborne = Math.min(elapsed, floorTime);
  const point = interpolate(releasePoint, rim, airborne / flight);
  point[1] += 0.5 * gravity * airborne * (flight - airborne);
  if (elapsed <= floorTime) return point;

  const rebound = elapsed - floorTime;
  const bounceUpSpeed = 0.47 * (gravity * floorTime - initialUpSpeed);
  const bounceTime = Math.min(rebound, 2 * bounceUpSpeed / gravity);
  point[1] = ballRadius + bounceUpSpeed * bounceTime - 0.5 * gravity * bounceTime ** 2;
  point[2] += 52 * rebound;
  return point;
}

const hoop = [];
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
hoop.push(["box", [0, 0.22, 21], 366, 0.4, 5, 9]);

export function freeThrowTargets(normalizedTime) {
  const time = normalizedTime * duration;
  const load = transition(time, 0.23, 0.62) - transition(time, 0.62, 1.12);
  const extend = transition(time, 0.78, release) - transition(time, 1.58, 2.15);
  const lower = transition(time, 1.72, 2.34);
  const ball = ballAt(time);
  const handBall = time < release ? ball : releasePoint;
  const shootingHand = interpolate(
    [handBall[0] - 2, handBall[1] - 12, handBall[2] - 6],
    [-19, 96, 15],
    lower,
  );
  shootingHand[2] += 7 * (transition(time, release, 1.36) - lower);
  const guideHand = interpolate(
    [handBall[0] + 12, handBall[1] - 2, handBall[2] - 4],
    [22, 99, 16],
    transition(time, 1.07, 1.61),
  );
  return {
    hip: [0, 93 - 19 * load + 5 * extend, -9 * load + 2 * extend],
    pitch: 0.06 + 0.24 * load,
    cameraPitch: 0.27,
    yaw: 2.65,
    feet: [[-15.5, 8, 5], [15.5, 8, -5]],
    heel: 0.16 * extend,
    wrists: [shootingHand, guideHand],
    shootingGrip: interpolate([0, 0.91, 0.41], [0, -0.62, 0.78], transition(time, 1.12, 1.35)),
    ball,
    gym: hoop,
    framingPoints: [[-91.5, 403.5, boardZ], [91.5, 403.5, boardZ]],
  };
}

const limit = (value) => Math.min(1, Math.max(0, value));
const ease = (t) => {
  const p = limit(t);
  return p * p * (3 - 2 * p);
};
const mix = (a, b, t) => a.map((value, axis) => value + (b[axis] - value) * t);
const ramp = (time, start, end) => ease((time - start) / (end - start));

// The elbow folds back beside the ribs. The wrist follows the ball during
// contact, then decelerates while the ball completes the bounce on its own.
export function dribbleArm(ball, hip, side, contact, extension = 0) {
  if (side !== -1 && side !== 1) throw Error("Dribbling side must be -1 or 1.");
  const reach = ramp(contact, 0, 1);
  const press = limit(extension);
  const idle = [hip[0] + side * 27, hip[1] + 9, hip[2] + 19];
  const ballWrist = [
    ball[0] - side * 2,
    ball[1] + 9,
    ball[2] - 7,
  ];
  return {
    wrist: mix(idle, ballWrist, reach),
    elbow: [side * 0.15, -0.18 - 0.21 * press, -1],
    grip: [side * 0.04, -0.17 - 0.28 * press, 0.99],
    palmNormal: [0, -0.96, -0.26],
  };
}

// Start nearly level with the hand, accelerate into the floor and decelerate
// on the way back. Bounce timing stays separate from the hand.
export function bounceHeight(phase, height, floor = 11.8) {
  const t = 2 * Math.min(phase, 1 - phase);
  return height - (height - floor) * t * t;
}

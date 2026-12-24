const limit = (value) => Math.min(1, Math.max(0, value));
const ease = (t) => {
  const p = limit(t);
  return p * p * (3 - 2 * p);
};
const mix = (a, b, t) => a.map((value, axis) => value + (b[axis] - value) * t);
const ramp = (time, start, end) => ease((time - start) / (end - start));

// The elbow folds back beside the ribs. The hand drives the ball down and
// follows it, rather than resting on top of it and being carried.
//
// It used to hold a fixed offset above the ball for as long as it was in
// contact, then return to a spot beside the hip. `extension` existed but
// only tilted the elbow and finger angles -- nothing ever moved the hand
// downward. So the hand met the ball, rode it, and lifted away: a dribble
// that looks touched rather than pushed, which is the single most obvious
// thing wrong with a dribbling animation.
//
// A real dribble has three parts. The hand presses into the ball and
// drives it at the floor. It keeps travelling after the ball has left,
// which is the follow-through. Then it waits, and gives with the ball on
// the way back up rather than slapping at it.
export function dribbleArm(ball, hip, side, contact, extension = 0) {
  if (side !== -1 && side !== 1) throw Error("Dribbling side must be -1 or 1.");
  const reach = ramp(contact, 0, 1);
  const press = limit(extension);
  const idle = [hip[0] + side * 27, hip[1] + 9, hip[2] + 19];
  // Closer to the ball while driving it: the hand is pressing, not perched.
  const ballWrist = [
    ball[0] - side * 2,
    ball[1] + 9 - 3.4 * press,
    ball[2] - 7 + 2 * press,
  ];
  // Where the hand carries on to once the ball has gone -- down and a
  // little forward, reaching after it. Without this the hand snaps back to
  // the hip the instant contact ends, which is the lift.
  const follow = [
    hip[0] + side * 24,
    hip[1] - 17,
    hip[2] + 26,
  ];
  return {
    wrist: mix(mix(idle, follow, press), ballWrist, reach),
    elbow: [side * 0.15, -0.18 - 0.30 * press, -1],
    // The fingers roll over the top of the ball as the wrist snaps down.
    grip: [side * 0.04, -0.17 - 0.52 * press, 0.99 - 0.18 * press],
    palmNormal: [0, -0.96 - 0.03 * press, -0.26 + 0.12 * press],
  };
}

// Start nearly level with the hand, accelerate into the floor and decelerate
// on the way back. Bounce timing stays separate from the hand.
export function bounceHeight(phase, height, floor = 11.8) {
  const t = 2 * Math.min(phase, 1 - phase);
  return height - (height - floor) * t * t;
}

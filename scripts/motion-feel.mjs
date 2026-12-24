// Shared motion qualities, so every drill moves like a body rather than a
// rig stepping between poses.
//
// Three things separate the two, and none of them is the easing curve --
// the drills already use a C2-continuous quintic and still read as
// robotic, because the stiffness is in the coordination:
//
//   SEQUENCE   a body unrolls from the ground up. The hips lead, the torso
//              follows, the shoulders arrive last. Driving every joint off
//              the same clock makes the whole figure move as one piece.
//   SETTLE     a limb overshoots its mark and comes back. Stopping exactly
//              on target is the most machine-like thing a rig can do.
//   LIFE       nothing alive holds perfectly still. A shallow balance sway
//              and breathing underneath everything keep the figure from
//              looking parked between key poses.

const limit = (value) => Math.max(0, Math.min(1, value));
const smootherstep = (phase) => phase ** 3 * (10 + phase * (-15 + phase * 6));
export const ramp = (time, start, end) =>
  smootherstep(limit((time - start) / (end - start)));

// A ramp that passes its target and decays back onto it.
export const settle = (time, start, end, overshoot = 0.12, period = 0.38) => {
  const base = ramp(time, start, end);
  if (time <= end || !overshoot) return base;
  const since = time - end;
  return base + overshoot * Math.exp(-since / (0.55 * period))
    * Math.sin((2 * Math.PI * since) / period);
};

// How far each link up the chain trails the one below it, in seconds.
export const CHAIN = { torso: 0.045, shoulder: 0.085, head: 0.115 };

// A shooter's eyes stay on the rim while the body works underneath them,
// so the head travels at a fraction of the chest's pitch. At full value it
// nods along with its own animation.
export const GAZE_HOLD = 0.45;

// Balance sway and breathing. The periods are deliberately unequal and
// irrational to each other, so they never beat together into one visible
// rhythm -- a body that bobs on a clean multiple of its own stride reads
// as a metronome. Amplitudes are under a centimetre.
const SWAY_PERIOD = 3.7;
const BREATH_PERIOD = 2.9;
export const idle = (time, amount = 1) => ({
  sway: amount * 0.55 * Math.sin((2 * Math.PI * time) / SWAY_PERIOD),
  drift: amount * 0.35 * Math.sin((2 * Math.PI * time) / (SWAY_PERIOD * 1.6) + 1.1),
  breath: amount * 0.30 * Math.sin((2 * Math.PI * time) / BREATH_PERIOD),
});

// Pure sines read as clockwork. Adding a second, incommensurate component
// keeps a repeated action -- a dribble, a slide, an arm swing -- from
// landing on exactly the same beat every cycle.
export const uneven = (time, period, amplitude) =>
  amplitude * (Math.sin((2 * Math.PI * time) / period)
    + 0.23 * Math.sin((2 * Math.PI * time) / (period * 0.41) + 0.7));

// The torso should answer what the limbs are doing. Given how far the hips
// have travelled since a moment ago, lean into it.
export const leanInto = (nowX, thenX, scale = 0.012) =>
  Math.max(-0.22, Math.min(0.22, (nowX - thenX) * scale));

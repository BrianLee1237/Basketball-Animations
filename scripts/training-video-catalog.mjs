import { drillId, formShotId } from "./shooting.mjs";

// Drill names match the Swish training plan. Component clips demonstrate
// one solo movement from a longer progression.
export const trainingVideos = {
  "running-stride": { drill: "Court run", motion: "teachingRun", coverage: "five continuous strides from behind" },
  "free-throw-routine": { drill: "Repeatable free-throw routine", motion: drillId, source: "free-throw-routine.mp4", coverage: "one complete rep", court: true },
  "close-range-release": { drill: "Close-range release progression", motion: formShotId, source: "close-range-release.mp4", court: true, coverage: "one close-range shooting-hand rep" },
  "weak-hand-low-dribble": { drill: "Weak-hand control", motion: "teachingLowDribble", coverage: "left-hand low-to-waist-high dribbles" },
  "change-of-direction": { drill: "Change-of-direction series", motion: "teachingCrossover", coverage: "crossover component" },
  "wall-target-chest-pass": { drill: "Wall target passing", motion: "teachingWallPass", coverage: "chest-pass component" },
  "dribble-into-pass": { drill: "Dribble into a pass", motion: "teachingDribblePass", coverage: "one solo dribble-and-pass rep" },
  "top-of-key-pull-up": { drill: "One-dribble pull-up", motion: "topKeyPullUp", coverage: "top-of-key one-dribble pull-up", court: true, arc: true },
  "footwork-into-catch": { drill: "Footwork into the catch", motion: "catchStepShot", coverage: "one step-in catch-and-shoot rep", court: true, arc: true },
  "five-spot-range": { drill: "Five-spot range practice", motion: "fiveSpotShot", coverage: "five perimeter locations, one shot at each", court: true, arc: true },
  "contain-and-recover": { drill: "Contain and recover", motion: "teachingSlide", coverage: "solo lateral footwork" },
  "controlled-closeout": { drill: "Controlled closeout", motion: "teachingCloseout", coverage: "solo closeout footwork" },
  "alternate-side-finish": { drill: "Alternate-side finishes", motion: "alternateLayup", coverage: "one outside-hand finish from each side", court: true, arc: true },
  "pivot-into-finish": { drill: "Pivot into a finish", motion: "pivotFinish", coverage: "one low-block pivot and finish", court: true, arc: true },
  "v-cut-l-cut": { drill: "V-cut and L-cut footwork", motion: "vlFootwork", coverage: "consecutive V-cut and L-cut", court: true, arc: true },
};

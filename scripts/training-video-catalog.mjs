import { drillId, formShotId } from "./shooting.mjs";

// Drill names match the Swish training plan. Component clips demonstrate
// one movement from a longer progression or partner drill.
export const trainingVideos = {
  "free-throw-routine": { drill: "Repeatable free-throw routine", motion: drillId, source: "free-throw-routine.mp4", coverage: "one complete rep", court: true },
  "close-range-release": { drill: "Close-range release progression", motion: formShotId, source: "close-range-release.mp4", court: true, coverage: "one close-range shooting-hand rep" },
  "weak-hand-low-dribble": { drill: "Weak-hand control", motion: "teachingLowDribble", coverage: "left-hand low-to-waist-high dribbles" },
  "change-of-direction": { drill: "Change-of-direction series", motion: "teachingCrossover", coverage: "crossover component" },
  "wall-target-chest-pass": { drill: "Wall target passing", motion: "teachingWallPass", coverage: "chest-pass component" },
  "dribble-into-pass": { drill: "Dribble into a pass", motion: "teachingDribblePass", coverage: "one solo dribble-and-pass rep" },
  "top-of-key-pull-up": { drill: "One-dribble pull-up", motion: "topKeyPullUp", coverage: "top-of-key one-dribble pull-up", court: true, arc: true },
  "footwork-into-catch": { drill: "Footwork into the catch", motion: "catchStepShot", coverage: "one step-in catch-and-shoot rep", court: true, arc: true },
  "cut-into-shot": { drill: "Cut into your shot", motion: "wingCutShot", coverage: "one block-to-wing cut and shot", court: true, arc: true },
  "five-spot-range": { drill: "Five-spot range practice", motion: "fiveSpotShot", coverage: "five perimeter locations, one shot at each", court: true, arc: true },
  "contain-and-recover": { drill: "Contain and recover", motion: "teachingSlide", coverage: "solo lateral footwork" },
  "controlled-closeout": { drill: "Controlled closeout", motion: "teachingCloseout", coverage: "solo closeout footwork" },
  "limited-space-one-on-one": { drill: "Limited-space one-on-one", motion: "laneAttack", coverage: "one attack against a guided defender", court: true, arc: true },
  "alternate-side-finish": { drill: "Alternate-side finishes", motion: "alternateLayup", coverage: "one outside-hand finish from each side", court: true, arc: true },
  "catch-and-finish": { drill: "Catch and finish", motion: "catchFinish", coverage: "catch, read the defender, and finish", court: true, arc: true },
  "pivot-into-finish": { drill: "Pivot into a finish", motion: "pivotFinish", coverage: "one low-block pivot and finish", court: true, arc: true },
  "two-on-one-read": { drill: "Two-on-one read", motion: "twoOnOneRead", coverage: "defender commits, then pass", court: true, arc: true },
  "v-cut-l-cut": { drill: "V-cut and L-cut footwork", motion: "vlFootwork", coverage: "consecutive V-cut and L-cut", court: true, arc: true },
  "pass-cut-fill": { drill: "Pass, cut and fill", motion: "passCutFill", coverage: "pass to wing, basket cut, fill the corner", court: true, arc: true },
  "drive-and-relocate": { drill: "Drive and relocate", motion: "driveRelocate", coverage: "relocate to the corner passing window", court: true, arc: true },
  "help-and-recover": { drill: "Help and recover", motion: "helpRecover", coverage: "show help on penetration, recover on the kick-out", court: true, arc: true },
  "advantage-two-on-one": { drill: "Advantage two-on-one", motion: "advantageRead", coverage: "defender takes the pass, then finish", court: true, arc: true },
  "guided-closeout-read": { drill: "Guided closeout read", motion: "guidedCloseout", coverage: "drive past an aggressive closeout", court: true, arc: true },
  "transition-advantage": { drill: "Transition advantage", motion: "transitionAdvantage", coverage: "two attackers advance and pass ahead", court: true, arc: true },
  "find-and-secure": { drill: "Find and secure", motion: "findSecure", coverage: "establish inside position and secure the miss", court: true, arc: true },
  "read-the-miss": { drill: "Read the miss", motion: "readMiss", coverage: "track the miss across the lane and secure it", court: true, arc: true },
};

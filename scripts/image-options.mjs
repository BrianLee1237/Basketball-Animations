import { parseArgs } from "node:util";
import { duration, flight, release, shotId, trainingCamera } from "./shooting.mjs";

export const trainingDrills = {
  "free-throw": {
    motion: shotId,
    // The dip belongs in the sequence. Without it the stills jump from a
    // half-loaded setup straight to the set, so a learner steps through a
    // free throw whose legs never bend: measured, the sampled moments
    // caught 9.6cm, 4.7cm, 0, 0 and 0 of an 18cm knee dip, and the bottom
    // of the load -- the part the whole shot is built on -- appeared in no
    // frame at all.
    moments: { setup: 0.37 / duration, dip: 0.62 / duration, set: 0.94 / duration,
      release: release / duration,
      "follow-through": 1.49 / duration, swish: (release + flight) / duration },
    framing: "court",
  },
  "form-shooting": {
    motion: "oneform",
    moments: { setup: 0.25, lift: 0.48, release: 0.55, "follow-through": 0.70 },
    framing: "athlete",
  },
  "low-dribble": {
    motion: "sideV",
    moments: { stance: 0, push: 0.13, bounce: 0.25, recover: 0.4 },
    framing: "athlete",
  },
  "chest-pass": {
    motion: "chestpass",
    moments: { setup: 0, extend: 0.22, release: 0.37, "follow-through": 0.56 },
    framing: "athlete",
  },
  "defensive-slide": {
    motion: "twoSlide",
    moments: { stance: 0.04, "push-off": 0.19, slide: 0.35, recover: 0.50 },
    framing: "athlete",
  },
};

export const imageUsage =
  `node scripts/studio.mjs image [--drill ${Object.keys(trainingDrills).join("|")}]\n` +
  "  [--moment MOMENT|all] [--size WIDTHxHEIGHT] [--framing court|athlete]";

export function imageOptions(args) {
  const { values } = parseArgs({
    args,
    options: {
      drill: { type: "string", default: "free-throw" },
      moment: { type: "string" },
      size: { type: "string", default: "1600x1200" },
      framing: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) return null;

  const { drill, size } = values;
  if (!Object.hasOwn(trainingDrills, drill)) throw Error(`Unknown drill: ${drill}`);
  const training = trainingDrills[drill];
  const { moment = "all", framing = training.framing } = values;
  if (moment !== "all" && !Object.hasOwn(training.moments, moment)) {
    throw Error(`Choose a moment for ${drill}: ${Object.keys(training.moments).join(", ")}.`);
  }
  if (!["court", "athlete"].includes(framing)) throw Error(`Unknown framing: ${framing}`);
  if (drill === "free-throw" && moment === "swish" && framing === "athlete") {
    throw Error("Use court framing to see the swish.");
  }
  const { view } = trainingCamera;
  const match = /^(\d{3,4})x(\d{3,4})$/.exec(size);
  const [width, height] = match ? match.slice(1).map(Number) : [];
  if (!match || Math.min(width, height) < 320 || Math.max(width, height) > 4096) {
    throw Error("Use WIDTHxHEIGHT with each dimension between 320 and 4096 pixels.");
  }
  const moments = Object.entries(training.moments)
    .filter(([key]) => (moment === "all" || key === moment) && (framing !== "athlete" || key !== "swish"))
    .map(([key, phase]) => ({ key, phase, name: `${drill}-${key}-${view}-${framing}-${size}.png` }));
  return {
    drill, motion: training.motion, moments, ...trainingCamera, width, height, framing,
    framingPhases: Object.entries(training.moments)
      .filter(([key]) => framing !== "athlete" || key !== "swish")
      .map(([, phase]) => phase),
    manifest: `${drill}-${moment}-${view}-${framing}-${size}.json`,
  };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingVideos } from "../scripts/training-video-catalog.mjs";

test("solo drills keep limb motion continuous within each take at 60 fps", async () => {
  const cwd = process.cwd();
  const previousCheck = process.env.CHECK_MOTION;
  try {
    process.chdir("framework");
    process.env.CHECK_MOTION = "1";
    const { figure, durations } = await import("../framework/scripts/render-drills.mjs");
    for (const { motion } of Object.values(trainingVideos)) {
      const count = Math.round(durations[motion] * 60);
      // The two finishes and the five shooting locations use separate takes.
      const takes = motion === "alternateLayup" ? 2 : motion === "fiveSpotShot" ? 5 : 1;
      const previous = new Map();
      for (let i = 0; i < count; i++) {
        if (i % (count / takes) === 0) previous.clear();
        const pose = figure(motion, i / count, true);
        for (const limb of pose.limbs) {
          for (const joint of ["wrist", "elbow", "knee", "foot"]) {
            const key = joint + limb.s;
            const point = limb[joint];
            if (motion === "teachingRun" && joint === "knee") {
              assert.ok(Math.abs(point[0] - limb.foot[0]) < 2, "knee should track the shoe lane");
            }
            const last = previous.get(key);
            const velocity = last && point.map((x, j) => x - last.point[j]);
            if (last?.velocity) {
              const delta = Math.hypot(...velocity.map((x, j) => x - last.velocity[j]));
              assert.ok(delta < 13, `${motion} frame ${i} ${key} changed velocity by ${delta} cm/frame`);
            }
            previous.set(key, { point, velocity });
          }
        }
      }
    }
  } finally {
    process.chdir(cwd);
    if (previousCheck === undefined) delete process.env.CHECK_MOTION;
    else process.env.CHECK_MOTION = previousCheck;
  }
});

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

test("crossover loads both legs, turns the chest and keeps both shoes planted", async () => {
  const { fundamentalTargets } = await import("../scripts/fundamentals.mjs");
  const id = "teachingCrossover";
  const frames = Array.from({ length: 199 }, (_, i) => fundamentalTargets(id, i / 198));
  for (const pose of frames) {
    assert.deepEqual(pose.feet, frames[0].feet);
    assert.ok(Math.abs(Math.hypot(...pose.across) - 1) < 1e-6);
  }
  for (const side of [-1, 1]) {
    assert.ok(frames.some(p => side * p.hip[0] > 12 && side * (p.shoulder[0] - p.hip[0]) > 5));
    assert.ok(frames.some(p => side * p.across[1] > 0.1 && side * p.across[2] > 0.1));
  }
});

test("free throw bounce clears the shoe and the wrist follows the push", async () => {
  const { freeThrowDrillTargets, drillDuration } = await import("../scripts/shooting.mjs");
  const at = t => freeThrowDrillTargets(t / drillDuration);
  const bounce = at(0.65);
  assert.ok(bounce.ball[0] < bounce.feet[0][0] - 12);
  assert.ok(at(0.53).wrists[0][1] < at(0.34).wrists[0][1] - 15);
  assert.ok(Math.abs(at(0.98).wrists[0][0] - at(0.98).ball[0]) < 3);
});

test("crossover alternates hands and finishes each bounce outside the stance", async () => {
  const { fundamentalTargets, fundamentalDurations } = await import("../scripts/fundamentals.mjs");
  const id = "teachingCrossover";
  const samples = Array.from({length: Math.round(fundamentalDurations[id]*60)}, (_,i) => fundamentalTargets(id,i/(fundamentalDurations[id]*60)));
  const catches = samples.filter((p,i) => i && Math.sign(p.ball[0]) !== Math.sign(samples[i-1].ball[0]));
  assert.equal(catches.length,4);
  for (const p of samples.filter(p=>p.ball[1]>69)) {
    const hand = p.ball[0] < 0 ? 0 : 1;
    assert.ok(Math.abs(p.ball[0]) > Math.abs(p.feet[hand][0]));
    assert.ok(Math.abs(p.wrists[hand][0]-p.ball[0]) < 4);
  }
});

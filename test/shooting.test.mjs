import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ballAt, drillDuration, drillLeadIn, duration, flight, freeThrowDrillTargets, freeThrowTargets, release, rim, shotId } from "../scripts/shooting.mjs";

import { trainingDrills, imageOptions } from "../scripts/image-options.mjs";

const near = (left, right, tolerance = 0.001) => assert.ok(Math.abs(left - right) <= tolerance);

test("free throw releases continuously and crosses through the rim on descent", () => {
  const dt = 0.00001;
  const atRelease = ballAt(release);
  const before = ballAt(release - dt);
  const after = ballAt(release + dt);
  atRelease.forEach((value, index) => {
    near((value - before[index]) / dt, (after[index] - value) / dt, 0.2);
  });
  const largerStep = 0.00001;
  const secondDifference = (time, axis) =>
    (ballAt(time + largerStep)[axis] - 2 * ballAt(time)[axis] + ballAt(time - largerStep)[axis]) /
    largerStep ** 2;
  near(secondDifference(release - largerStep, 1), secondDifference(release + largerStep, 1), 20);
  for (let time = 0.59; time < release - 0.01; time += 0.01) {
    assert.ok(ballAt(time + 0.01)[1] > ballAt(time)[1]);
  }
  const crossing = release + flight;
  ballAt(crossing).forEach((value, index) => near(value, rim[index]));
  assert.ok(ballAt(crossing - 0.03)[1] > rim[1]);
  assert.ok(ballAt(crossing + 0.03)[1] < rim[1]);
  for (let time = 0; time <= duration; time += 0.01) {
    assert.ok(ballAt(time)[1] >= 11.8 - 0.001);
  }
});

test("the Swysh studio exports a complete, finite free-throw scene", () => {
  execFileSync(process.execPath, ["scripts/studio.mjs", "export"], {
    cwd: new URL("../", import.meta.url),
  });
  const file = new URL(`../framework/dist/court-athlete/${shotId}.json`, import.meta.url);
  const { frames, fade } = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(frames.length, Math.round(30 * duration));
  assert.equal(fade, true);
  for (const frame of frames) {
    assert.ok(frame.bones.length > 0 && frame.bones.flat(Infinity).every(Number.isFinite));
    assert.equal(frame.props.filter((part) => part[1] === 20).length, 1);
    assert.ok(frame.props.flat().every(Number.isFinite));
    assert.equal(frame.pitch, frames[0].pitch);
    assert.equal(frame.yaw, frames[0].yaw);
    assert.ok(frame.joints[2][1] - frame.joints[1][1] > 33);
  }
  const mesh = JSON.parse(readFileSync(new URL("../framework/dist/court-athlete/mesh.json", import.meta.url), "utf8"));
  const rightUpperArm = mesh.bones.indexOf("upperarm_r");
  const elbowAngle = (frame) => {
    const elbow = frame.joints[5];
    const upper = frame.bones[rightUpperArm][0].map((value, axis) => value - elbow[axis]);
    const forearm = frame.joints[6].map((value, axis) => value - elbow[axis]);
    const cosine = upper.reduce((sum, value, axis) => sum + value * forearm[axis], 0) /
      (Math.hypot(...upper) * Math.hypot(...forearm));
    return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI;
  };
  const set = frames[Math.round((release - 0.09) * 30)];
  const followThrough = frames[Math.round((release + 0.15) * 30)];
  assert.ok(elbowAngle(set) >= 80 && elbowAngle(set) <= 105);
  assert.ok(Math.abs(set.joints[5][0] - set.joints[6][0]) < 6);
  assert.ok(elbowAngle(followThrough) > 150);
  const lastFrame = frames.at(-1);
  for (const [knee, elbow, wrist] of [[3, 5, 6], [7, 9, 10]]) {
    assert.ok(Math.abs(lastFrame.joints[elbow][0] - lastFrame.joints[wrist][0]) < 7);
    assert.ok(lastFrame.joints[wrist][1] < lastFrame.hip[1] - 2);
    assert.ok(lastFrame.joints[elbow][1] > lastFrame.joints[knee][1] + 55);
    assert.ok(Math.abs(lastFrame.joints[wrist][2] - lastFrame.hip[2]) < 10);
  }
  const shootingWrist = 6;
  const setupBall = frames[0].props.find((part) => part[1] === 20).slice(2, 5);
  const releaseFrame = frames[Math.round(release * 30) - 1];
  const releaseBall = releaseFrame.props.find((part) => part[1] === 20).slice(2, 5);
  assert.ok(releaseBall[1] - setupBall[1] > 70);
  assert.ok(Math.hypot(...releaseFrame.joints[shootingWrist].map((value, index) => value - releaseBall[index])) < 18);
});

test("drill options preserve the ordered phases for single images and sequences", () => {
  const sequence = imageOptions(["--drill", "chest-pass"]);
  const single = imageOptions(["--drill", "chest-pass", "--moment", "release"]);
  assert.deepEqual(sequence.moments.map((moment) => moment.key), ["setup", "extend", "release", "follow-through"]);
  assert.deepEqual(single.framingPhases, sequence.framingPhases);
  assert.notEqual(single.manifest, sequence.manifest);
  for (const drill of Object.keys(trainingDrills)) {
    assert.equal(imageOptions(["--drill", drill]).view, "rear");
  }
  assert.throws(() => imageOptions(["--drill", "low-dribble", "--moment", "swish"]));
  assert.throws(() => imageOptions(["--size", "5000x5000"]));
});

test("the training CLI renders distinct PNG poses and a manifest with the original rig", () => {
  const args = ["--drill", "form-shooting", "--size", "336x420"];
  const request = imageOptions(args);
  execFileSync(process.execPath, ["scripts/studio.mjs", "image", ...args], { cwd: new URL("../", import.meta.url) });
  const directory = new URL("../dist/images/", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL(request.manifest, directory), "utf8"));
  assert.deepEqual(manifest.images.map(({ moment }) => moment), ["setup", "lift", "release", "follow-through"]);
  const images = manifest.images.map(({ file }) => readFileSync(new URL(file, directory)));
  for (const png of images) {
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 336);
    assert.equal(png.readUInt32BE(20), 420);
  }
  assert.notDeepEqual(images[0], images[2]);
});

test("the free throw loads through the hips, drives up, and holds the follow-through", () => {
  const poseAt = (seconds) => freeThrowTargets(seconds / duration);
  assert.ok(poseAt(0.65).hip[1] < poseAt(0.22).hip[1] - 16);
  assert.ok(poseAt(0.88).hip[1] > poseAt(0.65).hip[1] + 8);
  assert.ok(poseAt(0.88).heels.every((angle) => angle === 0));
  assert.ok(poseAt(release).heels[0] > 0.18);
  assert.ok(poseAt(1.46).grips[0][1] < -0.45);
  assert.equal(poseAt(1.46).yaw, Math.PI);
  const set = poseAt(1.08);
  assert.ok(set.wrists[0][1] < set.ball[1] - 7);
  assert.ok(set.wrists[1][0] > set.ball[0] + 7);
  assert.ok(poseAt(1.46).wrists[0][1] > poseAt(1.46).wrists[1][1] + 30);
  const stance = poseAt(0.65);
  assert.deepEqual(stance.feet, poseAt(release).feet);
  assert.ok(stance.feet[0][2] - stance.feet[1][2] >= 5);
  assert.ok(stance.feet[0][2] - stance.feet[1][2] <= 12.7);
  assert.ok(stance.footYaws.every((angle) => angle > 0.15 && angle < 0.5));
  assert.ok(stance.across[2] < -0.15);
  assert.ok(stance.shoulder[0] - stance.hip[0] > 4);
  const launchPose = poseAt(release);
  assert.ok(launchPose.shoulder[0] > launchPose.hip[0]);
  assert.ok(launchPose.shoulder[0] - launchPose.hip[0] < stance.shoulder[0] - stance.hip[0]);
});

test("the guide hand peels away while the shooting fingers roll through release", () => {
  const poseAt = (seconds) => freeThrowTargets(seconds / duration);
  const set = poseAt(release - 0.13);
  const launch = poseAt(release);
  const flick = poseAt(release + 0.105);
  const settle = poseAt(release + 0.4);
  assert.ok(launch.wrists[1][0] - set.wrists[1][0] > 7);
  const guidePeak = poseAt(release + 0.045);
  assert.ok(guidePeak.wrists[1][1] > set.wrists[1][1] + 18);
  assert.ok(guidePeak.wrists[1][1] >= launch.wrists[1][1]);
  assert.ok(poseAt(release + 0.11).wrists[1][1] >= guidePeak.wrists[1][1] - 1);
  assert.ok(guidePeak.wrists[1][1] > settle.wrists[1][1] + 25);
  assert.ok(flick.wrists[1][1] < flick.wrists[0][1]);
  assert.ok(launch.grips[0][1] > 0.35);
  assert.ok(flick.grips[0][1] < -0.75);
  assert.ok(settle.grips[0][1] > flick.grips[0][1]);
  assert.ok(settle.wrists[0][1] > settle.wrists[1][1] + 35);
  assert.ok(flick.wrists[0][1] - settle.wrists[0][1] > 6);
  assert.ok(settle.fingerCurls[0] > 0.65);
  assert.equal(launch.fingerCurls[0], 0);
});

test("the shooting wrist rises continuously into a decelerating follow-through", () => {
  const wristAt = (time) => freeThrowTargets(time / duration).wrists[0];
  for (let time = release - 0.12; time < release + 0.07; time += 1 / 120) {
    assert.ok(wristAt(time + 1 / 120)[1] >= wristAt(time)[1]);
  }
  const dt = 0.000001;
  const launch = wristAt(release);
  const before = wristAt(release - dt);
  const after = wristAt(release + dt);
  launch.forEach((value, axis) => near((value - before[axis]) / dt, (after[axis] - value) / dt, 1));
});

test("the drill bounces once, gathers, and joins the original free throw", () => {
  const poseAt = (time) => freeThrowDrillTargets(time / drillDuration);
  assert.ok(poseAt(0.60).ball[1] > poseAt(0.65).ball[1]);
  near(poseAt(0.65).ball[1], 11.8);
  assert.ok(poseAt(0.80).ball[1] > poseAt(0.65).ball[1]);
  assert.deepEqual(poseAt(drillLeadIn), freeThrowTargets(0));
  poseAt(drillLeadIn + release + flight).ball.forEach((value, index) => near(value, rim[index]));
});

test("training movements keep the dribble above the floor and the defensive feet uncrossed", async () => {
  const { fundamentalDurations, fundamentalTargets } = await import("../scripts/fundamentals.mjs");
  for (const id of Object.keys(fundamentalDurations)) {
    for (let frame = 0; frame < 180; frame++) {
      const pose = fundamentalTargets(id, frame / 180);
      assert.ok(pose.hip.every(Number.isFinite));
      assert.ok(pose.feet[0][0] < pose.feet[1][0]);
      assert.ok(pose.feet.every((foot) => foot[1] >= 8));
      if (pose.ball) assert.ok(pose.ball[1] >= 11.8 - 0.0001);
    }
  }
  const wall = fundamentalTargets("teachingWallPass", 1 / fundamentalDurations.teachingWallPass);
  assert.ok(wall.ball[2] > 180);
  assert.ok(fundamentalTargets("teachingWallPass", 1.34 / 3).ball[2] < wall.ball[2]);
});

test("the close-range shot carries ball velocity through release and descends through the rim", async () => {
  const { formBallAt, formShotTargets, formShotDuration } = await import("../scripts/shooting.mjs");
  const dt = 0.00001;
  const at = formBallAt(release);
  const before = formBallAt(release - dt);
  const after = formBallAt(release + dt);
  at.forEach((value, axis) => near((value - before[axis]) / dt, (after[axis] - value) / dt, 0.3));
  formBallAt(release + 0.66).forEach((value, axis) => near(value, rim[axis]));
  assert.ok(formBallAt(release + 0.67)[1] < rim[1]);
  const pose = formShotTargets(release / formShotDuration);
  assert.ok(pose.wrists[0][1] - pose.wrists[1][1] > 80);
  for (let frame = 0; frame < 192; frame++) {
    const sample = formShotTargets(frame / 192);
    assert.ok(sample.wrists[1][1] < sample.hip[1]);
  }
});

test("the top-of-key pull-up crosses the real arc, plants both feet, and lands a shot at the rim", async () => {
  const { movingShotTargets, movingShotDurations, trainingCourt } = await import("../scripts/shooting.mjs");
  const id = "topKeyPullUp";
  const at = (time) => movingShotTargets(id, time / movingShotDurations[id]);
  const range = ([x, , z]) => Math.hypot(x, z - trainingCourt.hoopZ);
  assert.ok(range(at(0).hip) > trainingCourt.threePointRadius);
  assert.ok(range(at(1.04).hip) < trainingCourt.threePointRadius);
  assert.deepEqual(at(1.02).feet, at(1.18).feet);
  assert.ok(at(1.55).feet.every((foot) => foot[1] > 8));
  at(1.02 + 0.45 + 0.99).ball.forEach((v, axis) => near(v, rim[axis]));
});

test("five-spot shooting uses five distinct perimeter locations", async () => {
  const { movingShotTargets, movingShotDurations, trainingCourt } = await import("../scripts/shooting.mjs");
  const id = "fiveSpotShot";
  const duration = movingShotDurations[id];
  const locations = Array.from({ length: 5 }, (_, index) => movingShotTargets(id, (index + 0.1) / 5).hip);
  assert.equal(new Set(locations.map(([x]) => x)).size, 5);
  assert.ok(locations.every(([x, , z]) => Math.hypot(x, z - trainingCourt.hoopZ) >= trainingCourt.threePointRadius - 42));
  assert.equal(duration, 15);
});

test("partner scenarios produce finite poses and an opposing player where required", async () => {
  const { courtDrillTargets, courtDrillDurations } = await import("../scripts/court-drills.mjs");
  for (const id of Object.keys(courtDrillDurations)) {
    for (let i = 0; i < 60; i++) {
      const pose = courtDrillTargets(id, i / 60);
      const players = [pose, ...pose.partners];
      assert.ok(players.flatMap(({ hip, feet, wrists }) => [hip, ...feet, ...wrists]).flat().every(Number.isFinite));
    }
  }
  assert.equal(courtDrillTargets("twoOnOneRead", 0.35).partners.filter((pose) => pose.defending).length, 1);
});

test("pull-up guide hand gathers smoothly without a one-frame elbow flare", async () => {
  const { movingShotTargets, movingShotDurations } = await import("../scripts/shooting.mjs");
  const id = "topKeyPullUp";
  const at = (t) => movingShotTargets(id, t / movingShotDurations[id]);
  const start = at(0);
  const dip = at(0.52);
  const plant = at(1.02);
  assert.ok(dip.hip[1] < start.hip[1] - 8);
  const progress = (dip.hip[2] - start.hip[2]) / (plant.hip[2] - start.hip[2]);
  assert.ok(Math.abs(dip.hip[0] - start.hip[0] - progress * (plant.hip[0] - start.hip[0])) > 20);
  const guideAt = (t) => at(t).wrists[1];
  for (let frame = 35; frame < 94; frame++) {
    const t = frame / 60;
    const left = guideAt(t - 0.00001);
    const right = guideAt(t + 0.00001);
    assert.ok(Math.hypot(...right.map((value, i) => value - left[i])) < 0.03);
  }
});

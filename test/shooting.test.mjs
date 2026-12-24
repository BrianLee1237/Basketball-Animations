import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ballAt, duration, flight, release, rim, shotId } from "../scripts/shooting.mjs";

const near = (left, right, tolerance = 0.001) => assert.ok(Math.abs(left - right) <= tolerance);

test("free throw releases continuously and crosses through the rim on descent", () => {
  ballAt(release - 0.0001).forEach((value, index) => near(value, ballAt(release)[index]));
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
  }
  const shootingWrist = 3 + 3;
  const setupBall = frames[0].props.find((part) => part[1] === 20).slice(2, 5);
  const releaseFrame = frames[Math.floor(release * 30)];
  const releaseBall = releaseFrame.props.find((part) => part[1] === 20).slice(2, 5);
  assert.ok(releaseBall[1] - setupBall[1] > 80);
  assert.ok(Math.hypot(...releaseFrame.joints[shootingWrist].map((value, index) => value - releaseBall[index])) < 18);
});

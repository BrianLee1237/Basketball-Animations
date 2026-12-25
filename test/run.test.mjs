import { test } from "node:test";
import assert from "node:assert/strict";
import { runTargets } from "../scripts/running.mjs";

test("sprint loops at the same pose and keeps the athlete's proportions", () => {
  const length = (a,b) => Math.hypot(...a.map((v,i) => v - b[i]));
  for (let i = 0; i < 38; i++) {
    const p = runTargets(i / 38);
    const next = runTargets(1 + i / 38);
    for (const key of ["hip","shoulder","across"]) assert.ok(length(p[key], next[key]) < 1e-6);
    for (const side of [0,1]) {
      for (const key of ["feet","elbows","wrists"]) assert.ok(length(p[key][side],next[key][side]) < 1e-6);
      assert.ok(Math.abs(length(p.wrists[side],p.elbows[side])-31) < 1e-6);
      assert.ok(p.feet[side][1] >= 8);
    }
  }
});

test("support foot stays in its lane through stance and arms oppose the legs", () => {
  const start = runTargets(0);
  for (let i = 0; i < 12; i++) {
    const p = runTargets(i / 36);
    assert.equal(p.feet[0][0], start.feet[0][0]);
    assert.ok(Math.abs(p.feet[0][2] + i * 330 / 60 - start.feet[0][2]) < 1e-6);
  }
  assert.ok(start.wrists[1][2] > start.wrists[0][2]);
  assert.ok(runTargets(0.5).wrists[0][2] > runTargets(0.5).wrists[1][2]);
});

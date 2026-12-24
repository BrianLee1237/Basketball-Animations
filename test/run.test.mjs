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

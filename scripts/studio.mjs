import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { shotId } from "./shooting.mjs";

const framework = fileURLToPath(new URL("../framework/", import.meta.url));
const output = fileURLToPath(new URL("../dist/videos/", import.meta.url));

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: framework, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const [action, ...shots] = process.argv.slice(2);
if (!["setup", "export", "render"].includes(action) || (action === "setup" && shots.length)) {
  console.error("Usage: npm run setup | npm run export -- [motion] | npm run render -- [motion]");
  process.exit(2);
}
const motions = shots.length ? shots : [shotId];

run(process.execPath, ["scripts/prepare-athlete.mjs"]);
if (action !== "setup") run(process.execPath, ["scripts/studio.mjs", ...motions]);
if (action === "render") {
  run(process.env.PYTHON || "python3", ["scripts/studio.py", ...motions], { ...process.env, OUTPUT: output });
}

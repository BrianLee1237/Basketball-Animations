import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { imageOptions, imageUsage } from "./image-options.mjs";
import { shotId } from "./shooting.mjs";

const framework = fileURLToPath(new URL("../framework/", import.meta.url));
const output = fileURLToPath(new URL("../dist/videos/", import.meta.url));

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: framework, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const [action, ...args] = process.argv.slice(2);
if (!["setup", "export", "render", "image"].includes(action) || (action === "setup" && args.length)) {
  console.error("Usage: npm run setup | npm run export -- [motion] | npm run render -- [motion]");
  console.error(imageUsage);
  process.exit(2);
}
let image;
if (action === "image") {
  try {
    image = imageOptions(args);
  } catch (error) {
    console.error(error.message);
    console.error(imageUsage);
    process.exit(2);
  }
  if (!image) {
    console.log(imageUsage);
    process.exit(0);
  }
}
run(process.execPath, ["scripts/prepare-athlete.mjs"]);
if (image) {
  const imageDir = fileURLToPath(new URL("../dist/images/", import.meta.url));
  run(process.execPath, ["../scripts/training-images.mjs", JSON.stringify(image), imageDir], {
    ...process.env,
    OUTPUT: imageDir,
  });
} else if (action !== "setup") {
  const motions = args.length ? args : [shotId];
  run(process.execPath, ["scripts/studio.mjs", ...motions]);
  if (action === "render") {
    run(process.env.PYTHON || "python3", ["scripts/studio.py", ...motions], { ...process.env, OUTPUT: output });
  }
}

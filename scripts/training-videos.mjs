import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { finished } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { trainingCamera } from "./shooting.mjs";
import { trainingVideos } from "./training-video-catalog.mjs";

const requested = process.argv.slice(2);
if (requested.includes("--help")) {
  console.log("Usage: node scripts/training-videos.mjs [clip-id ...]");
  console.log(Object.keys(trainingVideos).join("\n"));
  process.exit(0);
}
const ids = [...new Set(requested.length ? requested : Object.keys(trainingVideos))];
for (const id of ids) {
  if (!Object.hasOwn(trainingVideos, id)) throw Error(`Unknown clip: ${id}`);
}

const framework = fileURLToPath(new URL("../framework/", import.meta.url));
const output = fileURLToPath(new URL("../dist/training-videos/", import.meta.url));
const encoder = process.env.FFMPEG || "ffmpeg";
const dimensions = { width: 1280, height: 960 };
const fps = 60;
const setup = spawnSync(process.execPath, ["scripts/prepare-athlete.mjs"], { cwd: framework, stdio: "inherit" });
if (setup.error) throw setup.error;
if (setup.status !== 0) throw Error("Athlete setup failed.");
process.chdir(framework);
process.env.CHECK_MOTION = "1";
process.env.OUTPUT = output;
const { durations, trainingFrames } = await import("../framework/scripts/render-drills.mjs");
mkdirSync(output, { recursive: true });

async function render(id, entry) {
  const framesPerRep = Math.round(durations[entry.motion] * fps);
  if (!framesPerRep) throw Error(`Unknown library motion: ${entry.motion}`);
  const repeat = entry.repeat ?? 1;
  const moments = Array.from({ length: framesPerRep }, (_, index) => ({ phase: index / framesPerRep }));
  const file = `${id}.mp4`;
  const temporary = join(output, `.${id}.${process.pid}.mp4`);
  const metadata = { id, drill: entry.drill, coverage: entry.coverage, file, duration: framesPerRep * repeat / fps };
  if (entry.source) {
    copyFileSync(new URL(`../assets/training-videos/${entry.source}`, import.meta.url), temporary);
    renameSync(temporary, join(output, file));
    return metadata;
  }
  const child = spawn(encoder, [
    "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "rgb24",
    "-video_size", `${dimensions.width}x${dimensions.height}`, "-framerate", String(fps), "-i", "pipe:0",
    "-an", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", temporary,
  ], { stdio: ["pipe", "ignore", "inherit"] });
  const exited = once(child, "close");
  exited.catch(() => {});
  const input = finished(child.stdin);
  input.catch(() => {});
  try {
    for (let rep = 0; rep < repeat; rep++) {
      for (const { pixels } of trainingFrames({
        ...trainingCamera, ...dimensions,
        motion: entry.motion, moments, framingPhases: moments.map(({ phase }) => phase),
        pitch: entry.arc ? 0.17 : -0.065, padding: entry.court ? 29 : 34,
        framing: entry.court ? "court" : "athlete", showThreePointLine: entry.arc ?? false,
      })) {
        if (!child.stdin.write(Buffer.from(pixels))) await Promise.race([once(child.stdin, "drain"), input]);
      }
    }
    child.stdin.end();
    await input;
    const [code] = await exited;
    if (code !== 0) throw Error(`FFmpeg failed for ${id} (exit ${code}).`);
    renameSync(temporary, join(output, file));
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    rmSync(temporary, { force: true });
  }
  return metadata;
}

const clips = [];
for (const id of ids) {
  clips.push(await render(id, trainingVideos[id]));
  console.log(join(output, clips.at(-1).file));
}
const manifest = !requested.length ? "manifest.json" : `manifest-${ids[0]}${ids.length === 1 ? "" : "-selection"}.json`;
writeFileSync(join(output, manifest), JSON.stringify({ view: "rear", fps, ...dimensions, clips }, null, 2) + "\n");

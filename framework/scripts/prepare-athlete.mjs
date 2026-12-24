// Development-only source data for regenerating the workout MP4s. No runtime requests.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const root =
  "https://raw.githubusercontent.com/makehumancommunity/mpfb2/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/";
const files = {
  "3dobjs/base.obj": "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c",
  "rigs/standard/rig.game_engine.json": "b324ddb4b707721c19630bfadb87c3e3b38eed3b6e4590bb3cead43ea918f799",
  "rigs/standard/weights.game_engine.json":
    "9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473",
  "targets/macrodetails/african-male-young.target.gz":
    "05ed84d6df36e788cdfa8da0be15376850524b960cf2f17f3e592b9cf7d21c85",
  "targets/macrodetails/universal-male-young-maxmuscle-averageweight.target.gz":
    "833caafc302bd9306de494f32ee1bc51d3a2e6641183329b031ac06ef0f4277e",
};
mkdirSync("dist/court-athlete", { recursive: true });
for (const [path, sha] of Object.entries(files)) {
  const filename = path.split("/").at(-1);
  let bytes;
  if (process.argv.includes("--fetch")) {
    const response = await fetch(root + path);
    if (!response.ok) throw Error("Missing athlete data " + path);
    bytes = Buffer.from(await response.arrayBuffer());
  } else {
    bytes = readFileSync("athlete/" + filename);
  }
  if (createHash("sha256").update(bytes).digest("hex") !== sha) throw Error("Unexpected data for " + path);
  writeFileSync("dist/court-athlete/" + path.split("/").at(-1), bytes);
}

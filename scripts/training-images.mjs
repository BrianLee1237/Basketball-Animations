import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";

function chunk(type, body) {
  const typeAndBody = Buffer.concat([Buffer.from(type), body]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(body.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndBody));
  return Buffer.concat([size, typeAndBody, checksum]);
}

function rgbPng(width, height, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = width * 3;
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    pixels.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const [options, output] = process.argv.slice(2);
const request = JSON.parse(options);
process.env.CHECK_MOTION = "1";
const { trainingFrames } = await import("../framework/scripts/render-drills.mjs");
mkdirSync(output, { recursive: true });

for (const { moment, pixels } of trainingFrames(request)) {
  const path = join(output, moment.name);
  writeFileSync(path, rgbPng(request.width, request.height, pixels));
  console.log(path);
}
const manifest = join(output, request.manifest);
writeFileSync(manifest, JSON.stringify({
  drill: request.drill,
  view: request.view,
  framing: request.framing,
  width: request.width,
  height: request.height,
  images: request.moments.map(({ key, name }) => ({ moment: key, file: name })),
}, null, 2) + "\n");

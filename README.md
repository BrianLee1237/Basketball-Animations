# Basketball Animations

The Swysh 3D animation studio adapted for basketball shooting. The first motion is a right-handed free throw seen from behind the shooter, with a set, release, follow-through, swish, and bounce.

The renderer produces a silent 960 × 720 H.264 MP4 at 30 fps and a PNG still. The motion is authored in centimetres and seconds, with Y up and +Z toward the basket. The ball follows a gravity-based flight path through a 10-foot rim. Motion and timing can be edited in [scripts/shooting.mjs](scripts/shooting.mjs).

## Export the free throw

Run from the repository root with Node.js 22 or later.

```sh
node scripts/studio.mjs export
node --test
```

The pose export stages the athlete automatically and writes the shared mesh and scene into `framework/dist/court-athlete/`. The tests check the ball's release, descent through the rim, and integration with the studio's pose exporter.

## Render an MP4

Use a machine with a standalone OpenGL 4.3 context, Python, and FFmpeg with libx264. Native macOS OpenGL tops out at 4.1, so use a compatible Linux or Windows renderer.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r framework/requirements.txt
PYTHON="$PWD/.venv/bin/python" node scripts/studio.mjs render
```

For a headless Linux EGL context, set `GL_BACKEND=egl`. For a single still, set `PREVIEW=0.37`. The output goes to `dist/videos/`.

## Framework credit

The rig, motion engine, renderer, and required asset inputs were copied with the maintainer's permission from [vtattala/swysh-workout-animations at 1c61edd](https://github.com/vtattala/swysh-workout-animations/tree/1c61eddfdef21969b920bd936419c8ff8db2a169). The MakeHuman MPFB inputs in `framework/athlete/` are covered by the [upstream CC0 asset notice](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.ASSETS.md).

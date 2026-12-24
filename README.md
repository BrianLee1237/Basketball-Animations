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

## Generate training images

Use Node.js 22.2 or later. The image path runs the studio’s software renderer and uses the same Swysh athlete mesh and motion system. It writes PNGs and an ordered JSON manifest under `dist/images/`.

```sh
# Generate the full free-throw sequence
node scripts/studio.mjs image

# Generate a single pose with a close view of the shooting form
node scripts/studio.mjs image --drill free-throw --moment release --framing athlete

# Generate a dribbling sequence in portrait format
node scripts/studio.mjs image --drill low-dribble --size 1200x1600
```

| Drill | Moments |
| --- | --- |
| `free-throw` | setup, set, release, follow-through, swish |
| `form-shooting` | setup, lift, release, follow-through |
| `low-dribble` | stance, push, bounce, recover |
| `chest-pass` | setup, extend, release, follow-through |
| `defensive-slide` | stance, push-off, slide, recover |

Training images use a rear camera. Use `--framing court\|athlete` to switch between a wide view and a close view. The default output is 1600 × 1200. Each drill keeps the same framing between poses so the images can be used as a step-by-step sequence.

The free-throw demonstration uses a modest shooting-foot lead, a compact set point, and a one-handed release. The stance and timing references are [Jr. NBA’s free-throw guide](https://www.jrnbaleagues.com/resources/how-to-shoot-a-free-throw/), [Jr. NBA’s shooting fundamentals](https://jr.nba.com/shooting/), and [reporting on Stephen Curry’s free-throw routine](https://www.sfchronicle.com/warriors/article/How-Warriors-Steph-Curry-became-the-best-15837363.php). The rig checks measure the authored animation’s joint positions and release timing.

To export the full one-dribble free-throw drill, run `node scripts/studio.mjs export oneDribbleFreeThrow`. Pass the same motion name to the `render` command to bake the video on a compatible renderer.

## Generate training-plan videos

`node scripts/training-videos.mjs` renders the training-plan clips with the original Swysh athlete at 1280 × 960 and 60 fps from a fixed rear camera. This uses the software renderer and needs FFmpeg with libx264. Set `FFMPEG` to an executable path if it is outside your PATH.

Pass clip IDs to render just those movements. Use `--help` to list them. Find the silent MP4s and JSON manifest in `dist/training-videos/`. The manifest records the training-plan drill name and the part of the drill demonstrated by each clip. The approved free throw and one-hand form shot are copied from `assets/training-videos/` so a batch run preserves the reviewed clips. [The video catalog](scripts/training-video-catalog.mjs) defines the mappings.

### Court movement references

- The top-of-key pull-up starts outside the arc and moves to a balanced midrange stop. [Jr. NBA one-dribble shooting progression](https://jr.nba.com/basketball-practice-plans/starter/page/10/) · [CJ McCollum pull-up demonstration](https://www.youtube.com/watch?v=Auzwv0cDHIc)
- Defensive slides use short lateral steps, a low base, and active arms. [USA Basketball Youth Development Guidebook](https://bournema.myrec.com/documents/usa_basketball_youth_development_guidebook.pdf#page=56) · [Jr. NBA defensive stance](https://jr.nba.com/basketball-practice-plans/rookie/page/4/#)
- The training video catalog includes solo drills. Marker-based footwork and wall passing can be practiced without a partner.

The top-of-key pull-up uses a low, curved dribble into a compact two-hand gather. [C.J. McCollum’s Jr. NBA pull-up demonstration](https://jr.nba.com/video/the-shot-fake-1-dribble-pull-up-drill/) · [Jr. NBA dribbling fundamentals](https://www.jrnbaleagues.com/resources/how-to-dribble-a-basketball/)

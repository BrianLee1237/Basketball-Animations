// Kinemiq v1.0 Run_sprint.glb (CC0). Joint centres in cm, with forward
// travel removed. Keep the Swish mesh, limb lengths and relaxed fists.
import clip from "./motions/kinemiq-sprint.json" with { type: "json" };

const keys = clip.joints.pelvis.length;
export const strideTime = keys / clip.fps;
const add = (a,b) => a.map((x,i) => x + b[i]);
const sub = (a,b) => a.map((x,i) => x - b[i]);
const scale = (v,k) => v.map(x => x*k);
const unit = v => scale(v, 1 / Math.hypot(...v));
const extend = (start, vector, length) => add(start, scale(unit(vector), length));

// Wrap tangents over the seam so the 30 Hz source plays continuously at 60 Hz.
function sample(name, phase) {
  const track = clip.joints[name];
  const frame = phase * keys;
  const index = Math.floor(frame);
  const u = frame - index;
  const [a,b,c,d] = [-1,0,1,2].map(i => track[(index + i + keys) % keys]);
  return b.map((x,i) => x + 0.5*u*(c[i]-a[i] + u*(2*a[i]-5*x+4*c[i]-d[i]+u*(3*(x-c[i])+d[i]-a[i]))));
}

export function runTargets(phase) {
  // A centred filter softens the source's abrupt ankle and wrist keys
  // without moving the contact beat later in the stride.
  const joint = name => {
    const current = sample(name, phase);
    const prev = sample(name, phase - 1 / keys);
    const next = sample(name, phase + 1 / keys);
    return current.map((v,i) => 0.5*v + 0.25*(prev[i]+next[i]));
  };
  const root = joint("pelvis");
  const hip = [root[0], 86 + 0.51 * (root[1] - 86), 0];
  const spine = sub(joint("neck_01"),root);
  const shoulder = extend(hip,[spine[0],spine[1],spine[2]*0.63],53);
  const axis = sub(joint("upperarm_l"),joint("upperarm_r"));
  const across = unit([axis[0],axis[1]*0.6,axis[2]*0.68]);
  const pelvis = [], knees = [], feet = [], heels = [], elbows = [], wrists = [], grips = [], palmNormals = [];
  for (const [s, suffix] of [[-1,"_r"],[1,"_l"]]) {
    const bone = (a,b) => sub(joint(b+suffix),joint(a+suffix));
    const socket = extend(hip,sub(joint("thigh"+suffix),root),9);
    const knee = extend(socket,bone("thigh","calf"),44.6);
    const ankle = extend(knee,bone("calf","foot"),44.6);
    const toe = bone("foot","ball");
    const heel = 0.85 * (Math.atan2(-toe[1],toe[2]) - 0.29);
    pelvis.push(socket);
    feet.push([ankle[0],Math.max(8,ankle[1] - 5),ankle[2]]);
    heels.push(heel);
    // Retain the source knee plane after adapting the shoe to our floor.
    knees.push(sub(knee,scale(add(socket,feet.at(-1)),0.5)));
    const arm = add(shoulder,scale(across,20*s));
    const upper = bone("upperarm","lowerarm");
    const elbow = extend(arm,[upper[0]*0.48,upper[1],upper[2]],31);
    const lower = bone("lowerarm","hand");
    const forearm = unit([lower[0]*0.52,lower[1],lower[2]]);
    elbows.push(elbow);
    wrists.push(add(elbow,scale(forearm,31)));
    grips.push(forearm);
    palmNormals.push([-s, -0.2*forearm[2], 0.2*forearm[1]]);
  }
  return {
    hip, shoulder, across, pelvis, pitch: 0.34, face: [0,1,0.08],
    feet, heels, kneeGuides: knees, footYaws: [-0.07,0.07], wrists, elbows, grips,
    palmNormals, closedHands: true, elbowGuides: [null,null], props: [],
  };
}

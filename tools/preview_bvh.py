import sys, math, os
import numpy as np
from PIL import Image, ImageDraw

def parse(path):
    toks = open(path).read().split()
    i = 0; joints = []; stack = []
    def nxt():
        nonlocal i; v = toks[i]; i += 1; return v
    while i < len(toks):
        t = nxt()
        if t in ("ROOT", "JOINT", "End"):
            name = nxt()
            if t == "End": name = joints[stack[-1]][0] + "_end"
            idx = len(joints)
            joints.append([name, stack[-1] if stack else -1, (0,0,0), []])
            stack.append(idx)
        elif t == "OFFSET":
            o = (float(nxt()), float(nxt()), float(nxt()))
            joints[stack[-1]][2] = o
        elif t == "CHANNELS":
            n = int(nxt()); joints[stack[-1]][3] = [nxt() for _ in range(n)]
        elif t == "}":
            stack.pop()
        elif t == "MOTION":
            nxt(); nframes = int(nxt()); nxt(); nxt(); ftime = float(nxt())
            vals = [float(nxt()) for _ in range(nframes * sum(len(j[3]) for j in joints))]
            total = sum(len(j[3]) for j in joints)
            return joints, np.array(vals).reshape(nframes, total), ftime
    raise SystemExit("no MOTION")

def rot(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    if axis == "X": return np.array([[1,0,0],[0,c,-s],[0,s,c]])
    if axis == "Y": return np.array([[c,0,s],[0,1,0],[-s,0,c]])
    return np.array([[c,-s,0],[s,c,0],[0,0,1]])

def fk(joints, frame):
    pos = [None]*len(joints); rots = [None]*len(joints); k = 0
    for idx,(name,parent,off,ch) in enumerate(joints):
        t = np.array(off, float); R = np.eye(3)
        for c in ch:
            v = frame[k]; k += 1
            if c.endswith("position"):
                t = t + np.array([v if c[0]=="X" else 0, v if c[0]=="Y" else 0, v if c[0]=="Z" else 0])
            else:
                R = R @ rot(c[0], v)
        if parent < 0:
            pos[idx] = t; rots[idx] = R
        else:
            pos[idx] = pos[parent] + rots[parent] @ np.array(off, float)
            rots[idx] = rots[parent] @ R
    return pos

def main():
    src, out, fps, every = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    joints, motion, ftime = parse(src)
    os.makedirs(out, exist_ok=True)
    frames = range(0, len(motion), every)
    allp = [fk(joints, motion[f]) for f in frames]
    pts = np.array([p for fr in allp for p in fr])
    W,H = 720, 720
    # Fit the whole clip's bounding box, with the 3/4 view applied FIRST so
    # the projected extent is what gets fitted, not the raw one.
    def view(p):
        return (p[0]*math.cos(0.5) + p[2]*math.sin(0.5), p[1])
    vp = np.array([view(p) for p in pts])
    vlo, vhi = vp.min(0), vp.max(0)
    vctr = (vlo+vhi)/2
    scale = min(W*0.86/max(vhi[0]-vlo[0], 1e-6), H*0.90/max(vhi[1]-vlo[1], 1e-6))
    for n,fr in enumerate(allp):
        im = Image.new("RGB",(W,H),(16,20,30)); d = ImageDraw.Draw(im)
        def proj(p):
            vx, vy = view(p)
            return (W/2 + (vx-vctr[0])*scale, H/2 - (vy-vctr[1])*scale)
        for idx,(name,parent,off,ch) in enumerate(joints):
            if parent < 0: continue
            a,b = proj(fr[parent]), proj(fr[idx])
            lower = any(s in name for s in ("Leg","Foot","Toe"))
            col = (120,190,255) if lower else (255,150,70)
            d.line([a,b], fill=col, width=5)
        for idx in range(len(joints)):
            x,y = proj(fr[idx]); d.ellipse([x-3,y-3,x+3,y+3], fill=(245,245,255))
        im.save(f"{out}/f{n:04d}.png")
    print(f"wrote {len(allp)} frames from {len(motion)} at {1/ftime:.0f}fps source")

if __name__ == "__main__":
    main()

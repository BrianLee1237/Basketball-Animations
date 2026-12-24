"""Audit the posed mesh before floor clipping: weights, selected ball arcs and shoulder strain.
Run following studio.mjs, with movement ids as arguments. Distances in cm.
"""
import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
import json
from pathlib import Path
import sys
import numpy as np
from shoulder_seam import ShoulderSeam

root=Path("dist/court-athlete")
mesh=json.loads((root/"mesh.json").read_text())
bones=mesh["bones"]
weights=np.zeros((len(mesh["rest"]),len(bones),4),np.float32)
for vertex,bind in mesh["data"]:
    for bone,w,u,x,z in bind:
        if bone.startswith("hand"):
            u=min(1.55,u)
        weights[vertex,bones.index(bone)] += np.array([1,u,x,z])*w

def select(prefixes):
    mask=weights[:,[i for i,b in enumerate(bones) if b.startswith(prefixes)],0].sum(1)>.55
    return np.ascontiguousarray(weights[mask].reshape((mask.sum(),-1)))

legs=select(("thigh","calf"))
face=select("head")
# The two-handed ball must clear the face, trunk and legs throughout
# the held arc, release, and pickup. Hand contact is intentional.
body_indices = weights[:,[i for i,b in enumerate(bones) if b.startswith(("thigh","calf","trunk","head"))],0].sum(1)>.55
seams = ShoulderSeam(mesh)
bind = weights.reshape((len(weights),-1))
ball_arcs={"swingchop","chop","slam","sideslam","bsc403","bsc319","bsc411","bsc412","bsc413","bsc424","bsc425"}

def clearance(points,parts):
    # Exact signed distance to each finite cylinder (conservative rectangular lip).
    v=points-parts[:,None,2:5]
    axis=parts[:,8:11]
    half=np.linalg.norm(axis,axis=1,keepdims=True)
    axial=np.abs(np.einsum("ijk,ik->ij",v,axis/half))
    d=np.sqrt(np.maximum(0,np.einsum("ijk,ijk->ij",v,v)-axial**2))
    d-=np.linalg.norm(parts[:,5:8],axis=1,keepdims=True)
    h=axial-half
    return float(np.min(np.hypot(np.maximum(d,0),np.maximum(h,0))+np.minimum(0,np.maximum(d,h))))

def check(name):
    clip=json.loads((root/(name+".json")).read_text())
    low=1000
    when=-1
    floor=1000
    count=0
    ball_gap=1000
    strain=relieved=0.
    for i,f in enumerate(clip["frames"]):
        M=np.float32(f["bones"]).reshape((-1,3))
        if not np.isfinite(M).all():
            raise ValueError(f"{name}: invalid rig")
        floor=min(floor,float((face@M)[:,1].min()))
        props=np.float32(f["props"])
        torso=M[seams.spine]
        elevated=any(M[k]@torso > .66*np.linalg.norm(M[k])*np.linalg.norm(torso) for k,*_ in seams.sides)
        if elevated or name in ball_arcs:
            surface=bind@M
            def peak():
                return max(float((np.linalg.norm(surface[a]-surface[b],axis=1)/np.maximum(rest,.7)).max()) for _,a,b,rest in seams.sides)
            if elevated:
                strain=max(strain,peak())
                seams.relax(surface,M)
                relieved=max(relieved,peak())
        if name in ball_arcs:
            balls=props[(props[:,0]==1)&(props[:,1]==10)&(props[:,5]>=11)]
            if len(balls)!=1:
                raise ValueError(f"{name}:{i}: missing ball")
            b=balls[0]
            if b[3]-b[5]<-.01:
                raise ValueError(f"{name}:{i}: ball below the court")
            gap=np.min(np.linalg.norm(surface[body_indices]-b[2:5],axis=1))-b[5]
            if gap<ball_gap:
                ball_gap=float(gap)
                moment=i
        # Main plates and the protruding inner hub are emitted as material 6.
        radii=(props[:,5:8]**2).sum(axis=1)
        plates=props[(props[:,0]==0)&(props[:,1]==6)&(np.abs(radii-8.1**2)<.01)]
        if not len(plates):
            continue
        count+=1
        d=clearance(legs@M,plates)
        if d<low:
            low=d
            when=i
    if relieved>strain+.001 or (name in {"flKneelOverhead","flSidePlankReach"} and relieved>.9*strain):
        raise ValueError(f"{name}: shoulder-seam stretch {strain:.2f} -> {relieved:.2f}")
    if ball_gap<0:
        raise ValueError(f"{name}:{moment}: ball penetrates by {-ball_gap:.2f} cm")
    return {"before":round(strain,3),"after":round(relieved,3),"ballGap":round(ball_gap,2) if name in ball_arcs else None,
            "dumbbellFrames":count,"minClearance":round(low,2) if count else None,
            "frame":when,"faceHeight":round(floor,2)}

if __name__=="__main__":
    if len(sys.argv)<2:
        raise SystemExit("Provide one or more rendered exercise ids")
    results={name:check(name) for name in sys.argv[1:]}
    bad={name:row for name,row in results.items() if
         row["dumbbellFrames"] and row["minClearance"]<0 or row["faceHeight"]<0}
    print(json.dumps(results))
    if bad:
        raise SystemExit(1)

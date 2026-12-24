"""Bake studio demonstrations on OpenGL 4.3. Run the JS pose export first."""
import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
import math, json, subprocess, sys, time
from pathlib import Path
import moderngl as gl
import numpy as np
from shoulder_seam import ShoulderSeam

root=Path('dist/court-athlete')
dest=Path(os.environ.get('OUTPUT','assets/workouts'))
dest.mkdir(exist_ok=True,parents=True)
context_options = {'backend': os.environ['GL_BACKEND']} if os.getenv('GL_BACKEND') else {}
C=gl.create_context(standalone=True,require=430,**context_options)
print(C.info['GL_RENDERER'],flush=True)
mesh=json.loads((root/'mesh.json').read_text())
bone=mesh['bones']
seams=ShoulderSeam(mesh)
rest=np.array(mesh['rest'],dtype='f')
shape=np.zeros((len(rest),len(bone),4),dtype='f')
for i,bind in mesh['data']:
 for k,w,u,x,z in bind:
  if k.startswith("hand"): u=min(1.55,u)
  shape[i,bone.index(k)]+=np.asarray([1,u,x,z])*w
shape=shape.reshape(len(rest),-1)
triangles=np.asarray(mesh['indices'],dtype='i')
adj=[[] for _ in range(len(rest))]
for i,j,k in triangles:
 adj[i].append([j,k]);adj[j].append([k,i]);adj[k].append([i,j])
ranges=[]
flat=[]
for ns in adj:
 ranges.append([len(flat),len(ns)])
 flat.extend(ns)
C.buffer(np.int32(ranges)).bind_to_storage_buffer(1)
C.buffer(np.int32(flat)).bind_to_storage_buffer(2)
points=C.buffer(reserve=16*len(rest),dynamic=True)
points.bind_to_storage_buffer(0)
normals=C.buffer(reserve=16*len(rest))
normals.bind_to_storage_buffer(3)
compute=C.compute_shader("""#version 430
layout(local_size_x=128) in;
layout(std430,binding=0) readonly buffer P {vec4 positions[];};
layout(std430,binding=1) readonly buffer R {ivec2 range[];};
layout(std430,binding=2) readonly buffer A {ivec2 adjacent[];};
layout(std430,binding=3) writeonly buffer N {vec4 normals[];};
void main(){
 int i=int(gl_GlobalInvocationID.x);
 if(i>=range.length())return;
 vec3 p=positions[i].xyz,n=vec3(0.);
 for(int k=0;k<range[i].y;k++){
  ivec2 q=adjacent[range[i].x+k];
  n+=cross(positions[q.x].xyz-p,positions[q.y].xyz-p);
 }
 normals[i]=vec4(normalize(n),0);
}""")
vert="""#version 430
uniform mat4 camera;
in vec3 pos,normal;
#ifdef BODY
in vec3 bind;
#else
in vec3 origin,ux,uy,uz;
in float code;
#endif
out vec3 pt,N,R;
flat out int material;
void main(){
#ifdef BODY
 pt=pos; N=normal; R=bind;material=0;
#else
 mat3 T=mat3(ux,uy,uz);
 pt=origin+T*pos;N=normalize(transpose(inverse(T))*normal);
 material=int(code);R=pos;
#endif
 gl_Position=camera*vec4(pt,1.);
}"""
fragment=(Path(__file__).with_name('studio.frag')).read_text()
def pipeline(body):
 return C.program(vertex_shader=vert.replace('#version 430','#version 430\n#define BODY') if body else vert,fragment_shader=fragment)
body,props=pipeline(True),pipeline(False)
bodyvao=C.vertex_array(body,[(points,'3f 4x','pos'),(normals,'3f 4x','normal'),(C.buffer(rest),'3f','bind')],C.buffer(triangles))
def primitive(kind):
 verts=[]
 def face(a,b,c,d):verts.extend((a,b,c,a,c,d))
 def point(i,j):
  a=math.pi*2*i/24
  if kind==1:
   t=math.pi*(j/16-.5);r=math.cos(t);y=math.sin(t);ny=y;nr=r
  else:
   r,y,nr,ny=[(0,-1,0,-1),(.93,-1,0,-1),(1,-.94,1,0),(1,.94,1,0),(.93,1,0,1),(0,1,0,1)][j]
  return [r*math.cos(a),y,r*math.sin(a),nr*math.cos(a),ny,nr*math.sin(a)]
 if kind==2:
  for i in range(3):
   for s in [-1,1]:
    def corner(a,b):
     p=[0]*6;p[i]=p[3+i]=s;p[(i+1)%3]=a;p[(i+2)%3]=b;return p
    face(corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1))
 else:
  for i in range(24):
   for j in range(16 if kind==1 else 5):
    face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
 buffer=C.buffer(reserve=52*512,dynamic=True)
 vao=C.vertex_array(props,[(C.buffer(np.float32(verts)),'3f 3f','pos','normal'),(buffer,'1f 3f 3f 3f 3f /i','code','origin','ux','uy','uz')])
 return buffer,vao
objects=[primitive(i) for i in range(3)]

shadow=C.depth_texture((1536,1536));shadow.compare_func='<=';shadow.repeat_x=shadow.repeat_y=False
depth=C.framebuffer(depth_attachment=shadow)
W,H=960,720
preview=C.simple_framebuffer((W,H),components=3,samples=4)
out=C.simple_framebuffer((W,H),components=3)
C.enable(gl.DEPTH_TEST)
def unit(v):return v/np.linalg.norm(v)
def camera(v,center,span,aspect):
 x=unit(np.cross([0.,1.,0.],v));y=np.cross(v,x)
 mat=np.eye(4)
 mat[:3,:3]=np.array([x*2/span/aspect,y*2/span,-v/(2400 if aspect>1 else 620)]);mat[:3,3]=-mat[:3,:3]@center
 return np.ascontiguousarray(mat.T,dtype="f")
def render(frame,cam,light,eye,alpha):
 M=np.float32(frame['bones']).reshape(-1,3)
 v=shape@M
 seams.relax(v,M)
 v[:,1]=np.maximum(.35,v[:,1])
 points.write(np.column_stack((v,np.ones(len(v),dtype='f'))))
 compute.run((len(v)+127)//128);C.memory_barrier()
 extra=np.float32(frame['props']+[[2,11,0,-2,0,3200,0,0,0,2,0,0,0,3200]])
 count=[]
 for i,(b,vao) in enumerate(objects):
  data=np.ascontiguousarray(extra[extra[:,0]==i,1:]);count.append(len(data))
  if len(data):b.write(data)
 for target,mat in ((depth,light),(preview,cam)):
  target.use();target.clear(.16,.19,.22,1,depth=1.)
  if target==preview:shadow.use(0)
  for p in (body,props):
   p['camera'].write(mat);p['sun'].write(light);p['view'].value=tuple(eye)
   p['shadowPass'].value=target==depth;p['alpha'].value=alpha
  for p in (body,props):p['groundJoints'].write(np.float32(frame['joints'][:11]))
  bodyvao.render()
  for num,(_,vao) in zip(count,objects):
   if num:vao.render(instances=num)
 C.copy_framebuffer(out,preview)
 return out.read(components=3,alignment=1)

def scene(frames):
 yaw=frames[0]['yaw']
 pitch=frames[0].get('pitch',.285 if frames[0].get('lane') else .16 if frames[0]['hip'][1]>58 else .245)
 eye=unit(np.array([-math.sin(yaw),math.tan(pitch),math.cos(yaw)]))
 right=unit(np.cross([0.,1.,0.],eye));up=np.cross(eye,right)
 pts=np.array([p for f in frames for p in f['joints']])
 a=pts@right;b=pts@up
 width=(a.max()-a.min()+60)*.75
 top=b.max()+25;bottom=min(b.min()-17,-7)
 # Frame the entire rep once. Solve projected bounds for hands, shoes, the
 # head and actual weights (not walls or the ends of the floor markings).
 shapes=np.asarray([part for f in frames for part in f['props'] if part[0]==1 or
                   part[1] in (5,6,7,8,10,16,17) and part[0]==0 and
                   (part[5]**2+part[6]**2+part[7]**2>20 or abs(part[8])>72)])
 centers=shapes[:,2:5]
 axes=shapes[:,5:].reshape(-1,3,3)
 def bounds(axis):
  projected=axes@axis
  r=np.where(shapes[:,0]==1,np.linalg.norm(projected,axis=1),
             np.hypot(projected[:,0],projected[:,2])+abs(projected[:,1]))
  c=centers@axis
  return (c-r).min(),(c+r).max()
 left,rightEdge=bounds(right)
 base,cap=bounds(up)
 low=min(left-8,a.min()-18)
 high=max(rightEdge+8,a.max()+18)
 top=max(cap+8,b.max()+16)
 bottom=min(base-8,b.min()-13,-7)
 span=max(.75*(high-low),top-bottom,128)*1.036
 center=right*(low+high)*.5+up*(top+bottom)*.5
 key=unit(eye*.74-right*.86+np.array([0.,1.24,0.]))
 return camera(eye,center,span,4/3),camera(key,center,402,1.),eye
def bake(id):
 job=json.loads((root/(id+'.json')).read_text())
 frames=job['frames'];n=len(frames)
 cam,light,eye=scene(frames)
 def poster(rgb):
  # Use the same raw frame orientation and encoder as the loop.
  subprocess.run([os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-y','-f','rawvideo',
    '-pix_fmt','rgb24','-s',str(W)+'x'+str(H),'-i','-','-vf','vflip','-frames:v','1',
    '-threads','1','-update','1',str(dest/(id+'.png'))],input=rgb,check=True)
 if os.getenv('PREVIEW'):
  i=int(float(os.environ['PREVIEW'])*n)
  poster(render(frames[i],cam,light,eye,1.))
  return
 ff=[os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',str(W)+'x'+str(H),'-r','30','-i','-','-vf','vflip','-vcodec','libx264','-crf','16','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',str(dest/(id+'.mp4'))]

 proc=subprocess.Popen(ff,stdin=subprocess.PIPE)
 start=time.monotonic()
 # Show balance at the top of a knee lift rather than during the reset.
 phase = .37 if id=="freeThrow" else .25 if id=="spider" else .44
 if id in {"loGobletSideLungeToBalance","loSideLungeToKneeDrive"}:
  phase = .875
 elif id in {"loForwardLungeToKneeLift","loGobletLungeToKneeLift"}:
  phase = .72
 for i,f in enumerate(frames):
  edge=min(i,n-i-1)
  img=render(f,cam,light,eye,min(1.,(edge+.5)/5) if job['fade'] else 1.)
  if i==int(phase*n):
   poster(img)
  proc.stdin.write(img)
 proc.stdin.close()
 if proc.wait():raise RuntimeError(id)
 print(id,n,round(time.monotonic()-start,2),flush=True)
for id in sys.argv[1:]:bake(id)

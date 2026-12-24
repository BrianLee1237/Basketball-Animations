#version 430
uniform bool shadowPass;
uniform float alpha;
uniform mat4 sun;
uniform vec3 view;
uniform vec3 groundJoints[11];
uniform sampler2DShadow depth;
flat in int material;in vec3 pt,N,R;
out vec4 frag;
float sq(float x){return x*x;}
float grain(vec3 p){return fract(52.982*fract(dot(p,vec3(.06711,.00583,.0195))));}
float shadow(vec3 P,vec3 n,float spread){
 vec3 coord=(sun*vec4(P+n*.31,1.)).xyz*.5+.5;
 if(max(abs(coord.x-.5),abs(coord.y-.5))>.49)return 1.;
 float f=0.;
 for(int k=0;k<18;k++){
 float a=float(k)*2.4,r=sqrt((float(k)+.5)/18.)*spread;
 f+=texture(depth,coord+vec3(cos(a)*r,sin(a)*r,-.00013));
 }
 return f/18.;
}
void main(){
 if(shadowPass){if(material==11)discard;frag=vec4(0.);return;}
 vec3 side=normalize(cross(vec3(0,1,0),view)),key=normalize(view*.74-side*.86+vec3(0,1.24,0));
 vec3 n=normalize(N),v=view;
 float mat=float(material),x=abs(R.x),y=R.y,z=R.z;
 float spec=.09,shine=26.,ao=1.,glint=0.;
 vec3 color=vec3(.65,.391,.27),ink=vec3(.084,.112,.159),volt=vec3(.812,.957,.224);
 if(material==0){
 // The fit, seams and skin details travel in bind coordinates.
 float collar=6.48+x*x*.75-.5*min(z-.6,0.);
 float sleeve=1.61+.26*sq(y-5.6);
 float fold=sin(y*14.+x*2.+sin(y*4.+z*3.));
 if(y< -5.72){mat=3.;if(abs(y+5.95)<.045||abs(y+6.12)<.042)mat=6.;}
 else if(y<2.16&&y>-.95&&x<2.6){
 // Knit game shorts: a broad hem, side panels, a waistband and subtle folds.
 float sideSeam=1.88-.11*y;
 float hem=-.88+.12*smoothstep(1.75,2.16,x);
 color=mix(vec3(.124,.164,.211),vec3(.214,.267,.336),smoothstep(sideSeam-.06,sideSeam+.02,x));
 color*=1.+.067*fold+.039*sin(14.*(x+.1*y)+4.*z)*smoothstep(1.15,2.,x);
 if(y<hem+.18||y>1.84)color=ink;
 if(abs(y-hem-.17)<.021)color=vec3(.53,.63,.7);
 if(x>1.33&&abs(z-.03*y)<.14&&y>hem+.19&&y<1.8)color=volt;
 spec=.026;
 }else if(y>=2.16&&y<7.35&&y<collar&&x<min(2.29,sleeve)){
 // Subtle ribbing in bind-space stays attached through a full rep.
 color=mix(vec3(.103,.163,.232),vec3(.197,.28,.373),smoothstep(2.1,6.3,y));
 if(x>1.58&&y<5.46)color=ink;
 if(collar-y<.146||sleeve-x<.087||y<2.32)color=ink*.67;
 if((collar-y<.044||sleeve-x<.031)&&y>4.22)color=volt;
 float seam=1.56+.024*(y-3.4);
 if(x>1.32&&abs(z-.61)<.028&&y<5.14)color=vec3(.35,.47,.54);
 if(z>.45&&y>5.16&&y<5.46&&abs(R.x-.87-.58*(y-5.16))<.309){
    if(mod(R.x-.58*y+.004,.213)<.132)color=volt;
 }
 float rib = .5+.5*sin(136.*y+sin(x*47.));
 color*=1.+.112*fold*(1.-smoothstep(2.5,5.9,y))+.021*rib;
 color*=1.-.14*smoothstep(1.26,1.9,x);
 spec=.034;shine=19.;
 }else{
 color*=vec3(1.065,1.077,1.064);
 glint=.034;
 spec=.048;shine=26.;
 if(y>9.55+.48*(z-1.)||(y>9.02&&x>.71&&z<.84))mat=2.;
 color*=1.-.21*(1.-smoothstep(7.66,8.5,y))*smoothstep(7.33,7.71,y)*smoothstep(.62,1.32,z);
 if(y>7.88&&y<8.74&&z>1.46&&x<.35)color*=vec3(.96,.79,.85);
 if(y>8.52&&y<9.37&&z>1.24)ao*=.94;
 color*=.99+.02*grain(R*83.);
 }
 }

 if(mat==2.){color=vec3(.087,.064,.054)*(.87+.28*grain(R*8.));spec=.012;}
 if(mat==3.){color=vec3(.942,.953,.96);spec=.055;}
 if(mat==5.)color=volt;
 if(mat==6.){color=ink*.9;spec=.057;}
 if(mat==7.){color=vec3(.49,.53,.58);spec=.68;shine=54.;}
 if(mat==8.)color=ink*1.84;
 if(mat==9.)color=vec3(.73,.777,.823)*(.97+.06*grain(R*91.));
 if(mat==10.)color=vec3(.19,.39,.47);
 if(mat==20.){
  vec3 radial=normalize(N);
  float seam=min(abs(radial.y),min(abs(radial.x),abs(radial.z+.23*sin(radial.y*3.14159))));
  color=mix(vec3(.08,.035,.019),vec3(.87,.35,.11),smoothstep(.012,.033,seam));
  color*=.94+.11*grain(radial*360.);
  spec=.052;
 }
 if(mat==12.)color=vec3(.46,.52,.56);
 if(mat==16.)color=vec3(.686,.421,.287);
 if(mat==17.){color=vec3(.18,.27,.32);spec=.22;shine=40.;}
 if(mat==18.){color=vec3(.33,.55,.57);spec=.17;shine=51.;}
 if(mat==19.){color=vec3(.94,.51,.21);spec=.1;}
 if(mat==15.)color=vec3(.74,.67,.61);
 vec3 outColor;
 if(material==11){
 float zFloor=dot(vec3(pt.x,0.,pt.z),view), horizontal=dot(pt,side);
 float pool=exp(-sq(horizontal/154.)-sq((zFloor+51.)/245.));
 float ground=smoothstep(-390.,-42.,zFloor);
 vec3 floorColor=mix(vec3(.177,.217,.253),vec3(.674,.704,.726),pool);
 float lightness=.70+.30*shadow(pt,n,.042);
 lightness*=.78+.22*shadow(pt,n,.004);
 float contact=0.;
 for(int i=0;i<11;i++){
  vec3 diff=pt-groundJoints[i];
  float d=dot(diff.xz,diff.xz);
  contact+=.32*exp(-d/128.-sq(diff.y/13.))+.15*exp(-d/620.-sq(diff.y/28.));
 }
 lightness*=exp(-contact);
 // A low-contrast court marking leaves the sole contact region readable.
 float lines=abs(length(pt.xz)-123.);
 floorColor*=1.+.04*(1.-smoothstep(.1,.7,abs(length(pt.xz)-120.)));
 floorColor*=1.-.09*exp(-sq(length(pt.xz)/46.));
 floorColor*=1.+.137*(1.-smoothstep(.32,.88,lines));
 floorColor*=1.-.22*exp(-sq(length(pt.xz)/98.));
 float g=grain(pt*8.);
 floorColor*=.993+.014*g;
 vec3 backdrop=mix(vec3(.033,.05,.083),vec3(.378,.46,.548),exp(-sq(horizontal/163.)-sq((zFloor+524.)/840.)));
 outColor=mix(backdrop,floorColor*mix(1.,lightness,alpha),ground);
 }else{
 // Near-field occlusion follows the animated body. Surface normals
 // facing away from a joint receive no extra shadow from that joint.
 float reachShadow=0.;
 for(int i=0;i<11;i++){
   vec3 ray=groundJoints[i]-pt;
   float r2=dot(ray,ray)+1.;
   float toward=clamp(dot(n,ray)*inversesqrt(r2),0.,1.);
   float radius=i<2?13.:(i==2?9.:6.);
   reachShadow+=toward*radius*radius/(r2+radius*radius);
 }
 ao*=.58+.42*exp(-reachShadow*1.55);
 float S=shadow(pt,n,.005);
 float diffuse=clamp((dot(n,key)+.24)/1.24,0.,1.);
 float bounce=max(0.,dot(n,normalize(view*.62-vec3(0.,.86,0.))));
 float edge=max(0.,dot(n,normalize(side*.91-view*.64+vec3(0,.42,0))));
 float rim=max(0.,dot(n,normalize(-view+vec3(0,.55,0))));
 float fres=pow(1.-max(0.,dot(n,v)),3.);
 float sk=pow(max(dot(n,normalize(v+key)),0.),shine);
 float floorAO=.56+.44*smoothstep(0.,8.,pt.y);
 vec3 energy=vec3(.329,.373,.457)*(.65+.32*n.y)+vec3(1.19,1.118,1.026)*diffuse*(.29+.71*S);
 energy+=vec3(.55,.67,.86)*pow(edge,2.)+vec3(1.51,1.57,1.72)*pow(rim,2.)+bounce*vec3(.12,.097,.087);
 vec3 rad=color*color*energy*ao+vec3(1.,.94,.86)*spec*sk*S+vec3(.15,.24,.31)*fres*(.1+.62*edge+glint);
 // Compress the fill on far limbs to separate overlapping elbows and
 // knees from the working side, using camera-relative depth.
 float farSide=smoothstep(3.,39.,dot(groundJoints[0]-pt,view));
 float rimLight=pow(1.-max(0.,dot(n,view)),2.7)*smoothstep(.13,.85,n.y+.36);
 rad=rad*(1.-.20*farSide)+vec3(.075,.095,.12)*rimLight;
 outColor=sqrt(rad*floorAO);
 outColor=outColor/(.947+.099*outColor);
 outColor=mix(vec3(.29,.33,.36),outColor,alpha);
 }
 frag=vec4(outColor,1.);
}

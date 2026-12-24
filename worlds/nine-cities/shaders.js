// All the light in the film. Three.js supplies matrices and draw calls; the shading is here.
const GL_COMMON = `
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
#define PI 3.14159265
uniform float uT, uU; uniform vec3 uEye;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p);} 
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);} 
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy);} 
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z);} 
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} 
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);} 
float fbm(vec2 p){ float a=0.,q=.5; for(int i=0;i<4;i++){ a+=q*vn(p); p=p*2.03+7.1; q*=.5;} return a;} 
mat2 rot(float a){ float s=sin(a),c=cos(a); return mat2(c,-s,s,c);} 
`;
const GL_SKY = `
uniform sampler2D uSky; uniform vec3 uSunD, uSunC; uniform float uSunR, uStars, uMilky, uSkyK, uSkyR;
vec3 skyTex(vec3 d, float l){ float e=asin(clamp(d.y,-1.,1.))*180./PI; vec2 uv=vec2(fract(atan(d.x,-d.z)/(2.*PI)-uSkyR+1.),1.-clamp((90.-e)/101.25,.001,.999)); if(uv.x<0.)uv.x+=1.; vec3 c=pow(textureLod(uSky,uv,l).rgb,vec3(2.2)); return c/(1.003-min(c,vec3(.995)))*uSkyK; }
`;
const GL_LIGHT = GL_COMMON + `
uniform samplerCube uEnv; uniform float uEnvK, uAmb; uniform vec3 uSunD, uSunC, uBounce;
uniform sampler2DShadow uShadow; uniform mat4 uShM; uniform float uShOn;
uniform vec3 uLanP, uLanC; uniform vec4 uLP[8]; uniform vec3 uLC[8];
uniform vec3 uFogC, uFogS, uMistC; uniform vec4 uFog; uniform float uMist; uniform vec2 uClip;
float shadow(vec3 P, vec3 N){ if(uShOn<.5) return 1.; vec4 q=uShM*vec4(P+N*.09,1.); vec3 p=q.xyz*.5+.5; if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.)))) return 1.;
  float a=h21(gl_FragCoord.xy)*6.283,s=0.; mat2 R=rot(a); vec2 t=1.6/vec2(textureSize(uShadow,0)); p.z-=.0009;
  s+=texture(uShadow,vec3(p.xy+R*vec2(.9,.1)*t,p.z)); s+=texture(uShadow,vec3(p.xy+R*vec2(-.5,.8)*t,p.z)); s+=texture(uShadow,vec3(p.xy+R*vec2(-.4,-.7)*t,p.z)); s+=texture(uShadow,vec3(p.xy+R*vec2(.15,.2)*t,p.z)); return s*.25; }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d+1e-6);} 
float vis(float nl,float nv,float a){ float k=a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)+1e-4);} 
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 alb,vec3 f0,float r){ float nl=max(dot(N,L),0.); if(nl<=0.) return vec3(0.); vec3 H=normalize(V+L); float nh=max(dot(N,H),0.),nv=clamp(dot(N,V),.02,1.),a=max(r*r,.012); vec3 F=f0+(1.-f0)*pow(clamp(1.-dot(V,H),0.,1.),5.); return (alb*(1.-F)/PI*PI+F*ggx(nh,a)*vis(nl,nv,a)*PI)*nl; }
struct Surf{ vec3 alb; vec3 N; vec3 G; float r; float metal; float ao; float sss; vec3 emi; };
vec3 light(Surf s, vec3 P, vec3 V){
  vec3 f0=mix(vec3(.04),s.alb,s.metal), alb=s.alb*(1.-s.metal), c=s.emi; float nv=clamp(dot(s.N,V),.02,1.);
  float sh=shadow(P,s.G); c+=brdf(s.N,V,uSunD,alb,f0,s.r)*uSunC*sh; if(s.sss>0.) c+=alb*uSunC*sh*s.sss*pow(max(dot(-V,uSunD),0.)*.5+.5,3.)*max(.25,-dot(s.N,uSunD));
  vec3 up=textureLod(uEnv,normalize(s.N+vec3(0,.35,0)),5.).rgb; vec3 am=mix(uBounce,up,smoothstep(-1.,.35,s.N.y))*uAmb; c+=alb*am*s.ao;
  vec3 R=reflect(-V,s.N); float gl=1.-s.r; vec3 F=f0+(max(vec3(gl),f0)-f0)*pow(1.-nv,5.); vec4 q=s.r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 ab=vec2(-1.04,1.04)*a4+q.zw;
  c+=textureLod(uEnv,R,s.r*5.5).rgb*(f0*ab.x+ab.y)*uEnvK*mix(s.ao,1.,.25);
  vec3 L=uLanP-P; float d2=dot(L,L); c+=brdf(s.N,V,L/sqrt(d2),alb,f0,s.r)*uLanC/(d2+.35);
  if(s.sss>0.) c+=alb*uLanC*s.sss*.12/(d2+1.);
  for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; L=uLP[i].xyz-P; d2=dot(L,L); float w=uLP[i].w; if(d2>w*w) continue; float f=1.-d2/(w*w); c+=brdf(s.N,V,L/sqrt(d2),alb,f0,s.r)*uLC[i]*f*f/(d2+.3); }
  return c; }
vec3 fog(vec3 c, vec3 P){ vec3 d=P-uEye; float L=length(d); d/=L; float b=uFog.y, y=uEye.y-uFog.z, k=d.y*b; float od=uFog.x*exp(-max(y,-40.)*b)*(abs(k)>1e-4?(1.-exp(-L*k))/k:L); od+=L*uFog.w; float s=pow(max(dot(d,uSunD),0.),6.); vec3 fc=mix(uFogC,uFogS,s);
  float gl=0.; vec3 e=uLanP-uEye; c=mix(fc,c,exp(-max(od,0.))); 
  vec3 h=vec3(0.); for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; vec3 q=uLP[i].xyz-uEye; float t=clamp(dot(q,d),0.,L); float m=length(q-d*t); h+=uLC[i]*(.0004+uFog.x*.02)/(m*m+.05)*smoothstep(uLP[i].w*2.4,0.,length(q))*(atan((L-t)/(m+.2))+1.57)*.35; } c+=h;
  return mix(c,uMistC,uMist); }
void clipp(vec3 P){ if(uClip.y>.5&&P.y<uClip.x) discard; }
`;
// ---------------------------------------------------------------- built things
const VS_SURF = GL_COMMON + `
in vec3 position; in vec3 normal; in vec2 aM; /* material, baked shade */
#ifdef INST
in mat4 instanceMatrix; in vec4 aS;
#endif
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uBob;
out vec3 vP, vN, vL, vO; flat out float vMat; out float vAO; flat out vec4 vS; flat out vec3 vScale; flat out mat3 vR;
void main(){ vec4 S=vec4(.5,.5,0.,0.); mat4 M=modelMatrix;
#ifdef INST
 M=M*instanceMatrix; S=aS;
#endif
 vec4 p=M*vec4(position,1.);
 vScale=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz)); vR=mat3(M[0].xyz/vScale.x,M[1].xyz/vScale.y,M[2].xyz/vScale.z); vN=normalize(vR*(normal/vScale));
 if(uBob>0.){ float a=S.w*40.; float t=uT*.8+a; p.y+=sin(t)*.09*uBob; vec3 c=vec3(M[3].x,0.,M[3].z); }
 vP=p.xyz; vL=position*vScale; vO=position; vMat=aM.x; vAO=aM.y; vS=S; gl_Position=projectionMatrix*viewMatrix*p; }`;
const FS_SURF = GL_LIGHT + `
uniform sampler2DArray uTex; uniform vec3 uWall[5], uRoof[2], uTrim, uWood[3]; uniform vec3 uEdge; uniform float uWallTex, uWet, uSnow, uLitP, uWinK, uDiss, uGhost; uniform vec3 uWinC;
in vec3 vP, vN, vL, vO; flat in float vMat; in float vAO; flat in vec4 vS; flat in vec3 vScale; flat in mat3 vR; out vec4 o;
vec3 smp(float layer, vec2 uv){ return texture(uTex,vec3(uv,layer)).rgb; }
vec3 bump(vec3 N, vec3 U, vec3 W, vec3 t, float k){ vec2 n=(t.xy*2.-1.)*k; return normalize(N+U*n.x+W*n.y); }
vec3 room(vec3 V, vec2 q, vec2 half_, float sd){ // the room behind the glass
  vec3 ro=vec3(q,0.), rd=normalize(vec3(dot(-V,vR[0]),dot(-V,vR[1]),-max(dot(V,vR[2]),.02))); vec3 bx=vec3(1.9,1.5,0.); float D=3.2+2.*h11(sd*7.);
  float tx=((rd.x>0.?bx.x:-bx.x)-ro.x)/rd.x, ty=((rd.y>0.?bx.y:-bx.y)-ro.y)/rd.y, tz=-D/rd.z; float t=min(tx,min(ty,tz)); vec3 p=ro+rd*t; vec3 wc=mix(vec3(.75,.45,.26),mix(vec3(.62,.5,.34),vec3(.5,.36,.3),h11(sd*31.)),h11(sd*3.)); vec3 c=wc;
  if(t==ty) c=rd.y<0.?vec3(.22,.12,.07):vec3(.8,.66,.48); else { if(p.y<-.55) c*=.55; if(abs(p.y+.55)<.04) c*=1.35; }
  if(t==tz){ vec2 g=p.xy-vec2(h11(sd*5.)-.5,.25); if(abs(g.x)<.42&&abs(g.y)<.32) c=mix(vec3(.16,.09,.05),vec3(.55,.42,.25)*vn(g*9.+sd*30.),step(max(abs(g.x)-.36,abs(g.y)-.26),0.)); float sx=p.x+1.1*sign(h11(sd*9.)-.5); if(abs(sx)<.5&&p.y<.6){ c=vec3(.2,.1,.05); float r=fract(p.y*2.6); if(r>.16) c=.6*mix(vec3(.5,.16,.1),vec3(.16,.3,.33),h21(vec2(floor(sx*17.),floor(p.y*2.6))))*step(.1,fract(sx*17.)); } }
  vec3 lp=vec3((h11(sd*13.)-.5)*1.4,.75,-D*.55); vec3 l=lp-p; float I=1.5/(.35+dot(l,l)); vec3 li=c*(I+.12);
  vec3 a=lp-ro; float tt=dot(a,rd), m=length(a-rd*tt); if(tt<t) li+=vec3(1.,.72,.4)*(smoothstep(.17,.13,m)*2.6+.05/(m*m+.05));
  float cu=smoothstep(half_.x*.5,half_.x*.9,abs(q.x)+.03*sin(q.y*3.+sd*9.)); float fold=.65+.35*sin(q.x*70.); vec3 cc=mix(vec3(.72,.55,.38),vec3(.62,.25,.18),step(.6,h11(sd*17.))); if(h11(sd*23.)<.72) li=mix(li,cc*fold*.55,cu*.93);
  return li; }
void main(){ clipp(vP); vec3 V=normalize(uEye-vP), G=normalize(vN), N=G; float m=floor(vMat+.5), sd=vS.x, dist=length(uEye-vP);
  vec3 a=abs(G); vec3 U,W; vec2 uv; if(a.y>a.x&&a.y>a.z){ uv=vP.xz; U=vec3(1,0,0); W=vec3(0,0,1);} else { vec3 h=normalize(vec3(-G.z,0.,G.x)+vec3(1e-5,0,0)); U=-h; W=normalize(cross(G,U)); uv=vec2(dot(vP,U),dot(vP,W)); }
  float D=1.; if(uDiss>-50.){ float n=vn3(vP*.55)*2.6+vn3(vP*2.7)*.9+vn3(vP*9.)*.35; float f=(vP.y*.34+n*1.3-vP.x*.03)-uDiss; if(f>0.) discard; D=smoothstep(-.5,0.,f); }
  Surf s; s.G=G; s.metal=0.; s.sss=0.; s.emi=vec3(0.); s.ao=vAO; s.r=.8; s.alb=vec3(.5); vec3 t;
  float macro=.82+.36*vn3(vP*.23+sd*9.);
  if(m<.5){ vec3 c=uWall[int(vS.y*4.99)]; t=smp(uWallTex,uv*(uWallTex>5.5?.24:.31)+sd*3.7); vec3 t2=uWallTex>7.5?vec3(.5):smp(uWallTex>5.5?6.:0.,uv*1.7); N=bump(G,U,W,t,uWallTex>5.5?.7:1.); N=normalize(N+U*(t2.x-.5)*.35+W*(t2.y-.5)*.35); s.alb=c*t.b*1.5*mix(1.,macro,.8); if(uWallTex<.5) s.alb=mix(s.alb,vec3(.42,.24,.17)*t.b*1.6,smoothstep(.62,.45,t.b)*.8); s.r=.86; if(D>0.&&uDiss>-50.) s.alb*=1.+D*.5; }
  else if(m<1.5){ // window glass
    vec2 half_=vec2(.5,.8); vec2 q=vL.xy-vec2(0.,1.75*vScale.y); float on=step(sd,uLitP)*smoothstep(0.,.25,uWinK-vS.z); if(vS.z<0.) on=1.; float fl=.93+.07*sin(uT*7.+sd*90.)*sin(uT*3.1+sd*50.);
    vec3 warp=vec3(vn(vL.xy*2.3+sd*20.)-.5,vn(vL.yx*2.1+sd*33.)-.5,0.)*.05; N=normalize(G+U*warp.x+W*warp.y); vec3 in_=dist<70.?room(V,q,half_,sd):vec3(.95,.6,.3)*(.5+.6*h11(sd*41.)); in_*=uWinC*on*fl*(.75+.7*h11(sd*77.)); if(on<.5) in_+=vec3(.004); vec2 g=abs(q)/half_; float dirt=vn(vL.xy*9.+sd*8.)*.35; 
    s.alb=vec3(.02); s.r=.06+dirt*.12; float F=.05+.95*pow(clamp(1.-dot(N,V),0.,1.),5.); s.emi=in_*(1.-F)*(1.-dirt*.3); }
  else if(m<2.5){ t=smp(1.,uv*.6+sd*5.); N=normalize(G+(U*(t.x-.5)+W*(t.y-.5))*.35); s.alb=uTrim*(.75+.5*t.b)*macro; s.r=.75; }
  else if(m<3.5){ t=smp(3.,vec2(dot(vP,U),dot(vP,W))*.42+sd*3.); N=bump(G,U,W,t,1.15); s.alb=uRoof[int(vS.y*1.99)]*t.b*2.1*macro; s.r=.72; }
  else if(m<4.5){ t=smp(4.,(a.y>.6?uv:uv)*.9+sd*7.); N=bump(G,U,W,t,.7); s.alb=uWood[int(h11(sd*19.)*2.99)]*t.b*1.55; s.r=.62; }
  else if(m<5.5){ t=smp(8.,uv*2.); N=normalize(G+(U*(t.x-.5)+W*(t.y-.5))*.5); s.alb=vec3(.035,.034,.036); s.metal=.35; s.r=.48; }
  else if(m<6.5){ float on=smoothstep(0.,.3,uWinK-vS.z); s.alb=vec3(.3); s.r=.3; s.emi=uWinC*vec3(1.,.72,.4)*mix(.02,3.4,on)*(.94+.06*sin(uT*11.+sd*70.)); }
  else if(m<7.5){ // distant fronts: windows drawn, still lit in the round
    vec3 c=uWall[int(vS.y*4.99)]; t=smp(uWallTex,uv*.2+sd*3.); s.alb=c*t.b*1.5*macro; N=bump(G,U,W,t,.7); if(a.y<.5){ vec2 g=vec2(uv.x/2.7+sd*7.,vL.y/3.3); vec2 id=floor(g), f=fract(g)-.5; float w=step(abs(f.x),.2)*step(abs(f.y+.02),.27); float fr=step(abs(f.x),.25)*step(abs(f.y+.02),.31)-w; float r=h21(id+sd*97.+floor(G.xz*3.)*7.); float on=step(r,uLitP)*smoothstep(0.,.3,uWinK-mix(vS.z,h21(id*1.7+sd*31.)*12.,.7)); s.alb=mix(s.alb,uTrim*.8,fr); if(w>.5){ s.alb=vec3(.02); s.r=.1; N=G; s.emi=uWinC*vec3(1.,.62,.3)*on*(.35+.8*h21(id*3.1+sd*11.))*(.55+.45*smoothstep(.25,-.1,abs(f.y)))*step(.018,abs(f.x)); } } }
  else if(m<8.5){ t=smp(5.,uv*vec2(1.2,.5)); N=bump(G,U,W,t,1.1); s.alb=vec3(.15,.1,.08)*t.b*2.4; s.r=.9; }
  else if(m<9.5){ // paper: one side takes the sun, the other glows with it
    vec2 q=uv*.17+sd*3.; t=smp(7.,q); N=bump(G,U,W,t,.55); s.alb=mix(vec3(.93,.9,.83),vec3(.86,.87,.88),h11(sd*3.3))*t.b*1.12; s.r=.88; s.sss=.55; float in_=smoothstep(22.,0.,vP.y)*uWinK; s.emi=vec3(1.,.6,.28)*.16*in_*t.b; }
  else if(m<10.5){ // bronze
    t=smp(8.,uv*1.4); float an=atan(vO.x,vO.z); float pat=vn(uv*3.)*.6+vn(uv*13.)*.4; N=normalize(G+(U*(t.x-.5)+W*(t.y-.5))*.35); s.metal=1.; s.alb=mix(vec3(.46,.26,.11),vec3(.72,.45,.2),pat); s.r=.4+.2*pat; float gr=smoothstep(.62,.8,pat)*smoothstep(.3,1.,vAO*.5+.5*vn(vP.xz*2.+vP.y*3.)); s.alb=mix(s.alb,vec3(.16,.34,.27),gr*.55); s.metal=1.-gr*.6; s.r+=gr*.35; }
  else { t=smp(0.,uv*.13); vec3 t2=smp(0.,uv*.21+sd); vec3 t3=smp(6.,uv*1.3); N=normalize(bump(G,U,W,t,.45)+U*(t2.x-.5)*.9+W*(t2.y-.5)*.9+U*(t3.x-.5)*.0); s.alb=uWall[0]*mix(.66,t.b,.5)*1.5*(.75+.35*macro)*(.93+.12*sin(vP.y*5.+vn3(vP*.6)*3.)); s.r=.95; if(m>11.5) s.alb*=.12; }
  if(uWallTex<5.5&&m!=1.&&m!=6.&&m!=9.&&m!=10.){ float grime=smoothstep(3.2,0.,vP.y)*.35+.3*smoothstep(.55,.9,vn(vec2(uv.x*2.5,uv.y*.22)+sd*20.))*step(a.y,.5); s.alb*=1.-grime; }
  if(uWet>0.&&m!=1.){ float w=uWet*mix(.55,1.,step(.5,G.y)); s.alb*=1.-.5*w; s.r=mix(s.r,.18,w*.8); N=normalize(mix(N,G,w*.35)); }
  if(uSnow>0.){ float n=vn(vP.xz*3.)*.25+vn3(vP*1.3)*.3; float k=smoothstep(.35,.62,G.y+n*.5-.12); k=max(k,.75*smoothstep(.72,.9,vn3(vP*vec3(1.2,.7,1.2)))*smoothstep(-.2,.3,G.y+.2)*.6); vec3 q=smp(8.,vP.xz*.35); vec3 sn=normalize(G+vec3(q.x-.5,0.,q.y-.5)*.6); N=normalize(mix(N,sn,k)); s.alb=mix(s.alb,vec3(.86,.9,.97),k); s.r=mix(s.r,.7,k); if(m!=1.&&m!=6.) s.emi*=1.-k; s.sss=k*.12; }
  if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.05); s.N=N; if(uDiss>-50.) s.emi+=uEdge*D*D; vec3 c=light(s,vP,V);
  if(uGhost>0.){ // a city that only water can draw
    float dd0=length(uEye-vP), nv=clamp(1.-max(dot(G,V),0.),0.,1.); vec2 q=uv*vec2(5.,.9)+vec2(0.,uT*1.7); vec2 id=floor(vec2(uv.x*9.,0.)); float sp=.6+h11(id.x+sd*50.)*1.6; float run=vn(vec2(uv.x*15.,uv.y*1.4+uT*sp*1.6))*vn(vec2(uv.x*31.+7.,uv.y*2.6+uT*sp*2.3)); run=smoothstep(.34,.7,run); float top=step(.4,G.y); vec3 n2=normalize(G+U*(vn(q*2.)-.5)*.9+W*(vn(q*2.+9.)-.5)*.5); vec3 rf=textureLod(uEnv,reflect(-V,n2),1.).rgb; float spl=top*smoothstep(.80,1.,h21(floor(vP.xz*24.)+floor(uT*14.+h21(floor(vP.xz*24.))*9.)));
    vec3 ld=uLanP-vP; float lg=1./(1.+dot(ld,ld)*.03); vec3 li=vec3(.10); for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; vec3 z=uLP[i].xyz-vP; float d2=dot(z,z); li+=uLC[i]*max(0.,1.-d2/(uLP[i].w*uLP[i].w))/(d2+1.5)*1.5; } float fz=smoothstep(26.,6.,dd0); vec3 gc=min(rf,vec3(.6))*(.03+.5*pow(nv,3.))+vec3(.55,.8,1.)*(mix(.32,run,fz)*.055+spl*.55+pow(nv,5.)*.035)*(1.+uLanC*lg*.12)+vec3(.7,.88,1.)*li*(run*.42+spl*1.6+.05+.25*top); gc+=(m==1.?s.emi*.6:vec3(0.)); gc*=uGhost; float dd=length(uEye-vP); float keep=exp(-dd*uFog.w*1.4-dd*.006); o=vec4(gc*keep*(1.-uMist),0.); return; }
  o=vec4(fog(c,vP),1.); }`;
const FS_DEPTH = GL_COMMON + `in vec3 vP, vN, vL, vO; flat in float vMat; in float vAO; flat in vec4 vS; flat in vec3 vScale; flat in mat3 vR; uniform float uDiss; out vec4 o; void main(){ if(uDiss>-50.){ float n=vn3(vP*.55)*2.6+vn3(vP*2.7)*.9+vn3(vP*9.)*.35; if((vP.y*.34+n*1.3-vP.x*.03)-uDiss>0.) discard; } o=vec4(1.); }`;
// ---------------------------------------------------------------- ground and water
const VS_GROUND = GL_COMMON + `in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uMirVP; uniform float uGK; uniform float uHills; out vec3 vP; out vec4 vR; out float vH; out vec3 vG;
float gh(vec2 p){ if(uHills<.5) return 0.; if(uHills<1.5) return (fbm(p*.035)-.45)*2.4*smoothstep(1.5,14.,abs(p.x-sin(p.y*.05)*3.))+smoothstep(60.,420.,length(p))*(fbm(p*.006+3.)*95.-14.);
  if(uHills<2.5) return (fbm(p*.05)-.45)*1.1*smoothstep(1.2,6.,abs(p.x)); if(uHills<3.5) return (fbm(p*vec2(.035,.02)+2.)-.42)*7.*smoothstep(5.,26.,abs(p.x))+smoothstep(90.,300.,length(p))*fbm(p*.011)*26.;
  float n=smoothstep(-9.,-3.,p.y+sin(p.x*.3)*1.2), i=smoothstep(37.,25.,length(vec2(p.x*.82,p.y+64.))), w=smoothstep(1.9,1.1,abs(p.x))*smoothstep(-45.,-40.,p.y); return -.7+max(n*(.95+(fbm(p*.2)-.45)*.5*smoothstep(1.2,5.,abs(p.x))),max(i*1.35,w*.98)); }
void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float h0=gh(p.xz); p.y+=h0; vG=vec3(0,1,0); if(uHills>.5){ float e=.12+length(p.xz-uEye.xz)*.012; vG=normalize(vec3(h0-gh(p.xz+vec2(e,0.)),e,h0-gh(p.xz+vec2(0.,e)))); } vP=p; vH=p.y; vR=uMirVP*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FS_GROUND = GL_LIGHT + `uniform sampler2DArray uTex; uniform sampler2D uMir; uniform float uGK, uWet, uSteps, uPath, uPetal; uniform vec3 uGC, uDeep; uniform vec2 uMirS; in vec3 vP; in vec4 vR; in float vH; in vec3 vG; out vec4 o;
vec3 smp(float l, vec2 uv){ return texture(uTex,vec3(uv,l)).rgb; }
vec2 ring(vec2 p,float k){ vec2 r=vec2(0.); for(int i=0;i<3;i++){ vec2 q=p*(1.7+float(i)*.9)+float(i)*5.3; vec2 id=floor(q),f=fract(q)-.5; vec2 h=h22(id+float(i)*17.); float t=fract(uT*1.1+h.x*7.); vec2 d=f-(h-.5)*.55; float l=length(d); r+=d/(l+.02)*sin((l-t*.45)*48.)*smoothstep(.1,0.,abs(l-t*.42))*(1.-t); } return r*k; }
void main(){ clipp(vP); vec3 V=normalize(uEye-vP), G=normalize(vG), N=G; float dist=length(uEye-vP); Surf s; s.G=G; s.metal=0.; s.sss=0.; s.emi=vec3(0.); s.ao=1.; s.r=.9; s.alb=uGC; vec2 uv=vP.xz; float refl=0.; vec2 off=vec2(0.); float blur=0.;
  if(uGK<.5){ vec3 t=smp(9.,uv*.45), t2=smp(9.,uv*.07); N=normalize(G+vec3(t.x-.5,0.,t.y-.5)*1.1); float path=smoothstep(1.1,.45,abs(uv.x-sin(uv.y*.05)*3.*uPath)+.25*vn(uv*2.)); if(uPath<.5) path*=.9; s.alb=mix(uGC*(.5+1.1*t.b)*(.6+.8*t2.b),vec3(.2,.15,.11)*t.b*2.,path); s.r=.95; s.ao=.75; if(uPetal>0.){ float k=0.; vec3 pc=vec3(0.); for(int i=0;i<3;i++){ vec2 q=uv*(14.+float(i)*5.)+float(i)*3.7; vec2 id=floor(q); vec2 h=h22(id); vec2 f=rot(h.x*6.3)*(fract(q)-.5-(h-.5)*.4); float d=length(f*vec2(1.,1.7)); float on=smoothstep(.34,.26,d)*step(h.y,uPetal*(.55+.6*vn(uv*.7))); k=max(k,on); pc=mix(pc,mix(vec3(.86,.42,.5),vec3(.97,.78,.8),h.x),on); } k=mix(k,uPetal*.75,smoothstep(12.,45.,dist)); pc=mix(pc,vec3(.50,.27,.31),smoothstep(12.,45.,dist)); s.alb=mix(s.alb,pc,k); s.sss=.2*k; } }
  else if(uGK<1.5){ // wet cobbles
    vec3 t=smp(2.,uv*.34); N=normalize(G+vec3(t.x-.5,0.,t.y-.5)*1.7); float pud=smoothstep(.5,.66,fbm(uv*.42+3.)+.12*(1.-t.b)); pud=max(pud*uWet,smoothstep(.75,.0,abs(abs(uv.x)-1.9))*uWet*.5); s.alb=uGC*t.b*1.7; float wet=uWet*(.75+.25*vn(uv*1.3)); s.alb*=1.-.6*wet; s.r=mix(.85,.24,wet); vec2 rp=uDeep.x<0.?ring(uv,.22):vec2(0.); N=normalize(mix(N,vec3(0,1,0),pud*.95)+vec3(rp.x,0.,rp.y)); s.r=mix(s.r,.05,pud); refl=mix(.8*wet,1.,pud); off=N.xz*mix(.2,.04,pud); blur=mix(2.,.4,pud); s.ao=.55+.45*smoothstep(3.1,1.6,abs(uv.x)); }
  else if(uGK<2.5){ // open water
    vec2 q=uv; vec2 n=vec2(0.); float a=1.; for(int i=0;i<6;i++){ float f=float(i); vec2 d=vec2(sin(f*2.4+.4),cos(f*2.4+.4)); float w=.55*pow(1.75,f), p=dot(q,d)*w+uT*sqrt(w*4.)*.75+vn(q*.13*w+f)*2.; n+=d*cos(p)*a; a*=.74; } vec3 t=smp(8.,uv*.11+uT*.012), t3=smp(8.,uv.yx*.29-uT*.019); float amp=uDeep.r<0.?0.:1.; float fl=1./(1.+dist*.025); N=normalize(vec3(-(n*.032+((t.xy-.5)+(t3.xy-.5))*.55)*uWet*mix(.35,1.,fl),1.).xzy); s.alb=vec3(0.); s.emi=abs(uDeep); s.r=.045+.1*(1.-fl); refl=1.; off=N.xz*mix(.5,.12,fl); blur=.4+dist*.012; }
  else if(uGK<3.5){ // snow, with everywhere we have been
    vec3 t=smp(8.,uv*.21), t2=smp(8.,uv*.9); N=normalize(G+vec3(t.x-.5,0.,t.y-.5)*1.3+vec3(t2.x-.5,0.,t2.y-.5)*.5); s.alb=vec3(.84,.885,.96)*(.9+.12*t.b); s.r=.66; s.sss=.1; float sp=h21(floor(uv*190.)); vec3 sn=normalize(vec3(h22(floor(uv*190.)),.6).xzy*2.-1.); s.emi=uSunC*pow(max(dot(reflect(-V,sn),uSunD),0.),60.)*step(.965,sp)*smoothstep(16.,2.,dist)*.8;
    for(int w=0;w<2;w++){ float sx=w==0?-.42:.42; float tr=sin(uv.y*.11)*.35; vec2 q=vec2(uv.x-sx-tr,uv.y); float st=.78, k=floor(q.y/st), sd=mod(k,2.)*2.-1.; vec2 f=vec2(q.x-sd*.12-(h11(k+float(w)*9.)-.5)*.05,(fract(q.y/st)-.5)*st+(h11(k*3.+float(w))-.5)*.08); float gone=step(uSteps+(w==0?.0:.3),vP.z); f.y+=f.x*sd*.12; float d=length(f*vec2(1./.062,1./.155)*(1.+.25*smoothstep(-.05,.1,f.y))); float in_=smoothstep(1.12,.82,d)*gone, rim=smoothstep(.42,0.,abs(d-1.22))*gone; vec2 g=normalize(f*vec2(6.,1.)+1e-4); N=normalize(N+vec3(g.x,0.,g.y)*(smoothstep(.35,0.,abs(d-.98))*1.7-rim*.5)*gone); s.ao*=1.-in_*.5; s.alb*=1.-in_*.16; } }
  else { // sand
    vec3 t=smp(6.,uv*.23), t2=smp(6.,uv*1.9); N=normalize(G+vec3(t.x-.5,0.,t.y-.5)*1.35*smoothstep(90.,10.,dist)+vec3(t2.x-.5,0.,t2.y-.5)*.25); s.alb=uGC*t.b*1.45; s.r=.92; float sp=h21(floor(uv*150.)); s.emi=uSunC*step(.985,sp)*pow(max(dot(N,normalize(V+uSunD)),0.),24.)*smoothstep(14.,2.,dist)*.5; }
  s.N=N; vec3 c; if(refl>0.&&uClip.y<.5){ float nv=clamp(dot(N,V),.02,1.); vec2 m=vR.xy/vR.w*.5+.5+off*vec2(1.,1.4)/(1.+dist*.05); vec3 r=textureLod(uMir,clamp(m,.002,.998),blur).rgb; float F=.03+.97*pow(1.-nv,5.); vec3 save_=s.emi; c=light(s,vP,V); if(uGK>1.5&&uGK<2.5){ vec3 q=reflect(-V,N); c=s.emi*(1.-F)+r*F+uSunC*ggx(max(dot(normalize(V+uSunD),N),0.),.05)*F*.35*shadow(vP,G); vec3 L=uLanP-vP; float d2=dot(L,L); c+=uLanC*ggx(max(dot(normalize(V+L/sqrt(d2)),N),0.),.09)*F*.6/(d2+1.); } else c=mix(c,c*.55+r,clamp((F*1.25+.05)*refl,0.,1.)); }
  else c=light(s,vP,V); o=vec4(fog(c,vP),1.); }`;
// ---------------------------------------------------------------- sky
const VS_SKY = `precision highp float; in vec3 position; uniform mat4 projectionMatrix, viewMatrix; out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`;
const FS_SKY = GL_COMMON + GL_SKY + `uniform vec3 uFogC, uFogS, uMistC; uniform vec4 uFog; uniform float uMist, uShoot; in vec3 vD; out vec4 o;
float star(vec3 d,float n,float th,out float tw){ vec3 q=d*n, i=floor(q); float b=0.; tw=1.; for(int k=0;k<8;k++){ vec3 g=i+vec3(k&1,(k>>1)&1,(k>>2)&1); float h=h31(g); if(h<th) continue; vec3 p=normalize(g+vec3(h31(g+3.),h31(g+7.),h31(g+11.))-.5); float r=length(cross(d,p))*n; float m=pow(h31(g+19.),7.)*3.+.12; b+=m*exp(-r*r*mix(260.,60.,min(m,1.)))*(.75+.25*sin(uT*(2.+h*5.)+h*60.)); } return b; }
void main(){ vec3 d=normalize(vD); vec3 c=skyTex(d,0.); float mu=dot(d,uSunD);
  if(uSunR>0.){ float cv=smoothstep(.5,.0,0.); float a=acos(clamp(mu,-1.,1.)); if(uStars>.5&&uSunR>.012){ vec3 X=normalize(cross(vec3(0,1,0),uSunD)),Y=cross(uSunD,X); vec2 q=vec2(dot(d,X),dot(d,Y))/uSunR; float r=length(q); if(r<1.){ float z=sqrt(1.-r*r); vec3 n=vec3(q,z); float mar=smoothstep(.42,.62,fbm(n.xy*2.1+4.)*.7+.3*vn(n.xy*1.3+1.)); float cr=vn(n.xy*17.)*.3+vn(n.xy*38.)*.2; c=mix(c,vec3(1.,.97,.88)*(2.6-1.15*mar+cr*.7-.25)*(.72+.28*z),smoothstep(1.,.965,r)); } c+=uSunC*.10*exp(-a*13.)+uSunC*.02*exp(-a*3.5); }
    else { c+=uSunC*(smoothstep(uSunR,uSunR*.8,a)*22.+.22*exp(-a*22.)+.05*exp(-a*5.)); } }
  if(uStars>0.){ float tw; float cl=clamp(1.-dot(c,vec3(1.1)),0.,1.); vec3 ax=normalize(vec3(.62,.42,.66)); float mb=dot(d,ax); float band=exp(-mb*mb*17.); vec3 e=d*3.; float n=vn3(e*2.+3.)*.5+vn3(e*5.)*.28+vn3(e*13.)*.15+vn3(e*31.)*.07; float dust=smoothstep(.42,.66,vn3(e*2.6+9.)*.55+vn3(e*7.)*.3+vn3(e*19.)*.15)*exp(-mb*mb*70.); float mw=band*smoothstep(.25,.8,n)*(1.-.85*dust); 
    float s=star(d,75.,.972-.02*band*uMilky,tw)*1.0+star(d,170.,.95-.24*band*uMilky,tw)*.22; c+=vec3(.93,.96,1.)*s*uStars*cl*smoothstep(-.01,.2,d.y)*1.5; c+=mix(vec3(.18,.22,.36),vec3(.46,.33,.32),smoothstep(.2,1.,n*band))*mw*uMilky*.15*smoothstep(0.,.3,d.y);
    if(uShoot>0.&&uShoot<1.){ vec3 a0=normalize(vec3(.32,.62,-1.)), a1=normalize(vec3(-.12,.4,-1.)); vec3 h=normalize(mix(a0,a1,uShoot)), tl=normalize(mix(a0,a1,max(uShoot-.35,0.))); vec3 ab=h-tl; float k=clamp(dot(d-tl,ab)/dot(ab,ab),0.,1.); float w=length(d-tl-ab*k); c+=vec3(1.,.95,.85)*exp(-w*w*2.5e6)*k*k*4.*sin(uShoot*PI); } }
  float hz=exp(-max(d.y,0.)*mix(26.,5.,clamp(uFog.x*30.+uFog.w*40.,0.,1.))); float s2=pow(max(mu,0.),6.); c=mix(c,mix(uFogC,uFogS,s2),hz*clamp(uFog.x*22.+uFog.w*90.,0.,.97)); o=vec4(mix(c,uMistC,uMist),1.); }`;
// ---------------------------------------------------------------- leaves, grass, birds, weather
const VS_CARD = GL_COMMON + `in vec3 position; in vec3 normal; in vec2 uv; in vec4 aP, aQ; uniform mat4 viewMatrix, projectionMatrix; uniform float uKind, uGrow; out vec3 vP, vN; out vec2 vUv; out float vK; flat out float vSeed;
void main(){ vec3 p; vUv=uv; vSeed=aQ.w; vK=1.; 
 if(uKind<.5){ // blossom sprays
   float a=aQ.x; vec3 q=position*aP.w*smoothstep(aQ.w*.7,aQ.w*.7+.3,uGrow); q.xz=rot(a)*q.xz; q.yz=rot(aQ.y)*q.yz; p=aP.xyz+q; float w=sin(uT*1.3+aP.x*.6+aP.z*.4)*.05+sin(uT*3.1+aQ.w*30.)*.018; p+=vec3(w,w*.4,w*.7); vN=normalize(mix(vec3(q),vec3(aQ.z,.55,.2),.65)); vK=aQ.z; }
 else if(uKind<1.5){ // grass
   float h=aP.w, y=position.y; vec2 b=rot(aQ.x)*vec2(1.,0.); float gust=vn(aP.xz*.09-vec2(uT*.5,uT*.22)); float bend=(aQ.y+.55*gust+.1*sin(uT*2.4+aP.x*2.+aQ.w*9.))*y*y; vec2 toe=aP.xz-uEye.xz; p=aP.xyz+vec3(b.x*position.x,0.,b.y*position.x); p+=vec3(bend*.75,y*(1.-bend*.28),bend*.32)*h; float dd=length(toe); p.xz+=toe/(dd+.01)*smoothstep(1.0,.1,dd)*y*.35; vN=normalize(vec3(-b.y*.55+.2*bend,1.,b.x*.55)); vK=y; }
 else if(uKind<2.5){ // folded birds
   float go=uU-aQ.z; float t=max(go,0.); vec3 v=vec3(cos(aQ.x)*2.6,2.1+aQ.y,sin(aQ.x)*2.6-1.6); p=aP.xyz+v*t+vec3(sin(t*1.1+aQ.w*20.)*1.3,t*t*.1,cos(t*.9+aQ.w*30.)*1.2); vec3 f=normalize(v+vec3(cos(t*1.1+aQ.w*20.)*1.4,0.,-sin(t*.9+aQ.w*30.))); vec3 r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f); float fl=sin(uT*(9.+aQ.w*4.)+aQ.w*40.)*.75; vec3 q=position; q.y+=abs(q.x)*fl; q*=aP.w*smoothstep(0.,.5,go); p+=r*q.x+u*q.y+f*q.z; vec3 n=normal; vN=normalize(u-r*sign(position.x)*fl); vK=step(0.,go); }
 vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FS_CARD = GL_LIGHT + `in vec3 vP, vN; in vec2 vUv; in float vK; flat in float vSeed; uniform sampler2D uSprig; uniform float uKind; uniform vec3 uGrass, uTip; out vec4 o;
void main(){ clipp(vP); vec3 V=normalize(uEye-vP); Surf s; s.metal=0.; s.emi=vec3(0.); vec3 N=normalize(vN); if(!gl_FrontFacing&&uKind>1.5) N=-N; s.G=N; s.N=N; s.r=.75; s.ao=1.; float al=1.;
 if(uKind<.5){ vec4 t=texture(uSprig,vUv); al=t.a; if(al<.35) discard; s.alb=pow(t.rgb,vec3(2.2))*mix(vec3(1.),vec3(1.05,.86,.92),vSeed); s.ao=mix(.7,1.25,vK); s.sss=1.7; s.N=normalize(N+vec3(t.r-.7,t.g-.5,0.)*.5); }
 else if(uKind<1.5){ s.alb=mix(uGrass*.35,mix(uGrass,uTip,vSeed*.8+.1),vK)*(.7+.6*vSeed); s.ao=.12+.88*vK*vK; s.sss=.8*vK; s.r=.55; }
 else { if(vK<.5) discard; s.alb=vec3(.93,.91,.86); s.sss=.6; }
 o=vec4(fog(light(s,vP,V),vP),al); }`;
const FS_CARDD = `precision highp float; in vec3 vP, vN; in vec2 vUv; in float vK; flat in float vSeed; uniform sampler2D uSprig; uniform float uKind; out vec4 o; void main(){ if(uKind<.5&&texture(uSprig,vUv).a<.45) discard; o=vec4(1.); }`;
const VS_AIR = GL_COMMON + `in vec3 position; in vec4 aP; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uBox, uFall; uniform vec3 uSize, uWind; out vec2 vUv; out float vA; flat out float vSeed; out vec3 vW;
void main(){ float s=.6+.8*aP.w; vec3 b=uBox.xyz; vec3 v=uWind*s; v.y-=uFall.x*s; vec3 p=aP.xyz*b+v*uT; p+=vec3(sin(uT*uFall.z+aP.w*50.),0.,cos(uT*uFall.z*.8+aP.x*40.))*uFall.y; p=uEye+vec3(0.,uBox.w,0.)+mod(p-uEye-vec3(0.,uBox.w,0.)+b*.5,b)-b*.5; vW=p; vSeed=aP.w; vUv=position.xy;
 vec3 vel=normalize(v+vec3(1e-4)); vec4 c=viewMatrix*vec4(p,1.); vec3 ax=(viewMatrix*vec4(vel,0.)).xyz; vec2 al=normalize(ax.xy+vec2(1e-4)); vec2 q;
 if(uFall.w<.5){ q=al*position.y*uSize.y+vec2(al.y,-al.x)*position.x*uSize.x; } else { float a=uT*(1.+aP.x*3.)+aP.w*40.; vec2 r=rot(a)*position.xy; r.x*=.3+.7*abs(sin(uT*(1.5+aP.y*3.)+aP.z*30.)); q=r*uSize.x*(.6+.8*aP.x); }
 c.xy+=q*s; vA=smoothstep(b.x*.5,b.x*.33,length(p-uEye))*smoothstep(.35,1.1,-c.z); gl_Position=projectionMatrix*c; }`;
const FS_AIR = GL_LIGHT + `in vec2 vUv; in float vA; flat in float vSeed; in vec3 vW; uniform vec3 uCol; uniform float uAirA, uAirK; out vec4 o;
void main(){ clipp(vW); float r=length(vUv); float a; vec3 c; vec3 li=textureLod(uEnv,vec3(0,1,0),5.).rgb*uAmb+uSunC*.35; vec3 L=uLanP-vW; li+=uLanC/(dot(L,L)+.6)*.5; for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; vec3 q=uLP[i].xyz-vW; float d2=dot(q,q); li+=uLC[i]*max(0.,1.-d2/(uLP[i].w*uLP[i].w))/(d2+.4)*.6; }
 if(uAirK<.5){ a=smoothstep(1.,.0,abs(vUv.x))*smoothstep(1.,.2,abs(vUv.y)); c=uCol*li; } else if(uAirK<1.5){ a=exp(-r*r*3.5); c=uCol*li; } else { vec2 q=vUv; q.y=abs(q.y); a=smoothstep(1.,.86,length(vec2(vUv.x*.9,q.y*1.55))); c=uCol*li*(.8+.4*vUv.x)*mix(vec3(1.),vec3(1.,.82,.88),vSeed); }
 a*=vA*uAirA*(1.-uMist); if(a<.004) discard; o=vec4(c*a,a); }`;
const VS_ORB = GL_COMMON + `in vec3 position; in vec4 aP; in vec3 aC; uniform mat4 viewMatrix, projectionMatrix; uniform float uOrbS; out vec2 vUv; out vec3 vC; out vec3 vW; void main(){ vUv=position.xy; vC=aC; vW=aP.xyz; vec4 c=viewMatrix*vec4(aP.xyz,1.); c.xy+=position.xy*aP.w*uOrbS; gl_Position=projectionMatrix*c; }`;
const FS_ORB = GL_COMMON + `in vec2 vUv; in vec3 vC; in vec3 vW; uniform float uMist; uniform vec2 uClip; out vec4 o; void main(){ if(uClip.y>.5&&vW.y<uClip.x) discard; float r=length(vUv); float g=.004/(r*r+.0009)+.05/(r*r+.06)-.0503; g*=smoothstep(1.,.3,r); o=vec4(vC*max(g,0.)*(1.-uMist),0.); }`;
// ---------------------------------------------------------------- lens and film
const VS_FULL = `precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const FS_DOWN = `precision highp float; in vec2 vUv; uniform sampler2D uA; uniform float uFirst; out vec4 o; vec3 s(vec2 p){ vec3 c=min(texture(uA,p).rgb,vec3(60.)); return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; } void main(){ vec2 t=1./vec2(textureSize(uA,0)); vec3 c=s(vUv)*.25; c+=(s(vUv+t*vec2(1,1))+s(vUv+t*vec2(-1,1))+s(vUv+t*vec2(1,-1))+s(vUv-t))*.125; c+=(s(vUv+t*vec2(2,0))+s(vUv-t*vec2(2,0))+s(vUv+t*vec2(0,2))+s(vUv-t*vec2(0,2)))*.0625; o=vec4(max(c,vec3(0.)),1.); }`;
const FS_UP = `precision highp float; in vec2 vUv; uniform sampler2D uA, uB; uniform float uK; out vec4 o; void main(){ vec2 t=1./vec2(textureSize(uA,0)); vec3 c=texture(uA,vUv).rgb*4.; c+=(texture(uA,vUv+t*vec2(1,0)).rgb+texture(uA,vUv-t*vec2(1,0)).rgb+texture(uA,vUv+t*vec2(0,1)).rgb+texture(uA,vUv-t*vec2(0,1)).rgb)*2.; c+=texture(uA,vUv+t).rgb+texture(uA,vUv-t).rgb+texture(uA,vUv+t*vec2(1,-1)).rgb+texture(uA,vUv+t*vec2(-1,1)).rgb; o=vec4(texture(uB,vUv).rgb+c/16.*uK,1.); }`;
const FS_AO = GL_COMMON + `in vec2 vUv; uniform highp sampler2D uDepth; uniform mat4 uIP; uniform vec2 uProj; out vec4 o; vec3 vp(vec2 u){ float d=texture(uDepth,u).r; vec4 q=uIP*vec4(u*2.-1.,d*2.-1.,1.); return q.xyz/q.w; }
void main(){ vec3 p=vp(vUv); if(-p.z>140.){ o=vec4(1.); return; } vec2 t=1./vec2(textureSize(uDepth,0)); vec3 a=vp(vUv+vec2(t.x,0.))-p,b=p-vp(vUv-vec2(t.x,0.)),c=vp(vUv+vec2(0.,t.y))-p,d=p-vp(vUv-vec2(0.,t.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float R=clamp(-p.z*.12,.35,2.2), s=0., ph=h21(gl_FragCoord.xy)*6.283; for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; vec2 q=vec2(cos(ph+f*23.),sin(ph+f*23.))*f*R*uProj/-p.z*.5; vec3 v=vp(vUv+q)-p; float l=dot(v,v); s+=max(0.,dot(v,n)-.02-.0045*-p.z)/(l+.02)*smoothstep(R*R*1.6,0.,l)*sqrt(l+.02); } o=vec4(mix(clamp(1.-s*.155,0.,1.),1.,smoothstep(28.,70.,-p.z))); }`;
const FS_FINAL = GL_COMMON + `in vec2 vUv; uniform sampler2D uA, uB, uAO; uniform vec3 uTint, uLift; uniform float uExp, uBloom, uSat, uCon, uRain, uAOk, uFade, uAsp, uRays; uniform vec2 uSunS; out vec4 o;
vec3 agx(vec3 v){ v=mat3(.842479062,.0423282422,.0423756549,.0784335999,.878468636,.0784336,.0792237451,.0791661274,.879142973)*v; v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; return v; }
vec3 agxo(vec3 v){ v=mat3(1.19687900,-.0528968517,-.0529716355,-.0980208811,1.15190312,-.0980434501,-.0990297440,-.0989611768,1.15107367)*v; return clamp(v,0.,1.); }
void main(){ vec2 u=vUv; float drop=0.; if(uRain>0.){ vec2 off=vec2(0.); for(int k=0;k<2;k++){ float n=k==0?7.:13.; vec2 q=u*vec2(uAsp,1.)*n; q.y+=uT*(k==0?.10:.0)+float(k)*3.; vec2 id=floor(q),f=fract(q)-.5; vec2 h=h22(id+float(k)*31.); float life=fract(h.x*7.+uT*.13); vec2 d=f-(h-.5)*.6; d.y*=.82; float r=(.05+.13*h.y)*smoothstep(0.,.08,life)*smoothstep(1.,.7,life); float m=smoothstep(r,r*.6,length(d))*step(.62,h.x); off+=d/r*m*.032; drop+=m; } u-=off*uRain; }
 vec2 c=u-.5; float r2=dot(c,c); vec2 ca=c*r2*.007; vec3 x=vec3(texture(uA,u+ca).r,texture(uA,u).g,texture(uA,u-ca).b); float ao=mix(1.,(texture(uAO,u).r*2.+texture(uAO,u+vec2(.0014,.0011)).r+texture(uAO,u-vec2(.0014,.0011)).r+texture(uAO,u+vec2(-.0012,.0015)).r+texture(uAO,u-vec2(-.0012,.0015)).r)/6.,uAOk); x*=ao; vec3 b=texture(uB,u).rgb; 
 if(uRays>0.){ vec3 g=vec3(0.); float w=1.,tw=0.; vec2 d=(uSunS-u)/18.*.85, p=u+d*h21(gl_FragCoord.xy+fract(uT)*60.); for(int i=0;i<18;i++){ g+=min(textureLod(uB,p,0.).rgb,vec3(6.))*w; tw+=w; w*=.93; p+=d; } b+=g/tw*uRays; }
 x=mix(x,b,uBloom); x*=uExp*uTint; x*=1.-r2*.75; x+=uLift; x=agx(x); float l=dot(x,vec3(.2126,.7152,.0722)); x=pow(max(x,vec3(0.)),vec3(uCon)); l=dot(x,vec3(.2126,.7152,.0722)); x=l+(x-l)*uSat; x=agxo(x); 
 float gr=h21(gl_FragCoord.xy+fract(uT*7.3)*311.)-.5; x+=gr*.026*(1.-l*.6); o=vec4(x*uFade,1.); }`;

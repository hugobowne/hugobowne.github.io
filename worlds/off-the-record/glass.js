// The picture: six rooms are drawn first, then the whole thing is looked at through one sheet of wet, steamed-up glass.
const Glass=(()=>{
let gl,cv,W=0,H=0,dpr=1,fbo,sceneTex,fw=0,fh=0,maskTex,inkTex,dummy,black,pRoom,pBack,pSprite,pGlass,pPool,quad,ok=false;
const tex={};
const VS=`#version 300 es
in vec2 a;uniform vec4 uRect;uniform vec3 uView;uniform vec2 uVp;uniform vec2 uSway;uniform float uFlip;out vec2 v;
void main(){v=a;vec2 p=uRect.xy+a*uRect.zw;p.x+=uSway.x*(uSway.y>0.?1.-a.y:a.y)*uRect.w;p=(p-uView.xy)*uView.z+uVp*.5;gl_Position=vec4(p.x/uVp.x*2.-1.,(p.y/uVp.y*2.-1.)*uFlip,0,1);}`;
// a.y runs down the screen; the first pass is stored upside down and read back the same way, so nothing needs flipping
const ROOM=`#version 300 es
precision highp float;in vec2 v;float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}out vec4 o;uniform sampler2D uDay,uNightT,uDepth,uFace,uBlink;uniform vec4 uCrop;uniform vec2 uPar;uniform float uNight,uFaceA,uBlinkA,uWarm,uDim;uniform vec2 uSize;
void main(){vec2 u=uCrop.xy+v*uCrop.zw;vec2 q=u;for(int i=0;i<3;i++){float d=texture(uDepth,q).r;q=u+uPar*(d-.45);}
 q=clamp(q,vec2(.002),vec2(.998));vec3 c=texture(uDay,q).rgb;
 vec2 k=(q-vec2(.28,0.))/vec2(.44,.64);float e=SS(0.,.05,k.x)*SS(1.,.95,k.x)*SS(1.,.94,k.y);
 if(k.x>0.&&k.x<1.&&k.y<1.){if(uNight<.5)c=mix(c,texture(uFace,k).rgb,uFaceA*e);}
 vec3 n=texture(uNightT,q).rgb;
 c=mix(c,n,uNight);
 if(k.x>0.&&k.x<1.&&k.y<1.)c=mix(c,texture(uBlink,k).rgb,uBlinkA*e);
 c*=1.+uWarm*vec3(.16,.09,.02);
 vec2 w=min(v,1.-v)*uSize;float s=min(w.x,w.y);c*=mix(.45,1.,SS(0.,9.,s))*(.72+.28*SS(0.,26.,w.y+(v.y>.5?26.:0.)));
 o=vec4(c*uDim,1.);}`;
const BACK=`#version 300 es
precision highp float;in vec2 v;float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}out vec4 o;uniform vec2 uVp;uniform vec4 uB;uniform vec4 uWin[6];uniform float uNight,uT,uCold;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(v*1.6-.3)*uVp;float y=p.y/uVp.y;
 vec3 day=mix(vec3(.80,.89,.86),vec3(.36,.56,.42),SS(-.05,.9,y));day=mix(day,vec3(.13,.33,.22),SS(.35,.75,n(p*.012)+.35*n(p*.05)+y*.25-.12)*.85);
 vec3 night=mix(vec3(.10,.18,.33),vec3(.03,.09,.12),y);night=mix(night,vec3(.02,.06,.07),SS(.4,.8,n(p*.012)+y*.2));
 float cell=step(.72,h(floor(p/vec2(13.,19.))))*step(.25,fract(p.x/13.))*step(.35,fract(p.y/19.))*SS(.5,.2,y);night+=cell*vec3(1.,.66,.3)*.45;
 vec3 c=mix(mix(day,vec3(.78,.84,.88),uCold*.5),night,uNight);
 vec2 b=(p-uB.xy)/uB.zw;
 if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){float g=n(p*vec2(.5,.09))*.5+n(p*.9)*.5;vec3 k=mix(vec3(.80,.74,.64),vec3(.68,.62,.53),g);k*=.86+.18*n(p*.02);
  float sh=0.;for(int i=0;i<6;i++){vec2 q=max(uWin[i].xy-p,p-uWin[i].xy-uWin[i].zw);float d=length(max(q,0.))+min(max(q.x,q.y),0.);sh=max(sh,SS(6.,0.,d));}
  k*=1.-.35*sh;c=mix(k,k*vec3(.22,.28,.40),uNight);}
 o=vec4(c,1.);}`;
const SPR=`#version 300 es
precision highp float;in vec2 v;float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}out vec4 o;uniform sampler2D uTex;uniform float uNight;void main(){vec4 c=texture(uTex,v);c.rgb*=mix(vec3(1.),vec3(.20,.28,.36),uNight);o=c;}`;
const POOL=`#version 300 es
precision highp float;in vec2 v;float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}out vec4 o;uniform sampler2D uBase,uTin,uFew,uFaceT;uniform sampler2D uS0,uS1,uS2,uS3,uS4,uS5;uniform vec4 uSeat[6];uniform float uOn[6];uniform vec4 uScreen,uChoir;uniform float uTinA,uFewA,uFaceOn,uT,uAsp;uniform vec4 uCropP;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
vec3 patchy(vec3 c,sampler2D t,vec4 r,vec2 u,float a){vec2 k=(u-r.xy)/(r.zw-r.xy);if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.)c=mix(c,texture(t,k).rgb,a*SS(0.,.06,k.x)*SS(1.,.94,k.x)*SS(0.,.05,k.y)*SS(1.,.95,k.y));return c;}
void main(){vec2 u=uCropP.xy+v*uCropP.zw;vec3 c=texture(uBase,u).rgb;
 if(u.y<.5)c=mix(c,texture(uTin,vec2(u.x,u.y*2.)).rgb,uTinA*SS(.5,.485,u.y));
 c=patchy(c,uFew,uChoir,u,uFewA);
 c=patchy(c,uS0,uSeat[0],u,uOn[0]);c=patchy(c,uS1,uSeat[1],u,uOn[1]);c=patchy(c,uS2,uSeat[2],u,uOn[2]);c=patchy(c,uS3,uSeat[3],u,uOn[3]);c=patchy(c,uS4,uSeat[4],u,uOn[4]);c=patchy(c,uS5,uSeat[5],u,uOn[5]);
 vec2 k=(u-uScreen.xy)/(uScreen.zw-uScreen.xy);if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){vec2 q=vec2(k.x*.96+.02,.10+k.y*.80);vec3 f=texture(uFaceT,q).rgb;f=pow(f,vec3(.9))*vec3(1.08,1.,.88)*(.95+.05*sin(k.y*420.));vec2 w=min(k,1.-k);c=mix(c,f,uFaceOn*SS(0.,.03,min(w.x,w.y)));}
 // rain, outside the roof
 float r=0.;for(int i=0;i<3;i++){float s=90.+60.*float(i);vec2 q=vec2(u.x*s,u.y*s*.10+uT*(3.2-.5*float(i)));vec2 id=floor(q);float a=h(id+float(i)*7.);q.y+=a*5.;r+=SS(.06,.0,abs(fract(q.x)-.5))*step(.80,h(vec2(id.x,floor(q.y))+float(i)))*SS(0.,.5,fract(q.y))*.16;}
 float open_=max(SS(.19,.02,u.y),max(SS(.16,.02,u.x),SS(.84,.98,u.x)));c+=r*open_*SS(.0,.10,c.b-c.r)*vec3(.7,.85,1.);
 c+=.02*sin(uT*2.+u.x*30.)*vec3(1.,.7,.3)*SS(.5,.25,u.y);
 o=vec4(c,1.);}`;
const GLASS=`#version 300 es
precision highp float;in vec2 v;float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}out vec4 o;uniform sampler2D uScene,uMask,uInk;uniform vec2 uVp,uGrid;uniform vec3 uCam;uniform float uT,uNight,uCold,uInkA,uWaveT,uWaveA,uMove,uPx,uClearAll;uniform vec3 uWaveC;uniform vec2 uLight;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h(p);return vec2(n,h(p+n+3.1));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// beads of water sitting on the pane: xy = which way they bend the light, z = how much of a bead is here
vec3 beads(vec2 p,float s,float keep){vec2 q=p/s,i=floor(q),f=fract(q)-.5;vec2 r=h2(i);vec2 c=(r-.5)*.55;float rad=(.10+.26*r.x*r.x)*step(r.y,keep);vec2 d=f-c;d.y*=.86;float l=length(d);if(rad<.05)return vec3(0.);float m=SS(rad,rad*.72,l);return vec3(d/rad*m,m);}
// a few heavier drops that let go and slide
vec4 slide(vec2 p,float s){float col=floor(p.x/s);float r=h(vec2(col,7.));float sp=.05+.07*r;float per=5.;float y=p.y/s;float t=uT*uMove*sp+r*9.;float cell=floor(y/per+t*-1.+0.);float ph=fract(t);float yy=y/per-t;float id=floor(yy);float on=step(.62,h(vec2(col,id)));
 float wob=(h(vec2(id,col))-.5)*.5+.10*sin(y*1.7+col);vec2 d=vec2(fract(p.x/s)-.5-wob*.8,(fract(yy)-.78)*per);d.y*=.75;float rad=.15+.09*h(vec2(id,col+3.));float l=length(d);float m=SS(rad,rad*.7,l)*on;
 float tr=on*SS(rad*.75,rad*.2,abs(d.x))*SS(0.,-.2,d.y)*SS(-3.6,-.2,d.y);return vec4(d/rad*m,m,tr);}
vec3 blur(vec2 u,float l){vec2 e=exp2(l)*.55/vec2(textureSize(uScene,0));return (textureLod(uScene,u,l)*.28+textureLod(uScene,u+e*vec2(1,.4),l)*.18+textureLod(uScene,u+e*vec2(-1,-.4),l)*.18+textureLod(uScene,u+e*vec2(-.4,1),l)*.18+textureLod(uScene,u+e*vec2(.4,-1),l)*.18).rgb;}
void main(){vec2 p=v*uVp;vec2 w=(p-uVp*.5)/uCam.z+uCam.xy;vec2 m=w/uVp;
 vec4 M=texture(uMask,m);float f=M.r;float g=n(w*.16)*.6+n(w*.5)*.4;f+=(g-.5)*.9*f*(1.-f)*2.;
 float fog=SS(.34,.60,f);
 float ink=texture(uInk,v).a*uInkA;fog*=1.-ink*.94;fog*=1.-uClearAll;
 float rim=fog*(1.-fog)*4.;
 vec3 b1=beads(p+3.,11.,.42),b2=beads(p*1.0+40.,24.,.30);vec4 s=slide(p,46.);
 float clear_=1.-fog;
 vec2 off=(b1.xy*b1.z*5.+b2.xy*b2.z*11.)*clear_+s.xy*s.z*16.*clear_;
 vec3 rb=beads(w+9.,7.,.95);off+=rb.xy*rb.z*5.*rim;
 vec2 u=vec2(v.x,v.y)-off*2./uVp*vec2(1.,1.);u.x+=rim*.004;
 vec3 sharp=textureLod(uScene,clamp(u,.001,.999),.35+1.2*rim).rgb;
 sharp*=1.-.26*ink;
 vec3 soft=blur(v,3.5-log2(max(1.,1./uPx)));
 float grain=h(floor(p*1.5));float fine=n(w*1.4);
 vec3 milk=mix(mix(vec3(.88,.945,.915),vec3(.90,.935,.96),uCold),vec3(.20,.27,.36),uNight*.86);
 float thick=.50+.10*(n(w*.02+3.)-.5)+.05*(fine-.5)+uCold*.08;
 vec3 fogc=mix(soft*1.05,milk,thick);fogc*=1.+(grain-.5)*.035;fogc*=mix(1.06,.95,v.y);
 vec3 dropc=mix(sharp,vec3(1.),.10);
 float bead=max(max(b1.z,b2.z),s.z)*clear_+rb.z*rim*.8;
 vec2 bn=b1.xy*b1.z+b2.xy*b2.z+s.xy*s.z+rb.xy*rb.z*rim;float spec=SS(.35,.9,dot(bn,vec2(-.55,-.75)));float dark=SS(.45,1.1,dot(bn,vec2(.4,.8)));
 vec3 c=mix(sharp,fogc,fog);
 c+=clear_*spec*mix(vec3(.85),vec3(.55,.62,.75),uNight)*.55*step(.02,bead);c*=1.-dark*.35*bead;
 c+=rim*.10*mix(vec3(1.),vec3(.4,.5,.7),uNight);
 c+=clear_*.035*SS(.4,.6,n(vec2(p.x*.01+p.y*.012,1.)));
 // what Hollis is carrying, running along the clear glass
 if(uWaveA>0.&&M.g<.996){float d=M.g*255.-uWaveT;float ring=exp(-d*d*.055)+.30*SS(-26.,0.,d)*step(d,0.);c+=uWaveC*ring*uWaveA*clear_*(.75+.5*fine);}
 float vg=length((v-.5)*vec2(1.,.9));c*=1.-.22*SS(.45,.85,vg);
 o=vec4(c,1.);}`;
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};for(let i=0,k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<k;i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n)}return{p,u}}
function solid(r,g,b,a){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([r,g,b,a]));return t}
function params(min,mag){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
function start(){gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)return false;
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 pRoom=prog(VS,ROOM);pBack=prog(VS,BACK);pSprite=prog(VS,SPR);pGlass=prog(VS,GLASS);pPool=prog(VS,POOL);
 dummy=solid(120,150,135,255);black=solid(0,0,0,0);maskTex=gl.createTexture();inkTex=gl.createTexture();fbo=gl.createFramebuffer();sceneTex=null;fw=0;for(const k in tex)delete tex[k];ok=true;return true}
function init(c,relost){cv=c;if(!start())return false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});cv.addEventListener('webglcontextrestored',()=>{start();size(W,H,dpr);relost()});return true}
function size(w,h,d){W=w;H=h;dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
function load(name,src){return new Promise(r=>{const im=new Image();im.onload=()=>{if(ok){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,name.startsWith('leaf'));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);params(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);tex[name]=t}r(true)};im.onerror=()=>r(false);im.src=src})}
function drop(re){for(const k in tex)if(re.test(k)){gl.deleteTexture(tex[k]);delete tex[k]}}
function mask(data,w,h){if(!ok)return;gl.bindTexture(gl.TEXTURE_2D,maskTex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,w,h,0,gl.RG,gl.UNSIGNED_BYTE,data);params(gl.LINEAR,gl.LINEAR);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)}
function ink(c){if(!ok)return;gl.bindTexture(gl.TEXTURE_2D,inkTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);params(gl.LINEAR,gl.LINEAR)}
const unit=(i,t,loc)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t||dummy);gl.uniform1i(loc,i)};
let cur;const use=p=>{cur=p;gl.useProgram(p.p)};const U=n=>cur.u[n];
function rect(x,y,w,h,view,sx=0,sy=0,flip=1){gl.uniform1f(U('uFlip'),flip);gl.uniform4f(U('uRect'),x,y,w,h);gl.uniform3f(U('uView'),view[0],view[1],view[2]);gl.uniform2f(U('uVp'),W,H);gl.uniform2f(U('uSway'),sx,sy);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function target(){const w=cv.width,h=cv.height;if(w===fw&&h===fh&&sceneTex)return;fw=w;fh=h;if(sceneTex)gl.deleteTexture(sceneTex);sceneTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sceneTex);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h);params(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sceneTex,0)}
function draw(s){if(!ok)return;target();const full=[W/2,H/2,1];
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,fw,fh);gl.disable(gl.BLEND);
 if(s.pool){use(pPool);const P=s.pool,a=W/H,z=P.zoom||1;let cw=a<1?a:1,ch=a<1?1:1/a;cw/=z;ch/=z;const cx=.5+(P.px||0),cy=a<1?.5:P.up;
  gl.uniform4f(U('uCropP'),cx-cw/2,Math.max(0,Math.min(1-ch,cy-ch/2)),cw,ch);unit(0,tex.poolbase,U('uBase'));unit(1,tex.pooltin,U('uTin'));unit(2,tex.poolfew,U('uFew'));unit(3,tex['glad'+P.speaker],U('uFaceT'));for(let i=0;i<6;i++)unit(4+i,tex['poolseat'+i],U('uS'+i));
  gl.uniform4fv(U('uSeat'),P.seats);gl.uniform1fv(U('uOn'),P.on);gl.uniform4fv(U('uScreen'),P.screen);gl.uniform4fv(U('uChoir'),P.choir);gl.uniform1f(U('uTinA'),P.tin);gl.uniform1f(U('uFewA'),P.few);gl.uniform1f(U('uFaceOn'),P.face);gl.uniform1f(U('uT'),s.t);rect(0,0,W,H,full)}
 else{use(pBack);gl.uniform4f(U('uB'),...s.building);gl.uniform4fv(U('uWin'),s.wins);gl.uniform1f(U('uNight'),s.night);gl.uniform1f(U('uT'),s.t);gl.uniform1f(U('uCold'),s.cold);rect(-.3*W,-.3*H,1.6*W,1.6*H,s.view);
  use(pRoom);for(const r of s.rooms){const[x,y,w,h]=r.rect;if(!tex['day'+r.i])continue;const a=w/h/1.25;let cw=1,ch=1;if(a<1)cw=a;else ch=1/a;if(ch>.90){cw*=.9/ch;ch=.9}const cy=.085;
   gl.uniform4f(U('uCrop'),(1-cw)/2,cy,cw,ch);gl.uniform2f(U('uPar'),r.par[0],r.par[1]);gl.uniform1f(U('uNight'),r.night);gl.uniform1f(U('uFaceA'),r.faceA);gl.uniform1f(U('uBlinkA'),r.blink);gl.uniform1f(U('uWarm'),r.warm);gl.uniform1f(U('uDim'),r.dim??1);gl.uniform2f(U('uSize'),w,h);
   unit(0,tex['day'+r.i],U('uDay'));unit(1,tex[(r.late?'dusk':'off')+r.i]||tex['day'+r.i],U('uNightT'));unit(2,tex['depth'+r.i],U('uDepth'));unit(3,tex[r.face+r.i]||tex['day'+r.i],U('uFace'));unit(4,tex[(r.night>.5?'duskblink':'idleblink')+r.i],U('uBlink'));rect(x,y,w,h,s.view)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);use(pSprite);gl.uniform1f(U('uNight'),s.night);for(const l of s.leaves){if(!tex[l.t])continue;unit(0,tex[l.t],U('uTex'));rect(l.x,l.y,l.w,l.h,s.view,l.sway,l.hang?-1:1)}gl.disable(gl.BLEND)}
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sceneTex);gl.generateMipmap(gl.TEXTURE_2D);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);use(pGlass);
 unit(0,sceneTex,U('uScene'));unit(1,maskTex,U('uMask'));unit(2,s.ink>0?inkTex:black,U('uInk'));
 gl.uniform1f(U('uT'),s.t);gl.uniform1f(U('uNight'),s.night);gl.uniform1f(U('uCold'),s.cold);gl.uniform1f(U('uInkA'),s.ink);gl.uniform1f(U('uWaveT'),s.waveT);gl.uniform1f(U('uWaveA'),s.waveA);gl.uniform3f(U('uWaveC'),...s.waveC);gl.uniform1f(U('uMove'),s.move);gl.uniform1f(U('uPx'),dpr);gl.uniform1f(U('uClearAll'),s.clearAll||0);
 gl.uniform3f(U('uCam'),...s.view);rect(0,0,W,H,full,0,0,-1)}
return{init,size,load,mask,ink,draw,drop,has:n=>!!tex[n]}
})();

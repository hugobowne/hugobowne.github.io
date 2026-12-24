// The clay head: shaders only (plain script; the module in index.html builds the meshes).
//
// The head is one height map: for every direction out of its centre, how far away the
// clay is. A signed-distance sculpture is traced once per expression into textures; each
// frame those are blended, pushed around by the thumb map, and turned into a surface.
window.HEAD_GLSL = (() => {
  // square texture <-> direction. The middle of the texture is the tip of the nose,
  // its rim is the back of the skull.
  const map = `
  #define PI 3.14159265
  const vec3 MID=vec3(0.,.12,-.05); // rays start behind the eyes, so the clay under the nose can be seen from there
  vec3 dirOf(vec2 uv){
    vec2 q=(uv-.5)*2.; float p=min(length(q),1.);
    float a=PI*(.6*p+.4*p*p*p);
    vec2 n=p>1e-5?q/length(q):vec2(0.);
    return vec3(n*sin(a),cos(a));
  }`;

  const sculpt = `
  precision highp float;
  varying vec2 vUv;
  uniform int part;
  ${map}
  float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
  float smax(float a,float b,float k){return -smin(-a,-b,k);}
  float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
  float lipD=1.,lineD=1.;
  float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
  const vec3 EYE=vec3(.305,.03,.565);
  const float ER=.2;
  // s smile, o open mouth, l lids closed, b brows (+ sad, - stern)
  float face(vec3 p,float s,float o,float l,float b,out float ball){
    float sx=p.x; p.x=abs(p.x);
    float d=ell(p-vec3(0.,.42,-.14),vec3(.80,.80,.90));
    d=smin(d,ell(p-vec3(0.,-.22,.10),vec3(.63,.95,.70)),.22);
    // jaw and chin
    vec3 j=p-vec3(0.,-.98-.10*o,.44); d=smin(d,ell(j,vec3(.26,.20,.29)),.22);
    d=smin(d,cone(p,vec3(.52,-.62-.05*o,.0),vec3(.16,-1.0-.08*o,.42),.15,.13),.2);
    // cheekbones ride up with the smile
    d=smin(d,ell(p-vec3(.44+.02*s,-.25+.085*s,.50+.03*s),vec3(.23,.17,.19)),.2);
    // hollow under the cheek
    d=smax(d,-ell(p-vec3(.63,-.55,.55),vec3(.10,.2,.12)),.25);
    // sockets
    vec3 e=p-vec3(.315,.055,.86); d=smax(d,-ell(e,vec3(.235,.150,.20)),.14);
    // brow: a heavy ridge that lifts in the middle when hurt
    vec3 bi=vec3(.10,.245+.12*b,.80), bo=vec3(.36,.30-.01*b,.755), bt=vec3(.60,.17-.09*b,.52);
    d=smin(d,min(cone(p,bi,bo,.055,.07),cone(p,bo,bt,.07,.04)),.12);
    // eyeball
    ball=length(p-EYE)-ER;
    // lids: a thicker shell, cut open in an almond
    vec3 q=p-EYE; 
    float up=.075-.155*l-.030*s, lo=-.095+.045*l+.050*s;
    float ax=q.x*.95; 
    float almond=1.-ax*ax*13.;
    float cutU=q.y-(up*almond+ -.02*(1.-almond))-.03*q.x, cutL=(lo*almond+ -.02*(1.-almond))-q.y;
    float shell=length(q)-(ER+.034);
    float lidU=smax(shell,-cutU,.018), lidL=smax(length(q)-(ER+.024),-cutL,.018);
    float lids=min(lidU,lidL);
    lids=smax(lids,abs(q.x)-.235,.05);
    d=smin(d,lids,.045);
    // nose
    float n=cone(p,vec3(0.,.22,.755),vec3(0.,-.25,.945),.060,.088);
    n=smin(n,ell(p-vec3(0.,-.275,.955),vec3(.108,.090,.105)),.07);
    n=smin(n,ell(p-vec3(.105+.018*s,-.305+.012*s,.855),vec3(.078,.070,.105)),.05);
    n=smax(n,-ell(p-vec3(.062,-.362,.90),vec3(.034,.03,.05)),.03);
    d=smin(d,n,.075);
    // muzzle
    d=smin(d,ell(p-vec3(0.,-.60,.62),vec3(.31,.21,.20)),.20);
    // crease from nose to mouth corner, deeper with the smile
    d=smax(d,-(cone(p,vec3(.19,-.34,.86),vec3(.37+.05*s,-.58+.07*s,.71),.012,.03)),.05+.05*s);
    // lips
    // the whole mouth is made flat, then bent: corners up to smile, down when hurt
    float cx=.275+.095*s-.05*o, ml=-.600-.030*s, rise=.030*0.+.150*s-.075*b;
    float xn=p.x/cx, xb=min(xn*xn,1.7);
    vec3 m=vec3(p.x,p.y-ml-rise*xb+.012*xb*(1.-s),p.z+(.80+.25*s)*p.x*p.x);
    float gape=o*max(0.,1.-xn*xn);
    float ul=ell(m-vec3(cx*.36,.044+.030*gape,.795),vec3(cx*.62,.050+.008*s,.120));
    float ll=ell(m-vec3(0.,-.062-.135*gape,.780),vec3(cx*.86,.066,.128));
    lipD=min(ul,ll); d=smin(d,ul,.03); d=smin(d,ll,.035);
    float line=max(abs(m.y+.052*gape-.010*exp(-xn*xn*9.))-(.0115+.064*gape),max(p.x-cx*1.06,.80-m.z));
    lineD=line; d=smax(d,-line,.02);
    // groove under the lower lip
    d=smax(d,-ell(p-vec3(0.,-.845-.10*o,.80),vec3(.14,.035,.05)),.08);
    // ears
    vec3 r=p-vec3(.80,-.03,-.10); r.xz=rot(-.35)*r.xz;
    float ear=ell(r,vec3(.075,.27,.17)); ear=smax(ear,-ell(r-vec3(.07,.02,.03),vec3(.05,.17,.09)),.05);
    ear=smin(ear,ell(p-vec3(.77,-.33,-.03),vec3(.06,.12,.07)),.06);
    d=smin(d,ear,.07);
    // neck, always under water
    d=smin(d,cone(p,vec3(0.,-.6,-.28),vec3(0.,-2.2,-.45),.40,.46),.2);
    return d;
  }
  float trace(vec3 d,float s,float o,float l,float b,out float m,out float lip){
    float t=2.1,ball=1.,f=1.;
    for(int i=0;i<150;i++){
      vec3 p=MID+d*t; f=min(face(p,s,o,l,b,ball),ball);
      if(f<.0003||t<.2)break; t-=f*.8;
    }
    vec3 p=MID+d*t; float sk=face(p,s,o,l,b,ball);
    m=smoothstep(-.004,.004,sk-ball); lip=.5*(1.-smoothstep(-.002,.020,lipD))+.5*(1.-smoothstep(-.002,.010,lineD));
    return t;
  }
  void main(){
    vec3 d=dirOf(vUv); float m,m2,lip,l2;
    float r=trace(d,0.,0.,0.,0.,m,lip);
    if(part==0){
      float hi=floor(r*64.)/64.;
      gl_FragColor=vec4(hi,r-hi,trace(d,1.,0.,0.,0.,m2,l2)-r,trace(d,0.,1.,0.,0.,m2,l2)-r);
    }else if(part==1){
      float lid=trace(d,0.,0.,1.,0.,m2,l2)-r;
      gl_FragColor=vec4(lid,trace(d,0.,0.,0.,1.,m2,l2)-r,m,lip);
    }else if(part==3){ float a,b1; trace(d,1.,0.,0.,0.,m2,a); trace(d,0.,1.,0.,0.,m2,b1); gl_FragColor=vec4(lip,a,b1,1.);
    }else{ // for touch: the height, packed in bytes
      float v=clamp(r/2.5,0.,.9999)*255.; gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);
    }
  }`;

  // soften the traced map a little, as wet hands would
  const soften = `
  precision highp float;
  varying vec2 vUv; uniform sampler2D src; uniform float px; uniform int hilo;
  void main(){
    vec4 s=vec4(0.); float k=0.;
    for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){float w=exp(-float(i*i+j*j)*.22);vec4 v=texture2D(src,vUv+vec2(float(i),float(j))*px);if(hilo==1){v.x+=v.y;}s+=v*w;k+=w;}
    s/=k; if(hilo==1){float hi=floor(s.x*64.)/64.;s.y=s.x-hi;s.x=hi;}
    gl_FragColor=s;
  }`;

  // blend expressions, apply the thumb map, inlay the eyes
  const blend = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D baseA,baseB,mouth,thumb;
  uniform vec4 expr; // smile, open, lids, brow
  uniform vec3 gazeL,gazeR;
  ${map}
  void main(){
    vec4 w=texture2D(thumb,vUv);
    vec2 u=vUv-w.xy;
    vec4 a=texture2D(baseA,u),b=texture2D(baseB,u);
    float fine=a.y+a.z*expr.x+a.w*expr.y+b.x*expr.z+b.y*expr.w+w.z;
    float r=a.x+fine;
    // iris and pupil: 0 clay, .33 white, .66 copper ring, 1 dark
    float ball=b.z*(1.-smoothstep(.0,.028,b.x*expr.z+a.z*expr.x+abs(w.z)*2.));
    float eye=0.;
    if(ball>.01){
      vec3 p=MID+dirOf(u)*(a.x+a.y); float s=sign(p.x);
      vec3 n=normalize(vec3(abs(p.x),p.yz)-vec3(.305,.03,.565)); n.x*=s;
      float c=acos(clamp(dot(n,s>0.?gazeL:gazeR),-1.,1.));
      eye=mix(.33,1.,1.-smoothstep(.40,.43,c));
      eye=mix(eye,.66,smoothstep(.36,.39,c)*(1.-smoothstep(.43,.46,c)));
      fine-=.006*(1.-smoothstep(.40,.45,c));
      eye*=smoothstep(.3,.6,ball);
    }
    if(eye<.05){vec3 k=texture2D(mouth,u).xyz;float s=clamp(expr.x,0.,1.),o=clamp(expr.y*1.3,0.,1.);eye=-mix(mix(k.x,k.y,s),k.z,o*(1.-s*.5));}
    float hi=floor(r*64.)/64.;
    gl_FragColor=vec4(hi,(a.x-hi)+fine,w.w,eye);
  }`;

  const normal = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D shape; uniform float px;
  ${map}
  float R(vec2 u){vec4 s=texture2D(shape,u);return s.x+s.y;}
  vec3 P(vec2 u){return dirOf(u)*R(u);}
  void main(){
    vec2 u=(vUv-.5); float l=length(u); u=u*min(1.,(.4975)/max(l,1e-4))+.5;
    vec2 e=vec2(px,0.);
    vec3 n=normalize(cross(P(u+e.xy)-P(u-e.xy),P(u+e.yx)-P(u-e.yx)));
    float r=R(u),h1=0.,h2=0.;
    for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 k=vec2(cos(a),sin(a));
      h1+=max(0.,R(u+k*.010)-r-.002); h2+=max(0.,min(.3,R(u+k*.034)-r-.004));}
    float ao=1./(1.+h1*4.5+h2*2.0);
    gl_FragColor=vec4(n,ao);
  }`;

  // the thumb: drags what is there along with it and leaves a dent with ridges
  const stroke = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D thumb; uniform vec2 from,to; uniform float rad,press,time,stamp,spin;
  float n2(vec2 p){return sin(p.x*1.7+sin(p.y*2.3))*.5+sin(p.y*1.9+p.x)*.5;}
  void main(){
    vec2 ab=to-from; float L=max(dot(ab,ab),1e-9);
    float h=clamp(dot(vUv-from,ab)/L,0.,1.);
    float d=length((vUv-from-ab*h)*vec2(1.,.84))/rad;
    float w=exp(-d*d*1.6);
    vec2 mv=ab*w*.92;
    vec4 o=texture2D(thumb,vUv-mv);
    o.xy+=mv; float m=length(o.xy); o.xy*=min(1.,.062/max(m,1e-5));
    float lead=dot(vUv-to,normalize(ab+1e-6));
    float rim=exp(-pow((d-1.25)/.38,2.));
    o.z+=press*(-.0065*exp(-d*d*2.2)+.0028*rim*(1.+sign(lead)*.8*step(1e-5,length(ab))));
    o.z=clamp(o.z,-.055,.05);
    if(stamp>0.){
      vec2 q=(vUv-to)/rad; float c=cos(spin),s=sin(spin); q=mat2(c,-s,s,c)*q; q.y*=.80;
      float k=length(q);
      // a whorl low down, arches above it
      vec2 z=q-vec2(.05,-.12); float ring=length(z*vec2(1.12,.92))+.05*n2(q*3.);
      float arch=q.y+.55*q.x*q.x+.05*n2(q*2.5+3.);
      float f=mix(ring,arch,smoothstep(.25,.75,q.y+.1));
      float rid=sin(f*46.);
      float in1=1.-smoothstep(.72,1.0,k);
      o.z=mix(o.z,o.z-.007*in1+.0042*rid*in1,stamp);
    }
    o.w=max(o.w,mix(o.w,time,smoothstep(.15,.6,w)));
    gl_FragColor=o;
  }`;
  return { map, sculpt, soften, blend, normal, stroke };
})();

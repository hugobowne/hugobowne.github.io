// One shading patch shared by everything in the hall: cloth and knit texture for puppets, and the white of Monday.
// uK holds twelve spheres of colour: what was written down. uWhite turns the rest of the hall to plaster.
window.makeShade=function(THREE){
const U={uWhite:{value:0},uK:{value:Array.from({length:12},()=>new THREE.Vector4(0,0,0,0))},uTime:{value:0}};
const KNOW=`uniform float uWhite;uniform vec4 uK[12];varying vec3 vWp;
float known(vec3 p){float k=0.;float w=sin(p.x*3.1+p.y*2.3)*.22+sin(p.z*4.3-p.y*3.7)*.18+sin((p.x+p.z)*11.)*.05;for(int i=0;i<12;i++){vec4 s=uK[i];if(s.w>0.){vec3 d=p-s.xyz;d.y*=.8;k=max(k,1.-smoothstep(s.w-.1,s.w+.06,length(d)+w*min(1.,s.w*.35)));}}return k;}
vec3 plaster(vec3 c,vec3 p){if(uWhite<=0.)return c;float l=dot(c,vec3(.3,.59,.11));return mix(c,vec3(.78,.775,.755)*(.86+.2*sqrt(l)),uWhite*(1.-known(p)));}`;
function patch(m,kind){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const self=m.userData.self;if(self)s.uniforms.uSelf=self;const pup=kind==='puppet',inst=kind==='flower';
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;'+(pup?'attribute float aMat;varying float vMat;varying vec3 vOp;':'')).replace('#include <project_vertex>',`#include <project_vertex>
  vec4 lfw=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  lfw=instanceMatrix*lfw;
  #endif
  vWp=(modelMatrix*lfw).xyz;`+(pup?'vMat=aMat;vOp=position;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+(self?KNOW.replace('uniform float uWhite;','uniform float uWhite,uSelf;').replace('float k=0.;','if(uSelf>=0.)return uSelf;float k=0.;'):KNOW)+(pup?`varying float vMat;varying vec3 vOp;
  float knit(vec3 p,out float h){float a=atan(p.x,p.z)*.16;vec2 q=vec2(a,p.y)*vec2(95.,82.);q.y+=abs(fract(q.x)-.5)*1.1;vec2 f=fract(q)-.5;h=smoothstep(.62,.05,length(f*vec2(1.,.9)));return h;}`:''));
  if(pup)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`vec3 vc=pow(vColor.rgb,vec3(2.2));float px=length(fwidth(vOp));float hh=0.;
  if(vMat>.5&&vMat<1.5){float fade=1.-smoothstep(.0025,.007,px);knit(vOp,hh);vc*=mix(.94,.62+.5*hh,fade);}
  else if(vMat>1.5&&vMat<2.5){float fade=1.-smoothstep(.0015,.004,px);vc*=1.-.13*fade*(.5+.5*sin(vOp.x*1300.)*sin(vOp.y*1300.));}
  else if(vMat>2.5&&vMat<3.5){float a=atan(vOp.x,vOp.z);vc*=.86+.2*sin(a*90.+vOp.y*60.)*sin(a*31.+vOp.y*140.);}
  else if(vMat<.5){float n=sin(vOp.x*420.+sin(vOp.y*310.)*2.)*sin(vOp.y*390.+vOp.z*350.);vc*=1.+.018*n;}
  diffuseColor.rgb*=vc;diffuseColor.rgb=plaster(diffuseColor.rgb,vWp);`);
  else s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=plaster(diffuseColor.rgb,vWp);');
  if(m.userData.extra)m.userData.extra(s);
  // emissive things go dark on Monday unless they were written about
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-uWhite*(1.-known(vWp))*.8;')};
  m.customProgramCacheKey=()=>kind+(m.userData.self?'self':'')+(m.userData.key||'');return m}
return{U,patch,KNOW}};

// Die Trainerin als räumlicher Körper. figure.js liefert die Haltung, hier entstehen daraus
// Muskeln, Kleidung, Gesicht, Licht und Schatten. Gerechnet wird auf der Grafikkarte (WebGL).
// Achsen: x nach rechts, y nach unten (wie die Bühne in figure.js), z zum Betrachter.
import { GROUND, H, MOVES, W, pose, skeleton } from './figure.js';

/** So weit reicht das Bild links, rechts und oben über die Bühne hinaus, für gestreckte Arme. */
export const EDGE = 40;
const rad = Math.PI / 180;
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Aus der flachen Haltung wird eine räumliche: jedes Gelenk bekommt eine Tiefe. */
export function rig(id, t) {
  const m = MOVES[id], p = pose(id, t), k = skeleton(id, p), front = m.view === 'front';
  const up = [Math.sin(p.lean * rad), -Math.cos(p.lean * rad), 0], ahead = front ? [0, 0, 1] : [Math.cos(p.lean * rad), Math.sin(p.lean * rad), 0];
  const wide = front ? [Math.cos(p.lean * rad), Math.sin(p.lean * rad), 0] : [0, 0, 1];
  const v = (q, z) => [q[0], q[1], z];
  const headLean = m.head ?? p.lean * 0.55, tilt = headLean * (m.head ? 0.75 : front ? 1 : 0.7);
  const head = [k.neck[0] + Math.sin(headLean * rad) * 21, k.neck[1] - Math.cos(headLean * rad) * 21, 0];
  const limbs = {};
  for (const [n, s] of [['n', front ? 0 : 1], ['f', front ? 0 : -1]]) {
    const leg = k[`${n}Leg`], arm = k[`${n}Arm`], sh = k[`${n}S`], hip = k[`${n}H`], kind = (n === 'f' ? m.farHand : null) ?? m.hand;
    const a = v(hip, s * 7), b = v(leg.mid, front ? 3 : s * 7.6), c = v(leg.end, s * 7);
    // Hände, die vor Brust, Bauch oder Gesicht sind, müssen vor dem Körper liegen
    const near = (q, r) => clamp(1.6 - Math.hypot(arm.end[0] - q[0], arm.end[1] - q[1]) / r, 0, 1);
    const chest = add(p.hip, up, 24), reach = front ? near(chest, 24) : 0, face = front ? 0 : near(head, 22);
    const hand = v(arm.end, front ? 1 + 15 * reach : s * (17 - 9 * face)), elbow = v(arm.mid, front ? 1 + 6 * reach : s * 18), shoulder = v(sh, s * 14);
    const shin = unit(sub(c, b)), dy = GROUND - 1 - c[1];
    let toe;
    if (front) toe = unit([n === 'n' ? -0.18 : 0.18, clamp(dy - 4, 0, 11) / 13, 1]);
    else if (m.scroll === 'stairs') toe = [1, 0, 0];
    else if (dy <= 15 && dy >= 0) toe = unit([Math.sqrt(256 - dy * dy), dy - 4, 0]);
    else toe = unit([shin[1], -shin[0], 0]);
    const fore = unit(sub(hand, elbow)), points = kind === 'up' ? [0, -1, 0] : kind === 'floor' ? [1, 0, 0] : fore;
    const flat = kind === 'up' ? [1, 0, 0] : kind === 'floor' ? [0, 1, 0] : front ? [0, 0, 1] : [0, 0, 1];
    const palm = unit(add(flat, points, -dot(flat, points)));
    limbs[n] = { a, b, c, toe, shoulder, elbow, hand: add(hand, fore, -4), points, palm, fist: kind === 'fist' ? 1 : 0 };
  }
  const U = [Math.sin(tilt * rad), -Math.cos(tilt * rad), 0], f0 = front ? [0, 0, 1] : [Math.cos(tilt * rad), Math.sin(tilt * rad), 0];
  const yaw = front ? 0.12 : m.head ? 0.2 : 0.5, F = front ? f0 : add(f0.map((x) => x * Math.cos(yaw)), [0, 0, 1], Math.sin(yaw)), R = cross(F, U).map((x) => -x);
  const swing = Math.sin(p.phase * Math.PI * 4) * (m.scroll || ['jack', 'cheer', 'highknee', 'heels', 'skater', 'climber', 'starstep', 'sidestep'].includes(id) ? 5 : 1.2);
  const exhale = m.air && p.at > 0 && p.at < 1;
  return { front, up, ahead, wide, hip: v(p.hip, 0), neck: v(k.neck, 0), head, U, F, R, limbs, swing, phase: p.phase,
    lung: m.air ? 1 + (p.at < 1 ? 1 - p.at : (p.at - 1) / (m.frames.length - 1)) * 0.1 : 1 + Math.sin(t / 600) * 0.015,
    lids: t % 3400 > 3250 || (m.air && !exhale) ? 1 : 0, mouth: exhale ? 1 : id === 'cheer' ? 2 : 0, slope: front ? 0.1 : m.wallLeft ? 0.1 : 0.3 };
}

const FS = `precision highp float;
uniform vec4 Z;uniform float SL,LU,LD,MO,FR;uniform vec3 HP,NK,HD,U,F,R,UP,AH,WI,T1,T2,T3;
uniform vec3 A[2],B[2],C[2],TO[2],S[2],E[2],HA[2],PO[2],PA[2];uniform float FI[2];
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sx(float a,float b,float k){return -sm(-a,-b,k);}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r1,r2,h);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec3 side(vec3 f,vec3 d){return normalize(f-d*dot(f,d)+1e-4);}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec2 best;
void put(float d,float id){if(d<best.x)best=vec2(d,id);}
// 1 Haut, 2 Oberteil, 3 Leggings, 4 Schuh, 5 Sohle, 6 Haar, 7 Haargummi
vec3 torso(vec3 p){vec3 q=p-HP;return vec3(dot(q,WI),dot(q,UP),dot(q,AH));}
vec3 headL(vec3 p){vec3 q=p-HD;return vec3(dot(q,R),dot(q,U),dot(q,F));}
float legs(vec3 p,vec3 a,vec3 b,vec3 c){
 float g=min(cone(p,a,b,11.,8.),cone(p,b,c,8.,6.));if(g>7.)return g;
 vec3 t=normalize(b-a),s=normalize(c-b),ft=side(AH,t),fs=side(AH,s);
 float d=cone(p,a,b,8.4,5.0);
 d=sm(d,cone(p,mix(a,b,.18)+ft*1.6,mix(a,b,.72)+ft*1.3,6.8,4.7),4.);
 d=sm(d,cone(p,mix(a,b,.1)-ft*2.2,mix(a,b,.6)-ft*1.,6.8,4.4),4.);
 float e=cone(p,b,c,4.5,2.7);
 e=sm(e,cone(p,mix(b,c,.16)-fs*1.9,mix(b,c,.46)-fs*1.5,4.2,2.9),3.);
 e=sm(e,length(p-b-ft*.9)-4.,3.);
 return sm(d,e,3.);}
void foot(vec3 p,vec3 c,vec3 d,vec3 s){
 vec3 u=side(s,d),w=cross(d,u);vec3 q=p-c;vec3 l=vec3(dot(q,d),dot(q,u),dot(q,w));
 if(length(l-vec3(5.,3.,0.))>20.){put(length(l-vec3(5.,3.,0.))-14.,4.);return;}
 float wd=mix(3.,4.1,smoothstep(-4.,9.,l.x))-.05*max(0.,l.x-10.)*max(0.,l.x-10.);
 float sole=box(l-vec3(4.6,4.1,0.),vec3(10.3,1.1,wd+.5),1.05);
 float up=cone(l,vec3(-1.6,1.2,0.),vec3(10.4,2.3,0.),3.9,2.6);
 up=sm(up,cone(l,vec3(-.6,-3.4,0.),vec3(3.,1.,0.),3.3,3.2),3.);
 up=max(up,l.y-4.);
 put(up,4.);put(sole,5.);}
void hand(vec3 p,vec3 h,vec3 d,vec3 n,float fist,float sgn){
 vec3 w=cross(d,n);vec3 q=p-h;vec3 l=vec3(dot(q,d),dot(q,w),dot(q,n));float D;
 if(fist>.5){D=box(l-vec3(4.4,0.,0.),vec3(3.7,3.5,2.7),2.3);D-=.22*sin(l.y*2.6)*smoothstep(2.,6.,l.x);D=sm(D,cone(l,vec3(2.5,-2.4,2.),vec3(6.,.4,2.9),1.35,1.2),1.);}
 else{D=box(l-vec3(3.8,0.,0.),vec3(3.6,3.1,1.35),1.3);
  float y=clamp(floor(l.y/1.5+.5+.5)-.5,-1.5,1.5);float ln=11.6-abs(y+.2)*1.1;
  float fy=clamp(floor(l.y/1.52)+.5,-1.5,1.5)*1.52;ln=12.4-abs(fy-.6)*.75;
  D=sm(D,cone(l,vec3(6.4,fy*.95,0.),vec3(ln,fy*1.02,.3),.95,.68),.7);
  D=sm(D,cone(l,vec3(1.6,-2.4,.4),vec3(6.8,-4.9,1.),1.25,.8),1.4);}
 put(D,1.);}
float face(vec3 l){
 float d=ell(l-vec3(0.,2.2,-1.2),vec3(8.3,9.8,9.6));
 d=sm(d,ell(l-vec3(0.,-3.8,1.8),vec3(6.7,7.8,7.0)),4.);
 d=sm(d,ell(l-vec3(0.,-9.2,5.),vec3(2.9,2.3,2.6)),3.4);
 vec3 a=vec3(abs(l.x),l.yz);
 d=sm(d,length(a-vec3(3.9,-2.9,4.7))-3.5,2.6);
 d=-sm(-d,length(a-vec3(3.5,.5,11.2))-2.9,2.2);
 d=sm(d,cone(l,vec3(0.,1.,8.1),vec3(0.,-2.3,9.9),.75,1.15),1.5);
 d=sm(d,length(a-vec3(.95,-2.7,9.)) -.75,.8);
 d=sm(d,ell(a-vec3(0.,-5.6,8.),vec3(2.4,.75,1.2)),.9);d=sm(d,ell(a-vec3(0.,-6.9,7.8),vec3(2.,.8,1.2)),.9);
 d=sm(d,ell(a-vec3(8.2,-.3,-.8),vec3(1.1,2.5,1.7)),.7);
 return d;}
float map(vec3 p){
 best=vec2(1e3,0.);
 vec3 q=torso(p);vec3 a=vec3(abs(q.x),q.yz);
 // Rumpf
 float pel=ell(q-vec3(0.,1.5,-.6),vec3(14.2,10.5,9.4));
 pel=sm(pel,length(a-vec3(6.6,-2.6,-4.6))-7.2,4.);
 float st=ell(q-vec3(0.,17.,.2),vec3(10.2,16.,7.3));
 float ch=ell(q-vec3(0.,34.5,.0),vec3(13.2,14.,8.6)*vec3(1.,1.,LU));
 float bo=sm(st,ch,7.);
 bo=sm(bo,length(a-vec3(5.6,32.2,5.6*LU))-5.1,4.2);
 bo=sm(bo,ell(a-vec3(7.2,37.,-4.2),vec3(6.,8.,4.)),4.);
 float lg=1e3;
 for(int i=0;i<2;i++)lg=min(lg,sm(legs(p,A[i],B[i],C[i]),pel,6.));
 // Taschen im Stoff und Falten
 float wr=(no(vec2(q.y*.55+q.x*.22,atan(q.x,q.z)*2.2))-.5)*smoothstep(24.,12.,q.y);
 float top=sm(bo,sm(pel,st,6.)-.7,3.)-.35-wr*.8;
 top=max(top,7.5+sin(atan(q.x,q.z)*3.)*.5-q.y);
 float skin=cone(p,NK-UP*4.-AH*.8,mix(NK,HD,.62)-F*2.2,4.3,3.7);
 skin=sm(skin,cone(q,vec3(-9.,43.,-1.),vec3(9.,43.,-1.),3.6,3.6),5.);
 float neckcut=ell(q-vec3(0.,49.,3.),vec3(8.2,8.,8.5));
 for(int i=0;i<2;i++){
  vec3 s=S[i],e=E[i],h=HA[i],t=normalize(e-s);
  foot(p,C[i],TO[i],normalize(C[i]-B[i]));
  float g=min(cone(p,s,e,9.,6.),cone(p,e,h+PO[i]*7.,6.,8.));if(g>7.){put(g,1.);continue;}
  vec3 sh=mix(s,NK,.12)-UP*.8;
  float ar=cone(p,sh,e,4.7,3.25);ar=sm(ar,cone(p,mix(s,e,.3)+side(AH,t)*.8,mix(s,e,.7)+side(AH,t)*.7,3.5,2.9),2.5);
  float fo=cone(p,e,h,3.3,2.15);fo=sm(fo,cone(p,mix(e,h,.12),mix(e,h,.5),3.5,2.6),2.);
  ar=sm(ar,fo,1.6);ar=sm(ar,length(p-h-PO[i])-2.2,1.5);put(ar,1.);
  hand(p,h,PO[i],PA[i],FI[i],i==0?1.:-1.);
  float cut=dot(p-s,t)-11.5;
  float sl=cone(p,sh,mix(s,e,.5)+UP*0.,5.35,5.1)-(no(vec2(dot(p-s,t)*.7,p.y*.3+p.z*.4))-.5)*.5;
  top=sm(top,max(sl,cut),2.5);
 }
 top=max(top,-neckcut);
 put(skin,1.);put(lg,3.);put(top,2.);
 // Kopf
 vec3 l=headL(p);float hd=length(l);
 if(hd>24.)put(hd-17.,1.);else{
  put(face(l),1.);
  float hr=ell(l-vec3(0.,3.,-1.8),vec3(9.1,10.2,10.2));
  hr=sm(hr,ell(l-vec3(0.,-2.5,-5.),vec3(7.6,7.6,6.4)),4.);
  float fc=ell(l-vec3(1.2,-2.6,9.),vec3(8.8,12.,9.4));fc=min(fc,ell(vec3(abs(l.x),l.yz)-vec3(9.,-4.5,2.),vec3(4.,6.6,4.8)));
  hr=sx(hr,-fc,1.6);
  float w=sin(atan(l.x-1.8,l.z+4.)*26.+l.y*.7)*.12+sin(l.x*3.+l.y*1.3)*.08;
  put(hr-w,6.);
 }
 float tl=cone(p,T1,T2,2.6,4.1);tl=sm(tl,cone(p,T2,T3,4.1,.9),2.);
 tl+=sin(p.x*2.4+p.z*3.+p.y*.4)*.16;put(tl,6.);
 put(length(p-T1)-3.1,7.);
 return best.x;}
vec3 lin(vec3 c){return c*c;}
// Abstand des Bildpunkts zur Haltung, flach gemessen. Leere Stellen kosten so fast nichts.
vec2 fl(vec3 p){return vec2(p.x-SL*p.z,p.y+.05*p.z);}
float bar(vec2 p,vec3 a3,vec3 b3){vec2 a=fl(a3),d=fl(b3)-a;return length(p-a-d*clamp(dot(p-a,d)/(dot(d,d)+.01),0.,1.));}
void main(){
 vec2 s=vec2((gl_FragCoord.x-Z.x)/Z.z,(Z.y-gl_FragCoord.y)/Z.z);
 float bd=min(bar(s,HP,NK)-19.,min(bar(s,HD,HD)-17.,min(bar(s,T1,T2),bar(s,T2,T3))-7.));
 for(int i=0;i<2;i++)bd=min(bd,min(min(bar(s,A[i],B[i])-12.,bar(s,B[i],C[i])-9.),min(bar(s,C[i],C[i]+TO[i]*11.)-9.,min(bar(s,S[i],E[i])-9.,bar(s,E[i],HA[i]+PO[i]*8.)-9.))));
 if(bd>0.)discard;
 vec3 rd=normalize(vec3(-SL,.05,-1.)),ro=vec3(s,0.)-rd*(48./-rd.z);
 // map() steht nur an drei Stellen, sonst dauert das Übersetzen auf dem Handy zu lange
 float t=0.,near=1e3,tn=0.,px=1./Z.z;
 for(int i=0;i<56;i++){float d=map(ro+rd*t);if(d<near){near=d;tn=t;}if(d<.05||t>112.)break;t+=d*.92;}
 if(near>px*.8)discard;
 float al=near<.05?1.:smoothstep(px*.8,0.,near);
 vec3 p=ro+rd*tn,n=vec3(0.);
 for(int i=0;i<5;i++){vec3 e=i==0?vec3(1,-1,-1):i==1?vec3(-1,-1,1):i==2?vec3(-1,1,-1):i==3?vec3(1):vec3(0.);n+=e*map(p+e*.35);}
 n=normalize(n);float id=best.y;
 vec3 c=vec3(.88,.60,.46);float gl=.18,po=18.;vec3 l=headL(p),q=torso(p);
 if(id<1.5){
  float hd=step(length(l),16.)*step(-14.,l.y);
  if(hd>.5&&l.z>0.){
   vec2 m=vec2(abs(l.x)-3.5,l.y-.35);float sg=sign(l.x);
   c=mix(c,vec3(.90,.42,.36),.30*exp(-dot(vec2(abs(l.x)-5.,l.y+3.6),vec2(abs(l.x)-5.,l.y+3.6))*.13));
   c=mix(c,vec3(.80,.42,.34),.25*smoothstep(3.2,1.6,length(m*vec2(.8,1.2))));
   float op=(1.-LD);float hx=m.x/2.35;float up=1.55*op*sqrt(max(0.,1.-hx*hx))+.1,lo=-1.05*op*sqrt(max(0.,1.-hx*hx*.9));
   float ey=max(max(m.y-up,lo-m.y),abs(m.x)-2.3);float aa=px*.8;
   vec3 ec=vec3(.97,.96,.95)*mix(.72,1.,smoothstep(up,up-1.1,m.y));
   vec2 ip=vec2(m.x*sg-.12*(1.-FR),m.y-.1);float ir=length(ip);
   ec=mix(ec,mix(vec3(.46,.62,.34),vec3(.16,.26,.15),smoothstep(.3,1.3,ir+ip.y*.35)),smoothstep(1.32+aa,1.32-aa,ir));
   ec=mix(ec,vec3(.03),smoothstep(.62+aa,.62-aa,ir));ec=mix(ec,vec3(1.),smoothstep(.36+aa,.36-aa,length(ip-vec2(-.45,.5))));
   float em=smoothstep(aa,-aa,ey)*op;c=mix(c,ec,em);if(em>.5){gl=.5;po=60.;}
   float la=abs(m.y-up)-.24-.14*smoothstep(0.,2.3,m.x);c=mix(c,vec3(.10,.05,.05),smoothstep(aa,-aa,max(la,abs(m.x)-2.5)));
   float by=3.35-.10*(m.x+.15)*(m.x+.15)-.03*m.x;float bw=.42-.09*m.x;c=mix(c,vec3(.24,.13,.09),.92*smoothstep(aa,-aa,max(abs(m.y-by)-bw,abs(m.x-.15)-2.7)));
   float k=l.x/2.95;float my=-6.35+1.05*k*k;float lp=sqrt(max(0.,1.-k*k));
   float ga=MO>1.5?1.5:MO>.5?.9:0.;if(MO>.5&&MO<1.5){k=l.x/1.2;lp=sqrt(max(0.,1.-k*k));my=-6.2;}
   float lu=my+(.85-.25*exp(-k*k*14.))*lp+ga*.25*lp,ld=my-1.05*lp-ga*lp;
   c=mix(c,vec3(.80,.32,.31),.85*smoothstep(aa,-aa,max(max(l.y-lu,ld-l.y),abs(k)-1.)));
   if(ga>0.){float gp=max(max(l.y-my-ga*.12*lp,my-ga*.75*lp-l.y),abs(k)-.94);c=mix(c,MO>1.5?mix(vec3(.98),vec3(.45,.10,.12),smoothstep(my-.5,my-.6,l.y)):vec3(.35,.08,.09),smoothstep(aa,-aa,gp));}
   else c=mix(c,vec3(.42,.13,.13),.9*smoothstep(aa,-aa,max(abs(l.y-my)-.13,abs(k)-1.08)));
  }else c=mix(c,vec3(.88,.52,.42),.25*no(p.xy*.3));
 }else if(id<2.5){c=vec3(.07,.66,.62);c=mix(c,vec3(.98,.99,1.),smoothstep(.35,.25,abs(q.y-9.)-.35)*.0);
  float st=smoothstep(1.1,.9,abs(abs(q.x)-9.8-(q.y-20.)*.08))*step(6.,q.y)*step(q.y,38.);c=mix(c,vec3(.03,.44,.44),st*.75);gl=.10;po=10.;}
 else if(id<3.5){c=vec3(.17,.20,.36);gl=.22;po=14.;
  for(int i=0;i<2;i++){vec3 d=normalize(B[i]-A[i]);vec3 w=side(WI,d);float o=(i==0?FR>.5?-1.:1.:FR>.5?1.:-1.);
   vec3 g=normalize(C[i]-B[i]);vec3 a=p-A[i],b=p-B[i];float h1=dot(a,d),h2=dot(b,g);
   float s1=abs(dot(a,side(AH,d))),s2=abs(dot(b,side(AH,g)));float on=0.;
   if(h1>4.&&h1<36.&&dot(a,w)*o>2.&&length(a-d*h1)<12.)on=smoothstep(1.3,1.,s1);if(h2>0.&&h2<38.&&dot(b,w)*o>1.&&length(b-g*h2)<8.)on=max(on,smoothstep(1.3,1.,s2));
   c=mix(c,vec3(1.,.42,.34),on*.95);}
}
 else if(id<4.5){c=vec3(1.,.38,.30);gl=.15;po=20.;
  for(int i=0;i<2;i++){vec3 r=p-C[i];if(dot(r,r)<200.){vec3 u=side(normalize(C[i]-B[i]),TO[i]);float lx=dot(r,TO[i]),ly=dot(r,u),lz=dot(r,cross(TO[i],u));
   float la=smoothstep(.35,.2,abs(fract(lx*.55)-.5)-.0)*step(3.,lx)*step(lx,8.4)*smoothstep(2.2,1.9,abs(lz))*step(ly,1.6);c=mix(c,vec3(1.),la);
   float sw=abs(ly-1.3-.35*(lx-2.)+.05*(lx-2.)*(lx-2.))-.45;c=mix(c,vec3(1.),smoothstep(.12,-.12,max(sw,abs(lx-3.)-4.5))*step(2.2,abs(lz)));
   c=mix(c,vec3(.72,.18,.18),smoothstep(-4.6,-5.4,ly));}}}
 else if(id<5.5){c=vec3(.97,.95,.96);gl=.1;}
 else if(id<6.5){float s1=no(vec2(atan(l.x-1.8,l.z+4.)*9.,l.y*.25));c=mix(vec3(.20,.10,.07),vec3(.50,.28,.17),s1*s1);gl=.35;po=22.;}
 else c=vec3(1.,.42,.34);
 c=lin(c);
 vec3 L=normalize(vec3(-.45,-.75,.62)),L2=normalize(vec3(.8,-.15,.35));
 float ao=1.,sh=1.,k=1.2;
 for(int i=1;i<11;i++){bool o=i<4;float h=float(i)*1.7;float d=map(o?p+n*h:p+n*.5+L*k);
  if(o)ao-=max(0.,h-d)*(.17/float(i));else{sh=min(sh,.5+.5*d/(k*.16));if(sh<0.)break;k+=clamp(d,1.6,8.);}}
 ao=clamp(ao,.25,1.);sh=smoothstep(0.,1.,clamp(sh,0.,1.));
 float nl=dot(n,L),wrp=id<1.5?.32:.12;float df=clamp((nl+wrp)/(1.+wrp),0.,1.)*mix(.25,1.,sh);
 vec3 sky=mix(vec3(.62,.50,.60),vec3(.72,.76,.95),.5-.5*n.y);
 vec3 o=c*(sky*.62*ao+vec3(1.28,1.16,1.02)*df*1.15+vec3(.40,.45,.62)*clamp(dot(n,L2),0.,1.)*.35*ao);
 if(id<1.5)o+=c*vec3(.55,.10,.05)*smoothstep(.45,0.,abs(nl+.02))*.30*ao;
 vec3 hv=normalize(L-rd);o+=vec3(1.,.96,.9)*gl*pow(clamp(dot(n,hv),0.,1.),po)*sh*(id>5.5?.7:.55);
 float fr=pow(1.-clamp(dot(n,-rd),0.,1.),3.);o+=mix(c,vec3(1.),.35)*fr*.42*ao*(.6+.4*clamp(-n.y,0.,1.));
 o=o/(1.+o*.18)*1.12;gl_FragColor=vec4(sqrt(clamp(o,0.,1.))*al,al);}`;

/**
 * Macht aus einer Leinwand einen Zeichner für die Trainerin. Liefert null, wenn das Gerät kein WebGL kann.
 * Ohne echte Grafikkarte wäre es viel zu langsam, das erlaubt nur slow, etwa für tools/export-wear.mjs.
 * Das Übersetzen kann auf dem Handy dauern und läuft nebenher, bis dahin ist ready() falsch.
 */
export function sculptor(canvas, slow = false) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: !slow });
  if (!gl) return null;
  const async = gl.getExtension('KHR_parallel_shader_compile'), p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  let state = 'wait';
  const at = {}, u = (n) => (at[n] ??= gl.getUniformLocation(p, n));
  const v3 = (n, v) => gl.uniform3f(u(n), ...v), f1 = (n, v) => gl.uniform1f(u(n), v);
  function ready() {
    if (gl.isContextLost()) state = 'lost';
    if (state !== 'wait') return state === 'ok';
    if (async && !gl.getProgramParameter(p, async.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('Trainerin räumlich nicht verfügbar', gl.getProgramInfoLog(p)); state = 'bad'; return false; }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    state = 'ok';
    return true;
  }
  /** Zeichnet die Haltung zum Zeitpunkt t. scale: Pixel je Bühneneinheit, zoom: Vergrößerung um den Fußpunkt. */
  function draw(id, t, scale, zoom) {
    const g = rig(id, t), k = scale * zoom, both = ['n', 'f'].map((n) => g.limbs[n]);
    const w = Math.round((W + 2 * EDGE) * scale), h = Math.round((H + EDGE) * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Bühne (120, GROUND) bleibt fest, alles andere wächst darum
    gl.uniform4f(u('Z'), (120 + EDGE) * scale - 120 * k, canvas.height - ((GROUND + EDGE) * scale - GROUND * k), k, 0);
    f1('SL', g.slope); f1('LU', g.lung); f1('LD', g.lids); f1('MO', g.mouth); f1('FR', g.front ? 1 : 0);
    v3('HP', g.hip); v3('NK', g.neck); v3('HD', g.head); v3('U', g.U); v3('F', g.F); v3('R', g.R); v3('UP', g.up); v3('AH', g.ahead); v3('WI', g.wide);
    const t1 = add(add(g.head, g.U, 5.5), g.F, -11), drift = g.front ? [g.swing, 0, -3] : [-3 - g.swing * 0.6, 0, 0];
    const lay = (q) => { const low = Math.max(0, q[1] - GROUND + 4); return [q[0] - low, q[1] - low, q[2] + low * 0.4]; }; // im Liegen fällt der Zopf auf die Matte
    v3('T1', lay(t1)); v3('T2', lay(add(add(t1, [0, 7, 0]), g.F, -4.5).map((x, i) => x + drift[i] * 0.4))); v3('T3', lay(add(add(t1, [0, 23, 0]), drift)));
    for (const [n, key] of [['A', 'a'], ['B', 'b'], ['C', 'c'], ['TO', 'toe'], ['S', 'shoulder'], ['E', 'elbow'], ['HA', 'hand'], ['PO', 'points'], ['PA', 'palm']]) gl.uniform3fv(u(`${n}[0]`), both.flatMap((l) => l[key]));
    gl.uniform1fv(u('FI[0]'), both.map((l) => l.fist));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { canvas, ready, draw, state: () => state, quit: () => { state = 'bad'; } };
}

let studio;
/** Der eine Zeichner der App. Früh aufrufen, dann ist er fertig, wenn sie gebraucht wird. */
export function trainer() {
  if (studio === undefined || studio?.state() === 'lost') studio = sculptor(document.createElement('canvas'));
  return studio?.ready() ? studio : null;
}

// Zeichnet den Hieper aus Rauch. Körper und Gesicht entstehen in einer einzigen Rechnung:
// Augen und Mund sind Mulden im Rauch, durch die die Glut leuchtet. Nase, Lider, Brauen und Wangen sind Rauch.
// Standbild: 280 x 280 Einheiten ab (-20, -30), Mitte x = 120, Boden y = 216.
export const STILL = [-20, -30, 280, 280];
/** Lebendig braucht er rundherum Platz, sonst wird er beim Ziehen und Schleudern gerade abgeschnitten. */
export const ROOM = [-130, -180, 500, 450];
const FS = `precision highp float;
uniform vec2 S,F,V,G;uniform vec4 O;uniform float T,P,B;uniform float N;uniform vec4 Q,H1,E1,E2,M1,X1;uniform vec3 R,K;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float f3(vec2 p){return n(p)*.55+n(p*2.1+4.)*.3+n(p*4.3+9.)*.15;}
float el(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return (length(q)-1.)*min(r.x,r.y);}
float sm(float a,float b,float k){float x=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,x)-k*x*(1.-x);}
float bump(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q));}
float dens(vec2 p){
 float up=clamp((150.-p.y)/150.,0.,1.);
 vec2 w=vec2(fb(p*.021+vec2(0.,T*.24)),fb(p*.021+vec2(5.2,T*.2+1.7)))-.48;
 vec2 q=p+w*(24.+52.*up*up); q-=V*up*.35;
 vec2 f=p-F;q+=normalize(f+.01)*-P*20.*exp(-dot(f,f)/700.);
 float d=sm(el(q,vec2(120,156),vec2(99,60)),el(q,vec2(120,112),vec2(84,66)),30.);
 float yy=clamp((58.-q.y)/80.,0.,1.);float cx=122.+sin(yy*5.4+.4+sin(T*.7)*.25)*19.*yy+8.*yy;
 float pl=abs(q.x-cx)-mix(24.,3.,pow(yy,.7));if(q.y>62.)pl=60.;pl=max(pl,-(q.y+12.));
 d=sm(d,pl,16.);
 d=sm(d,el(q,H1.xy+vec2(0.,5.*sin(T*1.1)),vec2(23,20)),11.);d=sm(d,el(q,H1.zw+vec2(0.,5.*sin(T*1.1+1.)),vec2(23,20)),11.);
 float x=fb(q*.048+w*1.6+vec2(T*.05,T*.33));
 return smoothstep(7.,-13.,d+(x-.5)*(26.+X1.w*34.)+X1.w*7.)*(1.-.75*yy*yy);}
// Brauenlinie: Abstand zu einem gebogenen Rauchstreifen. m.x zeigt immer nach außen.
float browD(vec2 m){float t=clamp((m.x+15.)/38.,0.,1.);float y=-35.+E2.x+E2.y*(8.-t*17.)-sin(t*3.14)*4.+t*t*6.;
 return length(vec2(m.x-clamp(m.x,-15.,23.),(m.y-y)))-mix(4.4,1.2,t*t);}
// Höhenprofil des Gesichts, daraus entstehen Licht und Schatten
float relief(vec2 p){vec2 q=p-vec2(120.,122.);vec2 m=vec2(abs(q.x)-29.,q.y);
 float r=bump(q,vec2(0.,20.),vec2(12.5,10.))*1.2;
 r+=bump(m,vec2(20.,30.),vec2(17.,12.))*(.55+.35*M1.z);
 r+=smoothstep(7.,-5.,browD(m))*.35;
 r-=smoothstep(12.,-10.,length(m/vec2(1.,1.12))-19.)*.9*(.35+.65*E1.x);
 r+=bump(m,vec2(0.,0.),vec2(19.,17.))*(1.-E1.x)*.75;
 r+=bump(q,vec2(0.,58.+M1.y*12.),vec2(24.,7.))*.5;
 return r;}
void main(){vec2 p=vec2(gl_FragCoord.x/S.x,1.-gl_FragCoord.y/S.y)*O.zw+O.xy;
 p-=vec2(120.,216.)+Q.xy;p=vec2(p.x*cos(Q.w)+p.y*sin(Q.w),-p.x*sin(Q.w)+p.y*cos(Q.w));p/=vec2(1.+Q.z,1.-Q.z);p+=vec2(120.,216.);
 if(p.x<-50.||p.x>290.||p.y<-65.||p.y>270.){gl_FragColor=vec4(0.);return;} // hier ist nie Rauch
 float d=dens(p);
 // Das Gesicht schwimmt im selben Rauch: gleiche Strömung, gleicher Finger
 vec2 w=vec2(f3(p*.022+vec2(0.,T*.3)),f3(p*.022+vec2(7.3,T*.26)))-.5;
 vec2 f=p-F;vec2 fp=p-G*vec2(7.,4.5)+w*9.-normalize(f+.01)*P*9.*exp(-dot(f,f)/500.)-V*.05;
 float near=smoothstep(1.25,.8,length((fp-vec2(120.,132.))/vec2(74.,66.)));
 d=max(d,near*(.97-.22*X1.w*smoothstep(.45,.7,w.x+.5)));
 if(d<.004){gl_FragColor=vec4(0.);return;}
 float l=dens(p+vec2(-9.,-13.)),l2=dens(p+vec2(-20.,-28.));
 float x=fb(p*.034+vec2(T*.06,T*.2)),y=fb(p*.075-vec2(T*.05,-T*.3)+x*2.),z=f3(fp*.16+vec2(T*.1,T*.7));
 float re=relief(fp)-relief(fp+vec2(-4.,-6.5));
 re=re<0.?re*.42:re;
 float lit=1.12-.30*l-.28*l2+(y-.5)*mix(1.15,.8,near)+(x-.5)*.5+re*.85;
 float fl=.8+.2*sin(T*3.+x*9.);
 vec2 q=fp-vec2(120.,122.);float s=q.x<0.?-1.:1.;vec2 m=vec2(abs(q.x)-29.,q.y);
 // Augen
 float fuzz=(z-.5)*3.6;
 float mid=6.+E1.w*(5.-m.x*m.x*.034);
 float up=mix(-27.,1.,E1.y)-m.x*.52*E1.z+m.x*m.x*.012;
 float lo=25.-E2.z*(15.-m.x*m.x*.028);
 float o=E1.x*B;up=mix(mid,up,o);lo=mix(mid,lo,o);
 float ball=el(m,vec2(0.),vec2(21.,24.));
 float eye=max(ball,max(up-m.y,m.y-lo));
 float ea=smoothstep(1.4,-1.8,eye+fuzz)*smoothstep(.02,.14,o);
 float line=length(vec2(m.x-clamp(m.x,-17.,17.),m.y-mid))-2.5*(1.-.3*abs(m.x)/17.);
 float la=smoothstep(1.4,-1.2,line+fuzz*.7)*smoothstep(.3,.05,o);
 // Mund
 float W=29.*M1.x;vec2 k=q-vec2(0.,41.);float xx=clamp(k.x/W,-1.,1.);
 float ym=M1.z*(5.-12.*xx*xx);
 float ro=sqrt(max(0.,1.-xx*xx));float yu=ym-1.5-M1.y*ro*max(0.,8.-10.*M1.z),yl=ym+1.5*ro+M1.y*24.*ro;
 float mo=max(abs(k.x)-W,max(yu-k.y,k.y-yl))+fuzz*.8;
 float ma=smoothstep(1.5,-1.6,mo);
 // Rauch: Schatten in den Mulden, Glutschein an ihren Rändern
 float ed=min(eye+(1.-smoothstep(.02,.14,o))*60.,min(mo,line+smoothstep(.05,.3,o)*60.));
 lit-=.42*exp(-max(ed,0.)*.17)*near;
 float br=smoothstep(3.5,-3.5,browD(m)+(z-.5)*6.+(y-.5)*7.);
 lit=clamp(lit,0.,1.);
 vec3 c=mix(vec3(.42,.32,.70),vec3(.80,.74,.95),smoothstep(0.,.5,lit));c=mix(c,vec3(1.),smoothstep(.42,.95,lit));
 c=mix(c,mix(vec3(.22,.12,.42),vec3(.40,.28,.66),smoothstep(.3,1.,lit)),br*.86);
 float hb=q.y+61.-q.x*q.x*.0032+(z-.5)*2.;float ba=smoothstep(8.6,7.2,abs(hb))*smoothstep(.25,.6,d)*N;
 vec3 bc=mix(K,vec3(1.),smoothstep(2.6,1.8,abs(hb))*.9)*(.62+.5*lit)*(1.-.35*smoothstep(4.,8.,hb));c=mix(c,bc,ba);
 float bl=bump(m,vec2(21.,31.),vec2(15.,9.));c=mix(c,vec3(1.,.55,.56),bl*.42);
 c=mix(c,vec3(1.,.66,.60),bump(q,vec2(0.,20.),vec2(11.,8.5))*.62);
 float hot=exp(-max(ed,0.)*.13)*near*M1.w*fl;
 c=mix(c,vec3(1.,.50,.16),hot*.42*(.5+y));
 vec2 gp=(p-vec2(120.,214.))/vec2(66.,26.);float glow=exp(-dot(gp,gp))*mix(.6,1.,M1.w);
 c=mix(c,vec3(1.,.46,.12),glow*.85*fl*smoothstep(.25,.7,y+.12));c+=vec3(1.,.75,.3)*pow(y,5.)*glow*5.*fl;
 // Auge: heller Glutschein, Iris wie glimmende Kohle
 vec2 g=vec2(m.x*s,m.y)-G*vec2(6.5,6.);float rr=length(m/vec2(21.,24.));
 vec3 e=mix(vec3(1.,.995,.97),vec3(1.,.76,.52),smoothstep(.66,1.12,rr+(z-.5)*.3));
 e*=mix(vec3(.70,.58,.84),vec3(1.),smoothstep(-1.,11.,m.y-up));
 float a=atan(g.y,g.x),ir=length(g)/E2.w;
 vec2 hh=g/E2.w/13.;hh.y=-hh.y+.12;float hs=length(vec2(hh.x,hh.y-.62*sqrt(abs(hh.x)+.001)))*13.;ir=mix(ir,hs,X1.y);
 float st=n(vec2(a*5.,ir*.35-T*.9));
 vec3 ic=mix(vec3(1.,.80,.22),mix(vec3(.93,.30,.05),vec3(.93,.10,.28),X1.y),smoothstep(3.,12.5,ir+st*4.));ic=mix(ic,vec3(.36,.07,.16),smoothstep(10.8,13.5,ir));
 float sp=sin(a*s+ir*.85-T*5.);ic=mix(ic,mix(vec3(.25,.05,.2),vec3(1.,.78,.3),smoothstep(-.3,.3,sp)),X1.x);
 e=mix(e,ic,smoothstep(14.2,12.8,ir));
 e=mix(e,vec3(.10,.03,.12),smoothstep(7.6,6.2,ir)*(1.-max(X1.x,X1.y)));
 e=mix(e,vec3(1.),smoothstep(4.2,2.8,length(g-vec2(-4.5,-5.5)))*.96);e=mix(e,vec3(1.,.9,.7),smoothstep(2.4,1.2,length(g-vec2(4.5,5.)))*.8);
 e=mix(e,c,smoothstep(.60,.85,y)*.16);
 c=mix(c,e,ea);
 c=mix(c,mix(vec3(.20,.08,.30),vec3(.95,.38,.12),.25*fl*M1.w),la*.95);
 // Mundhöhle: dunkler Rauch, unten glimmt es
 float dp=clamp((k.y-yu)/max(yl-yu,1.),0.,1.);
 vec3 mc=mix(vec3(.16,.05,.22),vec3(.42,.07,.20),dp);
 float coal=smoothstep(.45,1.,dp+(z-.5)*.7)*smoothstep(1.,.3,abs(xx))*smoothstep(4.,12.,yl-yu);
 mc=mix(mc,vec3(1.,.42,.12),coal*fl*min(M1.w,1.));mc+=vec3(1.,.7,.25)*pow(coal*z*1.35,3.)*.8;
 float tx=abs(abs(k.x)-W*.50);float fang=max(tx-5.2*(1.-(k.y-yu)/12.),k.y-yu-12.);
 mc=mix(mc,mix(vec3(1.,.97,.94),vec3(.80,.72,.92),clamp((k.y-yu)/12.,0.,1.)),smoothstep(.9,-.9,fang+fuzz*.25)*X1.z);
 c=mix(c,mc,ma);
 // Einzelne Schwaden ziehen vor dem Gesicht vorbei
 float veil=smoothstep(.60,.86,fb(p*.03+vec2(-T*.13,T*.17)+w*1.3))*near*.32*(1.-.7*ea);c=mix(c,vec3(.95,.92,1.),veil);
 c+=R*.12*smoothstep(.75,.15,d);
 vec2 ee=gl_FragCoord.xy/S;float al=clamp(d*1.12,0.,1.)*smoothstep(0.,.05,ee.x)*smoothstep(0.,.05,1.-ee.x)*smoothstep(0.,.05,1.-ee.y);gl_FragColor=vec4(min(c,1.)*al,al);}`;


const lim = (x, m) => Math.max(-m, Math.min(m, x));

/** Macht aus einer Leinwand einen Rauchzeichner. Liefert null, wenn das Gerät kein WebGL kann. */
export function painter(canvas, box = STILL) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('Rauch nicht verfügbar', gl.getProgramInfoLog(p)); return null; }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = {}, u = (n) => (at[n] ??= gl.getUniformLocation(p, n));
  /** pose: Lage und Schwung, m: Gesicht als Zahlen aus shape(), look: Farben. */
  return (pose, m, look, time) => {
    const s = { x: 0, y: 0, q: 0, r: 0, lx: 0, ly: 0, vx: 0, fx: -99, fy: -99, touch: 0, blink: 1, left: 0, right: 0, talk: 0, gone: 0, band: 0, ...pose };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('S'), canvas.width, canvas.height); gl.uniform4f(u('O'), ...box); gl.uniform1f(u('T'), time); gl.uniform4f(u('Q'), s.x, s.y, s.q, s.r); gl.uniform2f(u('V'), lim(s.vx * 0.2, 60), 0);
    gl.uniform2f(u('F'), s.fx, s.fy); gl.uniform1f(u('P'), s.touch); gl.uniform2f(u('G'), s.lx, s.ly); gl.uniform1f(u('B'), s.blink);
    gl.uniform3f(u('R'), ...look.rim); gl.uniform3f(u('K'), ...look.band); gl.uniform1f(u('N'), s.band);
    gl.uniform4f(u('H1'), m.lx, m.ly + s.left, m.rx, m.ry + s.right); gl.uniform4f(u('E1'), Math.max(0, m.open), m.lid, m.slant, m.crease); gl.uniform4f(u('E2'), m.brow, m.tilt, m.low, m.iris);
    gl.uniform4f(u('M1'), Math.max(0.1, m.wide), Math.max(0, m.gape + s.talk), m.smile, m.glow); gl.uniform4f(u('X1'), lim(m.spin, 1), lim(m.heart, 1), Math.max(0, m.teeth), Math.max(0, Math.min(1, s.gone)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

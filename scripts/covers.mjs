// Dibuja las portadas de los proyectos (una por tipo y una neutra para «Nuevo
// proyecto») con un sombreador WebGL en el Chrome del equipo, y las guarda en
// public/covers en vertical (teléfono) y apaisadas (pantallas anchas).
// Son dibujos propios: no hay fotos ni licencias de nadie.
// Uso: node scripts/covers.mjs [carpeta-salida] [tipos separados por comas] [escala]
import { mkdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const outDir = process.argv[2] ?? 'public/covers';
const ALL = ['dmaic', 'kaizen', 'a3', '5s', 'seguimiento', 'nuevo'];
const only = process.argv[3] && process.argv[3] !== 'todas' ? process.argv[3].split(',') : ALL;
const scale = Number(process.argv[4] ?? 1);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SIZES = [
  { suffix: '-movil', w: 900, h: 1800, q: 0.8 },
  { suffix: '', w: 1920, h: 1200, q: 0.8 },
];
mkdirSync(outDir, { recursive: true });

const FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec2 uOff; uniform int uKind; uniform vec2 uTile; out vec4 frag;
#define PI 3.14159265
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*noise(p); p=rot(.6)*p*2.03+7.1; a*=.5; } return s; }
float sat(float x){ return clamp(x,0.,1.); }

// Paletas: metal oscuro, medio, claro y destello; luz del fondo.
void pal(out vec3 a, out vec3 b, out vec3 c, out vec3 d, out vec3 glow){
  if(uKind==0){ a=vec3(.10,.055,.01); b=vec3(.60,.38,.09); c=vec3(.96,.74,.30); d=vec3(1.,.95,.78); glow=vec3(.95,.66,.22); }
  else if(uKind==1){ a=vec3(.13,.02,.01); b=vec3(.68,.15,.05); c=vec3(1.,.42,.16); d=vec3(1.,.90,.74); glow=vec3(1.,.30,.10); }
  else if(uKind==2){ a=vec3(.01,.035,.12); b=vec3(.07,.24,.62); c=vec3(.36,.64,1.); d=vec3(.90,.97,1.); glow=vec3(.20,.47,1.); }
  else if(uKind==3){ a=vec3(.0,.07,.05); b=vec3(.03,.38,.27); c=vec3(.22,.83,.60); d=vec3(.88,1.,.93); glow=vec3(.10,.78,.52); }
  else if(uKind==4){ a=vec3(.06,.02,.13); b=vec3(.31,.17,.66); c=vec3(.66,.50,1.); d=vec3(.95,.92,1.); glow=vec3(.48,.28,1.); }
  else { a=vec3(.04,.042,.05); b=vec3(.30,.32,.36); c=vec3(.72,.75,.80); d=vec3(1.); glow=vec3(.42,.47,.56); }
}

// Relieve general: su curva de nivel 0 es la cinta; por encima, terreno negro con curvas de nivel.
float field(vec2 p){
  float k=float(uKind);
  vec2 q=p;
  q+=.20*vec2(sin(p.y*1.9+k*1.7),sin(p.x*2.1+k*2.3+.6));
  q+=.07*vec2(sin(p.y*4.3+k),cos(p.x*3.7-k*.7));
  float f;
  if(uKind==0)      f=-.40-q.y*.86+.44*sin(q.x*2.1+.5)+.15*sin(q.x*4.4-1.1);
  else if(uKind==1) f=-.52-q.y*.92-.36*sin(q.x*1.8-.5)+.13*sin(q.x*4.1+.8);
  else if(uKind==2) f=-.46-q.y*.80+.52*sin(q.x*1.5+2.4)+.10*sin(q.x*4.9);
  else if(uKind==3) f=-.58-q.y*.95+.30*sin(q.x*2.4+1.3)-.12*sin(q.x*4.0+.4);
  else if(uKind==4) f=-.50-q.y*.90+.40*sin(q.x*1.9+4.0)+.12*sin(q.x*3.9+2.);
  else              f=-.20-q.y*.70+.46*sin(q.x*1.7+1.)+.16*sin(q.x*3.6+q.y*1.4);
  return f;
}
float upper(vec2 p){ // segunda cinta, arriba a la derecha o a la izquierda
  float s=(uKind==1||uKind==3)?-1.:1.;
  vec2 q=vec2(p.x*s,p.y);
  q+=.13*vec2(sin(p.y*2.7+float(uKind)),sin(p.x*3.1+1.2*float(uKind)));
  return (q.y-1.02)*.8+(q.x-.10)*.95+.16*sin(q.x*4.+q.y*2.);
}
vec3 metal(float t, float ang, float s, vec3 a, vec3 b, vec3 c, vec3 d){
  // t: -1..1 a lo ancho; ang: dirección de la cinta; s: a lo largo. Una lámina con dos pliegues que refleja una luz alargada.
  float fold=.62*sin(t*2.6+s*1.3+.8)+.38*sin(t*5.3-s*2.1);
  float refl=fold*1.25+.95*sin(ang*2.+.4)+.45*sin(s*2.3+t*.8);
  float k=.5+.5*sin(refl*2.7+.9);
  vec3 col=mix(a*.55,b,smoothstep(.05,.50,k));
  col=mix(col,c,smoothstep(.48,.84,k));
  col=mix(col,d,smoothstep(.88,1.,k)*.95);
  float e=1.-t*t; col*=.42+.62*pow(max(e,0.),.55);
  col*=.80+.26*(.5+.5*sin(t*70.));
  return col;
}
// Distancia a la curva f=0 y su dirección.
float gLen;
vec3 curve(int w, vec2 p){
  float e=.0015; float f,fx,fy;
  if(w==0){ f=field(p); fx=field(p+vec2(e,0))-field(p-vec2(e,0)); fy=field(p+vec2(0,e))-field(p-vec2(0,e)); }
  else { f=upper(p); fx=upper(p+vec2(e,0))-upper(p-vec2(e,0)); fy=upper(p+vec2(0,e))-upper(p-vec2(0,e)); }
  vec2 g=vec2(fx,fy)/(2.*e); float l=max(length(g),.25); gLen=l;
  return vec3(f/l,atan(g.y,g.x),f);
}
float px;
float line(float d,float w){ return 1.-smoothstep(w,w+px*1.4,abs(d)); }
float glowl(float d,float w){ return w/(abs(d)+w); }

vec3 stars(vec2 p, vec3 tint){
  vec3 c=vec3(0.);
  for(int i=0;i<4;i++){ float s=18.+22.*float(i); vec2 g=p*s+float(i)*17.3; vec2 id=floor(g), f=fract(g)-.5; float r=h2(id+float(i)*3.7);
    if(r>.925){ vec2 o=(vec2(h2(id+3.1),h2(id+7.7))-.5)*.7; float d=length(f-o)/s; float m=pow(h2(id+1.3),4.); c+=mix(vec3(1.),tint,.35)*(.0009+.0016*m)/(d+.0006)*smoothstep(.013,.0,d)*(.25+m); } }
  return c;
}
vec3 flare(vec2 p, vec2 c, float s, vec3 col){
  vec2 d=p-c; float r=length(d); float a=0.;
  a+=.010*s/(r+.004);
  a+=.35*s*exp(-abs(d.x)*260./1.)*exp(-abs(d.y)*9./s);
  a+=.35*s*exp(-abs(d.y)*260.)*exp(-abs(d.x)*9./s);
  vec2 e=rot(PI/4.)*d; a+=.16*s*exp(-abs(e.x)*300.)*exp(-abs(e.y)*16./s)+.16*s*exp(-abs(e.y)*300.)*exp(-abs(e.x)*16./s);
  return col*a;
}
vec3 sphere(vec2 p, vec2 c, float r, vec3 a, vec3 b, vec3 hi, vec3 glow, vec3 under, vec2 lig, float bands){
  vec2 d=(p-c)/r; float l=length(d);
  vec3 col=under;
  col+=glow*.16*exp(-max(l-1.,0.)*4.2)*step(1.,l)*(.6+.6*sat(dot(normalize(d),lig)));
  if(l<1.02){
    float z=sqrt(max(0.,1.-l*l)); vec3 n=vec3(d,z);
    float dif=sat(dot(n,normalize(vec3(lig,.55))));
    vec2 t=rot(.35)*d; float tex=fbm(vec2(t.x*1.6,t.y*bands)+c*5.+.6*fbm(t*3.));
    vec3 body=mix(a,b,smoothstep(.25,.75,tex)); body=mix(body,hi,.35*smoothstep(.6,.85,tex));
    vec3 s=body*(.03+1.25*pow(dif,1.25));
    s+=glow*.75*pow(1.-z,3.)*sat(dot(normalize(d+1e-4),lig)+.25);
    s+=hi*.25*pow(sat(dot(reflect(vec3(0,0,-1),n),normalize(vec3(lig,.8)))),18.);
    col=mix(col,s,1.-smoothstep(1.-px/r*1.2,1.+px/r*1.2,l));
  }
  return col;
}

// ── Motivos ─────────────────────────────────────────────────────────────
// DMAIC: muchas trayectorias dispersas que se estrechan en una sola: de la variación al control.
vec3 mDmaic(vec2 p, vec3 a, vec3 b, vec3 c, vec3 d, vec3 g){
  vec3 col=vec3(0.); vec2 fo=vec2(.16,.40);
  vec2 q=rot(-.26)*(p-fo); float u=sat((q.x+.95)/.95); float sp=.50*pow(1.-u,1.35)+.0008;
  for(int i=0;i<64;i++){ float k=float(i); float r=h1(k+1.)*2.-1.; float amp=sign(r)*pow(abs(r),.75);
    float y=sp*(amp+.30*sin(q.x*(5.+5.*h1(k+9.))+k*2.1));
    float dd=abs(q.y-y); float fade=smoothstep(.0,.45,u)*step(q.x,.0);
    col+=mix(b,mix(c,d,.3),.15+.85*u*u)*(line(dd,.0004)*.30+.0007/(dd+.0020)*.26)*fade*(.25+.75*h1(k+2.)); }
  float dd=abs(q.y); col+=mix(c,d,.6)*step(0.,q.x)*(line(dd,.0012)*.9+.0016/(dd+.0016)*.5)*exp(-q.x*.7);
  col+=g*.22*exp(-length(q)*4.5);
  return col;
}
// Kaizen: un sol que sale, con cortes de luz y chispas.
vec3 mKaizen(vec2 p, vec3 a, vec3 b, vec3 c, vec3 d, vec3 g, vec3 under){
  vec2 o=vec2(.03,.40), q=p-o; float r=length(q), R=.355, an=atan(q.y,q.x); vec2 L=normalize(vec2(.70,.72)); float side=dot(q/max(r,1e-4),L);
  vec3 col=under; float out_=max(r-R,0.);
  float st=fbm(vec2(an*5.,out_*2.2-3.)); float fine=fbm(vec2(an*23.,out_*3.+5.));
  float cor=exp(-out_*(5.2-3.2*sat(side)))*(.30+.95*pow(sat(side*.5+.5),2.2));
  col+=(g*1.05*cor*(.35+1.1*st)+c*.75*cor*cor*pow(fine,1.4)*1.7);
  for(int i=1;i<8;i++){ float k=float(i); float rr=R+.045*k+.007*k*k; float ph=an-.80-.16*k; float arc=smoothstep(cos(.25+.17*k),cos((.25+.17*k)*.55),cos(ph)); col+=mix(c,d,.35)*(line(r-rr,.0010)*.95+.0010/(abs(r-rr)+.0030)*.30)*arc*(1.05-k*.09); }
  if(r<R+.01){ float z=sqrt(max(0.,1.-r*r/(R*R))); vec3 n=vec3(q/R,z); float dif=sat(dot(n,normalize(vec3(L,-.10))));
    float tex=fbm(q*7.+fbm(q*13.)*1.4); vec3 s=mix(vec3(.05,.006,.003),vec3(.95,.22,.06),pow(tex,1.6)*1.3)*(.035+1.5*pow(dif,1.5));
    float vein=1.-smoothstep(.0,.045,abs(fbm(q*9.+3.)-.5)); s+=vec3(1.,.30,.08)*vein*(.05+.9*dif*dif);
    s+=mix(c,d,.55)*1.5*pow(1.-z,3.2)*pow(sat(side*.6+.4),2.4);
    col=mix(col,s,1.-smoothstep(R-px*1.5,R+px,r)); }
  col+=mix(c,d,.55)*exp(-abs(r-R)*150.)*1.5*pow(sat(side*.5+.5),3.);
  for(int i=0;i<70;i++){ float k=float(i); float t=h1(k); float ang=.78+(h1(k+31.)-.5)*3.6; float rr=R+.03+.75*pow(t,1.7); vec2 s=o+rr*vec2(cos(ang),sin(ang)); vec2 e=rot(ang)*(p-s); float dd=length(e*vec2(.30,1.)); col+=mix(c,d,t)*.0006*(.3+h1(k+5.))/(dd+.0012)*(1.-smoothstep(.0,.05,dd)); }
  col+=flare(p,o+L*R,1.7,mix(c,d,.75));
  return col;
}
// A3 · PDCA: una esfera con un anillo de cuatro tramos y cuatro nodos: el ciclo.
vec3 mCiclo(vec2 p, vec3 a, vec3 b, vec3 c, vec3 d, vec3 g, vec3 under){
  vec2 o=vec2(-.02,.42); vec3 col=under;
  vec2 q=rot(.42)*(p-o); vec2 e=vec2(q.x,q.y/.27); float r=length(e), an=atan(e.y,e.x);
  bool front=q.y<0.;
  vec3 ring=vec3(0.); float alpha=0.;
  float seg=abs(fract(an/(PI*.5)+.12)-.5); float cut=smoothstep(.478,.468,seg);
  float w=smoothstep(.60,.605,r)*(1.-smoothstep(.86,.865,r))*cut;
  float gro=.55+.45*sin(r*150.); float gr2=.6+.4*noise(vec2(r*46.,3.));
  float lit=.62+.55*pow(.5+.5*cos(an+.5),2.);
  ring+=mix(b,c,gr2)*w*(.25+.75*gro)*lit*.95; alpha=w*.86;
  for(int i=0;i<5;i++){ float rr=.93+.06*float(i); ring+=c*line((r-rr)*.55,.0007)*.7*(1.-.16*float(i)); }
  vec3 back=mix(col,ring,alpha)+ring*(1.-alpha);
  vec3 ball=sphere(p,o,.29,vec3(.01,.05,.18),vec3(.10,.34,.80),d,g,back,normalize(vec2(.62,.62)),7.);
  float inside=1.-smoothstep(.288,.292,length(p-o));
  col=mix(back,front?mix(ball,mix(ball,ring,alpha)+ring*(1.-alpha),1.):ball,1.);
  if(!front) col=mix(back,ball,inside)+(ball-back)*(1.-inside);
  for(int i=0;i<4;i++){ float t=PI*.5*(float(i)-.12)+PI*.0; vec2 s=o+transpose(rot(.42))*vec2(cos(t),-.27*sin(t))*.815; col+=flare(p,s,i==0?1.5:.85,mix(c,d,.6)); }
  return col;
}
// 5S: bloques que pasan del desorden al orden (relieve en perspectiva).
float hb(vec2 id, float t){ float ord=smoothstep(-2.5,3.2,t); float r=h2(id+4.); return mix(.15+1.5*r*r, .34, ord); }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float map5(vec3 p, out vec2 id){
  float best=1e3; vec2 c=floor(p.xz); id=c;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 k=c+vec2(i,j); float t=k.x*.55-k.y*.45; float ord=smoothstep(-2.5,3.2,t); float h=hb(k,t);
    vec3 q=p-vec3(k.x+.5,h*.5,k.y+.5); float an=(1.-ord)*(h2(k+9.)-.5)*1.1; q.xz=rot(an)*q.xz; q.xz-=(1.-ord)*(vec2(h2(k+2.),h2(k+6.))-.5)*.25;
    float d=box(q,vec3(.40,h*.5,.40),.055); if(d<best){best=d;id=k;} }
  return best;
}
vec3 m5s(vec2 p, vec3 a, vec3 b, vec3 c, vec3 d, vec3 g, vec3 under){
  vec2 q=p-vec2(.0,.34); vec3 fw=normalize(vec3(-.62,-.60,-.62)), rt=normalize(cross(fw,vec3(0,1,0))), up=cross(rt,fw);
  vec3 ro=vec3(9.,8.6,9.)+rt*q.x*5.4+up*q.y*5.4; vec3 rd=fw; float t=0.; vec2 id; bool hit=false; float dd;
  for(int i=0;i<150;i++){ vec3 x=ro+rd*t; if(x.y>1.8){ t+=(x.y-1.75)/(-rd.y); continue; } dd=map5(x,id); if(dd<.001){hit=true;break;} t+=dd*.72; if(x.y<-.1) break; }
  vec3 col=vec3(.002,.012,.010);
  vec3 x=ro+rd*t;
  if(hit){ vec2 z; vec2 e=vec2(.002,0); vec3 n=normalize(vec3(map5(x+e.xyy,z)-map5(x-e.xyy,z),map5(x+e.yxy,z)-map5(x-e.yxy,z),map5(x+e.yyx,z)-map5(x-e.yyx,z)));
    vec3 L=normalize(vec3(.75,.75,-.25)); float dif=sat(dot(n,L)); float sh=1.; float s=.03; for(int i=0;i<34;i++){ float m=map5(x+n*.01+L*s,z); sh=min(sh,9.*m/s); s+=clamp(m,.03,.25); if(sh<.02||s>4.) break; } sh=sat(sh);
    float ao=1.; { float o=0.; for(int i=1;i<5;i++){ float h=.09*float(i); o+=(h-map5(x+n*h,z))*exp2(-float(i)); } ao=sat(1.-2.0*o); }
    float tt=id.x*.55-id.y*.45; float ord=smoothstep(-2.5,3.2,tt);
    vec3 base=mix(mix(vec3(.05,.07,.07),vec3(.09,.12,.12),h2(id)),mix(b,c,.35+.35*h2(id+1.)),ord);
    vec3 rf=reflect(rd,n); float sp=pow(sat(dot(rf,L)),42.); float fr=pow(1.-sat(dot(n,-rd)),4.);
    col=base*(.10*ao+1.25*dif*sh)+d*sp*.65*sh+g*fr*.30*ao+base*sat(n.y)*.22*ao;
    if(h2(id+21.)>.93&&ord>.4) col+=c*.9*sat(n.y);
  }
  float fade=smoothstep(1.25,.25,length(q*vec2(.9,.72))); return mix(under,col,fade);
}
// Seguimiento: el pulso del proceso, línea a línea, entre sus dos límites.
vec3 mPulso(vec2 p, vec3 a, vec3 b, vec3 c, vec3 d, vec3 g, vec3 under){
  vec3 col=under*.6; float acc=1.; vec3 sum=vec3(0.);
  for(int i=0;i<60;i++){ float k=float(i); float per=k/60.; float y0=-.34+1.02*(1.-pow(1.-per,1.45)); float cx=.02+.16*sin(k*.13+.6);
    float env=exp(-pow((p.x-cx)*(2.6+.9*per),2.)); float am=.34*(1.-.55*per)*(.55+.45*sin(k*.19+.4));
    float n=.75*fbm(vec2(p.x*4.2+k*.09,k*.13))+.35*noise(vec2(p.x*15.+k*.8,k*.9))+.10*noise(vec2(p.x*44.,k*2.)); float y=y0+env*max(n-.22,0.)*am*2.1+.004*sin(p.x*9.+k);
    float dd=p.y-y; float hgt=sat((y-y0)*4.2);
    vec3 lc=mix(b*(.55-.25*per),mix(vec3(.36,.72,1.),c,sat(.25+per)),sat(hgt*1.3)); lc=mix(lc,d,pow(hgt,2.2)*.8);
    sum+=acc*(lc*line(dd,.0007+.0005*(1.-per))*(1.15-.45*per)+lc*.0012/(abs(dd)+.004)*.55*step(0.,dd));
    if(dd<0.){ sum+=acc*(vec3(.008,.004,.018)+b*.22*hgt*exp(dd*14.)); acc=0.; break; } }
  col=col*acc+sum+g*.10*exp(-length((p-vec2(.05,.45))*vec2(1.,1.3))*2.6);
  for(int j=0;j<2;j++){ float yy=j==0?.86:.80; col+=mix(c,d,.5)*(j==0?.55:.0)*line(p.y-yy,.0008)*step(.45,fract(p.x*19.)); }
  col+=flare(p,vec2(.17,.86),1.5,mix(c,d,.65));
  return col;
}

vec3 render(vec2 fc){
  float asp=uRes.x/uRes.y; vec2 p;
  // Vertical: x en -.5…5 y el dibujo arriba. Apaisado: el dibujo, a la derecha.
  if(asp<1.){ p=(fc-.5*uRes)/uRes.x*1.12; px=1.12/uRes.x; p.y-=.10; }
  else { p=(fc-.5*uRes)/uRes.y*1.62; px=1.62/uRes.y; p-=vec2(.62,-.22); }
  vec3 a,b,c,d,g; pal(a,b,c,d,g);
  // Fondo: nebulosa muy oscura
  float n1=fbm(p*1.7+float(uKind)*4.1), n2=fbm(p*3.1+n1*1.6+9.);
  vec3 col=vec3(.012,.012,.016)+g*.17*pow(n1*n2*1.9,1.7)+vec3(.05,.055,.07)*pow(n2,2.4);
  col+=stars(p,c)*smoothstep(-.2,.3,p.y+.3)*(uKind==3?.0:1.);
  if(uKind==0){ col=sphere(p,vec2(.40,.10),.045,vec3(.10,.07,.03),vec3(.55,.40,.17),d,g,col,normalize(vec2(-.6,.6)),4.); col+=mDmaic(p,a,b,c,d,g); col+=flare(p,vec2(.16,.40),1.5,mix(c,d,.7)); col=sphere(p,vec2(-.27,.84),.125,vec3(.16,.09,.02),vec3(.78,.54,.20),d,g,col,normalize(vec2(.75,.35)),9.); }
  else if(uKind==1) col=mKaizen(p,a,b,c,d,g,col);
  else if(uKind==2) col=mCiclo(p,a,b,c,d,g,col);
  else if(uKind==3) col=m5s(p,a,b,c,d,g,col);
  else if(uKind==4) col=mPulso(p,a,b,c,d,g,col);
  else { col=sphere(p,vec2(-.12,.52),.25,vec3(.05,.055,.065),vec3(.34,.37,.42),d,g,col,normalize(vec2(.75,.45)),5.); col+=flare(p,vec2(.23,.36),1.,d); }

  // Cintas y terreno con curvas de nivel
  for(int w=0;w<2;w++){
    if(w==1&&(uKind==3)) continue;
    vec3 cv=curve(w,p); float dist=cv.x; float s=p.x*.8+p.y*.6;
    float wd=(w==0?.092:.070)*(1.+.52*sin(p.x*2.9+float(uKind)*2.+float(w)*2.)+.20*sin(p.y*4.));
    float land=smoothstep(-px,px,dist);
    vec3 lc=vec3(.006,.006,.008)+a*.05;
    float lev=cv.z*(w==0?26.:28.)+.55*fbm(p*1.6+3.); float fw=(gLen*(w==0?26.:28.)+.8)*px; float iso=abs(fract(lev)-.5)/fw; float il=1.-smoothstep(.35,1.25,iso);
    float far=exp(-max(dist,0.)*2.1); lc+=mix(vec3(.55),c,.45)*il*(.10+.42*far);
    lc*=1.-.75*exp(-max(dist-wd,0.)*16.);
    col*=1.-.72*exp(-max(-dist-wd,0.)*12.)*(1.-land);
    col+=g*.10*exp(-max(-dist-wd,0.)*22.)*(1.-land);
    col=mix(col,lc,land);
    float t=dist/wd; if(abs(t)<1.05){
      vec3 m=metal(t,cv.y,s*3.,a,b,c,d);
      m+=mix(c,d,.6)*.75*(1.-smoothstep(px/wd*.6,px/wd*2.2,abs(abs(t)-.965)));
      float st=line((abs(t)-.80)*wd,.0008)*step(.38,fract((cos(cv.y+PI*.5)*p.x+sin(cv.y+PI*.5)*p.y)*22.)); m=mix(m,d,st*.55);
      
      col=mix(col,m,1.-smoothstep(1.-px/wd*1.4,1.,abs(t))); }
  }
  // Tono, viñeta y grano
  col=max(col,0.); col=col*(1.+col*.10)/(1.+col*.42); col=pow(col,vec3(.86));
  vec2 v=fc/uRes-.5; col*=1.-.55*dot(v,v);
  return col;
}
void main(){
  vec2 fc=gl_FragCoord.xy+uOff; vec3 s=vec3(0.);
  for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1),float(i>>1))*.5-.25; s+=render(fc+o); }
  s/=4.; s+=(h2(fc)-.5)*.014; frag=vec4(s,1.);
}`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
page.on('console', (m) => console.log(m.text()));
await page.setContent('<!doctype html><body></body>');
for (const name of only)
  for (const { suffix, w, h, q } of SIZES) {
    const W = Math.round(w * scale), H = Math.round(h * scale);
    const data = await page.evaluate(
      async (frag, kind, W, H, q) => {
        const T = 300; // Por trozos, para no bloquear la tarjeta gráfica.
        const gc = new OffscreenCanvas(T, T), gl = gc.getContext('webgl2', { preserveDrawingBuffer: true });
        if (!gl) throw new Error('Sin WebGL2');
        const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
        const pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0,1); }'));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
        gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
        gl.useProgram(pr);
        const u = (n) => gl.getUniformLocation(pr, n);
        gl.uniform2f(u('uRes'), W, H); gl.uniform1i(u('uKind'), kind);
        const out = new OffscreenCanvas(W, H), cx = out.getContext('2d');
        for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) {
          gl.uniform2f(u('uOff'), x, H - y - T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); cx.drawImage(gc, x, y);
          await new Promise((r) => setTimeout(r, 0));
        }
        const b = new Uint8Array(await (await out.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer());
        let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
        return btoa(s);
      },
      FRAG, ALL.indexOf(name), W, H, q,
    );
    const buf = Buffer.from(data, 'base64');
    writeFileSync(`${outDir}/${name}${suffix}.webp`, buf);
    console.log(`${name}${suffix} ${W}×${H} ${(buf.length / 1024).toFixed(0)} KB`);
  }
await browser.close();

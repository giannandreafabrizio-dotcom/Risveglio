#version 300 es
precision highp float;
in vec2 v; out vec4 o; uniform sampler2D T; uniform float t,A; uniform vec3 C; uniform vec4 E;
const vec2 R=vec2(756.,1344.), K=vec2(377.,1200.);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 img(vec2 p){vec2 u=p/R;if(u.y<0.||u.y>1.)return vec3(0);return texture(T,u).rgb;}
float key(vec3 c){float m=min(c.r,min(c.g,c.b));vec3 k=C-min(C.r,min(C.g,C.b));return smoothstep(.10,.42,dot(c-m,normalize(k)));}
float eye(vec2 p,float r){float a=length((p-E.xy)*vec2(1.,1.5)),b=length((p-E.zw)*vec2(1.,1.5));return exp(-a*a/r)+exp(-b*b/r);}
void main(){
  vec2 p=v*R; float idle=smoothstep(4.4,5.4,t);
  float sh=smoothstep(3.5,3.6,t)*smoothstep(4.3,3.7,t); p+=sh*9.*vec2(n(vec2(t*24.,1.))-.5,n(vec2(t*24.,9.))-.5);
  p=K+(p-K)/(1.+.0045*idle*sin(t*1.6));
  float asc=clamp((t-.9)/2.5,0.,1.); asc=1.-pow(1.-asc,2.6); float d=(1.-asc)*1130.;
  // cerchio che si disegna
  vec3 c0=img(p), cm=img(vec2(2.*K.x-p.x,p.y)); c0=mix(c0,max(c0,cm),smoothstep(3.9,3.5,t)); vec2 e=(p-K)/vec2(332.,126.); float el=length(e), an=fract(atan(e.x,e.y)/6.28318+.5), sw=clamp(t/1.05,0.,1.);
  float dis=smoothstep(sw+.02,sw-.03,an)*step(.001,t); dis=max(dis,step(.999,sw));
  vec3 cer=c0*key(c0)*smoothstep(e.y<0.?1.22:1.08,e.y<0.?.80:.98,el)*mix(dis*smoothstep(0.,.05,an),1.,step(.999,sw))*(1.15+.5*exp(-abs(an-sw)*30.)*step(sw,.999));
  // il guerriero sale dal cerchio, ancora in ombra
  vec2 q=p-vec2(0.,d); vec3 b=img(q); float x=(p.x-K.x)/250.; float orlo=K.y+(abs(x)<1.?62.*sqrt(1.-x*x):0.);
  float vis=smoothstep(orlo+2.,orlo-26.,p.y)*mix(smoothstep(1190.,1070.,q.y),1.,smoothstep(.985,1.,asc))*step(.9,t);
  float pul=.8+.2*sin(t*9.);
  vec3 ombra=b*.34+b*key(b)*.6+C*eye(q,130.)*1.1*pul+C*eye(q,1500.)*.35*pul;
  vec3 col=max(cer,ombra*vis);
  // colonna di luce e fumo
  float up=smoothstep(.7,1.3,t)*smoothstep(4.4,3.2,t), dx=(p.x-K.x)/215.;
  col+=C*up*exp(-dx*dx*2.2)*smoothstep(1240.,1180.,p.y)*(.05+.95*pow(fb(vec2(p.x*.028,p.y*.0035+t*1.7)),2.2))*mix(.75,.12,smoothstep(1200.,100.,p.y));
  // si accende dal basso verso l'alto
  float lt=(t-3.55)/1.15, fr=mix(1420.,-160.,lt), nz=(fb(p*.011+vec2(0.,t))-.5)*200., acc=smoothstep(fr-30.,fr+70.,p.y+nz)*step(3.4,t);
  vec3 blur=textureLod(T,p/R,4.).rgb; float fl=key(blur)*(1.-smoothstep(130.,75.,length(p-(E.xy+E.zw)*.5)));
  vec2 wob=vec2(n(vec2(p.x*.03,p.y*.022+t*2.6))-.5,n(vec2(p.x*.03+40.,p.y*.022+t*2.2))-.5)*vec2(11.,15.)*fl*A;
  vec3 full=img(p+wob); full+=full*key(full)*.28*sin(t*3.+fb(p*.008+t*.5)*9.); full+=C*eye(p,420.)*(.16+.12*sin(t*2.3));
  col=mix(col,full,acc); col+=C*exp(-abs(p.y+nz-fr)/38.)*step(3.5,t)*step(t,5.)*.75*(.35+textureLod(T,p/R,3.).g*2.);
  col+=C*(eye(p,2600.)*1.3+.10)*smoothstep(3.35,3.55,t)*smoothstep(4.1,3.6,t);
  // fumo alla base e scintille
  float fu=fb(vec2(p.x*.009+sin(t*.3),p.y*.011+t*.55)), bs=smoothstep(820.,1240.,p.y)*smoothstep(1344.,1270.,p.y);
  float dens=bs*smoothstep(.42,.75,fu)*mix(.85,.33,idle)*smoothstep(.5,1.2,t); col=mix(col,C*.10+.012,dens);
  for(int i=0;i<3;i++){float s=70.+40.*float(i); vec2 g=vec2(p.x+18.*sin(p.y*.012+float(i)),p.y+t*(75.+55.*float(i)))/s, id=floor(g); float r=h(id+float(i)*7.3); vec2 f=fract(g)-vec2(.2+.6*h(id+3.1),.2+.6*h(id+8.7));
    float k=step(.80,r)*smoothstep(.055,.0,length(f*vec2(1.,.45)))*(.5+.5*sin(t*6.+r*60.)); col+=C*k*1.4*smoothstep(150.,1000.,p.y)*smoothstep(.8,1.6,t); }
  col*=smoothstep(0.,44.,v.x*R.x)*smoothstep(0.,44.,R.x-v.x*R.x)*smoothstep(1.,.972,v.y);
  o=vec4(col,1.);
}

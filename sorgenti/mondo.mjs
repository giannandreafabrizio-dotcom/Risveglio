/* Globo dell'Esploratore (v4.5). Si carica solo quando serve. Sorgente di mondo.js: vedi RISVEGLIO.md */
import {feature} from 'topojson-client'; import {geoOrthographic,geoPath,geoContains,geoDistance,geoInterpolate,geoCentroid} from 'd3-geo'; import D from './forme.json';
const {P,A}=D, LO=feature(D.lo,D.lo.objects.c).features, HI=feature(D.hi,D.hi.objects.c).features; P.TV=[179.2,-8.5];
const SP={'X-BOB':[-151.7,-16.5],'X-DXB':[55.3,25.2]}, piccolo=c=>!SP[c]&&(A[c]||0)<.03, PIC=Object.keys(P).filter(piccolo);
/* centro e raggio di ogni forma: si disegnano solo quelle in vista, cosi' il globo resta fluido anche ingrandito */
for(const L of [LO,HI]) for(const f of L){ f.k=geoCentroid(f); f.r=0; const g=f.geometry.coordinates; for(const p of f.geometry.type==='Polygon'?[g]:g) for(const q of p[0]) f.r=Math.max(f.r,geoDistance(f.k,q)); }
window.MONDO={make({has,nome,sogni,pick,strada,zone,luoghi}){
  const box=document.createElement('div'), cv=document.createElement('canvas'), x=cv.getContext('2d'); box.style.cssText='position:relative;width:100%;height:100%'; box.append(cv);
  const bus=document.createElement('button'); bus.className='glb'; bus.hidden=true; bus.setAttribute('aria-label','Rimetti il nord in alto'); bus.innerHTML='<svg viewBox="-20 -20 40 40"><path d="M0-14L5 0H-5Z" fill="#FF5468"/><path d="M0 14L5 0H-5Z" fill="#E6F1FF"/></svg>'; box.append(bus);
  cv.className='gl'; cv.setAttribute('role','img'); cv.setAttribute('aria-label','Globo dei paesi visitati');
  const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches, pr=geoOrthographic().clipAngle(90).precision(.4), pts=new Map();
  let W=0,R=0,z=1,rot=[-15,-28,0],vel=[0,0],vz=0,zr=1,auto=!quiet,moving=0,anim=null,dirty=true,fly=null,sel=null,stars=[],on=false,last=0,giro=0,travel=0,t0=0,tap=null,dtd=null,due=0,hist=[],lastPinch=null;
  const ZMIN=1, ZMAX=14;
  function size(){ const w=cv.clientWidth; if(!w) return; const d=Math.min(devicePixelRatio||1,2.5); W=w; cv.width=cv.height=Math.round(w*d); x.setTransform(d,0,0,d,0,0); R=w*.43;
    let s=7; const r=()=>(s=s*16807%2147483647)/2147483647; stars=Array.from({length:70},()=>[r()*w,r()*w,r()*1.1+.3,r()*.6+.15]); dirty=true; }
  function pin(c,col,lab){ const p=SP[c]||P[c]; if(!p||geoDistance(p,[-rot[0],-rot[1]])>1.45) return; const q=pr(p); if(!q) return;
    x.beginPath(); x.arc(q[0],q[1],4,0,7); x.fillStyle=col; x.shadowColor=col; x.shadowBlur=10; x.fill(); x.shadowBlur=0;
    if(lab){ x.font='700 17px Rajdhani,sans-serif'; x.textAlign='center'; x.lineWidth=4; x.strokeStyle='#03060F'; x.strokeText(lab,q[0],q[1]-10); x.fillStyle='#fff'; x.fillText(lab,q[0],q[1]-10); } }
  /* percorso sul globo: strada() = {P:[[nome,lon,lat,km totali,volo]],k:km fatti} */
  function via(path){ const {P:T,k}=strada(), cen=[-rot[0],-rot[1]]; let qui=T[0].slice(1,3), pros=null; x.lineCap='round';
    const linea=(a,b,c,w,d)=>{ x.beginPath(); path({type:'LineString',coordinates:[a,b]}); x.setLineDash(d); x.strokeStyle=c; x.lineWidth=w; x.stroke(); x.setLineDash([]); };
    for(let i=1;i<T.length;i++){ const a=T[i-1], b=T[i], pa=a.slice(1,3), pb=b.slice(1,3), fatto=k>=b[3]; linea(pa,pb,fatto?'#3DF5A0':'rgba(190,210,255,.5)',fatto?3:1.6,b[4]?[2,6]:[]);
      if(fatto) qui=pb; else if(!pros){ pros=b; if(!b[4]){ const m=geoInterpolate(pa,pb)((k-a[3])/(b[3]-a[3])); linea(pa,m,'#3DF5A0',3,[]); qui=m; } } }
    const posti=[]; [pros,...T.filter(t=>t!==pros)].forEach(t=>{ if(!t) return; const i=T.indexOf(t), p=t.slice(1,3); if(geoDistance(p,cen)>1.45||i===T.length-1) return; const q=pr(p), f=k>=t[3]; x.beginPath(); x.arc(q[0],q[1],3.4,0,7); x.fillStyle=f?'#3DF5A0':'#0A1230'; x.fill(); x.lineWidth=1.5; x.strokeStyle=f?'#3DF5A0':'#BED2FF'; x.stroke();
      if((z>1.9||t===pros)&&!posti.some(u=>Math.abs(u[0]-q[0])<62&&Math.abs(u[1]-q[1])<17)){ posti.push(q); x.font='700 15px Rajdhani,sans-serif'; x.textAlign='center'; x.lineWidth=4; x.strokeStyle='#03060F'; x.strokeText(t[0],q[0],q[1]-9); x.fillStyle=f?'#fff':'#C9D8FF'; x.fillText(t[0],q[0],q[1]-9); } });
    if(geoDistance(qui,cen)<1.5){ const q=pr(qui); x.beginPath(); x.arc(q[0],q[1],7,0,7); x.fillStyle='#fff'; x.shadowColor='#3DF5A0'; x.shadowBlur=16; x.fill(); x.shadowBlur=0; x.lineWidth=3; x.strokeStyle='#3DF5A0'; x.stroke(); } }
  function draw(){ const c=W/2, r=R*z, busy=moving||fly||auto, dream=new Set(sogni.filter(s=>!SP[s]&&!has(s)));
    x.clearRect(0,0,W,W); x.fillStyle='#BFE9FF'; for(const s of stars){ x.globalAlpha=s[3]; x.fillRect(s[0],s[1],s[2],s[2]); } x.globalAlpha=1;
    let g=x.createRadialGradient(c,c,r*.96,c,c,r*1.16); g.addColorStop(0,'rgba(47,140,255,.75)'); g.addColorStop(.3,'rgba(47,120,255,.25)'); g.addColorStop(1,'rgba(47,120,255,0)'); x.fillStyle=g; x.fillRect(0,0,W,W);
    g=x.createRadialGradient(c-r*.3,c-r*.35,r*.1,c,c,r); g.addColorStop(0,'#0B1734'); g.addColorStop(.8,'#050B1C'); g.addColorStop(1,'#0A1E4A'); x.beginPath(); x.arc(c,c,r,0,7); x.fillStyle=g; x.fill();
    pr.rotate(rot).scale(r).translate([c,c]); const path=geoPath(pr,x), cen=[-rot[0],-rot[1]], vis=Math.asin(Math.min(1,W*.72/r)), F=(busy&&z<2?LO:HI).filter(f=>geoDistance(f.k,cen)-f.r<vis);
    x.beginPath(); for(const f of F) if(!has(f.id)&&!dream.has(f.id)) path(f); x.fillStyle='#1B2C55'; x.fill(); x.lineWidth=.6; x.strokeStyle='#071024'; x.stroke();
    x.beginPath(); for(const f of F) if(dream.has(f.id)) path(f); x.fillStyle='#4A3D22'; x.fill(); x.strokeStyle='#FFC663'; x.lineWidth=1; x.stroke();
    x.beginPath(); for(const f of F) if(has(f.id)) path(f); if(zone){ x.fillStyle='#2A5A7C'; x.fill(); x.strokeStyle='#5FB9D6'; x.lineWidth=.8; x.stroke(); x.beginPath(); for(const f of zone()) if(geoDistance(f.k,[-rot[0],-rot[1]])<1.5) path(f); x.fillStyle='#8FF0FF'; x.shadowColor='#6FE9FF'; x.shadowBlur=busy?8:18; x.fill(); x.shadowBlur=0; for(const l of luoghi()){ if(geoDistance(l,[-rot[0],-rot[1]])>1.45) continue; const q=pr(l); if(q){ x.beginPath(); x.arc(q[0],q[1],3.2,0,7); x.fillStyle='#fff'; x.fill(); x.lineWidth=1.4; x.strokeStyle='#0B5C78'; x.stroke(); } } }else{ x.fillStyle='#8FF0FF'; x.shadowColor='#6FE9FF'; x.shadowBlur=busy?8:18; x.fill(); x.shadowBlur=0; x.strokeStyle='#1C7C9C'; x.lineWidth=.8; x.stroke(); }
    g=x.createRadialGradient(c-r*.35,c-r*.4,r*.2,c,c,r); g.addColorStop(0,'rgba(255,255,255,.07)'); g.addColorStop(.6,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,2,12,.6)'); x.beginPath(); x.arc(c,c,r,0,7); x.fillStyle=g; x.fill(); x.strokeStyle='#4B8BFF'; x.lineWidth=2; x.stroke();
    for(const v of PIC) if(has(v)) pin(v,'#D6FAFF'); for(const s in SP) if(sogni.includes(s)) pin(s,has(s)?'#D6FAFF':'#FFC663');
    if(strada) via(path);
    if(sel) pin(sel,has(sel)?'#fff':'#FFC663',nome(sel)); }
  /* ---------- gesti come in Mappe di Apple ---------- */
  const mid=()=>[W/2,W/2], len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), sync=()=>pr.rotate(rot).scale(R*z).translate(mid());
  const dentro=q=>len(q,mid())<R*z*.93, lat=v=>Math.max(-88,Math.min(88,v));
  /* elastico: oltre i limiti lo zoom fa resistenza, poi torna indietro */
  const setZ=v=>{ zr=Math.max(.35,Math.min(40,v)); z=zr<ZMIN?ZMIN-(1-1/(1+(ZMIN/zr-1)*.6))*.45:zr>ZMAX?ZMAX*(1+(1-1/(1+(zr/ZMAX-1)*.5))*.3):zr; dirty=true; };
  /* gira il globo finche' il punto ll della Terra sta sotto il dito, in q */
  function ancora(ll,q){ for(let i=0;i<5;i++){ sync(); const p=pr(ll), ex=q[0]-p[0], ey=q[1]-p[1]; if(Math.hypot(ex,ey)<.05) return; const h=.05, r0=rot;
      rot=[r0[0]+h,r0[1],r0[2]]; sync(); const a=pr(ll); rot=[r0[0],r0[1]+h,r0[2]]; sync(); const b=pr(ll); rot=r0;
      const A=(a[0]-p[0])/h,C=(a[1]-p[1])/h,B=(b[0]-p[0])/h,E=(b[1]-p[1])/h, det=A*E-B*C; if(Math.abs(det)<(R*z/57.3)**2*.04) return;
      const lim=v=>Math.max(-25,Math.min(25,v)); rot=[r0[0]+lim((ex*E-B*ey)/det),lat(r0[1]+lim((A*ey-C*ex)/det)),r0[2]]; } }
  function sposta(a,b){ dirty=true; if(dentro(a)&&dentro(b)){ sync(); const ll=pr.invert(a), g=rot; ancora(ll,b); if(rot.every(Number.isFinite)) return; rot=g; }
    const k=57.3/(R*z), g=rot[2]/57.3, dx=b[0]-a[0], dy=b[1]-a[1]; rot=[rot[0]+(dx*Math.cos(g)-dy*Math.sin(g))*k,lat(rot[1]-(dx*Math.sin(g)+dy*Math.cos(g))*k),rot[2]]; }
  function zoomSu(q,nz,q2){ sync(); const ll=dentro(q)?pr.invert(q):null; setZ(nz); if(ll&&dentro(q2||q)){ const g=rot; ancora(ll,q2||q); if(!rot.every(Number.isFinite)) rot=g; } }
  const ferma=()=>{ auto=false; fly=null; anim=null; vel=[0,0]; vz=0; dirty=true; };
  const zoomDolce=(q,k)=>{ ferma(); const a=zr, b=Math.max(ZMIN,Math.min(ZMAX,zr*k)); anim={t:performance.now(),ms:320,f:e=>zoomSu(q,a*Math.pow(b/a,e))}; };
  const nord=()=>{ const g=rot[2]; anim={t:performance.now(),ms:350,f:e=>{ rot=[rot[0],rot[1],g*(1-e)]; }}; };
  const giraSu=g=>((g+540)%360+360)%360-180;
  function loop(t){ if(!cv.isConnected){ on=false; return; } const dt=Math.min(50,t-last); last=t; if(cv.clientWidth!==W) size();
    const era=moving; moving=pts.size||dtd?1:0;
    if(fly){ const k=Math.max(0,Math.min(1,(t-fly.t)/1100)), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, p=fly.f(e); rot=[-p[0],-p[1],fly.g*(1-e)]; setZ(fly.z0*Math.pow(fly.z1/fly.z0,e)); if(k===1) fly=null; dirty=true; }
    else if(anim){ const k=Math.max(0,Math.min(1,(t-anim.t)/anim.ms)); anim.f(1-Math.pow(1-k,3)); dirty=true; moving=1; if(k===1) anim=null; }
    else if(!pts.size){ const v=Math.hypot(...vel);
      if(v>.012){ const c=mid(); sposta(c,[c[0]+vel[0]*dt,c[1]+vel[1]*dt]); const f=Math.pow(.997,dt); vel=[vel[0]*f,vel[1]*f]; moving=1; } else vel=[0,0];
      if(Math.abs(vz)>.00008){ zoomSu(lastPinch||mid(),zr*Math.exp(vz*dt)); vz*=Math.pow(.99,dt); moving=1; } else vz=0;
      if((zr<ZMIN||zr>ZMAX)&&!vz){ const lim=zr<ZMIN?ZMIN:ZMAX; setZ(Math.abs(zr/lim-1)<.002?lim:lim+(zr-lim)*Math.pow(.985,dt)); moving=1; }
      if(auto){ rot[0]+=dt*.006; giro+=dt; if(giro>6e4) auto=false; dirty=true; } }   // dopo un giro completo si ferma: meno batteria
    if(era&&!moving) dirty=true; bus.hidden=Math.abs(rot[2])<1; bus.firstChild.style.transform='rotate('+rot[2]*SEGNO+'deg)';
    if(dirty&&W){ dirty=false; draw(); } requestAnimationFrame(loop); }
  const SEGNO=-1;
  const qui=e=>{ const b=cv.getBoundingClientRect(); return [e.clientX-b.left,e.clientY-b.top]; };
  const coppia=()=>{ const [a,b]=[...pts.values()]; return {m:[(a[0]+b[0])/2,(a[1]+b[1])/2],d:len(a,b)||1,a:Math.atan2(b[1]-a[1],b[0]-a[0])}; };
  function tocca(q){ let hit=null; sync();
    if(len(q,mid())<R*z){ const ll=pr.invert(q); hit=[...sogni.filter(s=>SP[s]),...PIC].find(c=>{ const p=SP[c]||P[c]; if(geoDistance(p,ll)>1) return false; const s=pr(p); return s&&len(s,q)<(has(c)||SP[c]?16:6); })||HI.find(f=>geoDistance(f.k,ll)<=f.r+.01&&geoContains(f,ll))?.id||null; }
    sel=hit&&hit!=='?'&&hit!=='AQ'?hit:null; dirty=true; pick(sel); }
  let ruota=0, girato=false;
  cv.addEventListener('pointerdown',e=>{ if(e.button>0) return; cv.setPointerCapture(e.pointerId); const q=qui(e), t=e.timeStamp; const inCorsa=Math.hypot(...vel)>.05; ferma(); pts.set(e.pointerId,q);
    if(pts.size===1){ travel=inCorsa?99:0; t0=t; due=0; hist=[[t,q]]; dtd=tap&&t-tap.t<320&&len(tap.q,q)<36?{q,y:q[1],z:zr}:null; }
    else if(pts.size===2){ due=t; dtd=null; hist=[]; ruota=0; girato=false; lastPinch=coppia().m; } });
  cv.addEventListener('pointermove',e=>{ const o=pts.get(e.pointerId); if(!o) return; const q=qui(e);
    if(pts.size===2){ const p=coppia(); pts.set(e.pointerId,q); const n=coppia(), k=n.d/p.d; let da=giraSu((n.a-p.a)*57.2958); travel+=len(o,q);
      ruota+=da; if(!girato&&Math.abs(ruota)>10){ girato=true; da=0; }                       // piccole torsioni involontarie: ignorate
      sync(); const ll=dentro(p.m)?pr.invert(p.m):null; setZ(zr*k); if(girato) rot=[rot[0],rot[1],giraSu(rot[2]+da*SEGNO)]; if(ll&&dentro(n.m)){ const g=rot; ancora(ll,n.m); if(!rot.every(Number.isFinite)) rot=g; } else if(!ll) sposta(p.m,n.m);
      lastPinch=n.m; hist.push([e.timeStamp,n.m,Math.log(zr)]); return; }
    pts.set(e.pointerId,q); travel+=len(o,q);
    if(dtd){ if(travel>6) zoomSu(dtd.q,dtd.z*Math.exp((q[1]-dtd.y)*.009)); return; }
    if(travel>3){ sposta(o,q); hist.push([e.timeStamp,q]); if(hist.length>30) hist.shift(); } });
  const up=e=>{ if(!pts.has(e.pointerId)) return; const q=qui(e), t=e.timeStamp, erano=pts.size; pts.delete(e.pointerId); dirty=true; const ok=e.type==='pointerup';
    if(erano===2){ if(ok&&travel<14&&t-due<300){ zoomDolce(lastPinch,.5); travel=99; due=0; hist=[]; return; }                        // tocco con due dita: allontana
      const h=hist.filter(v=>t-v[0]<90&&v.length>2); if(h.length>1){ const a=h[0], b=h[h.length-1], d=b[0]-a[0]; if(d>8) vz=Math.max(-.006,Math.min(.006,(b[2]-a[2])/d)); }
      if(girato&&Math.abs(rot[2])<12){ vz=0; nord(); } travel=99; hist=[]; return; }
    if(erano>2) return;
    if(ok&&travel<8&&t-t0<350){ if(dtd){ zoomDolce(q,2.2); tap=null; } else { tap={t,q}; tocca(q); } dtd=null; return; }                      // doppio tocco: avvicina
    if(!dtd&&ok){ const u=hist[hist.length-1], h=u&&t-u[0]<110?hist.filter((v,i)=>u[0]-v[0]<90||i===hist.length-2):[]; if(h.length>1){ const a=h[0], b=u, d=Math.max(8,u[0]-a[0]); vel=[(b[1][0]-a[1][0])/d,(b[1][1]-a[1][1])/d]; const v=Math.hypot(...vel); if(v>3.5) vel=vel.map(n=>n*3.5/v); if(v<.06) vel=[0,0]; } }
    dtd=null; tap=null; };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  /* Mac: due dita sul trackpad spostano, il pizzico avvicina, la rotella del mouse avvicina */
  cv.addEventListener('wheel',e=>{ e.preventDefault(); if(ges) return; ferma(); const q=qui(e), m=e.deltaMode?16:1, mouse=e.deltaMode===1||(!e.deltaX&&e.wheelDeltaY&&Math.abs(e.wheelDeltaY)%120===0&&Math.abs(e.wheelDeltaY+3*e.deltaY)>1);
    if(e.ctrlKey||e.metaKey) zoomSu(q,Math.max(ZMIN,Math.min(ZMAX,zr*Math.exp(-e.deltaY*.012)))); else if(mouse) zoomSu(q,Math.max(ZMIN,Math.min(ZMAX,zr*Math.exp(-Math.sign(e.deltaY)*.18)))); else { const c=mid(); sposta(c,[c[0]-e.deltaX*m,c[1]-e.deltaY*m]); } },{passive:false});
  let ges=null;                                                                                                              // Safari sul Mac: pizzico e rotazione dal trackpad
  cv.addEventListener('gesturestart',e=>{ e.preventDefault(); if(pts.size) return; ferma(); ges={z:zr,g:rot[2],q:qui(e),r:false}; },{passive:false});
  cv.addEventListener('gesturechange',e=>{ e.preventDefault(); if(!ges||pts.size) return; if(Math.abs(e.rotation)>10) ges.r=true; if(ges.r) rot=[rot[0],rot[1],giraSu(ges.g+e.rotation*SEGNO)]; zoomSu(ges.q,ges.z*e.scale); },{passive:false});
  cv.addEventListener('gestureend',e=>{ e.preventDefault(); if(ges&&ges.r&&Math.abs(rot[2])<12) nord(); ges=null; },{passive:false});
  bus.addEventListener('click',()=>{ ferma(); nord(); });
  return {el:box, start(){ dirty=true; if(!on){ on=true; last=performance.now(); requestAnimationFrame(loop); } }, zoom:k=>zoomDolce(mid(),k), stato:()=>({z,rot,sel,vel}), punto:q=>{ sync(); return pr.invert(q); },
    vai(p,v){ ferma(); fly={g:rot[2],t:performance.now(),f:geoInterpolate([-rot[0],-rot[1]],p),z0:zr,z1:v}; dirty=true; },
    ridisegna(){ dirty=true; },
    fly(c){ const p=SP[c]||P[c]; if(!p) return; ferma(); const a=A[c]||0; fly={g:rot[2],t:performance.now(),f:geoInterpolate([-rot[0],-rot[1]],p),z0:zr,z1:a>3?1.15:a>.5?1.7:a>.05?2.4:3}; sel=c; dirty=true; }}; }};

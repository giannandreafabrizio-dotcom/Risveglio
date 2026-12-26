/* Globo dell'Esploratore (v4.5). Si carica solo quando serve. Sorgente di mondo.js: vedi RISVEGLIO.md */
import {feature} from 'topojson-client'; import {geoOrthographic,geoPath,geoContains,geoDistance,geoInterpolate} from 'd3-geo'; import D from './forme.json';
const {P,A}=D, LO=feature(D.lo,D.lo.objects.c).features, HI=feature(D.hi,D.hi.objects.c).features; P.TV=[179.2,-8.5];
const SP={'X-BOB':[-151.7,-16.5],'X-DXB':[55.3,25.2]}, piccolo=c=>!SP[c]&&(A[c]||0)<.03, PIC=Object.keys(P).filter(piccolo);
window.MONDO={make({has,nome,sogni,pick}){
  const cv=document.createElement('canvas'), x=cv.getContext('2d'); cv.className='gl'; cv.setAttribute('role','img'); cv.setAttribute('aria-label','Globo dei paesi visitati');
  const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches, pr=geoOrthographic().clipAngle(90).precision(.4), pts=new Map();
  let W=0,R=0,z=1,rot=[-15,-28],vel=[0,0],auto=!quiet,moving=0,dirty=true,fly=null,sel=null,stars=[],on=false,last=0,giro=0,d0=0,z0=1,travel=0;
  function size(){ const w=cv.clientWidth; if(!w) return; const d=Math.min(devicePixelRatio||1,2.5); W=w; cv.width=cv.height=Math.round(w*d); x.setTransform(d,0,0,d,0,0); R=w*.43;
    let s=7; const r=()=>(s=s*16807%2147483647)/2147483647; stars=Array.from({length:70},()=>[r()*w,r()*w,r()*1.1+.3,r()*.6+.15]); dirty=true; }
  function pin(c,col,lab){ const p=SP[c]||P[c]; if(!p||geoDistance(p,[-rot[0],-rot[1]])>1.45) return; const q=pr(p); if(!q) return;
    x.beginPath(); x.arc(q[0],q[1],4,0,7); x.fillStyle=col; x.shadowColor=col; x.shadowBlur=10; x.fill(); x.shadowBlur=0;
    if(lab){ x.font='700 17px Rajdhani,sans-serif'; x.textAlign='center'; x.lineWidth=4; x.strokeStyle='#03060F'; x.strokeText(lab,q[0],q[1]-10); x.fillStyle='#fff'; x.fillText(lab,q[0],q[1]-10); } }
  function draw(){ const c=W/2, r=R*z, busy=moving||fly||auto, dream=new Set(sogni.filter(s=>!SP[s]&&!has(s)));
    x.clearRect(0,0,W,W); x.fillStyle='#BFE9FF'; for(const s of stars){ x.globalAlpha=s[3]; x.fillRect(s[0],s[1],s[2],s[2]); } x.globalAlpha=1;
    let g=x.createRadialGradient(c,c,r*.96,c,c,r*1.16); g.addColorStop(0,'rgba(47,140,255,.75)'); g.addColorStop(.3,'rgba(47,120,255,.25)'); g.addColorStop(1,'rgba(47,120,255,0)'); x.fillStyle=g; x.fillRect(0,0,W,W);
    g=x.createRadialGradient(c-r*.3,c-r*.35,r*.1,c,c,r); g.addColorStop(0,'#0B1734'); g.addColorStop(.8,'#050B1C'); g.addColorStop(1,'#0A1E4A'); x.beginPath(); x.arc(c,c,r,0,7); x.fillStyle=g; x.fill();
    pr.rotate(rot).scale(r).translate([c,c]); const path=geoPath(pr,x), F=busy&&z<2.2?LO:HI;
    x.beginPath(); for(const f of F) if(!has(f.id)&&!dream.has(f.id)) path(f); x.fillStyle='#1B2C55'; x.fill(); x.lineWidth=.6; x.strokeStyle='#071024'; x.stroke();
    x.beginPath(); for(const f of F) if(dream.has(f.id)) path(f); x.fillStyle='#4A3D22'; x.fill(); x.strokeStyle='#FFC663'; x.lineWidth=1; x.stroke();
    x.beginPath(); for(const f of F) if(has(f.id)) path(f); x.fillStyle='#8FF0FF'; x.shadowColor='#6FE9FF'; x.shadowBlur=busy?8:18; x.fill(); x.shadowBlur=0; x.strokeStyle='#1C7C9C'; x.lineWidth=.8; x.stroke();
    g=x.createRadialGradient(c-r*.35,c-r*.4,r*.2,c,c,r); g.addColorStop(0,'rgba(255,255,255,.07)'); g.addColorStop(.6,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,2,12,.6)'); x.beginPath(); x.arc(c,c,r,0,7); x.fillStyle=g; x.fill(); x.strokeStyle='#4B8BFF'; x.lineWidth=2; x.stroke();
    for(const v of PIC) if(has(v)) pin(v,'#D6FAFF'); for(const s in SP) if(sogni.includes(s)) pin(s,has(s)?'#D6FAFF':'#FFC663');
    if(sel) pin(sel,has(sel)?'#fff':'#FFC663',nome(sel)); }
  function loop(t){ if(!cv.isConnected){ on=false; return; } const dt=Math.min(50,t-last); last=t; if(cv.clientWidth!==W) size();
    if(fly){ const k=Math.min(1,(t-fly.t)/1100), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, p=fly.f(Math.max(0,e)); rot=[-p[0],-p[1]]; z=fly.z0+(fly.z1-fly.z0)*Math.max(0,e); if(k===1) fly=null; dirty=true; }
    else if(!pts.size){ if(Math.abs(vel[0])+Math.abs(vel[1])>.02){ rot[0]+=vel[0]; rot[1]=Math.max(-85,Math.min(85,rot[1]+vel[1])); vel=vel.map(v=>v*.94); moving=1; dirty=true; }
      else { if(moving){ moving=0; dirty=true; } if(auto){ rot[0]+=dt*.006; giro+=dt; if(giro>6e4) auto=false; dirty=true; } } }   // dopo un giro completo si ferma: meno batteria
    if(dirty&&W){ dirty=false; draw(); } requestAnimationFrame(loop); }
  const zoom=v=>{ auto=false; z=Math.max(1,Math.min(9,v)); dirty=true; };
  cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); auto=false; fly=null; vel=[0,0]; dirty=true; travel=pts.size>1?99:0; if(pts.size===2){ const [a,b]=[...pts.values()]; d0=Math.hypot(a[0]-b[0],a[1]-b[1])||1; z0=z; } });
  cv.addEventListener('pointermove',e=>{ const o=pts.get(e.pointerId); if(!o) return; const n=[e.clientX,e.clientY]; pts.set(e.pointerId,n);
    if(pts.size===2){ const [a,b]=[...pts.values()]; zoom(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0); return; }
    const k=57.3/(R*z), dx=(n[0]-o[0])*k, dy=(n[1]-o[1])*k; travel+=Math.hypot(n[0]-o[0],n[1]-o[1]); rot[0]+=dx; rot[1]=Math.max(-85,Math.min(85,rot[1]-dy)); vel=[dx*.8,-dy*.8]; moving=1; dirty=true; });
  const up=e=>{ if(!pts.delete(e.pointerId)) return; dirty=true;
    if(e.type==='pointerup'&&travel<6){ vel=[0,0]; const b=cv.getBoundingClientRect(), q=[e.clientX-b.left,e.clientY-b.top]; let hit=null;
      if(Math.hypot(q[0]-W/2,q[1]-W/2)<R*z){ const ll=pr.invert(q); hit=[...sogni.filter(s=>SP[s]),...PIC].find(c=>{ const p=SP[c]||P[c]; if(geoDistance(p,ll)>1) return false; const s=pr(p); return s&&Math.hypot(s[0]-q[0],s[1]-q[1])<(has(c)||SP[c]?14:5); })||HI.find(f=>geoContains(f,ll))?.id||null; }
      sel=hit&&hit!=='?'&&hit!=='AQ'?hit:null; pick(sel); } };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); zoom(z*Math.exp(-e.deltaY*.0022)); },{passive:false});
  return {el:cv, start(){ dirty=true; if(!on){ on=true; last=performance.now(); requestAnimationFrame(loop); } }, zoom:k=>zoom(z*k), stato:()=>({z,rot,sel}),
    fly(c){ const p=SP[c]||P[c]; if(!p) return; auto=false; vel=[0,0]; const a=A[c]||0; fly={t:performance.now(),f:geoInterpolate([-rot[0],-rot[1]],p),z0:z,z1:a>3?1.15:a>.5?1.7:a>.05?2.4:3}; sel=c; dirty=true; }}; }};

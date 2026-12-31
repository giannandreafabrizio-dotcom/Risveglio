/* Regioni e citta' per l'Esploratore (v5.1). Scrive ../luoghi/XX.json. Fonti: Natural Earth (pubblico dominio), GeoNames (CC BY 4.0). Vedi RISVEGLIO.md */
import fs from 'fs';import {geoArea,geoCentroid,geoContains,geoBounds} from 'd3-geo';import {topology} from 'topojson-server';import {presimplify,simplify,quantile} from 'topojson-simplify';import {merge} from 'topojson-client';import {createRequire} from 'module';
const cities=createRequire(import.meta.url)('all-the-cities');
const OUT=process.argv[2], CODICI=JSON.parse(fs.readFileSync('codici.json'));
const A1=JSON.parse(fs.readFileSync('a1.json')).features, PP=JSON.parse(fs.readFileSync('pp.json')).features.map(f=>f.properties);
const GRUPPI=new Set(['IT','FR','ES','SI','LV','UG','AZ','MT','MK','GB']);
const T={IT:{Apulia:'Puglia',Sicily:'Sicilia',"Valle d'Aosta":"Valle d'Aosta",'Trentino-Alto Adige':'Trentino-Alto Adige'},
FR:{'Auvergne-Rhône-Alpes':'Alvernia-Rodano-Alpi','Bourgogne-Franche-Comté':'Borgogna-Franca Contea',Bretagne:'Bretagna','Centre-Val de Loire':'Centro-Valle della Loira',Corse:'Corsica','Grand Est':'Grande Est','Hauts-de-France':'Alta Francia','Île-de-France':'Île-de-France',Normandie:'Normandia','Nouvelle-Aquitaine':'Nuova Aquitania',Occitanie:'Occitania','Pays de la Loire':'Paesi della Loira',"Provence-Alpes-Côte-d'Azur":'Provenza-Costa Azzurra'},
ES:{Andalucía:'Andalusia',Aragón:'Aragona',Asturias:'Asturie','Canary Is.':'Canarie',Cantabria:'Cantabria','Castilla y León':'Castiglia e León','Castilla-La Mancha':'Castiglia-La Mancia',Cataluña:'Catalogna',Extremadura:'Estremadura',Galicia:'Galizia','Islas Baleares':'Baleari','La Rioja':'La Rioja',Madrid:'Madrid',Murcia:'Murcia','Foral de Navarra':'Navarra','País Vasco':'Paesi Baschi',Valenciana:'Comunità Valenciana'},
GB:{'East':'Est','East Midlands':'Midlands Orientali','West Midlands':'Midlands Occidentali','Greater London':'Grande Londra','North East':'Nord Est','North West':'Nord Ovest','South East':'Sud Est','South West':'Sud Ovest','Yorkshire and the Humber':'Yorkshire'}};
const CITTA={DE:{'Köln':'Colonia','Frankfurt am Main':'Francoforte'},CH:{'Genève':'Ginevra','Sankt Gallen':'San Gallo'},ES:{Sevilla:'Siviglia'},MA:{Sale:'Salé'},HR:{Dubrovnik:'Dubrovnik'},GR:{Corfu:'Corfù'},US:{'New York City':'New York'}};
/* mete molto cercate che nell'elenco mancano o hanno un altro nome */
const EXTRA={GR:[['Paxos',20.18,39.2],['Santorini',25.43,36.42],['Mykonos',25.33,37.45],['Zante',20.75,37.79],['Cefalonia',20.57,38.2],['Lefkada',20.65,38.72],['Rodi',28.0,36.2],['Creta',24.9,35.2],['Milos',24.43,36.72],['Naxos',25.5,37.05],['Paros',25.2,37.06],['Meteore',21.63,39.71]],
ES:[['Ibiza',1.42,38.98],['Formentera',1.45,38.7],['Maiorca',2.95,39.62],['Minorca',4.08,39.96],['Tenerife',-16.6,28.27],['Gran Canaria',-15.6,27.95],['Lanzarote',-13.63,29.04],['Fuerteventura',-14.0,28.4]],
HR:[['Laghi di Plitvice',15.62,44.88],['Isola di Pag',15.05,44.44],['Isola di Krk',14.6,45.08],['Isola di Brač',16.65,43.32]],
EG:[['Sharm el-Sheikh',34.33,27.91],['Marsa Alam',34.9,25.07],['Marsa Matruh',27.24,31.35],['Abu Simbel',31.63,22.34],['Dahab',34.51,28.5],['Piramidi di Giza',31.13,29.98]],
TH:[['Phuket',98.35,7.95],['Koh Samui',100.01,9.51],['Koh Phi Phi',98.77,7.74],['Koh Phangan',100.03,9.74]],ID:[['Bali',115.19,-8.41],['Lombok',116.32,-8.57]],
MA:[['Merzouga',-4.01,31.1],['Chefchaouen',-5.27,35.17]],BR:[['Ilhabela',-45.36,-23.78],['Ilha Grande',-44.23,-23.15],['Fernando de Noronha',-32.42,-3.85],['Cascate di Iguazú',-54.44,-25.69]],PF:[['Bora Bora',-151.74,-16.5]],AE:[['Dubai',55.27,25.2]],FR:[['Mont Saint-Michel',-1.51,48.64],['Disneyland Paris',2.78,48.87]],CH:[['Zermatt',7.75,46.02],['Interlaken',7.86,46.69]]};
const R=v=>Math.round(v*1000), merc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI, ar=c=>geoArea({type:'Polygon',coordinates:c}), norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let tot=0,big=[],senza=[];
for(const C of CODICI){
  let f=A1.filter(x=>x.properties.iso_a2===C&&x.geometry);
  if(C==='FR') f=f.filter(x=>{const c=geoCentroid(x);return c[0]>-6&&c[0]<10&&c[1]>41&&c[1]<52;});
  if(!f.length){ senza.push(C); continue; }
  const nome=p=>{ if(C==='US'&&p.iso_3166_2==='US-DC') return 'Washington D.C.'; if(C==='GB'){ const u=p.geonunit; if(u==='Scotland') return 'Scozia'; if(u==='Wales') return 'Galles'; if(u==='Northern Ireland') return 'Irlanda del Nord'; }
    const k=GRUPPI.has(C)&&p.region||''; const y=k?((T[C]||{})[k]||k):(p.name_it||p.name||'Altro'); return y[0].toUpperCase()+y.slice(1); };
  const g={}; for(const x of f) (g[nome(x.properties)]=g[nome(x.properties)]||[]).push(x);
  const nomi=Object.keys(g), topo=topology({r:{type:'FeatureCollection',features:f}},1e6), pre=presimplify(topo);
  let peso=quantile(pre,.92); if(C==='IT'||C==='GR'||C==='HR') peso=quantile(pre,.9); const npt=pre.arcs.reduce((a,x)=>a+x.length,0); if(npt<2500) peso=0; else if(npt<9000) peso=quantile(pre,.7); else if(npt>45000) peso=quantile(pre,.975);
  const s=peso?simplify(pre,peso):topo; let reg=[];
  for(const n of nomi){ const ids=new Set(g[n]), l=s.objects.r.geometries.filter((_,i)=>ids.has(f[i])); let m=merge(s,l).coordinates.map(p=>p[0]).filter(r=>r.length>3).map(r=>ar([r])>6.28?r.slice().reverse():r);
    let a=m.map(r=>[ar([r]),r]).sort((x,y)=>y[0]-x[0]); const M=a.length?a[0][0]:0; a=a.filter((x,i)=>i<1||x[0]>M*.002&&i<40||x[0]>3e-8&&i<25);
    if(!a.length){ m=[]; for(const x of g[n]) for(const p of x.geometry.type==='Polygon'?[x.geometry.coordinates]:x.geometry.coordinates) m.push(ar([p[0]])>6.28?p[0].slice().reverse():p[0]); a=m.map(r=>[ar([r]),r]).sort((x,y)=>y[0]-x[0]).slice(0,5); }
    const c=geoCentroid({type:'Polygon',coordinates:[a[0][1]]}); reg.push({n,A:a.reduce((q,x)=>q+x[0],0),r:a.map(x=>x[1]),c}); }
  reg.sort((a,b)=>b.A-a.A);
  // gruppi lontani (Alaska, Canarie...): riquadri a parte
  const wrap=reg.some(x=>x.r.some(r=>r.some(q=>q[0]>170)))&&reg.some(x=>x.r.some(r=>r.some(q=>q[0]<-120))); const W=x=>wrap&&x<(C==='US'?0:-100)?x+360:C==='US'&&x>100?x:x; const lon=x=>wrap?(x<0?x+360:x):x;
  const bb=x=>{ let b=[1e9,1e9,-1e9,-1e9]; for(const q of x.r[0]){ const l=lon(q[0]); b=[Math.min(b[0],l),Math.min(b[1],q[1]),Math.max(b[2],l),Math.max(b[3],q[1])]; } return b; };
  reg.forEach(x=>x.b=bb(x)); const gap=(a,b)=>Math.max(0,b[0]-a[2],a[0]-b[2],b[1]-a[3],a[1]-b[3]); let q=0; for(const x of reg){ if(x.q!=null) continue; const st=[x]; x.q=q; while(st.length){ const y=st.pop(); for(const z of reg) if(z.q==null&&gap(y.b,z.b)<2.6){ z.q=q; st.push(z); } } q++; }
  if(q>4){ reg.forEach(x=>x.q=0); q=1; }
  if(q>1){ const n=k=>reg.filter(x=>x.q===k).length; let m=0; for(let k=1;k<q;k++) if(n(k)>n(m)) m=k; if(m) reg.forEach(x=>x.q=x.q===m?0:x.q===0?m:x.q); }      // il riquadro grande e' quello con piu' regioni (Stati Uniti senza Alaska)
  const tutte=x=>x.r.reduce((b,r)=>{ for(const p of r){ const l=lon(p[0]); b=[Math.min(b[0],l),Math.min(b[1],p[1]),Math.max(b[2],l),Math.max(b[3],p[1])]; } return b; },[1e9,1e9,-1e9,-1e9]);      // nei riquadri piccoli contano tutte le isole
  const box=k=>reg.filter(x=>x.q===k).map(x=>k?tutte(x):x.b).reduce((b,y)=>[Math.min(b[0],y[0]),Math.min(b[1],y[1]),Math.max(b[2],y[2]),Math.max(b[3],y[3])],[1e9,1e9,-1e9,-1e9]);
  const w0=380, tr=[]; let H=0; { const b=box(0), dx=Math.max(b[2]-b[0],1e-4), dy=Math.max(merc(b[3])-merc(b[1]),1e-4), k=Math.min(364/dx,300/dy); H=Math.max(120,Math.ceil(dy*k+16)); tr.push([k,(w0-dx*k)/2-b[0]*k,(H-dy*k)/2+merc(b[3])*k]); }
  if(q>1){ let x0=8; const h=62; for(let k=1;k<q;k++){ const b=box(k), dx=b[2]-b[0], dy=merc(b[3])-merc(b[1]), z=Math.min(110/dx,h/dy); tr.push([z,x0-b[0]*z,H+6+merc(b[3])*z]); x0+=dx*z+16; } H+=h+14; }
  const enc=r=>{ const o=[]; let a=0,b=0; for(const p of r){ const x=R(p[0]), y=R(p[1]); if(o.length&&x===a&&y===b) continue; o.push(x-a,y-b); a=x; b=y; } return o; };
  // citta'
  const G=f.map(x=>({x,b:geoBounds(x),i:reg.findIndex(r=>r.n===nome(x.properties))})), dove=(lo,la)=>{ const h=G.find(z=>{ const [[a,b],[c,d]]=z.b; return la>=b&&la<=d&&(a<=c?lo>=a&&lo<=c:lo>=a||lo<=c)&&geoContains(z.x,[lo,la]); }); if(h) return h.i; let m=1e9,i=0; const D=Math.cos(la*Math.PI/180); for(const z of G) for(const p of z.x.geometry.type==='Polygon'?[z.x.geometry.coordinates]:z.x.geometry.coordinates) for(let n=0;n<p[0].length;n+=3){ const e=((p[0][n][0]-lo)*D)**2+(p[0][n][1]-la)**2; if(e<m){ m=e; i=z.i; } } return m<9?i:-1; };
  const ne=PP.filter(p=>p.ISO_A2===C), L=[], visti=new Set(), add=(n,alt,lo,la)=>{ const k=norm(n); if(visti.has(k)) return; const i=dove(lo,la); if(i<0) return; visti.add(k); L.push(alt&&norm(alt)!==k?[n,R(lo),R(la),i,alt]:[n,R(lo),R(la),i]); };
  const base=cities.filter(c=>c.country===C&&!/X$/.test(c.featureCode)).sort((a,b)=>b.population-a.population).slice(0,C==='IT'?4200:['US','FR','DE','ES','GB','GR','HR','BR'].includes(C)?1400:700);
  for(const c of base){ const [lo,la]=c.loc.coordinates, z=ne.find(p=>Math.abs(p.LONGITUDE-lo)<.35&&Math.abs(p.LATITUDE-la)<.35&&[p.NAME,p.NAME_EN,p.NAMEASCII].some(n=>n&&norm(n)===norm(c.name))); let n=(CITTA[C]||{})[c.name]||(z&&z.NAME_IT)||c.name; n=n.replace(/ \(.*\)$/,''); add(n,c.name,lo,la); if((EXTRA[C]||[]).length&&L.length===6) for(const e of EXTRA[C]) add(e[0],'',e[1],e[2]); }
  for(const e of EXTRA[C]||[]) add(e[0],'',e[1],e[2]);
  for(const p of ne) add((p.NAME_IT||p.NAME).replace(/ \(.*\)$/,''),p.NAME,p.LONGITUDE,p.LATITUDE);
  const o={v:[w0,H],w:wrap?1:0,t:tr.map(t=>t.map(x=>+x.toFixed(3))),r:reg.map(x=>[x.n,x.q,R(x.c[0]),R(x.c[1]),x.r.map(enc)]),c:L};
  const j=JSON.stringify(o); fs.writeFileSync(`${OUT}/${C}.json`,j); tot+=j.length; big.push([C,j.length,reg.length,L.length]);
}
console.log('totale',(tot/1e6).toFixed(1),'MB, paesi',big.length,'senza',senza.join(' ')); console.log(big.sort((a,b)=>b[1]-a[1]).slice(0,14).join(' | ')); console.log(big.filter(b=>['IT','GR','HR','US','ES','FR','BR','EG','MA','DE','GB','CH','JP','AU','FI'].includes(b[0])).join(' | '));

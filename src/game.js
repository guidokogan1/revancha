{
const $=s=>document.querySelector(s);
const W=100,H=64,G0=25.5,G1=38.5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const easeBy=(k,frames=1)=>1-(1-k)**frames;
const hyp=Math.hypot;
const mk=seed=>()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
const fmt=n=>(n<0?'-$':'$')+Math.round(Math.abs(n)).toLocaleString('es-AR');
const num=n=>Math.round(n).toLocaleString('es-AR');
const mixHex=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],t)).toString(16).padStart(2,'0')).join('')};

const ST=[
{id:'potrero',name:'El Potrero',cap:300,price:0,base:1500,maxG:.35,press:.4,cost:0,desc:'Tierra, arcos de caño y los vecinos mirando desde la vereda. Acá arranca todo.'},
{id:'barrio',name:'Club Social y Deportivo',cap:2500,price:6,base:2500,maxG:.6,press:.6,cost:40000,desc:'Alambrado, un tablón de madera y el buffet al costado.'},
{id:'municipal',name:'Estadio Municipal',cap:15000,price:9,base:4000,maxG:.75,press:.8,cost:180000,desc:'Dos plateas, una popular detrás del arco y cuatro torres de luz.'},
{id:'caja',name:'La Caja',cap:30000,price:14,base:8000,maxG:.9,press:1.1,cost:700000,desc:'Cuadrada, techada y pegada a la línea. El ruido rebota en el techo.'},
{id:'tambor',name:'El Tambor',cap:52000,price:18,base:12000,maxG:.92,press:1.35,cost:1600000,desc:'Un cilindro de cemento. Las tribunas caen a pique sobre la cancha y el rival siente cada grito.'},
{id:'coloso',name:'El Coloso',cap:85000,price:30,base:25000,maxG:1,press:1.2,cost:4500000,desc:'Tres bandejas, techo entero, pantallas gigantes. Lo más grande que hay.'}];
const bowl={tambor:{rx:71,ry:46,m:20},coloso:{rx:70,ry:45,m:27}};
const BOUNDS={potrero:[-11,-12,111,74],barrio:[-12,-9,112,78],municipal:[-15,-15,115,79],caja:[-16,-16,116,80],tambor:[50-91,32-66,50+91,32+66],coloso:[50-97,32-72,50+97,32+72]};

const HOME={name:'Bola FC',short:'BOL',c1:'#e8322b',c2:'#ffffff'};
const RIVSTR=[.95,1,1.02,1.05,1.08,1.1,1.12];
const RIV=[['Halcones del Sur','HAL','#f4efe2','#1f4fd1'],['Unión Ferroviaria','UFE','#1f7a3c','#ffd23f'],['Atlético Riberas','ATR','#222222','#ffffff'],['Deportivo Lomas','DLO','#6a2c91','#ffffff'],['Juventud Unida','JUV','#ffd23f','#1b3a8c'],['Sportivo Barracas','SPB','#7ec8f2','#ffffff'],['Estrella del Plata','EDP','#ff8a1f','#1b1b1b']];
const NOM=['Lucas','Matías','Nico','Bruno','Santi','Tomás','Facu','Joaquín','Franco','Thiago','Lauti','Gonza','Ramiro','Ezequiel','Kevin','Brian','Maxi','Agus'];
const APE=['Ferreyra','Gómez','Sosa','Benítez','Acosta','Romero','Ledesma','Quiroga','Paz','Molina','Ríos','Correa','Medina','Arce','Vera','Luna','Godoy','Ojeda'];
const APO=['el Tano','el Ruso','Chiqui','el Pela','Pipa','el Colo','Tucu','el Flaco','Cholo','Mudo'];
const LEG=[['Don Aldo','DEL','Pegada de otro planeta. Festeja saltando.'],['El Pibe Mesías','DEL','Zurdo, bajito, la pelota pegada al pie.'],['Sisú','MED','Pelado, elegante, gira sobre la pelota.'],['Bekan','MED','Centros con comba desde la derecha.'],['Dientiño','MED','Sonríe mientras te tira un caño.'],['Káiser Franz','DEF','Líbero que sale jugando.'],['El Muro Yasin','ARQ','Todo de negro. Ataja hasta los pensamientos.']];
const POS=['ARQ','DEF','DEF','MED','DEL'];
const NUMS=[1,2,6,8,9];
const FORMS={'31':{name:'3-1',note:'Defensiva',pos:['ARQ','DEF','DEF','DEF','DEL'],slots:[[3,32],[17,13],[14,32],[17,51],[40,32]]},'22':{name:'2-2',note:'Equilibrada',pos:['ARQ','DEF','DEF','MED','DEL'],slots:[[3,32],[16,20],[16,44],[37,20],[37,44]]},'13':{name:'1-3',note:'Muy ofensiva',pos:['ARQ','DEF','MED','DEL','MED'],slots:[[3,32],[15,32],[34,12],[42,32],[34,52]]}};
const FM=k=>FORMS[k]||FORMS['22'];

const WIND={tap:.12,pass:.16,drive:.19,cross:.21,lob:.18,shot:.19};
const ovr=p=>Math.round(p.pos=='ARQ'?p.def*.8+p.spd*.2:p.pos=='DEF'?p.def*.6+p.spd*.25+p.pas*.15:p.pos=='MED'?p.pas*.5+p.spd*.2+p.sho*.15+p.def*.15:p.sho*.55+p.spd*.3+p.pas*.15);
const genP=(R,pos,n,lo,hi,age)=>{const s=()=>Math.round(lerp(lo,hi,R()));const p={n:NOM[R()*NOM.length|0]+' '+APE[R()*APE.length|0],a:R()<.3?APO[R()*APO.length|0]:'',pos,num:n,age:age||20+(R()*13|0),spd:s(),pas:s(),sho:s(),def:s()};if(pos=='ARQ')p.def=Math.round(lerp(lo,hi,R())+4);if(pos=='DEL')p.sho+=6;if(pos=='DEF')p.def+=6;p.o=ovr(p);return p};
const genTeam=(seed,lo,hi)=>{const R=mk(seed);return POS.map((p,i)=>genP(R,p,NUMS[i],lo,hi))};

const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY='bola-futbol.v1';
const fresh=()=>({money:2000,st:0,grass:.3,fans:.45,form:[],squad:genTeam(7,21,33),youth:[],rival:0,seed:11,car:{d:0,fx:0}});
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('revancha.v1'))||fresh()}catch(e){S=fresh()}
if(!S.squad)S=fresh();
if(!S.car)S.car={d:0,fx:0};
if(S.season==null)S.season=0;
if(S.onb==null&&S.form&&S.form.length)S.onb=1;
S.opt=Object.assign({snd:1,vib:1,scheme:null,speed:1},S.opt||{});S.best=S.best||0;S.ch=S.ch||{};
if(!S.tac)S.tac='22';
if(S.squad.length>5){const pool=S.squad.slice(),pick=[];['ARQ','DEF','DEF','MED','DEL'].forEach(pos=>{let bi=-1;pool.forEach((p,i)=>{if(p.pos==pos&&(bi<0||p.o>pool[bi].o))bi=i});if(bi<0)bi=pool.reduce((a,p,i)=>p.o>pool[a].o?i:a,0);pick.push(pool.splice(bi,1)[0])});S.squad=pick;S.youth=pool.concat(S.youth||[]);S.f5=pool.map(p=>p.n)}
let wiped=false;const save=()=>{if(wiped)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const DEM=[300,900,2200,5000,9000,15000,22000,32000,48000,70000],TKT=[2,3,4,6,8,11,14,17,20,24];
const divNow=()=>Math.min(S.car.d,DEM.length-1);
const demandOf=(grass,fans,d)=>Math.round(DEM[d==null?divNow():d]*(.25+.75*fans)*(.85+.3*grass));
const attOf=(st,grass,fans)=>Math.min(st.cap,demandOf(grass,fans));
const crowdOf=(st,grass,fans)=>clamp(attOf(st,grass,fans)/st.cap,0,1);
const UPK={potrero:0,barrio:500,municipal:2500,caja:6000,tambor:12000,coloso:25000};
const gateOf=(st,crowd)=>Math.max(0,Math.round(1500+st.cap*crowd*TKT[divNow()]-(UPK[st.id]||0)));

function drawStatic(ctx,st,grass,crowd,kit){
const R=mk(st.id.length*977+13);
const [x0,y0,x1,y1]=BOUNDS[st.id];
const fans=[kit.c1,kit.c1,kit.c2,kit.c1,'#1c1c1c','#2a3550',kit.c2,'#d9c3a5'];
const seat={potrero:'#6b5236',barrio:'#5a4330',municipal:'#4a504c',caja:'#555c58',tambor:'#5b6170',coloso:'#3d4a63'}[st.id];
const ground={potrero:'#7a5a3a',barrio:'#4f5d3c',municipal:'#2a302c',caja:'#232826',tambor:'#262a2e',coloso:'#1e2430'}[st.id];
ctx.fillStyle=ground;ctx.fillRect(x0,y0,x1-x0,y1-y0);
const dots=(test,sp,cr,col)=>{for(let y=y0;y<y1;y+=sp)for(let x=x0;x<x1;x+=sp){if(!test(x,y))continue;ctx.fillStyle=R()<cr?fans[R()*fans.length|0]:(col||seat);ctx.fillRect(x+R()*.12,y+R()*.12,sp*.72,sp*.72)}};
const inRect=(a,b,c,d)=>(x,y)=>x>=a&&x<c&&y>=b&&y<d;
const E=(x,y,rx,ry)=>((x-50)/rx)**2+((y-32)/ry)**2;
const pitchColor=mixHex('#8b6b45','#2f8d47',clamp(grass*1.15,0,1));
if(st.id=='potrero'){
const houses=[[-9,-11,14,'#a2553a'],[8,-11,12,'#c9b89a'],[24,-11,15,'#6f8fa8'],[43,-11,11,'#d08b5b'],[58,-11,16,'#b9c4a8'],[78,-11,13,'#a2553a'],[95,-11,15,'#e0d2b4']];
houses.forEach(([x,y,w,c])=>{ctx.fillStyle=c;ctx.fillRect(x,y,w-1,6.5);ctx.fillStyle='#00000040';ctx.fillRect(x,y+5,w-1,1.5);ctx.fillStyle='#2b2b2b';ctx.fillRect(x+w*.4,y+4.2,1.6,2.3)});
ctx.fillStyle='#8c8c86';ctx.fillRect(x0,-4.6,x1-x0,1.4);
[[-7,62,5],[106,6,5.5],[108,58,4.5],[-6,10,4]].forEach(([x,y,r])=>{ctx.fillStyle='#00000040';ctx.beginPath();ctx.ellipse(x+1.2,y+1.4,r,r*.8,0,0,7);ctx.fill();ctx.fillStyle='#2f5a2a';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.fillStyle='#3f7536';ctx.beginPath();ctx.arc(x-r*.3,y-r*.3,r*.55,0,7);ctx.fill()});
[[104,30],[105.5,33],[-4,44]].forEach(([x,y])=>{ctx.strokeStyle='#1a1a1a';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(x,y,1.1,0,7);ctx.stroke()});
const n=Math.round(90*crowd);for(let i=0;i<n;i++){const side=R()<.6;const x=2+R()*96,y=side?66.3+R()*4:-2.4+R()*.9;ctx.fillStyle='#00000040';ctx.beginPath();ctx.arc(x+.3,y+.35,.6,0,7);ctx.fill();ctx.fillStyle=fans[R()*fans.length|0];ctx.beginPath();ctx.arc(x,y,.6,0,7);ctx.fill()}
}
if(st.id=='barrio'){
[[-9,-6,6],[-8,68,5],[108,-5,5.5],[108,70,5],[-8,30,4.5]].forEach(([x,y,r])=>{ctx.fillStyle='#24461f';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.fillStyle='#30602a';ctx.beginPath();ctx.arc(x-r*.3,y-r*.3,r*.55,0,7);ctx.fill()});
ctx.fillStyle='#d9d2c0';ctx.fillRect(102.5,22,7,20);ctx.fillStyle='#b5483a';ctx.fillRect(102.5,22,7,3);
ctx.fillStyle='#6b4a2e';ctx.fillRect(26,67,48,8.5);
dots(inRect(26.4,67.4,73.6,75.2),.95,crowd*.95,'#7d5a3a');
for(let i=0;i<6;i++){ctx.fillStyle='#00000030';ctx.fillRect(26,67+i*1.42,48,.18)}
ctx.fillStyle='#1d2a24D0';ctx.fillRect(36,71.5,28,4.4);
const n=Math.round(40*crowd);for(let i=0;i<n;i++){ctx.fillStyle=fans[R()*fans.length|0];ctx.beginPath();ctx.arc(2+R()*96,-4.5+R()*1.5,.55,0,7);ctx.fill()}
}
if(st.id=='municipal'){
ctx.fillStyle=seat;ctx.fillRect(6,-14,88,10.5);ctx.fillRect(6,67.5,88,10.5);ctx.fillRect(-14,6,10,52);
dots(inRect(6.3,-13.7,93.7,-3.8),.95,crowd,null);dots(inRect(6.3,67.8,93.7,77.7),.95,crowd,null);dots(inRect(-13.7,6.3,-4.3,57.7),.95,clamp(crowd*1.15,0,1),null);
ctx.fillStyle='#00000045';for(let i=0;i<4;i++){ctx.fillRect(6,-14+i*2.6,88,.25);ctx.fillRect(6,67.5+i*2.6,88,.25)}
ctx.fillStyle='#ffffffBB';ctx.fillRect(-14,30,10,4);
}
if(st.id=='caja'){
ctx.fillStyle=seat;ctx.fillRect(-15,-15,130,95);
ctx.fillStyle=ground;ctx.fillRect(-3,-3,106,70);
dots((x,y)=>!(x>-3&&x<103&&y>-3&&y<67)&&x>-12.5&&x<112.5&&y>-12.5&&y<76.5,.92,crowd,null);
ctx.fillStyle='#14181a';ctx.fillRect(-16,-16,132,3.6);ctx.fillRect(-16,76.4,132,3.6);ctx.fillRect(-16,-16,3.6,96);ctx.fillRect(112.4,-16,3.6,96);
ctx.fillStyle='#ffffff18';for(let i=0;i<14;i++){ctx.fillRect(-16+i*10,-16,.25,3.6);ctx.fillRect(-16+i*10,76.4,.25,3.6)}
}
if(bowl[st.id]){
const b=bowl[st.id];
ctx.fillStyle=seat;ctx.beginPath();ctx.ellipse(50,32,b.rx+b.m,b.ry+b.m,0,0,7);ctx.fill();
ctx.fillStyle=ground;ctx.beginPath();ctx.ellipse(50,32,b.rx,b.ry,0,0,7);ctx.fill();
dots((x,y)=>{const e=E(x,y,b.rx+.5,b.ry+.5),o=E(x,y,b.rx+b.m-(st.id=='coloso'?8:2.5),b.ry+b.m-(st.id=='coloso'?8:2.5));return e>1&&o<1},.95,crowd,null);
ctx.strokeStyle='#00000055';ctx.lineWidth=.45;
const tiers=st.id=='coloso'?[6.5,13]:[4,8,12,16];
tiers.forEach(t=>{ctx.beginPath();ctx.ellipse(50,32,b.rx+t,b.ry+t,0,0,7);ctx.stroke()});
if(st.id=='coloso'){ctx.strokeStyle='#0f1420E8';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(50,32,b.rx+b.m-4,b.ry+b.m-4,0,0,7);ctx.stroke();ctx.strokeStyle='#ffffff20';ctx.lineWidth=.3;for(let i=0;i<48;i++){const a=i/48*Math.PI*2;ctx.beginPath();ctx.moveTo(50+Math.cos(a)*(b.rx+b.m-8),32+Math.sin(a)*(b.ry+b.m-8));ctx.lineTo(50+Math.cos(a)*(b.rx+b.m),32+Math.sin(a)*(b.ry+b.m));ctx.stroke()}
[[50-b.rx-b.m+3.5,32],[50+b.rx+b.m-3.5,32]].forEach(([x,y])=>{ctx.fillStyle='#0a0f18';ctx.fillRect(x-2.2,y-9,4.4,18);ctx.fillStyle='#2a4fae';ctx.fillRect(x-1.7,y-8.5,3.4,17);ctx.fillStyle='#ffffff55';ctx.fillRect(x-1.7,y-8.5,3.4,.6)})}
else{ctx.strokeStyle='#15181c';ctx.lineWidth=2.6;ctx.beginPath();ctx.ellipse(50,32,b.rx+b.m-1.3,b.ry+b.m-1.3,0,0,7);ctx.stroke()}
}
if(['municipal','caja','tambor','coloso'].includes(st.id)){ctx.fillStyle=pitchColor;ctx.fillRect(-3,-3,106,70)}
else if(st.id=='barrio'){ctx.fillStyle=mixHex('#5d5b3a',pitchColor,.6);ctx.fillRect(-2.5,-2.5,105,69)}
ctx.fillStyle=pitchColor;ctx.fillRect(0,0,W,H);
for(let i=0;i<10;i++){if(i%2)continue;ctx.fillStyle=`rgba(255,255,255,${.02+.05*grass})`;ctx.fillRect(i*10,0,10,H)}
const wear=1-grass;
const patches=[[5,32,1.4],[95,32,1.4],[50,32,1.1],[11,32,.9],[89,32,.9],[28,20,.6],[72,44,.6],[30,48,.5],[70,16,.5]];
for(let i=0;i<14;i++)patches.push([5+R()*90,4+R()*56,.3+R()*.5]);
patches.forEach(([x,y,s])=>{const r=s*wear*12;if(r<.4)return;ctx.fillStyle=`rgba(139,107,69,${clamp(wear*1.1,0,.92)})`;ctx.beginPath();ctx.ellipse(x,y,r*1.2,r*.8,R()*3,0,7);ctx.fill()});
for(let i=0;i<500;i++){ctx.fillStyle=R()<.5?'#00000014':'#ffffff10';ctx.fillRect(R()*W,R()*H,.35,.35)}
ctx.strokeStyle=`rgba(255,255,255,${st.id=='potrero'?.38:.5+.45*grass})`;ctx.lineWidth=.35;
if(st.id=='potrero')ctx.setLineDash([2.5,1.6]);
ctx.strokeRect(0,0,W,H);ctx.beginPath();ctx.moveTo(50,0);ctx.lineTo(50,H);ctx.stroke();
ctx.beginPath();ctx.arc(50,32,9,0,7);ctx.stroke();
[[0,1],[W,-1]].forEach(([x,d])=>{ctx.strokeRect(Math.min(x,x+d*16),14,16,36);ctx.strokeRect(Math.min(x,x+d*5.5),24,5.5,16);ctx.beginPath();ctx.arc(x+d*11,32,9,d>0?-.93:Math.PI-.93,d>0?.93:Math.PI+.93);ctx.stroke()});
ctx.setLineDash([]);
ctx.fillStyle='#ffffffCC';[[50,32],[11,32],[89,32]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,.45,0,7);ctx.fill()});
[[0,-1],[W,1]].forEach(([x,d])=>{
if(st.id=='potrero'){ctx.fillStyle='#b9b9b2';ctx.fillRect(x-.5,G0-.5,1,1);ctx.fillRect(x-.5,G1-.5,1,1);ctx.strokeStyle='#b9b9b2';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(x,G0);ctx.lineTo(x+d*1.6,G0);ctx.moveTo(x,G1);ctx.lineTo(x+d*1.6,G1);ctx.stroke();return}
ctx.fillStyle='#ffffff26';ctx.fillRect(Math.min(x,x+d*2.6),G0,2.6,G1-G0);
ctx.strokeStyle='#ffffff55';ctx.lineWidth=.12;for(let y=G0;y<=G1;y+=.8){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+d*2.6,y);ctx.stroke()}for(let k=0;k<=2.6;k+=.8){ctx.beginPath();ctx.moveTo(x+d*k,G0);ctx.lineTo(x+d*k,G1);ctx.stroke()}
ctx.strokeStyle='#ffffff';ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(x,G0);ctx.lineTo(x+d*2.6,G0);ctx.lineTo(x+d*2.6,G1);ctx.lineTo(x,G1);ctx.stroke()});
if(['municipal','caja','tambor','coloso'].includes(st.id)){
const lc=st.id=='coloso'?['#ff4136','#ffd23f','#2a4fae']:['#ff4136','#ffffff'];
for(let i=0;i<10;i++){ctx.fillStyle=lc[i%lc.length];ctx.fillRect(5+i*9.2,-2.6,8,1);ctx.fillRect(5+i*9.2,65.6,8,1)}
ctx.globalCompositeOperation='lighter';
const L=st.id=='municipal'?[[-12,-12],[112,-12],[-12,76],[112,76]]:[[50,-14],[50,78],[-8,32],[108,32]];
L.forEach(([x,y])=>{const g=ctx.createRadialGradient(x,y,0,x,y,70);g.addColorStop(0,'rgba(255,246,214,.20)');g.addColorStop(1,'rgba(255,246,214,0)');ctx.fillStyle=g;ctx.fillRect(x0,y0,x1-x0,y1-y0)});
ctx.globalCompositeOperation='source-over';
if(st.id=='municipal')[[-12,-12],[112,-12],[-12,76],[112,76]].forEach(([x,y])=>{ctx.fillStyle='#111';ctx.fillRect(x-2.2,y-2.2,4.4,4.4);ctx.fillStyle='#fff6d6';ctx.fillRect(x-1.6,y-1.6,3.2,3.2)});
}
}

const STRIKE={slow:24,fast:68,wild:.88,start:.2,fill:.95,post:.35};
const WAYS=[
  {id:'toque',say:'Juegan al toque',range:25,pass:.2,hurry:.75},
  {id:'lejos',say:'Patean de lejos',range:36,pass:.06,hurry:.5},
  {id:'encara',say:'Te encaran',range:24,pass:.04,hurry:.2,dribble:1},
  {id:'bandas',say:'Van por las bandas',range:22,pass:.02,hurry:.12,wing:1}];
const PLAIN={range:30,pass:.1,hurry:.65};
const TILT=.76,GRAV=30,BAR=3.1;
const GRIP=1.05,DIVE={lead:.44,step:1.9,reach:3.3};
const tall=z=>.36+z*1.9;
function camMatrix(cw,ch,cx,cy,s,por,k){k=k||TILT;return por?[0,-s*k,s,0,cw/2-s*cy,ch/2+s*k*cx]:[s,0,0,s*k,cw/2-s*cx,ch/2-s*k*cy]}
function coverScale(cw,ch,b,por){const bw=b[2]-b[0],bh=b[3]-b[1];return por?Math.max(cw/bh,ch/(bw*TILT)):Math.max(cw/bw,ch/(bh*TILT))}
function fitScale(cw,ch,b,por,k){k=k||TILT;const bw=b[2]-b[0],bh=b[3]-b[1];return por?Math.min(cw/bh,ch/(bw*k)):Math.min(cw/bw,ch/(bh*k))}
function sizeCanvas(cv){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}return{cw:r.width,ch:r.height,d}}
let GFX;
const gfx=()=>GFX===undefined?(GFX=typeof GFX3D=='undefined'?null:tuned(GFX3D.start(costume))):GFX;
const tuned=engine=>{if(engine)engine.hear=(kind,power)=>{if(M&&!M.paused&&!M.over)sfx(kind,power)};return engine};
const BALLOF=o=>o.cup?{sur:'tanguera',lib:'copera',mun:'dorada'}[o.cup]:o.practice?'trapo':o.friendly||o.mode?null:divNow()>=9?'dorada':null;
const DESIGNS=['stripes','stripes','sash','hoops','half'];
function costume(p,tk){const {seed}=lookOf(p),k=kitColors(p,tk),A=GFX3D;let h=0;for(const c of String(tk.c1+tk.c2+(tk.name||'')))h=h*31+c.charCodeAt(0)>>>0;const pick=(list,by)=>list[(Math.imul(seed^by*7919,2654435761)>>>9)%list.length],style=pick(A.HAIRS,4),skin=pick(A.SKINS,0);
return{look:{skin,hair:A.maneOf(skin,seed>>>6),style,band:['crop','curls','mullet'].includes(style)&&seed%4==0,seed},number:p.ref?null:p.st.num,kit:{shirt:k.shirt,shorts:k.shorts,socks:k.socks,stripe:k.stripe,collar:p.gk||p.ref?'#17141f':k.stripe||'#17141f',design:tk.name==HOME.name?'stripes':DESIGNS[h%DESIGNS.length]}}}
const CARDS=new Map();
function postcard(cv,st,grass,crowd){const key=[st.id,grass.toFixed(1),crowd.toFixed(1),HOME.c1,HOME.c2].join();if(!CARDS.has(key)){const c=document.createElement('canvas');GFX.postcard(st,grass,crowd,HOME,c);CARDS.set(key,c)}
const art=CARDS.get(key),{cw,ch,d}=sizeCanvas(cv),k=Math.max(cw*d/art.width,ch*d/art.height);const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.drawImage(art,(cw*d-art.width*k)/2,(ch*d-art.height*k)/2,art.width*k,art.height*k)}
const POSTERS={};let posterAt=0,kitTry=0;
const SCENE={menu:'title',jugar:'duel',plantel:'ground',mercado:'star',carrera:'cup',estadios:'ground',novedades:'mail',onb:'kit',cere:'podium',fin:'win'};let FIN=null;
function roomOf(view){const box=q=>{const e=$(q);if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null},W0=innerWidth,H0=innerHeight,tall=H0>W0,R=(l,t,r,b)=>[l/W0,t/H0,r/W0,b/H0].map(v=>clamp(v,0,1));
const head=view=='menu'||view=='onb'?0:box('header').bottom,t=box('.title'),m=box('.mlist2');
if(view=='menu')return tall?R(0,t.bottom+14,W0,m.top-6):R(m.right+20,H0*.08,W0-20,H0*.92);
if(view=='cere')return tall||H0>=560?R(0,H0*.05,W0,box('.cbox').top-10):R(W0*.02,H0*.04,box('.cbox').left-10,H0*.97);
if(view=='fin'){const v=box('#verdict'),b=box('#endbox');return v&&b&&(tall?R(0,v.bottom,W0,b.top+4):R(16,H0<560?H0*.3:v.bottom,b.left-16,H0*.98))}
if(view=='onb'){const b=box('#onbBox');return b&&(tall?R(0,14,W0,b.top-8):R(20,20,b.left-20,H0-30))}
if(view=='jugar')return H0<560&&!tall?R(10,head+6,box('.hgo').left-10,box('#pvVs').top-2):tall?R(0,box('#pvVs').bottom+58,W0,box('#pvNeed').bottom):null;
if(view=='mercado'){const h=box('.hstat'),l=box('.mkmain');return h&&(tall?R(W0*.44,head+6,W0,h.top+6):H0<560?R(10,box('.hero').bottom+16,h.left-6,box('#nav').top-4):R(20,box('.hero').bottom-6,l.left-20,h.top+10))}
if(view=='carrera'){const l=box('.career>.lgp')||box('.career>.side');return l&&(tall?R(0,box('#carTab').bottom+6,W0,l.top-4):R(20,head+(H0<560?6:20),l.left-20,(H0<560?box('#carTab').top:box('#nav').top)-6))}
if(view=='novedades'){const i=box('.ninbox'),n=box('.nspon');return tall||!n?R(0,head+6,W0,i.top-4):R(n.left,head+14,n.right,n.top-6)}
if(view=='estadios'){const s=box('#strip'),l=box('.lib .panel');return tall?R(0,head,W0,s.top):R(l.right+10,head,W0,s.top)}
return null}
function posterOf(view){if(POSTERS[view]&&POSTERS.now==view&&performance.now()-posterAt<500)return POSTERS[view];if(view!='onb'&&view!='cere'&&view!='fin'&&!document.querySelector(`.view.on[data-v=${view}]`))return POSTERS[POSTERS.now]||POSTERS[view]||{kind:'title',st:ST[S.st],grass:S.grass,crowd:.3,teams:[HOME,HOME],cast:[],key:'none'};
posterAt=performance.now();POSTERS.now=view;
const lib=view=='estadios'&&libSel!=S.st,st=ST[lib?libSel:S.st],grass=lib?st.maxG*.85:S.grass,best=S.squad.filter(p=>p.pos!='ARQ').sort((a,b)=>b.o-a.o),o=view=='jugar'?matchOpts():null,sale=view=='mercado'&&genMkt().list[mkSel];
const as=(p,t=0)=>({t,i:p.pos=='ARQ'?0:9,gk:p.pos=='ARQ',st:p,key:view=='onb'?'kit'+kitTry:t+p.n}),away=o?o.away.pl.filter(p=>p.pos!='ARQ').sort((a,b)=>b.o-a.o)[0]:null;
const road=view=='carrera'&&innerHeight>innerWidth&&innerWidth<700&&$('.career').dataset.tab!='lg';
const cast=o?[as(best[0]),as(away,1)]:view=='menu'?best.slice(0,3).map(p=>as(p)):view=='mercado'?[as(sale||best[0])]:view=='carrera'?road?[]:[as(best[0])]:view=='novedades'?innerHeight<560?[]:[as(best[1])]:view=='onb'?[as(best[0],1)]:view=='cere'?best.slice(0,4).map(p=>as(p)):view=='fin'?FIN.cast.concat(best.filter(p=>!FIN.cast.includes(p))).slice(0,4).map(p=>as(p)):[];
const other=o?o.away:view=='onb'?{...HOME,c1:KITS[kitTry][0],c2:KITS[kitTry][1]}:HOME,key=[view,road,view=='fin'?FIN.kind:'',st.id,grass.toFixed(1),HOME.c1,HOME.c2,other.c1,...cast.map(c=>c.key)].join();
if(!POSTERS[view]||POSTERS[view].key!==key)POSTERS[view]={key,kind:view=='fin'?FIN.kind:road?'ground':SCENE[view],st,grass,crowd:crowdOf(st,grass,S.fans),teams:[HOME,other],cast};
try{POSTERS[view].room=roomOf(view)}catch(e){POSTERS[view].room=null}
return POSTERS[view]}
function preview(cv,st,grass,crowd,cover){if(gfx())return postcard(cv,st,grass,crowd);const {cw,ch,d}=sizeCanvas(cv);const ctx=cv.getContext('2d');const b=BOUNDS[st.id];const por=ch>cw*1.15;const s=cover?coverScale(cw,ch,b,por):fitScale(cw,ch,b,por);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#06100a';ctx.fillRect(0,0,cv.width,cv.height);const m=camMatrix(cw,ch,(b[0]+b[2])/2,(b[1]+b[3])/2,s,por).map(v=>v*d);ctx.setTransform(...m);ctx.imageSmoothingEnabled=false;ctx.drawImage(bake(st,grass,crowd,HOME,s*d),b[0],b[1],b[2]-b[0],b[3]-b[1]);ctx.imageSmoothingEnabled=true;ctx.setTransform(d,0,0,d,0,0);const P=(x,y)=>[m[0]/d*x+m[2]/d*y+m[4]/d,m[1]/d*x+m[3]/d*y+m[5]/d];drawGoal(ctx,P,0,s);drawGoal(ctx,P,1,s)}
const PIX=48/3.9;
function crisp(c){const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){a[i+3]=a[i+3]>100?255:0;for(let k=0;k<3;k++)a[i+k]=Math.min(255,Math.round(a[i+k]/20)*20)}x.putImageData(d,0,0);return c}
const BAKES=new Map();
function bake(st,grass,crowd,kit,ppu){const b=BOUNDS[st.id];const bw=b[2]-b[0],bh=b[3]-b[1];ppu=Math.min(PIX,clamp(ppu,4,Math.min(4000/bw,4000/bh)));const bk=[st.id,grass,crowd,kit.c1,Math.round(ppu*4)].join();if(BAKES.has(bk))return BAKES.get(bk);if(BAKES.size>12)BAKES.clear();const c=document.createElement('canvas');c.width=Math.round(bw*ppu);c.height=Math.round(bh*ppu);const x=c.getContext('2d');x.setTransform(ppu,0,0,ppu,-b[0]*ppu,-b[1]*ppu);drawStatic(x,st,grass,crowd,kit);crisp(c);BAKES.set(bk,c);return c}
function drawGoal(ctx,P,side,s){const x=side?W:0,d=side?1:-1,u=s,h=BAR*u,dep=2.6;
const a=P(x,G0),b=P(x,G1),c=P(x+d*dep,G0),e=P(x+d*dep,G1);
ctx.fillStyle='rgba(255,255,255,.10)';ctx.beginPath();ctx.moveTo(a[0],a[1]-h);ctx.lineTo(b[0],b[1]-h);ctx.lineTo(e[0],e[1]-h*.7);ctx.lineTo(c[0],c[1]-h*.7);ctx.closePath();ctx.fill();
ctx.beginPath();ctx.moveTo(c[0],c[1]);ctx.lineTo(e[0],e[1]);ctx.lineTo(e[0],e[1]-h*.7);ctx.lineTo(c[0],c[1]-h*.7);ctx.closePath();ctx.fill();
ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=Math.max(.5,u*.06);
for(let i=0;i<=10;i++){const t=i/10;const p=[lerp(c[0],e[0],t),lerp(c[1],e[1],t)];const q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],p[1]-h*.7);ctx.lineTo(q[0],q[1]-h);ctx.stroke()}
for(let j=1;j<=3;j++){const t=j/4;ctx.beginPath();ctx.moveTo(c[0],c[1]-h*.7*t);ctx.lineTo(e[0],e[1]-h*.7*t);ctx.stroke()}
ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1.5,u*.28);ctx.lineCap='round';
ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(a[0],a[1]-h);ctx.lineTo(b[0],b[1]-h);ctx.lineTo(b[0],b[1]);ctx.stroke();
ctx.strokeStyle='#00000030';ctx.lineWidth=Math.max(1,u*.2);ctx.beginPath();ctx.moveTo(a[0]+u*.3,a[1]+u*.15);ctx.lineTo(b[0]+u*.3,b[1]+u*.15);ctx.stroke();ctx.lineCap='butt'}
const TAP=.3;
const BANK=window.SOUNDS||{};
const AU={c:null,out:null,buf:{},crowd:null,
get(){if(!S.opt||!S.opt.snd)return null;if(!this.c){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{this.c=new C()}catch(e){return null}this.open()}if(this.c.state=='suspended'&&!document.hidden)this.c.resume();return this.c},
open(){const c=this.c,glue=c.createDynamicsCompressor();glue.threshold.value=-14;glue.ratio.value=4;glue.attack.value=.004;glue.release.value=.18;this.out=c.createGain();this.out.gain.value=.9;this.out.connect(glue).connect(c.destination);
for(const k in BANK)c.decodeAudioData(Uint8Array.from(atob(BANK[k]),v=>v.charCodeAt(0)).buffer,b=>{this.buf[k]=b;if(k=='crowd')this.murmur(b)},()=>{})},
murmur(b){const src=this.c.createBufferSource(),g=this.c.createGain();src.buffer=b;src.loop=true;src.loopStart=.15;src.loopEnd=10.15;g.gain.value=0;src.connect(g).connect(this.out);src.start(0,.15);this.crowd=g.gain},
mood(v){if(!this.c)return;if(!S.opt.snd)v=0;if(this.crowd&&Math.abs(v-(this.want||0))>.004){this.want=v;this.crowd.setTargetAtTime(v,this.c.currentTime,v>.004?.5:.2)}}};
document.addEventListener('visibilitychange',()=>{if(AU.c)document.hidden?AU.c.suspend():AU.c.resume()});
function play(k,o={}){const c=AU.get(),b=c&&AU.buf[k];if(!b)return false;const src=c.createBufferSource(),g=c.createGain(),t=c.currentTime+(o.at||0);src.buffer=b;src.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*(o.vary==null?.08:o.vary));g.gain.value=o.v==null?.5:o.v;let from=src;if(o.f){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.f;src.connect(fl);from=fl}from.connect(g).connect(AU.out);src.start(t);return true}
function tone(f,d,o){o=o||{};const c=AU.get();if(!c)return;const t=c.currentTime+(o.at||0);const g=c.createGain(),os=c.createOscillator();os.type=o.type||'square';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(o.v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);os.connect(g).connect(AU.out);os.start(t);os.stop(t+d+.03)}
function noise(d,o){o=o||{};const c=AU.get();if(!c)return;const t=c.currentTime+(o.at||0);const n=Math.max(1,Math.round(c.sampleRate*d)),bf=c.createBuffer(1,n,c.sampleRate),a=bf.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const src=c.createBufferSource();src.buffer=bf;const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.f||1200;const g=c.createGain();const v=o.v||.06;if(o.swell){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d*.25)}else g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(fl).connect(g).connect(AU.out);src.start(t)}
function pea(at,d){const c=AU.get();if(!c)return;const t=c.currentTime+at,g=c.createGain(),beat=c.createOscillator(),depth=c.createGain(),bend=c.createGain();beat.frequency.value=34;depth.gain.value=.045;bend.gain.value=70;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.1,t+.018);g.gain.setValueAtTime(.1,t+d-.05);g.gain.linearRampToValueAtTime(.0001,t+d);beat.connect(depth).connect(g.gain);beat.connect(bend);for(const f of[2760,2905]){const os=c.createOscillator();os.type='triangle';os.frequency.setValueAtTime(f*.94,t);os.frequency.linearRampToValueAtTime(f,t+.03);bend.connect(os.frequency);os.connect(g);os.start(t);os.stop(t+d)}g.connect(AU.out);beat.start(t);beat.stop(t+d);noise(d,{at,f:5200,v:.012})}
let stepAt=0;
const SFX={
charge:()=>{tone(110,.6,{to:660,v:.05,type:'triangle'});noise(.7,{f:900,v:.05,swell:1})},
power:()=>{play('boom',{v:.9,rate:.7});play('kick',{v:.6,rate:.8});tone(70,.7,{to:38,v:.2,type:'triangle'});play('ooh',{v:.35,at:.1})},
glass:()=>{play('glass',{v:.55});play('glass',{v:.25,rate:1.4,at:.07})},
step:p=>{const now=performance.now();if(now-stepAt<70)return;stepAt=now;play('body',{v:.05+.09*clamp(p||0,0,1),rate:1.5,vary:.3,f:900})},
bounce:p=>{const k=clamp(p||0,0,1);play('kick',{v:.08+.2*k,rate:.72,f:1400})},
kick:()=>{play('kick',{v:.42,rate:1.05,f:3200});tone(150,.07,{to:70,v:.06,type:'triangle'})},
shot:(k=.6)=>{play('kick',{v:.5+k*.35,rate:.92});play('boom',{v:.2+k*.5,rate:1.25});if(k>.55)play('swish',{v:.25,rate:.8,at:.03})},
head:()=>play('body',{v:.5,rate:1.15}),
slide:()=>{play('swish',{v:.4,rate:.6});noise(.28,{f:450,v:.05})},
net:()=>{play('swish',{v:.35,rate:.55});noise(.25,{f:2600,v:.035,at:.02})},
whistle:n=>{for(let i=0;i<(n||1);i++)pea(i*.34,i==(n||1)-1&&n>1?.62:.26)},
fanfare:()=>{[392,523,659,784].forEach((f,i)=>tone(f,.16,{at:i*.11,v:.05,type:'triangle'}));[523,659,784,1047].forEach(f=>tone(f,.9,{at:.5,v:.03,type:'triangle'}));play('roar',{v:.4,at:.2})},
goal:mine=>{SFX.net();if(mine===false)play('ooh',{v:.4,rate:.8,at:.1,vary:.03});else play('roar',{v:.85,at:.06,vary:.03})},
post:()=>{play('ring',{v:.7});play('body',{v:.5,rate:.8});play('ooh',{v:.55,at:.12,vary:.04})},
save:()=>{play('slap',{v:.55});play('body',{v:.45,rate:.8});play('ooh',{v:.45,at:.15,vary:.04})},
miss:()=>play('ooh',{v:.42,vary:.05}),
cut:()=>play('swish',{v:.4,rate:.7}),
ui:()=>play('tap',{v:.32,vary:.03})||tone(880,.04,{v:.025}),
tick:()=>play('tick',{v:.2})||tone(1480,.018,{v:.012,type:'triangle'}),
ok:()=>play('ok',{v:.3,vary:0})};
function sfx(k,a){try{SFX[k]&&SFX[k](a)}catch(e){}}
const FACES=new Map();
const face=(p,tk=HOME)=>gfx()?`<canvas class="cport face" width="48" height="52" data-n="${esc(p.n)}" data-c1="${p.leg?'#1b1b1b':tk.c1}" data-c2="${p.leg?'#ffd23f':tk.c2}"${p.pos=='ARQ'?' data-gk="1"':''} aria-hidden="true"></canvas>`:'';
function paintPortraits(){if(gfx()){if(!GFX3D.skin.ready)return;let fresh=3;for(const cv of document.querySelectorAll('canvas.cport:not([data-done])')){if(!cv.clientWidth)continue;const {n,c1,c2,gk}=cv.dataset,joy=!!cv.closest('.goal'),vs=cv.dataset.vs,key=[n,c1,c2,gk,joy,vs,cv.clientWidth].join();if(!FACES.has(key)){if(!fresh)continue;fresh--;const art=document.createElement('canvas');GFX.portrait({st:{n,num:null},t:0,i:0,gk:!!gk},{c1,c2,name:HOME.name},art,cv.clientWidth,cv.clientHeight,vs?{face:vs=='home'?.62:-.62,near:3.7,glare:true}:{joy});if(FACES.size>90)FACES.delete(FACES.keys().next().value);FACES.set(key,art)}const art=FACES.get(key);cv.width=art.width;cv.height=art.height;cv.getContext('2d').drawImage(art,0,0);cv.dataset.done=1}return}if(!SPR.ready)return;document.querySelectorAll('canvas.cport:not([data-done])').forEach(cv=>{const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);const p={st:{n:cv.dataset.n},t:0,i:0,vx:0,vy:0,ph:0,stun:0,kickT:0};drawSprite(x,24,50,PIX,p,{c1:cv.dataset.c1,c2:cv.dataset.c2},0,1,false,null);cv.dataset.done=1})}
const BALL_PX=["....XXXX....","..XXWWWWXX..",".XWKWWWWKWX.",".XKKWWWWKKX.","XWWWWKKWWWWX","XWWWKKKKWWWX","XWWWKKKKWWWX","XKWWWKKWWWKX",".XKWWWWWWKX.",".XWWWKKWWWX.","..XXWKKWXX..","....XXXX...."];
const BALL_IMG=(()=>{const c=document.createElement('canvas');c.width=c.height=12;const x=c.getContext('2d');BALL_PX.forEach((row,y)=>[...row].forEach((ch,i)=>{if(ch=='.')return;x.fillStyle=ch=='W'?'#fcfcfc':ch=='K'?'#202020':'#000';x.fillRect(i,y,1,1)}));return c})();

const SPR={img:{},tint:{},ready:false};

(()=>{const keys=Object.keys(LPC.layers);let loaded=0;keys.forEach(k=>{const im=new Image();im.onload=()=>{if(++loaded===keys.length)SPR.ready=true};im.src=LPC.layers[k];SPR.img[k]=im})})();
function hexRgb(h){h=h.replace('#','');if(h.length==3)h=h.split('').map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))}
function kitRamp(hex){const[r,g,b]=hexRgb(hex).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=d?d/(1-Math.abs(2*l-1)):0;if(d){h=mx==r?((g-b)/d)%6:mx==g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
const out=[];for(let i=0;i<6;i++){const t=i/5;const L=clamp(l*(.32+.95*t)+(t>.8?(1-l)*.35*(t-.8)/.2:0),.04,.97),S=Math.min(1,s*(1.05-.25*t));const c=(1-Math.abs(2*L-1))*S,x=c*(1-Math.abs((h/60)%2-1)),m=L-c/2;const[a,b2,c2]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];out.push([a+m,b2+m,c2+m].map(v=>Math.round(clamp(v,0,1)*255)))}return out}
function tinted(layer,ramp,stripe){const key=layer+'|'+JSON.stringify(ramp)+'|'+(stripe?JSON.stringify(stripe):'');if(SPR.tint[key])return SPR.tint[key];const im=SPR.img[layer];const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
if(ramp){const d=x.getImageData(0,0,c.width,c.height),a=d.data,lum=i=>.3*a[i]+.59*a[i+1]+.11*a[i+2];const cols=new Map();for(let i=0;i<a.length;i+=4)if(a[i+3]){const k=a[i]<<16|a[i+1]<<8|a[i+2];if(!cols.has(k))cols.set(k,lum(i))}
const order=[...cols.entries()].sort((p,q)=>p[1]-q[1]).map(e=>e[0]),rank=new Map(order.map((k,i)=>[k,i])),n=Math.max(1,order.length-1);
for(let i=0;i<a.length;i+=4)if(a[i+3]){const px=(i/4)%c.width,col=stripe&&Math.abs(px%64-32)<=2.5?stripe:ramp;const t=col[Math.min(col.length-1,Math.round(rank.get(a[i]<<16|a[i+1]<<8|a[i+2])*(col.length-1)/n))];a[i]=t[0];a[i+1]=t[1];a[i+2]=t[2]}x.putImageData(d,0,0)}
return SPR.tint[key]=c}
const palRamp=hexes=>hexes.map(hexRgb);
function lookOf(p){const seed=String(p.st.n||p.st.num||p.i)+(p.st.n?0:p.t);let h=2166136261;for(const ch of seed)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;const skins=Object.keys(LPC.palettes.skin),hairs=Object.keys(LPC.palettes.hair);
return{seed:h>>>3,skin:skins[h%skins.length],hair:LPC.hairStyles[(h>>>4)%LPC.hairStyles.length],hairColor:hairs[(h>>>9)%hairs.length]}}
const apartBy=(a,b)=>hyp(...[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)));
function kitColors(p,tk){if(p.ref)return{shirt:'#1c1c1c',shorts:'#1c1c1c',socks:'#1c1c1c',stripe:null};if(p.gk)return{shirt:tk.gk||(p.t?'#49d17d':'#ffd23f'),shorts:'#1b1b1b',socks:tk.gk||(p.t?'#49d17d':'#ffd23f'),stripe:null};
const plain=!tk.c2||tk.c2.toLowerCase()==tk.c1.toLowerCase();return{shirt:tk.c1,shorts:tk.sh||(plain?'#1b1b1b':tk.c2),socks:tk.c2||tk.c1,stripe:plain?null:tk.c2}}
function spriteFrame(p,sfx,sfy,mode){const row=Math.abs(sfx)>Math.abs(sfy)*.8?(sfx>0?3:1):(sfy<0?0:2);const A=LPC.anims;
if(p.stun>0)return[A.hurt,Math.min(5,3+((.6-p.stun)*8|0)),0];
if(mode=='cheer'){const t=performance.now()/160|0;return[A.emote,t%2?2:1,2]}
const mv=hyp(p.vx||0,p.vy||0);if(p.kickT>0)return[A.run,row==1||row==3?2:6,row];
if(mv>1.2){const ph=((p.ph||0)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);return[A.run,(ph/(Math.PI*2)*8|0)%8,row]}
return[A.idle,(performance.now()/600|0)%2,row]}
function drawSprite(ctx,X,Y,u,p,tk,sfx,sfy,sel,mode){if(!SPR.ready)return drawFigure(ctx,X,Y,u,p,tk,sfx,sfy,sel);
ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(X,Y,1.05*u,.42*u,0,0,7);ctx.fill();
if(sel){ctx.strokeStyle='#ffd23f';ctx.lineWidth=Math.max(1.5,u*.18);ctx.beginPath();ctx.ellipse(X,Y,1.55*u,.62*u,0,0,7);ctx.stroke()}
const look=p.look||(p.look=lookOf(p)),P=LPC.palettes,kit=p._spr&&p._sprKit===tk?null:kitColors(p,tk);let[an,fr,row]=spriteFrame(p,sfx,sfy,mode);
const A=p.stun>0||mode=='cheer'?null:p.act,LA=LPC.anims,side=Math.abs(sfx)>.3?Math.sign(sfx):0,lat=row==1||row==3;let rot=0,lift=0,pivY=Y,swoosh=0;
if(A){const ph=A.t/A.d;
if(A.k=='kick'){const w=A.w||.07;an=LA.run;if(A.t<w){fr=lat?0:4;rot=-side*.16}else{const f=clamp(1-(A.t-w)/.22,0,1);fr=lat?2:6;rot=side*.22*f;swoosh=f}}
else if(A.k=='throw'){an=LA.emote;fr=A.t<(A.w||.1)?1:2}
else if(A.k=='slide'){an=LA.run;fr=lat?2:6;const e=Math.min(1,ph*5)*clamp((1-ph)*3.5,0,1);rot=-(side||1)*1.2*e;lift=-.1*u*e}
else if(A.k=='head'){an=LA.idle;fr=0;lift=Math.sin(Math.PI*ph)*1.25*u;rot=side*.12*Math.sin(Math.PI*ph)}
else if(A.k=='dive'){an=LA.emote;fr=1;row=2;const sv=A.sv||[0,-1];const e=A.t<.12?A.t/.12:A.t<.62?1:clamp(1-(A.t-.62)/.25,0,1);rot=sv[0]*1.4*e;lift=(Math.sin(Math.PI*Math.min(1,A.t/.4))*.7+Math.max(0,-sv[1])*.9)*u*e;pivY=Y-1.6*u}}
else if(p.set=='throw'){an=LA.emote;fr=1}
const k=3.9*u/48,size=64*k,bob=mode=='cheer'?Math.abs(Math.sin(performance.now()/160))*.5*u:0,dx=Math.round(X-32*k),dy=Math.round(Y-62*k-bob);const sx=an[0]+fr*64,sy=(an[2]==1?0:row)*64;
const layers=p._spr&&p._sprKit===tk?null:[['body',palRamp(P.skin[look.skin])],['head',palRamp(P.skin[look.skin])],['socks',kitRamp(kit.socks)],['shoes',kitRamp('#202020')],['shorts',kitRamp(kit.shorts)],['shirt',kitRamp(kit.shirt),kit.stripe&&kitRamp(kit.stripe)],['eyes',null],['hair_'+look.hair,palRamp(P.hair[look.hairColor])]];
const sheets=p._spr&&p._sprKit===tk?p._spr:(p._sprKit=tk,p._spr=layers.map(([layer,ramp,stripe])=>tinted(layer,ramp,stripe)));const smooth=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.save();if(rot||lift){ctx.translate(X,pivY-lift);ctx.rotate(rot);ctx.translate(-X,-pivY)}sheets.forEach(sheet=>ctx.drawImage(sheet,sx,sy,64,64,dx,dy,size,size));ctx.restore();ctx.imageSmoothingEnabled=smooth;
if(swoosh>0&&side){ctx.strokeStyle=`rgba(255,255,255,${(.75*swoosh).toFixed(2)})`;ctx.lineWidth=Math.max(1.5,u*.22);ctx.setLineDash([u*.35,u*.25]);ctx.beginPath();if(side>0)ctx.arc(X,Y-1*u,1.3*u,-.2,1.15);else ctx.arc(X,Y-1*u,1.3*u,Math.PI-1.15,Math.PI+.2);ctx.stroke();ctx.setLineDash([])}
if(p.stun>0){const hx=X,hy=Y-3.6*u;ctx.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=performance.now()/180+i*2.1;ctx.beginPath();ctx.arc(hx+Math.cos(a)*.7*u,hy+Math.sin(a)*.2*u,.13*u,0,7);ctx.fill()}}}
function drawFigure(ctx,X,Y,u,p,tk,sfx,sfy,sel){const gk=p.gk;const c1=gk?(tk.gk||(p.t?'#49d17d':'#ffd23f')):tk.c1,c2=gk?'#1b1b1b':tk.c2;const shorts=gk?'#1b1b1b':(tk.sh||'#1b1b1b');
const ph=p.ph||0,mv=clamp(hyp(p.vx||0,p.vy||0)/8,0,1),sw=Math.sin(ph)*mv,lean=clamp(sfx,-1,1)*.18*mv;const back=sfy<-.35;
ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(X,Y,1.05*u,.42*u,0,0,7);ctx.fill();
if(sel){ctx.strokeStyle='#ffd23f';ctx.lineWidth=Math.max(1.5,u*.18);ctx.beginPath();ctx.ellipse(X,Y,1.55*u,.62*u,0,0,7);ctx.stroke()}
const hip=Y-1.55*u,sh=Y-2.95*u;ctx.lineCap='round';
[[-1,sw],[1,-sw]].forEach(([k,a])=>{const fx=X+k*.28*u+a*.55*u*(sfx>=0?1:-1)*Math.max(.35,Math.abs(sfx)),fy=Y-Math.abs(a)*.18*u;ctx.strokeStyle='#d9a77f';ctx.lineWidth=.42*u;ctx.beginPath();ctx.moveTo(X+k*.25*u,hip);ctx.lineTo(fx,fy-.55*u);ctx.stroke();ctx.strokeStyle=c2;ctx.lineWidth=.46*u;ctx.beginPath();ctx.moveTo(fx,fy-.6*u);ctx.lineTo(fx,fy-.15*u);ctx.stroke();ctx.strokeStyle='#151515';ctx.lineWidth=.5*u;ctx.beginPath();ctx.moveTo(fx-.1*u,fy-.08*u);ctx.lineTo(fx+.22*u*(sfx>=0?1:-1),fy-.08*u);ctx.stroke()});
ctx.fillStyle=shorts;ctx.beginPath();ctx.roundRect(X-.58*u+lean*u,hip-.5*u,1.16*u,.62*u,.12*u);ctx.fill();
[[-1,-sw],[1,sw]].forEach(([k,a])=>{ctx.strokeStyle=c1;ctx.lineWidth=.36*u;ctx.beginPath();ctx.moveTo(X+k*.62*u+lean*u,sh+.15*u);ctx.lineTo(X+k*.72*u+a*.35*u+lean*u,sh+1.05*u);ctx.stroke();ctx.strokeStyle='#d9a77f';ctx.lineWidth=.3*u;ctx.beginPath();ctx.moveTo(X+k*.72*u+a*.35*u+lean*u,sh+1.0*u);ctx.lineTo(X+k*.74*u+a*.45*u+lean*u,sh+1.3*u);ctx.stroke()});
ctx.fillStyle=c1;ctx.beginPath();ctx.roundRect(X-.66*u+lean*u,sh,1.32*u,1.5*u,.3*u);ctx.fill();
ctx.save();ctx.beginPath();ctx.roundRect(X-.66*u+lean*u,sh,1.32*u,1.5*u,.3*u);ctx.clip();ctx.fillStyle=c2;ctx.fillRect(X-.16*u+lean*u,sh,.32*u,1.5*u);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(X+.25*u+lean*u,sh,.5*u,1.5*u);ctx.restore();
if(back&&u>5){ctx.fillStyle=gk?'#fff':(c2=='#ffffff'||c2=='#f4efe2'?'#111':'#fff');ctx.font=`700 ${(.75*u).toFixed(1)}px Fredoka,sans-serif`;ctx.textAlign='center';ctx.fillText(p.st.num,X+lean*u,sh+1.05*u)}
const hx=X+lean*u*1.4,hy=sh-.48*u;ctx.fillStyle='#e2b48c';ctx.beginPath();ctx.arc(hx,hy,.5*u,0,7);ctx.fill();
ctx.fillStyle=['#2a1d14','#4a3020','#111111','#c9a25a','#6b3b1f'][p.i%5];ctx.beginPath();if(back)ctx.arc(hx,hy,.52*u,0,7);else ctx.arc(hx,hy-.06*u,.52*u,Math.PI*1.05,Math.PI*1.95+.0);ctx.fill();
if(!back&&u>6){ctx.fillStyle='#2a1d14';const ex=sfx*.18*u;ctx.fillRect(hx-.2*u+ex,hy-.02*u,.1*u,.12*u);ctx.fillRect(hx+.1*u+ex,hy-.02*u,.1*u,.12*u)}
ctx.lineCap='butt';
if(p.stun>0){ctx.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=performance.now()/180+i*2.1;ctx.beginPath();ctx.arc(hx+Math.cos(a)*.7*u,hy-.75*u+Math.sin(a)*.2*u,.13*u,0,7);ctx.fill()}}}

class Match{
get still(){return !!(this.deciding||this.guard)}
constructor(cv,o){this.cv=cv;this.ctx=cv.getContext('2d');this.o=o;this.demo=!!o.demo;this.st=o.st;this.grass=o.grass;this.crowd=o.crowd;this.T=[o.home,o.away];const taken=[o.home.c1,o.away.c1];this.T.forEach((team,t)=>{const all=t?['#49d17d','#35c3e8','#ff7a1a']:['#ffd23f','#ff7a1a','#35c3e8'];team.gk=all.find(c=>taken.every(v=>apartBy(v,c)>150))||all[0];taken.push(team.gk)});this.score=o.score?o.score.slice():[0,0];this.goals=[];this.time=0;this.len=o.len||120;this.parts=[];this.pause=1.1;this.over=false;this.cele=0;this.shake=0;this.hint=o.hint?5:0;
this.ball={x:50,y:32,z:0,vx:0,vy:0,vz:0,owner:null,last:0,lock:null,lockT:0,skip:null,target:null,shot:false,spin:0,inGoal:-1};
this.fs=[FM(this.T[0].fm),FM(this.T[1].fm)];this.ps=[];for(let t=0;t<2;t++)this.fs[t].slots.forEach((s,i)=>{const st=this.T[t].pl[i];if(!st)return;this.ps.push({t,i,r:this.fs[t].pos[i],gk:i==0,sx:t?W-s[0]:s[0],sy:t?H-s[1]:s[1],x:0,y:0,vx:0,vy:0,fx:t?-1:1,fy:0,cool:0,stun:0,think:0,hold:0,dash:0,ph:Math.random()*6,st})});
this.ment=[0,0];this.energy=[1,1];this.ctrl=null;this.swT=0;this.aimQ=null;this.aimT=0;this.inp={x:0,y:0,down:false,held:0,charge:0,charging:false,press:0,release:.07};this.cam={cx:50,cy:32};this.off=null;this.bakeKey='';
const p=this.st.press*this.crowd;this.boost=1+p*.06;this.err=p*.13+(o.away.err||0);this.slow=o.away.slow||1;this.rs=o.away.str||1;this.key=o.scheme=='jug';this.way=this.key?wayOf(o.away.name):PLAIN;if(!this.key&&!o.demo){const kind=o.away.lvl==null?0:clamp(1-o.away.lvl/5,0,1);this.rs*=1-kind*.09;this.slow*=1+kind*.4;this.err+=kind*.07}
this.kickoff(o.kick||0);if(o.setup)o.setup(this);if(this.key)this.initPlays()}
moveRef(dt){if(this.drill){this.ref=null;return}const b=this.ball,r=this.ref||(this.ref={ref:true,i:99,t:2,st:{n:'Árbitro'},x:50,y:46,vx:0,vy:0,fx:0,fy:-1,ph:0,stun:0,kickT:0});const tx=clamp(b.x+(b.y<20?17:7),10,86),ty=Math.max(2,b.y-24);let dx=tx-r.x,dy=ty-r.y;this.ps.forEach(p=>{const ax=r.x-p.x,ay=r.y-p.y,l=hyp(ax,ay)||1;if(l<8){dx+=ax/l*(8-l)*2.4;dy+=ay/l*(8-l)*2.4}});const d=hyp(dx,dy),sp=d<1.5||this.hero?0:Math.min(11,d*1.4);r.vx=lerp(r.vx,d?dx/d*sp:0,clamp(dt*4,0,1));r.vy=lerp(r.vy,d?dy/d*sp:0,clamp(dt*4,0,1));r.x+=r.vx*dt;r.y+=r.vy*dt;const s=hyp(r.vx,r.vy);r.ph+=s*dt*.95;const fx=b.x-r.x,fy=b.y-r.y,fl=hyp(fx,fy)||1;r.fx=fx/fl;r.fy=fy/fl}
header(p){const b=this.ball;
if(b.nod===p){const out=Math.sign(p.y-32)||1;b.nod=null;b.safe=0;this.kick(p,-14-Math.random()*5,out*(5+Math.random()*7),5,false,true);b.target=null;p.act={k:'head',t:0,d:.42};p.hc=this.time+.6;this.say(`La ganó de arriba ${lastN(p.st.n)}`);if(!this.demo)sfx('head');return true}
const gx=p.t?0:W,dir=p.t?-1:1;const dg=hyp(gx-p.x,32-p.y),att=dg<17&&Math.abs(p.y-32)<12,tgt=b.target===p;let vx,vy,vz,shot=false;
if(att&&this.key&&!this.demo&&this.mode=='fast'){p.hc=this.time+.5;return false}
if(att&&p.t==0&&this.key&&!this.demo&&this.mode=='atk'&&b.last==0){this.decideHead(p);return true}
if(att&&(b.last===p.t||Math.random()<.45)){const aim=32+(Math.random()-.5)*6.4;const a=Math.atan2(aim-p.y,gx-p.x)+(Math.random()-.5)*2*(.1+(1-p.st.sho/100)*.2+(p.t==1?this.err*.4:0));const v=19+p.st.sho*.09;vx=Math.cos(a)*v;vy=Math.sin(a)*v;vz=-2+Math.random()*3;shot=true;this.curl=0}
else if(b.last!==p.t&&!tgt&&b.vz<0&&Math.random()<(this.key&&p.t?.16:.4)){const a=(p.t?Math.PI:0)+(Math.random()-.5)*1.2;const v=14+Math.random()*6;vx=Math.cos(a)*v;vy=Math.sin(a)*v;vz=4+Math.random()*2}
else{p.hc=this.time+.5;return false}
this.kick(p,vx,vy,vz,shot,true);b.header=shot;b.target=null;p.act={k:'head',t:0,d:.42};p.hc=this.time+.6;if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('head');return true}
airSpot(p){const b=this.ball;if(b.z<.6&&b.vz<=0)return null;const gx=p.t?0:W;const h=hyp(gx-p.x,32-p.y)<19?1.8:.8,disc=b.vz*b.vz+2*GRAV*(b.z-h);if(disc<0)return null;const t=(b.vz+Math.sqrt(disc))/GRAV;if(t<=0)return null;return{x:clamp(b.x+b.vx*t,2,W-2),y:clamp(b.y+b.vy*t,2,H-2)}}
cross(p,q){const back=q.t?1.5:-1.5;const lx=q.x+q.vx*.4+back,ly=q.y+q.vy*.4;const D=hyp(lx-p.x,ly-p.y)||1;const v=clamp(D*1.05+8,16,30),T=D/v;const vz=(1.8+.5*GRAV*T*T)/T;const a=Math.atan2(ly-p.y,lx-p.x)+(Math.random()-.5)*2*((1-p.st.pas/100)*.09+(p.t==1?this.err*.5:0));this.kick(p,Math.cos(a)*v,Math.sin(a)*v,vz,false,false,'cross');this.ball.target=q}
boxMate(p){const gx=p.t?0:W;const opp=this.team(1-p.t);const free=q=>Math.min(...opp.map(o=>hyp(o.x-q.x,o.y-q.y)));const box=this.team(p.t).filter(q=>!q.gk&&q!==p&&Math.abs(gx-q.x)<20&&Math.abs(q.y-32)<14);box.sort((a,c)=>free(c)-free(a));return box[0]||null}
through(p,dir){const q=this.bestPass(p,dir)||this.bestPass(p,null);if(!q)return false;const g=p.t?-1:1;const rl=hyp(q.vx,q.vy);let fx=rl>3?q.vx/rl*.5+g*.5:g,fy=rl>3?q.vy/rl*.5:0;const fl=hyp(fx,fy)||1;const tx=clamp(q.x+fx/fl*7,2,W-2),ty=clamp(q.y+fy/fl*7,3,H-3);const D=hyp(tx-p.x,ty-p.y);const v=clamp(D*1.15+12,20,40);const a=Math.atan2(ty-p.y,tx-p.x)+(Math.random()-.5)*2*(1-p.st.pas/100)*.07;this.kick(p,Math.cos(a)*v,Math.sin(a)*v,0,false,false,'drive');this.ball.target=q;return true}
smartPass(c,dir){const kp=this.kickPlan(c);if(kp.mode=='cross'&&(!dir||dir.x*(c.t?-1:1)>-.3)){const q=this.boxMate(c)||this.bestPass(c,dir);if(q){this.cross(c,q);return}}const q=this.bestPass(c,dir)||this.bestPass(c,null)||(c.set?this.nearest(this.team(c.t).filter(x=>x!==c&&!x.gk),c.x,c.y)[0]:null);if(q)this.pass(c,q)}
slide(p,dx,dy){const l=hyp(dx,dy)||1;p.act={k:'slide',t:0,d:.62,mv:1,dx:dx/l,dy:dy/l};p.cool=1.1;p.dash=0;this.puff(p.x,p.y,3);if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('slide')}
lob(p,q,pw){const lx=q.x+q.vx*.6,ly=q.y+q.vy*.6;const D=hyp(lx-p.x,ly-p.y);const vz=6+pw*6,T=2*vz/30;const vh=clamp(D/T*.9,12,46);const a=Math.atan2(ly-p.y,lx-p.x)+(Math.random()-.5)*2*(1-p.st.pas/100)*.1;this.kick(p,Math.cos(a)*vh,Math.sin(a)*vh,vz,false,false,'lob');this.ball.target=q}
kickPlan(c){const I=this.inp;const l=hyp(I.x,I.y);const raw=l>.25?{x:I.x/l,y:I.y/l}:null;const gx=W+1;const back=raw&&raw.x<-.35;
if(c.set=='corner'||(c.x>80&&Math.abs(c.y-32)>12&&!back&&!c.set))return{mode:'cross',shot:false,dir:{x:.3,y:c.y<32?1:-1}};if(c.set)return{mode:'long',shot:false,dir:raw||{x:1,y:0}};
if(c.x>=45&&!back){const side=raw&&Math.abs(raw.y)>.3?Math.sign(raw.y):(c.y<32?1:-1);const aim=32+side*3.4;const d=hyp(gx-c.x,aim-c.y)||1;return{mode:'shot',shot:true,aim,dir:{x:(gx-c.x)/d,y:(aim-c.y)/d}}}
let fw=raw&&!back?raw:{x:1,y:raw?raw.y*.5:0};const fl=hyp(fw.x,fw.y)||1;fw={x:fw.x/fl,y:fw.y/fl};
if(c.x<40&&!back)return{mode:'clear',shot:false,dir:fw};return{mode:'long',shot:false,dir:raw||fw}}
kickoff(t){const b=this.ball;if(!this.demo&&this.o.home)sfx('whistle',1);this.ps.forEach(p=>{p.act=null;p.wind=null;p.set=null;p.x=p.sx;p.y=p.sy;p.vx=p.vy=0;p.stun=0;p.dash=0;if(!p.gk&&((p.t==0&&p.x>48)||(p.t==1&&p.x<52)))p.x=p.t?53:47;if(!p.gk&&p.t!=t&&hyp(p.x-50,p.y-32)<10.5){const a=Math.atan2(p.y-32,p.x-50);p.x=50+Math.cos(a)*10.5;p.y=32+Math.sin(a)*10.5}});const f=this.ps.find(p=>p.t==t&&p.r=='DEL')||this.ps.find(p=>p.t==t&&!p.gk);f.x=t?51.5:48.5;f.y=32;f.fx=t?-1:1;f.fy=0;Object.assign(b,{x:50,y:32,z:0,vx:0,vy:0,vz:0,owner:f,last:t,lock:null,skip:null,target:null,shot:false,gone:null,inGoal:-1});this.pause=1.1;this.ctrl=null;this.cut=true;this.view=null;this.hero=null;this.parts=[]}
team(t){return this.ps.filter(p=>p.t==t&&!p.out)}
nearest(list,x,y){let m=null,d=1e9;list.forEach(p=>{const k=hyp(p.x-x,p.y-y);if(k<d){d=k;m=p}});return[m,d]}
spd(p){return(10+p.st.spd*.08)*(p.t==0?this.boost:this.rs)*(.84+.16*this.energy[p.t])}
bestPass(p,dir){const dx=p.t?-1:1;let best=null,bs=-1e9;const opp=this.team(1-p.t);const dl=dir?hyp(dir.x,dir.y):0;
const maxD=p.set=='throw'?24:55;this.team(p.t).forEach(q=>{if(q===p)return;const d=hyp(q.x-p.x,q.y-p.y);if(d<4||d>maxD)return;const ux=(q.x-p.x)/d,uy=(q.y-p.y)/d;let dot=dl>.25?(ux*dir.x+uy*dir.y)/dl:0;if(dl>.25&&dot<.35)return;
let open=1e9;opp.forEach(o=>{open=Math.min(open,hyp(o.x-q.x,o.y-q.y))});let lane=0;if(d<26)opp.forEach(o=>{const px=o.x-p.x,py=o.y-p.y,pr=clamp(px*ux+py*uy,0,d);if(hyp(px-ux*pr,py-uy*pr)<3.3)lane++});
let sc=(q.x-p.x)*dx*.45+Math.min(open,9)*2.2-(open<3?14:0)-d*.1-lane*16-(q.gk?25:0)+dot*45;if(sc>bs){bs=sc;best=q}});return !dir&&bs<-6?null:best}
kick(p,vx,vy,vz,shot,now,as){if(p.gk&&p.t==0&&this.key&&!this.demo&&!shot)this.ball.sure=1.8;const b=this.ball,v=hyp(vx,vy),how=as||(shot?'shot':v<27?'tap':'pass'),power=clamp((v-30)/36,0,1);if(!now&&b.owner===p&&!p.gk){if(!p.wind){const w=p.set=='throw'?.12:WIND[how]+(shot?power*.07:0)+(p.room>4&&hyp(p.vx,p.vy)>8&&!(this.key&&!p.t&&this.mode=='atk')?.07:0);p.wind={a:[vx,vy,vz,shot],t:w,how};p.act={k:p.set=='throw'?'throw':'kick',t:0,d:w+.22,w,shot,how,power}}return}if(!this.demo&&!(this.key&&this.mode=='fast'&&!shot)){if(shot)sfx('shot',power);else sfx('kick');if(p===this.ctrl&&this.o.assist&&S.opt.vib&&navigator.vibrate)navigator.vibrate(shot?22:10)}if(!p.act)p.act={k:'kick',t:.06,d:.26,w:.06,shot,how,power};p.set=null;b.header=false;b.bend=shot&&this.curl?{x0:b.x,amt:this.curl}:null;this.curl=0;b.owner=null;b.vx=vx;b.vy=vy;b.vz=vz;b.z=Math.max(b.z,.05);b.last=p.t;b.lock=p;b.lockT=.25;b.skip=null;b.shot=shot;b.strike=null;b.wood=null;b.grav=0;this.save=null;p.hold=0;p.kickT=.25}
meetSpot(p,q){
  const far=hyp(q.x-p.x,q.y-p.y),t=clamp(far/Math.max(1,clamp(far*1.25+17,22,44)*.8)+.15,.3,1.4)*.62,sp=hyp(q.vx,q.vy)||1,go=Math.min(sp*t,6);
  let x=q.x+q.vx/sp*go,y=q.y+q.vy/sp*go;const d=hyp(x-p.x,y-p.y);
  if(d<7){const e=far||1,ux=(q.x-p.x)/e,uy=(q.y-p.y)/e;x=p.x+ux*Math.max(7,far);y=p.y+uy*Math.max(7,far)}
  const feet={x:clamp(x,3,W-3),y:clamp(y,3,H-3)};
  return this.key&&!this.demo&&!q.t&&!p.set&&!this.crosses(p,q)?this.intoSpace(p,q,feet):feet;
}
intoSpace(p,q,feet){
  const gx=W-q.x,gy=32-q.y,l=hyp(gx,gy*.6)||1,pace=this.spd(q)*1.05;let best=feet,score=-this.riskTo(p,feet)*1.4;
  for(const lead of[3,5,7,9]){
    const to={x:clamp(q.x+gx/l*lead,3,W-7),y:clamp(q.y+gy*.6/l*lead,3,H-3)},d=hyp(to.x-p.x,to.y-p.y);
    if(d<7||d>27||q.x<p.x-6&&lead>3||lead>pace*(d/(clamp(d*1.25+17,22,44)*.8)+.2))continue;
    if(this.nearest(this.team(1),to.x,to.y)[1]<lead+2)continue;
    const risk=this.riskTo(p,to);if(risk>.3)continue;
    const worth=lead*.07-risk*1.4;if(worth>score){score=worth;best=to}
  }
  return best;
}
raiders(){
  const b=this.ball,o=b.owner,spots=new Map();
  if(!this.key||this.mode!='def'||!this.way.wing||!(o?o.t&&!o.gk&&o.x<38&&Math.abs(o.y-32)>11:this.served&&b.target&&b.target.t))return spots;
  const side=Math.sign(b.y-32)||1,far=q=>hyp(q.x-11,q.y-32),line=o?o.x-7:0;
  this.team(1).filter(q=>!q.gk&&q!==o&&q!==b.target).sort((a,c)=>far(a)-far(c)).slice(0,2).sort((a,c)=>(c.y-a.y)*side)
    .forEach((q,k)=>spots.set(q,{x:Math.max(k?13:9,line),y:32+side*(k?-4:3)}));
  return spots;
}
ballIn(t){const b=this.ball,k=b.z>.45||b.vz>3?.105:-Math.log(lerp(.32,.55,this.grass)),f=(1-Math.exp(-k*t))/k;return{x:clamp(b.x+b.vx*f,2,W-2),y:clamp(b.y+b.vy*f,2,H-2)}}
waits(p){
  const b=this.ball,from=p.meetFrom,to=p.meet;if(!this.key||this.demo||p.t||p.gk||b.owner||b.shot||b.target!==p||!(p.meetT>0)||!from||!to)return false;
  const all=hyp(to.x-from.x,to.y-from.y),left=hyp(to.x-b.x,to.y-b.y);
  return left>Math.max(1.4,all*.2)&&(b.x-from.x)*(to.x-from.x)+(b.y-from.y)*(to.y-from.y)<all*all*.92&&this.nearest(this.team(1),b.x,b.y)[1]>2.6;
}
chase(p){
  if(!p.line&&this.waits(p))return p.meet;
  const high=this.airSpot(p);if(high)return high;
  const v=this.spd(p);let at=null;
  const line=this.ball.target===p&&p.meetT>0&&p.line,most=line?hyp(line.x1-line.x0,line.y1-line.y0)*.93:0;
  for(let t=.05;t<1.7;t+=.07){at=this.ballIn(t);if(line&&hyp(at.x-line.x0,at.y-line.y0)<most&&this.nearest(this.team(1),at.x,at.y)[1]>1.2)continue;if(hyp(at.x-p.x,at.y-p.y)<v*t+.5)return line?{x:at.x,y:at.y,t}:at}
  return at;
}
paceFor(q,to,far){const slow=-Math.log(lerp(.32,.55,this.grass)),run=hyp(to.x-q.x,to.y-q.y)/(this.spd(q)*.85)+.12;return Math.max(18,slow*far/(1-Math.exp(-slow*run)))}
pass(p,q){const to=this.meetSpot(p,q),lx=to.x,ly=to.y;const D=hyp(lx-p.x,ly-p.y);let a=Math.atan2(ly-p.y,lx-p.x);if(!this.ball.owner||p.gk)a+=(Math.random()-.5)*2*(1-p.st.pas/100)*.08;
const thr=p.set=='throw',loft=D>26||thr;const v=thr?clamp(D*1.1+6,10,22):loft?clamp(D*.95+9,20,38):Math.min(clamp(D*1.25+17,22,44),this.key&&!p.t&&!this.demo?this.paceFor(q,to,D):99);const vz=loft?GRAV*(D/v)*.5*(thr?.7:.92):0;this.kick(p,Math.cos(a)*v,Math.sin(a)*v,vz,false,false,loft?'drive':v<27?'tap':'pass');this.ball.target=q;q.fresh=this.key;if(p.wind)p.wind.to=to;q.meet=to;q.meetFrom=q.line=null;q.meetT=1.2}
shotPlan(p,pow){return p.t==0&&!this.demo?{v:STRIKE.slow+pow*(STRIKE.fast-STRIKE.slow),vz:.9+pow*5.6+Math.max(0,pow-STRIKE.wild)*42}:{v:30+pow*36,vz:1.5+pow*5.5+(pow>.9?(pow-.9)*30:0)}}
shoot(p,aimY,pow){const gx=p.t?-1:W+1,mine=p.t==0&&!this.demo;this.curl=mine?this.bendOf(p,aimY,pow):0;let a=Math.atan2(aimY-p.y,gx-p.x);const e=mine?this.aimError(p,pow):.11+(1-p.st.sho/100)*.16+Math.max(0,hyp(gx-p.x,32-p.y)-12)*.005+(pow>.88?(pow-.88)*.8:0)+(p.t==1?this.err*.4:0);a+=(Math.random()-.5)*2*e*(this.key&&p.t==1&&this.mode=='def'?.45:1);const {v,vz}=this.shotPlan(p,pow);this.kick(p,Math.cos(a)*v,Math.sin(a)*v,vz+Math.random()*(mine?.4+pow*.9:1),true);this.ball.target=null;this.shotPow=mine?pow:null;this.shotFar=hyp(gx-p.x,32-p.y);this.shake=pow>.7&&!RM?.08+pow*.14:0}
bendOf(p,y,pow){const far=W-p.x,side=Math.sign(y-32),wide=clamp((Math.abs(y-32)-1)/2,0,1),soft=clamp((.8-pow)/.25,0,1)*clamp((pow-.2)/.15,0,1);return side*wide*soft*clamp((far-8)*.18,0,2.4)}
bendAt(x){const b=this.ball;if(!b.bend||!b.shot||b.owner)return 0;const u=(x-b.bend.x0)/(W-b.bend.x0);return u>0&&u<1?b.bend.amt*4*u*(1-u):0}
lineSpot(){const b=this.ball;return b.y+b.vy*Math.max(0,W-b.x)/Math.max(b.vx,1)}
margin(p){
const seen=this.flight(p.x+(p.t?-1.1:1.1)),{head,bend}=this.ball.strike;if(!seen)return 9;
const h=tall(seen.z),far=hyp(seen.y-p.y,Math.max(0,h-3.2)*1.2,Math.max(0,1-h)*.6),ready=GLOVES.ready+Math.abs(bend||0)*GLOVES.read+(head?.04:0);
return Math.min(GLOVES.most+(p.t&&this.key?Math.min(6,this.o.away.lvl||0)*GLOVES.rank:0),GLOVES.arms+(p.t&&this.key?Math.min(6,this.o.away.lvl||0)*GLOVES.rank:0)+Math.max(0,seen.t-ready)*(GLOVES.pace+p.st.def*GLOVES.skill))-far-(this.ball.strike.power?FURY.beat:0);
}
saveChance(p){const b=this.ball,sp=hyp(b.vx,b.vy);
if(p.t==0||this.demo)return clamp(.8+(p.st.def-70)/220-(sp-34)/70-(Math.abs(b.y-32)>4.3?.22:0)-(b.z>1.6?.12:0)-(b.header?.3:0)-(this.demo?0:.05),.15,.93);
if(b.strike)return this.margin(p)>0?1:0;
const corner=clamp((Math.abs(this.lineSpot()-32)-1)/2.5,0,1),pace=clamp((sp-26)/36,0,1);
return clamp(.97+(p.st.def-55)/260-corner*.36-pace*(.2+corner*.3)+(b.header?-.25:clamp((this.shotFar-20)*.016,0,.22))-(b.z>1.6?.08:0),.1,.95)}
saveSay(p,held){if(p.t==0)return this.save&&'miss'in this.save?'¡Qué atajada!':held?'La tiene nuestro arquero':'¡La sacó!';const b=this.ball,sp=hyp(b.vx,b.vy);if(b.strike)return b.strike.pow<.2&&!b.strike.head?held?'Muy despacio, la atajó':'Muy despacio, la sacó':held&&Math.abs(b.strike.y-b.strike.gk)<1.5?['Adonde estaba el arquero','A las manos','Muy cerca del arquero'][this.goals.length%3]:held?'La atajó el arquero':'¡La sacó el arquero!';if(this.shotPow==null||b.header)return'Atajó el arquero';if(Math.abs(this.lineSpot()-32)<1.6)return'Al medio, la atajó';if(sp<37)return'Muy despacio, la atajó';return held?'La atajó el arquero':'¡La sacó el arquero!'}
tackle(p,o,bonus){p.cool=.7;p.act={k:'kick',t:.04,d:.26,w:.04};if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('kick');const human=o===this.ctrl&&!this.demo;let ch=.22+(p.st.def-o.st.spd)/300+bonus-(human?.1:0)+(p.t==0?this.st.press*this.crowd*.05:0);if(!o.wind&&Math.random()<ch){const b=this.ball;b.owner=p;b.last=p.t;b.target=null;o.stun=.6;p.hold=0;return true}p.stun=.25;return false}
rejoice(t){
  const b=this.ball,mine=this.team(t).filter(p=>!p.gk&&!p.out);if(!mine.length)return;
  const hero=this.hero=mine.includes(b.lock)?b.lock:this.nearest(mine,b.x,b.y)[0],out=hero.x>50?1:-1,down=1;
  this.wiped=false;
  mine.filter(p=>p!==hero).forEach(p=>p.arm=0);[-1,1].forEach(side=>{const mate=mine.filter(p=>p!==hero&&!p.arm).sort((p,q)=>hyp(p.x-hero.x-side*6,p.y-hero.y)-hyp(q.x-hero.x-side*6,q.y-hero.y))[0];if(mate)mate.arm=side});
  const y=clamp(hero.y+down*5.5,7,57),mouth=Math.abs(y-32)<15;this.scene={x:mouth?clamp(hero.x+out*4,15,85):clamp(hero.x+out*4,7,93),y};
  mine.filter(p=>p!==hero).sort((p,q)=>p.x-q.x).forEach((p,i,all)=>{const k=all.length>1?i/(all.length-1):.5;p.haste=clamp(hyp(p.x-this.scene.x,p.y-this.scene.y)/2,9.5,22);p.hug=-Math.PI*(1-(Math.abs(k-.5)<.14?.24:k))});
}
revel(dt){
  const {hero,scene:to}=this;if(this.demo||!hero||!to)return;
  const go=(p,x,y,top,stop)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy),v=d<stop?0:Math.min(top,d*3+1.5),k=clamp(dt*5,0,1);p.vx=lerp(p.vx,dx/(d||1)*v,k);p.vy=lerp(p.vy,dy/(d||1)*v,k);if(v>.6){p.fx=p.vx/(hyp(p.vx,p.vy)||1);p.fy=p.vy/(hyp(p.vx,p.vy)||1)}return d<stop};
  this.ps.forEach(p=>{
    if(p.out||p.act||p.wind)return;
    if(p.t!==this.celeTeam){if(!p.gk&&this.party>.9)go(p,p.t?62:38,p.y,1.7,2);return}
    if(p.gk||this.party<.45)return;
    if(p===hero){if(go(p,to.x,to.y,12,.7)){p.fx=0;p.fy=1}return}
    if(this.party<.6)return;
    if(p.arm){const far=(p.x-hero.x)*p.arm<1.7;if(go(p,hero.x+p.arm*(far?5:3.1),hero.y-.35,p.haste,.25)){p.fx=0;p.fy=1}return}
    const side=Math.cos(p.hug)<0?-1:1,front=p.y>hero.y-.3&&Math.abs(p.x-hero.x)<9&&(p.x-hero.x)*side<3.4;
    const x=clamp(hero.x+side*5.8,2,98),y=clamp(front?p.y:to.y-.4,2,62);
    this.team(p.t).forEach(q=>{const dx=p.x-q.x,d=hyp(dx,p.y-q.y);if(q!==p&&!q.gk&&!q.out&&d<2.7)p.x+=(dx<0?-1:1)*(2.7-d)*Math.min(1,dt*8)});
    if(go(p,x,y,p.haste,.15)){p.fx=to.x-p.x;p.fy=to.y-p.y+.6;const l=hyp(p.fx,p.fy)||1;p.fx/=l;p.fy/=l}
  });
}
endParty(){if(this.cele<=.35||this.party<.8)return false;this.cele=.35;return true}
goalScored(t){this.score[t]++;this.goals.push({t,time:this.time,head:!!this.ball.header,p:this.ball.lock});if(!this.demo)sfx('goal',t==0);this.celeTeam=t;this.party=0;this.prevOwn=null;this.cele=this.demo?2.4:t?2.6:this.score[0]==1||this.score[0]==this.score[1]+1?4.8:3.6;this.rejoice(t);this.shake=RM?0:.4;const tk=this.T[t];const b=BOUNDS[this.st.id];for(let i=0;i<300;i++){let x,y;do{x=lerp(b[0],b[2],Math.random());y=lerp(b[1],b[3],Math.random())}while(x>-3&&x<103&&y>-3&&y<67);this.parts.push({x,y,vx:(Math.random()-.5)*4,vy:-Math.random()*3,c:[tk.c1,tk.c2,'#ffffff'][i%3],life:2.2+Math.random(),s:.7})}this.tellT=0;this.o.onTell&&this.o.onTell('');this.o.onGoal&&this.o.onGoal(this,t,this.ball.lock)}
switchTo(n){if(n&&n!==this.ctrl){this.ctrl=n;this.swT=1.9}}
human(dt){const b=this.ball,I=this.inp,home=this.team(0).filter(p=>!p.gk);
if(b.owner&&b.owner.t==0&&!b.owner.gk)this.switchTo(b.owner);
else if(!b.owner&&b.target&&b.target.t==0&&!b.target.gk)this.switchTo(b.target);
else{this.swT-=dt;const fly=b.z>0?(b.vz+Math.sqrt(b.vz*b.vz+2*GRAV*b.z))/GRAV:.3;const rt=!b.owner&&b.target&&b.target.t===1?b.target:null;const px=b.owner?b.owner.x:rt?rt.x:clamp(b.x+b.vx*fly,0,W),py=b.owner?b.owner.y:rt?rt.y:clamp(b.y+b.vy*fly,0,H);const[n,nd]=this.nearest(home,px,py);const cd=this.ctrl?hyp(this.ctrl.x-px,this.ctrl.y-py):1e9;if(!b.owner&&b.target&&b.target.t===0&&!b.target.gk){if(b.target!==this.ctrl)this.switchTo(b.target)}else if(!this.ctrl||this.ctrl.gk||(this.swT<=0&&n!==this.ctrl&&(b.z>1&&!b.owner?cd>13&&nd<cd*.45:cd>9&&nd<cd*.55)))this.switchTo(n)}
const c=this.ctrl;if(!c)return;
this.idle=hyp(I.x,I.y)<.15?(this.idle||0)+dt:0;this.av=null;
if(this.o.assist&&this.idle>.3&&b.owner!==c&&!(b.owner&&b.owner.t==0)){const o=b.owner;const tx=o?o.x-1.6:b.x+b.vx*.35,ty=o?o.y+(32-o.y)*.08:b.y+b.vy*.35;const dx=tx-c.x,dy=ty-c.y,d=hyp(dx,dy);if(d>.6){const k=clamp(d/3,.4,.92);this.av={x:dx/d*k,y:dy/d*k}}}
if(I.passPress){I.passPress=0;const thru=I.thru;I.thru=0;if(b.owner===c){if(!I.charging||I.held<=TAP){I.charging=false;I.charge=0;I.down=false;const l=hyp(I.x,I.y);const dir=l>.25?{x:I.x/l,y:I.y/l}:{x:c.fx||1,y:c.fy||0};if(!(thru&&!c.set&&this.through(c,dir)))this.smartPass(c,dir)}}else if(!(b.owner&&b.owner.t==0)){const tx=b.owner?b.owner.x:b.x,ty=b.owner?b.owner.y:b.y;const cand=this.team(0).filter(q=>!q.gk&&q!==c).sort((p,q)=>hyp(p.x-tx,p.y-ty)-hyp(q.x-tx,q.y-ty));if(cand[0])this.switchTo(cand[0])}}
if(I.press){I.press=0;I.full=0;if(b.owner===c){I.charging=true;I.charge=0;I.held=0}else if(c.act&&c.act.mv){}else{const o=b.owner;const od=o?hyp(o.x-c.x,o.y-c.y):99;if(o&&o.gk){}else if(o&&o.t==1&&od<2.6&&c.cool<=0)this.tackle(c,o,.34);else if(o&&o.t==1&&od<(I.force?5:3.6)&&c.cool<=0)this.slide(c,o.x+o.vx*.2-c.x,o.y+o.vy*.2-c.y);else if(I.force){if(c.cool<=0){c.dash=.35;c.cool=.8}}else{const tx=o?o.x:b.x,ty=o?o.y:b.y;const[n,nd]=this.nearest(this.team(0).filter(q=>!q.gk),tx,ty);if(n&&n!==c&&nd<hyp(c.x-tx,c.y-ty)-2)this.switchTo(n);else if(c.cool<=0){c.dash=.35;c.cool=.8}}}}
if(I.down&&!I.charging&&b.owner===c){I.charging=true;I.charge=0;I.held=0;I.full=0}
if(I.charging){I.held+=dt;if(I.held>(I.force?.04:TAP))I.charge=clamp(I.charge+dt*1.15,0,1);if(I.charge>=1){I.full=(I.full||0)+dt;if(I.full>.45){I.release=1;I.down=false}}if(b.owner!==c){I.charging=false;I.release=0}}
if(I.release){I.release=0;if(I.charging&&b.owner===c){I.charging=false;const kick=this.kickPlan(c);if(kick.mode=='cross'){const q=this.boxMate(c)||this.bestPass(c,kick.dir);if(q)this.cross(c,q);else this.smartPass(c,kick.dir)}else if(c.set||(I.held<=TAP&&!I.force)){this.smartPass(c,kick.dir)}else if(kick.shot)this.shoot(c,kick.aim+(Math.random()-.5),Math.max(I.force?.45:.25,I.charge));else if(kick.mode=='clear'){const q=this.bestPass(c,kick.dir);const pw=Math.max(.6,I.charge);if(q&&(q.x-c.x)>10)this.lob(c,q,pw);else{const v=26+pw*18;this.kick(c,kick.dir.x*v,kick.dir.y*v,7+pw*6,false);this.ball.target=null}}else{const q=this.bestPass(c,kick.dir);const pw=Math.max(.3,I.charge);const lob=pw>.55;if(q&&hyp(q.x-c.x,q.y-c.y)>8){if(lob)this.lob(c,q,pw);else this.pass(c,q)}else{const v=18+pw*26;this.kick(c,kick.dir.x*v,kick.dir.y*v,lob?5+pw*8:1.2,false);this.ball.target=null}}}I.charging=false;I.charge=0;I.force=0}
this.aimT-=dt;if(this.aimT<=0){this.aimT=.12;this.aimQ=b.owner===c?(this.bestPass(c,hyp(I.x,I.y)>.25?{x:I.x,y:I.y}:{x:c.fx,y:c.fy})||null):null}}
step(dt){if(this.key)this.keyStep(dt);else this.tick(dt)}
tick(dt){
this.parts.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=6*dt;q.life-=dt});this.parts=this.parts.filter(q=>q.life>0);this.shake=Math.max(0,this.shake-dt);this.hint=Math.max(0,this.hint-dt);this.moveRef(dt);
if(this.over)return;
if(this.cele>0){this.party+=dt;this.cele-=dt;if(!this.wiped&&this.cele<.3&&!this.demo&&!this.o.endOnGoal){this.wiped=true;this.o.onPlay&&this.o.onPlay('wipe',this)}this.revel(dt);if(this.cele<=0){if(this.o.endOnGoal&&!this.demo){this.over=true;this.o.onEnd&&this.o.onEnd(this);return}this.kickoff(1-this.ball.inGoal)}else{this.physics(dt,true)}return}
if(this.pause>0){this.pause-=dt;const hold=.8**(dt*60);this.ps.forEach(p=>{p.vx*=hold;p.vy*=hold});return}
if(!this.demo){this.time+=dt*(this.key&&this.mode=='fast'&&!this.always?this.o.mode=='ch'?.55:PLAY.hurry:1);if(this.bye!=null){const hold=.9**(dt*60);this.bye-=dt;this.ps.forEach(p=>{p.vx*=hold;p.vy*=hold});this.physics(dt,true);if(this.bye<=0){this.over=true;this.o.onEnd&&this.o.onEnd(this)}return}if(this.time>=this.len&&(!this.key||(this.mode=='fast'||this.always)&&!this.eye&&!this.parry&&!(this.ball.shot&&!this.ball.owner)&&this.said<=.5||this.time>=this.len+16)){this.bye=this.key?.5:1.4;this.trail=null;this.tellT=0;this.o.onTell&&this.o.onTell('');if(this.key)this.resume();this.guard=this.parry=this.eye=null;sfx('whistle',3);this.o.onSay&&this.o.onSay('¡Final!');return}if(!this.key)this.human(dt)}
else{this.time+=dt;if(this.time>this.len){this.time=0;this.score=[0,0]}}
this.ai(dt);this.physics(dt,false);if(this.o.endOnLoss&&!this.over&&this.cele<=0){const o=this.ball.owner;this.lossT=o&&o.t==1?(this.lossT||0)+dt:0;if(this.lossT>.45){this.over=true;this.o.onEnd&&this.o.onEnd(this)}}}
ai(dt){const b=this.ball;const atk=b.owner?b.owner.t:b.last;
const ment=this.ment;for(let t=0;t<2;t++)this.energy[t]=clamp(this.energy[t]+dt*(ment[t]>0?-.0075:ment[t]<0?.004:-.0018),0,1);const lead=this.score[1]-this.score[0],late=this.time/this.len;const auto=d=>d<0&&late>.45?1:d>=2&&late>.5?-1:0;ment[1]=this.o.rivalMent!=null?this.o.rivalMent:auto(lead);if(this.demo)ment[0]=this.o.homeMent!=null?this.o.homeMent:auto(-lead);
const U=(t,x)=>t?W-x:x,X=(t,u)=>t?W-u:u;
const shape=[];
for(let t=0;t<2;t++){const m=ment[t],bu=U(t,b.x),has=atk==t&&(b.owner?b.owner.t==t:true);
let dl,ml,fl;if(has){dl=clamp(bu-28+m*11,12,60);ml=clamp(bu-8+m*9,24,78);fl=clamp(bu+14+m*6,38,92)}else{dl=clamp(bu-20+m*11,8,50);ml=clamp(dl+13+m*3,20,62);fl=clamp(ml+15+m*3,28,74)}
const wide=has?1.3:.72,shift=has?.15:.4;
shape[t]={has,dl,ml,fl,pos:i=>{const s=this.fs[t].slots[i],r=this.fs[t].pos[i];const u=r=='DEL'?fl:r=='MED'?ml:dl;const lane=s[1]-32;return{x:X(t,u),y:clamp(32+lane*wide+(b.y-32)*shift,3,61)}}}}
if(b.nod&&(b.owner&&!b.owner.set||!b.owner&&b.z<1.1&&b.vz<0))b.nod=null;
if(this.corner&&b.owner&&b.owner!==this.corner){this.corner=null;this.ps.forEach(p=>p.post=null)}
const roles=new Map(),raid=this.raiders(),presser=p=>roles.get(p)=='chase'&&!this.ps.some(q=>q!==p&&q.t==p.t&&roles.get(q)=='chase'&&hyp(q.x-b.x,q.y-b.y)<hyp(p.x-b.x,p.y-b.y));
for(let t=0;t<2;t++){const mine=this.team(t).filter(p=>!p.gk&&(this.key||p!==this.ctrl));
if(b.owner&&b.owner.t==t){const o=b.owner;const near=mine.filter(p=>p!==o).sort((p,q)=>hyp(p.x-o.x,p.y-o.y)-hyp(q.x-o.x,q.y-o.y));if(near[0])roles.set(near[0],'support1');if(near[1])roles.set(near[1],'support2');const run=mine.find(p=>p.r=='DEL'&&p!==o)||mine.find(p=>p.r=='MED'&&p!==o);if(run&&!roles.has(run))roles.set(run,'run');continue}
if(!b.owner&&b.target&&b.target.t==t){roles.set(b.target,'chase');continue}
const bx=b.owner?b.owner.x:b.x+b.vx*.25,by=b.owner?b.owner.y:b.y+b.vy*.25;
const sorted=mine.slice().sort((p,q)=>hyp(p.x-bx,p.y-by)-hyp(q.x-bx,q.y-by));
const ctrlTeam=this.ctrl&&this.ctrl.t==t&&!this.key;const m=ment[t];const press=U(t,bx)<(m>0?100:m<0?52:72)||!b.owner;
if(!ctrlTeam&&sorted[0]&&press)roles.set(sorted[0],'chase');
if(b.owner){const cov=ctrlTeam?sorted[0]:sorted[1];if(cov&&!roles.has(cov))roles.set(cov,'cover');if(m>0&&!ctrlTeam&&sorted[1]&&U(t,bx)>50)roles.set(sorted[1],'chase')}}
const opp=t=>this.team(1-t).filter(p=>!p.gk);
this.ps.forEach(p=>{
p.cool-=dt;p.stun-=dt;p.still=(p.still||0)-dt;p.dash-=dt;p.meetT=(p.meetT||0)-dt;p.rush=(p.rush||0)-dt;p.go=b.owner&&b.owner.t!=p.t?0:Math.max(0,(p.go||0)-dt);p.kickT=(p.kickT||0)-dt;const dir=p.t?-1:1,goalX=p.t?0:W,ownX=p.t?W:0;let tx=p.x,ty=p.y,max=this.spd(p);p.ai=false;
if(this.settled()&&!p.out&&!(p.stun>0)){p.ai=true;p.dvx=p.dvy=0;const o=b.owner;if(this.drill.k!='shot'&&o&&!o.gk&&!p.gk){const fwd=o.t?-1:1,far=hyp(o.x-p.x,o.y-p.y)||1;if(p===o){p.dvx=fwd*(p.x>86?1.2:8);p.dvy=clamp((32-p.y)*.25,-3,3)}else if(p.t==o.t)p.dvx=fwd*6;else if(far>4.5){p.dvx=(o.x-p.x)/far*7;p.dvy=(o.y-p.y)/far*7}else if(far<3.2){p.dvx=(p.x-o.x)/far*6;p.dvy=(p.y-o.y)/far*6}}return}
if(p.still>0){p.ai=true;p.dvx=p.dvy=0;return}if(p.out||p.stun>0||(p===this.ctrl&&!this.demo&&!this.key))return;p.ai=true;const sh=shape[p.t];
if(b.owner===p){p.hold+=dt;p.think-=dt;p.room=this.nearest(opp(p.t),p.x+p.fx*3,p.y+p.fy*3)[1];
if(p.set){tx=p.x;ty=p.y;if(p.hold>(this.key?.55:.9)&&!p.wind)this.smartPass(p,{x:p.t?-1:1,y:0})}
else if(p.gk){tx=p.x;ty=p.act?p.y:32;if(p.hold>.9&&!(p.act&&p.act.at)){const q=this.bestPass(p,null);if(q)this.pass(p,q)}}
else if(p.run){tx=p.run.x;ty=p.run.y;max*=this.sought(p)?.62:1.2+.22*clamp(1-p.run.t/1.3,0,1)}
else{const os=opp(p.t);const[o,od]=this.nearest(os,p.x+p.fx*2,p.y+p.fy*2);const tg=hyp(goalX-p.x,32-p.y);
tx=goalX;ty=lerp(p.y,32,.35);if(od<6){const ax=p.x-o.x,ay=p.y-o.y,al=hyp(ax,ay)||1;tx=p.x+dir*5+ax/al*3;ty=p.y+ay/al*5}
const wide=Math.abs(p.y-32)>14,deep=Math.abs(goalX-p.x)<(this.key&&p.t&&this.way.wing?21:14),way=this.key&&p.t==1&&this.mode=='def'?this.way.wing&&this.served?PLAIN:this.way:PLAIN;
if(way.wing&&!deep&&!this.served){tx=p.x-9;ty=lerp(p.y,p.y<32?7:57,.9);max*=1.12}
if(p.think<=0&&!(this.key&&p.t==0&&this.mode!='fast')){if(this.key&&p.t==1&&this.mode=='fast'&&tg<36){p.think=.4;if(this.time>=this.nextPlay&&this.beat<=0&&!(this.inRow>(this.plays.def>5?0:1)))this.startPlay('def');else this.recycle(p);return}if(this.key&&p.t==0&&this.mode=='fast'&&tg<34){p.think=.4;if(this.time>=this.nextPlay&&this.beat<=0)this.startPlay('atk');else this.recycle(p);return}p.think=(.28+Math.random()*.35)*(p.t?this.slow:1);
if(this.danger&&p.t&&tg<34&&Math.abs(p.y-32)<20||tg<way.range&&Math.abs(p.y-32)<16&&Math.random()<(tg<20?.85:way.range>30?.95:.6))this.shoot(p,32+(this.key&&p.t==1?(Math.floor(Math.random()*3)-1)*(3+Math.random()*2.2)+(Math.random()-.5)*2:(Math.random()<.5?-1:1)*(3.4+Math.random()*2.6)),.45+Math.random()*.45);
else if(wide&&deep&&Math.random()<(way.wing?.95:.7)){const box=this.team(p.t).filter(q=>!q.gk&&q!==p&&Math.abs(goalX-q.x)<18&&Math.abs(q.y-32)<12);const opp2=this.team(1-p.t),free=q=>Math.min(...opp2.map(o=>hyp(o.x-q.x,o.y-q.y)));box.sort((a,c)=>free(c)-free(a));const q=(box[0]&&free(box[0])>(way.wing?1.6:3.2)?box[0]:null)||(way.wing&&p.hold<2.4&&p.x>7?null:this.bestPass(p,null));if(q&&p.t)this.served=true;if(q)(q===box[0]&&Math.abs(q.y-p.y)>8?this.cross(p,q):this.pass(p,q))}
else if((od<3.4&&Math.random()<way.hurry)||p.hold>2.8||Math.random()<way.pass){const q=this.bestPass(p,null);if(q)this.pass(p,q)}}}
if(this.key&&!p.set&&!p.gk){tx=clamp(tx,3,W-3);ty=clamp(ty,3,H-3)}max*=.88}
else if(p.hunt){const {o,at,t}=p.hunt,to=o&&b.owner===o?{x:o.x+o.vx*.12,y:o.y+o.vy*.12}:b.owner?at||b:this.chase(p);tx=to.x;ty=to.y;max*=GUARD.rush+t*.5}
else if(b.nod===p&&!b.owner){const at=this.airSpot(p)||b;tx=at.x;ty=at.y;max*=1.3}
else if(p.post&&p!==b.owner&&p!==b.target&&!(b.owner!==this.corner&&roles.get(p)=='chase')){tx=p.post.x;ty=p.post.y}
else if(p.lure){tx=p.lure.x;ty=p.lure.y;max*=1.2}
else if(p.gk){const lx=ownX+(p.t?-1.8:1.8);tx=lx;ty=clamp(32+(b.y-32)*(this.key&&!this.demo&&p.t==0?.15:.4),G0+1.5,G1-1.5);
if(!b.owner&&b.shot&&Math.sign(b.vx)==(p.t?1:-1))ty=this.keep(p,lx,ty);
max=b.shot?24:14;if(hyp(b.x-lx,b.y-32)<13&&!b.owner&&!b.shot){tx=b.x;ty=b.y}
if(b.owner&&b.owner.t!=p.t&&hyp(b.owner.x-ownX,b.owner.y-32)<14){tx=lerp(lx,b.owner.x,.35);ty=lerp(32,b.owner.y,.4)}}
else if(!b.owner&&b.target===p&&hyp(b.vx,b.vy)>3){const at=this.chase(p);tx=at.x;ty=at.y;if(p.rush>0)max*=THRU.rush;if(at.t){const l=hyp(tx-p.x,ty-p.y)||1;if(l>max*(at.t-.08)*.88){tx+=(tx-p.x)/l*3;ty+=(ty-p.y)/l*3}else if(at.t<.5&&l>.4){tx+=(tx-p.x)/l*2;ty+=(ty-p.y)/l*2;max=Math.min(max,Math.max(7,l/at.t))}else max=1.6}}
else if(p.meetT>0&&b.owner&&b.owner.wind&&b.target===p){tx=p.meet.x;ty=p.meet.y;if(p.rush>0)max*=THRU.rush;else if(p.line)max*=.3}
else if(p.go>0&&this.key&&this.mode=='atk'){tx=clamp(p.x+dir*13,3,93);ty=lerp(p.y,32+(p.y<32?-9:9),.25);max*=1.18;const o=b.owner;if(o&&o!==p&&hyp(p.x-o.x,p.y-o.y)<STAND.air)ty=clamp(p.y+(Math.sign(p.y-o.y)||(p.y<32?1:-1))*9,4,60)}
else if(raid.has(p)){tx=raid.get(p).x;ty=raid.get(p).y;max*=1.2}
else{const r=roles.get(p);
if(r=='chase'&&this.key&&this.mode=='def'&&p.t==0&&b.owner){const o=b.owner,gx=ownX-o.x,gy=32-o.y,l=hyp(gx,gy)||1,k=Math.min(3.3,l*.5);tx=o.x+gx/l*k+o.vx*.2;ty=o.y+gy/l*k+o.vy*.2}
else if(r=='chase'){let px=b.x+b.vx*.22,py=b.y+b.vy*.22;const o=b.owner;if(o){px=o.x+o.vx*.15+(ownX-o.x)*.04;py=o.y+o.vy*.15;if(this.key&&!this.demo&&p.t==1&&!o.t&&!o.gk&&p.cool>STAND.beaten){const l=hyp(ownX-o.x,32-o.y)||1;px=o.x+o.vx*.25+(ownX-o.x)/l*STAND.jockey;py=o.y+o.vy*.25+(32-o.y)/l*STAND.jockey}}tx=px;ty=py;
const od=o?hyp(o.x-p.x,o.y-p.y):99;if(o&&o.gk){}else if(o&&o.t!=p.t&&p.cool<=0&&od<2.2)this.tackle(p,o,p.t==1?.03*this.rs:this.key&&!this.demo&&this.mode=='def'?-.3-this.nerve()*GUARD.grip:0);else if(o&&o.t!=p.t&&p.cool<=0&&od<3.6&&Math.random()<dt*(this.key&&!this.demo&&this.mode=='def'&&!p.t?.03:.25))this.slide(p,o.x+o.vx*.2-p.x,o.y+o.vy*.2-p.y)}
else if(r=='cover'&&b.owner){tx=lerp(b.x,ownX,.3);ty=lerp(b.y,32,.35)}
else if((r=='support1'||r=='support2')&&b.owner){const o=b.owner;const side=Math.sign(p.y-o.y)||(r=='support1'?1:-1);const go=this.key&&p.t==0&&!this.demo&&b.x>30,fw=r=='support1'?(go?12:9):go?6:-5;tx=clamp(o.x+dir*fw,3,go?88:97);ty=clamp(o.y+side*(r=='support1'?9:go?16:11),3,61);if(go)max*=1.18}
else if(r=='run'){const od=this.team(1-p.t).filter(q=>!q.gk&&q.r=='DEF');const line=od.length?(p.t?Math.max(...od.map(q=>q.x)):Math.min(...od.map(q=>q.x))):50;const depth=p.t?Math.min(line,b.x+dir*20):Math.max(line,b.x+dir*20);p.runIn=(p.runIn||0)+dt;const burst=Math.sin(p.runIn*1.3)>.2?3:-2;tx=clamp(depth+dir*burst,4,96);ty=clamp(lerp(p.sy,32,.5)+Math.sin(p.runIn*.9)*8,8,56)}
else{const base=sh.pos(p.i);tx=base.x;ty=base.y;
if(!sh.has&&p.r!='DEL'){const os=opp(p.t);const[o,od]=this.nearest(os,base.x,base.y);if(o&&o!==b.owner&&od<(p.r=='DEF'?11:8)){tx=lerp(o.x,ownX,.14);ty=lerp(o.y,32,.12)}}}
const air=this.key&&!p.t&&b.owner&&!b.owner.t&&!this.demo;if(air&&p!==b.owner&&hyp(p.x-b.owner.x,p.y-b.owner.y)<7)max*=1.35;this.team(p.t).forEach(q=>{if(q===p||q.gk)return;const room=air?q===b.owner?10:8:6,dx=tx-q.x,dy=ty-q.y,d=hyp(dx,dy);if(d<room&&d>0){const k=(room-d)*(air?.85:.6);tx+=dx/d*k;ty+=dy/d*k}});if(air&&p!==b.owner){const dx=p.x-b.owner.x,dy=p.y-b.owner.y,d=hyp(dx,dy)||1;if(d<STAND.air){tx=p.x+dx/d*7;ty=p.y+(dy/d||.5)*7}}
if(this.key&&!this.demo&&b.owner&&!b.owner.gk&&!b.owner.set&&b.owner.t!=p.t&&!presser(p)){const o=b.owner,dx=tx-o.x,dy=ty-o.y,d=hyp(dx,dy)||1,px=p.x-o.x,py=p.y-o.y,far=hyp(px,py)||1;if(far<STAND.air){tx=p.x+px/far*7;ty=p.y+(py/far||.5)*7}else if(d<STAND.air){tx=o.x+dx/d*STAND.air;ty=o.y+dy/d*STAND.air}}
tx=clamp(tx,2,98);ty=clamp(ty,2,62)}
if(p.dash>0){const a=Math.atan2(b.y-p.y,b.x-p.x);tx=p.x+Math.cos(a)*5;ty=p.y+Math.sin(a)*5;max*=1.45}
const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);const sp=d<.25?0:max*clamp(d/3.2,this.key&&!p.t&&b.target===p&&!b.owner?.7:.15,1)*(p.wind?.45:1);p.dvx=d?dx/d*sp:0;p.dvy=d?dy/d*sp:0})}
pull(){const b=this.ball;return (b.shot||b.target)&&b.grav&&b.inGoal<0?b.grav:GRAV}
arc(z0,z1,t){const g=Math.min(GRAV,8*(FLY.bow+FLY.rise*t)/(t*t));return[(z1-z0)/t+g*t/2,g]}
flight(cx){
const b=this.ball,h=1/60,side=Math.sign(b.vx),roll=Math.pow(lerp(.32,.55,this.grass),h),float=Math.pow(.9,h),pull=this.pull();let {x,y,z,vx,vy,vz}=b;
for(let t=h;t<1.6;t+=h){
const air=z>0||vz>0;if(air){vz-=pull*h;z+=vz*h;if(z<=0){z=0;const hard=vz<-4,k=hard?.62:.85;vx*=k;vy*=k;vz=hard?-vz*.42:0}}
const k=air?float:roll;vx*=k;vy*=k;const nx=x+vx*h;y+=vy*h;if((nx-cx)*side>=0)return{t:t-h*(nx-cx)/(nx-x),y,z};x=nx}
return null}
keep(p,lx,rest){
const b=this.ball,cx=lx+(p.t?-1.1:1.1),seen=this.flight(cx);if(!seen)return p.act?p.y:rest;
const tt=seen.t,y=clamp(seen.y,G0-1.2,G1+1.2),z=seen.z,mine=p.t==0&&this.parry,late=tt<DIVE.lead&&!(p.t==0&&this.key&&!this.demo&&!this.parry&&b.lockT>.2);
if(!this.save&&(p.t==1&&!this.demo||late&&(!mine||!mine.moved&&mine.real>=mine.wait-.06))){const edge=b.strike&&p.t==1?this.margin(p):null;this.save=edge==null?{ok:mine?hyp(seen.y-p.y,Math.max(0,tall(seen.z)-3.4))<1.6:this.saveChance(p)>Math.random()}:{ok:edge>0,edge}}
if(!this.save)return p.y;this.save.wide??=Math.abs(seen.y-32);
const {ok,toward}=this.save,gap=y-p.y,far=Math.abs(gap),sg=Math.sign(gap)||1;
if(!p.act&&late)this.dive(p,cx,y,z,tt,ok,toward);
return p.act||!ok?p.y:far>2.7?y-sg*2.5:p.y}
dive(p,cx,y,z,at,ok,toward){
const gap=y-p.y,wide=Math.abs(gap),sg=Math.sign(gap)||(Math.random()<.5?1:-1),bend=this.ball.bend?Math.abs(this.ball.bend.amt):0;let to=y,up=Math.min(z,2.5);
if(!ok&&toward!=null&&this.save.up!=null){to=toward;up=this.save.up??clamp(z,.5,1.3)}
else if(!ok&&toward==null&&Math.abs(gap)>4&&Math.random()<.06+bend*.09){to=p.y-sg*2.4;up=.7;this.save.fooled=true}
else if(!ok&&p.t==1&&wide<4&&(wide<2.9||Math.random()<.5)){to=p.y-sg*3.7;up=clamp(z,.7,1.6);this.save.fooled=true;this.save.gap=wide+2}
else if(!ok){const p1=p.t==1,least=GRIP+(p1?1.35:0);to=y-sg*clamp(GRIP+Math.max(0,-(this.save.edge??-1)),least,Math.max(least,wide*.8));up=p1?z>.7?z-.45:z+.3:z>1.2?z-.15:z+.15;this.save.gap=hyp(to-y,(up-z)*MOUTH.lift)-GRIP+.05}
const go=to-p.y,side=Math.sign(go)||sg,far=Math.abs(go),near=far<=(ok?DIVE.step:.8);
p.act={k:'dive',t:0,at,d:at+(ok?1.2:1.45),mv:1,dx:0,dy:side,ok,y0:p.y,y1:near?to:to-side*clamp(far,DIVE.step,DIVE.reach),hit:[cx,tall(up),to],past:[cx,tall(z),y],face:p.t?-Math.PI/2:Math.PI/2};p.vx=0}
physics(dt,cele){const b=this.ball,bow=b.owner?0:this.bendAt(b.x);this.move(dt,cele);if(bow&&!b.shot&&!b.owner)b.y+=bow}
move(dt,cele){const b=this.ball;
this.ps.forEach(p=>{if(p.act){p.act.t+=dt;if(p.act.t>=p.act.d||p.act.at&&!b.shot&&p.act.t<p.act.at*.6)p.act=null}if(p.wind){p.wind.t-=dt;if(b.owner!==p)p.wind=null;else if(p.wind.t<=0){const {a,how,to,aim,g}=p.wind,tg=b.target;if(to){const v=hyp(a[0],a[1]),err=(Math.random()-.5)*2*((1-p.st.pas/100)*.08+(p.t==1?this.err*.7:0)),w=Math.atan2(to.y-b.y,to.x-b.x)+err;a[0]=Math.cos(w)*v;a[1]=Math.sin(w)*v}if(aim&&tg==null&&p.wind.tee)this.tempo=this.slowed;if(aim)[a[0],a[1],a[2]]=this.launch(aim,aim.v);p.wind=null;this.kick(p,a[0],a[1],a[2],a[3],true,how);b.strike=aim||null;b.grav=aim?aim.g:g||0;b.target=tg;if(aim&&!aim.head){p.rest=.9;const d=hyp(a[0],a[1])||1;p.vx=a[0]/d*7;p.vy=a[1]/d*7}}}});
this.ps.forEach(p=>{if(p.out)return;const A=p.act;if(A&&A.mv){const k=A.k=='slide'?clamp(1-A.t/.4,0,1):clamp(1-A.t/.3,0,1);if(A.at){const u=clamp(A.t/A.at,0,1),to=lerp(A.y0,A.y1,u*u*(3-2*u));p.vx=0;p.vy=u<1?clamp((to-p.y)/dt,-32,32):p.vy*Math.pow(.001,dt);if(u>=1&&A.t-dt<A.at)p.vy=clamp((A.y1-p.y)/dt,-32,32)}else{const v=(A.k=='slide'?13:A.dv||10)*k;p.vx=A.dx*v;p.vy=A.dy*v}if(A.k=='slide'&&k>.2&&Math.random()<.35)this.puff(p.x,p.y,1)}
else if(p.wind&&p.wind.tee){const {tee,from,w,t}=p.wind,u=clamp(1-t/w,0,1),k=u*(2-u*.75)/1.25,tx=tee.x-tee.fx*RUNUP.plant+tee.fy*RUNUP.foot,ty=tee.y-tee.fy*RUNUP.plant-tee.fx*RUNUP.foot;p.vx=clamp((lerp(from[0],tx,k)-p.x)/dt,-14,14);p.vy=clamp((lerp(from[1],ty,k)-p.y)/dt,-14,14)}
else if(p.set&&b.owner===p){p.vx*=.5;p.vy*=.5}
else if(p.rest>0){p.rest-=dt;p.vx*=.9**(dt*60);p.vy*=.9**(dt*60)}
else if(p.stun>0){const hold=.88**(dt*60);p.vx*=hold;p.vy*=hold}else if(p.ai&&!cele){p.vx=lerp(p.vx,p.dvx||0,clamp(dt*9,0,1));p.vy=lerp(p.vy,p.dvy||0,clamp(dt*9,0,1))}else if(cele&&this.demo){const hold=.95**(dt*60);p.vx*=hold;p.vy*=hold}
else if(cele&&!this.demo){if(p.act||p.wind){const hold=.9**(dt*60);p.vx*=hold;p.vy*=hold}}
else if(p===this.ctrl&&!b.owner&&b.target===p&&hyp(b.vx,b.vy)>3){const at=this.chase(p),ix=at.x-p.x,iy=at.y-p.y,l=hyp(ix,iy)||1,m=this.spd(p)*clamp(l/2,.3,1),k=clamp(dt*10,0,1);p.vx=lerp(p.vx,ix/l*m,k);p.vy=lerp(p.vy,iy/l*m,k)}
else if(p===this.ctrl){const I=this.av||this.inp;let l=hyp(I.x,I.y);const ix=l>1?I.x/l:I.x,iy=l>1?I.y/l:I.y;const m=this.spd(p)*(b.owner===p?.9:1.04)*(this.inp.charging?.6:1)*(p.dash>0?1.45:1)*(p.wind?.45:1);
if(p.dash>0&&l<.1){const a=Math.atan2(b.y-p.y,b.x-p.x);p.vx=Math.cos(a)*m;p.vy=Math.sin(a)*m}else{const k=clamp(dt*(l>.1?11:7),0,1);p.vx=lerp(p.vx,ix*m,k);p.vy=lerp(p.vy,iy*m,k)}}
p.x=clamp(p.x+p.vx*dt,p.gk?-.5:-1,p.gk?W+.5:W+1);p.y=clamp(p.y+p.vy*dt,-1,H+1);const s=hyp(p.vx,p.vy);p.ph+=s*dt*.95;if(s>1.2&&!(p.act&&p.act.at)){const turn=easeBy(.35,dt*60);p.fx=lerp(p.fx,p.vx/s,turn);p.fy=lerp(p.fy,p.vy/s,turn);const l=hyp(p.fx,p.fy)||1;p.fx/=l;p.fy/=l}});
for(let i=0;i<this.ps.length;i++)for(let j=i+1;j<this.ps.length;j++){const p=this.ps[i],q=this.ps[j];if(p.out||q.out||(p.act&&p.act.k=='slide')||(q.act&&q.act.k=='slide'))continue;const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy);const room=!this.demo&&(p.stun>0||q.stun>0)?3.2:this.cele>0?2.7:this.demo||(p===this.ball.owner||q===this.ball.owner)&&!(this.mode=='atk'&&p.t!=q.t&&!p.gk&&!q.gk&&this.ball.owner.t==0)?2.3:3.2;if(d>0&&d<room){const k=(Math.max(0,2.1-d)+Math.max(0,room-Math.max(d,2.1))*Math.min(1,dt*9))/2/d,a=this.hero===p?0:this.hero===q?2:1;p.x-=dx*k*a;p.y-=dy*k*a;q.x+=dx*k*(2-a);q.y+=dy*k*(2-a)}}
this.ps.forEach(p=>{const A=p.act;if(!A||A.k!='slide'||A.hit||A.t>.42||cele||this.key&&this.settled())return;const o=b.owner;if(o&&o.t!=p.t&&!o.wind&&hyp(o.x-p.x,o.y-p.y)<2){A.hit=1;const ch=.5+(p.st.def-o.st.spd)/250+(p.t==0&&!this.demo?.1:0);if(Math.random()<ch){b.owner=null;b.last=p.t;b.target=null;b.lock=p;b.lockT=.2;b.vx=A.dx*9+o.vx*.3;b.vy=A.dy*9+o.vy*.3;b.vz=1.5;b.z=.05;o.stun=.6;o.wind=null;o.set=null;if(!this.demo)this.say(p.t==0?'¡Barrida limpia!':'Te barrieron',!p.t)}}else if(!b.owner&&b.z<1&&!(p.t==1&&b.safe>0)&&!(this.key&&b.shot&&b.strike&&p.x<b.strike.x+b.strike.far*NEAR)&&hyp(b.x-p.x,b.y-p.y)<1.6){if(this.key&&b.shot&&b.strike)this.say(`La trabó ${lastN(p.st.n)}`);A.hit=1;b.last=p.t;b.lock=p;b.lockT=.2;b.vx=A.dx*11;b.vy=A.dy*11;b.target=null;b.shot=false}});
b.lockT-=dt;if(b.sure&&!b.owner){b.safe=b.sure;b.sure=0}b.safe=b.last==0&&!b.shot?(b.safe||0)-dt:0;b.idle=!b.owner&&!b.shot&&hyp(b.vx,b.vy)<4&&b.z<.5?(b.idle||0)+dt:0;if(b.idle>.3){b.skip=null;b.safe=0}
if(b.owner&&b.owner.wind&&b.owner.wind.tee&&!cele){const {tee}=b.owner.wind;Object.assign(b,{x:tee.x,y:tee.y,z:0,vx:0,vy:0,vz:0,shot:false});return}
if(b.owner&&!cele){const o=b.owner;if(!o.gk){if(this.key&&!this.demo&&o.t==1&&this.mode=='def'&&o.x<9)o.x=Math.min(9,o.x+dt*20);o.x=clamp(o.x,1,W-1);o.y=clamp(o.y,1,H-1)}const sp=hyp(o.vx,o.vy);const lead=o.set=='throw'?.1:1.15+sp*.03+Math.sin(o.ph*1.0)*.25*clamp(sp/10,0,1);b.x=clamp(o.x+o.fx*lead,.2,W-.2);b.y=clamp(o.y+o.fy*lead,.2,H-.2);b.z=o.set=='throw'?2.35:o.gk&&o.hold<.9?1.6:0;b.vx=o.vx;b.vy=o.vy;b.vz=0;b.spin+=sp*dt*1.4;b.shot=false;return}
const air=b.z>0||b.vz>0;
if(air){b.vz-=this.pull()*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;const hard=b.vz<-4;b.vx*=hard?.62:.85;b.vy*=hard?.62:.85;if(hard){b.vz=-b.vz*.42;this.puff(b.x,b.y,2)}else b.vz=0}}
const ret=air?Math.pow(.9,dt):Math.pow(lerp(.32,.55,this.grass),dt);b.vx*=ret;b.vy*=ret;const sp=hyp(b.vx,b.vy);b.spin+=sp*dt*1.4;
if(!air&&sp>6&&!(this.key&&b.shot)&&Math.random()<(1-this.grass)*dt*3.2){const a=(Math.random()-.5)*.6,c=Math.cos(a),s=Math.sin(a);[b.vx,b.vy]=[(b.vx*c-b.vy*s)*.9,(b.vx*s+b.vy*c)*.9];b.vz=2+Math.random()*3;b.z=.06;this.puff(b.x,b.y,4)}
const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
if(b.inGoal>=0){if(b.z>BAR-.35){b.z=BAR-.35;b.vz=Math.min(b.vz,0)}const gx=b.inGoal?-2.4:W+2.4;b.x=b.inGoal?Math.max(nx,gx):Math.min(nx,gx);b.y=clamp(ny,G0+.5,G1-.5);if(b.inGoal?b.x>-.7&&b.vx>0:b.x<W+.7&&b.vx<0)b.vx=0;if((b.inGoal&&nx<gx)||(!b.inGoal&&nx>gx)){b.vx*=-.1;b.vy*=.2;b.vz*=.25}if(b.y<=G0+.5||b.y>=G1-.5)b.vy*=-.3;return}
if(!cele&&b.gone>0){if(!this.demo&&!this.drill&&b.gone>.3&&b.gone-dt<=.3&&(this.eye||!this.key||this.mode!='fast'))this.o.onPlay&&this.o.onPlay('wipe',this);b.gone-=dt;b.x=nx;b.y=ny;if(b.gone>0)return}
if(!cele&&(nx<0||nx>W)){const side=nx<0?0:1;const ty=b.y+b.vy*((side?W:0)-b.x)/(b.vx||1e-6);
const post=b.gone==null&&b.z<BAR?[G0,G1].find(v=>Math.abs(ty-v)<STRIKE.post):null;
if(post!=null){if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('post');const inside=(ty-post)*(post==G0?1:-1);
if(inside<.12){b.vx*=-.45;b.vy=(post==G0?1:-1)*(Math.random()*9-2);b.vz=1+Math.random()*2;b.x=side?W-.3:.3;b.y=post;b.shot=false;b.lock=null;if(!RM)this.shake=.18;this.say('¡Al palo!',b.last==1);b.wood='Al palo';return}}
if(ty>G0&&ty<G1&&b.z<BAR&&b.gone==null){b.inGoal=side==0?1:0;b.x=side?W+.1:-.1;b.y=ty;this.goalScored(side==0?1:0);return}
if(this.key&&this.drill&&b.gone==null&&(ty<G0-.5||ty>G1+.5||b.z>BAR+.5)){b.gone=9;b.x=nx;b.y=ny;return}
if(ty>G0-.5&&ty<G1+.5&&Math.abs(b.z-BAR)<.5&&b.gone==null){b.vx*=-.55;b.vz=Math.abs(b.vz)*.5;b.x=side?W-.2:.2;if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('post');this.say('¡Travesaño!',b.last==1);b.wood='Al travesaño';return}
if(b.last===side&&b.gone==null&&this.key&&this.ps.some(p=>p.gk&&p.t==side&&p.act&&p.act.at)){b.gone=.55;b.corner=true;b.shot=false;b.x=nx;b.y=ny;return}
if(b.last===side&&(b.gone==null||b.corner)){b.gone=null;b.corner=false;const at=1-side;const cy=b.y<32?.8:H-.8,cx=side?W-.6:.6;const[n]=this.nearest(this.team(at).filter(p=>!p.gk),cx,cy);if(n){this.setCorner(n,cx,cy,side);this.leaveEye();return}}
const wide=b.last!==side&&(b.shot||!!b.strike),high=b.z>BAR;if(wide&&b.gone==null){this.outed=true;b.gone=.75;b.x=nx;b.y=ny;this.say(b.last==0&&this.shotPow>STRIKE.wild?'Muy fuerte, se fue':high?'Por arriba':'Afuera',b.last==1);if(!this.demo)sfx('miss');return}b.gone=null;if(!this.demo&&(!this.key||this.mode!='fast'))this.cut=true;const gk=this.ps.find(p=>p.t==side&&p.gk);Object.assign(b,{owner:gk,vx:0,vy:0,vz:0,z:0,last:side,target:null,shot:false});gk.x=side?W-3:3;gk.y=32;gk.hold=0;gk.act=null;if(this.key&&!this.demo){this.roomFor(gk);this.cut=true}this.leaveEye();this.pause=.5;return}
if(!cele&&this.key&&this.drill&&b.gone==null&&(ny<0||ny>H)){b.gone=9;b.x=nx;b.y=ny;return}
if(!cele&&b.gone==null&&(ny<0||ny>H)){const t=1-b.last;const[n]=this.nearest(this.team(t).filter(p=>!p.gk),b.x,ny<0?0:H);n.x=clamp(b.x,2,W-2);n.y=ny<0?.6:H-.6;Object.assign(b,{owner:n,vx:0,vy:0,vz:0,z:0,last:t,target:null,shot:false});n.fx=0;n.fy=ny<0?1:-1;n.hold=0;n.set='throw';n.act=null;this.pause=.5;return}
b.x=nx;b.y=ny;if(sp<(this.save?3:10))b.shot=false;if(cele)return;
for(const p of this.ps){if(p.out||(p.act&&p.act.k=='slide'))continue;if(b.nod&&p!==b.nod&&!p.gk||p===b.lock&&b.lockT>0||p.t==1&&b.safe>0&&p!==b.nod||p.still>0||this.waits(p))continue;if(p===b.skip||p.stun>0||!p.gk&&b.shot&&b.strike&&(b.strike.head&&b.vx>0||p.t==b.last)||this.key&&!this.demo&&this.mode!='fast'&&b.shot&&b.last==1&&p.t==0&&!p.gk&&(this.parry||this.eye&&this.eye.k=='save'))continue;if(b.target&&b.target!==p&&b.target.t==p.t&&p.t==b.last&&this.key&&p.t==0&&!p.gk&&!b.shot&&hyp(b.vx,b.vy)>9)continue;const bow=this.bendAt(b.x),d=hyp(p.x-b.x,p.y-b.y-bow);
if(p.gk){if(p.act&&p.act.at&&!p.act.ok&&!b.shot)continue;const sure=b.shot&&p.t==0&&this.save&&this.save.sure,reach=sure?14:b.shot?this.save&&this.save.ok?4.6:3.1:2.2;if(d>reach||b.z>BAR+.6&&!sure||b.shot&&p.t!=b.last&&(sure?b.x-p.x:Math.abs(b.x-p.x))>(sure?1.8:1.2))continue;
if(b.shot&&p.t==1&&b.last==0&&!this.demo&&Math.abs(this.lineSpot()-32)>(G1-G0)/2-.12){b.skip=p;continue}
if(b.shot&&p.t==0&&this.parry&&!this.parry.pick&&!this.save&&b.x>1.2)continue;
if(b.shot&&p.t!=b.last){if(this.save?this.save.ok:Math.random()<this.saveChance(p)){if(!this.demo&&!(this.key&&this.mode=='fast'))sfx('save');if(this.save&&this.save.tip!=null?this.save.tip:Math.random()<.4&&sp>34){this.say(this.saveSay(p,false),!p.t);const out=Math.sign(b.y-32)||1;if(this.key&&!RM)this.stuck=.07;if(p.t==1&&this.key&&!this.cleared&&Math.abs(b.y-32)>1.8&&Math.random()<.55){this.cleared=true;b.vx=8;b.vy=out*(16+Math.random()*4);b.vz=3.5}else if(p.t==0&&this.key){b.vx=8+Math.random()*4;b.vy=out*(17+Math.random()*4);b.vz=4.5;b.safe=3;this.clearAway(b,out)}else if(this.key&&!this.demo){b.vx=-4-Math.random()*3;b.vy=out*(14+Math.random()*5);b.vz=3}else{b.vx*=-.35;b.vy=(Math.random()-.5)*20;b.vz=4}b.shot=false;b.skip=p;b.last=p.t}else{this.say(this.saveSay(p,true),!p.t);b.owner=p;b.last=p.t;b.target=null;p.hold=0}p.dive=.5;break}b.skip=p;p.dive=.5;continue}
if(d<reach){b.owner=p;b.last=p.t;b.target=null;p.hold=0;b.z=0;break}continue}
if(b.z>1.15&&b.z<2.9&&d<1.7&&!(p.hc>this.time)&&this.header(p))break;
const tgt=b.target===p;if(d>(tgt?2.1:sp>14?1.3:1.55)||b.z>1.9)continue;
if(this.key&&b.shot&&sp>22&&(p.t==b.last||b.strike&&p.x<b.strike.x+b.strike.far*NEAR)){b.skip=p;continue}
if(!tgt&&sp>22&&Math.random()>.35){b.skip=p;if(Math.random()<.5){if(this.key&&b.shot&&p.t!=b.last)this.say(`Rebotó en ${lastN(p.st.n)}`);b.y+=bow;b.bend=null;b.vx*=.55;b.vy=b.vy*.5+(Math.random()-.5)*10;b.target=null}continue}
b.owner=p;b.last=p.t;b.target=null;b.z=0;p.hold=0;p.think=.12+Math.random()*.15;break}}
clearAway(b,out){
  const mate=this.nearest(this.team(0).filter(q=>!q.gk&&!q.out),b.x+12,32+out*18)[0];this.team(1).forEach(q=>{if(!q.gk&&hyp(q.x-b.x,q.y-b.y)<26){q.still=.9;q.cool=Math.max(q.cool,2)}});if(!mate)return;
  b.target=mate;mate.meetT=0;mate.stun=0;mate.go=0;const dx=mate.x-b.x,dy=mate.y-b.y,d=hyp(dx,dy)||1,v=clamp(d*1.3+6,17,32);if(dy*out>-3){b.vx=dx/d*v;b.vy=dy/d*v}
}
setCorner(n,cx,cy,side){this.corner=n;const b=this.ball,at=n.t,gx=side?W:0,dir=side?-1:1;n.x=cx;n.y=cy;n.vx=n.vy=0;Object.assign(b,{owner:n,vx:0,vy:0,vz:0,z:0,x:cx,y:cy,last:at,target:null,shot:false,header:false});n.fx=dir;n.fy=cy<32?1:-1;n.hold=0;n.set='corner';n.act=null;if(this.eye){this.eye=null;this.cut=true}
const near=cy<32?-1:1,put=(p,[deep,wide])=>{p.post={x:gx+dir*deep,y:32+near*wide};p.x=p.post.x;p.y=p.post.y;p.vx=p.vy=0},far=(list,seen)=>list.sort((a,c)=>hyp(a.x-gx,a.y-32)-hyp(c.x-gx,c.y-32)).slice(0,seen);
this.ps.forEach(p=>p.post=null);far(this.team(at).filter(p=>!p.gk&&p!==n&&!p.out),4).forEach((p,i)=>put(p,CORNER.runs[i]));far(this.team(1-at).filter(p=>!p.gk&&!p.out),4).forEach((p,i)=>put(p,CORNER.marks[i]));const gk=this.ps.find(p=>p.t==1-at&&p.gk);if(gk){gk.x=gx+dir*-.2+(side?-1.2:1.2);gk.y=32}
this.pause=.9;this.say('Córner')}
puff(x,y,n){for(let i=0;i<n;i++)this.parts.push({x,y,vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6-2,c:this.grass>.55?'#3f8f4e':'#8b6b45',life:.4,s:.45})}
say(m,ok){const w=this.ball.owner;this.said=1.4;this.owed=false;if(ok!=null&&this.key&&!this.drill&&!this.demo&&(this.mode!='fast'||this.eye)){this.sayFor=null;this.outcome=OUTCOME;this.o.onSay&&this.o.onSay(m,ok);return}this.sayFor=w?w.t:null;if(this.key&&this.mode=='fast')this.tell(/[.!]$/.test(m)?m:m+'.');else this.o.onSay&&this.o.onSay(m)}
draw(){if(gfx()&&this.draw3())return;const cv=this.cv,ctx=this.ctx;const {cw,ch,d}=sizeCanvas(cv);const por=ch>cw*1.15;const bd=BOUNDS[this.st.id];const B=this.ball;
let s,cx,cy;if(this.demo){s=fitScale(cw,ch,bd,por)*(this.o.zoom||1);cx=50;cy=32}
else{s=fitScale(cw,ch,[-4,-4,104,68],por)*(por?1.45:cw>=1000?1.3:1.6);if(por)s=Math.min(s,cw/70);else if(this.o.assist)s=Math.min(s,ch/(TILT*70));const vl=(por?ch/TILT:cw)/s,vs=(por?cw:ch/TILT)/s;const sx=Math.max(0,((por?138:110)-vl)/2),sy=Math.max(0,(76-vs)/2);const own=B.owner?B.owner.t:B.last;const ahead=own===0?(por?8:4):(por?-3:-2);const fx=B.x+B.vx*.25+ahead,fy=B.y+B.vy*.25;this.cam.cx=lerp(this.cam.cx,clamp(fx,50-sx,50+sx),easeBy(.07,this.frames));this.cam.cy=lerp(this.cam.cy,clamp(fy,32-sy,32+sy),easeBy(.07,this.frames));cx=this.cam.cx;cy=this.cam.cy}
if(this.key&&!por)[s,cx,cy]=this.keyCam(cw,ch,s);
if(this.shake>0){cx+=(Math.random()-.5)*this.shake*1.5;cy+=(Math.random()-.5)*this.shake*1.5}
const key=[this.st.id,this.grass,this.crowd,Math.round(s*d)].join();if(key!==this.bakeKey){this.off=bake(this.st,this.grass,this.crowd,this.T[0],s*d);this.bakeKey=key}
ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#050c08';ctx.fillRect(0,0,cv.width,cv.height);
const m=camMatrix(cw,ch,cx,cy,s,por);this.m=m;this.por=por;ctx.setTransform(...m.map(v=>v*d));
ctx.imageSmoothingEnabled=false;ctx.drawImage(this.off,bd[0],bd[1],bd[2]-bd[0],bd[3]-bd[1]);ctx.imageSmoothingEnabled=true;
const P=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];const V=(x,y)=>[m[0]*x+m[2]*y,(m[1]*x+m[3]*y)/TILT];
ctx.setTransform(d,0,0,d,0,0);
const c=this.ctrl,I=this.inp;
if(this.aimQ&&!this.demo){const [qx,qy]=P(this.aimQ.x,this.aimQ.y);ctx.strokeStyle='#ffffffAA';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.ellipse(qx,qy,1.5*s,.6*s,0,0,7);ctx.stroke();ctx.setLineDash([])}
if(c&&!this.demo&&I.charging&&I.held>(I.force?.04:TAP)&&B.owner===c){const kp=this.kickPlan(c);const [ax,ay]=kp.shot?P(W,kp.aim):P(B.x+kp.dir.x*14,B.y+kp.dir.y*14),[bx,by]=P(B.x,B.y);ctx.strokeStyle='#ffd23fCC';ctx.lineWidth=2.5;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(ax,kp.shot?ay-BAR*s*.5:ay);ctx.stroke();ctx.setLineDash([])}
const ents=this.ps.filter(p=>!p.out).map(p=>({k:P(p.x,p.y)[1],hi:p.t==0,f:()=>{const [X,Y]=P(p.x,p.y);if(p.act&&p.act.k=='dive'&&!p.act.sv){const [ax,ay]=V(p.act.dx,p.act.dy);const al=hyp(ax,ay)||1;p.act.sv=[ax/al,ay/al]}const [vx,vy]=V(p.fx,p.fy);const l=hyp(vx,vy)||1;drawSprite(ctx,X,Y,s,p,this.T[p.t],vx/l,vy/l,p===c&&!this.demo&&!(this.key&&this.mode=='fast'),this.cele>0&&p.t===this.celeTeam?'cheer':null)}}));
if(this.ref){const r=this.ref;ents.push({k:P(r.x,r.y)[1],f:()=>{const [X,Y]=P(r.x,r.y);const [vx,vy]=V(r.fx,r.fy);const l=hyp(vx,vy)||1;drawSprite(ctx,X,Y,s,r,this.T[0],vx/l,vy/l,false,null)}})}
[0,1].forEach(side=>{const gy=side?W:0;ents.push({k:P(gy+(side?1.3:-1.3),32)[1]+(por?0:-9999),hi:side==1&&c&&this.key&&this.canAim(c),f:()=>drawGoal(ctx,P,side,s)})});
ents.push({k:P(B.x,B.y)[1]+.1,hi:1,f:()=>{const [X,Y]=P(B.x,B.y);const r=.62*s;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(X+B.z*s*.15,Y,r*1.05,r*.45,0,0,7);ctx.fill();const Z=Y-r-B.z*s;const sz=Math.max(12,Math.round(r*2/ (r*2/12>1?Math.round(r*2/12):1))*(r*2/12>1?Math.round(r*2/12):1));ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(X),Math.round(Z));if(B.owner||hyp(B.vx,B.vy)>2)ctx.rotate(Math.round((B.spin||0)*2)%4*Math.PI/2);ctx.drawImage(BALL_IMG,-sz/2,-sz/2,sz,sz);ctx.restore()}});
if(por){ents.forEach(e=>{if(e.k<-5000)e.k+=9999})}
ents.sort((a,b)=>a.k-b.k);
if(this.key&&!por&&this.dim>0){ents.forEach(e=>e.hi||e.f());ctx.fillStyle=`rgba(5,12,8,${.52*this.dim})`;ctx.fillRect(0,0,cw,ch);this.drawChoice(ctx,P,s,0);ents.forEach(e=>e.hi&&e.f());this.drawChoice(ctx,P,s,1)}
else{if(this.key&&!por)this.drawLive(ctx,P,s);ents.forEach(e=>e.f())}
if(c&&!this.demo&&!(this.key&&this.mode=='fast')){const [X,Y]=P(c.x,c.y);const top=Y-6.9*s;ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.moveTo(X,top+.9*s);ctx.lineTo(X-.55*s,top);ctx.lineTo(X+.55*s,top);ctx.fill();
if(I.charging&&I.held>(I.force?.04:TAP)){const w=3.2*s;ctx.fillStyle='#00000099';ctx.fillRect(X-w/2,top-.9*s,w,.5*s);ctx.fillStyle=I.charge>.88?'#ff4136':'#ffd23f';ctx.fillRect(X-w/2,top-.9*s,w*I.charge,.5*s)}
else if(s>5&&!this.aim){ctx.font=`700 ${Math.round(clamp(s*.8,11,15))}px Fredoka,sans-serif`;ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#2b2550';ctx.strokeText(c.st.n.split(' ').pop(),X,top-.25*s);ctx.fillStyle='#fff';ctx.fillText(c.st.n.split(' ').pop(),X,top-.25*s)}}
this.parts.forEach(q=>{const [X,Y]=P(q.x,q.y);ctx.globalAlpha=clamp(q.life,0,1);ctx.fillStyle=q.c;ctx.fillRect(X,Y,q.s*s,q.s*s*.6)});ctx.globalAlpha=1}
toWorld(dx,dy){return this.por?{x:-dy,y:dx}:{x:dx,y:dy}}
}

const riskTone=(risk,clean='#ffd23f')=>risk>.6?'#ff6b5e':risk>.3?'#ff9a2e':clean;
const GLIDE={from:1.18,fade:8,floor:.025,brake:14,shield:.2};
const RUN={odds:.86,tire:.1,least:.45,most:.94,halt:3,dodge:.24,clear:1.35};
const CORNER={duel:.75,lose:.9,runs:[[7,8.5],[8,-6.5],[16.5,2],[27,-9]],marks:[[3.4,5],[4.6,-4.6],[11.5,-1.5],[26,4]]};
const PLAY={speed:{fast:4.8,atk:1.18,def:1.28,shot:.62},clock:.63,gap:16,calm:1.3,atkFrom:63,relief:12,room:8,steps:3,closeTo:28,patience:4,stretch:2.4,hurry:1.7,defFrom:63,maxRun:96,aimFrom:62,see:36,side:17,behind:14,offers:3,apart:.42,sliver:.26,far:12,touch:.3,due:28,back:9};
const MOUTH={y:[G0+.55,G1-.55],z:[.08,2.8],h:6.4,lift:1.9};
const RUNUP={time:.27,back:2.2,side:3,plant:.95,foot:.3};
const GLOVES={rank:.11,arms:1.95,ready:.18,read:.035,pace:8.4,skill:.05,most:4,tip:.8};
const NEAR=.42,OUTCOME=.75,STAND={rival:4.2,mate:4.6,pace:15,shade:10,clear:3.5,air:6.2,jockey:5,beaten:.5};
const FLY={bow:.5,rise:.85,show:[.92,.6],ease:0};
const LOOSE={base:.06,pow:.5,skill:.45,near:.14};
const REACH={tap:18,drag:20,guard:60};
const THRU={least:4,most:50,rush:1.12,over:13,top:4.2};
const GUARD={see:36,behind:10,from:40,after:.35,wait:5,shown:.35,feint:.8,feintFrom:4,rush:1.6,often:.26,bold:.2,grip:.05,early:.3};
const SAVE={line:.9,wait:1.8,least:1.2,rush:.09,clear:.72,good:1.45,held:.6,shy:.18,reach:15,leap:.55,part:16};
const INK={ride:.8,least:18,slow:.45,fast:4.4,v:[31,49],over:.45,flat:.055,bend:.9,most:5.5};
const FURY={pass:.13,win:.2,save:.34,shot:.12,calm:.35,least:.3,hold:.72,speed:1.2,beat:2.3,sure:.45};
const SPECIAL={fire:{name:'Cañonazo'},wind:{name:'Huracán'},bolt:{name:'Relámpago'}};
const DRILL={rest:{shot:1.35,pass:1.3,save:1.7,guard:1.35},top:8,
shot:{name:'Tiro',list:[
  {n:'De frente',at:[86,32]},{n:'De lejos',at:[72,30]},{n:'Ángulo cerrado',at:[89,14]},{n:'Mano a mano',at:[91,33],out:96},{n:'Penal',at:[88,32],still:1},{n:'Cabezazo',at:[88,9],head:[91,33]},{n:'Tiro especial',at:[78,34],fury:1}]},
pass:{name:'Pase',list:[
  {n:'Al pie',at:[40,32],mine:[[56,20],[57,46]],theirs:[[49,37],[62,33]]},
  {n:'Al hueco',at:[56,30],mine:[[68,38],[60,16]],theirs:[[73,32],[66,24]],thru:1},
  {n:'Cambio de frente',tip:'Buscá al que está del otro lado',far:19,at:[48,14],mine:[[58,45],[38,24]],theirs:[[58,19],[46,27],[66,28]]},
  {n:'Centro',at:[89,9],mine:[[88,30],[84,38]],theirs:[[90,25],[86,43]]},
  {n:'Apretado',at:[50,36],mine:[[63,28],[42,50],[66,50]],theirs:[[53.5,38],[58,31]]}]},
save:{name:'Atajar',list:[
  {n:'Suave',at:[24,32],y:3,h:[.6,2.4],v:27},{n:'Fuerte',at:[29,37],y:4.6,h:[.6,3.6],v:42},{n:'Al palo',at:[21,27],side:5.4,h:[1,3.8],v:34},{n:'De cerca',at:[14,35],y:4.6,h:[.5,2.8],v:30},{n:'Sorpresa',any:1,y:5.4,h:[.4,4.2],v:36}]},
guard:{name:'Defender',list:[
  {n:'Una opción',at:[36,32],theirs:[[27,48]],mine:[[27,30],[22,42],[40,20]]},
  {n:'Dos opciones',at:[38,30],theirs:[[27,14],[25,46]],mine:[[29,28],[22,20],[21,41]]},
  {n:'Contra',at:[40,36],theirs:[[30,18],[28,50]],mine:[[28,33],[24,46]]},
  {n:'Con amague',at:[37,32],theirs:[[27,16],[26,48]],mine:[[28,32],[22,22],[21,44]],feint:1}]}};
const anyOf=a=>a[Math.random()*a.length|0];
const TELL={
pass:(a,b)=>anyOf([`${a} la abre para ${b}.`,`${a} toca con ${b}.`,`${a} encuentra a ${b}.`]),
theirs:(a,b,s)=>anyOf([`${s} la mueve: ${b}.`,`Toca ${s}, la tiene ${b}.`,`${b} pide y la recibe.`]),
won:(a,b)=>anyOf([`${b} la recupera.`,`Corta ${b}.`,`Buena de ${b}, se la sacó.`]),
lost:(a,b,s)=>anyOf([`La pierde ${a}. Sale ${s}.`,`${b} corta y sale jugando.`,`Se la quitan a ${a}.`]),
keeper:n=>anyOf([`La tiene ${n}.`,`Controla el arquero, ${n}.`])};
Object.assign(Match.prototype,{
leaveEye(){if(this.key&&!this.demo&&this.eye){this.eye=null;this.cut=true}},
settled(){return !!this.drill&&!!this.drill.done},
shield(t=1.3){this.team(1).forEach(q=>{q.cool=Math.max(q.cool,t)})},
setDrill(k,i){
  const n=DRILL[k].list.length,was=this.drill;this.drill={k,i:(i%n+n)%n,ok:0,tries:0,lvl:was&&was.k==k?was.lvl:1};this.layDrill();this.o.onPlay&&this.o.onPlay('drill',this);
},
layDrill(){
  const d=this.drill,s=DRILL[d.k].list[d.i];this.o.away.lvl=d.lvl;const near=v=>v+(s.still?0:(Math.random()-.5)*2.4),flip=Math.random()<.5&&d.k!='shot',Y=y=>clamp(near(flip?H-y:y),3,H-3);
  Object.assign(d,{done:null,t:0,sent:false,asked:false,to:null,by:null,thru:false,got:null,miss:null,crossed:false,kept:0});
  this.ps.forEach(p=>{Object.assign(p,{out:true,x:-30,y:-30,vx:0,vy:0,act:null,wind:null,run:null,set:null,hunt:null,lure:null,stun:0,meetT:0,rush:0,rest:0,cool:0,fresh:false,hold:0,think:9,hc:0,dash:0})});
  const put=(p,x,y)=>Object.assign(p,{out:false,x,y,fx:p.t?-1:1,fy:0}),field=t=>this.ps.filter(p=>p.t==t&&!p.gk).reverse(),mine=field(0),theirs=field(1),gks=[0,1].map(t=>this.ps.find(p=>p.t==t&&p.gk));
  put(gks[0],1.8,32);put(gks[1],s.out||98.2,32);
  const at=s.any?[13+Math.random()*19,18+Math.random()*28]:s.at,ours=d.k=='shot'||d.k=='pass',squad=ours?mine:theirs,p=put(squad.shift(),near(at[0]),Y(at[1]));
  if(s.head)d.to=put(mine.shift(),near(s.head[0]),Y(s.head[1]));
  (s.mine||[]).forEach(([x,y])=>{const q=mine.shift();if(q)put(q,near(x),Y(y))});
  (s.theirs||[]).forEach(([x,y])=>{const q=theirs.shift();if(q)put(q,near(x),Y(y))});
  Object.assign(this.ball,{owner:p,x:p.x+(p.t?-1:1),y:p.y,z:0,vx:0,vy:0,vz:0,last:p.t,target:null,shot:false,strike:null,header:false,bend:null,gone:null,inGoal:-1,lock:null});
  Object.assign(this,{cele:0,pause:0,beat:0,time:0,energy:[1,1],save:null,ink:null,eye:null,aim:null,trail:null,deciding:false,dim:0,tempo:1,owed:false,ctrl:p.t?gks[0]:p,cut:true,always:true,err:0,parts:[]});
  this.cut=true;this.startPlay(ours?'atk':'def');this.guarded=true;d.p=p;if(d.k=='save')this.eye={k:'save',x:p.x-1,y:p.y};
},
watchDrill(h){
  const d=this.drill,b=this.ball,o=b.owner,s=DRILL[d.k].list[d.i];this.time=0;if(d.done)return true;
  d.t+=h;
  if(d.k=='shot'){
    if(!d.sent&&b.strike){d.sent=true;d.t=0;d.by=b.strike}
    if(d.sent){if(this.save&&this.save.ok&&b.last==1)d.kept=(d.kept||0)+h;if(b.wood)d.kept=(d.kept||0)+h*.3;if(d.kept>.06||o||b.gone!=null||d.t>2.6)this.endDrill(false);return true}
    if(s.head){if(!d.crossed&&d.t>.35&&o){d.crossed=true;this.cross(o,d.to)}if(d.t>4)this.layDrill();return o===d.p}
    if(o===d.p&&!o.wind){this.decide(o);this.startAim();this.cut=true}return true;
  }
  if(d.k=='pass'){
    if(!d.sent){if(o===d.p&&!o.wind&&!o.run){this.decide(o);if(!d.asked)this.cut=d.asked=true}else if(!o||o!==d.p){d.sent=true;d.t=0;d.meant=b.target;if(b.target&&!b.target.t)this.ctrl=b.target}return !o||!o.run}
    if(o&&!o.t&&!o.gk)this.ctrl=o;
    if(o&&(o!==d.p||d.t>.8)||b.gone!=null||d.t>4){d.got=o;this.endDrill(!!o&&o.t==0&&o!==d.p&&(!s.far||Math.abs(o.y-d.p.y)>s.far))}
    return true;
  }
  if(d.k=='save'){
    if(!d.sent&&o){if(o!==d.p){this.layDrill();return true}this.ps.forEach(p=>{if(p.gk||p===d.p)p.rest=.2})}
    if(!d.sent){if(d.t>.55&&o===d.p&&!o.wind){
      const side=s.side?(Math.random()<.5?-1:1)*s.side+(Math.random()-.5):(Math.random()-.5)*2*s.y,y=32+side,z=lerp(s.h[0],s.h[1],Math.random())/MOUTH.lift,v=s.v+(Math.random()-.5)*4,far=hyp(o.x,y-o.y),t=far/v*1.04,a=Math.atan2(y-o.y,-o.x),[vz,g]=this.arc(.05,z,t);
      this.kick(o,Math.cos(a)*v,Math.sin(a)*v,vz,true);if(o.wind)o.wind.g=g;b.target=null}else if(!o){d.sent=true;d.t=0}return false}
    if(this.save&&this.save.miss!=null)d.miss=this.save.miss;
    if(d.kept=this.save&&this.save.ok&&b.last==0&&!b.shot?(d.kept||0)+h:0,o&&o!==d.p||b.gone!=null||d.kept>.3||d.t>1.1&&b.vx>=0||d.t>3)this.endDrill(true);return false;
  }
  if(!d.sent){if(d.t>.4&&o===d.p){d.sent=true;d.t=0;this.cut=true;this.askGuard(o,null,this.team(1).filter(q=>!q.gk&&!q.out&&q!==o));if(this.guard)this.guard.feint=s.feint?GUARD.feint:0}return true}
  if(o&&o.t==0)this.endDrill(!this.verdict||this.verdict.right);else if(this.verdict&&!this.verdict.right&&d.t>1.3&&!this.parry&&!b.shot&&!(o&&o.wind)&&!(b.last==0&&!o&&d.t<3)||d.t>6)this.endDrill(!!this.verdict&&this.verdict.right);
  return false;
},
endDrill(ok){
  const d=this.drill;if(d.done)return;d.tries++;if(ok)d.ok++;d.lvl=clamp(d.lvl+(ok?1:-1),0,DRILL.top);d.done={ok,real:0,text:this.drillSay(ok)};this.owed=false;
  this.o.onPlay&&this.o.onPlay('drilled',this);
},
drillSay(ok){
  const d=this.drill,s=DRILL[d.k].list[d.i],b=this.ball,name=q=>q&&q.st?lastN(q.st.n):'';
  if(d.k=='shot'){
    const pow=d.by.pow==null?'':d.by.pow>.72?'Fuerte':d.by.pow<.35?'Despacio':'Medido',v=this.save||{},high=tall(b.z)>MOUTH.h*.62&&Math.abs(b.y-32)>4.2;
    if(ok)return['¡Gol!',v.fooled?'Lo mandaste al otro lado':high?'Al ángulo':`${pow?pow+' y ':''}${Math.abs(b.y-32)>4.3?'contra el palo':Math.abs(b.y-32)<1.8?'al medio':(v.gap||0)>1.6?'lejos del arquero':'no llegó por poco'}`.replace(/^./,c=>c.toUpperCase())];
    if(b.wood)return[b.wood,'Por un pelito'];
    if(this.save&&this.save.ok)return['Atajada',d.by.y<=G0+.5||d.by.y>=G1-.5?'Iba afuera, dibujala adentro':this.save.wide<2.8?'Buscá más lejos del arquero':d.by.pow!=null&&d.by.pow<.45?'Dibujalo más rápido':this.save.wide>4.2?'Qué atajada, iba al palo':'Buscá más lejos del arquero'];
    return['Afuera','Terminá el trazo adentro del arco'];
  }
  if(d.k=='pass'){
    if(ok)return s.thru&&!d.thru?['¡Llegó al pie!','Ahora soltala más adelante, al hueco']:['¡Llegó!',`${name(d.got)} la recibe${d.thru?' en carrera':''}`];
    if(d.got&&!d.got.t)return['Muy cerca','Buscá al que está del otro lado'];
    return d.got&&d.got.t==1?['Cortada',`La leyó ${name(d.got)}`]:['Muy larga','Nadie llegó a esa pelota'];
  }
  if(d.k=='save')return ok?['¡Atajada!',d.miss!=null?d.miss<.4?'Justo en las manos':`${d.miss>SAVE.held?'Con la punta de los guantes':'Bien firme'}`:'']:['Gol',d.miss!=null?`Te faltaron ${feet(Math.max(.1,d.miss-SAVE.good+(this.o.away.lvl||0)*SAVE.shy))}`:'Llevá los guantes al círculo'];
  if(!ok&&b.owner&&b.owner.t==0)return[b.owner.gk?'La atajaste igual':'De rebote','La flecha iba para otro lado'];
  return ok?['¡Robada!','Leíste la jugada']:['Pasó',this.verdict&&this.verdict.will===this.verdict.o?'Encaraba: había que apretarlo':'Iba el pase: mirá la flecha'];
},
initPlays(){
  const now=this.o.endOnLoss||this.o.practice;
  Object.assign(this,{mode:'fast',always:!!this.o.endOnLoss,deciding:false,dim:0,tempo:1,plays:{atk:0,def:0},asked:false,kept:false,sel:null,press:null,aim:null,eye:null,fit:null,lost:0,loose:0,playT:0,tellT:0,prevOwn:null,beat:0,said:0,trail:null,parry:null,fury:FURY.least,special:null,heldBy:null,outcome:0,nextPlay:this.o.mode=='ch'?1:4});
  if(this.o.drill){this.setDrill(this.o.drill.k,this.o.drill.i||0);return}
  if(now)this.startPlay('atk');
},
startPlay(mode){
  this.why='';this.outed=false;this.defX=this.ball.x;if(this.tellT>0)this.tell('');this.guard=null;this.guarded=false;this.wary=null;this.stuck=0;this.spot=null;this.danger=false;this.soon=null;this.verdict=null;this.ps.forEach(p=>{p.hunt=p.lure=null});
  this.mode=mode;this.quick=false;this.parry=null;this.steps=0;this.from=this.ball.owner?this.ball.owner.x-PLAY.room:0;if(mode=='def'&&this.ball.owner)this.ball.owner.think=Math.max(this.ball.owner.think,.7);this.plays[mode]++;this.inRow=mode=='def'?(this.inRow||0)+1:0;this.went=mode=='atk'?(this.went||0)+1:0;this.lost=0;this.loose=0;this.playT=0;this.fired=-9;this.flew=false;this.dribble(null);this.faced=false;this.cleared=false;this.served=false;
  this.o.onPlay&&this.o.onPlay(mode,this);
},
endPlay(text,ok){
  if(this.always)return;
  const owed=this.owed;this.owed=false;
  if(owed&&this.cele<=0&&this.said<=0){text=text||(this.ball.owner&&this.ball.owner.t==0?'La taparon, seguimos':'La taparon');ok=false}
  if(text&&(owed||this.said<=0))this.say(text,ok);
  this.mode='fast';this.idleT=0;this.told=false;this.parry=null;this.dribble(null);this.resume();this.beat=.55;
  this.nextPlay=this.time+(this.len<60?4:this.o.mode=='ch'?4.5:PLAY.gap);
  if(this.ctrl)this.ctrl.run=null;
  this.o.onPlay&&this.o.onPlay('fast',this);
},
glideOn(dt){
  const c=this.ctrl,b=this.ball;this.slow=0;if(RM||this.aim||!c||c.set||c.gk||b.owner!==c||c.wind)return;
  this.slow=GLIDE.from*Math.exp(-this.calmT*GLIDE.fade)+GLIDE.floor;this.calmT+=dt;this.shield(GLIDE.shield);
  const hold=Math.exp(-dt*GLIDE.brake);c.vx*=hold;c.vy*=hold;c.still=.1;
  const {time}=this;this.tick(Math.min(dt,1/30)*this.slow);this.time=time;
},
standOff(dt){
  const c=this.guard?this.guard.o:this.ctrl;if(!c||c.set)return;
  const crowd=[...this.ps.filter(p=>p!==c&&!p.gk&&!p.out),...(this.ref?[this.ref]:[])],go=(p,x,y)=>{p.x=clamp(p.x+x,1,W-1);p.y=clamp(p.y+y,1,H-1)};
  if(!this.guard)crowd.forEach(p=>{const dx=p.x-c.x,dy=p.y-c.y,d=hyp(dx,dy)||1,room=p.ref||p.t?STAND.rival:STAND.mate;if(d<room){const step=Math.min(room-d,STAND.pace*dt);go(p,dx/d*step,dy/d*step)}});
  const eye=this.viewFrom;if(!eye)return;const seen=[c,...(this.guard?this.guard.picks:this.offers||[])];
  crowd.forEach(p=>{const rank=seen.indexOf(p);seen.forEach((q,k)=>{if(q===p||this.guard&&rank>=0)return;const ex=eye.x-q.x,ey=eye.y-q.y,l=hyp(ex,ey)||1,v={x:ex/l,y:ey/l},dx=p.x-q.x,dy=p.y-q.y,along=dx*v.x+dy*v.y,side=dx*-v.y+dy*v.x;if(along<-.6||along>STAND.shade||Math.abs(side)>=STAND.clear||rank>=0&&rank<k)return;const step=Math.min(STAND.clear-Math.abs(side),STAND.pace*dt)*(side<0?-1:1);go(p,-v.y*step,v.x*step)})});
},
recycle(p){const back=this.team(p.t).filter(q=>!q.gk&&q!==p&&(p.x-q.x)*(p.t?-1:1)>6).sort((a,c)=>this.nearest(this.team(1-p.t),c.x,c.y)[1]-this.nearest(this.team(1-p.t),a.x,a.y)[1])[0];if(back)this.pass(p,back)},
hush(){this.sayFor=null;this.o.onHush&&this.o.onHush();if(this.tellT>.3)this.tellT=.3},
resume(){this.goalOn=false;if(this.deciding&&this.mode!='fast')this.o.onPlay&&this.o.onPlay('go',this);this.deciding=false;this.sel=null;this.press=null;this.aim=null},
tell(text){this.tellT=2;this.tellOf=text&&this.ball.owner?this.ball.owner.t:null;this.o.onTell&&this.o.onTell(text)},
keyStep(dt){
  const done=this.drill&&this.drill.done;if(done&&(done.real+=dt)>DRILL.rest[this.drill.k]+(this.drill.k=='shot'?done.ok?2:-.55:0)){this.layDrill();this.o.onPlay&&this.o.onPlay('drill',this);if(this.drill.k=='shot'||this.drill.k=='pass')this.watchDrill(0);return}
  if(this.guard){const g=this.guard;g.real+=dt;this.tempo=.1;this.standOff(dt);this.dim=Math.min(1,this.dim+dt*5);const at=this.guardTell()||g.o,l=hyp(at.x-g.o.x,at.y-g.o.y);if(l>.5){g.o.fx=(at.x-g.o.x)/l;g.o.fy=(at.y-g.o.y)/l}if(g.real>g.wait)this.guardPick(null);return}
  if(this.deciding){
    if(!this.aim)this.dim=Math.min(1,this.dim+dt*5);
    if(!this.aim)this.standOff(dt);
    this.glideOn(dt);
    const a=this.aim;if(a&&a.nod){a.nod.left-=dt;if(a.nod.left<=0)this.playShot(a.nod.y,a.nod.z,{pow:a.nod.pow,met:true});return}if(a){a.t+=dt;if(a.key)a.load+=dt;if(this.inp.x||this.inp.y)a.keys=true;this.dim=Math.max(0,this.dim-dt*9);a.y=clamp(a.y+this.inp.x*dt*7,...MOUTH.y);a.z=clamp(a.z-this.inp.y*dt*2.6,...MOUTH.z)}
    return;
  }
  if(this.ink&&(this.ink.t-=dt)<=0)this.ink=null;if(this.sight&&(this.sight.t-=dt)<=0)this.sight=null;
  this.dim=Math.max(0,this.dim-dt*6);if(this.tellT>0&&(this.tellT-=dt)<=0)this.o.onTell&&this.o.onTell('');this.said-=dt;
  if(this.trail&&this.trail.k=='pass'&&this.ball.owner&&this.ball.owner!==this.ball.lock)this.trail.t=Math.min(this.trail.t,.15);
  if(this.trail&&((this.trail.t-=dt)<=0||this.trail.k=='run'&&!this.ps.some(p=>!p.t&&p.run)))this.trail=null;
  const shot=this.ball.shot&&!this.ball.owner,speed=PLAY.speed;
  const has=this.ball.owner;if(has&&this.sayFor!=null&&has.t!==this.sayFor&&this.cele<=0)this.hush();
  if(has&&this.tellT>.12&&this.tellOf!=null&&has.t!==this.tellOf)this.tellT=.12;
  if(this.outcome>0)this.outcome-=this.cele>0?1:dt;else if(this.beat>0&&this.cele<=0)this.beat-=dt;
  const target=this.bye!=null?.35:this.outcome>0&&this.cele<=0&&!(this.ball.gone!=null)&&!(this.ball.owner&&this.ball.owner.wind)?.45:this.eye&&this.eye.k=='hold'&&this.cele<=0?.8:this.ball.gone!=null&&this.cele<=0?1.3:this.cele>0||this.pause>0&&this.mode!='fast'?1:this.beat>0?.5:this.parry?this.parryTempo():this.ball.owner&&this.ball.owner.wind&&this.ball.owner.wind.tee?this.ball.owner.wind.t>FLY.ease?.95:this.slowed:shot?this.ball.strike?this.slowed:speed.shot:this.ps.some(p=>p.gk&&p.act&&p.act.at)?1:(this.ctrl&&this.ctrl.run||this.dribbler&&this.dribbler.run||{}).cut?.92:speed[this.mode];
  this.tempo=lerp(this.tempo,target,1-Math.exp(-dt*(target<this.tempo?14:this.ball.gone!=null||this.cele>0?12:4)));
  if(this.parry){const a=this.parry,I=this.inp;if(!this.lens||this.seated>.8||a.pick)a.real+=dt;if(a.want&&!a.pick){const dy=a.want.y-a.hand.y,dh=a.want.h-a.hand.h,k=Math.min(1,SAVE.reach*dt/(hyp(dy,dh)||1));a.hand={y:a.hand.y+dy*k,h:a.hand.h+dh*k};if(a.go&&k==1)this.parryPick()}if(!a.pick&&(I.x||I.y)){a.moved=a.keys=true;a.want=null;a.hand={y:clamp(a.hand.y+I.x*dt*13,G0,G1),h:clamp(a.hand.h-I.y*dt*9,.7,MOUTH.h)}}if(!a.pick&&a.real>=a.wait-DIVE.lead*.9&&a.moved)this.parryPick()}
  this.watchEye(dt);this.watchSpecial(dt);
  let left=dt*this.tempo;if(this.stuck>0){this.stuck-=dt;left*=.08}
  while(left>1e-4&&!this.still&&!this.over){const h=Math.min(left,1/60);this.tick(h);left-=h;if(!this.over)this.watch(h)}
},
watchEye(dt){
  const e=this.eye,b=this.ball;if(!e)return;
  const live=e.k=='hold'?false:e.k=='save'?!!this.parry||!!b.owner&&!!b.owner.wind||!!this.drill&&!this.drill.done&&!this.drill.sent:!!e.p.wind||b.shot&&!b.owner&&b.inGoal<0;
  if(live)return;
  if(e.k=='save'&&b.owner&&b.owner.gk&&!b.owner.t){e.held=(e.held||0)+dt;if(e.held<.06)return;this.eye={k:'hold',side:b.owner.act&&b.owner.act.dy||0,flat:!!b.owner.act&&Math.abs(b.owner.act.hit[2]-b.owner.act.y1)>1.3,x:b.owner.x,y:b.owner.act&&b.owner.act.y1!=null?b.owner.act.y1:b.owner.y};this.cut=true;return}
  if(this.drill&&this.drill.done&&this.cele<=0)return;
  if(this.outcome>0)return;e.over=(e.over||0)+dt;if(e.over>(e.k=='save'?1:!this.drill&&b.owner&&!b.owner.gk?.12:!this.drill&&(b.gone!=null||b.last==1&&!b.owner)?.6:1.1)){this.eye=null;if(e.k=='hold'&&this.cv.clientHeight>this.cv.clientWidth)this.cut=true}
},
pov(){return this.deciding?this.aim?{k:'aim',p:this.ctrl,x:(this.aim.tee||this.ctrl).x,y:(this.aim.tee||this.ctrl).y,head:this.aim.head&&[this.ball.x,tall(this.ball.z),this.ball.y]}:null:this.eye},
watch(h){
  const b=this.ball,o=b.owner;this.warm(o);
  if(this.drill){if(this.cele>0){this.endDrill(this.celeTeam==0);return}if(this.watchDrill(h))return}
  else if(this.cele>0){if(this.mode!='fast')this.endPlay();return}
  if(this.pause>0||this.bye!=null)return;
  if(this.ctrl&&this.ctrl.run&&o!==this.ctrl)this.ctrl.run=null;
  if(this.outcome>0&&o){this.prevOwn=o;return}
  if(this.mode=='fast'){
    if(!o&&b.shot&&b.last==1&&b.vx<0&&b.x>3.8){this.startPlay('def');this.guarded=true;this.watchShot(o);return}
    if(this.beat>0){if(!o||!o.set)this.prevOwn=o||this.prevOwn;return}
    this.narrate(o);this.idleT=(this.idleT||0)+h/PLAY.speed.fast;const ease=clamp((this.idleT-PLAY.calm)/.8,0,1);
    if(!o||o.gk||o.wind||o.set&&o.set!='corner'||this.time<this.nextPlay&&this.idleT<3.2)return;
    const long=this.idleT>PLAY.stretch,due=this.idleT<4&&!this.quick&&this.went>1;
    if(due&&o.t==0&&!o.set&&this.idleT>.4){const [r,d]=this.nearest(this.team(1).filter(q=>!q.gk),o.x,o.y);if(r&&d<4.5){r.cool=0;this.tackle(r,o,1);return}}
    if(o.t==0&&!due&&o.x>(this.quick?22:long?30:lerp(PLAY.atkFrom-PLAY.relief*(this.inRow||0),44,ease)))this.startPlay('atk');
    else if(o.t==1&&o.x<PLAY.defFrom+(long?6:0)+Math.max(due?PLAY.due:0,ease*PLAY.due)&&(this.idleT>4||!(this.inRow>(this.plays.def>5?0:1))))this.startPlay('def');
    return;
  }
  this.playT+=h;const held=o||b.target;if(this.mode=='atk'&&!this.deciding&&held&&held.t==0&&!held.gk&&!(o&&o.wind))this.ctrl=held;
  if(!this.always&&this.o.mode!='ch')this.time=Math.max(0,this.time-h*(1-PLAY.clock));
  this.prevOwn=o||this.prevOwn;
  if(this.mode=='atk')this.watchAttack(h,o);else this.watchDefence(h,o);
},
shut(o){const ahead=this.team(1).filter(q=>!q.gk&&!q.out&&q.x>o.x+1&&Math.abs(q.y-o.y)<22).length;return ahead>(this.steps>PLAY.steps?0:1)&&(this.steps>PLAY.steps||this.nearest(this.team(1).filter(q=>!q.gk),o.x,o.y)[1]<8)},
keepClear(h){
  const l=this.lane,b=this.ball;if(!l||!(b.safe>0)||b.z>1.9)return;
  const dx=l.x1-l.x0,dy=l.y1-l.y0,d=hyp(dx,dy)||1,done=((b.x-l.x0)*dx+(b.y-l.y0)*dy)/d;
  this.team(1).forEach(q=>{if(q.gk||q.out)return;const at=((q.x-l.x0)*dx+(q.y-l.y0)*dy)/d,off=((q.y-l.y0)*dx-(q.x-l.x0)*dy)/d,room=2.3-Math.abs(off);if(room<=0||at<done-1||at>d+1.5)return;const side=off<0?-1:1,push=Math.min(room,9*h);q.x-=dy/d*side*push;q.y+=dx/d*side*push});
},
watchAttack(h,o){
  if(this.owed&&(this.shotT+=h)>2)this.say(o&&o.set=='throw'?'La desviaron al lateral':'La taparon',false);
  if(!o){this.flew=true;this.loose+=h;this.keepClear(h);if(this.loose>5)this.endPlay('Quedó suelta, sigue');return}
  this.loose=0;
  if(o.t==1){this.lost+=h;const shot=this.playT-this.fired<3.5;this.why=this.outed?'Saque de arco':o.gk?'La agarró su arquero':shot?`Despejó ${shortN(o,this)}`:`${this.flew?'Te la cortó':'Te la robó'} ${shortN(o,this)}`;if(!this.owed&&!shot)this.said=0;this.endPlay(this.why,false);return}
  this.lost=0;this.flew=false;
  if(o.gk){this.endPlay('La tiene nuestro arquero');return}
  if(o.wind||o.set&&o.set!='corner')return;
  if(!this.always&&!o.run&&!o.set&&(o.x<Math.min(this.from,12)||this.steps>=PLAY.steps&&(!o.fresh||this.steps>PLAY.patience)&&hyp(W-o.x,32-o.y)>PLAY.closeTo&&o.x>52&&this.shut(o))){this.endPlay(o.x<this.from?'Salimos de nuevo desde atrás':'Taparon todo, armamos de nuevo',false);return}
  if(!o.run&&!o.set&&o.fresh&&o.hold<PLAY.touch&&this.nearest(this.team(1),o.x,o.y)[1]>2.6)return;
  if(!o.run){o.fresh=false;this.decide(o);return}
  const run=o.run;run.t+=h;
  if(run.cut){this.cutPast(h,o,run);return}
  run.held=hyp(o.vx,o.vy)<1.4&&run.t>.4?(run.held||0)+h:0;if(run.held>.7){this.decide(o);return}
  const [rival,gap]=this.nearest(this.team(1).filter(q=>!q.gk&&q.stun<=0),o.x,o.y),ahead=rival&&(rival.x-o.x)*(run.x-o.x)+(rival.y-o.y)*(run.y-o.y)>0;
  const met=run.met||(run.met=[]);
  if(rival&&gap<6.2&&ahead&&!met.includes(rival)){met.push(rival);if(Math.random()<clamp(RUN.odds-(met.length-1)*RUN.tire+(o.st.spd-rival.st.def)/160,RUN.least,RUN.most)){this.feint(o,rival,run);return}}
  if(hyp(run.x-o.x,run.y-o.y)<.9||run.t>run.max)this.decide(o);
},
feint(p,q,run){
  const dx=run.x-p.x,dy=run.y-p.y,l=hyp(dx,dy)||1,ux=dx/l,uy=dy/l,across=(q.x-p.x)*-uy+(q.y-p.y)*ux;
  let side=across>0?-1:1;if(p.y+ux*side*5<3||p.y+ux*side*5>H-3)side=-side;
  run.tried=true;run.free=false;run.cut={t:0,to:{x:run.x,y:run.y},ux,uy,side,q};
  this.slide(q,p.x+p.vx*.18-q.x,p.y+p.vy*.18-q.y);if(q.act)q.act.hit=1;q.cool=2;
  this.o.onPlay&&this.o.onPlay('feint',this);
},
cutPast(h,p,run){
  const c=run.cut;c.t+=h;
  const wide=c.t<RUN.dodge?.75:.1,fwd=c.t<RUN.dodge?.85:1;
  run.x=clamp(p.x+(c.ux*fwd-c.uy*c.side*wide)*9,2,W-2);run.y=clamp(p.y+(c.uy*fwd+c.ux*c.side*wide)*9,2,H-2);
  if(c.t<RUN.dodge*1.7)return;
  c.q.stun=Math.max(c.q.stun,.8);run.x=c.to.x;run.y=c.to.y;run.cut=null;run.t=0;run.max=hyp(run.x-p.x,run.y-p.y)/3.5+1.5;
},
watchDefence(h,o){
  if(o&&o.t==1&&o.wind&&o.wind.a[3]&&o.x<52&&!this.eye){this.eye={k:'save',x:o.x-1,y:o.y};this.lens||(this.cut=true)}
  if(this.eye&&this.eye.k=='save'&&o&&o.t==1&&o.wind)this.openLane(o,h*SAVE.part);
  this.watchShot(o);this.watchHunt(h);
  if(this.dribbler&&this.dribbler!==o)this.dribble(null);
  if(!o)return;
  if(o.t==0){
    const read=this.verdict&&this.verdict.right&&this.o.ch!='aguante',owes=!this.always&&(read||this.o.mode!='ch'&&this.plays.atk<=this.plays.def);
    if(owes&&!o.gk&&!o.set){this.counter(o);return}
    this.endPlay(o.gk?null:'¡Recuperada!',true);this.shield(6);
    if(owes){this.nextPlay=this.time+1;this.quick=true;this.break(o)}
    return;
  }
  if(!this.spot||hyp(o.x-this.spot.x,o.y-this.spot.y)>4)this.spot={x:o.x,y:o.y,t:this.playT};
  const still=this.playT-this.spot.t;
  if(this.sought(o)){o.think=.5}else if(!o.gk&&!o.wind&&!o.set&&!this.guard&&o.x<(this.way.range>30?47:this.way.id=='toque'?31:42)&&Math.abs(o.y-32)<(this.way.id=='toque'?14:26)&&(still>(this.way.range>30?.7:this.way.dribble?1.5:.9)||this.playT>(this.way.id=='toque'?3.6:this.way.id=='bandas'?2.9:this.way.dribble?3.1:2.2)-this.nerve()*GUARD.early)){this.dribble(null);this.shoot(o,32+(Math.random()<.5?-1:1)*(2.4+Math.random()*3),.5+Math.random()*.4);return}
  if(!this.sought(o)&&!o.gk&&!o.wind&&!o.set&&!this.guard&&o.x<(this.way.range>30?30:this.way.id=='toque'?21:25)&&Math.abs(o.y-32)<17&&this.playT>.6){this.dribble(null);this.shoot(o,32+(Math.random()<.5?-1:1)*(2.4+Math.random()*3),.5+Math.random()*.4);return}
  if(o.gk||o.x>Math.max(58,this.defX+PLAY.back)||this.playT>8||still>2.4){this.endPlay(null);if(!o.gk)this.recycle(o);return}
  if(this.playT>4.5&&o.x<24||still>1.7&&o.x<30)this.danger=true;
  if(!this.guarded&&!o.run&&!o.wind&&!o.set&&o.x<GUARD.from&&this.playT>GUARD.after){if(this.wary==null){const bold=1-this.nerve()*GUARD.bold;this.wary=!this.asked||this.o.ch=='aguante'||Math.random()<(this.time>this.len*.83?1:GUARD.often)*bold}if(this.wary&&this.askGuard(o))return;if(!this.wary)this.guarded=true}
  if(o.run){o.run.t+=h;if(o.run.cut)this.cutPast(h,o,o.run);else if(o.run.t>o.run.max||hyp(o.run.x-o.x,o.run.y-o.y)<1){this.dribble(null);o.think=.1}return}
  if(this.faced||!this.way.dribble||o.wind||o.set)return;
  const [q,gap]=this.nearest(this.team(0).filter(v=>!v.gk&&v.stun<=0),o.x,o.y);
  if(!q||gap>4.2||q.x>o.x+1)return;
  this.faced=true;
  if(Math.random()<clamp(.62+(o.st.spd-q.st.def)/160,.35,.85)){this.dribble(o,{x:Math.max(9,o.x-15),y:lerp(o.y,32,.35),t:0,max:2});this.feint(o,q,o.run)}
},
dribble(p,run){if(this.dribbler)this.dribbler.run=null;this.dribbler=p;if(p)p.run=run},
counter(o){
  this.startPlay('atk');this.steps=-1;this.from=0;this.beat=.35;this.shield();this.break(o);
  if(this.said<=0)this.say('¡Contra!');
},
traitOf(p){const {sho=50,pas=50,spd=50}=p.st;return sho>=pas&&sho>=spd?'fire':spd>=pas?'bolt':'wind'},
heat(by){if(this.drill||this.special)return;const was=this.fury;this.fury=clamp(was+by,0,1);if(was<1&&this.fury==1&&this.o.onPlay)this.o.onPlay('fury',this)},
warm(o){
  const b=this.ball,was=this.heldBy;
  if(b.gone!=null){this.heldBy=null;return}
  if(!o||o===was)return;
  this.heldBy=o;if(!was||o.t)return;
  const live=this.mode=='fast'?FURY.calm:1;
  if(was.t)this.heat(o.gk?FURY.save:FURY.win*live);else if(!o.gk)this.heat(FURY.pass*live);
},
unleash(k){this.special={k,gone:false,broke:false,t:null};this.o.onPlay&&this.o.onPlay('charge',this)},
watchSpecial(dt){
  const s=this.special,b=this.ball;if(!s)return;
  if(s.gone||s.broke){if((s.left-=dt)<=0)this.special=null;return}
  if(s.t==null){if(!this.aim)Object.assign(s,{gone:true,left:.6});return}
  s.t+=dt;const flown=this.ctrl&&this.ctrl.wind?false:s.t>FURY.hold;
  if(flown&&(this.cele>0||b.gone!=null||b.owner||!b.shot)){Object.assign(s,{broke:true,left:1.4});sfx('glass')}
},
break(o){this.team(0).filter(p=>!p.gk&&p!==o).sort((a,c)=>c.x-a.x).slice(0,3).forEach(p=>{p.go=3.5})},
watchShot(o){
  const b=this.ball,live=!o&&b.shot&&b.last==1&&b.vx<0&&b.gone==null&&b.inGoal<0;
  if(!live){this.parry=null;return}
  if(this.parry||this.save||b.x<3.8||b.x>52)return;
  const to=this.onFrame();if(!to){this.eye=null;return}
  const lvl=this.o.away.lvl||0,side=Math.random()<.5?-1:1;
  this.kept=true;this.parry={y:to.y,h:tall(to.z),x0:b.x,y0:b.y,flight:to.t,pick:null,real:0,wait:Math.max(SAVE.least,(SAVE.wait-lvl*SAVE.rush)*clamp(to.t/.75,.72,1.1)),off:[side*(2+Math.random()*2),(Math.random()-.3)*1.6],hand:{y:32,h:2.4},moved:false};
  if(!this.eye||this.eye.k!='save'){this.eye={k:'save',x:b.x,y:b.y};this.lens||(this.cut=true)}this.eye.over=0;this.hush();this.tellT=0;this.o.onTell&&this.o.onTell('');this.tempo=this.parryTempo();
  this.o.onPlay&&this.o.onPlay('parry',this);
},
openLane(from,most){
  const dx=2-from.x,dy=32-from.y,d=hyp(dx,dy)||1,nx=-dy/d,ny=dx/d;
  this.team(0).forEach(q=>{if(q.gk||q.out)return;const along=((q.x-from.x)*dx+(q.y-from.y)*dy)/d,off=(q.x-from.x)*nx+(q.y-from.y)*ny,room=4.2;if(along<-2||Math.abs(off)>room)return;const push=clamp((off<0?-1:1)*room-off,-most,most);q.x=clamp(q.x+nx*push,3,W-3);q.y=clamp(q.y+ny*push,3,H-3)});
},
roomFor(gk,far=5.5){this.ps.forEach(q=>{if(q===gk||q.out)return;const dx=q.x-gk.x,dy=q.y-gk.y,d=hyp(dx,dy)||1;if(d<far){q.x=clamp(gk.x+Math.max(Math.abs(dx)/d,.5)*(gk.t?-1:1)*far,3,W-3);q.y=clamp(gk.y+dy/d*far,3,H-3)}})},
onFrame(){
  const b=this.ball,y0=G0+.9,y1=G1-.9;let to=this.flight(SAVE.line);
  for(let n=0;n<14&&(!to||to.y<y0||to.y>y1||tall(to.z)>MOUTH.h-.6);n++){
    if(!to){b.vx*=1.08;b.vy*=1.08}else{if(to.y<y0||to.y>y1)b.vy+=(clamp(to.y,y0,y1)-to.y)/Math.max(.1,to.t)*1.05;if(tall(to.z)>MOUTH.h-.6)b.vz-=.7}
    to=this.flight(SAVE.line);
  }
  return to;
},
parryTempo(){const a=this.parry,left=Math.max(.02,(this.ball.x-2.6)/Math.max(1,-this.ball.vx)),rest=a.pick?Math.min(a.wait-a.at,SAVE.leap)-(a.real-a.at):a.wait-a.real;return clamp(left/Math.max(.12,rest),a.pick?.2:.05,a.pick?.85:.7)},
parryRing(){const a=this.parry,k=clamp(a.real/(a.wait*Math.min(.9,SAVE.clear+(this.o.away.lvl||0)*.025)),0,1),u=1-k*k*(3-2*k),edge=Math.max(.6,lerp(SAVE.good*.62,3.4,u)-.9);return{y:clamp(a.y+a.off[0]*u,G0+edge,G1-edge),h:clamp(a.h+a.off[1]*u,.8,MOUTH.h-.5),r:lerp(SAVE.good*.62,3.4,u)}},
parryHand(at,y){
  const a=this.parry,q=this.lens&&at?this.lens.mouth(at.x,at.y,SAVE.line):null;
  if(q)a.want={y:clamp(q.y,G0,G1),h:clamp(q.h,.7,MOUTH.h)};else if(!this.lens)a.want={y:clamp(y,G0,G1),h:a.h};
  a.moved=true;
},
parryPick(){
  const a=this.parry;if(!a||a.pick||this.save)return false;
  const {y,h}=a.hand,miss=hyp(y-a.y,(h-a.h)*.7),lvl=this.o.away.lvl||0,good=SAVE.good-lvl*SAVE.shy,lucky=lvl<4&&miss<good+.4&&Math.random()<.5,ok=miss<good||lucky;
  a.at=a.real;a.pick={y,h};this.save={ok,sure:ok,tip:miss>SAVE.held,toward:y,up:Math.max(0,(h-.5)/MOUTH.lift),miss};
  this.o.onPlay&&this.o.onPlay('dive',this);return true;
},
decide(p){
  this.eye=null;this.calmT=0;if(p.set&&this.team(0).filter(q=>!q.gk).length<2)p.set=null;
  p.run=null;this.ctrl=p;this.deciding=true;this.tempo=Math.min(this.tempo,PLAY.speed.atk);this.sel=null;this.press=null;this.aim=null;this.dim=Math.max(this.dim,.01);
  if(!this.drill&&!this.team(0).some(q=>!q.gk&&q!==p&&q.x>p.x+4))this.break(p);this.owed=false;this.steps++;this.offers=this.bestMates(p);if(this.keyed)this.sel=this.offers[0]||null;this.fit=this.framing(p);this.peek={x:0,y:0};
  this.o.onPlay&&this.o.onPlay('decide',this);
},
decideHead(p){
  if(this.drill&&this.drill.k=='pass'){this.drill.got=p;this.endDrill(true);return}
  p.run=null;this.ctrl=p;this.deciding=true;this.sel=null;this.press=null;this.owed=false;this.fit=this.framing(p);this.peek={x:0,y:0};this.offers=[];p.fx=1;p.fy=0;this.ball.z=Math.max(this.ball.z,3);
  const gk=this.team(1).find(q=>q.gk);if(gk)Object.assign(gk,{x:97.6,y:32+clamp((p.y-32)*.35,-3,3),vx:0,vy:0,act:null});
  this.aim={y:this.farPost(),z:1,t:0,head:true};this.ink=null;this.o.onPlay&&this.o.onPlay('head',this);
},
farPost(){const gk=this.team(1).find(q=>q.gk);return gk&&gk.y>32?27.4:36.6},
bestMates(p){const near=q=>hyp(W-q.x,32-q.y);const every=this.team(0).filter(q=>!q.gk&&q!==p&&!q.out),close=every.filter(q=>(p.x-q.x)*.83+(q.y-p.y)*.56<PLAY.far&&hyp(q.x-p.x,q.y-p.y)<PLAY.see),free=p.set||this.drill||!close.length?every:close,apart=free.filter(q=>{const d=hyp(q.x-p.x,q.y-p.y);return d>5&&(d>9||Math.abs((q.x-p.x)*.56+(q.y-p.y)*.83)>2)}),all=(apart.length?apart:free).map(q=>{const to=this.meetSpot(p,q);return{q,to,way:Math.atan2(to.y-p.y,to.x-p.x),w:(near(p)-near(to))*.035-this.laneRisk(p,q)*1.3}}),list=[];
  const same=(a,c)=>Math.abs(Math.atan2(Math.sin(a.way-c.way),Math.cos(a.way-c.way)))<PLAY.apart;
  while(all.length&&list.length<PLAY.offers){all.sort((a,c)=>c.w-(list.some(o=>same(o,c))?.9:0)-a.w+(list.some(o=>same(o,a))?.9:0));list.push(all.shift())}
  return list.filter((o,i)=>!list.some((v,j)=>j<i&&hyp(v.q.x-o.q.x,v.q.y-o.q.y)<7)).map(o=>o.q)},
mark(p,x,y,k,to,risk=0){this.trail={x0:p.x,y0:p.y,x,y,k,to,risk,t:k=='run'?3:1.6}},
canAim(p){return !(this.drill&&this.drill.k!='shot')&&!p.set&&p.x>=PLAY.aimFrom&&this.mouthSeen(p)>=PLAY.sliver},
mouthSeen(p){const x=Math.max(.5,W-p.x);return Math.atan2(G1-p.y,x)-Math.atan2(G0-p.y,x)},
sights(p){
  if(this.guard)return this.guard.picks.flatMap(q=>[[q.x,q.y,5.4],[q.x,q.y,0]]).concat([[Math.max(4,this.guard.o.x-14),32,0],[this.guard.o.x,this.guard.o.y,0],[this.guard.o.x,this.guard.o.y,6]]);
  const list=[[p.x,p.y,6],[p.x,p.y,0]],goal=[[W+1,G0,BAR+1],[W+1,G1,0],[W+1,G1,BAR]];
  if(!p.set){const tall=this.cv.clientHeight>this.cv.clientWidth,side=tall?PLAY.side*.66:PLAY.side,far=Math.min(W+1,p.x+PLAY.see*(tall?.55:1)),mid=Math.min(W-4,p.x+14);list.push([far,p.y,0],[mid,Math.max(4,p.y-side),0],[mid,Math.min(H-3,p.y+side),0])}
  if(p.set=='corner'||this.canAim(p)||!p.set&&p.x+PLAY.see>W&&this.cv.clientHeight<=this.cv.clientWidth)list.push(...goal);
  this.team(0).forEach(q=>{if(!q.gk&&q!==p&&((this.offers||[]).includes(q)||p.set&&hyp(q.x-p.x,q.y-p.y)<36))list.push([q.x,q.y,5.4],[q.x,q.y,0])});
  return list;
},
framing(p){
  const spots=this.sights(p),xs=spots.map(q=>q[0]),ys=spots.map(q=>q[1]);
  return[Math.min(...xs)-6,Math.min(...ys)-6,Math.max(...xs)+4,Math.max(...ys)+4];
},
follow(cw,ch){
  const f=this.finger,s=this.press,p=this.ctrl,dt=(this.frames||1)/60;
  if(!f||!s||!s.moved||s.from=='goal'||p.set||!this.lens)return this.peek;
  const edge=Math.min(72,cw*.12),dir=(v,size)=>v<edge?(v-edge)/edge:v>size-edge?(v-size+edge)/edge:0,far=hyp(s.x-p.x,s.y-p.y)<THRU.most;
  const dx=clamp(dir(f.x,cw),-1,1),dy=clamp(dir(f.y,ch),-1,1),goes=(v,d,size)=>d<0?v>2:v<size-2;
  const [along,across]=ch>cw?[-dy,dx]:[dx,dy];
  if(far&&along&&goes(s.x,along,W))this.peek.x=clamp(this.peek.x+along*46*dt,-44,44);
  if(far&&across&&goes(s.y,across,H))this.peek.y=clamp(this.peek.y+across*34*dt,-36,36);
  const spot=this.lens.ground(f.x,f.y);this.keyMove(spot.x,spot.y,true,undefined,f);
  return this.peek;
},
narrate(o){
  if(!o||o===this.prevOwn)return;
  const was=this.prevOwn;this.prevOwn=o;
  if(!was||this.told||this.tellT>0||o.set||Math.random()<(was.t==o.t?.94:.45))return;this.told=true;
  const a=shortN(was,this),b=shortN(o,this),s=this.T[1].short;
  this.tell(o.gk?TELL.keeper(b):was.t==o.t?(o.t?TELL.theirs(a,b,s):TELL.pass(a,b)):o.t?TELL.lost(a,b,s):TELL.won(a,b));
},
airRisk(at){return clamp(CORNER.duel-this.nearest(this.team(1).filter(q=>!q.gk&&!q.out),at.x,at.y)[1]*.08,0,1)},
duel(at,risk){return risk>.3&&Math.random()<risk*CORNER.lose?this.nearest(this.team(1).filter(o=>!o.gk&&!o.out),at.x,at.y)[0]:null},
laneRisk(p,mate){return p.set=='corner'?this.airRisk(mate):this.riskTo(p,this.meetSpot(p,mate),this.crosses(p,mate))},
riskTo(p,to,cross){
  const dx=to.x-p.x,dy=to.y-p.y,d=hyp(dx,dy),high=cross||d>26,v=clamp(d*1.25+17,22,44)*.85,over=cross?clamp(d*1.05+8,16,30):clamp(d*.95+9,20,38),up=u=>{const t=d*u/over,all=d/over;return GRAV*t*(all*(cross?1.02:.92)-t)/2+(cross?1.8*u:0)};let room=9;
  this.team(1).forEach(o=>{for(let u=.1;u<1.01;u+=.1){if(high&&up(u)>1.7)continue;room=Math.min(room,hyp(o.x-p.x-dx*u,o.y-p.y-dy*u)-1.4-(5+u*2)*(.1+d*u/v))}});
  return clamp(room>0?.5-room*.2:.5-room*.1,0,1)*(cross?.55:high?.8:1);
},
crosses(p,q){return p.set=='corner'||!p.set&&p.x>80&&Math.abs(p.y-32)>13&&Math.abs(W-q.x)<20&&Math.abs(q.y-32)<14},
playPass(q){if(this.aim&&this.aim.head){this.playShot(this.aim.y,this.aim.z);return}q.go=0;const p=this.ctrl,to=this.meetSpot(p,q);this.from=Math.min(this.from,q.x-PLAY.room);this.mark(p,to.x,to.y,'pass',q,this.laneRisk(p,q));this.resume();this.o.onPlay&&this.o.onPlay('pass',this);p.go=1.5;const nod=p.set=='corner'?this.duel(q,this.trail.risk):null;if(this.crosses(p,q))this.cross(p,q);else this.pass(p,q);this.ball.nod=nod;this.ball.sure=.3;if(this.trail.risk<=.3){this.ball.sure=2.4;this.lane={x0:p.x,y0:p.y,x1:to.x,y1:to.y};if(q.meet&&!this.crosses(p,q)){q.line={x0:p.x,y0:p.y,x1:q.meet.x,y1:q.meet.y};q.meetT=1.7}}},
runEnd(x,y){const p=this.ctrl,d=hyp(x-p.x,y-p.y)||1,k=Math.min(1,PLAY.maxRun/d);return{x:clamp(p.x+(x-p.x)*k,3.2,W-3.2),y:clamp(p.y+(y-p.y)*k,3.2,H-3.2)}},
playRun(x,y){
  const p=this.ctrl;if(p.set||this.aim&&this.aim.head)return false;
  const to=this.runEnd(x,y);
  this.mark(p,to.x,to.y,'run');this.trail.t=99;this.resume();this.shield(RUN.clear);p.hold=0;
  p.run={x:to.x,y:to.y,t:0,max:hyp(to.x-p.x,to.y-p.y)/3.5+2.5};
  this.o.onRun&&this.o.onRun();this.o.onPlay&&this.o.onPlay('run',this);return true;
},
steer(x,y,reach,at){
  const p=this.ctrl;if(!p||!p.run||this.ball.owner!==p)return false;
  if(this.overGoal(x,y,0,at)){this.decide(p);return this.startAim()}
  const mate=this.pointAt(x,y,reach,at);if(mate){this.playPass(mate);return true}
  if(hyp(x-p.x,y-p.y)<RUN.halt)return this.brake();
  const to=this.runEnd(x,y);this.mark(p,to.x,to.y,'run');this.trail.t=99;
  Object.assign(p.run,{x:to.x,y:to.y,t:.2,held:0,max:hyp(to.x-p.x,to.y-p.y)/3.5+2.5});if(p.run.cut)p.run.cut.to=to;
  this.o.onPlay&&this.o.onPlay('run',this);return true;
},
brake(){const p=this.ctrl;if(!p||!p.run||this.ball.owner!==p||p.run.t<.2)return false;this.decide(p);return true},
overGoal(x,y,room=0,at){
  if(this.ctrl.set)return false;
  if(this.lens&&at){const q=[[G0,0],[G1,0],[G0,MOUTH.h],[G1,MOUTH.h]].map(([v,h])=>this.lens.P(W,v,h)),xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),r=12+room*5;return at.x>Math.min(...xs)-r&&at.x<Math.max(...xs)+r&&at.y>Math.min(...ys)-r&&at.y<Math.max(...ys)+r}
  return x>Math.max(W-3-room,this.ctrl.x+1)&&y>G0-5-room&&y<G1+5+room},
startAim(){
  const p=this.ctrl;
  if(!this.canAim(p)){this.o.onPlay&&this.o.onPlay('far',this);return false}
  const far=hyp(W-p.x,32-p.y)||1,fx=p.fx=(W-p.x)/far,fy=p.fy=(32-p.y)/far,tee={x:p.x+fx*1.15,y:p.y+fy*1.15,fx,fy,from:[p.x,p.y]};
  this.ball.x=tee.x;this.ball.y=tee.y;p.x=tee.x-fx*RUNUP.back+fy*RUNUP.side;p.y=tee.y-fy*RUNUP.back-fx*RUNUP.side;p.vx=p.vy=0;
  const gk=this.team(1).find(q=>q.gk);this.team(1).forEach(q=>{if(q.gk||q.x<tee.x+far*NEAR||q.x>W+1)return;const u=(q.x-tee.x)/(W-tee.x||1),lo=lerp(tee.y,G0-2.2,u),hi=lerp(tee.y,G1+2.2,u);if(q.y>lo&&q.y<hi)q.y=q.y-lo<hi-q.y?lo:hi});if(gk&&hyp(gk.x-tee.x,gk.y-tee.y)<5){gk.x=Math.max(gk.x,Math.min(W-.6,tee.x+fx*5));gk.y=clamp(tee.y+fy*5,G0+2,G1-2)}
  this.aim={y:this.farPost(),z:.9,t:0,tee,keys:!!this.keyed};this.ink=null;this.sel=null;this.press=null;
  if(this.fury>=1||this.drill&&DRILL[this.drill.k].list[this.drill.i].fury)this.unleash(this.traitOf(p));
  this.o.onPlay&&this.o.onPlay('aim',this);return true;
},
dropAim(){if(!this.aim||this.aim.head||this.drill)return;[this.ctrl.x,this.ctrl.y]=this.aim.tee.from;this.aim=null;this.press=null;this.o.onPlay&&this.o.onPlay('decide',this)},
kickNow(pow=.5){const a=this.aim;if(!this.deciding||!a||a.t<.25)return false;this.playShot(a.y,a.z,{pow});return true},
inkPow(path){
  const a=path[0],i=path.findIndex(q=>hyp(q.x-a.x,q.y-a.y)>4);if(i<0)return 0;
  let len=0,end=i;for(let n=1;n<path.length;n++){const step=hyp(path[n].x-path[n-1].x,path[n].y-path[n-1].y);len+=step;if(step>1.5)end=n}
  const time=Math.max(.05,(path[end].t-path[Math.max(0,i-1)].t)/1000),v=len/time/Math.min(this.cv.clientWidth,this.cv.clientHeight);
  return clamp(Math.log(v/INK.slow)/Math.log(INK.fast/INK.slow),0,1);
},
inkBend(path,to){
  const a=path[0],z=path[path.length-1],dx=z.x-a.x,dy=z.y-a.y,len=hyp(dx,dy)||1;
  const off=path.reduce((most,q)=>{const d=((q.y-a.y)*dx-(q.x-a.x)*dy)/len/len;return Math.abs(d)>Math.abs(most)?d:most},0),far=hyp(W-this.ball.x,32-this.ball.y);
  if(Math.abs(off)<INK.flat)return 0;
  let amount=Math.abs(off)*far*INK.bend;
  if(this.lens&&to){
    const b=this.ball,mx=lerp(b.x,W,.5),my=lerp(b.y,to.y,.5),h=tall(to.z*.5+.5),[x0,y0]=this.lens.P(mx,my,h),[x1,y1]=this.lens.P(mx,my+1,h);
    amount=Math.abs(off)*len/Math.max(1,Math.abs(((y1-y0)*dx-(x1-x0)*dy)/len));
  }
  let bow=Math.sign(off)*clamp(Math.abs(off)/INK.flat-1,0,1)*Math.min(amount*INK.ride,INK.most,far*.3);
  if(this.lens&&to){
    const b=this.ball,ball=this.cv.clientWidth*.02,ends=[this.lens.P(b.x,b.y,.5)[0],this.lens.P(W,to.y,tall(to.z))[0]],xs=[...path.map(q=>q.x),...ends],lo=Math.max(24,Math.min(...xs)-ball),hi=Math.min(this.cv.clientWidth-24,Math.max(...xs)+ball);
    const strays=k=>[.2,.35,.5,.65,.8,.9].some(u=>{const [x]=this.lens.P(lerp(b.x,W,u),lerp(b.y,to.y,u)+k*4*u*(1-u),tall(to.z*u));return x<lo||x>hi});
    for(let n=0;n<14&&strays(bow);n++)bow*=.86;
  }
  return bow;
},
towardGoal(a,z){
  const [gx,gy]=this.mouthAt(32,2.5),dx=z.x-a.x,dy=z.y-a.y,ux=gx-a.x,uy=gy-a.y;
  return a.y-z.y>=Math.max(8,hyp(dx,dy)*.2)||a.y-z.y>-4&&(dx*ux+dy*uy)/((hyp(dx,dy)||1)*(hyp(ux,uy)||1))>.8;
},
inkEnd(a,z){
  const head=this.aim&&this.aim.head;let spot=null,low=null;
  if(head){const q=this.mouthRaw(z.x,z.y);if(q&&q.h>-1.5)spot={y:q.y,h:Math.max(q.h,.55)}}
  else{
  const q=this.mouthRaw(z.x,z.y),[bx,by]=this.ballAt();if(hyp(z.x-bx,z.y-by)<INK.least)return null;if(q&&q.y>G0-1.2&&q.y<G1+1.2&&q.h>-1&&q.h<MOUTH.h+1)spot={y:q.y,h:Math.max(q.h,.55)};
  else if(!this.towardGoal(a,z))return null;
  else
  for(let k=1;k<16;k*=1.04){const q=this.mouthRaw(a.x+(z.x-a.x)*k,a.y+(z.y-a.y)*k);if(q&&q.y>G0&&q.y<G1&&q.h>-1.6)low={y:q.y,h:.55};if(q&&q.h>.55){spot=low&&(q.y<G0||q.y>G1)?low:q;break}if(q&&q.h>-.2&&k==1){spot={y:q.y,h:.55};break}}
  }
  spot=spot||low;if(!spot)return null;
  const [y0,y1]=MOUTH.y,top=MOUTH.h-.5,out=spot.y<y0?spot.y-y0:spot.y>y1?spot.y-y1:0;
  const y=Math.abs(out)<=INK.over?clamp(spot.y,y0+.15,y1-.15):clamp(spot.y,G0-9,G1+9),h=spot.h>top&&spot.h<=MOUTH.h+INK.over?top:Math.min(spot.h,9);
  return{y,z:Math.max(MOUTH.z[0],(h-.5)/MOUTH.lift)};
},
inkShot(path){
  const a=path[0],z=path[path.length-1];if(hyp(z.x-a.x,z.y-a.y)<INK.least)return null;
  const to=this.inkEnd(a,z);return to&&{...to,pow:this.inkPow(path),bend:this.inkBend(path,to)};
},
aimError(p,pow){const [,near]=this.nearest(this.team(1).filter(q=>!q.gk),p.x,p.y);const d=hyp(W-p.x,32-p.y);return (.02+(1-p.st.sho/100)*.06+Math.max(0,d-14)*.0012+Math.max(0,d-25)*.0055+(near<3?.03:0))*(.65+pow*.6)+Math.max(0,pow-STRIKE.wild)*.55},
looseBy(p,pow){const [,near]=this.nearest(this.team(1).filter(q=>!q.gk&&!q.out),p.x,p.y);return ((LOOSE.base+pow*pow*LOOSE.pow)*(1.25-p.st.sho/100*LOOSE.skill)+(near<3?LOOSE.near:0))*(this.special?FURY.sure:1)},
aimSpread(p){const [,near]=this.nearest(this.team(1).filter(q=>!q.gk),p.x,p.y),d=hyp(W-p.x,32-p.y);return .24+(1-p.st.sho/100)*.8+Math.max(0,d-12)*.036+(near<3?.25:0)+(this.aim&&this.aim.head?.2:0)},
shotSpeed(p,pow=.5){return this.aim&&this.aim.head?28+p.st.sho*.08+pow*6:lerp(...INK.v,pow)+p.st.sho*.12},
curlOf(p,y){return Math.sign(y-32)*clamp((Math.abs(y-32)-1)/2,0,1)*clamp((W-p.x-10)*.1,0,1.3)},
launch(to,v){
  const b=this.ball,dx=W-b.x,dy=to.y-b.y,z0=b.owner?.05:Math.max(.05,b.z),d=hyp(dx,dy)||1,k=-Math.log(.9),t=-Math.log(1-Math.min(.6,k*d/v))/k;
  const [vz,g]=this.arc(z0,to.z,t);to.g=g;return[dx/d*v,dy/d*v,vz,t,z0,g];
},
playShot(y,z,{pow=.5,bend,met}={}){
  this.outcome=0;
  if(!this.aim&&!this.startAim())return false;
  if(this.aim.head&&!met){if(!this.aim.nod){this.aim.nod={y,z,pow,left:.12};this.ctrl.act={k:'head',t:0,d:.6};this.press=null;this.o.onPlay&&this.o.onPlay('go',this)}return}
  const p=this.ctrl,{head,tee}=this.aim,curl=head?0:bend??this.curlOf(p,y),gk=this.team(1).find(q=>q.gk),at=tee||p;
  const aim={y,z:Math.max(.06,z),power:!head&&this.special?this.special.k:null,v:this.shotSpeed(p,pow)*(!head&&this.special?FURY.speed:1),x:at.x,far:hyp(W-at.x,32-at.y),gk:gk?gk.y:32,head,pow,bend:curl};
  this.sight=this.aim.keys?{...this.aim,t:RUNUP.time+.15}:null;this.owed=true;this.said=0;this.shotT=0;this.fired=this.playT;this.mark(p,W,y,'shot');this.resume();p.fx=1;p.fy=0;
  this.eye={k:'aim',p,x:at.x,y:at.y,head:head&&[this.ball.x,tall(this.ball.z),this.ball.y],sent:true};const [vx,vy,vz,time]=this.launch(aim,aim.v);this.slowed=clamp(time/(lerp(...FLY.show,pow)*clamp(aim.far/20,.75,1.6)),.3,.95);if(head)this.tempo=this.slowed;this.curl=curl;this.shotPow=pow;this.shotFar=aim.far;this.shake=RM?0:.05+pow*.15+(aim.power?.2:0);
  this.kick(p,vx,vy,vz,true,head);this.ball.target=null;if(p.wind){p.wind.aim=aim;if(tee){p.wind.tee=tee;p.wind.from=[p.x,p.y];p.wind.t=p.wind.w=RUNUP.time;p.act.w=RUNUP.time;p.act.tee={x:tee.x,y:tee.y};p.act.d=RUNUP.time+.3}}
  if(aim.power){this.fury=0;this.special.t=0;this.stuck=RM?.3:FURY.hold;this.o.onPlay&&this.o.onPlay('power',this)}
  else if(!head)this.heat(FURY.shot);
  if(head){this.ball.header=true;this.ball.strike=aim;this.ball.grav=aim.g;p.act=p.act&&p.act.k=='head'?{...p.act,d:p.act.t+.42}:{k:'head',t:.12,d:.54};p.hc=this.time+.6;sfx('head')}
},
mouthAt(y,h){
  if(this.lens)return this.lens.P(W,y,h);
  const cw=this.cv.clientWidth,ch=this.cv.clientHeight,w=Math.min(cw*.66,(ch-170)*2);return[cw/2+(y-32)/(G1-G0)*w,ch/2+w*.2-h/(G1-G0)*w];
},
mouthRaw(x,y){
  if(this.lens)return this.lens.mouth(x,y);
  const [x0,y0]=this.mouthAt(32,0),w=this.mouthAt(33,0)[0]-x0;return{y:32+(x-x0)/w,h:(y0-y)/w};
},
ballAt(){
  if(this.lens){const b=this.ball;return this.lens.P(b.x,b.y,this.aim&&this.aim.head?tall(b.z):.5)}
  return[this.cv.clientWidth/2,this.cv.clientHeight-46];
},
guardAt(x,y,reach,at){const g=this.guard,tip=this.guardGoes(g.o);if(this.lens&&at){const [tx,ty]=this.lens.P(tip.x,tip.y,0);const wide=Math.max(34,Math.abs(this.lens.P(tip.x+1.4,tip.y+2,0)[0]-tx)*1.1);if(hyp(at.x-tx,(at.y-ty)*1.5)<wide)return g.o;return this.touched(g.picks,at,REACH.guard)}if(hyp(x-tip.x,y-tip.y)<2.6)return g.o;let best=null,near=reach;this.guard.picks.forEach(q=>{const up=q.y-y,d=hyp(x-q.x,up>0?Math.max(0,up-3.5):up);if(d<=near){near=d;best=q}});return best},
touched(list,at,reach){
  let best=null,near=reach;
  list.forEach(q=>{const [ax,ay]=this.lens.P(q.x,q.y,0),[bx,by]=this.lens.P(q.x,q.y,5.8),k=clamp(((at.x-ax)*(bx-ax)+(at.y-ay)*(by-ay))/(hyp(bx-ax,by-ay)**2||1),0,1),d=hyp(at.x-lerp(ax,bx,k),at.y-lerp(ay,by,k))-hyp(bx-ax,by-ay)*.16;if(d<=near){near=d;best=q}});
  return best;
},
pointAt(x,y,reach,at){
  if(this.lens&&at)return this.touched(this.team(0).filter(q=>!q.gk&&q!==this.ctrl&&!q.out),at,reach<=2.8?REACH.drag:REACH.tap);
  let best=null,near=reach;
  this.team(0).forEach(q=>{if(q.gk||q===this.ctrl||q.out)return;const up=q.y-y,d=hyp(x-q.x,up>0?Math.max(0,up-3.5):up);if(d<=near){near=d;best=q}});
  return best;
},
keyDown(x,y,reach=4,at){
  if(this.cele>0){this.endParty();return}
  if(this.parry&&!this.deciding){if(!this.parry.pick){this.parry.held=true;this.parry.go=false;this.parryHand(at,y)}return}
  if(this.guard){const q=this.guardAt(x,y,reach+2,at);if(q)this.guardPick(q);return}
  if(this.aim){if(this.aim.t>.25&&at&&!this.aim.nod)this.press={from:'ink',path:[{x:at.x,y:at.y,t:at.t??performance.now()}]};return}
  if(!this.deciding){this.steer(x,y,reach,at);return}
  const goal=this.overGoal(x,y,0,at),mate=goal?null:this.pointAt(x,y,reach,at);
  this.press={x,y,at,moved:false,mate,first:mate,from:goal?'goal':mate?'mate':'grass',t:0};this.sel=mate;
},
keyMove(x,y,far,reach=2.8,at){
  if(this.parry&&!this.deciding){if(this.parry.held&&!this.parry.pick)this.parryHand(at,y);return}
  const s=this.press;if(!s||!this.deciding)return;
  if(this.aim){if(at&&s.path)s.path.push({x:at.x,y:at.y,t:at.t??performance.now()});return}
  s.x=x;s.y=y;s.at=at||s.at;if(!far)return;
  s.moved=true;
  if(s.from=='goal')return;
  const q=this.pointAt(x,y,reach,at);if(q!==s.mate){s.mate=q;s.t=0}this.sel=q;
},
keyUp(){
  if(this.parry&&this.parry.held){const a=this.parry;a.held=false;if(a.want&&hyp(a.want.y-a.hand.y,a.want.h-a.hand.h)>.15)a.go=true;else this.parryPick();return}
  const s=this.press,p=this.ctrl,plan=this.drawnPass();this.press=null;this.finger=null;this.peek={x:0,y:0};if(!s||!this.deciding)return;
  if(this.aim){
    const path=s.path;if(!path)return;
    const shot=this.inkShot(path),[a]=path;
    if(shot){this.ink={path,pow:shot.pow,t:this.aim.head?.14:.45};const r=this.looseBy(p,shot.pow),slip=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.2*r;this.playShot(shot.y+slip(),shot.z+slip()/MOUTH.lift,shot)}
    else if(!this.aim.head&&!this.drill&&hyp(a.x-this.exitAt()[0],a.y-this.exitAt()[1])<34)this.dropAim();
    else this.o.onPlay&&this.o.onPlay(this.aim.head?'head':'aim',this);
    return;
  }
  if(s.from=='goal'){if(this.overGoal(s.x,s.y,4,s.at))this.startAim();return}
  this.sel=null;
  if(s.mate){this.playPass(s.mate);return}
  if(s.moved){if(plan)this.playSpace(plan);return}
  if(s.from=='mate')return;
  if(hyp(s.x-p.x,s.y-p.y)>2.5&&!this.playRun(s.x,s.y))this.o.onPlay&&this.o.onPlay('set',this);
},
freeSpot(q){
  let best=null;for(let far=8;far<17;far+=2)for(let turn=-1;turn<1.1;turn+=.25){const x=clamp(q.x+Math.cos(turn)*far,3,W-6),y=clamp(q.y+Math.sin(turn)*far,4,H-4),room=this.nearest(this.team(1).filter(o=>!o.gk),x,y)[1],score=Math.min(room,6)*1.4-Math.abs(far-11)*.2-Math.abs(turn-Math.sign(32-q.y)*.2)*1.2-this.riskTo(this.ctrl,{x,y},false)*3;if(!best||score>best.score)best={x,y,score}}
  return{x:best.x,y:best.y};
},
drawnPass(){const s=this.press,p=this.ctrl,kept=s&&s.plan;if(kept&&kept.of===p&&hyp(s.x-kept.x,s.y-kept.y)<1.2)return kept.plan;const plan=this.sketch();if(s)s.plan={of:p,x:s.x,y:s.y,plan};return plan},
sketch(){const s=this.press,p=this.ctrl;return this.deciding&&!this.aim&&s&&s.moved&&!s.mate&&s.from!='goal'&&p.set!='throw'&&hyp(s.x-p.x,s.y-p.y)>THRU.least?this.spacePlan(p,s.x,s.y,s.first):null},
spacePlan(p,x,y,only){
  const l=hyp(x-p.x,y-p.y)||1,k=Math.min(1,THRU.most/l),to={x:clamp(p.x+(x-p.x)*k,2.5,W-2.5),y:clamp(p.y+(y-p.y)*k,2.5,H-2.5)},far=hyp(to.x-p.x,to.y-p.y);
  const need=q=>hyp(to.x-q.x,to.y-q.y)/(this.spd(q)*THRU.rush)+.12,list=this.team(0).filter(q=>!q.gk&&q!==p&&!q.out);if(!list.length)return null;
  const q=only||list.reduce((best,v)=>need(v)<need(best)?v:best),run=need(q),box=p.set=='corner'||p.x>80&&Math.abs(p.y-32)>13&&to.x>82&&Math.abs(to.y-32)<14,flat=this.riskTo(p,to,false),loft=box||flat>.45&&far>THRU.over;
  const theirs=Math.min(...this.team(1).filter(o=>!o.gk).map(o=>Math.max(0,hyp(o.x-to.x,o.y-to.y)-1.2)/this.spd(o)+.3)),race=clamp((run-theirs+.35)/1,0,1);
  return{q,to,far,run,loft,box,risk:Math.max(p.set=='corner'?this.airRisk(to):0,loft?this.team(1).some(o=>!o.gk&&hyp(o.x-p.x,o.y-p.y)<4&&(o.x-p.x)*(to.x-p.x)+(o.y-p.y)*(to.y-p.y)>0)?.4:.12:flat,race)};
},
playSpace({q,to,far,run,loft,risk}){
  const p=this.ctrl,a=Math.atan2(to.y-p.y,to.x-p.x),slow=-Math.log(lerp(.32,.55,this.grass)),fly=clamp(Math.max(run,far/34+.25),.5,1.9),drag=-Math.log(.9);
  const v=loft?far*drag/(1-Math.exp(-drag*fly)):clamp(slow*far/(1-Math.exp(-slow*run)),14,46);
  const nod=p.set=='corner'&&loft?this.duel(to,risk):null;this.mark(p,to.x,to.y,'pass',q,risk);this.resume();p.go=1.5;
  const g=Math.min(GRAV,8*THRU.top/(fly*fly));this.kick(p,Math.cos(a)*v,Math.sin(a)*v,loft?g*fly/2:0,false,false,loft?'lob':v<27?'tap':'pass');if(loft){if(p.wind)p.wind.g=g;else this.ball.grav=g}
  this.ball.target=q;q.go=0;q.fresh=true;q.meet=to;q.meetFrom={x:p.x,y:p.y};q.meetT=run+.8;q.rush=run+.4;if(p.wind)p.wind.to=to;this.ball.nod=nod;this.ball.sure=risk<=.3?run+1.2:.3;
  if(this.drill)this.drill.thru=true;
  this.o.onPlay&&this.o.onPlay('thru',this);
},
askGuard(o,will,mates){
  const lvl=this.o.away.lvl||0,way=q=>Math.atan2(q.y-o.y,q.x-o.x),apart=(a,b)=>Math.abs(Math.atan2(Math.sin(way(a)-way(b)),Math.cos(way(a)-way(b))));
  const run=Math.atan2(lerp(o.y,32,.4)-o.y,Math.max(6,o.x-8.5)-o.x),off=q=>Math.abs(Math.atan2(Math.sin(way(q)-run),Math.cos(way(q)-run))),list=mates||this.team(1).filter(q=>!q.gk&&q!==o&&hyp(q.x-o.x,q.y-o.y)>8.5&&hyp(q.x-o.x,q.y-o.y)<GUARD.see&&q.x<o.x+GUARD.behind&&off(q)>.5).sort((a,b)=>hyp(a.x,a.y-32)-hyp(b.x,b.y-32)).reduce((kept,q)=>kept.length<2&&kept.every(v=>apart(v,q)>.5)?[...kept,q]:kept,[]);
  if(!list.length)return false;
  const picks=[o,...list],goes=will||(Math.random()<(this.drill?.42:this.way.dribble?.62:this.way.id=='toque'?.24:.4)?o:anyOf(list)),other=anyOf(picks.filter(q=>q!==goes));
  this.guard={o,picks,will:goes,other,real:0,feint:lvl>=GUARD.feintFrom&&Math.random()<.5?GUARD.feint:0,wait:this.drill||this.o.practice?99:Math.max(3.4,GUARD.wait-lvl*.18)};
  this.guarded=this.asked=true;o.vx=o.vy=0;this.sel=this.keyed?o:null;this.fit=this.framing(o);this.peek={x:0,y:0};this.ctrl=this.ctrl||this.team(0).find(q=>!q.gk);
  this.o.onPlay&&this.o.onPlay('guard',this);return true;
},
guardGoes(q){const {o}=this.guard;return q===o?{x:Math.max(6,o.x-8.5),y:lerp(o.y,32,.4)}:q},
guardTell(){
  const g=this.guard;if(!g||g.real<GUARD.shown)return null;
  const fake=g.real<GUARD.shown+g.feint,to=this.guardGoes(fake?g.other:g.will),from=fake?GUARD.shown:GUARD.shown+g.feint,k=RM?1:clamp((g.real-from)/.5,0,1),d=hyp(to.x-g.o.x,to.y-g.o.y)||1,reach=Math.max(0,1-(to===g.o||!g.picks.includes(to)?.3:1.9)/d)*k*(2-k);
  return{run:!g.picks.includes(to),x:g.o.x+(to.x-g.o.x)*reach,y:g.o.y+(to.y-g.o.y)*reach};
},
guardPick(q){
  const g=this.guard;if(!g||g.real<.2)return false;
  const {o,will}=g,right=q===will,team=this.team(0).filter(v=>!v.gk),spot=this.guardGoes(will);this.guard=null;this.sel=null;this.playT=0;this.dim=0;this.faced=true;
  this.verdict={right,will,o};this.press=null;
  const near=(x,y,list=team)=>this.nearest(list,x,y)[0];
  if(will===o){
    this.dribble(o,{x:Math.max(9,o.x-16),y:lerp(o.y,32,.45),t:0,max:2.4});
    const mine=near(o.x-6,lerp(o.y,32,.2));if(right)mine.hunt={o,t:0};else this.feint(o,mine,o.run);
  }else if(right){
    let best=null;
    for(const v of team)for(let u=.35;u<.95;u+=.1){const at={x:lerp(o.x,will.x,u),y:lerp(o.y,will.y,u)},need=hyp(v.x-at.x,v.y-at.y)/(this.spd(v)*GUARD.rush);if(!best||need-u*.25<best.score)best={v,at,need,u,score:need-u*.25}}
    best.v.hunt={at:best.at,t:0};o.think=9;this.soon={t:Math.max(.12,best.need-hyp(will.x-o.x,will.y-o.y)*best.u/32),run:()=>{if(this.ball.owner===o){this.kick(o,(will.x-o.x),(will.y-o.y),0,false);this.guardPass(o,will)}}};
  }else{o.think=9;this.soon={t:.12,run:()=>{if(this.ball.owner===o)this.guardPass(o,will);will.think=.5}}}
  if(!right){this.danger=true;const lured=q&&q!==o?near(q.x,q.y,team.filter(v=>v!==(o.run&&o.run.cut||{}).q)):null;if(lured)lured.lure={x:q.x+1.6,y:q.y,t:1}}
  this.o.onPlay&&this.o.onPlay(right?'read':'missed',this);return true;
},
guardPass(o,to){o.wind=null;o.act=null;const save=this.err;this.err=0;this.pass(o,to);this.err=save;to.fresh=false},
nerve(){return Math.min(4,this.o.away.lvl||0)},
sought(o){return this.team(0).some(p=>p.hunt&&p.hunt.o===o)},
watchHunt(h){
  if(this.soon&&(this.soon.t-=h)<=0){const {run}=this.soon;this.soon=null;run()}
  const b=this.ball;
  this.team(0).forEach(p=>{
    if(p.lure&&(p.lure.t-=h)<=0)p.lure=null;
    const k=p.hunt;if(!k)return;k.t+=h;
    const loose=!b.owner&&b.last==1,theirs=b.owner&&b.owner.t==1;
    if(loose&&k.at&&this.verdict)b.skip=this.verdict.will;
    if(!loose&&!theirs||k.t>3){p.hunt=null;return}
    if(hyp(b.x-p.x,b.y-p.y)>(k.at&&theirs?0:k.o?2.3+Math.max(0,k.t-.35)*5:2.3)||b.z>2.4)return;
    const o=b.owner;if(o){const dx=o.x-p.x,dy=o.y-p.y,d=hyp(dx,dy)||1;o.vx=dx/d*15;o.vy=dy/d*15;p.vx=-dx/d*4;p.vy=(p.y<32?-1:1)*7;o.stun=.8;o.run=null;o.wind=null;o.act=null;if(this.dribbler===o)this.dribble(null)}
    this.shield(3);p.hunt=null;p.act={k:'kick',t:.02,d:.3,w:.05};if(!o){const l=hyp(b.vx,b.vy)||1;p.fx=-b.vx/l;p.fy=-b.vy/l;p.vx=7;p.vy=(p.y<32?1:-1)*3;p.go=1.4}Object.assign(b,{owner:p,last:0,target:null,shot:false,z:0});p.hold=0;p.fresh=false;this.soon=null;sfx('kick');if(!RM)this.shake=.08;
    this.said=0;this.say(this.verdict&&!this.verdict.right?`Te salvó ${shortN(p,this)}`:o?'¡Se la sacaste!':'¡Pase cortado!',true);
  });
},
keyCancel(){this.press=null;this.finger=null;this.peek={x:0,y:0};this.sel=null},
exitAt(){return[44,this.cv.clientHeight-44]},
keyHover(x,y,reach,at){
  if(this.parry)return true;
  if(this.guard){this.sel=this.guardAt(x,y,reach+2,at);return !!this.sel}
  if(!this.deciding||this.press)return false;
  if(this.aim)return !!at;
  this.goalOn=this.overGoal(x,y,0,at)&&this.canAim(this.ctrl);this.sel=this.goalOn?null:this.pointAt(x,y,reach,at);
  return !!(this.goalOn||this.sel);
},
toward(from,spots,[dx,dy]){
  const [x0,y0]=this.at(from.x,from.y);let best=null,score=-1e9;
  spots.forEach(v=>{const [x,y]=this.at(v.x,v.y),l=hyp(x-x0,y-y0)||1,dot=((x-x0)*dx+(y-y0)*dy)/l,s=dot-l/this.cv.clientWidth*.5;if(dot>.25&&s>score){score=s;best=v.q}});
  return best;
},
heading([dx,dy],p=this.ctrl){
  if(!this.lens)return[dx,dy];const [x,y]=this.lens.P(p.x,p.y,0),to=this.lens.ground(x+dx*40,y+dy*40),l=hyp(to.x-p.x,to.y-p.y)||1;
  return[(to.x-p.x)/l,(to.y-p.y)/l];
},
pickMate(dx,dy){
  const from=this.sel||this.ctrl,w=this.cv.clientWidth,h=this.cv.clientHeight,seen=q=>{const [x,y]=this.at(q.x,q.y);return x>8&&x<w-8&&y>8&&y<h-8},open=this.team(0).filter(q=>!q.gk&&!q.out&&q!==from&&q!==this.ctrl&&(this.offers.includes(q)||seen(q)));
  const best=this.toward(from,open.map(q=>({q,x:q.x,y:q.y})),[dx,dy]);
  if(best)this.sel=best;
},
at(x,y){const m=this.m;return this.lens?this.lens.P(x,y):[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]},
draw3(){
  const cv=this.cv,ctx=this.ctx,{cw,ch,d}=sizeCanvas(cv),B=this.ball;let s=1,cx=50,cy=32;
  if(this.key&&!this.demo)[s,cx,cy]=this.keyCam(cw,ch,s);
  else if(!this.demo){s=Math.max(cw/92,ch/TILT/58);const ahead=(B.owner?B.owner.t:B.last)===0?8:-3,hw=cw/s/2;this.cam.cx=lerp(this.cam.cx,clamp(B.x+B.vx*.25+ahead,Math.min(50,hw-8),Math.max(50,108-hw)),easeBy(.07,this.frames));this.cam.cy=lerp(this.cam.cy,clamp(B.y+B.vy*.2,20,44),easeBy(.07,this.frames));cx=this.cam.cx;cy=this.cam.cy}
  if(this.deciding)this.follow(cw,ch);
  const lens=GFX.frame(this,cv,{s,x:cx,y:cy});if(!lens)return false;
  this.lens=lens;this.por=false;this.m=[1,0,0,1,0,0];
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(d,0,0,d,0,0);
  if(!this.demo)this.drawOver(ctx,lens,cw,ch);return true;
},
drawOver(ctx,{P,scale},cw,ch){
  const c=this.ctrl,I=this.inp,now=performance.now(),fast=this.key&&this.mode=='fast';
  if(this.aimQ&&!this.key){const[x,y]=P(this.aimQ.x,this.aimQ.y);ctx.strokeStyle='#ffffffAA';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.ellipse(x,y,22,14,0,0,7);ctx.stroke();ctx.setLineDash([])}
  if(c&&I.charging&&I.held>(I.force?.04:TAP)&&this.ball.owner===c){const k=this.kickPlan(c),[ax,ay]=k.shot?P(W,k.aim,3):P(this.ball.x+k.dir.x*14,this.ball.y+k.dir.y*14),[bx,by]=P(this.ball.x,this.ball.y);ctx.strokeStyle='#ffd23fCC';ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(ax,ay);ctx.stroke();ctx.setLineDash([])}
  this.ps.forEach(p=>{if(!(p.stun>0)||p.out)return;const[x,y]=P(p.x,p.y,2);ctx.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=now/180+i*2.1;ctx.beginPath();ctx.arc(x+Math.cos(a)*16,y-12+Math.sin(a)*5,3,0,7);ctx.fill()}});
  const keeps=this.key&&!this.deciding&&this.cele<=0&&!(this.seated>.02)&&!this.pov()&&this.ball.owner;
  if(keeps&&!keeps.gk&&!keeps.out){const[x,top]=P(keeps.x,keeps.y,7.1);ctx.beginPath();ctx.moveTo(x,top+5);ctx.lineTo(x-9,top-9);ctx.lineTo(x+9,top-9);ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#2b2550';ctx.stroke();ctx.fillStyle=keeps.t?'#ff4a3d':'#ffd23f';ctx.fill()}
  if(c&&(!this.key||this.deciding)&&!fast&&this.cele<=0&&!(this.seated>.02)&&!(this.key&&this.pov())){
    const[x,top]=P(c.x,c.y,7.1);ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.moveTo(x,top+4);ctx.lineTo(x-8,top-8);ctx.lineTo(x+8,top-8);ctx.fill();
    if(I.charging&&I.held>(I.force?.04:TAP)){ctx.fillStyle='rgba(29,28,26,.92)';ctx.fillRect(x-32,top-24,64,10);ctx.fillStyle=I.charge>.88?'#ff4136':'#ffd23f';ctx.fillRect(x-30,top-22,60*I.charge,6)}
    else if(!this.aim&&!this.press){ctx.font='600 14px Fredoka,sans-serif';ctx.textAlign='center';const crowd=this.key&&this.deciding&&this.team(0).some(q=>{if(q===c||q.out)return false;const [qx,qy]=P(q.x,q.y,0);return Math.abs(qx-x)<44&&qy<top+6&&qy>top-34}),low=crowd?P(c.x,c.y,0)[1]+30:top-13;ctx.fillStyle='#000a';ctx.fillText(lastN(c.st.n),x+1,low+1);ctx.fillStyle='#fff';ctx.fillText(lastN(c.st.n),x,low)}
  }
  if(this.parry&&!this.deciding)this.drawParry(ctx,P,cw,ch);
  if(this.ink)this.drawSent(ctx);
  if(this.sight&&!this.aim){const keep=this.aim;this.aim=this.sight;ctx.globalAlpha=clamp(this.sight.t/.3,0,1);this.drawSight(ctx,cw,ch);ctx.globalAlpha=1;this.aim=keep}
  if(this.guard){this.drawGuard(ctx,P);return}
  if(!this.deciding||!c)return;
  if(this.lens&&!this.aim){
    const plan=this.sel?null:this.drawnPass(),to=plan?plan.to:this.sel&&this.meetSpot(c,this.sel),far=to?hyp(to.x-c.x,to.y-c.y):0,high=plan?plan.loft:to&&(this.crosses(c,this.sel)||far>26);
    if(high){
      const tone=riskTone(plan?plan.risk:this.laneRisk(c,this.sel)),top=clamp(far*.3,3.5,11);
      ctx.lineCap='round';for(const [w,col] of[[7,'#1b1220'],[3.5,tone]]){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();let on=false;const [hx,hy]=P(c.x,c.y,5.6),fy=P(c.x,c.y,0)[1],half=(fy-hy)*.26;for(let i=0;i<=20;i++){const u=i/20,[x,y]=P(lerp(c.x,to.x,u),lerp(c.y,to.y,u),.6+4*top*u*(1-u));if(Math.abs(x-hx)<half&&y>hy&&y<fy+4)continue;ctx[on?'lineTo':'moveTo'](x,y);on=true}ctx.stroke()}ctx.lineCap='butt';
    }
  }
  const tag=(text,x,y)=>this.label(ctx,text,clamp(x,ctx.measureText(text).width/2+22,cw-ctx.measureText(text).width/2-22),clamp(y,64,ch-58));
  const beside=(text,to,places,run)=>{const walk=(a,b,r)=>[.15,.3,.45,.6,.75,.9,1].map(u=>[...P(lerp(a.x,b.x,u),lerp(a.y,b.y,u),0),r]),spot=this.besides(text,ctx,places,[...this.figures(P),...walk(c,to,8),...(run?walk(run,to,8):[]),[...P(to.x,to.y,0),18]],cw,ch);this.besideAt=spot.i;this.label(ctx,text,spot.X,spot.Y)};
  if(this.sel)beside(this.passSay(c,this.sel),this.meetSpot(c,this.sel),this.overHead(P,this.sel))
  else{const plan=this.drawnPass();if(plan)beside(this.spaceSay(plan),plan.to,this.onGrass(P,plan.to,1.9),plan.q)}
  if(this.canAim(c)&&!this.aim&&!this.press&&!this.sel){const[x,y]=P(W,32,6.6);tag(this.fury>=1?'¡Tiro especial!':'Tiro',x,y-6)}
  if(this.aim)this.drawAim(ctx,cw,ch);
},
stroke(ctx,path,pow,alpha=1){
  if(path.length<2)return;
  const H=Math.min(this.cv.clientWidth,this.cv.clientHeight),tone=mixHex('#ffd23f','#ff4a3d',clamp(pow*1.15-.15,0,1)),wide=lerp(6,15,pow),soft=path.map((q,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];return[(a.x+q.x*2+b.x)/4,(a.y+q.y*2+b.y)/4]});
  let len=0;const at=soft.map((q,i)=>i?len+=hyp(q[0]-soft[i-1][0],q[1]-soft[i-1][1]):0);if(len<4)return;
  const side=(i,k,more)=>{const a=soft[Math.max(0,i-1)],b=soft[Math.min(soft.length-1,i+1)],l=hyp(b[0]-a[0],b[1]-a[1])||1,r=k*(wide*(.35+.65*at[i]/len)/2+more);return[soft[i][0]-(b[1]-a[1])/l*r,soft[i][1]+(b[0]-a[0])/l*r]};
  ctx.globalAlpha=alpha;ctx.lineJoin='round';
  for(const [more,color] of[[3,'#1b1220'],[0,tone]]){
    ctx.fillStyle=color;ctx.beginPath();soft.forEach((q,i)=>ctx[i?'lineTo':'moveTo'](...side(i,1,more)));for(let i=soft.length-1;i>=0;i--)ctx.lineTo(...side(i,-1,more));ctx.fill();
    const tip=soft[soft.length-1];ctx.beginPath();ctx.arc(tip[0],tip[1],wide*.72+more,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.lineJoin='miter';
},
drawSent(ctx){const k=this.ink;this.stroke(ctx,k.path,k.pow,clamp(k.t/.3,0,1))},
drawAim(ctx,cw,ch){
  const a=this.aim,s=this.press,now=performance.now();if(a.nod)return;
  if(!a.head){
    const [x,y]=this.exitAt();ctx.fillStyle='#2b2550';ctx.beginPath();ctx.arc(x,y,24,0,7);ctx.fill();ctx.strokeStyle='#ffffff';ctx.lineWidth=3.5;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x+3,y-8);ctx.lineTo(x-5,y);ctx.lineTo(x+3,y+8);ctx.stroke();ctx.lineCap='butt';ctx.lineJoin='miter';
  }
  if(a.keys){this.drawSight(ctx,cw,ch);return}
  if(s&&s.path){
    const pow=this.inkPow(s.path),to=this.inkEnd(s.path[0],s.path[s.path.length-1]);
    if(to&&hyp(s.path[s.path.length-1].x-s.path[0].x,s.path[s.path.length-1].y-s.path[0].y)>=INK.least){const inside=to.y>G0&&to.y<G1&&tall(to.z)<MOUTH.h,[x,y]=this.mouthAt(to.y,tall(to.z)),z=s.path[s.path.length-1],drawn=hyp(z.x-s.path[0].x,z.y-s.path[0].y),left=hyp(x-z.x,y-z.y);ctx.globalAlpha=clamp((drawn/(drawn+left||1)-.5)/.25,0,1);for(const [w,c] of[[6,'#1b1220'],[3,inside?'#ffffff':'#ff6b5e']]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.stroke()}ctx.globalAlpha=1}
    this.stroke(ctx,s.path,pow);return;
  }
  if(this.lens&&this.seated<.88)return;
  const [bx,by]=this.ballAt(),pulse=RM?.5:.5+.5*Math.sin(now/260),r=clamp(ch*.075,24,46)+pulse*4;
  if(!a.hint)return;
  for(const [w,c] of[[6,'#1b1220'],[3,'#ffd23f']]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(bx,by,r,0,7);ctx.stroke()}
  if(a.t<.35)return;
  const far=this.farPost(),side=far<32?-1:1,[ex,ey]=this.mouthAt(far,2.6),k=RM?1:clamp(((a.t-.35)%1.9)/1.05,0,1),ease=k*k*(3-2*k),bow=Math.min(cw*.09,Math.abs(by-ey)*.3)*side,path=[];
  for(let i=0;i<=24;i++){const u=ease*i/24;path.push({x:lerp(bx,ex,u)+bow*Math.sin(Math.PI*u),y:lerp(by,ey,u)})}
  this.stroke(ctx,path,.35,RM?.75:.75*(1-clamp(((a.t-.35)%1.9-1.35)/.4,0,1)));
},
drawSight(ctx,cw,ch){
  const a=this.aim,p=this.ctrl,r=this.aimSpread(p),h=tall(a.z),at=(y,v)=>this.mouthAt(y,v),out=false;
  const [x,y]=at(a.y,h),rx=Math.max(9,Math.abs(at(a.y+r,h)[0]-at(a.y-r,h)[0])/2),ry=Math.max(9,Math.abs(at(a.y,h+r)[1]-at(a.y,h-r)[1])/2);
  const risky=a.y-r<G0||a.y+r>G1||h+r>MOUTH.h,tone=risky?'#ffa02e':'#ffd23f';
  ctx.globalAlpha=out?.35:1;
  if(this.lens){
    const b=this.ball,[,,vz,T,z0,g]=this.launch(a,this.shotSpeed(p)),bend=a.head?0:this.curlOf(p,a.y);
    for(let i=1;i<13;i++){const u=i/13,t=T*u,z=z0+vz*t-g*t*t/2,[px,py]=this.lens.P(lerp(b.x,W,u),lerp(b.y,a.y,u)+bend*4*u*(1-u),Math.max(.5,tall(Math.max(0,z)))),dot=5.5-u*2.5;ctx.fillStyle='#1b1220';ctx.beginPath();ctx.arc(px,py,dot+1.5,0,7);ctx.fill();ctx.fillStyle=tone;ctx.beginPath();ctx.arc(px,py,dot,0,7);ctx.fill()}
  }
  const [left,top]=at(G0,MOUTH.h),[right,low]=at(G1,0),[,roof]=at(a.y,MOUTH.h),[,floor]=at(a.y,0);
  if(this.aim.key&&this.aim.load>.18){const pow=clamp(.3+this.aim.load*.8,.3,1);for(const [w,c] of[[15,'#1b1220'],[9,mixHex('#ffd23f','#ff4a3d',pow)]]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,Math.max(rx,ry)+15,-Math.PI/2,-Math.PI/2+Math.PI*2*pow);ctx.stroke()}}
  ctx.lineWidth=1.5;ctx.strokeStyle='#ffffffb0';ctx.beginPath();ctx.moveTo(x,roof);ctx.lineTo(x,floor);
  const side=[at(G0,h),at(G1,h)];ctx.moveTo(...side[0]);ctx.lineTo(...side[1]);ctx.stroke();
  ctx.fillStyle=risky?'#ffa02e55':'#ffd23f55';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();
  for(const [w,c] of[[7,'#1b1220'],[3.5,tone]]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.stroke()}
  ctx.fillStyle='#1b1220';ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();
  ctx.globalAlpha=1;
},
drawParry(ctx,P,cw,ch){
  const a=this.parry,b=this.ball,x=SAVE.line,now=performance.now(),unit=Math.max(6,hyp(P(x,33,2)[0]-P(x,32,2)[0],P(x,33,2)[1]-P(x,32,2)[1])),put=(y,h)=>this.lens?P(x,y,h):P(x,y);
  const both=(draw,tone,wide)=>{for(const [w,c] of[[wide+3,'#1b1220'],[wide,tone]]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();draw();ctx.stroke()}};
  if(!a.pick){
    const ring=this.parryRing(),[rx,ry]=put(ring.y,ring.h),near=hyp(a.hand.y-ring.y,a.hand.h-ring.h)<ring.r,left=clamp(1-a.real/a.wait,0,1),tone=near&&a.moved?'#7be08a':'#ffffff';
    ctx.globalAlpha=.2;ctx.fillStyle=tone;ctx.beginPath();ctx.arc(rx,ry,ring.r*unit,0,7);ctx.fill();ctx.globalAlpha=1;
    both(()=>ctx.arc(rx,ry,ring.r*unit,-Math.PI/2,-Math.PI/2+Math.PI*2*left),tone,4);
  }
  if(this.lens)return;
  const {y,h}=a.pick||a.hand;if(a.pick&&a.real-a.at>.2)return;
  const [gx,gy]=put(y,h),size=clamp(unit*.62,17,38),beat=RM||a.moved?0:Math.sin(now/170)*3;
  [-1,1].forEach(d=>{
    const cx=gx+d*size*.72,cy=gy+beat;ctx.save();ctx.translate(cx,cy);ctx.rotate(d*.22);ctx.beginPath();
    ctx.roundRect(-size*.48,-size*.2,size*.96,size*.86,size*.3);
    for(let i=0;i<4;i++)ctx.roundRect(-size*.48+i*size*.245,-size*(.62+(i==1||i==2?.12:0)),size*.22,size*.66,size*.11);
    ctx.roundRect(d<0?size*.36:-size*.62,-size*.1,size*.26,size*.5,size*.12);
    ctx.lineWidth=5;ctx.strokeStyle='#1b1220';ctx.lineJoin='round';ctx.stroke();ctx.fillStyle='#ffd23f';ctx.fill();ctx.lineJoin='miter';ctx.restore();
  });
},
spaceSay(v){return `${v.box?'Centro':v.loft?'Por arriba':'Al hueco'} · ${v.risk>.6?'difícil':v.risk>.3?'justo':'limpio'}`},
besides(text,ctx,places,avoid,cw,ch){
  ctx.font='700 14px Fredoka,sans-serif';const w=ctx.measureText(text).width/2+14;let best=null;
  places(w).forEach(([x,y],i)=>{
    const X=clamp(x,w+8,cw-w-8),Y=clamp(y,82,ch-62),hits=avoid.reduce((n,[ax,ay,r,heavy=1])=>n+(Math.abs(ax-X)<w+r&&Math.abs(ay-Y+8)<14+r?heavy:0),0),cost=hits*10+i*.6+hyp(X-x,Y-y)*.2+(this.besideAt===i?-1.5:0);
    if(!best||cost<best.cost)best={X,Y,cost,i};
  });
  return best;
},
overHead(P,q){const [x,y]=P(q.x,q.y,6),[fx,fy]=P(q.x,q.y,0),half=(fy-y)*.24;return w=>[[x,y-8],[x+w+half,y+22],[x-w-half,y+22],[x+w*.7,y-12],[x-w*.7,y-12],[x,y-34],[x+w+half,y-22],[x-w-half,y-22],[fx,fy+40],[x+w+half,y+58],[x-w-half,y+58]]},
onGrass(P,at,r){const [x,y]=P(at.x,at.y,0),wide=Math.abs(P(at.x+r*.56,at.y+r*.83,0)[0]-x)+8,deep=wide*.55;return w=>[[x,y+deep+24],[x+w+wide,y+8],[x-w-wide,y+8],[x,y-deep-14],[x+w,y+deep+22],[x-w,y+deep+22],[x+w,y-deep-14],[x-w,y-deep-14],[x,y+deep+50],[x+w+wide+30,y+30],[x-w-wide-30,y+30],[x+w+wide+30,y-30],[x-w-wide-30,y-30]]},
figures(P){return this.ps.filter(q=>!q.out).flatMap(q=>{const foot=P(q.x,q.y,0)[1],size=Math.abs(foot-P(q.x,q.y,6)[1]);return[[.6,.1],[2.4,.13],[5.1,.2]].map(([h,r])=>[...P(q.x,q.y,h),size*r+2,h>4?4:2])})},
drawGuard(ctx,P){
  const g=this.guard;if(!g)return;
  const cw=this.cv.clientWidth,ch=this.cv.clientHeight,lens=(x,y,h=0)=>P(x,y,h),[ox,oy]=lens(g.o.x,g.o.y),ways=g.picks.flatMap(q=>{const to=this.guardGoes(q),[tx,ty]=lens(to.x,to.y);return[.2,.35,.5,.65,.8,1].map(u=>[lerp(ox,tx,u),lerp(oy,ty,u),u==1?20:10])}),avoid=[...this.figures(lens),...ways],settle=(X,Y)=>[-34,0,34].forEach(dx=>avoid.push([X+dx,Y-8,12]));
  if(!g.tags)g.tags=new Map();
  g.picks.forEach(q=>{const mine=q===g.o,text=mine?'Cerrar el paso':'Cortar pase',to=this.guardGoes(q),[x,y]=lens(to.x,to.y);if(g.real>.5&&!g.tags.has(q)||g.real<=.5){const at=this.besides(text,ctx,mine?this.onGrass(lens,to,2.2):this.overHead(lens,q),avoid,cw,ch);g.tags.set(q,[at.X-x,at.Y-y])}const [dx,dy]=g.tags.get(q);settle(x+dx,y+dy);this.label(ctx,text,x+dx,y+dy,q===this.sel?'#ffd23f':'#ffffff')});
},
passSay(c,q){const r=this.laneRisk(c,q);return `${lastN(q.st.n)} · ${this.crosses(c,q)?'centro ':''}${r>.6?'difícil':r>.3?'justo':'limpio'}`},
keyCam(cw,ch,s0){
  const unit=ch/TILT,tall=m=>unit/m,b=this.ball;let s,cx,cy;
  const limit=v=>clamp(v,Math.max(unit/66,cw/120),Math.min(26,unit/32));
  if(this.deciding&&this.fit){const f=this.fit;s=limit(Math.min(cw/(f[2]-f[0]),unit/(f[3]-f[1])));cx=(f[0]+f[2])/2;cy=(f[1]+f[3])/2;const hw=cw/s/2-7,hh=unit/s/2-7,p=this.ctrl;cx=clamp(cx,p.x-hw,p.x+hw)+this.peek.x;cy=clamp(cy,p.y-hh,p.y+hh)+this.peek.y}
  else{
    if(this.parry){const a=this.parry;s=Math.min(cw/(a.x0+13),unit/27);cx=(a.x0-3)/2;cy=lerp(32,a.y0,.3)}
    else{const live=this.mode!='fast'||this.beat>0||this.cele>0,toGoal=b.last==0&&(b.shot||this.cele>0||this.beat>0)&&b.x>45;
    const go=this.ctrl&&this.ctrl.run&&b.owner===this.ctrl;
    s=limit(tall(live?this.mode=='def'?this.guard?34:38:go?30:35:46));
    cx=toGoal?Math.max(b.x,Math.min(b.x+cw/s*.3,W-4)):b.x+(this.mode=='def'?-7:go?11:live?8:0)+b.vx*.12;cy=toGoal?lerp(b.y,32,.35):b.y+b.vy*.1}
  }
  const far=b.target,going=!this.parry&&!this.deciding&&this.mode!='fast'&&far&&!far.t&&far.meet&&far.meetT>0&&b.last==0&&!b.shot&&(!b.owner||b.owner.wind);
  if(going){const to=far.meet;s=limit(Math.min(s,cw/(Math.abs(to.x-b.x)+30),unit/(Math.abs(to.y-b.y)+26)));cx=(to.x+b.x)/2;cy=(to.y+b.y)/2}
  const hw=cw/s/2,hh=unit/s/2;cx=hw*2>116?50:clamp(cx,(this.key?-8:-16)+hw,(this.key?108:112)-hw);cy=hh*2>84?32:clamp(cy,-10+hh,72-hh);
  const v=this.view||(this.view={s,cx,cy}),k=RM?1:easeBy(this.deciding?.16:.1,this.frames);
  v.s=lerp(v.s,s,k);v.cx=lerp(v.cx,cx,k);v.cy=lerp(v.cy,cy,k);return[v.s,v.cx,v.cy];
},
arrow(ctx,x0,y0,x1,y1,color,width,dash,off){
  const a=Math.atan2(y1-y0,x1-x0),h=width*3.4;ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.setLineDash(dash||[]);ctx.lineDashOffset=off||0;
  ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1-Math.cos(a)*h*.8,y1-Math.sin(a)*h*.8);ctx.stroke();ctx.setLineDash([]);ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-Math.cos(a-.45)*h,y1-Math.sin(a-.45)*h);ctx.lineTo(x1-Math.cos(a+.45)*h,y1-Math.sin(a+.45)*h);ctx.fill();
},
ring(ctx,X,Y,r,color,width,dash){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash||[]);ctx.beginPath();ctx.ellipse(X,Y,r,r*.42,0,0,7);ctx.stroke();ctx.setLineDash([])},
label(ctx,text,X,Y,color){ctx.font='700 14px Fredoka,sans-serif';ctx.textAlign='center';const w=ctx.measureText(text).width+24;ctx.fillStyle='#2b2550';ctx.beginPath();ctx.roundRect(X-w/2,Y-22,w,28,14);ctx.fill();ctx.fillStyle=color||'#ffffff';ctx.fillText(text,X,Y-3)},
drawChoice(ctx,P,s,over){
  const p=this.ctrl;if(!p||!this.deciding)return;
  const [px,py]=P(p.x,p.y),now=performance.now();
  if(!over){
    this.team(0).forEach(q=>{if(q.gk||q===p||this.aim)return;const [X,Y]=P(q.x,q.y);const on=q===this.sel;this.ring(ctx,X,Y,(on?1.9:1.7)*s,on?'#ffd23f':'#ffffffcc',on?3.5:2)});
    if(this.sel){const to=this.meetSpot(p,this.sel),[X,Y]=P(to.x,to.y),risk=this.laneRisk(p,this.sel);this.arrow(ctx,px,py,X,Y,riskTone(risk),3.5,risk>.6?[9,8]:null)}
    const plan=this.drawnPass();if(plan){const [X,Y]=P(plan.to.x,plan.to.y),[qx,qy]=P(plan.q.x,plan.q.y),tone=riskTone(plan.risk);this.arrow(ctx,qx,qy,X,Y,'#ffffff',3,[8,7],RM?0:-now/40);this.arrow(ctx,px,py,X,Y,tone,4);this.ring(ctx,X,Y,1.7*s,tone,3)}
    return;
  }
  if(this.sel){const [X,Y]=P(this.sel.x,this.sel.y);this.label(ctx,this.passSay(p,this.sel),X,this.sel.y<p.y?Math.max(64,Y-4.6*s):Y+1.2*s+20)}
  const plan=this.drawnPass();if(plan){const [X,Y]=P(plan.to.x,plan.to.y);this.label(ctx,this.spaceSay(plan),X,Y+1.2*s+20)}
  if(this.canAim(p)&&!this.aim){const [X,a]=P(W,G0),[,z]=P(W,G1),k=RM?.8:.55+.35*Math.sin(now/220);ctx.globalAlpha=k;ctx.strokeStyle='#ffd23f';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(X,a);ctx.lineTo(X,z);ctx.stroke();ctx.globalAlpha=1;this.label(ctx,'Tiro',X-52,a-14)}
  if(this.aim){
    const cw=this.cv.clientWidth,ch=this.cv.clientHeight,[x0,y0]=this.mouthAt(G0,MOUTH.h),[x1,y1]=this.mouthAt(G1,0),gk=this.team(1).find(q=>q.gk);
    ctx.fillStyle='#2b2550';ctx.fillRect(0,0,cw,ch);ctx.fillStyle='#2f7d3b';ctx.fillRect(0,y1,cw,ch-y1);
    if(gk){const [x]=this.mouthAt(gk.y,0),u=(y1-y0)/MOUTH.h;ctx.fillStyle='#ff6b5e';ctx.beginPath();ctx.roundRect(x-u*.8,y1-u*2.9,u*1.6,u*2.9,u*.5);ctx.arc(x,y1-u*3.5,u*.8,0,7);ctx.fill()}
    ctx.strokeStyle='#ffffff';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x0,y1);ctx.lineTo(x0,y0);ctx.lineTo(x1,y0);ctx.lineTo(x1,y1);ctx.stroke();
    this.drawAim(ctx,cw,ch);
  }
},
drawLive(ctx,P,s){
  const t=this.trail;
  if(t){const [x0,y0]=P(t.x0,t.y0),[x1,y1]=P(t.x,t.y);ctx.globalAlpha=clamp(t.t/.6,0,1)*.8;this.arrow(ctx,x0,y0,x1,t.k=='shot'?y1-s:y1,'#ffd23f',3,t.k=='run'?[9,8]:null);if(t.k=='run')this.ring(ctx,x1,y1,1.7*s,'#ffd23f',2.5);ctx.globalAlpha=1}
  if(this.guard){const at=this.guardTell(),{o,picks}=this.guard;picks.forEach(q=>{const [X,Y]=P(q.x,q.y);this.ring(ctx,X,Y,1.9*s,q===this.sel?'#ffd23f':'#ffffff',q===this.sel?4:3)});if(at)this.arrow(ctx,...P(o.x,o.y),...P(at.x,at.y),'#ff6b5e',4);this.drawGuard(ctx,(x,y)=>P(x,y-4))}
  if(this.parry)this.drawParry(ctx,P,this.cv.clientWidth,this.cv.clientHeight);
}
});

const rivalOf=i=>{const r=RIV[i%RIV.length];const tier=S.st;return{name:r[0],short:r[1],c1:r[2],c2:r[3],str:RIVSTR[i%RIVSTR.length]*(1+S.st*.01),pl:genTeam(100+i*31,44+tier*5,62+tier*5)}};
const inForm=p=>{const c=p.cnd||0;if(!c)return p;const q=Object.assign({},p);['spd','pas','sho','def'].forEach(k=>q[k]=clamp(p[k]+c*3,1,99));q.o=ovr(q);return q};
const POSI={ARQ:0,DEF:1,MED:2,DEL:3};
const fitPen=(pos,sp)=>pos==sp?0:pos=='ARQ'||sp=='ARQ'?15:Math.abs(POSI[pos]-POSI[sp])==1?4:8;
const atSlot=(p,i)=>{const sp=FM(S.tac).pos[i];if(!sp||p.pos==sp)return p;const pen=fitPen(p.pos,sp);const q=Object.assign({},p,{pos:sp,off:p.pos});['spd','pas','sho','def'].forEach(k=>q[k]=clamp(p[k]-pen,1,99));q.o=ovr(q);return q};
const xiO=()=>avgO(homeTeam().pl);
const homeTeam=()=>Object.assign({},HOME,{fm:S.tac,pl:S.squad.map((p,i)=>inForm(atSlot(p,i)))});
const CNDN=['Muy mal','Mal','Normal','Bien','Muy bien'];
const rollCnd=()=>{S.squad.concat(S.youth).forEach(p=>{const r=Math.random();p.cnd=p.inj>0?-2:r<.08?-2:r<.28?-1:r<.72?0:r<.92?1:2})};
const cndTag=c=>c==null?'':`<svg class="cnd c${c+2}" viewBox="0 0 16 16" role="img" aria-label="Estado: ${CNDN[c+2]}"><title>${CNDN[c+2]}</title><path d="M3 8h9M8.5 4 12.5 8l-4 4" style="transform:rotate(${[90,45,0,-45,-90][c+2]}deg);transform-origin:8px 8px"/></svg>`;
const STK={ARQ:['def','def','spd'],DEF:['def','spd','pas'],MED:['pas','spd','sho'],DEL:['sho','spd','pas']};
const bump=(p,d)=>{const k=STK[p.pos][Math.random()*3|0];p[k]=clamp(p[k]+d,20,99);p.o=ovr(p)};
const train=r=>{const up=[],dn=[];const f=r=='W'?1.3:r=='D'?1:.8;S.squad.forEach(p=>{const a=p.age;const ch=(a<=21?.45:a<=25?.32:a<=29?.18:a<=31?.06:0)*f;if(Math.random()<ch){bump(p,1);up.push(p)}if(a>=32&&Math.random()<(a-30)*.05){bump(p,-1);dn.push(p)}});S.youth.concat(S.squad).forEach(p=>{if(p.pot&&p.age<=22&&Math.random()<.15+p.pot*.09)bump(p,1+(p.pot>=4&&Math.random()<.5))});return[up,dn]};
const ageUp=()=>{const old=[],young=[];S.squad.concat(S.youth).forEach(p=>{p.age++;if(p.age>=31){const n=1+(p.age>=34)+(Math.random()<.5);for(let i=0;i<n;i++){p.spd=Math.max(20,p.spd-1);bump(p,-1)}old.push(p)}else if(p.age<=21){bump(p,1);bump(p,1);young.push(p)}});return[old,young]};
const RPAY=[300,700,1400,2800,5000,9000,15000,25000,40000,80000];
const resPay=(r,g)=>{const v=RPAY[Math.min(S.car.d,RPAY.length-1)];return Math.round(v*(r=='W'?1:r=='D'?.4:0)+v*.2*g)};
const SPONS=[['ferre','Ferretería Don Mario',0],['pizza','Pizzería La Gloria',0],['tutti','Gaseosas Tutti',1],['grab','Grabarido',1],['mcr','McRondal',2],['tutti2','Gaseosas Tutti',2],['bert','Berton',3],['grab2','Grabarido',3],['sant','Santardes',4],['vasa','VASA',4],['bert2','Berton',5],['vasa2','VASA',5]];
const spLogo=id=>{id=id.replace(/2$/,'');const L={
ferre:['#2b2b2b','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-weight="800" font-size="20" fill="#f2c230">Don Mario</text>'],
pizza:['#9b1c1c','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-style="italic" font-weight="800" font-size="21" fill="#fff6e8">La Gloria</text>'],
tutti:['#ff7a00','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-weight="800" font-size="19" fill="#fff">tutti</text>'],
grab:['#ffffff','<text x="60" y="24" text-anchor="middle" font-family="Lilita" font-style="italic" font-weight="800" font-size="16" fill="#d7141a">Grabarido</text>'],
mcr:['#c8102e','<text x="60" y="24" text-anchor="middle" font-family="Lilita" font-weight="800" font-size="16" fill="#ffc72c">McRondal</text>'],
bert:['#141414','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-weight="800" font-size="18" fill="#ff6a13">berton</text>'],
sant:['#ec0000','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-weight="700" font-size="17" fill="#fff">santardes</text>'],
vasa:['#ffffff','<text x="60" y="25" text-anchor="middle" font-family="Lilita" font-style="italic" font-weight="800" font-size="20" letter-spacing="1" fill="#1a1f71">VASA</text><rect x="38" y="28" width="12" height="2.5" fill="#f7b600"/>']}[id];return`<svg class="splogo" viewBox="0 0 120 36" aria-hidden="true"><rect x="-300" y="-300" width="800" height="800" fill="${L[0]}"/>${L[1]}</svg>`};
const spOffers=()=>{const D=S.car.d,d=Math.round(D*5/9);let pool=SPONS.filter(x=>x[2]==d||x[2]==d-1);const R=mk(((S.season||0)+1)*131+d*17);pool=pool.sort(()=>R()-.5).slice(0,3);const base=RPAY[D]*(.9+S.fans*.6);return pool.map((x,i)=>{const t=[[1.4,.4],[1,1],[.6,1.8]][i];return{id:x[0],n:x[1],fee:Math.round(base*t[0]/50)*50,win:Math.round(base*t[1]/50)*50}})};
const spName=id=>(SPONS.find(x=>x[0]==id)||[0,''])[1];
const PRICE=p=>Math.round(500*1.13**(p.o-30)*(p.age<=23?1.3:p.age>=31?.6:1)/100)*100;
const genMkt=()=>{const c=S.car,d=c.d,A=AVG(d);const key=`${d}-${c.fx/3|0}-${S.season||0}`;if(S.mkt&&S.mkt.key==key)return S.mkt;const R=mk(9000+d*97+(c.fx/3|0)*13+(S.season||0)*7);const list=['ARQ','DEF','DEF','DEF','MED','MED','MED','DEL','DEL'].map(pos=>{const star=R()<.18?8:0;const p=genP(R,pos,0,A-12+star,A+2+star,18+(R()*16|0));p.num=0;return p});S.mkt={key,list};return S.mkt};
const pibes=()=>({name:'Los Pibes de la Plaza',short:'PLZ',c1:'#7c7c7c',c2:'#fcfcfc',str:.8,err:.22,slow:2.2,pl:genTeam(77,30,44)});
const KITS=[['#e8322b','#ffffff'],['#1f4fd1','#ffd23f'],['#1b1b1b','#ffffff'],['#00a800','#ffffff'],['#6a2c91','#ffffff']];
const abbr=n=>(n.normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase()+'XXX').slice(0,3);
const DIVN=['Liga del Barrio','Torneo Vecinal','Liga Regional','Liga Provincial','Primera D','Primera C','Primera B','Nacional B','Nacional','Primera'];
const AVG=d=>30+d*6.5;
const FECHAS=10;
const TOFF=[-4,-2,0,2,4];
const DIVS=(()=>{const old=[[['Los de la Otra Cuadra','OTR','#7c7c7c','#ffffff'],['Halcones del Sur','HAL','#f4efe2','#1f4fd1'],['Unión Ferroviaria','UFE','#1f7a3c','#ffd23f']],[['Atlético Riberas','ATR','#222222','#ffffff'],['Deportivo Lomas','DLO','#6a2c91','#ffffff'],['Juventud Unida','JUV','#ffd23f','#1b3a8c']],[['Sportivo Barracas','SPB','#7ec8f2','#ffffff'],['Estrella del Plata','EDP','#ff8a1f','#1b1b1b'],['Norte Juniors','NJR','#b3122e','#1b1b1b']],[['Defensores del Puerto','DDP','#0e3a6b','#ffffff'],['Villa Alta FC','VAF','#8fd3ff','#1b1b1b'],['Puerto Unido','PUN','#3a7d44','#f4efe2']],[['Unión del Valle','UDV','#ffffff','#0b2d6b'],['Fénix del Oeste','FDO','#13294b','#d4af37'],['Atlético Cordillera','ACO','#c0392b','#ffffff']],[['Los Grandes del Río','GDR','#ffffff','#d01c1f'],['Ciudad Imperial','CIM','#103f8f','#ffcc00'],['Real Pampa','RPA','#7cc4ef','#ffffff']]];
const at=[0,2,4,6,8,9];const PRE=['Atlético','Deportivo','Sportivo','Unión','Juventud','Social','Defensores de','Estrella de','Leones de','Progreso de','Amigos de','Cultural'];const PLA=['Villa Rosa','Lomas Altas','Santa Lucía','El Ombú','Las Tunas','Puerto Viejo','Los Paraísos','Cañada Honda','Monte Chico','La Loma','El Molino','Villa Sol','Las Acacias','San Cayetano','Tres Cruces','Bajo Verde','Los Álamos','Cerro Chato','Río Seco','Paso Hondo','Villa Iris','Las Moras','Campo Alegre','Isla Verde','Los Sauces','Laguna Brava','Villa Elisa','El Pinar','Altos del Sur','Barrio Parque','La Ribera','Mar Chiquito'];const COL=[['#1f4fd1','#ffffff'],['#b3122e','#ffffff'],['#1f7a3c','#ffffff'],['#ffd23f','#1b1b1b'],['#6a2c91','#ffd23f'],['#ff8a1f','#1b1b1b'],['#0e3a6b','#7ec8f2'],['#7cc4ef','#1b1b1b'],['#3a3a3a','#ff8a1f'],['#f4efe2','#b3122e'],['#13294b','#d4af37'],['#8b1e3f','#f4efe2']];
const R=mk(4242);const pla=PLA.slice();for(let i=pla.length-1;i>0;i--){const j=R()*(i+1)|0;[pla[i],pla[j]]=[pla[j],pla[i]]}const used=new Set(old.flat().map(t=>t[1]).concat(['ARQ','DEF','MED','DEL']));
const gen=()=>{const p=pla.pop(),pre=PRE[R()*PRE.length|0];const w=(pre.split(' ')[0][0]+p).normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase();let sh=w.slice(0,3);for(let k=3;used.has(sh)&&k<w.length;k++)sh=w.slice(0,2)+w[k];used.add(sh);const c=COL[R()*COL.length|0];return[pre+' '+p,sh,c[0],c[1]]};
return DIVN.map((n,d)=>{const o=old[at.indexOf(d)]||[];const ts=o.slice();while(ts.length<5)ts.splice(R()*(ts.length+1)|0,0,gen());return[n,ts.map((t,k)=>t.concat(TOFF[k]))]})})();
const PRIZE=[12000,30000,70000,150000,300000,600000,1000000,1800000,3000000,6000000];
const WAYBY={};DIVS.forEach(([,teams],d)=>teams.forEach((t,k)=>WAYBY[t[0]]=(k+d)%WAYS.length));
const wayOf=name=>WAYS[WAYBY[name]!=null?WAYBY[name]:[...(name||'')].reduce((n,c)=>n+c.charCodeAt(0),0)%WAYS.length];
const rivalAt=(r,A,seed)=>{const L=Math.max(0,(A-30)/11);return{name:r[0],short:r[1],c1:r[2],c2:r[3],lvl:L,A,str:.86+L*.05,err:Math.max(0,.16-L*.035),slow:Math.max(.85,1.6-L*.15),pl:genTeam(seed,Math.min(A-9,84),Math.min(A+3,93))}};
const roff=(d,o)=>Math.round(o+(o>0?o*d*.12:0)+d*.3);
const cpuRival=(d,k,extra=0)=>{d=clamp(d,0,9);k%=5;const r=DIVS[d][1][k],team=rivalAt(r,AVG(d)+roff(d,r[4])+extra*4,500+d*37+k*11+(S.season||0)*7),ours=new Set((S.squad||[]).map(q=>lastN(q.n)));let free=APE.filter(n=>!ours.has(n)&&!team.pl.some(q=>lastN(q.n)==n));team.pl.forEach((q,i)=>{if(ours.has(lastN(q.n))&&free.length)q.n=q.n.split(' ')[0]+' '+free.splice((i*7+k*3+d)%free.length,1)[0]});return team};
const rrFix=seed=>{const R=mk(seed);const a=[0,1,2,3,4,5];for(let i=5;i>1;i--){const j=1+(R()*i|0);[a[i],a[j]]=[a[j],a[i]]}const rounds=[];let c=a.slice();for(let r=0;r<5;r++){const ps=[];for(let i=0;i<3;i++){const p=[c[i],c[5-i]];ps.push((r+i)%2?p.reverse():p)}rounds.push(ps);c=[c[0],c[5],...c.slice(1,5)]}return rounds.concat(rounds.map(ps=>ps.map(p=>[p[1],p[0]])))};
const newLeague=d=>{const s=S.season||0;const R=mk(77+s*131+d*7);S.lg={d,s,n:[0,1,2,3,4,5].map(i=>i?Math.round(R()*4-2):0),fx:rrFix(991+s*17+d*3),res:[]};S.car={d,fx:0}};
const lgRival=i=>cpuRival(S.lg.d,i-1,S.lg.n[i]/4);
const rA=i=>AVG(S.lg.d)+roff(S.lg.d,DIVS[S.lg.d][1][i-1][4])+S.lg.n[i];
const tname=i=>i?DIVS[S.lg.d][1][i-1][0]:HOME.name;
const tshort=i=>i?DIVS[S.lg.d][1][i-1][1]:HOME.short;
const tcol=i=>i?DIVS[S.lg.d][1][i-1][2]:HOME.c1;
const simG=(A,B)=>{const d=(A-B)/12;return[pois(1.3*Math.exp(d)*1.1),pois(1.3*Math.exp(-d)*.92)]};
const table=()=>{const T=[0,1,2,3,4,5].map(id=>({id,pj:0,g:0,e:0,p:0,gf:0,gc:0,pts:0}));S.lg.res.forEach(([h,a,x,y])=>{const H=T[h],A=T[a];H.pj++;A.pj++;H.gf+=x;H.gc+=y;A.gf+=y;A.gc+=x;if(x>y){H.g++;A.p++;H.pts+=3}else if(x<y){A.g++;H.p++;A.pts+=3}else{H.e++;A.e++;H.pts++;A.pts++}});return T.sort((a,b)=>b.pts-a.pts||(b.gf-b.gc)-(a.gf-a.gc)||b.gf-a.gf||a.id-b.id)};
const myPos=()=>table().findIndex(r=>r.id==0)+1;
const myFecha=i=>{const f=S.lg.fx[i].find(p=>p.includes(0));const opp=f[0]||f[1];const away=f[1]==0;const r=S.lg.res.slice(i*3,i*3+3).find(x=>x[0]==0||x[1]==0);if(!r)return{opp,away};const me=r[0]==0?r[2]:r[3],th=r[0]==0?r[3]:r[2];return{opp,away,me,th,r:me>th?'W':me==th?'D':'L'}};
const CUPS={sur:{n:'Copa Sureña',de:'de la Copa Sureña',r:['Cuartos de final','Semifinal','Final'],at:[3,6,9],A:85,pay:250000,win:2000000},lib:{n:'Copa Libertadora',de:'de la Copa Libertadora',r:['Octavos de final','Cuartos de final','Semifinal','Final'],at:[2,4,6,8],A:88,pay:500000,win:5000000},mun:{n:'Mundialito de Clubes',de:'del Mundialito de Clubes',r:['Semifinal','Final'],at:[3,7],A:95,pay:2000000,win:12000000}};
const CUPT={sud:[['Nacional de Montevista','NMV','#ffffff','#0b2d6b'],['Colo Andino','CAN','#f4efe2','#1b1b1b'],['Cerro Alto','CAL','#c0392b','#1b3a8c'],['Atlético Cafetero','CAF','#d01c1f','#ffffff'],['Liga de la Sierra','LDS','#ffffff','#1b1b1b'],['Altiplano FC','ALT','#7cc4ef','#ffffff'],['Bandeirantes','BAN','#1f7a3c','#ffffff'],['Coroa do Rio','CDR','#b3122e','#1b1b1b'],['Universitario del Pacífico','UPA','#f4efe2','#8b1e3f'],['Tricolor Paulista','TRP','#d01c1f','#1b1b1b']],mun:[['Real Imperial','RIM','#ffffff','#d4af37'],['Rot-Weiss Bergstadt','RWB','#d01c1f','#ffffff'],['Lions of Albion','LOA','#103f8f','#ffffff'],['Club du Littoral','CDL','#13294b','#d01c1f']]};
const cupRival=c=>{const D=CUPS[c.id],pool=CUPT[c.id=='mun'?'mun':'sud'];return rivalAt(pool[(c.o+c.rd*3)%pool.length],D.A+c.rd*2,900+c.rd*31+(S.season||0)*7+c.o)};
const cupDue=()=>(S.cups||[]).find(c=>c.alive&&c.rd<CUPS[c.id].r.length&&CUPS[c.id].at[c.rd]<=S.car.fx)||null;
const posText=()=>{const t=table(),i=myPos(),me=t[i-1],left=FECHAS-S.car.fx;let s=i==1?(t[1].pts==me.pts?'Vas primero, igualado en puntos con el segundo.':`Vas primero, ${t[0].pts-t[1].pts} ${t[0].pts-t[1].pts==1?'punto':'puntos'} arriba del segundo.`):t[0].pts==me.pts?`Vas ${i}º, igualado con el puntero.`:`Vas ${i}º, a ${t[0].pts-me.pts} ${t[0].pts-me.pts==1?'punto':'puntos'} del puntero.`;if(i==6&&S.lg.d>0)s+=' Estás en zona de descenso.';return s+(left?` ${left==1?'Queda una fecha':'Quedan '+left+' fechas'}.`:'')};
const applyClub=()=>{Object.assign(HOME,S.club);HOME.short=abbr(HOME.name);document.querySelectorAll('.cport:not([data-fix])').forEach(c=>{c.dataset.c1=HOME.c1;c.dataset.c2=HOME.c2})};
const grow=n=>{for(let i=0;i<n;i++){const p=S.squad[Math.random()*S.squad.length|0];const k=['spd','pas','sho','def'][Math.random()*4|0];p[k]=Math.min(99,p[k]+1);p.o=ovr(p)}};
const penalties=()=>{let a=0,b=0;for(let i=0;i<5;i++){a+=Math.random()<.76;b+=Math.random()<.72}while(a==b){a+=Math.random()<.76;b+=Math.random()<.72}return[a,b]};
const matchOpts=()=>{const st=ST[S.st];const cu=cupDue();let away,leg,cup=null;if(cu){away=cupRival(cu);leg=cu.rd%2==1;cup=cu.id}else{const p=S.lg.fx[S.car.fx].find(q=>q.includes(0));away=lgRival(p[0]||p[1]);leg=p[1]==0}if(leg)away.str*=1.04;return{st,grass:S.grass,crowd:leg?.12:crowdOf(st,S.grass,S.fans),away,leg,cup}};
const LEVELS=[['Barrio',0,2,0],['Ascenso',4,2,0],['Nacional',7,2,0],['Primera',9,2,0],['Leyenda',9,4,1.4]];
const lvlRival=i=>{const[,d,k,x]=LEVELS[i];const r=cpuRival(d,k,x);const pick=DIVS[d][1][Math.random()*5|0];return Object.assign(r,{name:pick[0],short:pick[1],c1:pick[2],c2:pick[3]})};
const streakOpts=n=>{const d=Math.min(9,n/2|0),k=n%5;const st=ST[Math.round(d*5/9)];return{st,grass:st.maxG*.9,crowd:.55,away:cpuRival(d,k,n>=18?(n-17)*.25:0),friendly:true,mode:'streak',n,len:90}};
const keepOnly=(m,keep)=>m.ps.forEach(p=>{if(!keep(p)){p.out=true;p.x=-30;p.y=-30}});
const place=(m,t,i,x,y)=>{const p=m.ps.find(q=>q.t==t&&q.i==i);p.x=x;p.y=y;p.vx=p.vy=0;p.fx=t?-1:1;p.fy=0;return p};
const give=(m,p)=>{Object.assign(m.ball,{owner:p,x:p.x+1,y:p.y,z:0,vx:0,vy:0,vz:0,last:p.t,target:null,shot:false});m.ctrl=p;m.pause=.9};
const byGoal=(m,a,b,c)=>{const g=m.goals.find(x=>x.t==0);if(!g)return 0;const left=m.len-g.time;return left>=a?3:left>=b?2:1};
const byDiff=m=>{const d=m.score[0]-m.score[1];return d<0?0:d==0?1:d==1?2:3};
const CH=[
{id:'mano',marks:['Gol', 'Gol en menos de 9 segundos', 'Gol en menos de 5 segundos'],name:'Mano a mano',desc:'Quedaste solo frente al arquero. Tenés 15 segundos.',goal:'1 estrella si la metés, 2 si tardás menos de 9 segundos, 3 si tardás menos de 5.',len:15,endOnGoal:1,endOnLoss:1,lvl:[2,1],setup:m=>{keepOnly(m,p=>(p.t==0&&p.i==4)||(p.t==1&&p.gk));give(m,place(m,0,4,64,36))},judge:m=>byGoal(m,10,6)},
{id:'contra',marks:['Gol', 'Gol en menos de 13 segundos', 'Gol en menos de 8 segundos'],name:'Contragolpe',desc:'Salieron rápido: tres de los tuyos contra dos defensores y el arquero. 20 segundos.',goal:'1 estrella si es gol, 2 si tardás menos de 13 segundos, 3 si tardás menos de 8.',len:20,endOnGoal:1,endOnLoss:1,lvl:[2,1],setup:m=>{keepOnly(m,p=>(p.t==0&&p.i>=2)||(p.t==1&&(p.gk||p.i==1||p.i==2)));place(m,0,2,64,15);place(m,0,4,66,49);place(m,1,1,74,29);place(m,1,2,76,36);give(m,place(m,0,3,58,32))},judge:m=>byGoal(m,12,7)},
{id:'corner',marks:['Gol', 'Gol en menos de 6 segundos', 'Gol de cabeza'],name:'Córner a favor',desc:'Tocá a un compañero para tirarle el centro. Cuando le llega, elegís adónde cabecea. 12 segundos.',goal:'1 estrella si es gol, 2 si es en menos de 6 segundos, 3 si es de cabeza.',len:12,endOnGoal:1,endOnLoss:1,lvl:[2,1],setup:m=>{keepOnly(m,p=>(p.t==0&&p.i>=1)||(p.t==1&&p.i<=3));const n=m.ps.find(q=>q.t==0&&q.i==1);m.setCorner(n,W-.6,H-.8,1);m.ctrl=n;m.say=()=>{}},judge:m=>{const g=m.goals.find(x=>x.t==0);return !g?0:g.head?3:g.time<6?2:1}},
{id:'ultimo',marks:['Empatar', 'Ganar', 'Ganar por dos'],name:'Último minuto',desc:'Perdés 1 a 0 y quedan 40 segundos.',goal:'1 estrella si empatás, 2 si ganás, 3 si ganás por dos.',len:40,score:[0,1],lvl:[3,0],judge:byDiff},
{id:'aguante',marks:['Empatar', 'Ganar 1 a 0', 'Hacer otro gol'],name:'Aguantá',desc:'Ganás 1 a 0, quedan 45 segundos y el rival se viene con todo.',goal:'1 estrella si empatás, 2 si ganás 1 a 0, 3 si hacés otro.',len:45,score:[1,0],kick:1,rivalMent:1,lvl:[4,0],judge:byDiff},
{id:'remontada',marks:['Empatar', 'Ganar', 'Ganar por dos'],name:'La remontada',desc:'Perdés 2 a 0 en tu cancha. Tenés un minuto y medio.',goal:'1 estrella si empatás, 2 si ganás, 3 si ganás por dos.',len:90,score:[0,2],lvl:[3,1],judge:byDiff}];
const CHI={mano:'target',contra:'speed',corner:'corner',ultimo:'clock',aguante:'defend',remontada:'rise'};
const DRILLS=[['shot','shot'],['pass','pass'],['save','glove'],['guard','defend']];
const drillOpts=(k,i=0)=>{const st=ST[Math.min(S.st,5)];return{st,grass:st.maxG*.9,crowd:.3,away:lvlRival(1),friendly:true,mode:'drill',drill:{k,i},len:1e6}};
const chOpts=c=>{const st=ST[Math.min(S.st,5)];return{st,grass:Math.max(S.grass,.6),crowd:.6,away:cpuRival(S.car.d+c.lvl[0]-3,c.lvl[1]),friendly:true,mode:'ch',ch:c.id,len:c.len,score:c.score,kick:c.kick,rivalMent:c.rivalMent,endOnGoal:c.endOnGoal,endOnLoss:c.endOnLoss,setup:c.setup}};
const starStr=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const touchDev=()=>matchMedia('(pointer:coarse)').matches;
const schemeNow=()=>touchDev()?(S.opt.scheme=='stick'?'stick':'jug'):S.opt.scheme=='keys'?'keys':'jug';
const SCHEMES=()=>touchDev()?[['jug','Jugadas clave','tap'],['stick','Joystick','stick']]:[['jug','Jugadas clave','tap'],['keys','Teclado','keys']];
const ic=n=>`<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[n]}"/></svg>`;
document.querySelectorAll('[data-ic]').forEach(e=>e.innerHTML=ic(e.dataset.ic));
const lab=(el,t,sub)=>{el.querySelector('b').textContent=t;if(sub!=null)el.querySelector('small').textContent=sub};
const rb=(id,icon,t,o={})=>`<button class="rb${o.c?' '+o.c:''}"${id?` id="${id}"`:''}${o.a||''}><i class="disc">${ic(icon)}</i><b>${t}</b></button>`;
const main=(id,icon,t,a='')=>`<button class="b1"${id?` id="${id}"`:''}${a}>${ic(icon)}<b>${t}</b></button>`;
const XB=`<button class="disc x" data-close aria-label="Cerrar">${ic('close')}</button>`;
const facts=l=>`<div class="facts">${l.map(([i,v,t])=>`<div>${i[0]=='<'?`<i>${i}</i>`:`<i>${ic(i)}</i>`}<b>${v}</b><small>${t}</small></div>`).join('')}</div>`;
const set=(t,id,html)=>`<div class="set"><span>${t}</span>${html}</div>`;
function seg(id,opts,val,cls=''){return`<div class="seg pick ${cls}" id="${id}" role="group">${opts.map(([v,t,i])=>`<button data-v="${v}" aria-label="${t}" aria-pressed="${String(v)===String(val)}">${ICONS[i]?`<i>${ic(i)}</i>`:`<i>${i}</i>`}<span>${t}</span></button>`).join('')}</div>`}
function wireSeg(root,id,on){root.querySelectorAll('#'+id+' button').forEach(b=>b.onclick=()=>{root.querySelectorAll('#'+id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));sfx('ui');on(b.dataset.v)})}
const schemeSay=v=>v=='jug'?'El partido corre solo y se frena cuando te toca decidir.':'Manejás al jugador todo el partido.';
const tog=(id,t,on,off,v)=>`<button class="tog" id="${id}" aria-pressed="${!!v}"><i class="on">${ic(on)}</i><i class="off">${ic(off)}</i><b>${t}</b></button>`;
function wireTog(root,id,on){const b=root.querySelector('#'+id);if(b)b.onclick=()=>{const v=b.getAttribute('aria-pressed')!='true';b.setAttribute('aria-pressed',v);on(v);sfx('ui')}}
function optsHtml(inMatch){return set('Control','',seg('oScheme',SCHEMES(),schemeNow()))+(inMatch?'':`<p class="note" id="oSay">${schemeSay(schemeNow())}</p>`)+`<div class="togs">${tog('oSnd','Sonido','soundOn','soundOff',S.opt.snd)}${touchDev()?tog('oVib','Vibración','buzzOn','buzzOff',S.opt.vib):''}${tog('oSpd','Más lento','walk','walk',S.opt.speed<1)}</div>`+(inMatch?'':`<div class="wipe">${rb('oWipe','trash','Empezar de cero',{c:'del'})}${rb('oCred','help','Créditos',{a:' aria-expanded="false"'})}<span class="note" id="oWipeN"></span></div>`)}
function wireOpts(root){wireSeg(root,'oScheme',v=>{S.opt.scheme=v;save();const say=root.querySelector('#oSay');if(say)say.textContent=schemeSay(v);if(M)setScheme(v)});wireTog(root,'oSnd',v=>{S.opt.snd=+v;save();sfx('ui')});wireTog(root,'oVib',v=>{S.opt.vib=+v;save()});wireTog(root,'oSpd',v=>{S.opt.speed=v?.8:1;save()});const cred=root.querySelector('#oCred');if(cred)cred.onclick=()=>{const note=root.querySelector('#oCredN');note.hidden=!note.hidden;cred.setAttribute('aria-expanded',!note.hidden)};const w=root.querySelector('#oWipe');if(w)w.onclick=()=>{if(!w.dataset.sure){w.dataset.sure=1;lab(w,'Sí, borrar todo');w.classList.add('sure');root.querySelector('#oWipeN').textContent='Borra el club, la plata y los récords. No se puede deshacer.';return}wiped=true;try{localStorage.removeItem(KEY)}catch(e){}location.hash='#menu';location.reload()}}
let sheetBack=null;
function sheet(html,back,tone=''){const b=$('#sheetBox');b.className='box'+(tone?' tone '+tone:'');b.innerHTML=html;$('#sheet').classList.add('on');sheetBack=back||null;const f=b.querySelector('.b1')||b.querySelector('button');f&&f.focus();const x=b.querySelector('[data-close]');if(x)x.onclick=closeSheet;return b}
function closeSheet(){$('#sheet').classList.remove('on')}
function openMode(k,id){sfx('ui');
if(k=='opts'){const b=sheet(`${XB}<h2>Ajustes</h2>${optsHtml()}<p class="note" id="oCredN" hidden>Animaciones de Mixamo, de Adobe. Hinchada de Gregor Quendel (CC BY 4.0). Golpes y botones de OpenGameArt y Kenney (CC0).</p>`,null,'k5');wireOpts(b);return}
if(k=='quick'){const q={lvl:1,st:Math.min(S.st,5),len:120};const pickRow=(t,id,opts,v)=>`<div class="opt"><p class="sheetlbl">${t}<b id="${id}V">${opts.find(o=>o[0]==v)[1]}</b></p>${seg(id,opts,v,'full')}</div>`,LV=LEVELS.map((l,i)=>[i,l[0],String(i+1)]),SV=ST.map((x,i)=>[i,stShort(x),'<canvas></canvas>']),TV=[[90,'90 segundos','90s'],[120,'2 minutos','2m'],[240,'4 minutos','4m']];
const b=sheet(`${XB}<h2>Partido rápido</h2>${pickRow('Rival','qLvl',LV,q.lvl)}${pickRow('Cancha','qSt',SV,q.st)}${pickRow('Duración','qLen',TV,q.len)}<div class="acts">${rb('qStreak','streak','Racha')}${main('qGo','play','Jugar')}</div>`,null,'k1');b.querySelectorAll('#qSt canvas').forEach((c,i)=>requestAnimationFrame(()=>preview(c,ST[i],ST[i].maxG*.85,.7,true)));const told=(id,l,v)=>{b.querySelector('#'+id+'V').textContent=l.find(o=>o[0]==v)[1]};const qs=b.querySelector('#qStreak');if(qs)qs.onclick=()=>openMode('streak');
wireSeg(b,'qLvl',v=>{q.lvl=+v;told('qLvl',LV,v)});wireSeg(b,'qSt',v=>{q.st=+v;told('qSt',SV,v)});wireSeg(b,'qLen',v=>{q.len=+v;told('qLen',TV,v)});$('#qGo').onclick=()=>{closeSheet();const st=ST[q.st];startMatch({st,grass:st.maxG*.9,crowd:.65,away:lvlRival(q.lvl),friendly:true,mode:'quick',lvl:q.lvl,len:q.len})};return}
if(k=='streak'){const b=sheet(`${XB}<h2>Racha</h2><p class="note">Ganá y el rival siguiente es más difícil. Si perdés, se corta.</p>${facts([['medal',S.best,'Tu récord'],['clock','90s','Cada partido'],['stadium','Cada 3','Cambia la cancha'],['target','Penales','Si empatás']])}<div class="acts">${main('sGo','play','Arrancar')}</div>`,null,'k1');$('#sGo').onclick=()=>{closeSheet();startMatch(streakOpts(0))};return}
if(k=='ch'){const b=sheet(`${XB}<h2>Desafíos</h2><div class="medals six tiled">${CH.map(c=>{const n=S.ch[c.id]||0;return`<button class="rb${n?' won':''}" data-c="${c.id}" aria-label="${c.name}. ${c.desc} ${n} de 3 estrellas"><i class="disc">${ic(CHI[c.id])}</i><b>${c.name}</b><span class="stars" aria-hidden="true">${'★'.repeat(n)}<i data-e="${'★'.repeat(3-n)}"></i></span></button>`}).join('')}</div>`,null,'k2');b.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{openMode('brief',x.dataset.c)});return}
if(k=='brief'){const c=CH.find(q=>q.id==id),n=S.ch[c.id]||0,b=sheet(`${XB}<h2>${c.name}</h2><p>${c.desc}</p><div class="marks">${c.marks.map((m,i)=>`<div class="row${n>i?' won':''}"><span class="stars" aria-hidden="true">${(n>i?'★':'☆').repeat(i+1)}</span><b>${m}</b></div>`).join('')}</div><div class="acts">${rb('chBack','target','Desafíos')}${main('chGo','play','Jugar')}</div>`,null,'k2');b.querySelector('#chBack').onclick=()=>openMode('ch');b.querySelector('#chGo').onclick=()=>{closeSheet();startMatch(chOpts(c))};return}
if(k=='drill'){const b=sheet(`${XB}<h2>Entrenamiento</h2><div class="medals four tiled">${DRILLS.map(([k,i])=>`<button class="rb" data-k="${k}"><i class="disc">${ic(i)}</i><b>${DRILL[k].name}</b></button>`).join('')}</div>`,null,'k3');b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{closeSheet();startMatch(drillOpts(x.dataset.k))});return}
if(k=='friend'){const b=sheet(`${XB}<h2>Contra un amigo</h2><ol class="steps"><li><i>${ic('ball')}</i>Jugás la ida contra la CPU</li><li><i>${ic('send')}</i>Le mandás el resultado</li><li><i>${ic('swap')}</i>Tu amigo juega la vuelta</li></ol><div class="acts">${main('fGo','play','Jugar la ida')}</div>`,null,'k4');$('#fGo').onclick=()=>{closeSheet();const st=ST[S.st];startMatch({st,grass:S.grass,crowd:crowdOf(st,S.grass,S.fans),away:lvlRival(2),friendly:true,mode:'friend'})}}}

const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const avgO=pl=>Math.round(pl.reduce((a,p)=>a+p.o,0)/pl.length);
const band=o=>{const a=AVG(S.lg?S.lg.d:0);return o>=a+8?'hi':o>=a?'md':o>=a-6?'lo':'xl'};
const ovTag=o=>`<span class="ov ${band(o)}">${o}</span>`;
const shortN=(p,m)=>{const n=lastN(p.st.n);return m.ps.some(q=>q.t!==p.t&&lastN(q.st.n)===n)?`${p.st.n[0]}. ${n}`:n};
const lastN=n=>{const w=n.split(' ');return w.length>1?w.slice(1).join(' '):n};
const POSN={ARQ:'Arquero',DEF:'Defensor',MED:'Mediocampista',DEL:'Delantero'};
const MENT=[[-1,'Defender','Se meten atrás y salen de contra. Las piernas aguantan más.'],[0,'Equilibrado','Presionan en la mitad de la cancha. Lo normal.'],[1,'Atacar','Aprietan arriba y suben todos. Cansa más y deja espacios atrás.']];
const hsh=t=>[...t].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const rform=r=>{const R=mk(hsh(r.name)+S.car.d*97+S.car.fx*13+(S.season||0)*5);const w=.3+Math.min(.3,(r.lvl||0)*.05);return Array.from({length:5},()=>{const x=R();return x<w?'W':x<w+.28?'D':'L'})};
const formHtml=f=>!f.length?'':`<div class="form">${f.map(r=>`<span class="${r}">${{W:'G',D:'E',L:'P',N:'·'}[r]}</span>`).join('')}</div>`;
const xg=o=>{const me=avgO(homeTeam().pl),th=avgO(o.away.pl);const d=(me-th)/12;const home=!o.leg;const m=S.tm||0;let a=1.3*Math.exp(d)*(home?1.12:.95),b=1.3*Math.exp(-d)*(home?.92:1.1);if(m>0){a*=1.2;b*=1.25}if(m<0){a*=.75;b*=.7}return[a,b]};
const pois=l=>{let k=0,p=1;const L=Math.exp(-l);do{k++;p*=Math.random()}while(p>L&&k<9);return k-1};
const odds=o=>{const[a,b]=xg(o);const pf=(l,k)=>{let f=1;for(let i=2;i<=k;i++)f*=i;return Math.exp(-l)*l**k/f};let w=0,d=0;for(let i=0;i<10;i++)for(let j=0;j<10;j++){const q=pf(a,i)*pf(b,j);if(i>j)w+=q;else if(i==j)d+=q}return[w,d,1-w-d].map(x=>Math.round(x*100))};
const mail=(f,sub,b,a,must)=>{S.inbox=S.inbox||[];S.mid=(S.mid||0)+1;S.inbox.unshift({id:S.mid,d:S.day||1,f,s:sub,b,a:a||null,r:0,must:must?1:0});S.inbox=S.inbox.slice(0,30)};
const scoutReport=()=>{const o=matchOpts(),r=o.away;const me=xiO(),th=avgO(r.pl);const star=r.pl.slice().sort((a,b)=>b.o-a.o)[0];const[win]=odds(o);const tip=win<36?'En los papeles son mejores. Conviene defender y salir rápido.':win>50?'Somos mejores. Si atacamos arriba les va a costar salir.':'Partido parejo. Salgamos equilibrados.';const cu=cupDue();mail('Ayudante de campo',`Informe del rival: ${r.name}`,`${cu?CUPS[cu.id].n+', '+CUPS[cu.id].r[cu.rd].toLowerCase()+'.':'Fecha '+(S.car.fx+1)+' de '+FECHAS+'.'} ${o.leg?'De visitante.':'En nuestra cancha.'} Ellos tienen media ${th} y nosotros ${me}. Ojo con ${star.n}, ${POSN[star.pos].toLowerCase()}, media ${star.o}. ${wayOf(r.name).say}. ${tip}`,['Al partido','jugar'])};
const ensureInbox=()=>{if(S.inbox)return;S.day=S.day||1;S.inbox=[];mail('Presidente',`Bienvenido a ${HOME.name}`,`Son diez fechas. Si salimos primeros, ascendemos.`,['Ver el camino','carrera'],1);scoutReport();save()};
const FROMI={Presidente:'boss','Ayudante de campo':'board',Canchero:'sprout','Centro de ojeo':'scout',Hinchada:'horn','Médico':'medic',Prensa:'press','Preparador físico':'gym','Secretaría':'sign',Tesorero:'coins',Utilero:'shirt','Banco Santardes':'bank',Municipalidad:'city',Representante:'boss'};
const STAFF=['#4a3f8c','#2b2550'],bust=f=>`<div class="who2">${gfx()?`<canvas class="cport bust" width="48" height="52" data-n="${esc(f)}" data-fix="1" data-c1="${STAFF[0]}" data-c2="${STAFF[1]}" aria-hidden="true"></canvas>`:''}<p class="cfrom">${esc(f)}</p></div>`;
const avatar=f=>gfx()?`<canvas class="cport av" width="48" height="52" data-n="${esc(f)}" data-fix="1" data-c1="${STAFF[0]}" data-c2="${STAFF[1]}" aria-hidden="true"></canvas>`:fromI(f),fromI=f=>`<i class="dot">${ic(FROMI[f]||'mail')}</i>`;
let openMsg=null;
function doAct(k){sfx('ui');if(k=='seed'){const st=ST[S.st];const cost=Math.round(1500+st.cap*.6);if(S.money>=cost&&S.grass<st.maxG-.01){S.money-=cost;S.grass=st.maxG;save();backdrop();renderHome()}else location.hash='#estadios';return}if(k=='ch'){openMode('ch');return}location.hash='#'+k}
const wideNews=()=>innerWidth>700;
function renderInbox(){const L=S.inbox||[];if(wideNews()&&L.length&&!L.some(m=>m.id==openMsg))openMsg=(L.find(m=>!m.r)||L[0]).id;const cur=L.find(m=>m.id==openMsg);if(wideNews()&&cur&&!cur.r){cur.r=1;save()}
const nr=$('#nread');if(nr){nr.innerHTML=cur?`<p class="nfrom">${fromI(cur.f)}${esc(cur.f)}<span>Día ${cur.d}</span></p><h2>${esc(cur.s)}</h2><p class="nbody">${esc(cur.b)}</p><div class="acts">${cur.a?`<button class="b1" data-a="${cur.a[1]}">${esc(cur.a[0])}</button>`:''}${L.indexOf(cur)<L.length-1?`<button class="disc" id="nNext" aria-label="Siguiente">${ic('next')}</button>`:''}</div>`:'<p class="nbody">Sin mensajes todavía.</p>';nr.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>doAct(b.dataset.a));const nx=nr.querySelector('#nNext');if(nx)nx.onclick=()=>{openMsg=L[L.indexOf(cur)+1].id;sfx('ui');renderInbox()}}
const un=L.filter(m=>!m.r).length;$('#unread').textContent=un?un+(un==1?' sin leer':' sin leer'):'';$('#bdg').textContent=un||'';
$('#msgs').innerHTML=L.map(m=>`<li class="msg${m.r?'':' new'}${openMsg==m.id?' open':''}"><button class="mh" data-id="${m.id}" aria-expanded="${openMsg==m.id}">${avatar(m.f)}<span class="from">${esc(m.f)}</span><span class="day${m.must&&!m.r?' must':''}">${m.must&&!m.r?'Importante':'Día '+m.d}</span><span class="subj">${esc(m.s)}</span></button><div class="mb"><p>${esc(m.b)}</p>${m.a?`<button class="b2" data-a="${m.a[1]}">${esc(m.a[0])}</button>`:''}</div></li>`).join('');
$('#msgs').querySelectorAll('.mh').forEach(b=>b.onclick=()=>{const id=+b.dataset.id;openMsg=wideNews()?id:openMsg==id?null:id;const m=L.find(x=>x.id==id);if(m&&!m.r){m.r=1;save()}renderInbox();const nb=$('#msgs').querySelector(`[data-id="${id}"]`);nb&&nb.focus()});
$('#msgs').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>doAct(b.dataset.a))}
const ALIAS={previa:'jugar',tactica:'plantel'};
const curView=()=>{let h=(location.hash||'#menu').slice(1);h=ALIAS[h]||h;return views.some(x=>x.dataset.v==h)?h:'menu'};
function mentSeg(id,after){const root=$('#'+id).parentNode;$('#'+id).innerHTML=seg(id+'S',MENT.map((m,i)=>[m[0],m[1],['defend','balance','attack'][i]]),S.tm||0);wireSeg(root,id+'S',v=>{S.tm=+v;save();after&&after()})}
function renderPrevia(){const o=matchOpts(),r=o.away,c=S.car;
const cu=cupDue();$('#pvNeed').innerHTML=ic(cu?'trophy':o.leg?'away':'home')+`<span>${cu?`${CUPS[cu.id].r[cu.rd]}, ${o.leg?'de visitante':'de local'}`:o.leg?'De visitante':esc(o.st.name)}</span>`;
const od=()=>{const[w]=odds(o);$('#pvOdds').innerHTML=`Ganás <b>${w}%</b>`;$('#pvSim').setAttribute('aria-label',`Simular. Ganás el ${w}% de las veces`)};mentSeg('pvMent',od);od();
$('#pvPlay').onclick=()=>startMatch(matchOpts());$('#pvSim').onclick=()=>simulate(matchOpts());backdrop()}
function simulate(o){sfx('whistle');const[x,y]=xg(o);const a=pois(x),b=pois(y);o.sim=1;ov.classList.add('on','sim');$('#pause').classList.remove('on');const T=[homeTeam(),o.away];const goals=[];const pick=t=>{const pl=T[t].pl.filter(p=>p.pos!='ARQ');const w=pl.map(p=>p.pos=='DEL'?4:p.pos=='MED'?2:1);let q=Math.random()*w.reduce((s,v)=>s+v,0);for(let i=0;i<pl.length;i++){q-=w[i];if(q<=0)return pl[i]}return pl[0]};for(let i=0;i<a;i++)goals.push({t:0,time:Math.random(),p:{st:pick(0)}});for(let i=0;i<b;i++)goals.push({t:1,time:Math.random(),p:{st:pick(1)}});endMatch({score:[a,b],o,st:o.st,crowd:o.crowd,T,goals,len:1})}
function swapTarget(p){let best=-1;S.squad.forEach((q,i)=>{if(q.pos==p.pos&&(best<0||q.o<S.squad[best].o))best=i});return best}
function doSwap(j){const p=S.youth[j];const i=swapTarget(p);if(i<0)return;const out=S.squad[i];S.squad[i]=p;S.youth[j]=out;save();sfx('ui');closeSheet();route()}
function ficha(key){const bench=key[0]=='y',i=+key.slice(1),p=(bench?S.youth:S.squad)[i];if(!p)return;sfx('ui');const t=bench?swapTarget(p):-1;const reveal=p.leg?2:p.pot?Math.min(p.pot,2):0;
const b=sheet(`${XB}<div class="ficha"><canvas class="cport" width="48" height="52" data-n="${esc(p.n)}" data-c1="${p.leg?'#1b1b1b':HOME.c1}" data-c2="${p.leg?'#ffd23f':HOME.c2}" aria-hidden="true"></canvas><div><h2>${esc(p.n)}</h2><p class="note">${POSN[p.pos]}, ${p.age} años${p.a?', “'+esc(p.a)+'”':''}<br>${bench?'En el banco':'Titular con el '+p.num+(atSlot(p,i).off?`<br>Juega de ${POSN[FM(S.tac).pos[i]].toLowerCase()}: rinde ${atSlot(p,i).o}`:'')}</p></div>${ovTag(p.o)}</div>${statBars(p)}${p.leg?`<p class="note">${esc(p.note)}</p>`:''}${facts([[cndTag(p.cnd||0),CNDN[(p.cnd||0)+2],'Estado'],['tag',fmt(PRICE(p)),'Valor'],['wallet',fmt(wageOf(p)),'Sueldo'],...(p.pot?[['star',`<span class="stars">${stars(p,reveal)}</span>`,'Potencial']]:[])])}${t>=0||bench||S.youth.some(q=>q.pos==p.pos)?`<div class="acts">${bench?rb('fSell','coins',fmt(Math.round(PRICE(p)*.5)),{a:` aria-label="Vender por ${fmt(Math.round(PRICE(p)*.5))}"`}):''}${t>=0?main('fSwap','swap',`Entra por ${esc(lastN(S.squad[t].n))}`):''}${!bench?S.youth.map((q,j)=>q.pos==p.pos?main('','swap',`Entra ${esc(lastN(q.n))} (${q.o})`,` data-in="${j}"`):'').join(''):''}</div>`:''}`);
const sw=b.querySelector('#fSwap');if(sw)sw.onclick=()=>doSwap(i);b.querySelectorAll('[data-in]').forEach(x=>x.onclick=()=>{const j=+x.dataset.in;const q=S.youth[j];S.youth[j]=S.squad[i];S.squad[i]=q;save();sfx('ui');closeSheet();route()});const sl=b.querySelector('#fSell');if(sl)sl.onclick=()=>{S.money+=Math.round(PRICE(p)*.5);S.youth.splice(i,1);save();sfx('ui');closeSheet();route()}}
let sortK='num',sortD=1;
const SCOLS=[['num','#'],['n','Nombre'],['pos','Pos'],['o','Media'],['cnd','Est'],['spd','Vel','ex'],['pas','Pas','ex'],['sho','Tir','ex'],['def','Def','ex'],['age','Edad','ex']];
const POSO={ARQ:0,DEF:1,MED:2,DEL:3};
function sqTable(el,list,pre){const rows=list.map((p,i)=>({p,k:pre+i}));const val=p=>sortK=='pos'?POSO[p.pos]:p[sortK];rows.sort((A,B)=>{const a=val(A.p),b=val(B.p);return(a<b?-1:a>b?1:0)*sortD});
el.innerHTML=`<thead><tr>${SCOLS.map(([k,t,x])=>`<th class="${x||''}" ${sortK==k?`aria-sort="${sortD>0?'ascending':'descending'}"`:''}><button data-s="${k}">${t}</button></th>`).join('')}</tr></thead><tbody>${rows.map(({p,k})=>`<tr><td class="n">${p.num}</td><td><button class="nm" data-p="${k}">${esc(p.n)}</button></td><td class="pz">${p.pos}</td><td>${ovTag(p.o)}</td><td>${cndTag(p.cnd||0)}</td><td class="ex">${p.spd}</td><td class="ex">${p.pas}</td><td class="ex">${p.sho}</td><td class="ex">${p.def}</td><td class="ex">${p.age}</td></tr>`).join('')}</tbody>`;
el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const k=b.dataset.s;if(sortK==k)sortD=-sortD;else{sortK=k;sortD=['n','pos','num'].includes(k)?1:-1}renderSquad()});el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>ficha(b.dataset.p))}
let mkF='',mkSel=0;
const STATS=[['Velocidad','spd'],['Pase','pas'],['Tiro','sho'],['Defensa','def']];
const STI={spd:'speed',pas:'pass',sho:'shot',def:'defend'};
const statBars=(p,than)=>STATS.map(([l,k])=>{const d=than&&!(p.pos=='ARQ'&&k=='sho')?p[k]-than[k]:0;return`<div class="row bar"><span>${ic(STI[k])}<em>${l}</em></span><b>${p[k]}${d?`<em class="${d>0?'up':'dn'}">${d>0?'+':''}${d}</em>`:''}</b><div class="meter"><i style="width:${Math.min(99,p[k])}%"></i></div></div>`}).join('');
function renderMkt(){const m=genMkt(),list=m.list.map((p,i)=>({p,i})).filter(x=>!mkF||x.p.pos==mkF);
if(!list.some(x=>x.i==mkSel))mkSel=list.length?list[0].i:-1;
$('#mkPos').innerHTML=[['','Todos'],['ARQ','ARQ'],['DEF','DEF'],['MED','MED'],['DEL','DEL']].map(([k,t])=>`<button data-f="${k}" aria-pressed="${mkF==k}">${t}</button>`).join('');
$('#mkPos').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{mkF=b.dataset.f;sfx('ui');renderMkt()});
$('#mkT').innerHTML=`<tbody>${list.map(({p,i})=>{const t=swapTarget(p),up=t>=0&&p.o>S.squad[t].o;return`<tr class="${i==mkSel?'on':''}"><td><button class="who" data-i="${i}" aria-pressed="${i==mkSel}">${face(p)}<span><b>${esc(p.n)}</b><small>${POSN[p.pos]}, ${p.age} años</small></span></button></td><td>${ovTag(p.o)}</td><td class="pr${S.money<PRICE(p)?' far':''}">${fmt(PRICE(p))}${up?'<small class="up">Te mejora</small>':''}</td></tr>`}).join('')}</tbody>`;
$('#mkT').querySelectorAll('tr').forEach(r=>r.onclick=()=>{const b=r.querySelector('[data-i]');mkSel=+b.dataset.i;sfx('tick');renderMkt();$('#mkMsg').textContent='';const again=$(`#mkT [data-i="${mkSel}"]`);again&&again.focus()});
$('#mkMsg').classList.toggle('fine',!!list.length);$('#mkMsg').textContent=list.length?`${list.length} ${list.length==1?'jugador':'jugadores'}. Lista nueva cada 3 fechas.`:'No queda nadie en esta posición. Cada tres fechas hay lista nueva.';mkHero(m)}
function mkHero(m){const el=$('#mkHero'),p=m.list[mkSel];if(!p){el.innerHTML='';return}
const t=swapTarget(p),his=t>=0?S.squad[t]:null,pr=PRICE(p),short=S.money<pr,full=S.youth.length>=8;
el.innerHTML=`<div class="hero"><h2>${esc(p.n)}</h2><p>${POSN[p.pos]}, ${p.age} años</p>${ovTag(p.o)}${his&&p.o!=his.o?`<b class="gain ${p.o>his.o?'up':'dn'}">${p.o>his.o?'+':''}${p.o-his.o}</b>`:''}</div><div class="panel hstat">${statBars(p,his)}${his?`<p class="note">Contra ${esc(lastN(his.n))}, tu ${POSN[p.pos].toLowerCase()} de ${his.o}. Sueldo ${fmt(wageOf(p))}.</p>`:''}<button class="b1" id="mkBuy" ${short||full?'disabled':''}>${ic('sign')}<b>${full?'Banco lleno':short?'Te faltan '+fmt(pr-S.money):'Fichar · '+fmt(pr)}</b></button></div>`;
$('#mkBuy').onclick=()=>{if(S.money<pr||S.youth.length>=8)return;S.money-=pr;const used=new Set(S.squad.concat(S.youth).map(q=>q.num));let n=p.pos=='ARQ'?12:14;while(used.has(n))n++;p.num=n;p.cnd=0;S.youth.push(p);m.list.splice(mkSel,1);sfx('ui');mail('Secretaría',`Fichamos a ${p.n}`,`${p.age} años, ${POSN[p.pos].toLowerCase()}, media ${p.o}. Pagamos ${fmt(pr)}. Ya está en el banco: desde su ficha lo subís al once.`,['Ver el plantel','plantel']);save();renderMkt();renderHome();$('#money').textContent=fmt(S.money);$('#mkMsg').textContent=`${p.n} ya es tuyo. Está en el banco.`}}
const spOffersNow=()=>{S.spOff=S.spOff&&S.spOff.s==(S.season||0)&&S.spOff.d==S.car.d?S.spOff:{s:S.season||0,d:S.car.d,l:spOffers()};return S.spOff.l};
const spList=()=>`<ul class="spl">${spOffersNow().map((o,i)=>`<li>${spLogo(o.id)}<div><b>${fmt(o.fee)}</b><small>por partido<br>${fmt(o.win)} más si ganás</small></div><button class="b2" data-sp="${i}" aria-label="Firmar con ${esc(o.n)}">Firmar</button></li>`).join('')}</ul>`;
const spSign=i=>{const o=spOffersNow()[i];S.sp={id:o.id,fee:o.fee,win:o.win};sfx('ui');mail('Tesorero',`Firmamos con ${o.n}`,`Nos pagan ${fmt(o.fee)} por partido y ${fmt(o.win)} más por cada victoria, hasta fin de temporada.`);S.inbox[0].r=1;save();renderHome()};
function spSheet(){const b=sheet(`${XB}${bust('Tesorero')}<h2>Marcas para tu camiseta</h2><p class="cbody">Elegí una. El contrato dura hasta fin de temporada.</p>${spList()}`);b.querySelectorAll('[data-sp]').forEach(x=>x.onclick=()=>{spSign(+x.dataset.sp);closeSheet()})}
function renderSpon(){const el=$('#spon');if(!el)return;if(S.sp){el.innerHTML=`<div class="spcur">${spLogo(S.sp.id)}<div><b>${esc(spName(S.sp.id))}</b><small>${fmt(S.sp.fee)} por partido, ${fmt(S.sp.win)} más si ganás. Hasta fin de temporada.</small></div></div>`;return}
el.innerHTML=spList();el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{spSign(+b.dataset.sp);renderSpon();renderInbox()})}
let sqSel=null;
const sqGet=k=>(k[0]=='y'?S.youth:S.squad)[+k.slice(1)];
const pRow=(p,k)=>`<button class="bchip${sqSel==k?' sel':''}${p.off?' off':''}" data-p="${k}" aria-pressed="${sqSel==k}" data-pos="${p.off||p.pos}">${face(p)}<i>${p.off||p.pos}</i><b>${esc(lastN(p.n))}${p.off?`<small>de ${p.off} en ${p.pos}</small>`:''}</b>${cndTag(p.cnd||0)}${['spd','pas','sho','def'].map(t=>`<span class="sv">${p[t]}</span>`).join('')}${ovTag(p.o)}</button>`;
function sqTap(k){if(sqSel==null){sqSel=k;sfx('tick');renderSquad();return}
if(sqSel==k){sqSel=null;renderSquad();ficha(k);return}
const a=sqSel;if(a[0]=='y'&&k[0]=='y'){sqSel=k;renderSquad();return}sqSwap(a,k)}
function sqSwap(a,b){if(a==b||(a[0]=='y'&&b[0]=='y'))return;const la=a[0]=='y'?S.youth:S.squad,lb=b[0]=='y'?S.youth:S.squad,ia=+a.slice(1),ib=+b.slice(1);const t=la[ia];la[ia]=lb[ib];lb[ib]=t;sqSel=null;save();sfx('ui');renderSquad();renderHome()}
const SQT='#pitch [data-p],#tXI [data-p],#tBench [data-p]';
let sqDrag=null,sqNoClick=0;
const sqUnder=(x,y)=>{const e=document.elementFromPoint(x,y);return e&&e.closest(SQT)};
const sqDragEnd=()=>{const d=sqDrag;sqDrag=null;if(!d||!d.on)return d;d.ghost.remove();document.body.classList.remove('sqdrag');document.querySelectorAll('.sqsrc,.sqdrop').forEach(x=>x.classList.remove('sqsrc','sqdrop'));sqNoClick=performance.now();return d};
addEventListener('pointermove',e=>{const d=sqDrag;if(!d||e.pointerId!==d.pid)return;
if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;d.on=true;const p=sqGet(d.k);const g=document.createElement('div');g.className='sqghost';g.innerHTML=`<i>${p.pos}</i><b>${esc(lastN(p.n))}</b>${ovTag(p.o)}`;document.body.appendChild(g);d.ghost=g;document.body.classList.add('sqdrag');d.el.classList.add('sqsrc');sfx('tick')}
d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';const t=sqUnder(e.clientX,e.clientY);document.querySelectorAll('.sqdrop').forEach(x=>x!==t&&x.classList.remove('sqdrop'));if(t&&t.dataset.p!=d.k&&!(d.k[0]=='y'&&t.dataset.p[0]=='y'))t.classList.add('sqdrop')});
addEventListener('pointerup',e=>{if(!sqDrag||e.pointerId!==sqDrag.pid)return;const d=sqDragEnd();if(!d||!d.on)return;const t=sqUnder(e.clientX,e.clientY);if(t)sqSwap(d.k,t.dataset.p)});
addEventListener('pointercancel',e=>{if(sqDrag&&e.pointerId===sqDrag.pid)sqDragEnd()});
const TURF={};
function turf(){const cv=$('#pitch .turf');if(!cv)return;const key=[S.st,S.grass.toFixed(2),HOME.c1].join();if(TURF.key!==key){TURF.art=document.createElement('canvas');GFX.turf(ST[S.st],S.grass,TURF.art);TURF.key=key}cv.width=TURF.art.width;cv.height=TURF.art.height;cv.getContext('2d').drawImage(TURF.art,0,0)}
function renderSquad(){$('#money').textContent=fmt(S.money);if(sqSel&&!sqGet(sqSel))sqSel=null;
const sel=sqSel&&sqGet(sqSel);$('#sqHint').innerHTML=ic('swap')+(sel?`Tocá con quién cambia ${esc(lastN(sel.n))}, o a él para ver su ficha.`:'Tocá dos jugadores para cambiarlos.');
$('#pitch').innerHTML=(gfx()?'<canvas class="turf" aria-hidden="true"></canvas>':'<i class="ln bx"></i><i class="ln sx"></i><i class="ln ar"></i>')+S.squad.map((p0,i)=>{const p=atSlot(p0,i);const[x,y]=FM(S.tac).slots[i];return`<button class="tk${sqSel=='s'+i?' sel':''}${p.off?' off':''}" data-p="s${i}" style="left:${(y/64*100).toFixed(1)}%;top:${(17+(40-x)/37*66).toFixed(1)}%" aria-label="${esc(p.n)}, ${p.off?POSN[p.off]+' jugando de '+POSN[p.pos].toLowerCase():POSN[p.pos]}, media ${p.o}, estado ${CNDN[(p.cnd||0)+2]}">${face(p0)}<i>${p.num}</i><b>${esc(lastN(p.n))}${cndTag(p.cnd||0)}</b><span class="tko"><em>${p.off?p.off+' en '+p.pos:p.pos}</em> ${p.o}</span></button>`}).join('');
turf();
$('#pitch').onclick=e=>{if((e.target===$('#pitch')||e.target.className=='turf')&&sqSel){sqSel=null;renderSquad()}};
$('#xiAvg').textContent='Media '+xiO()+' · sueldos '+fmt(wageBill())+' por partido';
$('#tacS').innerHTML=['31','22','13'].map(k=>[k,FORMS[k]]).map(([k,f])=>`<button data-t="${k}" aria-pressed="${S.tac==k}"><b>${f.name}</b><small>${f.note}</small></button>`).join('');
$('#tacS').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(S.tac==b.dataset.t)return;S.tac=b.dataset.t;sqSel=null;save();sfx('ui');renderSquad();renderHome();backdrop()});
$('#tXI').innerHTML=S.squad.map((p,i)=>pRow(atSlot(p,i),'s'+i)).join('');
$('#bnCount').textContent=S.youth.length?S.youth.length+' de 8':'';
$('#tBench').innerHTML=S.youth.map((p,j)=>pRow(p,'y'+j)).join('')+`<div class="slots">${S.youth.length<8?`<button class="slot" id="scoutBtn"><i>+</i><b>Juvenil</b><small>${fmt(scoutCost())}</small></button>`:''}<a class="slot" href="#mercado">${ic('tag')}<b>Mercado</b></a>${`<span class="slot">${ic('seat')}<b>Libre</b></span>`.repeat(Math.max(0,1-S.youth.length))}</div>`;
document.querySelectorAll(SQT).forEach(b=>{b.onclick=e=>{e.stopPropagation();if(performance.now()-sqNoClick<350)return;sqTap(b.dataset.p)};b.onpointerdown=e=>{if(e.button>0)return;if(e.pointerType!='mouse'&&!b.closest('#pitch'))return;sqDrag={k:b.dataset.p,x:e.clientX,y:e.clientY,el:b,on:false,pid:e.pointerId}}});
$('#squad2').classList.toggle('lst',sqList);$('#sqView').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',(b.dataset.v=='l')==sqList);b.onclick=()=>{sqList=b.dataset.v=='l';sfx('tick');renderSquad()}})}
let sqList=false;
function renderTac(){renderSquad()}

const crestSvg=(c1,c2,t)=>`<svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 3 45 9v20c0 12-9 19-21 24C12 48 3 41 3 29V9z" fill="var(--black)" opacity=".45"/><path d="M24 1 45 7v19c0 12-9 19-21 24C12 45 3 38 3 26V7z" fill="#fff"/><path d="M24 4.6 41.6 9.6V26c0 9.8-7.2 16-17.6 20.300C13.6 42 6.4 35.8 6.4 26V9.6z" fill="${c1}"/><path d="M24 4.6 41.6 9.6V26c0 9.8-7.2 16-17.6 20.3z" fill="${c2}" opacity=".92"/><path d="M4.5 18h39v13.5h-39z" fill="#1b1526"/><text x="24" y="29" text-anchor="middle" font-family="Lilita" font-weight="900" font-size="12" fill="#fff">${t}</text></svg>`;
const fitClub=hex=>{const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const cr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);let c=rgb(hex);const ink=L(rgb('#1d1c1a'));if(cr(L(c),ink)>=4.5&&cr(L(c),1)<4.5)return[hex,'#1d1c1a'];const pap=L(rgb('#f7f3ea'));for(let i=0;i<30&&cr(L(c),pap)<4.5;i++)c=c.map(v=>Math.round(v*.94));return['#'+c.map(v=>v.toString(16).padStart(2,'0')).join(''),'#fff']};
function renderHeader(){const c=S.car;$('#crest').innerHTML=crestSvg(HOME.c1,HOME.c2,HOME.short);$('#clName').textContent=HOME.name;$('#clSub').textContent=DIVN[c.d];const[club,clubInk]=fitClub(HOME.c1);document.documentElement.style.setProperty('--club',club);document.documentElement.style.setProperty('--club-ink',clubInk)}
function renderMenu(){const c=S.car;$('#mCar').textContent=S.form.length?'Seguir la carrera':'Empezar la carrera';$('#mCarS').textContent=`${DIVN[c.d]}, fecha ${c.fx+1} de ${FECHAS}`}

function renderHome(){const st=ST[S.st];const c=S.car;const o=matchOpts(),r=o.away;
$('#money').textContent=fmt(S.money);
const cu=cupDue();
$('#hPath').innerHTML=`<b>${DIVN[c.d]}</b><span class="dots ten">${Array.from({length:FECHAS},(_,i)=>`<i class="${i<c.fx?myFecha(i).r:i==c.fx?'now':''}"></i>`).join('')}</span><small>${cu?CUPS[cu.id].n+', '+CUPS[cu.id].r[cu.rd].toLowerCase():`Fecha ${c.fx+1} de ${FECHAS}`}${c.fx?`, vas ${myPos()}º`:''}</small>`;
const side=(t,k,f)=>`<span class="hside ${k}"><span class="crest">${crestSvg(t.c1,t.c2,t.short||abbr(t.name))}</span><b>${esc(t.name)}</b><span class="hmeta"><small>Media ${avgO(t.pl)}</small>${formHtml(f.concat(Array(Math.max(0,5-f.length)).fill('N')))}</span></span>`;
$('#pvVs').innerHTML=side(homeTeam(),'home',S.form.slice(-5))+'<i>vs</i>'+side(r,'away',rform(r));
const un=(S.inbox||[]).filter(m=>!m.r).length;
$('#bdg').textContent=un||'';
const stars=CH.reduce((a,c)=>a+(S.ch[c.id]||0),0);$('#mCh').textContent=`${stars}/${CH.length*3}`;
renderHeader()}

let CERE=null;
const cupSvg=()=>`<svg viewBox="0 0 64 64"><path d="M18 8h28v12c0 11-6 19-14 19S18 31 18 20z" fill="var(--gold-on-ink)" stroke="var(--cere-shadow)" stroke-width="2"/><path d="M18 12H9c0 9 4 14 10 15M46 12h9c0 9-4 14-10 15" fill="none" stroke="var(--gold-on-ink)" stroke-width="4" stroke-linecap="round"/><path d="M28 39h8v8h-8z" fill="var(--gold-on-ink)"/><path d="M20 47h24l3 9H17z" fill="var(--gold-on-ink)" stroke="var(--cere-shadow)" stroke-width="2"/><path d="M24 12v8c0 5 2 9 5 11" fill="none" stroke="var(--paper)" stroke-width="2.5" stroke-linecap="round" opacity=".55"/></svg>`;
let cereRun=0;
function showCere(c){const el=$('#cere');const quiet=c.k=='down';const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#cereArt').innerHTML=c.cup?cupSvg():crestSvg(HOME.c1,HOME.c2,HOME.short||'');
$('#cereT').textContent=c.t;
$('#cereStep').className='cstep'+(quiet?' down':'');
$('#cereStep').innerHTML=c.from!=null?`<s>${esc(c.from)}</s><b>${esc(c.to)}</b>`:`<b>${esc(c.to||'')}</b>`;
$('#cereP').style.display=c.prize?'':'none';el.classList.toggle('quiet',quiet);el.classList.toggle('live',!quiet&&!!gfx());el.classList.remove('done');el.classList.add('on');
const run=++cereRun;const n=$('#cereN');const fin=()=>{if(run!=cereRun)return;el.classList.add('done');n.textContent='+'+fmt(c.prize||0)};
if(reduce){fin()}else{n.textContent='+'+fmt(0);const t0=performance.now()+1500;const tick=t=>{if(run!=cereRun||el.classList.contains('done'))return;const k=clamp((t-t0)/900,0,1);n.textContent='+'+fmt(Math.round((c.prize||0)*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick);if(!quiet){setTimeout(()=>{if(run==cereRun)sfx('fanfare')},950);cereConfetti(run)}}
el.onclick=e=>{if(e.target.id=='cereGo'){cereRun++;el.classList.remove('on');$('#endbox').querySelector('button')?.focus();return}fin()};
el.onkeydown=e=>{if(e.key=='Escape'||e.key=='Enter'&&e.target.id!='cereGo'){e.preventDefault();fin()}};
setTimeout(()=>{if(run==cereRun)$('#cereGo').focus()},reduce?0:2500)}
function cereConfetti(run){const cv=$('#cereFx');const W=cv.width=innerWidth,H=cv.height=innerHeight;const g=cv.getContext('2d');const cols=[HOME.c1,HOME.c2,getComputedStyle(document.documentElement).getPropertyValue('--gold-on-ink').trim()||'gold'];const P=[];let t0=0;
const step=t=>{if(run!=cereRun||$('#cere').classList.contains('done')){g.clearRect(0,0,W,H);return}if(!t0){t0=t;for(let i=0;i<140;i++){const a=-Math.PI/2+(Math.random()-.5)*1.6;const v=6+Math.random()*9;P.push({x:W/2,y:H*.42,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*6,w:4+Math.random()*5,c:cols[i%3],s:(Math.random()-.5)*.3})}}const dt=Math.min(2,(t-(step.l||t))/16.7);step.l=t;g.clearRect(0,0,W,H);P.forEach(p=>{p.vy+=.28*dt;p.vx*=.985;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.s*dt;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);g.restore()});if(t-t0<2600)requestAnimationFrame(step);else g.clearRect(0,0,W,H)};
setTimeout(()=>requestAnimationFrame(step),1000)}
function endSeason(rows){const d=S.lg.d,pos=myPos(),won=pos==1;let head,sub;
if(won){S.money+=PRIZE[d];rows.push([d==9?'Premio de campeón':'Premio por ascenso','+'+fmt(PRIZE[d])])}
const cups=[];if(S.nextMun){cups.push('mun');S.nextMun=0}if(d==9&&pos<=2)cups.push('lib');else if(d==9&&pos<=4)cups.push('sur');
const nd=won&&d<9?d+1:pos==6&&d>0?d-1:d;if(nd>d)S.fans=Math.max(.08,S.fans*.5);const cupTxt=cups.length?` La temporada que viene jugamos ${cups.map(c=>(c=='mun'?'el ':'la ')+CUPS[c].n).join(' y ')}.`:'';
S.tro=S.tro||[];if(won)S.tro.push(`${DIVN[d]} ${(S.season||0)+1}`);
if(won&&d<9){CERE={t:'¡Campeón!',from:DIVN[d],to:DIVN[nd],prize:PRIZE[d]};head=`¡Campeón! Ascendiste a ${DIVN[nd]}`;sub=`Los rivales de ${DIVN[nd]} tienen media ${Math.round(AVG(nd))}. Mirá el mercado.`;mail('Presidente',`Ascenso a ${DIVN[nd]}`,`Salimos campeones de ${DIVN[d]} y cobramos ${fmt(PRIZE[d])}. En ${DIVN[nd]} los rivales tienen media ${Math.round(AVG(nd))}. Va a venir más gente, pero a la hinchada de esta categoría hay que ganarla de nuevo.`,['Ver el camino','carrera'],1)}
else if(won){CERE={t:'¡Campeón de Primera!',to:'Lo más alto del país',prize:PRIZE[d]};head='¡Campeón de Primera!';sub='Lo más alto del país.'+cupTxt;mail('Presidente','¡Campeones de Primera!',`${HOME.name} es campeón de Primera. Cobramos ${fmt(PRIZE[d])}.${cupTxt}`,['Ver el camino','carrera'],1)}
else if(nd<d){CERE={k:'down',t:'Descenso',from:DIVN[d],to:DIVN[nd]};head=`Descendiste a ${DIVN[nd]}`;sub='Último de seis. Ganá la liga de abajo y volvés.';mail('Presidente',`Descendimos a ${DIVN[nd]}`,'Fue una temporada para olvidar. La comisión te banca: hay otra. Ganando la liga de abajo volvemos enseguida.',['Ver el camino','carrera'],1)}
else{head=`Terminaste ${pos}º de 6`;sub=(d<9?`Para ascender hay que salir primero. Otra temporada en ${DIVN[d]}.`:'Otra temporada en Primera.')+cupTxt;mail('Presidente',`Terminamos ${pos}º`,`${d<9?'No alcanzó para ascender':'Seguimos en Primera'}.${cupTxt} Arranca otra temporada en ${DIVN[nd]}.`,['Ver el camino','carrera'],1)}
S.season=(S.season||0)+1;const[old,young]=ageUp();mail('Preparador físico',`Arranca la temporada ${S.season+1}`,`Todos cumplieron un año más. ${young.length?'Crecieron los pibes: '+young.map(p=>lastN(p.n)).join(', ')+'. ':''}${old.length?'Les pesan los años a '+old.map(p=>lastN(p.n)).join(', ')+'. Mirá el mercado.':'Nadie está para el retiro todavía.'}`,['Ver el mercado','mercado']);
if(S.sp){mail('Tesorero',`Terminó el contrato con ${spName(S.sp.id)}`,'Con la temporada nueva hay que elegir sponsor otra vez. Ya llegaron ofertas.',['Ver las ofertas','jugar'],1);S.sp=null}
newLeague(nd);S.cups=cups.map(id=>({id,rd:0,alive:1,o:Math.random()*9|0}));return[head,sub]}
function cupResult(o,r,rows,rv){const cu=S.cups.find(x=>x.id==o.cup),D=CUPS[cu.id],rn=D.r[cu.rd];let pass=r=='W',head,sub;
if(r=='D'){const pen=penalties();pass=pen[0]>pen[1];rows.unshift(['Penales',`${pen[0]} a ${pen[1]}`])}
if(!pass){cu.alive=0;head=`Afuera ${D.de}`;sub=`${rv} nos eliminó en ${rn.toLowerCase()}.`;mail('Presidente',`Afuera ${D.de}`,`${rv} nos ganó en ${rn.toLowerCase()}. Queda la liga.`);return[head,sub]}
cu.rd++;S.money+=D.pay;rows.push(['Premio de la copa','+'+fmt(D.pay)]);
if(cu.rd<D.r.length){const nx=D.r[cu.rd];return[`¡Pasaste a ${nx=='Final'?'la final':nx=='Semifinal'?'la semifinal':nx.toLowerCase()}!`,`${D.n}: se juega antes de la fecha ${D.at[cu.rd]+1}.`]}
cu.alive=0;cu.won=1;S.money+=D.win;rows.push(['Campeón','+'+fmt(D.win)]);S.tro=S.tro||[];S.tro.push(`${D.n} ${(S.season||0)+1}`);
if(cu.id=='lib')S.nextMun=1;CERE={cup:1,t:cu.id=='mun'?'¡Campeón del mundo!':'¡Campeón!',to:D.n,prize:D.win};
mail('Presidente',`¡Ganamos ${D.n.startsWith('Copa')?'la '+D.n:'el '+D.n}!`,cu.id=='mun'?`${HOME.name} es el mejor equipo del mundo. Del potrero a esto.`:cu.id=='lib'?`Campeones de América. La temporada que viene jugamos el Mundialito de Clubes.`:'Primera copa internacional para la vitrina.',['Ver el camino','carrera'],1);
return[cu.id=='mun'?'¡Campeón del mundo!':`¡Campeón ${D.de}!`,cu.id=='lib'?'La temporada que viene jugás el Mundialito de Clubes.':cu.id=='mun'?'Del potrero al mundo.':'A la vitrina.']}
const rnd=a=>a[Math.random()*a.length|0];
const benchOk=()=>S.youth.length<8;
const seedCost=()=>Math.round(1500+ST[S.st].cap*.6);
const WAGE=[60,140,300,600,1200,2500,5000,9000,14000,25000];
const wageOf=p=>{const d=divNow();return Math.round(WAGE[d]*1.13**(p.o-AVG(d))/10)*10};
const wageBill=()=>S.squad.concat(S.youth).reduce((a,p)=>a+wageOf(p),0);
const scoutCost=()=>Math.max(800,Math.round(RPAY[S.car.d]*4/100)*100);
const rk=()=>mk(Date.now()%1e9+(Math.random()*1e6|0));
const DONOR=['El almacén de la esquina','Una vecina que no quiso dar el nombre','La peña de los jubilados','Un ex jugador del club','El dueño de la verdulería'];
const EVP=[
{w:3,ok:()=>S.grass>.2,run:()=>{const g=S.grass;S.grass=clamp(S.grass-.25,.05,1);mail('Canchero','Se inundó la cancha',`Llovió toda la noche. El pasto bajó de ${Math.round(g*100)}% a ${Math.round(S.grass*100)}%. Resembrar cuesta ${fmt(seedCost())}.`,['Resembrar ahora','seed'],1)}},
{w:3,run:()=>{const v=Math.round(RPAY[S.car.d]*2.5/100)*100;S.money+=v;mail('Tesorero','Una donación para el club',`${rnd(DONOR)} dejó ${fmt(v)} en la secretaría. Sin pedir nada a cambio.`,null,1)}},
{w:2,run:()=>{const p=rnd(S.squad);p.inj=2+(Math.random()*2|0);p.cnd=-2;mail('Médico',`Se lesionó ${lastN(p.n)}`,`Se dobló el tobillo en el entrenamiento. Va a jugar a media máquina los próximos ${p.inj} partidos. Si tenés a alguien en el banco, es el momento.`,['Ver el plantel','plantel'],1)}},
{w:2,ok:benchOk,run:()=>{const A=AVG(S.car.d),R=rk();const p=genP(R,POS[1+(R()*4|0)],30+(R()*60|0),A-16,A-6,16);p.pot=3+(R()<.4)+(R()<.15);p.cnd=0;S.youth.push(p);mail('Utilero','Un pibe del barrio golpeó la puerta',`Se llama ${p.n}, tiene 16 años y juega de ${POSN[p.pos].toLowerCase()}. Hoy tiene media ${p.o}, pero el utilero jura que es distinto. Ya está en el banco.`,['Ver el plantel','plantel'],1)}},
{w:2,ok:()=>S.form.length>0,run:()=>{S.fans=clamp(S.fans+.08,.08,1);mail('Hinchada','Un gol del club se hizo viral','El video del último gol da vueltas por todos lados. La próxima de local va a venir más gente.',null,1)}},
{w:1.5,ok:benchOk,run:()=>{const A=AVG(S.car.d),R=rk();const p=genP(R,POS[1+(R()*4|0)],30+(R()*60|0),A-3,A+9,33+(R()*2|0));p.cnd=0;S.youth.push(p);mail('Secretaría',`${p.n} quiere retirarse acá`,`${p.age} años, ${POSN[p.pos].toLowerCase()}, media ${p.o}. Viene gratis: dice que le debe algo al barrio. Le queda poco, pero hoy juega.`,['Ver el plantel','plantel'],1)}},
{w:1.5,ok:()=>S.money>500,run:()=>{const v=Math.min(Math.round(S.money*.15/100)*100,RPAY[S.car.d]*2);S.money-=v;mail('Tesorero','Entraron a la secretaría',`Se llevaron ${fmt(v)} de la caja y dos juegos de camisetas. La comisión puso candado nuevo.`,null,1)}},
{w:1.5,run:()=>{const p=S.squad[0];p.def=clamp(p.def+3,1,99);p.o=ovr(p);mail('Secretaría','Un ex arquero se ofreció a entrenar',`Viene dos veces por semana a trabajar con ${lastN(p.n)}. Ya se nota: subió tres puntos de defensa.`,null,1)}},
{w:2,run:()=>{const p=rnd(S.squad.slice(1));p.cnd=-2;mail('Ayudante de campo',`Vieron a ${lastN(p.n)} de fiesta`,'Lo sacaron en una foto a las cuatro de la mañana. Para el próximo partido está muy mal: pensá si lo ponés.',['Ver el plantel','plantel'],1)}}];
const sellOut=i=>{const p=S.squad[i],pos=FM(S.tac).pos[i];let j=-1;S.youth.forEach((q,k)=>{if(q.pos==pos&&(j<0||q.o>S.youth[j].o))j=k});if(j<0)S.youth.forEach((q,k)=>{if(j<0||q.o>S.youth[j].o)j=k});let inn;if(j>=0)inn=S.youth.splice(j,1)[0];else{const A=AVG(S.car.d);inn=genP(rk(),pos,p.num,A-14,A-6,18);inn.cnd=0}S.squad[i]=inn;return inn};
const EVC={
bid:{w:2,ok:()=>S.form.length>=4,mk:()=>{const i=S.squad.reduce((b,p,j)=>p.o>S.squad[b].o?j:b,0),p=S.squad[i];return{i,n:p.n,v:Math.round(PRICE(p)*1.8/100)*100,club:rnd(DIVS[Math.min(9,S.car.d+2)][1])[0]}},f:'Presidente',s:e=>`${e.club} quiere a ${lastN(e.n)}`,b:e=>`Ofrecen ${fmt(e.v)} por ${e.n}, nuestro mejor jugador. Si lo vendés, ${S.youth.length?'entra el mejor del banco':'entra un pibe de inferiores'} en su puesto. Si no, se va a enojar.`,o:[[e=>'Venderlo por '+fmt(e.v),e=>{const p=S.squad[e.i];if(!p||p.n!=e.n)return'Ya no estaba en el once. La oferta se cayó.';const inn=sellOut(e.i);S.money+=e.v;return`Se fue ${e.n}. Entraron ${fmt(e.v)} y en su lugar juega ${inn.n}.`}],[()=>'No se vende',e=>{const p=S.squad.find(q=>q.n==e.n);if(p)p.cnd=-2;S.fans=clamp(S.fans+.04,.08,1);return'La hinchada lo festejó. Él no tanto: el próximo partido juega con la cabeza en otro lado.'}]]},
agent:{w:2,ok:benchOk,mk:()=>({v:Math.round(RPAY[S.car.d]*3/100)*100}),f:'Representante',s:()=>'Te ofrezco un pibe',b:e=>`Tengo un pibe de 17 que nadie vio. Te lo dejo en ${fmt(e.v)}. Puede ser un crack o uno más: eso no te lo garantizo.`,o:[[e=>'Ficharlo por '+fmt(e.v),e=>{if(S.money<e.v)return'No alcanzó la plata. El representante se fue a otro club.';S.money-=e.v;const A=AVG(S.car.d),R=rk();const p=genP(R,POS[1+(R()*4|0)],30+(R()*60|0),A-14,A-4,17);p.pot=1+Math.floor(R()**1.3*4.6);p.cnd=0;S.youth.push(p);return`Llegó ${p.n}, media ${p.o}. Lo que vale se va a ver jugando.`},e=>e.v],[()=>'No, gracias',()=>'El representante se fue a golpear otra puerta.']]},
benefit:{w:2,mk:()=>({v:Math.round(RPAY[S.car.d]*2/100)*100}),f:'Municipalidad',s:()=>'Un amistoso a beneficio',b:e=>`La municipalidad arma un partido a beneficio del hospital y al club le deja ${fmt(e.v)}. Es entre semana: alguien se puede lesionar.`,o:[[()=>'Jugarlo',e=>{S.money+=e.v;if(Math.random()<.35){const p=rnd(S.squad);p.inj=2;p.cnd=-2;return`Entraron ${fmt(e.v)}, pero ${lastN(p.n)} terminó lesionado: dos partidos a media máquina.`}return`Entraron ${fmt(e.v)} y nadie se lastimó.`}],[()=>'Descansar',()=>{S.squad.forEach(p=>{if(!(p.inj>0))p.cnd=Math.min(2,(p.cnd||0)+1)});return'El plantel descansó. Para el próximo partido están todos mejor.'}]]},
camp:{w:2,mk:()=>({v:Math.round(RPAY[S.car.d]*4/100)*100}),f:'Preparador físico',s:()=>'Una semana en la sierra',b:e=>`Propongo llevar al plantel una semana a la sierra. Sale ${fmt(e.v)}. Vuelven más fuertes, aunque no todos.`,o:[[e=>'Ir por '+fmt(e.v),e=>{if(S.money<e.v)return'No alcanzó la plata. Será la próxima.';S.money-=e.v;const up=S.squad.filter(()=>Math.random()<.7);up.forEach(p=>bump(p,2));return up.length?`Mejoraron ${up.map(p=>lastN(p.n)).join(', ')}.`:'Volvieron cansados y nada más.'},e=>e.v],[()=>'Quedarse',()=>'Se quedaron entrenando en el barrio.']]},
loan:{w:1.5,ok:()=>!S.debt,mk:()=>({v:Math.round(RPAY[S.car.d]*12/100)*100}),f:'Banco Santardes',s:()=>'Un préstamo para el club',b:e=>`Le prestamos ${fmt(e.v)} hoy. Lo devuelven en cinco cuotas de ${fmt(Math.round(e.v*1.3/5))}, una por partido.`,o:[[()=>'Tomarlo',e=>{S.money+=e.v;S.debt={n:5,v:Math.round(e.v*1.3/5)};return`Entraron ${fmt(e.v)}. Las cuotas se descuentan después de cada partido.`}],[()=>'No, gracias',()=>'Seguimos sin deudas.']]}};
const pickW=l=>{let q=Math.random()*l.reduce((s,e)=>s+e.w,0);for(const e of l){q-=e.w;if(q<=0)return e}return l[0]};
const rollEvent=(force)=>{if(S.ev||(!force&&(S.form.length<2||Math.random()>.38)))return;const ch=Object.entries(EVC).filter(([,e])=>!e.ok||e.ok()).map(([k,e])=>({k,w:e.w}));const ps=EVP.filter(e=>!e.ok||e.ok());if(Math.random()<.45&&ch.length){const k=pickW(ch).k;S.ev=Object.assign({k},EVC[k].mk())}else pickW(ps).run()};
function evSheet(){const e=S.ev,E=EVC[e.k];const b=sheet(`${bust(E.f)}<h2>${esc(E.s(e))}</h2><p class="cbody">${esc(E.b(e))}</p><p class="cmoney">En caja: <b>${fmt(S.money)}</b></p><div class="acts">${E.o.map((x,i)=>{const c=x[2]?x[2](e):0,short=c>S.money;return i?rb('','close',esc(x[0](e)),{a:` data-o="${i}"`}):`<button class="${short?'b2':'b1'}" data-o="${i}"${short?' disabled':''}>${esc(short?'Te faltan '+fmt(c-S.money):x[0](e))}</button>`}).join('')}</div>`);
b.querySelectorAll('[data-o]').forEach(x=>x.onclick=()=>{sfx('ui');const res=E.o[+x.dataset.o][1](e);S.ev=null;mail(E.f,E.s(e),E.b(e)+' '+res);S.inbox[0].r=1;save();renderHome();b.innerHTML=`${bust(E.f)}<h2>${esc(E.s(e))}</h2><p class="cbody">${esc(res)}</p><div class="acts"><button class="b1" data-close>Seguir</button></div>`;b.querySelector('[data-close]').onclick=closeSheet})}
function cartel(){if(curView()!='jugar'||$('#sheet').classList.contains('on')||$('#onb').classList.contains('on')||ov.classList.contains('on'))return;
const m=(S.inbox||[]).find(x=>x.must&&!x.r);if(m){m.r=1;save();renderHome();const b=sheet(`${bust(m.f)}<h2>${esc(m.s)}</h2><p class="cbody">${esc(m.b)}</p><div class="acts">${m.a&&m.a[1]!='jugar'?rb('',m.a[1]=='plantel'?'shirt':'road',m.a[1]=='plantel'?'Plantel':'Camino',{a:` data-a="${m.a[1]}"`}):''}<button class="b1" data-close>Seguir</button></div>`);b.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{closeSheet();doAct(x.dataset.a)});return}
if(S.ev){evSheet();return}
if(!S.sp&&S.form.length&&S.spAsk!==(S.season||0)){S.spAsk=S.season||0;save();spSheet()}}
function renderCareer(){const d=S.lg.d,fx=S.car.fx,t=table();$('#lgName').textContent=DIVN[d];
$('#lgNote').textContent=(d<9?`El primero asciende a ${DIVN[d+1]} y cobra ${fmt(PRIZE[d])}.`:`El campeón cobra ${fmt(PRIZE[9])}. Primero y segundo juegan la Copa Libertadora; tercero y cuarto, la Copa Sureña.`);$('#lgNote').insertAdjacentHTML('beforeend',`<span class="more"> ${d>0?'El último desciende.':'En el barrio no se desciende.'}</span>`);
$('#ltab').innerHTML=`<thead><tr><th></th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr></thead><tbody>${t.map((r,i)=>`<tr class="${r.id?'':'me'} ${i==0&&d<9?'up':d==9&&i<2?'cp':d==9&&i<4?'cp2':''} ${i==5&&d>0?'dn':''}"><td>${i+1}</td><td><i class="sw" style="background:${tcol(r.id)};--two:${r.id?DIVS[S.lg.d][1][r.id-1][3]:HOME.c2}"></i>${esc(tname(r.id))}</td><td>${r.pj}</td><td>${r.g}</td><td>${r.e}</td><td>${r.p}</td><td>${r.gf-r.gc>0?'+':''}${r.gf-r.gc}</td><td>${r.pts}</td></tr>`).join('')}</tbody>`;
$('#lfix').innerHTML=Array.from({length:FECHAS},(_,i)=>{const f=myFecha(i);return`<li class="${f.r||''}${i==fx?' now':''}" aria-label="Fecha ${i+1}, ${esc(tname(f.opp))}, ${f.away?'de visitante':'de local'}"><span>${i+1}</span><b>${tshort(f.opp)}</b><em>${f.r?f.me+'-'+f.th:ic(f.away?'away':'home')}</em></li>`}).join('');
const LX=[40,64,72,56,34],STEP=44,at=i=>[LX[i%5],(DIVN.length-1-i)*STEP+STEP/2],line=(from,to)=>Array.from({length:to-from+1},(_,k)=>{const [x,y]=at(from+k);if(!k)return`M${x} ${y}`;const [px,py]=at(from+k-1);return`C${px} ${py-STEP/2} ${x} ${y+STEP/2} ${x} ${y}`}).join('');
$('#ladder').innerHTML=`<svg class="trail" viewBox="0 0 110 ${DIVN.length*STEP}" width="110" height="${DIVN.length*STEP}" aria-hidden="true"><path class="bed" d="${line(0,DIVN.length-1)}"/><path class="dash" d="${line(0,DIVN.length-1)}"/>${d?`<path class="walked" d="${line(0,d)}"/>`:''}</svg>`+DIVN.map((n,i)=>{const cls=i<d?'done':i==d?'now':i==DIVN.length-1?'top':'';return`<li class="${cls} x${i%5}"><span class="n">${i<d?ic('check'):i==d?`<span class="crest">${crestSvg(HOME.c1,HOME.c2,HOME.short)}</span>`:i==DIVN.length-1?ic('trophy'):i+1}</span><div><b>${n}</b><small>${i==d?S.form.length?'Vas '+myPos()+'º':'Arrancás acá':'Media rival '+Math.round(AVG(i))}</small></div>${i<d?'':`<em>${ic('coins')}${fmt(PRIZE[i])}</em>`}</li>`}).join('');
const C=S.cups||[];$('#cupsBox').innerHTML=(C.length?C.map(c=>{const D=CUPS[c.id];return`<p><b>${D.n}</b>${c.won?'¡Campeón!':c.alive?`${D.r[c.rd]}, antes de la fecha ${D.at[c.rd]+1}`:`Afuera en ${D.r[c.rd].toLowerCase()}`}</p>`}).join(''):[['lib','Primero y segundo'],['sur','Tercero y cuarto']].map(([id,who])=>`<p class="cuprow${id=='lib'?' gold':''}"><i>${ic('trophy')}</i><b>${CUPS[id].n}</b><span>${d<9?'Desde Primera':who}</span><em>${ic('coins')}${fmt(CUPS[id].win)}</em></p>`).join(''))+((S.tro||[]).length?`<h3>Vitrina</h3><p class="note">${S.tro.map(esc).join(' · ')}</p>`:'')}
function showOnb(){const box=$('#onbBox');let kit=0;
kitTry=0;box.innerHTML=`<h2>Armá tu club</h2><p>Del potrero a Primera hay diez divisiones.</p><div class="opt"><label class="sheetlbl" for="onbName">Nombre</label><input id="onbName" maxlength="20" value="${HOME.name}" autocomplete="off" spellcheck="false"></div><div class="opt"><label class="sheetlbl">Camiseta</label><div class="kits">${KITS.map((k,i)=>`<button data-k="${i}" aria-label="Camiseta ${i+1}" aria-pressed="${i==0}" style="--a:${k[0]};--b:${k[1]}"><i></i><i></i><i></i></button>`).join('')}</div></div>${touchDev()?`<div class="opt"><label class="sheetlbl">Control</label>${seg('onbScheme',SCHEMES(),schemeNow())}</div>`:''}<div class="acts">${rb('onbSkip','next','Saltar práctica')}${main('onbGo','ball','Practicar')}</div>`;
wireSeg(box,'onbScheme',v=>{S.opt.scheme=v;save()});box.querySelectorAll('.kits button').forEach(b=>b.onclick=()=>{kit=kitTry=+b.dataset.k;sfx('tick');box.querySelectorAll('.kits button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
const commit=()=>{const n=$('#onbName').value.trim()||'Bola FC';S.club={name:n,c1:KITS[kit][0],c2:KITS[kit][1]};S.onb=1;applyClub();ensureInbox();save();$('#onb').classList.remove('on');renderHome();backdrop()};
$('#onbGo').onclick=()=>{commit();startMatch({st:ST[0],grass:S.grass,crowd:.35,away:pibes(),practice:true,friendly:true,len:90})};
$('#onbSkip').onclick=commit;
$('#onb').classList.add('on')}
let tut=null;
const TUT=[['move','Movete con las flechas o con WASD.','Arrastrá el dedo a la izquierda para correr.','Tocá el pasto y corre hasta ahí.'],['pass','Tocá Espacio para pasarla a un compañero.','Tocá el botón chico para pasarla a un compañero.','Tocá a un compañero y se la pasa. Arrastrá al pasto: al hueco.'],['shot','Llevala al campo rival y mantené Espacio. Al soltar, va al arco.','En campo rival mantené el botón grande y soltá: va al arco.','Tocá el arco y dibujá el tiro: rápido va fuerte, curvo tiene comba.'],['def','Cuando la tiene el rival, apretá Espacio: cerca se la sacás, a unos metros te tirás a barrer, lejos cambiás de jugador.','Sin la pelota: el botón grande quita o barre, el chico cambia de jugador.','Tocá adonde va la flecha roja. Si patean, llevá los guantes al círculo.']];
const TUTK=['pass','move','shot','def'];
function tutShow(ok){const el=$('#coach');const touch=matchMedia('(pointer:coarse)').matches;const key=M&&M.key;
const order=key?TUTK.map(k=>TUT.find(x=>x[0]==k)):TUT;const left=order.filter(x=>!tut.done[x[0]]);
if(!left.length){el.className='coach on ok';el.innerHTML='<small>PICADO DE PRÁCTICA</small><span>Listo, ya sabés todo. Terminá el picado.</span>';clearTimeout(tut.hide);tut.hide=setTimeout(()=>el.className='coach',4500);return}
if(key&&M.mode=='fast'){el.className='coach';return}
const aim=key&&M.deciding&&M.canAim(M.ctrl);const step=key?(M.mode=='def'?left.find(x=>x[0]=='def'):left.find(x=>x[0]!='def'&&(x[0]!='shot'||aim))):left[0];
if(!step){el.className='coach';return}
el.className='coach on'+(ok?' ok':'');el.innerHTML=`<small>${ok?'¡BIEN! · ':''}PASO ${order.length-left.length+1} DE ${order.length}</small><span>${step[key?3:touch?2:1]}</span>`}
function tutStart(){tut={done:{},mv:0,own:null};const f=M.kick.bind(M);M.kick=(...a)=>{const p=a[0];if(tut&&!a[5]&&p.t===0&&(M.key?M.mode=='atk':p===M.ctrl)&&M.ball.owner===p)tutDone(a[4]?'shot':'pass');return f(...a)};tutShow(false)}
function tutDone(k){if(!tut||tut.done[k])return;tut.done[k]=1;tutShow(true)}
function tutTick(dt){if(!tut||!M||M.key)return;if(hyp(M.inp.x,M.inp.y)>.4){tut.mv+=dt;if(tut.mv>.7)tutDone('move')}const own=M.ball.owner?M.ball.owner.t:null;if(tut.own===1&&own===0)tutDone('def');if(own!==null)tut.own=own}
function tutPress(){if(tut&&M&&!M.key&&M.ball.owner&&M.ball.owner.t===1)tutDone('def')}

const views=[...document.querySelectorAll('.view')];
const VT={plantel:'Plantel',mercado:'Mercado',carrera:'Carrera',estadios:'Estadio',novedades:'Novedades'};
let viewWas='';
function route(){const v=curView();if(v!=viewWas){if(v=='estadios')libSel=S.st;if(v=='mercado')mkSel=0;viewWas=v;posterAt=0}
views.forEach(x=>x.classList.toggle('on',x.dataset.v==v));document.body.dataset.view=v;$('#nav').querySelectorAll('a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')=='#'+v));$('#vt').textContent=VT[v]||'';
({estadios:renderLib,plantel:renderSquad,mercado:renderMkt,carrera:renderCareer,jugar:renderPrevia,menu:renderMenu,novedades(){renderInbox();renderSpon()}})[v]();
if(v=='jugar')setTimeout(cartel,60);if(v=='carrera')requestAnimationFrame(toNow);backdrop();renderHome();$('#money').textContent=fmt(S.money)}
addEventListener('hashchange',route);
const CURS='.mm,#nav a';
document.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest(CURS);if(t&&t!==window.__lastCur){window.__lastCur=t;sfx('tick')}});
document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches(CURS)&&e.target!==window.__lastCur){window.__lastCur=e.target;sfx('tick')}});
document.addEventListener('keydown',e=>{if(ov.classList.contains('on')||$('#sheet').classList.contains('on')||$('#onb').classList.contains('on'))return;if(e.key!='ArrowDown'&&e.key!='ArrowUp')return;const box=curView()=='menu'&&$('.mlist2');if(!box)return;const it=[...box.querySelectorAll('.mm')];const i=it.indexOf(document.activeElement);const n=i<0?0:(i+(e.key=='ArrowDown'?1:-1)+it.length)%it.length;it[n].focus();e.preventDefault()});

const backdrop=()=>{if(gfx())return;const st=curView()=='estadios'?ST[libSel]:ST[S.st];preview($('#menuCv'),st,S.grass,crowdOf(st,S.grass,S.fans),true)};

let libSel=S.st;
const stShort=st=>st.name.replace(' y Deportivo','').replace('Estadio ','');
function renderLib(){const strip=$('#strip');if(!strip.children.length){strip.innerHTML=ST.map((s,i)=>`<button class="thumb" data-i="${i}" aria-pressed="false"><canvas></canvas><div><b>${stShort(s)}</b><small></small></div></button>`).join('');
strip.querySelectorAll('.thumb').forEach(t=>t.onclick=()=>{libSel=+t.dataset.i;sfx('tick');renderLib();backdrop()});
requestAnimationFrame(()=>strip.querySelectorAll('.thumb').forEach((t,i)=>preview(t.querySelector('canvas'),ST[i],ST[i].maxG*.85,.7,true)))}
strip.querySelectorAll('.thumb').forEach(t=>{const i=+t.dataset.i;t.setAttribute('aria-pressed',i==libSel);t.querySelector('small').innerHTML=i==S.st?ic('home')+'Tu cancha':i<S.st?'Más chica':(S.money<ST[i].cost?ic('lock'):'')+fmt(ST[i].cost)});
const on=strip.children[libSel];strip.scrollLeft=on.offsetLeft-strip.offsetLeft-(strip.clientWidth-on.offsetWidth)/2;
const st=ST[libSel];const mine=libSel==S.st;const g=mine?S.grass:st.maxG*.85,c=crowdOf(st,mine?S.grass:st.maxG*.85,S.fans);const dem=demandOf(mine?S.grass:st.maxG*.85,S.fans),cur=ST[S.st],gNow=gateOf(cur,crowdOf(cur,S.grass,S.fans)),gHere=gateOf(st,c);
$('#sName').textContent=st.name;$('#sDesc').textContent=st.desc;$('#sCap').textContent=num(st.cap);$('#sPress').textContent=['Baja','Media','Alta','Muy alta'][clamp(Math.round(st.press*2.2)-1,0,3)];
$('#sMine').hidden=!mine;
if(mine){$('#cGrassT').textContent=Math.round(S.grass*100)+'%';$('#cGrass').style.width=S.grass*100+'%';$('#cDem').textContent=num(dem);$('#cDem').className=dem>st.cap?'dn':'';$('#cGate').textContent=fmt(gateOf(st,c))}
$('#fxH').textContent=mine?'Cómo se juega hoy':'Cómo se jugaría acá';
const p=st.press*c;
const fx=[['La pelota rueda',Math.round(lerp(-35,0,g))+'%',g>.6?'up':'dn',g>.6?'casi sin frenarse':'se frena antes'],['Piques raros',['casi nunca','a veces','seguido','todo el tiempo'][clamp(Math.floor((1-g)*4),0,3)],g>.6?'up':'dn'],['Tu equipo corre','+'+Math.round(p*7)+'%','up','empujado por la gente'],['El rival erra pases','+'+Math.round(p*14)+'%','up']];
$('#fx').innerHTML=fx.map(([a,b,k,n])=>`<li><span>${a}${n?' · <span class="note">'+n+'</span>':''}</span><b class="${k}">${b}</b></li>`).join('');
const seedCost=Math.round(1500+st.cap*.6);const sb=$('#seed');sb.hidden=!mine;lab(sb,S.grass>=st.maxG-.01?'Pasto al máximo':S.money<seedCost?`Te faltan ${fmt(seedCost-S.money)}`:'Resembrar · '+fmt(seedCost));sb.disabled=S.grass>=st.maxG-.01||S.money<seedCost;sb.onclick=()=>{S.money-=seedCost;S.grass=st.maxG;save();renderLib();backdrop();$('#money').textContent=fmt(S.money)};
const bb=$('#build');bb.hidden=libSel<=S.st;
if(libSel>S.st){lab(bb,S.money<st.cost?`Te faltan ${fmt(st.cost-S.money)}`:'Mudarse · '+fmt(st.cost));bb.firstElementChild.innerHTML=ic(S.money<st.cost?'lock':'stadium');bb.disabled=S.money<st.cost;bb.onclick=()=>{S.money-=st.cost;S.st=libSel;S.grass=st.maxG*.85;save();renderLib();backdrop();renderHome();$('#money').textContent=fmt(S.money)}}
const more=gHere-gNow,back=more>0?Math.ceil(st.cost/more):0;
$('#sFoot').textContent=mine?(dem>st.cap?`Quieren venir ${num(dem)} y entran ${num(st.cap)}. Una cancha más grande cobraría más entradas.`:''):libSel<S.st?'Más chica que la tuya.':`Acá entrarían ${num(Math.round(st.cap*c))} de los ${num(dem)} que quieren venir: ${fmt(gHere)} por partido, ${more>0?fmt(more)+' más que hoy. Se paga en '+back+(back==1?' partido de local':' partidos de local'):'sin ganar nada sobre lo de hoy. Hoy no te conviene'}. Ya descuenta ${fmt(UPK[st.id]||0)} de mantenimiento por partido.${S.money<st.cost?' Te faltan '+fmt(st.cost-S.money)+'.':''}`;
}

const stars=(p,reveal)=>{const k=p.pot||0;let s='';for(let i=0;i<5;i++)s+=i<k?(i<reveal?'★':'?'):'☆';return s};
$('#tBench').addEventListener('click',e=>{if(!e.target.closest('#scoutBtn'))return;if(S.youth.length>=8){$('#scoutMsg').textContent='El banco está lleno. Vendé a alguien desde su ficha.';return}const sc=scoutCost();if(S.money<sc){$('#scoutMsg').textContent='No te alcanza. Jugá un partido y volvé.';return}S.money-=sc;const A=AVG(S.car.d);const R=mk(Date.now()%1e9);let p;
if(R()<.12){const L=LEG[R()*LEG.length|0];const v=Math.round(A-4);p={n:L[0],pos:L[1],note:L[2],num:[7,9,10,11,23][R()*5|0],age:16+(R()*2|0),spd:v,pas:v,sho:v+2,def:v-2,leg:true,pot:5};p.o=ovr(p);$('#scoutMsg').textContent='Ojo con este pibe. Tu ojeador dice que le hace acordar a alguien.'}
else{p=genP(R,POS[1+(R()*4|0)],30+(R()*60|0),A-18,A-4,16+(R()*3|0));p.pot=1+Math.floor(R()**1.6*4.2);$('#scoutMsg').textContent=p.pot>=4?'Uno con mucho techo. Las estrellas con signo se revelan jugando.':'Un pibe más del barrio. Puede crecer, puede no.'}
p.cnd=0;S.youth.push(p);mail('Centro de ojeo',`Probamos a ${p.n}`,`${p.age} años, ${POSN[p.pos].toLowerCase()}, media ${p.o}. ${p.leg?'Al ojeador le hace acordar a alguien. Mirá su potencial en la ficha.':p.pot>=4?'Tiene mucho techo: jugando se le van a ver las estrellas que faltan.':'Uno más del barrio. Si te sirve, lo subís al once desde su ficha.'}`,['Ver el plantel','plantel']);save();renderSquad();renderInbox()});

let M=null;const ov=$('#match');
const hud=()=>{if(!M)return;$('#bKick').classList.toggle('hold',!!M.inp.charging);const a=M.T[0],b=M.T[1];const clock=M.o.mode=='ch'?(M.time>=M.len&&!M.over?'Última':Math.max(0,Math.ceil(M.len-M.time))+'s'):Math.min(90,Math.floor(M.time/M.len*90))+"'";const tally=M.score.join(),long=Math.max(a.name.length,b.name.length)>14,side=(t,k)=>`<span class="tm ${k?'away':''}${long?' cut':''}" style="${boardTile(t)};--e:${Math.round(M.energy[k]*20)*5}%"><b class="nm">${esc(t.name)}</b><b class="ab">${t.short}</b><i class="leg"></i>${!k&&M.key&&!M.drill?`<i class="fury${M.fury>=1?' full':''}" style="--f:${Math.round(M.fury*25)*4}%"><u>${ic('streak')}</u></i>`:''}</span>`,h=`${side(a,0)}<span class="sc"><b>${M.score[0]}</b><b>${M.score[1]}</b></span>${side(b,1)}<span class="mn">${clock}</span>`;if(h!==hud.h){const more=hud.m===M&&hud.s!==tally;hud.h=h;hud.m=M;$('#hud').innerHTML=h;if(more){const[p,q]=hud.s.split(',');[p!=M.score[0],q!=M.score[1]].forEach((hit,i)=>{if(hit)$('#hud').querySelectorAll('.sc b')[i].classList.add('hit')})}hud.s=tally}ov.classList.toggle('party',M.cele>0);ov.classList.toggle('skip',M.cele>.4&&M.party>1.6&&!M.drill&&!M.o.endOnGoal);ov.classList.toggle('zone',!!M.special);ov.classList.toggle('drag',!!(M.press||M.sel&&!M.keyed));ov.classList.toggle('ours-gk',!!(M.ball.owner&&M.ball.owner.gk));ov.classList.toggle('focus',!!(M.key&&(M.aim||M.parry)));ov.classList.toggle('gloves',!!M.parry);ov.classList.toggle('shut',!!M.pov());ov.classList.toggle('flying',!!(M.key&&M.eye&&(M.eye.k=='save'||M.eye.sent)));const c=M.ctrl,bo=M.ball.owner,has=bo?bo.t==0:M.ball.last==0&&!M.ball.shot;const lp=has?'PASE':'CAMBIO',lk=has?(c&&c.set=='corner'||c&&c.x>80&&Math.abs(c.y-32)>12?'CENTRO':c&&c.set?'SACAR':c&&c.x<40?'DESPEJE':'TIRO'):'QUITE';ov.classList.toggle('chase',!has);if(lp+lk!==hud.l){hud.l=lp+lk;[['#bPass',lp,has?'pass':'swap'],['#bKick',lk,{CENTRO:'send',SACAR:'ball',QUITE:'defend'}[lk]||'shot']].forEach(([id,say,icon])=>{const el=$(id);el.innerHTML=`<i>${ic(icon)}</i>`;el.setAttribute('aria-label',say[0]+say.slice(1).toLowerCase())})}$('#legs').textContent='Piernas '+Math.round(M.energy[0]*100)+'%';$('#legs').classList.toggle('low',M.energy[0]<.45)};
const boardTile=tk=>{const[shade,on]=fitClub(tk.c1);return`--a:${shade};--on:${on};--b:${tk.c2||tk.c1}`};
let curtainEnd=0,curtainT=0;
function curtain(o,home){const el=$('#curtain');clearTimeout(curtainT);if(RM||!gfx()){curtainEnd=0;el.className='curtain';return}
const star=t=>(t.pl||[]).filter(p=>p.pos!='ARQ').reduce((best,p)=>!best||p.o>best.o?p:best,null)||(t.pl||[])[0],mean=(t,q)=>{const l=(t.pl||[]).filter(p=>p.pos!='ARQ');return Math.round(l.reduce((n,p)=>n+(p[q]||p.o||0),0)/Math.max(1,l.length))},gkOf=t=>((t.pl||[]).find(p=>p.pos=='ARQ')||{}).o||0;
const half=(t,k)=>`<div class="half ${k}">${star(t)?face(star(t),t).replace('class="cport face"',`class="cport champ" data-vs="${k}"`):''}<div class="vname"><span class="crest">${crestSvg(t.c1,t.c2,t.short||abbr(t.name))}</span><b>${esc(t.name)}</b></div></div>`;
const row=(say,x,y)=>`<li><b class="${x>=y?'up':''}">${x}</b><i data-v="${x}"></i><span>${say}</span><i data-v="${y}"></i><b class="${y>=x?'up':''}">${y}</b></li>`;
el.innerHTML=half(o.away,'away')+half(home,'home')+`<svg class="bolt" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14 L22 9 L30 15 L55 7 L63 13 L100 5 L100 9 L64 18 L54 11 L31 20 L21 13 L0 19Z"/></svg><i class="vs">VS</i><ul class="vstat">${row('Pegada',mean(home,'sho'),mean(o.away,'sho'))}${row('Defensa',mean(home,'def'),mean(o.away,'def'))}${row('Arquero',gkOf(home),gkOf(o.away))}</ul><p>${esc(o.away.name)}: ${wayOf(o.away.name).say.toLowerCase()}</p>`;el.querySelectorAll('[data-v]').forEach(bar=>bar.style.setProperty('--v',`${bar.dataset.v}%`));el.className='curtain';void el.offsetWidth;el.className='curtain on';curtainEnd=performance.now()+2300;curtainT=setTimeout(()=>el.className='curtain',2750)}
const feet=v=>v<.95?Math.max(5,Math.round(v*20)*5)+' cm':v.toFixed(1).replace('.',',')+' m';
const goalBand=(m,t,p,min)=>{const f=$('#flash'),st=p&&p.st&&p.st.n?p.st:null,tk=m.T[t],head=m.ball.header?', de cabeza':'';clearTimeout(flashT);$('#flashSub').style.display='none';f.className='flash goal '+(t?'theirs':'ours');f.innerHTML=`${st?face(st,tk):''}<span><b>${t?'Gol de '+esc(tk.short):'¡Gol!'}</b><small>${st?`${esc(st.n)}${head}${min?`,\u00a0${min}'`:''}`:min?min+"'":''}${t&&m.save&&!m.save.ok&&m.save.miss?`. Te faltaron ${feet(Math.max(.1,m.save.miss-SAVE.good+(m.o.away.lvl||0)*SAVE.shy))}`:''}</small></span>`;f.style.display='none';flashT=setTimeout(()=>{f.style.display='flex';flashT=setTimeout(()=>f.style.display='none',2300)},650)};
let flashT=0;const hush=()=>{const f=$('#flash');if(f.classList.contains('note2'))f.style.display='none'};const flash=(t,sub,big,ok)=>{const f=$('#flash'),g=$('#flashSub');f.className='flash'+(ok!=null?ok?' res good':' res bad':big?'':' note2');void f.offsetWidth;f.innerHTML=ok!=null?`<b>${t}</b>`:t;f.style.display='block';g.textContent=sub||'';g.style.display=sub?'block':'none';clearTimeout(flashT);flashT=setTimeout(()=>{f.style.display='none';g.style.display='none'},1600)};
function startMatch(o){FIN=null;ov.classList.add('on');$('#end').classList.remove('on');$('#crowdchip').textContent=o.st.name+' · '+(o.leg?'de visitante':num(o.st.cap*o.crowd)+' hinchas')+' · pasto '+Math.round(o.grass*100)+'%';
$('#sheet').classList.remove('on');const touch=matchMedia('(pointer:coarse)').matches;o.scheme=schemeNow();ov.classList.toggle('jug',o.scheme=='jug');tellText('');const hb=$('#hintbox');clearTimeout(window.__hb);hb.style.display='none';
if(o.mode!='ch'&&!o.practice&&o.scheme!='jug'&&touch){hb.textContent='El botón chico pasa (mantenelo: al hueco) y, sin la pelota, cambia de jugador. El grande: mantené y soltá; sin la pelota, quita o barre.';hb.style.display='block';window.__hb=setTimeout(()=>hb.style.display='none',5500)}
ov.classList.remove('sim');
const home=o.mode=='ch'?Object.assign({},HOME,{fm:'22',pl:S.squad.map(inForm)}):homeTeam();curtain(o,home);
M=new Match($('#mcv'),Object.assign(o,{home,len:o.len||120,assist:touch,onGoal:(m,t,p)=>{if(m.drill)return;if(touch&&S.opt.vib&&navigator.vibrate)navigator.vibrate(t==0?[30,40,60]:40);goalBand(m,t,p,m.o.mode=='ch'?0:Math.min(90,Math.max(1,Math.floor(m.time/m.len*90))))},onSay:(t,ok)=>{if(!o.drill)flash(t,null,false,ok)},onHush:hush,onTell:(t,min)=>tellText(t,min),onPlay:playCue,onRun:()=>tutDone('move'),onEnd:endMatch}));M.ballKind=BALLOF(o);if(M.key)playCue(M.drill?'drill':M.mode);layMatch();
tut=null;$('#coach').className='coach';setMent(o.mode=='ch'?0:(S.tm||0));if(o.practice)tutStart()}
const tellText=(t,min)=>{const el=$('#tell');el.className='tell'+(t?' on':'');el.innerHTML=t?`${min!=null?`<b>${min}'</b>`:''}<span>${t}</span>`:''};
const cue=(t,k)=>{if(M)M.tellT=0;const el=$('#tell');el.className='tell on '+(k||'')+(M&&M.key&&M.pov()?' up':'');el.innerHTML=`<span>${t}</span>`};
const BALLART=`<svg class="roll" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="var(--white)" stroke="var(--ink)" stroke-width="6"/><g fill="var(--ink)"><path d="M50 33 66 45 60 63H40L34 45Z"/><path d="M50 4 62 9 50 19 38 9Z"/><path d="M93 35 96 50 82 47 81 34Z"/><path d="M77 87 66 94 62 80 73 73Z"/><path d="M23 87 27 73 38 80 34 94Z"/><path d="M7 35 19 34 18 47 4 50Z"/></g><path d="M50 33V19M66 45l15-6M60 63l8 11M40 63l-8 11M34 45 19 39" stroke="var(--ink)" stroke-width="4"/></svg>`;
function sweep(){if(RM)return;const el=$('#sweep');el.innerHTML=BALLART;el.className='sweep';void el.offsetWidth;el.className='sweep on';clearTimeout(sweep.t);sweep.t=setTimeout(()=>{el.className='sweep';el.innerHTML=''},620)}
function wipe(){const el=$('#curtain');$('#flash').style.display='none';if(RM)return;clearTimeout(curtainT);const tally=M&&M.wiped&&!M.drill,badge=t=>`<span class="crest">${crestSvg(t.c1,t.c2,t.short||abbr(t.name))}</span>`;
el.innerHTML=tally?`<div class="wipe tally"><div>${badge(M.T[0])}<b class="${M.celeTeam==0?'hit':''}">${M.score[0]}</b><b class="${M.celeTeam==1?'hit':''}">${M.score[1]}</b>${badge(M.T[1])}</div></div>`:`<div class="wipe">${BALLART}</div>`;el.className='curtain on';curtainT=setTimeout(()=>el.className='curtain',tally?1250:700)}
function drillBar(m){
  const d=m.drill,{name,list}=DRILL[d.k],bar=$('#drill');$('#match').classList.add('training');
  bar.querySelector('b').textContent=list[d.i].n;bar.querySelector('small').textContent=`${name} · nivel ${d.lvl+1}${d.tries?` · ${d.ok} de ${d.tries}`:''}`;
  if(d.done){const [head,why]=d.done.text,el=$('#tell');el.className='tell on up '+(d.done.ok?'won':'def');el.innerHTML=`<b>${head}</b>${why?`<span>${why}</span>`:''}`;if(S.opt.vib&&touchDev()&&navigator.vibrate)navigator.vibrate(d.done.ok?[20,30,20]:14)}else if(!m.deciding&&!m.aim)tellText('');
}
let cutT=0;
function stageCut(m){clearTimeout(cutT);const el=$('#cutin'),p=m.ctrl,s=m.special;el.className=`cutin ${s.k}`;el.innerHTML=`<div class="slash"><i></i>${p.st&&p.st.n?face(p.st,m.T[0]).replace('class="cport face"','class="cport rage" data-vs="home"'):''}<b>${SPECIAL[s.k].name}</b></div>`}
function runCut(){sfx('cut');const el=$('#cutin');el.classList.add('on');clearTimeout(cutT);cutT=setTimeout(()=>{el.className='cutin';el.innerHTML=''},RM?450:580)}
let hintT=0;
const lessons=()=>S.opt.know||(S.opt.know=S.opt.kd>4?{run:3,pass:3,thru:3,ink:3,guard:3,save:3}:{}),knows=(k,times=1)=>(lessons()[k]||0)>=times,learned=k=>{const know=lessons();if((know[k]||0)<3){know[k]=(know[k]||0)+1;save()}};
const later=(ms,ready,show)=>{clearTimeout(hintT);const m=M,of=M.ctrl;hintT=setTimeout(()=>{if(M===m&&M.ctrl===of&&!M.press&&!M.paused&&ready())show()},ms)};
function playCue(k){
  if(k=='feint'){if(S.opt.vib&&touchDev()&&navigator.vibrate)navigator.vibrate(16);tellText('');return}
  if(k=='wipe'){wipe();return}
  if(k=='drill'||k=='drilled'){if(M)drillBar(M);return}
  if(!M||!M.key)return;const touch=touchDev(),p=M.ctrl;
  if(k=='atk'){if(knows('pass',2))tellText('');else cue('Jugada tuya','atk')}
  if(k=='def')tellText('');
  if(k=='dive')tutDone('def');
  if(k=='parry'){if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate(30);if(!knows('save',3))cue(touch?'¡Patean! Llevá los guantes al círculo':'¡Patean! Llevá los guantes al círculo. <kbd>Flechas</kbd> y <kbd>Espacio</kbd>','def')}
  if(k=='go'){hush();clearTimeout(hintT);if(M.aim)learned(M.aim.head?'head':'ink')}
  if(['run','pass','thru'].includes(k)){clearTimeout(hintT);learned(k)}
  if(k=='read')learned('guard');
  if(k=='dive')learned('save');
  if(['decide','guard','aim','head'].includes(k))setTimeout(hush,k=='guard'?500:120);
  if(k=='fast'||k=='go'||k=='dive'||k=='run'||k=='thru')tellText('');
  if(k=='guard'){if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate(18);if(!knows('guard',3))cue(touch?'Defendé: tocá adonde va la flecha':'Defendé: clic adonde va la flecha. <kbd>Flechas</kbd> y <kbd>Espacio</kbd>','def');if(tut)tutShow(false)}
  if(M.drill&&(k=='read'||k=='missed')){tellText('');return}
  if(k=='read'||k=='missed'){tellText('');if(k=='missed')flash('Te engañó',null,false,false)}
  if(k=='fury'){sfx('charge');if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate([20,40,20])}
  if(k=='charge'){stageCut(M);sfx('charge');return}
  if(k=='power'){runCut();sfx('power');if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate([60,30,90])}
  if(k=='far')cue(M.ctrl&&M.ctrl.x>=PLAY.aimFrom?'Muy de costado, buscá el pase':'Desde acá no llegás al arco','def');
  if(k=='set')cue('Pelota parada: elegí a quién pasarla','atk');
  if(k=='aim'){if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate(12);const say=()=>{if(M.aim)M.aim.hint=true;cue(touch?'Dibujá: rápido es fuerte, curvo tiene comba':'Dibujá el tiro con el mouse, o <kbd>Flechas</kbd> y <kbd>X</kbd> (mantenida, más fuerte)','atk')};if(M.aim)M.aim.hint=false;if(!!tut||!knows('ink')){say()}else{tellText('');if(!knows('ink',3))later(6000,()=>M.aim&&!M.aim.head&&!M.aim.keys,say)}}
  if(k=='head'){if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate(24);if(M.aim)M.aim.hint=!knows('head',2);if(knows('head',2))tellText('');else cue(touch?'¡De cabeza! Dibujala hacia el arco':'¡De cabeza! Dibujala, o <kbd>Flechas</kbd> y <kbd>X</kbd> (mantenida, más fuerte)','atk')}
  if(k=='decide'){
    if(S.opt.vib&&touch&&navigator.vibrate)navigator.vibrate(8);
    const ways=[['pass',!p.set,'pass','<b>Pase</b>tocá a un compañero','Espacio'],['run',!p.set,'run','<b>Correr</b>tocá el pasto','C'],['ink',M.canAim(p),'target','<b>Tiro</b>tocá el arco','X'],['thru',!p.set&&knows('pass',2)&&knows('run',2),'send','<b>Al hueco</b>arrastrá al pasto','V']],next=ways.find(([id,can])=>can&&!knows(id));
    const tip=M.drill&&!M.drill.ok&&DRILL[M.drill.k].list[M.drill.i].tip;
    if(tip)cue(tip,'atk');else{tellText('');if(!tut&&next)later(knows('pass')||knows('run')?2500:500,()=>M.deciding&&!M.aim,()=>cue(`<span class="mv"><i>${ic(next[2])}</i><span>${next[3]}</span>${touch?'':`<kbd>${next[4]}</kbd>`}</span>`,'moves'))}
  }
  if(tut&&(k=='decide'||k=='def'||k=='fast'))tutShow(false);
}
function setScheme(v){M.key=v=='jug';ov.classList.toggle('jug',M.key);tellText('');if(M.key)M.initPlays();else{M.deciding=false;M.dim=0;M.ps.forEach(p=>p.run=null)}}
const layMatch=()=>{ov.classList.toggle('tall',ov.clientHeight>ov.clientWidth*1.05)};
addEventListener('resize',layMatch);
const loc=e=>({x:e.clientX,y:e.clientY,t:e.timeStamp});
const ROWS={'Premio de visitante':'De visitante','Premio por resultado':'Premio','Cuota del préstamo':'Préstamo'};
const ROWI={Partido:'sim',Tabla:'table',Entradas:'ticket','Premio de visitante':'away','Premio por resultado':'medal',Sueldos:'wallet',Mejoraron:'rise','Mejoró':'rise',Hinchada:'fans',Pasto:'sprout',Penales:'target',Racha:'streak','Récord':'medal','Cuota del préstamo':'bank'};
function endMatch(m){layMatch();tellText('');const [a,b]=m.score;const o=m.o;const st=m.st;const r=a>b?'W':a==b?'D':'L';let rows=[],head,sub='',acts='',word=r=='W'?'¡Ganaste!':r=='D'?'Empate':'Perdiste',good=r=='W';const money0=S.money;
if(o.practice){word='¡A jugar!';good=true;tut=null;$('#coach').className='coach';head=r=='W'?'Ganaste el picado':'Terminó el picado';sub=`Ya sabés jugar. Tu primer objetivo es la ${DIVN[0]}: diez fechas contra cinco equipos del barrio. Salí primero y ascendés.`;acts=main('back','home','Ir al club')}
else if(o.mode=='ch'){const c=CH.find(x=>x.id==o.ch);const n=c.judge(m);const prev=S.ch[c.id]||0;S.ch[c.id]=Math.max(prev,n);save();good=n>0;word=n==3?'¡Perfecto!':n?'¡Salió!':'No salió';head=c.name;sub=`<span class="bigstars">${starStr(n)}</span><br>${n||!m.why?'':`${m.why}.<br>`}${c.goal}`+(n>prev&&prev?'<br>Mejoraste tu marca.':'');acts=rb('back','exit','Salir')+rb('chl','target','Desafíos')+main('again','again',n==3?'De nuevo':'Reintentar')}
else if(o.mode=='streak'){let pass=r=='W',pen=null;if(r=='D'){pen=penalties();pass=pen[0]>pen[1];rows.push(['Penales',`${pen[0]} a ${pen[1]}`])}const n=o.n+(pass?1:0);if(n>S.best){S.best=n;save()}rows.push(['Racha',n+(n==1?' victoria':' victorias')],['Récord',String(S.best)]);
good=pass;word=pass?'¡Pasaste!':'Afuera';if(pass){head=pen?'¡Pasaste por penales!':'¡Ganaste! Sigue la racha';const nx=streakOpts(n);sub=`Ahora: ${nx.away.name}`+(n%3==0?`, en ${nx.st.name}.`:'.');acts=rb('back','home','Cortar')+main('snext','play','Siguiente rival');window.__sn=nx}
else{head='Se cortó la racha';sub=n>=S.best&&n>0?'¡Es tu récord!':`Tu récord es ${S.best}.`;acts=rb('back','exit','Salir')+main('sagain','again','Otra racha')}}
else if(o.friendly){head=o.mode=='friend'?'Terminó la ida':`Contra ${esc(m.T[1].name)}`;if(o.mode=='friend')sub='Copiá el desafío y mandáselo: tu amigo juega la vuelta.';acts=o.mode=='friend'?rb('back','exit','Salir')+main('copyC','send','Copiar el desafío'):rb('back','exit','Salir')+(o.mode=='quick'?rb('qch','swap','Cambiar rival'):'')+main('again','again',r=='L'?'Otra vez':'Otro partido')}
else{const home=!o.leg;const gate=home?gateOf(st,m.crowd):Math.round(st.base*.6);S.money+=gate;S.lastGate=gate;S.day=(S.day||1)+(home?4:3);S.fans=clamp(S.fans+(r=='W'?.04:r=='D'?.005:-.04),.08,1);const g0=S.grass;if(home)S.grass=clamp(S.grass-.06,.05,1);S.form.push(r);S.form=S.form.slice(-10);S.squad.concat(S.youth).forEach(p=>{if(p.inj>0)p.inj--});const[tUp]=train(r);rollCnd();const rp=resPay(r,a);S.money+=rp;const sp=S.sp?S.sp.fee+(r=='W'?S.sp.win:0):0;S.money+=sp;const wb=wageBill();S.money-=wb;if(S.money<0&&!S.redTold){S.redTold=1;mail('Tesorero','Estamos en rojo',`La caja quedó en ${fmt(S.money)}. Los sueldos son ${fmt(wb)} por partido. Mientras estemos en rojo no se puede fichar: vendé a alguien del banco desde su ficha en Plantel o bajá sueldos.`,['Ver el plantel','plantel'],1)}if(S.money>=0)S.redTold=0;
rows=[[home?'Entradas':'Premio de visitante','+'+fmt(gate)],['Premio por resultado',rp?'+'+fmt(rp):'—'],...(S.sp?[[spName(S.sp.id),'+'+fmt(sp)]]:[]),['Sueldos','-'+fmt(wb)],...(tUp.length?[['Mejoraron',tUp.map(p=>lastN(p.n)).join(', ')]]:[]),['Hinchada',r=='W'?'Sube':r=='L'?'Baja':'Igual']];if(home)rows.push(['Pasto',Math.round(S.grass*100)+'%']);
const c=S.car;if(o.sim)rows.unshift(['Partido','simulado']);const rv=m.T[1].name;const sc=m.goals.filter(g=>g.t==0&&g.p&&g.p.st&&g.p.st.n).map(g=>lastN(g.p.st.n));const scl=sc.length?` Goles de ${[...new Set(sc)].join(', ')}.`:'';
mail('Prensa',r=='W'?(a-b>=3?`${HOME.name} goleó a ${rv}`:`${HOME.name} le ganó a ${rv}`):r=='D'?`Empate con ${rv}`:`${rv} le ganó a ${HOME.name}`,`${a} a ${b} ${home?'en '+st.name+', con '+num(st.cap*m.crowd)+' hinchas':'de visitante'}.${scl}${o.sim?' El partido se simuló.':''}`);
if(home&&S.grass<ST[S.st].maxG*.6)mail('Canchero',`El pasto está en ${Math.round(S.grass*100)}%`,`Con la cancha gastada la pelota pica mal y los pases salen peor. Resembrar cuesta ${fmt(Math.round(1500+ST[S.st].cap*.6))}.`,['Resembrar ahora','seed']);
const f3=S.form.slice(-3).join('');if(f3=='WWW')mail('Hinchada','La gente está de fiesta','Tres victorias seguidas. La tribuna canta tu nombre y la próxima de local va a haber más gente.');if(f3=='LLL')mail('Hinchada','Silbidos en la tribuna','Tres derrotas al hilo. Si se sigue perdiendo, la gente deja de venir.');
if(S.debt){S.money-=S.debt.v;rows.push(['Cuota del préstamo','-'+fmt(S.debt.v)]);if(--S.debt.n<=0)S.debt=null}
if(o.cup){[head,sub]=cupResult(o,r,rows,rv)}
else{const f=c.fx;S.lg.fx[f].forEach(([h,w])=>{let x,y;if(h==0){x=a;y=b}else if(w==0){x=b;y=a}else[x,y]=simG(rA(h),rA(w));S.lg.res.push([h,w,x,y])});c.fx++;head=`Fecha ${f+1} de ${FECHAS}`;rows.unshift(['Tabla',myPos()+'º de 6']);sub=posText();if(c.fx>=FECHAS){const[h2,s2]=endSeason(rows);head=h2;sub=s2}}
acts=rb('back','home','Club')+rb('tbl','table','Tabla')+rb('copyC','send','Desafiar')+main('next','play','Seguir');
const nst2=ST[S.st+1];S.told=S.told||{};if(nst2&&S.money>=nst2.cost&&demandOf(S.grass,S.fans)>ST[S.st].cap&&!S.told['mv'+S.st]){S.told['mv'+S.st]=1;mail('Tesorero',`Ya alcanza para ${nst2.name}`,`Tenemos ${fmt(S.money)} y la mudanza cuesta ${fmt(nst2.cost)}. Hoy queda gente afuera: más lugares, más entradas.`,['Ver el estadio','estadios'])}
rollEvent();
scoutReport();save()}
const txt=o.mode=='friend'?`Jugué la ida en Bola Fútbol: ${HOME.name} ${a} - ${b} ${m.T[1].name}. Te toca la vuelta: ${a>b?`ganá por ${a-b+1} para pasar`:a==b?'ganá y pasás':`te alcanza con perder por menos de ${b-a}`}. ¿Te animás?`:`${HOME.name} ${a} - ${b} ${m.T[1].name}. ¿Te animás a otra?`;
const net=S.money-money0,badge=t=>`<span class="crest">${crestSvg(t.c1,t.c2,t.short||abbr(t.name))}</span>`;
rows=rows.filter(([k,v])=>k!='Pasto'&&!['—','igual'].includes(v)).map(([k,v])=>k=='Mejoraron'&&!v.includes(',')?['Mejoró',v]:[k,v]);
const cash=rows.filter(([,v])=>/^[+-]/.test(v)),feats=rows.filter(row=>!cash.includes(row)).slice(0,3);
$('#verdict').className='verdict '+(good?'W':r=='D'&&o.mode!='ch'?'D':'L');
$('#verdict').innerHTML=`<b>${word}</b><div class="fin">${badge(m.T[0])}<b>${a} - ${b}</b>${badge(m.T[1])}</div>`;
$('#endbox').innerHTML=`<h2>${head}</h2>${sub?`<p class="sub">${sub}</p>`:''}
${rows.length?`<div class="loot">${net?`<div class="net${net<0?' down':''}">${ic('coins')}<b>${net<0?'-':'+'}${fmt(Math.abs(net))}</b></div>`:''}${cash.length?`<ul class="bill">${cash.map(([k,v])=>`<li class="${v[0]=='+'?'plus':'minus'}"><small>${ROWS[k]||k}</small><b>${v}</b></li>`).join('')}</ul>`:''}${feats.length?`<ul class="rows">${feats.map(([k,v])=>`<li><i>${ic(ROWI[k]||'coins')}</i><b>${v}</b><small>${ROWS[k]||k}</small></li>`).join('')}</ul>`:''}</div>`:''}
<div class="acts">${acts}</div><p class="note" id="copied"></p>`;
if(gfx()){const won=good||r=='W';FIN={kind:won?'win':'lose',cast:[...new Set((m.goals||[]).filter(g=>g.t==0&&g.p&&g.p.st).map(g=>S.squad.find(p=>p.n==g.p.st.n)).filter(p=>p&&p.pos!='ARQ'))]};ov.classList.add('sim');POSTERS.fin=null}
if(good&&!RM)setTimeout(()=>sfx('fanfare'),180);
$('#end').classList.add('on');if(CERE){const c=CERE;CERE=null;showCere(c)}
const on=(id,f)=>{const el=$('#'+id);if(el)el.onclick=f};
on('copyC',()=>{navigator.clipboard?.writeText(txt).then(()=>$('#copied').textContent='Copiado. Pegalo en WhatsApp.',()=>$('#copied').textContent=txt)});
on('again',()=>startMatch(o.mode=='ch'?chOpts(CH.find(c=>c.id==o.ch)):Object.assign({},m.o,{goals:null})));on('chl',()=>{quit();openMode('ch')});on('qch',()=>{quit();openMode('quick')});on('snext',()=>startMatch(window.__sn));on('sagain',()=>startMatch(streakOpts(0)));on('next',()=>{quit();location.hash='#jugar';route()});on('tbl',()=>{quit();location.hash='#carrera';route()});on('back',()=>{quit();if(o.practice||curView()=='previa'){location.hash='#jugar';route()}})}
function quit(){const from=M&&M.drill;FIN=null;sweep();$('#match').classList.remove('training');curtainEnd=0;clearTimeout(curtainT);$('#curtain').className='curtain';$('#flash').style.display='none';ov.classList.remove('on','sim');$('#pause').classList.remove('on');M=null;tut=null;layMatch();$('#coach').className='coach';renderHome();backdrop();route();if(from)openMode('drill')}
$('#quit').onclick=quit;[['#drillPrev',-1],['#drillNext',1]].forEach(([id,by])=>$(id).onclick=()=>{if(!M||!M.drill)return;sfx('ui');M.setDrill(M.drill.k,M.drill.i+by)});
function togglePause(force){if(!M||M.over)return;M.paused=force!=null?force:!M.paused;$('#pause').classList.toggle('on',M.paused);if(M.paused){$('#pLegs').textContent=Math.round(M.energy[0]*100)+'%';const touch=matchMedia('(pointer:coarse)').matches;$('#pHelp').textContent=M.key?(touch?'El partido corre solo y se frena cuando te toca decidir. Tocá el pasto para correr hasta ahí. Tocá a un compañero para pasarle. Arrastrá el dedo hasta un lugar libre y sale el pase al hueco: tu compañero corre a buscarla. Para patear, tocá el arco y dibujá el tiro con el dedo: donde termina el trazo va la pelota, rápido sale fuerte, despacio sale colocado y curvo sale con comba. Cuando te atacan, una flecha roja avisa qué va a hacer el rival: tocá adonde va y se la sacás. Si patean, llevá los guantes al círculo y la ataja.':'El partido corre solo y se frena cuando te toca decidir. Con mouse: clic en el pasto corre, clic en un compañero pasa, arrastrar a un lugar libre es pase al hueco, y clic en el arco apunta: después dibujás el tiro con el mouse apretado. Donde termina el trazo va la pelota, rápido sale fuerte y curvo sale con comba. Con teclado: flechas eligen compañero, Espacio pasa, V al hueco, C corre, X apunta, flechas mueven la mira y X patea. Cuando te atacan, una flecha roja avisa qué va a hacer el rival: elegí adónde va con flechas y Espacio, y se la sacás. Si patean, llevá los guantes al círculo con las flechas y la ataja.'):touch?('Joystick a la izquierda: si lo soltás, tu jugador sale solo a marcar. Botón chico: pase, mantenido al hueco; sin la pelota cambia de jugador. Botón grande: mantené y soltá; en campo rival va al arco, en el tuyo despeja, por la banda tira el centro. Sin la pelota quita o barre.'):'Flechas o WASD para moverte. Espacio hace todo según la jugada. Si preferís dos botones: Z pasa (mantenida, al hueco) y cambia de jugador, X tira, centra y quita o barre. P o Escape pausan.';const po=$('#pOpts');po.innerHTML=optsHtml(true);wireOpts(po);po.querySelectorAll('#oScheme button').forEach(b=>b.addEventListener('click',()=>togglePause(true)))}}
$('#pauseBtn').onclick=()=>togglePause(true);$('#helpBtn').onclick=()=>{const h=$('#pHelp');h.hidden=!h.hidden;$('#helpBtn').setAttribute('aria-expanded',!h.hidden)};$('#resume').onclick=()=>togglePause(false);
document.querySelectorAll('button[data-mode]').forEach(b=>b.onclick=()=>openMode(b.dataset.mode));$('#optBtn').onclick=()=>openMode('opts');$('#sheet').addEventListener('click',e=>{if(e.target.id=='sheet')closeSheet()});addEventListener('keydown',e=>{if(e.code=='Escape'&&$('#sheet').classList.contains('on')&&!M)closeSheet()});
$('#playHere').onclick=()=>{const st=ST[libSel];startMatch({st,grass:libSel==S.st?S.grass:st.maxG*.85,crowd:.6,away:cpuRival(Math.min(S.car.d,DIVS.length-1),1),friendly:true})};

const keys={};const KICK=['Space'],SHOT=['KeyX','KeyK'],PASS=['KeyZ','KeyJ','KeyV'];
const setKeyDir=()=>{if(!M)return;let x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);const l=hyp(x,y)||1;const w=M.toWorld(x/l,y/l);M.inp.x=w.x;M.inp.y=w.y};
const DIRK={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyD:[1,0],KeyA:[-1,0],KeyW:[0,-1],KeyS:[0,1]};
function playKey(e){
  M.keyed=true;
  if(M.cele>0){M.endParty();return}
  const p=M.ctrl,d=DIRK[e.code];
  if(M.parry&&!M.deciding){if(e.code=='Space'||e.code=='Enter')M.parryPick();return}
  if(M.guard){const g=M.guard;if(d){const at=M.sel||g.o,home=M.guardGoes(at),spots=g.picks.filter(q=>q!==at).map(q=>({q,...M.guardGoes(q)}));if(!M.sel){M.sel=M.toward(g.o,g.picks.map(q=>({q,...M.guardGoes(q)})),d)||at;return}if(at!==g.o)spots.push({q:g.o,...M.guardGoes(g.o)});M.sel=M.toward(home,spots,d)||at}else if(e.code=='Space'||e.code=='Enter')M.guardPick(M.sel||g.o);return}
  if(!M.deciding){if(e.code=='KeyC')M.brake();return}
  if(M.aim){if(['KeyX','Space','Enter'].includes(e.code)&&M.aim.t>=.25){M.aim.keys=true;M.aim.load=0;M.aim.key=e.code}return}
  if(M.press&&M.press.key&&!M.press.mate){
    const s=M.press;if(!d)return;const [ux,uy]=M.heading(d);
    if(s.from=='run'){s.x=clamp(p.x+ux*13,3,W-4);s.y=clamp(p.y+uy*13,3,H-3)}else{s.x=clamp(s.x+ux*5,3,W-4);s.y=clamp(s.y+uy*5,3,H-3)}
    return;
  }
  if(d){M.pickMate(d[0],d[1]);return}
  if(e.code=='Space'||e.code=='Enter'){if(!M.sel)M.sel=M.offers[0]||null;if(M.sel)M.press={mate:M.sel,from:'mate',t:0,key:e.code}}
  if(e.code=='KeyV'&&!p.set){const q=M.sel||M.offers[0];if(q){M.sel=null;M.press={from:'space',key:e.code,first:q,moved:true,...M.freeSpot(q),t:0}}return}
  if(e.code=='KeyC'){if(p.set)playCue('set');else{M.sel=null;M.press={from:'run',key:e.code,x:Math.min(W-4,p.x+12),y:p.y+(32-p.y)*.35,t:0}}}
  if(e.code=='KeyX')M.startAim()
}
addEventListener('keydown',e=>{if(!M)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=1;setKeyDir();if(e.code=='Escape'&&M.aim&&!M.paused){M.dropAim();return}if(e.code=='Escape'||e.code=='KeyP'){togglePause();return}if(M.paused||M.over)return;if(M.key){playKey(e);return}if(KICK.includes(e.code)||SHOT.includes(e.code)){M.inp.down=true;M.inp.press=1;M.inp.force=SHOT.includes(e.code)?1:0;tutPress()}if(PASS.includes(e.code)){if(M.ball.owner&&M.ball.owner.t==0)M.__pz=performance.now();else{M.inp.passPress=1;tutPress()}}if(['Digit1','Digit2','Digit3'].includes(e.code))setMent(+e.code.slice(-1)-2)});
addEventListener('keyup',e=>{keys[e.code]=0;if(!M)return;setKeyDir();if(M.key){if(M.aim&&M.aim.key==e.code){const {load}=M.aim;M.aim.key=null;M.kickNow(load<.18?.5:clamp(.3+load*.8,.3,1))}else if(M.press&&M.press.key==e.code)M.keyUp();return}if(PASS.includes(e.code)&&M.__pz){M.inp.thru=e.code=='KeyV'||performance.now()-M.__pz>=280?1:0;M.__pz=0;M.inp.passPress=1;tutPress()}if((KICK.includes(e.code)||SHOT.includes(e.code))&&M.inp.down){M.inp.down=false;M.inp.release=1}});
const joy=$('#joy'),knob=$('#knob');let jid=null,jo=null;
joy.addEventListener('pointerdown',e=>{jid=e.pointerId;joy.setPointerCapture(jid);const q=loc(e);jo={x:q.x,y:q.y};knob.style.display='block';knob.style.left=q.x-joy.offsetLeft+'px';knob.style.top=q.y-joy.offsetTop+'px';knob.firstChild.style.transform=''});
joy.addEventListener('pointermove',e=>{if(e.pointerId!==jid||!M)return;const mx=46,lead=mx*1.25;const q=loc(e);let dx=q.x-jo.x,dy=q.y-jo.y,l=hyp(dx,dy);if(l>lead){jo.x=q.x-dx/l*lead;jo.y=q.y-dy/l*lead;knob.style.left=jo.x-joy.offsetLeft+'px';knob.style.top=jo.y-joy.offsetTop+'px';dx=q.x-jo.x;dy=q.y-jo.y;l=lead}const ux=l?dx/l:0,uy=l?dy/l:0,vis=Math.min(l,mx);knob.firstChild.style.transform=`translate(${ux*vis}px,${uy*vis}px)`;const mag=l<6?0:clamp((l-6)/22,0,1);const w=M.toWorld(ux*mag,uy*mag);M.inp.x=w.x;M.inp.y=w.y});
const jEnd=e=>{if(e.pointerId!==jid)return;jid=null;knob.style.display='none';if(M){M.inp.x=0;M.inp.y=0}};
joy.addEventListener('pointerup',jEnd);joy.addEventListener('pointercancel',jEnd);
const setMent=m=>{if(!M)return;M.ment[0]=m;document.querySelectorAll('#tac button,#tacm button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m==m))};
document.querySelectorAll('#tac button,#tacm button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();setMent(+b.dataset.m)}));
const kb=$('#bKick');
kb.addEventListener('pointerdown',e=>{e.preventDefault();kb.setPointerCapture(e.pointerId);if(M&&!M.paused){M.inp.down=true;M.inp.press=1;M.inp.force=1;tutPress()}});
const pb=$('#bPass');let pT=0;pb.addEventListener('pointerdown',e=>{e.preventDefault();if(!M||M.paused)return;pb.setPointerCapture(e.pointerId);if(M.ball.owner&&M.ball.owner.t==0)pT=performance.now();else{pT=0;M.inp.passPress=1;tutPress()}});
const pUp=()=>{if(M&&pT){M.inp.thru=performance.now()-pT>=280?1:0;M.inp.passPress=1;tutPress()}pT=0};pb.addEventListener('pointerup',pUp);pb.addEventListener('pointercancel',()=>pT=0);
const mcv=$('#mcv');let gs=null;
const toW=q=>{if(M.lens)return M.lens.ground(q.x,q.y);const m=M.m,X=q.x-m[4],Y=q.y-m[5],det=m[0]*m[3]-m[1]*m[2];return{x:(m[3]*X-m[2]*Y)/det,y:(-m[1]*X+m[0]*Y)/det}};
mcv.addEventListener('pointerdown',e=>{if(!M||!M.key||M.paused||M.over||!M.m||gs)return;M.keyed=false;e.preventDefault();try{mcv.setPointerCapture(e.pointerId)}catch(_){}const q=loc(e),w=toW(q);gs={id:e.pointerId,x:q.x,y:q.y,far:false};M.keyDown(w.x,w.y,tapReach(),q)});
const tapReach=()=>M.view?Math.max(3.2,24/M.view.s):3.2;
mcv.addEventListener('pointermove',e=>{if(!M)return;if(!gs){if(M.key&&e.pointerType=='mouse'&&!M.paused&&M.view){const q=loc(e),w=toW(q);mcv.style.cursor=M.keyHover(w.x,w.y,tapReach(),q)?'pointer':''}return}if(e.pointerId!==gs.id)return;const q=loc(e),w=toW(q);if(hyp(q.x-gs.x,q.y-gs.y)>14)gs.far=true;M.finger=gs.far?q:null;M.keyMove(w.x,w.y,gs.far,undefined,q)});
const gEnd=e=>{if(!gs||e.pointerId!==gs.id)return;const g=gs;gs=null;if(!M)return;if(e.type=='pointercancel'){M.keyCancel();return}const q=loc(e),w=toW(q);M.keyMove(w.x,w.y,g.far,undefined,q);M.keyUp()};
addEventListener('blur',()=>{if(M&&M.key&&M.deciding)M.keyCancel()});
mcv.addEventListener('pointerup',gEnd);mcv.addEventListener('pointercancel',gEnd);
const kUp=()=>{if(M&&M.inp.down){M.inp.down=false;M.inp.release=1}};
kb.addEventListener('pointerup',kUp);kb.addEventListener('pointercancel',kUp);

let last=performance.now(),worldAt=0;
const loop=now=>{requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;paintPortraits();AU.mood(M&&!M.paused&&!M.demo?M.cele>0?.34:.1+.16*clamp((Math.abs(M.ball.x-50)-8)/34,0,1):0);
if($('#cere')?.matches('.on.live')){GFX.world($('#cereFx'),posterOf('cere'))}
else if(FIN&&gfx()&&$('#end').classList.contains('on')){GFX.world($('#menuCv'),posterOf('fin'))}
else if(M){if(!M.paused&&now>curtainEnd){for(let left=dt*(S.opt.speed||1);left>1e-4&&!M.over;){const slice=Math.min(left,1/90);M.step(slice);left-=slice}tutTick(dt)}M.frames=dt*60;M.draw();hud()}
else if(gfx()){const v=$('#onb').classList.contains('on')?'onb':curView(),rest=['plantel','carrera','novedades','estadios'].includes(v)&&!GFX.travel;if(!rest||now-worldAt>45){worldAt=now;GFX.world($('#menuCv'),posterOf(v))}}};
if(!S.lg){const av=avgO(S.squad);const had=S.form&&S.form.length;const d=had?clamp(Math.round((av-30)/6.5),0,9):0;newLeague(d);if(had)mail('Secretaría','Cambió el campeonato',`Ahora son diez divisiones de seis equipos, a dos ruedas: el primero asciende y el último desciende. Por la media del plantel (${av}) arrancamos en ${DIVN[d]}. En Primera se juegan las copas.`,['Ver el camino','carrera'],1);save()}
if(S.club)applyClub();if(S.onb)ensureInbox();renderHome();backdrop();if(S.squad.concat(S.youth).some(p=>p.cnd==null))rollCnd();if(S.f5){mail('Secretaría','Pasamos a fútbol 5',`Ahora son cinco por lado, contando al arquero. Quedaron en el banco ${S.f5.join(', ')}. En Plantel elegís la táctica (3-1, 2-2 o 1-3) y quién juega.`,['Ver el plantel','plantel'],1);delete S.f5;save()}
const toNow=()=>{const n=$('#ladder .now'),b=n&&n.closest('.scrolls');if(!b)return;b.scrollTop=0;const low=n.getBoundingClientRect().bottom-b.getBoundingClientRect().top;if(low>b.clientHeight)b.scrollTop=low-b.clientHeight*.7};
wireSeg(document,'carTab',v=>{$('.career').dataset.tab=v;toNow()});
route();if(!S.onb)showOnb();requestAnimationFrame(loop);
}

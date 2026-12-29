import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {makeGame} from './gameplay.js';
import {makeSky,makeLife} from './extras.js';
import {initAudio,tone,thud,chime,ambience} from './audio.js';
import {buildWorld} from './world.js';
import {district,land,height} from './map.js';
import {human,animate,crowd} from './people.js';
const $=id=>document.getElementById(id),KEY='nova-city-v1';
let save={};try{save=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const S={lang:'th',quality:'medium',shadows:'on',reflect:'on',npc:'auto',time:'cycle',sens:'normal',dist:'normal',fps:'off',weather:'auto',sound:'normal',bloom:'off',...save.s,...(save.v?{}:{bloom:'off',quality:'medium'})};
const opts={lang:['th','en'],quality:['low','medium','high'],shadows:['on','off'],reflect:['on','off'],npc:['auto','few','many'],time:['cycle','day','sunset','night'],sens:['low','normal','high'],dist:['near','normal','far'],fps:['off','on'],weather:['auto','clear','rain'],sound:['off','low','normal','high'],bloom:['on','off']};
const th={lang:'ภาษา',quality:'กราฟิก',shadows:'เงา',reflect:'การสะท้อน',npc:'ผู้คน',time:'เวลา',sens:'ความไวกล้อง',dist:'ระยะกล้อง',fps:'แสดง FPS',weather:'อากาศ',sound:'เสียง',bloom:'แสงฟุ้ง'};
const t=(a,b)=>S.lang=='th'?a:b;

const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.2,600);
scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,90,420);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:2}));
composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),.45,.4,1));composer.addPass(new OutputPass());
const hemi=new THREE.HemisphereLight('#cfe4ff','#54493d',1),sun=new THREE.DirectionalLight('#fff0d8',2);
Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,far:250});sun.shadow.bias=-.001;
scene.add(hemi,sun,sun.target);
const world=buildWorld(scene),people=crowd(scene);
let game;
const hero=human('#ff5a7a','#263a66',true);scene.add(hero);
const P=hero.position;P.set(...(save.v==12&&save.p?.every?.(Number.isFinite)?save.p:[-413,0,20]));
const updateSky=makeSky(scene,renderer),life=makeLife(scene,world),map=document.createElement('canvas');
map.width=map.height=130;$('hud').append(map);
let sitting=false,wet=0,stride=0,rainTime=0;const seen=new Set(save.seen||[]);
let yaw=Number.isFinite(save.yaw)?save.yaw:0,pitch=.25,vy=0,vx=0,vz=0,ground=true,phase=0,playing=false,hour=save.hour??10,scale=1,fps=60,slow=0,fast=0,shownTalk=0,near=null;
const keys={},joy={x:0,y:0};let sprint=false;

function persist(){try{localStorage.setItem(KEY,JSON.stringify({v:12,s:S,p:P.toArray(),yaw,hour,seen:[...seen],...game?.data()}));}catch{}}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,{low:.85,medium:1.15,high:1.5}[S.quality])*scale);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);}
function apply(){
  sun.castShadow=S.shadows=='on';const size=1024;
  if(sun.shadow.mapSize.x!=size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;}
  scene.environmentIntensity=S.reflect=='on'?.6:0;
  $('jump').textContent=t('กระโดด','Jump');$('run').textContent=t('วิ่ง','Run');$('use').textContent=t('ใช้','Use');resize();persist();
}
const el=(tag,props={},parent=$('list'))=>{const n=Object.assign(document.createElement(tag),props);parent.append(n);return n;};
const click=fn=>()=>{initAudio();tone(660,.07,.1);fn();};
const btn=(label,fn,cls='',parent)=>el('button',{textContent:label,className:cls,onclick:click(fn)},parent);
const groups=[['ภาพ','Graphics',['quality','shadows','reflect','bloom','fps']],['กล้องและเสียง','Camera and sound',['sens','dist','sound']],['เมืองและภาษา','City and language',['time','weather','npc','lang']]];
const names={low:['ต่ำ','Low'],medium:['กลาง','Medium'],high:['สูง','High'],on:['เปิด','On'],off:['ปิด','Off'],auto:['อัตโนมัติ','Auto'],few:['น้อย','Few'],many:['มาก','Many'],cycle:['หมุนเวียน','Cycle'],day:['กลางวัน','Day'],sunset:['เย็น','Sunset'],night:['กลางคืน','Night'],normal:['ปกติ','Normal'],near:['ใกล้','Near'],far:['ไกล','Far'],clear:['แจ่มใส','Clear'],rain:['ฝน','Rain'],th:['ไทย','ไทย'],en:['English','English']};
const en={lang:'Language',quality:'Quality',shadows:'Shadows',reflect:'Reflections',npc:'Pedestrians',time:'Time of day',sens:'Look sensitivity',dist:'Camera distance',fps:'Show FPS',weather:'Weather',sound:'Volume',bloom:'Glow'};
function menu(page='main'){
  const top=$('menu').scrollTop,settings=page.startsWith('set');
  playing=false;$('menu').hidden=false;$('hud').hidden=true;$('list').innerHTML='';$('menu').className=settings?'settings':'';
  $('msg').textContent=page=='pause'?t('หยุดเกมชั่วคราว','Paused'):t('สำรวจมหานครอย่างอิสระ','Explore the city freely');
  if(page=='main'){
    if(save.p)btn(t('เล่นต่อ','Continue'),start,'main');
    btn(t('เริ่มใหม่','New game'),()=>{P.set(-413,0,20);yaw=0;hour=10;seen.clear();game.reset();start();game.intro();},save.p?'':'main');
    btn(t('ตั้งค่า','Settings'),()=>menu('set:main'));btn(t('เครดิต','Credits'),()=>menu('credits'));}
  else if(page=='pause'){btn(t('กลับเข้าเกม','Resume'),start,'main');btn(t('ตั้งค่า','Settings'),()=>menu('set:pause'));btn(t('เมนูหลัก','Main menu'),()=>menu());}
  else if(page=='credits'){$('msg').textContent='NOVA CITY. Three.js (MIT), Vite (MIT). Car models: Kenney asset kits (CC0). Procedural art and sound.';btn(t('กลับ','Back'),()=>menu());}
  else{
    const head=el('div',{className:'top'});el('h2',{textContent:t('ตั้งค่า','Settings')},head);btn(t('เสร็จแล้ว','Done'),()=>menu(page.split(':')[1]),'',head);
    for(const [a,b,keys] of groups){const box=el('section');el('h3',{textContent:t(a,b)},box);
      for(const k of keys){const row=el('div',{className:'row'},box);el('span',{textContent:t(th[k],en[k])},row);const seg=el('div',{className:'seg'},row);
        for(const v of opts[k])btn(t(...names[v]),()=>{S[k]=v;if(k=='quality')scale=1;apply();menu(page);},S[k]==v?'on':'',seg);}}
    $('menu').scrollTop=top;
  }
}
async function start(){
  initAudio();playing=true;save.p=P.toArray();$('menu').hidden=true;$('hud').hidden=false;
  if(matchMedia('(pointer:coarse)').matches)try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape');}catch{}
}
const pause=()=>{if(playing){persist();reset();menu('pause');}};
const jump=()=>{if(playing&&ground&&!game.driving){vy=6.5;ground=false;sitting=false;tone(220,.15,.1,'sine',440);}};
function use(){
  if(!playing||game.cut||game.use()||!near)return;let text;
  if(near.npc){near.npc.talk=3;const job=game.offer();[0,90,180].forEach(d=>setTimeout(()=>tone(300+Math.random()*300,.07,.12,'square'),d));text=Math.random()<.7?job:t(...near.npc.line);}
  else{text=t(...near.label);tone(880,.15,.1);}
  $('talk').textContent=text;$('talk').hidden=false;shownTalk=3;
}
// controls
let look=null,stick=null;
function reset(){look=stick=null;joy.x=joy.y=0;sprint=false;for(const k in keys)keys[k]=false;$('joy').firstChild.style.transform='';}
const move=e=>{const r=$('joy').getBoundingClientRect();let x=(e.clientX-r.x-65)/45,y=(e.clientY-r.y-65)/45;const l=Math.max(1,Math.hypot(x,y));joy.x=x/l;joy.y=y/l;$('joy').firstChild.style.transform=`translate(${joy.x*40}px,${joy.y*40}px)`;};
const hold=(el,down)=>el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);down(e);});
hold($('joy'),e=>{stick=e.pointerId;move(e);});
hold($('c'),e=>{look={id:e.pointerId,x:e.clientX,y:e.clientY};});
hold($('run'),()=>sprint=true);hold($('jump'),jump);hold($('use'),use);
addEventListener('pointermove',e=>{
  if(e.pointerId===stick)move(e);
  if(look&&e.pointerId===look.id){const k=.005*{low:.6,normal:1,high:1.6}[S.sens];yaw-=(e.clientX-look.x)*k;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-look.y)*k,game.armed?-.6:-.1,1.2);look.x=e.clientX;look.y=e.clientY;}
});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===stick){stick=null;joy.x=joy.y=0;$('joy').firstChild.style.transform='';}if(e.pointerId===look?.id)look=null;});
for(const n of['pointerup','pointercancel','lostpointercapture'])$('run').addEventListener(n,()=>sprint=false);
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code=='Space')jump();if(e.code=='KeyE')use();if(e.code=='Escape')pause();});
addEventListener('keyup',e=>keys[e.code]=false);
$('pause').onclick=pause;map.onclick=()=>game.openMap();addEventListener('resize',resize);
addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();persist();ambience('off',0,999,0,false);}});
$('c').addEventListener('webglcontextlost',()=>{$('menu').hidden=false;$('msg').textContent=t('กราฟิกหยุดทำงาน กรุณารีเฟรช','Graphics lost. Reload the page.');});

const grid=new Map(),cell=v=>Math.floor(v/40);
for(const b of world.boxes)for(let i=cell(b.x0-1);i<=cell(b.x1+1);i++)for(let j=cell(b.z0-1);j<=cell(b.z1+1);j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}
const hit=(x,y,z,r,min=0)=>(min&&!land(x,z))||(grid.get(cell(x)+','+cell(z))||[]).some(b=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&y<Math.max(b.y1,b.y0<1?min:0)&&y+1.7>b.y0);
game=makeGame({boxes:(x,z)=>grid.get(cell(x)+','+cell(z))||[],spots:world.spots,setLook:e=>{look={id:e.pointerId,x:e.clientX,y:e.clientY};},stop:()=>reset(),scene,camera,hero,people,hit,P,save,t,playing:()=>playing,sfx:{tone,thud,chime},
  say:s=>{$('talk').textContent=s;$('talk').hidden=false;shownTalk=2;},
  setYaw:(a,dt)=>{if(!look)yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*Math.min(1,dt*3);}});
function step(dt){
  let ix=joy.x+((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
  let iz=joy.y+((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0);
  if(game.driving){game.drive(dt,THREE.MathUtils.clamp(ix,-1,1),THREE.MathUtils.clamp(iz,-1,1));return;}
  const l=Math.max(1,Math.hypot(ix,iz)),sp=(sprint||keys.ShiftLeft?9:4)/l,c=Math.cos(yaw),s=Math.sin(yaw),a=1-Math.exp(-12*dt);
  vx+=((ix*c+iz*s)*sp-vx)*a;vz+=((iz*c-ix*s)*sp-vz)*a;
  const nx=THREE.MathUtils.clamp(P.x+vx*dt,-950,950);if(!hit(nx,P.y+.1,P.z,.35,3))P.x=nx;
  const nz=THREE.MathUtils.clamp(P.z+vz*dt,-950,950);if(!hit(P.x,P.y+.1,nz,.35,3))P.z=nz;
  vy-=18*dt;P.y+=vy*dt;const gh=height(P.x,P.z);if(P.y<=gh||(ground&&P.y-gh<.8)){if(!ground)thud(250,.6);P.y=gh;vy=0;ground=true;}
  const v=Math.hypot(vx,vz);if(v>.3){const d=Math.atan2(vx,vz)-hero.rotation.y;hero.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*a;}
  if(v>.5)sitting=false;phase+=dt*Math.min(v*3,19);animate(hero,phase,Math.min(v/8,.95),!ground,sitting);
  if(ground&&v>1&&Math.floor(phase/Math.PI)!=stride){stride=Math.floor(phase/Math.PI);thud(wet>.4?2500:700,.1+v*.015);}
  hero.scale.y=ground?hero.scale.y+(1-hero.scale.y)*a:1;if(!ground&&vy<0&&P.y<.25)hero.scale.y=.88;
}
let frameDt=0;
function view(){
  const max={near:4,normal:6.5,far:10}[S.dist]+(game.driving?4:0),c=Math.cos(pitch),dir=[Math.sin(yaw)*c,Math.sin(pitch),Math.cos(yaw)*c];
  let d=.6;while(d<max&&!hit(P.x+dir[0]*(d+.3),Math.max(.3,P.y+1.5+dir[1]*(d+.3))-.8,P.z+dir[2]*(d+.3),.25))d+=.25;
  camera.position.set(P.x+dir[0]*d,Math.max(height(P.x+dir[0]*d,P.z+dir[2]*d)+.4,P.y+1.5+dir[1]*d),P.z+dir[2]*d);camera.lookAt(P.x,P.y+1.5,P.z);game.frame(frameDt);hero.visible=d>1&&!game.driving;
}
function sky(dt){
  const h={day:12,sunset:17.8,night:22}[S.time]??hour;rainTime+=dt;
  const raining=S.weather=='rain'||(S.weather=='auto'&&rainTime%240>180);wet+=((raining?1:0)-wet)*Math.min(1,dt*.5);
  const {day,e,a}=updateSky(h,wet,camera);
  sun.intensity=day*2.8*(1-wet*.7);sun.color.set('#fff2dc').lerp(new THREE.Color('#ff8c4a'),Math.max(0,1-Math.abs(e)*3));hemi.intensity=.3+day*.7;
  const sx=Math.round(P.x/2)*2,sz=Math.round(P.z/2)*2;sun.target.position.set(sx,0,sz);sun.position.set(sx+Math.cos(a)*70,25+Math.max(0,e)*90,sz+35);
  scene.environmentIntensity=S.reflect=='on'?.9+wet*.5:0;world.setNight(1-day);return {h,day};
}
let last=performance.now(),tick=0;
renderer.setAnimationLoop(now=>{
  const raw=(now-last)/1000,dt=Math.min(raw,.05);last=now;if(document.hidden)return;
  if(playing){if(!game.cut&&!game.mapOpen)step(dt);if(S.time=='cycle')hour=(hour+dt/25)%24;}
  const count=S.npc=='few'?8:Math.round(({low:8,medium:14,high:22}[S.quality])*(S.npc=='many'?1.25:1)*(scale<.8?.6:1));
  people.update(playing&&!game.mapOpen?dt:0,P,count);frameDt=playing&&!game.mapOpen?dt:0;view();world.water(dt);game.update(playing?dt:0);const {h,day}=sky(dt);
  const carDist=life(playing&&!game.mapOpen?dt:0,P,people.list,wet,day);ambience(document.hidden?'off':S.sound,wet,carDist,day,playing);
  if(playing){game.mini(map);const d=district(P.x,P.z);
    if(!seen.has(d[0])){seen.add(d[0]);chime();$('talk').textContent=t('ค้นพบ: '+d[1],'Discovered: '+d[0])+` (${seen.size}/9)`;$('talk').hidden=false;shownTalk=3;}}
  if((tick+=dt)>.25){tick=0;near=null;let best=3;
    for(const n of people.list){const d=n.g.position.distanceTo(P);if(n.g.visible&&d<best){best=d;near={npc:n};}}
    for(const s of world.spots){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<best){best=d;near=s;}}
    $('use').hidden=!near&&!game.canUse();
    $('info').textContent=`${t(district(P.x,P.z)[1],district(P.x,P.z)[0])}  ${String(h|0).padStart(2,'0')}:${String((h%1)*60|0).padStart(2,'0')}${S.fps=='on'?'  '+Math.round(fps)+' FPS':''}\n${game.status()}`;}
  if(shownTalk>0&&(shownTalk-=dt)<=0)$('talk').hidden=true;
  // adaptive resolution
  if(playing&&raw<.5){fps+=(1/Math.max(raw,.001)-fps)*.05;slow=fps<45?slow+dt:0;fast=fps>52?fast+dt:0;
    if(slow>2&&scale>.6){scale-=.15;slow=0;resize();}if(fast>12&&scale<1){scale=Math.min(1,scale+.15);fast=0;resize();}}
  if(S.bloom=='on'&&S.quality!='low'&&scale>.7)composer.render();else renderer.render(scene,camera);
});
setInterval(()=>{if(playing)persist();},5000);
apply();menu();

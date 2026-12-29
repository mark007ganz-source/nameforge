import * as THREE from 'three';
import {makeVehicle} from './vehicle.js';
import {makeQuests} from './quests.js';
import {makeNav} from './nav.js';
export function makeGame({scene,camera,hero,people,hit,P,save,t,say,sfx,setYaw,playing,boxes,spots,setLook,stop}){
  const $=id=>document.getElementById(id),cars=scene.userData.cars,V=(...a)=>new THREE.Vector3(...a);
  const dark=new THREE.MeshStandardMaterial({color:'#20232b',metalness:.8,roughness:.3});
  const gun=new THREE.Mesh(new THREE.BoxGeometry(.09,1,.13),dark);gun.position.set(0,-.4,.05);gun.visible=false;hero.rig.arms[0][1].add(gun);
  const guns=[null,{name:['ปืนพก','Pistol'],len:.28,rate:.35},{name:['ปืนกล','Rifle'],len:.7,rate:.11}];
  let w=0,cool=0,firing=false,drive=null,speed=0,money=save.money||0,cut=null,flash=0;
  const tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),new THREE.LineBasicMaterial({color:'#ffe27a'}));tracer.frustumCulled=false;scene.add(tracer);
  const veh=makeVehicle({scene,cars,boxes,sfx});
  const quests=makeQuests({scene,P,say,t,sfx,pay:v=>money+=v,driving:()=>!!drive});
  const nav=makeNav({P,hero,spots,onOpen:stop,goal:()=>quests.target()});
  const cross=document.createElement('div');cross.id='cross';$('hud').append(cross);
  addEventListener('keydown',e=>{if(e.code=='KeyM'&&playing())nav.isOpen()?nav.close():nav.open();});
  const button=(id,fn)=>{const b=document.createElement('button');b.id=id;$('acts').prepend(b);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(id=='fire')setLook(e);fn();});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>firing=false);return b;};
  const swap=()=>{if(drive)return;w=(w+1)%3;gun.visible=!!w;if(w)gun.scale.y=guns[w].len;say(w?t(...guns[w].name):t('เก็บอาวุธ','Holstered'));};
  const fireBtn=button('fire',()=>firing=true),swapBtn=button('swap',swap);
  addEventListener('keydown',e=>{if(e.code=='KeyF')firing=true;if(e.code=='KeyQ'&&playing())swap();});addEventListener('keyup',e=>{if(e.code=='KeyF')firing=false;});
  const bars=document.createElement('div');bars.id='cine';bars.hidden=true;bars.innerHTML='<i></i><p></p><i></i>';document.body.append(bars);
  function play(shots){cut={shots,i:0,time:0};bars.hidden=false;$('hud').hidden=true;firing=false;}
  function end(){cut=null;bars.hidden=true;$('hud').hidden=!playing();}
  bars.onclick=end;
  const nearCar=()=>cars.find(c=>(c.hp??100)>0&&Math.hypot(c.g.position.x-P.x,c.g.position.z-P.z)<4);
  function shoot(){
    cool=guns[w].rate;sfx.thud(1800,.7);sfx.tone(180,.08,.2,'square',60);
    const f=V();camera.getWorldDirection(f);
    let wall=1;for(;wall<70;wall+=.5){const q=camera.position.clone().addScaledVector(f,wall);if(q.y<0||boxes(q.x,q.z).some(b=>q.x>b.x0&&q.x<b.x1&&q.z>b.z0&&q.z<b.z1&&q.y>b.y0&&q.y<b.y1))break;}
    const ray=new THREE.Ray(camera.position,f);let target=null,best=wall;
    for(const d of quests.foes){const c=d.g.position.clone().add(V(0,1.1,0)),far=c.distanceTo(camera.position);if(far<best&&ray.distanceSqToPoint(c)<.8){best=far;target=d;}}
    hero.rotation.y=Math.atan2(f.x,f.z);
    const from=P.clone().add(V(f.x*.8-f.z*.3,1.4,f.z*.8+f.x*.3)),to=camera.position.clone().addScaledVector(f,best);
    tracer.geometry.setFromPoints([from,to]);flash=.06;
    for(const n of people.list)if(n.g.position.distanceTo(P)<30)n.flee=5;
    if(target){quests.hurt(target);sfx.thud(300,1);}
  }
  const api={
    get cut(){return cut;},get driving(){return !!drive;},
    intro(){play([[V(-150,160,200),V(-500,130,150),V(-350,20,0),4,t('NOVA CITY เมืองที่ไม่เคยหลับ','NOVA CITY never sleeps')],[V(-200,50,-150),V(-330,20,-40),V(-350,5,0),3.5,t('คุยกับผู้คนเพื่อรับงาน','Talk to people for jobs')],[V(-413,9,38),V(-413,3,31),V(-413,1.5,20),2.5,'']]);},
    reset(){money=0;quests.clear();w=0;gun.visible=false;if(drive)drive.own=false;drive=null;for(const c of cars){c.own=false;veh.repair(c);}scene.userData.park();},
    data:()=>({money}),offer:()=>quests.offer(),
    use(){
      if(drive){const g=drive.g,h=g.rotation.y;for(const s of[2.2,-2.2]){const x=g.position.x+Math.cos(h)*s,z=g.position.z-Math.sin(h)*s;if(!hit(x,.1,z,.35,3)){P.set(x,0,z);drive=null;speed=0;break;}}return true;}
      const c=nearCar();if(!c)return false;c.vx=c.vz=0;c.hp??=100;drive=c;c.own=true;speed=0;w=0;gun.visible=false;P.copy(c.g.position);sfx.thud(500,.6);return true;},
    canUse:()=>!!drive||!!nearCar(),
    drive(dt,ix,iz){veh.drive(drive,dt,ix,iz);P.copy(drive.g.position);hero.rotation.y=drive.g.rotation.y;setYaw(hero.rotation.y+Math.PI,dt);
      for(const n of people.list)if(Math.hypot(drive.vx,drive.vz)>3&&n.g.position.distanceTo(P)<6)n.flee=2;
      if(drive.hp<=0){say(t('รถพังแล้ว','The car is wrecked'));drive.vx=drive.vz=0;api.use();}},
    get armed(){return !!w&&!drive;},get mapOpen(){return nav.isOpen();},mini:c=>nav.mini(c),openMap:()=>nav.open(),
    frame(dt){if(w&&!drive){camera.translateX(.8);camera.translateY(.25);camera.updateMatrixWorld();}veh.update(dt,P,drive,camera);},
    update(dt){
      cool-=dt;cross.hidden=!w||!!drive;flash-=dt;tracer.visible=flash>0;
      if(w&&!drive){hero.rig.arms[0][0].rotation.x=-1.5;hero.rig.arms[0][1].rotation.x=0;if(firing&&cool<=0&&!cut&&dt)shoot();}
      fireBtn.hidden=!w;swapBtn.hidden=!!drive;fireBtn.textContent=t('ยิง','Fire');swapBtn.textContent=t('อาวุธ','Weapon');
      quests.update(cut?0:dt);
      if(cut){const [a,b,look,len,text]=cut.shots[cut.i];cut.time+=dt;const k=Math.min(1,cut.time/len);camera.position.lerpVectors(a,b,k*k*(3-2*k));camera.lookAt(look);hero.visible=!drive;
        bars.querySelector('p').textContent=text;if(k>=1){cut.time=0;if(++cut.i>=cut.shots.length)end();}}
    },
    status(){return `${drive?`${t('รถ','Car')} HP ${Math.ceil(drive.hp)}%  `:''}$${money}  ${quests.status()}`;}
  };
  return api;
}

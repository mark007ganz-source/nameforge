import * as THREE from 'three';
import {land,height} from './map.js';
const clamp=THREE.MathUtils.clamp;
export function makeVehicle({scene,cars,boxes,sfx}){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const tex=new THREE.CanvasTexture(c),pool=Array.from({length:60},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);return {s,life:0,v:new THREE.Vector3()};});
  let next=0,shake=0;
  function puff(x,y,z,color,size,life,up,spread=1){const p=pool[next++%60];p.s.position.set(x,y,z);p.s.material.color.set(color);p.size=size;p.life=p.max=life;p.v.set((Math.random()-.5)*spread,up,(Math.random()-.5)*spread);p.s.visible=true;}
  const pieces=[],body=(car,fn)=>car.g.traverse(m=>{if(m.isMesh&&!m.name.startsWith('wheel'))fn(m);});
  function crush(car,px,pz,k){car.g.updateMatrixWorld(true);const inv=car.g.matrixWorld.clone().invert(),p=new THREE.Vector3(),q=new THREE.Vector3(px,car.g.position.y+.7,pz).applyMatrix4(inv);q.x=clamp(q.x,-1,1);q.z=clamp(q.z,-2.1,2.1);
    body(car,m=>{if(!m.userData.geo){m.userData.geo=m.geometry;m.userData.mat=m.material;m.geometry=m.geometry.clone();m.material=m.material.clone();}
      const to=inv.clone().multiply(m.matrixWorld),back=to.clone().invert(),a=m.geometry.attributes.position;
      for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(to);const w=k*Math.max(0,1-Math.hypot(p.x-q.x,p.z-q.z)/2.2);if(!w)continue;p.x*=1-w;p.z*=1-w*.6;p.y-=w*.25;p.applyMatrix4(back);a.setXYZ(i,p.x,p.y,p.z);}
      a.needsUpdate=true;m.geometry.computeVertexNormals();m.material.color.multiplyScalar(1-k*.5);});}
  function drop(x,y,z){const list=scene.userData.debris;if(!list?.length)return;const o=list[Math.random()*list.length|0].clone();o.position.set(x,y+1,z);scene.add(o);
    pieces.push({o,floor:y+.2,life:8,v:new THREE.Vector3((Math.random()-.5)*7,5,(Math.random()-.5)*7)});}
  function impact(car,v,px,pz){
    if(v<1.5)return;
    for(let i=0;i<Math.min(10,v);i++)puff(px,.7,pz,'#ffb347',.18,.3,Math.random()*3,8);
    if(car.cd>0)return;car.cd=.25;sfx.thud(v>9?220:900,Math.min(1,v/15));shake=Math.max(shake,Math.min(.35,v*.02));
    const dmg=Math.max(0,v-4)*2.2;if(!dmg)return;car.hp=Math.max(0,(car.hp??100)-dmg);crush(car,px,pz,Math.min(.3,dmg/90));if(car.hp<50&&!car.lost){car.lost=true;drop(px,car.g.position.y,pz);}
    for(let i=0;i<dmg/4;i++)puff(px,1,pz,'#999',1.2,1.2,1.5,3);}
  function repair(car){car.hp=100;car.lost=false;car.bx=car.bz=car.kx=car.kz=0;
    body(car,m=>{if(!m.userData.geo)return;m.geometry.dispose();m.material.dispose();m.geometry=m.userData.geo;m.material=m.userData.mat;delete m.userData.geo;});}
  function drive(car,dt,ix,iz){
    const o=car.g,p=o.position;car.cd=(car.cd||0)-dt;let h=o.rotation.y,fx=Math.sin(h),fz=Math.cos(h),vx=car.vx||0,vz=car.vz||0;
    let f=vx*fx+vz*fz,s=vx*fz-vz*fx;f+=(-iz*(iz<0?16:11)-f*.35)*dt;f=clamp(f,-9,car.hp<15?8:26);s*=Math.exp(-5*dt);
    h-=ix*dt*1.9*clamp(f/8,-1,1);vx=f*fx+s*fz;vz=f*fz-s*fx;
    for(let step=0;step<3;step++){const nx=p.x+vx*dt/3,nz=p.z+vz*dt/3;if(land(nx,nz)){p.x=nx;p.z=nz;}else{impact(car,Math.hypot(vx,vz)*.6,nx,nz);vx*=-.35;vz*=-.35;}p.y=height(p.x,p.z);
      for(const off of[1.2,-1.2]){
        const touch=(nx,nz,depth,px,pz,bounce)=>{p.x+=nx*depth;p.z+=nz*depth;const vn=vx*nx+vz*nz;if(vn>=0)return 0;
          vx-=nx*vn*bounce;vz-=nz*vn*bounce;h+=clamp((fz*nx-fx*nz)*off*-vn*.008,-.08,.08);if(vn<-6){vx*=.8;vz*=.8;}impact(car,-vn,px,pz);return -vn;};
        for(const b of boxes(p.x+fx*off,p.z+fz*off)){if(b.y0>1)continue;const cx=p.x+fx*off,cz=p.z+fz*off,px=clamp(cx,b.x0,b.x1),pz=clamp(cz,b.z0,b.z1),d=Math.hypot(cx-px,cz-pz);
          if(d<1&&d>0)touch((cx-px)/d,(cz-pz)/d,1-d,px,pz,1.35);else if(d==0){const l=Math.hypot(vx,vz)||1;touch(-vx/l,-vz/l,.3,cx,cz,1.3);}}
        for(const q of cars){if(q===car)continue;for(const qo of[1.2,-1.2]){const cx=p.x+fx*off,cz=p.z+fz*off,ox=q.g.position.x+Math.sin(q.g.rotation.y)*qo,oz=q.g.position.z+Math.cos(q.g.rotation.y)*qo,d=Math.hypot(cx-ox,cz-oz);
          if(d<2&&d>0){const nx=(cx-ox)/d,nz=(cz-oz)/d,v=touch(nx,nz,(2-d)*.6,(cx+ox)/2,(cz+oz)/2,.9);q.kx=(q.kx||0)-nx*(v*.6+.5);q.kz=(q.kz||0)-nz*(v*.6+.5);if(v>4){q.cd=0;impact(q,v,(cx+ox)/2,(cz+oz)/2);}}}}
      }}
    car.vx=vx;car.vz=vz;o.rotation.y=h;car.wheels?.forEach(w=>w.rotation.x+=f*dt/.5);
  }
  function update(dt,P,driving,camera){
    for(const car of cars){const p=car.g.position,k=Math.exp(-4*dt);car.kx=(car.kx||0)*k;car.kz=(car.kz||0)*k;if(car!==driving)car.cd=(car.cd||0)-dt;
      if(car.own){if(car!==driving){p.x+=car.kx*dt;p.z+=car.kz*dt;}}else{car.bx=((car.bx||0)+car.kx*dt)*Math.exp(-dt*.8);car.bz=((car.bz||0)+car.kz*dt)*Math.exp(-dt*.8);}
      const hp=car.hp??100,far=Math.hypot(p.x-P.x,p.z-P.z);if(far>180&&hp<100)repair(car);
      if(hp<70&&far<90&&dt&&Math.random()<(75-hp)*dt*.25){const x=p.x+Math.sin(car.g.rotation.y)*1.7,z=p.z+Math.cos(car.g.rotation.y)*1.7;
        puff(x,1,z,hp<40?'#222':'#bbb',hp<40?1.5:.9,1.8,1.8);if(hp<15)puff(x,.9,z,'#ff6a00',.9,.4,2);}}
    for(let i=pieces.length-1;i>=0;i--){const d=pieces[i];d.life-=dt;d.v.y-=15*dt;d.o.position.addScaledVector(d.v,dt);
      if(d.o.position.y<d.floor){d.o.position.y=d.floor;d.v.y*=-.35;d.v.x*=.8;d.v.z*=.8;}else d.o.rotation.x+=dt*5;if(d.life<=0){scene.remove(d.o);pieces.splice(i,1);}}
    for(const q of pool){if(!q.s.visible)continue;q.life-=dt;const a=q.life/q.max;q.s.position.addScaledVector(q.v,dt);q.s.scale.setScalar(q.size*(2-a));q.s.material.opacity=Math.max(0,a*.8);if(a<=0)q.s.visible=false;}
    if(shake>.005&&dt){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-7*dt);}
  }
  return {drive,update,repair};
}

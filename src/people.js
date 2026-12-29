import * as THREE from 'three';
import {nodes,height} from './map.js';
import {bake} from './bake.js';
const geos=new Map(),mats=new Map();
const cap=(r,l)=>{const k=r+','+l;return geos.get(k)||geos.set(k,new THREE.CapsuleGeometry(r,l,4,10)).get(k);};
const mat=c=>mats.get(c)||mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.65})).get(c);
export function human(shirt,pants,shadow=false,kind=0){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const skin=['#f0c29b','#d9a27c','#b77b56'][Math.random()*3|0],hair=['#1d1512','#4a2c1a','#777'][Math.random()*3|0];
  const part=(p,c,r,l,x,y,z,sx=1,sz=1)=>{const m=new THREE.Mesh(cap(r,l),mat(c));m.position.set(x,y,z);m.scale.set(sx,1,sz);m.castShadow=shadow;p.add(m);return m;};
  const joint=(p,x,y)=>{const j=new THREE.Group();j.position.set(x,y,0);p.add(j);return j;};
  part(body,shirt,.19,.3,0,1.24,0,1.2,.75);part(body,pants,.17,.08,0,.93,0,1.15,.8);part(body,skin,.06,.08,0,1.56,0);
  const head=joint(body,0,1.72);part(head,skin,.145,.05,0,0,0);part(head,hair,.155,.03,0,.07,-.025);
  const orb=(t,c,r,x,y,z,sx=1,sy=1,sz=1)=>{part(t,c,r,0,x,y,z,sx,sz).scale.y=sy;};
  if(kind==1){orb(body,'#3d3f5c',.2,0,1.25,-.2,1,1.3,.6);orb(head,'#e9c46a',.24,0,.14,0,1,.3,1);}// tourist
  if(kind==2){part(body,'#f77f00',.2,.14,0,1.27,0,1.25,.8);orb(head,'#ffd000',.17,0,.11,0,1,.7,1);}// worker
  if(kind==3){part(body,'#111',.025,.16,0,1.3,.16);part(body,'#222',.11,.1,.36,.72,0,.5,1.2);}// office
  if(kind==4){orb(head,hair,.14,0,-.08,-.09,1.2,1.8,.7);part(body,shirt,.2,.12,0,.82,0,1.3,1);}// long hair and skirt
  if(kind==5){orb(head,'#ccc',.162,0,.08,-.03,1,.8,1);part(body,'#6b4a2f',.022,.8,.42,.45,.2);}// elder
  for(const x of[-.055,.055])part(head,'#222',.018,0,x,.01,.14);
  const limb=(x,y,c,c2,r,len,end)=>{const a=joint(body,x,y);part(a,c,r,len-r,0,-len/2,0);const b=joint(a,0,-len);part(b,c2,r*.85,len-r,0,-len/2,0);part(b,end,r*.8,.08,0,-len,.05).rotation.x=Math.PI/2;return [a,b];};
  g.rig={body,head,legs:[limb(-.11,.9,pants,pants,.09,.42,'#eee'),limb(.11,.9,pants,pants,.09,.42,'#eee')],arms:[limb(-.29,1.43,shirt,skin,.065,.31,skin),limb(.29,1.43,shirt,skin,.065,.31,skin)]};
  return bake(g,true);
}
export function animate(g,phase,amp,air,sit,talk){
  const {body,head,legs,arms}=g.rig,t=performance.now()/1000,run=Math.max(0,amp-.55);
  body.position.y=sit?-.38:air?0:Math.abs(Math.cos(phase))*amp*.07+Math.sin(t*2)*.008;
  body.rotation.x=run*.45;body.rotation.y=Math.sin(phase)*amp*.12;head.rotation.y=amp<.05?Math.sin(t*.6+g.id)*.35:0;
  legs.forEach(([a,b],i)=>{const q=phase+i*Math.PI;a.rotation.x=sit?-1.55:air?-.7+i*.5:Math.sin(q)*amp;b.rotation.x=sit?1.55:air?1.1:Math.max(0,-Math.cos(q))*amp*1.6;});
  arms.forEach(([a,b],i)=>{a.rotation.x=air?-.9:-Math.sin(phase+i*Math.PI)*amp*.9;a.rotation.z=(i?1:-1)*(air?.6:.07);b.rotation.x=sit?-.7:-.15-run*2.2;
    if(talk&&i){a.rotation.x=-.7;b.rotation.x=-1.2+Math.sin(t*8)*.35;}});
}
const lines=[['ยินดีต้อนรับสู่ Nova City','Welcome to Nova City'],['ตึกโนวาอยู่ใจกลางเมือง','Nova Tower is in the centre'],['ตอนกลางคืนย่านนีออนสวยมาก','Neon Crossing glows at night'],['เดินเล่นริมน้ำสิ','Try a walk by the river']];
const line=i=>i*STEP2-400;const STEP2=80;
const coord=i=>line(i>>1)+(i%2?7:-7);
export function crowd(scene){
  const list=[],clamp=v=>Math.max(0,Math.min(21,v));
  const goal=n=>{const a=nodes[n.a],b=nodes[n.b],L=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,o=(a.n.find(e=>e.to===n.b)?.w||8)/2+1.4;n.tx=b.x-uz*o*n.side-ux*o;n.tz=b.z+ux*o*n.side-uz*o;};
  function place(n,p){const near=nodes.map((q,i)=>i).filter(i=>Math.hypot(nodes[i].x-p.x,nodes[i].z-p.z)<120);
    n.a=near[Math.random()*near.length|0]??0;const e=nodes[n.a].n;n.b=e[Math.random()*e.length|0].to;n.side=Math.random()<.5?1:-1;goal(n);
    const a=nodes[n.a],t=Math.random();n.g.position.set(a.x+(n.tx-a.x)*t,0,a.z+(n.tz-a.z)*t);n.wait=0;}
  function update(dt,p,count){
    while(list.length<count){const c=()=>'#'+new THREE.Color().setHSL(Math.random(),.5,.45).getHexString();
      const kind=list.length%7,n={g:human(kind==3?'#2b3445':c(),kind==3?'#1c212c':c(),false,kind),speed:kind==5?.6:kind==6?1.9:1+Math.random(),phase:0,talk:0,state:'IDLE',line:lines[list.length%4]};n.g.scale.setScalar(kind==6?.68:.9+Math.random()*.2);scene.add(n.g);place(n,p);list.push(n);}
    list.forEach((n,i)=>{n.g.visible=i<count;if(i>=count)return;const q=n.g.position;
      if(Math.hypot(q.x-p.x,q.z-p.z)>170)place(n,p);
      let amp=0;const dx=n.tx-q.x,dz=n.tz-q.z,d=Math.hypot(dx,dz),near=Math.hypot(p.x-q.x,p.z-q.z);
      if(n.talk>0){n.talk-=dt;n.state='INTERACTING';n.g.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);}
      else if(n.flee>0){n.flee-=dt;n.state='AVOIDING';const vx=(q.x-p.x)/near,vz=(q.z-p.z)/near;q.x+=vx*5*dt;q.z+=vz*5*dt;n.g.rotation.y=Math.atan2(vx,vz);amp=.9;n.phase+=dt*16;if(n.flee<=0)place(n,p);}
      else if(near<1.2){n.state='AVOIDING';}
      else if(n.wait>0){n.wait-=dt;n.state='WAITING';}
      else if(d<1){const from=n.a;n.a=n.b;const e=nodes[n.a].n,o=e.filter(k=>k.to!==from),l=o.length?o:e;n.b=l[Math.random()*l.length|0].to;goal(n);n.wait=Math.random()<.2?2:0;n.state='IDLE';}
      else{n.state='WALKING';let vx=dx/d,vz=dz/d;
        for(const m of list){const ax=q.x-m.g.position.x,az=q.z-m.g.position.z,l=Math.hypot(ax,az);if(m!==n&&l>0&&l<1){vx+=ax/l*.6;vz+=az/l*.6;}}
        if(near<3){vx+=(q.x-p.x)/near;vz+=(q.z-p.z)/near;}
        q.x+=vx*n.speed*dt;q.z+=vz*n.speed*dt;n.g.rotation.y=Math.atan2(vx,vz);amp=.5;n.phase+=dt*n.speed*3.4;}
      n.g.visible=near<70;q.y=height(q.x,q.z);animate(n.g,n.phase,amp,false,false,n.talk>0);});
  }
  return {list,update};
}

import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {bake} from './bake.js';
import {nodes,height} from './map.js';
const unit=new THREE.BoxGeometry(1,1,1),mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.25,metalness:.5,...o});
const glass=mat('#18283a',{metalness:.9}),tyre=mat('#15161a',{roughness:.9,metalness:0}),head=mat('#fff',{emissive:'#fff2c0'}),tail=mat('#f22',{emissive:'#f00'});
// width, body height, length, cabin height, cabin length, cabin z, colour, speed
const types=[[1.8,.55,4.2,.55,2.2,-.25,'#e8e8ea',10],[1.8,.55,4.2,.55,2.2,-.25,'#f2b705',11],[1.9,.4,4.4,.4,1.6,-.4,'#d8313a',15],[1.9,.7,4.6,.8,1.4,.5,'#2457a8',9],[2,.8,4.6,1,3.4,-.4,'#2a9d8f',8],[2.3,1,7,1.5,6.4,0,'#e76f51',7],[1.6,.5,3,.6,1.7,-.3,'#8e6bbf',9]];
export function makeTraffic(scene){
  const cars=Array.from({length:21},(_,i)=>{const [w,h,l,ch,cl,cz,color,max]=types[i%7],g=new THREE.Group(),paint=mat(color);
    const part=(m,x,y,z,a,b,c)=>{const p=new THREE.Mesh(unit,m);p.position.set(x,y,z);p.scale.set(a,b,c);g.add(p);};
    part(paint,0,.4+h/2,0,w,h,l);part(glass,0,.4+h+ch/2,cz,w*.92,ch,cl);part(paint,0,.45+h+ch,cz,w*.9,.12,cl*.85);
    for(const x of[-w/2,w/2]){for(const z of[-l*.32,l*.32])part(tyre,x,.36,z,.3,.7,.7);part(head,x*.7,.75,l/2+.02,.35,.16,.05);part(tail,x*.7,.75,-l/2-.02,.35,.14,.05);}
    if(i%7==1)part(head,0,.6+h+ch,cz,.7,.25,.3);
    scene.add(bake(g));return {g,max,a:-1,b:0,s:0,v:0};});
  const models=[['sedan',11],['taxi',11],['sedan-sports',15],['suv',10],['van',9],['truck',9],['hatchback-sports',13],['suv-luxury',11],['delivery',8],['police',13],['ambulance',11],['garbage-truck',7],['firetruck',8],['race',17]];
  const loader=new GLTFLoader(),load=(name,done)=>loader.load(`/assets/cars/${name}.glb`,f=>done(f.scene),undefined,e=>console.warn('model missing',name,e));
  models.forEach(([name,max],k)=>load(name,model=>cars.forEach((c,i)=>{if(i%models.length!==k)return;const m=model.clone();m.scale.setScalar(1.6);c.wheels=[];
    m.traverse(o=>{if(o.isMesh)o.castShadow=true;if(o.name.startsWith('wheel'))c.wheels.push(o);});c.g.clear();c.g.add(m);c.max=max;})));
  scene.userData.debris=[];for(const n of['debris-bumper','debris-door','debris-tire'])load(n,m=>{m.scale.setScalar(1.6);scene.userData.debris.push(m);});
  const park=()=>{const c=cars[0];c.own=true;c.g.position.set(-422,0,30);c.g.rotation.y=0;};park();scene.userData.park=park;
  const len=c=>Math.hypot(nodes[c.b].x-nodes[c.a].x,nodes[c.b].z-nodes[c.a].z);
  function spawn(c,P){const list=nodes.map((n,i)=>i).filter(i=>{const d=Math.hypot(nodes[i].x-P.x,nodes[i].z-P.z);return d>40&&d<220;});
    c.a=list[Math.random()*list.length|0]??0;c.b=nodes[c.a].n[0].to;c.s=Math.random()*len(c);c.bx=c.bz=0;}
  return {cars,update(dt,P,people){
    for(const c of cars){if(c.own||c.hp<=0)continue;const q=c.g.position;if(c.a<0||Math.hypot(q.x-P.x,q.z-P.z)>260)spawn(c,P);
      const h=c.g.rotation.y,ahead=o=>{const dx=o.x-q.x,dz=o.z-q.z,f=dx*Math.sin(h)+dz*Math.cos(h);return f>0&&f<9&&Math.abs(dx*Math.cos(h)-dz*Math.sin(h))<2;};
      const stop=ahead(P)||people.some(p=>p.g.visible&&ahead(p.g.position))||cars.some(o=>o!==c&&ahead(o.g.position));
      c.wait=stop?(c.wait||0)+dt:0;c.v+=((stop&&c.wait<4?0:stop?3:c.max)-c.v)*Math.min(1,dt*(stop?7:1.5));c.s+=c.v*dt;c.wheels?.forEach(w=>w.rotation.x+=c.v*dt/.5);
      if(c.s>len(c)){const n=nodes[c.b].n,opt=n.filter(e=>e.to!==c.a),next=(opt.length?opt:n)[Math.random()*(opt.length||n.length)|0].to;c.a=c.b;c.b=next;c.s=0;}
      const a=nodes[c.a],b=nodes[c.b],L=len(c),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,side=(a.n.find(e=>e.to===c.b)?.w||8)*.22;
      const x=a.x+ux*c.s-uz*side+(c.bx||0),z=a.z+uz*c.s+ux*side+(c.bz||0);q.set(x,height(x,z),z);
      const turn=Math.atan2(ux,uz)-h;c.g.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*6);}
  }};
}

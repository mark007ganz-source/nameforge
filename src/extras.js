import * as THREE from 'three';
import {makeTraffic} from './traffic.js';
const C=c=>new THREE.Color(c),unit=new THREE.BoxGeometry(1,1,1);
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.35,metalness:.5,...o});
function part(g,m,x,y,z,w,h,d){const p=new THREE.Mesh(unit,m);p.position.set(x,y,z);p.scale.set(w,h,d);g.add(p);return p;}

export function makeSky(scene,renderer){
  const u={top:{value:C(0)},low:{value:C(0)},sunDir:{value:new THREE.Vector3()},night:{value:0}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(450,32,16),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 top,low,sunDir;uniform float night;varying vec3 v;void main(){vec3 d=normalize(v);
      vec3 c=mix(low,top,pow(max(d.y,0.),.55));float s=max(dot(d,sunDir),0.);c+=vec3(1.,.7,.4)*(pow(s,600.)*6.+pow(s,8.)*.25)*(1.-night);
      float star=step(.998,fract(sin(dot(floor(d*220.),vec3(12.9,78.2,37.7)))*43758.5));c+=star*night*step(.1,d.y);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  scene.add(dome);
  // reflection source: the sky plus a ring of towers, re-baked as the time changes
  const envScene=new THREE.Scene(),ring=new THREE.MeshBasicMaterial();envScene.add(dome.clone());
  for(let i=0;i<24;i++){const a=i/24*6.283,h=30+(i*37%70);part(envScene,ring,Math.cos(a)*90,h/2-5,Math.sin(a)*90,14,h,14);}
  const pmrem=new THREE.PMREMGenerator(renderer);let target,baked=-9;
  return (h,wet,camera)=>{
    const a=(h-6)/12*Math.PI,e=Math.sin(a),day=THREE.MathUtils.clamp(e*2+.2,0,1),dusk=Math.max(0,1-Math.abs(e)*3);
    u.top.value.set('#050a1c').lerp(C('#3f7fd0'),day).lerp(C('#5a6472'),wet*day);
    u.low.value.set('#1b2444').lerp(C('#bcd9ee'),day).lerp(C('#ff9466'),dusk*.8).lerp(C('#8a929c'),wet*day);
    u.sunDir.value.set(Math.cos(a),e,.45).normalize();u.night.value=1-day;
    dome.position.copy(camera.position);scene.fog.color.copy(u.low.value);
    if(Math.abs(h-baked)>1.5){baked=h;ring.color.set('#1a2030').lerp(C('#8899aa'),day);target?.dispose();target=pmrem.fromScene(envScene,.02,.1,1000);scene.environment=target.texture;}
    return {day,e,a};
  };
}

export function makeLife(scene,world){
  const n=900,pos=new Float32Array(n*6),geo=new THREE.BufferGeometry(),drops=Array.from({length:n},()=>[Math.random()*60-30,Math.random()*25,Math.random()*60-30]);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const rain=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:'#b8d4ff',transparent:true,opacity:.45}));rain.frustumCulled=false;scene.add(rain);
  const traffic=makeTraffic(scene);scene.userData.cars=traffic.cars;
  return (dt,P,people,wet)=>{traffic.update(dt,P,people);rain.visible=wet>.05;world.M.road.roughness=.7-wet*.55;world.M.road.metalness=.05+wet*.4;
    if(rain.visible){drops.forEach((d,i)=>{d[1]-=28*dt;if(d[1]<0)d[1]+=25;const y=P.y+d[1];pos.set([P.x+d[0],y,P.z+d[2],P.x+d[0],y+.7,P.z+d[2]],i*6);});geo.attributes.position.needsUpdate=true;}
    return Math.min(999,...traffic.cars.map(c=>c.g.position.distanceTo(P)));};
}

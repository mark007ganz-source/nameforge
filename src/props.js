import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
// instanced Kenney models: queue them while building the world, then load once
export function makeProps(scene){
  const lists=new Map(),cache=new Map(),ships=[],loader=new GLTFLoader(),o=new THREE.Object3D();
  const get=path=>{if(!cache.has(path))cache.set(path,loader.loadAsync(`/assets/${path}.glb`));return cache.get(path);};
  return {
    put(path,x,y,z,s,ry=0,box){const k=path+','+Math.floor(x/220)+','+Math.floor(z/220);if(!lists.has(k))lists.set(k,{list:[],box});
      o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.setScalar(s);o.updateMatrix();lists.get(k).list.push(o.matrix.clone());},
    ship(path,s,radius,angle,speed){get(path).then(g=>{const m=g.scene.clone();m.scale.setScalar(s);scene.add(m);ships.push({m,radius,angle,speed});},()=>{});},
    load(){for(const [key,{list,box}] of lists){const path=key.split(',')[0],m=new THREE.Matrix4();
      const show=(geo,mat,local)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((x,i)=>im.setMatrixAt(i,m.multiplyMatrices(x,local)));
        im.computeBoundingSphere();im.receiveShadow=true;im.castShadow=!/bush|flower|container/.test(path);scene.add(im);};
      get(path).then(g=>{g.scene.updateMatrixWorld(true);g.scene.traverse(c=>{if(c.isMesh)show(c.geometry,c.material,c.matrixWorld);});},
        e=>{console.warn('model missing',path,e);if(box)show(new THREE.BoxGeometry(...box).translate(0,box[1]/2,0),new THREE.MeshStandardMaterial({color:'#8d97a3'}),new THREE.Matrix4());});}},
    update(dt){for(const s of ships){s.angle+=s.speed*dt/s.radius;s.m.position.set(Math.cos(s.angle)*s.radius,-2.3,60+Math.sin(s.angle)*s.radius);s.m.rotation.y=-s.angle+(s.speed<0?Math.PI:0);}}
  };
}

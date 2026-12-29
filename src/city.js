import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import sizes from './city-sizes.js';
export function makeCity(scene,boxes,rnd){
  const lots=new Map(),mats=[],tall=sizes.filter(s=>s[0].startsWith('sky')),low=sizes.filter(s=>!s[0].startsWith('sky'));
  return {
    // reserves the collision box now; the model appears when its file has loaded
    place(x,z,w,d,ry,small){ry+=Math.PI; // Kenney shop fronts face -z
      const list=!small&&rnd()<.28?tall:low,m=list[rnd()*list.length|0],[name,mx,my,mz,cx,cz]=m;
      const s=Math.min(list===tall?17:15,w/Math.max(mx,mz),d/Math.max(mx,mz)),turned=Math.abs(Math.sin(ry))>.5,bw=(turned?mz:mx)*s,bd=(turned?mx:mz)*s;
      boxes.push({x0:x-bw/2,x1:x+bw/2,z0:z-bd/2,z1:z+bd/2,y0:0,y1:my*s});
      const o=new THREE.Object3D();o.position.set(x-(cx*Math.cos(ry)+cz*Math.sin(ry))*s,0,z-(cz*Math.cos(ry)-cx*Math.sin(ry))*s);o.rotation.y=ry;o.scale.setScalar(s);o.updateMatrix();
      const key=name+','+Math.floor(x/220)+','+Math.floor(z/220);if(!lots.has(key))lots.set(key,{m,list:[]});lots.get(key).list.push(o.matrix.clone());},
    load(){
      const loader=new GLTFLoader(),cache=new Map();
      const show=(geo,mat,list)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((x,i)=>im.setMatrixAt(i,x));im.computeBoundingSphere();im.castShadow=im.receiveShadow=true;scene.add(im);};
      for(const [key,{m,list}] of lots){const name=key.split(',')[0];
        if(!cache.has(name))cache.set(name,loader.loadAsync(`/assets/city/building-${name}.glb`).then(g=>{let mesh;g.scene.traverse(o=>{if(o.isMesh)mesh=o;});
          mesh.material.emissive.set('#fff');mesh.material.emissiveMap=mesh.material.map;mesh.material.emissiveIntensity=0;mats.push(mesh.material);return mesh;}));
        // plain block if the model file is missing, so there are no invisible walls
        cache.get(name).then(mesh=>show(mesh.geometry,mesh.material,list),e=>{console.warn('model missing',name,e);show(new THREE.BoxGeometry(m[1],m[2],m[3]).translate(m[4],m[2]/2,m[5]),new THREE.MeshStandardMaterial({color:'#9aa5b5'}),list);});}
    },
    setNight(n){for(const m of mats)m.emissiveIntensity=n*.18;}
  };
}

import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const painted=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65});
// merge the meshes inside each joint into as few draw calls as possible
export function bake(root,vertex){
  const groups=[];root.traverse(o=>{if(!o.isMesh)groups.push(o);});
  for(const g of groups){const sets=new Map();
    for(const m of g.children.filter(c=>c.isMesh)){m.updateMatrix();const geo=m.geometry.clone().applyMatrix4(m.matrix),k=vertex?painted:m.material;
      if(vertex){const n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)m.material.color.toArray(a,i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));}
      if(!sets.has(k))sets.set(k,{list:[],shadow:m.castShadow});sets.get(k).list.push(geo);g.remove(m);}
    for(const [material,s] of sets){const mesh=new THREE.Mesh(mergeGeometries(s.list),material);mesh.castShadow=s.shadow;g.add(mesh);}}
  return root;
}

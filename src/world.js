import * as THREE from 'three';
import {createProceduralTextures} from './textures.js';
import {makeProps} from './props.js';
import {IND,ARM,ROADS} from './kit-sizes.js';
import {makeCity} from './city.js';
import {islands,nodes,edges,height,inside,land,island,district,HILL,segDist,PARK,nodeAt} from './map.js';
export function buildWorld(scene){
  let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[rnd()*a.length|0];
  const T=createProceduralTextures(4),boxes=[],spots=[],buckets=new Map(),o=new THREE.Object3D();
  const std=(color,roughness=.8,metalness=0,x={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...x});
  const rep=(t,x,y)=>{const n=t.clone();n.repeat.set(x,y);n.needsUpdate=true;return n;};
  const M={road:std('#fff',.7,.05,{map:rep(T.asphalt.map,2,2)}),walk:std('#fff',.85,0,{map:rep(T.sidewalk,3,3)}),paint:std('#e8e6da'),sand:std('#e3cf98'),grass:std('#5d8a4a'),stone:std('#cfc8b8'),
    pave:std('#a8a49c',.9),metal:std('#59636f',.4,.7),wood:std('#7a4e2f'),leaf:std('#2f7a45'),sakura:std('#f2a7bf'),lamp:std('#fff0c0',.5,0,{emissive:'#ffd58a'}),
    red:std('#b8392f'),teal:std('#23877f'),blue:std('#2d5f9e'),yellow:std('#d9a42c'),white:std('#eeeae0'),tile:std('#3c5a52',.5),glassy:std('#3f7f9f',.08,.85),gold:std('#d9a441',.2,.8)};
  const facade=(k,set,ry,r,m)=>M[k]=[std('#fff',r,m,{map:rep(set.map,1,ry),emissive:'#fff',emissiveMap:rep(set.emissiveMap,1,ry),emissiveIntensity:0}),M.metal];
  T.glassTowers.forEach((s,i)=>facade('g'+i,s,1/16,.25,.5));T.apartments.forEach((s,i)=>facade('a'+i,s,.25,.85,0));T.shophouses.forEach((s,i)=>facade('s'+i,s,1,.8,0));
  T.neonVertical.forEach((t,i)=>M['v'+i]=std('#fff',.5,0,{map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.4}));
  const two=new THREE.BoxGeometry(1,1,1),ix=[...two.index.array];two.setIndex([...ix.slice(0,12),...ix.slice(24),...ix.slice(12,24)]);two.clearGroups();two.addGroup(0,24,0);two.addGroup(24,12,1);
  const G={box:two,cyl:new THREE.CylinderGeometry(.5,.5,1,16),pyr:new THREE.ConeGeometry(.707,1,4).rotateY(.785),cone:new THREE.ConeGeometry(.5,1,8),gable:new THREE.CylinderGeometry(.58,.58,1,3).rotateX(-1.5708),dome:new THREE.SphereGeometry(.5,16,8,0,6.3,0,1.6)};
  function add(g,m,x,y,z,w,h,d,solid,ry=0){
    const k=g+','+m+','+Math.floor(x/220)+','+Math.floor(z/220);if(!buckets.has(k))buckets.set(k,[]);
    o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.set(w,h,d);o.updateMatrix();buckets.get(k).push(o.matrix.clone());
    if(solid)boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:y-h/2,y1:y+h/2});
  }
  const floors=(m,x,z,w,d,n,y=0)=>{for(let f=0;f<n;f++)add('box',m,x,y+2+f*4,z,w,4,d,true);return y+n*4;};
  const city=makeCity(scene,boxes,rnd);
  const props=makeProps(scene),solid=(x,z,hw,hd,h,y=0)=>boxes.push({x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,y0:y,y1:y+h});
  const tree=(x,z,m='leaf')=>{const y=height(x,z);if(m!='leaf'){add('cyl','wood',x,y+1.5,z,.6,3,.6);add('dome',m,x,y+4.5,z,4,4,4);return;}
    const palm=z>470;props.put('nature/'+pick(palm?['tree_palm','tree_palmDetailedTall']:['tree_default','tree_oak','tree_pineRoundA']),x,y-.1,z,palm?5:3.6+rnd(),rnd()*6);
    if(rnd()<.6)props.put('nature/'+pick(['plant_bush','plant_bushLarge','flower_redA','flower_yellowA']),x+2,y,z+1.5,3.5,rnd()*6);};
  // every district has its own set of building models
  const kits={
    old:[(x,z,w,d)=>{const y=floors('s'+(rnd()*3|0),x,z,w,d,1+rnd()*2|0);add('gable',pick(['tile','red','wood']),x,y+w*.17,z,w*1.1,w*.6,d*1.05);},
      (x,z,w,d)=>{for(let k=0;k<3;k++){const s=1-k*.24;add('box','red',x,2+k*5,z,w*s*.8,4,d*s*.8,true);add('pyr','tile',x,4.6+k*5,z,w*s*1.25,2,d*s*1.25);}},
      (x,z,w,d)=>{add('box',pick(['teal','yellow','blue']),x,3,z,w*.7,.3,d*.7);for(const s of[-.3,.3])add('box','wood',x+w*s,1.5,z,.25,3,.25,true);add('box','wood',x,.7,z,w*.6,1.4,2,true);},
      (x,z,w,d)=>{floors('a'+(rnd()*4|0),x,z,w,d,2+rnd()*3|0);add('box','v'+(rnd()*5|0),x+w*.4,7,z+d/2+.3,1.3,4.5,.4);}],
    harbor:[(x,z,w,d,ry=0)=>{
      if(rnd()<.65){const n='building-'+'abcdefgh'[rnd()*8|0],[mx,my,mz]=IND[n],s=Math.min(14,w/Math.max(mx,mz),d/Math.max(mx,mz));
        const turned=Math.abs(Math.sin(ry))>.5;props.put('ind/'+n,x,0,z,s,ry+Math.PI,[mx,my,mz]);solid(x,z,(turned?mz:mx)*s/2,(turned?mx:mz)*s/2,my*s);}
      else if(rnd()<.6){const s=12,[mx,my,mz]=IND['shipping-container-a'];
        for(let i=-1;i<=1;i++){const px=x+i*(mx*s+.8),n=1+rnd()*3|0;for(let k=0;k<n;k++)props.put('ind/shipping-container-'+pick(['a','b','c']),px,k*my*s,z,s,0,[mx,my,mz]);solid(px,z,mx*s/2,mz*s/2,n*my*s);}}
      else{const n=pick(['chimney-large','detail-tank-large','water-tower']),[mx,my,mz]=IND[n],s=Math.min(20,w/mx);props.put('ind/'+n,x,0,z,s,0,[mx,my,mz]);solid(x,z,mx*s/2,mz*s/2,my*s);}}],
    resort:[(x,z,w,d)=>{const y=floors('a1',x,z,w*.7,d*.6,1+rnd()*2|0);add('pyr',pick(['red','teal','blue']),x,y+2.5,z,w*.85,5,d*.75);tree(x+w*.42,z+d*.4);},
      (x,z,w,d,ry=0)=>city.place(x,z,16,16,ry,true),
      (x,z,w,d)=>{add('box','glassy',x,.15,z,w*.7,.2,d*.5);for(let i=0;i<4;i++){const px=x+(i%2?.4:-.4)*w,pz=z+(i<2?.4:-.4)*d;add('cyl','wood',px,4,pz,.5,8,.5,true);add('dome','leaf',px,8,pz,6,2,6);add('cone','yellow',x+i*3-5,2.5,z+d*.35,2.8,.8,2.8);}}]};
  for(const s of islands){
    const shape=new THREE.Shape(s.poly.map(([x,z])=>new THREE.Vector2(x,-z)));
    const top=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),std({city:'#7f9470',east:'#8a8f86',resort:'#e3cf98'}[s.type],.95));
    top.position.y=-.16;top.receiveShadow=true;scene.add(top);
    s.poly.forEach(([x,z],i)=>{const [a,b]=s.poly[(i+1)%s.poly.length];add('box',s.type=='resort'?'sand':'stone',(x+a)/2,-2.1,(z+b)/2,Math.hypot(a-x,b-z),3.8,4,false,-Math.atan2(b-z,a-x));});
    for(const x0 of s.xs)for(const z0 of s.zs){
      if(![[0,0],[70,0],[0,70],[70,70]].every(([a,b])=>nodeAt(x0+a,z0+b)))continue;
      const cx=x0+35,cz=z0+35,name=district(cx,cz)[0];
      add('box','pave',cx,-.04,cz,56,.32,56);
      // eight lots around the block, each facing its street, with a green courtyard
      for(let a=0;a<3;a++)for(let b=0;b<3;b++){const x=cx+(a-1)*18.4,z=cz+(b-1)*18.4,ry=!b?Math.PI:b==2?0:a?Math.PI/2:-Math.PI/2;
        if(a==1&&b==1){tree(x-4,z-3);tree(x+4,z+4);continue;}
        if(name=='Old Town')pick(kits.old)(x,z,15,15);
        else if(name=='Harbor')pick(kits.harbor)(x,z,17,17,ry);
        else if(name=='Suburbs')kits.resort[0](x,z,15,15);
        else if(name=='Beach Isle')pick(kits.resort)(x,z,15,15,ry);
        else{city.place(x,z,18,18,ry);if(name=='Neon Quarter')add('box','v'+(rnd()*5|0),x+Math.sin(ry)*9.3,7,z+Math.cos(ry)*9.3,2,6,.4,false,ry);}
      }
      for(const k of[-20,0,20])props.put('nature/plant_bushLarge',cx+k,.1,cz+27,3);
    }
  }
  // central park
  add('box','grass',PARK.x,-.04,PARK.z,126,.32,126);add('box','pave',PARK.x,0,PARK.z,126,.28,7);add('box','pave',PARK.x,0,PARK.z,7,.28,126);
  add('cyl','stone',PARK.x,.6,PARK.z,18,1.2,18,true);add('cyl','glassy',PARK.x,1.15,PARK.z,16,.2,16);add('cyl','stone',PARK.x,2.5,PARK.z,2,4,2);add('dome','glassy',PARK.x,4.5,PARK.z,6,3,6);
  for(let i=0;i<130;i++){const dx=rnd()*118-59,dz=rnd()*118-59;if(Math.abs(dx)<8||Math.abs(dz)<8||Math.hypot(dx,dz)<15)continue;
    if(i%3)tree(PARK.x+dx,PARK.z+dz,i%11==1?'sakura':'leaf');else props.put('nature/'+pick(['flower_redA','flower_yellowA','plant_bush']),PARK.x+dx,.12,PARK.z+dz,5);}
  for(let k=-48;k<=48;k+=16){if(Math.abs(k)<14)continue;for(const [x,z,w,d] of [[k,5,3,.9],[5,k,.9,3]]){add('box','wood',PARK.x+x,.6,PARK.z+z,w,.25,d,true);add('box','wood',PARK.x+x+(w<1?.5:0),1.2,PARK.z+z+(d<1?.5:0),w<1?.15:w,.7,d<1?.15:d);}}
  // road tiles: pick the piece and turn that matches each junction
  const turn=([x,z])=>[z,-x],key=l=>l.map(v=>v.join()).sort().join(';');
  for(const q of nodes){const want=key(q.n.map(e=>[Math.sign(nodes[e.to].x-q.x),Math.sign(nodes[e.to].z-q.z)]));
    for(const [name,{open}] of Object.entries(ROADS)){let o=open,k=0;while(k<4&&key(o)!==want){o=o.map(turn);k++;}if(k<4){props.put('roads/'+name,q.x,-.14,q.z,14,k*Math.PI/2);break;}}
    if(q.n.length==4){props.put('roads/traffic-light',q.x+6.2,0,q.z+6.2,10,Math.PI);solid(q.x+6.2,q.z+6.2,.25,.25,5);}}
  for(const e of edges){const a=nodes[e.a],b=nodes[e.b],n=Math.hypot(b.x-a.x,b.z-a.z)/14,ux=(b.x-a.x)/n/14,uz=(b.z-a.z)/n/14,ry=ux?0:Math.PI/2;
    for(let i=1;i<n;i++){const x=a.x+ux*14*i,z=a.z+uz*14*i,rx=Math.abs(uz),rz=Math.abs(ux);
      props.put('roads/road-straight',x,-.14,z,14,ry);
      if(e.bridge&&!island(x,z)){for(const k of[-1,1]){add('box','red',x+rx*k*7.2,.7,z+rz*k*7.2,ux?14:.4,1.4,ux?.4:14);if(i%5==0){add('box','red',x+rx*k*7.6,8,z+rz*k*7.6,1,18,1);add('box','lamp',x+rx*k*7.6,17,z+rz*k*7.6,1.2,1,1.2);}}
        if(i%3==0)props.put('roads/bridge-pillar-wide',x,-4.4,z,8,ux?Math.PI/2:0);}
      else if(i==2){const px=x+rx*6.4,pz=z+rz*6.4;props.put('roads/light-curved',px,0,pz,11,Math.atan2(-rx*ARM,-rz*ARM));add('box','lamp',px-rx*2.1,6.5,pz-rz*2.1,.5,.15,.5);solid(px,pz,.25,.25,6);}
    }}
  // boats on open water
  for(let k=0,done=0;k<900&&done<34;k++){const x=rnd()*2000-1000,z=rnd()*1700-800;if([[0,0],[35,0],[-35,0],[0,35],[0,-35]].some(([a,b])=>land(x+a,z+b)))continue;done++;
    const [n,s]=pick([['boat-speed-a',2.5],['boat-speed-e',2.5],['boat-sail-a',3],['boat-tug-a',3],['boat-fishing-small',3],['boat-house-a',3],['buoy',2]]);props.put('boat/'+n,x,-2.4,z,s,rnd()*6);}
  props.ship('boat/ship-cargo-a',5,1150,0,9);props.ship('boat/ship-ocean-liner-small',5,1250,2.2,-7);props.ship('boat/ship-large',5,1100,4.2,8);
  // mountain
  const geo=new THREE.PlaneGeometry(HILL.r*2,HILL.r*2,96,96).rotateX(-Math.PI/2),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i)+HILL.x,p.getZ(i)+HILL.z)-.45);geo.computeVertexNormals();
  const hill=new THREE.Mesh(geo,std('#4f7d3e',.95));hill.position.set(HILL.x,0,HILL.z);hill.receiveShadow=true;scene.add(hill);
  for(let i=0;i<60;i++){const x=HILL.x+(rnd()-.5)*340,z=HILL.z+(rnd()-.5)*340;if(land(x,z)&&edges.every(e=>segDist(x,z,nodes[e.a],nodes[e.b])>e.w/2+5))props.put('nature/rock_largeA',x,height(x,z)-.4,z,3+rnd()*4,rnd()*6);}
  for(let i=0;i<500;i++){const x=HILL.x+(rnd()-.5)*440,z=HILL.z+(rnd()-.5)*440;if(land(x,z)&&edges.every(e=>segDist(x,z,nodes[e.a],nodes[e.b])>e.w/2+4))tree(x,z,rnd()<.15?'sakura':'leaf');}
  // landmarks
  const H=height(HILL.x+14,HILL.z);for(const s of[-4,4])add('cyl','red',HILL.x+14,H+4,HILL.z+s,.8,9,.8,true);add('box','red',HILL.x+14,H+8.5,HILL.z,1,1,12);add('box','gold',HILL.x+14,H+10,HILL.z,1.4,.8,14);
  add('cyl','white',-185,20,640,9,40,9,true);add('cyl','red',-185,30,640,9.4,6,9.4);add('dome','lamp',-185,40,640,9,9,9);
  for(const [x,z,en,th] of [[HILL.x,HILL.z,'Summit shrine','ศาลเจ้ายอดเขา'],[-185,640,'Harbor lighthouse','ประภาคารท่าเรือ'],[-350,-280,'Old Town market','ตลาดเมืองเก่า'],[-350,9,'Nova Square','จัตุรัสโนวา']])spots.push({x,z,label:[th,en]});
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),std('#1b6f8c',.08,.75,{normalMap:ripples(),normalScale:new THREE.Vector2(.7,.7)}));sea.position.y=-2.2;scene.add(sea);
  for(const [k,list] of buckets){const [g,m]=k.split(','),im=new THREE.InstancedMesh(G[g],g!='box'&&Array.isArray(M[m])?M[m][0]:M[m],list.length);
    list.forEach((mx,i)=>im.setMatrixAt(i,mx));im.computeBoundingSphere();im.receiveShadow=true;im.castShadow=!['road','walk','paint','grass'].includes(m);scene.add(im);}
  city.load();props.load();
  return {boxes,spots,M,water(dt){props.update(dt);sea.material.normalMap.offset.x+=dt*.02;sea.material.normalMap.offset.y+=dt*.05;},
    setNight(n){city.setNight(n);for(const [k,v] of Object.entries(M)){if(Array.isArray(v))v[0].emissiveIntensity=n*1.1;else if(/^v\d/.test(k))v.emissiveIntensity=.35+n;}M.lamp.emissiveIntensity=n*3;}};
}
function ripples(){
  const n=128,data=new Uint8Array(n*n*4),h=(u,v)=>Math.sin((u*3+v)*6.283)+.6*Math.sin((v*5-u*2)*6.283)+.4*Math.sin((u*7+v*9)*6.283);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n,x=h(u+.01,v)-h(u,v),y=h(u,v+.01)-h(u,v),l=Math.hypot(x,y,.7);data.set([128-x/l*127,128-y/l*127,128+90/l,255],(j*n+i)*4);}
  const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(120,120);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}

import * as THREE from 'three';
import {human,animate} from './people.js';
import {nodes,height,HILL} from './map.js';
export function makeQuests({scene,P,say,t,sfx,pay,driving}){
  let q=null,hp=100,secret=false;const foes=[];
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(3,3,50,16,1,true),new THREE.MeshBasicMaterial({color:'#ffd166',transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));scene.add(beam);
  const cat=new THREE.Group(),fur=new THREE.MeshStandardMaterial({color:'#e08a3c'});
  for(const [x,y,z,w,h,d] of [[0,.3,0,.25,.25,.55],[0,.52,.33,.24,.22,.22],[-.08,.68,.33,.06,.1,.05],[.08,.68,.33,.06,.1,.05],[0,.55,-.33,.06,.45,.06]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),fur);m.position.set(x,y,z);cat.add(m);}
  cat.visible=false;scene.add(cat);
  const spot=(min,max)=>{const l=nodes.filter(n=>{const d=Math.hypot(n.x-P.x,n.z-P.z);return d>min&&d<max;});const n=l[Math.random()*l.length|0]||nodes[0];return {x:n.x,z:n.z};};
  function clear(){for(const f of foes)scene.remove(f.g);foes.length=0;cat.visible=false;q=null;}
  const win=money=>{pay(money);sfx.chime();say(t(`ภารกิจสำเร็จ +$${money}`,`Quest done +$${money}`));clear();};
  const fail=text=>{say(text);clear();hp=100;};
  const kinds={
    race(){q={points:[],time:120,text:['แข่งรถ: ขับผ่านจุดตรวจ','Race: drive through the checkpoints']};let from={x:P.x,z:P.z};for(let i=0;i<5;i++){const l=nodes.filter(n=>{const d=Math.hypot(n.x-from.x,n.z-from.z);return d>70&&d<180;});from=l[Math.random()*l.length|0]||from;q.points.push({x:from.x,z:from.z});}},
    gang(){const c=spot(60,160);q={points:[c],text:['ปราบแก๊งอันธพาล (ใช้อาวุธ)','Take down the street gang (use a weapon)']};
      for(let i=0;i<5;i++){const g=human('#8b1e1e','#111');g.position.set(c.x+i*1.6-3,0,c.z+(i%2)*2);scene.add(g);foes.push({g,hp:3,phase:i,cool:1});}},
    cat(){const c=spot(50,150);cat.position.set(c.x+5,height(c.x+5,c.z+5),c.z+5);cat.visible=true;q={points:[{x:c.x+20,z:c.z-15}],cat:true,text:['หาแมวส้มแถววงกลมบนแผนที่','Find the orange cat near the marker']};},
    delivery(){q={points:[spot(200,600)],pay:700,text:['ส่งพัสดุให้ถึงจุดหมาย','Deliver the parcel']};}};
  return {foes,clear,
    offer(){if(q)return t('ทำงานที่รับไว้ให้เสร็จก่อนนะ','Finish your current job first');const k=Object.keys(kinds)[Math.random()*4|0];kinds[k]();return t('ช่วยหน่อยได้ไหม? ','Can you help? ')+t(...q.text);},
    target:()=>q?.points[0]||null,
    hurt(f){if(--f.hp<=0){scene.remove(f.g);foes.splice(foes.indexOf(f),1);if(!foes.length)win(1500);}},
    status:()=>(hp<100?`❤ ${Math.ceil(hp)}  `:'')+(q?t(...q.text)+(q.time?` ${Math.ceil(q.time)}s (${q.points.length})`:''):t('คุยกับผู้คนเพื่อรับงาน','Talk to people for jobs')),
    update(dt){
      const g=q?.points[0];beam.visible=!!g;if(g)beam.position.set(g.x,height(g.x,g.z)+25,g.z);
      hp=Math.min(100,hp+dt*(foes.some(f=>f.g.position.distanceTo(P)<20)?0:8));
      for(const f of foes){const p=f.g.position,dx=P.x-p.x,dz=P.z-p.z,d=Math.hypot(dx,dz);f.g.rotation.y=Math.atan2(dx,dz);
        if(d<35&&d>1.5&&dt){p.x+=dx/d*2.6*dt;p.z+=dz/d*2.6*dt;f.phase+=dt*9;}p.y=height(p.x,p.z);animate(f.g,f.phase,d<35&&d>1.5?.5:0,false,false,d<=1.8);
        if(d<1.8&&!driving()&&(f.cool-=dt)<0){f.cool=1.2;hp-=9;sfx.thud(300,.8);}}
      if(hp<=0)return fail(t('คุณหมดแรง ภารกิจล้มเหลว','You were knocked out'));
      if(!secret&&Math.hypot(P.x-HILL.x,P.z-HILL.z)<7){secret=true;pay(2000);sfx.chime();say(t('เควสลับ: พบพรแห่งยอดเขา +$2000','Secret: summit blessing +$2000'));}
      if(!q||!dt)return;
      if(q.time&&(q.time-=dt)<=0)return fail(t('หมดเวลา','Time is up'));
      if(q.cat){if(cat.position.distanceTo(P)<3)win(900);}
      else if(g&&!foes.length&&Math.hypot(P.x-g.x,P.z-g.z)<8&&(!q.time||driving())){q.points.shift();sfx.tone(900,.2,.2);if(!q.points.length)win(q.time?2000:q.pay);}
    }};
}

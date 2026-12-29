import {PARK,HILL,islands,nodes,edges,route} from './map.js';
export function makeNav({P,hero,spots,goal,onOpen}){
  let mark=null,view={x:0,z:0,k:.8},moved=0;const pts=new Map();
  const box=document.createElement('div');box.id='bigmap';box.hidden=true;box.innerHTML='<canvas></canvas><div><button>+</button><button>−</button><button>✕ 📍</button><button>✕</button></div>';document.body.append(box);
  const cv=box.querySelector('canvas'),target=()=>mark||goal();
  function draw(canvas,cx,cz,k){
    const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;g.setTransform(1,0,0,1,0,0);g.fillStyle='#14213d';g.fillRect(0,0,W,H);
    g.translate(W/2,H/2);g.scale(k,k);g.translate(-cx,-cz);
    for(const s of islands){g.fillStyle=s.type=='hill'?'#3d6b45':s.type=='resort'?'#9c8a5a':'#3a4666';g.beginPath();s.poly.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](x,z));g.fill();}
    g.fillStyle='#3d7a4c';g.fillRect(PARK.x-63,PARK.z-63,126,126);g.beginPath();g.arc(HILL.x,HILL.z,HILL.r*.8,0,7);g.fill();
    g.strokeStyle='#aab3c8';for(const e of edges){g.lineWidth=e.w*.7;g.beginPath();g.moveTo(nodes[e.a].x,nodes[e.a].z);g.lineTo(nodes[e.b].x,nodes[e.b].z);g.stroke();}
    g.fillStyle='#ffd166';for(const s of spots)g.fillRect(s.x-3,s.z-3,6,6);
    const t=target();if(t){g.strokeStyle='#b45cff';g.lineWidth=Math.max(7,4/k);g.lineJoin=g.lineCap='round';g.beginPath();route(P,t).forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.z));g.stroke();
      g.fillStyle='#e0a8ff';g.beginPath();g.arc(t.x,t.z,7/Math.min(1,k),0,7);g.fill();}
    g.translate(P.x,P.z);g.rotate(Math.PI-hero.rotation.y);g.scale(1/k,1/k);g.fillStyle='#ff5a7a';g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(-7,8);g.fill();
  }
  const redraw=()=>draw(cv,view.x,view.z,view.k),zoom=f=>{view.k=Math.max(.2,Math.min(5,view.k*f));redraw();};
  const open=()=>{onOpen();box.hidden=false;cv.width=innerWidth;cv.height=innerHeight;view={x:P.x,z:P.z,k:.5};redraw();},close=()=>{box.hidden=true;pts.clear();};
  [()=>zoom(1.4),()=>zoom(1/1.4),()=>{mark=null;redraw();},close].forEach((f,i)=>box.querySelectorAll('button')[i].onclick=f);
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!pts.size)moved=0;pts.set(e.pointerId,[e.clientX,e.clientY]);};
  cv.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1],other=[...pts].find(([id])=>id!==e.pointerId)?.[1];moved+=Math.abs(dx)+Math.abs(dy);
    if(other){moved=99;zoom(Math.hypot(e.clientX-other[0],e.clientY-other[1])/(Math.hypot(o[0]-other[0],o[1]-other[1])||1));}else{view.x-=dx/view.k;view.z-=dy/view.k;redraw();}pts.set(e.pointerId,[e.clientX,e.clientY]);};
  cv.onpointerup=e=>{if(pts.delete(e.pointerId)&&!pts.size&&moved<10){mark={x:view.x+(e.clientX-innerWidth/2)/view.k,z:view.z+(e.clientY-innerHeight/2)/view.k};redraw();}};
  cv.onpointercancel=e=>pts.delete(e.pointerId);
  return {open,close,isOpen:()=>!box.hidden,mini(canvas){if(mark&&Math.hypot(mark.x-P.x,mark.z-P.z)<8)mark=null;draw(canvas,P.x,P.z,.55);}};
}

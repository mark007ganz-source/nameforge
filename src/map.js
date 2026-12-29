// pure map data: islands, road graph, terrain
const poly=s=>s.split(' ').map(p=>p.split(',').map(Number));
export const T=14; // road tile size: every road coordinate is a multiple of it
const span=(a,b)=>Array.from({length:(b-a)/70+1},(_,i)=>a+i*70);
export const islands=[
 {type:'city',poly:poly('-560,-400 -150,-400 -80,-300 -80,320 -180,400 -580,400 -680,290 -680,-260'),xs:span(-630,-140),zs:span(-350,350)},
 {type:'east',poly:poly('200,-400 620,-430 760,-300 770,340 660,410 220,400 140,300 140,-300'),xs:span(210,700),zs:span(-350,350)},
 {type:'resort',poly:poly('-190,530 90,510 140,620 100,750 -150,740 -220,640'),xs:span(-140,70),zs:span(560,700)}];
export const PARK={x:-350,z:0,r:70};
export const inPark=(x,z)=>Math.abs(x-PARK.x)<PARK.r&&Math.abs(z-PARK.z)<PARK.r;
export const HILL={x:560,z:-270,r:150,h:55};
export const height=(x,z)=>{const d=Math.hypot(x-HILL.x,z-HILL.z)/HILL.r;return d<1?HILL.h*Math.min(1,(1-d)*1.25)**1.3:0;};
export const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[e,f]=p[j];if((b>z)!=(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c;}return c;};
export const nodes=[],edges=[];
const node=(x,z)=>nodes.push({x,z,n:[]})-1;
const link=(a,b,w,bridge)=>{edges.push({a,b,w,bridge});nodes[a].n.push({to:b,w});nodes[b].n.push({to:a,w});};
export const nearest=(x,z)=>{let best=0,d=1e9;nodes.forEach((n,i)=>{const q=(n.x-x)**2+(n.z-z)**2;if(q<d){d=q;best=i;}});return best;};
const ids=new Map();
const at=(x,z)=>{const k=x+','+z;if(!ids.has(k))ids.set(k,node(x,z));return ids.get(k);};
export const nodeAt=(x,z)=>ids.has(x+','+z);
for(const s of islands){const ok=(x,z)=>inside(x,z,s.poly)&&!inPark(x,z)&&!height(x,z);
  for(const x of s.xs)for(const z of s.zs){if(!ok(x,z))continue;
    if(ok(x,z+70)&&ok(x,z+35))link(at(x,z),at(x,z+70),10);if(ok(x+70,z)&&ok(x+35,z))link(at(x,z),at(x+70,z),10);}}
for(const [a,b] of [[[-140,-140],[210,-140]],[[-140,140],[210,140]],[[-140,350],[-140,560]],[[210,350],[210,630]],[[210,630],[70,630]]])link(at(...a),at(...b),10,true);
export const segDist=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
const bridges=edges.filter(e=>e.bridge);
export const island=(x,z)=>islands.find(s=>inside(x,z,s.poly));
export const land=(x,z)=>!!island(x,z)||bridges.some(e=>segDist(x,z,nodes[e.a],nodes[e.b])<e.w/2+1);
export function district(x,z){
  const i=island(x,z);if(!i)return ['Bridge','สะพาน'];
  if(i.type=='resort')return ['Beach Isle','เกาะหาด'];
  if(i.type=='city')return inPark(x,z)?['Central Park','สวนกลางเมือง']:z<-210?['Old Town','เมืองเก่า']:z>210?['Neon Quarter','ย่านนีออน']:['Downtown','ใจกลางเมือง'];
  return Math.hypot(x-HILL.x,z-HILL.z)<HILL.r?['Nova Mountain','เขาโนวา']:z>140&&x>=490?['Harbor','ท่าเรือ']:['Suburbs','ชานเมือง'];
}
export function route(a,b){
  const s=nearest(a.x,a.z),e=nearest(b.x,b.z),d=nodes.map(()=>1e9),prev=[],open=new Set([s]);d[s]=0;
  while(open.size){let u;for(const i of open)if(u===undefined||d[i]<d[u])u=i;open.delete(u);if(u===e)break;
    for(const {to} of nodes[u].n){const v=d[u]+Math.hypot(nodes[to].x-nodes[u].x,nodes[to].z-nodes[u].z);if(v<d[to]){d[to]=v;prev[to]=u;open.add(to);}}}
  const path=[b];for(let u=e;u!==undefined;u=prev[u])path.unshift(nodes[u]);path.unshift(a);return path;
}

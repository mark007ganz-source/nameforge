const $=s=>document.querySelector(s);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
let timer;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('nf_'+k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem('nf_'+k,JSON.stringify(v))}catch(e){}};
const pref=get('lang','auto'),lang=pref==='auto'?((navigator.language||'').startsWith('th')?'th':'en'):pref;
const T=s=>lang==='en'?EN[s]??s:s;
function theme(){const t=get('theme','auto');document.documentElement.dataset.theme=t==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t}
theme();document.documentElement.lang=lang;
if(lang==='en'){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const k=n.nodeValue.trim();if(EN[k])n.nodeValue=EN[k]}
 document.querySelectorAll('[placeholder],[aria-label]').forEach(e=>['placeholder','aria-label'].forEach(a=>{const v=e.getAttribute(a);if(EN[v])e.setAttribute(a,EN[v])}));document.title=$('h1').textContent+' | NAMEFORGE'}
document.querySelectorAll('#nav a').forEach(a=>a.getAttribute('href')===location.pathname&&a.setAttribute('aria-current','page'));
function toast(m){const t=$('#toast');t.textContent=T(m);t.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('on'),2000)}
function fallback(text){const a=el('textarea');a.value=text;a.readOnly=true;a.style.position='fixed';a.style.opacity=0;document.body.append(a);const old=document.activeElement;a.select();a.setSelectionRange(0,text.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();old&&old.focus();return ok}
async function copy(text,btn){
 let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch(e){ok=fallback(text)}
 toast(ok?'คัดลอกแล้ว':'คัดลอกไม่สำเร็จ กรุณากดค้างที่ข้อความเพื่อคัดลอกเอง');
 if(ok&&text.trim()&&!/[\n\u3164\u2800\u200B]/.test(text)){put('recent',[text,...get('recent',[]).filter(x=>x!==text)].slice(0,6));recent()}
 if(ok&&btn){btn.classList.add('done');setTimeout(()=>btn.classList.remove('done'),1200)}
}
function recent(){const box=$('#recent');if(!box)return;const l=get('recent',[]);box.replaceChildren(...(l.length?[el('small',T('ล่าสุด'))]:[]),...l.map(x=>{const b=el('button',x);b.onclick=()=>copy(x,b);return b}))}
if($('#lang'))['lang','theme'].forEach(k=>{const s=$('#'+k);s.value=get(k,'auto');s.onchange=()=>{put(k,s.value);location.reload()}});
if($('#wipe'))$('#wipe').onclick=()=>{put('recent',[]);put('fav',[]);toast('ลบแล้ว')};
function chips(box,names,start,fn){names.forEach(n=>{const b=el('button',T(n));b.setAttribute('aria-pressed',n===start);b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(n)};box.append(b)})}

const UP='ABCDEFGHIJKLMNOPQRSTUVWXYZ',LO=UP.toLowerCase(),NUM='0123456789';
const range=(start,n)=>Array.from({length:n},(_,i)=>String.fromCodePoint(start+i));
const table=(from,to)=>{const m={};[...from].forEach((c,i)=>{if(to[i])m[c]=to[i]});return t=>Array.from(t,c=>m[c]??c).join('')};
const HOLES={'𝑕':'ℎ','𝒝':'ℬ','𝒠':'ℰ','𝒡':'ℱ','𝒣':'ℋ','𝒤':'ℐ','𝒧':'ℒ','𝒨':'ℳ','𝒭':'ℛ','𝒺':'ℯ','𝒼':'ℊ','𝓄':'ℴ','𝔆':'ℭ','𝔋':'ℌ','𝔌':'ℑ','𝔕':'ℜ','𝔝':'ℨ','𝔺':'ℂ','𝔿':'ℍ','𝕅':'ℕ','𝕇':'ℙ','𝕈':'ℚ','𝕉':'ℝ','𝕑':'ℤ'};
function alpha(u,l,d){const to=[...range(u,26),...(l?range(l,26):range(u,26))].map(c=>HOLES[c]||c);let from=UP+LO;if(d){from+=NUM;to.push(...range(d,10))}return table(from,to)}
const comb=m=>t=>t.replace(/[A-Za-z0-9]/g,c=>c+m);
const styles=[];
const add=(name,tags,fn)=>styles.push({name,tags,fn});
[['Bold','Bold Gaming',0x1D400,0x1D41A,0x1D7CE],['Italic','Minimal',0x1D434,0x1D44E],['Bold Italic','Bold',0x1D468,0x1D482],['Script','Cute',0x1D49C,0x1D4B6],['Bold Script','Bold Cute',0x1D4D0,0x1D4EA],['Gothic','Gothic Gaming',0x1D504,0x1D51E],['Bold Gothic','Gothic Bold Gaming',0x1D56C,0x1D586],['Double Struck','Gaming',0x1D538,0x1D552,0x1D7D8],['Sans','Minimal',0x1D5A0,0x1D5BA,0x1D7E2],['Sans Bold','Bold Gaming',0x1D5D4,0x1D5EE,0x1D7EC],['Sans Italic','Minimal',0x1D608,0x1D622],['Sans Bold Italic','Bold Gaming',0x1D63C,0x1D656],['Monospace','Minimal Gaming',0x1D670,0x1D68A,0x1D7F6],['Fullwidth','Gaming',0xFF21,0xFF41,0xFF10],['Squared','Symbols',0x1F130],['Dark Squared','Symbols Bold',0x1F170],['Dark Circled','Symbols Bold',0x1F150],['Parenthesized','Symbols',0x1F110,0x249C]].forEach(([n,t,u,l,d])=>add(n,t,alpha(u,l,d)));
add('Circled','Cute Symbols',table(UP+LO+NUM,[...range(0x24B6,52),'⓪',...range(0x2460,9)]));
add('Small Caps','Minimal Gaming',table(LO+UP,[...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'.repeat(2)]));
add('Superscript','Minimal',table(LO+UP+NUM,[...'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ'.repeat(2)+'⁰¹²³⁴⁵⁶⁷⁸⁹']));
add('Subscript','Minimal',table(LO+NUM,[...'ₐbcdₑfgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓyz₀₁₂₃₄₅₆₇₈₉']));
const flip=table(LO+UP+NUM,[...'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz'.repeat(2)+'0ƖᄅƐㄣϛ9ㄥ86']);
add('Upside Down','Symbols',t=>t.replace(/[^\u0E00-\u0E7F]+/g,r=>Array.from(flip(r)).reverse().join('')));
[['Strikethrough','\u0336'],['Underline','\u0332'],['Double Underline','\u0333'],['Slash','\u0338'],['Dotted','\u0307']].forEach(([n,m])=>add(n,'Minimal',comb(m)));
add('Spaced','Minimal',t=>Array.from(new Intl.Segmenter().segment(t),s=>s.segment).join(' '));
const deco=(tags,list)=>list.split(',').forEach(p=>{const [a,b]=p.split('|');add((a+' NAME '+b).trim(),tags,t=>a+(a?' ':'')+t+(b?' ':'')+b)});
deco('Decorative Gaming','꧁|꧂,『|』,【|】,乂|乂,亗|亗,★|★,♛|♛,༒|༒,メ|メ,ツ|ツ,彡|彡,꧁༒|༒꧂');
deco('Cute Decorative','♡|♡,✿|✿,୨୧|୨୧,☆|☆,˚|˚,𐙚|,|ᵕ̈');
deco('Symbols Gaming','|ツ,|亗,|々,|〆,|×,|么,|乛');

if($('#results')){
 const input=$('#name'),list=$('#results');let cat=$('#filters').dataset.start,shown=[];
 const fav=list.dataset.deco?list.dataset.deco.split(','):[];
 const rank=s=>fav.some(f=>s.name.includes(f))?0:1;
 styles.sort((a,b)=>rank(a)-rank(b));let limit=16;
 function render(){
  const chars=Array.from(input.value);if(chars.length>30)input.value=chars.slice(0,30).join('');
  const name=input.value.trim(),q=$('#search').value.trim().toLowerCase();
    shown=styles.filter(s=>(cat==='All'||s.tags.includes(cat))&&(s.name+' '+s.tags+(s.name.includes('★')?' ดาว':'')+(s.name.includes('♡')?' หัวใจ':'')+(s.name.includes('♛')?' มงกุฎ':'')).toLowerCase().includes(q));
  const pins=get('fav',[]);shown.sort((a,b)=>pins.includes(b.name)-pins.includes(a.name));
  $('#more').hidden=shown.length<=limit;
  list.replaceChildren(...shown.slice(0,limit).map(s=>{const li=el('li'),b=el('button',null,'pick'),f=el('button',pins.includes(s.name)?'★':'☆','fav');b.append(el('strong',s.fn(name||'NameForge')),el('small',s.name.replace('NAME','').trim()||s.name));b.onclick=()=>input.value.trim()?copy(s.fn(input.value.trim()),b):(toast('กรุณากรอกชื่อก่อน'),input.focus());f.setAttribute('aria-label',T('รายการโปรด')+' '+s.name);f.onclick=()=>{put('fav',pins.includes(s.name)?pins.filter(x=>x!==s.name):[...pins,s.name]);render()};li.append(b,f);return li}));
  if(!shown.length)list.append(el('li',T('ไม่พบสไตล์ ลองคำค้นอื่นหรือเลือก All')));
 }
 chips($('#filters'),['All','Gaming','Bold','Gothic','Decorative','Cute','Minimal','Symbols'],cat,n=>{cat=n;limit=16;render()});recent();
 $('#more').onclick=()=>{limit+=16;render()};
 $('#random').onclick=()=>{const p=a=>a[Math.random()*a.length|0];input.value=p(['Shadow','Night','Frost','Nova','Storm','Silent','Lunar','Crimson'])+p(['Fox','Wolf','Blade','Ace','Raven','Byte','King','Cat']);render()};
 $('#share').onclick=()=>navigator.share?navigator.share({title:'NAMEFORGE',url:location.origin}).catch(()=>{}):copy(location.origin);
 input.oninput=e=>{if(!e.isComposing)render()};input.addEventListener('compositionend',render);$('#search').oninput=render;
 $('#clear').onclick=()=>{input.value='';render();input.focus()};
 $('#all').onclick=e=>{const n=input.value.trim();if(!n)return toast('กรุณากรอกชื่อก่อน');if(!shown.length)return toast('ไม่มีรายการให้คัดลอก');copy(shown.map(s=>s.fn(n)).join('\n'),e.target)};
 render();
}
if($('#inv')){
 [['Short','\u200B',1,'U+200B Zero Width Space ไม่มีความกว้าง'],['Medium','\u2800',1,'U+2800 Braille Blank ช่องว่างหนึ่งช่อง'],['Long','\u3164',3,'U+3164 Hangul Filler 3 ตัว ช่องว่างกว้าง']].forEach(([n,c,k,d])=>{
  const row=el('div',null,'row'),info=el('span'),acts=el('span'),b=el('button',T('คัดลอก')),t=el('button',T('ทดลอง')),text=c.repeat(k);
  info.append(el('b',n),el('small',T(d)));b.onclick=()=>copy(text,b);b.setAttribute('aria-label','Copy '+n);
  t.onclick=()=>{$('#preview').value='['+text+']';$('#pinfo').textContent=n+': '+k+' อักขระ'};
  acts.append(t,b);row.append(info,acts);$('#inv').append(row)});
}
if($('#grid')){
 const data={'Stars ดาว':'★☆✦✧✩✪✫✬✭✮✯✰⋆✶✷✸','Hearts หัวใจ':'♡♥❤❥❣❦❧ღ','Crowns มงกุฎ':'♔♕♚♛👑','Wings ปีก':'꧁ ꧂ ༺ ༻ ʚ ɞ 𓆩 𓆪 εїз','Japanese ญี่ปุ่น':'ツ シ ッ メ ノ 々 〆 の 气 水 火','Gaming เกม':'亗 乂 么 乛 ༒ ☠ ⚔ ☯ ☢ ☣ ︻╦╤─','Arrows ลูกศร':'→←↑↓➤➳➵➼⇆↠↞➺','Decorative ตกแต่ง':'『 』 【 】 《 》 ⟨ ⟩ ༄ ࿐ ✠ ❖ ※','Cute น่ารัก':'✿ ❀ ♪ ♫ ☁ ☾ ୨୧ 𐙚 ˚ ᰔ','Clan แคลน':'╰‿╯ 〖 〗 ꜱǫ ᵀᴴ 丨 彡 ☬ ⛧ ✞'};
 let cat='All';const picked=[];
 const update=()=>{$('#scopy').hidden=!$('#multi').checked;$('#scopy').textContent=T('คัดลอกที่เลือก')+' ('+picked.length+')'};
 function render(){
  const q=$('#ssearch').value.trim().toLowerCase(),out=[];
  for(const [k,v] of Object.entries(data)){if(cat!=='All'&&!k.startsWith(cat))continue;
   const items=v.includes(' ')?v.split(' '):Array.from(v);
   items.forEach(s=>{if(q&&!k.toLowerCase().includes(q)&&!s.includes(q))return;const b=el('button',s);b.setAttribute('aria-label',k+' '+s);if($('#multi').checked)b.setAttribute('aria-pressed',picked.includes(s));
    b.onclick=()=>{if(!$('#multi').checked)return copy(s);const i=picked.indexOf(s);i<0?picked.push(s):picked.splice(i,1);b.setAttribute('aria-pressed',i<0);update()};out.push(b)})}
  $('#grid').replaceChildren(...(out.length?out:[el('p',T('ไม่พบสัญลักษณ์'))]));
 }
 chips($('#scats'),['All',...Object.keys(data).map(k=>k.split(' ')[0])],'All',n=>{cat=n;render()});
 $('#ssearch').oninput=render;$('#multi').onchange=()=>{picked.length=0;update();render()};
 $('#scopy').onclick=e=>picked.length?copy(picked.join(''),e.target):toast('ยังไม่ได้เลือกสัญลักษณ์');
 render();
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});

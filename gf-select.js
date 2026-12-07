/* GrowFast dropdowns (shared by Projects, Tasks, Admin, Sales, Finances and Marketing).
   Every single-choice <select> opens this custom list instead of the browser's menu.
   With more than 10 options the field turns into a search box while the list is open.
   The real <select> stays the field: it shows the value, keeps .value, and fires the usual
   input/change events, so app code doesn't change. Add data-native to a <select> (or a parent)
   to keep the browser's own menu; add data-search to always show the search box.
   Same file in every app folder: keep the copies identical. */
(()=>{
if(window.__gfSelect)return;window.__gfSelect='1.0';
const SEARCH_FROM=11,ACC=['--work','--acc','--accent','--primary','--brand','--blue'];
const st=document.createElement('style');
st.textContent=`
select:not([multiple]):not([size]):not([data-native]){pointer-events:none}
[data-native] select{pointer-events:auto}
.gfs-pop{position:fixed;z-index:2147483000;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;border-radius:14px;padding:6px;
 background:var(--gfs-bg);color:var(--gfs-fg);box-shadow:0 18px 44px -14px rgba(10,10,40,.38),0 0 0 1px var(--gfs-line);font:inherit;font-size:15px;line-height:1.3;
 animation:gfs-in .14s ease-out;-webkit-tap-highlight-color:transparent}
@keyframes gfs-in{from{opacity:0;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.gfs-pop{animation:none}}
.gfs-o{box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:40px;padding:8px 12px;border-radius:10px;cursor:pointer;user-select:none}
.gfs-o .gfs-t{flex:1;min-width:0;overflow-wrap:anywhere}
.gfs-o.on{background:color-mix(in srgb,var(--gfs-acc) 12%,transparent)}
.gfs-o[aria-selected=true]{font-weight:700;color:var(--gfs-acc)}
.gfs-o[aria-selected=true]::after{content:'✓';font-weight:800}
.gfs-o[aria-disabled=true]{opacity:.45;cursor:default}
.gfs-o mark{background:color-mix(in srgb,var(--gfs-acc) 22%,transparent);color:inherit;border-radius:3px;padding:0 1px}
.gfs-g{font-size:12px;font-weight:700;opacity:.6;padding:10px 12px 4px}
.gfs-none{padding:12px;opacity:.6;font-size:14px}
.gfs-in{position:fixed;z-index:2147483001;box-sizing:border-box;margin:0;outline:none;-webkit-appearance:none;appearance:none}
.gfs-in::placeholder{color:inherit;opacity:.55}
`;
(document.head||document.documentElement).appendChild(st);

const usable=s=>s&&s.tagName==='SELECT'&&!s.multiple&&!s.hasAttribute('size')&&!s.disabled&&!s.closest('[data-native]');
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
/* find the <select> under a point (selects ignore the pointer, so the hit lands on an ancestor) */
function hit(x,y){
  const el=document.elementFromPoint(x,y);if(!el)return null;
  if(el.tagName==='SELECT')return usable(el)?el:null;
  const c=el.querySelectorAll('select');
  for(let i=c.length-1;i>=0;i--){const s=c[i];if(!usable(s))continue;const r=s.getBoundingClientRect();
    if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return s}
  return null;
}
const solidBg=el=>{for(let n=el;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;
  if(c&&c!=='transparent'&&!/rgba\(.*,\s*0\)$/.test(c))return c}
  return matchMedia('(prefers-color-scheme: dark)').matches?'#1c1a3a':'#fff'};
function accent(){const cs=getComputedStyle(document.documentElement);for(const v of ACC)if(cs.getPropertyValue(v).trim())return`var(${v})`;return'#5B4BFF'}

let S=null,justClosed=null; /* the open dropdown; a press on its own field closes it */
function items(sel){const out=[];
  for(const n of sel.children){
    if(n.tagName==='OPTGROUP'){if(n.hidden)continue;out.push({g:n.label});for(const o of n.children)if(o.tagName==='OPTION'&&!o.hidden)out.push({o,dis:o.disabled||n.disabled})}
    else if(n.tagName==='OPTION'&&!n.hidden)out.push({o:n,dis:n.disabled})}
  return out}
const lab=o=>(o.label||o.textContent||'').trim();

function open(sel,how,typed){
  close(false);
  const r=sel.getBoundingClientRect();if(!r.width||!r.height)return;
  const all=items(sel),n=all.filter(x=>x.o).length;if(!n)return;
  const search=n>=SEARCH_FROM||sel.hasAttribute('data-search');
  const cs=getComputedStyle(sel),bg=solidBg(sel),pop=document.createElement('div');
  const id='gfs'+Math.random().toString(36).slice(2,8);
  pop.className='gfs-pop';pop.id=id;pop.setAttribute('role','listbox');
  const name=sel.getAttribute('aria-label')||(sel.labels&&sel.labels[0]&&sel.labels[0].textContent.trim())||'';
  if(name)pop.setAttribute('aria-label',name);
  pop.style.setProperty('--gfs-bg',bg);pop.style.setProperty('--gfs-fg',cs.color);pop.style.setProperty('--gfs-acc',accent());
  pop.style.setProperty('--gfs-line',`color-mix(in srgb,${cs.color} 14%,transparent)`);
  pop.style.fontFamily=cs.fontFamily;
  let inp=null;
  if(search){
    inp=document.createElement('input');inp.className='gfs-in';inp.type='text';inp.autocomplete='off';inp.spellcheck=false;
    inp.setAttribute('role','combobox');inp.setAttribute('aria-expanded','true');inp.setAttribute('aria-controls',id);inp.setAttribute('aria-autocomplete','list');
    if(name)inp.setAttribute('aria-label',name+' (type to search)');
    const so=sel.options[sel.selectedIndex];inp.placeholder=so&&so.value!==''?lab(so):'Search…';
    for(const k of['fontFamily','fontWeight','fontStyle','letterSpacing','paddingTop','paddingRight','paddingBottom','paddingLeft',
      'borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopStyle','borderRightStyle','borderBottomStyle','borderLeftStyle',
      'borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius','color','textAlign'])inp.style[k]=cs[k];
    inp.style.fontSize=Math.max(16,parseFloat(cs.fontSize)||16)+'px'; /* 16px+ stops phones zooming in */
    inp.style.background=bg;inp.style.borderColor='var(--gfs-acc)';
    inp.style.setProperty('--gfs-acc',accent());inp.style.boxShadow=`0 0 0 3px color-mix(in srgb,${accent()} 22%,transparent)`;
    inp.value=typed||'';
    document.body.appendChild(inp);
  }
  document.body.appendChild(pop);
  S={sel,pop,inp,all,list:[],act:-1,how,raf:0};
  draw();place();
  if(inp){inp.addEventListener('input',()=>{draw();place()});
    /* keep the search box's own typing away from the app's input/change listeners */
    for(const t of['input','change','keyup','keypress','beforeinput'])inp.addEventListener(t,e=>e.stopPropagation());
    inp.focus({preventScroll:true})}
  else if(typed)jump(typed);
  window.addEventListener('keydown',onKey,true);
  window.addEventListener('pointerdown',onOutside,true);
  window.addEventListener('scroll',onMove,true);window.addEventListener('resize',onMove);
  if(window.visualViewport)visualViewport.addEventListener('resize',onMove);
}
function draw(){
  const{sel,pop,inp,all}=S,q=inp?norm(inp.value.trim()):'';
  pop.textContent='';S.list=[];let lastG=null,gEl=null;
  for(const x of all){
    if(x.g!==undefined){lastG=x.g;gEl=null;continue}
    const t=lab(x.o);if(q&&!norm(t).includes(q))continue;
    if(lastG!==null&&!gEl){gEl=document.createElement('div');gEl.className='gfs-g';gEl.textContent=lastG;gEl.setAttribute('role','presentation');pop.appendChild(gEl)}
    const d=document.createElement('div');d.className='gfs-o';d.setAttribute('role','option');d.id=pop.id+'-'+S.list.length;
    const sp=document.createElement('span');sp.className='gfs-t';
    if(q){const i=norm(t).indexOf(q);sp.append(t.slice(0,i));const m=document.createElement('mark');m.textContent=t.slice(i,i+q.length);sp.append(m,t.slice(i+q.length))}
    else sp.textContent=t||' ';
    d.appendChild(sp);
    const on=x.o.index===sel.selectedIndex;d.setAttribute('aria-selected',on);if(x.dis)d.setAttribute('aria-disabled','true');
    const k=S.list.length;
    d.addEventListener('pointerenter',()=>setAct(k,false));
    d.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();pick(k)});
    pop.appendChild(d);S.list.push({x,d});
  }
  if(!S.list.length){const e=document.createElement('div');e.className='gfs-none';e.textContent='No matches';pop.appendChild(e)}
  let a=q?S.list.findIndex(i=>!i.x.dis):S.list.findIndex(i=>i.x.o.index===sel.selectedIndex);
  if(a<0)a=S.list.findIndex(i=>!i.x.dis);
  setAct(a,true);
}
function setAct(k,scroll){
  if(!S)return;if(S.list[S.act])S.list[S.act].d.classList.remove('on');S.act=k;
  const it=S.list[k];if(!it){if(S.inp)S.inp.removeAttribute('aria-activedescendant');return}
  it.d.classList.add('on');if(S.inp)S.inp.setAttribute('aria-activedescendant',it.d.id);
  if(scroll)it.d.scrollIntoView({block:'nearest'});
}
function move(dir){if(!S||!S.list.length)return;let k=S.act;for(let i=0;i<S.list.length;i++){k=(k+dir+S.list.length)%S.list.length;if(!S.list[k].x.dis)break}setAct(k,true)}
function jump(ch){const c=norm(ch);const st=S.act+1;for(let i=0;i<S.list.length;i++){const k=(st+i)%S.list.length,it=S.list[k];if(!it.x.dis&&norm(lab(it.x.o)).startsWith(c)){setAct(k,true);return}}}
function pick(k){
  const it=S&&S.list[k];if(!it||it.x.dis)return;const sel=S.sel,changed=sel.selectedIndex!==it.x.o.index;
  close(true);
  if(changed){sel.selectedIndex=it.x.o.index;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}
}
function place(){
  if(!S)return;const{sel,pop,inp}=S,r=sel.getBoundingClientRect(),vv=window.visualViewport;
  const vh=vv?vv.height+vv.offsetTop:innerHeight,vw=innerWidth;
  if(r.bottom<0||r.top>vh||!r.width){close(false);return}
  if(inp){inp.style.left=r.left+'px';inp.style.top=r.top+'px';inp.style.width=r.width+'px';inp.style.height=r.height+'px'}
  const w=Math.min(Math.max(r.width,220),vw-16);let left=Math.min(Math.max(8,r.left),vw-w-8);
  pop.style.width=w+'px';pop.style.left=left+'px';pop.style.maxHeight='none';
  const need=Math.min(pop.scrollHeight,340),below=vh-r.bottom-12,above=r.top-12;
  const down=below>=Math.min(need,200)||below>=above;
  const h=Math.max(120,Math.min(need,down?below:above));
  pop.style.maxHeight=h+'px';pop.style.top=(down?r.bottom+6:r.top-6-Math.min(h,pop.scrollHeight))+'px';
}
function onMove(e){if(!S)return;if(e&&e.type==='scroll'&&S.pop.contains(e.target))return;cancelAnimationFrame(S.raf);S.raf=requestAnimationFrame(place)}
function onOutside(e){if(!S)return;if(S.pop.contains(e.target)||e.target===S.inp)return;
  const s=S.sel,r=s.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){justClosed=s;setTimeout(()=>{justClosed=null},600);close(true);return}
  close(false)}
function onKey(e){
  if(!S)return;const k=e.key;
  if(k==='ArrowDown'){e.preventDefault();e.stopPropagation();move(1)}
  else if(k==='ArrowUp'){e.preventDefault();e.stopPropagation();move(-1)}
  else if(k==='Home'&&!S.inp){e.preventDefault();setAct(S.list.findIndex(i=>!i.x.dis),true)}
  else if(k==='End'&&!S.inp){e.preventDefault();for(let i=S.list.length-1;i>=0;i--)if(!S.list[i].x.dis){setAct(i,true);break}}
  else if(k==='PageDown'){e.preventDefault();for(let i=0;i<6;i++)move(1)}
  else if(k==='PageUp'){e.preventDefault();for(let i=0;i<6;i++)move(-1)}
  else if(k==='Enter'){e.preventDefault();e.stopPropagation();pick(S.act)}
  else if(k===' '&&!S.inp){e.preventDefault();e.stopPropagation();pick(S.act)}
  else if(k==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
  else if(k==='Tab'){const s=S.sel;close(false);if(document.activeElement===document.body)s.focus({preventScroll:true})}
  else if(!S.inp&&k.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();jump(k)}
}
function close(refocus){
  if(!S)return;const{sel,pop,inp,raf}=S;S=null;cancelAnimationFrame(raf);
  pop.remove();if(inp)inp.remove();
  window.removeEventListener('keydown',onKey,true);window.removeEventListener('pointerdown',onOutside,true);
  window.removeEventListener('scroll',onMove,true);window.removeEventListener('resize',onMove);
  if(window.visualViewport)visualViewport.removeEventListener('resize',onMove);
  if(refocus&&sel.isConnected)try{sel.focus({preventScroll:true})}catch(_){}
}

/* taps and clicks on a dropdown open the custom list, and don't reach cards or rows behind it */
let downOn=null;
const stopOnSelect=e=>{if(S&&(S.pop.contains(e.target)||e.target===S.inp))return;const s=hit(e.clientX,e.clientY);if(s){downOn=s;e.stopPropagation();if(e.type==='mousedown')e.preventDefault()}else downOn=null};
window.addEventListener('pointerdown',stopOnSelect,true);
window.addEventListener('mousedown',stopOnSelect,true);
window.addEventListener('click',e=>{
  if(S&&(S.pop.contains(e.target)||e.target===S.inp))return;
  const s=hit(e.clientX,e.clientY);if(!s)return;
  e.preventDefault();e.stopPropagation();
  if(justClosed===s){justClosed=null;return}
  if(S&&S.sel===s){close(true);return}
  open(s,'pointer');
},true);
/* the keyboard: Space, Enter, Alt+↓ or arrows open it; typing a letter jumps (or starts the search) */
window.addEventListener('keydown',e=>{
  if(S)return;const s=e.target;if(!usable(s))return;const k=e.key;
  if(k===' '||k==='Enter'||k==='ArrowDown'||k==='ArrowUp'||k==='F4'){e.preventDefault();e.stopPropagation();open(s,'key')}
  else if(k.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();open(s,'key',k)}
},true);
/* hand cursor over dropdowns (they ignore the pointer themselves) */
let hv=0,hvOn=false;
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||hv)return;hv=requestAnimationFrame(()=>{hv=0;const on=!!hit(e.clientX,e.clientY);
  if(on!==hvOn){hvOn=on;document.documentElement.style.cursor=on?'pointer':''}})},{passive:true});
window.gfSelect={open:s=>usable(s)&&open(s,'api'),close:()=>close(false)};
})();

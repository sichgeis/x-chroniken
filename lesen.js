'use strict';
const pages = Array.from(document.querySelectorAll('figure'));
const byId = id => document.getElementById(id);
const prev = byId('prev'), next = byId('next'), jump = byId('jump'), resume = byId('resume');
const key = 'x-chroniken.heft-'+document.body.dataset.book+'.page';
const menu = document.querySelector('details');
document.addEventListener('click',e=>{
  if (!menu.contains(e.target) || e.target.closest('a')) menu.open=false;
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.open){
    menu.open=false;
    menu.querySelector('summary').focus();
  }
});
let current = 0, last = 0, lastScene = 0;
try {
  last = Number(localStorage.getItem(key)) || 0;
  lastScene = Number(localStorage.getItem(key+'.scene')) || 0;
} catch {}
const fmt = n => String(n).padStart(2,'0');
function go(n, scene=0) {
  if (!pages[n]) return;
  resume.hidden = true;
  const item = scene && pages[n].querySelectorAll('.scene')[scene];
  (item || pages[n]).scrollIntoView({block:'start'});
  history.replaceState(null,'','#s'+(n+1));
  update();
}
if ((last>1 || (last===1 && lastScene>0)) && last<=pages.length && !location.hash) {
  resume.textContent = 'Weiterlesen auf Seite '+last+' →';
  resume.hidden = false;
  resume.onclick = () => go(last-1,lastScene);
}
pages.forEach((_,i) => {
  jump.add(new Option(fmt(i+1)+' / '+pages.length,i));
});
document.querySelectorAll('.sheet').forEach(sheet => {
  const img = sheet.querySelector('img');
  // Der angetippte Bildpunkt bleibt beim Vergrößern unter dem Finger.
  img.addEventListener('click', e => {
    if (window.visualViewport && visualViewport.scale>1.01) return;
    const before = img.getBoundingClientRect();
    const rx = (e.clientX-before.left)/before.width, ry = (e.clientY-before.top)/before.height;
    sheet.classList.toggle('big');
    const after = img.getBoundingClientRect();
    sheet.scrollLeft += after.left+rx*after.width-e.clientX;
    window.scrollBy(0,after.top+ry*after.height-e.clientY);
  });
});
let stored='';
function update(){
  const target = Math.min(innerHeight*.44,450);
  let page=0;
  for(let i=1;i<pages.length && pages[i].getBoundingClientRect().top<=target;i++) page=i;
  if (page!==current && /^#s[0-9]+$/.test(location.hash)) {
    history.replaceState(null,'','#s'+(page+1));
  }
  current=page;
  prev.disabled=page===0;
  next.disabled=page===pages.length-1;
  jump.selectedIndex=page;
  document.documentElement.style.setProperty('--read',100*(page+1)/pages.length+'%');
  if (page>0 || window.scrollY>100 || location.hash==='#s1'){
    const scenes=pages[page].querySelectorAll('.scene');
    let index=0;
    while(index+1<scenes.length && scenes[index+1].getBoundingClientRect().top<=target)index++;
    const token=page+'-'+index;
    if(stored!==token){
      stored=token;
      try{
        localStorage.setItem(key,String(page+1));
        localStorage.setItem(key+'.scene',String(index));
      }catch{}
    }
  }
}
prev.onclick=()=>go(current-1);
next.onclick=()=>go(current+1);
jump.onchange=()=>go(Number(jump.value));
document.addEventListener('keydown',e=>{
  if(menu.open || e.target===jump || e.altKey || e.ctrlKey || e.metaKey)return;
  if(e.key==='ArrowRight')go(current+1);
  if(e.key==='ArrowLeft')go(current-1);
});
// Umbrochene Sprechblasen auf ihre längste Zeile verengen. Ohne Skript bleiben sie nur etwas weiter.
let fitted=0;
function fit(){
  if(fitted===innerWidth)return;
  fitted=innerWidth;
  const lines=Array.from(document.querySelectorAll('.comic p:not(.sound)'));
  lines.forEach(p=>p.style.width='');
  const widths=lines.map(p=>{
    const range=document.createRange(), text=[];
    const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()){
      if(walk.currentNode.parentNode.className==='sr')continue;
      range.selectNodeContents(walk.currentNode);
      text.push(...Array.from(range.getClientRects()).filter(r=>r.width>1));
    }
    const inset=p.offsetWidth-p.clientWidth+parseFloat(getComputedStyle(p).paddingLeft)*2;
    return Math.ceil(Math.max(...text.map(r=>r.right))-Math.min(...text.map(r=>r.left))+inset)+1;
  });
  lines.forEach((p,i)=>{if(widths[i]<p.offsetWidth)p.style.width=widths[i]+'px'});
}
if(document.fonts)document.fonts.ready.then(()=>{fitted=0;fit();refresh()});
window.addEventListener('resize',fit);
let queued=false;
function refresh(){
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;update()});
}
window.addEventListener('scroll',refresh,{passive:true});
window.addEventListener('resize',refresh);
window.addEventListener('pageshow',refresh);
update();

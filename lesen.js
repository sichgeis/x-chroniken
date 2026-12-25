'use strict';
const pages = Array.from(document.querySelectorAll('figure'));
const byId = id => document.getElementById(id);
const prev = byId('prev'), next = byId('next'), jump = byId('jump'), resume = byId('resume');
const key = 'x-chroniken.heft-1.page';
let current = 0, last = 0;
try { last = Number(localStorage.getItem(key)) || 0; } catch {}
const fmt = n => String(n).padStart(2,'0');
function go(n) {
  if (!pages[n]) return;
  resume.hidden = true;
  pages[n].scrollIntoView({block:'start'});
  history.replaceState(null,'','#s'+(n+1));
  update();
}
if (last>1 && last<=pages.length && !location.hash) {
  resume.textContent = 'Weiterlesen auf Seite '+last+' →';
  resume.hidden = false;
  resume.onclick = () => go(last-1);
}
pages.forEach((fig,i) => {
  jump.add(new Option(fmt(i+1)+' / '+pages.length,i));
  const img = fig.querySelector('img'), sheet = img.parentNode;
  img.addEventListener('click', e => {
    if (window.visualViewport && visualViewport.scale>1.01) return;
    const rect = img.getBoundingClientRect();
    const rx = (e.clientX-rect.left)/rect.width, ry = (e.clientY-rect.top)/rect.height;
    sheet.classList.toggle('big');
    sheet.scrollLeft = rx*img.clientWidth-e.clientX+sheet.getBoundingClientRect().left;
    window.scrollBy(0,img.getBoundingClientRect().top+ry*img.clientHeight-e.clientY);
  });
});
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
    try{localStorage.setItem(key,String(page+1))}catch{}
  }
}
prev.onclick=()=>go(current-1);
next.onclick=()=>go(current+1);
jump.onchange=()=>go(Number(jump.value));
document.addEventListener('keydown',e=>{
  if(e.target===jump || e.altKey || e.ctrlKey || e.metaKey)return;
  if(e.key==='ArrowRight')go(current+1);
  if(e.key==='ArrowLeft')go(current-1);
});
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

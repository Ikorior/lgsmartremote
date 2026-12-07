'use strict';
(()=>{
const version=document.querySelector('meta[name="app-version"]').content;
let registration=null,busy=false,reloading=false,lastCheck=0;
const status=document.getElementById('update-status');
function report(message){if(status)status.textContent=message}
function reload(next){
 if(reloading)return;
 const key='lgremote.update.'+next,now=Date.now();
 try{if(now-Number(sessionStorage.getItem(key)||0)<15000){report('A frissítés még terjed a kiszolgálókon. Próbáld újra később.');return}sessionStorage.setItem(key,String(now))}catch{}
 reloading=true;const u=new URL('./',location.href);u.searchParams.set('v',next);u.searchParams.set('fresh',String(now));location.replace(u.href)
}
async function check(manual=false){
 if(busy||reloading||(!manual&&Date.now()-lastCheck<15000))return;
 busy=true;lastCheck=Date.now();if(manual)report('Frissítés keresése…');
 try{
  const u=new URL('./version.json',location.href);u.searchParams.set('_',Date.now());
  const response=await fetch(u,{cache:'no-store'});if(!response.ok)throw Error('version unavailable');
  const info=await response.json();if(typeof info.version!=='string'||!/^\d+\.\d+(?:\.\d+)?$/.test(info.version))throw Error('invalid version');
  if(registration)registration.update().catch(()=>{});
  if(info.version!==version){report('Új verzió elérhető: '+info.version);reload(info.version)}else if(manual)report('A legfrissebb közzétett verzió fut: v'+version);
 }catch{if(manual)report('A frissítés nem ellenőrizhető. Ellenőrizd az internetkapcsolatot.')}
 finally{busy=false}
}
if('serviceWorker' in navigator&&location.protocol==='https:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{registration=r;return r.update()}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>check(true));
}
document.getElementById('check-update')?.addEventListener('click',()=>check(true));
window.addEventListener('online',()=>check(true));
window.addEventListener('pageshow',()=>check());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
setInterval(()=>{if(!document.hidden)check()},60000);check();
})();
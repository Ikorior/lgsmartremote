'use strict';
(()=>{
const version=document.querySelector('meta[name="app-version"]').content;
let registration=null,inFlight=null,reloading=false,lastCheck=0;
const status=document.getElementById('update-status');
function report(message){if(status)status.textContent=message}
function newer(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}
function reload(next){
 if(reloading)return 'reloading';
 const key='lgremote.update.'+next,now=Date.now();
 try{if(now-Number(sessionStorage.getItem(key)||0)<15000){report('A frissítés még terjed a kiszolgálókon. Próbáld újra később.');return 'deferred'}sessionStorage.setItem(key,String(now))}catch{}
 reloading=true;const u=new URL('./',location.href);u.searchParams.set('v',next);u.searchParams.set('fresh',String(now));location.replace(u.href);return 'reloading'
}
async function fetchVersion(){
 const u=new URL('./version.json',location.href);u.searchParams.set('_',Date.now());
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
 const response=await fetch(u,{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('version unavailable');
 const info=await response.json();if(typeof info.version!=='string'||!/^\d+\.\d+(?:\.\d+)?$/.test(info.version))throw Error('invalid version');
 if(registration)registration.update().catch(()=>{});
 if(newer(info.version,version)){report('Új verzió elérhető: '+info.version);return reload(info.version)}
 if(newer(version,info.version)){report('A közzétett verzió ellenőrzése még nem egységes.');return 'deferred'}
 report('A legfrissebb közzétett verzió fut: v'+version);return 'current';
 }catch{report('A frissítés nem ellenőrizhető. Ellenőrizd az internetkapcsolatot.');return 'error'}
 finally{clearTimeout(timer)}
}
function check(manual=false){
 if(reloading)return Promise.resolve('reloading');
 if(inFlight)return inFlight;
 if(!manual&&Date.now()-lastCheck<15000)return Promise.resolve('skipped');
 lastCheck=Date.now();if(manual)report('Frissítés keresése…');
 inFlight=fetchVersion().finally(()=>{inFlight=null});return inFlight
}
window.remoteUpdates={check};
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
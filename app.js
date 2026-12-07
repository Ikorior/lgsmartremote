'use strict';
const $=s=>document.querySelector(s);
const paths={power:'<path d="M12 2v10M6.3 5.5a9 9 0 1 0 11.4 0"/>',wifi:'<path d="M2 8a16 16 0 0 1 20 0M5.5 12a10.5 10.5 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',tv:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',back:'<path d="M9 5l-6 6 6 6M3 11h12a5 5 0 0 1 5 5v3"/>',home:'<path d="M3 10l9-7 9 7v10h-6v-7H9v7H3z"/>',input:'<path d="M12 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7M3 12h12m-5-5 5 5-5 5"/>',up:'<path d="M5 15l7-7 7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',settings:'<path d="M10 3h4l.6 3 2 .9 2.6-1.6 2 3.4-2.2 2.3v2l2.2 2.3-2 3.4-2.6-1.6-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.6-2-3.4L5 13v-2L2.8 8.7l2-3.4 2.6 1.6 2-.9z"/><circle cx="12" cy="12" r="3"/>',usb:'<rect x="7" y="8" width="10" height="14" rx="3"/><path d="M9 8V2h6v6M11 4v1m2-1v1m-4 12h6"/>'};
function icon(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>'}
const meter=$('#meter'); for(let i=0;i<18;i++)meter.appendChild(document.createElement('i'));
for(const n of [1,2,3,4,5,6,7,8,9,'info',0,'settings']){const b=document.createElement('button');b.dataset.a=n;if(typeof n==='number')b.textContent=n;else{b.innerHTML=icon(n);b.setAttribute('aria-label',n==='info'?'Információ':'Beállítások')}$('#numbers').append(b)}
const aliases={volup:'plus',voldown:'minus',chup:'plus',chdown:'minus'};
document.querySelectorAll('button[data-a]').forEach(b=>{const n=aliases[b.dataset.a]||b.dataset.a;if(paths[n])b.innerHTML=icon(n)});
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
$('[data-a=youtube]').innerHTML='<svg viewBox="0 0 48 34" aria-hidden="true"><rect width="48" height="34" rx="10" fill="#ff0033"/><path d="M19 9v16l14-8z" fill="white"/></svg>';

let volumeData=null;
const panel=$('#settings'),ip=$('#tv-ip'),transport=$('#tv-transport'),detail=$('#connection-status'),checked=$('#last-check');
function showVolume(data){volumeData=data;const v=data?.volume;$('#vol').innerHTML=icon(data?.muted?'mute':'volume')+(typeof v==='number'?(data.muted?'NÉMA':v+'%'):'—');[...meter.children].forEach((el,i)=>el.classList.toggle('lit',typeof v==='number'&&!data.muted&&i<Math.round(v/100*18)));$('.mute').classList.toggle('active',Boolean(data?.muted))}
function renderState(s){
 const wifi=$('.wifi');wifi.classList.toggle('disconnected',s.state==='offline'||s.state==='retry');wifi.classList.toggle('connecting',['connecting','pairing','checking'].includes(s.state));wifi.setAttribute('aria-label',s.message);wifi.title=s.message;
 $('.shell').classList.toggle('offline',s.state!=='online');detail.textContent=s.message;detail.dataset.state=s.state;
 checked.textContent=s.lastReply?'Utolsó TV-válasz: '+new Date(s.lastReply).toLocaleTimeString('hu-HU'):'';
 $('#source').textContent=s.state==='online'?'LG webOS':s.state==='offline'?'LG SMART TV':s.state==='retry'?'ÚJRACSATLAKOZÁS':'KAPCSOLÓDÁS';
 $('#chlabel').textContent='';$('#channel').textContent=s.state==='online'?'ON':s.state==='offline'?'—':'…';$('#playstate').textContent='';
 if(s.state==='online')$('#connect-btn').textContent='Újracsatlakozás';else $('#connect-btn').textContent='Csatlakozás';
 for(const name of ['volup','voldown']){const b=$('[data-a='+name+']');b.disabled=s.state!=='online';b.title=s.state==='online'?(name==='volup'?'Hangerő +5':'Hangerő −5'):'Előbb csatlakozz a TV-hez.';}
}
const client=new LGConnection(renderState,showVolume,message=>{detail.textContent=message;panel.hidden=false});
if(client.config){ip.value=client.config.ip??'';transport.value=client.config.transport??'ws'}
$('[data-a=play]').innerHTML='<svg viewBox="0 0 36 30" aria-hidden="true"><path d="M5 6l12 9L5 24z" fill="currentColor" stroke="none"/><path d="M23 7v16m7-16v16" stroke="currentColor" stroke-width="3.5"/></svg>';
document.querySelectorAll('button[data-a]').forEach(b=>{if(!['wifi','settings'].includes(b.dataset.a)){b.disabled=true;b.title='A TV-parancsok a következő fejlesztési lépésben lesznek elérhetők.'}});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;if(['wifi','settings'].includes(b.dataset.a)){panel.hidden=!panel.hidden;if(!panel.hidden)$('#close-settings').focus({preventScroll:true})}else if(b.dataset.a==='volup'||b.dataset.a==='voldown'){client.adjustVolume(b.dataset.a==='volup'?1:-1)}});
$('#close-settings').addEventListener('click',()=>{panel.hidden=true;$('.wifi').focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;$('.wifi').focus({preventScroll:true})}});
$('#connection-form').addEventListener('submit',e=>{e.preventDefault();try{client.configure(ip.value.trim(),transport.value)}catch(err){detail.textContent=err.message;detail.dataset.state='offline'}});
$('#disconnect-btn').addEventListener('click',()=>client.stop());
$('#forget-btn').addEventListener('click',()=>{if(confirm('Törlöd a böngészőben mentett TV-párosítást?'))client.forget()});
window.addEventListener('online',()=>client.wake());
window.addEventListener('offline',()=>{if(client.active)client.fail('A hálózati kapcsolat megszakadt.')});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)client.wake()});
window.addEventListener('pageshow',()=>client.wake());
showVolume(null);client.emit('offline','Nincs TV-kapcsolat. Add meg a tévé IP-címét.');
let requestedReconnect=false;
try{const requested=Number(sessionStorage.getItem('lgremote.reconnect-on-reload')||0);requestedReconnect=requested>0&&Date.now()-requested<120000;sessionStorage.removeItem('lgremote.reconnect-on-reload')}catch{}
if(client.config&&(client.getKey()||requestedReconnect))client.resume();

const scanButton=$('#wifi-scan'),scanStatus=$('#scan-status'),scanResults=$('#scan-results'),scanHelp=$('#scan-help');
let scanning=false;
function localScanner(){return LGConnection.validIP(location.hostname)||location.hostname==='localhost'||location.hostname==='127.0.0.1'}
async function scanTVs(){
 if(scanning)return;
 scanResults.replaceChildren();scanStatus.removeAttribute('data-state');
 if(!localScanner()){
   scanStatus.textContent='A hálózati kereséshez indítsd el a helyi Smart Remote segédprogramot. A GitHubos oldal nem fér hozzá az SSDP kereséshez.';
   scanStatus.dataset.state='error';scanHelp.hidden=false;scanHelp.open=true;return;
 }
 scanning=true;scanButton.disabled=true;scanButton.setAttribute('aria-busy','true');scanStatus.textContent='LG tévék keresése a helyi hálózaton…';scanHelp.hidden=true;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);
 try{
  const response=await fetch('./api/discover',{method:'POST',headers:{'X-SmartRemote-Scan':'1'},cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('scan unavailable');
  const data=await response.json();if(!Array.isArray(data.devices))throw Error('invalid response');
  const devices=data.devices.filter(d=>typeof d.ip==='string'&&LGConnection.validIP(d.ip)&&typeof d.name==='string');
  if(!devices.length){scanStatus.textContent='Nem található válaszoló LG webOS TV. Kapcsold be a tévét, ellenőrizd a közös hálózatot, majd próbáld újra.';return}
  scanStatus.textContent=devices.length+' LG TV található. Válassz egyet!';scanStatus.dataset.state='ok';
  for(const device of devices){
   const b=document.createElement('button');b.type='button';b.className='tv-result';
   const info=document.createElement('span');info.className='tv-info';const name=document.createElement('strong');name.textContent=device.name;const address=document.createElement('small');address.textContent=device.ip;info.append(name,address);
   const action=document.createElement('span');action.className='tv-action';action.textContent='Csatlakozás ›';b.append(info,action);
   b.addEventListener('click',()=>{ip.value=device.ip;transport.value='ws';try{client.configure(device.ip,'ws');scanStatus.textContent=device.name+' – csatlakozás elindítva.'}catch(err){scanStatus.textContent=err.message;scanStatus.dataset.state='error'}});
   scanResults.append(b)
  }
 }catch{scanStatus.textContent='A helyi kereső nem elérhető. Ellenőrizd, hogy fut-e a segédprogram.';scanStatus.dataset.state='error';scanHelp.hidden=false}
 finally{clearTimeout(timer);scanning=false;scanButton.disabled=false;scanButton.removeAttribute('aria-busy')}
}
scanButton.addEventListener('click',scanTVs);
const refreshButton=$('#refresh-remote'),announcement=$('#refresh-announcement');
refreshButton.addEventListener('click',async()=>{
 if(refreshButton.disabled)return;
 refreshButton.disabled=true;refreshButton.classList.add('is-refreshing');refreshButton.removeAttribute('data-result');refreshButton.setAttribute('aria-busy','true');announcement.textContent='Verzió ellenőrzése és TV újracsatlakoztatása.';
 let result='error',reconnect=false;
 try{
  if(client.config&&typeof client.config.ip==='string'&&LGConnection.validIP(client.config.ip)&&['ws','wss'].includes(client.config.transport)){client.resume();reconnect=true;try{sessionStorage.setItem('lgremote.reconnect-on-reload',String(Date.now()))}catch{}}
  else{panel.hidden=false;detail.textContent='Válassz TV-t a WiFi Scan találatai közül.'}
  if(localScanner()||!reconnect){panel.hidden=false;void scanTVs()}
  result=await window.remoteUpdates.check(true);
  if(result!=='reloading')try{sessionStorage.removeItem('lgremote.reconnect-on-reload')}catch{}
  const summary=result==='current'?'A legfrissebb közzétett verzió fut.':result==='reloading'?'Új verzió betöltése.':result==='deferred'?'A frissítés még terjed a kiszolgálókon.':'A verzióellenőrzés sikertelen.';
  announcement.textContent=summary+(reconnect?' TV újracsatlakoztatása elindítva.':' TV-keresés megnyitva.');
  refreshButton.title=announcement.textContent;refreshButton.dataset.result=result==='current'||result==='reloading'?'ok':'error';
 }catch{announcement.textContent='A frissítés nem ellenőrizhető.';refreshButton.dataset.result='error'}
 finally{refreshButton.classList.remove('is-refreshing');refreshButton.removeAttribute('aria-busy');if(result!=='reloading')refreshButton.disabled=false}
});



'use strict';
class LGConnection {
  constructor(onState, onVolume, onVolumeError = ()=>{}) {
    this.onState=onState; this.onVolume=onVolume; this.onVolumeError=onVolumeError; this.volumeQueue=[]; this.volumeCommand=null;
    this.config=this.load('lgremote.config',null); this.socket=null; this.active=false;
    this.epoch=0; this.delay=2000; this.retry=null; this.deadline=null; this.heartbeat=null;
    this.pending=null; this.seq=0; this.state='offline'; this.lastReply=null; this.attempt=0; this.log=[]; this.endpoint=null;
  }
  load(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
  keyName(){return 'lgremote.key.'+this.config.ip}
  getKey(){return this.config?this.load(this.keyName(),null):null}
  static validIP(ip){const a=ip.split('.');if(a.length!==4||!a.every(x=>/^(0|[1-9][0-9]{0,2})$/.test(x)&&Number(x)<=255))return false;const [x,y]=a.map(Number);return x===10||(x===172&&y>=16&&y<=31)||(x===192&&y===168)||(x===169&&y===254)}
  emit(state,message){this.state=state;this.log.push(new Date().toLocaleTimeString('hu-HU')+' · '+message);if(this.log.length>30)this.log.shift();this.onState({state,message,lastReply:this.lastReply,config:this.config,log:[...this.log]})}
  clear(){clearTimeout(this.retry);clearTimeout(this.deadline);clearInterval(this.heartbeat);if(this.pending)clearTimeout(this.pending.timer);this.pending=null;if(this.volumeCommand)clearTimeout(this.volumeCommand.timer);this.volumeCommand=null;this.volumeQueue=[];this.retry=this.deadline=this.heartbeat=null}
  stop(message='Kapcsolat bontva.'){this.active=false;this.epoch++;this.clear();const s=this.socket;this.socket=null;if(s)try{s.close()}catch{}this.lastReply=null;this.onVolume(null);this.emit('offline',message)}
  configure(ip,transport){if(!LGConnection.validIP(ip)||!['auto','ws','wss'].includes(transport))throw Error('Érvényes helyi IPv4-cím szükséges (például 192.168.1.25).');this.log=[];this.stop();this.attempt=0;this.config={ip,transport};this.save('lgremote.config',this.config);this.delay=2000;this.active=true;this.connect()}
  resume(){if(!this.config||!LGConnection.validIP(this.config.ip)||!['auto','ws','wss'].includes(this.config.transport))return;this.log=[];this.stop();this.attempt=0;this.active=true;this.delay=2000;this.connect()}
  forget(){this.stop('A párosítás törölve.');if(this.config)try{localStorage.removeItem(this.keyName())}catch{}}
  fail(message,{manual=false,preopen=false}={}){if(!this.active)return;this.epoch++;this.clear();const s=this.socket;this.socket=null;if(s)try{s.close()}catch{}this.lastReply=null;this.onVolume(null);if(preopen&&this.config?.transport==='auto'&&this.attempt===0){this.emit('connecting',message+' A 3000-es port ellenőrzése következik.');this.attempt=1;this.connect();return}if(preopen&&this.config?.transport==='auto')message='Egyik WebSocket port sem nyitható meg. '+message+' A HTTPS oldal blokkolhatja a ws:// kapcsolatot; a wss:// porton tanúsítványhiba is lehetséges.';this.attempt=0;if(manual||!this.getKey()){this.active=false;this.emit('offline',message);return}const wait=this.delay;this.delay=Math.min(30000,wait*2);this.emit('retry',message+' Újrapróbálkozás '+Math.round(wait/1000)+' mp múlva.');this.retry=setTimeout(()=>this.connect(),wait)}
  connect(){if(!this.active||!this.config)return;this.clear();const epoch=++this.epoch;const mode=this.config.transport==='auto'?(this.attempt===0?'wss':'ws'):this.config.transport;const secure=mode==='wss';const url=mode+'://'+this.config.ip+':'+(secure?3001:3000);this.endpoint=url;this.emit('connecting','Kapcsolódás: '+url);let s,opened=false;
    try{s=new WebSocket(url)}catch(err){this.fail(mode+' kapcsolat nem indítható: '+(err?.name||'WebSocket-hiba')+'.',{preopen:true});return}this.socket=s;const current=()=>this.active&&epoch===this.epoch&&s===this.socket;
    this.deadline=setTimeout(()=>{if(current())this.fail(mode+' kapcsolat: időtúllépés a socket megnyitása előtt.',{preopen:true})},9000);
    s.onopen=()=>{if(!current())return;opened=true;clearTimeout(this.deadline);this.emit('pairing','WebSocket megnyílt: '+url);const key=this.getKey();this.emit('pairing',key?'Mentett párosítás ellenőrzése…':'Fogadd el a párosítást a tévé képernyőjén.');const payload={forcePairing:false,pairingType:'PROMPT',manifest:{manifestVersion:1,appVersion:'1.0',permissions:['READ_POWER_STATE','CONTROL_AUDIO','READ_CURRENT_CHANNEL','READ_RUNNING_APPS','CONTROL_POWER','CONTROL_INPUT_TV','CONTROL_INPUT_MEDIA_PLAYBACK','CONTROL_MOUSE_AND_KEYBOARD','LAUNCH','READ_INSTALLED_APPS','READ_INPUT_DEVICE_LIST']}};if(key)payload['client-key']=key;
      try{s.send(JSON.stringify({type:'register',id:'registration',payload}))}catch{this.fail('A párosítási kérés nem küldhető el.');return}
      this.deadline=setTimeout(()=>{if(current())this.fail('A párosítás időtúllépés miatt megszakadt. Próbáld újra.',{manual:true})},60000);
    };
    s.onmessage=e=>{if(!current())return;let m;try{m=JSON.parse(e.data)}catch{return}if(!m||typeof m!=='object')return;
      if(m.type==='registered'){if(this.state!=='pairing')return;clearTimeout(this.deadline);const key=m.payload?.['client-key'];if(typeof key==='string'&&key)this.save(this.keyName(),key);this.emit('checking','Párosítva; a TV válaszának ellenőrzése…');this.probe();this.heartbeat=setInterval(()=>this.probe(),5000);return}
      if(m.type==='error'&&this.state==='pairing'){this.fail('A TV elutasította a párosítást. '+(typeof m.error==='string'?m.error.slice(0,160)+' ':'')+'Szükség esetén töröld a mentett párosítást és próbáld újra.',{manual:true});return}
      if(this.volumeCommand&&m.id===this.volumeCommand.id){
        clearTimeout(this.volumeCommand.timer);this.volumeCommand=null;
        if(m.type!=='response'||m.payload?.returnValue!==true){this.volumeQueue=[];this.onVolumeError('A TV elutasította a hangerő módosítását.');this.probe();return}
        this.probe();return
      }
      if(this.pending&&m.id===this.pending.id){clearTimeout(this.pending.timer);this.pending=null;
        if(m.type!=='response'||m.payload?.returnValue===false){this.fail('A TV nem engedélyezte az állapotlekérdezést. Próbáld újrapárosítani.',{manual:true});return}
        const p=m.payload??{};const v=p.volumeStatus?.volume??p.volume;if(typeof v!=='number'||!Number.isFinite(v)){this.fail('A TV válasza nem tartalmaz ellenőrizhető hangerőadatot.',{manual:true});return}
        this.lastReply=Date.now();this.delay=2000;this.onVolume({volume:Math.max(0,Math.min(100,v)),muted:Boolean(p.volumeStatus?.muteStatus??p.muted??p.mute)});this.emit('online','A TV válaszol; kapcsolat aktív.');this.flushVolume(v);
      }
    };
    s.onerror=()=>{if(current())this.fail(opened?'WebSocket-hiba a megnyitott kapcsolaton.':mode+' WebSocket-hiba a megnyitás előtt; a böngésző nem közöl részletes okot.',{preopen:!opened})};
    s.onclose=e=>{if(current())this.fail((opened?'A TV-kapcsolat megszakadt.':'A WebSocket nem nyílt meg.')+' Zárókód: '+e.code+'.',{preopen:!opened})};
  }
  probe(){const s=this.socket;if(!this.active||!s||s.readyState!==WebSocket.OPEN||this.pending||this.volumeCommand||!['checking','online'].includes(this.state))return;const epoch=this.epoch;const id='volume_'+(++this.seq);const timer=setTimeout(()=>{if(this.active&&this.epoch===epoch&&this.pending?.id===id)this.fail('A TV nem válaszolt az ellenőrzésre.')},5000);this.pending={id,timer};try{s.send(JSON.stringify({id,type:'request',uri:'ssap://audio/getVolume'}))}catch{this.fail('Az ellenőrző kérés küldése sikertelen.')}}
  adjustVolume(direction){
    if(this.state!=='online'||!this.active||!this.socket||this.socket.readyState!==WebSocket.OPEN)return false;
    if(direction!==1&&direction!==-1)return false;
    if(this.volumeQueue.length>=20){this.onVolumeError('Túl sok függő hangerőparancs.');return false}
    this.volumeQueue.push(direction*5);this.probe();return true
  }
  flushVolume(current){
    if(this.state!=='online'||!this.active||this.volumeCommand||this.pending||!this.volumeQueue.length)return;
    const s=this.socket;if(!s||s.readyState!==WebSocket.OPEN)return;
    const step=this.volumeQueue.shift(),target=Math.max(0,Math.min(100,Math.round(current+step)));
    if(target===current){this.flushVolume(current);return}
    const id='set_volume_'+(++this.seq),epoch=this.epoch;
    const timer=setTimeout(()=>{if(this.active&&this.epoch===epoch&&this.volumeCommand?.id===id){this.volumeCommand=null;this.volumeQueue=[];this.onVolumeError('A hangerőparancsra nem érkezett válasz.');this.probe()}},4000);
    this.volumeCommand={id,timer};
    try{s.send(JSON.stringify({id,type:'request',uri:'ssap://audio/setVolume',payload:{volume:target}}))}catch{this.fail('A hangerőparancs küldése sikertelen.')}
  }
  wake(){if(!this.active)return;if(this.state==='online'){if(!this.lastReply||Date.now()-this.lastReply>10000){this.fail('A korábbi kapcsolat ellenőrzése szükséges.');return}this.probe()}else if(this.state==='retry'){clearTimeout(this.retry);this.connect()}}
}
window.LGConnection=LGConnection;

import {rotation,worlds,events} from './core/World';
import {report} from './ui/Score';
import {Match,names,weapons,defaultRoster,MAX_PLAYERS,Player} from './core/StateMachine';
import {W,H} from './physics/Terrain';
import {updateFinale} from './ui/Finale';
import {Arena} from './ui/Arena';
import {bot} from './controllers/AICtrl';
import {Net} from './controllers/NetCtrl';
import {sound,soundOn} from './ui/SoundFX';
import {ammoIcon} from './ui/Sprites';
import {portrait} from './ui/Pixel';
declare function acquireVsCodeApi():{getState():any,setState(s:any):void,postMessage(m:any):void};
const api=acquireVsCodeApi(),el=(id:string)=>document.getElementById(id) as any;
const STATE_MSGS=['UNIT_SYNC','ACTION_FIRE','TURN_END_SNAPSHOT'];
// the only things a guest may send during a match: its own key presses, which the host checks and simulates
const INPUT_OPS=['left','right','up','down','jump','wall','weapon','cancelCharge','fuse','charge','release','target','idle'];
// me: owner key of this client's agent ('host' offline and for the room host, PeerJS id for a guest)
let m=new Match(404),arena=new Arena(),playing=false,awake=false,muted=true,networkHost=false,room='',me='host',nick='',netMessage='',waiting=false,frames=0,lastCuts=0;
let historyRows:{id:number,label:string}[]=[];
let lobby:{key:string,name:string}[]=[],pending:{key:string,name:string}[]=[],away=new Set<string>();
const cleanName=(v:any)=>String(v??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().slice(0,16);
const online=()=>playing&&m.s.mode==='online';
// Online the host alone simulates every turn (host-authoritative); guests only send INPUT and render the host's state.
function runsHere(){return m.s.mode!=='online'||networkHost&&net.ready}
function canPlay(){return awake&&playing&&!m.unit.bot&&m.unit.owner===me&&(m.s.mode!=='online'||net.ready)}
function snapshot(){return {v:2,historyRows,playing,match:m.s,muted,networkHost,room,me,nick,cam:[arena.x,arena.y,arena.zoom,arena.manual]}}
function save(flush=false){let state=snapshot();api.setState(state);api.postMessage({type:'save',state,flush})}
function restore(v){if(v?.v!==2)return;playing=v.playing;historyRows=v.historyRows??[];m.load(v.match);el('format').value=String(m.s.goal);muted=v.muted;networkHost=v.networkHost;room=v.room;me=v.me;nick=v.nick??'';el('nick').value=nick;[arena.x,arena.y,arena.zoom,arena.manual]=v.cam;m.s.held={};soundOn(!muted);if(online()&&!net.ready){netMessage='Match paused. Reconnect to room '+room;el('code').value=room}}
function feedback(t){netMessage=t;hud()}
function nameOf(key:string){return key==='host'&&networkHost?nick||'Host':m.s.units.find(u=>u.owner===key)?.name??lobby.find(p=>p.key===key)?.name??'Player'}
function strip(){const {cuts,...state}=m.s;return state}
function sync(type:string){net.send({type,state:strip(),newCuts:m.s.cuts.slice(lastCuts)});lastCuts=m.s.cuts.length}
// a cut from the network must look like one the game itself makes: on the map, radius -1 (wall) or 1..100
const validCut=c=>Array.isArray(c)&&c.length===3&&c.every(Number.isFinite)&&c[0]>=0&&c[0]<=W&&c[1]>=0&&c[1]<=H&&(c[2]===-1||c[2]>0&&c[2]<=100);
function apply(msg):boolean{let st=msg.state;if(!st||st.seed!==m.s.seed||!Array.isArray(st.units))return false;let cuts=m.s.cuts;
 for(const c of Array.isArray(msg.newCuts)?msg.newCuts:[])if(validCut(c)){m.t.cut(c[0],c[1],c[2]);cuts.push(c)}
 m.s={...st,cuts};lastCuts=cuts.length;if(msg.type==='ACTION_FIRE')sound();if(msg.type==='TURN_END_SNAPSHOT'){save(true);hud()}return true}

// Host only: joins/rejoins queued by onPeer, applied at the start of the next simulated frame.
function admit(){if(!networkHost||!online()||m.s.phase==='end'||!pending.length)return false;
 for(const p of pending.splice(0)){
  if(!net.has(p.key))continue;
  const back=m.s.units.find(u=>u.owner&&u.owner!=='host'&&u.bot&&u.name===p.name);
  if(back){back.owner=p.key;back.bot=false;m.s.notice=p.name+' is back in the game!'}
  else if(m.s.units.length<MAX_PLAYERS)m.addPlayer({key:p.key,name:p.name,side:pickSide()})
 }
 return true}
function pickSide(){let alive=[0,1].map(i=>m.s.units.filter(u=>u.side===i&&u.hp).length),all=[0,1].map(i=>m.s.units.filter(u=>u.side===i).length);
 return alive[0]!==alive[1]?(alive[0]<alive[1]?0:1):all[0]!==all[1]?(all[0]<all[1]?0:1):1-m.s.team}
function uniqueName(raw:string){let base=cleanName(raw)||'Player',taken=new Set([nick||'Host',...lobby.map(p=>p.name),...(online()?m.s.units.filter(u=>!u.bot||!u.owner).map(u=>u.name):[])]),name=base;for(let i=2;taken.has(name);i++)name=base.slice(0,13)+' '+i;return name}
function broadcastLobby(){net.send({type:'LOBBY',room,players:[nick||'Host',...lobby.map(p=>p.name)]})}

function onPeer(kind:'join'|'leave',key:string,raw:string){
 if(kind==='join'){
  // a returning player keeps their old nickname so admit() can hand their agent back
  const name=online()&&m.s.units.some(u=>u.owner&&u.owner!=='host'&&u.bot&&u.name===cleanName(raw))?cleanName(raw):uniqueName(raw);
  if(!online()){lobby.push({key,name});broadcastLobby();feedback(name+' joined the room. Players: '+(lobby.length+1)+'.');return}
  pending.push({key,name});net.sendTo(key,{type:'MATCH_INIT',room,state:m.s,note:'The match is already running. Your agent will appear on the next turn.'});feedback(name+' is joining the match…');return}
 away.delete(key);pending=pending.filter(p=>p.key!==key);
 if(!online()){const who=lobby.find(p=>p.key===key);lobby=lobby.filter(p=>p.key!==key);broadcastLobby();feedback((who?.name??'Player')+' left the room.');return}
 for(const u of m.s.units)if(u.owner===key)u.bot=true;if(m.unit.owner===key){m.s.held={};m.s.charge=false;m.s.botPlan=null}
 feedback(nameOf(key)+' disconnected — a bot controls their agent.')}

function receive(msg,from:string){if(!msg||typeof msg!=='object')return;
 if(networkHost){
  if(msg.type==='PERK'&&online()&&msg.seed===m.s.seed){m.choose(from,msg.i);return}
  if(msg.type==='PRESENCE'){if(msg.paused)away.add(from);else away.delete(from);net.send({type:'PRESENCE',key:from,paused:!!msg.paused},from);hud();return}
  // a guest's state is never trusted: only key presses for the agent it controls, on its turn
  if(msg.type==='INPUT'&&online()&&m.unit.owner===from&&!m.unit.bot&&INPUT_OPS.includes(msg.op)){const v=msg.v;
   if(msg.op==='idle'){m.s.held={};m.s.charge=false}else play(msg.op,typeof v==='boolean'||Number.isInteger(v)||Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)?v:undefined)}
  return}
 if(msg.type==='PRESENCE'){if(msg.paused)away.add(msg.key);else away.delete(msg.key);hud();return}
 if(msg.type==='FULL'){net.close();waiting=false;feedback('Room is full (up to '+MAX_PLAYERS+' players).');return}
 if(msg.type==='LOBBY'&&!online()){room=msg.room;lobby=(Array.isArray(msg.players)?msg.players:[]).map(n=>({key:'',name:cleanName(n)}));feedback('Room '+room+' · waiting for the host to start the match.');return}
 if(msg.type==='MATCH_INIT'&&msg.state){m.load(msg.state);arena.zoom=1;playing=true;waiting=false;room=msg.room;lobby=[];netMessage=String(msg.note??'').slice(0,200);arena.manual=false;lastCuts=m.s.cuts.length;save(true);hud();return}
 if(STATE_MSGS.includes(msg.type)&&online())apply(msg)}
const net=new Net(receive,t=>{waiting=false;feedback(t)},onPeer,MAX_PLAYERS-1);

function connect(host:boolean){let code=String(el('code').value).trim().toUpperCase(),resume=online();nick=cleanName(el('nick').value);
 if(!host&&!/^[A-Z0-9]{6}$/.test(code)){feedback('Enter the 6-character room code.');return}if(resume&&host)code=room;
 networkHost=host;waiting=true;away.clear();pending=[];lobby=[];feedback(host?'Creating a room…':'Connecting…');
 net.open(host,host&&!resume?'':code,nick||'Player',()=>{waiting=false;room=net.code;
  if(host){me='host';el('code').value=room;api.postMessage({type:'copy',code:room});
   if(resume){for(const u of m.s.units)if(u.owner&&u.owner!=='host')u.bot=true;lastCuts=m.s.cuts.length;feedback('Room '+room+' restored. Bots control the agents of absent players until they rejoin with the same nickname.')}
   else{playing=false;feedback('Code '+room+' copied. Waiting for players — each one gets their own agent.')}}
  else{me=net.id;feedback('Connected to '+room+'. Waiting for the host to start the match.')}
  save(true);hud()})}
function newMatch(mode:string,roster:Player[]){const seed=crypto.getRandomValues(new Uint32Array(1))[0];playing=true;m=new Match(seed,mode,el('team').selectedIndex,el('difficulty').selectedIndex,el('cap').checked,roster,Number(el('format').value),1,rotation(seed,m.s.playedDeck?m.s.deck:[]));m.s.playedDeck=true;arena.manual=false;arena.zoom=1;netMessage='';lastCuts=0;save(true);hud();arena.canvas.focus()}
function start(mode:string){net.close();networkHost=false;room='';lobby=[];me='host';nick=cleanName(el('nick').value);newMatch(mode,defaultRoster(mode,el('team').selectedIndex,nick))}
function begin(){if(!networkHost||online()||!lobby.length)return;const team=el('team').selectedIndex;
 newMatch('online',[{key:'host',name:nick||'Host'},...lobby].map((p,i)=>({key:p.key,name:p.name,side:(team+i)%2})));lobby=[];net.send({type:'MATCH_INIT',room,state:m.s});save(true)}
function play(op,v?){const before=m.s.shots.length,phase=m.s.phase;m.input(op,v);if(online()&&(before!==m.s.shots.length||phase!==m.s.phase||op==='release'||op==='target'))sync('ACTION_FIRE')}
function act(op,v?){if(!canPlay())return;if(online()&&!networkHost){net.send({type:'INPUT',op,v});return}play(op,v);if(!awake)return;save();hud()}
function hud(){updateFinale(m,playing);let s=m.s,net_on=online(),offline=net_on&&!net.ready,inRoom=!playing&&!!room&&net.ready;
 if(playing&&s.phase==='end'&&historyRows[0]?.id!==s.seed){
  const best=[...s.units].sort((a,b)=>b.stats.damage-a.stats.damage)[0];
  historyRows.unshift({id:s.seed,label:names[0]+' '+s.wins.join('–')+' '+names[1]+' · Most damage: '+best.name+' ('+best.stats.damage+')'});
  historyRows=historyRows.slice(0,10);save(true);
 }
 const past=el('past');past.hidden=playing||!historyRows.length;
 if(!past.hidden&&past.dataset.id!==String(historyRows[0].id)){
  past.dataset.id=String(historyRows[0].id);
  el('records').replaceChildren(...historyRows.map(row=>{const p=document.createElement('p');p.textContent=row.label;return p}));
 }
 if(playing)report(s,me,i=>{
  if(net_on&&!networkHost)net.send({type:'PERK',seed:s.seed,i});
  else {m.choose(me,i);hud()}
 });else el('report').hidden=true;
 el('lobby').hidden=playing&&!offline;el('gameUI').hidden=!playing||['break','end'].includes(s.phase);el('menu').hidden=!playing;el('again').hidden=!playing||s.phase!=='end'||net_on;
 for(let id of ['play','watch','cap','nick'])el(id).disabled=waiting||offline||inRoom;for(let id of ['team','difficulty','format'])el(id).disabled=waiting||offline||inRoom&&!networkHost;
 el('host').disabled=waiting||inRoom||offline&&!networkHost;el('join').disabled=waiting||inRoom||offline&&networkHost;el('cancel').hidden=!waiting&&!inRoom;el('cancel').textContent=inRoom?(networkHost?'Close room':'Leave room'):'Cancel';
 el('roster').hidden=!inRoom;el('roster').textContent=inRoom?'Room '+room+' · players: '+(networkHost?[nick||'Host',...lobby.map(p=>p.name)]:lobby.map(p=>p.name)).join(', '):'';
 el('begin').hidden=!inRoom||!networkHost;el('begin').disabled=!lobby.length;
 el('audio').textContent=muted?'Sound off':'Sound on';
 for(const [i,id] of ['blue','red'].entries()){
  const hp=s.units.filter(u=>u.side===i).reduce((a,u)=>a+u.hp,0);
  el(id).textContent=names[i]+' ♥ '+hp+' · '+s.points[i]+' pts';
 }
  el('time').textContent=playing?(['end','break'].includes(s.phase)?'':(m.unit.name||names[m.unit.side])+'  ·  ')+'Round '+s.game+' · '+s.wins.join('–')+' · Turn '+(s.turn+1)+' · '+({action:'turn',retreat:'retreat',flight:'flight',settle:'settling',break:'upgrade',end:'finish'}[s.phase])+' '+(['action','retreat'].includes(s.phase)?Math.ceil(s.timer/60)+' s':''):inRoom?'Players: '+(networkHost?lobby.length+1:lobby.length):'1 × 1';
 const gone=[...away].filter(k=>k!==me).map(nameOf);
 const event=s.event&&events[s.event.kind];
 el('world').textContent=worlds[s.deck[0]]+(s.phase==='break'&&s.deck.length>1?'  →  '+worlds[s.deck[1]]:'');
 el('event').textContent=event?event.join(' · '):'';
 el('wind').textContent='Wind '+(s.wind<0?'← ':'→ ')+Math.abs(s.wind);el('status').textContent=netMessage||(net_on&&gone.length?gone.join(', ')+' — away from the game. ':'')+(playing?s.notice:inRoom?'':'Pick a team or create a room — every player who joins gets their own agent.');
 el('power').value=s.power;el('fuse').textContent='Fuse '+s.fuse+' s';
 for(const [i,b] of Array.from(el('dock').children as HTMLCollectionOf<HTMLButtonElement>).entries()){let ammo=s.ammo[m.unit.side][i],left=ammo===999?'∞':String(ammo);(b.querySelector('.count') as HTMLElement).textContent=left;b.setAttribute('aria-label',(i+1)+' · '+weapons[i]+' · '+(ammo===999?'unlimited':ammo+' left'));b.disabled=!canPlay()||s.phase!=='action'||!ammo||s.double;b.setAttribute('aria-pressed',String(i===s.weapon))}
 {const ammo=s.ammo[m.unit.side][s.weapon];el('weaponName').textContent='▸ '+weapons[s.weapon]+' · '+(ammo===999?'∞':'× '+ammo)+' — '+hints[s.weapon]}
 for(let id of ['left','right','jump','flip','up','down','charge','fuse'])el(id).disabled=!canPlay()||!['action','retreat'].includes(s.phase);el('wall').disabled=!canPlay()||s.phase!=='action'||s.built;el('charge').disabled||=s.phase!=='action'||[3,5,6].includes(s.weapon)
}
weapons.forEach((w,i)=>{let b=document.createElement('button'),key=document.createElement('span'),count=document.createElement('span');b.title=(i+1)+' · '+w;key.className='key';key.textContent=String(i+1);count.className='count';b.append(ammoIcon(i),key,count);b.onclick=()=>act('weapon',i);el('dock').append(b)});
el('duo').append(portrait('codex',''),portrait('claude',''));
el('play').onclick=()=>start('solo');el('watch').onclick=()=>start('watch');el('host').onclick=()=>connect(true);el('join').onclick=()=>connect(false);el('begin').onclick=begin;
el('cancel').onclick=()=>{net.close();waiting=false;lobby=[];if(!online())room='';feedback('')};el('menu').onclick=()=>{net.close();waiting=false;playing=false;room='';lobby=[];netMessage='';save(true);hud()};el('again').onclick=()=>start(m.s.mode);
el('nick').onchange=()=>{nick=cleanName(el('nick').value);el('nick').value=nick;save(true)};
el('audio').onclick=()=>{muted=!muted;soundOn(!muted);sound();save(true);hud()};el('wall').onclick=()=>act('wall');el('jump').onclick=()=>act('jump',false);el('flip').onclick=()=>act('jump',true);el('fuse').onclick=()=>act('fuse');el('center').onclick=()=>arena.manual=false;
for(let id of ['left','right','up','down','charge']){let b=el(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);act(id,true)};b.onpointerup=()=>act(id==='charge'?'release':id,false);b.onpointercancel=()=>{if(id!=='charge')act(id,false);else act('cancelCharge')}}
const hints=['hold Space for power, wind pushes it','bounces, Q sets the fuse 1–5 s','explodes into 5 shards','click map · fire zone for 3 turns','throw (heavier than a grenade), blows up in 4 s — run','click the map: 5 missiles from the sky','click map · one-use glitch bot','cuts a tunnel where you aim, leaks HP for 3 turns'];
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down'};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){freeze();api.postMessage({type:'hide'});return}if(!playing||['end','break'].includes(m.s.phase)||['INPUT','SELECT'].includes((e.target as HTMLElement).tagName)||e.metaKey||e.ctrlKey)return;let k=keys[e.code];if(k||['Enter','Space'].includes(e.code))e.preventDefault();if(e.repeat)return;if(k)act(k,true);if(e.code==='Enter')act('jump',e.shiftKey);if(e.code==='Space')act('charge');if(e.code==='KeyQ')act('fuse');if(e.code==='KeyC')arena.manual=false;if(/^[1-8]$/.test(e.key))act('weapon',Number(e.key)-1)});
window.addEventListener('keyup',e=>{if(keys[e.code])act(keys[e.code],false);if(e.code==='Space')act('release')});
let drag:any;arena.canvas.onpointerdown=e=>{arena.canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx:arena.x,cy:arena.y,moved:false}};
arena.canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4){drag.moved=true;arena.manual=true;arena.x=drag.cx-dx/arena.sc;arena.y=drag.cy-dy/arena.sc}};
arena.canvas.onpointerup=e=>{if(drag&&!drag.moved)act('target',arena.point(e.clientX,e.clientY));drag=null};arena.canvas.onwheel=e=>{e.preventDefault();arena.zoom=Math.max(1,Math.min(3,arena.zoom*Math.exp(-e.deltaY*.002)))};
function freeze(){if(!awake)return;if(online()&&!networkHost&&m.unit.owner===me)net.send({type:'INPUT',op:'idle'});awake=false;m.s.held={};net.send({type:'PRESENCE',key:me,paused:true});save(true)}
function wake(){if(!document.hidden)api.postMessage({type:'focus'})}
document.addEventListener('visibilitychange',()=>document.hidden?freeze():wake());window.addEventListener('blur',freeze);window.addEventListener('focus',wake);window.addEventListener('pagehide',freeze);
window.addEventListener('message',e=>{if(e.data.type==='freeze')freeze();if(e.data.type==='wake')wake();if(e.data.type==='restore'){if(!awake&&e.data.state)restore(e.data.state);awake=!document.hidden;net.send({type:'PRESENCE',key:me,paused:!awake});hud()}});
restore(api.getState());hud();wake();
let last=0,acc=0;
// Offline: only while this view is focused. Online host: always, so guests' turns and timers keep going when the host looks away.
function simulate(delta){if(!(awake||online()&&networkHost)||!playing||m.s.phase==='end'||!runsHere())return;acc+=delta;while(acc>=1000/60){acc-=1000/60;
  if(admit()){sync('UNIT_SYNC');hud()}
  let s=m.s,turn=s.turn,shots=s.shots.length,cut=s.cuts.length;
  if(m.unit.bot)bot(m);m.tick();frames++;
  if(s!==m.s){
   lastCuts=0;arena.manual=false;arena.zoom=1;
   if(networkHost&&online())net.send({type:'MATCH_INIT',room,state:m.s});
   hud();save(true);continue
  }
  if(s.shots.length>shots)sound();if(s.cuts.length>cut)sound(true);
  if(s.mode==='online'&&(frames%3===0||turn!==s.turn||s.phase==='end'||shots<s.shots.length)){sync(turn!==s.turn||s.phase==='end'?'TURN_END_SNAPSHOT':shots<s.shots.length?'ACTION_FIRE':'UNIT_SYNC')}
  if(frames%6===0||turn!==s.turn||s.phase==='end')hud();if(turn!==s.turn||s.phase==='end')save(true);if(s.phase==='end'){acc=0;break}}}
function frame(now){let delta=Math.min(80,now-last);last=now;simulate(delta);
 if(awake&&playing&&m.s.phase!=='end'){api.setState(snapshot());if(frames%6===0)api.postMessage({type:'save',state:snapshot()})}if(!document.hidden){arena.draw(m);if(online()&&!runsHere()&&frames++%6===0)hud()}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
// requestAnimationFrame stops in a hidden view; a hosting view keeps simulating on a timer
setInterval(()=>{if(document.hidden&&online()&&networkHost){const now=performance.now();simulate(Math.min(250,now-last));last=now}},50);

const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const result=esbuild.buildSync({stdin:{contents:"export {Match} from './src/webview/core/StateMachine'; export {bot} from './src/webview/controllers/AICtrl';",resolveDir:process.cwd()},bundle:true,format:'cjs',write:false});
const compiled={exports:{}};new Function('module',result.outputFiles[0].text)(compiled);const lib=compiled.exports;
global.document={createElement(){return {getContext(){return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get:(target,k)=>target[k]??(()=>{})})}}}};
assert.equal(new lib.Match(1,'solo',0).s.units.length,2,'solo is 1v1');assert.equal(new lib.Match(1,'watch').s.units.every(u=>u.bot),true);
{const roster=['host','a','b'].map((key,i)=>({key,name:key.toUpperCase(),side:i%2}));const m=new lib.Match(321,'online',0,1,true,roster);
 assert.deepEqual(m.s.units.map(u=>[u.name,u.side,u.owner,u.bot]),[['HOST',0,'host',false],['A',1,'a',false],['B',0,'b',false]]);
 const seen=[];for(let t=0;t<4;t++){seen.push(m.unit.name);m.next()}assert.deepEqual(seen,['HOST','A','B','A'],'turns alternate sides and rotate within a side');
 const id=m.addPlayer({key:'c',name:'C',side:1}),c=m.s.units[id];assert.equal(id,3);assert.ok(c.x>800&&c.y>0&&c.y<m.s.lava,'joined agent spawns on its half: '+c.x+','+c.y);
 for(let i=0;i<300;i++)m.tick();const copy=new lib.Match(0);copy.load(structuredClone(m.s));for(let i=0;i<600;i++){m.tick();copy.tick()}assert.deepEqual(m.s,copy.s);
 const order=[];for(let t=0;t<6;t++){m.next();order.push(m.unit.name)}assert.ok(order.includes('C'),'joined agent gets turns: '+order)}
for(const team of [0,1]){
 const match=new lib.Match(788,'solo',team);
 const allies=match.s.units.filter(u=>u.side===team);
 const opponents=match.s.units.filter(u=>u.side!==team);
 assert(Math.max(...allies.map(u=>u.x))<Math.min(...opponents.map(u=>u.x)));
 assert(allies.every(u=>u.face===1)&&opponents.every(u=>u.face===-1));
}
{const m=new lib.Match(788),u=m.unit,before=[...m.s.ammo[u.side]];m.s.crates=[{x:u.x,y:u.y,vy:0,kind:'ammo'}];m.tick();
 assert.deepEqual(m.s.ammo[u.side],before.map((n,i)=>[2,3,4,5,6,7].includes(i)?n+1:n),'ammo crate refills every limited weapon');assert.equal(m.s.crates.length,0);
 u.hp=50;m.s.crates=[{x:u.x,y:u.y,vy:0,kind:'hp'}];m.tick();assert.equal(u.hp,85,'hp crate heals 35')}
for(let w=0;w<8;w++){
 const m=new lib.Match(788),u=m.unit;m.s.weapon=w;m.fire([u.x+120,u.y-80]);
 if(w===3)assert.equal(m.s.zones.length,1)
 for(let i=0;i<20;i++)m.tick();
 const resumed=new lib.Match(0);resumed.load(structuredClone(m.s));
 for(let i=0;i<1300&&m.s.turn===0;i++){m.tick();resumed.tick()}
 assert.ok(m.s.turn>0||m.s.phase==='end','stalled weapon '+w);assert.deepEqual(m.s,resumed.s);assert.deepEqual(m.t.mask,resumed.t.mask)
}
for(let level=0;level<3;level++){
 const m=new lib.Match(765+level,'watch',0,level);
 for(let i=0;i<130000&&m.s.phase!=='end';i++){lib.bot(m);m.tick()}
 assert.equal(m.s.phase,'end','stalled full match: '+JSON.stringify([m.s.phase,m.s.turn,m.s.units]));console.log('Complete bot match',level,m.s.round,m.s.notice)
}
{
 const m=new lib.Match(944,'watch',0,1,true,undefined,2);
 for(let i=0;i<160000&&m.s.phase!=='end';i++){lib.bot(m);m.tick()}
 assert.equal(m.s.phase,'end');
 assert.equal(Math.max(...m.s.wins),2);
 assert(m.s.units.every(a=>a.stats.steps>0));
 assert(m.s.units.some(a=>a.stats.crates>0));
 console.log('Sprint',m.s.wins,m.s.units.map(a=>a.stats));
}
{
 const m=new lib.Match(128,'online',0,1,true,[{name:'a',key:'host',side:0},{name:'b',key:'guest',side:1}],2);
 m.s.units[1].hp=0;m.next();
 assert.equal(m.s.phase,'break');const pick=m.s.units[1].options[1];
 m.choose('guest',pick);m.choose('host',999);
 assert.equal(m.s.units[0].pick,undefined);
 const copy=new lib.Match(1);copy.load(structuredClone(m.s));
 for(let i=0;i<720;i++){m.tick();copy.tick()}
 assert.deepEqual(m.s,copy.s);assert.equal(m.s.units[1].perk,pick);
 assert.equal(m.unit.side,1);assert.deepEqual(m.s.wins,[1,0]);
}
{
 const m=new lib.Match(231),a=m.unit,b=m.s.units[1];
 m.s.crates=[];
 for(const kind of ['shield','gold','rare','mystery']){
  m.s.crates=[{x:a.x,y:a.y,kind,vy:0}];m.tick();
 }
 assert.equal(a.stats.crates,4);assert(a.shield>=45);
 m.input('weapon',3);m.input('target',[b.x,b.y]);
 assert.equal(m.s.zones.length,1);
 for(let i=0;i<3;i++)m.next();
 assert.equal(b.hp,64);assert.equal(a.stats.hits,1);assert.equal(m.s.zones.length,0);
 m.next();m.s.crates=[];m.input('weapon',6);m.input('target',[b.x,b.y]);
 const restored=new lib.Match(1);restored.load(structuredClone(m.s));
 for(let i=0;i<64;i++){m.tick();restored.tick()}
 assert.deepEqual(m.s,restored.s);assert.equal(b.hp,30);assert.equal(a.stats.hits,2);
}
{
 const m=new lib.Match(907,'watch',0,1,true,undefined,2);
 const maps=new Set();
 for(let game=0;game<12;game++){
  if(game%6===0)maps.clear();
  const id=m.s.deck[0];assert(!maps.has(id));maps.add(id);
  m.next();m.next();assert(m.s.event);
  const resumed=new lib.Match(1);resumed.load(structuredClone(m.s));
  for(let i=0;i<80;i++){m.tick();resumed.tick()}
  assert.deepEqual(m.s,resumed.s);assert.deepEqual(m.t.mask,resumed.t.mask);
  m.next();m.next();assert.equal(m.s.event,null);
  m.advance();assert.notEqual(m.s.deck[0],id);
 }
}
{
 const events=new Set();
 for(let i=0;i<36;i++){
  const m=new lib.Match(711+i,'watch',0,i%3,true,undefined,1,1,[i%6]);
  for(let frame=0;frame<90000&&m.s.phase!=='end';frame++){
   if(m.s.event)events.add(m.s.event.kind);
   lib.bot(m);m.tick();
  }
  assert.equal(m.s.phase,'end','stalled map '+i%6+' seed '+m.s.seed+' phase '+m.s.phase);
 }
 assert.equal(events.size,8);console.log('36 matches / 6 maps / 8 events passed');
}

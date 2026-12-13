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
 assert.deepEqual(m.s.ammo[u.side],before.map((n,i)=>[2,4,5,6,7].includes(i)?n+1:n),'ammo crate refills every limited weapon');assert.equal(m.s.crates.length,0);
 u.hp=50;m.s.crates=[{x:u.x,y:u.y,vy:0,kind:'hp'}];m.tick();assert.equal(u.hp,85,'hp crate heals 35')}
for(let w=0;w<8;w++){
 const m=new lib.Match(788),u=m.unit;m.s.weapon=w;m.fire([u.x+120,u.y-80]);
 if(w===3){assert.equal(m.s.double,true);m.fire()}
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

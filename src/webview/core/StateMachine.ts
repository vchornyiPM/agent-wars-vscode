import {rotation,updateEvent} from './World';
import {Terrain,W,H} from '../physics/Terrain';
import {random} from './PRNG';
export const names=['Codex','Claude Code'],weapons=['Prompt Bazooka','Hallucination Grenade','Fork Bomb','Production Fire','rm -rf /','429 · Rate Limit','Rogue Agent','Memory Leak'];
export const dt=1/60,MAX_PLAYERS=8,LIMITED=[2,3,4,5,6,7];// weapons with a finite count; an ammo crate adds one of each
// key: owner id ('host' for the local/host player, PeerJS id for guests, '' for a native bot); bot: controlled by AI right now
export type Player={key:string,name:string,side:number,bot?:boolean};
export function defaultRoster(mode:string,team:number,name=''):Player[]{
 if(mode==='watch')return [0,1].map(side=>({key:'',name:names[side],side,bot:true}));
 return [{key:'host',name:name||names[team],side:team},{key:'',name:names[1-team]+' · bot',side:1-team,bot:true}]}
export const perks=['More RAM · +25 HP','Firewall · 25 shield','Collector · 2× reach','Cache · +1 each','Fast Build · +50% speed'];
export const loot={hp:['#5ce997','+'],ammo:['#64bcff','A'],rare:['#d099ff','R'],gold:['#ffc651','★'],shield:['#54efff','S'],mystery:['#ff8bcb','?']};
const stats=()=>({damage:0,hits:0,actions:0,kos:0,crates:0,heal:0,steps:0});
export class Match{
 s:any;t:Terrain;
 constructor(seed:number,mode='solo',team=0,level=1,cap=true,roster:Player[]=defaultRoster(mode,team),goal=1,game=1,deck=rotation(seed)){
 this.t=new Terrain(seed,deck[0]);this.s={deck,event:null,goal,game,wins:[0,0],zones:[],seed,rng:seed,mode,team,level,cap,left:mode==='watch'?0:team,turn:-1,order:[0,0],units:[],crates:[],shots:[],cuts:[],fx:[],ammo:[[999,999,3,2,1,1,2,2],[999,999,3,2,1,1,2,2]],points:[0,0],lava:860,wind:0,round:1,phase:'action',notice:'',held:{}};
 const placed=[0,0];
 for(const p of roster.slice(0,MAX_PLAYERS)){
  const onLeft=p.side===this.s.left,x=onLeft?210+placed[p.side]*175:1390-placed[p.side]*175;placed[p.side]++;
  this.unitFor(p,x,this.t.heights[x]-19)
 }
 this.next()}
 unitFor(p:Player,x:number,y:number){const s=this.s,id=s.units.length;s.units.push({stats:stats(),shield:0,id,side:p.side,x,y,hp:100,vx:0,vy:0,face:p.side===s.left?1:-1,name:p.name,owner:p.key,bot:!!p.bot});return id}
 // mid-match join: drop the new agent on the emptiest free spot of its team's half
 addPlayer(p:Player){let s=this.s,left=p.side===s.left,best=[left?W/4:W*3/4,0],score=-1;
 for(let x=left?100:860;x<=(left?740:1500);x+=20){let y=0;while(y<s.lava&&!this.t.solid(x,y))y++;if(y>=s.lava-30)continue;let d=Math.min(999,...s.units.filter(u=>u.hp).map(u=>Math.hypot(u.x-x,u.y-y)));if(d>score){score=d;best=[x,y-19]}}
 const id=this.unitFor(p,best[0],best[1]);if(s.phase==='break')s.units[id].options=[0,1,2];s.notice=p.name+' joins '+names[p.side]+'!';return id}
 load(s:any){this.s=s;s.goal??=1;s.game??=1;s.wins??=[0,0];s.zones??=[];
 for(const a of s.units){a.stats??=stats();a.shield??=0}
 if(s.ammo[0][3]===999)for(const ammo of s.ammo)ammo[3]=2;
 s.deck??=[0];s.event??=null;this.t=new Terrain(s.seed,s.deck[0]);for(const [x,y,r] of s.cuts)this.t.cut(x,y,r)}
 get unit(){return this.s.units[this.s.active]}
 choose(owner:string,index:number){
  const u=this.s.units.find(a=>a.owner===owner&&!a.bot);
  if(this.s.phase==='break'&&u&&Number.isInteger(index)&&u.options?.includes(index))u.pick=index;
 }
 advance(){
  const s=this.s;
  const roster=s.units.map(a=>({key:a.owner,name:a.name,bot:a.bot,side:a.side}));
  const seed=1+Math.floor(random(s)*2147483646);
  const fresh=new Match(seed,s.mode,s.team,s.level,s.cap,roster,s.goal,s.game+1,rotation(seed,s.deck));
  fresh.s.wins=s.wins;fresh.s.playedDeck=true;
  for(const a of fresh.s.units){
   const old=s.units[a.id];a.stats=old.stats;a.perk=old.pick??old.options?.[0]??0;
   if(a.perk===0)a.hp=125;
   if(a.perk===1)a.shield=25;
   if(a.perk===3)for(const w of LIMITED)fresh.s.ammo[a.side][w]++;
  }
  this.t=fresh.t;this.s=fresh.s;
 }
 hurt(a,n,owner=this.unit,action=owner.stats.actions){
  if(!a.hp||n<=0)return;
  const absorbed=Math.min(a.shield,n);a.shield-=absorbed;
  const lost=Math.min(n-absorbed,a.hp);a.hp-=lost;
  if(owner.side!==a.side&&lost){
   owner.stats.damage+=lost;
   if(!a.hp)owner.stats.kos++;
   const credited=owner.credited??=[];
   if(action>0&&!credited.includes(action)){owner.stats.hits++;credited.push(action)}
  }
  this.s.fx.push({x:a.x,y:a.y-22,r:0,ttl:50,text:lost?'−'+lost:'Blocked'});
 }
 drop(){
  const s=this.s;
  if(s.crates.length>=8)return;
  const u=this.unit,dir=u.x>800?-1:1;
  const x=Math.round(Math.max(45,Math.min(W-45,u.x+dir*(78+random(s)*185))));
  const roll=random(s),kind=roll<.25?'hp':roll<.55?'ammo':roll<.7?'rare':roll<.8?'gold':roll<.9?'shield':'mystery';
  s.crates.push({x,y:Math.max(20,this.t.heights[x]-200),vy:1,kind});
 }
 next(){let s=this.s;s.turn++;
 for(const z of s.zones){
  for(const a of s.units)if(a.hp&&Math.hypot(a.x-z.x,a.y-z.y)<86)this.hurt(a,12,s.units[z.owner],z.action);
  z.life--;
 }
 s.zones=s.zones.filter(z=>z.life>0);
 for(const a of s.units)if(a.leak>0){this.hurt(a,9,s.units[a.source],a.leakAction);a.leak--}
 s.round=1+(s.turn>>1);if(s.round>12||s.outage){s.lava-=25;if(s.cap)for(const u of s.units)u.hp=Math.min(1,u.hp)}if(this.over())return;
 let side=(s.turn+s.game-1)%2,team=s.units.filter(u=>u.side===side),k=s.order[side]%team.length;while(!team[k].hp)k=(k+1)%team.length;s.order[side]=k+1;s.active=team[k].id;s.wind=Math.round(random(s)*200-100);s.phase='action';s.timer=s.goal===2?900:1800;s.weapon=0;s.angle=42;s.power=.1;s.charge=false;s.fuse=3;s.held={};s.built=false;s.double=false;s.botTime=48+Math.floor(random(s)*36);s.botPlan=null;s.botWalk=0;s.notice='Turn · '+team[k].name+' · '+['Context cleared!','Thinking… almost there.'][side];s.route=null;
 updateEvent(s);
 if(s.turn<2||random(s)<.58)this.drop()}
 over(){let s=this.s;let alive=[0,1].map(side=>s.units.some(u=>u.hp&&u.side===side&&u.y<s.lava));if(alive.every(Boolean))return false;if(s.phase==='break'||s.phase==='end')return true;
 const winner=alive.findIndex(Boolean);
 if(winner>=0)s.wins[winner]++;
 s.phase=Math.max(...s.wins)>=s.goal||s.goal===1?'end':'break';
 if(s.phase==='break'){
  s.timer=s.mode==='watch'?180:720;
  for(const a of s.units){
   const pool=perks.map((_,i)=>i);
   a.options=Array.from({length:3},()=>pool.splice(Math.floor(random(s)*pool.length),1)[0]);
  }
 }
 s.notice=alive[0]?'Codex Merged Forcefully!':alive[1]?'Claude Code Deployed to Prod!':'Draw. Prod went down anyway.';return true}
 walk(u,d){u.face=d;let x=u.x+d*(u.perk===4?3:2);if(x<20||x>W-20)return;for(let climb=0;climb<=6;climb++)if(!this.t.solid(x,u.y+17-climb)&&!this.t.solid(x,u.y-climb)){u.stats.steps+=Math.abs(x-u.x);u.x=x;u.y-=climb;return}}
 input(op:string,v?:any){let s=this.s,u=this.unit;if(!['action','retreat'].includes(s.phase)||!u.hp)return;
 if(['left','right','up','down'].includes(op)){s.held[op]=!!v;return}
 if(op==='jump'&&this.t.solid(u.x,u.y+20)){u.vy=v?-360:-295;u.vx=u.face*(v?-128:170);return}
 if(s.phase!=='action')return;
 if(op==='wall'&&!s.built){let x=Math.round(u.x+u.face*46),y=Math.floor(u.y);if(x>10&&x<W-10){while(y<s.lava&&!this.t.solid(x,y))y++;if(y<s.lava&&!s.units.some(a=>a.hp&&Math.abs(a.x-x)<23&&Math.abs(a.y-y+22)<46)){this.cut(x,y,-1);s.built=true}}}
 if(op==='weapon'&&!s.double&&Number.isInteger(v)&&v>=0&&v<8&&s.ammo[u.side][v]>0){s.weapon=v;s.charge=false}
 if(op==='cancelCharge')s.charge=false;
 if(op==='fuse')s.fuse=s.fuse%5+1;
 if(op==='charge'&&![3,5,6].includes(s.weapon)){s.charge=true;s.power=.1}
 if(op==='release'&&s.charge){s.charge=false;this.fire()}
 if(op==='target'&&[3,5,6].includes(s.weapon)&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))this.fire(v)
 }
 cut(x,y,r){let n=this.t.cut(x,y,r);this.s.cuts.push([x,y,r]);this.s.points[this.unit.side]+=Math.round(n/64)}
 boom(x,y,r,d,push=1,skip=-1){let s=this.s;this.cut(x,y,r);s.fx.push({x,y,r,ttl:23,text:''});for(let u of s.units){if(!u.hp||u.id===skip)continue;let dx=u.x-x,dy=u.y-y,dist=Math.hypot(dx,dy),k=1-dist/(r+16);if(k<=0)continue;let damage=Math.round(d*k);this.hurt(u,damage);u.vx+=Math.sign(dx||1)*330*k*push;u.vy-=Math.min(450,125+260*k*push);}}
 fire(target?:number[]){let s=this.s,u=this.unit,w=s.weapon;if(s.phase!=='action'||s.ammo[u.side][w]<1)return;let angle=s.angle*Math.PI/180,dx=u.face*Math.cos(angle),dy=-Math.sin(angle),speed=120+s.power*820,x=u.x+dx*24,y=u.y-8+dy*24;
 if([3,5,6].includes(w)&&(!target||target.length!==2||!target.every(Number.isFinite)||target[0]<0||target[0]>=W||target[1]>=s.lava||target[1]<0))return;
 u.stats.actions++;
 if(w>1)s.ammo[u.side][w]--;
 s.charge=false;s.held={};s.notice=u.name+' · '+weapons[w];s.phase=[1,2,4].includes(w)?'retreat':'flight';s.timer=180;
 let shot=(kind,x,y,vx,vy,ticks)=>s.shots.push({kind,x,y,vx,vy,ticks,age:0});
 if(w<=2)shot(w,x,y,dx*speed,dy*speed,w?s.fuse*60:600);
 if(w===3){
  s.zones.push({x:target[0],y:target[1],owner:u.id,action:u.stats.actions,life:3});
  s.fx.push({x:target[0],y:target[1],ttl:50,text:'🔥 Production Fire'});
 }
 if(w===4){const lob=100+s.power*580;shot(w,x,y,dx*lob,dy*lob,240);s.notice='rm -rf / · 4 s to boom — run!'}
 if(w===5){for(let n=0;n<5;n++)shot(w,target[0]-150+n*26,Math.max(-180,target[1]-520)-n*30,110,180,510);s.drone={x:target[0]-300,y:Math.max(28,target[1]-480),ttl:110}}
 if(w===6)s.rogue={x:target[0],y:target[1],ttl:64}
 if(w===7){s.torch=240;s.torchHit=[]}
 }
 tick(){const s=this.s;if(s.phase==='end')return;
 if(s.phase==='break'){if(--s.timer<=0)this.advance();return}
 if(s.event)s.event.age++;
 if(s.rogue&&--s.rogue.ttl<=0){
  const {x,y}=s.rogue;
  for(const a of s.units)if(a.hp&&Math.hypot(a.x-x,a.y-y)<72)this.hurt(a,34);
  s.fx.push({x,y,r:54,ttl:23,text:''});s.rogue=null;
 }
 const u=this.unit;
 if(['action','retreat'].includes(s.phase)){if(u.hp){let dir=Number(!!s.held.right)-Number(!!s.held.left);if(dir)this.walk(u,dir);s.angle=Math.max(-65,Math.min(88,s.angle+Number(!!s.held.up)-Number(!!s.held.down)));if(s.charge)s.power=Math.min(1,s.power+.009)}
 if(--s.timer<=0||!u.hp){s.phase='flight';s.charge=false;s.held={}}}
 if(s.torch>0){let a=s.angle*Math.PI/180,dx=u.face*Math.cos(a),dy=-Math.sin(a);if(!u.hp||u.y+Math.max(0,dy)*40+70>s.lava)s.torch=0}if(s.torch>0){let a=s.angle*Math.PI/180,dx=u.face*Math.cos(a),dy=-Math.sin(a);if(s.torch%5===0){this.cut(u.x+dx*20,u.y+dy*20,16);for(let e of s.units)if(e!==u&&e.hp&&!s.torchHit.includes(e.id)&&Math.hypot(e.x-u.x-dx*20,e.y-u.y-dy*20)<30){e.leakAction=u.stats.actions;e.leak=3;e.source=u.id;s.torchHit.push(e.id)}}u.x=Math.max(18,Math.min(W-18,u.x+dx*.75));u.y+=dy*.75;s.torch--}
 for(let a of s.units){if(!a.hp)continue;let nx=Math.max(15,Math.min(W-15,a.x+a.vx*dt));if(!this.t.solid(nx,a.y))a.x=nx;else a.vx=0;
 a.vy=Math.min(680,a.vy+(s.event?.kind==='float'?360:600)*dt);let delta=a.vy*dt,steps=Math.ceil(Math.abs(delta));for(let i=0;i<steps;i++){let ny=a.y+delta/steps;if(this.t.solid(a.x,ny+(delta>=0?18:-16))){a.vy=0;break}a.y=ny}a.vx*=this.t.solid(a.x,a.y+20)?.82:.993;if(Math.abs(a.vx)<.4)a.vx=0;if(a.y+10>=s.lava)a.hp=0}
 for(let c of s.crates){if(!this.t.solid(c.x,c.y+11)){c.vy=Math.min(180,c.vy+5);c.y+=c.vy*dt}else c.vy=0;
 for(let a of s.units)if(a.hp&&!c.used&&Math.hypot(a.x-c.x,a.y-c.y)<(a.perk===2?66:33)){
  const max=a.perk===0?125:100;
  if(c.kind==='hp'&&a.hp>=max)continue;
  c.used=true;a.stats.crates++;let text;
  if(c.kind==='hp'){const gain=Math.min(max,a.hp+35)-a.hp;a.hp+=gain;a.stats.heal+=gain;text='+'+gain+' HP';s.notice=a.name+' · med kit '+text}
  else if(c.kind==='shield'){a.shield+=25;text='+25 shield'}
  else if(c.kind==='gold'){a.shield+=20;for(const w of LIMITED)s.ammo[a.side][w]++;text='Golden cache'}
  else if(c.kind==='rare'){const w=random(s)<.5?3:6;s.ammo[a.side][w]+=2;text='+2 '+weapons[w]}
  else if(c.kind==='mystery'){
   if(random(s)<.5){a.shield+=40;text='Firewall +40'}
   else{const x=Math.round(a.x+(a.x<800?135:-135));a.x=x;a.y=this.t.heights[x]-19;while(a.y>20&&this.t.solid(x,a.y+17))a.y--;a.vx=a.vy=0;text='Context jump'}
  }
  else{for(const w of LIMITED)s.ammo[a.side][w]++;text='+1 ammo';s.notice=a.name+' · ammo crate: +1 to '+LIMITED.map(w=>weapons[w]).join(', ')}
  s.notice=a.name+" · "+text;s.fx.push({x:a.x,y:a.y-22,r:0,ttl:50,text})}}
 s.crates=s.crates.filter(c=>!c.used&&c.y<s.lava);
 const pending=s.shots;s.shots=[];for(let b of pending)this.projectile(b);
 if(s.drone&&--s.drone.ttl>0)s.drone.x+=4;else s.drone=null;
 s.fx=s.fx.filter(f=>--f.ttl>0);if(s.phase==='flight'&&!s.shots.length&&!s.torch&&!s.rogue)s.phase='settle';
 if(s.phase==='settle'&&!s.fx.length&&!s.units.some(a=>a.hp&&(Math.abs(a.vx)>.5||Math.abs(a.vy)>.5||!(this.t.solid(a.x,a.y+18)||this.t.solid(a.x,a.y+19)||this.t.solid(a.x,a.y+20)))))this.next()
 }
 projectile(b){let s=this.s,k=b.kind,bounce=[1,2,4].includes(k);b.age++;b.ticks--;b.vx+=s.wind*(k===0?1:k===5?.5:0)*dt;b.vy+=600*dt;let steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/3)),impact=false;
 for(let j=0;j<steps;j++){let x=b.x+b.vx*dt/steps,y=b.y+b.vy*dt/steps;if(this.t.solid(x,y)){if(bounce){let nx=0,ny=0;for(let i=-3;i<=3;i++)for(let q=-3;q<=3;q++)if(!this.t.solid(x+i,y+q)){nx+=i;ny+=q}let n=Math.hypot(nx,ny);if(n){nx/=n;ny/=n}else ny=-1;let dot=b.vx*nx+b.vy*ny;const e=k===4?.3:.6;b.vx=e*(b.vx-2*dot*nx);b.vy=e*(b.vy-2*dot*ny)}else impact=true;break}b.x=x;b.y=y;if(!bounce&&s.units.some(a=>a.hp&&(a.id!==s.active||b.age>8)&&Math.hypot(a.x-x,a.y-y)<17)){impact=true;break}}
 if(b.x<0||b.x>=W||b.y>=s.lava)return;if(!impact&&b.ticks>0){s.shots.push(b);return}let r=[42,48,35,0,75,32,0,0,22][k],d=[45,50,30,0,75,30,0,0,18][k];this.boom(b.x,b.y,r,d);
 if(k===2)for(let n=-2;n<=2;n++)s.shots.push({kind:8,x:b.x,y:b.y-5,vx:n*135,vy:-180-Math.abs(n)*18,ticks:170,age:0})
 }
}

import {Terrain,W,H} from '../physics/Terrain';
import {random} from './PRNG';
export const names=['Codex','Claude Code'],weapons=['Prompt Bazooka','Hallucination Grenade','Fork Bomb','Force Push','rm -rf /','Rate-Limit Airstrike','Context Teleport','Refactor Blowtorch'];
export const dt=1/60,MAX_PLAYERS=8,LIMITED=[2,4,5,6,7];// weapons with a finite count; an ammo crate adds one of each
// key: owner id ('host' for the local/host player, PeerJS id for guests, '' for a native bot); bot: controlled by AI right now
export type Player={key:string,name:string,side:number,bot?:boolean};
export function defaultRoster(mode:string,team:number,name=''):Player[]{
 if(mode==='watch')return [0,1].map(side=>({key:'',name:names[side],side,bot:true}));
 return [{key:'host',name:name||names[team],side:team},{key:'',name:names[1-team]+' · bot',side:1-team,bot:true}]}
export class Match{
 s:any;t:Terrain;
 constructor(seed:number,mode='solo',team=0,level=1,cap=true,roster:Player[]=defaultRoster(mode,team)){
 this.t=new Terrain(seed);this.s={seed,rng:seed,mode,team,level,cap,left:mode==='watch'?0:team,turn:-1,order:[0,0],units:[],crates:[],shots:[],cuts:[],fx:[],ammo:[[999,999,3,999,1,1,2,2],[999,999,3,999,1,1,2,2]],points:[0,0],lava:860,wind:0,round:1,phase:'action',notice:'',held:{}};
 const placed=[0,0];
 for(const p of roster.slice(0,MAX_PLAYERS)){
  const onLeft=p.side===this.s.left,x=onLeft?210+placed[p.side]*175:1390-placed[p.side]*175;placed[p.side]++;
  this.unitFor(p,x,this.t.heights[x]-19)
 }
 this.next()}
 unitFor(p:Player,x:number,y:number){const s=this.s,id=s.units.length;s.units.push({id,side:p.side,x,y,hp:100,vx:0,vy:0,face:p.side===s.left?1:-1,name:p.name,owner:p.key,bot:!!p.bot});return id}
 // mid-match join: drop the new agent on the emptiest free spot of its team's half
 addPlayer(p:Player){let s=this.s,left=p.side===s.left,best=[left?W/4:W*3/4,0],score=-1;
 for(let x=left?100:860;x<=(left?740:1500);x+=20){let y=0;while(y<s.lava&&!this.t.solid(x,y))y++;if(y>=s.lava-30)continue;let d=Math.min(999,...s.units.filter(u=>u.hp).map(u=>Math.hypot(u.x-x,u.y-y)));if(d>score){score=d;best=[x,y-19]}}
 const id=this.unitFor(p,best[0],best[1]);s.notice=p.name+' joins '+names[p.side]+'!';return id}
 load(s:any){this.s=s;this.t=new Terrain(s.seed);for(const [x,y,r] of s.cuts)this.t.cut(x,y,r)}
 get unit(){return this.s.units[this.s.active]}
 next(){let s=this.s;s.turn++;s.round=1+(s.turn>>1);if(s.round>12){s.lava-=25;if(s.cap)for(const u of s.units)u.hp=Math.min(1,u.hp)}if(this.over())return;
 let side=s.turn%2,team=s.units.filter(u=>u.side===side),k=s.order[side]%team.length;while(!team[k].hp)k=(k+1)%team.length;s.order[side]=k+1;s.active=team[k].id;s.wind=Math.round(random(s)*200-100);s.phase='action';s.timer=1800;s.weapon=0;s.angle=42;s.power=.1;s.charge=false;s.fuse=3;s.held={};s.built=false;s.double=false;s.botTime=48+Math.floor(random(s)*36);s.botPlan=null;s.botWalk=0;s.notice='Turn · '+team[k].name+' · '+['Context cleared!','Thinking… almost there.'][side];if(random(s)<.25)s.crates.push({x:90+random(s)*(W-180),y:10,vy:0,kind:random(s)<.5?'hp':'ammo'})}
 over(){let s=this.s;let alive=[0,1].map(side=>s.units.some(u=>u.hp&&u.side===side&&u.y<s.lava));if(alive.every(Boolean))return false;s.phase='end';s.notice=alive[0]?'Codex Merged Forcefully!':alive[1]?'Claude Code Deployed to Prod!':'Draw. Prod went down anyway.';return true}
 walk(u,d){u.face=d;let x=u.x+d*2;if(x<20||x>W-20)return;for(let climb=0;climb<=6;climb++)if(!this.t.solid(x,u.y+17-climb)&&!this.t.solid(x,u.y-climb)){u.x=x;u.y-=climb;return}}
 input(op:string,v?:any){let s=this.s,u=this.unit;if(!['action','retreat'].includes(s.phase)||!u.hp)return;
 if(['left','right','up','down'].includes(op)){s.held[op]=!!v;return}
 if(op==='jump'&&this.t.solid(u.x,u.y+20)){u.vy=v?-360:-295;u.vx=u.face*(v?-128:170);return}
 if(s.phase!=='action')return;
 if(op==='wall'&&!s.built){let x=Math.round(u.x+u.face*46),y=Math.floor(u.y);if(x>10&&x<W-10){while(y<s.lava&&!this.t.solid(x,y))y++;if(y<s.lava&&!s.units.some(a=>a.hp&&Math.abs(a.x-x)<23&&Math.abs(a.y-y+22)<46)){this.cut(x,y,-1);s.built=true}}}
 if(op==='weapon'&&!s.double&&Number.isInteger(v)&&v>=0&&v<8&&s.ammo[u.side][v]>0){s.weapon=v;s.charge=false}
 if(op==='cancelCharge')s.charge=false;
 if(op==='fuse')s.fuse=s.fuse%5+1;
 if(op==='charge'&&![5,6].includes(s.weapon)){s.charge=true;s.power=.1}
 if(op==='release'&&s.charge){s.charge=false;this.fire()}
 if(op==='target'&&[5,6].includes(s.weapon)&&Array.isArray(v)&&v.every(Number.isFinite))this.fire(v)
 }
 cut(x,y,r){let n=this.t.cut(x,y,r);this.s.cuts.push([x,y,r]);this.s.points[this.unit.side]+=Math.round(n/64)}
 boom(x,y,r,d,push=1,skip=-1){let s=this.s;this.cut(x,y,r);s.fx.push({x,y,r,ttl:23,text:''});for(let u of s.units){if(!u.hp||u.id===skip)continue;let dx=u.x-x,dy=u.y-y,dist=Math.hypot(dx,dy),k=1-dist/(r+16);if(k<=0)continue;let damage=Math.round(d*k);u.hp=Math.max(0,u.hp-damage);u.vx+=Math.sign(dx||1)*330*k*push;u.vy-=Math.min(450,125+260*k*push);s.fx.push({x:u.x,y:u.y-22,r:0,ttl:50,text:'−'+damage})}}
 fire(target?:number[]){let s=this.s,u=this.unit,w=s.weapon;if(s.phase!=='action'||s.ammo[u.side][w]<1)return;let angle=s.angle*Math.PI/180,dx=u.face*Math.cos(angle),dy=-Math.sin(angle),speed=120+s.power*820,x=u.x+dx*24,y=u.y-8+dy*24;
 if(w===6&&(!target||target[0]<20||target[0]>W-20||target[1]<20||target[1]>s.lava-24||[-14,0,14].some(k=>this.t.solid(target[0]+k,target[1])||this.t.solid(target[0]+k,target[1]+17))))return;
 if(w===5&&!target)return;if(w>1&&w!==3)s.ammo[u.side][w]--;s.charge=false;s.held={};s.notice=u.name+' · '+weapons[w];s.phase=[1,2,4].includes(w)?'retreat':'flight';s.timer=180;
 let shot=(kind,x,y,vx,vy,ticks)=>s.shots.push({kind,x,y,vx,vy,ticks,age:0});
 if(w<=2)shot(w,x,y,dx*speed,dy*speed,w?s.fuse*60:600);
 if(w===3){for(let n=0;n<380;n+=2){let px=x+dx*n,py=y+dy*n;if(this.t.solid(px,py)||s.units.some(a=>a!==u&&a.hp&&Math.hypot(a.x-px,a.y-py)<18)){this.boom(px,py,18,25,2,u.id);break}if(n%12===0)s.fx.push({x:px,y:py,r:3,ttl:10,text:''})}
 if(!s.double){s.double=true;s.phase='action';s.timer=600;s.notice='Force Push · one more shove'}}
 if(w===4){const lob=100+s.power*580;shot(w,x,y,dx*lob,dy*lob,240);s.notice='rm -rf / · 4 s to boom — run!'}
 if(w===5){for(let n=0;n<5;n++)shot(w,target[0]-150+n*26,Math.max(-180,target[1]-520)-n*30,110,180,510);s.drone={x:target[0]-300,y:Math.max(28,target[1]-480),ttl:110}}
 if(w===6){[u.x,u.y]=target;u.vx=u.vy=0;s.phase='settle'}
 if(w===7){s.torch=240;s.torchHit=[]}
 }
 tick(){const s=this.s;if(s.phase==='end')return;const u=this.unit;
 if(['action','retreat'].includes(s.phase)){if(u.hp){let dir=Number(!!s.held.right)-Number(!!s.held.left);if(dir)this.walk(u,dir);s.angle=Math.max(-65,Math.min(88,s.angle+Number(!!s.held.up)-Number(!!s.held.down)));if(s.charge)s.power=Math.min(1,s.power+.009)}
 if(--s.timer<=0||!u.hp){s.phase='flight';s.charge=false;s.held={}}}
 if(s.torch>0){let a=s.angle*Math.PI/180,dx=u.face*Math.cos(a),dy=-Math.sin(a);if(!u.hp||u.y+Math.max(0,dy)*40+70>s.lava)s.torch=0}if(s.torch>0){let a=s.angle*Math.PI/180,dx=u.face*Math.cos(a),dy=-Math.sin(a);if(s.torch%5===0){this.cut(u.x+dx*20,u.y+dy*20,16);for(let e of s.units)if(e!==u&&e.hp&&!s.torchHit.includes(e.id)&&Math.hypot(e.x-u.x-dx*20,e.y-u.y-dy*20)<30){e.hp=Math.max(0,e.hp-15);s.torchHit.push(e.id)}}u.x=Math.max(18,Math.min(W-18,u.x+dx*.75));u.y+=dy*.75;s.torch--}
 for(let a of s.units){if(!a.hp)continue;let nx=Math.max(15,Math.min(W-15,a.x+a.vx*dt));if(!this.t.solid(nx,a.y))a.x=nx;else a.vx=0;
 a.vy=Math.min(680,a.vy+600*dt);let delta=a.vy*dt,steps=Math.ceil(Math.abs(delta));for(let i=0;i<steps;i++){let ny=a.y+delta/steps;if(this.t.solid(a.x,ny+(delta>=0?18:-16))){a.vy=0;break}a.y=ny}a.vx*=this.t.solid(a.x,a.y+20)?.82:.993;if(Math.abs(a.vx)<.4)a.vx=0;if(a.y+10>=s.lava)a.hp=0}
 for(let c of s.crates){if(!this.t.solid(c.x,c.y+11)){c.vy=Math.min(180,c.vy+5);c.y+=c.vy*dt}else c.vy=0;
 for(let a of s.units)if(a.hp&&!c.used&&Math.hypot(a.x-c.x,a.y-c.y)<33){c.used=true;let text;
  if(c.kind==='hp'){const gain=Math.min(100,a.hp+35)-a.hp;a.hp+=gain;text='+'+gain+' HP';s.notice=a.name+' · med kit '+text}
  else{for(const w of LIMITED)s.ammo[a.side][w]++;text='+1 ammo';s.notice=a.name+' · ammo crate: +1 to '+LIMITED.map(w=>weapons[w]).join(', ')}
  s.fx.push({x:a.x,y:a.y-22,r:0,ttl:50,text})}}
 s.crates=s.crates.filter(c=>!c.used&&c.y<s.lava);
 const pending=s.shots;s.shots=[];for(let b of pending)this.projectile(b);
 if(s.drone&&--s.drone.ttl>0)s.drone.x+=4;else s.drone=null;
 s.fx=s.fx.filter(f=>--f.ttl>0);if(s.phase==='flight'&&!s.shots.length&&!s.torch)s.phase='settle';
 if(s.phase==='settle'&&!s.fx.length&&!s.units.some(a=>a.hp&&(Math.abs(a.vx)>.5||Math.abs(a.vy)>.5||!this.t.solid(a.x,a.y+20))))this.next()
 }
 projectile(b){let s=this.s,k=b.kind,bounce=[1,2,4].includes(k);b.age++;b.ticks--;b.vx+=s.wind*(k===0?1:k===5?.5:0)*dt;b.vy+=600*dt;let steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/3)),impact=false;
 for(let j=0;j<steps;j++){let x=b.x+b.vx*dt/steps,y=b.y+b.vy*dt/steps;if(this.t.solid(x,y)){if(bounce){let nx=0,ny=0;for(let i=-3;i<=3;i++)for(let q=-3;q<=3;q++)if(!this.t.solid(x+i,y+q)){nx+=i;ny+=q}let n=Math.hypot(nx,ny);if(n){nx/=n;ny/=n}else ny=-1;let dot=b.vx*nx+b.vy*ny;const e=k===4?.3:.6;b.vx=e*(b.vx-2*dot*nx);b.vy=e*(b.vy-2*dot*ny)}else impact=true;break}b.x=x;b.y=y;if(!bounce&&s.units.some(a=>a.hp&&(a.id!==s.active||b.age>8)&&Math.hypot(a.x-x,a.y-y)<17)){impact=true;break}}
 if(b.x<0||b.x>=W||b.y>=s.lava)return;if(!impact&&b.ticks>0){s.shots.push(b);return}let r=[42,48,35,0,75,32,0,0,22][k],d=[45,50,30,0,75,30,0,0,18][k];this.boom(b.x,b.y,r,d);
 if(k===2)for(let n=-2;n<=2;n++)s.shots.push({kind:8,x:b.x,y:b.y-5,vx:n*135,vy:-180-Math.abs(n)*18,ticks:170,age:0})
 }
}

import {Match,dt} from '../core/StateMachine';
import {random} from '../core/PRNG';
export function plan(m:Match){let s=m.s,u=m.unit,allies=s.units.filter(a=>a.hp&&a.side===u.side);
 const visible=(e)=>{for(let i=1;i<40;i++)if(m.t.solid(u.x+(e.x-u.x)*i/40,u.y+(e.y-u.y)*i/40))return false;return true};
 let enemies=s.units.filter(e=>e.hp&&e.side!==u.side).map(e=>({e,score:(100-e.hp)*.5+(e.y>s.lava-90?45:0)+(visible(e)?30:0)})).sort((a,b)=>b.score-a.score);
 for(let {e} of enemies){let best:any=null;for(let frames=36;frames<=270;frames+=9){let t=frames*dt,vx=(e.x-u.x)/t-s.wind*t/2,vy=(e.y-u.y+8)/t-300*t,power=(Math.hypot(vx,vy)-120)/820,angle=Math.atan2(-vy,Math.abs(vx))*180/Math.PI;if(power<.1||power>1||angle>88||angle< -65)continue;
 let x=u.x+Math.sign(vx)*20,y=u.y-18;for(let n=0;n<frames+35;n++){vx+=s.wind*dt;vy+=600*dt;x+=vx*dt;y+=vy*dt;if(m.t.solid(x,y)||Math.hypot(e.x-x,e.y-y)<17)break}
 let miss=Math.hypot(x-e.x,y-e.y);if(miss<48&&(!best||miss<best.miss)&&!allies.some(a=>Math.hypot(a.x-x,a.y-y)<57))best={angle,power,face:Math.sign(e.x-u.x),w:0,miss,target:[e.x,e.y]}}
 if(best)return best}
 let e=enemies[0]?.e??u;let sky=true;for(let y=0;y<e.y;y+=5)if(m.t.solid(e.x,y))sky=false;
 return {angle:45,power:.65,face:Math.sign(e.x-u.x)||1,w:sky&&s.ammo[u.side][5]?5:visible(e)&&Math.abs(e.x-u.x)<250?3:1,target:[e.x,e.y],miss:0}
}
export function bot(m:Match){let s=m.s;if(s.phase!=='action')return;if(!s.botPlan){
 const u=m.unit;
 if(!s.route){
  const crates=s.crates.filter(c=>Math.abs(c.x-u.x)<330&&c.y<s.lava-25&&(c.kind!=='hp'||u.hp<100));
  const score=c=>Math.abs(c.x-u.x)-(c.kind==='hp'&&u.hp<60?160:c.kind==='gold'?100:0);
  crates.sort((a,b)=>score(a)-score(b));
  const goal=crates[0];
  s.route={x:goal?.x??u.x+(u.x<800?64:-64),time:goal?165:32,loot:!!goal};
 }
 const r=s.route,dir=Math.sign(r.x-u.x);
 if(r.time-->0&&(!r.loot||s.crates.some(c=>c.x===r.x))){
  if(Math.abs(r.x-u.x)<8){if(r.loot)return}
  else{
   let y=u.y;
   while(y<s.lava&&!m.t.solid(u.x+dir*12,y))y+=4;
   if(y<s.lava-12&&y-u.y<85){
    const x=u.x;m.walk(u,dir);
    if(u.x===x)m.input('jump',false);
    return;
   }
  }
 }
 s.botPlan=plan(m);
 const options=[3,6].filter(w=>s.ammo[u.side][w]);
 if(options.length&&random(s)<.35)s.botPlan.w=options[Math.floor(random(s)*options.length)];
 if(!s.ammo[u.side][s.botPlan.w])s.botPlan.w=0;
 s.botWalk=0;
}let p=s.botPlan;m.unit.face=p.face;if(s.botWalk-->0){m.walk(m.unit,p.face);return}s.angle+=(p.angle-s.angle)*.12;if(--s.botTime>0)return;
 let error=[.14,.05,.01][s.level];s.angle=p.angle+(random(s)*2-1)*error*57;s.power=Math.min(1,Math.max(.1,p.power*(1+(random(s)*2-1)*error)));s.weapon=p.w;m.fire(p.target);s.botTime=35}

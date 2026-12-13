import {Match,names} from '../core/StateMachine';
import {W,H} from '../physics/Terrain';
import {drawAmmo,shotAngle} from './Sprites';
import {P,drawSprite} from './Pixel';
// The scene is drawn into a low-res buffer (1 buffer px = PX css px) and upscaled without smoothing for a pixel-art look.
// Text and health bars go on top at full resolution so they stay readable. Particles, shake, dust and parallax are
// purely visual and live here, never in the match state (which must stay deterministic and network-synced).
const PX=2,hash=(n:number)=>{let t=Math.imul(n^0x9e3779b9,0x85ebca6b);t^=t>>>13;t=Math.imul(t,0xc2b2ae35);return ((t^t>>>16)>>>0)/4294967296};
type Part={x:number,y:number,vx:number,vy:number,life:number,max:number,size:number,color:string,kind:'debris'|'spark'|'smoke'|'ember'};
const SKY=['#0f0e1c','#161430','#1f1a3d','#2b2150','#3b2d5c','#55356a','#753f72','#9a4d74','#c2607a','#e0806b'];
export class Arena{
 canvas=document.querySelector('#arena') as HTMLCanvasElement;c=this.canvas.getContext('2d')!;buf=document.createElement('canvas');b=this.buf.getContext('2d')!;
 x=800;y=450;zoom=1;manual=false;sc=1;ox=0;oy=0;
 parts:Part[]=[];pose:Record<number,number[]>={};seen=new Map<string,number>();shake=0;time=0;last=0;sky?:HTMLCanvasElement;skyKey='';dust=Array.from({length:42},(_,i)=>({x:hash(i)*1e3,y:hash(i+99)*1e3,s:.4+hash(i+7)}));scan?:CanvasPattern|null;
 calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 point(x,y){let r=this.canvas.getBoundingClientRect();return [(x-r.left-this.ox)/this.sc,(y-r.top-this.oy)/this.sc]}
 draw(m:Match){let el=this.canvas,c=this.c,r=el.getBoundingClientRect(),width=Math.round(r.width),height=Math.round(r.height);if(!width||!height)return;let dpi=Math.min(2,devicePixelRatio);if(el.width!==Math.round(width*dpi)||el.height!==Math.round(height*dpi)){el.width=Math.round(width*dpi);el.height=Math.round(height*dpi)}
 const now=performance.now(),dt=Math.min(.05,this.last?(now-this.last)/1000:0);this.last=now;this.time+=dt;
 let s=m.s,u=m.unit,focus=s.shots[0]??u;if(!this.manual){this.x+=(focus.x-this.x)*.09;this.y+=(focus.y-this.y)*.09}
 let scale=this.sc=Math.max(width/W,height/H)*this.zoom;this.ox=Math.min(0,Math.max(width-W*scale,width/2-this.x*scale));this.oy=Math.min(0,Math.max(height-H*scale,height/2-this.y*scale));
 const bw=Math.ceil(width/PX),bh=Math.ceil(height/PX);if(this.buf.width!==bw||this.buf.height!==bh){this.buf.width=bw;this.buf.height=bh}
 this.shake=this.calm?0:this.shake*Math.pow(.004,dt);const sx=(Math.random()-.5)*this.shake,sy=(Math.random()-.5)*this.shake;
 const b=this.b;b.imageSmoothingEnabled=false;b.setTransform(1,0,0,1,0,0);this.backdrop(b,bw,bh,s.wind,dt);
 const k=scale/PX,left=-this.ox/scale,right=left+width/scale;b.setTransform(k,0,0,k,(this.ox+sx)/PX,(this.oy+sy)/PX);
 b.drawImage(m.t.canvas,0,0);
 // agents
 for(const a of s.units){if(!a.hp){if(a.y<s.lava)drawSprite(b,'grave',a.x,a.y+19,22);continue}
  const ground=m.t.solid(a.x,a.y+20),moving=Math.abs(a.vx)>.5||a===u&&(s.held.left||s.held.right),bob=ground?Math.round(Math.sin(this.time*(moving?14:3)+a.id)*(moving?1.5:1)):0;
  this.pose[a.id]=[bob,ground?1:1.12]}
 if(u?.hp&&s.phase!=='end'){const rad=s.angle*Math.PI/180,dx=u.face*Math.cos(rad),dy=-Math.sin(rad);
  if(['action','retreat'].includes(s.phase)){const marching=(this.time*24)%10;b.fillStyle=P.cream;for(let i=0;i<6;i++){const d=26+i*10+marching;b.fillRect(Math.round(u.x+dx*d)-2,Math.round(u.y-8+dy*d)-2,4,4)}
   const cx=u.x+dx*96,cy=u.y-8+dy*96;b.fillStyle=P.gold;b.fillRect(cx-8,cy-2,5,4);b.fillRect(cx+3,cy-2,5,4);b.fillRect(cx-2,cy-8,4,5);b.fillRect(cx-2,cy+3,4,5)}
  if(s.charge)for(let i=0;i<10;i++){if(i>=Math.round(s.power*10))break;const d=24+i*7;b.fillStyle=i<4?P.mint:i<7?P.gold:P.coral;b.fillRect(Math.round(u.x+dx*d)-3,Math.round(u.y-8+dy*d)-3-i*.4,6,6+i*.8)}
  if(s.phase==='action'&&s.weapon!==3)drawAmmo(b,s.weapon,u.x+dx*17,u.y-8+dy*17,[0,5,7].includes(s.weapon)?Math.atan2(dy,dx):0,.62);
  drawSprite(b,'arrow',u.x,u.y-54+Math.round(Math.sin(this.time*5)*3),16)}
 if(s.torch>0&&u?.hp){let rad=s.angle*Math.PI/180;drawAmmo(b,7,u.x+u.face*Math.cos(rad)*18,u.y-Math.sin(rad)*18,Math.atan2(-Math.sin(rad),u.face*Math.cos(rad)),1.1+(s.torch%6)*.03);if(Math.random()<.6)this.emit(u.x+u.face*Math.cos(rad)*34,u.y-Math.sin(rad)*34,'spark',1)}
 // crates (with a parachute while falling)
 for(const q of s.crates){if(q.vy>0){b.fillStyle=P.cream;b.beginPath();b.arc(q.x,q.y-34,18,Math.PI,0);b.fill();b.fillStyle=P.coral;b.fillRect(q.x-6,q.y-52,12,18);b.fillStyle=P.ink;b.fillRect(q.x-18,q.y-35,36,2);b.fillRect(q.x-17,q.y-34,1,24);b.fillRect(q.x+16,q.y-34,1,24)}drawSprite(b,q.kind==='hp'?'hp':'ammo',q.x,q.y+11,22)}
 // projectiles with trails
 for(const p of s.shots){drawAmmo(b,p.kind,p.x,p.y,shotAngle(p),p.kind===4?1.2:1);if([0,5].includes(p.kind))this.emit(p.x-p.vx*.02,p.y-p.vy*.02,'smoke',1,.5);else if([1,2,4].includes(p.kind)&&Math.random()<.35)this.emit(p.x,p.y-8,'spark',1,.4)}
 if(s.drone)drawSprite(b,'drone',s.drone.x+25,s.drone.y+12,60,false);
 // explosions → one-off bursts (keyed by position, since the synced state object is replaced every few frames)
 for(const f of s.fx){if(f.text)continue;const key=Math.round(f.x)+':'+Math.round(f.y)+':'+f.r;if(!this.seen.has(key)){this.seen.set(key,now);this.burst(f.x,f.y,f.r)}
  const t=1-f.ttl/23;if(f.r>4){if(t<.3){b.fillStyle=P.cream;b.beginPath();b.arc(f.x,f.y,f.r*(.6+t),0,7);b.fill()}b.strokeStyle=t<.5?P.gold:P.orange;b.lineWidth=4*(1-t)+1;b.beginPath();b.arc(f.x,f.y,Math.max(1,f.r*(.4+t*1.1)),0,7);b.stroke()}else{b.fillStyle=P.lime;b.fillRect(f.x-2,f.y-2,4,4)}}
 for(const [key,t] of this.seen)if(now-t>3000)this.seen.delete(key);
 this.particles(b,m,dt);
 this.lava(b,s.lava,left,right,dt);
 // dust drifting with the wind, in buffer space
 b.setTransform(1,0,0,1,0,0);b.fillStyle='rgba(244,233,201,.45)';for(const d of this.dust){d.x=(d.x+(s.wind*.35+8)*d.s*dt+1e4)%1e3;d.y=(d.y+Math.sin(this.time+d.s*9)*6*dt+1e3)%1e3;b.fillRect(Math.round(d.x/1e3*bw),Math.round(d.y/1e3*bh),d.s>1?2:1,1)}
 // upscale
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.drawImage(this.buf,0,0,bw,bh,0,0,bw*PX*dpi,bh*PX*dpi);
 // full-res overlays in world space
 c.setTransform(dpi*scale,0,0,dpi*scale,dpi*(this.ox+sx),dpi*(this.oy+sy));c.textAlign='center';c.lineJoin='round';
 for(const a of s.units){if(!a.hp)continue;const x=a.x,y=a.y,col=a.side?P.orange:P.mint,[bob,sy]=this.pose[a.id]??[0,1];
  // agents are drawn at full resolution so the original icons stay crisp
  if(a.side)drawSprite(c,'claude',x,y+19+bob,46,a.face<0,sy);else drawSprite(c,'codex',x,y+23+bob,48,false,sy);
  c.fillStyle=P.ink;c.fillRect(x-18,y-33,36,7);c.fillStyle=P.night;c.fillRect(x-17,y-32,34,5);c.fillStyle=a.hp>50?col:a.hp>25?P.gold:P.coral;c.fillRect(x-17,y-32,34*a.hp/100,5);c.fillStyle=P.ink;for(let i=1;i<4;i++)c.fillRect(x-17+i*8.5,y-32,1,5);
  const label=a===u&&a.bot&&s.botPlan?a.name+' · thinking…':a.name??names[a.side];c.font=(a===u?'bold 13px':'bold 11px')+' ui-monospace,Menlo,monospace';c.lineWidth=4;c.strokeStyle=P.ink;c.strokeText(label,x,y-38);c.fillStyle=a===u?P.cream:col;c.fillText(label,x,y-38)}
 for(const f of s.fx){if(!f.text)continue;const age=50-f.ttl,pop=age<6?1+(6-age)*.08:1;c.save();c.translate(f.x,f.y-age*.7);c.scale(pop,pop);c.font='900 18px ui-monospace,Menlo,monospace';c.lineWidth=5;c.strokeStyle=P.ink;c.strokeText(f.text,0,0);c.fillStyle=age%8<4?P.gold:P.coral;c.fillText(f.text,0,0);c.restore()}
 // screen: vignette + faint scanlines
 c.setTransform(dpi,0,0,dpi,0,0);const g=c.createRadialGradient(width/2,height/2,Math.min(width,height)*.35,width/2,height/2,Math.max(width,height)*.75);g.addColorStop(0,'rgba(15,14,28,0)');g.addColorStop(1,'rgba(15,14,28,.55)');c.fillStyle=g;c.fillRect(0,0,width,height);
 if(this.scan===undefined){const p=document.createElement('canvas');p.width=1;p.height=3;const x=p.getContext('2d');if(x){x.fillStyle='rgba(0,0,0,.13)';x.fillRect(0,0,1,1)}this.scan=c.createPattern(p,'repeat')}if(this.scan){c.fillStyle=this.scan;c.fillRect(0,0,width,height)}
 }
 backdrop(b:CanvasRenderingContext2D,bw:number,bh:number,wind:number,dt:number){
  const key=bw+'x'+bh;if(this.skyKey!==key){this.skyKey=key;const sky=this.sky=document.createElement('canvas');sky.width=bw;sky.height=bh;const x=sky.getContext('2d');
   if(x){const img=x.createImageData(bw,bh),rgb=SKY.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));for(let j=0;j<bh;j++){const t=j/bh*(SKY.length-1),band=Math.floor(t),f=t-band;for(let i=0;i<bw;i++){const thr=.5+[0,.5,.75,.25][(i&1)+(j&1)*2]*.5,c=rgb[Math.min(SKY.length-1,band+(f>thr?1:0))],o=(j*bw+i)*4;img.data[o]=c[0];img.data[o+1]=c[1];img.data[o+2]=c[2];img.data[o+3]=255}}x.putImageData(img,0,0)}}
  b.drawImage(this.sky!,0,0);
  const px=this.ox/PX,py=this.oy/PX;
  for(let i=0;i<70;i++){const x=(hash(i)*bw*1.2+px*.04+bw*1.2)%(bw*1.2),y=hash(i+300)*bh*.55,tw=Math.sin(this.time*(1+hash(i+600)*3)+i);if(tw<-.6)continue;b.fillStyle=tw>.7?P.cream:P.lilac;b.fillRect(Math.round(x),Math.round(y),hash(i+900)>.9?2:1,1)}
  const mx=Math.round(bw*.74+px*.05),my=Math.round(bh*.2+py*.05),mr=Math.max(6,Math.round(bh*.08));
  for(let i=3;i>0;i--){b.fillStyle=`rgba(255,207,92,${.05*i})`;b.beginPath();b.arc(mx,my,mr*(1+i*.45),0,7);b.fill()}
  b.fillStyle=P.cream;b.beginPath();b.arc(mx,my,mr,0,7);b.fill();b.fillStyle='#e2cf9f';b.fillRect(mx-mr*.4,my-mr*.3,mr*.3,mr*.25);b.fillRect(mx+mr*.15,my+mr*.2,mr*.35,mr*.25);b.fillRect(mx-mr*.1,my+mr*.5,mr*.18,mr*.15);
  const ridge=(p:number,base:number,amp:number,seed:number,color:string)=>{b.fillStyle=color;b.beginPath();b.moveTo(0,bh);for(let x=0;x<=bw+4;x+=3){const u=x-px*p;b.lineTo(x,Math.round(bh*base+py*p+Math.sin(u*.011+seed)*bh*amp+Math.sin(u*.029+seed*2)*bh*amp*.45+Math.sin(u*.071+seed)*bh*amp*.15))}b.lineTo(bw,bh);b.fill()};
  ridge(.12,.56,.07,1,'#2b2150');ridge(.25,.64,.06,4,'#231b42');
  // distant server racks with blinking LEDs
  const step=24,off=px*.42,shift=((off%step)+step)%step,first=Math.floor(off/step);
  for(let i=-1;i<bw/step+2;i++){const id=i-first,hgt=Math.round(bh*(.06+hash(id)*.11)),x=Math.round(i*step+shift),top=Math.round(bh*.8+py*.42)-hgt,w=step-5;b.fillStyle='#1a1533';b.fillRect(x,top,w,hgt+bh);b.fillStyle='#120f26';b.fillRect(x+w-2,top,2,hgt+bh);
   for(let j=0;j<hgt/6-1;j++){const on=Math.sin(this.time*(1+hash(id*31+j)*4)+j)>.1;if(!on)continue;b.fillStyle=[P.mint,P.coral,P.gold,P.lilac][Math.floor(hash(id*7+j)*4)];b.fillRect(x+3+Math.floor(hash(id+j)*(w-6)),top+4+j*6,1,1)}}
  const fog=b.createLinearGradient(0,bh*.55,0,bh);fog.addColorStop(0,'rgba(117,63,114,0)');fog.addColorStop(1,'rgba(117,63,114,.38)');b.fillStyle=fog;b.fillRect(0,bh*.55,bw,bh*.45)}
 lava(b:CanvasRenderingContext2D,level:number,left:number,right:number,dt:number){const t=this.time,wave=(x:number)=>level+Math.round(Math.sin(x*.04+t*2.2)*3+Math.sin(x*.013-t)*2);
  const glow=b.createLinearGradient(0,level-90,0,level);glow.addColorStop(0,'rgba(255,94,91,0)');glow.addColorStop(1,'rgba(255,94,91,.3)');b.fillStyle=glow;b.fillRect(left,level-90,right-left,90);
  const band=(dy:number,color:string)=>{b.fillStyle=color;b.beginPath();b.moveTo(left,H+10);for(let x=Math.floor(left/6)*6;x<=right+6;x+=6)b.lineTo(x,wave(x)+dy);b.lineTo(right+6,H+10);b.fill()};
  band(-3,P.gold);band(0,P.coral);band(14,P.crimson);band(40,'#7a2246');
  for(let i=0;i<10;i++){const ph=(t*.5+hash(i))%1,x=hash(i+40)*W,y=level+18-ph*16;if(x<left-10||x>right+10)continue;b.fillStyle=P.gold;b.fillRect(x-2,y-2,4*(1-ph)+1,4*(1-ph)+1)}
  if(Math.random()<dt*14)this.emit(left+Math.random()*(right-left),level-2,'ember',1)}
 emit(x:number,y:number,kind:Part['kind'],n:number,power=1){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(kind==='debris'?160+Math.random()*260:kind==='spark'?120+Math.random()*220:kind==='ember'?20:15)*power;
  this.parts.push({x,y,vx:Math.cos(a)*v,vy:kind==='ember'?-30-Math.random()*40:Math.sin(a)*v-(kind==='debris'?160:0),life:0,max:kind==='smoke'?.9+Math.random()*.6:kind==='ember'?1.6:kind==='spark'?.35+Math.random()*.3:1.4+Math.random(),size:kind==='smoke'?8+Math.random()*8:kind==='debris'?3+Math.floor(Math.random()*3):3,
   color:kind==='debris'?[P.soil,P.clay,'#3d2621',P.mint,P.stone][Math.floor(Math.random()*5)]:kind==='spark'?[P.gold,P.orange,P.cream][Math.floor(Math.random()*3)]:kind==='ember'?P.gold:'#8a7fa8',kind})}
  if(this.parts.length>900)this.parts.splice(0,this.parts.length-900)}
 burst(x:number,y:number,r:number){if(r<=4){this.emit(x,y,'spark',2,.5);return}this.emit(x,y,'debris',Math.round(r*.9));this.emit(x,y,'spark',Math.round(r*.6));this.emit(x,y,'smoke',8,.8+r/60);this.shake=Math.min(22,this.shake+r*.32)}
 particles(b:CanvasRenderingContext2D,m:Match,dt:number){const alive:Part[]=[];
  for(const p of this.parts){p.life+=dt;if(p.life>=p.max)continue;const f=p.life/p.max;
   if(p.kind==='debris'){p.vy+=700*dt;const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;if(m.t.solid(nx,ny)){p.vx*=.3;p.vy*=-.25;if(Math.abs(p.vy)<30){p.vx=p.vy=0}}else{p.x=nx;p.y=ny}}
   else if(p.kind==='spark'){p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96}
   else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=(p.kind==='smoke'?24:4)*dt;p.vx*=.98}
   b.globalAlpha=p.kind==='smoke'?.55*(1-f):p.kind==='debris'?Math.min(1,(1-f)*3):1-f*.6;b.fillStyle=p.color;const sz=p.kind==='smoke'?p.size*(1+f*2.5):p.size;b.fillRect(Math.round(p.x-sz/2),Math.round(p.y-sz/2),sz,sz);alive.push(p)}
  b.globalAlpha=1;this.parts=alive}
}

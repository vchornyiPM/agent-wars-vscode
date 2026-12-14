type Paint=CanvasRenderingContext2D;
function oval(c:Paint,x:number,y:number,w:number,h:number,color:string|CanvasGradient){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function shape(c:Paint,path:string,color:string|CanvasGradient){
 c.fillStyle=color;c.fill(new Path2D(path));
}
function fade(c:Paint,y:number,end:number,...colors:string[]){
 const g=c.createLinearGradient(0,y,0,end);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
// The landscape uses its own repeatable sequence, independent of the match.
function scenery(c:Paint){
 let seed=29;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 c.fillStyle=fade(c,0,520,'#212760','#6355b0','#d975ac','#ffaf80','#ffe59f','#9079bd');
 c.fillRect(0,0,1600,900);
 const glow=c.createRadialGradient(1030,305,5,1030,305,500);
 glow.addColorStop(0,'#ffecad');glow.addColorStop(1,'#ff977000');
 c.fillStyle=glow;c.fillRect(0,0,1600,850);
 for(let i=0;i<230;i++){
  const x=rand()*1600,y=rand()*260,r=rand()*1.6;
  oval(c,x,y,r,r,'#fff6df99');
  if(i%18===0){oval(c,x,y,.8,6,'#fff');oval(c,x,y,5,.8,'#fff')}
 }
 c.save();c.translate(1090,158);c.rotate(-.29);
 const ring=(front:boolean)=>{
  for(const [radius,width,color] of [[221,18,'#ffcfba66'],[205,4,'#ffe9c9'],[242,2,'#fff5dbbb']] as const){
   c.beginPath();c.ellipse(0,0,radius,radius*.18,0,front?0:Math.PI,front?Math.PI:2*Math.PI);
   c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
 };
 ring(false);
 oval(c,0,0,112,112,fade(c,-112,112,'#fff3c6','#ffa197','#d86599','#8855a3'));
 c.save();c.clip();
 for(let i=0;i<36;i++)oval(c,0,rand()*220-110,145,rand()*5,'#fff4bf22');
 c.restore();ring(true);c.restore();
 oval(c,837,125,17,17,fade(c,108,142,'#fff3cc','#ff909b'));
 for(let i=0;i<32;i++){
  const x=rand()*1600,y=160+rand()*200,w=30+rand()*155;
  c.save();c.translate(x,y);c.scale(w/100,w/100);
  shape(c,'M-130 0 Q-90 -4 -52 -5 Q-42 -19 -20 -15 Q-1 -49 27 -21 Q49 -25 61 -8 L120 0Z',fade(c,-33,1,'#ffdfb6bf','#ffc2c422'));c.restore();
 }
 for(let layer=0;layer<3;layer++){
  const base=365+layer*52;
  for(let x=-100;x<1860;x+=110+rand()*150){
   const h=55+rand()*88+Math.abs(x-850)*.12,w=140+rand()*150;
   c.save();c.translate(x,base-h);c.scale(w/200,h/200);
   shape(c,'M-240 204L-113 107 -89 101 -65 60 -49 57 0 0 46 64 62 68 107 135 220 204V600H-240Z',
     fade(c,0,210,...[['#8964ad','#ffb49a'],['#645098','#b385b6'],['#393c78','#7664a0']][layer]));
   shape(c,'M0 0L46 64 62 68 107 135 220 204 62 147 12 74 25 86 -5 39Z','#332e733d');
   if(!layer)shape(c,'M-65 60L-49 57 0 0 46 64 16 42 21 59 -4 30 -25 63 -23 44Z','#ffdebaaa');
   c.restore();
  }
 }
 for(let i=0;i<2;i++){
  c.fillStyle=fade(c,340,590,i?'#202656':'#494580','#292558');
  c.beginPath();c.moveTo(0,900);
  for(let x=0;x<=1620;x+=7){
   const y=462+48*i+35*Math.sin(x*.009+i)-.12*Math.abs(x-800);
   const h=rand()**3*(i?96:62)+9;
   c.lineTo(x-10,y);for(let j=2;j>=0;j--){c.lineTo(x-h*(.18-j*.02),y-h*j*.24);c.lineTo(x,y-h*(.55+j*.225));c.lineTo(x+h*(.18-j*.02),y-h*j*.24)}
   c.lineTo(x+10,y);
  }
  c.lineTo(1620,900);c.fill();
 }
}

// A tiny airborne CI service. The banner trails behind the wing beat.
function courier(c:Paint,t:number,zoom:number){
 const flap=Math.sin(t*5);
 c.save();c.translate((t*68+535)%2080-170,141+24*Math.sin(t*1.1));c.scale(zoom,zoom);c.rotate(.06*Math.cos(t));
 c.strokeStyle='#ffdea6';c.lineWidth=2;c.beginPath();c.moveTo(-26,4);c.lineTo(-60,12);c.stroke();
 c.save();c.translate(-60,12);c.rotate(.07*Math.sin(t*3));
 shape(c,'M0 -15H-159L-148 0 -159 15H0Z','#352660');
 c.fillStyle='#ffdfab';c.font='bold 16px monospace';c.fillText(['CI: RUNNING…','99% FOREVER','WORKS LOCALLY','1 TEST FLAKY'][Math.floor(t/5)%4],-139,5);c.restore();
 const tip=-21+flap*43;
 shape(c,`M-8 0 Q-14 -14 10 ${tip-17} L24 ${tip} Q8 ${tip} 11 2Z`,'#643576');
 shape(c,'M-61 -6Q-23 4 -8 -9L10 -10 19 -23 7 -39 31 -30Q43 -30 45 -20L76 -11 37 -9Q22 21 -10 11Z','#43275f');
 shape(c,'M39 -19L76 -11 37 -9Z','#ffbc66');
 oval(c,34,-22,5,6,'#fff');oval(c,36,-21,2.4,3,'#211943');
 shape(c,`M-13 6 Q-25 ${tip} -71 ${tip-12} Q-51 ${tip+7} -53 ${tip+20} Q-32 ${tip+12} -13 9Z`, '#a64c82');
 shape(c,`M-12 5 Q-29 ${tip-8} -71 ${tip-12} Q-34 ${tip+4} -12 10Z`,'#43275f');
 shape(c,'M-5 11H14L11 31H-2Z','#fff2dd');c.fillStyle='#4b2a57';c.fillRect(-7,10,23,5);c.fillRect(-3,19,15,7);
 c.restore();
}

function landscape(c:Paint,id:number){
 if(!id)return scenery(c);
 let seed=93+id;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const colors=[[],['#136598','#55dabb','#fff9aa','#125451'],['#111337','#5d3697','#fe699d','#231e50'],
 ['#071c4c','#135984','#75ddf4','#658ce0'],['#287cd0','#61d8ff','#fff3b6','#1672ad'],['#391033','#a52749','#ff8329','#541736']][id];
 c.fillStyle=fade(c,0,620,...colors);c.fillRect(0,0,1600,900);
 const sun=id===4?510:1100;
 const halo=c.createRadialGradient(sun,157,48,sun,157,320);
 halo.addColorStop(0,id===3?'#aafcff77':'#ffce8088');halo.addColorStop(1,'#ffb98900');
 c.fillStyle=halo;c.fillRect(0,0,1600,570);
 if(id!==3)oval(c,sun,157,id===2?124:91,id===2?124:91,fade(c,55,260,'#fffed6',id===2?'#ff3e80':'#ffcc7b'));
 if(id===2||id===3)for(let i=0;i<190;i++)oval(c,rand()*1600,rand()*300,1.3,1.3,'#ebffffbb');
 if(id===3){
  for(let j=0;j<3;j++){
   c.fillStyle=fade(c,0,215,'#40e5ff00',j===2?'#ba92ff44':'#17ffbd66','#3cffbe00');
   for(let x=0;x<1600;x+=3){
    const y=95+55*Math.sin(x/202+j)+30*Math.cos(x/87+j);
    c.fillRect(x,y-130,3,y+rand()*30);
   }
  }
  oval(c,1140,126,56,56,'#ecffff');
 }
 if(id!==2)for(let i=0;i<24;i++){
  const x=rand()*1600,y=70+rand()*228;
  oval(c,x,y,40+rand()*135,2+rand()*8,'#fff7dd36');
  oval(c,x+35,y-10,15+rand()*65,11,'#fff7dd24');
 }
 if(id===2){
  for(let j=0;j<6;j++){c.fillStyle='#ab4985';c.fillRect(sun-125,161+j*19,250,2+j*1.6)}
  for(let d=0;d<3;d++)for(let x=-15;x<1610;){
   const w=30+rand()*88,y=143+90*d+rand()*190;
   c.fillStyle=['#644085','#382956','#171a3c'][d];c.fillRect(x,y,w,800);
   c.fillRect(x+w*.3,y-17,w*.55,20);c.fillRect(x+w*.42,y-52,2,45);
   const neon=rand()<.5?'#56f8ff':'#ff60bb';
   oval(c,x+w*.42,y-53,3,3,neon);
   c.fillStyle=neon;c.fillRect(x+4,y,2,66);
   for(let i=12;i<w-9;i+=12)for(let k=y+12;k<530;k+=15){
    c.fillStyle=rand()<.3?neon+'99':'#08093445';c.fillRect(x+i,k,6,6);
   }
   if(d===1&&w>76){
    c.fillStyle='#1b1636';c.fillRect(x,y+15,74,37);c.fillStyle=neon;c.font='bold 22px monospace';
    c.fillText(rand()<.5?'404':'npm',x+11,y+41);
   }
   x+=w+rand()*9;
  }
  c.save();c.translate(420,65);c.strokeStyle='#ff7467';c.lineWidth=7;
  c.stroke(new Path2D('M0 0L-8 119 -62 350M0 0L8 119 62 350M-28 214H28L-44 285H44L-28 214M-13 142L28 214M13 142L-28 214'));
  for(const [w,y] of [[48,115],[86,207]]){
   c.fillStyle='#261d46';c.fillRect(-w/2,y,w,19);c.fillStyle='#ffca81';c.fillRect(-w/2,y+5,w,5);
  }
  c.restore();return;
 }
 for(let layer=0;layer<3;layer++){
  const shades=[[],['#42a49e','#197474','#114756'],[],['#91ccfc','#507bbf','#264b82'],['#6ecabc','#2e9ea6','#196589'],['#ba4855','#82324c','#461632']][id];
  for(let x=-120;x<1850;x+=100+rand()*240){
   const y=145+layer*90+rand()*128+(id===4?70:0);
   c.save();c.translate(x,y);c.scale(.65+rand(),.72+rand()*.65);
   c.fillStyle=shades[layer];
   if(id===1||id===4){
    shape(c,'M-180 330 Q-64 245 -63 70 Q-60 -3 -12 0 Q54 -15 64 95 Q96 270 198 330V900H-180Z',c.fillStyle);
    shape(c,'M-10 0 Q55 0 64 95 L103 306 4 200 30 88Z','#0a455634');
    if(id===1&&layer===1){
     c.fillStyle='#9fffe39c';c.fillRect(-42,45,17,280);c.fillRect(-21,45,4,270);
    }
    for(let i=0;i<13;i++)oval(c,rand()*110-55,rand()*21,26,22,shades[layer]);
   }else{
    shape(c,'M-295 285L-120 116 -84 102 0 0 56 73 83 88 122 149 310 280V900H-295Z',c.fillStyle);
    shape(c,'M0 0L56 73 83 88 122 149 310 280 71 181 28 76 41 98Z','#140c483f');
    if(id===3)shape(c,'M-84 102L0 0 56 73 83 88 49 75 55 96 4 42 -35 93 -27 63Z','#e7fcff');
   }
   c.restore();
  }
 }
 if(id===5){
  c.save();c.translate(620,179);
  shape(c,'M-500 375L-198 159 -68 0H63L188 142 530 375Z',fade(c,0,322,'#a63332','#2c1331'));
  shape(c,'M-68 0H63L104 50 42 17 74 119 15 31 -15 67 -8 19 -121 108Z','#ff651e');
  oval(c,0,0,69,9,'#ffe381');
  for(let i=0;i<50;i++)oval(c,rand()*170-85,-rand()*150,2,4,'#ffd749');
  c.restore();
 }
 if(id===4){
  c.fillStyle=fade(c,346,580,'#80fcf2','#1496bf','#205794');c.fillRect(0,346,1600,580);
  for(let i=0;i<210;i++)oval(c,rand()*1600,350+rand()*175,rand()*65,1.2,'#eefffc88');
  c.save();c.translate(855,312);
  shape(c,'M-229 -4H243L187 43H-198Z','#193458');c.fillStyle='#ff7447';c.fillRect(-200,24,390,7);
  for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
   const x=-130+i*54,y=-32-j*27;
   c.fillStyle=['#eb6549','#214c80','#edb545','#24aeaf'][(i+j*3)%4];c.fillRect(x,y,52,26);
   c.fillStyle='#ffffff38';for(let k=4;k<50;k+=6)c.fillRect(x+k,y+3,2,20);
  }
  c.fillStyle='#fff9db';c.fillRect(-193,-87,55,83);c.fillRect(-207,-88,82,18);c.fillStyle='#193458';c.fillRect(-202,-84,73,9);c.restore();
 }
 if(id===1||id===4)for(const x of [65,245,1410,1540]){
  c.save();c.translate(x,440);c.scale(x>800?-1:1,1);
  c.translate(0,-rand()*136);
  shape(c,'M0 260 Q-33 42 16 -96L32 -94Q-2 23 37 260Z','#143d48');
  for(let i=0;i<9;i++){
   c.save();c.translate(24,-90);c.rotate(i*.59-2.6);
   shape(c,'M0 0Q82 -85 172 4L111 -13 99 -5 102 -16 75 -14 59 -3 63 -14Z',i%2?'#126051':'#103f46');c.restore();
  }
  c.restore();
 }
}
function ambient(c:Paint,id:number,t:number,event:any,calm:boolean){
 const kind=event?.kind;
 if(kind==='dark'){c.fillStyle='#08082ab5';c.fillRect(0,0,1600,900)}
 if([1,2,3,5].includes(id)){
  c.fillStyle=['','#dcff6a','#8af1ff77','#fff','','#ffbc58'][id];
  for(let i=0;i<92;i++){
   const x=(i*383+24*t)%1600,y=((i*197+t*[0,13,390,40,0,-71][id])%530+530)%530;
   if(id===2)c.fillRect(x,y,1,16);else oval(c,x+10*Math.sin(i+t),y,2,2,c.fillStyle);
  }
 }
 if(!kind)return;
 const elapsed=calm?4:event.age/60;
 c.save();c.translate((elapsed*176+280)%2210-260,130+16*Math.sin(elapsed*3));
 if(kind==='whale'){
  shape(c,'M-86 0Q-112 -42 -146 -33L-126 -6 -144 19Q-121 30 -89 13Q-5 109 88 25L110 -7Z','#1276ba');
  shape(c,'M-76 21Q10 51 82 22Q17 95 -76 21','#a3e8ff');
  oval(c,58,9,5,5,'#fff');oval(c,60,10,3,3,'#151337');
  for(let i=0;i<9;i++){c.fillStyle=['#ffe27c','#ff8467','#69d9d4'][i%3];c.fillRect(-75+i%5*31,-29-Math.floor(i/5)*23,29,21)}
 }else if(kind==='dino'){
  c.translate(0,136+Math.abs(Math.sin(elapsed*9))*14);
  for(const d of [-1,1]){c.save();c.translate(20*d,10);c.rotate(d*Math.sin(elapsed*9)*.8);c.fillStyle='#114247';c.fillRect(-9,0,19,45);c.fillRect(-9,38,33,12);c.restore()}
  shape(c,'M-131 -32Q-50 13 -9 -35L18 -85Q21 -102 81 -91L109 -72V-50H57L87 -39H42Q12 109 -131 -32','#207457');
  oval(c,49,-77,10,11,'#fff');oval(c,53,-77,5,5,'#153151');
  c.fillStyle='#ffd064';c.fillRect(6,-99,77,8);c.fillRect(15,-113,36,22);
  c.fillStyle='#fff';c.font='bold 19px monospace';c.fillText('LEGACY',-43,3);
 }else if(kind==='bugs'){
  for(let j=0;j<6;j++){
   const x=j*70-200,y=35*Math.sin(j+elapsed*4);
   oval(c,x-10,y-10,15,12,'#b8ffff');oval(c,x+10,y-10,15,12,'#b8ffff');
   oval(c,x,y,17,14,'#742653');oval(c,x+10,y,6,6,'#fff');
  }
 }else{
  c.fillStyle='#171433';c.beginPath();c.roundRect(-95,-21,190,42,18);c.fill();
  c.font='bold 20px monospace';c.fillStyle='#fff4c9';c.textAlign='center';
  c.fillText(({dark:'LIGHTS OUT',float:'GRAVITY: 0.6×',sale:'npm install',coffee:'☕ +15 SHIELD',outage:'503 OFFLINE'})[kind]??'',0,7);
 }
 c.restore();
}
export class Valley{
 current=-1;
 sky=document.createElement('canvas');
 draw(c:Paint,w:number,h:number,offset:number,t:number,id=0,event=null,calm=false){
  if(this.current!==id){
   this.current=id;
   this.sky.width=2400;this.sky.height=1350;
   const ctx=this.sky.getContext('2d')!;ctx.scale(1.5,1.5);landscape(ctx,id);
  }
  const scale=Math.max(w/1600,h/900);
  const x=(w-scale*1600)*.5+Math.max((w-scale*1600)*.45,offset*.14);
  c.save();c.translate(x,0);c.scale(scale,scale);
  c.drawImage(this.sky,0,0,1600,900);
  if(id!==2&&id!==5)for(let i=0;i<6;i++){
   c.save();c.translate((t*22+i*327)%1830-110,205+62*Math.sin(i*72+t*.32));
   c.scale(.45+i*.08,.45+i*.08);
   const y=Math.sin(t*4+i)*12;
   shape(c,`M-21 ${y}Q-6 -4 0 1 Q8 -6 21 ${y} Q7 0 0 7 Q-7 0 -21 ${y}`,'#432b67');c.restore();
  }
  c.translate(-x/scale,0);
  const visible=w/scale;
  c.scale(visible/1600,1);
  if(!id&&!event)c.translate(0,Math.min(0,h/scale*.24-145));
  if(!id&&!event)courier(c,t,Math.min(1.7,Math.max(1,930/w)));
  ambient(c,id,t,event,calm);c.restore();
 }
}

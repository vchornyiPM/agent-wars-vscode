// Ammo sprites, drawn in a 32×32 box centred on (0,0) and pointing along +x.
// Kinds match weapon indices 0–7; 8 is a Fork Bomb fragment.
type C=CanvasRenderingContext2D;
const box=(c:C,col:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const disc=(c:C,col:string,x:number,y:number,r:number)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
const poly=(c:C,col:string,...p:number[])=>{c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()};
const line=(c:C,col:string,w:number,...p:number[])=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
const spark=(c:C,x:number,y:number)=>{disc(c,'#ffd166',x,y,2.6);disc(c,'#ff6b6b',x,y,1.2)};
const art:((c:C)=>void)[]=[
 c=>{poly(c,'#ff9f43',-11,-3,-17,0,-11,3);poly(c,'#ffd166',-11,-1.5,-14,0,-11,1.5);box(c,'#cfd8e6',-11,-4,17,8);box(c,'#9aa5b8',-11,2,17,2);poly(c,'#e85d75',6,-4,13,0,6,4);poly(c,'#7f8aa3',-11,-4,-6,-4,-11,-9);poly(c,'#7f8aa3',-11,4,-6,4,-11,9);box(c,'#5ab0ff',-1,-2,3,3)},
 c=>{disc(c,'#2f6b44',0,2,9);disc(c,'#7bd389',0,2,7.5);box(c,'#2f6b44',-8,1,16,2);box(c,'#9aa5b8',-3,-10,6,5);c.strokeStyle='#ffd166';c.lineWidth=1.6;c.beginPath();c.arc(6,-9,3,0,Math.PI*2);c.stroke();c.fillStyle='#6b3fa0';c.font='bold 9px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,4)},
 c=>{disc(c,'#11131f',0,3,9.5);disc(c,'#2b2d42',0,3,8.5);disc(c,'#8d99ae',-3.5,-.5,2.2);box(c,'#4a4e69',-3,-7,6,3);line(c,'#c9a26b',1.6,0,-7,3,-11,7,-12);spark(c,8,-12);line(c,'#e0e1dd',1.2,-3,6,-3,9);line(c,'#e0e1dd',1.2,0,5,0,9);line(c,'#e0e1dd',1.2,3,6,3,9)},
 c=>{line(c,'#2a6f7a',5,-11,-8,-3,0,-11,8);line(c,'#8be9fd',3,-11,-8,-3,0,-11,8);line(c,'#2a6f7a',5,-1,-8,7,0,-1,8);line(c,'#8be9fd',3,-1,-8,7,0,-1,8);line(c,'#e0fbff',2,10,-6,13,-6);line(c,'#e0fbff',2,10,6,13,6)},
 c=>{for(const x of [-8,-3,2]){box(c,'#9d0208',x,-6,5,14);box(c,'#e63946',x+1,-6,3,14)}box(c,'#2b2d42',-9,-1,17,3);box(c,'#f1faee',-9,-1,4,3);line(c,'#c9a26b',1.6,-1,-6,2,-10,6,-11);spark(c,7,-11)},
 c=>{box(c,'#6c757d',-12,-7,4,14);box(c,'#d5daec',-10,-3.5,15,7);box(c,'#9aa5b8',-10,1.5,15,2);poly(c,'#ef476f',5,-3.5,12,0,5,3.5);c.fillStyle='#2b2d42';c.font='bold 5px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('429',-2,0)},
 c=>{c.lineWidth=2.5;for(const [r,col] of [[11,'#7c4dff'],[7.5,'#b388ff'],[4,'#64dfdf']] as [number,string][]){c.strokeStyle=col;c.beginPath();c.arc(0,0,r,.4,Math.PI*1.75);c.stroke()}disc(c,'#e0fbff',0,0,1.8)},
 c=>{box(c,'#495057',-13,-2.5,11,5);box(c,'#adb5bd',-13,-4,3,8);box(c,'#ced4da',-2,-3.5,5,7);poly(c,'#ff9f43',3,-5,15,0,3,5);poly(c,'#ffd166',3,-2.5,10,0,3,2.5)},
 c=>{disc(c,'#11131f',0,0,4.5);disc(c,'#2b2d42',0,0,3.5);disc(c,'#ff6b6b',.8,-.8,1.3)}
];
export function drawAmmo(c:C,kind:number,x:number,y:number,angle=0,size=1){const f=art[kind];if(!f)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);f(c);c.restore()}
// Weapons that fly nose-first are drawn rotated along their velocity; the rest spin or hang still.
export function shotAngle(b:{kind:number,vx:number,vy:number,age:number}){return [0,5].includes(b.kind)?Math.atan2(b.vy,b.vx):[1,2,8].includes(b.kind)?b.age*.18:0}
export function ammoIcon(kind:number){const canvas=document.createElement('canvas'),px=32;canvas.width=canvas.height=px;canvas.className='ammo';canvas.setAttribute('aria-hidden','true');
 const c=canvas.getContext('2d');if(c)drawAmmo(c,kind,px/2,px/2,[0,5,7].includes(kind)?-.45:0,px/32*.92);return canvas}

import {random} from '../core/PRNG';
export const W=1600,H=900;
export class Terrain{
 mask=new Uint8Array(W*H);canvas=document.createElement('canvas');ctx:CanvasRenderingContext2D;heights:number[]=[];
 constructor(seed:number,world=0){this.canvas.width=W;this.canvas.height=H;this.ctx=this.canvas.getContext('2d')!;const state={rng:seed},grad=Array.from({length:512},()=>random(state)*2-1);
 const noise=(x:number,offset:number)=>{let i=Math.floor(x),f=x-i,t=f*f*f*(f*(f*6-15)+10);return grad[(i+offset)%512]*f*(1-t)+grad[(i+offset+1)%512]*(f-1)*t};
 const image=this.ctx.createImageData(W,H);
 for(let x=0;x<W;x++){let top=Math.floor(500+155*noise(x/360,0)+80*noise(x/170,29)+27*noise(x/63,71));// Different silhouettes, including stepped rooftops and a central caldera.
 const dx=x-800;
 if(world===1)top+=Math.round(45*Math.sin(x/88));
 if(world===2)top=480+Math.round((top-480)*.35)+Math.round(Math.sin(x/117)*2)*19;
 if(world===3)top=470+Math.round((top-500)*.58+65*Math.cos(dx/163));
 if(world===4)top+=Math.round(62*Math.cos(dx/110));
 if(world===5)top+=Math.round(105*Math.exp(-dx*dx/73000)-44);
 this.heights[x]=top;
 for(let y=top;y<H;y++){if(y>top+80&&y<790&&noise(x/120,151)+noise(y/95,251)>.33)continue;this.mask[y*W+x]=1}}
 // Moss, basalt and seams of luminous ore. Keep decoration out of the collision mask.
 const palette=[
  [210,255,190],[94,232,179],[33,155,146],[25,88,107],
  [81,70,128],[54,50,100],[37,36,77],[24,24,57],[17,18,44],[11,12,34]
 ];
 const rims=['','e5ff83 9cdf43 329346 135c50','ffcbff f858d8 8748ec 403e93','ffffff c1faff 67c9f3 3981cf','fff6bf ffd278 e89c50 a96954','fff7a4 ffad27 f44a21 8d2142'];
 if(world){
  const colors=rims[world].split(' ');
  for(let i=0;i<4;i++)palette[i]=colors[i].match(/../g).map(h=>parseInt(h,16));
  const tint=[[],[-16,22,-24],[0,-4,12],[-12,23,36],[14,14,-10],[24,-15,-30]][world];
  for(let i=4;i<9;i++)palette[i]=palette[i].map((n,j)=>n+tint[j]);
 }
 for(let x=0;x<W;x++){
  let run=0;
  const top=this.heights[x],moss=9+5*Math.sin(x*.07)+3*Math.sin(x*.22);
  for(let y=top;y<H;y++){
   const k=y*W+x;
   if(!this.mask[k])run=0;else run++;
   const depth=y-top,vein=depth+noise(x/80,331)*46+noise(y/65,401)*28;
   const band=!run?9:run<3?0:run<6?1:run<moss+5?2:run<moss+12?3:
    vein<34?4:vein<73?5:vein<133?6:vein<222?7:8;
   const rgb=palette[band],i=k*4;
   const facet=band>=4&&run?Math.floor(noise((x+y*.35)/53,300)*6+noise(y/43,360)*5)*3:0;
   for(let j=0;j<3;j++)image.data[i+j]=rgb[j]+facet;
   image.data[i+3]=255;
  }
 }
 this.ctx.putImageData(image,0,0);
 const c=this.ctx;
 for(let i=0;i<1450;i++){
  const x=i*7919%W,y=this.heights[x];
  const h=3+Math.abs(Math.sin(i*139))*11;
  if(world!==2&&world!==4){
  c.fillStyle='rgb('+palette[i%6?1:0].join(',')+')';
  c.beginPath();c.moveTo(x-2,y+3);c.lineTo(x+4,y-h);c.lineTo(x+2,y+3);c.fill();
  if(i%13===0){c.fillStyle=i%2?'#ffcd72':'#ffa6d5';c.beginPath();c.arc(x+4,y-h,2.6,0,7);c.fill()}
  }
  const z=y+50+Math.floor(316*Math.abs(Math.sin(i*137.58)));
  if(i%3===0&&this.solid(x,z)){
   c.fillStyle=i%17?'#a698f033':'#68ffe4aa';
   c.beginPath();c.ellipse(x,z,h*.42,h*.16,-.5,0,7);c.fill();
  }
 }
 }
 solid(x:number,y:number){return x>=0&&x<W&&y>=0&&y<H&&this.mask[(y|0)*W+(x|0)]===1}
 cut(x:number,y:number,r:number){
 if(r<0){const left=Math.max(0,Math.floor(x)-5),top=Math.max(0,Math.floor(y)-50);for(let row=top;row<Math.min(y,H);row++)this.mask.fill(1,row*W+left,row*W+left+10);const c=this.ctx,h=Math.floor(y)-top;c.fillStyle='#4a4e69';c.fillRect(left,top,10,h);c.fillStyle='#6f7396';for(let row=top;row<top+h;row+=6)c.fillRect(left+(row/6&1?0:5),row,5,5);c.fillStyle='#0f0e1c';c.fillRect(left,top,10,1);return 0}
 let n=0;for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(H-1,y+r);j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(W-1,x+r);i++)if((i-x)**2+(j-y)**2<=r*r){n+=this.mask[j*W+i];this.mask[j*W+i]=0}
 const c=this.ctx;
 c.save();
 // Erasure must not inherit the translucent ore paint.
 c.globalCompositeOperation='destination-out';
 c.fillStyle='#000';
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 // Clear exposed blades above removed surface cells, preserving built walls.
 for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(W-1,x+r);i++){
  const top=this.heights[i];
  if((i-x)**2+(top-y)**2>r*r)continue;
  let row=top;
  while(row>top-20&&!this.mask[(row-1)*W+i])row--;
  c.clearRect(i,row,1,top-row);
 }
 c.globalCompositeOperation='source-atop';c.strokeStyle='#614780';c.lineWidth=10;c.globalAlpha=.6;c.stroke();c.globalAlpha=1;c.strokeStyle='#23183a';c.lineWidth=4;c.stroke();c.restore();return n}
}

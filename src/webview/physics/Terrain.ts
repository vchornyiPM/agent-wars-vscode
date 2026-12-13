import {random} from '../core/PRNG';
export const W=1600,H=900;
export class Terrain{
 mask=new Uint8Array(W*H);canvas=document.createElement('canvas');ctx:CanvasRenderingContext2D;heights:number[]=[];
 constructor(seed:number){this.canvas.width=W;this.canvas.height=H;this.ctx=this.canvas.getContext('2d')!;const state={rng:seed},grad=Array.from({length:512},()=>random(state)*2-1);
 const noise=(x:number,offset:number)=>{let i=Math.floor(x),f=x-i,t=f*f*f*(f*(f*6-15)+10);return grad[(i+offset)%512]*f*(1-t)+grad[(i+offset+1)%512]*(f-1)*t};
 const image=this.ctx.createImageData(W,H);
 for(let x=0;x<W;x++){let top=Math.floor(500+155*noise(x/360,0)+80*noise(x/170,29)+27*noise(x/63,71));this.heights[x]=top;
 for(let y=top;y<H;y++){if(y>top+80&&y<790&&noise(x/120,151)+noise(y/95,251)>.33)continue;this.mask[y*W+x]=1}}
 // Pixel-art colouring (purely visual, the mask above is the physics): grass on every surface, dithered strata, shadowed cave ceilings, code streaks.
 const dither=(x:number,y:number)=>[0,.5,.75,.25][(x&1)+(y&1)*2],strata=[[90,59,46],[74,48,38],[61,38,33],[51,32,40],[43,33,58]],grass=[[199,244,100],[126,224,176],[126,224,176],[42,157,143],[42,157,143]],streak=[[93,74,138],[42,157,143],[194,58,90]];
 for(let x=0;x<W;x++){let run=0;for(let y=0;y<H;y++){const k=y*W+x;if(!this.mask[k]){run=0;if(y>this.heights[x]){const i=k*4,d=(x+y)%4===0||(x*3+y*5)%7===0,v=y-this.heights[x]<90?6:0;image.data[i]=d?38:28+v;image.data[i+1]=d?26:19+v;image.data[i+2]=d?44:36+v;image.data[i+3]=255}continue}run++;
  let c:number[],band=(y-300)/120,b=Math.max(0,Math.min(4,Math.floor(band+(band%1>dither(x,y)*.5+.5?1:0))));
  if(run<=5)c=run===5&&dither(x,y)<.5?strata[0]:grass[run-1];
  else if(!this.mask[k+W]||!this.mask[k+2*W])c=[36,22,26];
  else if(y%41<2&&(x*7+Math.floor(y/41)*197)%420<36)c=streak[Math.floor(y/41)%3];
  else if(noise(x/22,331)+noise(y/17,401)>.5)c=(x+y)%5?[74,78,105]:[111,115,150];
  else c=strata[b];
  const i=k*4;image.data[i]=c[0];image.data[i+1]=c[1];image.data[i+2]=c[2];image.data[i+3]=255}}
 this.ctx.putImageData(image,0,0)}
 solid(x:number,y:number){return x>=0&&x<W&&y>=0&&y<H&&this.mask[(y|0)*W+(x|0)]===1}
 cut(x:number,y:number,r:number){
 if(r<0){const left=Math.max(0,Math.floor(x)-5),top=Math.max(0,Math.floor(y)-50);for(let row=top;row<Math.min(y,H);row++)this.mask.fill(1,row*W+left,row*W+left+10);const c=this.ctx,h=Math.floor(y)-top;c.fillStyle='#4a4e69';c.fillRect(left,top,10,h);c.fillStyle='#6f7396';for(let row=top;row<top+h;row+=6)c.fillRect(left+(row/6&1?0:5),row,5,5);c.fillStyle='#0f0e1c';c.fillRect(left,top,10,1);return 0}
 let n=0;for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(H-1,y+r);j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(W-1,x+r);i++)if((i-x)**2+(j-y)**2<=r*r){n+=this.mask[j*W+i];this.mask[j*W+i]=0}
 let c=this.ctx;c.save();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.globalCompositeOperation='source-atop';c.strokeStyle='#3d2621';c.lineWidth=10;c.globalAlpha=.6;c.stroke();c.globalAlpha=1;c.strokeStyle='#24161a';c.lineWidth=4;c.stroke();c.restore();return n}
}

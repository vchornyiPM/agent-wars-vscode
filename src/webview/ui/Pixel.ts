// Pixel-art look: one limited palette and tiny character-map sprites, cached as 1px-per-cell canvases.
export const P={ink:'#0f0e1c',night:'#1c1a33',plum:'#3b2d5c',violet:'#5d4a8a',lilac:'#9a7fd1',teal:'#2a9d8f',mint:'#7ee0b0',lime:'#c7f464',cream:'#f4e9c9',gold:'#ffcf5c',orange:'#ff8c42',coral:'#ff5e5b',crimson:'#c23a5a',soil:'#5a3b2e',clay:'#8a5a3c',stone:'#4a4e69',slate:'#6f7396'};
const ink:Record<string,string>={K:P.ink,M:P.mint,H:'#b8f5d4',T:P.teal,D:P.night,g:P.lime,Y:P.gold,O:P.orange,h:'#ffc38a',R:'#c8552b',W:'#fffbf0',S:P.slate,L:P.stone,C:P.cream,r:P.coral,w:'#b8834f',B:P.soil,s:'#d5daec',G:P.gold};
const maps:Record<string,string[]>={
 grave:['..KKKKKK..','.KSSSSSSK.','.KSSLLSSK.','.KSLLLLSK.','.KSSLLSSK.','.KSSLLSSK.','.KSSSSSSK.','KKKKKKKKKK'],
 hp:['KKKKKKKKKK','KCCCCCCCCK','KCCCrrCCCK','KCCCrrCCCK','KCrrrrrrCK','KCrrrrrrCK','KCCCrrCCCK','KCCCrrCCCK','KCCCCCCCCK','KKKKKKKKKK'],
 ammo:['KKKKKKKKKK','KBwwwwwwBK','KwBwwwwBwK','KwwBwwBwwK','KwwwBBwwwK','KwwwBBwwwK','KwwBwwBwwK','KwBwwwwBwK','KBwwwwwwBK','KKKKKKKKKK'],
 drone:['.....KKKKK......','....KsssssK.....','KKKKsssssssKKKKK','KssssssssssssssK','KKKKssrssssKKKKK','.....KssssK.....','......KKKK......'],
 arrow:['KKKKKKK','KGGGGGK','.KGGGK.','..KGK..','...K...']
};
const cache=new Map<string,HTMLCanvasElement>();
// The agents. Codex: an original blue-violet pixel cloud with a ">_" prompt face; Claude Code: the salmon critter from 1.x.
// Both are drawn at 2 world units per pixel cell so they read as pixel art even in the full-res pass.
function agent(name:string){const c=document.createElement('canvas'),x=c.getContext('2d');
 if(name==='claude'){c.width=46;c.height=34;if(x){x.fillStyle='#efa077';x.fillRect(5,0,36,26);x.fillRect(0,12,46,9);for(const l of [8,16,27,35])x.fillRect(l,26,5,8);x.fillStyle='#291938';x.fillRect(13,7,3,7);x.fillRect(30,7,3,7)}return c}
 const gw=23,gh=18,blobs=[[6,9,4.6],[11.3,6.4,5.6],[16.6,8.6,4.6],[19,12.4,3.6],[4,12.4,3.6]],feet=[[7,16],[8,16],[14,16],[15,16]];
 const inside=(i:number,j:number)=>j>=0&&j<gh&&i>=0&&i<gw&&(blobs.some(([cx,cy,r])=>(i+.5-cx)**2+(j+.5-cy)**2<=r*r)||i>=4&&i<19&&j>=9&&j<16||feet.some(([a,b])=>a===i&&b===j));
 const face=new Set(['8,9','9,10','10,11','9,12','8,13','12,13','13,13','14,13','15,13']);
 c.width=gw*2;c.height=gh*2;if(!x)return c;
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){let col='';
  if(inside(i,j)){const t=(i+j*1.4)/(gw+gh*1.4);col=face.has(i+','+j)?'#ffffff':j<16&&!inside(i,j-1)?'#b9c6ff':!inside(i,j+1)||j>=16?'#3a2a8c':t<.45?'#5b7cff':t<.7?'#6a63f2':'#7a4fe0'}
  else if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>inside(i+a,j+b)))col=P.ink;
  if(col){x.fillStyle=col;x.fillRect(i*2,j*2,2,2)}}
 return c}
export function sprite(name:string):HTMLCanvasElement{let c=cache.get(name);if(c)return c;
 if(name==='codex'||name==='claude'){c=agent(name);cache.set(name,c);return c}const rows=maps[name];c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const x=c.getContext('2d');
 if(x)rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ink[ch]){x.fillStyle=ink[ch];x.fillRect(i,j,1,1)}}));cache.set(name,c);return c}
// Draw centred on x with the bottom edge on y, `w` world units wide; `sy` stretches vertically (squash/stretch).
export function drawSprite(c:CanvasRenderingContext2D,name:string,x:number,y:number,w:number,flip=false,sy=1){const img=sprite(name),h=w*img.height/img.width*sy,ww=w/(sy>1?sy*.92+.08:1);
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(img,-ww/2,-h,ww,h);c.restore()}
// A standalone enlarged copy for DOM use (lobby, finale).
export function portrait(name:string,className='portrait'){const src=sprite(name),c=document.createElement('canvas'),z=4;c.width=src.width*z;c.height=src.height*z;c.className=className;c.setAttribute('aria-hidden','true');const x=c.getContext('2d');if(x){x.imageSmoothingEnabled=false;x.drawImage(src,0,0,c.width,c.height)}return c}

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
// High resolution portraits are shared by the lobby, arena and finale.
function agent(name:string){
 const c=document.createElement('canvas');
 c.width=184;c.height=144;
 const x=c.getContext('2d')!,coral=name==='claude';
 x.scale(4,4);
 const paint=x.createLinearGradient(0,1,0,35);
 paint.addColorStop(0,coral?'#ffbb8e':'#64baff');
 paint.addColorStop(.64,coral?'#f68c64':'#5652ef');
 paint.addColorStop(1,coral?'#db603e':'#4524ae');
 // Preserve the original silhouettes at all display scales.
 const mark=new Path2D(coral
  ? 'M6 2H40V13H45V22H40V27H38V35H33V27H30V35H25V27H21V35H16V27H13V35H8V27H6V22H1V13H6Z'
  : 'M13 34C-2 34 -3 15 7 11C10 -2 29 -2 34 8C40 8 45 14 44 20C48 28 41 34 34 34Z');
 x.lineJoin='round';
 x.strokeStyle='#141432';x.lineWidth=3;x.stroke(mark);
 x.fillStyle=paint;x.fill(mark);
 if(coral){
  x.fillStyle='#31192b';
  for(const i of [13,29])x.fillRect(i,9,4,9);
  x.fillStyle='#ffdbb4';x.fillRect(6,2,34,1.5);
 }else{
  x.lineCap='round';x.strokeStyle='#fff';x.lineWidth=3.6;
  x.stroke(new Path2D('M13 13L19 19 13 25M24 25H33'));
 }
 return c;
}
export function sprite(name:string):HTMLCanvasElement{let c=cache.get(name);if(c)return c;
 if(name==='codex'||name==='claude'){c=agent(name);cache.set(name,c);return c}const rows=maps[name];c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const x=c.getContext('2d');
 if(x)rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ink[ch]){x.fillStyle=ink[ch];x.fillRect(i,j,1,1)}}));cache.set(name,c);return c}
// Draw centred on x with the bottom edge on y, `w` world units wide; `sy` stretches vertically (squash/stretch).
export function drawSprite(c:CanvasRenderingContext2D,name:string,x:number,y:number,w:number,flip=false,sy=1){const img=sprite(name),h=w*img.height/img.width*sy,ww=w/(sy>1?sy*.92+.08:1);
 c.save();c.imageSmoothingEnabled=true;c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(img,-ww/2,-h,ww,h);c.restore()}
// A standalone enlarged copy for DOM use (lobby, finale).
export function portrait(name:string,className='portrait'){const src=sprite(name),c=document.createElement('canvas'),z=1;c.width=src.width*z;c.height=src.height*z;c.className=className;c.setAttribute('aria-hidden','true');const x=c.getContext('2d');if(x){x.imageSmoothingEnabled=true;x.drawImage(src,0,0,c.width,c.height)}return c}

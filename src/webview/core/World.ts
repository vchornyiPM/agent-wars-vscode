import {random} from './PRNG';

export const worlds=['Merge Valley','Silicon Jungle','Cyber Tokyo','Frozen Repository','Container Island','Production Hell'];
export const events={
 dino:['Jurassic Deploy','A dinosaur is crossing the valley'],
 dark:['Dark Mode','Night falls over the arena'],
 bugs:['Bug Invasion','Mystery boxes on both sides'],
 float:['Zero Gravity','Low gravity for jumps and falls'],
 sale:['Black Friday','Bonus supplies across the map'],
 whale:['Container Whale','A golden cache in the middle'],
 coffee:['Coffee Break','+15 shield for every surviving agent'],
 outage:['Production Down','Lava rises · sudden death next turn']
};

// Keep map and event randomness independent of the players' actions.
export function rotation(seed:number,previous:number[]=[]){
 if(previous.length>1)return previous.slice(1);
 const rng={rng:seed^0x318d14};
 const deck=worlds.map((_,i)=>i);
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(random(rng)*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 if(deck[0]===previous[0])[deck[0],deck[1]]=[deck[1],deck[0]];
 return deck;
}

export function updateEvent(s:any){
 if(s.event&&s.turn>=s.event.until)s.event=null;
 if(s.turn<2||(s.turn-2)%4!==0)return;
 const rng={rng:s.seed^Math.imul(s.turn,0x4593d)};
 const choices=Object.keys(events).filter(k=>k!==s.lastEvent&&(k!=='outage'||s.turn>=10)&&
  (s.crates.length<8||!['sale','bugs','whale'].includes(k)));
 const kind=choices[Math.floor(random(rng)*choices.length)];
 s.event={kind,until:s.turn+2,age:0};s.lastEvent=kind;
 const add=(x:number,kind:string)=>{
  if(s.crates.length<8)s.crates.push({x,y:12,vy:1,kind});
 };
 if(kind==='sale') ['ammo','rare','gold','rare','ammo'].forEach((k,i)=>add(200+i*300,k));
 if(kind==='bugs'){add(410,'mystery');add(1190,'mystery')}
 if(kind==='whale')add(800,'gold');
 if(kind==='coffee')for(const a of s.units)if(a.hp)a.shield+=15;
 if(kind==='outage'){s.lava-=40;s.outage=true}
}

import {names,perks} from '../core/StateMachine';

export function report(s:any,me:string,pick:(n:number)=>void){
 const panel=document.getElementById('report')!;
 const pause=s.phase==='break';
 panel.hidden=!pause&&s.phase!=='end';
 if(panel.hidden){panel.dataset.key='';return}
 const player=s.units.find(a=>a.owner===me&&!a.bot);
 const key=[s.seed,s.phase,player?.pick,player?.options,s.units.length].join('/');
 if(panel.dataset.key!==key){
  panel.dataset.key=key;panel.replaceChildren();
  function line(text:string){
   const el=document.createElement('p');el.textContent=text;panel.append(el);
  }
  line(names[0]+'   '+s.wins[0]+'  —  '+s.wins[1]+'   '+names[1]);
  if(pause){
   const clock=document.createElement('strong');panel.append(clock);
   const actions=document.createElement('div');actions.className='actions';
   for(const i of player?.options??[]){
    const b=document.createElement('button');b.textContent=perks[i];
    b.setAttribute('aria-pressed',String((player.pick??player.options[0])===i));
    b.onclick=()=>pick(i);actions.append(b);
   }
   panel.append(actions);
  }
  const rank=a=>a.stats.damage+30*a.stats.kos+10*a.stats.crates+a.stats.heal;
  const list=[...s.units].sort((a,b)=>rank(b)-rank(a));
  const top=k=>list.reduce((a,b)=>a.stats[k]>=b.stats[k]?a:b);
  line([rank(list[0])?'★ MVP · '+list[0].name:'',
    top('crates').stats.crates?'Dependency Collector · '+top('crates').name:'',
    top('steps').stats.steps?'Scrum Master · '+top('steps').name:''].filter(Boolean).join('     /     '));
  const table=document.createElement('table');
  for(const a of [null,...list]){
   const row=table.insertRow(),v=a?.stats;
   if(a)row.style.color=a.side?'#ffac82':'#83f4dc';
   for(const value of a?[a.name,v.damage,v.actions?Math.round(v.hits*100/v.actions)+'%':'—',v.kos,v.crates,v.heal,v.steps]:
    ['Series total','Damage','Hit rate','KOs','Loot','Heal','Walk px']){
    row.insertCell().textContent=String(value);
   }
  }
  panel.append(table);
 }
 if(pause)panel.querySelector('strong')!.textContent=(player?.options?'Pick a perk':'Next round')+' · '+Math.ceil(s.timer/60)+' s';
}
